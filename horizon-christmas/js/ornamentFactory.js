// Multi-Item Composite 3D Ornament Factory — True Ornament-Color Glow + High-Scale Material Caching
// Scales cleanly to 1,000+ ornaments while preserving full handcrafted multi-item charm detail

import * as THREE from 'three';

const textureCache = new Map();
const geometryCache = new Map();
const sharedMats = {};

function getCachedGeo(key, builder) {
  if (!geometryCache.has(key)) geometryCache.set(key, builder());
  return geometryCache.get(key);
}

function getSharedMat(key, builder) {
  if (!sharedMats[key]) sharedMats[key] = builder();
  return sharedMats[key];
}

// ---------- Sculpted Base Geometries ----------

function createFinialDropGeo() {
  const pts = [
    new THREE.Vector2(0.001, -0.32),
    new THREE.Vector2(0.04, -0.22),
    new THREE.Vector2(0.14, -0.1),
    new THREE.Vector2(0.21, 0.02),
    new THREE.Vector2(0.17, 0.14),
    new THREE.Vector2(0.07, 0.23),
    new THREE.Vector2(0.001, 0.25),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

function createStarGeo() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.25 : 0.105;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.035,
  });
  geo.center();
  return geo;
}

function createBellGeo() {
  const pts = [
    new THREE.Vector2(0.01, 0.22),
    new THREE.Vector2(0.08, 0.2),
    new THREE.Vector2(0.11, 0.1),
    new THREE.Vector2(0.14, -0.04),
    new THREE.Vector2(0.22, -0.17),
    new THREE.Vector2(0.24, -0.2),
    new THREE.Vector2(0.19, -0.21),
    new THREE.Vector2(0.14, -0.14),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createCandyCaneGeo() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, -0.26, 0),
    new THREE.Vector3(0.06, 0.09, 0),
    new THREE.Vector3(0.04, 0.20, 0),
    new THREE.Vector3(-0.04, 0.23, 0),
    new THREE.Vector3(-0.11, 0.18, 0),
    new THREE.Vector3(-0.11, 0.10, 0),
  ]);
  const geo = new THREE.TubeGeometry(curve, 20, 0.048, 8, false);
  geo.center();
  return geo;
}

// ---------- Multi-Item 3D Add-On Charm Builders (Cached Geometries & Materials!) ----------

function buildGingerbreadCharm() {
  const g = new THREE.Group();
  const cookieMat = getSharedMat('cookie', () => new THREE.MeshStandardMaterial({ color: 0x9c5a2c, roughness: 0.82 }));
  const icingMat = getSharedMat('icing', () => new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
  const redMat = getSharedMat('c_red', () => new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.4 }));
  const greenMat = getSharedMat('c_green', () => new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45 }));

  const head = new THREE.Mesh(getCachedGeo('gb_head', () => new THREE.SphereGeometry(0.072, 10, 10)), cookieMat);
  head.scale.set(1, 1, 0.55);
  head.position.y = 0.09;
  g.add(head);

  const torso = new THREE.Mesh(getCachedGeo('gb_torso', () => new THREE.CapsuleGeometry(0.056, 0.075, 4, 8)), cookieMat);
  torso.scale.set(1.05, 1, 0.52);
  torso.position.y = -0.02;
  g.add(torso);

  const armGeo = getCachedGeo('gb_arm', () => new THREE.CapsuleGeometry(0.025, 0.075, 3, 6));
  const armL = new THREE.Mesh(armGeo, cookieMat);
  armL.position.set(-0.088, 0.005, 0);
  armL.rotation.z = 1.25;
  const armR = new THREE.Mesh(armGeo, cookieMat);
  armR.position.set(0.088, 0.005, 0);
  armR.rotation.z = -1.25;
  g.add(armL, armR);

  const legGeo = getCachedGeo('gb_leg', () => new THREE.CapsuleGeometry(0.027, 0.078, 3, 6));
  const legL = new THREE.Mesh(legGeo, cookieMat);
  legL.position.set(-0.04, -0.115, 0);
  legL.rotation.z = 0.22;
  const legR = new THREE.Mesh(legGeo, cookieMat);
  legR.position.set(0.04, -0.115, 0);
  legR.rotation.z = -0.22;
  g.add(legL, legR);

  const dotGeo = getCachedGeo('gb_dot', () => new THREE.SphereGeometry(0.011, 6, 6));
  const eyeL = new THREE.Mesh(dotGeo, icingMat);
  eyeL.position.set(-0.023, 0.102, 0.036);
  const eyeR = new THREE.Mesh(dotGeo, icingMat);
  eyeR.position.set(0.023, 0.102, 0.036);
  const btn1 = new THREE.Mesh(dotGeo, redMat);
  btn1.position.set(0, 0.005, 0.034);
  const btn2 = new THREE.Mesh(dotGeo, greenMat);
  btn2.position.set(0, -0.032, 0.034);
  const tie = new THREE.Mesh(getCachedGeo('gb_tie', () => new THREE.BoxGeometry(0.048, 0.018, 0.014)), redMat);
  tie.position.set(0, 0.035, 0.035);
  g.add(eyeL, eyeR, btn1, btn2, tie);

  return g;
}

function buildSnowmanCharm() {
  const g = new THREE.Group();
  const snowMat = getSharedMat('sm_snow', () => new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 }));
  const darkMat = getSharedMat('sm_dark', () => new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
  const redMat = getSharedMat('c_red', () => new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.4 }));
  const orangeMat = getSharedMat('sm_orange', () => new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 }));

  const bot = new THREE.Mesh(getCachedGeo('sm_bot', () => new THREE.SphereGeometry(0.072, 10, 10)), snowMat);
  bot.position.y = -0.06;
  const mid = new THREE.Mesh(getCachedGeo('sm_mid', () => new THREE.SphereGeometry(0.056, 10, 10)), snowMat);
  mid.position.y = 0.025;
  const head = new THREE.Mesh(getCachedGeo('sm_head', () => new THREE.SphereGeometry(0.042, 10, 10)), snowMat);
  head.position.y = 0.095;
  const scarf = new THREE.Mesh(getCachedGeo('sm_scarf', () => new THREE.TorusGeometry(0.043, 0.012, 6, 12)), redMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.062;
  const nose = new THREE.Mesh(getCachedGeo('sm_nose', () => new THREE.ConeGeometry(0.009, 0.036, 6)), orangeMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.095, 0.052);
  const brim = new THREE.Mesh(getCachedGeo('sm_brim', () => new THREE.CylinderGeometry(0.044, 0.044, 0.008, 10)), darkMat);
  brim.position.y = 0.132;
  const crown = new THREE.Mesh(getCachedGeo('sm_crown', () => new THREE.CylinderGeometry(0.028, 0.03, 0.048, 10)), darkMat);
  crown.position.y = 0.158;
  g.add(bot, mid, head, scarf, nose, brim, crown);
  return g;
}

function buildSilkBowCharm(accentColor) {
  const g = new THREE.Group();
  const key = `bow_${accentColor || '#b91c1c'}`;
  const mat = getSharedMat(key, () => new THREE.MeshStandardMaterial({
    color: accentColor || 0xb91c1c,
    roughness: 0.52,
    metalness: 0.14,
  }));

  const knot = new THREE.Mesh(getCachedGeo('bow_knot', () => new THREE.SphereGeometry(0.036, 8, 8)), mat);
  const loopGeo = getCachedGeo('bow_loop', () => new THREE.TorusGeometry(0.068, 0.022, 6, 12));
  const left = new THREE.Mesh(loopGeo, mat);
  left.position.set(-0.068, 0.012, 0);
  left.rotation.y = 0.3;
  left.scale.set(1.25, 0.72, 0.52);
  const right = new THREE.Mesh(loopGeo, mat);
  right.position.set(0.068, 0.012, 0);
  right.rotation.y = -0.3;
  right.scale.set(1.25, 0.72, 0.52);
  const tailGeo = getCachedGeo('bow_tail', () => new THREE.BoxGeometry(0.028, 0.11, 0.008));
  const tailL = new THREE.Mesh(tailGeo, mat);
  tailL.position.set(-0.035, -0.068, 0.008);
  tailL.rotation.z = -0.25;
  const tailR = new THREE.Mesh(tailGeo, mat);
  tailR.position.set(0.035, -0.068, 0.008);
  tailR.rotation.z = 0.25;
  g.add(knot, left, right, tailL, tailR);
  return g;
}

function buildHollyCharm() {
  const g = new THREE.Group();
  const leafMat = getSharedMat('c_green', () => new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45 }));
  const berryMat = getSharedMat('c_red', () => new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.4 }));
  const leafGeo = getCachedGeo('holly_leaf', () => new THREE.ConeGeometry(0.038, 0.13, 4));
  const berryGeo = getCachedGeo('holly_berry', () => new THREE.SphereGeometry(0.02, 8, 8));

  [-0.55, 0.55, 0].forEach((ang, i) => {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.set(1.0, 1.0, 0.24);
    leaf.rotation.z = ang + (i === 2 ? Math.PI : 0);
    leaf.position.set(Math.sin(-ang) * 0.055, i === 2 ? -0.045 : 0.025, 0);
    g.add(leaf);
  });
  [[0, 0.01, 0.018], [-0.022, -0.012, 0.018], [0.022, -0.012, 0.018]].forEach(([x, y, z]) => {
    const b = new THREE.Mesh(berryGeo, berryMat);
    b.position.set(x, y, z);
    g.add(b);
  });
  return g;
}

function buildMiniGiftCharm(accentColor) {
  const g = new THREE.Group();
  const boxMat = getSharedMat(`mg_${accentColor || '#c9973e'}`, () =>
    new THREE.MeshStandardMaterial({ color: accentColor || 0xc9973e, roughness: 0.35, metalness: 0.25 })
  );
  const ribMat = getSharedMat('icing', () => new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
  g.add(
    new THREE.Mesh(getCachedGeo('mg_box', () => new THREE.BoxGeometry(0.125, 0.125, 0.125)), boxMat),
    new THREE.Mesh(getCachedGeo('mg_r1', () => new THREE.BoxGeometry(0.132, 0.132, 0.026)), ribMat),
    new THREE.Mesh(getCachedGeo('mg_r2', () => new THREE.BoxGeometry(0.026, 0.132, 0.132)), ribMat)
  );
  return g;
}

function buildSantaHatCharm() {
  const g = new THREE.Group();
  const whiteMat = getSharedMat('sm_snow', () => new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 }));
  const redMat = getSharedMat('c_red', () => new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.4 }));
  const brim = new THREE.Mesh(getCachedGeo('sh_brim', () => new THREE.TorusGeometry(0.105, 0.032, 8, 16)), whiteMat);
  brim.rotation.x = Math.PI / 2;
  const cone = new THREE.Mesh(getCachedGeo('sh_cone', () => new THREE.ConeGeometry(0.1, 0.21, 12)), redMat);
  cone.position.set(0.022, 0.095, 0);
  cone.rotation.z = -0.24;
  const pom = new THREE.Mesh(getCachedGeo('sh_pom', () => new THREE.SphereGeometry(0.036, 8, 8)), whiteMat);
  pom.position.set(0.065, 0.2, 0);
  g.add(brim, cone, pom);
  return g;
}

function buildGoldStarCharm() {
  const g = new THREE.Group();
  const mat = getSharedMat('gold_star_m', () =>
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.88, emissive: 0xb45309, emissiveIntensity: 0.22 })
  );
  const star = new THREE.Mesh(getCachedGeo('base_star', createStarGeo), mat);
  star.scale.setScalar(0.42);
  const link = new THREE.Mesh(getCachedGeo('gs_link', () => new THREE.CylinderGeometry(0.005, 0.005, 0.1, 6)), mat);
  link.position.y = 0.09;
  g.add(star, link);
  return g;
}

function buildAntlersCharm() {
  const g = new THREE.Group();
  const mat = getSharedMat('antler_m', () => new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.28, metalness: 0.78 }));
  const mGeo = getCachedGeo('ant_m', () => new THREE.CylinderGeometry(0.011, 0.016, 0.19, 6));
  const tGeo = getCachedGeo('ant_t', () => new THREE.CylinderGeometry(0.008, 0.011, 0.095, 6));
  [-1, 1].forEach((side) => {
    const main = new THREE.Mesh(mGeo, mat);
    main.position.set(side * 0.11, 0.07, 0);
    main.rotation.z = -side * 0.42;
    const tine = new THREE.Mesh(tGeo, mat);
    tine.position.set(side * 0.15, 0.11, 0);
    tine.rotation.z = -side * 0.92;
    g.add(main, tine);
  });
  return g;
}

function buildPineconeCharm() {
  const g = new THREE.Group();
  const coneMat = getSharedMat('pc_m', () => new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85, flatShading: true }));
  const snowMat = getSharedMat('sm_snow', () => new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 }));
  const tierGeo = getCachedGeo('pc_tier', () => new THREE.DodecahedronGeometry(0.052, 0));
  for (let r = 0; r < 3; r++) {
    const tier = new THREE.Mesh(tierGeo, coneMat);
    tier.position.y = 0.04 - r * 0.05;
    tier.scale.set(0.92 - r * 0.12, 0.72, 0.92 - r * 0.12);
    g.add(tier);
  }
  const frost = new THREE.Mesh(getCachedGeo('pc_frost', () => new THREE.SphereGeometry(0.04, 6, 6)), snowMat);
  frost.scale.set(1, 0.45, 1);
  frost.position.y = 0.075;
  g.add(frost);
  return g;
}

// ---------- Procedural Luxury Surface Texture ----------

export function getOrnamentTexture(config) {
  const key = [
    config.primaryColor,
    config.accentColor,
    config.pattern,
    (config.initials || '').toUpperCase().slice(0, 2),
    config.material,
  ].join('|');

  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const primary = config.primaryColor || '#A61C2B';
  const accent = config.accentColor || '#C9973E';

  if (config.pattern === 'ombre') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, accent);
    grad.addColorStop(0.55, primary);
    grad.addColorStop(1, '#141923');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  } else {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 256, 256);
  }

  ctx.fillStyle = accent;
  ctx.strokeStyle = accent;

  switch (config.pattern) {
    case 'stripes': {
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(Math.PI / 5);
      for (let x = -260; x < 260; x += 29) ctx.fillRect(x, -260, 9, 520);
      ctx.restore();
      break;
    }
    case 'dots': {
      for (let y = 13; y < 256; y += 27) {
        const off = ((y / 27) % 2) * 13.5;
        for (let x = 10; x < 256; x += 27) {
          ctx.beginPath();
          ctx.arc(x + off, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'swirls': {
      ctx.lineWidth = 3.5;
      for (let row = 42; row < 240; row += 58) {
        ctx.beginPath();
        for (let x = 0; x <= 256; x += 6) {
          const y = row + Math.sin((x / 256) * Math.PI * 6) * 11;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }
    case 'plaid': {
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 256; i += 43) {
        ctx.fillRect(i, 0, 10, 256);
        ctx.fillRect(0, i, 256, 10);
      }
      ctx.globalAlpha = 1;
      break;
    }
    default: {
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 120);
      ctx.lineTo(256, 120);
      ctx.moveTo(0, 136);
      ctx.lineTo(256, 136);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }
  }

  if (config.material === 'frosted') {
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect((i * 43) % 256, (i * 89) % 256, 1.5, 1.5);
    }
  }

  const initials = (config.initials || '').trim().toUpperCase().slice(0, 2);
  if (initials) {
    [64, 192].forEach((cx) => {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.beginPath();
      ctx.arc(cx, 128, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 22px Georgia, serif';
      ctx.fillText(initials, cx, 129);
      ctx.restore();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

// Export base geometries & glow helpers for the 18,000-ornament GPU InstancedMesh pools!
export function getBaseShapeGeometry(shapeId) {
  switch (shapeId) {
    case 'drop':
      return getCachedGeo('base_drop', createFinialDropGeo);
    case 'star':
      return getCachedGeo('base_star', createStarGeo);
    case 'bell':
      return getCachedGeo('base_bell', createBellGeo);
    case 'wreath':
      return getCachedGeo('base_wreath', () => new THREE.TorusGeometry(0.18, 0.068, 10, 20));
    case 'candycane':
      return getCachedGeo('base_candycane', createCandyCaneGeo);
    default:
      return getCachedGeo('base_bauble_inst', () => new THREE.SphereGeometry(0.215, 14, 12));
  }
}

export function getShapeTopperY(shapeId) {
  if (shapeId === 'drop') return 0.25;
  if (shapeId === 'wreath') return 0.24;
  if (shapeId === 'star') return 0.23;
  if (shapeId === 'bell' || shapeId === 'candycane') return 0.22;
  return 0.21;
}

// Pure white radial glow texture tinted dynamically by each ornament's OWN primaryColor!
let sharedGlowTexture = null;
export function getOrnamentGlowTexture() {
  if (sharedGlowTexture) return sharedGlowTexture;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  sharedGlowTexture = new THREE.CanvasTexture(c);
  return sharedGlowTexture;
}

// Brightens very dark ornament colors slightly ONLY for the light halo so obsidian/navy still glow prettily
export function computeTrueGlowColor(hex) {
  const c = new THREE.Color(hex || '#A61C2B');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  // Keep exact hue & vivid saturation, ensure lightness is visible enough to glow cleanly at night
  const glowL = Math.max(0.46, Math.min(0.72, hsl.l + 0.14));
  const glowS = Math.min(1.0, hsl.s * 1.15);
  return new THREE.Color().setHSL(hsl.h, glowS, glowL);
}

function createMaterialForConfig(config, texture, lightingMode) {
  const mat = config.material || 'glass';
  // Glow strictly in the ornament's OWN primary color!
  const ownGlowColor = computeTrueGlowColor(config.primaryColor || '#A61C2B');
  const emissiveIntensity = lightingMode === 'night' ? 0.92 : lightingMode === 'twilight' ? 0.48 : 0.04;

  let m;
  if (mat === 'gold') {
    m = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.22,
      metalness: 0.84,
      emissive: ownGlowColor,
      emissiveIntensity,
    });
  } else if (mat === 'velvet') {
    m = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.84,
      metalness: 0.04,
      emissive: ownGlowColor,
      emissiveIntensity,
    });
  } else if (mat === 'frosted') {
    m = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.42,
      metalness: 0.26,
      emissive: ownGlowColor,
      emissiveIntensity,
    });
  } else {
    // Fast glossy PBR material (avoids expensive mobile clearcoat double-pass!)
    m = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.12,
      metalness: 0.22,
      emissive: ownGlowColor,
      emissiveIntensity,
    });
  }

  m.userData.isOrnamentGlowMat = true;
  return m;
}

// Build Complete Multi-Item Composite 3D Ornament (supports lightweight=true for 500-1000 crowd scaling!)
export function buildOrnamentMesh(config = {}, scale = 1.0, lightingMode = 'twilight', lightweight = false) {
  const group = new THREE.Group();
  const texture = getOrnamentTexture(config);
  const mainMat = createMaterialForConfig(config, texture, lightingMode);
  const goldCapMat = getSharedMat('gold_cap_m', () =>
    new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.22, metalness: 0.88 })
  );

  let bodyMesh;
  let topperY = 0.21;

  switch (config.shape) {
    case 'drop':
      bodyMesh = new THREE.Mesh(getCachedGeo('base_drop', createFinialDropGeo), mainMat);
      topperY = 0.25;
      break;
    case 'star':
      bodyMesh = new THREE.Mesh(getCachedGeo('base_star', createStarGeo), mainMat);
      topperY = 0.23;
      break;
    case 'bell':
      bodyMesh = new THREE.Mesh(getCachedGeo('base_bell', createBellGeo), mainMat);
      if (!lightweight) {
        const clapper = new THREE.Mesh(getCachedGeo('clapper', () => new THREE.SphereGeometry(0.052, 8, 8)), goldCapMat);
        clapper.position.y = -0.18;
        group.add(clapper);
      }
      topperY = 0.22;
      break;
    case 'wreath':
      bodyMesh = new THREE.Mesh(getCachedGeo('base_wreath', () => new THREE.TorusGeometry(0.18, 0.068, 10, 20)), mainMat);
      topperY = 0.24;
      break;
    case 'candycane':
      bodyMesh = new THREE.Mesh(getCachedGeo('base_candycane', createCandyCaneGeo), mainMat);
      topperY = 0.22;
      break;
    default:
      bodyMesh = new THREE.Mesh(
        getCachedGeo(lightweight ? 'base_bauble_lo' : 'base_bauble', () =>
          new THREE.SphereGeometry(0.215, lightweight ? 12 : 22, lightweight ? 10 : 18)
        ),
        mainMat
      );
      topperY = 0.21;
      break;
  }

  if (!lightweight) {
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
  }
  group.add(bodyMesh);

  // Gold crown cap (and wire/loop when not in high-density lightweight mode)
  const cap = new THREE.Mesh(getCachedGeo('crown_cap', () => new THREE.CylinderGeometry(0.048, 0.066, 0.06, 10)), goldCapMat);
  cap.position.y = topperY + 0.015;
  group.add(cap);

  if (!lightweight) {
    const loop = new THREE.Mesh(getCachedGeo('crown_loop', () => new THREE.TorusGeometry(0.042, 0.007, 6, 14)), goldCapMat);
    loop.position.y = topperY + 0.075;
    const wire = new THREE.Mesh(getCachedGeo('hang_wire', () => new THREE.CylinderGeometry(0.004, 0.004, 0.18, 6)), goldCapMat);
    wire.position.y = topperY + 0.17;
    group.add(loop, wire);

    // Full multi-item 3D charms
    const charms = Array.isArray(config.charms) ? config.charms : [];
    charms.forEach((charmId) => {
      switch (charmId) {
        case 'gingerbread': {
          const gb = buildGingerbreadCharm();
          gb.position.set(0.22, -0.05, 0.11);
          gb.rotation.y = -0.35;
          gb.rotation.z = -0.1;
          group.add(gb);
          break;
        }
        case 'snowman': {
          const sm = buildSnowmanCharm();
          sm.position.set(-0.22, -0.04, 0.11);
          sm.rotation.y = 0.35;
          group.add(sm);
          break;
        }
        case 'velvet_bow': {
          const bow = buildSilkBowCharm(config.accentColor);
          bow.position.set(0, topperY + 0.02, 0.06);
          group.add(bow);
          break;
        }
        case 'holly': {
          const holly = buildHollyCharm();
          holly.position.set(-0.12, topperY - 0.03, 0.17);
          holly.rotation.z = 0.25;
          group.add(holly);
          break;
        }
        case 'mini_gift': {
          const gift = buildMiniGiftCharm(config.accentColor);
          gift.position.set(0.14, -0.23, 0.08);
          gift.rotation.set(0.15, 0.45, -0.18);
          group.add(gift);
          break;
        }
        case 'santa_hat': {
          const hat = buildSantaHatCharm();
          hat.position.set(0, topperY - 0.01, 0);
          group.add(hat);
          break;
        }
        case 'gold_star': {
          const star = buildGoldStarCharm();
          star.position.set(0, -0.32, 0.02);
          group.add(star);
          break;
        }
        case 'antlers': {
          const ant = buildAntlersCharm();
          ant.position.set(0, topperY - 0.04, 0);
          group.add(ant);
          break;
        }
        case 'pinecone': {
          const pc = buildPineconeCharm();
          pc.position.set(-0.15, -0.21, 0.09);
          pc.rotation.z = 0.22;
          group.add(pc);
          break;
        }
        default:
          break;
      }
    });
  }

  // Own-Color Luminous Glow Sprite (glows strictly in this ornament's OWN color at Twilight & Night!)
  const ownGlowColor = computeTrueGlowColor(config.primaryColor || '#A61C2B');
  const spriteOpacity = lightingMode === 'night' ? 0.78 : lightingMode === 'twilight' ? 0.40 : 0.0;
  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getOrnamentGlowTexture(),
      color: ownGlowColor,
      transparent: true,
      opacity: spriteOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glowSprite.scale.set(0.98, 0.98, 1);
  glowSprite.visible = spriteOpacity > 0.01;
  glowSprite.userData.isOrnamentGlowSprite = true;
  group.add(glowSprite);

  // Store direct fast-access references so update() NEVER needs expensive .traverse()!
  group.userData.glowMat = mainMat;
  group.userData.glowSprite = glowSprite;

  group.scale.setScalar(scale);
  return group;
}
