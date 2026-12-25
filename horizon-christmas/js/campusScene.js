// Stylized 3D Horizon Campus Environment — Rebuilt with High Architectural Fidelity from 0426.mp4 Video Frames
// World origin (0, 0, 0) = center of the iconic White Round Planter Base at the entrance plaza

import * as THREE from 'three';

// Renders the REAL official Horizon Campus color crest onto the vertically fluted white facade panel
// Logo height reduced cleanly to match the exact compact proportion seen in the drone video!
function createOfficialFacadeLogoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1152;
  const ctx = canvas.getContext('2d');

  const drawFlutedWall = () => {
    ctx.fillStyle = '#F6F7F9';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Crisp architectural vertical fluting channels matching video frames #4–#6
    for (let x = 16; x < canvas.width; x += 28) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.fillRect(x, 0, 3, canvas.height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(x + 3, 0, 2, canvas.height);
    }
  };

  drawFlutedWall();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const img = new Image();
  img.onload = () => {
    drawFlutedWall();
    // Reduced vertical height only (compact, crisp proportion matching the real facade!)
    const targetW = 435;
    const naturalAspect = img.naturalHeight / Math.max(1, img.naturalWidth);
    const targetH = targetW * naturalAspect * 0.76; // Reduced height cleanly while preserving crisp width
    const dx = (canvas.width - targetW) / 2;
    const dy = 48;
    ctx.drawImage(img, dx, dy, targetW, targetH);
    tex.needsUpdate = true;
  };
  img.src = './assets/horizon-logo-color.png';

  return tex;
}

function createCobblestoneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#7f8791';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 16;
  const cols = 16;
  const w = 256 / cols;
  const h = 256 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 124 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 5})`;
      ctx.fillRect(c * w + offset + 1, r * h + 1, w - 2, h - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Authentic 3-pane vertical dark-teal reflective window texture (seen clearly in video frame #8!)
function createThreePaneWindowTexture(warmLit = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (warmLit) {
    grad.addColorStop(0, '#1e3545');
    grad.addColorStop(0.42, '#475560');
    grad.addColorStop(0.75, '#8c7248');
    grad.addColorStop(1, '#b59356');
  } else {
    grad.addColorStop(0, '#142c3e');
    grad.addColorStop(0.4, '#244b64');
    grad.addColorStop(0.72, '#356680');
    grad.addColorStop(1, '#193549');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 256);

  // Subtle sky reflection sheen
  ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
  ctx.beginPath();
  ctx.moveTo(0, 36);
  ctx.lineTo(96, 8);
  ctx.lineTo(96, 62);
  ctx.lineTo(0, 92);
  ctx.closePath();
  ctx.fill();

  // Crisp 2 horizontal aluminum transoms splitting each window into 3 panes (matching frame #8!)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 82, 96, 7);
  ctx.fillRect(0, 168, 96, 7);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, 96, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Panoramic Floor 6 ribbon window texture with square teal-blue glass mullions (matching frame #7 & #8!)
function createRibbonGlassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#183f54');
  grad.addColorStop(0.45, '#2f6c88');
  grad.addColorStop(0.8, '#3f849e');
  grad.addColorStop(1, '#1c465c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Diagonal subtle reflection bands
  ctx.fillStyle = 'rgba(224, 242, 254, 0.12)';
  for (let x = -60; x < 560; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 48, 0);
    ctx.lineTo(x + 12, 128);
    ctx.lineTo(x - 36, 128);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp square mullion grid (2 horizontal rows x 16 vertical panes matching video frame #8!)
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 58, 512, 6);
  ctx.fillRect(0, 0, 512, 6);
  ctx.fillRect(0, 122, 512, 6);
  for (let x = 0; x <= 512; x += 32) {
    ctx.fillRect(x - 2, 0, 5, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCartoonTree(scale = 1, variant = 0) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.92 });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.32 * scale, 2.2 * scale, 7),
    trunkMat
  );
  trunk.position.y = 1.1 * scale;
  trunk.castShadow = true;
  group.add(trunk);

  const greens = [0x358c38, 0x429e44, 0x2a7632, 0x4ea84b];
  const crownMat = new THREE.MeshStandardMaterial({ color: greens[variant % greens.length], roughness: 0.85, flatShading: true });
  const lightCrownMat = new THREE.MeshStandardMaterial({ color: greens[(variant + 1) % greens.length], roughness: 0.82, flatShading: true });

  [
    [0, 2.9, 0, 1.45],
    [-0.88, 2.45, 0.45, 1.05],
    [0.92, 2.5, -0.35, 1.08],
    [0.2, 2.4, 0.88, 0.96],
    [-0.45, 2.55, -0.82, 0.98],
    [0.08, 3.72, 0.08, 0.90],
  ].forEach(([x, y, z, r], i) => {
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), i % 2 === 0 ? crownMat : lightCrownMat);
    mesh.position.set(x * scale, y * scale, z * scale);
    mesh.castShadow = true;
    group.add(mesh);
  });

  return group;
}

function createPalmTree(scale = 1) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5d41, roughness: 0.92 });
  let curY = 0;
  let curX = 0;
  for (let i = 0; i < 6; i++) {
    const segH = 1.08 * scale;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry((0.22 - i * 0.02) * scale, (0.26 - i * 0.02) * scale, segH, 7), trunkMat);
    seg.position.set(curX, curY + segH * 0.5, 0);
    seg.rotation.z = -0.045 * i;
    group.add(seg);
    curY += segH * 0.94;
    curX += 0.085 * i * scale;
  }

  const frondMat = new THREE.MeshStandardMaterial({ color: 0x378e3c, roughness: 0.8, flatShading: true, side: THREE.DoubleSide });
  for (let f = 0; f < 7; f++) {
    const pivot = new THREE.Group();
    pivot.position.set(curX, curY, 0);
    pivot.rotation.y = (f / 7) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.42 * scale, 2.6 * scale, 4), frondMat);
    blade.scale.set(1, 1, 0.22);
    blade.rotation.z = -Math.PI * 0.38;
    blade.position.set(1.1 * scale, 0.22 * scale, 0);
    pivot.add(blade);
    group.add(pivot);
  }
  return group;
}

export class CampusScene {
  constructor(scene, isMobile = false) {
    this.scene = scene;
    this.isMobile = isMobile;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.windowGlowMaterials = [];
    this.lights = {};
    this.snowSystem = null;
    this.snowVelocities = null;
    this.snowBoost = false;
    this.starsMesh = null;
    this.skyMode = 'twilight';

    this.buildLights();
    this.buildGroundAndRoads();
    this.buildHorizonCampusBuilding();
    this.buildWhiteRoundBase();
    this.buildBoundaryWallAndFlagpoles();
    this.buildLandscapeAndTrees();
    this.buildSnowfall();
    this.buildSkyStars();

    this.setSkyMode('twilight');
  }

  buildLights() {
    this.lights.hemi = new THREE.HemisphereLight(0xdbeafe, 0x263143, 0.95);
    this.scene.add(this.lights.hemi);

    this.lights.sun = new THREE.DirectionalLight(0xfff3dd, 1.65);
    this.lights.sun.position.set(24, 36, 26);
    if (!this.isMobile) {
      this.lights.sun.castShadow = true;
      this.lights.sun.shadow.mapSize.set(1024, 1024);
      this.lights.sun.shadow.camera.near = 2;
      this.lights.sun.shadow.camera.far = 110;
      const d = 38;
      this.lights.sun.shadow.camera.left = -d;
      this.lights.sun.shadow.camera.right = d;
      this.lights.sun.shadow.camera.top = d;
      this.lights.sun.shadow.camera.bottom = -d;
      this.lights.sun.shadow.bias = -0.0005;
    }
    this.scene.add(this.lights.sun);

    this.lights.fill = new THREE.DirectionalLight(0x93c5fd, 0.52);
    this.lights.fill.position.set(-28, 18, -14);
    this.scene.add(this.lights.fill);

    this.lights.treeWarm = new THREE.PointLight(0xffd78c, 2.3, 30, 1.35);
    this.lights.treeWarm.position.set(4.5, 7.2, 6.4);
    this.scene.add(this.lights.treeWarm);

    this.lights.treeRim = this.isMobile
      ? { intensity: 0 }
      : new THREE.PointLight(0x7dd3fc, 1.0, 26, 1.5);
    if (!this.isMobile) {
      this.lights.treeRim.position.set(-5.8, 8.8, -4.0);
      this.scene.add(this.lights.treeRim);
    }
  }

  buildGroundAndRoads() {
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x367a3c, roughness: 0.96 });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(155, 48), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    this.root.add(ground);

    // Distant rolling hills
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x265c37, roughness: 0.96, flatShading: true });
    [
      [-72, -2, -60, 36, 14],
      [-22, -2, -78, 46, 16],
      [34, -2, -72, 40, 15],
      [80, -2, -44, 34, 12],
      [-82, -2, -12, 30, 10],
    ].forEach(([x, y, z, r, h]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), hillMat);
      hill.position.set(x, y + h * 0.35, z);
      hill.scale.set(1.4, 0.7, 1.1);
      this.root.add(hill);
    });

    // Distant skyline silhouettes
    const cityMat = new THREE.MeshStandardMaterial({ color: 0x8b9db5, roughness: 0.88 });
    for (let i = 0; i < 14; i++) {
      const bw = 1.8 + (i % 3) * 1.1;
      const bh = 3.2 + ((i * 7) % 6) * 1.15;
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), cityMat);
      b.position.set(-54 + i * 8.2, bh * 0.5 - 0.2, -64 - (i % 4) * 4);
      this.root.add(b);
    }

    // Wide Architectural Cobblestone Entrance Plaza
    const cobbleTex = createCobblestoneTexture();
    const plazaMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.88, metalness: 0.04 });
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(13.2, 13.5, 0.12, 48), plazaMat);
    plaza.scale.set(1.22, 1, 0.88);
    plaza.position.set(-1.2, 0.0, -1.2);
    plaza.receiveShadow = true;
    this.root.add(plaza);

    const plazaBack = new THREE.Mesh(new THREE.BoxGeometry(29.0, 0.12, 10.2), plazaMat);
    plazaBack.position.set(-2.5, 0.0, -6.5);
    plazaBack.receiveShadow = true;
    this.root.add(plazaBack);

    const inlayRing = new THREE.Mesh(
      new THREE.RingGeometry(4.1, 4.35, 56),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 })
    );
    inlayRing.rotation.x = -Math.PI / 2;
    inlayRing.position.y = 0.068;
    inlayRing.receiveShadow = true;
    this.root.add(inlayRing);

    // Subtle Red Terracotta Sports Court visible on right side of campus in video frames #6–#8!
    const court = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.06, 16.0),
      new THREE.MeshStandardMaterial({ color: 0xa64b34, roughness: 0.85 })
    );
    court.position.set(21.5, 0.01, -4.5);
    court.rotation.y = 0.22;
    court.receiveShadow = true;
    this.root.add(court);

    // Clean Curved Driveway (no front gatehouse blocking the tree!)
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x2c3645, roughness: 0.92 });
    const mainDrive = new THREE.Mesh(new THREE.BoxGeometry(52, 0.08, 6.2), asphaltMat);
    mainDrive.position.set(-4, 0.0, 14.8);
    mainDrive.rotation.y = -0.18;
    mainDrive.receiveShadow = true;
    this.root.add(mainDrive);

    const driveTurn = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 8.8, 0.08, 32), asphaltMat);
    driveTurn.position.set(10.5, 0.0, 13.5);
    driveTurn.receiveShadow = true;
    this.root.add(driveTurn);

    const frontRoad = new THREE.Mesh(new THREE.BoxGeometry(52, 0.07, 4.5), asphaltMat);
    frontRoad.position.set(-22, -0.01, 22.8);
    frontRoad.rotation.y = -0.28;
    frontRoad.receiveShadow = true;
    this.root.add(frontRoad);
  }

  buildHorizonCampusBuilding() {
    const bldg = new THREE.Group();

    // Exact material palette observed across all 8 frames of 0426.mp4!
    const pureWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.48, metalness: 0.03 });
    const claddingMat = new THREE.MeshStandardMaterial({ color: 0xe7ebef, roughness: 0.56, metalness: 0.05 });
    const seamGreyMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd4, roughness: 0.65 });
    const darkCharcoalMat = new THREE.MeshStandardMaterial({ color: 0x252c36, roughness: 0.55, metalness: 0.3 });
    const galleryRecessMat = new THREE.MeshStandardMaterial({ color: 0x353d47, roughness: 0.8 });
    const darkRoofDeckMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.85 });
    const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0x7c3e2b, roughness: 0.68 });
    const crimsonRedMat = new THREE.MeshStandardMaterial({ color: 0xc41c28, roughness: 0.35, metalness: 0.12 });
    const darkBronzeMat = new THREE.MeshStandardMaterial({ color: 0x2c221f, roughness: 0.42, metalness: 0.45 });

    const threePaneTex = createThreePaneWindowTexture(false);
    const warmPaneTex = createThreePaneWindowTexture(true);
    const ribbonTex = createRibbonGlassTexture();

    const coolGlassMat = new THREE.MeshStandardMaterial({
      map: threePaneTex,
      roughness: 0.16,
      metalness: 0.52,
      emissive: new THREE.Color(0x0c2e44),
      emissiveIntensity: 0.14,
    });
    const warmGlassMat = new THREE.MeshStandardMaterial({
      map: warmPaneTex,
      roughness: 0.18,
      metalness: 0.35,
      emissive: new THREE.Color(0xcf9442),
      emissiveIntensity: 0.28,
    });
    const ribbonGlassMat = new THREE.MeshStandardMaterial({
      map: ribbonTex,
      roughness: 0.15,
      metalness: 0.55,
      emissive: new THREE.Color(0x0d364d),
      emissiveIntensity: 0.16,
    });
    this.windowGlowMaterials.push(coolGlassMat, warmGlassMat, ribbonGlassMat);

    // =========================================================================
    // 1. MAIN CENTER-RIGHT WING — EXACT 7-LEVEL ARCHITECTURE FROM VIDEO FRAME #8!
    // Front wall sits cleanly at Z = -10.2 so back-of-tree courtyard stays open!
    // =========================================================================
    const mainW = 28.0;
    const mainH = 19.6;
    const mainD = 12.2;
    const mainX = -0.8;
    const mainZ = -16.3;
    const frontZ = mainZ + mainD / 2; // -10.2

    // Primary structural volume (light architectural cladding)
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(mainW, mainH, mainD), claddingMat);
    mainBody.position.set(mainX, mainH / 2, mainZ);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    bldg.add(mainBody);

    // Dark flat roof membrane visible from drone angle
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(mainW - 1.4, 0.18, mainD - 1.8), darkRoofDeckMat);
    roofDeck.position.set(mainX, mainH + 1.45, mainZ);
    bldg.add(roofDeck);

    // --- TOP CANTILEVERED WHITE ROOF PARAPET FASCIA (very crisp & bright in frame #7–#8!) ---
    const topFascia = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.9, 1.35, mainD + 0.85), pureWhiteMat);
    topFascia.position.set(mainX, mainH + 0.72, mainZ + 0.28);
    topFascia.castShadow = true;
    bldg.add(topFascia);

    // Subtle shaded roof soffit recess right beneath top white parapet
    const topSoffit = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.5, 0.35, 0.9), darkCharcoalMat);
    topSoffit.position.set(mainX, mainH - 0.1, frontZ + 0.2);
    bldg.add(topSoffit);

    // --- FLOOR 7: RECESSED SHADED ROOF GALLERY WITH SMALL WINDOWS & WOOD DOORS ---
    const galleryRecess = new THREE.Mesh(new THREE.BoxGeometry(mainW - 1.4, 1.95, 0.5), galleryRecessMat);
    galleryRecess.position.set(mainX, mainH - 1.2, frontZ - 0.05);
    bldg.add(galleryRecess);

    [-10.2, -5.8, -1.4, 3.2, 7.6].forEach((dx, i) => {
      const accent = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 1.35, 0.14),
        i % 2 === 0 ? woodDoorMat : coolGlassMat
      );
      accent.position.set(mainX + dx, mainH - 1.35, frontZ + 0.16);
      bldg.add(accent);
    });

    // --- BOLD SOLID WHITE HORIZONTAL BAND ABOVE FLOOR 6 RIBBON GLASS ---
    const bandAboveRibbon = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.35, 1.15, 0.45), pureWhiteMat);
    bandAboveRibbon.position.set(mainX, 16.9, frontZ + 0.14);
    bldg.add(bandAboveRibbon);

    // --- FLOOR 6: CONTINUOUS SQUARE-MULLIONED TEAL-BLUE PANORAMIC RIBBON GLASS ---
    // Runs from atrium edge (x = -14.8) across to the iconic dark charcoal vertical accent blade (x = +7.0)
    const gridLeftX = mainX - mainW / 2 + 0.2;  // -14.6
    const gridRightX = mainX + mainW / 2 - 6.6; // +6.6
    const gridWidth = gridRightX - gridLeftX;   // 21.2
    const gridCenterX = (gridLeftX + gridRightX) / 2; // -4.0

    const ribbonMesh = new THREE.Mesh(new THREE.BoxGeometry(gridWidth, 1.75, 0.22), ribbonGlassMat);
    ribbonMesh.position.set(gridCenterX, 15.42, frontZ + 0.05);
    bldg.add(ribbonMesh);

    // Iconic tall dark charcoal vertical accent blade separating ribbon/grid from right white corner block (frame #8!)
    const darkBlade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 14.5, 0.52), darkCharcoalMat);
    darkBlade.position.set(gridRightX + 0.3, 9.6, frontZ + 0.18);
    bldg.add(darkBlade);

    // --- FLOORS 2, 3, 4, 5: FOUR EXACT FLOORS OF CRISP GRID + STAGGERED 3-PANE WINDOWS (frame #8!) ---
    // Horizontal crisp slab divider bands separating all 4 staggered floors + ground
    const floorDivYs = [3.65, 6.25, 8.85, 11.45, 14.05];
    const hDividerGeo = new THREE.BoxGeometry(gridWidth, 0.16, 0.22);
    floorDivYs.forEach((sy) => {
      const line = new THREE.Mesh(hDividerGeo, seamGreyMat);
      line.position.set(gridCenterX, sy, frontZ + 0.08);
      bldg.add(line);
    });

    // 9 crisp architectural vertical sun-fin blades dividing the 4-floor grid cleanly (visible in frame #8!)
    const colCount = 9;
    const colW = gridWidth / colCount;
    const finGeo = new THREE.BoxGeometry(0.14, 10.6, 0.38);
    for (let c = 0; c <= colCount; c++) {
      const fx = gridLeftX + c * colW;
      const fin = new THREE.Mesh(finGeo, pureWhiteMat);
      fin.position.set(fx, 8.85, frontZ + 0.14);
      bldg.add(fin);
    }

    // Authentic 4-floor x 9-column staggered vertical 3-pane window map directly transcribed from video frame #8!
    // Each entry lists horizontal offsets (inside column) per floor [Floor2, Floor3, Floor4, Floor5]
    const winGeo = new THREE.BoxGeometry(0.68, 2.34, 0.15);
    const floorMidYs = [4.95, 7.55, 10.15, 12.75];
    const staggeredCols = [
      // Col 0..8 left-to-right matching frame #8's unmistakable rhythm!
      [[-0.55],        [-0.55],        [-0.55],        [-0.55]],
      [[0.42],         [-0.42, 0.42],  [-0.42],        [-0.42, 0.42]],
      [[-0.42],        [0.42],         [-0.42, 0.42],  [-0.42, 0.42]],
      [[-0.42, 0.42],  [-0.42, 0.42],  [0.42],         [0.42]],
      [[0.42],         [-0.42],        [-0.42, 0.42],  [-0.42]],
      [[-0.42, 0.42],  [-0.42],        [0.42],         [-0.42, 0.42]],
      [[0.42],         [-0.42, 0.42],  [-0.42],        [0.42]],
      [[-0.42],        [0.42],         [-0.42, 0.42],  [-0.42]],
      [[-0.42, 0.42],  [-0.42, 0.42],  [-0.42],        [-0.42, 0.42]],
    ];

    for (let c = 0; c < colCount; c++) {
      const colCenterX = gridLeftX + (c + 0.5) * colW;
      floorMidYs.forEach((fy, fIdx) => {
        const offsets = staggeredCols[c][fIdx];
        offsets.forEach((ox, oIdx) => {
          // Subtle warm interior glow on just a few scattered rooms (never cartoonish!)
          const isWarm = (c * 3 + fIdx * 5 + oIdx) % 13 === 0;
          const pane = new THREE.Mesh(winGeo, isWarm ? warmGlassMat : coolGlassMat);
          pane.position.set(colCenterX + ox, fy, frontZ + 0.05);
          bldg.add(pane);
        });
      });
    }

    // --- RIGHT CORNER SOLID WHITE ARCHITECTURAL BLOCK + SMALL FLOOR-6 GLASS BAY (frame #8!) ---
    const rightRecessWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.75, 0.22), coolGlassMat);
    rightRecessWin.position.set(gridRightX + 1.45, 15.42, frontZ + 0.05);
    bldg.add(rightRecessWin);

    // Broad crisp pure-white solid corner wall (iconic clean white block on right side of photo/video!)
    const rightWhiteWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 16.2, 0.36), pureWhiteMat);
    rightWhiteWall.position.set(mainX + mainW / 2 - 2.9, 8.2, frontZ + 0.1);
    bldg.add(rightWhiteWall);

    // Far-right recessed stairwell/balcony blue glass stack wrapping cleanly around right building edge!
    for (let f = 0; f < 6; f++) {
      const fy = 4.9 + f * 2.15;
      const frontEdgeWin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.82, 0.22), coolGlassMat);
      frontEdgeWin.position.set(mainX + mainW / 2 - 0.5, fy, frontZ + 0.06);
      bldg.add(frontEdgeWin);

      const sideEdgeWin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.82, 3.0), coolGlassMat);
      sideEdgeWin.position.set(mainX + mainW / 2 + 0.06, fy, frontZ - 1.8);
      bldg.add(sideEdgeWin);
    }

    // Ground floor recessed storefront glass to the left of the red canopy
    const leftGroundGlass = new THREE.Mesh(new THREE.BoxGeometry(13.2, 3.35, 0.24), coolGlassMat);
    leftGroundGlass.position.set(mainX - 7.8, 1.75, frontZ - 0.16);
    bldg.add(leftGroundGlass);

    // =========================================================================
    // 2. ICONIC CRIMSON RED ENTRANCE PORTAL CANOPY (Exact proportions from frame #8!)
    // =========================================================================
    const canopyGroup = new THREE.Group();
    const canopyFrontZ = frontZ + 1.55; // -8.65

    // Sleek bright crimson horizontal fascia wrapping around the right corner and extending slightly out!
    const redFascia = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.88, 2.25), crimsonRedMat);
    redFascia.position.set(5.9, 4.02, canopyFrontZ);
    redFascia.castShadow = true;
    canopyGroup.add(redFascia);

    // Right cantilevered red return wrapping cleanly around right edge
    const redReturn = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.88, 5.4), crimsonRedMat);
    redReturn.position.set(13.3, 4.02, canopyFrontZ - 2.8);
    redReturn.castShadow = true;
    canopyGroup.add(redReturn);

    // Slim crisp crimson vertical portal column on the left edge of the main entrance (frame #8!)
    const redPier = new THREE.Mesh(new THREE.BoxGeometry(0.56, 4.1, 1.85), crimsonRedMat);
    redPier.position.set(-1.62, 2.05, canopyFrontZ);
    redPier.castShadow = true;
    canopyGroup.add(redPier);

    // Deep dark bronze/charcoal framed main lobby doors with warm interior glow & crisp horizontal grid
    const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.45, 0.2), warmGlassMat);
    lobbyGlass.position.set(4.1, 1.78, frontZ + 0.06);
    canopyGroup.add(lobbyGlass);

    for (let d = -3; d <= 3; d++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.5, 0.3), darkBronzeMat);
      m.position.set(4.1 + d * 1.6, 1.78, frontZ + 0.14);
      canopyGroup.add(m);
    }
    [1.1, 2.15, 3.05].forEach((hy) => {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.12, 0.3), darkBronzeMat);
      hBar.position.set(4.1, hy, frontZ + 0.14);
      canopyGroup.add(hBar);
    });

    // Crisp wide white/light-grey entrance steps (clearly visible in frame #7 & #8!)
    const stepBase = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.2, 2.0), pureWhiteMat);
    stepBase.position.set(4.1, 0.1, frontZ + 0.95);
    stepBase.receiveShadow = true;
    canopyGroup.add(stepBase);

    // Subtle warm soffit downlights tucked neatly flush under the crimson canopy
    const bulbGeo = new THREE.SphereGeometry(0.055, 6, 6);
    const warmLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 10; i++) {
      const dl = new THREE.Mesh(bulbGeo, warmLightMat);
      dl.position.set(-0.8 + i * 1.15, 3.57, canopyFrontZ + 0.35);
      canopyGroup.add(dl);
    }

    bldg.add(canopyGroup);

    // =========================================================================
    // 3. RECESSED LOUVERED GLASS ATRIUM CONNECTOR (Exact grid from frame #8!)
    // =========================================================================
    const atriumX = -17.3;
    const atriumZ = -16.3;
    const atriumW = 5.0;
    const atriumBody = new THREE.Mesh(new THREE.BoxGeometry(atriumW, 18.0, 10.6), darkCharcoalMat);
    atriumBody.position.set(atriumX, 9.0, atriumZ);
    bldg.add(atriumBody);

    const atriumGlass = new THREE.Mesh(new THREE.BoxGeometry(atriumW - 0.3, 17.4, 0.2), coolGlassMat);
    atriumGlass.position.set(atriumX, 8.9, atriumZ + 5.25);
    bldg.add(atriumGlass);

    // 4 bold crisp vertical white sun-screen fins + 5 bold horizontal floor bands (matching frame #8!)
    for (let v = 0; v < 5; v++) {
      const vx = atriumX - atriumW / 2 + 0.4 + v * 1.05;
      const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 13.8, 0.72), pureWhiteMat);
      vFin.position.set(vx, 10.6, atriumZ + 5.45);
      bldg.add(vFin);
    }
    [4.4, 6.8, 9.2, 11.6, 14.0, 16.4].forEach((hy) => {
      const hFin = new THREE.Mesh(new THREE.BoxGeometry(atriumW, 0.28, 0.75), pureWhiteMat);
      hFin.position.set(atriumX, hy, atriumZ + 5.46);
      bldg.add(hFin);
    });

    // Sleek grey cantilevered entrance box canopy at ground level of atrium (clearly visible in frame #8!)
    const sideCanopyTop = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.52, 3.2), seamGreyMat);
    sideCanopyTop.position.set(atriumX, 4.35, atriumZ + 6.5);
    bldg.add(sideCanopyTop);
    for (let s = -2; s <= 2; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), seamGreyMat);
      slat.position.set(atriumX + s * 0.95, 3.45, atriumZ + 7.95);
      bldg.add(slat);
    }

    // =========================================================================
    // 4. LEFT VERTICAL TOWER WING (Official Crest with Reduced Height + Angled Red Frame!)
    // =========================================================================
    const towerW = 10.0;
    const towerH = 17.6;
    const towerD = 13.4;
    const towerX = -24.8;
    const towerZ = -12.4;
    const towerFrontZ = towerZ + towerD / 2; // -5.7

    const towerBody = new THREE.Mesh(new THREE.BoxGeometry(towerW, towerH, towerD), pureWhiteMat);
    towerBody.position.set(towerX, towerH / 2, towerZ);
    towerBody.castShadow = true;
    towerBody.receiveShadow = true;
    bldg.add(towerBody);

    // Crisp recessed white framing borders (top parapet + left/right outer concrete frames seen in frame #5!)
    const tFrameTop = new THREE.Mesh(new THREE.BoxGeometry(towerW + 0.3, 0.85, 0.65), pureWhiteMat);
    tFrameTop.position.set(towerX, towerH - 0.35, towerFrontZ + 0.22);
    bldg.add(tFrameTop);

    const tFrameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.75, towerH, 0.62), pureWhiteMat);
    tFrameLeft.position.set(towerX - towerW / 2 + 0.35, towerH / 2, towerFrontZ + 0.22);
    bldg.add(tFrameLeft);

    const tFrameRight = new THREE.Mesh(new THREE.BoxGeometry(0.75, towerH, 0.62), pureWhiteMat);
    tFrameRight.position.set(towerX + towerW / 2 - 0.35, towerH / 2, towerFrontZ + 0.22);
    bldg.add(tFrameRight);

    // REAL Official Horizon Campus Crest on vertically fluted white panel (with reduced compact logo height!)
    const officialLogoTex = createOfficialFacadeLogoTexture();
    const logoPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(6.1, 15.6),
      new THREE.MeshStandardMaterial({ map: officialLogoTex, roughness: 0.46, metalness: 0.03 })
    );
    logoPanel.position.set(towerX + 0.35, 8.8, towerFrontZ + 0.08);
    bldg.add(logoPanel);

    // Iconic Bold Crimson Red L-Frame: goes straight UP the front wall, then straight BACK (-Z) across the roof parallel to the sides!
    const redBarX = towerX - towerW / 2 + 1.85;
    const redPillarH = towerH + 1.55;
    const redPillar = new THREE.Mesh(new THREE.BoxGeometry(0.88, redPillarH, 1.05), crimsonRedMat);
    redPillar.position.set(redBarX, redPillarH / 2, towerFrontZ + 0.22);
    redPillar.castShadow = true;
    bldg.add(redPillar);

    // Top horizontal red bar extending straight BACK (-Z) across the rooftop, aligned at the exact same X!
    const redTopLength = towerD + 0.75;
    const redTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.84, redTopLength), crimsonRedMat);
    redTopBar.position.set(redBarX, redPillarH - 0.42, towerFrontZ + 0.74 - redTopLength / 2);
    redTopBar.castShadow = true;
    bldg.add(redTopBar);

    // Flanking vertical blue reflective window strips inside the white tower frame (6 floors high!)
    for (let f = 0; f < 6; f++) {
      const wy = 2.4 + f * 2.52;
      const rightCol = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.22, 0.22), f === 2 ? warmGlassMat : coolGlassMat);
      rightCol.position.set(towerX + towerW / 2 - 1.35, wy, towerFrontZ + 0.08);
      bldg.add(rightCol);

      const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.22, 0.22), coolGlassMat);
      leftCol.position.set(towerX - towerW / 2 + 1.08, wy, towerFrontZ + 0.08);
      bldg.add(leftCol);
    }

    // Two tall recessed vertical window slots on the RIGHT-SIDE wall of the left tower (seen in frame #7–#8!)
    const sideWinStripFront = new THREE.Mesh(new THREE.BoxGeometry(0.22, 14.8, 1.15), coolGlassMat);
    sideWinStripFront.position.set(towerX + towerW / 2 + 0.06, 8.8, towerFrontZ - 1.9);
    bldg.add(sideWinStripFront);

    const sideWinStripBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 14.8, 1.15), coolGlassMat);
    sideWinStripBack.position.set(towerX + towerW / 2 + 0.06, 8.8, towerFrontZ - 9.8);
    bldg.add(sideWinStripBack);

    // Lush manicured dark-green rooftop garden hedge along the Left Tower parapet
    const roofHedgeMat = new THREE.MeshStandardMaterial({ color: 0x246b31, roughness: 0.88, flatShading: true });
    const hedgeF = new THREE.Mesh(new THREE.BoxGeometry(towerW - 0.4, 0.65, 1.05), roofHedgeMat);
    hedgeF.position.set(towerX, towerH + 0.34, towerFrontZ - 0.55);
    bldg.add(hedgeF);

    const hedgeS = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, towerD - 1.2), roofHedgeMat);
    hedgeS.position.set(towerX + towerW / 2 - 0.55, towerH + 0.34, towerZ);
    bldg.add(hedgeS);

    // Recessed stepped white rooftop pavilion behind left tower garden
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.4, 7.2), pureWhiteMat);
    penthouse.position.set(-21.2, towerH + 1.2, -18.6);
    penthouse.castShadow = true;
    bldg.add(penthouse);

    this.root.add(bldg);
  }

  buildWhiteRoundBase() {
    const baseGroup = new THREE.Group();
    const whitePlasterMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.04 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.36 });

    const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 3.02, 0.72, 48), whitePlasterMat);
    wall.position.y = 0.36;
    wall.castShadow = true;
    wall.receiveShadow = true;
    baseGroup.add(wall);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.13, 12, 56), whitePlasterMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.72;
    rim.castShadow = true;
    baseGroup.add(rim);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.18, 3.26, 0.12, 48), trimMat);
    plinth.position.y = 0.06;
    plinth.receiveShadow = true;
    baseGroup.add(plinth);

    const snowBed = new THREE.Mesh(
      new THREE.CylinderGeometry(2.78, 2.78, 0.16, 40),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.88 })
    );
    snowBed.position.y = 0.62;
    snowBed.receiveShadow = true;
    baseGroup.add(snowBed);

    this.root.add(baseGroup);
  }

  buildBoundaryWallAndFlagpoles() {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });
    const darkRailMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });

    const wallGroup = new THREE.Group();
    wallGroup.position.set(-24, 0, 17.8);
    wallGroup.rotation.y = -0.28;

    const baseWall = new THREE.Mesh(new THREE.BoxGeometry(36, 1.1, 0.36), whiteMat);
    baseWall.position.y = 0.55;
    wallGroup.add(baseWall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(36, 0.42, 0.12), darkRailMat);
    rail.position.y = 1.4;
    wallGroup.add(rail);

    for (let i = -8; i <= 8; i++) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.8, 0.44), whiteMat);
      col.position.set(i * 2.2, 0.9, 0);
      wallGroup.add(col);
    }
    this.root.add(wallGroup);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.25, metalness: 0.85 });
    for (let i = 0; i < 6; i++) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 6.4, 8), poleMat);
      pole.position.set(-14.5 + i * 1.15, 3.2, 6.8 - i * 0.25);
      this.root.add(pole);
    }
  }

  buildLandscapeAndTrees() {
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x2f8536, roughness: 0.88, flatShading: true });

    [
      { x: 9.2, z: 4.5, r: 2.3 },
      { x: -10.8, z: 3.4, r: 3.0 },
      { x: -18.5, z: 5.8, r: 3.3 },
    ].forEach(({ x, z, r }) => {
      const curb = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.14, 0.26, 20), curbMat);
      curb.position.set(x, 0.13, z);
      curb.receiveShadow = true;
      this.root.add(curb);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const dist = r * 0.48;
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62 + (i % 2) * 0.22, 1), bushMat);
        bush.position.set(x + Math.cos(a) * dist, 0.62, z + Math.sin(a) * dist);
        this.root.add(bush);
      }
    });

    [
      [15.8, 9.2, 1.45, 0],
      [18.2, 3.5, 1.35, 1],
      [17.2, -12.0, 1.55, 3],
      [21.0, -20.5, 1.65, 0],
      [-14.2, 2.2, 1.15, 1],
      [-18.0, 5.2, 1.25, 0],
      [-23.5, 4.4, 1.2, 2],
      [-30.5, 2.8, 1.45, 3],
      [-35.5, -3.5, 1.65, 0],
      [-37.0, -11.5, 1.8, 1],
      [-34.5, -20.0, 1.75, 2],
      [-20.0, -29.0, 1.95, 1],
      [-6.0, -30.5, 2.05, 0],
      [8.5, -29.0, 1.9, 2],
      [24.5, -24.5, 1.85, 3],
      [26.0, 13.0, 1.6, 1],
      [-33.5, 12.0, 1.45, 0],
    ].forEach(([x, z, s, v]) => {
      const t = createCartoonTree(s, v);
      t.position.set(x, 0, z);
      t.rotation.y = x * 0.7 + z * 0.3;
      this.root.add(t);
    });

    [
      [21.5, -14.5, 1.45],
      [-33.2, -7.8, 1.35],
      [-38.2, -16.0, 1.4],
      [18.8, -24.0, 1.45],
      [-26.5, -26.5, 1.4],
    ].forEach(([x, z, s]) => {
      const palm = createPalmTree(s);
      palm.position.set(x, 0, z);
      palm.rotation.y = x + z;
      this.root.add(palm);
    });
  }

  buildSnowfall() {
    const count = this.isMobile ? 760 : 1650;
    const positions = new Float32Array(count * 3);
    this.snowVelocities = new Float32Array(count * 3);
    const normalCount = this.isMobile ? 340 : 880;

    for (let i = 0; i < count; i++) {
      // Extra finale flakes spawn closer around the tree & courtyard so snowfall looks rich & magical!
      const spreadX = i >= normalCount ? 44 : 90;
      const spreadZ = i >= normalCount ? 42 : 80;
      positions[i * 3 + 0] = (Math.random() - 0.5) * spreadX;
      positions[i * 3 + 1] = Math.random() * 34;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spreadZ + (i >= normalCount ? 6 : 0);

      this.snowVelocities[i * 3 + 0] = (Math.random() - 0.5) * 0.42;
      this.snowVelocities[i * 3 + 1] = 0.72 + Math.random() * 0.95;
      this.snowVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.42;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setDrawRange(0, normalCount);

    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, 'rgba(235,245,255,0.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);

    this.snowSystem = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xffffff,
        map: new THREE.CanvasTexture(canvas),
        size: 0.32,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    this.scene.add(this.snowSystem);
  }

  // Boosts snow density & flake size into magical winter snowfall during & after Santa's Finale!
  setSnowBoost(enabled) {
    this.snowBoost = Boolean(enabled);
    if (!this.snowSystem) return;
    const total = this.snowVelocities ? this.snowVelocities.length / 3 : 760;
    const normalCount = this.isMobile ? 340 : 880;
    this.snowSystem.geometry.setDrawRange(0, this.snowBoost ? total : Math.min(normalCount, total));
    this.snowSystem.material.size = this.snowBoost ? 0.52 : 0.32;
    this.snowSystem.material.opacity = this.snowBoost ? 0.94 : 0.72;
  }

  buildSkyStars() {
    const count = 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 94 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      positions[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 12;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.starsMesh = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xfffbeb,
        size: 0.65,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      })
    );
    this.scene.add(this.starsMesh);
  }

  setSkyMode(mode) {
    this.skyMode = mode;
    if (mode === 'day') {
      this.scene.background = new THREE.Color(0x95cde6);
      this.scene.fog = new THREE.FogExp2(0xa3d4ea, 0.0056);
      this.lights.hemi.color.setHex(0xe0f2fe);
      this.lights.hemi.groundColor.setHex(0x4d7c4f);
      this.lights.hemi.intensity = 1.18;
      this.lights.sun.color.setHex(0xfffbeb);
      this.lights.sun.intensity = 2.05;
      this.lights.treeWarm.intensity = 1.05;
      this.lights.treeRim.intensity = 0.42;
      this.starsMesh.visible = false;
      this.windowGlowMaterials[0].emissiveIntensity = 0.06;
      this.windowGlowMaterials[1].emissiveIntensity = 0.12;
      if (this.windowGlowMaterials[2]) this.windowGlowMaterials[2].emissiveIntensity = 0.06;
    } else if (mode === 'night') {
      this.scene.background = new THREE.Color(0x091124);
      this.scene.fog = new THREE.FogExp2(0x0d1831, 0.0072);
      this.lights.hemi.color.setHex(0x476fa8);
      this.lights.hemi.groundColor.setHex(0x0f172a);
      this.lights.hemi.intensity = 0.56;
      this.lights.sun.color.setHex(0xbfdbfe);
      this.lights.sun.intensity = 0.72;
      this.lights.treeWarm.intensity = 3.0;
      this.lights.treeRim.intensity = 1.4;
      this.starsMesh.visible = true;
      this.starsMesh.material.opacity = 0.92;
      this.windowGlowMaterials[0].emissiveIntensity = 0.18;
      this.windowGlowMaterials[1].emissiveIntensity = 0.62;
      if (this.windowGlowMaterials[2]) this.windowGlowMaterials[2].emissiveIntensity = 0.2;
    } else {
      this.scene.background = new THREE.Color(0x234168);
      this.scene.fog = new THREE.FogExp2(0x2a4d78, 0.0062);
      this.lights.hemi.color.setHex(0xcbd5f5);
      this.lights.hemi.groundColor.setHex(0x2c3a4f);
      this.lights.hemi.intensity = 0.92;
      this.lights.sun.color.setHex(0xffe7c2);
      this.lights.sun.intensity = 1.45;
      this.lights.treeWarm.intensity = 2.35;
      this.lights.treeRim.intensity = 1.0;
      this.starsMesh.visible = true;
      this.starsMesh.material.opacity = 0.5;
      this.windowGlowMaterials[0].emissiveIntensity = 0.12;
      this.windowGlowMaterials[1].emissiveIntensity = 0.34;
      if (this.windowGlowMaterials[2]) this.windowGlowMaterials[2].emissiveIntensity = 0.14;
    }
  }

  update(dt, elapsed) {
    if (this.snowSystem) {
      const pos = this.snowSystem.geometry.attributes.position.array;
      const vel = this.snowVelocities;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i] += (vel[i] + Math.sin(elapsed * 0.6 + i) * 0.18) * dt;
        pos[i + 1] -= vel[i + 1] * dt;
        pos[i + 2] += (vel[i + 2] + Math.cos(elapsed * 0.45 + i) * 0.15) * dt;
        if (pos[i + 1] < 0) {
          pos[i + 1] = 35;
          pos[i] = (Math.random() - 0.5) * 90;
          pos[i + 2] = (Math.random() - 0.5) * 80;
        }
      }
      this.snowSystem.geometry.attributes.position.needsUpdate = true;
    }
    if (this.starsMesh && this.starsMesh.visible) {
      this.starsMesh.rotation.y = elapsed * 0.005;
    }
  }
}
