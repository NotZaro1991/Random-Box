import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DOLL_CATALOG } from './dollCatalog.js';
import { createDoll3D, detectSoftwareGl, disposeObject3D } from './dolls3d.js';

const FLOOR_Y = 0;
const RAIL_Y = 4.35;
const CLAW_HOME_Y = 3.55;
const CHUTE_POS = new THREE.Vector3(-2.35, 0, 0.95);

// 12 well-spaced slots inside the enlarged 3D claw machine
// Back row sits on a subtle raised display cushion (y = 0.42), front row on the floor (y = 0)
const DOLL_SLOTS = [
  // Back elevated row (6 dolls)
  { x: -2.25, y: 0.42, z: -1.15, yaw: 0.25 },
  { x: -1.35, y: 0.42, z: -1.25, yaw: -0.18 },
  { x: -0.45, y: 0.42, z: -1.18, yaw: 0.14 },
  { x: 0.45, y: 0.42, z: -1.22, yaw: -0.2 },
  { x: 1.35, y: 0.42, z: -1.15, yaw: 0.16 },
  { x: 2.25, y: 0.42, z: -1.2, yaw: -0.28 },
  // Middle-front row (6 dolls, leaving front-left corner clear for the Prize Chute)
  { x: -1.15, y: 0, z: 0.15, yaw: 0.22 },
  { x: -0.15, y: 0, z: 0.22, yaw: -0.12 },
  { x: 0.85, y: 0, z: 0.18, yaw: 0.15 },
  { x: 1.85, y: 0, z: 0.24, yaw: -0.22 },
  { x: 0.35, y: 0, z: 1.18, yaw: -0.08 },
  { x: 1.55, y: 0, z: 1.15, yaw: -0.18 },
];

function createCheckerFloorTexture(maxAniso) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cells = 8;
  const step = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f6e7fb' : '#ead4f8';
      ctx.fillRect(x * step, y * step, step, step);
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

function createBackWallTexture(maxAniso) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#fff4fb');
  grad.addColorStop(0.55, '#f2e4ff');
  grad.addColorStop(1, '#e1ccf7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft pastel vertical arcade stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  for (let i = 0; i < 16; i += 2) {
    ctx.fillRect(i * 32, 0, 16, 512);
  }
  // Subtle pastel stars
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  const stars = [
    [76, 92, 14],
    [220, 64, 10],
    [390, 110, 16],
    [455, 65, 9],
    [130, 185, 11],
    [310, 170, 12],
  ];
  stars.forEach(([sx, sy, r]) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.quadraticCurveTo(sx, sy, sx + r, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + r);
    ctx.quadraticCurveTo(sx, sy, sx - r, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - r);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(92, 55, 122, 0.36)');
  grad.addColorStop(0.6, 'rgba(92, 55, 122, 0.14)');
  grad.addColorStop(1, 'rgba(92, 55, 122, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildClawAssembly() {
  const gantry = new THREE.Group();
  gantry.position.set(0, RAIL_Y, 0);

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xe6dff0,
    roughness: 0.24,
    metalness: 0.86,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf48fb8,
    roughness: 0.35,
    metalness: 0.2,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x76648c,
    roughness: 0.45,
    metalness: 0.6,
  });

  // Top carriage box
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.56), metalMat);
  carriage.castShadow = true;
  gantry.add(carriage);

  const carriageTrim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.6), trimMat);
  carriageTrim.position.y = -0.08;
  gantry.add(carriageTrim);

  // Dynamic cable connecting carriage (y=0) to claw head
  const cableGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 10);
  const cable = new THREE.Mesh(cableGeo, cableMat);
  cable.position.y = -0.4;
  gantry.add(cable);

  // Claw head group (moves along local Y down from rail)
  const head = new THREE.Group();
  head.position.y = CLAW_HOME_Y - RAIL_Y;
  gantry.add(head);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.32, 18), metalMat);
  hub.castShadow = true;
  head.add(hub);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 22), trimMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.04;
  head.add(ring);

  // 3 articulated curved prongs at 120°
  const prongs = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(angle) * 0.21, -0.14, Math.sin(angle) * 0.21);
    pivot.rotation.y = -angle;

    const armGroup = new THREE.Group();
    // Upper prong strut going out & down
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.32, 6, 10), metalMat);
    upper.position.set(0.14, -0.18, 0);
    upper.rotation.z = 0.58;
    upper.castShadow = true;
    armGroup.add(upper);

    // Lower prong curving inward to grip plushie
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.32, 6, 10), metalMat);
    lower.position.set(0.16, -0.5, 0);
    lower.rotation.z = -0.5;
    lower.castShadow = true;
    armGroup.add(lower);

    // Soft pastel rubber tip
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), trimMat);
    tip.position.set(0.05, -0.66, 0);
    armGroup.add(tip);

    pivot.add(armGroup);
    head.add(pivot);
    prongs.push(armGroup);
  }

  // Carried doll mount
  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(0, -1.24, 0);
  head.add(carryAnchor);

  return { gantry, cable, head, prongs, carryAnchor };
}

export class ClawMachine3D {
  constructor(container, { onSelectDoll } = {}) {
    this.container = container;
    this.onSelectDoll = onSelectDoll;
    this.isSoftwareGl = detectSoftwareGl();
    this.disposed = false;
    this.frameId = 0;
    this.dolls = []; // { spec, group, slot, shadow, hitMesh, basePos, baseYaw }
    this.selectedIndex = -1;
    this.busy = false;
    this.animState = null; // active grab animation promise state
    this.sparkles = [];
    this.clock = new THREE.Clock();

    this._raycaster = new THREE.Raycaster();
    this._pointer = new THREE.Vector2();
    this._v3 = new THREE.Vector3();

    this._initScene();
    this._buildCabinetInterior();
    this._setupEvents();
    this.restockDolls();
    this._startLoop();
  }

  _initScene() {
    const w = Math.max(300, this.container.clientWidth || 560);
    const h = Math.max(300, this.container.clientHeight || 440);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f4e8ff');
    this.scene.fog = new THREE.Fog('#f4e8ff', 10.5, 19);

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
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.replaceChildren(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.cursor = 'pointer';

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Warm/cool 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0xf6eeff, 0xffe4d6, 1.05);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e2, 1.45);
    key.position.set(3.2, 6.8, 4.6);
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

    const rim = new THREE.DirectionalLight(0xffb8e0, 0.72);
    rim.position.set(-4.2, 3.8, -3.5);
    this.scene.add(rim);
  }

  _buildCabinetInterior() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Checkered pastel floor
    const floorTex = createCheckerFloorTexture(maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.65,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 4.4), floorMat);
    floor.position.set(0, FLOOR_Y - 0.1, 0);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Cushioned back shelf for the rear row of dolls
    const shelfMat = new THREE.MeshStandardMaterial({
      color: 0xe6ccf5,
      roughness: 0.78,
      metalness: 0.02,
    });
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.42, 1.55), shelfMat);
    shelf.position.set(0, 0.21, -1.25);
    shelf.receiveShadow = true;
    this.scene.add(shelf);

    // Back wall with pastel stripes & stars
    const backTex = createBackWallTexture(maxAniso);
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 5.8),
      new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.9 })
    );
    backWall.position.set(0, 2.5, -2.05);
    this.scene.add(backWall);

    // Side pastel walls
    const sideMat = new THREE.MeshStandardMaterial({ color: 0xf7e6f9, roughness: 0.85 });
    [-3.3, 3.3].forEach((x) => {
      const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5.8), sideMat);
      sideWall.position.set(x, 2.5, 0);
      sideWall.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(sideWall);
    });

    // Prize chute box in front-left corner
    const chuteGroup = new THREE.Group();
    chuteGroup.position.set(CHUTE_POS.x, 0, CHUTE_POS.z);
    const chuteWell = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.04, 1.38),
      new THREE.MeshStandardMaterial({ color: 0x56356b, roughness: 0.7 })
    );
    chuteWell.position.y = 0.02;
    chuteGroup.add(chuteWell);

    const acrylicMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const trimPinkMat = new THREE.MeshStandardMaterial({
      color: 0xf28db8,
      roughness: 0.38,
      metalness: 0.15,
    });
    // Right & back acrylic dividers around the chute
    const divRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 1.42), acrylicMat);
    divRight.position.set(0.69, 0.48, 0);
    chuteGroup.add(divRight);
    const divBack = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.95, 0.06), acrylicMat);
    divBack.position.set(0, 0.48, -0.69);
    chuteGroup.add(divBack);
    // Top trim bars on dividers
    const topRight = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 1.46), trimPinkMat);
    topRight.position.set(0.69, 0.96, 0);
    chuteGroup.add(topRight);
    const topBack = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.08, 0.09), trimPinkMat);
    topBack.position.set(0, 0.96, -0.69);
    chuteGroup.add(topBack);
    this.scene.add(chuteGroup);

    // Overhead metallic rails
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xd0c6e0,
      roughness: 0.25,
      metalness: 0.85,
    });
    const backRail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.4, 12), railMat);
    backRail.rotation.z = Math.PI / 2;
    backRail.position.set(0, RAIL_Y + 0.1, -1.6);
    this.scene.add(backRail);

    const frontRail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.4, 12), railMat);
    frontRail.rotation.z = Math.PI / 2;
    frontRail.position.set(0, RAIL_Y + 0.1, 1.5);
    this.scene.add(frontRail);

    // Moving cross-beam (follows gantry X)
    this.crossBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.2, 12), railMat);
    this.crossBeam.rotation.x = Math.PI / 2;
    this.crossBeam.position.set(0, RAIL_Y + 0.08, 0);
    this.scene.add(this.crossBeam);

    // Selection target ring (ground indicator when user clicks a doll to aim)
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.58, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffc845,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    // Claw assembly
    this.claw = buildClawAssembly();
    this.scene.add(this.claw.gantry);
    this._updateClawCable();

    // Shared shadow texture
    this.shadowTex = createContactShadowTexture();
    this.dollsGroup = new THREE.Group();
    this.scene.add(this.dollsGroup);

    // Celebration sparkle particles pool
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const starGeo = new THREE.OctahedronGeometry(0.09, 0);
    this.sparkleGroup = new THREE.Group();
    this.scene.add(this.sparkleGroup);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(starGeo, starMat);
      m.visible = false;
      this.sparkleGroup.add(m);
      this.sparkles.push({
        mesh: m,
        vel: new THREE.Vector3(),
        life: 0,
      });
    }
  }

  _updateClawCable() {
    const headLocalY = this.claw.head.position.y;
    const len = Math.max(0.2, Math.abs(headLocalY));
    this.claw.cable.scale.set(1, len, 1);
    this.claw.cable.position.y = headLocalY / 2;
  }

  _setProngsOpen(openAmount) {
    // openAmount: 0 = tightly gripping, 0.5 = resting, 1.0 = wide open
    const angle = THREE.MathUtils.lerp(-0.18, 0.52, openAmount);
    this.claw.prongs.forEach((p) => {
      p.rotation.z = angle;
    });
  }

  restockDolls(pinnedDollId = null) {
    // Clear existing dolls cleanly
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

    // Pick 12 distinct dolls from the 30 catalog designs
    const shuffled = [...DOLL_CATALOG].sort(() => Math.random() - 0.5);
    const chosen = [];
    if (pinnedDollId) {
      const pinned = DOLL_CATALOG.find((d) => d.id === pinnedDollId);
      if (pinned) chosen.push(pinned);
    }
    for (const d of shuffled) {
      if (chosen.length >= DOLL_SLOTS.length) break;
      if (!chosen.some((x) => x.id === d.id)) chosen.push(d);
    }

    // Put pinned doll in an easy-to-see front-center slot (slot 7)
    if (pinnedDollId && chosen.length > 7) {
      const tmp = chosen[7];
      chosen[7] = chosen[0];
      chosen[0] = tmp;
    }

    const scale = 0.62;
    chosen.forEach((spec, idx) => {
      const slot = DOLL_SLOTS[idx];
      const dollGroup = createDoll3D(spec);
      dollGroup.scale.setScalar(scale);
      dollGroup.position.set(slot.x, slot.y, slot.z);
      dollGroup.rotation.y = slot.yaw;

      // Invisible proxy collider cylinder for fast accurate raycasting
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

  selectDollSlot(index, silent = false) {
    if (this.busy || index < 0 || index >= this.dolls.length) return;
    this.selectedIndex = index;
    const entry = this.dolls[index];
    this.targetRing.position.set(entry.slot.x, entry.slot.y + 0.025, entry.slot.z);
    this.targetRing.visible = true;
    if (!silent && this.onSelectDoll) {
      this.onSelectDoll(entry.spec, index);
    }
  }

  clearSelection() {
    this.selectedIndex = -1;
    this.targetRing.visible = false;
  }

  getActiveDolls() {
    return this.dolls.map((d) => d.spec);
  }

  getSelectedDoll() {
    if (this.selectedIndex >= 0 && this.selectedIndex < this.dolls.length) {
      return this.dolls[this.selectedIndex].spec;
    }
    return null;
  }

  _spawnSparkles(origin) {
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

  /**
   * Executes a full 3D claw grab choreography with either 50% catch success or 50% slip/drop miss!
   */
  playGrab({ willCatch, onPhase }) {
    if (this.busy || !this.dolls.length) return Promise.resolve(null);
    this.busy = true;

    const index =
      this.selectedIndex >= 0 && this.selectedIndex < this.dolls.length
        ? this.selectedIndex
        : Math.floor(Math.random() * this.dolls.length);
    const entry = this.dolls[index];
    this.targetRing.position.set(entry.slot.x, entry.slot.y + 0.025, entry.slot.z);
    this.targetRing.visible = true;

    return new Promise((resolve) => {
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
        carriedClone: null,
        slipStartPos: new THREE.Vector3(),
      };
      if (onPhase) onPhase('move', entry.spec);
    });
  }

  _stepGrabAnimation(dt) {
    const a = this.animState;
    if (!a) return;
    a.t += dt;
    const entry = a.entry;
    const targetX = entry.slot.x;
    const targetZ = entry.slot.z;
    const grabHeadY = entry.slot.y + 1.24 - RAIL_Y; // claw head local Y to grab doll
    const homeHeadY = CLAW_HOME_Y - RAIL_Y;

    const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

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
      // Slight cute squish on the doll as claw grabs it
      const squish = 1 - Math.sin(u * Math.PI) * 0.08;
      entry.group.scale.set(0.62 * (2 - squish), 0.62 * squish, 0.62 * (2 - squish));
      if (u >= 1) {
        entry.group.scale.setScalar(0.62);
        entry.group.visible = false;
        entry.shadow.visible = false;
        // Attach a live clone to the claw carryAnchor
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
        // Respawn doll smoothly at slot so cabinet stays plush and full
        entry.group.visible = true;
        entry.shadow.visible = true;
        a.phase = 'return';
        a.t = 0;
        a.retStartX = this.claw.gantry.position.x;
        a.retStartZ = this.claw.gantry.position.z;
      }
    } else if (a.phase === 'lift-slip') {
      // 50% MISS: lifts 58% up, wobbles dramatically, then slips!
      const dur = 0.62;
      const u = Math.min(1, a.t / dur);
      const e = easeInOut(u);
      const midY = THREE.MathUtils.lerp(grabHeadY, homeHeadY, 0.58);
      this.claw.head.position.y = THREE.MathUtils.lerp(grabHeadY, midY, e);
      this._updateClawCable();
      if (a.carriedClone) {
        // Starts wobbling nervously near the top of the partial lift
        const wobble = u > 0.45 ? Math.sin(a.t * 32) * 0.28 * (u - 0.45) : Math.sin(a.t * 8) * 0.08;
        a.carriedClone.rotation.z = wobble;
        a.carriedClone.rotation.x = wobble * 0.5;
      }
      if (u >= 1) {
        a.phase = 'slip-fall';
        a.t = 0;
        a.slipMidY = midY;
        // Transfer doll back to world space so it visibly falls and bounces onto its slot!
        if (a.carriedClone) {
          this.claw.carryAnchor.remove(a.carriedClone);
          disposeObject3D(a.carriedClone);
          a.carriedClone = null;
        }
        entry.group.visible = true;
        entry.shadow.visible = true;
        a.slipDropHeight = RAIL_Y + midY - 1.24 - entry.slot.y;
        entry.group.position.set(entry.slot.x, entry.slot.y + Math.max(0.6, a.slipDropHeight), entry.slot.z);
        if (a.onPhase) a.onPhase('slip', entry.spec);
      }
    } else if (a.phase === 'slip-fall') {
      const dur = 0.72;
      const u = Math.min(1, a.t / dur);
      // Prongs spring open as doll slips out, claw rises back up
      this._setProngsOpen(THREE.MathUtils.lerp(0.1, 0.85, Math.min(1, u * 2.5)));
      this.claw.head.position.y = THREE.MathUtils.lerp(a.slipMidY, homeHeadY, easeInOut(u));
      this._updateClawCable();

      // Cute bouncing fall curve for the slipped doll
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
        const result = { caught: a.willCatch, doll: entry.spec };
        const res = a.resolve;
        this.animState = null;
        this.busy = false;
        this.targetRing.visible = this.selectedIndex >= 0;
        res(result);
      }
    }
  }

  _setupEvents() {
    this._onResize = () => {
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

    this._onClick = (event) => {
      if (this.busy || this.disposed) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this._pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this._pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this._raycaster.setFromCamera(this._pointer, this.camera);
      const hitMeshes = this.dolls.map((d) => d.hitMesh);
      const hits = this._raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const slotIdx = hits[0].object.userData.dollSlotIndex;
        if (typeof slotIdx === 'number') {
          this.selectDollSlot(slotIdx);
        }
      }
    };
    this.renderer.domElement.addEventListener('click', this._onClick);

    this._onContextLost = (e) => {
      e.preventDefault();
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
    };
    this._onContextRestored = () => {
      this._startLoop();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored);
  }

  _afterDraw(cb) {
    const gl = this.renderer.getContext();
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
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

  _startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.08, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      // Subtle adorable idle breathing / sway on seated dolls
      for (let i = 0; i < this.dolls.length; i++) {
        const d = this.dolls[i];
        if (!d.group.visible) continue;
        if (this.animState && this.animState.index === i && this.animState.phase === 'slip-fall') continue;
        const bob = Math.sin(elapsed * 2.1 + d.phase) * 0.025;
        d.group.rotation.z = bob;
        if (i === this.selectedIndex && !this.busy) {
          const hop = Math.abs(Math.sin(elapsed * 3.8)) * 0.06;
          d.group.position.y = d.basePos.y + hop;
        } else {
          d.group.position.y = d.basePos.y;
        }
      }

      // Target ring gentle rotation
      if (this.targetRing.visible) {
        this.targetRing.rotation.z = elapsed * 1.4;
      }

      // Step grab choreography if active
      if (this.animState) {
        this._stepGrabAnimation(dt);
      }

      // Step celebration sparkles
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

  dispose() {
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
    if (this.renderer) this.renderer.dispose();
  }
}
