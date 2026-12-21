// Stylized 3D Horizon Campus Environment — Built from 4 Architectural Reference Photos + Official Crest
// World origin (0, 0, 0) = center of the iconic White Round Planter Base at the entrance plaza

import * as THREE from 'three';

// Renders the REAL official Horizon Campus color crest onto the vertically fluted white facade panel!
function createOfficialFacadeLogoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1152;
  const ctx = canvas.getContext('2d');

  const drawFlutedWall = () => {
    ctx.fillStyle = '#F6F7F9';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Authentic architectural vertical fluting grooves matching photo #2
    for (let x = 14; x < canvas.width; x += 26) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.fillRect(x, 0, 3, canvas.height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fillRect(x + 3, 0, 2, canvas.height);
    }
  };

  drawFlutedWall();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  // Load the real official Horizon Campus color logo PNG
  const img = new Image();
  img.onload = () => {
    drawFlutedWall();
    // Draw the official crest cleanly in the upper-middle of the fluted wall (matching photo #1 & #2)
    const targetW = 460;
    const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
    const targetH = targetW * aspect;
    const dx = (canvas.width - targetW) / 2;
    const dy = 72;
    ctx.drawImage(img, dx, dy, targetW, targetH);
    tex.needsUpdate = true;
  };
  img.src = './assets/horizon-logo-color.png';

  return tex;
}

function createCobblestoneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808892';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 20;
  const cols = 20;
  const w = 512 / cols;
  const h = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 124 + Math.floor(Math.random() * 22);
      ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 6})`;
      ctx.fillRect(c * w + offset + 1, r * h + 1, w - 2, h - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(11, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Reflective blue-teal modern university glass (faithful to photo #2 low-angle shot!)
function createModernBlueGlassTexture(warmLit = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (warmLit) {
    grad.addColorStop(0, '#18374d');
    grad.addColorStop(0.45, '#2b4f66');
    grad.addColorStop(0.7, '#756445');
    grad.addColorStop(1, '#a98952');
  } else {
    grad.addColorStop(0, '#103b57');
    grad.addColorStop(0.45, '#1c638c');
    grad.addColorStop(0.75, '#277ba8');
    grad.addColorStop(1, '#123852');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Crisp diagonal sky reflection highlight
  ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(128, 8);
  ctx.lineTo(128, 66);
  ctx.lineTo(0, 108);
  ctx.closePath();
  ctx.fill();

  // Horizontal aluminum transom bar (visible in photo #2)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(0, 118, 128, 8);
  ctx.fillRect(0, 224, 128, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCartoonTree(scale = 1, variant = 0) {
  const group = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.92 });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.32 * scale, 2.2 * scale, 8),
    trunkMat
  );
  trunk.position.y = 1.1 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const greens = [0x358c38, 0x429e44, 0x2a7632, 0x4ea84b];
  const crownMat = new THREE.MeshStandardMaterial({
    color: greens[variant % greens.length],
    roughness: 0.85,
    flatShading: true,
  });
  const lightCrownMat = new THREE.MeshStandardMaterial({
    color: greens[(variant + 1) % greens.length],
    roughness: 0.82,
    flatShading: true,
  });

  [
    [0, 2.9, 0, 1.45],
    [-0.88, 2.45, 0.45, 1.05],
    [0.92, 2.5, -0.35, 1.08],
    [0.2, 2.4, 0.88, 0.96],
    [-0.45, 2.55, -0.82, 0.98],
    [0.08, 3.72, 0.08, 0.90],
  ].forEach(([x, y, z, r], i) => {
    const mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r * scale, 1),
      i % 2 === 0 ? crownMat : lightCrownMat
    );
    mesh.position.set(x * scale, y * scale, z * scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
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
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry((0.22 - i * 0.02) * scale, (0.26 - i * 0.02) * scale, segH, 7),
      trunkMat
    );
    seg.position.set(curX, curY + segH * 0.5, 0);
    seg.rotation.z = -0.045 * i;
    seg.castShadow = true;
    group.add(seg);
    curY += segH * 0.94;
    curX += 0.085 * i * scale;
  }

  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x378e3c,
    roughness: 0.8,
    flatShading: true,
    side: THREE.DoubleSide,
  });

  for (let f = 0; f < 7; f++) {
    const angle = (f / 7) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(curX, curY, 0);
    pivot.rotation.y = angle;

    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.42 * scale, 2.6 * scale, 4), frondMat);
    blade.scale.set(1, 1, 0.22);
    blade.rotation.z = -Math.PI * 0.38;
    blade.position.set(1.1 * scale, 0.22 * scale, 0);
    blade.castShadow = true;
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
      const d = 36;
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

    // Skip secondary rim PointLight on mobile to minimize per-pixel fragment shader cost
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

    // Distant Malabe apartments & Colombo skyline silhouettes from photo #4
    const cityMat = new THREE.MeshStandardMaterial({ color: 0x8b9db5, roughness: 0.88 });
    for (let i = 0; i < 16; i++) {
      const bw = 1.8 + (i % 3) * 1.1;
      const bh = 3.2 + ((i * 7) % 6) * 1.15;
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), cityMat);
      b.position.set(-56 + i * 7.8, bh * 0.5 - 0.2, -62 - (i % 4) * 4);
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

    const plazaBack = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.12, 10.0), plazaMat);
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

    // Clean Curved Driveway (front gatehouse intentionally omitted for clear tree view!)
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

    const whiteWallMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.52, metalness: 0.04 });
    const panelGridMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.56, metalness: 0.05 });
    const darkRoofDeckMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const galleryRecessMat = new THREE.MeshStandardMaterial({ color: 0x3f4752, roughness: 0.82 });
    const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0x7c3e2b, roughness: 0.68 });
    const crimsonRedMat = new THREE.MeshStandardMaterial({ color: 0xc41e2a, roughness: 0.36, metalness: 0.12 });
    const darkAluminumMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 });

    const blueGlassTex = createModernBlueGlassTexture(false);
    const warmGlassTex = createModernBlueGlassTexture(true);

    const blueGlassMat = new THREE.MeshStandardMaterial({
      map: blueGlassTex,
      roughness: 0.14,
      metalness: 0.55,
      emissive: new THREE.Color(0x0c344f),
      emissiveIntensity: 0.18,
    });
    const warmGlassMat = new THREE.MeshStandardMaterial({
      map: warmGlassTex,
      roughness: 0.16,
      metalness: 0.38,
      emissive: new THREE.Color(0xd99b43),
      emissiveIntensity: 0.34,
    });
    this.windowGlowMaterials.push(blueGlassMat, warmGlassMat);

    // =========================================================================
    // 1. MAIN CENTER-RIGHT WING (Refined from all 4 photos!)
    // Front wall sits cleanly at Z = -10.2
    // =========================================================================
    const mainW = 24.8;
    const mainH = 17.8;
    const mainD = 12.2;
    const mainX = -1.4;
    const mainZ = -16.3;
    const frontZ = mainZ + mainD / 2;

    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(mainW, mainH, mainD), whiteWallMat);
    mainBody.position.set(mainX, mainH / 2, mainZ);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    bldg.add(mainBody);

    // Dark rooftop solar/membrane deck visible from elevated drone angle (photo #4)
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(mainW - 1.6, 0.2, mainD - 2.0), darkRoofDeckMat);
    roofDeck.position.set(mainX, mainH + 1.32, mainZ);
    bldg.add(roofDeck);

    // Bold cantilevered crisp white roof parapet cornice
    const roofCornice = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.9, 1.4, mainD + 0.8), whiteWallMat);
    roofCornice.position.set(mainX, mainH + 0.62, mainZ + 0.25);
    roofCornice.castShadow = true;
    bldg.add(roofCornice);

    // 6th Floor Deep Recessed Charcoal Rooftop Gallery with warm wooden doors (matching photos #1 & #4!)
    const galleryBack = new THREE.Mesh(new THREE.BoxGeometry(mainW - 1.2, 1.75, 0.4), galleryRecessMat);
    galleryBack.position.set(mainX, mainH - 1.0, frontZ - 0.04);
    bldg.add(galleryBack);

    [-9.5, -5.0, -0.5, 4.0, 8.2].forEach((dx) => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.16), woodDoorMat);
      door.position.set(mainX + dx, mainH - 1.12, frontZ + 0.14);
      bldg.add(door);
    });

    // Crisp horizontal white lintel slab above the 5th-floor panoramic glass ribbon
    const upperSlab = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.35, 0.72, 0.48), whiteWallMat);
    upperSlab.position.set(mainX, 15.25, frontZ + 0.14);
    bldg.add(upperSlab);

    // 5th Floor Continuous Sky-Blue Reflective Panoramic Ribbon Window
    const ribbonW = mainW - 4.4;
    const ribbonGlass = new THREE.Mesh(new THREE.BoxGeometry(ribbonW, 2.05, 0.22), blueGlassMat);
    ribbonGlass.position.set(mainX - 1.4, 13.82, frontZ + 0.04);
    bldg.add(ribbonGlass);

    for (let m = -9; m <= 9; m++) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.08, 0.28), darkAluminumMat);
      mullion.position.set(mainX - 1.4 + m * 1.05, 13.82, frontZ + 0.06);
      bldg.add(mullion);
    }

    // Distinct square recessed corner glass bay on the right end of Floor 5 (matching photo #1!)
    const rightFifthBay = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.05, 0.22), blueGlassMat);
    rightFifthBay.position.set(mainX + mainW / 2 - 2.35, 13.82, frontZ + 0.04);
    bldg.add(rightFifthBay);

    // Crisp Architectural Horizontal Floor Slab Bands across Floors 2, 3, 4 (faithful to photo #2!)
    [3.85, 6.65, 9.45, 12.55].forEach((slabY) => {
      const hBand = new THREE.Mesh(new THREE.BoxGeometry(mainW - 3.6, 0.28, 0.28), panelGridMat);
      hBand.position.set(mainX - 1.5, slabY, frontZ + 0.1);
      bldg.add(hBand);
    });

    // Authentic 7-Bay Architectural Grid & Staggered Blue-Tinted Windows across Floors 2-4!
    // Exact staggered cadence observed in photo #1 & photo #2
    const winW = 0.78;
    const winH = 2.42;
    const winGeo = new THREE.BoxGeometry(winW, winH, 0.16);
    const frameGeo = new THREE.BoxGeometry(winW + 0.14, winH + 0.12, 0.12);

    const floorCenters = [5.25, 8.05, 10.85];
    const bayPatterns = [
      // Each bay specifies horizontal offsets per floor (matching photo's staggered clusters)
      [[-0.45, 0.45], [-0.45, 0.45], [-0.45, 0.45]],
      [[-0.35], [-0.35, 0.55], [-0.35, 0.55]],
      [[-0.55, 0.45], [-0.55, 0.45], [0.45]],
      [[0.1], [-0.55, 0.35], [-0.55, 0.35]],
      [[-0.45, 0.45], [-0.45, 0.45], [-0.45, 0.45]],
      [[-0.35, 0.55], [0.55], [-0.35, 0.55]],
    ];

    for (let bay = 0; bay < 6; bay++) {
      const bayX = mainX - 9.6 + bay * 3.1;

      // Crisp vertical structural column strip forming the photo's rectangular facade grid!
      const vStrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 9.0, 0.28), whiteWallMat);
      vStrip.position.set(bayX - 1.55, 8.2, frontZ + 0.1);
      bldg.add(vStrip);

      floorCenters.forEach((fy, fIdx) => {
        const offsets = bayPatterns[bay][fIdx];
        offsets.forEach((ox, oIdx) => {
          const wx = bayX + ox;
          const isWarm = (bay + fIdx + oIdx) % 7 === 0;

          const frame = new THREE.Mesh(frameGeo, darkAluminumMat);
          frame.position.set(wx, fy, frontZ + 0.03);
          bldg.add(frame);

          const pane = new THREE.Mesh(winGeo, isWarm ? warmGlassMat : blueGlassMat);
          pane.position.set(wx, fy, frontZ + 0.06);
          bldg.add(pane);
        });
      });
    }

    // Crisp wide white solid corner pier on the right front (between staggered windows & right corner glass)
    const rightCornerPier = new THREE.Mesh(new THREE.BoxGeometry(2.8, 12.6, 0.25), whiteWallMat);
    rightCornerPier.position.set(mainX + mainW / 2 - 2.3, 6.3, frontZ + 0.06);
    bldg.add(rightCornerPier);

    // Far-Right Corner Stairwell / Balcony Blue Glass Stack wrapping the right facade (visible in photo #4!)
    for (let f = 0; f < 5; f++) {
      const fy = 4.9 + f * 2.75;
      const frontWrap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.15, 0.22), blueGlassMat);
      frontWrap.position.set(mainX + mainW / 2 - 0.55, fy, frontZ + 0.05);
      bldg.add(frontWrap);

      const sideWrap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.15, 3.2), blueGlassMat);
      sideWrap.position.set(mainX + mainW / 2 + 0.05, fy, frontZ - 1.9);
      bldg.add(sideWrap);
    }

    // Ground floor recessed storefront glass to the left of the crimson entrance canopy
    const leftGroundGlass = new THREE.Mesh(new THREE.BoxGeometry(10.8, 3.25, 0.24), blueGlassMat);
    leftGroundGlass.position.set(mainX - 6.8, 1.75, frontZ - 0.14);
    bldg.add(leftGroundGlass);

    // =========================================================================
    // 2. ICONIC CRIMSON RED ARCHITECTURAL ENTRANCE PORTAL CANOPY (Bottom-Right)
    // =========================================================================
    const canopyGroup = new THREE.Group();
    const canopyFrontZ = frontZ + 1.55; // ~ -8.65

    const redFascia = new THREE.Mesh(new THREE.BoxGeometry(14.4, 1.25, 2.7), crimsonRedMat);
    redFascia.position.set(4.1, 3.95, canopyFrontZ);
    redFascia.castShadow = true;
    canopyGroup.add(redFascia);

    const redReturn = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.25, 6.2), crimsonRedMat);
    redReturn.position.set(10.65, 3.95, canopyFrontZ - 2.9);
    redReturn.castShadow = true;
    canopyGroup.add(redReturn);

    const redPier = new THREE.Mesh(new THREE.BoxGeometry(1.05, 4.1, 2.5), crimsonRedMat);
    redPier.position.set(-2.55, 2.05, canopyFrontZ);
    redPier.castShadow = true;
    canopyGroup.add(redPier);

    // Main glass lobby entrance doors
    const lobbyBackdrop = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.35, 0.2), warmGlassMat);
    lobbyBackdrop.position.set(3.2, 1.75, frontZ + 0.08);
    canopyGroup.add(lobbyBackdrop);

    for (let d = -3; d <= 3; d++) {
      const doorMullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.4, 0.34), darkAluminumMat);
      doorMullion.position.set(3.2 + d * 1.48, 1.75, frontZ + 0.16);
      canopyGroup.add(doorMullion);
    }
    const transom = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.14, 0.34), darkAluminumMat);
    transom.position.set(3.2, 2.65, frontZ + 0.16);
    canopyGroup.add(transom);

    const step1 = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.18, 2.1), panelGridMat);
    step1.position.set(3.2, 0.09, frontZ + 1.05);
    step1.receiveShadow = true;
    canopyGroup.add(step1);

    // Subtle warm soffit downlights tucked beneath the red canopy
    const bulbGeo = new THREE.SphereGeometry(0.06, 6, 6);
    const warmLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 12; i++) {
      const downlight = new THREE.Mesh(bulbGeo, warmLightMat);
      downlight.position.set(-1.6 + i * 1.02, 3.31, canopyFrontZ + 0.65);
      canopyGroup.add(downlight);
    }

    bldg.add(canopyGroup);

    // =========================================================================
    // 3. RECESSED LOUVERED GLASS ATRIUM CONNECTOR (Center-Left)
    // =========================================================================
    const atriumX = -16.2;
    const atriumZ = -16.3;
    const atriumBody = new THREE.Mesh(new THREE.BoxGeometry(5.0, 16.6, 10.6), blueGlassMat);
    atriumBody.position.set(atriumX, 8.3, atriumZ);
    atriumBody.castShadow = true;
    bldg.add(atriumBody);

    for (let l = 0; l < 13; l++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.18, 0.72), whiteWallMat);
      fin.position.set(atriumX, 4.15 + l * 0.96, atriumZ + 5.45);
      fin.castShadow = true;
      bldg.add(fin);
    }
    for (let v = -1; v <= 1; v++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.2, 12.6, 0.58), whiteWallMat);
      rib.position.set(atriumX + v * 1.55, 9.8, atriumZ + 5.38);
      bldg.add(rib);
    }

    const sideCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.7, 3.0), panelGridMat);
    sideCanopy.position.set(atriumX, 3.45, atriumZ + 6.45);
    sideCanopy.castShadow = true;
    bldg.add(sideCanopy);

    // =========================================================================
    // 4. LEFT VERTICAL TOWER WING (Official Horizon Campus Crest + Red Blade!)
    // =========================================================================
    const towerW = 9.4;
    const towerH = 16.4;
    const towerD = 13.0;
    const towerX = -23.3;
    const towerZ = -12.6;
    const towerFrontZ = towerZ + towerD / 2;

    const towerBody = new THREE.Mesh(new THREE.BoxGeometry(towerW, towerH, towerD), whiteWallMat);
    towerBody.position.set(towerX, towerH / 2, towerZ);
    towerBody.castShadow = true;
    towerBody.receiveShadow = true;
    bldg.add(towerBody);

    // REAL Official Horizon Campus Crest on vertically fluted white facade panel!
    const officialLogoTex = createOfficialFacadeLogoTexture();
    const logoPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(5.85, 14.2),
      new THREE.MeshStandardMaterial({ map: officialLogoTex, roughness: 0.48, metalness: 0.03 })
    );
    logoPanel.position.set(towerX + 0.35, 8.6, towerFrontZ + 0.07);
    bldg.add(logoPanel);

    // Iconic Bold Crimson Red L-Shaped Architectural Frame rising above & angling back over rooftop!
    const redPillar = new THREE.Mesh(new THREE.BoxGeometry(1.18, towerH + 2.45, 1.48), crimsonRedMat);
    redPillar.position.set(towerX - towerW / 2 + 1.15, (towerH + 2.45) / 2, towerFrontZ + 0.14);
    redPillar.castShadow = true;
    bldg.add(redPillar);

    const redTopArch = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.08, 1.48), crimsonRedMat);
    redTopArch.position.set(towerX - towerW / 2 + 3.85, towerH + 1.98, towerFrontZ - 0.18);
    redTopArch.castShadow = true;
    bldg.add(redTopArch);

    // Flanking vertical blue reflective window columns on left & right of white fluted crest wall
    for (let f = 0; f < 5; f++) {
      const wy = 2.7 + f * 2.8;
      const rightCol = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.1, 0.22), f === 2 ? warmGlassMat : blueGlassMat);
      rightCol.position.set(towerX + towerW / 2 - 0.78, wy, towerFrontZ + 0.07);
      bldg.add(rightCol);

      const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.1, 0.22), blueGlassMat);
      leftCol.position.set(towerX - towerW / 2 + 0.34, wy, towerFrontZ + 0.07);
      bldg.add(leftCol);
    }

    // Lush Green Rooftop Garden Hedge lining the Left Tower Parapet
    const roofHedgeMat = new THREE.MeshStandardMaterial({ color: 0x267334, roughness: 0.88, flatShading: true });
    const hedgeF = new THREE.Mesh(new THREE.BoxGeometry(towerW - 0.5, 0.72, 1.1), roofHedgeMat);
    hedgeF.position.set(towerX, towerH + 0.36, towerFrontZ - 0.6);
    bldg.add(hedgeF);

    const hedgeS = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, towerD - 1.2), roofHedgeMat);
    hedgeS.position.set(towerX + towerW / 2 - 0.6, towerH + 0.36, towerZ);
    bldg.add(hedgeS);

    // Recessed white rooftop pavilion behind left tower garden (visible in photo #1 & #4)
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.35, 6.8), whiteWallMat);
    penthouse.position.set(-20.4, towerH + 1.18, -18.5);
    penthouse.castShadow = true;
    bldg.add(penthouse);

    this.root.add(bldg);
  }

  buildWhiteRoundBase() {
    const baseGroup = new THREE.Group();

    const whitePlasterMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.04 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.36 });

    const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 3.02, 0.72, 56), whitePlasterMat);
    wall.position.y = 0.36;
    wall.castShadow = true;
    wall.receiveShadow = true;
    baseGroup.add(wall);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.13, 14, 64), whitePlasterMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.72;
    rim.castShadow = true;
    rim.receiveShadow = true;
    baseGroup.add(rim);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.18, 3.26, 0.12, 56), trimMat);
    plinth.position.y = 0.06;
    plinth.receiveShadow = true;
    baseGroup.add(plinth);

    const snowBed = new THREE.Mesh(
      new THREE.CylinderGeometry(2.78, 2.78, 0.16, 48),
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
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;
    wallGroup.add(baseWall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(36, 0.42, 0.12), darkRailMat);
    rail.position.y = 1.4;
    wallGroup.add(rail);

    for (let i = -8; i <= 8; i++) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.8, 0.44), whiteMat);
      col.position.set(i * 2.2, 0.9, 0);
      col.castShadow = true;
      wallGroup.add(col);
    }
    this.root.add(wallGroup);

    // Sleek Row of 6 Silver Campus Flagpoles (seen clearly in photo #2 & photo #4!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.25, metalness: 0.85 });
    for (let i = 0; i < 6; i++) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 6.2, 8), poleMat);
      pole.position.set(-14.5 + i * 1.15, 3.1, 6.8 - i * 0.25);
      pole.castShadow = true;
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
      const curb = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.14, 0.26, 24), curbMat);
      curb.position.set(x, 0.13, z);
      curb.receiveShadow = true;
      this.root.add(curb);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const dist = r * 0.48;
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62 + (i % 2) * 0.22, 1), bushMat);
        bush.position.set(x + Math.cos(a) * dist, 0.62, z + Math.sin(a) * dist);
        bush.castShadow = true;
        this.root.add(bush);
      }
    });

    [
      [15.2, 9.2, 1.45, 0],
      [17.8, 3.5, 1.35, 1],
      [16.2, -4.2, 1.35, 2],
      [17.0, -12.0, 1.55, 3],
      [20.2, -19.5, 1.65, 0],
      [-14.2, 2.2, 1.15, 1],
      [-18.0, 5.2, 1.25, 0],
      [-23.5, 4.4, 1.2, 2],
      [-29.2, 2.8, 1.45, 3],
      [-34.5, -3.5, 1.65, 0],
      [-36.0, -11.5, 1.8, 1],
      [-33.5, -20.0, 1.75, 2],
      [-20.0, -29.0, 1.95, 1],
      [-6.0, -30.5, 2.05, 0],
      [8.5, -29.0, 1.9, 2],
      [23.5, -24.5, 1.85, 3],
      [25.0, 13.0, 1.6, 1],
      [-32.5, 12.0, 1.45, 0],
    ].forEach(([x, z, s, v]) => {
      const t = createCartoonTree(s, v);
      t.position.set(x, 0, z);
      t.rotation.y = x * 0.7 + z * 0.3;
      this.root.add(t);
    });

    [
      [20.4, -6.5, 1.3],
      [23.8, -15.0, 1.45],
      [-32.2, -7.8, 1.35],
      [-37.2, -16.0, 1.4],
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
    const count = this.isMobile ? 340 : 880;
    const positions = new Float32Array(count * 3);
    this.snowVelocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 36;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80;

      this.snowVelocities[i * 3 + 0] = (Math.random() - 0.5) * 0.35;
      this.snowVelocities[i * 3 + 1] = 0.65 + Math.random() * 0.85;
      this.snowVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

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
      this.windowGlowMaterials[0].emissiveIntensity = 0.08;
      this.windowGlowMaterials[1].emissiveIntensity = 0.14;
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
      this.windowGlowMaterials[0].emissiveIntensity = 0.2;
      this.windowGlowMaterials[1].emissiveIntensity = 0.65;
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
      this.windowGlowMaterials[0].emissiveIntensity = 0.14;
      this.windowGlowMaterials[1].emissiveIntensity = 0.38;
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
