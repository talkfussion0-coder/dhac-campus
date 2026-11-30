import * as THREE from 'three';

export type GroundSurfaceType = 'grass' | 'dirt' | 'road' | 'stone' | 'wood';

interface FootprintSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  isLeft: boolean;
  life: number;
  maxLife: number;
  baseScale: number;
  color: THREE.Color;
}

const SURFACE_COLORS: Record<GroundSurfaceType, number> = {
  grass: 0x263b1c,
  dirt: 0x6c5132,
  road: 0x262b35,
  stone: 0x484d57,
  wood: 0x4a311f,
};

const WET_PRINT_COLOR = 0x16222e;

const _dummy = new THREE.Object3D();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3(0, -1, 0);
const _raycaster = new THREE.Raycaster();

function build3DFootprintGeometry(): THREE.BufferGeometry {
  // Forefoot sole silhouette (-Y maps to +Z toe forward after rotateX(-PI/2))
  const forefoot = new THREE.Shape();
  forefoot.moveTo(-0.048, -0.02);
  forefoot.quadraticCurveTo(-0.068, -0.095, -0.045, -0.142);
  forefoot.quadraticCurveTo(0, -0.168, 0.045, -0.142);
  forefoot.quadraticCurveTo(0.068, -0.095, 0.046, -0.02);
  forefoot.quadraticCurveTo(0.036, 0.015, -0.036, 0.015);
  forefoot.closePath();

  // Separate raised heel pad
  const heel = new THREE.Shape();
  heel.moveTo(-0.04, 0.038);
  heel.quadraticCurveTo(-0.046, 0.095, -0.034, 0.132);
  heel.quadraticCurveTo(0, 0.148, 0.034, 0.132);
  heel.quadraticCurveTo(0.046, 0.095, 0.04, 0.038);
  heel.closePath();

  const geo = new THREE.ExtrudeGeometry([forefoot, heel], {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export class FootprintSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly maxCount: number;
  private readonly slots: FootprintSlot[] = [];
  private cursor = 0;

  constructor(scene: THREE.Scene, maxCount = 96) {
    this.maxCount = maxCount;
    const geo = build3DFootprintGeometry();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.02,
      transparent: true,
      opacity: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    this.mesh = new THREE.InstancedMesh(geo, mat, maxCount);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;

    for (let i = 0; i < maxCount; i++) {
      this.slots.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        yaw: 0,
        isLeft: i % 2 === 0,
        life: 0,
        maxLife: 8,
        baseScale: 1,
        color: new THREE.Color(SURFACE_COLORS.grass),
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      this.mesh.setColorAt(i, this.slots[i].color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
  }

  public spawnStep(
    x: number,
    playerY: number,
    z: number,
    yaw: number,
    isLeft: boolean,
    wet: boolean,
    sprinting: boolean,
    walkableSurfaces: THREE.Object3D[],
    fallbackY: number,
  ) {
    // Lateral offset perpendicular to player facing direction
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const side = isLeft ? -0.14 : 0.14;
    const fx = x + rightX * side;
    const fz = z + rightZ * side;

    let hitY = fallbackY;
    let surfaceType: GroundSurfaceType = 'grass';

    if (walkableSurfaces.length > 0) {
      _rayOrigin.set(fx, playerY + 0.85, fz);
      _raycaster.set(_rayOrigin, _rayDir);
      _raycaster.far = 2.2;
      const hits = _raycaster.intersectObjects(walkableSurfaces, false);
      if (hits.length > 0) {
        hitY = hits[0].point.y;
        const tag = hits[0].object.userData?.surfaceType as GroundSurfaceType | undefined;
        if (tag && tag in SURFACE_COLORS) {
          surfaceType = tag;
        }
      }
    }

    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % this.maxCount;

    slot.active = true;
    slot.x = fx;
    slot.y = hitY + 0.004;
    slot.z = fz;
    slot.yaw = yaw + (isLeft ? 0.085 : -0.085);
    slot.isLeft = isLeft;
    slot.life = 0;
    slot.maxLife = wet ? 9.5 : 7.5;
    slot.baseScale = sprinting ? 1.08 : 0.96;

    if (wet) {
      slot.color.setHex(WET_PRINT_COLOR);
    } else {
      slot.color.setHex(SURFACE_COLORS[surfaceType]);
    }
    this.mesh.setColorAt(this.cursor === 0 ? this.maxCount - 1 : this.cursor - 1, slot.color);
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }

    const idx = this.cursor === 0 ? this.maxCount - 1 : this.cursor - 1;
    _dummy.position.set(slot.x, slot.y, slot.z);
    _dummy.rotation.set(0, slot.yaw, 0);
    _dummy.scale.set(slot.baseScale, slot.baseScale, slot.baseScale);
    _dummy.updateMatrix();
    this.mesh.setMatrixAt(idx, _dummy.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public update(dt: number) {
    let dirty = false;
    for (let i = 0; i < this.maxCount; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        dirty = true;
        continue;
      }

      const fadeStart = s.maxLife * 0.65;
      if (s.life > fadeStart) {
        const t = (s.life - fadeStart) / (s.maxLife - fadeStart);
        const fade = Math.max(0.01, 1 - t);
        _dummy.position.set(s.x, s.y - t * 0.008, s.z);
        _dummy.rotation.set(0, s.yaw, 0);
        _dummy.scale.set(
          s.baseScale * (0.4 + 0.6 * fade),
          s.baseScale * fade,
          s.baseScale * (0.4 + 0.6 * fade),
        );
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        dirty = true;
      }
    }
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public clear() {
    for (let i = 0; i < this.maxCount; i++) {
      this.slots[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
