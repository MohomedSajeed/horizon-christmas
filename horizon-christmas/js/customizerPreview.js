// Live Interactive 3D Ornament Turntable inside the Customizer Studio

import * as THREE from 'three';
import { buildOrnamentMesh } from './ornamentFactory.js';

export class CustomizerPreview {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();

    const w = Math.max(container.clientWidth || 112, 96);
    const h = Math.max(container.clientHeight || 112, 96);

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 20);
    this.camera.position.set(0, 0.08, 1.38);

    const isMob = window.innerWidth < 768;
    this.renderer = new THREE.WebGLRenderer({ antialias: !isMob, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMob ? 1.3 : 1.75));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Studio 3-point festive lighting
    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x1e293b, 1.0);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ed, 2.2);
    key.position.set(2.2, 2.8, 3.0);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rim.position.set(-2.5, 1.4, -2.0);
    this.scene.add(rim);

    const warmFill = new THREE.PointLight(0xfbbf24, 1.4, 8);
    warmFill.position.set(-1.5, -1.2, 2.0);
    this.scene.add(warmFill);

    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    this.currentMesh = null;

    this.isDragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.userRotY = 0;
    this.userRotX = 0.08;
    this.active = false;
    this.rafId = null;
    this.clock = new THREE.Clock();

    this.bindPointerDrag();
  }

  bindPointerDrag() {
    const el = this.renderer.domElement;
    el.style.cursor = 'grab';
    el.style.touchAction = 'none';

    el.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      el.style.cursor = 'grabbing';
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.userRotY += dx * 0.015;
      this.userRotX = THREE.MathUtils.clamp(this.userRotX + dy * 0.01, -0.75, 0.75);
    });

    const endDrag = () => {
      this.isDragging = false;
      el.style.cursor = 'grab';
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
  }

  updateConfig(config) {
    if (this.currentMesh) {
      this.pivot.remove(this.currentMesh);
      this.currentMesh = null;
    }
    // Render in crisp studio daylight mode (no washed-out glow halo while editing details!)
    this.currentMesh = buildOrnamentMesh(config, 1.25, 'day', false);
    this.currentMesh.position.y = -0.05;
    this.pivot.add(this.currentMesh);
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.resize();
    this.clock.start();

    const loop = () => {
      if (!this.active) return;
      this.rafId = requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;

      if (!this.isDragging) {
        this.userRotY += dt * 0.65;
      }
      this.pivot.rotation.y = this.userRotY;
      this.pivot.rotation.x = this.userRotX;
      this.pivot.position.y = Math.sin(t * 2.2) * 0.025;

      if (this.currentMesh) {
        const aura = this.currentMesh.getObjectByName('auraSparkles');
        if (aura) aura.rotation.y = t * 1.4;
      }

      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
