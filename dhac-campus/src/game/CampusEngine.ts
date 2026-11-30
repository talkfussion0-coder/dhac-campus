import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AvatarRig, buildDelegateAvatar } from './avatarBuilder';
import { campusAudio } from './audio';
import { CampusBirdSystem } from './birdSystem';
import { CampusNatureSystem } from './natureSystem';
import { buildCampusWorld, CampusWorld, PondZone, updateScoreboardCanvas } from './campusBuilder';
import { FootprintSystem } from './footprintSystem';
import {
  ActivePrompt,
  BadgeId,
  CameraMode,
  CustomWaypoint,
  GamePhase,
  getCurrentScheduleSlot,
  GraphicsQuality,
  LANDMARKS,
  PhotoFilter,
  TIME_TRIAL_GATES,
  WeatherMode,
} from './types';

// Pre-allocated math helpers outside the render loop (zero GC)
const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _skyTarget = new THREE.Color();
const _zenithTarget = new THREE.Color();
const _hemiSkyTarget = new THREE.Color();
const _hemiGroundTarget = new THREE.Color();
const _sunColorTarget = new THREE.Color();
const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _sunDir = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _tourPos = new THREE.Vector3();
const _tourLook = new THREE.Vector3();

const TOUR_WAYPOINTS: Array<{ pos: [number, number, number]; label: string }> = [
  { pos: [-78, 13, 42], label: 'Main Gate Avenue & Entrance Arch' },
  { pos: [-37, 11, 25], label: 'Gate-Side Sand Plaza & Volleyball Court' },
  { pos: [-56, 12, 2], label: 'Darul Huda Model School' },
  { pos: [-14, 18, 12], label: '3-Floor Academic-Hostel & Rooftop Terrace' },
  { pos: [-20, 11, -21], label: 'Teal-Roofed Campus Canteen' },
  { pos: [-24, 12, -48], label: 'North Faculty Cottage & Orchards' },
  { pos: [38, 17, 10], label: 'Big Assam Football Field & Scoreboard' },
  { pos: [77, 13, 10], label: 'East Field Pond & Sampan Dock' },
  { pos: [44, 17, 48], label: 'Grand Masjid Sanctuary & Four Minarets' },
];

interface SkyKeyframe {
  hour: number;
  sky: number;
  zenith: number;
  hemiSky: number;
  hemiGround: number;
  sunColor: number;
  sunInt: number;
  hemiInt: number;
  fog: number;
  lanternGlow: number;
  lanternInt: number;
  spotInt: number;
  exposure: number;
}

const SKY_KEYFRAMES: SkyKeyframe[] = [
  { hour: 0.0, sky: 0x0b152a, zenith: 0x040814, hemiSky: 0x26395e, hemiGround: 0x111827, sunColor: 0x93c5fd, sunInt: 0.52, hemiInt: 0.52, fog: 0.0068, lanternGlow: 2.9, lanternInt: 22, spotInt: 60, exposure: 0.98 },
  { hour: 4.75, sky: 0x15223e, zenith: 0x080f24, hemiSky: 0x3b4b75, hemiGround: 0x1c2333, sunColor: 0xa5b4fc, sunInt: 0.56, hemiInt: 0.55, fog: 0.0066, lanternGlow: 2.5, lanternInt: 18, spotInt: 50, exposure: 1.0 },
  { hour: 5.8, sky: 0xee9c78, zenith: 0x4b6a9b, hemiSky: 0xfed7aa, hemiGround: 0x5c4d44, sunColor: 0xfb923c, sunInt: 1.42, hemiInt: 0.78, fog: 0.0058, lanternGlow: 1.1, lanternInt: 8, spotInt: 18, exposure: 1.05 },
  { hour: 7.5, sky: 0xfde8c8, zenith: 0x5ea2d8, hemiSky: 0xdbeafe, hemiGround: 0x7c6a4f, sunColor: 0xfff1d6, sunInt: 2.15, hemiInt: 0.9, fog: 0.005, lanternGlow: 0.25, lanternInt: 0, spotInt: 0, exposure: 1.08 },
  { hour: 12.5, sky: 0xd0ebf9, zenith: 0x2f7ec4, hemiSky: 0xe0f2fe, hemiGround: 0x6c7a52, sunColor: 0xffffff, sunInt: 2.48, hemiInt: 0.98, fog: 0.0041, lanternGlow: 0.15, lanternInt: 0, spotInt: 0, exposure: 1.06 },
  { hour: 16.25, sky: 0xf6d8ae, zenith: 0x4b87c2, hemiSky: 0xe0e7ff, hemiGround: 0x7c6a4f, sunColor: 0xfde68a, sunInt: 2.04, hemiInt: 0.86, fog: 0.0049, lanternGlow: 0.4, lanternInt: 0, spotInt: 0, exposure: 1.08 },
  { hour: 17.75, sky: 0xd1725c, zenith: 0x384374, hemiSky: 0xfdba74, hemiGround: 0x433238, sunColor: 0xf97316, sunInt: 1.48, hemiInt: 0.7, fog: 0.0062, lanternGlow: 1.9, lanternInt: 15, spotInt: 38, exposure: 1.04 },
  { hour: 19.0, sky: 0x1d2b4c, zenith: 0x0b1226, hemiSky: 0x435687, hemiGround: 0x1f2937, sunColor: 0xa5b4fc, sunInt: 0.68, hemiInt: 0.56, fog: 0.0068, lanternGlow: 2.7, lanternInt: 20, spotInt: 55, exposure: 0.99 },
  { hour: 20.5, sky: 0x0d162c, zenith: 0x050916, hemiSky: 0x283b63, hemiGround: 0x111827, sunColor: 0x93c5fd, sunInt: 0.52, hemiInt: 0.52, fog: 0.0068, lanternGlow: 2.9, lanternInt: 22, spotInt: 60, exposure: 0.98 },
  { hour: 24.0, sky: 0x0b152a, zenith: 0x040814, hemiSky: 0x26395e, hemiGround: 0x111827, sunColor: 0x93c5fd, sunInt: 0.52, hemiInt: 0.52, fog: 0.0068, lanternGlow: 2.9, lanternInt: 22, spotInt: 60, exposure: 0.98 },
];

const PHOTO_CSS_FILTERS: Record<PhotoFilter, string> = {
  natural: 'none',
  golden: 'sepia(0.18) saturate(1.22) contrast(1.06) brightness(1.03)',
  crisp: 'contrast(1.14) saturate(1.15) brightness(1.02)',
  vintage: 'sepia(0.34) contrast(1.08) brightness(0.97)',
};

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

interface RippleSlot {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
}

interface CloudLobe {
  clusterIdx: number;
  ox: number;
  oy: number;
  oz: number;
  sx: number;
  sy: number;
  sz: number;
}

interface CloudCluster {
  x: number;
  y: number;
  z: number;
  speed: number;
}

interface RainDrop {
  x: number;
  y: number;
  z: number;
  speed: number;
}

interface DustMote {
  x: number;
  y: number;
  z: number;
  phase: number;
}

export interface EngineCallbacks {
  onPromptChange: (prompt: ActivePrompt | null) => void;
  onQuillCollect: (id: string, label: string) => void;
  onChallengeRingCollect: (id: string, label: string) => void;
  onInteract: (prompt: ActivePrompt) => void;
  onActivityNotice: (title: string, detail: string, tone?: 'emerald' | 'amber' | 'sky') => void;
  onBikeStateChange: (riding: boolean) => void;
  onTelemetryUpdate: (zoneLabel: string, speedKmh: number) => void;
  onToggleMap: () => void;
  onTogglePause: () => void;
  onToggleDock: () => void;
  onPhaseStartShortcut: () => void;
  onTimeUpdate: (hours: number) => void;
  onGoalScored: () => void;
  onToggleTorchShortcut: () => void;
  onCycleCameraShortcut: () => void;
  onToggleAutoTimeShortcut: () => void;
  onToggleCleanViewShortcut: () => void;
  onCapturePhotoShortcut: () => void;
  onUnlockBadge: (badgeId: BadgeId) => void;
  onTimeTrialUpdate: (active: boolean, gateIdx: number, elapsedSec: number, finishedSec?: number) => void;
  onTourCaptionChange: (caption: string | null) => void;
  onUmbrellaStateChange: (open: boolean) => void;
  onCatFollowChange: (following: boolean) => void;
  onGoalStreakBonus: (goals: number, streak: number, bullseye: boolean) => void;
  onScheduleTransition: (title: string, activity: string) => void;
  onToggleCodexShortcut: () => void;
}

const GATE_SPAWN = new THREE.Vector3(-79, 0, 42.5);

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uHorizonColor;
  uniform vec3 uZenithColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunStrength;
  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);
    float curve = pow(h, 0.55);
    vec3 skyCol = mix(uHorizonColor, uZenithColor, curve);

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunGlow = pow(sunDot, 12.0) * 0.42 * uSunStrength;
    float sunCore = pow(sunDot, 180.0) * 0.9 * uSunStrength;
    skyCol += uSunColor * (sunGlow + sunCore);

    gl_FragColor = vec4(skyCol, 1.0);
  }
`;

export class CampusEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: CampusWorld;
  private playerRig: AvatarRig;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private envRT: THREE.WebGLRenderTarget;

  private isSoftwareGl: boolean;
  private graphicsQuality: GraphicsQuality = 'high';
  private weatherMode: WeatherMode = 'clear';
  private photoFilter: PhotoFilter = 'natural';
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private phase: GamePhase = 'TITLE';
  private timeHours = 7.5;
  private autoCycle = true;
  private cycleSpeed = 1;
  private lastReportedMinute = -1;
  private cameraMode: CameraMode = 'follow';
  private stampedIds = new Set<string>();

  private skyDomeMesh: THREE.Mesh;
  private skyShaderMat: THREE.ShaderMaterial;
  private sunMesh: THREE.Mesh;
  private sunGlowMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private starsPoints: THREE.Points;
  private starsMat: THREE.PointsMaterial;
  private fireflyMesh: THREE.InstancedMesh;
  private fireflyAnchors: Array<{ x: number; y: number; z: number; phase: number }> = [];
  private nightFactor = 0;

  private cloudMesh: THREE.InstancedMesh;
  private cloudMat: THREE.MeshStandardMaterial;
  private cloudClusters: CloudCluster[] = [];
  private cloudLobes: CloudLobe[] = [];

  private birdSystem: CampusBirdSystem;
  private natureSystem: CampusNatureSystem;
  private footprints: FootprintSystem;

  private rainMesh: THREE.InstancedMesh;
  private rainDrops: RainDrop[] = [];
  private rainRippleTimer = 0;
  private lightningTimer = 6.5;
  private lightningFlash = 0;

  private moteMesh: THREE.InstancedMesh;
  private motes: DustMote[] = [];

  private ripples: RippleSlot[] = [];

  private torchEnabled = false;
  private torchLight: THREE.SpotLight | null = null;
  private torchOrb: THREE.Mesh;

  // Glider Umbrella / Monsoon Parasol
  private umbrellaGroup: THREE.Group;
  private umbrellaOpen = false;

  // Player Physics & Locomotion
  private playerPos = GATE_SPAWN.clone();
  private playerVelX = 0;
  private playerVelZ = 0;
  private playerVelY = 0;
  private playerYaw = Math.PI / 2;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private walkCycle = 0;
  private squashY = 1;
  private speedBoostTimer = 0;
  private waveTimer = 0;
  private footprintDist = 0;
  private nextFootLeft = true;
  private wetFeetTimer = 0;

  // Pond Submersion, Boat, Bicycle, Bench, Telescope & Pebble Skip states
  private activePond: PondZone | null = null;
  private wasInPond = false;
  private pondRippleTimer = 0;
  private stepParticleTimer = 0;
  private fountainTimer = 0;
  private telemetryTimer = 0;

  private isBoating = false;
  private isRidingBike = false;
  private bikeSteer = 0;
  private bikeLean = 0;
  private seatedBench: { x: number; z: number } | null = null;
  private panoramaTimer = 0;
  private skipStoneMesh: THREE.Mesh;
  private skipStoneActive = false;
  private skipStonePos = new THREE.Vector3();
  private skipStoneVel = new THREE.Vector3();
  private skipBouncesLeft = 0;

  // 3D Football, Volleyball & Scoreboard State
  private ballPos = new THREE.Vector3(38, 0.36, 10);
  private ballVel = new THREE.Vector3(0, 0, 0);
  private goalResetTimer = 0;
  private goalsCount = 0;
  private goalStreak = 0;

  private vballPos = new THREE.Vector3(-35, 0.24, 25);
  private vballVel = new THREE.Vector3(0, 0, 0);
  private vballPrevSide = 1;
  private vballRallyCooldown = 0;

  // Time Trial Race State
  private timeTrialActive = false;
  private ttGateIdx = 0;
  private ttElapsed = 0;
  private ttUiTimer = 0;

  // Drone & Guided Spline Tour Camera State
  private dronePos = new THREE.Vector3(-62, 18, 42);
  private droneVel = new THREE.Vector3();
  private tourActive = false;
  private tourProgress = 0;
  private tourCurve: THREE.CatmullRomCurve3;
  private lastTourCaption = '';
  private customWaypoint: CustomWaypoint | null = null;
  private lastScheduleTitle = '';

  private camYaw = -Math.PI / 2;
  private camPitch = 0.36;
  private camDist = 11.5;
  private lookSensitivity = 1.0;
  private camCurrentPos = new THREE.Vector3(-68, 18, 48);
  private camCurrentLook = new THREE.Vector3(-14, 3, 10);
  private activeCameraPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  private heldKeys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;

  private currentPromptKey = '';
  private currentPrompt: ActivePrompt | null = null;

  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private readonly particleCount = 96;
  private elapsed = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    // Clear any leftover canvas elements from prior mounts before creating the renderer
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    const createRenderer = (): THREE.WebGLRenderer => {
      try {
        return new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: 'high-performance',
        });
      } catch {
        return new THREE.WebGLRenderer({
          antialias: false,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        });
      }
    };

    this.renderer = createRenderer();
    this.isSoftwareGl = (() => {
      const gl = this.renderer.getContext();
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.applyRendererQualitySettings();
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xfde8c8);
    this.fog = new THREE.FogExp2(0xfde8c8, 0.005);
    this.scene.fog = this.fog;

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.25, 420);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Procedural Atmospheric Sky Dome Shader
    this.skyShaderMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: {
        uHorizonColor: { value: new THREE.Color(0xfde8c8) },
        uZenithColor: { value: new THREE.Color(0x5ea2d8) },
        uSunDir: { value: new THREE.Vector3(0.6, 0.4, 0.2).normalize() },
        uSunColor: { value: new THREE.Color(0xfff1d6) },
        uSunStrength: { value: 1.0 },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDomeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(250, 24, 16),
      this.skyShaderMat,
    );
    this.scene.add(this.skyDomeMesh);

    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x7c6a4f, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.15);
    this.sunLight.position.set(45, 62, 40);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 260;
    const d = 108;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.world = buildCampusWorld(this.scene, maxAniso, this.isSoftwareGl);

    this.playerRig = buildDelegateAvatar('#0f766e', '#f59e0b', this.world.shadowTex);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);

    // Handheld Night Lantern / Torch attached to right arm
    const torchOrbGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const torchOrbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    this.torchOrb = new THREE.Mesh(torchOrbGeo, torchOrbMat);
    this.torchOrb.position.set(0, -0.58, 0.1);
    this.torchOrb.visible = false;
    this.playerRig.rightArmPivot.add(this.torchOrb);

    if (!this.isSoftwareGl) {
      this.torchLight = new THREE.SpotLight(0xffefc2, 0, 32, Math.PI / 4.2, 0.58, 1.25);
      this.scene.add(this.torchLight, this.torchLight.target);
    }

    // Glider Umbrella / Monsoon Parasol attached to player right arm
    this.umbrellaGroup = new THREE.Group();
    const uShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 1.15, 6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 }),
    );
    uShaft.position.y = 0.56;
    const uCanopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.06, 0.36, 8),
      new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        roughness: 0.55,
        side: THREE.DoubleSide,
      }),
    );
    uCanopy.position.y = 1.08;
    const uRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.03, 0.032, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4, metalness: 0.3 }),
    );
    uRim.rotation.x = Math.PI / 2;
    uRim.position.y = 0.91;
    this.umbrellaGroup.add(uShaft, uCanopy, uRim);
    this.umbrellaGroup.position.set(0.02, -0.52, 0.14);
    this.umbrellaGroup.rotation.x = Math.PI * 0.44;
    this.umbrellaGroup.visible = false;
    this.playerRig.rightArmPivot.add(this.umbrellaGroup);

    // Guided Campus Tour Spline Curve
    this.tourCurve = new THREE.CatmullRomCurve3(
      TOUR_WAYPOINTS.map((w) => new THREE.Vector3(w.pos[0], w.pos[1], w.pos[2])),
      true,
      'catmullrom',
      0.5,
    );

    // Celestial Sun Disc + Halo, Moon, Starfield
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false }),
    );
    this.sunGlowMesh = new THREE.Mesh(
      new THREE.SphereGeometry(9.2, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        fog: false,
      }),
    );
    this.sunMesh.add(this.sunGlowMesh);
    this.scene.add(this.sunMesh);

    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xf1f5f9, fog: false }),
    );
    this.scene.add(this.moonMesh);

    const starCount = 240;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.12 + Math.random() * 0.88);
      const r = 178;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    this.starsMat = new THREE.PointsMaterial({
      color: 0xf8fafc,
      size: 1.7,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.starsPoints = new THREE.Points(starGeo, this.starsMat);
    this.scene.add(this.starsPoints);

    // Drifting Volumetric-Style 3D Cloud Clusters
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.86,
      fog: false,
    });
    this.cloudMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(3.8, 1),
      this.cloudMat,
      24,
    );
    this.cloudMesh.frustumCulled = false;
    for (let c = 0; c < 8; c++) {
      this.cloudClusters.push({
        x: -110 + c * 30 + (Math.random() - 0.5) * 14,
        y: 44 + (c % 3) * 5.5,
        z: -60 + (c % 4) * 38 + (Math.random() - 0.5) * 10,
        speed: 1.4 + (c % 3) * 0.45,
      });
      for (let l = 0; l < 3; l++) {
        this.cloudLobes.push({
          clusterIdx: c,
          ox: (l - 1) * 4.2,
          oy: l === 1 ? 1.1 : -0.3,
          oz: (l % 2 === 0 ? 1 : -1) * 1.1,
          sx: l === 1 ? 1.45 : 1.05,
          sy: l === 1 ? 0.92 : 0.72,
          sz: 1.1,
        });
      }
    }
    this.scene.add(this.cloudMesh);

    // Low-Poly Assam Birds around Campus Ponds & Trees + Temporary 3D Footprints + Nature Ecosystem
    this.birdSystem = new CampusBirdSystem(
      this.scene,
      this.world.pondZones,
      this.world.treePerches,
      (rx, rz, surfaceY) => this.spawnPondRipple(rx, rz, surfaceY),
    );
    this.natureSystem = new CampusNatureSystem(this.scene, this.world.pondZones);
    this.footprints = new FootprintSystem(this.scene, 96);

    // Monsoon Rain Streaks Pool
    const rainCount = 320;
    this.rainMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.014, 0.014, 1.35, 4),
      new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.48,
      }),
      rainCount,
    );
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    for (let i = 0; i < rainCount; i++) {
      this.rainDrops.push({
        x: (Math.random() - 0.5) * 48,
        y: Math.random() * 24,
        z: (Math.random() - 0.5) * 48,
        speed: 24 + Math.random() * 10,
      });
    }
    this.scene.add(this.rainMesh);

    // Sunlit Pollen Motes / Pond Mist Wisps
    const moteCount = 36;
    this.moteMesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.09, 0),
      new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
        transparent: true,
        opacity: 0.45,
      }),
      moteCount,
    );
    this.moteMesh.frustumCulled = false;
    for (let i = 0; i < moteCount; i++) {
      this.motes.push({
        x: -45 + Math.random() * 110,
        y: 0.8 + Math.random() * 4.5,
        z: -35 + Math.random() * 85,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.scene.add(this.moteMesh);

    // Expanding Pond Water Ripple Pool (16 instances for multi-pond splashes)
    const rippleGeo = new THREE.RingGeometry(0.2, 0.34, 24);
    rippleGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.ripples.push({ mesh, active: false, life: 0, maxLife: 1.15 });
    }

    // Skipped Pond Pebble Projectile Mesh
    this.skipStoneMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.13, 0),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 }),
    );
    this.skipStoneMesh.visible = false;
    this.scene.add(this.skipStoneMesh);

    // Night Fireflies around Ponds & Park
    const ffCount = 28;
    const ffGeo = new THREE.OctahedronGeometry(0.1, 0);
    const ffMat = new THREE.MeshBasicMaterial({ color: 0xd9f99d });
    this.fireflyMesh = new THREE.InstancedMesh(ffGeo, ffMat, ffCount);
    this.fireflyMesh.frustumCulled = false;
    for (let i = 0; i < ffCount; i++) {
      const zone = i < 10 ? 0 : i < 20 ? 1 : 2;
      const ax =
        zone === 0
          ? 79 + (Math.random() - 0.5) * 16
          : zone === 1
          ? 76 + (Math.random() - 0.5) * 14
          : (Math.random() - 0.5) * 20;
      const az =
        zone === 0
          ? 10 + (Math.random() - 0.5) * 18
          : zone === 1
          ? 46 + (Math.random() - 0.5) * 16
          : 52 + (Math.random() - 0.5) * 14;
      const ay = 0.7 + Math.random() * 1.8;
      this.fireflyAnchors.push({ x: ax, y: ay, z: az, phase: Math.random() * Math.PI * 2 });
      _dummy.position.set(ax, -30, az);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.fireflyMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.fireflyMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.fireflyMesh);

    // Particle Burst Pool
    const pGeo = new THREE.OctahedronGeometry(0.16, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.particleCount);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        color: new THREE.Color(0xfbbf24),
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, this.particles[i].color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private applyRendererQualitySettings() {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    if (this.graphicsQuality === 'high') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.15));
      this.renderer.shadowMap.enabled = true;
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);

    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private handleContextRestored = () => {
    if (!this.disposed) {
      this.clock.start();
      this.tick();
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.applyRendererQualitySettings();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (e.code === 'Enter' && this.phase === 'TITLE') {
        this.callbacks.onPhaseStartShortcut();
      }
      return;
    }

    if (this.phase === 'TITLE') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.callbacks.onPhaseStartShortcut();
      }
      return;
    }

    if (e.code === 'Escape') {
      e.preventDefault();
      this.callbacks.onTogglePause();
      return;
    }

    if (e.code === 'KeyM' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onToggleMap();
      return;
    }

    if (e.code === 'KeyH' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onToggleDock();
      return;
    }

    if (e.code === 'KeyU' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onToggleCleanViewShortcut();
      return;
    }

    if (e.code === 'KeyC' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onToggleCodexShortcut();
      return;
    }

    if (e.code === 'KeyP' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onCapturePhotoShortcut();
      return;
    }

    if (this.phase !== 'PLAYING') return;

    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      if (this.seatedBench) {
        this.standUpFromBench();
      } else if (!this.isGrounded && !this.isBoating && !this.isRidingBike && this.cameraMode !== 'drone') {
        this.toggleUmbrella();
      } else {
        this.jumpBufferTimer = 0.14;
      }
    }

    if (e.code === 'KeyL' && !e.repeat) {
      e.preventDefault();
      this.toggleUmbrella();
    }

    if (e.code === 'KeyE' && !e.repeat) {
      e.preventDefault();
      this.triggerInteract();
    }

    if (e.code === 'KeyF' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onToggleTorchShortcut();
    }

    if (e.code === 'KeyG' && !e.repeat) {
      e.preventDefault();
      this.triggerWave();
    }

    if (e.code === 'KeyB' && !e.repeat) {
      e.preventDefault();
      this.toggleBicycle();
    }

    if (e.code === 'KeyK' && !e.repeat) {
      e.preventDefault();
      this.ringBicycleBell();
    }

    if (e.code === 'KeyV' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onCycleCameraShortcut();
    }

    if (e.code === 'KeyR' && !e.repeat) {
      e.preventDefault();
      this.recenterCamera();
    }

    if (e.code === 'KeyT' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onToggleAutoTimeShortcut();
    }

    this.heldKeys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = () => {
    this.heldKeys.clear();
    this.activeCameraPointerId = null;
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.phase !== 'PLAYING') return;
    if (this.activeCameraPointerId === null) {
      this.activeCameraPointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
    campusAudio.unlock();
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.activeCameraPointerId !== e.pointerId || this.phase !== 'PLAYING') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    const sens = (e.pointerType === 'touch' ? 0.0072 : 0.0055) * this.lookSensitivity;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * (sens * 0.8), 0.12, 1.08);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.activeCameraPointerId === e.pointerId) {
      this.activeCameraPointerId = null;
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.phase !== 'PLAYING') return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 6.5, 24);
  };

  public setPhase(phase: GamePhase) {
    this.phase = phase;
    if (phase !== 'PLAYING') {
      this.heldKeys.clear();
    }
  }

  public setAvatarRobeColor(hex: string, accentHex: string) {
    this.playerRig.robeMat.color.set(hex);
    this.playerRig.accentMat.color.set(accentHex);
  }

  public setTimeHours(hours: number) {
    this.timeHours = ((hours % 24) + 24) % 24;
    this.lastReportedMinute = -1;
    this.callbacks.onTimeUpdate(this.timeHours);
  }

  public setAutoCycle(enabled: boolean) {
    this.autoCycle = enabled;
  }

  public setCycleSpeed(speed: number) {
    this.cycleSpeed = speed;
  }

  public setWeatherMode(mode: WeatherMode) {
    this.weatherMode = mode;
    this.rainMesh.visible = mode === 'rain';
    if (mode === 'rain' && !this.umbrellaOpen && !this.isBoating && !this.isRidingBike) {
      this.setUmbrellaOpen(true);
    }
  }

  public setCameraFov(fov: number) {
    this.camera.fov = THREE.MathUtils.clamp(fov, 35, 85);
    this.camera.updateProjectionMatrix();
  }

  public setLookSensitivity(val: number) {
    this.lookSensitivity = THREE.MathUtils.clamp(val, 0.25, 3.0);
  }

  public setGuidedTour(active: boolean) {
    this.tourActive = active;
    if (active) {
      this.tourProgress = 0;
      this.lastTourCaption = '';
    } else {
      this.callbacks.onTourCaptionChange(null);
    }
  }

  public launchSkyLanterns() {
    this.natureSystem.launchSkyLanterns(12, this.playerPos.x, this.playerPos.z);
    campusAudio.playLanternRelease();
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.8, this.playerPos.z, 0xfbbf24, 12);
    this.callbacks.onActivityNotice(
      'Sky Lanterns Released',
      'Twelve warm Fanoos lanterns rise into the Assam sky.',
      'amber',
    );
  }

  public setUmbrellaOpen(open: boolean) {
    this.umbrellaOpen = open;
    this.umbrellaGroup.visible = open;
    this.callbacks.onUmbrellaStateChange(open);
    campusAudio.playUmbrellaOpen();
  }

  public toggleUmbrella() {
    if (this.phase !== 'PLAYING') return;
    if (this.isBoating || this.isRidingBike) return;
    this.setUmbrellaOpen(!this.umbrellaOpen);
  }

  public startTimeTrial() {
    this.timeTrialActive = true;
    this.ttGateIdx = 0;
    this.ttElapsed = 0;
    const gate = TIME_TRIAL_GATES[0];
    this.world.timeTrialRing.position.set(gate.x, 2.1, gate.z);
    this.world.timeTrialBeam.position.set(gate.x, 13, gate.z);
    this.world.timeTrialRing.visible = true;
    this.world.timeTrialBeam.visible = true;
    this.callbacks.onTimeTrialUpdate(true, 0, 0);
    campusAudio.playCheckpoint();
    this.callbacks.onActivityNotice(
      'Campus Time Trial Started',
      `Race through 8 glowing gates! First: ${gate.label}`,
      'sky',
    );
  }

  public stopTimeTrial() {
    this.timeTrialActive = false;
    this.world.timeTrialRing.visible = false;
    this.world.timeTrialBeam.visible = false;
    this.callbacks.onTimeTrialUpdate(false, 0, 0);
  }

  public setCustomWaypoint(wp: CustomWaypoint | null) {
    this.customWaypoint = wp;
    if (wp) {
      this.world.customWaypointBeam.position.set(wp.x, 0, wp.z);
      this.world.customWaypointBeam.visible = true;
      this.spawnBurst(wp.x, 1.2, wp.z, 0x10b981, 16);
    } else {
      this.world.customWaypointBeam.visible = false;
    }
  }

  public setAmbienceEnabled(enabled: boolean) {
    campusAudio.setAmbienceEnabled(enabled);
  }

  public setPhotoFilter(filter: PhotoFilter) {
    this.photoFilter = filter;
    this.renderer.domElement.style.filter = PHOTO_CSS_FILTERS[filter];
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    this.graphicsQuality = quality;
    this.applyRendererQualitySettings();
    if (!this.isSoftwareGl) {
      const size = quality === 'high' ? 2048 : 1024;
      if (this.sunLight.shadow.mapSize.x !== size) {
        this.sunLight.shadow.mapSize.set(size, size);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
    }
  }

  public captureScreenshot(): string {
    this.renderer.render(this.scene, this.camera);
    const glCanvas = this.renderer.domElement;
    if (this.photoFilter === 'natural') {
      return glCanvas.toDataURL('image/png');
    }
    // Bake active photo color filter into PNG snapshot
    const out = document.createElement('canvas');
    out.width = glCanvas.width;
    out.height = glCanvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return glCanvas.toDataURL('image/png');
    ctx.filter = PHOTO_CSS_FILTERS[this.photoFilter];
    ctx.drawImage(glCanvas, 0, 0);
    return out.toDataURL('image/png');
  }

  public setTorchEnabled(enabled: boolean) {
    this.torchEnabled = enabled;
    this.torchOrb.visible = enabled;
    campusAudio.playTorchClick(enabled);
  }

  public triggerWave() {
    if (this.phase !== 'PLAYING') return;
    this.waveTimer = 1.6;
    campusAudio.playWaveChime();
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.8, this.playerPos.z, 0x34d399, 10);
  }

  public ringBicycleBell() {
    if (this.phase !== 'PLAYING') return;
    campusAudio.playBikeBell();
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.35, this.playerPos.z, 0xfbbf24, 6);
  }

  public toggleBicycle() {
    if (this.phase !== 'PLAYING') return;
    if (this.isBoating) {
      this.disembarkBoat();
    }
    if (this.isRidingBike) {
      this.isRidingBike = false;
      this.callbacks.onBikeStateChange(false);
      this.world.bicycle.group.position.set(this.playerPos.x, 0, this.playerPos.z);
      this.world.bicycle.group.rotation.set(0, this.playerYaw, 0);
      this.playerPos.x += Math.cos(this.playerYaw) * 0.9;
      this.playerPos.z -= Math.sin(this.playerYaw) * 0.9;
      this.callbacks.onActivityNotice('Bicycle Parked', 'Dismounted cleanly beside the path.', 'sky');
      return;
    }

    if (this.seatedBench) {
      this.standUpFromBench();
    }

    const bx = this.world.bicycle.group.position.x;
    const bz = this.world.bicycle.group.position.z;
    const dist = Math.hypot(this.playerPos.x - bx, this.playerPos.z - bz);
    if (dist <= 3.6 && this.playerPos.y < 1.2) {
      this.isRidingBike = true;
      if (this.umbrellaOpen) this.setUmbrellaOpen(false);
      this.playerPos.set(bx, 0, bz);
      this.callbacks.onBikeStateChange(true);
      this.callbacks.onUnlockBadge('cycle_courier');
      campusAudio.playBikeBell();
      this.callbacks.onActivityNotice(
        'Campus Bicycle Mounted',
        'Cruise at 2x speed! Press K for Bell or B to park.',
        'emerald',
      );
    } else {
      this.callbacks.onActivityNotice(
        'Bicycle Parked Near Gate',
        'Walk near the teal campus bicycle (-72, 40) to ride it.',
        'amber',
      );
    }
  }

  private boardBoat() {
    if (this.isRidingBike) this.toggleBicycle();
    if (this.umbrellaOpen) this.setUmbrellaOpen(false);
    this.seatedBench = null;
    this.isBoating = true;
    this.playerPos.set(
      this.world.boat.group.position.x,
      0.16,
      this.world.boat.group.position.z,
    );
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerVelY = 0;
    campusAudio.playSplash();
    this.spawnPondRipple(this.playerPos.x, this.playerPos.z);
    this.callbacks.onUnlockBadge('sampan_captain');
    this.callbacks.onActivityNotice(
      'Rowing East Pond Sampan',
      'Use WASD or Joystick to paddle across East Field Pond. Press E to step ashore.',
      'sky',
    );
  }

  private disembarkBoat() {
    if (!this.isBoating) return;
    this.isBoating = false;
    this.playerPos.set(68.8, 0.35, 10);
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerVelY = 0;
    this.callbacks.onActivityNotice('Stepped Onto Pond Jetty', 'Boat moored safely beside the East Field Pond.', 'sky');
  }

  private standUpFromBench() {
    if (!this.seatedBench) return;
    this.playerPos.set(this.seatedBench.x, 0, this.seatedBench.z - 1.05);
    this.seatedBench = null;
    this.playerRig.leftLegPivot.rotation.x = 0;
    this.playerRig.rightLegPivot.rotation.x = 0;
  }

  private launchPondPebble() {
    if (this.skipStoneActive) return;
    this.skipStoneActive = true;
    this.skipStonePos.set(69.2, 1.35, 10);
    this.skipStoneVel.set(9.4, 2.2, 1.5);
    this.skipBouncesLeft = 3;
    this.skipStoneMesh.position.copy(this.skipStonePos);
    this.skipStoneMesh.visible = true;
    campusAudio.playWaveChime();
    this.callbacks.onActivityNotice(
      'Pond Pebble Skipped',
      'Watch the stone skip across East Field Pond!',
      'sky',
    );
  }

  private spawnPondRipple(x: number, z: number, surfaceY = 0.08) {
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      if (!r.active) {
        r.active = true;
        r.life = 0;
        r.maxLife = 1.15;
        r.mesh.position.set(x, surfaceY, z);
        r.mesh.scale.setScalar(1);
        r.mesh.visible = true;
        return;
      }
    }
  }

  private findPondAt(x: number, z: number): PondZone | null {
    for (let i = 0; i < this.world.pondZones.length; i++) {
      const p = this.world.pondZones[i];
      if (Math.abs(x - p.cx) <= p.halfW && Math.abs(z - p.cz) <= p.halfD) {
        return p;
      }
    }
    return null;
  }

  public recenterCamera() {
    this.camYaw = this.playerYaw + Math.PI;
    this.setCameraMode(this.cameraMode);
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.playerRig.root.visible = mode !== 'firstperson';
    if (mode === 'follow') {
      this.camDist = 11.5;
      this.camPitch = 0.36;
    } else if (mode === 'wide') {
      this.camDist = 20.5;
      this.camPitch = 0.54;
    } else if (mode === 'overhead') {
      this.camDist = 30;
      this.camPitch = 1.08;
    } else if (mode === 'drone') {
      this.dronePos.set(
        this.playerPos.x - Math.sin(this.playerYaw) * 8,
        Math.max(8, this.playerPos.y + 8),
        this.playerPos.z - Math.cos(this.playerYaw) * 8,
      );
      this.droneVel.set(0, 0, 0);
      this.camPitch = 0.28;
    } else {
      this.camDist = 0.2;
      this.camPitch = 0.15;
    }
  }

  public setTouchMove(dx: number, dy: number) {
    this.touchMoveX = dx;
    this.touchMoveY = dy;
  }

  public setTouchSprint(sprinting: boolean) {
    this.touchSprint = sprinting;
  }

  public triggerJump() {
    if (this.phase !== 'PLAYING') return;
    if (this.seatedBench) {
      this.standUpFromBench();
      return;
    }
    this.jumpBufferTimer = 0.14;
  }

  public triggerInteract() {
    if (this.phase !== 'PLAYING') return;
    if (this.seatedBench) {
      this.standUpFromBench();
      return;
    }
    if (!this.currentPrompt) return;

    if (this.currentPrompt.kind === 'activity') {
      const id = this.currentPrompt.id;
      if (id === 'bike_mount' || id === 'bike_dismount') {
        this.toggleBicycle();
      } else if (id === 'boat_board') {
        this.boardBoat();
      } else if (id === 'boat_exit') {
        this.disembarkBoat();
      } else if (id === 'pond_skip') {
        this.launchPondPebble();
        this.callbacks.onUnlockBadge('pond_explorer');
      } else if (id === 'cat_milo') {
        const cat = this.natureSystem.cat;
        cat.befriended = true;
        cat.following = !cat.following;
        campusAudio.playCatMeow();
        this.spawnBurst(cat.x, cat.y + 0.65, cat.z, 0xf472b6, 14);
        this.callbacks.onUnlockBadge('cat_friend');
        this.callbacks.onCatFollowChange(cat.following);
        this.callbacks.onActivityNotice(
          cat.following ? 'Milo Is Following You' : 'Milo Resting Happily',
          cat.following
            ? 'Your friendly campus tabby will trot along on your tour!'
            : 'Milo purrs contentedly by the courtyard.',
          'emerald',
        );
      } else if (id === 'bench_west' || id === 'bench_east') {
        if (this.isRidingBike) this.toggleBicycle();
        const bx = id === 'bench_west' ? -7 : 7;
        this.seatedBench = { x: bx, z: 52 };
        this.playerPos.set(bx, 0.22, 51.86);
        this.playerVelX = 0;
        this.playerVelZ = 0;
        this.playerVelY = 0;
        this.playerYaw = Math.PI;
        this.callbacks.onActivityNotice(
          'Resting on Park Bench',
          'Enjoy the view across Assam Campus. Move or press Space to stand.',
          'sky',
        );
      } else if (id === 'telescope') {
        this.panoramaTimer = 6.5;
        campusAudio.playTelescopeChime();
        this.callbacks.onUnlockBadge('rooftop_climber');
        this.callbacks.onActivityNotice(
          'Rooftop Telescope Panorama',
          'Sweeping 360° across Baisha-Barmara & Darul Huda Assam.',
          'amber',
        );
      }
      return;
    }

    this.callbacks.onInteract(this.currentPrompt);
  }

  public teleportToLandmark(landmarkId: string) {
    const lm = LANDMARKS.find((l) => l.id === landmarkId);
    if (!lm) return;
    if (this.isRidingBike) this.toggleBicycle();
    if (this.isBoating) this.disembarkBoat();
    this.seatedBench = null;
    this.playerPos.set(lm.x + lm.spawnOffset.x, 0.2, lm.z + lm.spawnOffset.z);
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerVelY = 0;
    this.playerYaw = Math.atan2(lm.x - this.playerPos.x, lm.z - this.playerPos.z);
    this.spawnBurst(this.playerPos.x, 1.1, this.playerPos.z, 0x10b981, 14);
  }

  public markLandmarkStamped(landmarkId: string) {
    this.stampedIds.add(landmarkId);
    const beacon = this.world.beacons.find((b) => b.id === landmarkId);
    if (beacon) {
      (beacon.ring.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
      (beacon.beam.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
      (beacon.beam.material as THREE.MeshBasicMaterial).opacity = 0.95;
      this.spawnBurst(beacon.pos.x, 1.4, beacon.pos.z, 0x10b981, 20);
    }
    this.shakeTimer = 0.22;
    this.shakeIntensity = 0.14;
  }

  public hydrateProgress(stampedIds: string[], quillIds: string[], goalsCount = 0) {
    this.stampedIds = new Set(stampedIds);
    this.world.beacons.forEach((beacon) => {
      const isStamped = this.stampedIds.has(beacon.id);
      (beacon.ring.material as THREE.MeshBasicMaterial).color.setHex(isStamped ? 0x10b981 : 0xd97706);
      (beacon.beam.material as THREE.MeshBasicMaterial).color.setHex(isStamped ? 0x10b981 : 0xf59e0b);
      (beacon.beam.material as THREE.MeshBasicMaterial).opacity = isStamped ? 0.95 : 0.88;
    });
    const quillSet = new Set(quillIds);
    this.world.quills.forEach((q) => {
      const collected = quillSet.has(q.id);
      q.collected = collected;
      q.mesh.visible = !collected;
    });
    this.goalsCount = goalsCount;
    updateScoreboardCanvas(this.world.scoreboardCanvas, this.world.scoreboardTexture, goalsCount, 0);
  }

  public applyStaminaBoost() {
    this.speedBoostTimer = 18;
    this.spawnBurst(this.playerPos.x, 1.2, this.playerPos.z, 0xf59e0b, 18);
  }

  public triggerCelebrationBurst() {
    this.spawnBurst(this.playerPos.x, 1.8, this.playerPos.z, 0xfbbf24, 24);
    this.shakeTimer = 0.25;
    this.shakeIntensity = 0.16;
  }

  public resetWorld() {
    if (this.isRidingBike) {
      this.isRidingBike = false;
      this.callbacks.onBikeStateChange(false);
    }
    this.isBoating = false;
    this.activePond = null;
    this.wasInPond = false;
    this.seatedBench = null;
    this.panoramaTimer = 0;
    this.playerPos.copy(GATE_SPAWN);
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerVelY = 0;
    this.playerYaw = Math.PI / 2;
    this.camYaw = -Math.PI / 2;
    this.speedBoostTimer = 0;
    this.waveTimer = 0;
    this.footprintDist = 0;
    this.wetFeetTimer = 0;
    this.footprints.clear();

    this.world.bicycle.group.position.copy(this.world.bicycle.parkedPos);
    this.world.bicycle.group.rotation.set(0, Math.PI / 2, 0);
    this.world.boat.group.position.copy(this.world.boat.homePos);
    this.world.boat.group.rotation.set(0, Math.PI * 0.5, 0);

    this.ballPos.set(38, 0.36, 10);
    this.ballVel.set(0, 0, 0);
    this.world.soccerBall.position.copy(this.ballPos);
    this.vballPos.set(-35, 0.24, 25);
    this.vballVel.set(0, 0, 0);
    this.vballPrevSide = 1;
    this.world.volleyball.position.copy(this.vballPos);
    this.goalResetTimer = 0;
    this.goalsCount = 0;
    this.goalStreak = 0;
    updateScoreboardCanvas(this.world.scoreboardCanvas, this.world.scoreboardTexture, 0, 0);
    this.stopTimeTrial();
    this.setCustomWaypoint(null);
    this.setGuidedTour(false);
    this.setUmbrellaOpen(false);
    this.natureSystem.cat.following = false;
    this.callbacks.onCatFollowChange(false);
    this.stampedIds.clear();

    this.world.physicsProps.forEach((prop) => {
      prop.pos.copy(prop.homePos);
      prop.vel.set(0, 0, 0);
      prop.mesh.position.copy(prop.homePos);
      prop.mesh.rotation.set(0, 0, 0);
    });

    this.world.challengeRings.forEach((r) => {
      r.collected = false;
      r.mesh.visible = true;
    });

    this.world.quills.forEach((q) => {
      q.collected = false;
      q.mesh.visible = true;
    });

    this.world.beacons.forEach((b) => {
      (b.ring.material as THREE.MeshBasicMaterial).color.setHex(0xd97706);
      (b.beam.material as THREE.MeshBasicMaterial).color.setHex(0xf59e0b);
      (b.beam.material as THREE.MeshBasicMaterial).opacity = 0.88;
    });
  }

  public getPlayerNormalizedPos(): { x: number; z: number; yaw: number } {
    return {
      x: THREE.MathUtils.clamp((this.playerPos.x + 92) / 196, 0, 1),
      z: THREE.MathUtils.clamp((this.playerPos.z + 80) / 160, 0, 1),
      yaw: this.playerYaw,
    };
  }

  public getNearestLandmarkInfo(stampedIds: string[]): {
    name: string;
    distanceMeters: number;
    bearing: string;
  } | null {
    if (this.customWaypoint) {
      const dx = this.customWaypoint.x - this.playerPos.x;
      const dz = this.customWaypoint.z - this.playerPos.z;
      const angle = (Math.atan2(dx, -dz) * 180) / Math.PI;
      const norm = ((angle % 360) + 360) % 360;
      const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      return {
        name: `Pin: ${this.customWaypoint.label}`,
        distanceMeters: Math.round(Math.hypot(dx, dz)),
        bearing: dirs[Math.round(norm / 45) % 8],
      };
    }
    const candidates = LANDMARKS.filter((l) => !stampedIds.includes(l.id));
    const pool = candidates.length > 0 ? candidates : LANDMARKS;
    let best = pool[0];
    let bestD2 = Infinity;
    for (const lm of pool) {
      const dx = lm.x - this.playerPos.x;
      const dz = lm.z - this.playerPos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = lm;
      }
    }
    if (!best) return null;
    const dx = best.x - this.playerPos.x;
    const dz = best.z - this.playerPos.z;
    const angle = (Math.atan2(dx, -dz) * 180) / Math.PI;
    const norm = ((angle % 360) + 360) % 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const bearing = dirs[Math.round(norm / 45) % 8];
    return {
      name: best.name,
      distanceMeters: Math.round(Math.sqrt(bestD2)),
      bearing,
    };
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number) {
    let spawned = 0;
    for (let i = 0; i < this.particleCount && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.0 + Math.random() * 4.5;
        p.vx = Math.cos(angle) * speed;
        p.vy = 2.5 + Math.random() * 4.5;
        p.vz = Math.sin(angle) * speed;
        p.life = 0;
        p.maxLife = 0.55 + Math.random() * 0.35;
        p.color.setHex(colorHex);
        this.particleMesh.setColorAt(i, p.color);
        spawned++;
      }
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private getFloorHeightAt(x: number, z: number, currentY: number): number {
    // Open Rooftop Terrace (y = 11.25m) over Academic + Hostel + Stair Landing
    const onTerrace =
      (x >= -34.2 && x <= 6.2 && z >= 3.6 && z <= 8.4) ||
      (x >= -34.2 && x <= 6.2 && z >= -10.4 && z <= -5.6) ||
      (x >= -34.2 && x <= -28.6 && z >= -10.4 && z <= 8.4) ||
      (x >= 0.6 && x <= 6.2 && z >= -10.4 && z <= 8.4) ||
      (x >= -28.9 && x <= -23.7 && z >= -6.9 && z <= -3.9);
    if (onTerrace && currentY >= 10.2) {
      return 11.25;
    }

    // 3rd Floor -> Rooftop Terrace Staircase
    if (x >= -23.9 && x <= -15.8 && z >= -6.2 && z <= -4.0 && currentY >= 6.8) {
      const t = THREE.MathUtils.clamp((-15.8 - x) / 8.1, 0, 1);
      return 7.5 + t * (11.25 - 7.5);
    }

    const onBalcony =
      (x >= -34.1 && x <= 6.1 && z >= 1.8 && z <= 8.6) ||
      (x >= -34.1 && x <= 6.1 && z >= -10.0 && z <= -3.8) ||
      (x >= -34.0 && x <= -27.8 && z >= -10.0 && z <= 8.0) ||
      (x >= -0.2 && x <= 6.0 && z >= -10.0 && z <= 8.0);

    if (onBalcony && currentY >= 6.45) {
      return 7.5;
    }

    if (x >= -27.7 && x <= -25.3 && z >= -4.75 && z <= 2.6 && currentY >= 3.1) {
      const t = THREE.MathUtils.clamp((2.6 - z) / 7.35, 0, 1);
      return 3.75 + t * (7.5 - 3.75);
    }

    if (x >= -2.7 && x <= -0.3 && z >= -4.6 && z <= 2.75 && currentY >= 3.1) {
      const t = THREE.MathUtils.clamp((z - -4.6) / 7.35, 0, 1);
      return 3.75 + t * (7.5 - 3.75);
    }

    if (onBalcony && currentY >= 2.7) {
      return 3.75;
    }

    if (x >= -27.9 && x <= -20.1 && z >= -0.35 && z <= 1.75) {
      const t = THREE.MathUtils.clamp((-20.1 - x) / 7.8, 0, 1);
      return 0.14 + t * (3.75 - 0.14);
    }

    if (x >= -7.9 && x <= -0.1 && z >= -3.75 && z <= -1.65) {
      const t = THREE.MathUtils.clamp((x - -7.9) / 7.8, 0, 1);
      return 0.14 + t * (3.75 - 0.14);
    }

    // Timber jetties at East Field Pond (68.8, 10) & Masjid Back Pond (66.8, 46)
    if (x >= 67.5 && x <= 70.1 && z >= 8.4 && z <= 11.6 && currentY >= -0.35) {
      return 0.24;
    }
    if (x >= 65.5 && x <= 68.1 && z >= 44.4 && z <= 47.6 && currentY >= -0.35) {
      return 0.24;
    }

    // Sunken walkable ponds -> player sinks down into bedY (-1.24m)!
    const pond = this.findPondAt(x, z);
    if (pond) {
      return pond.bedY;
    }

    // Inner Courtyard slight raised stone floor
    if (x >= -33 && x <= 5 && z >= -10 && z <= 8) {
      return 0.14;
    }
    return 0;
  }

  private getZoneLabel(): string {
    if (this.isBoating) return 'Sampan Boat';
    if (this.activePond && this.playerPos.y < this.activePond.surfaceY - 0.1) {
      return `In ${this.activePond.name}`;
    }
    if (this.playerPos.y >= 10.6) return 'Rooftop Terrace';
    if (this.playerPos.y >= 6.8) return '3rd Floor';
    if (this.playerPos.y >= 3.2) return '2nd Floor';
    if (this.isRidingBike) return 'Cycling';
    return 'Campus Ground';
  }

  private resolveHorizontalCollisions(radius: number) {
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -89, 97);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -74, 73);

    for (let i = 0; i < this.world.colliders.length; i++) {
      const box = this.world.colliders[i];
      const minY = box.minY ?? 0;
      if (this.playerPos.y >= box.maxY || this.playerPos.y + 1.5 <= minY) continue;

      const closestX = THREE.MathUtils.clamp(this.playerPos.x, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(this.playerPos.z, box.minZ, box.maxZ);
      const dx = this.playerPos.x - closestX;
      const dz = this.playerPos.z - closestZ;
      const d2 = dx * dx + dz * dz;

      if (d2 < radius * radius) {
        const d = Math.sqrt(d2);
        if (d > 0.0001) {
          const push = radius - d;
          this.playerPos.x += (dx / d) * push;
          this.playerPos.z += (dz / d) * push;
        } else {
          const leftPen = Math.abs(this.playerPos.x - box.minX);
          const rightPen = Math.abs(box.maxX - this.playerPos.x);
          const topPen = Math.abs(this.playerPos.z - box.minZ);
          const botPen = Math.abs(box.maxZ - this.playerPos.z);
          const m = Math.min(leftPen, rightPen, topPen, botPen);
          if (m === leftPen) this.playerPos.x = box.minX - radius;
          else if (m === rightPen) this.playerPos.x = box.maxX + radius;
          else if (m === topPen) this.playerPos.z = box.minZ - radius;
          else this.playerPos.z = box.maxZ + radius;
        }
      }
    }
  }

  private updatePlayer(dt: number) {
    if (this.speedBoostTimer > 0) this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);

    let inputX = this.touchMoveX;
    let inputZ = this.touchMoveY;

    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) inputX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) inputX += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) inputZ -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) inputZ += 1;

    // Drone Aerial Camera Flight Mode
    if (this.cameraMode === 'drone' && !this.tourActive) {
      _forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      _right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
      _moveDir.set(0, 0, 0);
      _moveDir.addScaledVector(_right, inputX);
      _moveDir.addScaledVector(_forward, -inputZ);
      if (_moveDir.lengthSq() > 0.01) _moveDir.normalize();

      const flySpeed =
        this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight') || this.touchSprint ? 26 : 16;
      let vert = 0;
      if (this.heldKeys.has('Space') || this.heldKeys.has('KeyQ')) vert += 1;
      if (this.heldKeys.has('ControlLeft') || this.heldKeys.has('KeyZ')) vert -= 1;

      this.droneVel.x = THREE.MathUtils.damp(this.droneVel.x, _moveDir.x * flySpeed, 7, dt);
      this.droneVel.z = THREE.MathUtils.damp(this.droneVel.z, _moveDir.z * flySpeed, 7, dt);
      this.droneVel.y = THREE.MathUtils.damp(this.droneVel.y, vert * 12, 7, dt);

      this.dronePos.addScaledVector(this.droneVel, dt);
      this.dronePos.x = THREE.MathUtils.clamp(this.dronePos.x, -115, 115);
      this.dronePos.z = THREE.MathUtils.clamp(this.dronePos.z, -100, 100);
      this.dronePos.y = THREE.MathUtils.clamp(this.dronePos.y, 2.2, 65);
      return;
    }

    if (this.seatedBench) {
      if (Math.hypot(inputX, inputZ) > 0.25) {
        this.standUpFromBench();
      } else {
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.set(0, this.playerYaw, 0);
        this.playerRig.bodyPivot.position.y = 0;
        this.playerRig.leftLegPivot.rotation.x = -1.25;
        this.playerRig.rightLegPivot.rotation.x = -1.25;
        this.playerRig.leftArmPivot.rotation.x = -0.35;
        this.playerRig.rightArmPivot.rotation.x = -0.35;
        this.playerRig.shadowDisc.position.y = 0.03;
        return;
      }
    }

    const isSprinting =
      this.heldKeys.has('ShiftLeft') ||
      this.heldKeys.has('ShiftRight') ||
      this.touchSprint ||
      this.speedBoostTimer > 0;

    _forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    _right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_right, inputX);
    _moveDir.addScaledVector(_forward, -inputZ);

    // Boating Mode on Campus Pond
    if (this.isBoating) {
      const movingBoat = _moveDir.lengthSq() > 0.01;
      if (movingBoat) {
        _moveDir.normalize();
        const boatSpeed = isSprinting ? 7.8 : 5.4;
        this.playerVelX = THREE.MathUtils.damp(this.playerVelX, _moveDir.x * boatSpeed, 3.2, dt);
        this.playerVelZ = THREE.MathUtils.damp(this.playerVelZ, _moveDir.z * boatSpeed, 3.2, dt);
        const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * (1 - Math.exp(-4.5 * dt));
        campusAudio.playBoatOar(dt);
        this.pondRippleTimer -= dt;
        if (this.pondRippleTimer <= 0) {
          this.pondRippleTimer = 0.34;
          this.spawnPondRipple(this.playerPos.x, this.playerPos.z, 0.08);
        }
      } else {
        this.playerVelX = THREE.MathUtils.damp(this.playerVelX, 0, 2.2, dt);
        this.playerVelZ = THREE.MathUtils.damp(this.playerVelZ, 0, 2.2, dt);
      }

      const pond = this.world.pondZones[0];
      const nextX = THREE.MathUtils.clamp(
        this.playerPos.x + this.playerVelX * dt,
        pond.cx - pond.halfW + 1.5,
        pond.cx + pond.halfW - 1.5,
      );
      const nextZ = THREE.MathUtils.clamp(
        this.playerPos.z + this.playerVelZ * dt,
        pond.cz - pond.halfD + 1.5,
        pond.cz + pond.halfD - 1.5,
      );
      const bobY = 0.08 + Math.sin(this.elapsed * 2.4) * 0.04;
      this.playerPos.set(nextX, bobY, nextZ);

      this.world.boat.group.position.set(nextX, bobY - 0.04, nextZ);
      this.world.boat.group.rotation.set(
        Math.sin(this.elapsed * 2.0) * 0.025,
        this.playerYaw,
        Math.cos(this.elapsed * 1.7) * 0.03,
      );
      const oarSwing = movingBoat ? Math.sin(this.elapsed * 7.5) * 0.55 : 0;
      this.world.boat.leftOar.rotation.y = oarSwing;
      this.world.boat.rightOar.rotation.y = -oarSwing;

      this.playerRig.root.position.set(nextX, bobY + 0.1, nextZ);
      this.playerRig.root.rotation.set(0, this.playerYaw, 0);
      this.playerRig.leftLegPivot.rotation.x = -1.1;
      this.playerRig.rightLegPivot.rotation.x = -1.1;
      this.playerRig.leftArmPivot.rotation.x = -0.8 + oarSwing * 0.6;
      this.playerRig.rightArmPivot.rotation.x = -0.8 + oarSwing * 0.6;
      this.playerRig.shadowDisc.position.y = -50;
      return;
    }

    // Check pond submersion before velocity calc
    this.activePond = this.findPondAt(this.playerPos.x, this.playerPos.z);
    const onDryBridgeDeck =
      (this.playerPos.x >= 67.5 && this.playerPos.x <= 70.1 && this.playerPos.z >= 8.4 && this.playerPos.z <= 11.6 && this.playerPos.y >= 0.05) ||
      (this.playerPos.x >= 65.5 && this.playerPos.x <= 68.1 && this.playerPos.z >= 44.4 && this.playerPos.z <= 47.6 && this.playerPos.y >= 0.05);

    const submerged = Boolean(this.activePond && !onDryBridgeDeck && this.playerPos.y < this.activePond.surfaceY + 0.12);

    if (submerged && !this.wasInPond && this.activePond) {
      campusAudio.playSplash();
      this.callbacks.onUnlockBadge('pond_explorer');
      this.spawnBurst(this.playerPos.x, this.activePond.surfaceY + 0.15, this.playerPos.z, 0xbae6fd, 16);
      this.spawnPondRipple(this.playerPos.x, this.playerPos.z, this.activePond.surfaceY + 0.02);
      this.callbacks.onActivityNotice(
        `Sinking in ${this.activePond.name}`,
        'Wade across the pond bed or press Space to swim upward!',
        'sky',
      );
    }
    this.wasInPond = submerged;

    if (this.playerPos.y >= 10.8) {
      this.callbacks.onUnlockBadge('rooftop_climber');
    }

    // Dismount bicycle automatically if entering water
    if (submerged && this.isRidingBike) {
      this.isRidingBike = false;
      this.callbacks.onBikeStateChange(false);
      this.world.bicycle.group.position.copy(this.world.bicycle.parkedPos);
      this.world.bicycle.group.rotation.set(0, Math.PI / 2, 0);
    }

    const moving = _moveDir.lengthSq() > 0.01;
    let targetVelX = 0;
    let targetVelZ = 0;

    if (moving) {
      _moveDir.normalize();
      let baseSpeed = this.isRidingBike
        ? isSprinting
          ? 18.2
          : 13.8
        : isSprinting
        ? 12.6
        : 8.2;
      if (submerged) {
        baseSpeed *= 0.5;
      }
      const speed = this.speedBoostTimer > 0 ? baseSpeed * 1.18 : baseSpeed;
      targetVelX = _moveDir.x * speed;
      targetVelZ = _moveDir.z * speed;

      const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turnRate = this.isRidingBike ? 7.5 : submerged ? 6.5 : 14;
      this.playerYaw += diff * (1 - Math.exp(-turnRate * dt));
      this.bikeSteer = THREE.MathUtils.damp(this.bikeSteer, THREE.MathUtils.clamp(diff, -0.45, 0.45), 10, dt);
      this.bikeLean = THREE.MathUtils.damp(this.bikeLean, THREE.MathUtils.clamp(-diff * 0.28, -0.22, 0.22), 10, dt);

      this.walkCycle += dt * (submerged ? 5.8 : isSprinting ? 13 : 8.5);
      if (submerged) {
        campusAudio.playWaterWade(dt);
        this.pondRippleTimer -= dt;
        if (this.pondRippleTimer <= 0 && this.activePond) {
          this.pondRippleTimer = 0.28;
          this.spawnPondRipple(this.playerPos.x, this.playerPos.z, this.activePond.surfaceY + 0.02);
        }
      } else if (this.isGrounded && !this.isRidingBike) {
        campusAudio.playFootstep(isSprinting, dt);
        // Field dirt dust or monsoon rain puddle splashes
        this.stepParticleTimer -= dt;
        if (this.stepParticleTimer <= 0) {
          const onSandPlaza =
            this.playerPos.x >= -56 &&
            this.playerPos.x <= -18 &&
            this.playerPos.z >= 16 &&
            this.playerPos.z <= 34;
          if (this.weatherMode === 'rain' && this.playerPos.y < 0.5) {
            this.stepParticleTimer = 0.24;
            this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.05, this.playerPos.z, 0xbae6fd, 3);
          } else if (onSandPlaza && isSprinting) {
            this.stepParticleTimer = 0.2;
            this.spawnBurst(this.playerPos.x, 0.1, this.playerPos.z, 0xe7c582, 3);
          }
        }
      }
    } else {
      this.walkCycle = THREE.MathUtils.damp(this.walkCycle, 0, 8, dt);
      this.bikeSteer = THREE.MathUtils.damp(this.bikeSteer, 0, 10, dt);
      this.bikeLean = THREE.MathUtils.damp(this.bikeLean, 0, 10, dt);
      campusAudio.resetStepTimer();
    }

    const accelRate = submerged ? 5.5 : this.isRidingBike ? (moving ? 5.5 : 2.8) : moving ? 16 : 14;
    this.playerVelX = THREE.MathUtils.damp(this.playerVelX, targetVelX, accelRate, dt);
    this.playerVelZ = THREE.MathUtils.damp(this.playerVelZ, targetVelZ, accelRate, dt);

    const prevFootX = this.playerPos.x;
    const prevFootZ = this.playerPos.z;
    this.playerPos.x += this.playerVelX * dt;
    this.playerPos.z += this.playerVelZ * dt;

    this.resolveHorizontalCollisions(this.isRidingBike ? 0.68 : 0.55);

    const floorY = this.getFloorHeightAt(this.playerPos.x, this.playerPos.z, this.playerPos.y);
    if (this.isGrounded || submerged) {
      this.coyoteTimer = 0.14;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || submerged)) {
      this.playerVelY = submerged ? 6.8 : this.isRidingBike ? 8.0 : 9.4;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashY = 1.15;
      if (submerged && this.activePond) {
        campusAudio.playSplash();
        this.spawnPondRipple(this.playerPos.x, this.playerPos.z, this.activePond.surfaceY + 0.02);
        this.spawnBurst(this.playerPos.x, this.activePond.surfaceY + 0.1, this.playerPos.z, 0xe0f2fe, 8);
      } else {
        campusAudio.playJump();
      }
    }

    // Gentle sinking gravity underwater vs glider umbrella vs crisp air gravity
    if (submerged) {
      this.playerVelY -= 6.2 * dt;
      this.playerVelY *= Math.exp(-2.8 * dt);
      this.wetFeetTimer = 5.0;
    } else if (this.umbrellaOpen && !this.isGrounded && this.playerVelY < 0) {
      this.playerVelY -= 6.5 * dt;
      this.playerVelY = Math.max(-2.35, this.playerVelY);
      if (this.wetFeetTimer > 0) this.wetFeetTimer = Math.max(0, this.wetFeetTimer - dt);
    } else {
      this.playerVelY -= 24.5 * dt;
      if (this.wetFeetTimer > 0) {
        this.wetFeetTimer = Math.max(0, this.wetFeetTimer - dt);
      }
    }
    this.playerPos.y += this.playerVelY * dt;

    if (this.playerPos.y <= floorY) {
      // Smooth bank climb-out if stepping up from sunken pond bed (-1.24m) to shore (0m)
      if (floorY - this.playerPos.y > 0.35) {
        this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, floorY, 14, dt);
        this.playerVelY = 0;
        this.isGrounded = true;
      } else {
        if (!this.isGrounded && this.playerVelY < -3.5 && !submerged) {
          this.squashY = 0.82;
          campusAudio.playLand();
          this.spawnBurst(this.playerPos.x, floorY + 0.1, this.playerPos.z, 0xe7dcc8, 6);
        }
        this.playerPos.y = floorY;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
    } else if (this.playerPos.y > floorY + 0.08) {
      this.isGrounded = false;
    }

    // Temporary 3D Footprint Decals on ground surfaces while walking
    if (this.isGrounded && !this.isRidingBike && !submerged && moving) {
      const stepDist = Math.hypot(this.playerPos.x - prevFootX, this.playerPos.z - prevFootZ);
      this.footprintDist += stepDist;
      const stride = isSprinting ? 0.86 : 0.66;
      if (this.footprintDist >= stride) {
        this.footprintDist -= stride;
        const isWet = this.wetFeetTimer > 0 || this.weatherMode === 'rain';
        this.footprints.spawnStep(
          this.playerPos.x,
          this.playerPos.y,
          this.playerPos.z,
          this.playerYaw,
          this.nextFootLeft,
          isWet,
          isSprinting,
          this.world.walkableSurfaces,
          floorY,
        );
        this.nextFootLeft = !this.nextFootLeft;
      }
    } else if (!moving) {
      this.footprintDist = 0.35;
    }

    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    if (this.isRidingBike) {
      const horizSpeed = Math.hypot(this.playerVelX, this.playerVelZ);
      this.world.bicycle.group.position.copy(this.playerPos);
      this.world.bicycle.group.rotation.set(0, this.playerYaw, this.bikeLean);
      this.world.bicycle.frontWheel.rotation.x += horizSpeed * dt * 2.5;
      this.world.bicycle.rearWheel.rotation.x += horizSpeed * dt * 2.5;
      this.world.bicycle.handlebar.rotation.y = this.bikeSteer;

      this.playerRig.root.position.set(this.playerPos.x, this.playerPos.y + 0.42, this.playerPos.z);
      this.playerRig.root.rotation.set(0, this.playerYaw, this.bikeLean);
      this.playerRig.bodyPivot.position.y = 0;
      this.playerRig.bodyPivot.scale.set(1, 1, 1);
      const pedal = Math.sin(this.elapsed * Math.max(2, horizSpeed * 0.9)) * 0.35;
      this.playerRig.leftLegPivot.rotation.x = -0.8 + pedal;
      this.playerRig.rightLegPivot.rotation.x = -0.8 - pedal;
      this.playerRig.leftArmPivot.rotation.x = -0.95;
      this.playerRig.rightArmPivot.rotation.x = -0.95;
      this.playerRig.rightArmPivot.rotation.z = 0;
    } else {
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.set(0, this.playerYaw, 0);
      const invSquash = 1 / Math.sqrt(this.squashY);
      this.playerRig.bodyPivot.scale.set(invSquash, this.squashY, invSquash);

      const swing = moving ? Math.sin(this.walkCycle) * 0.65 : submerged ? Math.sin(this.elapsed * 3.2) * 0.28 : 0;
      this.playerRig.leftLegPivot.rotation.x = swing;
      this.playerRig.rightLegPivot.rotation.x = -swing;
      this.playerRig.leftArmPivot.rotation.x = submerged ? -0.9 + swing * 0.6 : -swing * 0.75;

      if (this.waveTimer > 0) {
        this.waveTimer = Math.max(0, this.waveTimer - dt);
        this.playerRig.rightArmPivot.rotation.x = -2.45;
        this.playerRig.rightArmPivot.rotation.z = -0.35 + Math.sin(this.elapsed * 14) * 0.35;
      } else if (this.umbrellaOpen) {
        this.playerRig.rightArmPivot.rotation.x = -1.42 + swing * 0.1;
        this.playerRig.rightArmPivot.rotation.z = 0.08;
      } else if (this.torchEnabled) {
        this.playerRig.rightArmPivot.rotation.x = -0.85 + swing * 0.25;
        this.playerRig.rightArmPivot.rotation.z = 0;
      } else if (submerged) {
        this.playerRig.rightArmPivot.rotation.x = -0.9 - swing * 0.6;
        this.playerRig.rightArmPivot.rotation.z = 0;
      } else {
        this.playerRig.rightArmPivot.rotation.x = swing * 0.75;
        this.playerRig.rightArmPivot.rotation.z = 0;
      }

      this.playerRig.bodyPivot.position.y =
        submerged
          ? Math.sin(this.elapsed * 2.6) * 0.05
          : moving && this.isGrounded
          ? Math.abs(Math.sin(this.walkCycle)) * 0.07
          : 0;
    }

    this.playerRig.shadowDisc.position.y = Math.max(0.03, floorY - this.playerPos.y + 0.03);
    const heightAboveFloor = Math.max(0, this.playerPos.y - floorY);
    const shadowScale = THREE.MathUtils.clamp(1 - heightAboveFloor * 0.18, 0.45, 1);
    this.playerRig.shadowDisc.scale.setScalar(shadowScale);

    if (this.torchLight) {
      if (this.torchEnabled) {
        this.torchLight.intensity = 42;
        this.torchLight.position.set(
          this.playerPos.x + Math.sin(this.playerYaw) * 0.45,
          this.playerPos.y + 1.45,
          this.playerPos.z + Math.cos(this.playerYaw) * 0.45,
        );
        this.torchLight.target.position.set(
          this.playerPos.x + Math.sin(this.playerYaw) * 11,
          this.playerPos.y + 0.4,
          this.playerPos.z + Math.cos(this.playerYaw) * 11,
        );
      } else {
        this.torchLight.intensity = 0;
      }
    }
  }

  private updateWorldAndInteractions(dt: number) {
    // 1. Pond water map & bump-map animated scrolling waves + lily pad bobbing
    this.world.pondWaters.forEach((w, idx) => {
      if (idx === 0) {
        const mat = w.material as THREE.MeshStandardMaterial;
        if (mat.map) {
          mat.map.offset.x = (this.elapsed * 0.018) % 1;
          mat.map.offset.y = Math.cos(this.elapsed * 0.25) * 0.03;
        }
        if (mat.bumpMap) {
          mat.bumpMap.offset.x = (-this.elapsed * 0.024) % 1;
          mat.bumpMap.offset.y = (this.elapsed * 0.014) % 1;
        }
      }
    });

    this.world.lilyPads.forEach((pad, idx) => {
      pad.position.y = 0.08 + Math.sin(this.elapsed * 1.8 + idx * 1.1) * 0.025;
      pad.rotation.y += dt * 0.06 * (idx % 2 === 0 ? 1 : -1);
    });

    // 2. Waving Ceremonial Flag + 4 Sports Field Corner Flags
    const windSpeed =
      this.weatherMode === 'breeze'
        ? 7.2
        : this.weatherMode === 'rain'
        ? 8.5
        : this.weatherMode === 'mist'
        ? 2.2
        : 4.4;
    const windAmp =
      this.weatherMode === 'breeze'
        ? 0.32
        : this.weatherMode === 'rain'
        ? 0.38
        : 0.18;

    {
      const posAttr = this.world.flagMesh.geometry.attributes.position;
      const restX = this.world.flagRestX;
      const restZ = this.world.flagRestZ;
      for (let i = 0; i < posAttr.count; i++) {
        const rx = restX[i];
        const pin = rx / 2.5;
        const wave = Math.sin(this.elapsed * windSpeed - rx * 2.4) * windAmp * pin;
        posAttr.setZ(i, restZ[i] + wave);
        posAttr.setX(i, rx - Math.abs(wave) * 0.12);
      }
      posAttr.needsUpdate = true;
    }

    this.world.cornerFlags.forEach((flag, i) => {
      flag.rotation.y = Math.sin(this.elapsed * windSpeed + i) * (windAmp * 1.15);
    });

    // Grand Masjid Wudu Fountain animated mist/water spray
    this.fountainTimer -= dt;
    if (this.fountainTimer <= 0) {
      this.fountainTimer = 0.24;
      const fp = this.world.fountainPos;
      this.spawnBurst(fp.x, fp.y + 0.1, fp.z, 0xbae6fd, 2);
    }

    // 3. Beacon pulse & Aerial Challenge Rings
    this.world.beacons.forEach((b, idx) => {
      const s = 1 + Math.sin(this.elapsed * 2.4 + idx) * 0.07;
      b.ring.scale.setScalar(s);
    });

    for (let i = 0; i < this.world.challengeRings.length; i++) {
      const r = this.world.challengeRings[i];
      if (r.collected) continue;
      r.mesh.rotation.y += dt * 1.4;
      r.mesh.position.y = r.pos.y + Math.sin(this.elapsed * 2.2 + i) * 0.14;

      if (this.phase === 'PLAYING') {
        const dx = this.playerPos.x - r.pos.x;
        const dy = this.playerPos.y + 0.9 - r.mesh.position.y;
        const dz = this.playerPos.z - r.pos.z;
        if (dx * dx + dy * dy + dz * dz < 2.9) {
          r.collected = true;
          r.mesh.visible = false;
          campusAudio.playGoalCheer();
          this.spawnBurst(r.pos.x, r.pos.y, r.pos.z, 0x38bdf8, 22);
          this.callbacks.onChallengeRingCollect(r.id, r.label);
        }
      }
    }

    // 4. Golden Quills
    for (let i = 0; i < this.world.quills.length; i++) {
      const q = this.world.quills[i];
      if (q.collected) continue;
      q.mesh.rotation.y += dt * 1.9;
      q.mesh.position.y = q.basePos.y + Math.sin(this.elapsed * 2.6 + i) * 0.22;

      if (this.phase === 'PLAYING') {
        const dx = this.playerPos.x - q.basePos.x;
        const dy = this.playerPos.y + 1.0 - q.mesh.position.y;
        const dz = this.playerPos.z - q.basePos.z;
        if (dx * dx + dy * dy + dz * dz < 3.0) {
          q.collected = true;
          q.mesh.visible = false;
          campusAudio.playQuillPickup();
          this.spawnBurst(q.basePos.x, q.basePos.y + 0.2, q.basePos.z, 0xfbbf24, 16);
          this.callbacks.onQuillCollect(q.id, q.label);
        }
      }
    }

    // 5. NPCs
    for (let i = 0; i < this.world.npcs.length; i++) {
      const npc = this.world.npcs[i];
      const dxToPlayer = this.playerPos.x - npc.rig.root.position.x;
      const dzToPlayer = this.playerPos.z - npc.rig.root.position.z;
      const distSqToPlayer = dxToPlayer * dxToPlayer + dzToPlayer * dzToPlayer;

      if (distSqToPlayer < 22 || (this.waveTimer > 0 && distSqToPlayer < 160)) {
        npc.rig.root.rotation.y = Math.atan2(dxToPlayer, dzToPlayer);
        npc.rig.leftLegPivot.rotation.x = 0;
        npc.rig.rightLegPivot.rotation.x = 0;
        if (this.waveTimer > 0) {
          npc.rig.rightArmPivot.rotation.x = -2.3;
          npc.rig.rightArmPivot.rotation.z = -0.3 + Math.sin(this.elapsed * 13 + i) * 0.35;
        } else {
          npc.rig.rightArmPivot.rotation.x = -0.35 + Math.sin(this.elapsed * 4 + i) * 0.18;
          npc.rig.rightArmPivot.rotation.z = 0;
        }
      } else {
        const t = this.elapsed * 0.45 + npc.phase;
        const tx = npc.anchor.x + Math.cos(t) * npc.patrolRadius;
        const tz = npc.anchor.z + Math.sin(t) * npc.patrolRadius;
        const vx = tx - npc.rig.root.position.x;
        const vz = tz - npc.rig.root.position.z;
        npc.rig.root.position.x = tx;
        npc.rig.root.position.z = tz;
        npc.rig.root.rotation.y = Math.atan2(vx, vz);
        const swing = Math.sin(this.elapsed * 5 + i) * 0.35;
        npc.rig.leftLegPivot.rotation.x = swing;
        npc.rig.rightLegPivot.rotation.x = -swing;
        npc.rig.rightArmPivot.rotation.x = swing * 0.5;
        npc.rig.rightArmPivot.rotation.z = 0;
      }
    }

    // 6. Pushable Rigid-Body Physics Props (float if pushed into ponds!)
    const props = this.world.physicsProps;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (this.phase === 'PLAYING' && this.playerPos.y < 1.1) {
        const dx = p.pos.x - this.playerPos.x;
        const dz = p.pos.z - this.playerPos.z;
        const minDist = p.radius + 0.58;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          const pushForce = this.isRidingBike ? 9.5 : 5.8;
          p.vel.x += nx * pushForce;
          p.vel.z += nz * pushForce;
          p.pos.x = this.playerPos.x + nx * (minDist + 0.02);
          p.pos.z = this.playerPos.z + nz * (minDist + 0.02);
          campusAudio.playPropBump();
        }
      }

      for (let j = i + 1; j < props.length; j++) {
        const o = props[j];
        const dx = o.pos.x - p.pos.x;
        const dz = o.pos.z - p.pos.z;
        const minD = p.radius + o.radius;
        const d = Math.hypot(dx, dz);
        if (d < minD && d > 0.001) {
          const nx = dx / d;
          const nz = dz / d;
          const overlap = (minD - d) * 0.5;
          p.pos.x -= nx * overlap;
          p.pos.z -= nz * overlap;
          o.pos.x += nx * overlap;
          o.pos.z += nz * overlap;
          p.vel.x -= nx * 2.2;
          p.vel.z -= nz * 2.2;
          o.vel.x += nx * 2.2;
          o.vel.z += nz * 2.2;
        }
      }

      p.pos.x += p.vel.x * dt;
      p.pos.z += p.vel.z * dt;
      p.vel.multiplyScalar(Math.exp(-5.4 * dt));

      p.pos.x = THREE.MathUtils.clamp(p.pos.x, -85, 94);
      p.pos.z = THREE.MathUtils.clamp(p.pos.z, -70, 70);

      const propPond = this.findPondAt(p.pos.x, p.pos.z);
      if (propPond) {
        p.pos.y = THREE.MathUtils.damp(
          p.pos.y,
          p.kind === 'barrel' ? propPond.surfaceY + 0.1 + Math.sin(this.elapsed * 2.6 + i) * 0.04 : propPond.bedY + 0.34,
          6,
          dt,
        );
      } else {
        p.pos.y = THREE.MathUtils.damp(p.pos.y, p.homePos.y, 10, dt);
      }

      const speed = Math.hypot(p.vel.x, p.vel.z);
      if (speed > 0.06) {
        if (p.kind === 'cone') {
          p.mesh.rotation.z = THREE.MathUtils.clamp(-p.vel.x * 0.05, -0.35, 0.35);
          p.mesh.rotation.x = THREE.MathUtils.clamp(p.vel.z * 0.05, -0.35, 0.35);
        } else {
          p.mesh.rotation.y += speed * dt * 1.4;
        }
      } else {
        p.mesh.rotation.x = THREE.MathUtils.damp(p.mesh.rotation.x, 0, 8, dt);
        p.mesh.rotation.z = THREE.MathUtils.damp(p.mesh.rotation.z, 0, 8, dt);
      }

      p.mesh.position.copy(p.pos);
    }

    // 7. Big Football Field (38, 10) E-W Projectile + Bounce Physics
    if (this.goalResetTimer > 0) {
      this.goalResetTimer = Math.max(0, this.goalResetTimer - dt);
      if (this.goalResetTimer === 0) {
        this.ballPos.set(38, 0.36, 10);
        this.ballVel.set(0, 0, 0);
      }
    } else {
      if (this.phase === 'PLAYING' && this.playerPos.y < 1.2) {
        const bdx = this.ballPos.x - this.playerPos.x;
        const bdz = this.ballPos.z - this.playerPos.z;
        const dist = Math.hypot(bdx, bdz);
        if (dist < 1.12 && dist > 0.001) {
          const playerSpeed = Math.hypot(this.playerVelX, this.playerVelZ);
          const kickPower = 11.5 + Math.min(10.5, playerSpeed * 0.65);
          this.ballVel.x = (bdx / dist) * kickPower;
          this.ballVel.z = (bdz / dist) * kickPower;
          this.ballVel.y = playerSpeed > 9.5 || !this.isGrounded ? 7.2 : 2.9;
          this.ballPos.x = this.playerPos.x + (bdx / dist) * 1.16;
          this.ballPos.z = this.playerPos.z + (bdz / dist) * 1.16;
          campusAudio.playBallKick();
        }
      }

      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        if (this.ballPos.y > 1.2) continue;
        const dx = this.ballPos.x - p.pos.x;
        const dz = this.ballPos.z - p.pos.z;
        const d = Math.hypot(dx, dz);
        const minD = 0.36 + p.radius;
        if (d < minD && d > 0.001) {
          const nx = dx / d;
          const nz = dz / d;
          p.vel.x -= nx * 4.5;
          p.vel.z -= nz * 4.5;
          this.ballVel.x = nx * Math.max(3.5, Math.abs(this.ballVel.x) * 0.7);
          this.ballVel.z = nz * Math.max(3.5, Math.abs(this.ballVel.z) * 0.7);
          this.ballPos.x = p.pos.x + nx * (minD + 0.04);
          this.ballPos.z = p.pos.z + nz * (minD + 0.04);
          campusAudio.playPropBump();
        }
      }

      const ballPond = this.findPondAt(this.ballPos.x, this.ballPos.z);
      this.ballVel.y -= (ballPond ? 10 : 22) * dt;
      this.ballPos.x += this.ballVel.x * dt;
      this.ballPos.y += this.ballVel.y * dt;
      this.ballPos.z += this.ballVel.z * dt;

      if (ballPond) {
        const floatY = ballPond.surfaceY + 0.1 + Math.sin(this.elapsed * 3.2) * 0.04;
        if (this.ballPos.y <= floatY) {
          if (this.ballVel.y < -2.2) {
            campusAudio.playSplash();
            this.spawnPondRipple(this.ballPos.x, this.ballPos.z, ballPond.surfaceY + 0.02);
          }
          this.ballPos.y = floatY;
          this.ballVel.y = 0;
        }
      } else if (this.ballPos.y <= 0.36) {
        this.ballPos.y = 0.36;
        if (this.ballVel.y < -2.4) {
          this.ballVel.y = -this.ballVel.y * 0.58;
        } else {
          this.ballVel.y = 0;
        }
      }

      const horizDamp = ballPond
        ? Math.exp(-3.5 * dt)
        : this.ballPos.y <= 0.38
        ? Math.exp(-2.1 * dt)
        : Math.exp(-0.45 * dt);
      this.ballVel.x *= horizDamp;
      this.ballVel.z *= horizDamp;

      const speed = Math.hypot(this.ballVel.x, this.ballVel.z);
      if (speed > 0.05) {
        this.world.soccerBall.rotation.x += this.ballVel.z * dt * 2.4;
        this.world.soccerBall.rotation.z -= this.ballVel.x * dt * 2.4;
      }

      // Animate swaying bullseye goal targets along West (15.65) & East (60.35) goal mouths
      this.world.goalTargets.forEach((tMesh, idx) => {
        tMesh.position.z = 10 + Math.sin(this.elapsed * 1.85 + idx * Math.PI) * 2.15;
        tMesh.rotation.y = Math.PI / 2 + Math.sin(this.elapsed * 2 + idx) * 0.16;
      });

      const inGoalZ = this.ballPos.z >= 6.9 && this.ballPos.z <= 13.1;
      if (inGoalZ && this.ballPos.y <= 2.65 && (this.ballPos.x <= 15.5 || this.ballPos.x >= 60.5)) {
        const targetIdx = this.ballPos.x <= 15.5 ? 0 : 1;
        const tMesh = this.world.goalTargets[targetIdx];
        const bullseye = Boolean(
          tMesh &&
            Math.hypot(this.ballPos.z - tMesh.position.z, this.ballPos.y - tMesh.position.y) < 0.92,
        );
        this.goalsCount += 1;
        this.goalStreak += 1;
        updateScoreboardCanvas(
          this.world.scoreboardCanvas,
          this.world.scoreboardTexture,
          this.goalsCount,
          this.goalStreak,
        );
        if (this.goalsCount >= 3) {
          this.callbacks.onUnlockBadge('striker_hattrick');
        }
        this.goalResetTimer = 1.6;
        campusAudio.playGoalCheer();
        this.spawnBurst(this.ballPos.x, 1.3, this.ballPos.z, bullseye ? 0x34d399 : 0xfbbf24, 26);
        this.callbacks.onGoalScored();
        this.callbacks.onGoalStreakBonus(this.goalsCount, this.goalStreak, bullseye);
      } else {
        if (this.ballPos.x < 13.5) {
          this.ballPos.x = 13.5;
          this.ballVel.x = Math.abs(this.ballVel.x) * 0.7;
        } else if (this.ballPos.x > 87.5) {
          this.ballPos.x = 87.5;
          this.ballVel.x = -Math.abs(this.ballVel.x) * 0.7;
        }
        if (this.ballPos.z < -6.6) {
          this.ballPos.z = -6.6;
          this.ballVel.z = Math.abs(this.ballVel.z) * 0.7;
        } else if (this.ballPos.z > 26.6) {
          this.ballPos.z = 26.6;
          this.ballVel.z = -Math.abs(this.ballVel.z) * 0.7;
        }
      }
    }
    this.world.soccerBall.position.copy(this.ballPos);

    // 7B. Interactive Gate-Side Sand Volleyball Physics (-37, 25)
    if (this.vballRallyCooldown > 0) {
      this.vballRallyCooldown = Math.max(0, this.vballRallyCooldown - dt);
    }
    if (this.phase === 'PLAYING' && this.playerPos.y < 2.2) {
      const vdx = this.vballPos.x - this.playerPos.x;
      const vdz = this.vballPos.z - this.playerPos.z;
      const vdist = Math.hypot(vdx, vdz);
      if (vdist < 1.08 && vdist > 0.001) {
        const playerSpeed = Math.hypot(this.playerVelX, this.playerVelZ);
        // Bump/serve high toward the net so it arcs cleanly over 2.43m net height
        const hitPower = 6.2 + Math.min(5.2, playerSpeed * 0.45);
        this.vballVel.x = (vdx / vdist) * hitPower;
        this.vballVel.z = (vdz / vdist) * hitPower;
        this.vballVel.y = !this.isGrounded ? 10.6 : 8.4;
        this.vballPos.x = this.playerPos.x + (vdx / vdist) * 1.12;
        this.vballPos.z = this.playerPos.z + (vdz / vdist) * 1.12;
        campusAudio.playBallKick();
      }
    }

    this.vballVel.y -= 17.5 * dt;
    this.vballPos.x += this.vballVel.x * dt;
    this.vballPos.y += this.vballVel.y * dt;
    this.vballPos.z += this.vballVel.z * dt;

    // Net collision between bottom tape (1.45m) and top tape (2.46m) across center X = -37
    const curSide = this.vballPos.x >= -37 ? 1 : -1;
    if (curSide !== this.vballPrevSide && Math.abs(this.vballPos.z - 25) <= 4.9) {
      if (this.vballPos.y >= 1.4 && this.vballPos.y <= 2.46) {
        this.vballVel.x = -this.vballVel.x * 0.45;
        this.vballPos.x = -37 + this.vballPrevSide * 0.28;
      } else if (this.vballPos.y > 2.46 && this.vballRallyCooldown <= 0) {
        this.vballRallyCooldown = 1.4;
        this.spawnBurst(-37, this.vballPos.y, this.vballPos.z, 0xfef08a, 14);
        campusAudio.playWaveChime();
        this.callbacks.onActivityNotice('Clean Net Volley!', 'Great shot over the Sand Court net!', 'emerald');
      }
    }
    this.vballPrevSide = this.vballPos.x >= -37 ? 1 : -1;

    if (this.vballPos.y <= 0.24) {
      this.vballPos.y = 0.24;
      if (this.vballVel.y < -2.1) {
        this.vballVel.y = -this.vballVel.y * 0.52;
      } else {
        this.vballVel.y = 0;
      }
    }
    const vbDamp = this.vballPos.y <= 0.26 ? Math.exp(-3.4 * dt) : Math.exp(-0.4 * dt);
    this.vballVel.x *= vbDamp;
    this.vballVel.z *= vbDamp;

    if (this.vballPos.x < -55.5) {
      this.vballPos.x = -55.5;
      this.vballVel.x = Math.abs(this.vballVel.x) * 0.65;
    } else if (this.vballPos.x > -18.5) {
      this.vballPos.x = -18.5;
      this.vballVel.x = -Math.abs(this.vballVel.x) * 0.65;
    }
    if (this.vballPos.z < 16.5) {
      this.vballPos.z = 16.5;
      this.vballVel.z = Math.abs(this.vballVel.z) * 0.65;
    } else if (this.vballPos.z > 33.5) {
      this.vballPos.z = 33.5;
      this.vballVel.z = -Math.abs(this.vballVel.z) * 0.65;
    }
    this.world.volleyball.rotation.x += this.vballVel.z * dt * 2.6;
    this.world.volleyball.rotation.z -= this.vballVel.x * dt * 2.6;
    this.world.volleyball.position.copy(this.vballPos);

    // 8. Skipped Pond Pebble Projectile + Water Ripple Pool
    if (this.skipStoneActive) {
      this.skipStoneVel.y -= 14.5 * dt;
      this.skipStonePos.addScaledVector(this.skipStoneVel, dt);
      if (this.skipStonePos.y <= 0.08) {
        this.skipStonePos.y = 0.08;
        this.spawnPondRipple(this.skipStonePos.x, this.skipStonePos.z, 0.08);
        this.spawnBurst(this.skipStonePos.x, 0.25, this.skipStonePos.z, 0xbae6fd, 8);
        campusAudio.playSplash();
        if (this.skipBouncesLeft > 0) {
          this.skipBouncesLeft--;
          this.skipStoneVel.y = 2.9 + this.skipBouncesLeft * 0.6;
          this.skipStoneVel.x *= 0.84;
          this.skipStoneVel.z *= 0.84;
        } else {
          this.skipStoneActive = false;
          this.skipStoneMesh.visible = false;
        }
      }
      this.skipStoneMesh.position.copy(this.skipStonePos);
      this.skipStoneMesh.rotation.y += dt * 14;
    }

    if (this.weatherMode === 'rain') {
      this.rainRippleTimer -= dt;
      if (this.rainRippleTimer <= 0) {
        this.rainRippleTimer = 0.16;
        const p = this.world.pondZones[Math.floor(Math.random() * this.world.pondZones.length)];
        this.spawnPondRipple(
          p.cx + (Math.random() - 0.5) * (p.halfW * 1.7),
          p.cz + (Math.random() - 0.5) * (p.halfD * 1.7),
          p.surfaceY + 0.02,
        );
      }
    }

    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      if (!r.active) continue;
      r.life += dt;
      if (r.life >= r.maxLife) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const prog = r.life / r.maxLife;
      r.mesh.scale.setScalar(1 + prog * 6.5);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.65;
    }

    // 9. Night Fireflies over Ponds & Park
    const showFireflies = this.nightFactor > 0.25 && this.weatherMode !== 'rain';
    for (let i = 0; i < this.fireflyAnchors.length; i++) {
      const f = this.fireflyAnchors[i];
      if (!showFireflies) {
        _dummy.position.set(f.x, -30, f.z);
        _dummy.scale.setScalar(0.001);
      } else {
        const t = this.elapsed * 1.4 + f.phase;
        _dummy.position.set(
          f.x + Math.sin(t) * 1.4,
          f.y + Math.sin(t * 1.7) * 0.45,
          f.z + Math.cos(t * 0.9) * 1.4,
        );
        const pulse = (0.65 + 0.55 * Math.sin(this.elapsed * 4.5 + f.phase)) * this.nightFactor;
        _dummy.scale.setScalar(Math.max(0.01, pulse));
      }
      _dummy.updateMatrix();
      this.fireflyMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.fireflyMesh.instanceMatrix.needsUpdate = true;

    // 10. Context Interaction Prompts
    if (this.phase === 'PLAYING') {
      let bestPrompt: ActivePrompt | null = null;
      let bestDistSq = Infinity;

      for (const lm of LANDMARKS) {
        const bx = lm.x + lm.spawnOffset.x;
        const bz = lm.z + lm.spawnOffset.z;
        const dx = this.playerPos.x - bx;
        const dz = this.playerPos.z - bz;
        const d2 = dx * dx + dz * dz;
        const maxR = Math.max(5.8, lm.radius * 0.68);
        if (d2 < maxR * maxR && d2 < bestDistSq) {
          bestDistSq = d2;
          bestPrompt = {
            kind: 'landmark',
            id: lm.id,
            title: lm.name,
            actionLabel: this.stampedIds.has(lm.id) ? 'Revisit Building' : 'Inspect & Stamp',
          };
        }
      }

      for (const npc of this.world.npcs) {
        const dx = this.playerPos.x - npc.rig.root.position.x;
        const dz = this.playerPos.z - npc.rig.root.position.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < 14 && d2 < bestDistSq) {
          bestDistSq = d2;
          bestPrompt = {
            kind: 'npc',
            id: npc.id,
            title: `${npc.name} · ${npc.role}`,
            actionLabel: 'Talk',
          };
        }
      }

      // Boat Boarding / Exiting
      if (!this.isBoating) {
        const bx = this.world.boat.group.position.x;
        const bz = this.world.boat.group.position.z;
        const d2Boat = (this.playerPos.x - bx) ** 2 + (this.playerPos.z - bz) ** 2;
        if (d2Boat < 16.0 && d2Boat < bestDistSq) {
          bestDistSq = d2Boat;
          bestPrompt = {
            kind: 'activity',
            id: 'boat_board',
            title: 'Campus Sampan Boat',
            actionLabel: 'Board & Row Pond',
          };
        }
      }

      if (!this.isRidingBike && !this.isBoating && this.playerPos.y < 1.1) {
        const bx = this.world.bicycle.group.position.x;
        const bz = this.world.bicycle.group.position.z;
        const d2Bike = (this.playerPos.x - bx) ** 2 + (this.playerPos.z - bz) ** 2;
        if (d2Bike < 10.5 && d2Bike < bestDistSq) {
          bestDistSq = d2Bike;
          bestPrompt = {
            kind: 'activity',
            id: 'bike_mount',
            title: 'Campus Bicycle',
            actionLabel: 'Mount & Ride (B)',
          };
        }
      }

      const d2Deck = (this.playerPos.x - 68.8) ** 2 + (this.playerPos.z - 10) ** 2;
      if (!this.isBoating && d2Deck < 7.5 && this.playerPos.y > -0.2 && this.playerPos.y < 1.2 && d2Deck < bestDistSq) {
        bestDistSq = d2Deck;
        bestPrompt = {
          kind: 'activity',
          id: 'pond_skip',
          title: 'East Pond Timber Jetty',
          actionLabel: 'Skip Pebble Across Pond',
        };
      }

      if (!this.seatedBench && !this.isBoating && this.playerPos.y < 1.0) {
        for (const bench of [
          { id: 'bench_west', x: -7 },
          { id: 'bench_east', x: 7 },
        ]) {
          const d2Bench = (this.playerPos.x - bench.x) ** 2 + (this.playerPos.z - 52) ** 2;
          if (d2Bench < 7.5 && d2Bench < bestDistSq) {
            bestDistSq = d2Bench;
            bestPrompt = {
              kind: 'activity',
              id: bench.id,
              title: 'South Park Bench',
              actionLabel: 'Sit & Relax',
            };
          }
        }
      }

      if (this.playerPos.y >= 10.6) {
        const d2Scope = (this.playerPos.x - -14) ** 2 + (this.playerPos.z - 7.6) ** 2;
        if (d2Scope < 9.5 && d2Scope < bestDistSq) {
          bestDistSq = d2Scope;
          bestPrompt = {
            kind: 'activity',
            id: 'telescope',
            title: 'Rooftop Brass Telescope',
            actionLabel: '360° Campus Panorama',
          };
        }
      }

      const catPos = this.natureSystem.cat.root.position;
      const d2Cat = (this.playerPos.x - catPos.x) ** 2 + (this.playerPos.z - catPos.z) ** 2;
      if (!this.isBoating && d2Cat < 7.5 && d2Cat < bestDistSq) {
        bestDistSq = d2Cat;
        bestPrompt = {
          kind: 'activity',
          id: 'cat_milo',
          title: 'Milo · Campus Tabby',
          actionLabel: this.natureSystem.cat.following ? 'Pet & Rest Here' : 'Pet & Follow Me',
        };
      }

      // Check Custom Waypoint clearance on arrival
      if (this.customWaypoint) {
        const d2Wp =
          (this.playerPos.x - this.customWaypoint.x) ** 2 +
          (this.playerPos.z - this.customWaypoint.z) ** 2;
        if (d2Wp < 9.0) {
          this.spawnBurst(this.customWaypoint.x, 1.5, this.customWaypoint.z, 0x10b981, 18);
          this.callbacks.onActivityNotice('Waypoint Reached', this.customWaypoint.label, 'emerald');
          this.setCustomWaypoint(null);
        }
      }

      // Time-Trial Checkpoint Circuit Logic
      if (this.timeTrialActive) {
        this.ttElapsed += dt;
        this.world.timeTrialRing.rotation.y += dt * 2.2;
        const gate = TIME_TRIAL_GATES[this.ttGateIdx];
        if (gate) {
          const dGate = Math.hypot(this.playerPos.x - gate.x, this.playerPos.z - gate.z);
          if (dGate < 3.8) {
            campusAudio.playCheckpoint();
            this.spawnBurst(gate.x, 1.8, gate.z, 0x22d3ee, 20);
            this.ttGateIdx++;
            if (this.ttGateIdx >= TIME_TRIAL_GATES.length) {
              const finishTime = this.ttElapsed;
              this.stopTimeTrial();
              this.callbacks.onTimeTrialUpdate(false, TIME_TRIAL_GATES.length, finishTime, finishTime);
              this.callbacks.onUnlockBadge('speed_runner');
            } else {
              const nextG = TIME_TRIAL_GATES[this.ttGateIdx];
              this.world.timeTrialRing.position.set(nextG.x, 2.1, nextG.z);
              this.world.timeTrialBeam.position.set(nextG.x, 13, nextG.z);
              this.callbacks.onActivityNotice(
                `Gate ${this.ttGateIdx}/${TIME_TRIAL_GATES.length} Cleared`,
                `Next: ${nextG.label}`,
                'sky',
              );
            }
          }
        }
        this.ttUiTimer -= dt;
        if (this.timeTrialActive && this.ttUiTimer <= 0) {
          this.ttUiTimer = 0.08;
          this.callbacks.onTimeTrialUpdate(true, this.ttGateIdx, this.ttElapsed);
        }
      }

      if (this.isBoating) {
        bestPrompt = {
          kind: 'activity',
          id: 'boat_exit',
          title: 'Rowing East Pond Sampan',
          actionLabel: 'Step Onto Pond Jetty',
        };
      } else if (!bestPrompt && this.isRidingBike) {
        bestPrompt = {
          kind: 'activity',
          id: 'bike_dismount',
          title: 'Riding Campus Bicycle',
          actionLabel: 'Park & Dismount (B)',
        };
      }

      const newKey = bestPrompt ? `${bestPrompt.kind}:${bestPrompt.id}:${bestPrompt.actionLabel}` : '';
      if (newKey !== this.currentPromptKey) {
        this.currentPromptKey = newKey;
        this.currentPrompt = bestPrompt;
        this.callbacks.onPromptChange(bestPrompt);
      }

      // Live Zone & Speedometer Telemetry (~5x/sec)
      this.telemetryTimer -= dt;
      if (this.telemetryTimer <= 0) {
        this.telemetryTimer = 0.2;
        const speedMs = Math.hypot(this.playerVelX, this.playerVelZ);
        const speedKmh = Math.round(speedMs * 2.2);
        this.callbacks.onTelemetryUpdate(this.getZoneLabel(), speedKmh);
      }
    }

    // 11. Particle Burst Pool
    let anyParticleUpdated = false;
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticleUpdated = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const shrink = 1 - p.life / p.maxLife;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 6, p.life * 4, 0);
      _dummy.scale.setScalar(Math.max(0.01, shrink * 1.1));
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyParticleUpdated) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }

    // 12. Temporary 3D Footprint Decals fade-out update
    this.footprints.update(dt);
  }

  private updateLightingAndAtmosphere(dt: number) {
    if (this.autoCycle && this.phase !== 'PAUSED') {
      this.timeHours = (this.timeHours + (dt / 16) * this.cycleSpeed) % 24;
    }

    const totalMins = Math.floor(this.timeHours * 60);
    if (totalMins !== this.lastReportedMinute) {
      this.lastReportedMinute = totalMins;
      this.callbacks.onTimeUpdate(this.timeHours);
      const slot = getCurrentScheduleSlot(this.timeHours);
      if (this.lastScheduleTitle && slot.title !== this.lastScheduleTitle && this.phase === 'PLAYING' && this.autoCycle) {
        campusAudio.playBellChime();
        this.callbacks.onScheduleTransition(slot.title, slot.activity);
      }
      this.lastScheduleTitle = slot.title;
    }

    let k0 = SKY_KEYFRAMES[0];
    let k1 = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1];
    for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
      if (this.timeHours >= SKY_KEYFRAMES[i].hour && this.timeHours <= SKY_KEYFRAMES[i + 1].hour) {
        k0 = SKY_KEYFRAMES[i];
        k1 = SKY_KEYFRAMES[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, k1.hour - k0.hour);
    const alpha = THREE.MathUtils.clamp((this.timeHours - k0.hour) / span, 0, 1);

    _skyTarget.lerpColors(_cA.setHex(k0.sky), _cB.setHex(k1.sky), alpha);
    _zenithTarget.lerpColors(_cA.setHex(k0.zenith), _cB.setHex(k1.zenith), alpha);
    _hemiSkyTarget.lerpColors(_cA.setHex(k0.hemiSky), _cB.setHex(k1.hemiSky), alpha);
    _hemiGroundTarget.lerpColors(_cA.setHex(k0.hemiGround), _cB.setHex(k1.hemiGround), alpha);
    _sunColorTarget.lerpColors(_cA.setHex(k0.sunColor), _cB.setHex(k1.sunColor), alpha);

    let sunInt = THREE.MathUtils.lerp(k0.sunInt, k1.sunInt, alpha);
    let hemiInt = THREE.MathUtils.lerp(k0.hemiInt, k1.hemiInt, alpha);
    let fogDens = THREE.MathUtils.lerp(k0.fog, k1.fog, alpha);
    const lanternGlow = THREE.MathUtils.lerp(k0.lanternGlow, k1.lanternGlow, alpha);
    const lanternInt = THREE.MathUtils.lerp(k0.lanternInt, k1.lanternInt, alpha);
    const spotInt = THREE.MathUtils.lerp(k0.spotInt, k1.spotInt, alpha);
    const exposure = THREE.MathUtils.lerp(k0.exposure, k1.exposure, alpha);

    if (this.weatherMode === 'rain') {
      _skyTarget.lerp(_cA.setHex(0x475569), 0.58);
      _zenithTarget.lerp(_cA.setHex(0x334155), 0.65);
      sunInt *= 0.58;
      hemiInt *= 0.88;
      fogDens *= 1.55;
    } else if (this.weatherMode === 'mist') {
      _skyTarget.lerp(_cA.setHex(0xd6dee6), 0.42);
      fogDens *= 2.05;
    }

    const sunAngle = ((this.timeHours - 6) / 24) * Math.PI * 2;
    const sunX = Math.cos(sunAngle) * 145;
    const sunY = Math.sin(sunAngle) * 115;
    const sunZ = Math.sin(sunAngle) * 26 + 24;
    this.sunMesh.position.set(sunX, sunY, sunZ);
    this.sunMesh.visible = sunY > -14 && this.weatherMode !== 'rain';

    const moonAngle = sunAngle + Math.PI;
    const moonX = Math.cos(moonAngle) * 145;
    const moonY = Math.sin(moonAngle) * 115;
    const moonZ = Math.sin(moonAngle) * 26 - 18;
    this.moonMesh.position.set(moonX, moonY, moonZ);
    this.moonMesh.visible = moonY > -14 && this.weatherMode !== 'rain';

    const sunElev = Math.sin(sunAngle);
    this.nightFactor = THREE.MathUtils.clamp((-sunElev + 0.12) / 0.45, 0, 1);
    this.starsMat.opacity = this.weatherMode === 'rain' ? 0 : this.nightFactor * 0.9;

    this.skyDomeMesh.position.copy(this.camera.position);
    this.skyShaderMat.uniforms.uHorizonColor.value.copy(_skyTarget);
    this.skyShaderMat.uniforms.uZenithColor.value.copy(_zenithTarget);
    _sunDir.set(sunX, sunY, sunZ).normalize();
    this.skyShaderMat.uniforms.uSunDir.value.copy(_sunDir);
    this.skyShaderMat.uniforms.uSunColor.value.copy(_sunColorTarget);
    this.skyShaderMat.uniforms.uSunStrength.value =
      this.weatherMode === 'rain' ? 0.15 : (1 - this.nightFactor * 0.85);

    const windMult =
      this.weatherMode === 'breeze' ? 2.4 : this.weatherMode === 'rain' ? 2.8 : 1.0;
    this.cloudMat.color.copy(_skyTarget).lerp(_cA.setHex(0xffffff), this.weatherMode === 'rain' ? 0.25 : 0.72);
    this.cloudMat.opacity = this.weatherMode === 'rain' ? 0.92 : 0.78 - this.nightFactor * 0.35;

    for (let c = 0; c < this.cloudClusters.length; c++) {
      const cl = this.cloudClusters[c];
      cl.x += cl.speed * windMult * dt;
      if (cl.x > 125) cl.x = -125;
    }
    for (let i = 0; i < this.cloudLobes.length; i++) {
      const lobe = this.cloudLobes[i];
      const cl = this.cloudClusters[lobe.clusterIdx];
      _dummy.position.set(cl.x + lobe.ox, cl.y + lobe.oy, cl.z + lobe.oz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(lobe.sx, lobe.sy, lobe.sz);
      _dummy.updateMatrix();
      this.cloudMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.cloudMesh.instanceMatrix.needsUpdate = true;

    const showBirds = this.nightFactor < 0.72 && this.weatherMode !== 'rain';
    this.birdSystem.update(dt, this.elapsed, showBirds, this.playerPos, windMult);
    this.natureSystem.update(
      dt,
      this.elapsed,
      this.playerPos,
      this.weatherMode,
      this.nightFactor,
      windMult,
      this.phase === 'PLAYING',
    );
    const nearPond = Boolean(
      this.activePond ||
        Math.hypot(this.playerPos.x - 79, this.playerPos.z - 10) < 18 ||
        Math.hypot(this.playerPos.x - 76, this.playerPos.z - 46) < 16,
    );
    campusAudio.updateAmbience(
      dt,
      this.weatherMode,
      this.nightFactor,
      nearPond,
      this.phase === 'PLAYING',
    );

    // Sunlit Pollen Motes / Dawn Mist Drifters
    const showMotes = this.nightFactor < 0.5 && this.weatherMode !== 'rain';
    this.moteMesh.visible = showMotes;
    if (showMotes) {
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const drift = this.elapsed * 0.4 + m.phase;
        _dummy.position.set(
          m.x + Math.sin(drift) * 1.8,
          m.y + Math.cos(drift * 1.3) * 0.45,
          m.z + Math.cos(drift * 0.8) * 1.8,
        );
        _dummy.rotation.set(drift, drift * 0.5, 0);
        _dummy.scale.setScalar(0.65 + Math.sin(this.elapsed * 2 + m.phase) * 0.35);
        _dummy.updateMatrix();
        this.moteMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.moteMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.weatherMode === 'rain') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 7.5 + Math.random() * 10.5;
        this.lightningFlash = 1.0;
        campusAudio.playThunder();
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.5);
        _skyTarget.lerp(_cA.setHex(0xe2e8f0), this.lightningFlash * 0.65);
        sunInt += this.lightningFlash * 3.2;
      }
      for (let i = 0; i < this.rainDrops.length; i++) {
        const r = this.rainDrops[i];
        r.y -= r.speed * dt;
        r.x += 2.8 * dt;
        if (r.y < 0) {
          r.y = 22 + Math.random() * 6;
          r.x = (Math.random() - 0.5) * 48;
          r.z = (Math.random() - 0.5) * 48;
        }
        _dummy.position.set(this.playerPos.x + r.x, r.y, this.playerPos.z + r.z);
        _dummy.rotation.set(0, 0, -0.14);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    } else {
      this.lightningFlash = 0;
    }

    if (sunY > 14) {
      this.sunLight.position.set(sunX * 0.55, Math.max(20, sunY * 0.72), sunZ * 0.9);
    } else {
      this.sunLight.position.set(moonX * 0.5, Math.max(28, moonY * 0.7), moonZ * 0.9);
    }

    (this.scene.background as THREE.Color).copy(_skyTarget);
    this.fog.color.copy(_skyTarget);
    this.fog.density = fogDens;
    this.hemiLight.color.copy(_hemiSkyTarget);
    this.hemiLight.groundColor.copy(_hemiGroundTarget);
    this.hemiLight.intensity = hemiInt;
    this.sunLight.color.copy(_sunColorTarget);
    this.sunLight.intensity = sunInt;
    this.renderer.toneMappingExposure = exposure;

    this.world.lanternGlowMeshes.forEach((m) => {
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = lanternGlow;
    });
    this.world.lanternLights.forEach((pl) => {
      pl.intensity = lanternInt;
    });
    this.world.stageSpotlights.forEach((sp) => {
      sp.intensity = spotInt;
    });
  }

  private updateCamera(dt: number) {
    if (this.phase === 'TITLE') {
      const orbitAngle = this.elapsed * 0.13;
      _camTargetPos.set(
        2 + Math.sin(orbitAngle) * 76,
        29 + Math.sin(orbitAngle * 2) * 5,
        8 + Math.cos(orbitAngle) * 72,
      );
      _camLookTarget.set(4, 3.5, 10);
      this.camCurrentPos.lerp(_camTargetPos, 1 - Math.exp(-3 * dt));
      this.camCurrentLook.lerp(_camLookTarget, 1 - Math.exp(-3 * dt));
    } else if (this.panoramaTimer > 0) {
      this.panoramaTimer = Math.max(0, this.panoramaTimer - dt);
      const sweep = ((6.5 - this.panoramaTimer) / 6.5) * Math.PI * 2;
      _camTargetPos.set(-14 + Math.sin(sweep) * 2.5, 13.8, 7.6 + Math.cos(sweep) * 2.5);
      _camLookTarget.set(
        -14 + Math.sin(sweep) * 42,
        8.5,
        7.6 + Math.cos(sweep) * 42,
      );
      this.camCurrentPos.lerp(_camTargetPos, 1 - Math.exp(-5 * dt));
      this.camCurrentLook.lerp(_camLookTarget, 1 - Math.exp(-5 * dt));
    } else if (this.tourActive) {
      this.tourProgress = (this.tourProgress + dt * 0.022) % 1;
      const nextT = (this.tourProgress + 0.04) % 1;
      this.tourCurve.getPointAt(this.tourProgress, _tourPos);
      this.tourCurve.getPointAt(nextT, _tourLook);
      _tourLook.y = Math.max(2.5, _tourLook.y - 6.5);
      this.camCurrentPos.lerp(_tourPos, 1 - Math.exp(-3.5 * dt));
      this.camCurrentLook.lerp(_tourLook, 1 - Math.exp(-3.5 * dt));

      const wpIdx = Math.floor(this.tourProgress * TOUR_WAYPOINTS.length) % TOUR_WAYPOINTS.length;
      const cap = TOUR_WAYPOINTS[wpIdx]?.label ?? 'Darul Huda Assam';
      if (cap !== this.lastTourCaption) {
        this.lastTourCaption = cap;
        this.callbacks.onTourCaptionChange(cap);
      }
    } else if (this.cameraMode === 'drone') {
      _camTargetPos.copy(this.dronePos);
      const lookPitch = THREE.MathUtils.clamp((this.camPitch - 0.35) * 1.4, -0.75, 0.85);
      _camLookTarget.set(
        this.dronePos.x - Math.sin(this.camYaw) * 14,
        this.dronePos.y - Math.sin(lookPitch) * 10,
        this.dronePos.z - Math.cos(this.camYaw) * 14,
      );
      this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, _camTargetPos.x, 12, dt);
      this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, _camTargetPos.y, 12, dt);
      this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, _camTargetPos.z, 12, dt);
      this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, _camLookTarget.x, 14, dt);
      this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, _camLookTarget.y, 14, dt);
      this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, _camLookTarget.z, 14, dt);
    } else if (this.cameraMode === 'firstperson') {
      const headHeight = this.seatedBench ? 1.15 : this.isRidingBike ? 1.85 : this.isBoating ? 1.45 : 1.66;
      _camTargetPos.set(this.playerPos.x, this.playerPos.y + headHeight, this.playerPos.z);
      const lookPitch = THREE.MathUtils.clamp((this.camPitch - 0.52) * 1.15, -0.55, 0.72);
      _camLookTarget.set(
        this.playerPos.x - Math.sin(this.camYaw) * 8,
        this.playerPos.y + headHeight - Math.sin(lookPitch) * 6,
        this.playerPos.z - Math.cos(this.camYaw) * 8,
      );
      this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, _camTargetPos.x, 18, dt);
      this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, _camTargetPos.y, 18, dt);
      this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, _camTargetPos.z, 18, dt);

      this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, _camLookTarget.x, 20, dt);
      this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, _camLookTarget.y, 20, dt);
      this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, _camLookTarget.z, 20, dt);
    } else {
      const horizDist = Math.cos(this.camPitch) * this.camDist;
      const vertDist = Math.sin(this.camPitch) * this.camDist;
      _camTargetPos.set(
        this.playerPos.x + Math.sin(this.camYaw) * horizDist,
        Math.max(0.6, this.playerPos.y + 1.8 + vertDist),
        this.playerPos.z + Math.cos(this.camYaw) * horizDist,
      );
      _camLookTarget.set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z);

      this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, _camTargetPos.x, 10, dt);
      this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, _camTargetPos.y, 10, dt);
      this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, _camTargetPos.z, 10, dt);

      this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, _camLookTarget.x, 14, dt);
      this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, _camLookTarget.y, 14, dt);
      this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, _camLookTarget.z, 14, dt);
    }

    this.camera.position.copy(this.camCurrentPos);
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer * 4;
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity * decay;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * decay;
    }
    this.camera.lookAt(this.camCurrentLook);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    if (this.phase === 'PLAYING') {
      this.updatePlayer(dt);
    }
    this.updateWorldAndInteractions(dt);
    this.updateLightingAndAtmosphere(dt);
    this.updateCamera(dt);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.world.disposables.forEach((d) => d.dispose());
    this.skyDomeMesh.geometry.dispose();
    this.skyShaderMat.dispose();
    this.cloudMesh.geometry.dispose();
    this.cloudMat.dispose();
    this.birdSystem.dispose();
    this.natureSystem.dispose();
    this.footprints.dispose();
    this.umbrellaGroup.children.forEach((c) => {
      const m = c as THREE.Mesh;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.rainMesh.geometry.dispose();
    (this.rainMesh.material as THREE.Material).dispose();
    this.moteMesh.geometry.dispose();
    (this.moteMesh.material as THREE.Material).dispose();
    this.ripples.forEach((r) => {
      r.mesh.geometry.dispose();
      (r.mesh.material as THREE.Material).dispose();
    });
    this.skipStoneMesh.geometry.dispose();
    (this.skipStoneMesh.material as THREE.Material).dispose();
    this.sunMesh.geometry.dispose();
    (this.sunMesh.material as THREE.Material).dispose();
    this.sunGlowMesh.geometry.dispose();
    (this.sunGlowMesh.material as THREE.Material).dispose();
    this.moonMesh.geometry.dispose();
    (this.moonMesh.material as THREE.Material).dispose();
    this.starsPoints.geometry.dispose();
    this.starsMat.dispose();
    this.fireflyMesh.geometry.dispose();
    (this.fireflyMesh.material as THREE.Material).dispose();
    this.torchOrb.geometry.dispose();
    (this.torchOrb.material as THREE.Material).dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
