// Cinematic Curved Drone-to-Tree Controller + Building Wall Avoidance + Split-Screen Studio Offset

import * as THREE from 'three';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
}

export class CameraController {
  constructor(camera, controls) {
    this.camera = camera;
    this.controls = controls;

    // Default interactive tree framing (full larger tree + white round base + Top Star visible!)
    this.treeCameraPos = new THREE.Vector3(1.2, 6.2, 18.2);
    this.treeTargetPos = new THREE.Vector3(0.0, 5.7, 0.0);

    // Wide elevated drone perspective matching Horizon Campus photo (Desktop / Laptop)
    this.droneStartPos = new THREE.Vector3(-14.5, 19.5, 38.0);
    this.droneStartTarget = new THREE.Vector3(-8.5, 7.6, -9.5);

    // Mobile-dedicated intro start: framed squarely on the Horizon Campus Logo Building (Left Tower)
    this.mobileLogoStartPos = new THREE.Vector3(-23.2, 11.2, 24.5);
    this.mobileLogoStartTarget = new THREE.Vector3(-24.6, 10.2, -5.7);

    this.activeAnim = null;
    this.onIntroComplete = null;

    // Smooth split-screen offset: horizontal on desktop, vertical on mobile so tree sits cleanly above bottom sheet!
    this.targetPanelShiftX = 0;
    this.currentPanelShiftX = 0;
    this.targetPanelShiftY = 0;
    this.currentPanelShiftY = 0;

    // Building front wall safety line (main building & red canopy start around z = -7.2)
    this.safeRearZ = -6.2;
  }

  setStudioPanelOpen(isOpen, isMobileMinimized = false) {
    if (!isOpen || isMobileMinimized || window.innerWidth < 768) {
      // Mobile uses full-screen editor + collapsed placement bar, so keep tree centered cleanly!
      this.targetPanelShiftX = 0;
      this.targetPanelShiftY = 0;
    } else {
      // Desktop: shift tree smoothly to the left half
      this.targetPanelShiftX = 0.19;
      this.targetPanelShiftY = 0;
    }
  }

  applyViewOffset() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (Math.abs(this.currentPanelShiftX) < 0.001 && Math.abs(this.currentPanelShiftY) < 0.001) {
      this.camera.clearViewOffset();
    } else {
      const offsetX = Math.round(w * this.currentPanelShiftX);
      const offsetY = Math.round(h * this.currentPanelShiftY);
      this.camera.setViewOffset(w, h, offsetX, offsetY, w, h);
    }
  }

  playDroneIntro(onComplete = null) {
    this.onIntroComplete = onComplete;
    this.controls.enabled = false;

    const isMobileViewport = window.innerWidth < 768;

    let startPos;
    let startTarget;
    let posCurve;
    let targetCurve;
    let delay;
    let duration;

    if (isMobileViewport) {
      // Mobile-only cinematic pan: start on the Horizon Campus Logo Building, then glide smoothly across to the Christmas Tree!
      startPos = this.mobileLogoStartPos.clone();
      startTarget = this.mobileLogoStartTarget.clone();

      posCurve = new THREE.CatmullRomCurve3(
        [
          startPos.clone(),
          new THREE.Vector3(-15.0, 10.1, 25.4),
          new THREE.Vector3(-5.5, 8.4, 23.2),
          new THREE.Vector3(0.4, 6.8, 20.4),
          this.treeCameraPos.clone(),
        ],
        false,
        'catmullrom',
        0.5
      );

      targetCurve = new THREE.CatmullRomCurve3(
        [
          startTarget.clone(),
          new THREE.Vector3(-14.8, 8.8, -5.0),
          new THREE.Vector3(-5.8, 7.2, -2.2),
          new THREE.Vector3(-1.2, 6.1, -0.5),
          this.treeTargetPos.clone(),
        ],
        false,
        'catmullrom',
        0.5
      );

      delay = 1.15;
      duration = 3.85;
    } else {
      // Desktop / Laptop curved drone zoom-in (unchanged!)
      startPos = this.droneStartPos.clone();
      startTarget = this.droneStartTarget.clone();

      posCurve = new THREE.CatmullRomCurve3(
        [
          startPos.clone(),
          new THREE.Vector3(-4.0, 17.5, 31.5),
          new THREE.Vector3(8.5, 12.6, 22.5),
          new THREE.Vector3(9.0, 8.2, 16.5),
          this.treeCameraPos.clone(),
        ],
        false,
        'catmullrom',
        0.55
      );

      targetCurve = new THREE.CatmullRomCurve3(
        [
          startTarget.clone(),
          new THREE.Vector3(-5.5, 7.0, -6.0),
          new THREE.Vector3(-1.8, 6.2, -2.0),
          new THREE.Vector3(0.0, 5.9, -0.4),
          this.treeTargetPos.clone(),
        ],
        false,
        'catmullrom',
        0.5
      );

      delay = 1.0;
      duration = 3.9;
    }

    this.camera.position.copy(startPos);
    this.controls.target.copy(startTarget);
    this.camera.lookAt(startTarget);

    this.activeAnim = {
      type: 'drone',
      isMobileIntro: isMobileViewport,
      startPos,
      startTarget,
      posCurve,
      targetCurve,
      delay,
      duration,
      elapsed: 0,
    };
  }

  skipIntro() {
    if (this.activeAnim && this.activeAnim.type === 'drone') {
      this.camera.position.copy(this.treeCameraPos);
      this.controls.target.copy(this.treeTargetPos);
      this.controls.enabled = true;
      this.controls.update();
      const cb = this.onIntroComplete;
      this.activeAnim = null;
      this.onIntroComplete = null;
      if (cb) cb();
    }
  }

  isPlayingIntro() {
    return !!(this.activeAnim && this.activeAnim.type === 'drone');
  }

  flyTo(endPos, endTarget, duration = 1.05, onDone = null) {
    const clampedEnd = this.clampOutsideBuilding(endPos.clone(), endTarget);
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();

    const mid = startPos.clone().lerp(clampedEnd, 0.5);
    const horizontalDist = startPos.distanceTo(clampedEnd);
    const outward = new THREE.Vector3(mid.x, 0, mid.z);
    if (outward.lengthSq() > 0.01) {
      outward.normalize().multiplyScalar(Math.min(2.4, horizontalDist * 0.18));
      mid.add(outward);
    }
    mid.y += Math.min(1.2, horizontalDist * 0.08);
    this.clampOutsideBuilding(mid, endTarget);

    const posCurve = new THREE.QuadraticBezierCurve3(startPos, mid, clampedEnd);
    const targetCurve = new THREE.LineCurve3(startTarget, endTarget.clone());

    this.controls.enabled = false;
    this.activeAnim = {
      type: 'focus',
      posCurve,
      targetCurve,
      delay: 0,
      duration,
      elapsed: 0,
      onDone,
    };
  }

  // Ensures camera NEVER enters the Horizon Campus building when orbiting behind the tree!
  clampOutsideBuilding(pos, target) {
    // Horizon Campus main wing & red canopy occupy x in [-30, +13], z <= -6.8
    if (pos.x > -30 && pos.x < 13.5 && pos.z < this.safeRearZ) {
      // Smoothly pull camera radially closer along ray from target -> pos so it stays in the open courtyard
      const dx = pos.x - target.x;
      const dy = pos.y - target.y;
      const dz = pos.z - target.z;

      if (dz < -0.001) {
        const maxT = (this.safeRearZ - target.z) / dz;
        if (maxT > 0.15 && maxT < 1) {
          pos.x = target.x + dx * maxT;
          pos.y = Math.max(1.2, target.y + dy * maxT);
          pos.z = this.safeRearZ;
        } else {
          pos.z = this.safeRearZ;
        }
      } else {
        pos.z = this.safeRearZ;
      }
    }
    pos.y = Math.max(1.1, pos.y);
    return pos;
  }

  focusOnOrnament(ornamentWorldPos, onDone = null) {
    const dir = new THREE.Vector3(ornamentWorldPos.x, 0, ornamentWorldPos.z);
    if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
    else dir.normalize();

    const camPos = ornamentWorldPos
      .clone()
      .addScaledVector(dir, 2.55)
      .add(new THREE.Vector3(0, 0.2, 0));

    this.flyTo(camPos, ornamentWorldPos.clone(), 1.0, onDone);
  }

  focusOnTopStar(starWorldPos, onDone = null) {
    const camPos = new THREE.Vector3(0.3, starWorldPos.y + 0.65, 5.2);
    this.flyTo(camPos, starWorldPos.clone(), 1.1, onDone);
  }

  resetToTree(onDone = null) {
    this.flyTo(this.treeCameraPos, this.treeTargetPos, 1.0, onDone);
  }

  update(dt) {
    // Smoothly animate split-screen offset (horizontal on desktop, vertical on mobile)
    const needsShift =
      Math.abs(this.currentPanelShiftX - this.targetPanelShiftX) > 0.0005 ||
      Math.abs(this.currentPanelShiftY - this.targetPanelShiftY) > 0.0005;
    if (needsShift) {
      const k = Math.min(1, dt * 8);
      this.currentPanelShiftX = THREE.MathUtils.lerp(this.currentPanelShiftX, this.targetPanelShiftX, k);
      this.currentPanelShiftY = THREE.MathUtils.lerp(this.currentPanelShiftY, this.targetPanelShiftY, k);
      this.applyViewOffset();
    }

    if (!this.activeAnim) {
      this.controls.update();
      // Enforce smooth building collision prevention so rotating behind the tree stays inside the plaza!
      this.clampOutsideBuilding(this.camera.position, this.controls.target);
      this.camera.lookAt(this.controls.target);
      return;
    }

    const anim = this.activeAnim;
    anim.elapsed += dt;

    if (anim.elapsed < anim.delay) {
      const hoverT = anim.elapsed / Math.max(0.01, anim.delay);
      const basePos = anim.startPos || this.droneStartPos;
      const baseTgt = anim.startTarget || this.droneStartTarget;
      const swayX = anim.isMobileIntro ? 0.25 : 0.6;
      this.camera.position.x = basePos.x + Math.sin(hoverT * Math.PI) * swayX;
      this.camera.position.y = basePos.y + Math.sin(hoverT * Math.PI) * 0.16;
      this.camera.position.z = basePos.z;
      this.camera.lookAt(baseTgt);
      return;
    }

    const rawT = Math.min(1, (anim.elapsed - anim.delay) / anim.duration);
    const eased = anim.type === 'drone' ? easeInOutCubic(rawT) : easeOutQuart(rawT);

    const pos = anim.posCurve.getPoint(eased);
    const tgt = anim.targetCurve.getPoint(eased);

    this.camera.position.copy(pos);
    this.controls.target.copy(tgt);
    this.camera.lookAt(tgt);

    if (rawT >= 1) {
      this.controls.enabled = true;
      this.controls.update();
      const isDrone = anim.type === 'drone';
      const doneCb = anim.onDone;
      const introCb = this.onIntroComplete;
      this.activeAnim = null;
      if (isDrone) {
        this.onIntroComplete = null;
        if (introCb) introCb();
      }
      if (doneCb) doneCb();
    }
  }
}
