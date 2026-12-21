import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import cabinetBackdropUrl from './assets/images/claw_cabinet_backdrop_1797839900864.jpg';
import { DEITY_DOLLS } from './deityData';
import { DOLL_CATALOG } from './dollCatalog';
import { createDoll3D, detectSoftwareGl, disposeObject3D } from './dolls3d';
import type { CabinetSkin, DollSpec, GrabOutcome, GrabPhase } from './types';

interface DollSlot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface PlacedDoll {
  spec: DollSpec;
  group: THREE.Group;
  shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  hitMesh: THREE.Mesh;
  slot: DollSlot;
  basePos: THREE.Vector3;
  baseYaw: number;
  phase: number;
}

interface ClawAssembly {
  gantry: THREE.Group;
  cable: THREE.Mesh;
  head: THREE.Group;
  prongs: THREE.Group[];
  carryAnchor: THREE.Group;
}

interface SparkleParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

type AnimInternalPhase =
  | 'move'
  | 'descend'
  | 'grip'
  | 'lift-win'
  | 'carry'
  | 'drop-win'
  | 'lift-slip'
  | 'slip-fall'
  | 'return';

interface GrabAnimState {
  phase: AnimInternalPhase;
  t: number;
  index: number;
  entry: PlacedDoll;
  willCatch: boolean;
  onPhase?: (phase: GrabPhase, doll: DollSpec) => void;
  resolve: (outcome: GrabOutcome) => void;
  startX: number;
  startZ: number;
  startHeadY: number;
  carryStartX: number;
  carryStartZ: number;
  retStartX: number;
  retStartZ: number;
  slipMidY: number;
  slipDropHeight: number;
  carriedClone: THREE.Group | null;
}

export interface ClawMachineOptions {
  onSelectDoll?: (spec: DollSpec, index: number) => void;
}

export interface PlayGrabOptions {
  targetIndex?: number;
  willCatch: boolean;
  onPhase?: (phase: GrabPhase, doll: DollSpec) => void;
}

const FLOOR_Y = 0;
const RAIL_Y = 4.35;
const CLAW_HOME_Y = 3.55;
const CHUTE_POS = new THREE.Vector3(-2.35, 0, 0.95);

const DOLL_SLOTS: DollSlot[] = [
  { x: -2.25, y: 0.42, z: -1.15, yaw: 0.25 },
  { x: -1.35, y: 0.42, z: -1.25, yaw: -0.18 },
  { x: -0.45, y: 0.42, z: -1.18, yaw: 0.14 },
  { x: 0.45, y: 0.42, z: -1.22, yaw: -0.2 },
  { x: 1.35, y: 0.42, z: -1.15, yaw: 0.16 },
  { x: 2.25, y: 0.42, z: -1.2, yaw: -0.28 },
  { x: -1.15, y: 0, z: 0.15, yaw: 0.22 },
  { x: -0.15, y: 0, z: 0.22, yaw: -0.12 },
  { x: 0.85, y: 0, z: 0.18, yaw: 0.15 },
  { x: 1.85, y: 0, z: 0.24, yaw: -0.22 },
  { x: 0.35, y: 0, z: 1.18, yaw: -0.08 },
  { x: 1.55, y: 0, z: 1.15, yaw: -0.18 },
];

function createCheckerFloorTexture(
  maxAniso: number,
  colorA = '#fdf0f8',
  colorB = '#edd9f4'
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cells = 8;
    const step = size / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
        ctx.fillRect(x * step, y * step, step, step);
        ctx.strokeStyle = 'rgba(180, 150, 195, 0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x * step + 0.5, y * step + 0.5, step - 1, step - 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  tex.anisotropy = maxAniso;
  return tex;
}

function createBackWallFallbackTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, '#9d82c4');
    grad.addColorStop(0.45, '#e8b9dc');
    grad.addColorStop(0.82, '#fff0e0');
    grad.addColorStop(1, '#ecc8e4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 384);

    ctx.strokeStyle = 'rgba(232, 186, 146, 0.65)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 484, 356);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSideWallTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#8d73b8');
    grad.addColorStop(0.42, '#dab3da');
    grad.addColorStop(0.8, '#fae7e6');
    grad.addColorStop(1, '#e5c6e4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle arcade glass sheen stripes & rose-gold trim lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(42, 0, 28, 512);
    ctx.fillRect(442, 0, 22, 512);

    ctx.strokeStyle = 'rgba(235, 194, 152, 0.42)';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 472, 472);

    // Soft starlight glints matching the back artwork
    ctx.fillStyle = 'rgba(255, 248, 226, 0.68)';
    const glints: Array<[number, number, number]> = [
      [110, 96, 8],
      [388, 128, 10],
      [256, 74, 7],
      [164, 232, 6],
      [352, 268, 7],
    ];
    glints.forEach(([sx, sy, r]) => {
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.quadraticCurveTo(sx, sy, sx + r, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + r);
      ctx.quadraticCurveTo(sx, sy, sx - r, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - r);
      ctx.fill();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(84, 46, 114, 0.38)');
    grad.addColorStop(0.6, 'rgba(84, 46, 114, 0.15)');
    grad.addColorStop(1, 'rgba(84, 46, 114, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildClawAssembly(): ClawAssembly {
  const gantry = new THREE.Group();
  gantry.position.set(0, RAIL_Y, 0);

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xe9e1f2,
    roughness: 0.22,
    metalness: 0.88,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf48fb8,
    roughness: 0.32,
    metalness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6cf7c,
    roughness: 0.28,
    metalness: 0.72,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x76648c,
    roughness: 0.45,
    metalness: 0.6,
  });

  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.56), metalMat);
  carriage.castShadow = true;
  gantry.add(carriage);

  const carriageTrim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.6), trimMat);
  carriageTrim.position.y = -0.08;
  gantry.add(carriageTrim);

  const cableGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 10);
  const cable = new THREE.Mesh(cableGeo, cableMat);
  cable.position.y = -0.4;
  gantry.add(cable);

  const head = new THREE.Group();
  head.position.y = CLAW_HOME_Y - RAIL_Y;
  gantry.add(head);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.32, 18), metalMat);
  hub.castShadow = true;
  head.add(hub);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 22), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.04;
  head.add(ring);

  const prongs: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(angle) * 0.21, -0.14, Math.sin(angle) * 0.21);
    pivot.rotation.y = -angle;

    const armGroup = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.32, 6, 10), metalMat);
    upper.position.set(0.14, -0.18, 0);
    upper.rotation.z = 0.58;
    upper.castShadow = true;
    armGroup.add(upper);

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.32, 6, 10), metalMat);
    lower.position.set(0.16, -0.5, 0);
    lower.rotation.z = -0.5;
    lower.castShadow = true;
    armGroup.add(lower);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), trimMat);
    tip.position.set(0.05, -0.66, 0);
    armGroup.add(tip);

    pivot.add(armGroup);
    head.add(pivot);
    prongs.push(armGroup);
  }

  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(0, -1.24, 0);
  head.add(carryAnchor);

  return { gantry, cable, head, prongs, carryAnchor };
}

export class ClawMachine3D {
  private container: HTMLElement;
  private onSelectDoll?: (spec: DollSpec, index: number) => void;
  private isSoftwareGl: boolean;
  private disposed = false;
  private frameId = 0;
  private dolls: PlacedDoll[] = [];
  private selectedIndex = -1;
  private busy = false;
  private animState: GrabAnimState | null = null;
  private sparkles: SparkleParticle[] = [];
  private clock = new THREE.Clock();

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private envRT!: THREE.WebGLRenderTarget;
  private crossBeam!: THREE.Mesh;
  private targetRing!: THREE.Mesh;
  private claw!: ClawAssembly;
  private shadowTex!: THREE.CanvasTexture;
  private floorTex!: THREE.CanvasTexture;
  private sideWallTex!: THREE.CanvasTexture;
  private fallbackBackTex!: THREE.CanvasTexture;
  private backdropTex: THREE.Texture | null = null;
  private floorMat!: THREE.MeshStandardMaterial;
  private shelfMat!: THREE.MeshStandardMaterial;
  private trimMat!: THREE.MeshStandardMaterial;
  private ledPrimaryMat!: THREE.MeshBasicMaterial;
  private ledSecondaryMat!: THREE.MeshBasicMaterial;
  private chuteWellMat!: THREE.MeshStandardMaterial;
  private lanternLight!: THREE.PointLight;
  private starMat!: THREE.MeshBasicMaterial;
  private dollsGroup!: THREE.Group;
  private sparkleGroup!: THREE.Group;

  private _raycaster = new THREE.Raycaster();
  private _pointer = new THREE.Vector2();
  private _onResize!: () => void;
  private _resizeObserver!: ResizeObserver;
  private _onClick!: (event: MouseEvent) => void;
  private _onContextLost!: (e: Event) => void;
  private _onContextRestored!: () => void;

  constructor(container: HTMLElement, { onSelectDoll }: ClawMachineOptions = {}) {
    this.container = container;
    this.onSelectDoll = onSelectDoll;
    this.isSoftwareGl = detectSoftwareGl();

    this._initScene();
    this._buildCabinetInterior();
    this._setupEvents();
    this.restockDolls();
    this._startLoop();
  }

  private _initScene(): void {
    const w = Math.max(300, this.container.clientWidth || 560);
    const h = Math.max(300, this.container.clientHeight || 440);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#2a153a');
    this.scene.fog = new THREE.Fog('#e9c9e8', 12.5, 22);

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
    this.camera.position.set(0, 2.75, 7.65);
    this.camera.lookAt(0, 1.48, -0.15);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.replaceChildren(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.cursor = 'pointer';

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xfbeeff, 0xffdfc8, 0.98);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e4, 1.38);
    key.position.set(3.2, 6.8, 4.8);
    if (!this.isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 16;
      key.shadow.camera.left = -4.2;
      key.shadow.camera.right = 4.2;
      key.shadow.camera.top = 4.5;
      key.shadow.camera.bottom = -2.5;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xffb5dd, 0.72);
    rim.position.set(-4.2, 3.8, -3.5);
    this.scene.add(rim);

    // Subtle warm lantern ambiance near the upper back panel
    this.lanternLight = new THREE.PointLight(0xffd7ab, 0.9, 8.8, 2);
    this.lanternLight.position.set(0, 3.6, -1.3);
    this.scene.add(this.lanternLight);
  }

  private _buildCabinetInterior(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    this.floorTex = createCheckerFloorTexture(maxAniso);
    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTex,
      roughness: 0.56,
      metalness: 0.06,
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 4.4), this.floorMat);
    floor.position.set(0, FLOOR_Y - 0.1, 0);
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.shelfMat = new THREE.MeshStandardMaterial({
      color: 0xebd4f5,
      roughness: 0.68,
      metalness: 0.04,
    });
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.42, 1.55), this.shelfMat);
    shelf.position.set(0, 0.21, -1.25);
    shelf.receiveShadow = true;
    this.scene.add(shelf);

    // Rose-gold stage molding along the riser front edge
    this.trimMat = new THREE.MeshStandardMaterial({
      color: 0xecc48b,
      roughness: 0.3,
      metalness: 0.72,
    });
    const shelfTrim = new THREE.Mesh(new THREE.BoxGeometry(6.42, 0.06, 0.06), this.trimMat);
    shelfTrim.position.set(0, 0.4, -0.47);
    this.scene.add(shelfTrim);

    // Bespoke professional Japanese arcade interior back-panel artwork
    this.fallbackBackTex = createBackWallFallbackTexture(maxAniso);
    const backWallMat = new THREE.MeshStandardMaterial({
      map: this.fallbackBackTex,
      roughness: 0.86,
      metalness: 0.02,
      emissive: new THREE.Color('#3b2048'),
      emissiveIntensity: 0.12,
    });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(6.64, 4.98), backWallMat);
    backWall.position.set(0, 2.42, -2.04);
    this.scene.add(backWall);

    const texLoader = new THREE.TextureLoader();
    texLoader.load(
      cabinetBackdropUrl,
      (loadedTex) => {
        if (this.disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = maxAniso;
        loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
        loadedTex.magFilter = THREE.LinearFilter;
        this.backdropTex = loadedTex;
        backWallMat.map = loadedTex;
        backWallMat.emissiveMap = loadedTex;
        backWallMat.emissive = new THREE.Color('#ffffff');
        backWallMat.emissiveIntensity = 0.22;
        backWallMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep clean procedural fallback texture if artwork fails to load
      }
    );

    // Coordinated twilight-sakura side walls
    this.sideWallTex = createSideWallTexture(maxAniso);
    const sideMat = new THREE.MeshStandardMaterial({
      map: this.sideWallTex,
      roughness: 0.82,
      metalness: 0.04,
    });
    [-3.3, 3.3].forEach((x) => {
      const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5.4), sideMat);
      sideWall.position.set(x, 2.5, 0);
      sideWall.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(sideWall);
    });

    // Illuminated vertical corner LED light pillars + overhead arcade light bar
    this.ledPrimaryMat = new THREE.MeshBasicMaterial({ color: 0xffd7ee });
    this.ledSecondaryMat = new THREE.MeshBasicMaterial({ color: 0xffe9b5 });
    const pillarGeo = new THREE.CylinderGeometry(0.052, 0.052, 4.85, 12);
    [-3.22, 3.22].forEach((x) => {
      const pillar = new THREE.Mesh(pillarGeo, this.ledPrimaryMat);
      pillar.position.set(x, 2.42, -1.96);
      this.scene.add(pillar);

      const casing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.9, 0.11), this.trimMat);
      casing.position.set(x + (x < 0 ? -0.05 : 0.05), 2.42, -2.0);
      this.scene.add(casing);
    });

    const topLightBar = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.08, 0.14), this.ledSecondaryMat);
    topLightBar.position.set(0, 4.78, -1.92);
    this.scene.add(topLightBar);

    // Prize chute enclosure
    const chuteGroup = new THREE.Group();
    chuteGroup.position.set(CHUTE_POS.x, 0, CHUTE_POS.z);
    this.chuteWellMat = new THREE.MeshStandardMaterial({ color: 0x4b2963, roughness: 0.65 });
    const chuteWell = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.04, 1.38), this.chuteWellMat);
    chuteWell.position.y = 0.02;
    chuteGroup.add(chuteWell);

    const acrylicMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const trimPinkMat = new THREE.MeshStandardMaterial({
      color: 0xf28db8,
      roughness: 0.36,
      metalness: 0.18,
    });
    const divRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 1.42), acrylicMat);
    divRight.position.set(0.69, 0.48, 0);
    chuteGroup.add(divRight);
    const divBack = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.95, 0.06), acrylicMat);
    divBack.position.set(0, 0.48, -0.69);
    chuteGroup.add(divBack);
    const topRight = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 1.46), trimPinkMat);
    topRight.position.set(0.69, 0.96, 0);
    chuteGroup.add(topRight);
    const topBack = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.08, 0.09), trimPinkMat);
    topBack.position.set(0, 0.96, -0.69);
    chuteGroup.add(topBack);
    this.scene.add(chuteGroup);

    // Overhead gantry rails
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xd8cee6,
      roughness: 0.24,
      metalness: 0.86,
    });
    const backRail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.4, 12), railMat);
    backRail.rotation.z = Math.PI / 2;
    backRail.position.set(0, RAIL_Y + 0.1, -1.6);
    this.scene.add(backRail);

    const frontRail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.4, 12), railMat);
    frontRail.rotation.z = Math.PI / 2;
    frontRail.position.set(0, RAIL_Y + 0.1, 1.5);
    this.scene.add(frontRail);

    this.crossBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.2, 12), railMat);
    this.crossBeam.rotation.x = Math.PI / 2;
    this.crossBeam.position.set(0, RAIL_Y + 0.08, 0);
    this.scene.add(this.crossBeam);

    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.58, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffc845,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    this.claw = buildClawAssembly();
    this.scene.add(this.claw.gantry);
    this._updateClawCable();

    this.shadowTex = createContactShadowTexture();
    this.dollsGroup = new THREE.Group();
    this.scene.add(this.dollsGroup);

    this.starMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const starGeo = new THREE.OctahedronGeometry(0.09, 0);
    this.sparkleGroup = new THREE.Group();
    this.scene.add(this.sparkleGroup);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(starGeo, this.starMat);
      m.visible = false;
      this.sparkleGroup.add(m);
      this.sparkles.push({
        mesh: m,
        vel: new THREE.Vector3(),
        life: 0,
      });
    }
  }

  private _updateClawCable(): void {
    const headLocalY = this.claw.head.position.y;
    const len = Math.max(0.2, Math.abs(headLocalY));
    this.claw.cable.scale.set(1, len, 1);
    this.claw.cable.position.y = headLocalY / 2;
  }

  private _setProngsOpen(openAmount: number): void {
    const angle = THREE.MathUtils.lerp(-0.18, 0.52, openAmount);
    this.claw.prongs.forEach((p) => {
      p.rotation.z = angle;
    });
  }

  public applySkin(skin: CabinetSkin): void {
    const s = skin.scene3d;
    this.ledPrimaryMat.color.setHex(s.ledPrimary);
    this.ledSecondaryMat.color.setHex(s.ledSecondary);
    this.shelfMat.color.setHex(s.shelfColor);
    this.trimMat.color.setHex(s.trimColor);
    this.lanternLight.color.setHex(s.lanternColor);
    this.chuteWellMat.color.setHex(s.chuteColor);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const nextFloor = createCheckerFloorTexture(maxAniso, s.floorA, s.floorB);
    const prevFloor = this.floorTex;
    this.floorTex = nextFloor;
    this.floorMat.map = nextFloor;
    this.floorMat.needsUpdate = true;
    if (prevFloor) prevFloor.dispose();
  }

  public restockDolls(pinnedDollId: string | null = null): void {
    this.dolls.forEach((entry) => {
      this.dollsGroup.remove(entry.group);
      this.dollsGroup.remove(entry.shadow);
      disposeObject3D(entry.group);
      entry.shadow.geometry.dispose();
      entry.shadow.material.dispose();
    });
    this.dolls = [];
    this.selectedIndex = -1;
    this.targetRing.visible = false;

    const chosen: DollSpec[] = [];
    if (pinnedDollId) {
      const pinned = DOLL_CATALOG.find((d) => d.id === pinnedDollId);
      if (pinned) chosen.push(pinned);
    }

    // Ensure at least 1 Deity doll (5% chance) is featured in the cabinet
    if (!chosen.some((d) => d.rarity === 'deity') && DEITY_DOLLS.length > 0) {
      const randomDeity = DEITY_DOLLS[Math.floor(Math.random() * DEITY_DOLLS.length)];
      chosen.push(randomDeity);
    }

    const regularPool = DOLL_CATALOG.filter((d) => d.rarity !== 'deity').sort(
      () => Math.random() - 0.5
    );
    for (const d of regularPool) {
      if (chosen.length >= DOLL_SLOTS.length) break;
      if (!chosen.some((x) => x.id === d.id)) chosen.push(d);
    }

    // Place deity prominently on the center-back riser (slot 2 or 3) unless pinned
    const deityIdx = chosen.findIndex((d) => d.rarity === 'deity');
    if (deityIdx >= 0 && deityIdx !== 3 && chosen.length > 3) {
      const tmp = chosen[3];
      chosen[3] = chosen[deityIdx];
      chosen[deityIdx] = tmp;
    }

    if (pinnedDollId && chosen.length > 7) {
      const pinIdx = chosen.findIndex((d) => d.id === pinnedDollId);
      if (pinIdx >= 0 && pinIdx !== 7) {
        const tmp = chosen[7];
        chosen[7] = chosen[pinIdx];
        chosen[pinIdx] = tmp;
      }
    }

    const scale = 0.62;
    chosen.forEach((spec, idx) => {
      const slot = DOLL_SLOTS[idx];
      const dollGroup = createDoll3D(spec);
      dollGroup.scale.setScalar(scale);
      dollGroup.position.set(slot.x, slot.y, slot.z);
      dollGroup.rotation.y = slot.yaw;

      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 1.7, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.set(0, 0.85, 0);
      hitMesh.userData.dollSlotIndex = idx;
      dollGroup.add(hitMesh);

      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 1.15),
        new THREE.MeshBasicMaterial({
          map: this.shadowTex,
          transparent: true,
          depthWrite: false,
        })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(slot.x, slot.y + 0.015, slot.z);

      this.dollsGroup.add(shadow);
      this.dollsGroup.add(dollGroup);

      this.dolls.push({
        spec,
        group: dollGroup,
        shadow,
        hitMesh,
        slot,
        basePos: new THREE.Vector3(slot.x, slot.y, slot.z),
        baseYaw: slot.yaw,
        phase: idx * 0.7,
      });
    });

    if (pinnedDollId) {
      const idx = this.dolls.findIndex((d) => d.spec.id === pinnedDollId);
      if (idx >= 0) this.selectDollSlot(idx, true);
    }
  }

  public selectDollSlot(index: number, silent = false): void {
    if (this.busy || index < 0 || index >= this.dolls.length) return;
    this.selectedIndex = index;
    const entry = this.dolls[index];
    this.targetRing.position.set(entry.slot.x, entry.slot.y + 0.025, entry.slot.z);
    this.targetRing.visible = true;
    if (!silent && this.onSelectDoll) {
      this.onSelectDoll(entry.spec, index);
    }
  }

  public clearSelection(): void {
    this.selectedIndex = -1;
    this.targetRing.visible = false;
  }

  public getActiveDolls(): DollSpec[] {
    return this.dolls.map((d) => d.spec);
  }

  public getSelectedDoll(): DollSpec | null {
    if (this.selectedIndex >= 0 && this.selectedIndex < this.dolls.length) {
      return this.dolls[this.selectedIndex].spec;
    }
    return null;
  }

  public pickTargetSlotIndex(): number {
    if (!this.dolls.length) return -1;
    if (this.selectedIndex >= 0 && this.selectedIndex < this.dolls.length) {
      return this.selectedIndex;
    }
    return Math.floor(Math.random() * this.dolls.length);
  }

  public getDollAtSlot(index: number): DollSpec | null {
    if (index >= 0 && index < this.dolls.length) {
      return this.dolls[index].spec;
    }
    return null;
  }

  private _spawnSparkles(origin: THREE.Vector3): void {
    this.sparkles.forEach((sp) => {
      sp.mesh.position.copy(origin);
      sp.mesh.visible = true;
      sp.vel.set(
        (Math.random() - 0.5) * 3.2,
        1.5 + Math.random() * 2.4,
        (Math.random() - 0.5) * 2.4
      );
      sp.life = 1.0;
    });
  }

  public trigger3dBurst(colorHex: number, mode: 'claw' | 'chute' = 'claw'): void {
    this.starMat.color.setHex(colorHex);
    const origin =
      mode === 'chute'
        ? new THREE.Vector3(CHUTE_POS.x, 1.45, CHUTE_POS.z)
        : new THREE.Vector3(
            this.claw.gantry.position.x,
            Math.max(1.1, RAIL_Y + this.claw.head.position.y - 0.8),
            this.claw.gantry.position.z
          );
    this._spawnSparkles(origin);
  }

  public playGrab({ targetIndex, willCatch, onPhase }: PlayGrabOptions): Promise<GrabOutcome | null> {
    if (this.busy || !this.dolls.length) return Promise.resolve(null);
    this.busy = true;

    const index =
      typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex < this.dolls.length
        ? targetIndex
        : this.pickTargetSlotIndex();
    const entry = this.dolls[index];
    this.targetRing.position.set(entry.slot.x, entry.slot.y + 0.025, entry.slot.z);
    this.targetRing.visible = true;

    return new Promise<GrabOutcome>((resolve) => {
      this.animState = {
        phase: 'move',
        t: 0,
        index,
        entry,
        willCatch,
        onPhase,
        resolve,
        startX: this.claw.gantry.position.x,
        startZ: this.claw.gantry.position.z,
        startHeadY: this.claw.head.position.y,
        carryStartX: 0,
        carryStartZ: 0,
        retStartX: 0,
        retStartZ: 0,
        slipMidY: 0,
        slipDropHeight: 0,
        carriedClone: null,
      };
      if (onPhase) onPhase('move', entry.spec);
    });
  }

  private _stepGrabAnimation(dt: number): void {
    const a = this.animState;
    if (!a) return;
    a.t += dt;
    const entry = a.entry;
    const targetX = entry.slot.x;
    const targetZ = entry.slot.z;
    const grabHeadY = entry.slot.y + 1.24 - RAIL_Y;
    const homeHeadY = CLAW_HOME_Y - RAIL_Y;

    const easeInOut = (u: number): number =>
      u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

    if (a.phase === 'move') {
      const dur = 0.72;
      const u = Math.min(1, a.t / dur);
      const e = easeInOut(u);
      this.claw.gantry.position.x = THREE.MathUtils.lerp(a.startX, targetX, e);
      this.claw.gantry.position.z = THREE.MathUtils.lerp(a.startZ, targetZ, e);
      this.crossBeam.position.x = this.claw.gantry.position.x;
      this._setProngsOpen(THREE.MathUtils.lerp(0.45, 0.95, e));
      if (u >= 1) {
        a.phase = 'descend';
        a.t = 0;
        if (a.onPhase) a.onPhase('descend', entry.spec);
      }
    } else if (a.phase === 'descend') {
      const dur = 0.65;
      const u = Math.min(1, a.t / dur);
      const e = easeInOut(u);
      this.claw.head.position.y = THREE.MathUtils.lerp(homeHeadY, grabHeadY, e);
      this._updateClawCable();
      if (u >= 1) {
        a.phase = 'grip';
        a.t = 0;
        if (a.onPhase) a.onPhase('grip', entry.spec);
      }
    } else if (a.phase === 'grip') {
      const dur = 0.34;
      const u = Math.min(1, a.t / dur);
      const e = easeInOut(u);
      this._setProngsOpen(THREE.MathUtils.lerp(0.95, 0.08, e));
      const squish = 1 - Math.sin(u * Math.PI) * 0.08;
      entry.group.scale.set(0.62 * (2 - squish), 0.62 * squish, 0.62 * (2 - squish));
      if (u >= 1) {
        entry.group.scale.setScalar(0.62);
        entry.group.visible = false;
        entry.shadow.visible = false;
        const carried = createDoll3D(entry.spec);
        carried.scale.setScalar(0.62);
        carried.rotation.y = entry.baseYaw;
        this.claw.carryAnchor.add(carried);
        a.carriedClone = carried;
        a.phase = a.willCatch ? 'lift-win' : 'lift-slip';
        a.t = 0;
        if (a.onPhase) a.onPhase('lift', entry.spec);
      }
    } else if (a.phase === 'lift-win') {
      const dur = 0.72;
      const u = Math.min(1, a.t / dur);
      const e = easeInOut(u);
      this.claw.head.position.y = THREE.MathUtils.lerp(grabHeadY, homeHeadY, e);
      this._updateClawCable();
      if (a.carriedClone) {
        a.carriedClone.rotation.z = Math.sin(a.t * 9) * 0.12;
      }
      if (u >= 1) {
        a.phase = 'carry';
        a.t = 0;
        a.carryStartX = this.claw.gantry.position.x;
        a.carryStartZ = this.claw.gantry.position.z;
        if (a.onPhase) a.onPhase('carry', entry.spec);
      }
    } else if (a.phase === 'carry') {
      const dur = 0.75;
      const u = Math.min(1, a.t / dur);
      const e = easeInOut(u);
      this.claw.gantry.position.x = THREE.MathUtils.lerp(a.carryStartX, CHUTE_POS.x, e);
      this.claw.gantry.position.z = THREE.MathUtils.lerp(a.carryStartZ, CHUTE_POS.z, e);
      this.crossBeam.position.x = this.claw.gantry.position.x;
      if (a.carriedClone) {
        a.carriedClone.rotation.z = Math.sin(a.t * 10) * 0.14;
      }
      if (u >= 1) {
        a.phase = 'drop-win';
        a.t = 0;
        if (a.onPhase) a.onPhase('win', entry.spec);
        this._spawnSparkles(new THREE.Vector3(CHUTE_POS.x, 1.4, CHUTE_POS.z));
      }
    } else if (a.phase === 'drop-win') {
      const dur = 0.52;
      const u = Math.min(1, a.t / dur);
      this._setProngsOpen(THREE.MathUtils.lerp(0.08, 0.92, Math.min(1, u * 2.2)));
      if (a.carriedClone) {
        a.carriedClone.position.y = -u * u * 3.1;
        a.carriedClone.rotation.y += dt * 4.5;
      }
      if (u >= 1) {
        if (a.carriedClone) {
          this.claw.carryAnchor.remove(a.carriedClone);
          disposeObject3D(a.carriedClone);
          a.carriedClone = null;
        }
        entry.group.visible = true;
        entry.shadow.visible = true;
        a.phase = 'return';
        a.t = 0;
        a.retStartX = this.claw.gantry.position.x;
        a.retStartZ = this.claw.gantry.position.z;
      }
    } else if (a.phase === 'lift-slip') {
      const dur = 0.62;
      const u = Math.min(1, a.t / dur);
      const e = easeInOut(u);
      const midY = THREE.MathUtils.lerp(grabHeadY, homeHeadY, 0.58);
      this.claw.head.position.y = THREE.MathUtils.lerp(grabHeadY, midY, e);
      this._updateClawCable();
      if (a.carriedClone) {
        const wobble =
          u > 0.45 ? Math.sin(a.t * 32) * 0.28 * (u - 0.45) : Math.sin(a.t * 8) * 0.08;
        a.carriedClone.rotation.z = wobble;
        a.carriedClone.rotation.x = wobble * 0.5;
      }
      if (u >= 1) {
        a.phase = 'slip-fall';
        a.t = 0;
        a.slipMidY = midY;
        if (a.carriedClone) {
          this.claw.carryAnchor.remove(a.carriedClone);
          disposeObject3D(a.carriedClone);
          a.carriedClone = null;
        }
        entry.group.visible = true;
        entry.shadow.visible = true;
        a.slipDropHeight = RAIL_Y + midY - 1.24 - entry.slot.y;
        entry.group.position.set(
          entry.slot.x,
          entry.slot.y + Math.max(0.6, a.slipDropHeight),
          entry.slot.z
        );
        if (a.onPhase) a.onPhase('slip', entry.spec);
      }
    } else if (a.phase === 'slip-fall') {
      const dur = 0.72;
      const u = Math.min(1, a.t / dur);
      this._setProngsOpen(THREE.MathUtils.lerp(0.1, 0.85, Math.min(1, u * 2.5)));
      this.claw.head.position.y = THREE.MathUtils.lerp(a.slipMidY, homeHeadY, easeInOut(u));
      this._updateClawCable();

      const h0 = Math.max(0.6, a.slipDropHeight);
      let yOff = 0;
      let rotZ = 0;
      let sq = 1;
      if (u < 0.55) {
        const f = u / 0.55;
        yOff = h0 * (1 - f * f);
        rotZ = Math.sin(f * Math.PI) * 0.48;
      } else if (u < 0.82) {
        const b = (u - 0.55) / 0.27;
        yOff = Math.sin(b * Math.PI) * 0.32;
        rotZ = (1 - b) * -0.22;
        sq = 1 - Math.sin((1 - Math.abs(b - 0.1)) * Math.PI) * 0.14;
      } else {
        const b2 = (u - 0.82) / 0.18;
        yOff = Math.sin(b2 * Math.PI) * 0.08;
        rotZ = 0;
      }
      entry.group.position.set(entry.slot.x, entry.slot.y + Math.max(0, yOff), entry.slot.z);
      entry.group.rotation.z = rotZ;
      entry.group.scale.set(0.62 * (2 - sq), 0.62 * sq, 0.62 * (2 - sq));

      if (u >= 1) {
        entry.group.position.copy(entry.basePos);
        entry.group.rotation.set(0, entry.baseYaw, 0);
        entry.group.scale.setScalar(0.62);
        a.phase = 'return';
        a.t = 0;
        a.retStartX = this.claw.gantry.position.x;
        a.retStartZ = this.claw.gantry.position.z;
      }
    } else if (a.phase === 'return') {
      const dur = 0.55;
      const u = Math.min(1, a.t / dur);
      const e = easeInOut(u);
      this.claw.gantry.position.x = THREE.MathUtils.lerp(a.retStartX, 0, e);
      this.claw.gantry.position.z = THREE.MathUtils.lerp(a.retStartZ, 0, e);
      this.crossBeam.position.x = this.claw.gantry.position.x;
      this._setProngsOpen(THREE.MathUtils.lerp(0.85, 0.45, e));
      if (u >= 1) {
        const result: GrabOutcome = { caught: a.willCatch, doll: entry.spec };
        const res = a.resolve;
        this.animState = null;
        this.busy = false;
        this.targetRing.visible = this.selectedIndex >= 0;
        res(result);
      }
    }
  }

  private _setupEvents(): void {
    this._onResize = (): void => {
      if (this.disposed) return;
      const w = Math.max(260, this.container.clientWidth);
      const h = Math.max(260, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);
    this._resizeObserver = new ResizeObserver(() => this._onResize());
    this._resizeObserver.observe(this.container);

    this._onClick = (event: MouseEvent): void => {
      if (this.busy || this.disposed) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this._pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this._pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this._raycaster.setFromCamera(this._pointer, this.camera);
      const hitMeshes = this.dolls.map((d) => d.hitMesh);
      const hits = this._raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const slotIdx: unknown = hits[0].object.userData.dollSlotIndex;
        if (typeof slotIdx === 'number') {
          this.selectDollSlot(slotIdx);
        }
      }
    };
    this.renderer.domElement.addEventListener('click', this._onClick);

    this._onContextLost = (e: Event): void => {
      e.preventDefault();
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
    };
    this._onContextRestored = (): void => {
      this._startLoop();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored);
  }

  private _afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext();
    if (gl instanceof WebGL2RenderingContext && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = (): void => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 6);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private _startLoop(): void {
    const tick = (): void => {
      if (this.disposed) return;
      const dt = Math.min(0.08, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      for (let i = 0; i < this.dolls.length; i++) {
        const d = this.dolls[i];
        if (!d.group.visible) continue;
        if (this.animState && this.animState.index === i && this.animState.phase === 'slip-fall') {
          continue;
        }
        const bob = Math.sin(elapsed * 2.1 + d.phase) * 0.025;
        d.group.rotation.z = bob;
        if (d.spec.rarity === 'deity') {
          d.group.traverse((child) => {
            if (child.userData.deitySpin) {
              child.rotation.z += dt * 1.15;
            }
          });
        }
        if (i === this.selectedIndex && !this.busy) {
          const hop = Math.abs(Math.sin(elapsed * 3.8)) * 0.06;
          d.group.position.y = d.basePos.y + hop;
        } else {
          d.group.position.y = d.basePos.y;
        }
      }

      if (this.targetRing.visible) {
        this.targetRing.rotation.z = elapsed * 1.4;
      }

      if (this.animState) {
        this._stepGrabAnimation(dt);
      }

      for (let i = 0; i < this.sparkles.length; i++) {
        const sp = this.sparkles[i];
        if (sp.life > 0) {
          sp.life -= dt * 1.15;
          sp.vel.y -= dt * 5.2;
          sp.mesh.position.addScaledVector(sp.vel, dt);
          sp.mesh.rotation.y += dt * 5;
          sp.mesh.rotation.x += dt * 4;
          const s = Math.max(0.001, sp.life);
          sp.mesh.scale.setScalar(s);
          if (sp.life <= 0) sp.mesh.visible = false;
        }
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this._afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this._onResize);
    if (this._resizeObserver) this._resizeObserver.disconnect();
    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener('click', this._onClick);
      this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this._onContextRestored);
    }
    this.dolls.forEach((d) => disposeObject3D(d.group));
    if (this.envRT) this.envRT.dispose();
    if (this.shadowTex) this.shadowTex.dispose();
    if (this.floorTex) this.floorTex.dispose();
    if (this.sideWallTex) this.sideWallTex.dispose();
    if (this.fallbackBackTex) this.fallbackBackTex.dispose();
    if (this.backdropTex) this.backdropTex.dispose();
    if (this.renderer) this.renderer.dispose();
  }
}
