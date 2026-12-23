import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { DollAnimState, DollSpec } from './types';

export interface DollRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  eyesGroup: THREE.Group;
  leftEye: THREE.Object3D;
  rightEye: THREE.Object3D;
  leftEyelid: THREE.Object3D;
  rightEyelid: THREE.Object3D;
  happyEyeL: THREE.Object3D;
  happyEyeR: THREE.Object3D;
  mouthNormal: THREE.Object3D;
  mouthHappy: THREE.Object3D;
  mouthSurprised: THREE.Object3D;
  leftCheek: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  rightCheek: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  tailGroup: THREE.Group;
  wingsGroup: THREE.Group;
  auraGroup: THREE.Group;
  orbitParticles: THREE.Object3D[];
  baseHeadY: number;
  baseBodyY: number;
  leftArmBaseRotZ: number;
  rightArmBaseRotZ: number;
  leftEarBaseRotZ: number;
  rightEarBaseRotZ: number;
  state: DollAnimState;
  stateTimer: number;
  stateDuration: number;
  blinkTimer: number;
  blinkProgress: number;
  phase: number;
  spec: DollSpec;
  mixer?: THREE.AnimationMixer;
}

const SHADOW_CAST_DEFAULT = true;

function plushMat(
  color: string | number,
  roughness = 0.72,
  metalness = 0.05,
  emissive?: string | number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...(emissive !== undefined ? { emissive, emissiveIntensity } : {}),
  });
}

function glossyMat(
  color: string | number,
  roughness = 0.16,
  metalness = 0.12
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
}

function crystalMat(
  color: string | number,
  emissive?: string | number,
  opacity = 0.88
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.1,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
    transparent: opacity < 0.99,
    opacity,
    flatShading: true,
    ...(emissive !== undefined ? { emissive, emissiveIntensity: 0.3 } : {}),
  });
}

function metalMat(color: string | number, roughness = 0.24, metalness = 0.85): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

function glowMat(color: string | number, intensity = 0.65, opacity = 0.95): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.25,
    metalness: 0.15,
    transparent: opacity < 0.99,
    opacity,
  });
}

function createBodyLatheGeo(bottomR = 0.42, midR = 0.56, topR = 0.34, height = 0.78): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(bottomR * 0.85, 0.03),
    new THREE.Vector2(bottomR, height * 0.15),
    new THREE.Vector2(midR, height * 0.46),
    new THREE.Vector2(midR * 0.92, height * 0.72),
    new THREE.Vector2(topR, height * 0.95),
    new THREE.Vector2(0.01, height),
  ];
  return new THREE.LatheGeometry(pts, 22);
}

function createDressLatheGeo(bottomR = 0.58, waistR = 0.34, height = 0.76): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(bottomR, 0.04),
    new THREE.Vector2(bottomR * 0.92, height * 0.22),
    new THREE.Vector2(waistR * 1.15, height * 0.58),
    new THREE.Vector2(waistR, height * 0.94),
    new THREE.Vector2(0.01, height),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createStarGeo(outerR = 0.15, innerR = 0.068, depth = 0.045, points = 5): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.3,
    bevelSize: outerR * 0.08,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createHeartGeo(scale = 0.22, depth = 0.07): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.55 * scale);
  s.bezierCurveTo(0.8 * scale, -0.05 * scale, 1.0 * scale, 0.65 * scale, 0.48 * scale, 0.85 * scale);
  s.bezierCurveTo(0.18 * scale, 0.96 * scale, 0.02 * scale, 0.66 * scale, 0, 0.45 * scale);
  s.bezierCurveTo(-0.02 * scale, 0.66 * scale, -0.18 * scale, 0.96 * scale, -0.48 * scale, 0.85 * scale);
  s.bezierCurveTo(-1.0 * scale, 0.65 * scale, -0.8 * scale, -0.05 * scale, 0, -0.55 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.42,
    bevelSize: scale * 0.1,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createCrescentGeo(outerR = 0.2, innerR = 0.15, depth = 0.045): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.absarc(0, 0, outerR, Math.PI * 0.25, Math.PI * 1.75, false);
  s.absarc(outerR * 0.42, 0, innerR, Math.PI * 1.62, Math.PI * 0.38, true);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.3,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createWingGeo(width = 0.44, height = 0.36, style: 'angel' | 'dragon' | 'butterfly' | 'phoenix' = 'angel'): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  if (style === 'dragon') {
    s.moveTo(0, 0);
    s.quadraticCurveTo(width * 0.42, height * 0.92, width, height * 0.62);
    s.quadraticCurveTo(width * 0.72, height * 0.18, width * 0.88, -height * 0.12);
    s.quadraticCurveTo(width * 0.52, -height * 0.05, width * 0.44, -height * 0.38);
    s.quadraticCurveTo(width * 0.2, -height * 0.12, 0, -height * 0.22);
    s.closePath();
  } else if (style === 'butterfly') {
    s.moveTo(0, 0);
    s.bezierCurveTo(width * 0.32, height * 1.1, width * 1.15, height * 0.95, width * 0.92, height * 0.16);
    s.bezierCurveTo(width * 0.76, -0.02, width * 0.4, -0.02, 0, -0.05);
    s.closePath();
  } else if (style === 'phoenix') {
    s.moveTo(0, 0);
    s.bezierCurveTo(width * 0.35, height * 0.95, width * 0.95, height * 0.92, width * 1.15, height * 0.35);
    s.quadraticCurveTo(width * 0.8, height * 0.12, width * 0.96, -height * 0.18);
    s.quadraticCurveTo(width * 0.56, -height * 0.1, width * 0.55, -height * 0.42);
    s.quadraticCurveTo(width * 0.22, -height * 0.2, 0, -height * 0.18);
    s.closePath();
  } else {
    s.moveTo(0, 0);
    s.bezierCurveTo(width * 0.25, height * 0.88, width * 0.92, height * 0.78, width, height * 0.18);
    s.quadraticCurveTo(width * 0.76, -height * 0.08, width * 0.82, -height * 0.26);
    s.quadraticCurveTo(width * 0.44, -height * 0.2, width * 0.42, -height * 0.4);
    s.quadraticCurveTo(width * 0.18, -height * 0.28, 0, -height * 0.16);
    s.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  return geo;
}

function createCurvedTail(points: Array<[number, number, number]>, radius = 0.065): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, 18, radius, 10, false);
}

function createCrown(radius = 0.24, height = 0.22, mat: THREE.Material, gemMat?: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.04, radius * 0.95, height * 0.42, 18, 1, true), mat);
  band.position.y = height * 0.2;
  g.add(band);

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.028, 8, 22), mat);
  baseRing.rotation.x = Math.PI / 2;
  g.add(baseRing);

  const spikes = 5;
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.28, height * 0.85, 6), mat);
    cone.position.set(Math.cos(a) * radius * 0.88, height * 0.58, Math.sin(a) * radius * 0.88);
    g.add(cone);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), gemMat || mat);
    orb.position.set(Math.cos(a) * radius * 0.88, height * 0.98, Math.sin(a) * radius * 0.88);
    g.add(orb);
  }
  if (gemMat) {
    const frontGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), gemMat);
    frontGem.position.set(0, height * 0.24, radius * 1.02);
    g.add(frontGem);
  }
  return g;
}

function addCastShadow(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = SHADOW_CAST_DEFAULT;
      child.receiveShadow = true;
    }
  });
}

function buildRarityAura(spec: DollSpec, auraGroup: THREE.Group, orbitParticles: THREE.Object3D[]): void {
  const auraHex = spec.auraColor || spec.palette.emissive || spec.palette.accent;

  if (spec.rarity === 'mythical') {
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.022, 10, 40),
      glowMat(auraHex, 0.95, 0.85)
    );
    outerRing.position.set(0, 0.96, -0.22);
    outerRing.userData.spinAxis = 'z';
    outerRing.userData.spinSpeed = 1.05;
    auraGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.018, 10, 36),
      glowMat(spec.palette.accent2, 0.9, 0.78)
    );
    innerRing.position.set(0, 0.96, -0.2);
    innerRing.userData.spinAxis = 'z';
    innerRing.userData.spinSpeed = -1.45;
    auraGroup.add(innerRing);

    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.025, 10, 36),
      glowMat(auraHex, 0.85, 0.7)
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.04;
    baseRing.userData.spinAxis = 'z';
    baseRing.userData.spinSpeed = 0.9;
    auraGroup.add(baseRing);

    const starGeo = createStarGeo(0.078, 0.036, 0.02, 4);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(
        starGeo,
        glowMat(i % 2 === 0 ? auraHex : spec.palette.accent2, 1.1, 0.95)
      );
      m.userData.orbitAngle = (i / 8) * Math.PI * 2;
      m.userData.orbitRadius = 0.78 + (i % 2) * 0.14;
      m.userData.orbitY = 0.45 + (i % 4) * 0.34;
      m.userData.orbitSpeed = 1.1 + (i % 3) * 0.25;
      auraGroup.add(m);
      orbitParticles.push(m);
    }
  } else if (spec.rarity === 'legendary') {
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.022, 10, 32),
      glowMat(auraHex, 0.78, 0.65)
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.04;
    baseRing.userData.spinAxis = 'z';
    baseRing.userData.spinSpeed = 0.8;
    auraGroup.add(baseRing);

    const gemGeo = new THREE.OctahedronGeometry(0.052, 0);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(gemGeo, glowMat(i % 2 === 0 ? auraHex : '#ffffff', 0.95, 0.9));
      m.userData.orbitAngle = (i / 5) * Math.PI * 2;
      m.userData.orbitRadius = 0.74;
      m.userData.orbitY = 0.55 + (i % 3) * 0.36;
      m.userData.orbitSpeed = 0.85;
      auraGroup.add(m);
      orbitParticles.push(m);
    }
  } else if (spec.rarity === 'epic') {
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.016, 8, 28),
      glowMat(auraHex, 0.55, 0.42)
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.035;
    auraGroup.add(baseRing);
  }
}

interface FaceRigParts {
  eyesGroup: THREE.Group;
  leftEye: THREE.Object3D;
  rightEye: THREE.Object3D;
  leftEyelid: THREE.Object3D;
  rightEyelid: THREE.Object3D;
  happyEyeL: THREE.Object3D;
  happyEyeR: THREE.Object3D;
  mouthNormal: THREE.Object3D;
  mouthHappy: THREE.Object3D;
  mouthSurprised: THREE.Object3D;
  leftCheek: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  rightCheek: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
}

function buildExpressiveFace(
  spec: DollSpec,
  headGroup: THREE.Group,
  opts: {
    faceZ?: number;
    eyeY?: number;
    eyeSpread?: number;
    eyeScale?: number;
    cheekY?: number;
    mouthY?: number;
    lidColor?: string;
    hasBeak?: boolean;
    hasFang?: boolean;
    hasPandaPatches?: boolean;
    hasStarEyes?: boolean;
    noNose?: boolean;
  } = {}
): FaceRigParts {
  const {
    faceZ = 0.49,
    eyeY = 0.04,
    eyeSpread = 0.19,
    eyeScale = 1,
    cheekY = -0.07,
    mouthY = -0.11,
    lidColor = spec.palette.primary,
    hasBeak = false,
    hasFang = false,
    hasPandaPatches = false,
    hasStarEyes = false,
    noNose = false,
  } = opts;

  const p = spec.palette;
  const eyesGroup = new THREE.Group();
  headGroup.add(eyesGroup);

  const eyeMat = glossyMat(p.eye, 0.08, 0.15);
  const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const lidMat = plushMat(lidColor, 0.65);

  const makeEye = (side: -1 | 1): { eye: THREE.Group; lid: THREE.Mesh; happy: THREE.Mesh } => {
    const eye = new THREE.Group();
    eye.position.set(side * eyeSpread, eyeY, faceZ);

    if (hasPandaPatches) {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.118 * eyeScale, 14, 14), plushMat(p.secondary, 0.78));
      patch.scale.set(1.05, 1.25, 0.34);
      patch.position.set(0, -0.01, -0.02);
      patch.rotation.z = side * -0.22;
      eye.add(patch);
    }

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.072 * eyeScale, 14, 14), eyeMat);
    pupil.scale.set(1, 1.14, 0.68);
    eye.add(pupil);

    if (hasStarEyes) {
      const starShine = new THREE.Mesh(
        createStarGeo(0.036 * eyeScale, 0.015 * eyeScale, 0.01, 4),
        new THREE.MeshBasicMaterial({ color: '#fff7ad' })
      );
      starShine.position.set(0.015 * eyeScale, 0.02 * eyeScale, 0.052 * eyeScale);
      eye.add(starShine);
    } else {
      const bigShine = new THREE.Mesh(new THREE.SphereGeometry(0.026 * eyeScale, 8, 8), shineMat);
      bigShine.position.set(0.02 * eyeScale, 0.026 * eyeScale, 0.048 * eyeScale);
      eye.add(bigShine);

      const smallShine = new THREE.Mesh(new THREE.SphereGeometry(0.012 * eyeScale, 8, 8), shineMat);
      smallShine.position.set(-0.02 * eyeScale, -0.022 * eyeScale, 0.048 * eyeScale);
      eye.add(smallShine);
    }

    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.078 * eyeScale, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), lidMat);
    lid.position.set(side * eyeSpread, eyeY + 0.015, faceZ + 0.008);
    lid.scale.set(1.08, 0.04, 0.76);
    lid.visible = false;

    const happy = new THREE.Mesh(
      new THREE.TorusGeometry(0.058 * eyeScale, 0.017 * eyeScale, 8, 16, Math.PI),
      eyeMat
    );
    happy.position.set(side * eyeSpread, eyeY - 0.015, faceZ + 0.022);
    happy.visible = false;

    eyesGroup.add(eye, lid, happy);
    return { eye, lid, happy };
  };

  const left = makeEye(-1);
  const right = makeEye(1);

  // Rosy cheeks
  const makeCheek = (side: -1 | 1): THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> => {
    const mat = new THREE.MeshStandardMaterial({
      color: p.cheek,
      emissive: p.cheek,
      emissiveIntensity: 0.14,
      roughness: 0.75,
      transparent: true,
      opacity: 0.84,
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), mat);
    m.scale.set(1.25, 0.72, 0.42);
    m.position.set(side * (eyeSpread + 0.11), cheekY, faceZ - 0.04);
    headGroup.add(m);
    return m;
  };
  const leftCheek = makeCheek(-1);
  const rightCheek = makeCheek(1);

  // Nose or Beak
  if (hasBeak) {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.17, 12), glossyMat(p.nose, 0.25));
    beak.rotation.x = Math.PI / 2 + 0.12;
    beak.position.set(0, cheekY + 0.02, faceZ + 0.06);
    headGroup.add(beak);
  } else if (!noNose) {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), glossyMat(p.nose, 0.22));
    nose.scale.set(1.22, 0.85, 0.85);
    nose.position.set(0, cheekY + 0.025, faceZ + 0.03);
    headGroup.add(nose);
  }

  // Mouths (Normal cute smile, Happy open grin, Surprised "O")
  const mouthMat = glossyMat('#5c2538', 0.3);
  const mouthNormal = new THREE.Group();
  const smileArc = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 8, 14, Math.PI), mouthMat);
  smileArc.rotation.z = Math.PI;
  smileArc.position.set(0, mouthY + 0.02, faceZ + 0.015);
  mouthNormal.add(smileArc);
  if (hasFang) {
    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 6), glossyMat('#ffffff'));
    fangL.rotation.x = Math.PI;
    fangL.position.set(-0.032, mouthY - 0.008, faceZ + 0.025);
    const fangR = fangL.clone();
    fangR.position.x = 0.032;
    mouthNormal.add(fangL, fangR);
  }
  headGroup.add(mouthNormal);

  const mouthHappy = new THREE.Group();
  const openMouth = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), glossyMat('#ff6b8b', 0.22));
  openMouth.scale.set(1.25, 0.85, 0.55);
  openMouth.position.set(0, mouthY - 0.01, faceZ + 0.015);
  mouthHappy.add(openMouth);
  mouthHappy.visible = false;
  headGroup.add(mouthHappy);

  const mouthSurprised = new THREE.Group();
  const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.014, 10, 18), mouthMat);
  oRing.position.set(0, mouthY - 0.01, faceZ + 0.025);
  const oInner = new THREE.Mesh(new THREE.CircleGeometry(0.038, 14), glossyMat('#ff7597'));
  oInner.position.set(0, mouthY - 0.01, faceZ + 0.02);
  mouthSurprised.add(oRing, oInner);
  mouthSurprised.visible = false;
  headGroup.add(mouthSurprised);

  return {
    eyesGroup,
    leftEye: left.eye,
    rightEye: right.eye,
    leftEyelid: left.lid,
    rightEyelid: right.lid,
    happyEyeL: left.happy,
    happyEyeR: right.happy,
    mouthNormal,
    mouthHappy,
    mouthSurprised,
    leftCheek,
    rightCheek,
  };
}

function createMaterialSet(spec: DollSpec): {
  primary: THREE.Material;
  secondary: THREE.Material;
  belly: THREE.Material;
  innerEar: THREE.Material;
  accent: THREE.Material;
  accent2: THREE.Material;
  emissive: THREE.Material;
} {
  const p = spec.palette;
  const primary = p.crystal
    ? crystalMat(p.primary, p.emissive, 0.92)
    : p.metallic
    ? metalMat(p.primary, 0.22, 0.84)
    : plushMat(p.primary, 0.72, 0.05);

  const secondary = p.crystal
    ? crystalMat(p.secondary, p.emissive, 0.9)
    : p.metallic
    ? metalMat(p.secondary, 0.28, 0.78)
    : plushMat(p.secondary, 0.68, 0.08);

  const belly = plushMat(p.belly, 0.78, 0.03);
  const innerEar = plushMat(p.innerEar, 0.72, 0.04);
  const accent = p.metallic
    ? metalMat(p.accent, 0.24, 0.78)
    : glossyMat(p.accent, 0.28, 0.16);
  const accent2 = glossyMat(p.accent2, 0.26, 0.18);
  const emissive = glowMat(p.emissive || p.accent, 0.8, 0.96);

  return { primary, secondary, belly, innerEar, accent, accent2, emissive };
}

function addStandardLimbs(
  bodyGroup: THREE.Group,
  leftArm: THREE.Group,
  rightArm: THREE.Group,
  mat: THREE.Material,
  pawMat: THREE.Material,
  opts: {
    armY?: number;
    armX?: number;
    armLen?: number;
    armRadius?: number;
    noFeet?: boolean;
    flipper?: boolean;
  } = {}
): void {
  const {
    armY = 0.56,
    armX = 0.44,
    armLen = 0.2,
    armRadius = 0.115,
    noFeet = false,
    flipper = false,
  } = opts;

  leftArm.position.set(-armX, armY, 0.08);
  rightArm.position.set(armX, armY, 0.08);

  const makeArmMesh = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    if (flipper) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(armRadius * 1.2, 12, 10), mat);
      m.scale.set(0.65, 1.85, 0.45);
      m.position.set(side * 0.06, -0.08, 0.02);
      g.add(m);
    } else {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(armRadius, armLen, 8, 12), mat);
      arm.position.set(side * 0.04, -0.08, 0.04);
      arm.rotation.z = side * -0.42;
      arm.rotation.x = 0.22;
      g.add(arm);

      const pad = new THREE.Mesh(new THREE.SphereGeometry(armRadius * 0.62, 10, 8), pawMat);
      pad.position.set(side * 0.11, -0.18, 0.1);
      g.add(pad);
    }
    return g;
  };

  leftArm.add(makeArmMesh(-1));
  rightArm.add(makeArmMesh(1));
  bodyGroup.add(leftArm, rightArm);

  if (!noFeet) {
    [-1, 1].forEach((side) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), mat);
      foot.scale.set(0.95, 0.72, 1.32);
      foot.position.set(side * 0.23, 0.11, 0.2);
      bodyGroup.add(foot);

      const sole = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), pawMat);
      sole.scale.set(1, 0.75, 0.45);
      sole.position.set(side * 0.23, 0.1, 0.36);
      bodyGroup.add(sole);
    });
  }
}

function addPointedEars(
  leftEar: THREE.Group,
  rightEar: THREE.Group,
  outerMat: THREE.Material,
  innerMat: THREE.Material,
  height = 0.36,
  radius = 0.145,
  y = 0.38,
  spread = 0.31
): void {
  leftEar.position.set(-spread, y, 0.02);
  rightEar.position.set(spread, y, 0.02);

  [-1, 1].forEach((side) => {
    const grp = side === -1 ? leftEar : rightEar;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 14), outerMat);
    outer.position.set(0, height * 0.4, 0);
    outer.rotation.z = side * -0.22;
    grp.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.56, height * 0.68, 12), innerMat);
    inner.position.set(side * -0.01, height * 0.36, 0.048);
    inner.rotation.z = side * -0.22;
    grp.add(inner);
  });
}

function addRoundEars(
  leftEar: THREE.Group,
  rightEar: THREE.Group,
  outerMat: THREE.Material,
  innerMat: THREE.Material,
  radius = 0.175,
  y = 0.38,
  spread = 0.36
): void {
  leftEar.position.set(-spread, y, 0.0);
  rightEar.position.set(spread, y, 0.0);
  [-1, 1].forEach((side) => {
    const grp = side === -1 ? leftEar : rightEar;
    const outer = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 12), outerMat);
    outer.scale.set(1, 1, 0.62);
    outer.position.set(0, 0.05, 0);
    grp.add(outer);

    const inner = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.62, 12, 10), innerMat);
    inner.scale.set(1, 1, 0.45);
    inner.position.set(0, 0.04, radius * 0.35);
    grp.add(inner);
  });
}

function addBunnyEars(
  leftEar: THREE.Group,
  rightEar: THREE.Group,
  outerMat: THREE.Material,
  innerMat: THREE.Material,
  tipMat?: THREE.Material,
  height = 0.56
): void {
  leftEar.position.set(-0.2, 0.44, -0.02);
  rightEar.position.set(0.2, 0.44, -0.02);
  [-1, 1].forEach((side) => {
    const grp = side === -1 ? leftEar : rightEar;
    const outer = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, height, 8, 14), outerMat);
    outer.scale.set(1, 1, 0.58);
    outer.position.set(side * 0.03, height * 0.52, 0);
    outer.rotation.z = side * -0.14;
    grp.add(outer);

    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, height * 0.72, 6, 10), innerMat);
    inner.scale.set(1, 1, 0.45);
    inner.position.set(side * 0.03, height * 0.48, 0.05);
    inner.rotation.z = side * -0.14;
    grp.add(inner);

    if (tipMat) {
      const tip = new THREE.Mesh(createStarGeo(0.065, 0.03, 0.025, 4), tipMat);
      tip.position.set(side * 0.08, height + 0.04, 0.02);
      grp.add(tip);
    }
  });
}

function addFloppyEars(
  leftEar: THREE.Group,
  rightEar: THREE.Group,
  outerMat: THREE.Material,
  innerMat: THREE.Material,
  biscuit = false
): void {
  leftEar.position.set(-0.43, 0.16, 0.02);
  rightEar.position.set(0.43, 0.16, 0.02);
  [-1, 1].forEach((side) => {
    const grp = side === -1 ? leftEar : rightEar;
    if (biscuit) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.09), outerMat);
      bar.position.set(side * 0.08, -0.14, 0.02);
      bar.rotation.z = side * 0.25;
      grp.add(bar);
      for (let r = -1; r <= 1; r++) {
        const tile = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.03), innerMat);
        tile.position.set(side * 0.08, -0.14 + r * 0.12, 0.065);
        tile.rotation.z = side * 0.25;
        grp.add(tile);
      }
    } else {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.26, 8, 12), outerMat);
      ear.scale.set(0.92, 1.05, 0.58);
      ear.position.set(side * 0.08, -0.12, 0.02);
      ear.rotation.z = side * 0.34;
      grp.add(ear);

      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), innerMat);
      inner.scale.set(0.8, 1.4, 0.35);
      inner.position.set(side * 0.06, -0.14, 0.06);
      grp.add(inner);
    }
  });
}

function addWingsPair(
  wingsGroup: THREE.Group,
  mat: THREE.Material,
  style: 'angel' | 'dragon' | 'butterfly' | 'phoenix',
  width = 0.46,
  height = 0.38,
  y = 0.56,
  z = -0.36
): void {
  const geo = createWingGeo(width, height, style);
  [-1, 1].forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.24, y, z);
    pivot.userData.wingSide = side;
    const wing = new THREE.Mesh(geo, mat);
    if (side === -1) {
      wing.scale.x = -1;
    }
    wing.rotation.y = side * -0.35;
    pivot.add(wing);
    wingsGroup.add(pivot);
  });
}

/**
 * Creates a bespoke, richly sculpted 3D doll with a full 5-state articulated DollRig.
 * Every single one of the 35 archetypes has its own distinct silhouette, accessories, and facial personality.
 */
export function createDoll3D(spec: DollSpec): THREE.Group {
  const root = new THREE.Group();
  root.name = `doll-${spec.id}`;

  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  const leftEar = new THREE.Group();
  const rightEar = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const tailGroup = new THREE.Group();
  const wingsGroup = new THREE.Group();
  const auraGroup = new THREE.Group();
  const orbitParticles: THREE.Object3D[] = [];

  root.add(auraGroup, bodyGroup);
  bodyGroup.add(headGroup, tailGroup, wingsGroup);
  headGroup.add(leftEar, rightEar);

  const mats = createMaterialSet(spec);
  let baseHeadY = 1.02;
  let faceOpts: Parameters<typeof buildExpressiveFace>[2] = {};

  switch (spec.archetype) {
    // =========================================================================
    // COLLECTION A: CUTE FANTASY
    // =========================================================================
    case 'moonlight-bunny': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.4, 0.5, 0.3, 0.74), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), mats.belly);
      belly.scale.set(0.95, 1.05, 0.55);
      belly.position.set(0, 0.36, 0.3);
      bodyGroup.add(belly);

      // Ruffled star collar
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const frill = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mats.secondary);
        frill.scale.set(1.2, 0.55, 1.1);
        frill.position.set(Math.cos(a) * 0.31, 0.7, Math.sin(a) * 0.28);
        bodyGroup.add(frill);
      }
      const collarStar = new THREE.Mesh(createStarGeo(0.11, 0.05, 0.04, 5), mats.emissive);
      collarStar.position.set(0, 0.64, 0.38);
      bodyGroup.add(collarStar);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 20), mats.primary);
      head.scale.set(1.06, 0.96, 0.96);
      headGroup.add(head);

      addBunnyEars(leftEar, rightEar, mats.primary, mats.innerEar, mats.emissive, 0.58);
      const crescent = new THREE.Mesh(createCrescentGeo(0.18, 0.135, 0.045), mats.emissive);
      crescent.position.set(0, 0.58, 0.18);
      crescent.rotation.z = -0.35;
      headGroup.add(crescent);

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.innerEar);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), mats.belly);
      pom.position.set(0, 0.25, -0.48);
      tailGroup.add(pom);
      faceOpts = { faceZ: 0.46, hasStarEyes: true };
      break;
    }

    case 'rainbow-unicorn': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.42, 0.52, 0.32, 0.76), mats.primary);
      bodyGroup.add(torso);
      const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.52, 0.26, 20), mats.secondary);
      saddle.position.set(0, 0.42, 0);
      bodyGroup.add(saddle);
      const starBadge = new THREE.Mesh(createStarGeo(0.13, 0.06, 0.04, 5), mats.accent);
      starBadge.position.set(0, 0.44, 0.5);
      bodyGroup.add(starBadge);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 22, 20), mats.primary);
      head.scale.set(1.02, 0.96, 1.06);
      headGroup.add(head);

      // Cute pastel muzzle
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), mats.belly);
      snout.scale.set(1.22, 0.78, 0.85);
      snout.position.set(0, -0.1, 0.44);
      headGroup.add(snout);

      // Golden spiral horn
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.46, 16), metalMat('#ffe066', 0.2, 0.8));
      horn.position.set(0, 0.62, 0.2);
      horn.rotation.x = 0.28;
      headGroup.add(horn);
      for (let i = 0; i < 4; i++) {
        const spiral = new THREE.Mesh(
          new THREE.TorusGeometry(0.082 - i * 0.016, 0.015, 8, 16),
          glowMat('#fff29c', 0.7)
        );
        spiral.position.set(0, 0.46 + i * 0.085, 0.16 + i * 0.025);
        spiral.rotation.x = Math.PI / 2 + 0.28;
        headGroup.add(spiral);
      }

      // 5-color rainbow mane
      const rainbow = ['#ff6b9d', '#ffad5c', '#ffe666', '#6ee8b7', '#75b8ff'];
      rainbow.forEach((hex, idx) => {
        const lock = new THREE.Mesh(new THREE.SphereGeometry(0.145 - idx * 0.008, 12, 10), glossyMat(hex, 0.35));
        lock.scale.set(0.95, 1.2, 1.15);
        lock.position.set(0, 0.48 - idx * 0.14, -0.14 - idx * 0.07);
        headGroup.add(lock);
      });

      addPointedEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.32, 0.12, 0.36, 0.32);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.accent);
      rainbow.slice(0, 4).forEach((hex, idx) => {
        const tLock = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), glossyMat(hex, 0.35));
        tLock.position.set((idx - 1.5) * 0.06, 0.24 - idx * 0.03, -0.52 - idx * 0.05);
        tailGroup.add(tLock);
      });
      faceOpts = { faceZ: 0.49, eyeY: 0.06, cheekY: -0.05, mouthY: -0.12, hasStarEyes: true };
      break;
    }

    case 'starry-cat': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.4, 0.48, 0.3, 0.74), mats.primary);
      bodyGroup.add(torso);
      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.62, 0.56, 20, 1, true, Math.PI * 0.22, Math.PI * 1.56),
        mats.secondary
      );
      cape.position.set(0, 0.48, -0.02);
      bodyGroup.add(cape);
      const starClasp = new THREE.Mesh(createStarGeo(0.12, 0.055, 0.035, 5), mats.emissive);
      starClasp.position.set(0, 0.68, 0.36);
      bodyGroup.add(starClasp);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 22, 20), mats.primary);
      head.scale.set(1.08, 0.94, 0.96);
      headGroup.add(head);

      // Glowing forehead star
      const foreStar = new THREE.Mesh(createStarGeo(0.085, 0.038, 0.02, 4), mats.emissive);
      foreStar.position.set(0, 0.25, 0.45);
      headGroup.add(foreStar);

      // Cute cat whiskers
      const whiskMat = plushMat('#dcd6ff', 0.4);
      [-1, 1].forEach((side) => {
        [-0.04, 0.03].forEach((wy) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6), whiskMat);
          w.rotation.z = Math.PI / 2 + side * (wy * 2);
          w.position.set(side * 0.42, -0.06 + wy, 0.36);
          headGroup.add(w);
        });
      });

      addPointedEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.36, 0.15, 0.36, 0.33);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.belly);
      const catTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.22, -0.38],
          [0.14, 0.34, -0.62],
          [0.32, 0.62, -0.58],
          [0.24, 0.82, -0.48],
        ], 0.06),
        mats.primary
      );
      const tailStar = new THREE.Mesh(createStarGeo(0.11, 0.048, 0.03, 5), mats.emissive);
      tailStar.position.set(0.24, 0.86, -0.48);
      tailGroup.add(catTail, tailStar);
      faceOpts = { faceZ: 0.46, hasStarEyes: true };
      break;
    }

    case 'dreamy-bear': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.46, 0.56, 0.34, 0.78), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), mats.belly);
      belly.scale.set(0.95, 1.0, 0.52);
      belly.position.set(0, 0.36, 0.34);
      bodyGroup.add(belly);

      // Star pillow hugged at side
      const starPillow = new THREE.Mesh(createStarGeo(0.24, 0.12, 0.11, 5), mats.accent2);
      starPillow.position.set(0.32, 0.42, 0.38);
      starPillow.rotation.z = -0.25;
      bodyGroup.add(starPillow);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 20), mats.primary);
      head.scale.set(1.06, 0.96, 0.96);
      headGroup.add(head);

      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), mats.belly);
      muzzle.scale.set(1.22, 0.88, 0.72);
      muzzle.position.set(0, -0.08, 0.44);
      headGroup.add(muzzle);

      // Slouchy nightcap with cloud pom
      const cap = new THREE.Mesh(
        createCurvedTail([
          [0, 0.36, -0.02],
          [0.14, 0.66, -0.1],
          [0.42, 0.74, -0.18],
          [0.54, 0.52, -0.16],
        ], 0.18),
        mats.accent
      );
      const capBrim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.075, 10, 22), mats.belly);
      capBrim.rotation.x = Math.PI / 2 - 0.18;
      capBrim.position.set(0, 0.38, 0.04);
      const capPom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mats.accent2);
      capPom.position.set(0.56, 0.46, -0.15);
      headGroup.add(cap, capBrim, capPom);

      addRoundEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.165, 0.36, 0.4);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.innerEar);
      const bearTail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mats.primary);
      bearTail.position.set(0, 0.24, -0.5);
      tailGroup.add(bearTail);
      faceOpts = { faceZ: 0.48, cheekY: -0.06, mouthY: -0.13 };
      break;
    }

    case 'cloud-puppy': {
      // Sculpted puffy cloud body
      const torso = new THREE.Mesh(createBodyLatheGeo(0.42, 0.52, 0.34, 0.74), mats.primary);
      bodyGroup.add(torso);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), i % 2 === 0 ? mats.primary : mats.secondary);
        puff.position.set(Math.cos(a) * 0.36, 0.62, Math.sin(a) * 0.32);
        bodyGroup.add(puff);
      }

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 22, 20), mats.primary);
      head.scale.set(1.06, 0.96, 0.96);
      headGroup.add(head);

      // Cloud puff crown tuft
      [-0.14, 0, 0.14].forEach((x, idx) => {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(idx === 1 ? 0.16 : 0.12, 12, 10), mats.primary);
        tuft.position.set(x, 0.48 + (idx === 1 ? 0.05 : 0), 0.06);
        headGroup.add(tuft);
      });
      const skyRibbon = new THREE.Mesh(createStarGeo(0.1, 0.048, 0.03, 5), mats.accent2);
      skyRibbon.position.set(0.24, 0.44, 0.26);
      headGroup.add(skyRibbon);

      addFloppyEars(leftEar, rightEar, mats.secondary, mats.innerEar, false);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.innerEar);
      const cloudTail = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mats.secondary);
      cloudTail.position.set(0, 0.28, -0.5);
      const cloudTail2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mats.primary);
      cloudTail2.position.set(0.08, 0.38, -0.56);
      tailGroup.add(cloudTail, cloudTail2);
      faceOpts = { faceZ: 0.46 };
      break;
    }

    case 'crystal-fox': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.38, 0.48, 0.28, 0.76), mats.primary);
      bodyGroup.add(torso);
      const chestFluff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), mats.secondary);
      chestFluff.scale.set(1.1, 0.9, 0.7);
      chestFluff.position.set(0, 0.56, 0.28);
      bodyGroup.add(chestFluff);

      const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), mats.primary);
      head.scale.set(1.08, 0.94, 1.0);
      headGroup.add(head);

      // Pointed crystal fox snout
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.26, 6), mats.belly);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.07, 0.52);
      headGroup.add(snout);

      // Crystal tiara
      for (let i = -1; i <= 1; i++) {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(i === 0 ? 0.11 : 0.075, 0), i === 0 ? mats.emissive : mats.accent2);
        gem.scale.set(0.75, 1.6, 0.75);
        gem.position.set(i * 0.14, 0.5 + (i === 0 ? 0.05 : 0), 0.16);
        gem.rotation.z = -i * 0.28;
        headGroup.add(gem);
      }

      addPointedEars(leftEar, rightEar, mats.secondary, mats.innerEar, 0.44, 0.15, 0.36, 0.34);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.secondary);

      // Multi-gem crystal fan tail
      for (let i = -1; i <= 1; i++) {
        const crystalPlume = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), i === 0 ? mats.emissive : mats.secondary);
        crystalPlume.scale.set(0.75, 1.7, 0.75);
        crystalPlume.position.set(i * 0.22, 0.44, -0.56);
        crystalPlume.rotation.set(-0.42, 0, -i * 0.38);
        tailGroup.add(crystalPlume);
      }
      faceOpts = { faceZ: 0.47, eyeY: 0.05, hasStarEyes: true };
      break;
    }

    case 'pink-angel': {
      const dress = new THREE.Mesh(createDressLatheGeo(0.58, 0.3, 0.78), mats.primary);
      bodyGroup.add(dress);
      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.045, 10, 22), mats.secondary);
      sash.rotation.x = Math.PI / 2;
      sash.position.y = 0.54;
      bodyGroup.add(sash);
      const brooch = new THREE.Mesh(createHeartGeo(0.14, 0.045), mats.emissive);
      brooch.position.set(0, 0.62, 0.34);
      bodyGroup.add(brooch);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 22, 20), mats.belly);
      headGroup.add(head);

      // Soft pink bob hair + curls
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.515, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), mats.secondary);
      hairCap.position.y = 0.03;
      headGroup.add(hairCap);
      [-1, 1].forEach((side) => {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), mats.secondary);
        bun.position.set(side * 0.44, 0.26, -0.05);
        headGroup.add(bun);
      });

      // Floating golden halo
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 10, 26), mats.emissive);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.68, -0.02);
      headGroup.add(halo);

      addWingsPair(wingsGroup, glossyMat('#fff5fa', 0.25), 'angel', 0.52, 0.42, 0.56, -0.34);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.belly, { noFeet: false });
      faceOpts = { faceZ: 0.47, lidColor: spec.palette.belly, noNose: true };
      break;
    }

    // =========================================================================
    // COLLECTION B: MAGICAL & MYTHICAL
    // =========================================================================
    case 'baby-dragon': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.45, 0.56, 0.34, 0.78), mats.primary);
      bodyGroup.add(torso);
      // Ribbed cream belly plates
      for (let i = 0; i < 4; i++) {
        const plate = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 6, 10), mats.belly);
        plate.rotation.z = Math.PI / 2;
        plate.position.set(0, 0.2 + i * 0.12, 0.43 - i * 0.02);
        bodyGroup.add(plate);
      }

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 20), mats.primary);
      head.scale.set(1.04, 0.96, 1.06);
      headGroup.add(head);

      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), mats.primary);
      snout.scale.set(1.2, 0.78, 0.9);
      snout.position.set(0, -0.08, 0.46);
      headGroup.add(snout);

      // Curved golden dragon horns
      [-1, 1].forEach((side) => {
        const grp = side === -1 ? leftEar : rightEar;
        grp.position.set(side * 0.24, 0.4, -0.02);
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 12), mats.accent2);
        horn.position.set(side * 0.04, 0.14, 0);
        horn.rotation.z = side * -0.32;
        grp.add(horn);
      });

      // Dorsal spikes
      for (let i = 0; i < 4; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 6), mats.accent);
        spike.position.set(0, 0.85 - i * 0.2, -0.44 - i * 0.02);
        spike.rotation.x = -1.1;
        bodyGroup.add(spike);
      }

      addWingsPair(wingsGroup, mats.secondary, 'dragon', 0.5, 0.4, 0.56, -0.38);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.accent2);

      const dragonTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.2, -0.42],
          [0.16, 0.24, -0.72],
          [0.42, 0.46, -0.74],
        ], 0.09),
        mats.primary
      );
      const tailFlame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 10), mats.emissive);
      tailFlame.position.set(0.44, 0.62, -0.74);
      tailGroup.add(dragonTail, tailFlame);
      faceOpts = { faceZ: 0.49, hasFang: true };
      break;
    }

    case 'phoenix-bird': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.4, 0.54, 0.34, 0.78), mats.primary);
      bodyGroup.add(torso);
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), mats.belly);
      chest.scale.set(0.95, 1.05, 0.62);
      chest.position.set(0, 0.38, 0.3);
      bodyGroup.add(chest);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.47, 22, 20), mats.primary);
      headGroup.add(head);

      // Flame crown crest
      [-0.22, 0, 0.22].forEach((rot, idx) => {
        const plume = new THREE.Mesh(
          new THREE.ConeGeometry(idx === 1 ? 0.1 : 0.075, idx === 1 ? 0.42 : 0.3, 10),
          idx === 1 ? mats.emissive : mats.accent
        );
        plume.position.set(rot * 0.55, 0.54, 0.04);
        plume.rotation.z = -rot * 1.1;
        headGroup.add(plume);
      });

      addPointedEars(leftEar, rightEar, mats.accent, mats.emissive, 0.24, 0.08, 0.24, 0.42);
      addWingsPair(wingsGroup, mats.secondary, 'phoenix', 0.58, 0.46, 0.54, -0.3);
      addWingsPair(wingsGroup, mats.emissive, 'phoenix', 0.42, 0.34, 0.5, -0.34);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.accent, { flipper: true });

      // Cascading flame tail feathers
      [-0.22, 0, 0.22].forEach((x, i) => {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 8), i === 1 ? mats.emissive : mats.accent);
        f.position.set(x, 0.34, -0.58);
        f.rotation.x = -1.1;
        f.rotation.z = -x * 0.9;
        tailGroup.add(f);
      });
      faceOpts = { faceZ: 0.46, hasBeak: true, hasStarEyes: true };
      break;
    }

    case 'magic-wizard': {
      const robe = new THREE.Mesh(createDressLatheGeo(0.56, 0.32, 0.8), mats.primary);
      bodyGroup.add(robe);
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.045, 8, 22), mats.accent);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = 0.46;
      bodyGroup.add(belt);
      const robeStar = new THREE.Mesh(createStarGeo(0.11, 0.05, 0.03, 5), mats.accent);
      robeStar.position.set(0, 0.28, 0.48);
      bodyGroup.add(robeStar);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.47, 22, 20), mats.belly);
      headGroup.add(head);

      // Wide-brimmed bent wizard hat
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.06, 26), mats.primary);
      brim.position.set(0, 0.36, 0);
      brim.rotation.x = -0.1;
      const hatCone = new THREE.Mesh(
        createCurvedTail([
          [0, 0.36, 0],
          [0.02, 0.76, -0.05],
          [0.24, 1.04, -0.14],
          [0.44, 0.96, -0.18],
        ], 0.22),
        mats.primary
      );
      const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 10, 24), mats.accent);
      hatBand.rotation.x = Math.PI / 2 - 0.1;
      hatBand.position.set(0, 0.41, 0);
      const hatStar = new THREE.Mesh(createStarGeo(0.11, 0.05, 0.03, 5), mats.emissive);
      hatStar.position.set(0, 0.62, 0.26);
      headGroup.add(brim, hatCone, hatBand, hatStar);

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.secondary, mats.belly);
      // Crystal magic wand in right hand
      const wandShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.56, 10), metalMat('#c9975b', 0.4, 0.5));
      wandShaft.position.set(0.14, 0.05, 0.24);
      wandShaft.rotation.x = 0.65;
      const wandOrb = new THREE.Mesh(createStarGeo(0.12, 0.055, 0.04, 5), mats.emissive);
      wandOrb.position.set(0.14, 0.28, 0.42);
      rightArm.add(wandShaft, wandOrb);

      faceOpts = { faceZ: 0.45, lidColor: spec.palette.belly, noNose: true };
      break;
    }

    case 'mermaid-doll': {
      // Upper torso + pearl scale tail
      const torso = new THREE.Mesh(createBodyLatheGeo(0.34, 0.4, 0.28, 0.48), mats.belly);
      torso.position.y = 0.36;
      bodyGroup.add(torso);
      const shellTopL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mats.accent);
      shellTopL.scale.set(1, 0.85, 0.5);
      shellTopL.position.set(-0.14, 0.56, 0.32);
      const shellTopR = shellTopL.clone();
      shellTopR.position.x = 0.14;
      bodyGroup.add(shellTopL, shellTopR);

      // Curved sculpted mermaid lower tail
      const lowerTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.42, 0],
          [0, 0.16, 0.06],
          [0.24, 0.08, 0.18],
          [0.52, 0.22, 0.12],
        ], 0.22),
        mats.primary
      );
      bodyGroup.add(lowerTail);
      const finL = new THREE.Mesh(createWingGeo(0.34, 0.24, 'butterfly'), mats.emissive);
      finL.position.set(0.5, 0.24, 0.1);
      finL.rotation.set(0.2, 0.4, 0.5);
      const finR = finL.clone();
      finR.rotation.z = -0.5;
      tailGroup.add(finL, finR);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 22, 20), mats.belly);
      headGroup.add(head);

      // Flowing coral-pink mermaid hair
      const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.51, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), mats.accent);
      hairTop.position.y = 0.04;
      headGroup.add(hairTop);
      [-1, 1].forEach((side) => {
        const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.42, 8, 12), mats.accent);
        wave.position.set(side * 0.42, -0.08, -0.14);
        wave.rotation.z = side * 0.18;
        headGroup.add(wave);
      });
      // Pearl shell tiara
      const tiara = new THREE.Mesh(createStarGeo(0.13, 0.07, 0.035, 5), mats.accent2);
      tiara.position.set(0, 0.52, 0.2);
      headGroup.add(tiara);

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.belly, mats.belly, { armY: 0.64, noFeet: true });
      faceOpts = { faceZ: 0.46, lidColor: spec.palette.belly, noNose: true, hasStarEyes: true };
      break;
    }

    case 'galaxy-monster': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.48, 0.58, 0.4, 0.78), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), mats.belly);
      belly.scale.set(1, 0.95, 0.52);
      belly.position.set(0, 0.36, 0.36);
      bodyGroup.add(belly);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 20), mats.primary);
      head.scale.set(1.1, 0.94, 0.98);
      headGroup.add(head);

      // Twin glowing galaxy antennae
      [-1, 1].forEach((side) => {
        const grp = side === -1 ? leftEar : rightEar;
        grp.position.set(side * 0.24, 0.44, 0.04);
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.32, 10), mats.secondary);
        stalk.position.set(side * 0.04, 0.14, 0);
        stalk.rotation.z = side * -0.28;
        const bobble = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), mats.emissive);
        bobble.position.set(side * 0.1, 0.32, 0);
        grp.add(stalk, bobble);
      });

      // Nebula spots
      [
        [-0.36, 0.22, 0.3],
        [0.36, 0.18, 0.32],
        [0, 0.34, 0.42],
      ].forEach(([x, y, z]) => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), mats.accent2);
        dot.position.set(x, y, z);
        headGroup.add(dot);
      });

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.accent);
      const spTail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 10), mats.secondary);
      spTail.position.set(0, 0.24, -0.56);
      spTail.rotation.x = -1.25;
      tailGroup.add(spTail);
      faceOpts = { faceZ: 0.49, hasFang: true, hasStarEyes: true };
      break;
    }

    case 'golden-griffin': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.46, 0.56, 0.36, 0.8), mats.primary);
      bodyGroup.add(torso);
      // Majestic amber mane ruff
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 8), mats.belly);
        tuft.position.set(Math.cos(a) * 0.36, 0.68, Math.sin(a) * 0.34);
        tuft.rotation.x = Math.PI;
        bodyGroup.add(tuft);
      }

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 20), mats.primary);
      headGroup.add(head);

      const crest = createCrown(0.2, 0.18, metalMat('#ffe478', 0.18, 0.9), glowMat('#ffffff', 0.9));
      crest.position.set(0, 0.46, 0.04);
      headGroup.add(crest);

      addPointedEars(leftEar, rightEar, mats.secondary, mats.belly, 0.34, 0.12, 0.36, 0.34);
      addWingsPair(wingsGroup, metalMat('#ffdd66', 0.2, 0.86), 'angel', 0.58, 0.46, 0.56, -0.36);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.secondary);

      const lionTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.22, -0.44],
          [0.18, 0.3, -0.7],
          [0.34, 0.58, -0.66],
        ], 0.05),
        mats.primary
      );
      const tuftTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mats.secondary);
      tuftTip.position.set(0.36, 0.64, -0.64);
      tailGroup.add(lionTail, tuftTip);
      faceOpts = { faceZ: 0.48, hasBeak: true };
      break;
    }

    case 'little-fairy': {
      const petalDress = new THREE.Mesh(createDressLatheGeo(0.54, 0.28, 0.72), mats.primary);
      bodyGroup.add(petalDress);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.secondary);
        petal.scale.set(0.8, 1.4, 0.35);
        petal.position.set(Math.cos(a) * 0.42, 0.22, Math.sin(a) * 0.42);
        petal.rotation.y = -a + Math.PI / 2;
        bodyGroup.add(petal);
      }

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 20), mats.belly);
      headGroup.add(head);

      // Blooming pink flower-petal cap
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), mats.accent);
        petal.scale.set(1.1, 0.45, 1.35);
        petal.position.set(Math.cos(a) * 0.28, 0.42, Math.sin(a) * 0.28);
        headGroup.add(petal);
      }
      const centerPollen = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mats.accent2);
      centerPollen.position.set(0, 0.48, 0);
      headGroup.add(centerPollen);

      const wingMat = crystalMat('#a6ffd4', '#82ffbf', 0.74);
      addWingsPair(wingsGroup, wingMat, 'butterfly', 0.56, 0.46, 0.58, -0.32);
      addWingsPair(wingsGroup, wingMat, 'butterfly', 0.38, 0.32, 0.38, -0.34);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.belly);
      faceOpts = { faceZ: 0.44, lidColor: spec.palette.belly, noNose: true };
      break;
    }

    // =========================================================================
    // COLLECTION C: ANIMAL FRIENDS
    // =========================================================================
    case 'panda-hug': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.48, 0.58, 0.36, 0.78), mats.primary);
      bodyGroup.add(torso);
      const harness = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.085, 10, 24), mats.secondary);
      harness.rotation.x = Math.PI / 2;
      harness.position.y = 0.62;
      bodyGroup.add(harness);

      // Big glossy beveled 3D heart hugged at chest
      const bigHeart = new THREE.Mesh(createHeartGeo(0.36, 0.14), glossyMat(spec.palette.accent, 0.18, 0.12));
      bigHeart.position.set(0, 0.42, 0.48);
      bodyGroup.add(bigHeart);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 20), mats.primary);
      head.scale.set(1.08, 0.96, 0.96);
      headGroup.add(head);

      addRoundEars(leftEar, rightEar, mats.secondary, mats.innerEar, 0.175, 0.38, 0.38);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.secondary, mats.innerEar, { armX: 0.42 });
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mats.secondary);
      tail.position.set(0, 0.22, -0.5);
      tailGroup.add(tail);
      faceOpts = { faceZ: 0.49, hasPandaPatches: true };
      break;
    }

    case 'baby-tiger': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.44, 0.54, 0.34, 0.76), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), mats.belly);
      belly.scale.set(0.95, 1.0, 0.55);
      belly.position.set(0, 0.36, 0.34);
      bodyGroup.add(belly);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 20), mats.primary);
      head.scale.set(1.08, 0.96, 0.96);
      headGroup.add(head);

      // White muzzle + tiger stripes + "王" king forehead stripes
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), mats.belly);
      muzzle.scale.set(1.2, 0.82, 0.72);
      muzzle.position.set(0, -0.1, 0.43);
      headGroup.add(muzzle);

      // Forehead stripes
      [-0.1, 0, 0.1].forEach((x) => {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.14, 0.04), mats.secondary);
        s.position.set(x, 0.28, 0.44);
        headGroup.add(s);
      });
      const horiz = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.04), mats.secondary);
      horiz.position.set(0, 0.28, 0.445);
      headGroup.add(horiz);

      // Side cheek stripes
      [-1, 1].forEach((side) => {
        [-0.04, 0.06].forEach((y) => {
          const cs = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.05), mats.secondary);
          cs.position.set(side * 0.44, y, 0.22);
          cs.rotation.y = side * -0.7;
          headGroup.add(cs);
        });
      });

      addRoundEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.16, 0.36, 0.36);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.belly);
      const tTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.2, -0.42],
          [0.18, 0.28, -0.68],
          [0.34, 0.56, -0.64],
        ], 0.068),
        mats.primary
      );
      tailGroup.add(tTail);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.02, 8, 12), mats.secondary);
        ring.position.set(0.08 + i * 0.1, 0.25 + i * 0.12, -0.58 - (i === 1 ? 0.08 : 0.04));
        tailGroup.add(ring);
      }
      faceOpts = { faceZ: 0.47, hasFang: true };
      break;
    }

    case 'penguin-snow': {
      // Egg-shaped chubby snow penguin
      const body = new THREE.Mesh(createBodyLatheGeo(0.46, 0.58, 0.42, 0.92), mats.primary);
      bodyGroup.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), mats.belly);
      belly.scale.set(0.96, 1.15, 0.52);
      belly.position.set(0, 0.44, 0.35);
      bodyGroup.add(belly);

      // Knit red scarf with dangling end
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 10, 24), mats.accent);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 0.78;
      const scarfEnd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.07), mats.accent);
      scarfEnd.position.set(0.24, 0.58, 0.42);
      scarfEnd.rotation.z = 0.22;
      bodyGroup.add(scarf, scarfEnd);

      baseHeadY = 1.04;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 20), mats.primary);
      headGroup.add(head);
      const faceMask = new THREE.Mesh(new THREE.SphereGeometry(0.39, 16, 14), mats.belly);
      faceMask.scale.set(0.98, 0.94, 0.48);
      faceMask.position.set(0, -0.04, 0.29);
      headGroup.add(faceMask);

      // Cozy earmuffs
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.036, 8, 22, Math.PI), mats.accent);
      band.position.y = 0.04;
      headGroup.add(band);
      [-1, 1].forEach((side) => {
        const grp = side === -1 ? leftEar : rightEar;
        grp.position.set(side * 0.46, 0.06, 0);
        const muff = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), mats.accent2);
        grp.add(muff);
      });

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.secondary, mats.accent2, {
        armX: 0.48,
        armY: 0.58,
        flipper: true,
      });
      faceOpts = { faceZ: 0.45, hasBeak: true };
      break;
    }

    case 'red-panda': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.44, 0.52, 0.32, 0.76), mats.primary);
      bodyGroup.add(torso);
      const darkBelly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 14), mats.secondary);
      darkBelly.scale.set(0.95, 1.0, 0.54);
      darkBelly.position.set(0, 0.34, 0.32);
      bodyGroup.add(darkBelly);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 20), mats.primary);
      head.scale.set(1.08, 0.94, 0.96);
      headGroup.add(head);

      // White eyebrows & cheek masks
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), mats.innerEar);
      muzzle.scale.set(1.25, 0.85, 0.72);
      muzzle.position.set(0, -0.1, 0.43);
      headGroup.add(muzzle);
      [-1, 1].forEach((side) => {
        const brow = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.innerEar);
        brow.scale.set(1.25, 0.75, 0.5);
        brow.position.set(side * 0.18, 0.16, 0.45);
        headGroup.add(brow);
      });

      // Bamboo leaf perched on head
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.accent);
      leaf.scale.set(1.6, 0.28, 0.7);
      leaf.position.set(0.08, 0.5, 0.1);
      leaf.rotation.z = 0.35;
      headGroup.add(leaf);

      addPointedEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.32, 0.15, 0.35, 0.35);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.secondary, mats.innerEar);

      // Huge plush ringed tail
      const bigTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.22, -0.4],
          [0.24, 0.28, -0.74],
          [0.44, 0.52, -0.68],
        ], 0.15),
        mats.primary
      );
      tailGroup.add(bigTail);
      for (let i = 0; i < 3; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.032, 8, 14), mats.secondary);
        r.position.set(0.12 + i * 0.12, 0.26 + i * 0.1, -0.62 - (i === 1 ? 0.1 : 0.05));
        tailGroup.add(r);
      }
      faceOpts = { faceZ: 0.47 };
      break;
    }

    case 'baby-elephant': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.5, 0.62, 0.38, 0.8), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), mats.belly);
      belly.scale.set(0.95, 1.0, 0.52);
      belly.position.set(0, 0.36, 0.38);
      bodyGroup.add(belly);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 20), mats.primary);
      headGroup.add(head);

      // Curled upward elephant trunk
      const trunk = new THREE.Mesh(
        createCurvedTail([
          [0, -0.05, 0.44],
          [0, -0.14, 0.72],
          [0, 0.04, 0.86],
          [0, 0.22, 0.78],
        ], 0.1),
        mats.primary
      );
      headGroup.add(trunk);

      // Big articulated fan ears
      leftEar.position.set(-0.46, 0.1, -0.04);
      rightEar.position.set(0.46, 0.1, -0.04);
      [-1, 1].forEach((side) => {
        const grp = side === -1 ? leftEar : rightEar;
        const outer = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), mats.primary);
        outer.scale.set(0.9, 1.15, 0.24);
        outer.position.set(side * 0.18, 0, 0);
        outer.rotation.y = side * -0.22;
        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mats.innerEar);
        inner.scale.set(0.85, 1.05, 0.18);
        inner.position.set(side * 0.17, 0, 0.06);
        inner.rotation.y = side * -0.22;
        grp.add(outer, inner);
      });

      // Flower crown
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), i % 2 === 0 ? mats.accent : mats.accent2);
        fl.position.set(Math.cos(a) * 0.22, 0.52, Math.sin(a) * 0.22);
        headGroup.add(fl);
      }

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.belly, { armX: 0.48 });
      const eTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.2, -0.46],
          [0, 0.12, -0.66],
        ], 0.038),
        mats.secondary
      );
      tailGroup.add(eTail);
      faceOpts = { faceZ: 0.48, eyeSpread: 0.22, eyeY: 0.08, noNose: true, mouthY: -0.22 };
      break;
    }

    case 'shiba-inu': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.44, 0.54, 0.34, 0.76), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), mats.belly);
      belly.scale.set(0.95, 1.02, 0.56);
      belly.position.set(0, 0.36, 0.32);
      bodyGroup.add(belly);

      // Green Japanese Karakusa bandana + bell
      const bandana = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 10, 22), mats.accent);
      bandana.rotation.x = Math.PI / 2;
      bandana.position.y = 0.7;
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 6), mats.accent);
      knot.rotation.x = Math.PI;
      knot.position.set(0, 0.58, 0.39);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), metalMat('#ffe066', 0.2, 0.85));
      bell.position.set(0, 0.64, 0.43);
      bodyGroup.add(bandana, knot, bell);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 20), mats.primary);
      head.scale.set(1.12, 0.95, 0.96);
      headGroup.add(head);

      const cheekMask = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), mats.belly);
      cheekMask.scale.set(1.15, 0.72, 0.65);
      cheekMask.position.set(0, -0.12, 0.28);
      headGroup.add(cheekMask);

      [-1, 1].forEach((side) => {
        const brow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), mats.belly);
        brow.position.set(side * 0.16, 0.17, 0.46);
        headGroup.add(brow);
      });

      addPointedEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.32, 0.14, 0.36, 0.32);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.belly);

      // Curled Shiba ring tail
      const shibaTail = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.085, 10, 18), mats.primary);
      shibaTail.position.set(0, 0.38, -0.52);
      shibaTail.rotation.y = Math.PI / 2;
      tailGroup.add(shibaTail);
      faceOpts = { faceZ: 0.47 };
      break;
    }

    case 'little-koala': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.44, 0.54, 0.34, 0.74), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), mats.belly);
      belly.scale.set(0.95, 1.0, 0.54);
      belly.position.set(0, 0.36, 0.32);
      bodyGroup.add(belly);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 20), mats.primary);
      head.scale.set(1.08, 0.96, 0.95);
      headGroup.add(head);

      // Signature big oval koala nose
      const koalaNose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), glossyMat(spec.palette.nose, 0.32));
      koalaNose.scale.set(0.88, 1.25, 0.65);
      koalaNose.position.set(0, -0.02, 0.49);
      headGroup.add(koalaNose);

      addRoundEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.24, 0.24, 0.46);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.belly);

      // Eucalyptus twig in right paw
      const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 8), plushMat('#7d5a42'));
      twig.position.set(0.14, -0.02, 0.22);
      twig.rotation.z = -0.35;
      rightArm.add(twig);
      [
        [0.2, 0.14, 0.22],
        [0.08, 0.08, 0.24],
        [0.24, 0.02, 0.2],
      ].forEach(([x, y, z]) => {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mats.accent);
        l.scale.set(1.2, 0.5, 0.8);
        l.position.set(x, y, z);
        rightArm.add(l);
      });
      faceOpts = { faceZ: 0.46, eyeSpread: 0.21, noNose: true, mouthY: -0.16 };
      break;
    }

    // =========================================================================
    // COLLECTION D: SWEET & FOOD CHARACTERS
    // =========================================================================
    case 'strawberry-cake': {
      // Lower frosted sponge cake tier
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.52, 26), mats.primary);
      tier1.position.y = 0.28;
      bodyGroup.add(tier1);
      const jamStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.1, 26), mats.secondary);
      jamStripe.position.y = 0.28;
      bodyGroup.add(jamStripe);

      // Whipped cream rim dollops
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const dollop = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), mats.belly);
        dollop.position.set(Math.cos(a) * 0.48, 0.56, Math.sin(a) * 0.48);
        bodyGroup.add(dollop);
      }

      baseHeadY = 0.94;
      // Upper frosted cake head with pink strawberry glaze cap
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.54, 24), mats.belly);
      headGroup.add(head);
      const glazeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.465, 0.47, 0.16, 24), glossyMat(spec.palette.secondary, 0.18));
      glazeCap.position.y = 0.21;
      headGroup.add(glazeCap);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12 + (i % 2) * 0.06, 6, 8), glossyMat(spec.palette.secondary, 0.18));
        drip.position.set(Math.cos(a) * 0.45, 0.1, Math.sin(a) * 0.45);
        headGroup.add(drip);
      }

      // Glossy 3D strawberry on top
      const berry = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 14), glossyMat(spec.palette.accent, 0.16));
      berry.rotation.x = Math.PI;
      berry.position.set(0, 0.48, 0);
      headGroup.add(berry);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), mats.accent2);
        calyx.rotation.x = Math.PI / 2;
        calyx.rotation.z = a;
        calyx.position.set(Math.cos(a) * 0.1, 0.34, Math.sin(a) * 0.1);
        headGroup.add(calyx);
      }

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.belly, mats.secondary, { armY: 0.46, armX: 0.54 });
      faceOpts = { faceZ: 0.46, eyeY: -0.02, cheekY: -0.1, mouthY: -0.14, noNose: true, lidColor: spec.palette.belly };
      break;
    }

    case 'milk-tea-bear': {
      // Boba cup lower body (translucent cup + milk tea + tapioca pearls)
      const teaFill = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.66, 22), mats.primary);
      teaFill.position.y = 0.35;
      bodyGroup.add(teaFill);
      const cupShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.39, 0.72, 22),
        crystalMat('#ffffff', undefined, 0.32)
      );
      cupShell.position.y = 0.38;
      bodyGroup.add(cupShell);

      // Tapioca pearls at bottom of cup
      const pearlMat = glossyMat('#2b1812', 0.12);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), pearlMat);
        pearl.position.set(Math.cos(a) * 0.31, 0.1 + (i % 2) * 0.08, Math.sin(a) * 0.31);
        bodyGroup.add(pearl);
      }
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 10, 24), mats.belly);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.74;
      bodyGroup.add(rim);

      // Bear head peeking out of cup
      baseHeadY = 1.02;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 22, 20), mats.primary);
      headGroup.add(head);
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), mats.belly);
      muzzle.scale.set(1.2, 0.88, 0.7);
      muzzle.position.set(0, -0.08, 0.43);
      headGroup.add(muzzle);

      // Pink boba straw sticking out at an angle
      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.54, 14), mats.accent2);
      straw.position.set(0.26, 0.48, -0.04);
      straw.rotation.z = -0.28;
      headGroup.add(straw);

      addRoundEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.16, 0.36, 0.36);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.innerEar, { armY: 0.68, armX: 0.46, noFeet: true });
      faceOpts = { faceZ: 0.47 };
      break;
    }

    case 'donut-rabbit': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.38, 0.46, 0.3, 0.72), mats.primary);
      bodyGroup.add(torso);

      // Giant pink-glazed frosted donut around waist
      const donutDough = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.2, 16, 28), mats.primary);
      donutDough.rotation.x = Math.PI / 2;
      donutDough.position.y = 0.36;
      bodyGroup.add(donutDough);
      const icing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.205, 14, 28), glossyMat(spec.palette.secondary, 0.18));
      icing.rotation.x = Math.PI / 2;
      icing.position.y = 0.41;
      icing.scale.set(1, 1, 0.65);
      bodyGroup.add(icing);

      const sprinkleColors = ['#ffe45e', '#6ce8ff', '#ffffff', '#88f2a8', '#ff6ba8'];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const sp = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.022, 0.075, 4, 6),
          glossyMat(sprinkleColors[i % sprinkleColors.length], 0.22)
        );
        sp.position.set(Math.cos(a) * 0.46, 0.52, Math.sin(a) * 0.46);
        sp.rotation.set(0.4, a, i * 0.7);
        bodyGroup.add(sp);
      }

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 22, 20), mats.belly);
      headGroup.add(head);
      addBunnyEars(leftEar, rightEar, mats.belly, mats.secondary, undefined, 0.52);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.belly, mats.secondary, { armY: 0.62, armX: 0.46 });
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mats.belly);
      pom.position.set(0, 0.34, -0.58);
      tailGroup.add(pom);
      faceOpts = { faceZ: 0.46, lidColor: spec.palette.belly };
      break;
    }

    case 'candy-monster': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.46, 0.56, 0.38, 0.76), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), mats.belly);
      belly.scale.set(1, 0.96, 0.52);
      belly.position.set(0, 0.36, 0.34);
      bodyGroup.add(belly);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 20), mats.primary);
      head.scale.set(1.12, 0.95, 0.96);
      headGroup.add(head);

      // Candy swirl horns
      [-1, 1].forEach((side) => {
        const grp = side === -1 ? leftEar : rightEar;
        grp.position.set(side * 0.28, 0.42, 0.04);
        const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.3, 12), mats.secondary);
        h1.position.set(side * 0.04, 0.14, 0);
        h1.rotation.z = side * -0.25;
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 8, 12), mats.belly);
        stripe.rotation.x = Math.PI / 2;
        stripe.position.set(side * 0.04, 0.14, 0);
        grp.add(h1, stripe);
      });

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.secondary);

      // Giant swirl lollipop in right hand
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 8), mats.belly);
      stick.position.set(0.16, 0.06, 0.22);
      const pop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.075, 22), glossyMat('#ff66b2', 0.14));
      pop.rotation.x = Math.PI / 2;
      pop.position.set(0.16, 0.36, 0.22);
      const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 18), glossyMat('#ffe266', 0.14));
      swirl.position.set(0.16, 0.36, 0.26);
      rightArm.add(stick, pop, swirl);

      faceOpts = { faceZ: 0.48, hasFang: true };
      break;
    }

    case 'chocolate-puppy': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.42, 0.52, 0.32, 0.74), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), mats.belly);
      belly.scale.set(0.95, 1.0, 0.55);
      belly.position.set(0, 0.35, 0.32);
      bodyGroup.add(belly);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 22, 20), mats.primary);
      headGroup.add(head);

      // Piped whipped cream swirl + cherry on top of head
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2 - i * 0.055, 0.068 - i * 0.012, 10, 18), mats.accent);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.44 + i * 0.085;
        headGroup.add(ring);
      }
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), glossyMat(spec.palette.accent2, 0.12));
      cherry.position.set(0, 0.68, 0.02);
      headGroup.add(cherry);

      addFloppyEars(leftEar, rightEar, mats.secondary, mats.innerEar, true);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.belly);
      const chocoTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.18, 6, 8), mats.secondary);
      chocoTail.position.set(0, 0.24, -0.48);
      chocoTail.rotation.x = -0.8;
      tailGroup.add(chocoTail);
      faceOpts = { faceZ: 0.46 };
      break;
    }

    case 'ice-cream-cat': {
      // Crispy waffle cone lower body
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.82, 22), mats.secondary);
      cone.rotation.x = Math.PI;
      cone.position.y = 0.42;
      bodyGroup.add(cone);

      // Vanilla lower scoop
      const scoop1 = new THREE.Mesh(new THREE.SphereGeometry(0.47, 20, 18), mats.belly);
      scoop1.position.y = 0.72;
      bodyGroup.add(scoop1);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const rimScoop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mats.belly);
        rimScoop.position.set(Math.cos(a) * 0.42, 0.74, Math.sin(a) * 0.42);
        bodyGroup.add(rimScoop);
      }

      baseHeadY = 1.16;
      // Strawberry cat scoop head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 20), mats.primary);
      headGroup.add(head);
      const mintDrip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mats.accent2);
      mintDrip.position.set(-0.22, 0.42, 0.14);
      headGroup.add(mintDrip);

      // Glossy red cherry with curved stem
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), glossyMat(spec.palette.accent, 0.1));
      cherry.position.set(0, 0.52, 0.04);
      const stem = new THREE.Mesh(
        createCurvedTail([
          [0, 0.6, 0.04],
          [0.06, 0.76, 0.02],
          [0.14, 0.82, 0],
        ], 0.016),
        plushMat('#548a48')
      );
      headGroup.add(cherry, stem);

      addPointedEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.28, 0.13, 0.34, 0.3);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.belly, mats.primary, { armY: 0.76, armX: 0.44, noFeet: true });
      faceOpts = { faceZ: 0.44 };
      break;
    }

    case 'marshmallow-ghost': {
      // Sculpted floating wavy ghost body
      const ghostBody = new THREE.Mesh(createDressLatheGeo(0.54, 0.42, 0.94), mats.primary);
      ghostBody.position.y = 0.18;
      bodyGroup.add(ghostBody);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const scallop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mats.primary);
        scallop.position.set(Math.cos(a) * 0.44, 0.2, Math.sin(a) * 0.44);
        bodyGroup.add(scallop);
      }

      baseHeadY = 1.06;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 22, 20), mats.primary);
      headGroup.add(head);

      // Jaunty mini lavender hat + golden star
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 18), mats.accent);
      hatBrim.position.set(0.18, 0.46, 0.04);
      hatBrim.rotation.z = -0.32;
      const hatTop = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 14), mats.accent);
      hatTop.position.set(0.24, 0.62, 0.04);
      hatTop.rotation.z = -0.32;
      const hatStar = new THREE.Mesh(createStarGeo(0.08, 0.036, 0.025, 5), mats.accent2);
      hatStar.position.set(0.18, 0.56, 0.18);
      headGroup.add(hatBrim, hatTop, hatStar);

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.innerEar, { armY: 0.74, armX: 0.45, noFeet: true });
      const wispTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.26, -0.44],
          [0, 0.16, -0.68],
          [0.14, 0.28, -0.76],
        ], 0.085),
        mats.secondary
      );
      tailGroup.add(wispTail);
      faceOpts = { faceZ: 0.46, noNose: true, lidColor: spec.palette.primary };
      break;
    }

    // =========================================================================
    // COLLECTION E: RARE & LEGENDARY
    // =========================================================================
    case 'diamond-unicorn': {
      const torso = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 1), mats.primary);
      torso.scale.set(0.95, 1.15, 0.92);
      torso.position.y = 0.42;
      bodyGroup.add(torso);

      const prismCollar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 12), mats.emissive);
      prismCollar.rotation.x = Math.PI / 2;
      prismCollar.position.y = 0.72;
      bodyGroup.add(prismCollar);

      const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.49, 1), mats.primary);
      headGroup.add(head);

      // Faceted diamond horn
      const diamondHorn = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.52, 6), mats.emissive);
      diamondHorn.position.set(0, 0.64, 0.18);
      diamondHorn.rotation.x = 0.26;
      headGroup.add(diamondHorn);

      // Crystal mane shards
      for (let i = 0; i < 4; i++) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14 - i * 0.015, 0), i % 2 === 0 ? mats.accent : mats.accent2);
        shard.scale.set(0.75, 1.4, 0.9);
        shard.position.set(0, 0.46 - i * 0.15, -0.26 - i * 0.06);
        headGroup.add(shard);
      }

      addPointedEars(leftEar, rightEar, mats.secondary, mats.innerEar, 0.34, 0.13, 0.36, 0.32);
      addWingsPair(wingsGroup, crystalMat('#a6f7ff', '#8cf7ff', 0.8), 'angel', 0.56, 0.44, 0.58, -0.34);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.accent);
      const dTail = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.emissive);
      dTail.scale.set(0.7, 1.6, 0.8);
      dTail.position.set(0, 0.36, -0.56);
      dTail.rotation.x = -0.45;
      tailGroup.add(dTail);
      faceOpts = { faceZ: 0.47, hasStarEyes: true };
      break;
    }

    case 'galaxy-whale': {
      // Sculpted rounded cosmic whale hull
      baseHeadY = 0.72;
      const whaleBody = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 22), mats.primary);
      whaleBody.scale.set(1.06, 0.94, 1.28);
      whaleBody.position.set(0, 0.56, -0.04);
      bodyGroup.add(whaleBody);

      const whaleBelly = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 16), mats.belly);
      whaleBelly.scale.set(0.95, 0.54, 1.15);
      whaleBelly.position.set(0, 0.32, 0.08);
      bodyGroup.add(whaleBelly);

      // Tilted glowing Saturn ring around the whale
      const saturnRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.84, 0.036, 10, 36),
        glowMat('#70f2ff', 0.85, 0.78)
      );
      saturnRing.rotation.set(Math.PI / 2 - 0.32, 0.18, 0.2);
      saturnRing.position.set(0, 0.58, 0);
      bodyGroup.add(saturnRing);

      // Invisible head anchor positioned at whale face so expressions & tilts work seamlessly
      const browCap = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), mats.primary);
      browCap.scale.set(1.05, 0.84, 0.9);
      headGroup.add(browCap);

      // Water-star fountain spout on top
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.025, 0.34, 10), mats.emissive);
      spout.position.set(0, 0.52, -0.05);
      headGroup.add(spout);
      [-0.16, 0, 0.16].forEach((x, idx) => {
        const starDrop = new THREE.Mesh(createStarGeo(0.095, 0.044, 0.03, 5), idx === 1 ? mats.accent2 : mats.emissive);
        starDrop.position.set(x, 0.72 + (idx === 1 ? 0.08 : 0), -0.05);
        headGroup.add(starDrop);
      });

      // Wide cosmic fluke tail
      const tailStem = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 14), mats.primary);
      tailStem.rotation.x = -Math.PI / 2;
      tailStem.position.set(0, 0.44, -0.78);
      const flukeL = new THREE.Mesh(createWingGeo(0.4, 0.24, 'butterfly'), mats.secondary);
      flukeL.position.set(0, 0.46, -0.96);
      flukeL.rotation.set(Math.PI / 2, 0, 0.25);
      const flukeR = flukeL.clone();
      flukeR.scale.x = -1;
      flukeR.rotation.z = -0.25;
      tailGroup.add(tailStem, flukeL, flukeR);

      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.secondary, mats.accent, {
        armX: 0.58,
        armY: 0.46,
        flipper: true,
        noFeet: true,
      });
      faceOpts = { faceZ: 0.45, eyeSpread: 0.24, eyeY: 0.02, cheekY: -0.08, mouthY: -0.14, noNose: true, hasStarEyes: true };
      break;
    }

    case 'royal-golden-bear': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.48, 0.58, 0.36, 0.8), mats.primary);
      bodyGroup.add(torso);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), mats.belly);
      belly.scale.set(0.95, 1.0, 0.52);
      belly.position.set(0, 0.38, 0.36);
      bodyGroup.add(belly);

      // Crimson royal velvet cape + white ermine collar
      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.66, 0.66, 20, 1, true, Math.PI * 0.22, Math.PI * 1.56),
        plushMat('#c41e3a', 0.82)
      );
      cape.position.set(0, 0.46, -0.04);
      const ermine = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.08, 10, 22), mats.belly);
      ermine.rotation.x = Math.PI / 2;
      ermine.position.y = 0.76;
      bodyGroup.add(cape, ermine);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 20), mats.primary);
      headGroup.add(head);
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), mats.belly);
      muzzle.scale.set(1.2, 0.86, 0.72);
      muzzle.position.set(0, -0.09, 0.45);
      headGroup.add(muzzle);

      // Ruby-studded royal crown
      const crown = createCrown(0.26, 0.26, metalMat('#ffe169', 0.16, 0.92), glossyMat('#ff2a55', 0.12));
      crown.position.set(0, 0.46, 0.02);
      headGroup.add(crown);

      addRoundEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.175, 0.36, 0.4);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.secondary);

      // Golden royal scepter in right hand
      const scepter = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.62, 10), metalMat('#ffe169', 0.18, 0.92));
      scepter.position.set(0.16, 0.08, 0.24);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glossyMat('#ff2a55', 0.12));
      orb.position.set(0.16, 0.42, 0.24);
      rightArm.add(scepter, orb);

      faceOpts = { faceZ: 0.48 };
      break;
    }

    case 'crystal-dragon': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.46, 0.56, 0.34, 0.82), mats.primary);
      bodyGroup.add(torso);
      // Glowing crystal chest orb
      const chestOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.emissive);
      chestOrb.position.set(0, 0.48, 0.46);
      bodyGroup.add(chestOrb);

      const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.51, 1), mats.primary);
      head.scale.set(1.04, 0.96, 1.06);
      headGroup.add(head);

      // Twin crystal antlers / horns
      [-1, 1].forEach((side) => {
        const grp = side === -1 ? leftEar : rightEar;
        grp.position.set(side * 0.24, 0.42, 0);
        const h = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mats.accent);
        h.scale.set(0.6, 2.2, 0.6);
        h.position.set(side * 0.08, 0.22, 0);
        h.rotation.z = side * -0.35;
        grp.add(h);
      });

      // Crystal crown ridge
      const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mats.emissive);
      crownGem.scale.set(0.75, 1.5, 0.75);
      crownGem.position.set(0, 0.58, 0.14);
      headGroup.add(crownGem);

      addWingsPair(wingsGroup, crystalMat('#75fff0', '#45f5d4', 0.82), 'dragon', 0.62, 0.48, 0.6, -0.36);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.accent);

      const cTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.2, -0.44],
          [0.2, 0.3, -0.78],
          [0.44, 0.62, -0.76],
        ], 0.095),
        mats.secondary
      );
      const tailCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.emissive);
      tailCrystal.position.set(0.46, 0.72, -0.74);
      tailGroup.add(cTail, tailCrystal);
      faceOpts = { faceZ: 0.49, hasStarEyes: true, hasFang: true };
      break;
    }

    case 'rainbow-phoenix': {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.44, 0.56, 0.34, 0.82), mats.primary);
      bodyGroup.add(torso);
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 14), mats.belly);
      chest.scale.set(0.95, 1.08, 0.58);
      chest.position.set(0, 0.4, 0.32);
      bodyGroup.add(chest);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 22, 20), mats.primary);
      headGroup.add(head);

      // 5-spectrum radiant crest
      const spectrum = ['#ff4d7d', '#ff9f43', '#ffe45e', '#4ef0c8', '#68b5ff'];
      spectrum.forEach((hex, idx) => {
        const offset = idx - 2;
        const plume = new THREE.Mesh(
          new THREE.ConeGeometry(0.085, 0.44 - Math.abs(offset) * 0.06, 8),
          glowMat(hex, 0.78)
        );
        plume.position.set(offset * 0.1, 0.54 - Math.abs(offset) * 0.04, 0.04);
        plume.rotation.z = -offset * 0.24;
        headGroup.add(plume);
      });

      // Layered 3-tier rainbow wings
      addWingsPair(wingsGroup, glowMat('#ff6ec7', 0.65), 'phoenix', 0.68, 0.52, 0.6, -0.3);
      addWingsPair(wingsGroup, glowMat('#ffe45e', 0.72), 'phoenix', 0.52, 0.4, 0.54, -0.34);
      addWingsPair(wingsGroup, glowMat('#52f7ff', 0.78), 'phoenix', 0.36, 0.28, 0.48, -0.38);

      addPointedEars(leftEar, rightEar, mats.accent, mats.accent2, 0.24, 0.09, 0.22, 0.44);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.accent2, { flipper: true });

      // Comet rainbow tail ribbons
      spectrum.forEach((hex, idx) => {
        const offset = idx - 2;
        const ribbon = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.62, 8), glowMat(hex, 0.72));
        ribbon.position.set(offset * 0.14, 0.38, -0.62);
        ribbon.rotation.x = -1.15;
        ribbon.rotation.z = -offset * 0.25;
        tailGroup.add(ribbon);
      });
      faceOpts = { faceZ: 0.47, hasBeak: true, hasStarEyes: true };
      break;
    }

    case 'eternal-star-rabbit': {
      const dress = new THREE.Mesh(createDressLatheGeo(0.56, 0.32, 0.8), mats.primary);
      bodyGroup.add(dress);
      // Celestial ribbon sash
      const ribbon = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.04, 10, 32),
        glowMat('#ffe066', 0.82, 0.88)
      );
      ribbon.rotation.set(Math.PI / 2 - 0.35, 0.2, 0);
      ribbon.position.y = 0.58;
      bodyGroup.add(ribbon);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 20), mats.primary);
      headGroup.add(head);

      // Moon-star diadem
      const moon = new THREE.Mesh(createCrescentGeo(0.2, 0.145, 0.05), mats.emissive);
      moon.position.set(0, 0.62, 0.12);
      moon.rotation.z = Math.PI * 0.5;
      headGroup.add(moon);
      const starGem = new THREE.Mesh(createStarGeo(0.11, 0.048, 0.035, 5), glowMat('#85e6ff', 0.95));
      starGem.position.set(0, 0.56, 0.2);
      headGroup.add(starGem);

      addBunnyEars(leftEar, rightEar, mats.primary, mats.innerEar, mats.emissive, 0.64);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.innerEar);
      const starPom = new THREE.Mesh(createStarGeo(0.2, 0.1, 0.09, 5), mats.emissive);
      starPom.position.set(0, 0.28, -0.52);
      tailGroup.add(starPom);
      faceOpts = { faceZ: 0.47, hasStarEyes: true };
      break;
    }

    case 'legendary-cosmic-cat':
    default: {
      const torso = new THREE.Mesh(createBodyLatheGeo(0.44, 0.54, 0.32, 0.8), mats.primary);
      bodyGroup.add(torso);
      const nebulaBelly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 14), mats.secondary);
      nebulaBelly.scale.set(0.95, 1.04, 0.54);
      nebulaBelly.position.set(0, 0.38, 0.32);
      bodyGroup.add(nebulaBelly);

      // Golden star bell collar
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.048, 10, 24), metalMat('#ffd95e', 0.2, 0.88));
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.72;
      const starBell = new THREE.Mesh(createStarGeo(0.13, 0.06, 0.045, 5), glowMat('#70f7ff', 0.95));
      starBell.position.set(0, 0.64, 0.38);
      bodyGroup.add(collar, starBell);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.51, 22, 20), mats.primary);
      head.scale.set(1.08, 0.95, 0.96);
      headGroup.add(head);

      // Galaxy halo behind head
      const galHalo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 10, 32), glowMat('#70f7ff', 0.95));
      galHalo.position.set(0, 0.14, -0.26);
      galHalo.rotation.x = 0.25;
      headGroup.add(galHalo);

      const thirdStar = new THREE.Mesh(createStarGeo(0.095, 0.042, 0.028, 4), glowMat('#ffd95e', 1.0));
      thirdStar.position.set(0, 0.26, 0.47);
      headGroup.add(thirdStar);

      addPointedEars(leftEar, rightEar, mats.primary, mats.innerEar, 0.4, 0.16, 0.36, 0.34);
      addStandardLimbs(bodyGroup, leftArm, rightArm, mats.primary, mats.belly);

      // Shooting-star comet tail
      const cometTail = new THREE.Mesh(
        createCurvedTail([
          [0, 0.22, -0.4],
          [0.2, 0.38, -0.7],
          [0.36, 0.74, -0.66],
          [0.22, 0.96, -0.54],
        ], 0.072),
        mats.secondary
      );
      const cometHead = new THREE.Mesh(createStarGeo(0.15, 0.068, 0.04, 5), glowMat('#ffd95e', 1.05));
      cometHead.position.set(0.22, 1.02, -0.54);
      tailGroup.add(cometTail, cometHead);
      faceOpts = { faceZ: 0.47, hasStarEyes: true };
      break;
    }
  }

  headGroup.position.y = baseHeadY;
  const face = buildExpressiveFace(spec, headGroup, faceOpts);
  buildRarityAura(spec, auraGroup, orbitParticles);
  addCastShadow(bodyGroup);

  const rig: DollRig = {
    root,
    bodyGroup,
    headGroup,
    eyesGroup: face.eyesGroup,
    leftEye: face.leftEye,
    rightEye: face.rightEye,
    leftEyelid: face.leftEyelid,
    rightEyelid: face.rightEyelid,
    happyEyeL: face.happyEyeL,
    happyEyeR: face.happyEyeR,
    mouthNormal: face.mouthNormal,
    mouthHappy: face.mouthHappy,
    mouthSurprised: face.mouthSurprised,
    leftCheek: face.leftCheek,
    rightCheek: face.rightCheek,
    leftEar,
    rightEar,
    leftArm,
    rightArm,
    tailGroup,
    wingsGroup,
    auraGroup,
    orbitParticles,
    baseHeadY,
    baseBodyY: 0,
    leftArmBaseRotZ: leftArm.rotation.z,
    rightArmBaseRotZ: rightArm.rotation.z,
    leftEarBaseRotZ: leftEar.rotation.z,
    rightEarBaseRotZ: rightEar.rotation.z,
    state: 'idle',
    stateTimer: 0,
    stateDuration: 0,
    blinkTimer: 1.6 + Math.random() * 2.8,
    blinkProgress: 0,
    phase: Math.random() * Math.PI * 2,
    spec,
  };

  root.userData.dollRig = rig;
  return root;
}

export function getDollRig(obj: THREE.Object3D | null): DollRig | null {
  if (!obj) return null;
  const rig = obj.userData?.dollRig as DollRig | undefined;
  return rig || null;
}

export function setDollRigState(
  rig: DollRig | null,
  state: DollAnimState,
  duration = 0
): void {
  if (!rig) return;
  rig.state = state;
  rig.stateTimer = 0;
  rig.stateDuration = duration;
}

/**
 * Updates all 5 doll animations smoothly (Idle, Happy, Shy, Surprise, Grab) + Mythical/Legendary auras.
 */
export function updateDollRig(rig: DollRig | null, dt: number, elapsed: number): void {
  if (!rig) return;
  const clampedDt = Math.min(0.06, Math.max(0.001, dt));

  if (rig.mixer) {
    rig.mixer.update(clampedDt);
  }

  rig.stateTimer += clampedDt;
  if (rig.state !== 'idle' && rig.stateDuration > 0 && rig.stateTimer >= rig.stateDuration) {
    rig.state = 'idle';
    rig.stateTimer = 0;
    rig.stateDuration = 0;
  }

  const t = elapsed + rig.phase;
  const st = rig.stateTimer;
  const state = rig.state;

  // Targets for smooth damped motion
  let bodyY = rig.baseBodyY;
  let bodyScaleX = 1;
  let bodyScaleY = 1;
  let bodyRotZ = Math.sin(t * 1.9) * 0.028;

  let headY = rig.baseHeadY;
  let headRotX = Math.sin(t * 1.6) * 0.035;
  let headRotY = Math.sin(t * 1.15) * 0.065;
  let headRotZ = Math.cos(t * 1.45) * 0.04;

  let lArmZ = rig.leftArmBaseRotZ + Math.sin(t * 2.2) * 0.06;
  let rArmZ = rig.rightArmBaseRotZ - Math.sin(t * 2.2) * 0.06;
  let lArmX = 0;
  let rArmX = 0;

  let lEarZ = rig.leftEarBaseRotZ + Math.sin(t * 2.8) * 0.05;
  let rEarZ = rig.rightEarBaseRotZ - Math.sin(t * 2.8) * 0.05;

  let tailRotY = Math.sin(t * 3.1) * 0.16;
  let wingFlap = Math.sin(t * 3.8) * 0.14;

  let eyeScale = 1;
  let showHappyEyes = false;
  let showNormalMouth = true;
  let showHappyMouth = false;
  let showSurprisedMouth = false;
  let cheekGlow = 0.14;
  let cheekScale = 1;

  if (state === 'idle') {
    const breath = Math.sin(t * 2.4) * 0.022;
    bodyScaleY = 1 + breath;
    bodyScaleX = 1 - breath * 0.5;
    if (rig.spec.archetype === 'marshmallow-ghost' || rig.spec.archetype === 'galaxy-whale') {
      bodyY += Math.sin(t * 2.6) * 0.07;
    }
  } else if (state === 'happy') {
    const hop = Math.abs(Math.sin(st * 8.2));
    bodyY = rig.baseBodyY + hop * 0.22;
    bodyScaleY = 1 + (hop - 0.35) * 0.11;
    bodyScaleX = 1 - (hop - 0.35) * 0.06;
    bodyRotZ = Math.sin(st * 7.5) * 0.1;
    headRotZ = Math.sin(st * 8.2) * 0.14;
    headRotX = -0.06;
    lArmZ = 0.95 + Math.sin(st * 13) * 0.32;
    rArmZ = -0.95 - Math.sin(st * 13) * 0.32;
    lEarZ = 0.18 + Math.sin(st * 10) * 0.12;
    rEarZ = -0.18 - Math.sin(st * 10) * 0.12;
    tailRotY = Math.sin(st * 14) * 0.42;
    wingFlap = Math.sin(st * 16) * 0.45;
    showHappyEyes = true;
    showNormalMouth = false;
    showHappyMouth = true;
    cheekGlow = 0.45;
    cheekScale = 1.18;
  } else if (state === 'shy') {
    const sway = Math.sin(st * 3.8);
    bodyScaleY = 0.96 + Math.sin(st * 4.2) * 0.02;
    bodyScaleX = 1.03;
    headRotY = 0.32 + sway * 0.08;
    headRotZ = 0.18 + sway * 0.05;
    headRotX = 0.12;
    lArmZ = -0.35;
    rArmZ = 0.35;
    lArmX = -0.58;
    rArmX = -0.58;
    lEarZ = -0.26;
    rEarZ = 0.26;
    tailRotY = Math.sin(st * 5) * 0.12;
    wingFlap = -0.18;
    cheekGlow = 0.95;
    cheekScale = 1.38;
  } else if (state === 'surprise') {
    const pop = Math.exp(-st * 3.2) * Math.sin(st * 14);
    bodyY = rig.baseBodyY + Math.max(0, Math.sin(Math.min(Math.PI, st * 7.5))) * 0.26;
    bodyScaleY = 1.08 + pop * 0.12;
    bodyScaleX = 0.94 - pop * 0.06;
    headY = rig.baseHeadY + 0.05;
    headRotX = -0.12;
    headRotZ = Math.sin(st * 24) * 0.06;
    lArmZ = 1.28;
    rArmZ = -1.28;
    lEarZ = 0.28;
    rEarZ = -0.28;
    wingFlap = 0.52;
    eyeScale = 1.28;
    showNormalMouth = false;
    showSurprisedMouth = true;
    cheekGlow = 0.32;
  } else if (state === 'grab') {
    // Playful dangling wiggle when grabbed/touched by claw
    bodyRotZ = Math.sin(st * 15) * 0.12;
    bodyScaleY = 1.05;
    bodyScaleX = 0.95;
    headRotZ = Math.sin(st * 13 + 0.6) * 0.18;
    headRotY = Math.cos(st * 9) * 0.18;
    lArmZ = 1.15 + Math.sin(st * 18) * 0.38;
    rArmZ = -1.15 + Math.cos(st * 18) * 0.38;
    lEarZ = Math.sin(st * 16) * 0.26;
    rEarZ = -Math.sin(st * 16) * 0.26;
    tailRotY = Math.sin(st * 20) * 0.48;
    wingFlap = Math.sin(st * 22) * 0.52;
    eyeScale = 1.16;
    showNormalMouth = false;
    showSurprisedMouth = true;
    cheekGlow = 0.42;
  }

  // Smooth interpolation
  const k = 12;
  rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, bodyY, k, clampedDt);
  rig.bodyGroup.scale.x = THREE.MathUtils.damp(rig.bodyGroup.scale.x, bodyScaleX, k, clampedDt);
  rig.bodyGroup.scale.y = THREE.MathUtils.damp(rig.bodyGroup.scale.y, bodyScaleY, k, clampedDt);
  rig.bodyGroup.scale.z = THREE.MathUtils.damp(rig.bodyGroup.scale.z, bodyScaleX, k, clampedDt);
  rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, bodyRotZ, k, clampedDt);

  rig.headGroup.position.y = THREE.MathUtils.damp(rig.headGroup.position.y, headY, k, clampedDt);
  rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headRotX, k, clampedDt);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headRotY, k, clampedDt);
  rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, headRotZ, k, clampedDt);

  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, lArmZ, k, clampedDt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, rArmZ, k, clampedDt);
  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, lArmX, k, clampedDt);
  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, rArmX, k, clampedDt);

  rig.leftEar.rotation.z = THREE.MathUtils.damp(rig.leftEar.rotation.z, lEarZ, k, clampedDt);
  rig.rightEar.rotation.z = THREE.MathUtils.damp(rig.rightEar.rotation.z, rEarZ, k, clampedDt);

  rig.tailGroup.rotation.y = THREE.MathUtils.damp(rig.tailGroup.rotation.y, tailRotY, k, clampedDt);

  // Wing flapping
  for (let i = 0; i < rig.wingsGroup.children.length; i++) {
    const pivot = rig.wingsGroup.children[i];
    const side = (pivot.userData.wingSide as number) || 1;
    pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, side * wingFlap, k, clampedDt);
  }

  // Eye blinking (during idle & shy)
  rig.blinkTimer -= clampedDt;
  if (rig.blinkTimer <= 0 && !showHappyEyes && state !== 'surprise') {
    rig.blinkProgress += clampedDt * 9.5;
    if (rig.blinkProgress >= Math.PI) {
      rig.blinkProgress = 0;
      rig.blinkTimer = 2.2 + Math.random() * 3.4;
    }
  } else {
    rig.blinkProgress = 0;
  }
  const blinkAmt = Math.sin(rig.blinkProgress);

  rig.happyEyeL.visible = showHappyEyes;
  rig.happyEyeR.visible = showHappyEyes;
  rig.leftEye.visible = !showHappyEyes;
  rig.rightEye.visible = !showHappyEyes;

  const targetEyeY = showHappyEyes ? 0.01 : Math.max(0.08, eyeScale * (1 - blinkAmt * 0.92));
  rig.leftEye.scale.set(eyeScale, targetEyeY, eyeScale);
  rig.rightEye.scale.set(eyeScale, targetEyeY, eyeScale);

  const showLid = blinkAmt > 0.25 && !showHappyEyes;
  rig.leftEyelid.visible = showLid;
  rig.rightEyelid.visible = showLid;
  if (showLid) {
    rig.leftEyelid.scale.y = blinkAmt * 1.1;
    rig.rightEyelid.scale.y = blinkAmt * 1.1;
  }

  rig.mouthNormal.visible = showNormalMouth;
  rig.mouthHappy.visible = showHappyMouth;
  rig.mouthSurprised.visible = showSurprisedMouth;

  // Blush glow
  rig.leftCheek.material.emissiveIntensity = THREE.MathUtils.damp(
    rig.leftCheek.material.emissiveIntensity,
    cheekGlow,
    10,
    clampedDt
  );
  rig.rightCheek.material.emissiveIntensity = rig.leftCheek.material.emissiveIntensity;
  rig.leftCheek.scale.set(1.25 * cheekScale, 0.72 * cheekScale, 0.42);
  rig.rightCheek.scale.set(1.25 * cheekScale, 0.72 * cheekScale, 0.42);

  // Rarity auras & orbiting star particles
  if (rig.auraGroup.children.length > 0) {
    for (let i = 0; i < rig.auraGroup.children.length; i++) {
      const child = rig.auraGroup.children[i];
      const speed = child.userData.spinSpeed as number | undefined;
      if (speed) {
        child.rotation.z += clampedDt * speed;
      }
    }
    for (let i = 0; i < rig.orbitParticles.length; i++) {
      const p = rig.orbitParticles[i];
      const baseAngle = (p.userData.orbitAngle as number) || 0;
      const rad = (p.userData.orbitRadius as number) || 0.76;
      const baseY = (p.userData.orbitY as number) || 0.7;
      const spd = (p.userData.orbitSpeed as number) || 1.0;
      const a = baseAngle + elapsed * spd;
      p.position.set(
        Math.cos(a) * rad,
        baseY + Math.sin(elapsed * 2.6 + i) * 0.08,
        Math.sin(a) * rad
      );
      p.rotation.y += clampedDt * 2.4;
      p.rotation.z += clampedDt * 1.6;
    }
  }
}

/**
 * Future-ready GLB loader hook: loads an optional external .glb doll with AnimationMixer
 * and gracefully falls back to the sculpted procedural 3D character if unavailable.
 */
export async function loadOptionalGlbDoll(url: string, fallbackSpec: DollSpec): Promise<THREE.Group> {
  const loader = new GLTFLoader();
  try {
    const gltf = await loader.loadAsync(url);
    const root = new THREE.Group();
    root.name = `doll-glb-${fallbackSpec.id}`;
    const model = gltf.scene;
    addCastShadow(model);
    root.add(model);

    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(model);
      const idleClip =
        gltf.animations.find((c) => /idle/i.test(c.name)) || gltf.animations[0];
      mixer.clipAction(idleClip).play();
      root.userData.mixer = mixer;
    }
    return root;
  } catch {
    return createDoll3D(fallbackSpec);
  }
}

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen|ANGLE.*SwiftShader/i.test(renderer);
  } catch {
    return false;
  }
}

export function disposeObject3D(root: THREE.Object3D | null): void {
  if (!root) return;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.emissiveMap) std.emissiveMap.dispose();
        m.dispose();
      });
    }
  });
}
