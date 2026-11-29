import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PondZone } from './campusBuilder';

export interface TreePerchAnchor {
  x: number;
  y: number;
  z: number;
  kind: 'shade' | 'palm';
}

type BirdGuild = 'pond' | 'tree' | 'soar';

interface BirdAgent {
  guild: BirdGuild;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  scale: number;
  flapPhase: number;
  flapFreq: number;
  flapAngle: number;
  // Pond orbit & swoop state
  pondIdx: number;
  orbitAngle: number;
  orbitSpeed: number;
  orbitRx: number;
  orbitRz: number;
  baseAlt: number;
  // Tree perching / hopping state
  perched: boolean;
  perchTimer: number;
  treeIdx: number;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  flightT: number;
  flightDur: number;
  arcHeight: number;
  glideCooldown: number;
}

const _bodyDummy = new THREE.Object3D();
const _wingLocal = new THREE.Object3D();
const _wingMatrix = new THREE.Matrix4();
const _colorTmp = new THREE.Color();

function buildLowPolyBirdBodyGeometry(): THREE.BufferGeometry {
  // Streamlined chest/torso oriented along +Z
  const chest = new THREE.ConeGeometry(0.11, 0.34, 5);
  chest.rotateX(Math.PI / 2);
  chest.translate(0, 0, 0.04);

  // Tapered tail wedge extending toward -Z
  const tail = new THREE.ConeGeometry(0.08, 0.3, 4);
  tail.rotateX(-Math.PI / 2);
  tail.scale(1.25, 0.45, 1);
  tail.translate(0, 0.015, -0.22);

  // Low-poly head at +Z
  const head = new THREE.OctahedronGeometry(0.072, 0);
  head.translate(0, 0.065, 0.21);

  // Pointed beak forward +Z
  const beak = new THREE.ConeGeometry(0.024, 0.11, 4);
  beak.rotateX(Math.PI / 2);
  beak.translate(0, 0.055, 0.31);

  const rawParts = [chest, tail, head, beak];
  const parts = rawParts.map((g) => {
    if (g.index) {
      const nonIndexed = g.toNonIndexed();
      g.dispose();
      return nonIndexed;
    }
    return g;
  });

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) {
    const fallback = new THREE.OctahedronGeometry(0.14, 0);
    fallback.computeVertexNormals();
    return fallback;
  }
  merged.computeVertexNormals();
  return merged;
}

function buildLowPolyWingGeometry(side: -1 | 1): THREE.BufferGeometry {
  // Swept wing shape in XZ plane, pivoted at shoulder x = 0
  const s = new THREE.Shape();
  s.moveTo(0, 0.07);
  s.lineTo(side * 0.22, 0.05);
  s.lineTo(side * 0.44, -0.06);
  s.lineTo(side * 0.28, -0.14);
  s.lineTo(0, -0.08);
  s.closePath();

  const wing = new THREE.ExtrudeGeometry(s, {
    depth: 0.016,
    bevelEnabled: false,
    curveSegments: 1,
  });
  wing.rotateX(-Math.PI / 2);
  wing.translate(0, -0.008, 0);
  wing.computeVertexNormals();
  return wing;
}

export class CampusBirdSystem {
  private readonly bodyMesh: THREE.InstancedMesh;
  private readonly leftWingMesh: THREE.InstancedMesh;
  private readonly rightWingMesh: THREE.InstancedMesh;
  private readonly birds: BirdAgent[] = [];
  private readonly ponds: PondZone[];
  private readonly trees: TreePerchAnchor[];
  private rippleCb?: (x: number, z: number, surfaceY: number) => void;

  constructor(
    scene: THREE.Scene,
    ponds: PondZone[],
    trees: TreePerchAnchor[],
    onSkimRipple?: (x: number, z: number, surfaceY: number) => void,
  ) {
    this.ponds = ponds;
    this.trees = trees;
    this.rippleCb = onSkimRipple;

    const bodyGeo = buildLowPolyBirdBodyGeometry();
    const leftWingGeo = buildLowPolyWingGeometry(-1);
    const rightWingGeo = buildLowPolyWingGeometry(1);

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.04,
      flatShading: true,
    });

    const pondBirdColors = [0xf8fafc, 0xf1f5f9, 0x0284c7, 0x64748b]; // Egrets, Kingfishers, Herons
    const treeBirdColors = [0x92400e, 0x4d7c0f, 0x334155, 0xb45309]; // Mynas, Bulbuls, Drongos
    const soarBirdColors = [0x1e293b, 0x334155]; // Swallows

    // 12 pond birds + 14 tree canopy birds + 4 soaring swifts = 30 low-poly birds
    const totalBirds = 30;
    this.bodyMesh = new THREE.InstancedMesh(bodyGeo, mat, totalBirds);
    this.leftWingMesh = new THREE.InstancedMesh(leftWingGeo, mat, totalBirds);
    this.rightWingMesh = new THREE.InstancedMesh(rightWingGeo, mat, totalBirds);
    this.bodyMesh.frustumCulled = false;
    this.leftWingMesh.frustumCulled = false;
    this.rightWingMesh.frustumCulled = false;

    for (let i = 0; i < totalBirds; i++) {
      let guild: BirdGuild = 'soar';
      if (i < 12 && ponds.length > 0) guild = 'pond';
      else if (i < 26 && trees.length > 0) guild = 'tree';

      let x = 0;
      let y = 12;
      let z = 0;
      let scale = 1;
      let hex = 0xf8fafc;
      let pondIdx = 0;
      let treeIdx = 0;
      const orbitAngle = Math.random() * Math.PI * 2;

      if (guild === 'pond') {
        // Distribute across Campus Pond (0), East Field Pond (1), Masjid Back Pond (2)
        pondIdx = i < 5 ? 0 : i < 9 ? 1 : 2;
        const p = ponds[pondIdx % ponds.length];
        const rx = p.halfW * (0.52 + (i % 3) * 0.22);
        const rz = p.halfD * (0.52 + ((i + 1) % 3) * 0.22);
        x = p.cx + Math.cos(orbitAngle) * rx;
        z = p.cz + Math.sin(orbitAngle) * rz;
        y = 1.8 + (i % 4) * 0.95;
        scale = i % 4 === 2 ? 0.72 : 1.08; // Smaller kingfishers, larger white egrets
        hex = pondBirdColors[i % pondBirdColors.length];
      } else if (guild === 'tree') {
        treeIdx = (i - 12) % trees.length;
        const tr = trees[treeIdx];
        x = tr.x + (Math.random() - 0.5) * 1.1;
        y = tr.y;
        z = tr.z + (Math.random() - 0.5) * 1.1;
        scale = 0.76 + (i % 3) * 0.1;
        hex = treeBirdColors[(i - 12) % treeBirdColors.length];
      } else {
        const angle = (i / 4) * Math.PI * 2;
        x = Math.cos(angle) * 28;
        z = 12 + Math.sin(angle) * 24;
        y = 15 + (i % 3) * 2.5;
        scale = 0.92;
        hex = soarBirdColors[i % soarBirdColors.length];
      }

      const nextTreeIdx = trees.length > 1 ? (treeIdx + 1 + (i % 3)) % trees.length : 0;
      const destTree = trees[nextTreeIdx] ?? { x: 0, y: 7, z: 0 };

      const pRef = ponds[pondIdx % Math.max(1, ponds.length)];
      this.birds.push({
        guild,
        x,
        y,
        z,
        yaw: orbitAngle,
        pitch: 0,
        roll: 0,
        scale,
        flapPhase: Math.random() * Math.PI * 2,
        flapFreq: guild === 'pond' ? 9.5 + (i % 3) * 1.4 : guild === 'tree' ? 13 + (i % 3) * 1.8 : 8.5,
        flapAngle: 0,
        pondIdx,
        orbitAngle,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 4) * 0.08),
        orbitRx: pRef ? pRef.halfW * (0.55 + (i % 3) * 0.22) : 10,
        orbitRz: pRef ? pRef.halfD * (0.55 + ((i + 1) % 3) * 0.22) : 8,
        baseAlt: y,
        perched: guild === 'tree' && i % 2 === 0,
        perchTimer: 1.5 + Math.random() * 4.5,
        treeIdx,
        fromPos: new THREE.Vector3(x, y, z),
        toPos: new THREE.Vector3(destTree.x, destTree.y, destTree.z),
        flightT: 0,
        flightDur: 3.0 + Math.random() * 2.2,
        arcHeight: 2.2 + Math.random() * 2.4,
        glideCooldown: 1 + Math.random() * 3,
      });

      _colorTmp.setHex(hex);
      this.bodyMesh.setColorAt(i, _colorTmp);
      this.leftWingMesh.setColorAt(i, _colorTmp);
      this.rightWingMesh.setColorAt(i, _colorTmp);
    }

    if (this.bodyMesh.instanceColor) this.bodyMesh.instanceColor.needsUpdate = true;
    if (this.leftWingMesh.instanceColor) this.leftWingMesh.instanceColor.needsUpdate = true;
    if (this.rightWingMesh.instanceColor) this.rightWingMesh.instanceColor.needsUpdate = true;

    scene.add(this.bodyMesh, this.leftWingMesh, this.rightWingMesh);
  }

  public update(
    dt: number,
    elapsed: number,
    visible: boolean,
    playerPos: THREE.Vector3,
    windMult: number,
  ) {
    this.bodyMesh.visible = visible;
    this.leftWingMesh.visible = visible;
    this.rightWingMesh.visible = visible;
    if (!visible) return;

    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];

      if (b.guild === 'pond') {
        const p = this.ponds[b.pondIdx % this.ponds.length];
        const prevX = b.x;
        const prevZ = b.z;
        b.orbitAngle += b.orbitSpeed * windMult * dt;

        // Gentle figure-eight / elliptical swoop over pond water
        const swoop = Math.sin(elapsed * 0.75 + i * 1.7);
        b.x = p.cx + Math.cos(b.orbitAngle) * b.orbitRx;
        b.z = p.cz + Math.sin(b.orbitAngle * (i % 3 === 0 ? 2 : 1)) * b.orbitRz * (i % 3 === 0 ? 0.65 : 1);
        const targetY = Math.max(0.58, b.baseAlt + swoop * 1.15);
        b.pitch = THREE.MathUtils.clamp((b.y - targetY) * 0.8, -0.35, 0.35);
        b.y = targetY;

        const dx = b.x - prevX;
        const dz = b.z - prevZ;
        if (dx * dx + dz * dz > 0.00005) {
          b.yaw = Math.atan2(dx, dz);
        }
        b.roll = -b.orbitSpeed * 0.42;

        // Occasional pond-skim ripple when swooping close to water
        if (b.y < 0.78 && Math.random() < dt * 0.45 && this.rippleCb) {
          this.rippleCb(b.x, b.z, p.surfaceY + 0.02);
        }

        b.glideCooldown -= dt;
        const isGliding = swoop < -0.55 && b.glideCooldown > 0;
        if (b.glideCooldown < -2.2) b.glideCooldown = 2.5 + Math.random() * 2;
        if (isGliding) {
          b.flapAngle = THREE.MathUtils.damp(b.flapAngle, 0.12, 8, dt);
        } else {
          b.flapPhase += dt * b.flapFreq;
          b.flapAngle = Math.sin(b.flapPhase) * 0.68;
        }
      } else if (b.guild === 'tree') {
        if (b.perched) {
          b.perchTimer -= dt;
          // Startle perched bird if player walks right underneath
          const distSqToPlayer =
            (playerPos.x - b.x) ** 2 + (playerPos.z - b.z) ** 2;
          if (distSqToPlayer < 26) {
            b.perchTimer = 0;
          }
          // Subtle perched hop/look motion with folded wings
          b.flapAngle = THREE.MathUtils.damp(b.flapAngle, -0.82, 10, dt);
          b.pitch = Math.sin(elapsed * 2.5 + i) * 0.08;
          b.roll = 0;
          b.yaw += Math.sin(elapsed * 1.4 + i * 2) * dt * 0.7;

          if (b.perchTimer <= 0) {
            b.perched = false;
            b.flightT = 0;
            b.fromPos.set(b.x, b.y, b.z);
            const jump = 1 + Math.floor(Math.random() * Math.max(1, this.trees.length - 1));
            b.treeIdx = (b.treeIdx + jump) % this.trees.length;
            const target = this.trees[b.treeIdx];
            b.toPos.set(
              target.x + (Math.random() - 0.5) * 1.3,
              target.y + Math.random() * 0.5,
              target.z + (Math.random() - 0.5) * 1.3,
            );
            const dist = b.fromPos.distanceTo(b.toPos);
            b.flightDur = THREE.MathUtils.clamp(dist / 7.5, 1.8, 5.2);
            b.arcHeight = 2.2 + Math.min(4.5, dist * 0.11);
          }
        } else {
          b.flightT += dt / b.flightDur;
          if (b.flightT >= 1) {
            b.x = b.toPos.x;
            b.y = b.toPos.y;
            b.z = b.toPos.z;
            b.perched = true;
            b.perchTimer = 2.6 + Math.random() * 4.8;
            b.pitch = 0;
            b.roll = 0;
          } else {
            const t = b.flightT;
            const prevX = b.x;
            const prevY = b.y;
            const prevZ = b.z;
            b.x = THREE.MathUtils.lerp(b.fromPos.x, b.toPos.x, t);
            b.z = THREE.MathUtils.lerp(b.fromPos.z, b.toPos.z, t);
            b.y = THREE.MathUtils.lerp(b.fromPos.y, b.toPos.y, t) + Math.sin(t * Math.PI) * b.arcHeight;

            const dx = b.x - prevX;
            const dy = b.y - prevY;
            const dz = b.z - prevZ;
            const horiz = Math.hypot(dx, dz);
            if (horiz > 0.0005) {
              b.yaw = Math.atan2(dx, dz);
              b.pitch = THREE.MathUtils.clamp(-dy / Math.max(0.01, horiz), -0.45, 0.45);
            }
            b.roll = Math.sin(t * Math.PI) * 0.14;
            b.flapPhase += dt * b.flapFreq;
            b.flapAngle = Math.sin(b.flapPhase) * 0.72;
          }
        }
      } else {
        // High soaring swifts circling ponds & courtyard
        const prevX = b.x;
        const prevZ = b.z;
        b.orbitAngle += (0.24 + (i % 2) * 0.05) * windMult * dt;
        const cx = i % 2 === 0 ? 12 : -18;
        const cz = i % 2 === 0 ? 22 : 6;
        b.x = cx + Math.cos(b.orbitAngle) * 32;
        b.z = cz + Math.sin(b.orbitAngle) * 24;
        b.y = b.baseAlt + Math.sin(elapsed * 0.6 + i) * 1.4;
        const dx = b.x - prevX;
        const dz = b.z - prevZ;
        if (dx * dx + dz * dz > 0.0001) {
          b.yaw = Math.atan2(dx, dz);
        }
        b.roll = -0.26;
        b.pitch = 0;
        const flapBurst = Math.sin(elapsed * 1.1 + i * 2) > 0.15;
        if (flapBurst) {
          b.flapPhase += dt * b.flapFreq;
          b.flapAngle = Math.sin(b.flapPhase) * 0.6;
        } else {
          b.flapAngle = THREE.MathUtils.damp(b.flapAngle, 0.1, 6, dt);
        }
      }

      // Compose body matrix
      _bodyDummy.position.set(b.x, b.y, b.z);
      _bodyDummy.rotation.set(b.pitch, b.yaw, b.roll, 'YXZ');
      _bodyDummy.scale.setScalar(b.scale);
      _bodyDummy.updateMatrix();
      this.bodyMesh.setMatrixAt(i, _bodyDummy.matrix);

      // Left wing attached at left shoulder (-0.055, 0.025, 0.02)
      _wingLocal.position.set(-0.055, 0.025, 0.02);
      _wingLocal.rotation.set(0, 0, -b.flapAngle);
      _wingLocal.scale.setScalar(1);
      _wingLocal.updateMatrix();
      _wingMatrix.multiplyMatrices(_bodyDummy.matrix, _wingLocal.matrix);
      this.leftWingMesh.setMatrixAt(i, _wingMatrix);

      // Right wing attached at right shoulder (+0.055, 0.025, 0.02)
      _wingLocal.position.set(0.055, 0.025, 0.02);
      _wingLocal.rotation.set(0, 0, b.flapAngle);
      _wingLocal.scale.setScalar(1);
      _wingLocal.updateMatrix();
      _wingMatrix.multiplyMatrices(_bodyDummy.matrix, _wingLocal.matrix);
      this.rightWingMesh.setMatrixAt(i, _wingMatrix);
    }

    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.leftWingMesh.instanceMatrix.needsUpdate = true;
    this.rightWingMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose() {
    this.bodyMesh.geometry.dispose();
    this.leftWingMesh.geometry.dispose();
    this.rightWingMesh.geometry.dispose();
    (this.bodyMesh.material as THREE.Material).dispose();
  }
}
