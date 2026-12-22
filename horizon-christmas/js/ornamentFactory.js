// 16 Handcrafted Standalone 3D Christmas Ornaments + 100% Backward-Compatible Legacy Charm Support
// Includes true 3D sculpted merged silhouettes for ALL 16 shapes in the GPU InstancedMesh pools!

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

// Pure zero-dependency geometry merger (immune to index/UV attribute mismatches!)
// Used to give EVERY ONE of the 16 ornament types its true recognizable 3D shape in GPU InstancedMesh!
function mergePartGeometries(parts) {
  const converted = [];
  let totalVerts = 0;
  const mat = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const e = new THREE.Euler();

  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    p.set(...(part.pos || [0, 0, 0]));
    e.set(...(part.rot || [0, 0, 0]));
    q.setFromEuler(e);
    s.set(...(part.scale || [1, 1, 1]));
    mat.compose(p, q, s);
    g.applyMatrix4(mat);
    g.computeVertexNormals();
    totalVerts += g.attributes.position.count;
    converted.push(g);
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;

  for (const g of converted) {
    const posArr = g.attributes.position.array;
    const normArr = g.attributes.normal.array;
    positions.set(posArr, offset);
    normals.set(normArr, offset);
    offset += posArr.length;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

// ---------- Core Base Geometries ----------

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

// ---------- Merged Single-Draw-Call 3D Silhouettes for Instanced Pools (All New Shapes!) ----------

function createGingerbreadInstancedGeo() {
  const head = new THREE.SphereGeometry(0.125, 10, 8);
  const torso = new THREE.CapsuleGeometry(0.1, 0.12, 4, 8);
  const arm = new THREE.CapsuleGeometry(0.044, 0.13, 3, 6);
  const leg = new THREE.CapsuleGeometry(0.048, 0.13, 3, 6);
  const merged = mergePartGeometries([
    { geo: head,  pos: [0, 0.14, 0],     scale: [1, 0.96, 0.5] },
    { geo: torso, pos: [0, -0.04, 0],    scale: [1.06, 1, 0.48] },
    { geo: arm,   pos: [-0.16, 0.0, 0],  rot: [0, 0, 1.2] },
    { geo: arm,   pos: [0.16, 0.0, 0],   rot: [0, 0, -1.2] },
    { geo: leg,   pos: [-0.075, -0.2, 0], rot: [0, 0, 0.2] },
    { geo: leg,   pos: [0.075, -0.2, 0],  rot: [0, 0, -0.2] },
  ]);
  head.dispose(); torso.dispose(); arm.dispose(); leg.dispose();
  return merged;
}

function createSnowmanInstancedGeo() {
  const bot = new THREE.SphereGeometry(0.145, 10, 8);
  const mid = new THREE.SphereGeometry(0.11, 10, 8);
  const head = new THREE.SphereGeometry(0.082, 10, 8);
  const brim = new THREE.CylinderGeometry(0.095, 0.095, 0.018, 10);
  const crown = new THREE.CylinderGeometry(0.06, 0.064, 0.095, 10);
  const merged = mergePartGeometries([
    { geo: bot,   pos: [0, -0.14, 0] },
    { geo: mid,   pos: [0, 0.03, 0] },
    { geo: head,  pos: [0, 0.165, 0] },
    { geo: brim,  pos: [0, 0.235, 0] },
    { geo: crown, pos: [0, 0.285, 0] },
  ]);
  bot.dispose(); mid.dispose(); head.dispose(); brim.dispose(); crown.dispose();
  return merged;
}

function createReindeerInstancedGeo() {
  const head = new THREE.SphereGeometry(0.155, 10, 8);
  const snout = new THREE.SphereGeometry(0.088, 8, 8);
  const ear = new THREE.SphereGeometry(0.055, 6, 6);
  const mainA = new THREE.CylinderGeometry(0.014, 0.02, 0.24, 6);
  const tine = new THREE.CylinderGeometry(0.01, 0.014, 0.12, 6);
  const merged = mergePartGeometries([
    { geo: head,  pos: [0, 0, 0],          scale: [0.95, 1.05, 0.92] },
    { geo: snout, pos: [0, -0.055, 0.12],  scale: [1.1, 0.82, 0.9] },
    { geo: ear,   pos: [-0.165, 0.075, 0], rot: [0, 0, -0.35], scale: [1.4, 0.65, 0.45] },
    { geo: ear,   pos: [0.165, 0.075, 0],  rot: [0, 0, 0.35],  scale: [1.4, 0.65, 0.45] },
    { geo: mainA, pos: [-0.11, 0.2, 0],    rot: [0, 0, 0.38] },
    { geo: mainA, pos: [0.11, 0.2, 0],     rot: [0, 0, -0.38] },
    { geo: tine,  pos: [-0.17, 0.24, 0],   rot: [0, 0, 0.95] },
    { geo: tine,  pos: [0.17, 0.24, 0],    rot: [0, 0, -0.95] },
  ]);
  head.dispose(); snout.dispose(); ear.dispose(); mainA.dispose(); tine.dispose();
  return merged;
}

function createMiniSantaInstancedGeo() {
  const body = new THREE.ConeGeometry(0.155, 0.26, 10);
  const head = new THREE.SphereGeometry(0.095, 10, 8);
  const hat = new THREE.ConeGeometry(0.092, 0.19, 10);
  const pom = new THREE.SphereGeometry(0.032, 6, 6);
  const merged = mergePartGeometries([
    { geo: body, pos: [0, -0.12, 0] },
    { geo: head, pos: [0, 0.075, 0] },
    { geo: hat,  pos: [0.02, 0.22, 0], rot: [0, 0, -0.22] },
    { geo: pom,  pos: [0.062, 0.31, 0] },
  ]);
  body.dispose(); head.dispose(); hat.dispose(); pom.dispose();
  return merged;
}

function createGiftBoxInstancedGeo() {
  const box = new THREE.BoxGeometry(0.32, 0.3, 0.32);
  const lid = new THREE.BoxGeometry(0.35, 0.07, 0.35);
  const bow = new THREE.TorusGeometry(0.065, 0.02, 6, 10);
  const merged = mergePartGeometries([
    { geo: box, pos: [0, 0, 0] },
    { geo: lid, pos: [0, 0.14, 0] },
    { geo: bow, pos: [-0.06, 0.21, 0], rot: [0.25, 0.35, 0.35] },
    { geo: bow, pos: [0.06, 0.21, 0],  rot: [0.25, -0.35, -0.35] },
  ]);
  box.dispose(); lid.dispose(); bow.dispose();
  return merged;
}

function createSnowflakeInstancedGeo() {
  const hub = new THREE.OctahedronGeometry(0.09, 0);
  const spoke = new THREE.BoxGeometry(0.04, 0.48, 0.028);
  const parts = [{ geo: hub, pos: [0, 0, 0] }];
  for (let i = 0; i < 3; i++) {
    parts.push({ geo: spoke, pos: [0, 0, 0], rot: [0, 0, (i * Math.PI) / 3] });
  }
  const merged = mergePartGeometries(parts);
  hub.dispose(); spoke.dispose();
  return merged;
}

function createStockingInstancedGeo() {
  const leg = new THREE.CapsuleGeometry(0.09, 0.19, 4, 8);
  const foot = new THREE.CapsuleGeometry(0.082, 0.14, 4, 8);
  const cuff = new THREE.CylinderGeometry(0.115, 0.108, 0.085, 10);
  const merged = mergePartGeometries([
    { geo: leg,  pos: [-0.03, 0.04, 0],   rot: [0, 0, 0.08] },
    { geo: foot, pos: [0.075, -0.14, 0],  rot: [0, 0, Math.PI / 2 - 0.12] },
    { geo: cuff, pos: [-0.045, 0.19, 0],  rot: [0, 0, 0.08] },
  ]);
  leg.dispose(); foot.dispose(); cuff.dispose();
  return merged;
}

function createAngelInstancedGeo() {
  const gown = new THREE.ConeGeometry(0.16, 0.34, 10);
  const head = new THREE.SphereGeometry(0.075, 8, 8);
  const halo = new THREE.TorusGeometry(0.085, 0.014, 6, 12);
  const wing = new THREE.ConeGeometry(0.09, 0.24, 5);
  const merged = mergePartGeometries([
    { geo: gown, pos: [0, -0.09, 0] },
    { geo: head, pos: [0, 0.14, 0] },
    { geo: halo, pos: [0, 0.245, 0],      rot: [Math.PI / 2, 0, 0] },
    { geo: wing, pos: [-0.12, 0.03, -0.06], rot: [0, -0.35, 0.65],  scale: [1, 1, 0.24] },
    { geo: wing, pos: [0.12, 0.03, -0.06],  rot: [0, 0.35, -0.65],  scale: [1, 1, 0.24] },
  ]);
  gown.dispose(); head.dispose(); halo.dispose(); wing.dispose();
  return merged;
}

function createMiniTreeInstancedGeo() {
  const trunk = new THREE.CylinderGeometry(0.035, 0.045, 0.09, 6);
  const t1 = new THREE.ConeGeometry(0.19, 0.18, 9);
  const t2 = new THREE.ConeGeometry(0.15, 0.17, 9);
  const t3 = new THREE.ConeGeometry(0.105, 0.15, 9);
  const star = new THREE.OctahedronGeometry(0.055, 0);
  const merged = mergePartGeometries([
    { geo: trunk, pos: [0, -0.22, 0] },
    { geo: t1,    pos: [0, -0.1, 0] },
    { geo: t2,    pos: [0, 0.02, 0] },
    { geo: t3,    pos: [0, 0.13, 0] },
    { geo: star,  pos: [0, 0.235, 0] },
  ]);
  trunk.dispose(); t1.dispose(); t2.dispose(); t3.dispose(); star.dispose();
  return merged;
}

function createMittenInstancedGeo() {
  const palm = new THREE.CapsuleGeometry(0.115, 0.15, 5, 10);
  const thumb = new THREE.CapsuleGeometry(0.048, 0.09, 4, 8);
  const cuff = new THREE.CylinderGeometry(0.128, 0.122, 0.085, 10);
  const merged = mergePartGeometries([
    { geo: palm,  pos: [0, -0.03, 0],     scale: [1, 1, 0.58] },
    { geo: thumb, pos: [0.125, -0.02, 0], rot: [0, 0, -0.68], scale: [1, 1, 0.65] },
    { geo: cuff,  pos: [0, 0.17, 0],      scale: [1, 1, 0.64] },
  ]);
  palm.dispose(); thumb.dispose(); cuff.dispose();
  return merged;
}

// ---------- Standalone Character & Sculpted Christmas Ornaments ----------

function buildFullGingerbreadOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const cookieMat = getSharedMat('cookie_main', () =>
    new THREE.MeshStandardMaterial({ color: 0xa56232, roughness: 0.78, emissive: new THREE.Color(0x5c3012), emissiveIntensity: 0.28 })
  );
  const icingMat = getSharedMat('icing', () =>
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, emissive: new THREE.Color(0xfff3d6), emissiveIntensity: 0.2 })
  );
  const darkMat = getSharedMat('sm_dark', () => new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }));

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), cookieMat);
  head.scale.set(1, 0.96, 0.48);
  head.position.y = 0.14;
  g.add(head);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.12, 6, 12), cookieMat);
  torso.scale.set(1.06, 1, 0.46);
  torso.position.y = -0.04;
  g.add(torso);

  const armGeo = new THREE.CapsuleGeometry(0.044, 0.13, 4, 10);
  const armL = new THREE.Mesh(armGeo, cookieMat);
  armL.position.set(-0.16, 0.0, 0);
  armL.rotation.z = 1.2;
  const armR = new THREE.Mesh(armGeo, cookieMat);
  armR.position.set(0.16, 0.0, 0);
  armR.rotation.z = -1.2;
  g.add(armL, armR);

  const legGeo = new THREE.CapsuleGeometry(0.048, 0.13, 4, 10);
  const legL = new THREE.Mesh(legGeo, cookieMat);
  legL.position.set(-0.075, -0.2, 0);
  legL.rotation.z = 0.2;
  const legR = new THREE.Mesh(legGeo, cookieMat);
  legR.position.set(0.075, -0.2, 0);
  legR.rotation.z = -0.2;
  g.add(legL, legR);

  const dotGeo = new THREE.SphereGeometry(0.018, 8, 8);
  const eyeL = new THREE.Mesh(dotGeo, darkMat);
  eyeL.position.set(-0.04, 0.165, 0.056);
  const eyeR = new THREE.Mesh(dotGeo, darkMat);
  eyeR.position.set(0.04, 0.165, 0.056);
  g.add(eyeL, eyeR);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 12, Math.PI), icingMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.12, 0.056);
  g.add(smile);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.036, 0.025), mainMat);
  tie.position.set(0, 0.042, 0.055);
  const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), mainMat);
  btn1.position.set(0, -0.015, 0.055);
  const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), accentMat);
  btn2.position.set(0, -0.08, 0.055);
  g.add(tie, btn1, btn2);

  const cuffGeo = new THREE.TorusGeometry(0.046, 0.01, 6, 12);
  [[-0.2, -0.02, 0.4], [0.2, -0.02, -0.4]].forEach(([x, y, rz]) => {
    const c = new THREE.Mesh(cuffGeo, icingMat);
    c.position.set(x, y, 0);
    c.rotation.y = Math.PI / 2;
    c.rotation.x = rz;
    g.add(c);
  });

  return g;
}

function buildFullSnowmanOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const snowMat = getSharedMat('sm_snow', () =>
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, emissive: new THREE.Color(0xdbeafe), emissiveIntensity: 0.24 })
  );
  const darkMat = getSharedMat('sm_dark', () => new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }));
  const orangeMat = getSharedMat('sm_orange', () => new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 }));

  const bot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), snowMat);
  bot.position.y = -0.14;
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 14), snowMat);
  mid.position.y = 0.03;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 14), snowMat);
  head.position.y = 0.165;
  g.add(bot, mid, head);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 8, 18), mainMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.105;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.13, 0.018), mainMat);
  scarfTail.position.set(0.06, 0.04, 0.08);
  scarfTail.rotation.z = 0.25;
  g.add(scarf, scarfTail);

  const dot = new THREE.SphereGeometry(0.013, 8, 8);
  const eL = new THREE.Mesh(dot, darkMat);
  eL.position.set(-0.028, 0.18, 0.075);
  const eR = new THREE.Mesh(dot, darkMat);
  eR.position.set(0.028, 0.18, 0.075);
  const b1 = new THREE.Mesh(dot, darkMat);
  b1.position.set(0, 0.04, 0.108);
  const b2 = new THREE.Mesh(dot, darkMat);
  b2.position.set(0, -0.02, 0.11);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.07, 8), orangeMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.165, 0.105);
  g.add(eL, eR, b1, b2, nose);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.016, 14), darkMat);
  brim.position.y = 0.235;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.064, 0.095, 14), darkMat);
  crown.position.y = 0.285;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.024, 14), accentMat);
  band.position.y = 0.255;
  g.add(brim, crown, band);

  return g;
}

function buildFullReindeerOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const furBrown = getSharedMat('deer_fur', () =>
    new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.78, emissive: new THREE.Color(0x4a2c14), emissiveIntensity: 0.25 })
  );
  const snoutTan = getSharedMat('deer_tan', () =>
    new THREE.MeshStandardMaterial({ color: 0xd9b38c, roughness: 0.75, emissive: new THREE.Color(0x6b4f35), emissiveIntensity: 0.18 })
  );
  const antlerGold = getSharedMat('antler_m', () =>
    new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.28, metalness: 0.78, emissive: new THREE.Color(0x8a6420), emissiveIntensity: 0.22 })
  );
  const darkMat = getSharedMat('sm_dark', () => new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }));

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 16), furBrown);
  head.scale.set(0.95, 1.05, 0.92);
  g.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), snoutTan);
  snout.scale.set(1.1, 0.82, 0.9);
  snout.position.set(0, -0.055, 0.12);
  g.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), mainMat);
  nose.position.set(0, -0.032, 0.2);
  g.add(nose);

  const eyeGeo = new THREE.SphereGeometry(0.02, 8, 8);
  [-0.06, 0.06].forEach((ex) => {
    const e = new THREE.Mesh(eyeGeo, darkMat);
    e.position.set(ex, 0.042, 0.132);
    g.add(e);
  });

  const earGeo = new THREE.SphereGeometry(0.055, 10, 8);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, furBrown);
    ear.scale.set(1.4, 0.65, 0.45);
    ear.position.set(side * 0.165, 0.075, -0.01);
    ear.rotation.z = side * 0.35;
    g.add(ear);

    const mainA = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.24, 8), antlerGold);
    mainA.position.set(side * 0.11, 0.2, 0);
    mainA.rotation.z = -side * 0.38;
    const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.12, 8), antlerGold);
    tine1.position.set(side * 0.17, 0.24, 0);
    tine1.rotation.z = -side * 0.95;
    const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.1, 8), antlerGold);
    tine2.position.set(side * 0.12, 0.28, 0);
    tine2.rotation.z = side * 0.18;
    g.add(mainA, tine1, tine2);
  });

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.024, 8, 18), mainMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = -0.155;
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), accentMat);
  bell.position.set(0, -0.18, 0.115);
  g.add(collar, bell);

  return g;
}

function buildFullMiniSantaOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const furWhite = getSharedMat('sm_snow', () =>
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, emissive: new THREE.Color(0xdbeafe), emissiveIntensity: 0.24 })
  );
  const skinMat = getSharedMat('santa_skin', () =>
    new THREE.MeshStandardMaterial({ color: 0xf2c2a2, roughness: 0.62, emissive: new THREE.Color(0x7c543e), emissiveIntensity: 0.18 })
  );
  const darkMat = getSharedMat('sm_dark', () => new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }));

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.26, 16), mainMat);
  body.position.y = -0.12;
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 18), furWhite);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = -0.24;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 18), darkMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.12;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.03), accentMat);
  buckle.position.set(0, -0.12, 0.12);
  g.add(body, hem, belt, buckle);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), skinMat);
  head.position.y = 0.075;
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.14, 12), furWhite);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.005, 0.052);
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), darkMat);
  eL.position.set(-0.032, 0.095, 0.085);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), darkMat);
  eR.position.set(0.032, 0.095, 0.085);
  g.add(head, beard, eL, eR);

  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.024, 8, 18), furWhite);
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 0.14;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.19, 14), mainMat);
  hat.position.set(0.02, 0.22, 0);
  hat.rotation.z = -0.22;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), furWhite);
  pom.position.set(0.062, 0.31, 0);
  g.add(brim, hat, pom);

  return g;
}

function buildFullGiftBoxOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.32), mainMat);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.07, 0.35), mainMat);
  lid.position.y = 0.14;
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.055), accentMat);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.36), accentMat);

  const bowGeo = new THREE.TorusGeometry(0.068, 0.02, 8, 14);
  const bL = new THREE.Mesh(bowGeo, accentMat);
  bL.position.set(-0.06, 0.21, 0);
  bL.rotation.set(0.25, 0.35, 0.35);
  const bR = new THREE.Mesh(bowGeo, accentMat);
  bR.position.set(0.06, 0.21, 0);
  bR.rotation.set(0.25, -0.35, -0.35);

  g.add(box, lid, r1, r2, bL, bR);
  return g;
}

function buildFullSnowflakeOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 1), accentMat);
  g.add(hub);

  const spokeGeo = new THREE.BoxGeometry(0.036, 0.48, 0.026);
  const branchGeo = new THREE.BoxGeometry(0.024, 0.12, 0.022);
  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 3;
    const spoke = new THREE.Mesh(spokeGeo, mainMat);
    arm.add(spoke);

    const b1 = new THREE.Mesh(branchGeo, mainMat);
    b1.position.set(0.04, 0.15, 0);
    b1.rotation.z = -0.65;
    const b2 = new THREE.Mesh(branchGeo, mainMat);
    b2.position.set(-0.04, 0.15, 0);
    b2.rotation.z = 0.65;
    arm.add(b1, b2);
    g.add(arm);
  }
  return g;
}

function buildFullStockingOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const furWhite = getSharedMat('sm_snow', () =>
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, emissive: new THREE.Color(0xdbeafe), emissiveIntensity: 0.24 })
  );

  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.19, 6, 12), mainMat);
  leg.position.set(-0.03, 0.04, 0);
  leg.rotation.z = 0.08;
  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.14, 6, 12), mainMat);
  foot.position.set(0.075, -0.14, 0);
  foot.rotation.z = Math.PI / 2 - 0.12;
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.084, 12, 10), accentMat);
  toe.position.set(0.15, -0.15, 0);
  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), accentMat);
  heel.position.set(-0.04, -0.125, 0);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.108, 0.085, 16), furWhite);
  cuff.position.set(-0.045, 0.19, 0);
  cuff.rotation.z = 0.08;

  g.add(leg, foot, toe, heel, cuff);
  return g;
}

function buildFullAngelOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const skinMat = getSharedMat('santa_skin', () =>
    new THREE.MeshStandardMaterial({ color: 0xf2c2a2, roughness: 0.62, emissive: new THREE.Color(0x7c543e), emissiveIntensity: 0.18 })
  );
  const wingMat = getSharedMat('sm_snow', () =>
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, emissive: new THREE.Color(0xdbeafe), emissiveIntensity: 0.24 })
  );

  const gown = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 18), mainMat);
  gown.position.y = -0.09;
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 16), accentMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.04;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), skinMat);
  head.position.y = 0.14;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 20), accentMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.245;

  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 6), wingMat);
    wing.scale.set(1.0, 1.0, 0.22);
    wing.position.set(side * 0.12, 0.03, -0.06);
    wing.rotation.z = -side * 0.65;
    wing.rotation.y = side * 0.35;
    g.add(wing);
  });

  g.add(gown, sash, head, halo);
  return g;
}

function buildFullMiniTreeOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const trunkMat = getSharedMat('pc_m', () => new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 }));

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.09, 8), trunkMat);
  trunk.position.y = -0.22;
  const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.18, 12), mainMat);
  t1.position.y = -0.1;
  const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.17, 12), mainMat);
  t2.position.y = 0.02;
  const t3 = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.15, 12), mainMat);
  t3.position.y = 0.13;
  const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), accentMat);
  topStar.position.y = 0.235;
  g.add(trunk, t1, t2, t3, topStar);

  const bGeo = new THREE.SphereGeometry(0.022, 8, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.14 : 0.105;
    const y = i % 2 === 0 ? -0.1 : 0.02;
    const b = new THREE.Mesh(bGeo, accentMat);
    b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    g.add(b);
  }
  return g;
}

function buildFullMittenOrnament(mainMat, accentMat) {
  const g = new THREE.Group();
  const furWhite = getSharedMat('sm_snow', () =>
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, emissive: new THREE.Color(0xdbeafe), emissiveIntensity: 0.24 })
  );

  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.15, 8, 14), mainMat);
  palm.scale.set(1.0, 1.0, 0.58);
  palm.position.y = -0.03;

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.09, 6, 10), mainMat);
  thumb.scale.set(1.0, 1.0, 0.65);
  thumb.position.set(0.125, -0.02, 0);
  thumb.rotation.z = -0.68;

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.04, 16), accentMat);
  band.scale.set(1.0, 1.0, 0.62);
  band.position.y = 0.11;

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.122, 0.085, 16), furWhite);
  cuff.scale.set(1.0, 1.0, 0.64);
  cuff.position.y = 0.17;

  g.add(palm, thumb, band, cuff);
  return g;
}

// ---------- Legacy Charm Builders (100% Backward Compatibility for Existing Student Ornaments!) ----------

function buildLegacyCharm(charmId, accentColor, topperY) {
  const g = new THREE.Group();
  const redMat = getSharedMat('c_red', () => new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.4 }));
  const greenMat = getSharedMat('c_green', () => new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45 }));
  const snowMat = getSharedMat('sm_snow', () =>
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, emissive: new THREE.Color(0xdbeafe), emissiveIntensity: 0.24 })
  );
  const goldMat = getSharedMat('antler_m', () =>
    new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.28, metalness: 0.78, emissive: new THREE.Color(0x8a6420), emissiveIntensity: 0.22 })
  );

  if (charmId === 'gingerbread') {
    const gb = buildFullGingerbreadOrnament(redMat, goldMat);
    gb.scale.setScalar(0.55);
    gb.position.set(0.22, -0.05, 0.11);
    return gb;
  }
  if (charmId === 'snowman') {
    const sm = buildFullSnowmanOrnament(redMat, goldMat);
    sm.scale.setScalar(0.52);
    sm.position.set(-0.22, -0.04, 0.11);
    return sm;
  }
  if (charmId === 'velvet_bow') {
    const mat = getSharedMat(`bow_${accentColor || '#b91c1c'}`, () =>
      new THREE.MeshStandardMaterial({ color: accentColor || 0xb91c1c, roughness: 0.5 })
    );
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mat);
    const loop = new THREE.TorusGeometry(0.068, 0.022, 6, 12);
    const l = new THREE.Mesh(loop, mat);
    l.position.set(-0.068, 0.012, 0);
    const r = new THREE.Mesh(loop, mat);
    r.position.set(0.068, 0.012, 0);
    g.add(knot, l, r);
    g.position.set(0, topperY + 0.02, 0.06);
    return g;
  }
  if (charmId === 'holly') {
    [-0.55, 0.55].forEach((ang) => {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 4), greenMat);
      leaf.rotation.z = ang;
      g.add(leaf);
    });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), redMat);
    b.position.z = 0.02;
    g.add(b);
    g.position.set(-0.12, topperY - 0.03, 0.17);
    return g;
  }
  if (charmId === 'santa_hat') {
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 16), snowMat);
    brim.rotation.x = Math.PI / 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.2, 12), redMat);
    cone.position.y = 0.09;
    g.add(brim, cone);
    g.position.set(0, topperY - 0.01, 0);
    return g;
  }
  if (charmId === 'gold_star') {
    const s = new THREE.Mesh(getCachedGeo('base_star', createStarGeo), goldMat);
    s.scale.setScalar(0.4);
    s.position.set(0, -0.32, 0.02);
    return s;
  }
  if (charmId === 'mini_gift') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), goldMat);
    box.position.set(0.14, -0.22, 0.08);
    return box;
  }
  return null;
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

// True 3D sculpted geometries for EVERY ONE of the 16 ornament shapes (no shape ever turns into a plain ball!)
export const ALL_INSTANCED_SHAPE_KEYS = [
  'bauble', 'gingerbread', 'snowman', 'reindeer',
  'santa_claus', 'star', 'bell', 'wreath',
  'candycane', 'giftbox', 'snowflake', 'stocking',
  'angel', 'tree_mini', 'mitten', 'drop',
];

export function getInstancedPoolKey(shapeId) {
  return ALL_INSTANCED_SHAPE_KEYS.includes(shapeId) ? shapeId : 'bauble';
}

export function getBaseShapeGeometry(shapeId) {
  switch (shapeId) {
    case 'gingerbread': return getCachedGeo('inst_gingerbread', createGingerbreadInstancedGeo);
    case 'snowman':     return getCachedGeo('inst_snowman', createSnowmanInstancedGeo);
    case 'reindeer':    return getCachedGeo('inst_reindeer', createReindeerInstancedGeo);
    case 'santa_claus': return getCachedGeo('inst_santa', createMiniSantaInstancedGeo);
    case 'giftbox':     return getCachedGeo('inst_giftbox', createGiftBoxInstancedGeo);
    case 'snowflake':   return getCachedGeo('inst_snowflake', createSnowflakeInstancedGeo);
    case 'stocking':    return getCachedGeo('inst_stocking', createStockingInstancedGeo);
    case 'angel':       return getCachedGeo('inst_angel', createAngelInstancedGeo);
    case 'tree_mini':   return getCachedGeo('inst_tree_mini', createMiniTreeInstancedGeo);
    case 'mitten':      return getCachedGeo('inst_mitten', createMittenInstancedGeo);
    case 'drop':        return getCachedGeo('base_drop', createFinialDropGeo);
    case 'star':        return getCachedGeo('base_star', createStarGeo);
    case 'bell':        return getCachedGeo('base_bell', createBellGeo);
    case 'wreath':      return getCachedGeo('base_wreath', () => new THREE.TorusGeometry(0.18, 0.068, 10, 20));
    case 'candycane':   return getCachedGeo('base_candycane', createCandyCaneGeo);
    default:            return getCachedGeo('base_bauble_inst', () => new THREE.SphereGeometry(0.215, 14, 12));
  }
}

export function getShapeTopperY(shapeId) {
  if (shapeId === 'drop' || shapeId === 'santa_claus' || shapeId === 'snowman') return 0.27;
  if (shapeId === 'wreath' || shapeId === 'reindeer' || shapeId === 'snowflake') return 0.25;
  if (shapeId === 'star' || shapeId === 'angel' || shapeId === 'tree_mini') return 0.24;
  if (shapeId === 'gingerbread') return 0.25;
  if (shapeId === 'bell' || shapeId === 'candycane' || shapeId === 'stocking' || shapeId === 'mitten') return 0.23;
  if (shapeId === 'giftbox') return 0.20;
  return 0.21;
}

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

export function computeTrueGlowColor(hex) {
  const c = new THREE.Color(hex || '#A61C2B');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const glowL = Math.max(0.46, Math.min(0.72, hsl.l + 0.14));
  const glowS = Math.min(1.0, hsl.s * 1.15);
  return new THREE.Color().setHSL(hsl.h, glowS, glowL);
}

function createMaterialForConfig(config, texture, lightingMode) {
  const mat = config.material || 'glass';
  const ownGlowColor = computeTrueGlowColor(config.primaryColor || '#A61C2B');
  const emissiveIntensity = lightingMode === 'night' ? 0.92 : lightingMode === 'twilight' ? 0.48 : 0.04;

  let m;
  if (mat === 'gold') {
    m = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.22, metalness: 0.84, emissive: ownGlowColor, emissiveIntensity });
  } else if (mat === 'velvet') {
    m = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.84, metalness: 0.04, emissive: ownGlowColor, emissiveIntensity });
  } else if (mat === 'frosted') {
    m = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.42, metalness: 0.26, emissive: ownGlowColor, emissiveIntensity });
  } else {
    m = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.12, metalness: 0.22, emissive: ownGlowColor, emissiveIntensity });
  }
  m.userData.isOrnamentGlowMat = true;
  return m;
}

// Build Complete 3D Ornament (16 standalone sculpted Christmas shapes + legacy charms support!)
export function buildOrnamentMesh(config = {}, scale = 1.0, lightingMode = 'twilight', lightweight = false) {
  const group = new THREE.Group();
  const texture = getOrnamentTexture(config);
  const mainMat = createMaterialForConfig(config, texture, lightingMode);
  const accentMat = new THREE.MeshStandardMaterial({
    color: config.accentColor || '#C9973E',
    roughness: 0.26,
    metalness: 0.65,
  });
  const goldCapMat = getSharedMat('gold_cap_m', () =>
    new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.22, metalness: 0.88 })
  );

  const shape = config.shape || 'bauble';
  let topperY = getShapeTopperY(shape);

  switch (shape) {
    case 'gingerbread':
      group.add(buildFullGingerbreadOrnament(mainMat, accentMat));
      break;
    case 'snowman':
      group.add(buildFullSnowmanOrnament(mainMat, accentMat));
      break;
    case 'reindeer':
      group.add(buildFullReindeerOrnament(mainMat, accentMat));
      break;
    case 'santa_claus':
      group.add(buildFullMiniSantaOrnament(mainMat, accentMat));
      break;
    case 'giftbox':
      group.add(buildFullGiftBoxOrnament(mainMat, accentMat));
      break;
    case 'snowflake':
      group.add(buildFullSnowflakeOrnament(mainMat, accentMat));
      break;
    case 'stocking':
      group.add(buildFullStockingOrnament(mainMat, accentMat));
      break;
    case 'angel':
      group.add(buildFullAngelOrnament(mainMat, accentMat));
      break;
    case 'tree_mini':
      group.add(buildFullMiniTreeOrnament(mainMat, accentMat));
      break;
    case 'mitten':
      group.add(buildFullMittenOrnament(mainMat, accentMat));
      break;
    case 'drop': {
      group.add(new THREE.Mesh(getCachedGeo('base_drop', createFinialDropGeo), mainMat));
      break;
    }
    case 'star': {
      group.add(new THREE.Mesh(getCachedGeo('base_star', createStarGeo), mainMat));
      break;
    }
    case 'bell': {
      group.add(new THREE.Mesh(getCachedGeo('base_bell', createBellGeo), mainMat));
      const clapper = new THREE.Mesh(getCachedGeo('clapper', () => new THREE.SphereGeometry(0.052, 8, 8)), goldCapMat);
      clapper.position.y = -0.18;
      group.add(clapper);
      break;
    }
    case 'wreath': {
      const wreath = new THREE.Mesh(getCachedGeo('base_wreath', () => new THREE.TorusGeometry(0.18, 0.068, 10, 20)), mainMat);
      group.add(wreath);
      const bow = buildLegacyCharm('velvet_bow', config.accentColor, 0.19);
      if (bow) group.add(bow);
      break;
    }
    case 'candycane': {
      group.add(new THREE.Mesh(getCachedGeo('base_candycane', createCandyCaneGeo), mainMat));
      break;
    }
    default: {
      group.add(
        new THREE.Mesh(
          getCachedGeo('base_bauble', () => new THREE.SphereGeometry(0.215, 22, 18)),
          mainMat
        )
      );
      break;
    }
  }

  const cap = new THREE.Mesh(getCachedGeo('crown_cap', () => new THREE.CylinderGeometry(0.044, 0.06, 0.052, 10)), goldCapMat);
  cap.position.y = topperY + 0.01;
  group.add(cap);

  if (!lightweight) {
    const loop = new THREE.Mesh(getCachedGeo('crown_loop', () => new THREE.TorusGeometry(0.04, 0.007, 6, 14)), goldCapMat);
    loop.position.y = topperY + 0.068;
    const wire = new THREE.Mesh(getCachedGeo('hang_wire', () => new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6)), goldCapMat);
    wire.position.y = topperY + 0.155;
    group.add(loop, wire);
  }

  // Always preserve legacy charms on older student ornaments so nothing ever disappears!
  if (Array.isArray(config.charms) && config.charms.length > 0) {
    config.charms.forEach((cid) => {
      const legacy = buildLegacyCharm(cid, config.accentColor, topperY);
      if (legacy) group.add(legacy);
    });
  }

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

  group.userData.glowMat = mainMat;
  group.userData.glowSprite = glowSprite;

  group.scale.setScalar(scale);
  return group;
}
