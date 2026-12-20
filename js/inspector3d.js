import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createDoll3D, detectSoftwareGl, disposeObject3D } from './dolls3d.js';

function createPedestalShadow() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 118);
  g.addColorStop(0, 'rgba(98, 59, 128, 0.34)');
  g.addColorStop(0.55, 'rgba(98, 59, 128, 0.14)');
  g.addColorStop(1, 'rgba(98, 59, 128, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Interactive 3D Doll Inspector Viewer:
 * - Full 360° drag rotation (mouse & touch)
 * - Smooth zoom in & out (wheel, pinch, + / - buttons)
 * - Auto-rotate toggle & smooth reset camera
 * - Software WebGL safe with coalesced on-demand rendering
 */
export class DollInspector3D {
  constructor(container, { background = '#faf3ff', initialDistance = 3.1 } = {}) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();
    this.disposed = false;
    this.frameId = 0;
    this.renderBusy = false;
    this.renderDirty = false;
    this.defaultDistance = initialDistance;
    this.autoRotateEnabled = !this.isSoftwareGl;
    this.popAnim = 0;
    this.currentDoll = null;
    this.clock = new THREE.Clock();

    this._targetCamPos = null;
    this._targetLookAt = new THREE.Vector3(0, 0.84, 0);

    this._init(background);
  }

  _init(bgHex) {
    const w = Math.max(200, this.container.clientWidth || 320);
    const h = Math.max(200, this.container.clientHeight || 260);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bgHex);

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);
    this.camera.position.set(0.55, 1.32, this.defaultDistance);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.replaceChildren(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.cursor = 'grab';

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0xf6eeff, 0xffe6d9, 1.1);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e6, 1.45);
    key.position.set(2.5, 4.5, 3.6);
    if (!this.isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(512, 512);
      key.shadow.camera.left = -2.2;
      key.shadow.camera.right = 2.2;
      key.shadow.camera.top = 2.6;
      key.shadow.camera.bottom = -1.6;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xffb5df, 0.85);
    rim.position.set(-2.8, 2.4, -2.8);
    this.scene.add(rim);

    // Cute pastel studio turntable base
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xf0ddf9,
      roughness: 0.45,
      metalness: 0.06,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xf5b3d4,
      roughness: 0.35,
      metalness: 0.15,
    });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.14, 36), baseMat);
    pedestal.position.y = -0.07;
    pedestal.receiveShadow = true;
    this.scene.add(pedestal);

    const pedestalRim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.025, 10, 36), trimMat);
    pedestalRim.rotation.x = Math.PI / 2;
    pedestalRim.position.y = 0.0;
    this.scene.add(pedestalRim);

    this.shadowTex = createPedestalShadow();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75),
      new THREE.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.015;
    this.scene.add(shadowPlane);

    // OrbitControls for rotate & zoom
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(this._targetLookAt);
    this.controls.enablePan = false;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.minDistance = 1.65;
    this.controls.maxDistance = 5.4;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.autoRotate = this.autoRotateEnabled;
    this.controls.autoRotateSpeed = 2.2;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this._targetCamPos = null;
      this.renderer.domElement.style.cursor = 'grabbing';
    });
    this.controls.addEventListener('end', () => {
      this.renderer.domElement.style.cursor = 'grab';
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });

    this._onResize = () => this.resize();
    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.container);

    this._onContextLost = (e) => {
      e.preventDefault();
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
    };
    this._onContextRestored = () => this.requestRender();
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored);

    if (!this.isSoftwareGl) {
      this._startGpuLoop();
    } else {
      this.requestRender();
    }
  }

  setDoll(spec, { animatePop = true } = {}) {
    if (this.currentDoll) {
      this.scene.remove(this.currentDoll);
      disposeObject3D(this.currentDoll);
      this.currentDoll = null;
    }
    const doll = createDoll3D(spec);
    doll.position.set(0, 0, 0);
    this.scene.add(doll);
    this.currentDoll = doll;
    this.popAnim = animatePop && !this.isSoftwareGl ? 0.01 : 0;
    this.resetView(false);
    this.requestRender();
  }

  zoomBy(factor) {
    // factor < 1 zooms IN, factor > 1 zooms OUT
    const offset = this.camera.position.clone().sub(this.controls.target);
    const nextDist = THREE.MathUtils.clamp(
      offset.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    offset.setLength(nextDist);
    const goal = this.controls.target.clone().add(offset);
    if (this.isSoftwareGl) {
      this.camera.position.copy(goal);
      this.controls.update();
      this.requestRender();
    } else {
      this._targetCamPos = goal;
    }
  }

  resetView(smooth = true) {
    const home = new THREE.Vector3(0.55, 1.32, this.defaultDistance);
    this.controls.target.copy(this._targetLookAt);
    if (!smooth || this.isSoftwareGl) {
      this._targetCamPos = null;
      this.camera.position.copy(home);
      this.controls.update();
      this.requestRender();
    } else {
      this._targetCamPos = home;
    }
  }

  setAutoRotate(on) {
    this.autoRotateEnabled = !this.isSoftwareGl && Boolean(on);
    this.controls.autoRotate = this.autoRotateEnabled;
    this.requestRender();
    return this.autoRotateEnabled;
  }

  resize() {
    if (this.disposed) return;
    const w = Math.max(180, this.container.clientWidth);
    const h = Math.max(180, this.container.clientHeight);
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.requestRender();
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
          this.frameId = window.setTimeout(cb, 75);
        }
      };
      this.frameId = window.setTimeout(poll, 6);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  requestRender() {
    if (this.disposed || !this.isSoftwareGl) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this._afterDraw(() => {
        this.renderBusy = false;
        if (this.renderDirty) this.requestRender();
      });
    });
  }

  _startGpuLoop() {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.05, this.clock.getDelta());

      if (this._targetCamPos) {
        this.camera.position.lerp(this._targetCamPos, 1 - Math.exp(-9 * dt));
        if (this.camera.position.distanceTo(this._targetCamPos) < 0.015) {
          this.camera.position.copy(this._targetCamPos);
          this._targetCamPos = null;
        }
      }

      if (this.currentDoll) {
        if (this.popAnim > 0) {
          this.popAnim += dt * 2.8;
          const u = Math.min(1, this.popAnim);
          // Springy kawaii pop-in overshoot
          const s = u < 0.65 ? (u / 0.65) * 1.12 : 1.12 - ((u - 0.65) / 0.35) * 0.12;
          this.currentDoll.scale.setScalar(Math.max(0.05, s));
          if (u >= 1) {
            this.currentDoll.scale.setScalar(1);
            this.popAnim = 0;
          }
        } else {
          // Gentle joyful breathing motion
          const b = 1 + Math.sin(this.clock.elapsedTime * 2.4) * 0.018;
          this.currentDoll.scale.set(1 / Math.sqrt(b), b, 1 / Math.sqrt(b));
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.frameId = requestAnimationFrame(tick);
    };
    tick();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    if (this._resizeObserver) this._resizeObserver.disconnect();
    if (this.controls) this.controls.dispose();
    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this._onContextRestored);
    }
    if (this.currentDoll) disposeObject3D(this.currentDoll);
    if (this.envRT) this.envRT.dispose();
    if (this.shadowTex) this.shadowTex.dispose();
    if (this.renderer) this.renderer.dispose();
  }
}
