import * as THREE from 'three';

let _softwareGlCache = null;

export function detectSoftwareGl() {
  if (_softwareGlCache !== null) return _softwareGlCache;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      _softwareGlCache = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    _softwareGlCache = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    _softwareGlCache = true;
  }
  return _softwareGlCache;
}

// Procedural plush velvet micro-weave bump texture (shared globally)
let _plushBumpTex = null;
function getPlushBumpTexture() {
  if (_plushBumpTex) return _plushBumpTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  // Deterministic soft noise for velvety fleece texture
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < data.length; i += 4) {
    const v = 104 + Math.floor(rand() * 48);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  _plushBumpTex = tex;
  return tex;
}

// Shared unit geometries (never disposed per doll)
const GEO = {
  sphere: new THREE.SphereGeometry(1, 24, 18),
  sphereLow: new THREE.SphereGeometry(1, 16, 12),
  cone: new THREE.ConeGeometry(1, 1, 18),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  capsule: new THREE.CapsuleGeometry(0.5, 0.8, 8, 16),
  torus: new THREE.TorusGeometry(1, 0.22, 12, 24),
  smileArc: new THREE.TorusGeometry(0.11, 0.022, 10, 18, Math.PI),
  wideSmile: new THREE.TorusGeometry(0.18, 0.022, 10, 22, Math.PI * 0.88),
  heart: (() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.5);
    s.bezierCurveTo(0.7, 0.05, 0.72, 0.72, 0.3, 0.72);
    s.bezierCurveTo(0.08, 0.72, 0, 0.52, 0, 0.42);
    s.bezierCurveTo(0, 0.52, -0.08, 0.72, -0.3, 0.72);
    s.bezierCurveTo(-0.72, 0.72, -0.7, 0.05, 0, -0.5);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    g.center();
    return g;
  })(),
  star: (() => {
    const s = new THREE.Shape();
    const spikes = 5;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 1 : 0.46;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    g.center();
    return g;
  })(),
  catTail: (() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.1, -0.28),
      new THREE.Vector3(0.08, 0.34, -0.42),
      new THREE.Vector3(0.14, 0.54, -0.32),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.085, 10, false);
  })(),
  curledTail: (() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.18, -0.22),
      new THREE.Vector3(0, 0.4, -0.18),
      new THREE.Vector3(0, 0.36, -0.02),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.1, 10, false);
  })(),
  pigTail: (() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08, 0.08, -0.14),
      new THREE.Vector3(-0.07, 0.16, -0.22),
      new THREE.Vector3(0.06, 0.24, -0.18),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.036, 8, false);
  })(),
};

const MAT_CACHE = new Map();

function getPlushMat(hex, opts = {}) {
  const key = `plush:${hex}:${opts.roughness ?? 0.85}:${opts.sheen ?? 0.65}`;
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const base = new THREE.Color(hex);
  const sheenColor = base.clone().lerp(new THREE.Color('#ffffff'), 0.45);
  const mat = new THREE.MeshPhysicalMaterial({
    color: base,
    roughness: opts.roughness ?? 0.85,
    metalness: 0.0,
    sheen: opts.sheen ?? 0.65,
    sheenRoughness: 0.72,
    sheenColor,
    bumpMap: getPlushBumpTexture(),
    bumpScale: 0.011,
  });
  MAT_CACHE.set(key, mat);
  return mat;
}

function getGlossMat(hex, roughness = 0.08) {
  const key = `gloss:${hex}:${roughness}`;
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  MAT_CACHE.set(key, mat);
  return mat;
}

function getMetalMat(hex, roughness = 0.22) {
  const key = `metal:${hex}:${roughness}`;
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness: 0.82,
  });
  MAT_CACHE.set(key, mat);
  return mat;
}

function getWingMat(hex) {
  const key = `wing:${hex}`;
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.76,
    clearcoat: 0.8,
    side: THREE.DoubleSide,
  });
  MAT_CACHE.set(key, mat);
  return mat;
}

function addPart(parent, geo, mat, pos, scale, rot, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (scale) {
    if (typeof scale === 'number') m.scale.setScalar(scale);
    else m.scale.set(scale[0], scale[1], scale[2]);
  }
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  parent.add(m);
  return m;
}

function addSparkleEye(headGroup, x, y, z, eyeColor, radius = 0.095) {
  const eyeMat = getGlossMat(eyeColor, 0.05);
  const whiteMat = getGlossMat('#ffffff', 0.05);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  addPart(g, GEO.sphereLow, eyeMat, [0, 0, 0], [radius, radius * 1.12, radius * 0.78], null, false);
  // Primary upper-left catchlight
  addPart(
    g,
    GEO.sphereLow,
    whiteMat,
    [-radius * 0.34, radius * 0.36, radius * 0.64],
    radius * 0.35,
    null,
    false
  );
  // Secondary tiny lower-right sparkle
  addPart(
    g,
    GEO.sphereLow,
    whiteMat,
    [radius * 0.3, -radius * 0.28, radius * 0.68],
    radius * 0.17,
    null,
    false
  );
  headGroup.add(g);
  return g;
}

function addRibbonBow(parent, colorHex, centerHex, pos, rot, scale = 1) {
  const bow = new THREE.Group();
  bow.position.set(pos[0], pos[1], pos[2]);
  if (rot) bow.rotation.set(rot[0], rot[1], rot[2]);
  bow.scale.setScalar(scale);
  const ribbonMat = getPlushMat(colorHex, { roughness: 0.62, sheen: 0.85 });
  const centerMat = getPlushMat(centerHex || colorHex, { roughness: 0.55, sheen: 0.8 });
  addPart(bow, GEO.sphereLow, ribbonMat, [-0.14, 0, 0], [0.16, 0.11, 0.07], [0, 0, 0.25]);
  addPart(bow, GEO.sphereLow, ribbonMat, [0.14, 0, 0], [0.16, 0.11, 0.07], [0, 0, -0.25]);
  addPart(bow, GEO.sphereLow, centerMat, [0, 0, 0.02], [0.068, 0.068, 0.068]);
  parent.add(bow);
  return bow;
}

/**
 * Builds a grounded (bottom-center pivot at y=0) adorable 3D chibi plush doll
 * with 14–28 composite sculpted parts matching the given doll specification.
 */
export function createDoll3D(spec) {
  const root = new THREE.Group();
  root.name = `doll-${spec.id}`;
  root.userData.dollId = spec.id;
  root.userData.dollSpec = spec;

  const p = spec.palette;
  const furMat = getPlushMat(p.fur);
  const secMat = getPlushMat(p.secondary);
  const bellyMat = getPlushMat(p.belly);
  const innerEarMat = getPlushMat(p.innerEar, { roughness: 0.78 });
  const cheekMat = getPlushMat(p.cheek, { roughness: 0.72, sheen: 0.4 });
  const noseMat = getGlossMat(p.nose, 0.14);
  const smileMat = getGlossMat('#5c3849', 0.25);
  const accentMat = getPlushMat(p.accent, { roughness: 0.62, sheen: 0.8 });
  const accent2Mat = getPlushMat(p.accent2, { roughness: 0.58, sheen: 0.8 });
  const goldMat = getMetalMat('#ffd75e', 0.2);

  // Subtle squash-stretch container for breathing / bounce animation
  const bodyRoot = new THREE.Group();
  bodyRoot.name = 'bodyRoot';
  root.add(bodyRoot);

  const isWhale = spec.species === 'whale';
  const isBird = spec.species === 'bird' || spec.species === 'penguin' || spec.species === 'owl';
  const isBee = spec.species === 'bee';

  // ---------------- 1. CHUBBY PLUSH BODY ----------------
  const bodyY = isWhale ? 0.54 : 0.48;
  const bodyScale = isWhale
    ? [0.64, 0.52, 0.78]
    : isBee
      ? [0.52, 0.5, 0.56]
      : [0.5, 0.48, 0.46];
  addPart(bodyRoot, GEO.sphere, furMat, [0, bodyY, 0], bodyScale);

  // Belly patch
  if (isWhale) {
    addPart(bodyRoot, GEO.sphere, bellyMat, [0, 0.34, 0.12], [0.52, 0.32, 0.62]);
  } else {
    addPart(bodyRoot, GEO.sphere, bellyMat, [0, 0.45, 0.27], [0.33, 0.34, 0.25]);
  }

  // Body markings
  if (spec.markings === 'heart-belly') {
    addPart(bodyRoot, GEO.heart, accentMat, [0, 0.47, 0.52], [0.16, 0.16, 0.16]);
  } else if (spec.markings === 'bee-stripes') {
    addPart(bodyRoot, GEO.torus, secMat, [0, 0.37, 0], [0.47, 0.47, 0.36], [Math.PI / 2, 0, 0]);
    addPart(bodyRoot, GEO.torus, secMat, [0, 0.55, 0], [0.45, 0.45, 0.34], [Math.PI / 2, 0, 0]);
  } else if (spec.markings === 'owl') {
    for (let i = -1; i <= 1; i++) {
      addPart(bodyRoot, GEO.sphereLow, secMat, [i * 0.12, 0.49, 0.48], [0.045, 0.025, 0.02]);
      addPart(bodyRoot, GEO.sphereLow, secMat, [i * 0.1 + 0.04, 0.38, 0.49], [0.04, 0.022, 0.02]);
    }
  } else if (spec.markings === 'calico') {
    const darkMat = getPlushMat(p.patchDark || '#4e3c4a');
    addPart(bodyRoot, GEO.sphereLow, secMat, [0.34, 0.54, 0.14], [0.22, 0.22, 0.2]);
    addPart(bodyRoot, GEO.sphereLow, darkMat, [-0.32, 0.36, -0.12], [0.22, 0.2, 0.2]);
  }

  // ---------------- 2. SITTING PAWS & ARMS ----------------
  const limbMat = spec.species === 'panda' || spec.species === 'red-panda' ? secMat : furMat;
  const footMat = isBird ? getPlushMat('#ffaa4c', { roughness: 0.65 }) : limbMat;
  const padMat = getPlushMat(p.innerEar, { roughness: 0.72 });

  if (!isWhale) {
    // Left & Right sitting paws (grounded at y=0.02..0.24 so bottom rests at y=0)
    [-1, 1].forEach((side) => {
      const paw = new THREE.Group();
      paw.position.set(side * 0.26, 0.14, 0.24);
      paw.rotation.set(0.18, side * -0.22, 0);
      addPart(paw, GEO.sphereLow, footMat, [0, 0, 0], [0.16, 0.14, 0.22]);
      if (!isBird) {
        // Cute pink paw pad on sole facing front
        addPart(paw, GEO.sphereLow, padMat, [0, -0.01, 0.19], [0.085, 0.072, 0.03], null, false);
        addPart(paw, GEO.sphereLow, padMat, [-0.05, 0.06, 0.18], [0.03, 0.03, 0.02], null, false);
        addPart(paw, GEO.sphereLow, padMat, [0, 0.075, 0.18], [0.03, 0.03, 0.02], null, false);
        addPart(paw, GEO.sphereLow, padMat, [0.05, 0.06, 0.18], [0.03, 0.03, 0.02], null, false);
      }
      bodyRoot.add(paw);

      // Stubby hugging arms or wings/flippers
      const armScale = isBird ? [0.1, 0.24, 0.17] : [0.13, 0.21, 0.13];
      const armRotZ = isBird ? side * -0.58 : side * -0.52;
      addPart(
        bodyRoot,
        GEO.sphereLow,
        limbMat,
        [side * 0.45, 0.56, 0.12],
        armScale,
        [0.28, side * 0.2, armRotZ]
      );
    });
  } else {
    // Whale side flippers
    [-1, 1].forEach((side) => {
      addPart(
        bodyRoot,
        GEO.sphereLow,
        secMat,
        [side * 0.62, 0.34, 0.12],
        [0.24, 0.08, 0.16],
        [0, side * -0.35, side * -0.32]
      );
    });
  }

  // ---------------- 3. BIG KAWAII HEAD ----------------
  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.set(0, isWhale ? 0.66 : 1.06, isWhale ? 0.22 : 0.02);
  bodyRoot.add(headGroup);

  if (!isWhale) {
    const headScale =
      spec.species === 'hamster'
        ? [0.68, 0.54, 0.56]
        : spec.species === 'frog' || spec.species === 'axolotl'
          ? [0.66, 0.5, 0.54]
          : [0.62, 0.54, 0.55];
    addPart(headGroup, GEO.sphere, furMat, [0, 0, 0], headScale);
  }

  // Extra fluffy cheek puffs for hamster
  if (spec.species === 'hamster') {
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.sphereLow, bellyMat, [side * 0.44, -0.1, 0.28], [0.22, 0.19, 0.2]);
    });
  }

  // Face / Head Markings
  if (spec.markings === 'tabby') {
    [-0.1, 0, 0.1].forEach((x, idx) => {
      addPart(
        headGroup,
        GEO.sphereLow,
        secMat,
        [x, 0.42 - Math.abs(idx - 1) * 0.03, 0.3],
        [0.036, 0.12, 0.04],
        [-0.3, 0, 0],
        false
      );
    });
  } else if (spec.markings === 'calico') {
    const darkMat = getPlushMat(p.patchDark || '#4e3c4a');
    addPart(headGroup, GEO.sphereLow, secMat, [-0.32, 0.24, 0.24], [0.28, 0.26, 0.24]);
    addPart(headGroup, GEO.sphereLow, darkMat, [0.34, 0.26, 0.18], [0.26, 0.24, 0.24]);
  } else if (spec.markings === 'star-forehead') {
    addPart(headGroup, GEO.star, goldMat, [0, 0.26, 0.52], [0.11, 0.11, 0.06], [0, 0, 0], false);
  } else if (spec.markings === 'fox-cheeks') {
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.sphereLow, bellyMat, [side * 0.36, -0.12, 0.26], [0.28, 0.22, 0.26]);
    });
  } else if (spec.markings === 'shiba' || spec.markings === 'corgi') {
    // Cream lower cheeks + cute white eyebrow dots
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.sphereLow, bellyMat, [side * 0.3, -0.12, 0.32], [0.28, 0.22, 0.24]);
      addPart(headGroup, GEO.sphereLow, bellyMat, [side * 0.22, 0.22, 0.47], [0.065, 0.042, 0.035], [0, 0, side * -0.18], false);
    });
    if (spec.markings === 'corgi') {
      addPart(headGroup, GEO.sphereLow, bellyMat, [0, 0.15, 0.49], [0.09, 0.24, 0.09], null, false);
    }
  } else if (spec.markings === 'panda') {
    [-1, 1].forEach((side) => {
      addPart(
        headGroup,
        GEO.sphereLow,
        secMat,
        [side * 0.24, 0.04, 0.46],
        [0.16, 0.19, 0.09],
        [0, side * 0.22, side * -0.25],
        false
      );
    });
  } else if (spec.markings === 'red-panda') {
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.sphereLow, bellyMat, [side * 0.22, 0.22, 0.48], [0.075, 0.055, 0.04], null, false);
      addPart(headGroup, GEO.sphereLow, secMat, [side * 0.32, -0.12, 0.34], [0.16, 0.18, 0.14], null, false);
    });
  } else if (spec.markings === 'penguin') {
    addPart(headGroup, GEO.sphereLow, bellyMat, [0, -0.04, 0.35], [0.46, 0.4, 0.25]);
  } else if (spec.markings === 'owl') {
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.sphereLow, bellyMat, [side * 0.22, 0.04, 0.44], [0.22, 0.22, 0.12], null, false);
    });
  } else if (spec.markings === 'poodle-puff' || spec.markings === 'wool-puff') {
    const puffMat = spec.markings === 'wool-puff' ? bellyMat : furMat;
    const puffs =
      spec.markings === 'wool-puff'
        ? [
            [0, 0.46, 0.14, 0.24],
            [-0.24, 0.42, 0.12, 0.22],
            [0.24, 0.42, 0.12, 0.22],
            [-0.4, 0.26, 0.04, 0.2],
            [0.4, 0.26, 0.04, 0.2],
            [0, 0.42, -0.18, 0.24],
          ]
        : [
            [0, 0.48, 0.1, 0.22],
            [-0.18, 0.44, 0.12, 0.18],
            [0.18, 0.44, 0.12, 0.18],
          ];
    puffs.forEach(([x, y, z, r]) => {
      addPart(headGroup, GEO.sphereLow, puffMat, [x, y, z], r);
    });
  } else if (spec.markings === 'unicorn-mane') {
    const maneColors = ['#ff9ec4', '#ffe07a', '#94e2ff', '#caa6ff'];
    maneColors.forEach((hex, idx) => {
      const mMat = getPlushMat(hex, { roughness: 0.72 });
      addPart(
        headGroup,
        GEO.sphereLow,
        mMat,
        [0.04 - idx * 0.03, 0.44 - idx * 0.14, -0.22 - idx * 0.12],
        [0.18, 0.17, 0.18]
      );
    });
    // Forelock curl
    addPart(headGroup, GEO.sphereLow, getPlushMat('#ff9ec4'), [-0.14, 0.42, 0.36], [0.15, 0.12, 0.14]);
    addPart(headGroup, GEO.sphereLow, getPlushMat('#94e2ff'), [0.12, 0.44, 0.34], [0.13, 0.11, 0.13]);
  }

  // ---------------- 4. EYES, CHEEKS, SNOUT & SMILE ----------------
  const faceZ = isWhale ? 0.52 : 0.51;
  const eyeY = isWhale ? -0.02 : 0.05;
  const eyeSpacing = isWhale ? 0.34 : spec.species === 'owl' ? 0.22 : 0.24;

  if (spec.ears === 'frog-eyes') {
    // Frog eyes sit proudly on top of the head!
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.sphereLow, furMat, [side * 0.28, 0.46, 0.18], [0.19, 0.19, 0.18]);
      addSparkleEye(headGroup, side * 0.28, 0.48, 0.32, p.eye, 0.105);
    });
  } else {
    addSparkleEye(headGroup, -eyeSpacing, eyeY, faceZ, p.eye, spec.species === 'owl' ? 0.11 : 0.095);
    addSparkleEye(headGroup, eyeSpacing, eyeY, faceZ, p.eye, spec.species === 'owl' ? 0.11 : 0.095);
  }

  // Rosy blush cheeks
  [-1, 1].forEach((side) => {
    const cx = isWhale ? side * 0.42 : side * 0.36;
    const cy = isWhale ? -0.12 : -0.1;
    const cz = isWhale ? 0.42 : 0.44;
    addPart(headGroup, GEO.sphereLow, cheekMat, [cx, cy, cz], [0.12, 0.068, 0.05], [0, side * 0.35, 0], false);
  });

  // Species-specific muzzle / nose / beak / smile
  if (spec.face === 'beak' || spec.face === 'owl' || spec.face === 'penguin') {
    const beakMat = getGlossMat(p.nose, 0.2);
    addPart(headGroup, GEO.cone, beakMat, [0, -0.05, faceZ + 0.07], [0.1, 0.17, 0.09], [Math.PI * 0.54, 0, 0]);
  } else if (spec.face === 'duck') {
    const billMat = getGlossMat(p.nose, 0.22);
    addPart(headGroup, GEO.sphereLow, billMat, [0, -0.08, faceZ + 0.09], [0.19, 0.075, 0.16]);
  } else if (spec.face === 'pig') {
    const snoutMat = getPlushMat(p.nose, { roughness: 0.72 });
    const nostrilMat = getGlossMat('#9c4764', 0.3);
    addPart(headGroup, GEO.cyl, snoutMat, [0, -0.07, faceZ + 0.06], [0.17, 0.14, 0.12], [Math.PI / 2, 0, 0]);
    addPart(headGroup, GEO.sphereLow, nostrilMat, [-0.055, -0.07, faceZ + 0.13], [0.026, 0.036, 0.02], null, false);
    addPart(headGroup, GEO.sphereLow, nostrilMat, [0.055, -0.07, faceZ + 0.13], [0.026, 0.036, 0.02], null, false);
  } else if (spec.face === 'frog') {
    // Wide adorable kawaii smile
    addPart(
      headGroup,
      GEO.wideSmile,
      smileMat,
      [0, isWhale ? -0.06 : -0.02, faceZ + 0.02],
      [1, 1, 1],
      [0, 0, Math.PI * 1.06],
      false
    );
  } else if (spec.face === 'koala') {
    addPart(headGroup, GEO.sphereLow, noseMat, [0, -0.04, faceZ + 0.07], [0.11, 0.15, 0.08]);
    addPart(headGroup, GEO.smileArc, smileMat, [0, -0.18, faceZ + 0.01], [0.85, 0.85, 0.85], [0, 0, Math.PI], false);
  } else if (spec.face === 'dragon') {
    addPart(headGroup, GEO.sphereLow, furMat, [0, -0.1, faceZ + 0.04], [0.24, 0.16, 0.14]);
    addPart(headGroup, GEO.sphereLow, noseMat, [-0.07, -0.06, faceZ + 0.16], 0.024, null, false);
    addPart(headGroup, GEO.sphereLow, noseMat, [0.07, -0.06, faceZ + 0.16], 0.024, null, false);
    addPart(headGroup, GEO.wideSmile, smileMat, [0, -0.12, faceZ + 0.12], [0.72, 0.72, 0.72], [0, 0, Math.PI * 1.06], false);
  } else {
    // Classic kawaii cream snout cushion + tiny glossy nose + cute "w" or U smile
    const snoutColor = spec.face === 'sheep' ? '#ffeef5' : p.belly;
    addPart(headGroup, GEO.sphereLow, getPlushMat(snoutColor), [0, -0.11, faceZ - 0.01], [0.21, 0.15, 0.13]);
    addPart(headGroup, GEO.sphereLow, noseMat, [0, -0.055, faceZ + 0.1], [0.064, 0.048, 0.045]);
    if (spec.face === 'cat' || spec.face === 'bunny' || spec.face === 'fox' || spec.face === 'shiba' || spec.face === 'hamster') {
      // Cute "w" mouth
      addPart(headGroup, GEO.smileArc, smileMat, [-0.062, -0.125, faceZ + 0.09], [0.56, 0.56, 0.56], [0, 0, Math.PI], false);
      addPart(headGroup, GEO.smileArc, smileMat, [0.062, -0.125, faceZ + 0.09], [0.56, 0.56, 0.56], [0, 0, Math.PI], false);
    } else {
      addPart(headGroup, GEO.smileArc, smileMat, [0, -0.13, faceZ + 0.09], [0.75, 0.75, 0.75], [0, 0, Math.PI], false);
    }
  }

  // ---------------- 5. SPECIES EARS & TOP SILHOUETTES ----------------
  const earType = spec.ears;
  if (earType === 'cat' || earType === 'fox' || earType === 'corgi' || earType === 'unicorn') {
    const h = earType === 'corgi' ? 0.52 : earType === 'fox' ? 0.48 : 0.42;
    const r = earType === 'corgi' ? 0.22 : 0.2;
    [-1, 1].forEach((side) => {
      const ear = new THREE.Group();
      ear.position.set(side * 0.38, 0.44, 0.02);
      ear.rotation.set(0.08, side * 0.12, side * (earType === 'corgi' ? -0.34 : -0.26));
      addPart(ear, GEO.cone, furMat, [0, 0.12, 0], [r, h, r * 0.75]);
      addPart(ear, GEO.cone, innerEarMat, [0, 0.09, 0.05], [r * 0.56, h * 0.68, r * 0.4]);
      headGroup.add(ear);
    });
  } else if (earType === 'round' || earType === 'round-dark' || earType === 'tiny-round' || earType === 'koala') {
    const eMat = earType === 'round-dark' ? secMat : furMat;
    const rad = earType === 'koala' ? 0.28 : earType === 'tiny-round' ? 0.14 : 0.2;
    const ex = earType === 'koala' ? 0.54 : 0.42;
    const ey = earType === 'koala' ? 0.34 : 0.44;
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.sphereLow, eMat, [side * ex, ey, -0.02], [rad, rad, rad * 0.58]);
      if (earType !== 'round-dark') {
        addPart(headGroup, GEO.sphereLow, innerEarMat, [side * ex, ey, 0.04], [rad * 0.62, rad * 0.62, rad * 0.34], null, false);
      }
    });
  } else if (earType === 'bunny-up') {
    [-1, 1].forEach((side) => {
      const ear = new THREE.Group();
      ear.position.set(side * 0.24, 0.52, -0.02);
      ear.rotation.set(0.06, 0, side * -0.16);
      addPart(ear, GEO.capsule, furMat, [0, 0.3, 0], [0.24, 0.52, 0.16]);
      addPart(ear, GEO.capsule, innerEarMat, [0, 0.28, 0.06], [0.14, 0.38, 0.08], null, false);
      headGroup.add(ear);
    });
  } else if (earType === 'bunny-lop' || earType === 'floppy') {
    const len = earType === 'bunny-lop' ? 0.52 : 0.42;
    const eMat = earType === 'floppy' ? secMat : furMat;
    [-1, 1].forEach((side) => {
      const ear = new THREE.Group();
      ear.position.set(side * 0.56, 0.12, 0.02);
      ear.rotation.set(0.14, side * 0.15, side * 0.26);
      addPart(ear, GEO.capsule, eMat, [0, -0.18, 0], [0.25, len, 0.17]);
      if (earType === 'bunny-lop') {
        addPart(ear, GEO.capsule, innerEarMat, [side * -0.04, -0.2, 0.06], [0.13, len * 0.72, 0.08], null, false);
      }
      headGroup.add(ear);
    });
  } else if (earType === 'pig') {
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.cone, furMat, [side * 0.42, 0.4, 0.1], [0.18, 0.28, 0.12], [0.45, 0, side * -0.55]);
      addPart(headGroup, GEO.cone, innerEarMat, [side * 0.42, 0.38, 0.14], [0.11, 0.18, 0.07], [0.45, 0, side * -0.55], false);
    });
  } else if (earType === 'tuft') {
    addPart(headGroup, GEO.sphereLow, furMat, [0, 0.56, 0.04], [0.09, 0.16, 0.09], [0.2, 0, -0.15]);
    addPart(headGroup, GEO.sphereLow, furMat, [0.08, 0.53, 0.02], [0.07, 0.13, 0.07], [0.15, 0, -0.45]);
  } else if (earType === 'owl-tufts') {
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.cone, secMat, [side * 0.38, 0.45, 0.04], [0.16, 0.28, 0.14], [0.1, 0, side * -0.42]);
    });
  } else if (earType === 'dragon-horns') {
    const hornMat = getPlushMat(p.innerEar, { roughness: 0.55 });
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.cone, hornMat, [side * 0.24, 0.54, 0.04], [0.1, 0.28, 0.1], [0.12, 0, side * -0.28]);
    });
  } else if (earType === 'axolotl-gills') {
    const gillMat = getPlushMat(p.innerEar, { roughness: 0.65 });
    [-1, 1].forEach((side) => {
      [-0.36, 0, 0.36].forEach((angle, idx) => {
        const yOff = (1 - idx) * 0.15;
        addPart(
          headGroup,
          GEO.capsule,
          gillMat,
          [side * 0.66, 0.08 + yOff, -0.02],
          [0.11, 0.22, 0.09],
          [0, 0, side * (Math.PI / 2 + angle)]
        );
      });
    });
  } else if (earType === 'whale-spout') {
    const waterMat = getGlossMat(p.accent, 0.12);
    addPart(headGroup, GEO.cyl, waterMat, [0, 0.44, -0.1], [0.045, 0.24, 0.045]);
    addPart(headGroup, GEO.sphereLow, waterMat, [-0.14, 0.56, -0.1], [0.11, 0.08, 0.09], [0, 0, 0.45]);
    addPart(headGroup, GEO.sphereLow, waterMat, [0.14, 0.56, -0.1], [0.11, 0.08, 0.09], [0, 0, -0.45]);
  } else if (earType === 'antennae') {
    [-1, 1].forEach((side) => {
      addPart(headGroup, GEO.cyl, secMat, [side * 0.18, 0.56, 0.06], [0.024, 0.26, 0.024], [0.15, 0, side * -0.28]);
      addPart(headGroup, GEO.sphereLow, furMat, [side * 0.23, 0.7, 0.09], 0.072);
    });
  }

  // ---------------- 6. BACK SPIKES / PLATES & TAILS ----------------
  if (spec.markings === 'dragon-spikes' || spec.markings === 'dino-plates') {
    const plateMat = accentMat;
    const positions = [
      [0, 1.48, -0.24, 0.1],
      [0, 1.24, -0.48, 0.11],
      [0, 0.94, -0.46, 0.11],
      [0, 0.62, -0.48, 0.12],
      [0, 0.34, -0.52, 0.1],
    ];
    positions.forEach(([x, y, z, s]) => {
      addPart(bodyRoot, GEO.cone, plateMat, [x, y, z], [s * 0.9, s * 1.6, s * 0.9], [-Math.PI * 0.42, 0, 0]);
    });
  }

  // Tail
  if (spec.tail === 'cat') {
    addPart(bodyRoot, GEO.catTail, furMat, [0, 0.22, -0.34], 1);
  } else if (spec.tail === 'fox') {
    const fTail = new THREE.Group();
    fTail.position.set(0.16, 0.24, -0.48);
    fTail.rotation.set(0.45, 0.32, -0.3);
    addPart(fTail, GEO.sphere, furMat, [0, 0, 0], [0.22, 0.22, 0.42]);
    addPart(fTail, GEO.sphereLow, bellyMat, [0, 0.02, -0.34], [0.16, 0.16, 0.2]);
    bodyRoot.add(fTail);
  } else if (spec.tail === 'ringed') {
    const rTail = new THREE.Group();
    rTail.position.set(0.14, 0.24, -0.48);
    rTail.rotation.set(0.35, 0.28, -0.25);
    addPart(rTail, GEO.capsule, furMat, [0, 0, 0], [0.28, 0.54, 0.28], [Math.PI / 2, 0, 0]);
    addPart(rTail, GEO.torus, secMat, [0, 0, -0.14], [0.15, 0.15, 0.18]);
    addPart(rTail, GEO.torus, secMat, [0, 0, -0.32], [0.13, 0.13, 0.16]);
    bodyRoot.add(rTail);
  } else if (spec.tail === 'curled') {
    addPart(bodyRoot, GEO.curledTail, furMat, [0, 0.24, -0.38], 1);
  } else if (spec.tail === 'pom' || spec.tail === 'fluffy-pom') {
    const tMat = spec.tail === 'fluffy-pom' ? bellyMat : furMat;
    addPart(bodyRoot, GEO.sphereLow, tMat, [0, 0.24, -0.46], spec.tail === 'fluffy-pom' ? 0.17 : 0.12);
  } else if (spec.tail === 'chick') {
    addPart(bodyRoot, GEO.cone, secMat, [0, 0.28, -0.48], [0.12, 0.2, 0.12], [-Math.PI * 0.45, 0, 0]);
  } else if (spec.tail === 'dino' || spec.tail === 'axolotl') {
    addPart(bodyRoot, GEO.cone, furMat, [0, 0.22, -0.58], [0.18, 0.48, 0.18], [-Math.PI * 0.56, 0, 0]);
    if (spec.tail === 'axolotl') {
      addPart(bodyRoot, GEO.sphereLow, innerEarMat, [0, 0.3, -0.64], [0.04, 0.14, 0.26]);
    }
  } else if (spec.tail === 'whale') {
    addPart(bodyRoot, GEO.sphereLow, secMat, [-0.18, 0.56, -0.82], [0.24, 0.07, 0.16], [0.2, 0.45, 0.2]);
    addPart(bodyRoot, GEO.sphereLow, secMat, [0.18, 0.56, -0.82], [0.24, 0.07, 0.16], [0.2, -0.45, -0.2]);
  } else if (spec.tail === 'curly-pig') {
    addPart(bodyRoot, GEO.pigTail, furMat, [0, 0.28, -0.42], 1);
  } else if (spec.tail === 'bee') {
    addPart(bodyRoot, GEO.cone, secMat, [0, 0.24, -0.56], [0.065, 0.18, 0.065], [-Math.PI * 0.55, 0, 0]);
  }

  // ---------------- 7. BESPOKE KAWAII ACCESSORIES ----------------
  const acc = spec.accessory;
  if (acc === 'bell-collar') {
    addPart(bodyRoot, GEO.torus, accentMat, [0, 0.78, 0.02], [0.34, 0.34, 0.28], [Math.PI / 2, 0, 0]);
    addPart(bodyRoot, GEO.sphereLow, goldMat, [0, 0.74, 0.39], 0.092);
  } else if (acc === 'bow-tie') {
    addRibbonBow(bodyRoot, p.accent, p.accent2, [0, 0.74, 0.39], [0, 0, 0], 0.92);
  } else if (acc === 'head-bow') {
    addRibbonBow(headGroup, p.accent, p.accent2, [0.26, 0.44, 0.26], [0.12, 0.22, -0.35], 0.95);
  } else if (acc === 'scarf') {
    addPart(bodyRoot, GEO.torus, accentMat, [0, 0.78, 0.02], [0.37, 0.37, 0.42], [Math.PI / 2, 0, 0]);
    addPart(bodyRoot, GEO.capsule, accentMat, [0.2, 0.58, 0.39], [0.14, 0.24, 0.08], [0.15, 0, -0.18]);
    addPart(bodyRoot, GEO.capsule, accent2Mat, [0.22, 0.54, 0.41], [0.14, 0.06, 0.09], [0.15, 0, -0.18]);
  } else if (acc === 'bandana') {
    addPart(bodyRoot, GEO.torus, accentMat, [0, 0.78, 0.02], [0.36, 0.36, 0.26], [Math.PI / 2, 0, 0]);
    addPart(bodyRoot, GEO.cone, accentMat, [0, 0.64, 0.39], [0.22, 0.24, 0.08], [Math.PI, 0, 0]);
  } else if (acc === 'crown') {
    const crownY = isWhale ? 0.42 : 0.56;
    const crownZ = isWhale ? 0.16 : 0.04;
    const crown = new THREE.Group();
    crown.position.set(0, crownY, crownZ);
    crown.rotation.set(0.08, 0, 0);
    addPart(crown, GEO.cyl, goldMat, [0, 0, 0], [0.18, 0.13, 0.18]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      addPart(crown, GEO.cone, goldMat, [Math.cos(a) * 0.14, 0.11, Math.sin(a) * 0.14], [0.055, 0.12, 0.055]);
    }
    addPart(crown, GEO.sphereLow, getGlossMat(p.accent2, 0.06), [0, 0.01, 0.18], 0.045);
    headGroup.add(crown);
  } else if (acc === 'wizard-hat') {
    const hat = new THREE.Group();
    hat.position.set(0.04, 0.5, -0.02);
    hat.rotation.set(-0.08, 0, -0.16);
    const hatMat = getPlushMat(p.accent === '#ffe074' ? '#4d3b7a' : p.accent, { roughness: 0.7 });
    addPart(hat, GEO.cyl, hatMat, [0, 0, 0], [0.46, 0.045, 0.46]);
    addPart(hat, GEO.cone, hatMat, [0, 0.32, 0], [0.27, 0.62, 0.27]);
    addPart(hat, GEO.torus, goldMat, [0, 0.06, 0], [0.25, 0.25, 0.18], [Math.PI / 2, 0, 0]);
    addPart(hat, GEO.star, goldMat, [0, 0.18, 0.24], [0.08, 0.08, 0.05]);
    headGroup.add(hat);
  } else if (acc === 'beanie') {
    const hat = new THREE.Group();
    hat.position.set(0, 0.44, -0.02);
    addPart(hat, GEO.sphereLow, accentMat, [0, 0.02, 0], [0.42, 0.3, 0.4]);
    addPart(hat, GEO.torus, accent2Mat, [0, -0.04, 0], [0.39, 0.39, 0.34], [Math.PI / 2, 0, 0]);
    addPart(hat, GEO.sphereLow, accent2Mat, [0, 0.34, 0], 0.12);
    headGroup.add(hat);
  } else if (acc === 'beret') {
    const beret = new THREE.Group();
    beret.position.set(-0.08, 0.48, 0.02);
    beret.rotation.set(0.08, 0, 0.18);
    addPart(beret, GEO.sphereLow, accentMat, [0, 0, 0], [0.36, 0.16, 0.34]);
    addPart(beret, GEO.cyl, accent2Mat, [0, 0.16, 0], [0.026, 0.12, 0.026], [0.1, 0, -0.2]);
    headGroup.add(beret);
  } else if (acc === 'flower') {
    const fl = new THREE.Group();
    fl.position.set(0.32, 0.45, 0.22);
    fl.rotation.set(0.25, 0.3, -0.35);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      addPart(fl, GEO.sphereLow, accentMat, [Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0], [0.085, 0.085, 0.045]);
    }
    addPart(fl, GEO.sphereLow, accent2Mat, [0, 0, 0.03], 0.068);
    headGroup.add(fl);
  } else if (acc === 'leaf') {
    const lf = new THREE.Group();
    lf.position.set(0.04, 0.54, 0.04);
    addPart(lf, GEO.cyl, accentMat, [0, 0.06, 0], [0.02, 0.16, 0.02]);
    addPart(lf, GEO.sphereLow, accentMat, [0.1, 0.16, 0], [0.13, 0.06, 0.07], [0, 0, 0.35]);
    addPart(lf, GEO.sphereLow, accent2Mat, [-0.08, 0.14, 0.02], [0.1, 0.05, 0.06], [0, 0, -0.45]);
    headGroup.add(lf);
  } else if (acc === 'eggshell') {
    const shellMat = getGlossMat('#fffaf0', 0.28);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addPart(
        bodyRoot,
        GEO.cone,
        shellMat,
        [Math.cos(a) * 0.43, 0.34, Math.sin(a) * 0.4],
        [0.14, 0.24, 0.08],
        [Math.sin(a) * 0.25, -a, Math.cos(a) * -0.25]
      );
    }
  } else if (acc === 'unicorn-horn') {
    addPart(headGroup, GEO.cone, goldMat, [0, 0.62, 0.22], [0.1, 0.4, 0.1], [0.28, 0, 0]);
    addPart(headGroup, GEO.torus, getGlossMat('#ffffff', 0.15), [0, 0.56, 0.2], [0.085, 0.085, 0.07], [Math.PI / 2 + 0.28, 0, 0]);
  } else if (acc === 'wings') {
    const wMat = getPlushMat(p.accent, { roughness: 0.6 });
    [-1, 1].forEach((side) => {
      addPart(
        bodyRoot,
        GEO.sphereLow,
        wMat,
        [side * 0.48, 0.62, -0.34],
        [0.24, 0.18, 0.06],
        [0.1, side * -0.45, side * 0.35]
      );
    });
  } else if (acc === 'bee-wings') {
    const wMat = getWingMat('#eef9ff');
    [-1, 1].forEach((side) => {
      addPart(
        bodyRoot,
        GEO.sphereLow,
        wMat,
        [side * 0.44, 0.72, -0.34],
        [0.26, 0.18, 0.04],
        [0.2, side * -0.5, side * 0.42],
        false
      );
      addPart(
        bodyRoot,
        GEO.sphereLow,
        wMat,
        [side * 0.36, 0.54, -0.36],
        [0.18, 0.13, 0.04],
        [0.15, side * -0.45, side * 0.22],
        false
      );
    });
  } else if (acc === 'star-clip') {
    addPart(headGroup, GEO.star, goldMat, [0.34, 0.38, 0.32], [0.12, 0.12, 0.07], [0.15, 0.35, -0.22]);
  }

  return root;
}

export function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    // Only dispose non-shared geometries/materials
    if (child.isMesh) {
      const isSharedGeo = Object.values(GEO).includes(child.geometry);
      if (child.geometry && !isSharedGeo) child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (m && !Array.from(MAT_CACHE.values()).includes(m)) {
          m.dispose();
        }
      });
    }
  });
}
