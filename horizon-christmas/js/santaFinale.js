// Silky-Smooth Cinematic Christmas Finale — Continuous Centripetal Splines + Quaternion Slerp Motion
// + Sculpted 3D Santa's Sleigh & 4 Animated Reindeer (Rudolph Leading!) + Golden Stardust Trail
// + Live Visitor Playback + Admin-Only 9:16 Video Exporters (Full Santa Finale AND Clean Raw Tree Footage for AI Editing!)

import * as THREE from 'three';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function smootherstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function fadeBell(t, inStart, inEnd, outStart, outEnd) {
  if (t <= inStart || t >= outEnd) return 0;
  if (t < inEnd) return smoothstep(inStart, inEnd, t);
  if (t > outStart) return 1 - smoothstep(outStart, outEnd, t);
  return 1;
}

function loadImageSafe(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export class SantaFinaleController {
  constructor(app) {
    this.app = app;
    this.scene = app.scene;

    this.TOTAL_DURATION = 20.0;
    this.isPlaying = false;
    this.isRecording = false;
    this.elapsed = 0;
    this.boardedTriggered = false;
    this.landedTriggered = false;
    this.onCompleteCb = null;

    // Root container for Sleigh + 4 Reindeer
    this.sleighRoot = new THREE.Group();
    this.sleighRoot.visible = false;
    this.scene.add(this.sleighRoot);

    this.seatedSanta = null;
    this.seatedRightArm = null;
    this.reindeerList = [];
    this.rudolphHalo = null;

    // Smooth blended animation states (zero snaps!)
    this.gallopBlend = 0;
    this.bankBlend = 0;
    this.smoothCamPos = new THREE.Vector3();
    this.smoothCamTarget = new THREE.Vector3();
    this.camInitialized = false;
    this.sleighQuatInitialized = false;

    // Golden Magic Stardust Flight Trail
    this.trailCount = 150;
    this.trailPositions = new Float32Array(this.trailCount * 3);
    this.trailAges = new Float32Array(this.trailCount);
    this.trailCursor = 0;
    this.trailAccum = 0;
    this.trailPoints = null;

    // Parked coordinates beside Santa & Tree — aligned tangentially with BOTH landing & takeoff!
    this.parkedPos = new THREE.Vector3(-6.4, 0.08, 6.2);
    // Forward direction at parked spot points smoothly across the front courtyard (+0.92, 0, +0.39) -> yaw ≈ 1.17 rad
    this.parkedForward = new THREE.Vector3(0.92, 0, 0.39).normalize();
    this.parkedQuat = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().lookAt(
        new THREE.Vector3(0, 0, 0),
        this.parkedForward.clone().negate(), // Three.js Object3D faces +Z when lookAt receives negated forward for Matrix4.lookAt
        new THREE.Vector3(0, 1, 0)
      )
    );

    // 1. CONTINUOUS CENTRIPETAL DESCENT SPLINE — enters tangentially into parkedPos along parkedForward!
    this.descentCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-26.0, 21.5, -6.0),
        new THREE.Vector3(-21.5, 14.5, 3.2),
        new THREE.Vector3(-16.0, 7.2, 6.8),
        new THREE.Vector3(-11.2, 2.2, 5.2),
        new THREE.Vector3(-8.4, 0.45, 5.45),
        this.parkedPos.clone(),
      ],
      false,
      'centripetal'
    );

    // 2. CONTINUOUS CENTRIPETAL TAKEOFF -> FULL 360° TREE ORBIT -> STARRY SKY EXIT SPLINE!
    // Begins straight along parkedForward from parkedPos -> zero rotation jump on liftoff!
    this.takeoffOrbitExitCurve = new THREE.CatmullRomCurve3(
      [
        this.parkedPos.clone(),
        new THREE.Vector3(-3.4, 0.72, 7.45),
        new THREE.Vector3(1.2, 2.2, 7.6),
        new THREE.Vector3(5.8, 3.8, 4.8),
        new THREE.Vector3(6.8, 5.3, -1.6),
        new THREE.Vector3(2.4, 6.7, -6.4),
        new THREE.Vector3(-4.6, 7.9, -4.6),
        new THREE.Vector3(-6.8, 9.2, 1.6),
        new THREE.Vector3(-2.6, 10.6, 6.4),
        new THREE.Vector3(4.2, 12.6, 4.4),
        new THREE.Vector3(10.8, 17.0, -1.8),
        new THREE.Vector3(19.0, 25.0, -11.0),
        new THREE.Vector3(29.0, 36.0, -22.0),
      ],
      false,
      'centripetal'
    );

    // 3. SINGLE CONTINUOUS STEADICAM CAMERA SPLINES (Zero abrupt stops or velocity kinks!)
    this.portraitCamPosCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-14.5, 11.4, 29.0), // 0.0: Horizon Campus logo building + snowy tree establishing
        new THREE.Vector3(-9.0, 9.6, 27.5),   // 0.16: Sweeping toward courtyard as sleigh descends
        new THREE.Vector3(-2.6, 6.2, 25.2),   // 0.34: Arriving as sleigh touches down near Santa
        new THREE.Vector3(-0.6, 4.5, 22.8),   // 0.50: Parked hero framing (Sleigh + 4 Reindeer + Santa + Tree!)
        new THREE.Vector3(0.4, 4.8, 22.4),    // 0.60: Gentle hold as Santa boards
        new THREE.Vector3(-4.8, 6.4, 24.4),   // 0.74: Smooth orbit pull-back watching 360° circle around tree
        new THREE.Vector3(-7.4, 7.6, 23.8),   // 0.86: Watching sleigh climb past Top Star
        new THREE.Vector3(0.6, 6.3, 20.8),    // 1.00: Peaceful final framing on glowing tree + snow
      ],
      false,
      'centripetal'
    );

    this.portraitCamTargetCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-12.5, 8.8, -5.2),
        new THREE.Vector3(-7.5, 6.8, -0.5),
        new THREE.Vector3(-4.8, 4.8, 2.5),
        new THREE.Vector3(-4.0, 4.4, 2.4),
        new THREE.Vector3(-2.6, 4.8, 1.8),
        new THREE.Vector3(0.0, 6.1, 0.0),
        new THREE.Vector3(0.4, 7.8, 0.0),
        new THREE.Vector3(0.0, 5.8, 0.0),
      ],
      false,
      'centripetal'
    );

    this.wideCamPosCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-11.0, 12.2, 29.0),
        new THREE.Vector3(-5.5, 9.2, 25.0),
        new THREE.Vector3(1.2, 5.2, 20.5),
        new THREE.Vector3(0.6, 4.0, 17.6),
        new THREE.Vector3(0.2, 4.6, 18.2),
        new THREE.Vector3(-4.5, 6.4, 20.5),
        new THREE.Vector3(-6.2, 7.4, 20.2),
        new THREE.Vector3(1.2, 6.2, 18.2),
      ],
      false,
      'centripetal'
    );

    this.wideCamTargetCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-8.5, 8.2, -4.0),
        new THREE.Vector3(-5.0, 6.4, 0.0),
        new THREE.Vector3(-4.0, 4.6, 2.4),
        new THREE.Vector3(-3.8, 4.2, 2.6),
        new THREE.Vector3(-2.2, 4.8, 1.6),
        new THREE.Vector3(0.0, 6.0, 0.0),
        new THREE.Vector3(0.3, 7.6, 0.0),
        new THREE.Vector3(0.0, 5.7, 0.0),
      ],
      false,
      'centripetal'
    );

    // Scratch math objects
    this._pos = new THREE.Vector3();
    this._tangent = new THREE.Vector3();
    this._camPos = new THREE.Vector3();
    this._camTarget = new THREE.Vector3();
    this._targetQuat = new THREE.Quaternion();
    this._rollQuat = new THREE.Quaternion();
    this._up = new THREE.Vector3(0, 1, 0);
    this._zAxis = new THREE.Vector3(0, 0, 1);
    this._lookMat = new THREE.Matrix4();

    // Preload white crest for crisp 9:16 recorded Finale video overlays
    this.logoImg = null;
    loadImageSafe('./assets/horizon-logo-white.png').then((img) => {
      this.logoImg = img;
    });

    this.buildSleighAndReindeer();
    this.buildMagicTrail();
  }

  // =========================================================================
  // 1. SCULPTED 3D SANTA'S SLEIGH + SEATED SANTA + 4 ANIMATED REINDEER
  // =========================================================================
  buildSleighAndReindeer() {
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x9e1b29, roughness: 0.34, metalness: 0.14 });
    const darkRedMat = new THREE.MeshStandardMaterial({ color: 0x6e101c, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd9ad56,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x52390c),
      emissiveIntensity: 0.22,
    });
    const furWhite = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.9 });
    const leatherBlack = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.48 });
    const skinWarm = new THREE.MeshStandardMaterial({ color: 0xf2c2a2, roughness: 0.65 });
    const burlapMat = new THREE.MeshStandardMaterial({ color: 0xa47b52, roughness: 0.9 });

    const sleigh = new THREE.Group();
    sleigh.position.set(0, 0, -0.5);

    // Curved Brushed-Gold Steel Runners
    [-0.68, 0.68].forEach((rx) => {
      const runnerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, 0.08, -1.45),
        new THREE.Vector3(rx, 0.06, -0.4),
        new THREE.Vector3(rx, 0.06, 0.85),
        new THREE.Vector3(rx, 0.24, 1.48),
        new THREE.Vector3(rx, 0.66, 1.72),
        new THREE.Vector3(rx, 0.82, 1.44),
      ]);
      sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 28, 0.048, 8, false), goldMat));

      [-0.9, 0.05, 0.85].forEach((sz) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.42, 8), goldMat);
        strut.position.set(rx, 0.27, sz);
        sleigh.add(strut);
      });
    });

    [-0.85, 0.8].forEach((cz) => {
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.38, 8), goldMat);
      cross.rotation.z = Math.PI / 2;
      cross.position.set(0, 0.28, cz);
      sleigh.add(cross);
    });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 2.3), darkRedMat);
    floor.position.set(0, 0.48, 0.0);
    sleigh.add(floor);

    [-0.66, 0.66].forEach((sx) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.68, 2.18), crimsonMat);
      side.position.set(sx, 0.86, -0.02);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 2.26), goldMat);
      rail.position.set(sx, 1.21, -0.02);
      const lanGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xffe49c })
      );
      lanGlow.position.set(sx * 1.12, 1.24, 0.92);
      const lanCap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.12, 6), goldMat);
      lanCap.position.set(sx * 1.12, 1.35, 0.92);
      sleigh.add(side, rail, lanGlow, lanCap);
    });

    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.84, 0.12), crimsonMat);
    dash.position.set(0, 0.9, 1.08);
    dash.rotation.x = 0.28;
    const dashGold = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.44, 12), goldMat);
    dashGold.rotation.z = Math.PI / 2;
    dashGold.position.set(0, 1.3, 1.22);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.08, 0.14), crimsonMat);
    back.position.set(0, 1.06, -1.08);
    back.rotation.x = -0.18;
    const backTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.44, 12), goldMat);
    backTrim.rotation.z = Math.PI / 2;
    backTrim.position.set(0, 1.59, -1.18);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 0.72), darkRedMat);
    seat.position.set(0, 0.66, -0.08);
    sleigh.add(dash, dashGold, back, backTrim, seat);

    // Overflowing Gift Sack
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 12), burlapMat);
    sack.scale.set(1.12, 1.08, 0.82);
    sack.position.set(0, 1.05, -0.74);
    sleigh.add(sack);

    [
      [-0.28, 1.42, -0.72, 0x166534, 0xd9ad56],
      [0.24, 1.45, -0.68, 0x1e3a5f, 0xf8fafc],
      [0.0, 1.52, -0.78, 0xc9973e, 0x9e1b29],
    ].forEach(([gx, gy, gz, col, rib]) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.26, 0.26),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
      );
      box.position.set(gx, gy, gz);
      box.rotation.set(0.18, gx * 1.4, -0.12);
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.29, 0.27, 0.06),
        new THREE.MeshStandardMaterial({ color: rib, roughness: 0.3, metalness: 0.6 })
      );
      box.add(ribbon);
      sleigh.add(box);
    });

    // Seated Santa inside the Sleigh
    const seated = new THREE.Group();
    seated.position.set(0, 0.78, 0.06);
    seated.visible = false;

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), crimsonMat);
    torso.scale.set(1.0, 1.05, 0.92);
    torso.position.y = 0.38;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.048, 8, 22), leatherBlack);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.24;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.06), goldMat);
    buckle.position.set(0, 0.24, 0.42);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 8, 20), furWhite);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.72;
    seated.add(torso, belt, buckle, collar);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), skinWarm);
    head.position.y = 0.96;
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 12), furWhite);
    beard.scale.set(1.05, 1.1, 0.8);
    beard.position.set(0, 0.8, 0.14);
    const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.062, 8, 20), furWhite);
    hatBrim.rotation.x = Math.PI / 2 - 0.1;
    hatBrim.position.set(0, 1.14, -0.02);
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.52, 14), crimsonMat);
    hatCone.position.set(0.06, 1.36, -0.05);
    hatCone.rotation.z = -0.32;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), furWhite);
    pom.position.set(0.22, 1.55, -0.08);
    seated.add(head, beard, hatBrim, hatCone, pom);

    const rArm = new THREE.Group();
    rArm.position.set(-0.38, 0.65, 0.06);
    const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.36, 5, 10), crimsonMat);
    rSleeve.position.set(-0.08, 0.2, 0.04);
    rSleeve.rotation.z = 0.35;
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), leatherBlack);
    rHand.position.set(-0.16, 0.42, 0.06);
    rArm.add(rSleeve, rHand);
    seated.add(rArm);
    this.seatedRightArm = rArm;

    const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.36, 5, 10), crimsonMat);
    lSleeve.position.set(0.38, 0.52, 0.24);
    lSleeve.rotation.x = Math.PI / 2 - 0.25;
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), leatherBlack);
    lHand.position.set(0.38, 0.52, 0.48);
    seated.add(lSleeve, lHand);

    sleigh.add(seated);
    this.seatedSanta = seated;
    this.sleighRoot.add(sleigh);

    // Team of 4 Prancing 3D Reindeer (Rudolph Leading Front-Right!)
    [
      { x: -0.62, z: 2.15, phase: 0.0, isRudolph: false },
      { x: 0.62,  z: 2.15, phase: 1.5, isRudolph: false },
      { x: -0.62, z: 4.05, phase: 0.8, isRudolph: false },
      { x: 0.62,  z: 4.05, phase: 2.3, isRudolph: true },
    ].forEach((cfg) => {
      const deer = this.buildSingleReindeer(cfg.isRudolph);
      deer.group.position.set(cfg.x, 0, cfg.z);
      this.sleighRoot.add(deer.group);
      this.reindeerList.push({ ...deer, basePos: new THREE.Vector3(cfg.x, 0, cfg.z), phase: cfg.phase });

      const reinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cfg.x * 0.55, 1.12, 0.72),
        new THREE.Vector3(cfg.x * 0.88, 0.88, (0.72 + cfg.z) * 0.52),
        new THREE.Vector3(cfg.x, 1.06, cfg.z + 0.35),
      ]);
      this.sleighRoot.add(new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 14, 0.016, 5, false), goldMat));
    });
  }

  buildSingleReindeer(isRudolph = false) {
    const g = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0x7c4f2b, roughness: 0.8 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xcba57c, roughness: 0.82 });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xa61c2b, roughness: 0.45 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd9ad56,
      roughness: 0.28,
      metalness: 0.8,
      emissive: new THREE.Color(0x52390c),
      emissiveIntensity: 0.2,
    });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.72, 6, 12), furMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.84, 0);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.5), redMat);
    blanket.position.set(0, 0.96, -0.02);
    const blanketTrim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.52), goldMat);
    blanketTrim.position.set(0, 0.84, -0.02);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), bellyMat);
    tail.position.set(0, 0.94, -0.56);
    g.add(body, blanket, blanketTrim, tail);

    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 1.0, 0.42);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.46, 10), furMat);
    neck.position.set(0, 0.18, 0.08);
    neck.rotation.x = 0.32;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 8, 16), redMat);
    collar.rotation.x = Math.PI / 2 + 0.3;
    collar.position.set(0, 0.04, 0.03);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), goldMat);
    bell.position.set(0, -0.04, 0.16);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), furMat);
    head.scale.set(0.9, 0.95, 1.2);
    head.position.set(0, 0.42, 0.22);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), bellyMat);
    muzzle.position.set(0, 0.37, 0.38);
    neckPivot.add(neck, collar, bell, head, muzzle);

    const noseMat = isRudolph ? new THREE.MeshBasicMaterial({ color: 0xff2b3d }) : hoofMat;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(isRudolph ? 0.062 : 0.042, 10, 10), noseMat);
    nose.position.set(0, 0.39, 0.47);
    neckPivot.add(nose);

    if (isRudolph) {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d');
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255, 65, 85, 0.95)');
      grad.addColorStop(0.4, 'rgba(255, 35, 55, 0.45)');
      grad.addColorStop(1, 'rgba(255, 20, 40, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: new THREE.CanvasTexture(c),
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.set(0, 0.39, 0.5);
      halo.scale.set(0.7, 0.7, 1);
      neckPivot.add(halo);
      this.rudolphHalo = halo;
    }

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), hoofMat);
      eye.position.set(side * 0.11, 0.46, 0.31);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), furMat);
      ear.scale.set(1.3, 0.5, 0.5);
      ear.position.set(side * 0.17, 0.51, 0.15);
      ear.rotation.z = side * 0.35;
      const aMain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.38, 6), goldMat);
      aMain.position.set(side * 0.13, 0.68, 0.16);
      aMain.rotation.z = -side * 0.36;
      aMain.rotation.x = -0.15;
      const aTine = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.18, 6), goldMat);
      aTine.position.set(side * 0.21, 0.73, 0.21);
      aTine.rotation.z = -side * 0.95;
      neckPivot.add(eye, ear, aMain, aTine);
    });

    g.add(neckPivot);

    const legs = [];
    [
      { x: -0.16, z: 0.36, isFront: true },
      { x: 0.16,  z: 0.36, isFront: true },
      { x: -0.16, z: -0.36, isFront: false },
      { x: 0.16,  z: -0.36, isFront: false },
    ].forEach((lp) => {
      const pivot = new THREE.Group();
      pivot.position.set(lp.x, 0.72, lp.z);
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.66, 8), furMat);
      legMesh.position.y = -0.33;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.1, 8), hoofMat);
      hoof.position.y = -0.66;
      pivot.add(legMesh, hoof);
      g.add(pivot);
      legs.push({ pivot, isFront: lp.isFront });
    });

    return { group: g, neckPivot, legs };
  }

  buildMagicTrail() {
    for (let i = 0; i < this.trailCount; i++) {
      this.trailPositions[i * 3 + 0] = 0;
      this.trailPositions[i * 3 + 1] = -999;
      this.trailPositions[i * 3 + 2] = 0;
      this.trailAges[i] = 99;
    }

    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 250, 224, 1)');
    g.addColorStop(0.35, 'rgba(251, 211, 118, 0.75)');
    g.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));

    this.trailPoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xffe49c,
        map: new THREE.CanvasTexture(c),
        size: 0.62,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.trailPoints.frustumCulled = false;
    this.trailPoints.visible = false;
    this.scene.add(this.trailPoints);
  }

  resetTrail() {
    for (let i = 0; i < this.trailCount; i++) {
      this.trailPositions[i * 3 + 1] = -999;
      this.trailAges[i] = 99;
    }
    this.trailPoints.geometry.attributes.position.needsUpdate = true;
  }

  emitTrailSparkle(worldPos) {
    for (let n = 0; n < 2; n++) {
      const idx = this.trailCursor;
      this.trailCursor = (this.trailCursor + 1) % this.trailCount;
      this.trailPositions[idx * 3 + 0] = worldPos.x + (Math.random() - 0.5) * 0.8;
      this.trailPositions[idx * 3 + 1] = worldPos.y + 0.32 + (Math.random() - 0.5) * 0.45;
      this.trailPositions[idx * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.8;
      this.trailAges[idx] = 0;
    }
  }

  updateTrail(dt, isFlying) {
    if (isFlying) {
      this.trailAccum += dt;
      while (this.trailAccum >= 0.024) {
        this.trailAccum -= 0.024;
        this.emitTrailSparkle(this.sleighRoot.position);
      }
    }
    for (let i = 0; i < this.trailCount; i++) {
      if (this.trailAges[i] < 2.2) {
        this.trailAges[i] += dt;
        this.trailPositions[i * 3 + 1] -= 0.38 * dt;
        if (this.trailAges[i] >= 2.2) {
          this.trailPositions[i * 3 + 1] = -999;
        }
      }
    }
    this.trailPoints.geometry.attributes.position.needsUpdate = true;
  }

  // Smooth quaternion helper: orients sleigh +Z cleanly along a tangent vector with gentle bank (ZERO gimbal flips!)
  computeSleighTargetQuat(tangentVec, bankAngleRad, outQuat) {
    const dir = tangentVec.clone();
    // Damp vertical pitch slightly so the sleigh stays graceful & level rather than nose-diving steeply
    dir.y *= 0.62;
    if (dir.lengthSq() < 1e-6) {
      outQuat.copy(this.parkedQuat);
      return outQuat;
    }
    dir.normalize();
    // Matrix4.lookAt(eye, target, up) maps -Z toward target; negating dir maps +Z (sleigh forward) cleanly along dir!
    this._lookMat.lookAt(new THREE.Vector3(0, 0, 0), dir.negate(), this._up);
    outQuat.setFromRotationMatrix(this._lookMat);
    if (Math.abs(bankAngleRad) > 0.0005) {
      this._rollQuat.setFromAxisAngle(this._zAxis, bankAngleRad);
      outQuat.multiply(this._rollQuat);
    }
    return outQuat;
  }

  // =========================================================================
  // 2. SILKY-SMOOTH CONTINUOUS CHOREOGRAPHY EVALUATOR
  // =========================================================================
  evaluateChoreography(t, dt, camera, isPortrait9x16, cleanMode = false) {
    const app = this.app;

    // --- A. SILKY-SMOOTH STEADICAM CAMERA (ONE continuous spline across 0 -> TOTAL_DURATION!) ---
    const camU = smootherstep(t / this.TOTAL_DURATION);
    const posCurve = isPortrait9x16 ? this.portraitCamPosCurve : this.wideCamPosCurve;
    const tgtCurve = isPortrait9x16 ? this.portraitCamTargetCurve : this.wideCamTargetCurve;

    posCurve.getPointAt(camU, this._camPos);
    tgtCurve.getPointAt(camU, this._camTarget);

    if (!this.camInitialized) {
      this.smoothCamPos.copy(this._camPos);
      this.smoothCamTarget.copy(this._camTarget);
      this.camInitialized = true;
    } else {
      const k = 1 - Math.exp(-dt * 5.2);
      this.smoothCamPos.lerp(this._camPos, k);
      this.smoothCamTarget.lerp(this._camTarget, k);
    }
    camera.position.copy(this.smoothCamPos);
    camera.lookAt(this.smoothCamTarget);

    // In Clean AI-Edit Mode: no Santa, no Sleigh, no Reindeer, no Trail — pure glowing Tree + Snow + Campus!
    if (cleanMode) {
      this.sleighRoot.visible = false;
      this.trailPoints.visible = false;
      if (app.santa) app.santa.setVisible(false);
      return;
    }

    // --- B. SILKY-SMOOTH SLEIGH, REINDEER & SANTA CHOREOGRAPHY ---
    let targetGallop = 0;
    let isFlying = false;
    let desiredBank = 0;

    if (t < 2.2) {
      // Act 1: Snowy campus establishing view; ground Santa excitedly looks up at the sky
      this.sleighRoot.visible = false;
      this.seatedSanta.visible = false;
      this.sleighQuatInitialized = false;
      if (app.santa) {
        app.santa.setVisible(true);
        app.santa.react('wave');
      }
    } else if (t < 7.2) {
      // Act 2: Sleigh & 4 prancing reindeer glide smoothly down the centripetal spline into parkedPos!
      const rawU = (t - 2.2) / 5.0;
      const u = smootherstep(rawU);
      this.sleighRoot.visible = true;
      this.seatedSanta.visible = false;

      this.descentCurve.getPointAt(u, this._pos);
      this.descentCurve.getTangentAt(Math.min(0.999, u), this._tangent);
      this.sleighRoot.position.copy(this._pos);

      // Blend tangent smoothly into parkedForward during final 20% of touchdown
      const parkBlend = smoothstep(0.76, 1.0, u);
      this._tangent.lerp(this.parkedForward, parkBlend).normalize();

      desiredBank = -0.14 * Math.sin(u * Math.PI) * (1 - parkBlend);
      this.computeSleighTargetQuat(this._tangent, desiredBank, this._targetQuat);

      if (!this.sleighQuatInitialized) {
        this.sleighRoot.quaternion.copy(this._targetQuat);
        this.sleighQuatInitialized = true;
      } else {
        this.sleighRoot.quaternion.slerp(this._targetQuat, 1 - Math.exp(-dt * 7.5));
      }

      isFlying = u < 0.9;
      targetGallop = 1 - smoothstep(0.78, 0.96, u);

      if (u > 0.78 && !this.landedTriggered) {
        this.landedTriggered = true;
        if (app.santa) app.santa.react('celebrate');
        app.tree.spawnSparkleBurst(this.parkedPos.clone().add(new THREE.Vector3(0, 0.6, 0)), '#FDE68A', 32);
      }
    } else if (t < 11.4) {
      // Act 3: Parked gracefully beside Santa & glowing tree while Santa delivers Christmas wish!
      this.sleighRoot.visible = true;
      this.sleighRoot.position.lerp(this.parkedPos, 1 - Math.exp(-dt * 8));
      this.sleighRoot.quaternion.slerp(this.parkedQuat, 1 - Math.exp(-dt * 8));
      this.seatedSanta.visible = false;
      isFlying = false;
      targetGallop = 0;

      if (app.santa) {
        app.santa.setVisible(true);
        app.santa.react('wave');
      }
    } else {
      // Act 4 & 5: Santa boards seamlessly -> continuous liftoff -> full 360° glowing tree circle -> starry sky!
      if (!this.boardedTriggered) {
        this.boardedTriggered = true;
        if (app.santa) {
          app.tree.spawnSparkleBurst(new THREE.Vector3(-4.45, 1.3, 3.15), '#FDE68A', 38);
          app.santa.setVisible(false);
        }
        this.seatedSanta.visible = true;
      }

      const rawP = Math.max(0, Math.min(1, (t - 11.4) / (this.TOTAL_DURATION - 11.4)));
      // Mathematically exact C1-continuous acceleration out of parked spot -> silky cruise around tree -> sky!
      const easeInSpan = 0.24;
      const cruiseVel = 1 / (1 - 0.5 * easeInSpan);
      const u = rawP < easeInSpan
        ? (0.5 * cruiseVel * rawP * rawP) / easeInSpan
        : 0.5 * cruiseVel * easeInSpan + cruiseVel * (rawP - easeInSpan);

      this.sleighRoot.visible = rawP < 0.985;
      isFlying = true;
      targetGallop = smoothstep(0.0, 0.12, rawP);

      this.takeoffOrbitExitCurve.getPointAt(Math.min(1, u), this._pos);
      this.takeoffOrbitExitCurve.getTangentAt(Math.min(0.999, u), this._tangent);
      this.sleighRoot.position.copy(this._pos);

      // Gentle graceful inward bank while circling the tree (fades cleanly in & out!)
      const orbitBank = 0.22 * smoothstep(0.08, 0.22, rawP) * (1 - smoothstep(0.74, 0.9, rawP));
      this.computeSleighTargetQuat(this._tangent, orbitBank, this._targetQuat);
      this.sleighRoot.quaternion.slerp(this._targetQuat, 1 - Math.exp(-dt * 6.5));
    }

    // --- C. SMOOTH BLENDED REINDEER PRANCING & SANTA WAVE ---
    this.gallopBlend = THREE.MathUtils.lerp(this.gallopBlend, targetGallop, 1 - Math.exp(-dt * 6.5));

    this.reindeerList.forEach((d) => {
      const gallop = Math.sin(t * 10.5 + d.phase);
      const idleNod = Math.sin(t * 1.7 + d.phase) * 0.05;
      d.group.position.y = d.basePos.y + gallop * 0.12 * this.gallopBlend;
      d.neckPivot.rotation.x = idleNod * (1 - this.gallopBlend) + (0.1 + gallop * 0.1) * this.gallopBlend;
      d.legs.forEach((l) => {
        const legTarget = (l.isFront ? -0.32 + gallop * 0.58 : 0.32 - gallop * 0.58) * this.gallopBlend;
        l.pivot.rotation.x = legTarget;
      });
    });

    if (this.seatedSanta.visible && this.seatedRightArm) {
      this.seatedRightArm.rotation.z = -0.3 + Math.sin(t * 10.0) * 0.34;
    }
    if (this.rudolphHalo) {
      this.rudolphHalo.material.opacity = 0.78 + Math.sin(t * 8.0) * 0.2;
    }
    this.updateTrail(dt, isFlying);
  }

  // =========================================================================
  // 3. LIVE CINEMATIC PLAYBACK FOR ALL VISITORS
  // =========================================================================
  playLiveFinale(onComplete = null) {
    if (this.isRecording) return;
    const app = this.app;

    this.isPlaying = true;
    this.elapsed = 0;
    this.boardedTriggered = false;
    this.landedTriggered = false;
    this.camInitialized = false;
    this.sleighQuatInitialized = false;
    this.gallopBlend = 0;
    this.onCompleteCb = onComplete;
    this.resetTrail();
    this.trailPoints.visible = true;

    app.closeStudio(true);
    app.hideInspector();
    app.controls.enabled = false;
    app.camCtrl.activeAnim = null;

    app.setSkyModeDirect('night');
    app.campus.setSnowBoost(true);

    document.getElementById('intro-overlay')?.classList.add('hidden');
    document.getElementById('main-hud')?.classList.add('opacity-0', 'pointer-events-none');
    document.getElementById('bottom-dock')?.classList.add('opacity-0', 'pointer-events-none');
    document.getElementById('santa-bubble')?.classList.add('hidden');

    const overlay = document.getElementById('finale-live-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      this.updateLiveOverlayUI(0);
    }
  }

  skipLiveFinale() {
    if (!this.isPlaying) return;
    this.finishLiveFinale();
  }

  finishLiveFinale() {
    const app = this.app;
    this.isPlaying = false;
    this.sleighRoot.visible = false;
    this.trailPoints.visible = false;
    this.resetTrail();

    // After Santa leaves -> NO MORE SANTA on the ground! Only glowing decorated tree + snow remain!
    if (app.santa) app.santa.setVisible(false);
    app.campus.setSnowBoost(true);

    const overlay = document.getElementById('finale-live-overlay');
    if (overlay) overlay.classList.add('hidden');

    app.camera.position.copy(app.camCtrl.treeCameraPos);
    app.controls.target.copy(app.camCtrl.treeTargetPos);
    app.controls.enabled = true;
    app.controls.update();

    document.getElementById('main-hud')?.classList.remove('opacity-0', 'pointer-events-none');
    document.getElementById('bottom-dock')?.classList.remove('opacity-0', 'pointer-events-none');

    const cb = this.onCompleteCb;
    this.onCompleteCb = null;
    if (cb) cb();
  }

  updateLiveOverlayUI(t) {
    const openingEl = document.getElementById('finale-live-opening');
    const wishEl = document.getElementById('finale-live-wish');
    const closingEl = document.getElementById('finale-live-closing');
    const countEl = document.getElementById('finale-live-count');

    const count = Array.from(this.app.tree.ornamentsMap.values()).filter((r) => !r.isDraft).length;
    if (countEl) countEl.textContent = `${count} ornaments glowing together`;

    if (openingEl) openingEl.style.opacity = String(fadeBell(t, 0.1, 0.7, 2.2, 3.0));
    if (wishEl) wishEl.style.opacity = String(fadeBell(t, 7.2, 7.9, 10.7, 11.4));
    if (closingEl) closingEl.style.opacity = String(fadeBell(t, 16.8, 17.5, 19.5, 20.1));
  }

  update(dt) {
    if (!this.isPlaying || this.isRecording) return false;

    const smoothDt = Math.min(dt, 0.033);
    this.elapsed += smoothDt;
    const isPortrait = window.innerHeight > window.innerWidth;
    this.evaluateChoreography(this.elapsed, smoothDt, this.app.camera, isPortrait, false);
    this.updateLiveOverlayUI(this.elapsed);

    if (this.elapsed >= this.TOTAL_DURATION) {
      this.finishLiveFinale();
    }
    return true;
  }

  // =========================================================================
  // 4. ADMIN-ONLY 9:16 VERTICAL VIDEO EXPORTER (Full Finale OR Clean AI-Edit!)
  // =========================================================================
  async recordFinaleVideo9x16(options = {}) {
    const { cleanMode = false } = options;
    if (this.isRecording) return;
    if (typeof MediaRecorder === 'undefined') {
      this.app.showToast('Video recording is not supported in this browser. Try Chrome or Safari.');
      return;
    }

    const app = this.app;
    this.isRecording = true;
    this.isPlaying = false;
    this.cancelRecordingFlag = false;

    const prevSky = app.campus.skyMode;
    const prevSnowBoost = Boolean(app.campus.snowBoost);
    const prevSantaVisible = app.santa ? app.santa.root.visible : true;
    const prevCamPos = app.camera.position.clone();
    const prevTarget = app.controls.target.clone();
    const prevPR = app.renderer.getPixelRatio();
    const prevSize = new THREE.Vector2();
    app.renderer.getSize(prevSize);

    const W = 720;
    const H = 1280;
    const recCanvas = document.createElement('canvas');
    recCanvas.width = W;
    recCanvas.height = H;
    const rctx = recCanvas.getContext('2d');

    const recCam = new THREE.PerspectiveCamera(54, W / H, 0.1, 280);

    const modal = document.getElementById('finale-record-modal');
    const titleEl = document.getElementById('finale-record-title');
    const previewHost = document.getElementById('finale-record-preview-host');
    const progBar = document.getElementById('finale-record-bar');
    const progText = document.getElementById('finale-record-status');
    if (titleEl) {
      titleEl.textContent = cleanMode ? 'Recording Clean 9:16 (AI Edit)' : 'Recording Christmas Finale';
    }
    if (previewHost) {
      previewHost.innerHTML = '';
      recCanvas.className = 'w-full h-full object-contain rounded-2xl';
      previewHost.appendChild(recCanvas);
    }
    if (modal) modal.classList.remove('hidden');

    app.setSkyModeDirect('night');
    app.campus.setSnowBoost(true);
    this.boardedTriggered = false;
    this.landedTriggered = false;
    this.camInitialized = false;
    this.sleighQuatInitialized = false;
    this.gallopBlend = 0;
    this.resetTrail();
    this.trailPoints.visible = !cleanMode;
    if (app.santa) app.santa.setVisible(!cleanMode);

    // Fixed 30 FPS smooth stream (requestFrame if supported, else captureStream(30))
    const videoStream = recCanvas.captureStream(30);
    const tracks = [...videoStream.getVideoTracks()];

    // Include smooth Christmas music on Finale mode (Clean AI-Edit mode stays clean silent raw video!)
    if (!cleanMode) {
      try {
        const audioStream = app.getRecordingAudioStream ? app.getRecordingAudioStream() : null;
        if (audioStream) {
          audioStream.getAudioTracks().forEach((tr) => tracks.push(tr));
        }
      } catch {
        // silent fallback
      }
    }

    const combinedStream = new MediaStream(tracks);
    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const chunks = [];
    const recorder = new MediaRecorder(
      combinedStream,
      mimeType ? { mimeType, videoBitsPerSecond: 6000000 } : { videoBitsPerSecond: 6000000 }
    );
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const stopPromise = new Promise((resolve) => {
      recorder.onstop = () => resolve();
    });

    const publishedCount = Array.from(app.tree.ornamentsMap.values()).filter((r) => !r.isDraft).length;

    app.renderer.setPixelRatio(1);
    app.renderer.setSize(W, H, false);

    // Pre-warm camera & scene on Frame 0 before starting recorder so Frame 1 has zero pop!
    this.evaluateChoreography(0, 1 / 30, recCam, true, cleanMode);
    app.renderer.render(app.scene, recCam);
    rctx.drawImage(app.renderer.domElement, 0, 0, W, H);
    if (!cleanMode) this.drawVideoOverlays9x16(rctx, W, H, 0, publishedCount);

    recorder.start(200);

    // Deterministic fixed-cadence 30 FPS clock (eliminates main-thread frame-skip stutter completely!)
    const fps = 30;
    const fixedDt = 1 / fps;
    const totalFrames = Math.round(this.TOTAL_DURATION * fps);
    let frameIdx = 0;

    const timer = setInterval(() => {
      if (this.cancelRecordingFlag || frameIdx >= totalFrames) {
        clearInterval(timer);
        if (recorder.state !== 'inactive') recorder.stop();
        return;
      }

      const t = frameIdx * fixedDt;
      frameIdx++;

      app.campus.update(fixedDt, t);
      app.tree.update(fixedDt, t);
      if (!cleanMode && app.santa && app.santa.root.visible) app.santa.update(fixedDt, t);
      this.evaluateChoreography(t, fixedDt, recCam, true, cleanMode);

      app.renderer.render(app.scene, recCam);
      rctx.drawImage(app.renderer.domElement, 0, 0, W, H);
      if (!cleanMode) {
        this.drawVideoOverlays9x16(rctx, W, H, t, publishedCount);
      }

      const pct = Math.min(100, Math.round((frameIdx / totalFrames) * 100));
      if (progBar) progBar.style.width = `${pct}%`;
      if (progText) {
        progText.textContent = cleanMode
          ? `Recording Clean 9:16 Footage… ${pct}%`
          : `Recording 9:16 Christmas Finale… ${pct}%`;
      }
    }, Math.round(1000 / fps));

    await stopPromise;
    clearInterval(timer);

    // Restore live viewport & scene cleanly
    this.isRecording = false;
    this.sleighRoot.visible = false;
    this.trailPoints.visible = false;
    this.resetTrail();

    app.renderer.setPixelRatio(prevPR);
    app.renderer.setSize(prevSize.x, prevSize.y, false);
    app.camera.position.copy(prevCamPos);
    app.controls.target.copy(prevTarget);
    app.setSkyModeDirect(prevSky);
    app.campus.setSnowBoost(app.decoratingPaused ? true : prevSnowBoost);
    if (app.santa) app.santa.setVisible(app.decoratingPaused ? false : prevSantaVisible);

    if (modal) modal.classList.add('hidden');

    if (!this.cancelRecordingFlag && chunks.length > 0) {
      const blob = new Blob(chunks, { type: mimeType || `video/${ext}` });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = cleanMode
        ? `Horizon-Campus-Tree-Clean-9x16.${ext}`
        : `Horizon-Campus-Christmas-Finale-9x16.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      app.showToast(
        cleanMode ? `Clean 9:16 AI-Edit video downloaded (.${ext})!` : `9:16 Finale video downloaded (.${ext})!`,
        4800
      );
    } else if (this.cancelRecordingFlag) {
      app.showToast('Recording cancelled');
    }
  }

  cancelRecording() {
    this.cancelRecordingFlag = true;
  }

  drawVideoOverlays9x16(ctx, W, H, t, ornamentCount) {
    const topGrad = ctx.createLinearGradient(0, 0, 0, 260);
    topGrad.addColorStop(0, 'rgba(7, 12, 24, 0.72)');
    topGrad.addColorStop(1, 'rgba(7, 12, 24, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 260);

    const botGrad = ctx.createLinearGradient(0, H - 360, 0, H);
    botGrad.addColorStop(0, 'rgba(7, 12, 24, 0)');
    botGrad.addColorStop(1, 'rgba(7, 12, 24, 0.85)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 360, W, 360);

    ctx.strokeStyle = 'rgba(212, 166, 86, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    if (this.logoImg) {
      const lh = 76;
      const lw = lh * (this.logoImg.naturalWidth / Math.max(1, this.logoImg.naturalHeight));
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.92;
      ctx.drawImage(this.logoImg, W / 2 - lw / 2, 54, lw, lh);
      ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(231, 197, 128, 0.92)';
    ctx.font = '600 18px Inter, Arial, sans-serif';
    ctx.fillText('HORIZON CAMPUS KANDY', W / 2, 158);

    const openAlpha = fadeBell(t, 0.1, 0.7, 2.2, 2.9);
    if (openAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = openAlpha;
      ctx.fillStyle = '#F5F2EB';
      ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Our Christmas Tree', W / 2, H - 175);
      ctx.fillStyle = '#E7C580';
      ctx.font = '500 22px Inter, Arial, sans-serif';
      ctx.fillText(`${ornamentCount} ornaments hung together`, W / 2, H - 126);
      ctx.restore();
    }

    const wishAlpha = fadeBell(t, 7.2, 7.9, 10.7, 11.4);
    if (wishAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = wishAlpha;

      const cardW = W - 96;
      const cardH = 230;
      const cx = 48;
      const cy = H - 300;
      ctx.fillStyle = 'rgba(9, 14, 26, 0.76)';
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, cardH, 28);
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 166, 86, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#D4A656';
      ctx.font = '600 17px Inter, Arial, sans-serif';
      ctx.fillText('WISHES FROM HORIZON CAMPUS KANDY', W / 2, cy + 48);

      ctx.fillStyle = '#F5F2EB';
      ctx.font = '700 58px "Caveat", "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Merry Christmas!', W / 2, cy + 116);
      ctx.fillStyle = '#F5E1B5';
      ctx.font = '600 36px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Warmest Holiday Wishes to You', W / 2, cy + 168);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '400 18px Inter, Arial, sans-serif';
      ctx.fillText(`${ornamentCount} student & staff ornaments shining bright`, W / 2, cy + 206);
      ctx.restore();
    }

    const closeAlpha = fadeBell(t, 16.8, 17.5, 19.5, 20.1);
    if (closeAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = closeAlpha;
      ctx.fillStyle = '#F5F2EB';
      ctx.font = '600 60px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Season’s Greetings', W / 2, H - 178);
      ctx.fillStyle = '#E7C580';
      ctx.font = '500 20px Inter, Arial, sans-serif';
      ctx.fillText('HORIZON CAMPUS KANDY  •  2026', W / 2, H - 126);
      ctx.restore();
    }
  }
}
