// Interactive 3D Santa Claus Standing Near the Horizon Campus Christmas Tree
// Reacts live to ornament crafting, branch previews, placements, and guides students!

import * as THREE from 'three';

export class SantaClaus {
  constructor(scene, isMobile = false) {
    this.scene = scene;
    this.isMobile = isMobile;
    this.root = new THREE.Group();

    // Positioned gracefully beside the white round planter base on the left-front courtyard
    this.basePos = new THREE.Vector3(-4.45, 0.06, 3.15);
    this.baseRotY = 0.56;
    this.root.position.copy(this.basePos);
    this.root.rotation.y = this.baseRotY;

    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.headPivot = null;
    this.rightArmPivot = null;
    this.leftArmPivot = null;
    this.lanternLight = null;
    this.pickTarget = null;

    // Animation state
    this.animMode = 'idle'; // 'idle' | 'wave' | 'celebrate' | 'point_up' | 'shake'
    this.animTimer = 0;
    this.lookTargetYaw = 0;
    this.lookTargetPitch = 0;
    this.hovered = false;

    this.buildSanta();
    this.scene.add(this.root);
  }

  buildSanta() {
    const redVelvet = new THREE.MeshStandardMaterial({ color: 0x9e1b29, roughness: 0.72, metalness: 0.04 });
    const furWhite = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.92 });
    const leatherBlack = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.45, metalness: 0.15 });
    const brassGold = new THREE.MeshStandardMaterial({ color: 0xd4a656, roughness: 0.24, metalness: 0.85 });
    const skinWarm = new THREE.MeshStandardMaterial({ color: 0xf2c2a2, roughness: 0.65 });
    const blushPink = new THREE.MeshStandardMaterial({ color: 0xe28a86, roughness: 0.7 });

    // ---------- Boots & Legs ----------
    [-0.22, 0.22].forEach((lx) => {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.34, 14), leatherBlack);
      boot.position.set(lx, 0.17, 0);
      boot.castShadow = true;
      this.bodyPivot.add(boot);

      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), leatherBlack);
      toe.scale.set(0.95, 0.65, 1.35);
      toe.position.set(lx, 0.1, 0.09);
      toe.castShadow = true;
      this.bodyPivot.add(toe);

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 8, 16), furWhite);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(lx, 0.34, 0);
      this.bodyPivot.add(cuff);
    });

    // ---------- Jolly Coat & Torso ----------
    const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 0.72, 20), redVelvet);
    coatSkirt.position.y = 0.68;
    coatSkirt.castShadow = true;
    coatSkirt.receiveShadow = true;
    this.bodyPivot.add(coatSkirt);

    // Fur trim along coat bottom hem
    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.068, 10, 26), furWhite);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.y = 0.35;
    this.bodyPivot.add(hemTrim);

    // Round cozy belly / chest
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.49, 20, 18), redVelvet);
    torso.scale.set(1.0, 1.12, 0.96);
    torso.position.y = 1.15;
    torso.castShadow = true;
    this.bodyPivot.add(torso);

    // Vertical ivory fur placket down the front of the coat
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.05, 0.14), furWhite);
    placket.position.set(0, 0.96, 0.43);
    this.bodyPivot.add(placket);

    // Black leather belt & brushed brass buckle
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.055, 10, 28), leatherBlack);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.96;
    this.bodyPivot.add(belt);

    const buckleOuter = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.19, 0.06), brassGold);
    buckleOuter.position.set(0, 0.96, 0.51);
    this.bodyPivot.add(buckleOuter);

    const buckleInner = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.07), leatherBlack);
    buckleInner.position.set(0, 0.96, 0.515);
    this.bodyPivot.add(buckleInner);

    // Fur shoulder collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.075, 10, 22), furWhite);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.56;
    this.bodyPivot.add(collar);

    // ---------- Articulated Head Group ----------
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 1.82, 0.02);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 18), skinWarm);
    head.castShadow = true;
    this.headPivot.add(head);

    // Rosy cheeks & cute warm nose
    [-0.14, 0.14].forEach((cx) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), blushPink);
      cheek.scale.set(1.1, 0.72, 0.5);
      cheek.position.set(cx, -0.02, 0.25);
      this.headPivot.add(cheek);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 12), blushPink);
    nose.position.set(0, 0.01, 0.295);
    this.headPivot.add(nose);

    // Warm dark eyes + thin golden wire spectacles
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.15 });
    [-0.095, 0.095].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), eyeMat);
      eye.position.set(ex, 0.07, 0.268);
      this.headPivot.add(eye);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.008, 8, 18), brassGold);
      rim.position.set(ex, 0.068, 0.295);
      this.headPivot.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.01, 0.01), brassGold);
    bridge.position.set(0, 0.072, 0.298);
    this.headPivot.add(bridge);

    // Fluffy sculpted white beard & curved mustache
    const beardMain = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), furWhite);
    beardMain.scale.set(1.05, 1.15, 0.85);
    beardMain.position.set(0, -0.18, 0.16);
    beardMain.castShadow = true;
    this.headPivot.add(beardMain);

    const beardTip = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.26, 12), furWhite);
    beardTip.rotation.x = Math.PI;
    beardTip.position.set(0, -0.4, 0.2);
    this.headPivot.add(beardTip);

    [-1, 1].forEach((side) => {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.11, 6, 10), furWhite);
      stache.position.set(side * 0.085, -0.055, 0.285);
      stache.rotation.z = side * 1.18;
      this.headPivot.add(stache);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.065, 4, 8), furWhite);
      brow.position.set(side * 0.095, 0.145, 0.27);
      brow.rotation.z = side * 1.4;
      this.headPivot.add(brow);
    });

    // Classic drooping crimson Santa Hat with fluffy brim & pom-pom
    const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.072, 10, 24), furWhite);
    hatBrim.rotation.x = Math.PI / 2 - 0.12;
    hatBrim.position.set(0, 0.2, -0.02);
    this.headPivot.add(hatBrim);

    const hatBase = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 18), redVelvet);
    hatBase.position.set(0.06, 0.44, -0.05);
    hatBase.rotation.z = -0.32;
    hatBase.rotation.x = -0.14;
    hatBase.castShadow = true;
    this.headPivot.add(hatBase);

    const hatTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 12), redVelvet);
    hatTip.position.set(0.26, 0.52, -0.12);
    hatTip.rotation.z = -1.65;
    this.headPivot.add(hatTip);

    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), furWhite);
    pom.position.set(0.41, 0.45, -0.13);
    this.headPivot.add(pom);

    this.bodyPivot.add(this.headPivot);

    // ---------- Right Arm (Expressive Waving / Guiding Arm) ----------
    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(-0.47, 1.44, 0.02);

    const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 12), redVelvet);
    rSleeve.position.set(-0.08, -0.22, 0.04);
    rSleeve.rotation.z = -0.25;
    rSleeve.castShadow = true;
    this.rightArmPivot.add(rSleeve);

    const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.042, 8, 16), furWhite);
    rCuff.rotation.x = Math.PI / 2;
    rCuff.position.set(-0.14, -0.44, 0.06);
    this.rightArmPivot.add(rCuff);

    const rMitten = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), leatherBlack);
    rMitten.scale.set(0.95, 1.15, 0.85);
    rMitten.position.set(-0.16, -0.54, 0.08);
    this.rightArmPivot.add(rMitten);

    this.bodyPivot.add(this.rightArmPivot);

    // ---------- Left Arm (Holding a Warm Glowing Brass Lantern!) ----------
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(0.47, 1.44, 0.04);

    const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.38, 6, 12), redVelvet);
    lSleeve.position.set(0.1, -0.18, 0.14);
    lSleeve.rotation.z = 0.32;
    lSleeve.rotation.x = -0.45;
    lSleeve.castShadow = true;
    this.leftArmPivot.add(lSleeve);

    const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.04, 8, 16), furWhite);
    lCuff.position.set(0.18, -0.34, 0.28);
    lCuff.rotation.x = Math.PI / 2;
    this.leftArmPivot.add(lCuff);

    const lMitten = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), leatherBlack);
    lMitten.position.set(0.2, -0.4, 0.34);
    this.leftArmPivot.add(lMitten);

    // Vintage Brass Christmas Lantern hanging from Santa's left hand!
    const lantern = new THREE.Group();
    lantern.position.set(0.2, -0.68, 0.38);

    const lanTop = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 6), brassGold);
    lanTop.position.y = 0.18;
    const lanBot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.06, 6), brassGold);
    lanBot.position.y = -0.14;
    const lanGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.09, 0.26, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe49c })
    );
    const lanHandle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 14), brassGold);
    lanHandle.position.y = 0.26;
    lantern.add(lanTop, lanBot, lanGlass, lanHandle);

    if (!this.isMobile) {
      this.lanternLight = new THREE.PointLight(0xffcf70, 2.2, 10, 1.5);
      this.lanternLight.position.y = 0.02;
      lantern.add(this.lanternLight);
    }

    this.leftArmPivot.add(lantern);
    this.bodyPivot.add(this.leftArmPivot);

    // Clickable Invisible Hit Capsule around Santa
    this.pickTarget = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.85, 2.5, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.pickTarget.position.y = 1.25;
    this.pickTarget.userData.isSanta = true;
    this.root.add(this.pickTarget);
  }

  // Trigger expressive physical animations when Santa reacts to the student!
  react(type, targetWorldPos = null) {
    if (type === 'celebrate' || type === 'ornament_placed') {
      this.animMode = 'celebrate';
      this.animTimer = 2.0;
    } else if (type === 'point_up' || type === 'published') {
      this.animMode = 'point_up';
      this.animTimer = 2.6;
      this.lookTargetYaw = 0.45;
      this.lookTargetPitch = -0.45;
    } else if (type === 'spot_taken') {
      this.animMode = 'shake';
      this.animTimer = 1.1;
    } else if (type === 'spot_preview' && targetWorldPos) {
      this.animMode = 'wave';
      this.animTimer = 1.4;
      // Turn Santa's head toward the branch the student picked!
      const dx = targetWorldPos.x - this.basePos.x;
      const dy = targetWorldPos.y - (this.basePos.y + 1.85);
      const dz = targetWorldPos.z - this.basePos.z;
      const worldYaw = Math.atan2(dx, dz);
      this.lookTargetYaw = THREE.MathUtils.clamp(worldYaw - this.baseRotY, -0.85, 0.85);
      this.lookTargetPitch = THREE.MathUtils.clamp(-Math.atan2(dy, Math.hypot(dx, dz)) * 0.7, -0.55, 0.25);
    } else {
      this.animMode = 'wave';
      this.animTimer = 1.8;
      this.lookTargetYaw = 0;
      this.lookTargetPitch = -0.05;
    }
  }

  setHovered(h) {
    this.hovered = h;
  }

  setVisible(visible) {
    this.root.visible = Boolean(visible);
    if (!visible) this.hovered = false;
  }

  // World position right above Santa's hat for projecting his minimalist speech guide bubble!
  getSpeechAnchorWorldPos() {
    return new THREE.Vector3(this.basePos.x, this.basePos.y + 2.72, this.basePos.z);
  }

  update(dt, elapsed) {
    // Gentle cozy breathing & subtle lantern candle flicker
    const breath = Math.sin(elapsed * 2.1) * 0.025;
    let hopY = 0;

    if (this.animTimer > 0) {
      this.animTimer = Math.max(0, this.animTimer - dt);
      if (this.animTimer <= 0) {
        this.animMode = 'idle';
        this.lookTargetYaw = 0;
        this.lookTargetPitch = 0;
      }
    }

    if (this.animMode === 'celebrate') {
      // Joyful festive hop & vigorous wave!
      hopY = Math.abs(Math.sin(elapsed * 9.5)) * 0.26;
      this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(
        this.rightArmPivot.rotation.z,
        -2.45 + Math.sin(elapsed * 14) * 0.35,
        Math.min(1, dt * 12)
      );
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.25, Math.min(1, dt * 10));
    } else if (this.animMode === 'wave') {
      // Friendly warm wave
      this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(
        this.rightArmPivot.rotation.z,
        -2.25 + Math.sin(elapsed * 9.5) * 0.3,
        Math.min(1, dt * 10)
      );
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.35, Math.min(1, dt * 10));
    } else if (this.animMode === 'point_up') {
      // Gesturing proudly upward toward the golden Top Star!
      this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(this.rightArmPivot.rotation.z, -2.65, Math.min(1, dt * 8));
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.2, Math.min(1, dt * 8));
    } else {
      // Relaxed gentle idle sway
      this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(
        this.rightArmPivot.rotation.z,
        -0.18 + Math.sin(elapsed * 1.4) * 0.08,
        Math.min(1, dt * 6)
      );
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.08, Math.min(1, dt * 6));
    }

    // Head tracking & gentle shake/nod
    let targetYaw = this.lookTargetYaw + Math.sin(elapsed * 0.9) * 0.08;
    if (this.animMode === 'shake') {
      targetYaw = Math.sin(elapsed * 18) * 0.32;
    }
    this.headPivot.rotation.y = THREE.MathUtils.lerp(this.headPivot.rotation.y, targetYaw, Math.min(1, dt * 7));
    this.headPivot.rotation.x = THREE.MathUtils.lerp(this.headPivot.rotation.x, this.lookTargetPitch, Math.min(1, dt * 7));

    // Gentle lantern arm sway + warm candle light flicker
    this.leftArmPivot.rotation.z = Math.sin(elapsed * 1.6) * 0.04;
    if (this.lanternLight) {
      this.lanternLight.intensity = 2.0 + Math.sin(elapsed * 7.2) * 0.25 + Math.cos(elapsed * 11.3) * 0.15;
    }

    this.bodyPivot.position.y = hopY + breath;
    const hoverScale = this.hovered ? 1.05 : 1.0;
    this.root.scale.setScalar(THREE.MathUtils.lerp(this.root.scale.x, hoverScale, Math.min(1, dt * 10)));
  }
}
