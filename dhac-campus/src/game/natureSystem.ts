import * as THREE from 'three';
import { PondZone } from './campusBuilder';

interface FishAgent {
  pondIdx: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  baseSpeed: number;
  turnTimer: number;
  targetYaw: number;
  phase: number;
  scale: number;
}

interface ButterflyAgent {
  anchorX: number;
  anchorZ: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  phase: number;
  isDragonfly: boolean;
  scale: number;
}

interface KiteAgent {
  anchorX: number;
  anchorZ: number;
  phase: number;
  group: THREE.Group;
  line: THREE.Line;
}

interface LanternAgent {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vy: number;
  driftPhase: number;
  life: number;
  maxLife: number;
}

export interface CatRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  tailPivot: THREE.Group;
  legs: THREE.Mesh[];
  x: number;
  y: number;
  z: number;
  yaw: number;
  following: boolean;
  befriended: boolean;
  idlePhase: number;
  walkCycle: number;
}

const _dummy = new THREE.Object3D();
const _wingLocal = new THREE.Object3D();
const _wingMat = new THREE.Matrix4();
const _color = new THREE.Color();

export class CampusNatureSystem {
  private readonly ponds: PondZone[];
  private readonly fishBodyMesh: THREE.InstancedMesh;
  private readonly fishTailMesh: THREE.InstancedMesh;
  private readonly fishes: FishAgent[] = [];

  private readonly flyBodyMesh: THREE.InstancedMesh;
  private readonly flyLeftWingMesh: THREE.InstancedMesh;
  private readonly flyRightWingMesh: THREE.InstancedMesh;
  private readonly butterflies: ButterflyAgent[] = [];

  private readonly kites: KiteAgent[] = [];

  private readonly lanternMesh: THREE.InstancedMesh;
  private readonly lanterns: LanternAgent[] = [];
  private autoLanternTimer = 1.5;

  public readonly cat: CatRig;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(scene: THREE.Scene, ponds: PondZone[]) {
    this.ponds = ponds;

    // -------------------------------------------------------------------------
    // 1. Koi & River Fish across East Field Pond & Masjid Sanctuary Pond
    // -------------------------------------------------------------------------
    const fishBodyGeo = new THREE.SphereGeometry(0.16, 8, 6);
    fishBodyGeo.scale(0.55, 0.72, 1.85);
    const fishTailGeo = new THREE.ConeGeometry(0.11, 0.24, 4);
    fishTailGeo.rotateX(Math.PI / 2);
    fishTailGeo.translate(0, 0, -0.14);
    const fishMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.12,
    });
    this.disposables.push(fishBodyGeo, fishTailGeo, fishMat);

    const fishCount = 24;
    this.fishBodyMesh = new THREE.InstancedMesh(fishBodyGeo, fishMat, fishCount);
    this.fishTailMesh = new THREE.InstancedMesh(fishTailGeo, fishMat, fishCount);
    this.fishBodyMesh.frustumCulled = false;
    this.fishTailMesh.frustumCulled = false;

    const koiColors = [0xf97316, 0xfef3c7, 0xef4444, 0xfbbf24, 0x38bdf8];
    for (let i = 0; i < fishCount; i++) {
      const pondIdx = i < 12 ? 0 : 1;
      const p = ponds[pondIdx % Math.max(1, ponds.length)];
      const yaw = Math.random() * Math.PI * 2;
      const x = p ? p.cx + (Math.random() - 0.5) * (p.halfW * 1.4) : 0;
      const z = p ? p.cz + (Math.random() - 0.5) * (p.halfD * 1.4) : 0;
      const y = p ? p.surfaceY - 0.22 - (i % 3) * 0.14 : -0.25;
      const baseSpeed = 1.05 + (i % 4) * 0.25;

      this.fishes.push({
        pondIdx,
        x,
        y,
        z,
        yaw,
        speed: baseSpeed,
        baseSpeed,
        turnTimer: 1 + Math.random() * 2.5,
        targetYaw: yaw,
        phase: Math.random() * Math.PI * 2,
        scale: 0.78 + (i % 4) * 0.14,
      });

      _color.setHex(koiColors[i % koiColors.length]);
      this.fishBodyMesh.setColorAt(i, _color);
      this.fishTailMesh.setColorAt(i, _color);
    }
    if (this.fishBodyMesh.instanceColor) this.fishBodyMesh.instanceColor.needsUpdate = true;
    if (this.fishTailMesh.instanceColor) this.fishTailMesh.instanceColor.needsUpdate = true;
    scene.add(this.fishBodyMesh, this.fishTailMesh);

    // -------------------------------------------------------------------------
    // 2. Garden Butterflies & Pond Dragonflies
    // -------------------------------------------------------------------------
    const flyBodyGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.16, 5);
    flyBodyGeo.rotateX(Math.PI / 2);
    const wingGeo = new THREE.PlaneGeometry(0.18, 0.16);
    wingGeo.rotateX(-Math.PI / 2);
    wingGeo.translate(0.09, 0, 0);
    const rightWingGeo = new THREE.PlaneGeometry(0.18, 0.16);
    rightWingGeo.rotateX(-Math.PI / 2);
    rightWingGeo.translate(-0.09, 0, 0);

    const flyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    this.disposables.push(flyBodyGeo, wingGeo, rightWingGeo, flyMat);

    const flyCount = 26;
    this.flyBodyMesh = new THREE.InstancedMesh(flyBodyGeo, flyMat, flyCount);
    this.flyLeftWingMesh = new THREE.InstancedMesh(wingGeo, flyMat, flyCount);
    this.flyRightWingMesh = new THREE.InstancedMesh(rightWingGeo, flyMat, flyCount);
    this.flyBodyMesh.frustumCulled = false;
    this.flyLeftWingMesh.frustumCulled = false;
    this.flyRightWingMesh.frustumCulled = false;

    const gardenAnchors: Array<[number, number, boolean]> = [
      [-37, 0, false],
      [-35, -3, false],
      [-39, 3, false],
      [9, 0, false],
      [11, 3, false],
      [8, -3, false],
      [-5, 50, false],
      [5, 50, false],
      [0, 54, false],
      [-14, -1, false],
      [-16, 1, false],
      [-52, 10, false],
      [-22, -30, false],
      [-24, -44, false],
      [-12, 14, false],
      [38, -10, false],
      [-37, 17, false],
      [6, 56, false],
      // Dragonflies exclusively over East Field Pond (79, 10) & Masjid Pond (76, 46)
      [76, 6, true],
      [81, 12, true],
      [77, 15, true],
      [83, 8, true],
      [74, 42, true],
      [79, 48, true],
      [75, 51, true],
      [80, 43, true],
    ];
    const butterflyPalette = [0xfbbf24, 0xf472b6, 0x38bdf8, 0xfb923c, 0xc084fc];
    const dragonflyPalette = [0x06b6d4, 0x10b981, 0x60a5fa];

    for (let i = 0; i < flyCount; i++) {
      const [ax, az, isDragonfly] = gardenAnchors[i % gardenAnchors.length];
      this.butterflies.push({
        anchorX: ax,
        anchorZ: az,
        x: ax,
        y: isDragonfly ? 0.55 : 1.15,
        z: az,
        yaw: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
        isDragonfly,
        scale: isDragonfly ? 1.15 : 0.85 + (i % 3) * 0.16,
      });

      const pal = isDragonfly ? dragonflyPalette : butterflyPalette;
      _color.setHex(pal[i % pal.length]);
      this.flyBodyMesh.setColorAt(i, _color);
      this.flyLeftWingMesh.setColorAt(i, _color);
      this.flyRightWingMesh.setColorAt(i, _color);
    }
    if (this.flyBodyMesh.instanceColor) this.flyBodyMesh.instanceColor.needsUpdate = true;
    if (this.flyLeftWingMesh.instanceColor) this.flyLeftWingMesh.instanceColor.needsUpdate = true;
    if (this.flyRightWingMesh.instanceColor) this.flyRightWingMesh.instanceColor.needsUpdate = true;
    scene.add(this.flyBodyMesh, this.flyLeftWingMesh, this.flyRightWingMesh);

    // -------------------------------------------------------------------------
    // 3. Colorful Tethered Assam Kites over Big Football Field, Sand Court & Park
    // -------------------------------------------------------------------------
    const kiteConfigs = [
      { x: 26, z: 8, color: 0xef4444, tailColor: 0xfbbf24 },
      { x: 48, z: 12, color: 0x0ea5e9, tailColor: 0xfef08a },
      { x: -37, z: 25, color: 0x10b981, tailColor: 0xf472b6 },
      { x: 0, z: 52, color: 0xf59e0b, tailColor: 0x38bdf8 },
    ];
    const kiteGeo = new THREE.ConeGeometry(0.95, 1.5, 4);
    kiteGeo.scale(1.0, 1.0, 0.14);
    const kiteTailGeo = new THREE.BoxGeometry(0.14, 0.9, 0.04);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xe7e5e4,
      transparent: true,
      opacity: 0.45,
    });
    this.disposables.push(kiteGeo, kiteTailGeo, lineMat);

    kiteConfigs.forEach((cfg, idx) => {
      const kGroup = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        roughness: 0.5,
        side: THREE.DoubleSide,
      });
      const tailMat = new THREE.MeshStandardMaterial({
        color: cfg.tailColor,
        roughness: 0.6,
      });
      this.disposables.push(bodyMat, tailMat);

      const diamond = new THREE.Mesh(kiteGeo, bodyMat);
      diamond.castShadow = true;
      const tail = new THREE.Mesh(kiteTailGeo, tailMat);
      tail.position.set(0, -1.05, 0);
      kGroup.add(diamond, tail);
      kGroup.position.set(cfg.x, 16 + idx * 1.8, cfg.z);
      scene.add(kGroup);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(cfg.x, 0.2, cfg.z),
        kGroup.position.clone(),
      ]);
      this.disposables.push(lineGeo);
      const line = new THREE.Line(lineGeo, lineMat);
      scene.add(line);

      this.kites.push({
        anchorX: cfg.x,
        anchorZ: cfg.z,
        phase: idx * 1.7,
        group: kGroup,
        line,
      });
    });

    // -------------------------------------------------------------------------
    // 4. Glowing Paper Sky Lanterns (Fanoos) Pool
    // -------------------------------------------------------------------------
    const lanternGeo = new THREE.CylinderGeometry(0.28, 0.2, 0.56, 8);
    const lanternMat = new THREE.MeshBasicMaterial({
      color: 0xffedd5,
      transparent: true,
      opacity: 0.92,
    });
    this.disposables.push(lanternGeo, lanternMat);

    const lanternCount = 32;
    this.lanternMesh = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternCount);
    this.lanternMesh.frustumCulled = false;

    const lanternColors = [0xfdba74, 0xfbbf24, 0xfef08a, 0xfb923c];
    for (let i = 0; i < lanternCount; i++) {
      this.lanterns.push({
        active: false,
        x: 0,
        y: -40,
        z: 0,
        vy: 1.6,
        driftPhase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 18,
      });
      _color.setHex(lanternColors[i % lanternColors.length]);
      this.lanternMesh.setColorAt(i, _color);
      _dummy.position.set(0, -40, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.lanternMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (this.lanternMesh.instanceColor) this.lanternMesh.instanceColor.needsUpdate = true;
    this.lanternMesh.instanceMatrix.needsUpdate = true;
    scene.add(this.lanternMesh);

    // -------------------------------------------------------------------------
    // 5. Milo the Friendly Campus Cat (Composite 3D Low-Poly Model)
    // -------------------------------------------------------------------------
    const catRoot = new THREE.Group();
    const catBodyGroup = new THREE.Group();
    catRoot.add(catBodyGroup);

    const gingerMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.76 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.45 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, metalness: 0.35 });
    this.disposables.push(gingerMat, creamMat, darkMat, collarMat);

    const torsoGeo = new THREE.BoxGeometry(0.32, 0.28, 0.56);
    const chestGeo = new THREE.SphereGeometry(0.16, 10, 8);
    const headGeo = new THREE.BoxGeometry(0.26, 0.24, 0.26);
    const earGeo = new THREE.ConeGeometry(0.065, 0.13, 4);
    const eyeGeo = new THREE.SphereGeometry(0.025, 6, 6);
    const legGeo = new THREE.CylinderGeometry(0.045, 0.04, 0.22, 6);
    const tailGeo = new THREE.CylinderGeometry(0.032, 0.04, 0.42, 6);
    const collarGeo = new THREE.TorusGeometry(0.14, 0.025, 6, 14);
    this.disposables.push(torsoGeo, chestGeo, headGeo, earGeo, eyeGeo, legGeo, tailGeo, collarGeo);

    const torso = new THREE.Mesh(torsoGeo, gingerMat);
    torso.position.set(0, 0.3, 0);
    torso.castShadow = true;
    catBodyGroup.add(torso);

    const chest = new THREE.Mesh(chestGeo, creamMat);
    chest.position.set(0, 0.31, 0.22);
    catBodyGroup.add(chest);

    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.41, 0.22);
    catBodyGroup.add(collar);

    const catHead = new THREE.Group();
    catHead.position.set(0, 0.48, 0.28);
    const skull = new THREE.Mesh(headGeo, gingerMat);
    skull.castShadow = true;
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.09), creamMat);
    muzzle.position.set(0, -0.05, 0.14);
    const earL = new THREE.Mesh(earGeo, gingerMat);
    earL.position.set(-0.08, 0.17, 0);
    const earR = new THREE.Mesh(earGeo, gingerMat);
    earR.position.set(0.08, 0.17, 0);
    const eyeL = new THREE.Mesh(eyeGeo, darkMat);
    eyeL.position.set(-0.065, 0.02, 0.13);
    const eyeR = new THREE.Mesh(eyeGeo, darkMat);
    eyeR.position.set(0.065, 0.02, 0.13);
    this.disposables.push(muzzle.geometry);
    catHead.add(skull, muzzle, earL, earR, eyeL, eyeR);
    catBodyGroup.add(catHead);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.38, -0.26);
    const tailMesh = new THREE.Mesh(tailGeo, gingerMat);
    tailMesh.position.set(0, 0.18, -0.06);
    tailMesh.rotation.x = -0.35;
    tailPivot.add(tailMesh);
    catBodyGroup.add(tailPivot);

    const legCoords: Array<[number, number]> = [
      [-0.1, 0.18],
      [0.1, 0.18],
      [-0.1, -0.18],
      [0.1, -0.18],
    ];
    const legs: THREE.Mesh[] = legCoords.map(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, creamMat);
      leg.position.set(lx, 0.11, lz);
      leg.castShadow = true;
      catBodyGroup.add(leg);
      return leg;
    });

    catRoot.position.set(-16, 0.14, -12.5);
    scene.add(catRoot);

    this.cat = {
      root: catRoot,
      bodyGroup: catBodyGroup,
      headGroup: catHead,
      tailPivot,
      legs,
      x: -16,
      y: 0.14,
      z: -12.5,
      yaw: 0,
      following: false,
      befriended: false,
      idlePhase: 0,
      walkCycle: 0,
    };
  }

  public launchSkyLanterns(count = 10, originX?: number, originZ?: number) {
    let spawned = 0;
    for (let i = 0; i < this.lanterns.length && spawned < count; i++) {
      const l = this.lanterns[i];
      if (!l.active) {
        l.active = true;
        l.life = 0;
        l.maxLife = 16 + Math.random() * 8;
        l.vy = 1.45 + Math.random() * 0.8;
        l.driftPhase = Math.random() * Math.PI * 2;
        if (originX !== undefined && originZ !== undefined) {
          l.x = originX + (Math.random() - 0.5) * 14;
          l.z = originZ + (Math.random() - 0.5) * 14;
        } else {
          const spot = Math.random();
          if (spot < 0.35) {
            l.x = -14 + (Math.random() - 0.5) * 18;
            l.z = -1 + (Math.random() - 0.5) * 12;
          } else if (spot < 0.7) {
            l.x = 38 + (Math.random() - 0.5) * 28;
            l.z = 10 + (Math.random() - 0.5) * 20;
          } else {
            l.x = 42 + (Math.random() - 0.5) * 16;
            l.z = 48 + (Math.random() - 0.5) * 12;
          }
        }
        l.y = 1.4 + Math.random() * 2.5;
        spawned++;
      }
    }
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    weatherMode: 'clear' | 'breeze' | 'rain' | 'mist',
    nightFactor: number,
    windMult: number,
    isPlaying: boolean,
  ) {
    // 1. Update Pond Koi Fish
    for (let i = 0; i < this.fishes.length; i++) {
      const f = this.fishes[i];
      const p = this.ponds[f.pondIdx % Math.max(1, this.ponds.length)];
      if (!p) continue;

      f.turnTimer -= dt;
      if (f.turnTimer <= 0) {
        f.turnTimer = 1.6 + Math.random() * 2.8;
        f.targetYaw = f.yaw + (Math.random() - 0.5) * 1.9;
      }

      // Scatter if player is inside or near pond water
      const dxP = f.x - playerPos.x;
      const dzP = f.z - playerPos.z;
      const dSq = dxP * dxP + dzP * dzP;
      if (dSq < 20 && playerPos.y < p.surfaceY + 0.5) {
        f.targetYaw = Math.atan2(dxP, dzP);
        f.speed = THREE.MathUtils.damp(f.speed, f.baseSpeed * 2.4, 6, dt);
      } else {
        f.speed = THREE.MathUtils.damp(f.speed, f.baseSpeed, 3, dt);
      }

      // Keep inside pond boundaries smoothly
      if (Math.abs(f.x - p.cx) > p.halfW - 1.3 || Math.abs(f.z - p.cz) > p.halfD - 1.3) {
        f.targetYaw = Math.atan2(p.cx - f.x, p.cz - f.z);
      }

      let diff = f.targetYaw - f.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      f.yaw += diff * (1 - Math.exp(-3.4 * dt));

      f.x += Math.sin(f.yaw) * f.speed * dt;
      f.z += Math.cos(f.yaw) * f.speed * dt;
      f.x = THREE.MathUtils.clamp(f.x, p.cx - p.halfW + 0.8, p.cx + p.halfW - 0.8);
      f.z = THREE.MathUtils.clamp(f.z, p.cz - p.halfD + 0.8, p.cz + p.halfD - 0.8);

      const wag = Math.sin(elapsed * (6 + f.speed * 3) + f.phase) * 0.36;
      _dummy.position.set(f.x, f.y + Math.sin(elapsed * 1.8 + f.phase) * 0.03, f.z);
      _dummy.rotation.set(0, f.yaw, 0);
      _dummy.scale.setScalar(f.scale);
      _dummy.updateMatrix();
      this.fishBodyMesh.setMatrixAt(i, _dummy.matrix);

      _wingLocal.position.set(0, 0, -0.24);
      _wingLocal.rotation.set(0, wag, 0);
      _wingLocal.scale.setScalar(1);
      _wingLocal.updateMatrix();
      _wingMat.multiplyMatrices(_dummy.matrix, _wingLocal.matrix);
      this.fishTailMesh.setMatrixAt(i, _wingMat);
    }
    this.fishBodyMesh.instanceMatrix.needsUpdate = true;
    this.fishTailMesh.instanceMatrix.needsUpdate = true;

    // 2. Butterflies & Dragonflies (daytime, non-rain)
    const showFlies = nightFactor < 0.65 && weatherMode !== 'rain';
    this.flyBodyMesh.visible = showFlies;
    this.flyLeftWingMesh.visible = showFlies;
    this.flyRightWingMesh.visible = showFlies;
    if (showFlies) {
      for (let i = 0; i < this.butterflies.length; i++) {
        const b = this.butterflies[i];
        const t = elapsed * (b.isDragonfly ? 1.8 : 1.05) + b.phase;
        const r = b.isDragonfly ? 2.8 : 2.1;
        const nx = b.anchorX + Math.sin(t) * r;
        const nz = b.anchorZ + Math.cos(t * 0.82) * r;
        const ny = (b.isDragonfly ? 0.58 : 1.18) + Math.sin(t * 2.3) * 0.28;

        const dx = nx - b.x;
        const dz = nz - b.z;
        if (dx * dx + dz * dz > 0.0001) {
          b.yaw = Math.atan2(dx, dz);
        }
        b.x = nx;
        b.y = ny;
        b.z = nz;

        const flap = Math.sin(elapsed * (b.isDragonfly ? 28 : 15) + b.phase) * 0.85;
        _dummy.position.set(b.x, b.y, b.z);
        _dummy.rotation.set(0, b.yaw, 0);
        _dummy.scale.setScalar(b.scale);
        _dummy.updateMatrix();
        this.flyBodyMesh.setMatrixAt(i, _dummy.matrix);

        _wingLocal.position.set(0, 0, 0);
        _wingLocal.rotation.set(0, 0, flap);
        _wingLocal.scale.setScalar(1);
        _wingLocal.updateMatrix();
        _wingMat.multiplyMatrices(_dummy.matrix, _wingLocal.matrix);
        this.flyLeftWingMesh.setMatrixAt(i, _wingMat);

        _wingLocal.rotation.set(0, 0, -flap);
        _wingLocal.updateMatrix();
        _wingMat.multiplyMatrices(_dummy.matrix, _wingLocal.matrix);
        this.flyRightWingMesh.setMatrixAt(i, _wingMat);
      }
      this.flyBodyMesh.instanceMatrix.needsUpdate = true;
      this.flyLeftWingMesh.instanceMatrix.needsUpdate = true;
      this.flyRightWingMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Assam Kites (daytime non-rain)
    const showKites = nightFactor < 0.78 && weatherMode !== 'rain';
    for (let i = 0; i < this.kites.length; i++) {
      const k = this.kites[i];
      k.group.visible = showKites;
      k.line.visible = showKites;
      if (!showKites) continue;
      const t = elapsed * 0.65 * windMult + k.phase;
      const kx = k.anchorX + Math.sin(t) * 3.8;
      const ky = 15.5 + (i % 2) * 2.2 + Math.cos(t * 1.4) * 1.4;
      const kz = k.anchorZ + Math.cos(t * 0.75) * 3.2;
      k.group.position.set(kx, ky, kz);
      k.group.rotation.set(0.32, Math.sin(t) * 0.35, Math.cos(t * 1.5) * 0.28);

      const posAttr = k.line.geometry.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(1, kx, ky - 0.3, kz);
      posAttr.needsUpdate = true;
    }

    // 4. Night Sky Lanterns (auto-spawn during dusk/night + manual bursts)
    if (nightFactor > 0.38 && weatherMode !== 'rain') {
      this.autoLanternTimer -= dt;
      if (this.autoLanternTimer <= 0) {
        this.autoLanternTimer = 2.6;
        this.launchSkyLanterns(1);
      }
    }

    let anyLantern = false;
    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      if (!l.active) continue;
      anyLantern = true;
      l.life += dt;
      if (l.life >= l.maxLife) {
        l.active = false;
        _dummy.position.set(0, -40, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.lanternMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      l.y += l.vy * dt;
      l.x += Math.sin(elapsed * 0.7 + l.driftPhase) * 0.45 * windMult * dt;
      l.z += Math.cos(elapsed * 0.55 + l.driftPhase) * 0.35 * windMult * dt;
      const fade = l.life > l.maxLife - 3 ? (l.maxLife - l.life) / 3 : Math.min(1, l.life * 1.2);
      const flicker = 0.92 + Math.sin(elapsed * 9 + l.driftPhase) * 0.08;
      _dummy.position.set(l.x, l.y, l.z);
      _dummy.rotation.set(0, elapsed * 0.4 + l.driftPhase, Math.sin(elapsed + l.driftPhase) * 0.06);
      _dummy.scale.setScalar(Math.max(0.01, fade * flicker));
      _dummy.updateMatrix();
      this.lanternMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyLantern) {
      this.lanternMesh.instanceMatrix.needsUpdate = true;
    }

    // 5. Milo the Friendly Campus Cat
    this.cat.idlePhase += dt;
    if (this.cat.following && isPlaying) {
      const targetX = playerPos.x - Math.sin(0) * 1.5;
      const targetZ = playerPos.z - 1.5;
      const dx = targetX - this.cat.x;
      const dz = targetZ - this.cat.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 2.2 && dist < 35) {
        const moveSpd = dist > 7 ? 7.4 : 4.6;
        this.cat.x += (dx / dist) * moveSpd * dt;
        this.cat.z += (dz / dist) * moveSpd * dt;
        this.cat.yaw = Math.atan2(dx, dz);
        this.cat.walkCycle += dt * 11;
        const swing = Math.sin(this.cat.walkCycle) * 0.45;
        this.cat.legs[0].rotation.x = swing;
        this.cat.legs[1].rotation.x = -swing;
        this.cat.legs[2].rotation.x = -swing;
        this.cat.legs[3].rotation.x = swing;
      } else if (dist >= 35) {
        // Snap gently near player if player fast-traveled
        this.cat.x = playerPos.x - 1.8;
        this.cat.z = playerPos.z - 1.8;
      } else {
        this.cat.legs.forEach((leg) => {
          leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, 0, 10, dt);
        });
      }
      this.cat.y = THREE.MathUtils.damp(this.cat.y, Math.max(0, playerPos.y), 8, dt);
    } else {
      // Gentle patrol around Canteen / North Courtyard plaza (-16, -12.5)
      const t = elapsed * 0.4;
      const tx = -16 + Math.cos(t) * 2.4;
      const tz = -12.5 + Math.sin(t) * 1.8;
      const dx = tx - this.cat.x;
      const dz = tz - this.cat.z;
      if (dx * dx + dz * dz > 0.0002) {
        this.cat.yaw = Math.atan2(dx, dz);
      }
      this.cat.x = tx;
      this.cat.z = tz;
      this.cat.y = 0.14;
      this.cat.walkCycle += dt * 6;
      const swing = Math.sin(this.cat.walkCycle) * 0.3;
      this.cat.legs[0].rotation.x = swing;
      this.cat.legs[1].rotation.x = -swing;
      this.cat.legs[2].rotation.x = -swing;
      this.cat.legs[3].rotation.x = swing;
    }

    this.cat.root.position.set(this.cat.x, this.cat.y, this.cat.z);
    this.cat.root.rotation.y = this.cat.yaw;
    this.cat.tailPivot.rotation.z = Math.sin(elapsed * 4.2) * 0.32;
    this.cat.headGroup.rotation.y = Math.sin(elapsed * 1.6) * 0.14;
  }

  public dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}
