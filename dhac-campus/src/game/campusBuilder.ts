import * as THREE from 'three';
import { AvatarRig, buildDelegateAvatar, createShadowDiscTexture } from './avatarBuilder';
import {
  createBarkTexture,
  createCorrugatedRoofTexture,
  createCourtyardPaverTexture,
  createFootballPitchTexture,
  createFootballTexture,
  createGrassTexture,
  createPaverBumpTexture,
  createPlasterBumpTexture,
  createPlasterTexture,
  createPondBedTexture,
  createRoadTexture,
  createSandstoneTexture,
  createSandTexture,
  createSignboardTexture,
  createVolleyballTexture,
  createWaterBumpTexture,
  createWaterTexture,
  createWoodPlankTexture,
} from './textures';
import { GOLDEN_QUILLS, LANDMARKS, NPCS } from './types';

export interface ColliderAABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY: number;
}

export interface QuillRuntime {
  id: string;
  label: string;
  mesh: THREE.Group;
  basePos: THREE.Vector3;
  collected: boolean;
}

export interface NpcRuntime {
  id: string;
  name: string;
  role: string;
  greeting: string;
  tip: string;
  anchor: THREE.Vector3;
  patrolRadius: number;
  phase: number;
  rig: AvatarRig;
}

export interface LandmarkBeacon {
  id: string;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
  pos: THREE.Vector3;
  radius: number;
}

export interface BicycleRig {
  group: THREE.Group;
  frontWheel: THREE.Mesh;
  rearWheel: THREE.Mesh;
  handlebar: THREE.Group;
  parkedPos: THREE.Vector3;
}

export interface PhysicsPropRuntime {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  homePos: THREE.Vector3;
  radius: number;
  kind: 'barrel' | 'cone';
}

export interface ChallengeRingRuntime {
  id: string;
  label: string;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  collected: boolean;
}

export interface PondZone {
  id: string;
  name: string;
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  surfaceY: number;
  bedY: number;
}

export interface BoatRig {
  group: THREE.Group;
  leftOar: THREE.Mesh;
  rightOar: THREE.Mesh;
  homePos: THREE.Vector3;
}

export interface TreePerchAnchor {
  x: number;
  y: number;
  z: number;
  kind: 'shade' | 'palm';
}

export interface CampusWorld {
  colliders: ColliderAABB[];
  pondZones: PondZone[];
  walkableSurfaces: THREE.Object3D[];
  treePerches: TreePerchAnchor[];
  quills: QuillRuntime[];
  npcs: NpcRuntime[];
  beacons: LandmarkBeacon[];
  pondWaters: THREE.Mesh[];
  lilyPads: THREE.Mesh[];
  cornerFlags: THREE.Mesh[];
  stageSpotlights: THREE.SpotLight[];
  lanternGlowMeshes: THREE.Mesh[];
  lanternLights: THREE.PointLight[];
  soccerBall: THREE.Mesh;
  volleyball: THREE.Mesh;
  bicycle: BicycleRig;
  boat: BoatRig;
  fountainPos: THREE.Vector3;
  physicsProps: PhysicsPropRuntime[];
  challengeRings: ChallengeRingRuntime[];
  flagMesh: THREE.Mesh;
  flagRestX: Float32Array;
  flagRestZ: Float32Array;
  goalTargets: THREE.Mesh[];
  scoreboardCanvas: HTMLCanvasElement;
  scoreboardTexture: THREE.CanvasTexture;
  timeTrialRing: THREE.Mesh;
  timeTrialBeam: THREE.Mesh;
  customWaypointBeam: THREE.Group;
  shadowTex: THREE.CanvasTexture;
  disposables: Array<{ dispose: () => void }>;
}

export function updateScoreboardCanvas(
  canvas: HTMLCanvasElement,
  tex: THREE.CanvasTexture,
  goals: number,
  streak: number,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#0c0a09';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASSAM FIELD SCOREBOARD', canvas.width / 2, 42);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 62px "JetBrains Mono", monospace';
  ctx.fillText(`GOALS ${goals}`, canvas.width / 2, 112);

  ctx.fillStyle = '#e7e5e4';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`STREAK ${streak}x`, canvas.width / 2, 148);
  tex.needsUpdate = true;
}

function addCollider(
  colliders: ColliderAABB[],
  cx: number,
  cz: number,
  width: number,
  depth: number,
  maxY = 8,
  minY = 0,
) {
  colliders.push({
    minX: cx - width * 0.5,
    maxX: cx + width * 0.5,
    minZ: cz - depth * 0.5,
    maxZ: cz + depth * 0.5,
    minY,
    maxY,
  });
}

function addRoadSegment(
  scene: THREE.Scene,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  width: number,
  y: number,
  roadMat: THREE.Material,
  kerbMat: THREE.Material,
  walkableSurfaces: THREE.Object3D[],
  track: <T extends { dispose: () => void }>(item: T) => T,
) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);

  // Roadbed with subtle concrete kerbs on either side
  const kerb = new THREE.Mesh(track(new THREE.BoxGeometry(width + 0.44, 0.09, len + width * 0.48)), kerbMat);
  kerb.position.set((x1 + x2) * 0.5, y - 0.01, (z1 + z2) * 0.5);
  kerb.rotation.y = angle;
  kerb.receiveShadow = true;
  kerb.userData.surfaceType = 'stone';
  scene.add(kerb);

  const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(width, 0.1, len + width * 0.44)), roadMat);
  mesh.position.set((x1 + x2) * 0.5, y, (z1 + z2) * 0.5);
  mesh.rotation.y = angle;
  mesh.receiveShadow = true;
  mesh.userData.surfaceType = 'road';
  scene.add(mesh);
  walkableSurfaces.push(mesh, kerb);
}

function addBoundaryWallSegment(
  scene: THREE.Scene,
  colliders: ColliderAABB[],
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  wallMat: THREE.Material,
  capMat: THREE.Material,
  pillarMat: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T,
) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.5) return;
  const angle = Math.atan2(dx, dz);

  const wall = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 1.65, len)), wallMat);
  wall.position.set((x1 + x2) * 0.5, 0.825, (z1 + z2) * 0.5);
  wall.rotation.y = angle;
  wall.castShadow = true;
  wall.receiveShadow = true;
  scene.add(wall);

  const coping = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.14, len)), capMat);
  coping.position.set((x1 + x2) * 0.5, 1.72, (z1 + z2) * 0.5);
  coping.rotation.y = angle;
  scene.add(coping);

  // Masonry boundary piers every ~7m for authentic Assam compound architecture
  const pierCount = Math.max(1, Math.floor(len / 7.5));
  for (let p = 0; p <= pierCount; p++) {
    const t = p / pierCount;
    const px = THREE.MathUtils.lerp(x1, x2, t);
    const pz = THREE.MathUtils.lerp(z1, z2, t);
    const pier = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 1.92, 0.68)), pillarMat);
    pier.position.set(px, 0.96, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    scene.add(pier);
  }

  const steps = Math.max(2, Math.ceil(len / 3.5));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    addCollider(colliders, THREE.MathUtils.lerp(x1, x2, t), THREE.MathUtils.lerp(z1, z2, t), 1.0, 1.0, 2.5);
  }
}

export function buildCampusWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): CampusWorld {
  const colliders: ColliderAABB[] = [];
  const walkableSurfaces: THREE.Object3D[] = [];
  const treePerches: TreePerchAnchor[] = [];
  const quills: QuillRuntime[] = [];
  const npcs: NpcRuntime[] = [];
  const beacons: LandmarkBeacon[] = [];
  const pondWaters: THREE.Mesh[] = [];
  const pondZones: PondZone[] = [];
  const lilyPads: THREE.Mesh[] = [];
  const cornerFlags: THREE.Mesh[] = [];
  const lanternGlowMeshes: THREE.Mesh[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const stageSpotlights: THREE.SpotLight[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const goalTargets: THREE.Mesh[] = [];
  let scoreboardCanvas!: HTMLCanvasElement;
  let scoreboardTexture!: THREE.CanvasTexture;
  let soccerBall!: THREE.Mesh;
  let volleyball!: THREE.Mesh;

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // High-Craft Procedural Architectural & Natural PBR Textures
  const grassTex = track(createGrassTexture(maxAnisotropy));
  grassTex.repeat.set(0.09, 0.09); // World-unit tiling for ShapeGeometry terrain
  const roadTex = track(createRoadTexture(maxAnisotropy));
  const paverTex = track(createCourtyardPaverTexture(maxAnisotropy));
  const paverBumpTex = track(createPaverBumpTexture(maxAnisotropy));
  const pitchTex = track(createFootballPitchTexture(maxAnisotropy));
  const sandTex = track(createSandTexture(maxAnisotropy));
  const volleyballTex = track(createVolleyballTexture(maxAnisotropy));
  const sandstoneTex = track(createSandstoneTexture(maxAnisotropy));
  const plasterCreamTex = track(createPlasterTexture('#ede6d8', maxAnisotropy, 3, 2));
  const plasterWarmTex = track(createPlasterTexture('#dfd2bc', maxAnisotropy, 3, 2));
  const plasterBumpTex = track(createPlasterBumpTexture(maxAnisotropy, 4, 2));
  const woodPlankTex = track(createWoodPlankTexture(maxAnisotropy));
  const barkTex = track(createBarkTexture(maxAnisotropy));
  const waterTex = track(createWaterTexture(maxAnisotropy));
  const waterBumpTex = track(createWaterBumpTexture(maxAnisotropy));
  const pondBedTex = track(createPondBedTexture(maxAnisotropy));
  const footballTex = track(createFootballTexture(maxAnisotropy));
  const greenRoofTex = track(createCorrugatedRoofTexture('#285e46', '#1b4331', maxAnisotropy));
  const tealRoofTex = track(createCorrugatedRoofTexture('#265552', '#193b39', maxAnisotropy));
  const terracottaRoofTex = track(createCorrugatedRoofTexture('#8c3b27', '#6a2a1a', maxAnisotropy));

  const gateSignTex = track(
    createSignboardTexture('DARUL HUDA ASSAM', 'OFF-CAMPUS · BAISHA-BARMARA', '#14382c', '#e2b857', maxAnisotropy),
  );
  const schoolSignTex = track(
    createSignboardTexture('DARUL HUDA MODEL SCHOOL', 'MORAL & MODERN EDUCATION', '#173e29', '#f3dea1', maxAnisotropy),
  );
  const academicSignTex = track(
    createSignboardTexture('ACADEMIC & HOSTEL BLOCK', 'CENTRAL QUADRANGLE', '#1c2430', '#e2b857', maxAnisotropy),
  );
  const masjidSignTex = track(
    createSignboardTexture('GRAND MASJID', 'DARUL HUDA ISLAMIC SANCTUARY', '#0e3d31', '#f5d27a', maxAnisotropy),
  );

  const shadowTex = track(createShadowDiscTexture());

  // Calibrated PBR Architectural Materials
  const grassMat = track(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, metalness: 0 }));
  const roadMat = track(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88, metalness: 0.03 }));
  const kerbMat = track(new THREE.MeshStandardMaterial({ color: 0xb6aea0, roughness: 0.82, metalness: 0.04 }));
  const paverMat = track(new THREE.MeshStandardMaterial({ map: paverTex, bumpMap: paverBumpTex, bumpScale: 0.035, roughness: 0.78, metalness: 0.03 }));
  const pitchMat = track(new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.88, metalness: 0 }));
  const sandMat = track(new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95, metalness: 0 }));
  const sandstoneMat = track(new THREE.MeshStandardMaterial({ map: sandstoneTex, bumpMap: plasterBumpTex, bumpScale: 0.025, color: 0xeae1cf, roughness: 0.82, metalness: 0.03 }));
  const creamWallMat = track(new THREE.MeshStandardMaterial({ map: plasterCreamTex, bumpMap: plasterBumpTex, bumpScale: 0.02, roughness: 0.84, metalness: 0.02 }));
  const warmStoneMat = track(new THREE.MeshStandardMaterial({ map: plasterWarmTex, bumpMap: plasterBumpTex, bumpScale: 0.025, roughness: 0.82, metalness: 0.04 }));
  const windowFrameMat = track(new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.68, metalness: 0.04 }));
  const chajjaMat = track(new THREE.MeshStandardMaterial({ color: 0xd6cbb6, roughness: 0.85, metalness: 0.02 }));
  const boundaryBrickMat = track(new THREE.MeshStandardMaterial({ map: plasterWarmTex, bumpMap: plasterBumpTex, bumpScale: 0.03, color: 0xded3be, roughness: 0.88 }));
  const boundaryCapMat = track(new THREE.MeshStandardMaterial({ color: 0x8f2d22, roughness: 0.74, metalness: 0.04 }));
  const schoolRoofMat = track(new THREE.MeshStandardMaterial({ map: greenRoofTex, roughness: 0.48, metalness: 0.34 }));
  const canteenRoofMat = track(new THREE.MeshStandardMaterial({ map: tealRoofTex, roughness: 0.48, metalness: 0.34 }));
  const cottageRoofMat = track(new THREE.MeshStandardMaterial({ map: terracottaRoofTex, roughness: 0.56, metalness: 0.22 }));
  const emeraldDomeMat = track(new THREE.MeshStandardMaterial({ color: 0x13594f, roughness: 0.28, metalness: 0.32 }));
  const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xd4a13e, roughness: 0.24, metalness: 0.86 }));
  const graniteMat = track(new THREE.MeshStandardMaterial({ color: 0x2c2b29, roughness: 0.42, metalness: 0.18 }));
  const darkWoodMat = track(new THREE.MeshStandardMaterial({ map: woodPlankTex, color: 0xb9987a, roughness: 0.76, metalness: 0.04 }));
  const steelRailMat = track(new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.35, metalness: 0.78 }));
  const windowGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e3348,
      roughness: 0.09,
      metalness: 0.78,
      envMapIntensity: 1.35,
    }),
  );
  const waterMat = track(
    new THREE.MeshStandardMaterial({
      map: waterTex,
      bumpMap: waterBumpTex,
      bumpScale: 0.05,
      color: 0x257478,
      roughness: 0.12,
      metalness: 0.55,
      envMapIntensity: 1.3,
      transparent: true,
      opacity: 0.76,
    }),
  );
  const pondBedMat = track(
    new THREE.MeshStandardMaterial({
      map: pondBedTex,
      roughness: 0.95,
      metalness: 0,
    }),
  );
  const bankMat = track(new THREE.MeshStandardMaterial({ color: 0x5c5141, roughness: 0.94 }));

  // 1. Extended Natural Assam Terrain with Sunken Holes for East Field & Masjid Ponds
  const pondCutouts = [
    { cx: 79, cz: 10, w: 18, d: 22 },
    { cx: 76, cz: 46, w: 16, d: 18 },
  ];
  const terrainShape = new THREE.Shape();
  terrainShape.moveTo(-340, -340);
  terrainShape.lineTo(340, -340);
  terrainShape.lineTo(340, 340);
  terrainShape.lineTo(-340, 340);
  terrainShape.closePath();

  // Note: rotateX(-PI/2) maps shape (x, y) -> world (x, 0, -y)
  pondCutouts.forEach(({ cx, cz, w, d }) => {
    const hole = new THREE.Path();
    const x0 = cx - w * 0.5;
    const x1 = cx + w * 0.5;
    const y0 = -(cz + d * 0.5);
    const y1 = -(cz - d * 0.5);
    hole.moveTo(x0, y0);
    hole.lineTo(x0, y1);
    hole.lineTo(x1, y1);
    hole.lineTo(x1, y0);
    hole.closePath();
    terrainShape.holes.push(hole);
  });

  const groundGeo = track(new THREE.ShapeGeometry(terrainShape, 1));
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, grassMat);
  ground.receiveShadow = true;
  ground.userData.surfaceType = 'grass';
  scene.add(ground);
  walkableSurfaces.push(ground);

  // =========================================================================
  // 2. EXPANDED COMPOUND BOUNDARY WALL PERIMETER (~2.3x Campus Area)
  // =========================================================================
  const boundaryLoop: Array<[number, number]> = [
    [-84, 38],
    [-84, -22],
    [-48, -22],
    [-44, -72],
    [96, -68],
    [96, -34],
    [46, -36],
    [46, -12],
    [96, -10],
    [96, 62],
    [78, 62],
    [78, 72],
    [-18, 72],
    [-18, 48],
    [-84, 47],
  ];

  for (let i = 0; i < boundaryLoop.length - 1; i++) {
    const [x1, z1] = boundaryLoop[i];
    const [x2, z2] = boundaryLoop[i + 1];
    addBoundaryWallSegment(
      scene,
      colliders,
      x1,
      z1,
      x2,
      z2,
      boundaryBrickMat,
      boundaryCapMat,
      sandstoneMat,
      track,
    );
  }

  // =========================================================================
  // 3. CAMPUS ROADS & STONE KERB WALKWAYS
  // =========================================================================
  addRoadSegment(scene, -86, 42.5, -58, 42.5, 4.6, 0.04, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -58, 42.5, -20, 38, 4.4, 0.04, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -20, 38, -12, 30, 4.2, 0.04, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -68, 42.5, -68, -18, 4.0, 0.04, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -68, 14, -48, 10.5, 4.0, 0.045, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -48, 10.5, -12, 11.5, 4.2, 0.045, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -48, 10.5, -42, -10.5, 3.6, 0.045, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -42, -10.5, -34, -10.5, 3.6, 0.045, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -12, 30, 0, 40, 3.4, 0.035, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, 0, 40, 28, 44, 3.4, 0.035, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -12, 11.5, 11, 10, 3.2, 0.035, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -14, -10, -18, -19, 2.8, 0.035, roadMat, kerbMat, walkableSurfaces, track);
  addRoadSegment(scene, -22, -24, -24, -38, 2.8, 0.035, roadMat, kerbMat, walkableSurfaces, track);

  // =========================================================================
  // 4. SUNKEN SWIMMABLE PONDS (East Field Pond & Masjid Sanctuary Pond)
  // =========================================================================
  const buildSunkenPond = (
    id: string,
    name: string,
    cx: number,
    cz: number,
    w: number,
    d: number,
    bedY = -1.25,
  ) => {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);

    // Textured silty pond floor at depth bedY
    const bed = new THREE.Mesh(track(new THREE.PlaneGeometry(w + 0.6, d + 0.6)), pondBedMat);
    bed.rotation.x = -Math.PI / 2;
    bed.position.y = bedY;
    bed.receiveShadow = true;
    g.add(bed);

    // 4 inner retaining basin walls down to bedY
    const wallH = Math.abs(bedY) + 0.28;
    const wallMidY = bedY + wallH * 0.5;
    const northWall = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.8, wallH, 0.45)), bankMat);
    northWall.position.set(0, wallMidY, -d * 0.5 - 0.18);
    const southWall = northWall.clone();
    southWall.position.z = d * 0.5 + 0.18;
    const westWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, wallH, d + 0.8)), bankMat);
    westWall.position.set(-w * 0.5 - 0.18, wallMidY, 0);
    const eastWall = westWall.clone();
    eastWall.position.x = w * 0.5 + 0.18;
    g.add(northWall, southWall, westWall, eastWall);

    // Flush stone coping strips along the 4 edges (never blocking entry!)
    const rimN = new THREE.Mesh(track(new THREE.BoxGeometry(w + 1.2, 0.14, 0.52)), warmStoneMat);
    rimN.position.set(0, 0.07, -d * 0.5 - 0.24);
    const rimS = rimN.clone();
    rimS.position.z = d * 0.5 + 0.24;
    const rimW = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.14, d + 1.2)), warmStoneMat);
    rimW.position.set(-w * 0.5 - 0.24, 0.07, 0);
    const rimE = rimW.clone();
    rimE.position.x = w * 0.5 + 0.24;
    g.add(rimN, rimS, rimW, rimE);

    // Translucent water plane at y = 0.06m so submerged player & pond bed show clearly
    const water = new THREE.Mesh(track(new THREE.PlaneGeometry(w, d)), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.06;
    g.add(water);
    pondWaters.push(water);

    pondZones.push({
      id,
      name,
      cx,
      cz,
      halfW: w * 0.5,
      halfD: d * 0.5,
      surfaceY: 0.06,
      bedY,
    });
    scene.add(g);
  };

  const buildExternalPond = (cx: number, cz: number, w: number, d: number) => {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    const bank = new THREE.Mesh(track(new THREE.BoxGeometry(w + 2.0, 0.2, d + 2.0)), bankMat);
    bank.position.y = 0.02;
    g.add(bank);
    const water = new THREE.Mesh(track(new THREE.PlaneGeometry(w, d)), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.14;
    g.add(water);
    pondWaters.push(water);
    scene.add(g);
  };

  // 1) East Field Pond (79, 10) — right behind the Big Football Field!
  buildSunkenPond('field_back_pond', 'East Field Pond', 79, 10, 18, 22, -1.24);
  // 2) Grand Masjid Sanctuary Pond (76, 46) — east of Grand Masjid!
  buildSunkenPond('masjid_back_pond', 'Masjid Sanctuary Pond', 76, 46, 16, 18, -1.24);

  // Timber Jetties on East Field Pond (68.8, 10) & Masjid Back Pond (66.8, 46)
  [
    { x: 68.8, z: 10 },
    { x: 66.8, z: 46 },
  ].forEach(({ x, z }) => {
    const jetty = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.2, 3.2)), darkWoodMat);
    jetty.position.set(x, 0.14, z);
    jetty.castShadow = true;
    jetty.receiveShadow = true;
    jetty.userData.surfaceType = 'wood';
    scene.add(jetty);
    walkableSurfaces.push(jetty);
  });

  // External surrounding ponds outside red boundary wall
  buildExternalPond(22, -84, 54, 16);
  buildExternalPond(108, -20, 26, 22);
  buildExternalPond(-54, 62, 38, 16);

  // =========================================================================
  // 4B. GATE-SIDE SAND SPORTS PLAZA & VOLLEYBALL COURT (-37, 25)
  //     (Replaces the old pond near the Main Gate & Model School)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-37, 0, 25);

    // 38m x 18m golden river-sand plaza pad
    const sandPad = new THREE.Mesh(track(new THREE.BoxGeometry(38, 0.06, 18)), sandMat);
    sandPad.position.y = 0.03;
    sandPad.receiveShadow = true;
    sandPad.userData.surfaceType = 'dirt';
    g.add(sandPad);
    walkableSurfaces.push(sandPad);

    // Flush warm-stone perimeter kerbs around the sand court
    const kerbN = new THREE.Mesh(track(new THREE.BoxGeometry(38.6, 0.12, 0.45)), warmStoneMat);
    kerbN.position.set(0, 0.06, -9.15);
    const kerbS = kerbN.clone();
    kerbS.position.z = 9.15;
    const kerbW = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.12, 18.7)), warmStoneMat);
    kerbW.position.set(-19.15, 0.06, 0);
    const kerbE = kerbW.clone();
    kerbE.position.x = 19.15;
    g.add(kerbN, kerbS, kerbW, kerbE);

    // 18m x 9m Regulation Volleyball Court Lines (white tape bands)
    const lineMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
    const courtW = 18;
    const courtD = 9;
    const lineN = new THREE.Mesh(track(new THREE.BoxGeometry(courtW, 0.02, 0.12)), lineMat);
    lineN.position.set(0, 0.065, -courtD * 0.5);
    const lineS = lineN.clone();
    lineS.position.z = courtD * 0.5;
    const lineW = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.02, courtD + 0.12)), lineMat);
    lineW.position.set(-courtW * 0.5, 0.065, 0);
    const lineE = lineW.clone();
    lineE.position.x = courtW * 0.5;
    const centerLine = lineW.clone();
    centerLine.position.x = 0;
    const attackW = lineW.clone();
    attackW.position.x = -3;
    const attackE = lineW.clone();
    attackE.position.x = 3;
    g.add(lineN, lineS, lineW, lineE, centerLine, attackW, attackE);

    // Volleyball Steel Net Posts, Top Tape & Mesh Net
    const vPostMat = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4, metalness: 0.55 }));
    const antennaMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }));
    [-5.0, 5.0].forEach((pz) => {
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.075, 2.65, 10)), vPostMat);
      post.position.set(0, 1.325, pz);
      post.castShadow = true;
      g.add(post);

      const antenna = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 6)), antennaMat);
      antenna.position.set(0, 2.35, pz * 0.9);
      g.add(antenna);
    });

    const topTape = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.09, 9.8)), lineMat);
    topTape.position.set(0, 2.43, 0);
    const bottomTape = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.06, 9.8)), lineMat);
    bottomTape.position.set(0, 1.48, 0);
    const netPanel = new THREE.Mesh(
      track(new THREE.PlaneGeometry(9.6, 0.92, 18, 4)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xe2e8f0,
          wireframe: true,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        }),
      ),
    );
    netPanel.rotation.y = Math.PI / 2;
    netPanel.position.set(0, 1.95, 0);
    g.add(topTape, bottomTape, netPanel);

    // Sideline Spectator Wooden Bench
    const vBenchSeat = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.12, 0.65)), darkWoodMat);
    vBenchSeat.position.set(0, 0.45, -7.5);
    vBenchSeat.castShadow = true;
    const vBenchL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.44, 0.55)), steelRailMat);
    vBenchL.position.set(-1.6, 0.22, -7.5);
    const vBenchR = vBenchL.clone();
    vBenchR.position.x = 1.6;
    g.add(vBenchSeat, vBenchL, vBenchR);

    addCollider(colliders, -37, 20.0, 0.45, 0.45, 3.0);
    addCollider(colliders, -37, 30.0, 0.45, 0.45, 3.0);
    addCollider(colliders, -37, 17.5, 4.2, 0.75, 1.0);
    scene.add(g);

    // Interactive Bouncing Volleyball at (-35, 0.24, 25)
    const vbMat = track(
      new THREE.MeshStandardMaterial({
        map: volleyballTex,
        roughness: 0.48,
        metalness: 0.04,
      }),
    );
    volleyball = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 16, 12)), vbMat);
    volleyball.position.set(-35, 0.24, 25);
    volleyball.castShadow = true;
    scene.add(volleyball);
  }

  // =========================================================================
  // 5. CAMPUS MAIN GATE (-84, 42.5)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-84, 0, 42.5);
    g.rotation.y = Math.PI / 2;

    [-3.6, 3.6].forEach((px) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 1.4), warmStoneMat);
      base.position.set(px, 0.275, 0);
      g.add(base);

      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 4.5, 1.05), sandstoneMat);
      pillar.position.set(px, 2.5, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      g.add(pillar);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10), emeraldDomeMat);
      cap.position.set(px, 5.0, 0);
      g.add(cap);
    });

    const header = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.35, 0.95), creamWallMat);
    header.position.set(0, 4.35, 0);
    header.castShadow = true;
    g.add(header);

    const headerCornice = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.2, 1.15), chajjaMat);
    headerCornice.position.set(0, 5.1, 0);
    g.add(headerCornice);

    const signFront = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.1),
      track(new THREE.MeshStandardMaterial({ map: gateSignTex, roughness: 0.38, metalness: 0.12 })),
    );
    signFront.position.set(0, 4.35, 0.49);
    const signBack = signFront.clone();
    signBack.position.z = -0.49;
    signBack.rotation.y = Math.PI;
    g.add(signFront, signBack);

    addCollider(colliders, -84, 38.9, 1.5, 1.5, 5);
    addCollider(colliders, -84, 46.1, 1.5, 1.5, 5);
    scene.add(g);
  }

  // =========================================================================
  // Helper: Realistic Framed Glazed Window with Concrete Chajja Sunshade
  // =========================================================================
  const addWindowBay = (
    parent: THREE.Group,
    wx: number,
    wy: number,
    wz: number,
    width: number,
    height: number,
    depthSpan: number,
    facingZ = true,
  ) => {
    const frameW = facingZ ? width + 0.18 : depthSpan + 0.08;
    const frameD = facingZ ? depthSpan + 0.08 : width + 0.18;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(frameW, height + 0.18, frameD), windowFrameMat);
    frame.position.set(wx, wy, wz);
    parent.add(frame);

    const glassW = facingZ ? width : depthSpan + 0.14;
    const glassD = facingZ ? depthSpan + 0.14 : width;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(glassW, height, glassD), windowGlassMat);
    glass.position.set(wx, wy, wz);
    parent.add(glass);

    // Architectural concrete sunshade (Chajja) above window
    const hoodW = facingZ ? width + 0.45 : depthSpan + 0.65;
    const hoodD = facingZ ? depthSpan + 0.65 : width + 0.45;
    const chajja = new THREE.Mesh(new THREE.BoxGeometry(hoodW, 0.12, hoodD), chajjaMat);
    chajja.position.set(wx, wy + height * 0.5 + 0.14, wz);
    chajja.castShadow = true;
    parent.add(chajja);
  };

  // =========================================================================
  // 6. DARUL HUDA MODEL SCHOOL (-56, 2) — Signature Green Roof & Veranda
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-56, 0, 2);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.5, 17.8), warmStoneMat);
    plinth.position.y = 0.25;
    plinth.receiveShadow = true;
    g.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(10.8, 4.8, 15.8), creamWallMat);
    body.position.y = 2.9;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Framed windows along east & west sides
    for (let z = -5.4; z <= 5.4; z += 3.6) {
      addWindowBay(g, 0, 3.0, z, 1.5, 1.65, 10.82, false);
    }

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.26, 17.6), chajjaMat);
    fascia.position.y = 5.35;
    fascia.castShadow = true;
    g.add(fascia);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(10.6, 3.1, 4), schoolRoofMat);
    roof.position.y = 6.95;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(0.88, 1, 1.25);
    roof.castShadow = true;
    g.add(roof);

    for (let z = -6; z <= 6; z += 3) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 4.8, 12), sandstoneMat);
      col.position.set(5.9, 2.9, z);
      col.castShadow = true;
      g.add(col);
    }

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 1.45),
      track(new THREE.MeshStandardMaterial({ map: schoolSignTex, roughness: 0.4 })),
    );
    sign.position.set(5.46, 4.35, 0);
    sign.rotation.y = Math.PI / 2;
    g.add(sign);

    addCollider(colliders, -56, 2, 12.2, 17.2, 8);
    scene.add(g);
  }

  // =========================================================================
  // 7. CONNECTED 3-FLOOR ACADEMIC + COURTYARD + HOSTEL (-14, -1)
  //    + FLOOR-BY-FLOOR STAIRS + STAIRCASE TO OPEN ROOFTOP TERRACE
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-14, 0, -1);

    const floor2Y = 3.75;
    const floor3Y = 7.5;
    const terraceY = 11.25;

    // Inner Courtyard Ground Floor Pavers
    const courtyardFloor = new THREE.Mesh(new THREE.BoxGeometry(38, 0.14, 16), paverMat);
    courtyardFloor.position.set(0, 0.07, 0);
    courtyardFloor.receiveShadow = true;
    courtyardFloor.userData.surfaceType = 'stone';
    g.add(courtyardFloor);
    walkableSurfaces.push(courtyardFloor);

    // Courtyard central landscaped stone bed
    const quadGarden = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.36, 2.8), warmStoneMat);
    quadGarden.position.set(0, 0.22, 0);
    quadGarden.receiveShadow = true;
    g.add(quadGarden);

    const quadGrass = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.42, 2.1), grassMat);
    quadGrass.position.set(0, 0.25, 0);
    g.add(quadGrass);

    // --- GROUND FLOOR (Floor 1: y 0 -> 3.6m) ---
    [-11.2, 11.2].forEach((wx) => {
      const f1 = new THREE.Mesh(new THREE.BoxGeometry(16.4, 3.6, 3.6), sandstoneMat);
      f1.position.set(wx, 1.8, 7.0);
      f1.castShadow = true;
      f1.receiveShadow = true;
      g.add(f1);

      for (let rx = -6; rx <= 6; rx += 3) {
        addWindowBay(g, wx + rx, 1.95, 7.0, 1.35, 1.45, 3.64, true);

        const colPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.55), warmStoneMat);
        colPlinth.position.set(wx + rx, 0.16, 9.35);
        g.add(colPlinth);

        const frontPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 3.6, 12), creamWallMat);
        frontPillar.position.set(wx + rx, 1.8, 9.35);
        frontPillar.castShadow = true;
        g.add(frontPillar);
      }
    });

    // Central Academic Portal Arch Beam
    const portalArch = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.75, 4.0), creamWallMat);
    portalArch.position.set(0, 3.22, 7.0);
    portalArch.castShadow = true;
    g.add(portalArch);

    [-11.2, 11.2].forEach((wx) => {
      const f1 = new THREE.Mesh(new THREE.BoxGeometry(16.4, 3.6, 3.6), creamWallMat);
      f1.position.set(wx, 1.8, -7.0);
      f1.castShadow = true;
      f1.receiveShadow = true;
      g.add(f1);

      for (let rx = -6; rx <= 6; rx += 3) {
        addWindowBay(g, wx + rx, 1.95, -7.0, 1.3, 1.4, 3.64, true);
      }
    });

    [-18.0, 18.0].forEach((ex) => {
      const sideF1 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 18.0), sandstoneMat);
      sideF1.position.set(ex, 1.8, 0);
      sideF1.castShadow = true;
      sideF1.receiveShadow = true;
      g.add(sideF1);
    });

    // Helper for Gallery Slabs & Balustrades (used on Floor 2 & Floor 3)
    const addGalleryBalconyRing = (slabY: number) => {
      const southBalcony = new THREE.Mesh(new THREE.BoxGeometry(40.4, 0.3, 6.8), warmStoneMat);
      southBalcony.position.set(0, slabY - 0.15, 6.2);
      southBalcony.castShadow = true;
      southBalcony.receiveShadow = true;
      southBalcony.userData.surfaceType = 'stone';
      g.add(southBalcony);
      walkableSurfaces.push(southBalcony);

      const northBalcony = new THREE.Mesh(new THREE.BoxGeometry(40.4, 0.3, 6.2), warmStoneMat);
      northBalcony.position.set(0, slabY - 0.15, -5.9);
      northBalcony.castShadow = true;
      northBalcony.receiveShadow = true;
      northBalcony.userData.surfaceType = 'stone';
      g.add(northBalcony);
      walkableSurfaces.push(northBalcony);

      [-16.9, 16.9].forEach((bx) => {
        const sideBalcony = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.3, 18.0), warmStoneMat);
        sideBalcony.position.set(bx, slabY - 0.15, 0);
        sideBalcony.castShadow = true;
        sideBalcony.receiveShadow = true;
        sideBalcony.userData.surfaceType = 'stone';
        g.add(sideBalcony);
        walkableSurfaces.push(sideBalcony);
      });

      const addRailing = (rx: number, rz: number, w: number, d: number) => {
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), steelRailMat);
        topRail.position.set(rx, slabY + 0.92, rz);
        g.add(topRail);
        const midRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), steelRailMat);
        midRail.position.set(rx, slabY + 0.48, rz);
        g.add(midRail);
        const curb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d + 0.06), chajjaMat);
        curb.position.set(rx, slabY + 0.09, rz);
        g.add(curb);
      };

      // Inner courtyard railings (with stair openings kept clear where needed)
      addRailing(0, 2.85, 22.8, 0.1);
      addRailing(0, -2.85, 22.8, 0.1);
      addRailing(-13.85, 0, 0.1, 5.7);
      addRailing(13.85, 0, 0.1, 5.7);
      addRailing(0, 9.5, 39.8, 0.1);
    };

    // Helper for Superstructure Floors (Floor 2 & Floor 3)
    const addUpperStory = (baseY: number) => {
      const midY = baseY + 1.8;

      const academicStory = new THREE.Mesh(new THREE.BoxGeometry(39.0, 3.6, 3.4), sandstoneMat);
      academicStory.position.set(0, midY, 7.0);
      academicStory.castShadow = true;
      academicStory.receiveShadow = true;
      g.add(academicStory);

      for (let rx = -16; rx <= 16; rx += 4) {
        addWindowBay(g, rx, midY + 0.1, 7.0, 1.5, 1.5, 3.44, true);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.6, 10), creamWallMat);
        col.position.set(rx, midY, 9.35);
        col.castShadow = true;
        g.add(col);
      }

      const hostelStory = new THREE.Mesh(new THREE.BoxGeometry(39.0, 3.6, 3.4), creamWallMat);
      hostelStory.position.set(0, midY, -7.0);
      hostelStory.castShadow = true;
      hostelStory.receiveShadow = true;
      g.add(hostelStory);

      for (let rx = -16; rx <= 16; rx += 4) {
        addWindowBay(g, rx, midY + 0.1, -7.0, 1.45, 1.45, 3.44, true);
      }

      [-18.0, 18.0].forEach((ex) => {
        const sideStory = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 17.4), sandstoneMat);
        sideStory.position.set(ex, midY, 0);
        sideStory.castShadow = true;
        sideStory.receiveShadow = true;
        g.add(sideStory);
      });
    };

    // --- 2ND FLOOR (3.75m -> 7.35m) ---
    addGalleryBalconyRing(floor2Y);
    addUpperStory(floor2Y);

    // --- 3RD FLOOR (7.50m -> 11.10m) ---
    addGalleryBalconyRing(floor3Y);
    addUpperStory(floor3Y);

    // --- OPEN ROOFTOP TERRACE (y = 11.25m) ---
    {
      const southTerrace = new THREE.Mesh(new THREE.BoxGeometry(40.6, 0.3, 5.0), paverMat);
      southTerrace.position.set(0, terraceY - 0.15, 7.0);
      southTerrace.castShadow = true;
      southTerrace.receiveShadow = true;
      southTerrace.userData.surfaceType = 'stone';
      g.add(southTerrace);
      walkableSurfaces.push(southTerrace);

      const northTerrace = new THREE.Mesh(new THREE.BoxGeometry(40.6, 0.3, 5.0), paverMat);
      northTerrace.position.set(0, terraceY - 0.15, -7.0);
      northTerrace.castShadow = true;
      northTerrace.receiveShadow = true;
      northTerrace.userData.surfaceType = 'stone';
      g.add(northTerrace);
      walkableSurfaces.push(northTerrace);

      [-17.5, 17.5].forEach((tx) => {
        const sideTerrace = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.3, 18.8), paverMat);
        sideTerrace.position.set(tx, terraceY - 0.15, 0);
        sideTerrace.castShadow = true;
        sideTerrace.receiveShadow = true;
        sideTerrace.userData.surfaceType = 'stone';
        g.add(sideTerrace);
        walkableSurfaces.push(sideTerrace);
      });

      // Terrace landing deck connecting top of Terrace Stair (x: -14.8..-9.8, z: -5.8..-3.0)
      const stairLanding = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 3.0), paverMat);
      stairLanding.position.set(-12.3, terraceY - 0.15, -4.4);
      stairLanding.castShadow = true;
      stairLanding.receiveShadow = true;
      stairLanding.userData.surfaceType = 'stone';
      g.add(stairLanding);
      walkableSurfaces.push(stairLanding);

      // Masonry Terrace Parapet Walls (1.05m tall with terracotta coping)
      const addParapet = (px: number, pz: number, w: number, d: number) => {
        const pWall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.02, d), creamWallMat);
        pWall.position.set(px, terraceY + 0.51, pz);
        pWall.castShadow = true;
        pWall.receiveShadow = true;
        g.add(pWall);

        const coping = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), boundaryCapMat);
        coping.position.set(px, terraceY + 1.05, pz);
        g.add(coping);
      };

      // Outer perimeter parapet
      addParapet(0, 9.4, 40.6, 0.28);
      addParapet(0, -9.4, 40.6, 0.28);
      addParapet(-20.15, 0, 0.28, 18.8);
      addParapet(20.15, 0, 0.28, 18.8);

      // Inner courtyard parapet (keeping stair landing exit clear around x: -14.8..-9.8)
      addParapet(0, 4.6, 29.6, 0.26);
      addParapet(-17.4, -4.6, 5.2, 0.26);
      addParapet(6.4, -4.6, 16.8, 0.26);
      addParapet(-14.7, 0, 0.26, 9.2);
      addParapet(14.7, 0, 0.26, 9.2);

      // Rooftop Stairwell Mumty (covered exit housing over the Terrace Stair)
      const mumtyBack = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.7, 0.25), creamWallMat);
      mumtyBack.position.set(-6.0, terraceY + 1.35, -3.0);
      mumtyBack.castShadow = true;
      const mumtyNorth = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.7, 0.25), creamWallMat);
      mumtyNorth.position.set(-6.0, terraceY + 1.35, -5.8);
      mumtyNorth.castShadow = true;
      const mumtyRoof = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.26, 3.2), cottageRoofMat);
      mumtyRoof.position.set(-6.0, terraceY + 2.78, -4.4);
      mumtyRoof.castShadow = true;
      g.add(mumtyBack, mumtyNorth, mumtyRoof);

      // Twin Rooftop Water Storage Tanks on brick plinths (East Hostel Roof)
      const tankMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.15 }));
      [11.5, 14.5].forEach((tx) => {
        const stand = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 1.8), warmStoneMat);
        stand.position.set(tx, terraceY + 0.225, -7.2);
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.75, 16), tankMat);
        tank.position.set(tx, terraceY + 1.32, -7.2);
        tank.castShadow = true;
        g.add(stand, tank);
      });

      // Central Academic Crown Dome over South Rooftop Gable
      const portalPavilion = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 4.2), sandstoneMat);
      portalPavilion.position.set(0, terraceY + 1.1, 7.2);
      portalPavilion.castShadow = true;
      g.add(portalPavilion);

      const portalDome = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        emeraldDomeMat,
      );
      portalDome.position.set(0, terraceY + 2.15, 7.2);
      portalDome.castShadow = true;
      g.add(portalDome);

      // Rooftop Terrace Shade Umbrellas & Lounge Mats
      const umbrellaMat = track(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65, side: THREE.DoubleSide }));
      const matCloth = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 }));
      [
        [11.5, 7.0],
        [-11.5, 7.0],
      ].forEach(([ux, uz]) => {
        const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), steelRailMat);
        uPole.position.set(ux, terraceY + 1.2, uz);
        const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.65, 8), umbrellaMat);
        canopy.position.set(ux, terraceY + 2.45, uz);
        canopy.castShadow = true;
        const prayerMat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 1.2), matCloth);
        prayerMat.position.set(ux, terraceY + 0.025, uz - 0.9);
        g.add(uPole, canopy, prayerMat);
      });
    }

    const academicSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.25),
      track(new THREE.MeshStandardMaterial({ map: academicSignTex, roughness: 0.4 })),
    );
    academicSign.position.set(0, 6.2, 8.76);
    g.add(academicSign);

    // --- STAIRCASES: GROUND -> 2ND FLOOR -> 3RD FLOOR -> ROOFTOP TERRACE ---
    // 1. Ground (0.14m) -> 2nd Floor (3.75m): West & East Courtyard Stairs
    const stairSteps = 12;
    for (let s = 0; s < stairSteps; s++) {
      const t = (s + 1) / stairSteps;
      const stepH = 0.14 + t * (floor2Y - 0.14);

      const stepW = new THREE.Mesh(new THREE.BoxGeometry(0.66, stepH, 2.0), warmStoneMat);
      stepW.position.set(-6.5 - s * 0.62, stepH * 0.5, 1.7);
      stepW.castShadow = true;
      stepW.receiveShadow = true;
      stepW.userData.surfaceType = 'stone';
      g.add(stepW);
      walkableSurfaces.push(stepW);

      const stepE = new THREE.Mesh(new THREE.BoxGeometry(0.66, stepH, 2.0), warmStoneMat);
      stepE.position.set(6.5 + s * 0.62, stepH * 0.5, -1.7);
      stepE.castShadow = true;
      stepE.receiveShadow = true;
      stepE.userData.surfaceType = 'stone';
      g.add(stepE);
      walkableSurfaces.push(stepE);
    }

    // 2. 2nd Floor (3.75m) -> 3rd Floor (7.50m): West Inner (S->N) & East Inner (N->S)
    for (let s = 0; s < stairSteps; s++) {
      const t = (s + 1) / stairSteps;
      const rise = t * (floor3Y - floor2Y);
      const treadY = floor2Y + rise - 0.18;

      // West inner flight at local x = -12.5, climbing z: +3.6 -> -3.6
      const wTread = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 0.68), warmStoneMat);
      wTread.position.set(-12.5, treadY, 3.5 - s * 0.65);
      wTread.castShadow = true;
      wTread.receiveShadow = true;
      wTread.userData.surfaceType = 'stone';
      g.add(wTread);
      walkableSurfaces.push(wTread);

      // East inner flight at local x = +12.5, climbing z: -3.6 -> +3.6
      const eTread = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 0.68), warmStoneMat);
      eTread.position.set(12.5, treadY, -3.5 + s * 0.65);
      eTread.castShadow = true;
      eTread.receiveShadow = true;
      eTread.userData.surfaceType = 'stone';
      g.add(eTread);
      walkableSurfaces.push(eTread);
    }

    // 3. 3rd Floor (7.50m) -> Open Rooftop Terrace (11.25m): North Hostel Terrace Stair
    // Climbs West from local x = -2.2 (y = 7.50) to local x = -9.6 (y = 11.25) at local z = -4.1
    for (let s = 0; s < stairSteps; s++) {
      const t = (s + 1) / stairSteps;
      const rise = t * (terraceY - floor3Y);
      const treadY = floor3Y + rise - 0.18;

      const tTread = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 2.0), warmStoneMat);
      tTread.position.set(-2.2 - s * 0.65, treadY, -4.1);
      tTread.castShadow = true;
      tTread.receiveShadow = true;
      tTread.userData.surfaceType = 'stone';
      g.add(tTread);
      walkableSurfaces.push(tTread);
    }

    // West Garden (-37, -1) & East Garden (+9, -1)
    [-23.2, 23.2].forEach((gx) => {
      const curb = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.36, 20), warmStoneMat);
      curb.position.set(gx, 0.18, 0);
      curb.receiveShadow = true;
      g.add(curb);

      const turf = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 0.42, 20), grassMat);
      turf.position.set(gx, 0.21, 0);
      g.add(turf);

      const bushMat = track(new THREE.MeshStandardMaterial({ color: 0x265c2e, roughness: 0.9 }));
      const flowerMat = track(new THREE.MeshStandardMaterial({ color: 0xbe4b5e, roughness: 0.75 }));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), bushMat);
        shrub.position.set(gx + Math.cos(a) * 2.4, 0.65, Math.sin(a) * 2.4);
        shrub.scale.set(1.1, 0.85, 1.0);
        g.add(shrub);
        if (i % 2 === 0) {
          const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), flowerMat);
          bloom.position.set(gx + Math.cos(a) * 2.4, 1.18, Math.sin(a) * 2.4);
          g.add(bloom);
        }
      }
    });

    // Ground Floor Colliders (minY: 0, maxY: 3.5)
    addCollider(colliders, -14 - 11.2, -1 + 7.0, 16.4, 3.6, 3.5, 0);
    addCollider(colliders, -14 + 11.2, -1 + 7.0, 16.4, 3.6, 3.5, 0);
    addCollider(colliders, -14 - 11.2, -1 - 7.0, 16.4, 3.6, 3.5, 0);
    addCollider(colliders, -14 + 11.2, -1 - 7.0, 16.4, 3.6, 3.5, 0);
    addCollider(colliders, -14 - 18.0, -1, 3.6, 18.0, 3.5, 0);
    addCollider(colliders, -14 + 18.0, -1, 3.6, 18.0, 3.5, 0);
    addCollider(colliders, -14, -1, 8.6, 2.8, 1.2, 0);

    // Floor 2 & Floor 3 Wall Colliders (minY: 3.6, maxY: 11.05) — keeps galleries walkable on both floors!
    addCollider(colliders, -14, -1 + 7.0, 39.0, 3.4, 11.05, 3.6);
    addCollider(colliders, -14, -1 - 7.0, 39.0, 3.4, 11.05, 3.6);
    addCollider(colliders, -14 - 18.0, -1, 3.4, 17.4, 11.05, 3.6);
    addCollider(colliders, -14 + 18.0, -1, 3.4, 17.4, 11.05, 3.6);

    // Rooftop Terrace Outer & Inner Parapet Colliders (minY: 11.2, maxY: 13.5)
    addCollider(colliders, -14, -1 + 9.4, 40.6, 0.4, 13.5, 11.2);
    addCollider(colliders, -14, -1 - 9.4, 40.6, 0.4, 13.5, 11.2);
    addCollider(colliders, -14 - 20.15, -1, 0.4, 18.8, 13.5, 11.2);
    addCollider(colliders, -14 + 20.15, -1, 0.4, 18.8, 13.5, 11.2);
    addCollider(colliders, -14, -1 + 4.6, 29.6, 0.4, 13.5, 11.2);
    addCollider(colliders, -14 - 17.4, -1 - 4.6, 5.2, 0.4, 13.5, 11.2);
    addCollider(colliders, -14 + 6.4, -1 - 4.6, 16.8, 0.4, 13.5, 11.2);
    addCollider(colliders, -14 - 14.7, -1, 0.4, 9.2, 13.5, 11.2);
    addCollider(colliders, -14 + 14.7, -1, 0.4, 9.2, 13.5, 11.2);

    scene.add(g);
  }

  // =========================================================================
  // 8. CANTEEN (-20, -21) — L-Shaped Teal-Green Roof Structure
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-20, 0, -21);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(17, 0.32, 12), paverMat);
    floor.position.y = 0.16;
    floor.receiveShadow = true;
    g.add(floor);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(15, 3.6, 6.2), creamWallMat);
    hall.position.set(0, 2.0, -2.0);
    hall.castShadow = true;
    hall.receiveShadow = true;
    g.add(hall);

    for (let cx = -4.5; cx <= 4.5; cx += 3) {
      addWindowBay(g, cx, 2.1, -2.0, 1.5, 1.35, 6.24, true);
    }

    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 2.3, 4), canteenRoofMat);
    mainRoof.position.set(0, 4.95, -2.0);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.scale.set(1.25, 1, 0.72);
    mainRoof.castShadow = true;
    g.add(mainRoof);

    const lWing = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.5, 5.2), creamWallMat);
    lWing.position.set(4.5, 1.95, 2.8);
    lWing.castShadow = true;
    g.add(lWing);

    const lRoof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 1.95, 4), canteenRoofMat);
    lRoof.position.set(4.5, 4.65, 2.8);
    lRoof.rotation.y = Math.PI / 4;
    lRoof.castShadow = true;
    g.add(lRoof);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.05, 1.2), darkWoodMat);
    counter.position.set(-3.2, 0.8, 2.4);
    counter.castShadow = true;
    g.add(counter);

    const samovar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.95, 14), goldMat);
    samovar.position.set(-2.0, 1.75, 2.4);
    g.add(samovar);

    addCollider(colliders, -20, -23, 15.2, 6.4, 6);
    addCollider(colliders, -15.5, -18.2, 6.0, 5.4, 6);
    addCollider(colliders, -23.2, -18.6, 5.2, 1.4, 2);
    scene.add(g);
  }

  // =========================================================================
  // 9. TOILET & OPEN BATHROOM (2, -18)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(2, 0, -18);

    const toilet = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.0, 4.2), creamWallMat);
    toilet.position.set(-2.5, 1.5, 1.5);
    toilet.castShadow = true;
    toilet.receiveShadow = true;
    g.add(toilet);

    const toiletRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.25, 4.6), warmStoneMat);
    toiletRoof.position.set(-2.5, 3.1, 1.5);
    g.add(toiletRoof);

    const bathFloor = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.16, 5.2), paverMat);
    bathFloor.position.set(3.2, 0.08, -2.5);
    bathFloor.receiveShadow = true;
    g.add(bathFloor);

    const northWall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.2, 0.35), sandstoneMat);
    northWall.position.set(3.2, 1.1, -5.0);
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 5.2), sandstoneMat);
    eastWall.position.set(7.3, 1.1, -2.5);
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 5.2), sandstoneMat);
    westWall.position.set(-0.9, 1.1, -2.5);
    g.add(northWall, eastWall, westWall);

    addCollider(colliders, -0.5, -16.5, 7.0, 4.4, 4);
    addCollider(colliders, 5.2, -20.5, 8.6, 5.2, 3);
    scene.add(g);
  }

  // =========================================================================
  // 10. NORTH FACULTY COTTAGE (-24, -48)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-24, 0, -48);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.45, 17.4), warmStoneMat);
    plinth.position.y = 0.225;
    plinth.receiveShadow = true;
    g.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(7.0, 3.8, 15.8), creamWallMat);
    body.position.y = 2.35;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    for (let z = -4.5; z <= 4.5; z += 4.5) {
      addWindowBay(g, 0, 2.4, z, 1.4, 1.45, 7.04, false);
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 2.3, 4), cottageRoofMat);
    roof.position.y = 5.4;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(0.76, 1, 1.56);
    roof.castShadow = true;
    g.add(roof);

    addCollider(colliders, -24, -48, 7.8, 16.8, 7);
    scene.add(g);
  }

  // =========================================================================
  // 11. BIG FOOTBALL FIELD (38, 10 · 50m x 34m) & SOUTH PARK (0, 52)
  // =========================================================================
  {
    const fieldMesh = new THREE.Mesh(track(new THREE.BoxGeometry(50, 0.06, 34)), pitchMat);
    fieldMesh.position.set(38, 0.03, 10);
    fieldMesh.receiveShadow = true;
    fieldMesh.userData.surfaceType = 'grass';
    scene.add(fieldMesh);
    walkableSurfaces.push(fieldMesh);

    const postMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.34, metalness: 0.55 }));
    const goalNetMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      }),
    );

    // West (15.5, 10) and East (60.5, 10) Regulation 6.2m Football Goals + Nets
    [
      { gx: 15.5, backDir: -1 },
      { gx: 60.5, backDir: 1 },
    ].forEach(({ gx, backDir }) => {
      const postN = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.45, 10), postMat);
      postN.position.set(gx, 1.225, 6.9);
      postN.castShadow = true;
      const postS = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.45, 10), postMat);
      postS.position.set(gx, 1.225, 13.1);
      postS.castShadow = true;
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 6.3, 10), postMat);
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(gx, 2.45, 10);
      crossbar.castShadow = true;

      // Rear net stanchions & mesh frame
      const backDepth = 1.65;
      const backPostN = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.35, 8), postMat);
      backPostN.position.set(gx + backDir * backDepth, 1.175, 6.9);
      const backPostS = backPostN.clone();
      backPostS.position.z = 13.1;
      const backCross = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6.2, 8), postMat);
      backCross.rotation.x = Math.PI / 2;
      backCross.position.set(gx + backDir * backDepth, 2.35, 10);

      const backNet = new THREE.Mesh(track(new THREE.PlaneGeometry(6.2, 2.35, 12, 5)), goalNetMat);
      backNet.rotation.y = Math.PI / 2;
      backNet.position.set(gx + backDir * backDepth, 1.18, 10);

      scene.add(postN, postS, crossbar, backPostN, backPostS, backCross, backNet);
    });

    // Moving Goal Bullseye Target Rings inside West (15.65) & East (60.35) goal mouths
    const targetMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.5,
        roughness: 0.3,
        metalness: 0.5,
      }),
    );
    const targetGeo = track(new THREE.TorusGeometry(0.62, 0.09, 8, 20));
    [15.65, 60.35].forEach((tx) => {
      const tMesh = new THREE.Mesh(targetGeo, targetMat);
      tMesh.position.set(tx, 1.35, 10);
      tMesh.rotation.y = Math.PI / 2;
      scene.add(tMesh);
      goalTargets.push(tMesh);
    });

    // North Sideline 3D Digital Scoreboard Stand (38, 0, -9.5) facing South toward pitch
    scoreboardCanvas = document.createElement('canvas');
    scoreboardCanvas.width = 512;
    scoreboardCanvas.height = 176;
    scoreboardTexture = track(new THREE.CanvasTexture(scoreboardCanvas));
    scoreboardTexture.colorSpace = THREE.SRGBColorSpace;
    scoreboardTexture.anisotropy = maxAnisotropy;
    updateScoreboardCanvas(scoreboardCanvas, scoreboardTexture, 0, 0);

    const sbPostGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 3.2, 8));
    const sbPostL = new THREE.Mesh(sbPostGeo, postMat);
    sbPostL.position.set(36.1, 1.6, -9.5);
    const sbPostR = new THREE.Mesh(sbPostGeo, postMat);
    sbPostR.position.set(39.9, 1.6, -9.5);
    const sbHousing = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.8, 1.85, 0.34)),
      track(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.5 })),
    );
    sbHousing.position.set(38, 2.9, -9.5);
    sbHousing.castShadow = true;
    const sbScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.45, 1.54)),
      track(new THREE.MeshBasicMaterial({ map: scoreboardTexture })),
    );
    sbScreen.position.set(38, 2.9, -9.31);
    scene.add(sbPostL, sbPostR, sbHousing, sbScreen);
    addCollider(colliders, 38, -9.5, 4.9, 0.9, 4);

    // North Sideline Team & Spectator Benches along Big Football Field
    [25, 51].forEach((bx) => {
      const fBenchSeat = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 0.72), darkWoodMat);
      fBenchSeat.position.set(bx, 0.46, -8.5);
      fBenchSeat.castShadow = true;
      const fBenchBack = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.45, 0.1), darkWoodMat);
      fBenchBack.position.set(bx, 0.75, -8.82);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.65), steelRailMat);
      legL.position.set(bx - 2.2, 0.225, -8.5);
      const legR = legL.clone();
      legR.position.x = bx + 2.2;
      scene.add(fBenchSeat, fBenchBack, legL, legR);
      addCollider(colliders, bx, -8.5, 5.4, 0.9, 1.2);
    });

    const ballMat = track(
      new THREE.MeshStandardMaterial({
        map: footballTex,
        roughness: 0.42,
        metalness: 0.06,
      }),
    );
    soccerBall = new THREE.Mesh(track(new THREE.SphereGeometry(0.36, 18, 14)), ballMat);
    soccerBall.position.set(38, 0.36, 10);
    soccerBall.castShadow = true;
    scene.add(soccerBall);

    // 4 Big Football Field Corner Flags
    const cornerFlagMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6, side: THREE.DoubleSide }));
    [
      [15, -5],
      [61, -5],
      [15, 25],
      [61, 25],
    ].forEach(([fx, fz]) => {
      const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 6), postMat);
      fPole.position.set(fx, 0.775, fz);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.28), cornerFlagMat);
      cloth.position.set(fx + 0.22, 1.4, fz);
      scene.add(fPole, cloth);
      cornerFlags.push(cloth);
    });

    // South Park & Garden (0, 52)
    const parkPad = new THREE.Mesh(track(new THREE.BoxGeometry(24, 0.08, 18)), paverMat);
    parkPad.position.set(0, 0.04, 52);
    parkPad.receiveShadow = true;
    parkPad.userData.surfaceType = 'stone';
    scene.add(parkPad);
    walkableSurfaces.push(parkPad);

    const parkTurf = new THREE.Mesh(track(new THREE.BoxGeometry(20, 0.12, 14)), grassMat);
    parkTurf.position.set(0, 0.06, 52);
    parkTurf.receiveShadow = true;
    parkTurf.userData.surfaceType = 'grass';
    scene.add(parkTurf);
    walkableSurfaces.push(parkTurf);

    [-7, 7].forEach((bx) => {
      const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.72), darkWoodMat);
      benchSeat.position.set(bx, 0.46, 52);
      benchSeat.castShadow = true;
      const benchBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.1), darkWoodMat);
      benchBack.position.set(bx, 0.75, 52.32);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.65), steelRailMat);
      legL.position.set(bx - 1.0, 0.225, 52);
      const legR = legL.clone();
      legR.position.x = bx + 1.0;
      scene.add(benchSeat, benchBack, legL, legR);
      addCollider(colliders, bx, 52, 2.4, 1.0, 1);
    });
  }

  // =========================================================================
  // 12. GRAND MASJID (44, 48) — 4-Minaret + Central Dome Sanctuary
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(44, 0, 48);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.75, 21.4), warmStoneMat);
    plinth.position.y = 0.375;
    plinth.receiveShadow = true;
    g.add(plinth);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(15.5, 7.6, 15.5), creamWallMat);
    hall.position.y = 4.55;
    hall.castShadow = true;
    hall.receiveShadow = true;
    g.add(hall);

    // Masjid Windows along North/South/East facades
    [-4.2, 0, 4.2].forEach((off) => {
      addWindowBay(g, off, 4.6, 0, 1.6, 2.6, 15.56, true);
      addWindowBay(g, 0, 4.6, off, 1.6, 2.6, 15.56, false);
    });

    const corniceBand = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.36, 16.2), chajjaMat);
    corniceBand.position.y = 8.45;
    g.add(corniceBand);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 2.1, 20), sandstoneMat);
    drum.position.y = 9.5;
    drum.castShadow = true;
    g.add(drum);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(4.6, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      emeraldDomeMat,
    );
    dome.position.y = 10.4;
    dome.castShadow = true;
    g.add(dome);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.2, 12), goldMat);
    spire.position.y = 16.0;
    g.add(spire);

    [
      [-7.6, -7.6],
      [7.6, -7.6],
      [-7.6, 7.6],
      [7.6, 7.6],
    ].forEach(([mx, mz]) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.4, 2.3), sandstoneMat);
      base.position.set(mx, 1.45, mz);
      g.add(base);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 1.05, 13.5, 16), creamWallMat);
      shaft.position.set(mx, 7.45, mz);
      shaft.castShadow = true;
      g.add(shaft);

      const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.05, 0.48, 16), goldMat);
      balcony.position.set(mx, 12.1, mz);
      g.add(balcony);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 12), emeraldDomeMat);
      cap.position.set(mx, 14.35, mz);
      g.add(cap);
    });

    const portico = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.5, 6.4), sandstoneMat);
    portico.position.set(-8.5, 3.45, 0);
    portico.castShadow = true;
    g.add(portico);

    const masjidSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.3),
      track(new THREE.MeshStandardMaterial({ map: masjidSignTex, roughness: 0.4 })),
    );
    masjidSign.position.set(-9.95, 5.05, 0);
    masjidSign.rotation.y = -Math.PI / 2;
    g.add(masjidSign);

    if (!isSoftwareGl) {
      const spot = new THREE.SpotLight(0xfbbf24, 0, 32, Math.PI / 4, 0.5, 1.5);
      spot.position.set(-14, 12, 0);
      spot.target.position.set(0, 4, 0);
      g.add(spot, spot.target);
      stageSpotlights.push(spot);
    }

    addCollider(colliders, 44, 48, 18.2, 18.2, 16);
    scene.add(g);
  }

  // Grand Masjid Wudu (Ablution) Octagonal Stone Fountain Courtyard (30, 55)
  const fountainPos = new THREE.Vector3(30, 1.35, 55);
  {
    const fg = new THREE.Group();
    fg.position.set(30, 0, 55);
    const basin = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.8, 0.65, 8)), warmStoneMat);
    basin.position.y = 0.325;
    basin.castShadow = true;
    basin.receiveShadow = true;
    const poolWater = new THREE.Mesh(track(new THREE.CylinderGeometry(2.25, 2.25, 0.06, 16)), waterMat);
    poolWater.position.y = 0.56;
    const centerPillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.38, 1.35, 10)), sandstoneMat);
    centerPillar.position.y = 0.75;
    const upperBowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.75, 0.35, 0.24, 12)), goldMat);
    upperBowl.position.y = 1.35;
    fg.add(basin, poolWater, centerPillar, upperBowl);
    scene.add(fg);
    addCollider(colliders, 30, 55, 4.8, 4.8, 2);
  }

  // =========================================================================
  // 13. ORGANIC ASSAM BROADLEAF SHADE TREES & ARECA PALMS + LANTERN POSTS
  // =========================================================================
  const shadeTreeCoords: Array<[number, number]> = [
    [-76, 30],
    [-62, 26],
    [-16, 35],
    [-8, 61],
    [10, 61],
    [24, 62],
    [-34, -26],
    [-10, -56],
    [16, -24],
    [66, -12],
    [-74, -14],
    [64, -56],
    [24, -58],
    [-38, -60],
  ];

  const palmCoords: Array<[number, number]> = [
    [-60, 36],
    [-14, 44],
    [18, 50],
    [-36, -42],
    [6, -54],
    [12, -14],
    [66, 28],
    [-74, 8],
    [16, 32],
    [42, -50],
    [82, -52],
  ];

  const barkMat = track(new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.94 }));
  const canopyMatDark = track(new THREE.MeshStandardMaterial({ color: 0x264d28, roughness: 0.88 }));
  const canopyMatMid = track(new THREE.MeshStandardMaterial({ color: 0x336332, roughness: 0.86 }));
  const palmFrondMat = track(new THREE.MeshStandardMaterial({ color: 0x3b6e34, roughness: 0.82, side: THREE.DoubleSide }));

  // Layered multi-cluster organic shade trees (4 clusters per canopy — no toy spheres!)
  const shadeTrunkGeo = track(new THREE.CylinderGeometry(0.24, 0.42, 4.4, 8));
  const shadeClusterGeo = track(new THREE.DodecahedronGeometry(1.75, 1));
  const shadeTrunks = new THREE.InstancedMesh(shadeTrunkGeo, barkMat, shadeTreeCoords.length);
  const shadeClusters = new THREE.InstancedMesh(shadeClusterGeo, canopyMatDark, shadeTreeCoords.length * 4);
  shadeTrunks.castShadow = true;
  shadeClusters.castShadow = true;

  const dummy = new THREE.Object3D();
  const clusterOffsets: Array<[number, number, number, number]> = [
    [0, 5.6, 0, 1.15],
    [-1.1, 4.9, 0.7, 0.85],
    [1.1, 5.0, -0.5, 0.88],
    [0.1, 4.8, -1.0, 0.82],
  ];
  shadeTreeCoords.forEach(([tx, tz], idx) => {
    const sc = 0.88 + (idx % 4) * 0.11;
    treePerches.push({ x: tx, y: 6.95 * sc, z: tz, kind: 'shade' });
    dummy.position.set(tx, 2.2 * sc, tz);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    shadeTrunks.setMatrixAt(idx, dummy.matrix);

    clusterOffsets.forEach(([ox, oy, oz, cScale], cIdx) => {
      const angle = idx * 0.9;
      const rx = ox * Math.cos(angle) - oz * Math.sin(angle);
      const rz = ox * Math.sin(angle) + oz * Math.cos(angle);
      dummy.position.set(tx + rx * sc, oy * sc, tz + rz * sc);
      dummy.rotation.set(cIdx * 0.4, angle + cIdx, 0);
      dummy.scale.set(sc * cScale * 1.1, sc * cScale * 0.82, sc * cScale * 1.1);
      dummy.updateMatrix();
      shadeClusters.setMatrixAt(idx * 4 + cIdx, dummy.matrix);
    });

    addCollider(colliders, tx, tz, 0.9, 0.9, 7);
  });
  shadeTrunks.instanceMatrix.needsUpdate = true;
  shadeClusters.instanceMatrix.needsUpdate = true;
  shadeTrunks.computeBoundingSphere();
  shadeClusters.computeBoundingSphere();
  scene.add(shadeTrunks, shadeClusters);

  // Slender Assam Areca Palms with radiating arched frond blades
  const palmTrunkGeo = track(new THREE.CylinderGeometry(0.11, 0.18, 7.2, 8));
  const frondGeo = track(new THREE.ConeGeometry(0.42, 2.3, 4));
  const palmTrunks = new THREE.InstancedMesh(palmTrunkGeo, barkMat, palmCoords.length);
  const palmFronds = new THREE.InstancedMesh(frondGeo, palmFrondMat, palmCoords.length * 6);
  palmTrunks.castShadow = true;
  palmFronds.castShadow = true;

  palmCoords.forEach(([px, pz], idx) => {
    const sc = 0.9 + (idx % 3) * 0.12;
    treePerches.push({ x: px, y: 7.45 * sc, z: pz, kind: 'palm' });
    dummy.position.set(px, 3.6 * sc, pz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    palmTrunks.setMatrixAt(idx, dummy.matrix);

    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2 + idx * 0.4;
      dummy.position.set(
        px + Math.cos(a) * 0.95 * sc,
        7.05 * sc,
        pz + Math.sin(a) * 0.95 * sc,
      );
      dummy.rotation.set(0, -a, -Math.PI * 0.36);
      dummy.scale.set(sc * 0.55, sc, sc * 0.25);
      dummy.updateMatrix();
      palmFronds.setMatrixAt(idx * 6 + f, dummy.matrix);
    }
    addCollider(colliders, px, pz, 0.65, 0.65, 8);
  });
  palmTrunks.instanceMatrix.needsUpdate = true;
  palmFronds.instanceMatrix.needsUpdate = true;
  palmTrunks.computeBoundingSphere();
  palmFronds.computeBoundingSphere();
  scene.add(palmTrunks, palmFronds);

  // Extra subtle foliage shrubs near Model School & Cottage
  const extraBushGeo = track(new THREE.DodecahedronGeometry(0.75, 1));
  const extraBushes = new THREE.InstancedMesh(extraBushGeo, canopyMatMid, 6);
  [
    [-49, 8],
    [-49, -4],
    [-19, -44],
    [-19, -51],
    [-10, 12],
    [-18, 12],
  ].forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.5, bz);
    dummy.rotation.set(0, i, 0);
    dummy.scale.set(1.2, 0.78, 1.1);
    dummy.updateMatrix();
    extraBushes.setMatrixAt(i, dummy.matrix);
  });
  extraBushes.instanceMatrix.needsUpdate = true;
  scene.add(extraBushes);

  // Pathway Lantern Posts
  const lanternCoords: Array<[number, number]> = [
    [-76, 39],
    [-56, 38],
    [-37, 36],
    [-18, 36],
    [-46, 12],
    [-22, 12],
    [-4, 12],
    [-14, -12],
    [24, 46],
    [13, -8],
    [63, -8],
  ];
  const postMat = track(new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.45, metalness: 0.72 }));
  lanternCoords.forEach(([lx, lz], idx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.2, 10), postMat);
    post.position.set(lx, 1.6, lz);
    post.castShadow = true;
    scene.add(post);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 10),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xfbbf24,
          emissiveIntensity: 0.25,
          roughness: 0.25,
        }),
      ),
    );
    bulb.position.set(lx, 3.35, lz);
    scene.add(bulb);
    lanternGlowMeshes.push(bulb);

    if (!isSoftwareGl && idx % 2 === 0) {
      const pl = new THREE.PointLight(0xfbbf24, 0, 20, 2);
      pl.position.set(lx, 3.3, lz);
      scene.add(pl);
      lanternLights.push(pl);
    }
  });

  // Architectural building sconces
  const sconceMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.2,
      roughness: 0.3,
    }),
  );
  const buildingLanterns: Array<[number, number, number]> = [
    [-17, 3.2, 8.3],
    [-11, 3.2, 8.3],
    [-17, 6.9, 8.3],
    [-11, 6.9, 8.3],
    [-17, 10.6, 8.3],
    [-11, 10.6, 8.3],
    [-14, 3.2, -3.7],
    [-50.5, 3.1, 2.0],
    [-23.2, 2.8, -19.2],
    [-20.2, 2.8, -46.0],
    [35.5, 3.8, 45.2],
    [35.5, 3.8, 50.8],
  ];
  buildingLanterns.forEach(([sx, sy, sz]) => {
    const sconce = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.38, 0.2)), sconceMat);
    sconce.position.set(sx, sy, sz);
    scene.add(sconce);
    lanternGlowMeshes.push(sconce);
  });

  // =========================================================================
  // 14. ARCHITECTURAL GRANITE/BRASS WAYPOINT PEDESTALS, 12 CRESTS & NPCs
  // =========================================================================
  LANDMARKS.forEach((lm) => {
    const bx = lm.x + lm.spawnOffset.x;
    const bz = lm.z + lm.spawnOffset.z;

    // Subtle flush brass ground medallion ring
    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(0.95, 1.15, 36)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xd97706,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.55,
        }),
      ),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(bx, 0.16, bz);
    scene.add(ring);

    // Architectural Stone & Brass Info Plinth offset cleanly beside walk spot
    const px = bx + 1.35;
    const pz = bz - 0.6;
    const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.3, 1.15, 12)), graniteMat);
    plinth.position.set(px, 0.58, pz);
    plinth.castShadow = true;
    scene.add(plinth);

    const beam = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.2, 0.22, 0.22, 14)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.88,
        }),
      ),
    );
    beam.position.set(px, 1.24, pz);
    scene.add(beam);

    beacons.push({
      id: lm.id,
      ring,
      beam,
      pos: new THREE.Vector3(bx, 0, bz),
      radius: lm.radius,
    });
  });

  const quillCoreMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0x92400e,
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );
  const quillRimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.28,
      metalness: 0.85,
    }),
  );

  GOLDEN_QUILLS.forEach((qDef) => {
    const qGroup = new THREE.Group();
    qGroup.position.set(qDef.x, qDef.y, qDef.z);

    // Refined Rotating Brass Campus Medallion Crest
    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 16), quillCoreMat);
    medallion.rotation.x = Math.PI / 2;
    medallion.castShadow = true;
    qGroup.add(medallion);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 24), quillRimMat);
    qGroup.add(rim);

    scene.add(qGroup);
    quills.push({
      id: qDef.id,
      label: qDef.label,
      mesh: qGroup,
      basePos: new THREE.Vector3(qDef.x, qDef.y, qDef.z),
      collected: false,
    });
  });

  NPCS.forEach((npc, idx) => {
    const rig = buildDelegateAvatar(npc.robeColor, '#d4a13e', shadowTex);
    rig.root.position.set(npc.x, 0, npc.z);
    scene.add(rig.root);
    npcs.push({
      id: npc.id,
      name: npc.name,
      role: npc.role,
      greeting: npc.greeting,
      tip: npc.tip,
      anchor: new THREE.Vector3(npc.x, 0, npc.z),
      patrolRadius: npc.patrolRadius,
      phase: idx * 1.4,
      rig,
    });
  });

  // =========================================================================
  // 15. POND LILY PADS, ROWABLE BOAT, CEREMONIAL FLAG, TELESCOPE, BIKE & PROPS
  // =========================================================================
  // Water-lily pads & lotus flowers across East Field Pond (79, 10) & Masjid Pond (76, 46)
  const lilyMat = track(new THREE.MeshStandardMaterial({ color: 0x2f6b36, roughness: 0.72 }));
  const lotusMat = track(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 }));
  [
    [76, 6],
    [82, 13],
    [73, 17],
    [74, 41],
    [80, 50],
  ].forEach(([lx, lz], idx) => {
    const pad = new THREE.Mesh(track(new THREE.CylinderGeometry(0.65, 0.65, 0.04, 14)), lilyMat);
    pad.position.set(lx, 0.08, lz);
    scene.add(pad);
    lilyPads.push(pad);
    if (idx % 2 === 0) {
      const lotus = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 0.22, 6)), lotusMat);
      lotus.position.set(lx, 0.18, lz);
      scene.add(lotus);
    }
  });

  // Rowable Wooden Country Boat (Sampan) moored beside East Field Pond Jetty
  const boatHome = new THREE.Vector3(73, 0.06, 10);
  const boatGroup = new THREE.Group();
  boatGroup.position.copy(boatHome);
  boatGroup.rotation.y = Math.PI * 0.5;
  const hull = new THREE.Mesh(track(new THREE.BoxGeometry(1.25, 0.38, 2.8)), darkWoodMat);
  hull.position.y = 0.06;
  hull.castShadow = true;
  const seatBench = new THREE.Mesh(track(new THREE.BoxGeometry(1.05, 0.08, 0.4)), sandstoneMat);
  seatBench.position.set(0, 0.28, 0);
  const oarGeo = track(new THREE.CylinderGeometry(0.035, 0.055, 1.85, 6));
  const leftOar = new THREE.Mesh(oarGeo, darkWoodMat);
  leftOar.position.set(-0.72, 0.24, 0);
  leftOar.rotation.z = Math.PI * 0.34;
  const rightOar = new THREE.Mesh(oarGeo, darkWoodMat);
  rightOar.position.set(0.72, 0.24, 0);
  rightOar.rotation.z = -Math.PI * 0.34;
  boatGroup.add(hull, seatBench, leftOar, rightOar);
  scene.add(boatGroup);

  const boat: BoatRig = {
    group: boatGroup,
    leftOar,
    rightOar,
    homePos: boatHome,
  };

  // Ceremonial Academic Plaza Flagpole (-14, 0, 14.5) with wind-animated cloth mesh
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.11, 9.2, 10)), steelRailMat);
  pole.position.set(-14, 4.6, 14.5);
  pole.castShadow = true;
  scene.add(pole);

  const poleFinial = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 8)), goldMat);
  poleFinial.position.set(-14, 9.25, 14.5);
  scene.add(poleFinial);

  const flagGeo = track(new THREE.PlaneGeometry(2.5, 1.45, 10, 4));
  flagGeo.translate(1.25, 0, 0);
  const flagMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(-14, 8.2, 14.5);
  flagMesh.castShadow = true;
  scene.add(flagMesh);

  const flagPosAttr = flagGeo.attributes.position;
  const flagRestX = new Float32Array(flagPosAttr.count);
  const flagRestZ = new Float32Array(flagPosAttr.count);
  for (let i = 0; i < flagPosAttr.count; i++) {
    flagRestX[i] = flagPosAttr.getX(i);
    flagRestZ[i] = flagPosAttr.getZ(i);
  }

  // Rooftop Brass Telescope on Academic 3rd-Floor Rooftop Terrace (-14, 11.25, 7.6)
  {
    const tGroup = new THREE.Group();
    tGroup.position.set(-14, 11.25, 7.6);
    const tripod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.38, 1.25, 6)), graniteMat);
    tripod.position.y = 0.62;
    tGroup.add(tripod);
    const barrel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.14, 1.15, 12)), goldMat);
    barrel.position.set(0, 1.32, 0);
    barrel.rotation.x = Math.PI / 2 - 0.18;
    tGroup.add(barrel);
    scene.add(tGroup);
  }

  // Rideable Campus Bicycle parked along Main Gate Avenue (-72, 0, 40.4)
  const parkedPos = new THREE.Vector3(-72, 0, 40.4);
  const bikeGroup = new THREE.Group();
  bikeGroup.position.copy(parkedPos);
  bikeGroup.rotation.y = Math.PI / 2;

  const tireMat = track(new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.78 }));
  const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.6 }));

  const wheelGeo = track(new THREE.TorusGeometry(0.36, 0.055, 8, 20));
  const rearWheel = new THREE.Mesh(wheelGeo, tireMat);
  rearWheel.rotation.y = Math.PI / 2;
  rearWheel.position.set(0, 0.4, -0.55);
  rearWheel.castShadow = true;

  const frontWheel = new THREE.Mesh(wheelGeo, tireMat);
  frontWheel.rotation.y = Math.PI / 2;
  frontWheel.position.set(0, 0.4, 0.55);
  frontWheel.castShadow = true;

  const crossbar = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.08, 1.05)), frameMat);
  crossbar.position.set(0, 0.78, 0);
  const seatPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8)), steelRailMat);
  seatPost.position.set(0, 0.68, -0.3);
  const saddle = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.06, 0.28)), darkWoodMat);
  saddle.position.set(0, 0.96, -0.32);

  const handlebar = new THREE.Group();
  handlebar.position.set(0, 0.9, 0.48);
  const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.48, 8)), steelRailMat);
  stem.position.y = -0.18;
  const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8)), steelRailMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 0.06;
  handlebar.add(stem, bar);

  bikeGroup.add(rearWheel, frontWheel, crossbar, seatPost, saddle, handlebar);
  scene.add(bikeGroup);

  const bicycle: BicycleRig = {
    group: bikeGroup,
    frontWheel,
    rearWheel,
    handlebar,
    parkedPos,
  };

  // Pushable Rigid-Body Physics Props (Big Field Cones + Canteen Wooden Barrels)
  const physicsProps: PhysicsPropRuntime[] = [];
  const coneMat = track(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.48 }));
  const coneGeo = track(new THREE.ConeGeometry(0.32, 0.68, 12));
  [
    [24, 2],
    [52, 2],
    [24, 18],
    [52, 18],
  ].forEach(([cx, cz]) => {
    const mesh = new THREE.Mesh(coneGeo, coneMat);
    mesh.position.set(cx, 0.34, cz);
    mesh.castShadow = true;
    scene.add(mesh);
    physicsProps.push({
      mesh,
      pos: new THREE.Vector3(cx, 0.34, cz),
      vel: new THREE.Vector3(),
      homePos: new THREE.Vector3(cx, 0.34, cz),
      radius: 0.35,
      kind: 'cone',
    });
  });

  const barrelGeo = track(new THREE.CylinderGeometry(0.42, 0.42, 0.92, 14));
  [
    [-25, -14],
    [-16, -13],
    [-21, 18],
  ].forEach(([bx, bz]) => {
    const mesh = new THREE.Mesh(barrelGeo, darkWoodMat);
    mesh.position.set(bx, 0.46, bz);
    mesh.castShadow = true;
    scene.add(mesh);
    physicsProps.push({
      mesh,
      pos: new THREE.Vector3(bx, 0.46, bz),
      vel: new THREE.Vector3(),
      homePos: new THREE.Vector3(bx, 0.46, bz),
      radius: 0.44,
      kind: 'barrel',
    });
  });

  // 3 Bonus Aerial Challenge Rings (Volleyball Net Leap, Big Football Field Center, Rooftop Terrace Arch)
  const challengeRings: ChallengeRingRuntime[] = [];
  const ringMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.75,
    }),
  );
  [
    { id: 'ring_volleyball', label: 'Volleyball Net Leap Ring', x: -37, y: 2.9, z: 25 },
    { id: 'ring_field', label: 'Midfield Sprint Ring', x: 38, y: 1.85, z: 10 },
    { id: 'ring_terrace', label: 'Rooftop Terrace Sky Ring', x: -26, y: 12.75, z: 6.0 },
  ].forEach((r) => {
    const mesh = new THREE.Mesh(track(new THREE.TorusGeometry(0.95, 0.08, 10, 28)), ringMat.clone());
    mesh.position.set(r.x, r.y, r.z);
    scene.add(mesh);
    challengeRings.push({
      id: r.id,
      label: r.label,
      mesh,
      pos: new THREE.Vector3(r.x, r.y, r.z),
      collected: false,
    });
  });

  // Time-Trial Active Checkpoint Ring & Sky Beam
  const timeTrialRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.1, 0.13, 10, 32)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.9,
      }),
    ),
  );
  timeTrialRing.position.set(-70, 2.1, 41);
  timeTrialRing.visible = false;
  scene.add(timeTrialRing);

  const timeTrialBeam = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.35, 0.85, 26, 14, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  timeTrialBeam.position.set(-46, 13, 34);
  timeTrialBeam.visible = false;
  scene.add(timeTrialBeam);

  // Custom 3D Map Waypoint Beam
  const customWaypointBeam = new THREE.Group();
  const wpRing = new THREE.Mesh(
    track(new THREE.RingGeometry(1.1, 1.45, 32)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      }),
    ),
  );
  wpRing.rotation.x = -Math.PI / 2;
  wpRing.position.y = 0.18;
  const wpPillar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.22, 0.55, 36, 12, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  wpPillar.position.y = 18;
  customWaypointBeam.add(wpRing, wpPillar);
  customWaypointBeam.visible = false;
  scene.add(customWaypointBeam);

  return {
    colliders,
    pondZones,
    walkableSurfaces,
    treePerches,
    quills,
    npcs,
    beacons,
    pondWaters,
    lilyPads,
    cornerFlags,
    stageSpotlights,
    lanternGlowMeshes,
    lanternLights,
    soccerBall,
    volleyball,
    bicycle,
    boat,
    fountainPos,
    physicsProps,
    challengeRings,
    flagMesh,
    flagRestX,
    flagRestZ,
    goalTargets,
    scoreboardCanvas,
    scoreboardTexture,
    timeTrialRing,
    timeTrialBeam,
    customWaypointBeam,
    shadowTex,
    disposables,
  };
}
