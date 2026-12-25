// Horizon Campus — Interactive 3D Christmas Tree Application Orchestrator
// Split-screen multi-item ornament studio, click & drag-drop branch placement,
// max 3 ornaments per student, Top Star personalized wish, auto-resize & admin moderation

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import {
  MAX_ORNAMENTS_PER_STUDENT,
  ADMIN_PIN,
  FACULTIES,
  ORNAMENT_SHAPES,
  ORNAMENT_CHARMS,
  ORNAMENT_MATERIALS,
  ORNAMENT_PATTERNS,
  COLOR_PALETTE,
  HORIZON_WISHES,
  DEFAULT_ORNAMENT_CONFIG,
  DEMO_STUDENTS,
} from './config.js';
import { CampusScene } from './campusScene.js';
import { ChristmasTree } from './christmasTree.js';
import { SantaClaus } from './santaClaus.js';
import { SantaFinaleController } from './santaFinale.js';
import { CameraController } from './cameraController.js';
import { CustomizerPreview } from './customizerPreview.js';
import { ornamentStorage } from './storage.js';
import { festiveAudio } from './sound.js';
import { moderateSubmission, scoreOrnamentRisk } from './moderation.js';
import {
  composeSceneShareImage,
  composeWishCardImage,
  createDieCutStickerFromImage,
  downloadDataUrl,
  shareImageWithMessage,
} from './shareCapture.js';

class HorizonChristmasApp {
  constructor() {
    this.canvas = document.getElementById('scene-canvas');
    this.clock = new THREE.Clock();

    // Adaptive mobile detection for silky-smooth phone FPS & instant load
    this.isMobile =
      window.innerWidth < 768 ||
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    this.mobilePlaceMode = false;

    // App State
    this.ornaments = [];
    this.wishesList = HORIZON_WISHES.map((text, id) => ({ id, text }));
    this.demoActive = false;
    this.studioOpen = false;
    this.adminUnlocked = false;
    this.isPublishing = false;
    this.decoratingPaused = false;
    this.initialSequenceStarted = false;
    this.santaMessageTimer = null;
    this.santaBubbleVisible = false;

    // Multi-item ornament config (cloned fresh per ornament)
    this.currentConfig = {
      ...DEFAULT_ORNAMENT_CONFIG,
      charms: [...DEFAULT_ORNAMENT_CONFIG.charms],
    };

    // Pending spot preview & up to 3 un-signed draft ornaments
    this.pendingSpot = null; // { x, y, z, open }
    this.draftOrnaments = []; // array of { id, config, position }

    // Drag-and-drop state (from studio handle onto 3D tree)
    this.isDraggingToTree = false;

    // Anonymous per-browser device ID so deleting/clearing ornaments automatically refreshes everyone's turn!
    this.deviceId = this.getOrCreateDeviceId();

    // Returning student session
    this.userSession = ornamentStorage.getUserSession() || {
      studentName: '',
      faculty: FACULTIES[0],
      hasSubmitted: false,
      seenGuide: false,
      placedCount: 0,
      ownedIds: [],
    };
    if (!Array.isArray(this.userSession.ownedIds)) {
      this.userSession.ownedIds = [];
    }

    this.inspectedOrnament = null;
    this.currentWishText = '';
    this.currentWishCampusTreeUrl = '';
    this.currentWishOrnamentStickerUrls = [];
    this.currentSnapshotDataUrl = '';
    this.hasVisitedColorsTab = false;
    this.hasPickedColorGuide = false;

    // Raycasting & Pointer Tracking
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-999, -999);
    this.pointerDownPos = { x: 0, y: 0 };

    this.initThree();
    this.initModules();
    this.initUI();
    this.loadSavedOrnaments();
    this.startLiveSyncPoll();
    this.startAnimationLoop();
  }

  getOrCreateDeviceId() {
    const key = 'horizon_christmas_device_id';
    try {
      let id = localStorage.getItem(key);
      if (!id) {
        id = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem(key, id);
      }
      return id;
    } catch {
      return `dev_${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  // Recomputes this student's exact live turns from server ornaments!
  // If admin deleted an entry or clicked Clear All, everyone's turn automatically refreshes!
  reconcileUserSessionWithLiveTree(serverOrnaments) {
    const liveIds = new Set(serverOrnaments.map((o) => o.id));
    const ownedSet = new Set(this.userSession.ownedIds || []);

    const myLiveOrnaments = serverOrnaments.filter(
      (o) => (o.deviceId && o.deviceId === this.deviceId) || ownedSet.has(o.id)
    );

    const prevCount = Number(this.userSession.placedCount || 0);
    const prevSubmitted = Boolean(this.userSession.hasSubmitted);

    this.userSession.ownedIds = myLiveOrnaments.map((o) => o.id);
    this.userSession.placedCount = myLiveOrnaments.length;
    this.userSession.hasSubmitted = myLiveOrnaments.length > 0;
    ornamentStorage.saveUserSession(this.userSession);

    // Sync Top Star lock state cleanly
    if (this.userSession.hasSubmitted) {
      this.tree.topStarUnlocked = true;
      this.showStarUnlockedBanner();
    } else {
      this.tree.topStarUnlocked = false;
      const banner = document.getElementById('star-unlocked-banner');
      if (banner) banner.classList.add('hidden');
    }

    this.updateStudioButtonLabel();
    if (this.studioOpen) {
      this.renderDraftSlots();
      this.updatePlacementStatusUI();
    }

    // If user had turns used previously and admin deleted/cleared them, let them know gently
    if ((prevCount > this.userSession.placedCount || (prevSubmitted && !this.userSession.hasSubmitted)) && !this.adminUnlocked) {
      this.showToast('The tree was refreshed — your decorating turns are ready.');
    }

    // Close inspector if the inspected ornament was deleted by admin
    if (this.inspectedOrnament && !this.inspectedOrnament.isDemo && !liveIds.has(this.inspectedOrnament.id)) {
      this.hideInspector();
    }
  }

  // Quiet background sync every 60s (bandwidth-friendly for 100% FREE hosting!)
  startLiveSyncPoll() {
    setInterval(async () => {
      if (document.hidden || this.camCtrl.isPlayingIntro() || this.demoActive || this.finale?.isPlaying || this.finale?.isRecording) return;
      try {
        const [remote, status] = await Promise.all([
          ornamentStorage.loadAll(false),
          ornamentStorage.loadAppStatus(false),
        ]);
        if (status && typeof status.decoratingPaused === 'boolean' && status.decoratingPaused !== this.decoratingPaused) {
          this.applyDecoratingPausedState(status.decoratingPaused, false);
        }
        if (!Array.isArray(remote)) return;

        const remoteMap = new Map(remote.map((o) => [o.id, o]));
        let changed = false;

        for (const [id, rec] of Array.from(this.tree.ornamentsMap.entries())) {
          if (!rec.isDraft && !rec.data.isDemo && !remoteMap.has(id)) {
            this.tree.removeOrnamentById(id, true);
            changed = true;
          }
        }

        for (const orn of remote) {
          if (!this.tree.ornamentsMap.has(orn.id)) {
            this.tree.addOrnament(orn, false, false, { skipPoolSync: true });
            changed = true;
          }
        }

        if (changed) {
          this.ornaments = remote;
          this.tree.syncInstancedPools();
          this.tree.updateLedStringDensity();
          this.updateOrnamentCount();
          if (this.adminUnlocked && !document.getElementById('admin-modal').classList.contains('hidden')) {
            this.renderAdminList();
          }
        }
        this.reconcileUserSessionWithLiveTree(remote);
      } catch {
        // ignore transient errors
      }
    }, 60000);
  }

  initThree() {
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      280
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobile,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    // Cap pixelRatio on phones (1.3x) to cut GPU fragment fill load by ~60% while staying razor sharp!
    this.renderer.setPixelRatio(
      this.isMobile ? Math.min(window.devicePixelRatio, 1.3) : Math.min(window.devicePixelRatio, 1.75)
    );
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isMobile;
    if (!this.isMobile) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = 0.75;
    this.controls.zoomSpeed = 0.9;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 46;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03;

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.camCtrl.setStudioPanelOpen(this.studioOpen, this.mobilePlaceMode);
      this.camCtrl.applyViewOffset();
      if (this.studioPreview) this.studioPreview.resize();
    });
  }

  initModules() {
    this.campus = new CampusScene(this.scene, this.isMobile);
    this.tree = new ChristmasTree(this.scene, this.isMobile);
    this.tree.setCurrentDeviceId(this.deviceId);
    this.santa = new SantaClaus(this.scene, this.isMobile);
    this.camCtrl = new CameraController(this.camera, this.controls);
    this.finale = new SantaFinaleController(this);

    // Default Twilight lighting illuminates ornaments warmly right away
    this.tree.setLightingMode('twilight');
    this.camera.position.copy(this.camCtrl.treeCameraPos);
    this.controls.target.copy(this.camCtrl.treeTargetPos);
    this.camera.lookAt(this.camCtrl.treeTargetPos);

    if (this.userSession.hasSubmitted) {
      this.tree.unlockTopStar();
    }

    // Render Frame 1 immediately and smoothly fade out loading splash!
    this.renderer.render(this.scene, this.camera);
    const splash = document.getElementById('loading-splash');
    if (splash) {
      splash.classList.add('opacity-0');
      setTimeout(() => splash.remove(), 520);
    }
  }

  setSkyModeDirect(mode) {
    this.campus.setSkyMode(mode);
    this.tree.setLightingMode(mode);
    const lbl = document.getElementById('sky-mode-label');
    if (lbl) lbl.textContent = mode === 'day' ? 'Daylight' : mode === 'night' ? 'Night' : 'Twilight';
  }

  getRecordingAudioStream() {
    return festiveAudio.getRecordingStream();
  }

  applyDecoratingPausedState(paused, triggerFinaleNow = false) {
    this.decoratingPaused = Boolean(paused);

    // Update Admin panel controls & badge
    const badge = document.getElementById('admin-decor-status-badge');
    const toggleBtn = document.getElementById('btn-admin-toggle-pause');
    if (badge) {
      badge.textContent = this.decoratingPaused ? 'Paused (Christmas Finale Mode)' : 'Open (Taking Ornaments)';
      badge.className = this.decoratingPaused ? 'text-[#e7c580]' : 'text-emerald-400';
    }
    if (toggleBtn) {
      toggleBtn.textContent = this.decoratingPaused ? 'Resume Decorating' : 'Pause Decorating & Start Finale';
    }

    if (this.decoratingPaused) {
      this.closeStudio(true);
      this.campus.setSnowBoost(true);
      if (triggerFinaleNow) {
        this.finale.playLiveFinale(() => {
          this.updateStudioButtonLabel();
        });
      } else if (!this.finale.isPlaying) {
        // The new normal after Santa has left: no Santa on the ground, only the decorated glowing tree + snow!
        if (this.santa) this.santa.setVisible(false);
      }
    } else {
      this.campus.setSnowBoost(false);
      if (this.santa) this.santa.setVisible(true);
    }

    this.updateStudioButtonLabel();
  }

  playDroneIntroSequence() {
    const introOverlay = document.getElementById('intro-overlay');
    const mainHud = document.getElementById('main-hud');
    const bottomDock = document.getElementById('bottom-dock');

    this.closeStudio(false);
    this.hideInspector();
    introOverlay.classList.remove('hidden', 'opacity-0');
    mainHud.classList.add('opacity-0');
    bottomDock.classList.add('opacity-0');

    this.camCtrl.playDroneIntro(() => {
      introOverlay.classList.add('opacity-0');
      setTimeout(() => introOverlay.classList.add('hidden'), 650);
      mainHud.classList.remove('opacity-0');
      bottomDock.classList.remove('opacity-0');

      if (this.userSession.hasSubmitted) {
        this.showStarUnlockedBanner();
        this.santaSay('Welcome back! Tap the golden star atop the tree anytime for a holiday wish.', 'wave', 6500);
      } else if (!this.userSession.seenGuide) {
        setTimeout(() => this.openGuideModal(), 350);
        this.santaSay('Welcome to Horizon Campus. Let us decorate the tree together.', 'wave', 7000);
      } else {
        this.santaSay('Ready to hang an ornament? Click Help Decorate below.', 'wave', 6500);
      }
    });
  }

  async loadSavedOrnaments() {
    const [saved, wishes, status] = await Promise.all([
      ornamentStorage.loadAll(),
      ornamentStorage.loadWishes(),
      ornamentStorage.loadAppStatus(),
    ]);
    this.ornaments = saved;
    if (Array.isArray(wishes) && wishes.length > 0) {
      this.wishesList = wishes;
    }
    this.ornaments.forEach((o) => this.tree.addOrnament(o, false, false, { skipPoolSync: true }));
    this.tree.syncInstancedPools();
    this.tree.updateLedStringDensity();
    this.updateOrnamentCount();

    // Always reconcile student turns against the real live server ornaments!
    this.reconcileUserSessionWithLiveTree(this.ornaments);

    const isPaused = Boolean(status && status.decoratingPaused);
    if (!this.initialSequenceStarted) {
      this.initialSequenceStarted = true;
      if (isPaused) {
        // When Admin paused decorating -> visitors immediately watch Santa's Snowy Sleigh Finale!
        this.applyDecoratingPausedState(true, true);
      } else {
        this.applyDecoratingPausedState(false, false);
        this.playDroneIntroSequence();
      }
    }
  }

  // Santa interactive guide speech + physical reaction!
  santaSay(message, reaction = 'wave', durationMs = 5500, lookAtWorldPos = null) {
    if (!this.santa || !this.santa.root.visible) return;
    this.santa.react(reaction, lookAtWorldPos);
    const bubble = document.getElementById('santa-bubble');
    const textEl = document.getElementById('santa-bubble-text');
    if (!bubble || !textEl) return;

    textEl.textContent = message;
    this.santaBubbleVisible = true;
    bubble.classList.remove('hidden', 'opacity-0');

    clearTimeout(this.santaMessageTimer);
    this.santaMessageTimer = setTimeout(() => {
      bubble.classList.add('opacity-0');
      setTimeout(() => {
        if (bubble.classList.contains('opacity-0')) {
          bubble.classList.add('hidden');
          this.santaBubbleVisible = false;
        }
      }, 300);
    }, durationMs);
  }

  updateSantaBubbleScreenPos() {
    if (!this.santaBubbleVisible || !this.santa || !this.santa.root.visible || this.finale?.isPlaying) {
      const b = document.getElementById('santa-bubble');
      if (b) b.classList.add('hidden');
      return;
    }
    const bubble = document.getElementById('santa-bubble');
    if (!bubble || this.camCtrl.isPlayingIntro()) {
      if (bubble) bubble.classList.add('hidden');
      return;
    }

    const pos = this.santa.getSpeechAnchorWorldPos();
    pos.project(this.camera);

    // Hide cleanly if behind camera
    if (pos.z > 1) {
      bubble.classList.add('hidden');
      return;
    }

    const x = (pos.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-pos.y * 0.5 + 0.5) * window.innerHeight;

    // Keep comfortably inside screen margins
    const clampedX = Math.max(125, Math.min(window.innerWidth - 125, x));
    const clampedY = Math.max(110, Math.min(window.innerHeight - 90, y));

    bubble.classList.remove('hidden');
    bubble.style.left = `${clampedX}px`;
    bubble.style.top = `${clampedY}px`;
  }

  updateOrnamentCount() {
    const el = document.getElementById('hud-ornament-count');
    // Count permanent published ornaments
    const publishedCount = Array.from(this.tree.ornamentsMap.values()).filter((r) => !r.isDraft).length;
    if (el) el.textContent = String(publishedCount);
  }

  updateStudioButtonLabel() {
    const label = document.getElementById('btn-studio-label');
    if (!label) return;
    if (this.decoratingPaused) {
      label.textContent = 'Watch Christmas Finale';
      return;
    }
    if (this.draftOrnaments.length > 0) {
      label.textContent = `Resume Draft (${this.draftOrnaments.length} placed)`;
      return;
    }
    const remaining = this.getRemainingAllowance();
    if (remaining <= 0) {
      label.textContent = '3 of 3 Ornaments Placed';
    } else if (this.userSession.hasSubmitted) {
      label.textContent = `Add Ornament (${remaining} left)`;
    } else {
      label.textContent = 'Help Decorate the Tree';
    }
  }

  getRemainingAllowance() {
    const used = Number(this.userSession.placedCount || 0) + this.draftOrnaments.length;
    return Math.max(0, MAX_ORNAMENTS_PER_STUDENT - used);
  }

  showStarUnlockedBanner() {
    const banner = document.getElementById('star-unlocked-banner');
    if (banner) banner.classList.remove('hidden');
  }

  // =========================================================================
  // UI BINDINGS
  // =========================================================================
  initUI() {
    // Intro, Drone View & Live Finale Skip/Cancel
    document.getElementById('btn-skip-intro').addEventListener('click', () => this.camCtrl.skipIntro());
    document.getElementById('btn-drone-view').addEventListener('click', () => {
      if (this.decoratingPaused) this.finale.playLiveFinale();
      else this.playDroneIntroSequence();
    });
    document.getElementById('btn-skip-finale')?.addEventListener('click', () => this.finale.skipLiveFinale());
    document.getElementById('btn-cancel-finale-record')?.addEventListener('click', () => this.finale.cancelRecording());

    // Onboarding Guide Modal
    document.getElementById('btn-open-guide').addEventListener('click', () => this.openGuideModal());
    document.getElementById('btn-close-guide').addEventListener('click', () => this.closeGuideModal());
    document.getElementById('btn-guide-explore').addEventListener('click', () => this.closeGuideModal());
    document.getElementById('btn-guide-start').addEventListener('click', () => {
      this.closeGuideModal();
      if (this.decoratingPaused) this.finale.playLiveFinale();
      else this.openStudio();
    });

    // Unlock & gently start Christmas background music on first user interaction!
    const startMusicOnce = () => {
      festiveAudio.unlockAndStartMusic();
      window.removeEventListener('pointerdown', startMusicOnce);
      window.removeEventListener('keydown', startMusicOnce);
    };
    window.addEventListener('pointerdown', startMusicOnce);
    window.addEventListener('keydown', startMusicOnce);

    // Sky Mode Cycler (also dynamically lights up ornaments in Twilight & Night!)
    const skyModes = [
      { id: 'twilight', label: 'Twilight' },
      { id: 'day',      label: 'Daylight' },
      { id: 'night',    label: 'Night' },
    ];
    let skyIdx = 0;
    document.getElementById('btn-sky-mode').addEventListener('click', () => {
      skyIdx = (skyIdx + 1) % skyModes.length;
      const m = skyModes[skyIdx];
      this.campus.setSkyMode(m.id);
      this.tree.setLightingMode(m.id);
      document.getElementById('sky-mode-label').textContent = m.label;
      this.showToast(`Lighting set to ${m.label}`);
    });

    // Dedicated Christmas Background Music Toggle
    const musicBtn = document.getElementById('btn-music');
    const musicLabel = document.getElementById('music-status-label');
    musicBtn.addEventListener('click', () => {
      const on = festiveAudio.toggleMusic();
      musicBtn.classList.toggle('text-[#e7c580]', on);
      musicBtn.classList.toggle('text-slate-500', !on);
      if (musicLabel) musicLabel.textContent = on ? 'Music' : 'Muted';
      this.showToast(on ? 'Christmas music playing' : 'Music paused');
    });

    // Master Sound Toggle
    document.getElementById('btn-sound').addEventListener('click', () => {
      const on = festiveAudio.toggle();
      document.getElementById('icon-sound-on').classList.toggle('hidden', !on);
      document.getElementById('icon-sound-off').classList.toggle('hidden', on);
      musicBtn.classList.toggle('text-[#e7c580]', festiveAudio.musicEnabled);
      musicBtn.classList.toggle('text-slate-500', !festiveAudio.musicEnabled);
      if (musicLabel) musicLabel.textContent = festiveAudio.musicEnabled ? 'Music' : 'Muted';
      this.showToast(on ? 'Audio enabled' : 'Audio muted');
    });

    // Reset View
    document.getElementById('btn-reset-camera').addEventListener('click', () => {
      this.hideInspector();
      this.camCtrl.resetToTree();
      document.getElementById('btn-reset-camera').classList.add('hidden');
    });

    // Top Star Banner Click -> glide smoothly to the Top Star & open Wish!
    document.getElementById('star-unlocked-banner').addEventListener('click', () => {
      this.handleTopStarClick();
    });

    // Search UI
    this.initSearchUI();

    // Split-Screen Ornament Studio + Drag-and-Drop + Finalize Flow
    this.initStudioUI();
    this.initFinalizeUI();

    // Ornament Inspector Controls
    const closeInsp = () => {
      this.hideInspector();
      this.camCtrl.resetToTree();
      document.getElementById('btn-reset-camera').classList.add('hidden');
    };
    document.getElementById('btn-close-inspector').addEventListener('click', closeInsp);
    document.getElementById('btn-insp-back').addEventListener('click', closeInsp);
    document.getElementById('btn-insp-share').addEventListener('click', () => {
      this.openShareModal(this.inspectedOrnament);
    });

    // Top Star Wish Card Controls
    const closeWish = () => {
      document.getElementById('wish-modal').classList.add('hidden');
      this.camCtrl.resetToTree();
      document.getElementById('btn-reset-camera').classList.add('hidden');
    };
    document.getElementById('btn-close-wish').addEventListener('click', closeWish);

    document.getElementById('btn-download-wish').addEventListener('click', async () => {
      const name = this.userSession.studentName || 'Horizon Student';
      const publishedCount = Array.from(this.tree.ornamentsMap.values()).filter((r) => !r.isDraft).length;
      const dataUrl = await composeWishCardImage(name, this.currentWishText, './assets/horizon-logo-color.png', {
        treeCampusDataUrl: this.currentWishCampusTreeUrl,
        ornamentStickerUrls: this.currentWishOrnamentStickerUrls,
        ornamentCount: publishedCount,
      });
      downloadDataUrl(dataUrl, `Horizon-Campus-Wish-${name.replace(/\s+/g, '_')}.png`);
      this.showToast('Wish card saved');
    });

    document.getElementById('btn-share-wish').addEventListener('click', async () => {
      const name = this.userSession.studentName || 'Horizon Student';
      const publishedCount = Array.from(this.tree.ornamentsMap.values()).filter((r) => !r.isDraft).length;
      const dataUrl = await composeWishCardImage(name, this.currentWishText, './assets/horizon-logo-color.png', {
        treeCampusDataUrl: this.currentWishCampusTreeUrl,
        ornamentStickerUrls: this.currentWishOrnamentStickerUrls,
        ornamentCount: publishedCount,
      });
      const caption = `Season's Greetings from Horizon Campus Kandy — "${this.currentWishText}"`;
      const result = await shareImageWithMessage(dataUrl, 'Horizon Campus Wish Card', caption);
      if (result.fallback) {
        downloadDataUrl(dataUrl, `Horizon-Campus-Wish-${name.replace(/\s+/g, '_')}.png`);
        await this.copyText(caption);
        this.showToast('Card saved & caption copied');
      }
    });

    // Share & Admin Panels
    this.initShareUI();
    this.initAdminUI();

    // Global Escape key closes active modal or studio cleanly on desktop
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      ['guide-modal', 'finalize-modal', 'wish-modal', 'share-modal', 'admin-modal'].forEach((id) => {
        document.getElementById(id)?.classList.add('hidden');
      });
      if (this.studioOpen) this.closeStudio(true);
    });

    // 3D Canvas Interactions (Hover, Click Branch to Place, Click Ornament to Zoom, Click Top Star)
    this.initCanvasInteractions();
  }

  openGuideModal() {
    document.getElementById('guide-modal').classList.remove('hidden');
  }

  closeGuideModal() {
    document.getElementById('guide-modal').classList.add('hidden');
    this.userSession.seenGuide = true;
    ornamentStorage.saveUserSession(this.userSession);
  }

  // =========================================================================
  // EXPANDABLE STUDENT SEARCH
  // =========================================================================
  initSearchUI() {
    const toggleBtn = document.getElementById('btn-toggle-search');
    const wrap = document.getElementById('search-box-wrap');
    const input = document.getElementById('student-search-input');
    const resultsBox = document.getElementById('search-results');

    toggleBtn.addEventListener('click', () => {
      wrap.classList.toggle('hidden');
      if (!wrap.classList.contains('hidden')) input.focus();
      else resultsBox.classList.add('hidden');
    });

    input.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) {
        resultsBox.classList.add('hidden');
        return;
      }
      const all = Array.from(this.tree.ornamentsMap.values())
        .filter((r) => !r.isDraft)
        .map((r) => r.data);
      const matches = all
        .filter((o) => o.studentName.toLowerCase().includes(q) || (o.faculty || '').toLowerCase().includes(q))
        .slice(0, 12);

      if (matches.length === 0) {
        resultsBox.innerHTML = `<div class="px-3 py-2 text-xs text-slate-400">No matching ornament found</div>`;
      } else {
        resultsBox.innerHTML = matches
          .map(
            (o) => `
            <button data-id="${o.id}" class="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 transition flex items-center justify-between gap-2">
              <div class="truncate">
                <div class="text-xs font-medium text-[#f5f2eb] truncate">${this.escapeHtml(o.studentName)}</div>
                <div class="text-[10px] text-slate-400 truncate">${this.escapeHtml(o.faculty || 'Horizon Campus')}</div>
              </div>
              <span class="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25" style="background:${o.config?.primaryColor || '#A61C2B'}"></span>
            </button>`
          )
          .join('');
      }
      resultsBox.classList.remove('hidden');

      resultsBox.querySelectorAll('button[data-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          resultsBox.classList.add('hidden');
          input.value = '';
          wrap.classList.add('hidden');
          this.inspectOrnamentById(id);
        });
      });
    });

    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target) && !toggleBtn.contains(e.target)) {
        resultsBox.classList.add('hidden');
      }
    });
  }

  // =========================================================================
  // SPLIT-SCREEN STUDIO + MULTI-ITEM COMPOSER + DRAG-AND-DROP PLACEMENT
  // =========================================================================
  initStudioUI() {
    document.getElementById('btn-open-studio').addEventListener('click', () => {
      if (this.decoratingPaused) {
        this.finale.playLiveFinale();
        return;
      }
      if (this.getRemainingAllowance() <= 0 && this.draftOrnaments.length === 0) {
        this.showToast('You have placed all 3 ornaments. Tap the Top Star for your Horizon wish.');
        return;
      }
      this.openStudio();
    });

    document.getElementById('btn-close-studio').addEventListener('click', () => this.closeStudio(true));

    // Clean 2-tab switcher (Ornaments vs Colors & Finish) with helpful toast guides!
    const switchStudioTab = (target) => {
      document.querySelectorAll('[data-studio-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-studio-tab') === target);
      });
      ['base', 'finish'].forEach((id) => {
        const panel = document.getElementById(`tab-panel-${id}`);
        if (panel) panel.classList.toggle('hidden', id !== target);
      });
      if (target === 'finish') {
        const dot = document.getElementById('colors-tab-dot');
        if (dot) dot.classList.add('hidden');
        if (!this.hasVisitedColorsTab) {
          this.hasVisitedColorsTab = true;
          this.showToast('Pick a primary color & accent trim — watch your 3D ornament update live!', 4000);
        }
      }
    };

    document.querySelectorAll('[data-studio-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchStudioTab(btn.getAttribute('data-studio-tab')));
    });

    const goColorsBtn = document.getElementById('btn-go-colors-tab');
    if (goColorsBtn) {
      goColorsBtn.addEventListener('click', () => switchStudioTab('finish'));
    }

    this.renderStudioControls();

    // Color pickers & monogram
    document.getElementById('primary-color-picker').addEventListener('input', (e) => {
      this.currentConfig.primaryColor = e.target.value;
      this.syncStudioUI();
    });
    document.getElementById('accent-color-picker').addEventListener('input', (e) => {
      this.currentConfig.accentColor = e.target.value;
      this.syncStudioUI();
    });
    document.getElementById('input-initials').addEventListener('input', (e) => {
      this.currentConfig.initials = e.target.value.toUpperCase().slice(0, 2);
      this.refreshPreviews();
    });

    // Confirm previewed branch spot into Draft Tray (up to 3 ornaments before signing!)
    document.getElementById('btn-confirm-spot').addEventListener('click', () => this.confirmCurrentSpot());

    // Mobile Full-Screen Placement Mode Controls (Full-screen editor -> collapses cleanly to tiny bar while placing!)
    document.getElementById('btn-mobile-place-mode').addEventListener('click', () => this.setMobilePlaceMode(true));
    document.getElementById('btn-mobile-place-inline').addEventListener('click', () => this.setMobilePlaceMode(true));
    document.getElementById('btn-mobile-edit-design').addEventListener('click', () => this.setMobilePlaceMode(false));
    document.getElementById('btn-mobile-confirm-spot').addEventListener('click', () => this.confirmCurrentSpot());
    document.getElementById('btn-mobile-finish').addEventListener('click', () => {
      document.getElementById('btn-open-finalize').click();
    });

    // Drag-and-Drop directly from Studio onto the 3D Tree!
    this.initDragToTree();
  }

  setMobilePlaceMode(minimized) {
    this.mobilePlaceMode = minimized && window.innerWidth < 768;
    const drawer = document.getElementById('studio-drawer');
    const bar = document.getElementById('mobile-place-bar');

    if (this.mobilePlaceMode) {
      drawer.classList.add('drawer-closed');
      bar.classList.remove('hidden');
      // Pause mini preview renderer so mobile GPU dedicates 100% power to the main 3D tree!
      if (this.studioPreview) this.studioPreview.stop();
      this.camCtrl.setStudioPanelOpen(true, true);
    } else {
      bar.classList.add('hidden');
      if (this.studioOpen) {
        drawer.classList.remove('drawer-closed');
        if (this.studioPreview) this.studioPreview.start();
        this.camCtrl.setStudioPanelOpen(true, false);
      }
    }
    this.updatePlacementStatusUI();
  }

  openStudio() {
    this.hideInspector();
    this.studioOpen = true;
    this.mobilePlaceMode = false;
    document.getElementById('mobile-place-bar').classList.add('hidden');
    document.getElementById('studio-drawer').classList.remove('drawer-closed');
    document.getElementById('bottom-dock').classList.add('opacity-0', 'pointer-events-none');

    // Shift 3D tree smoothly left on desktop (or upward on mobile)
    this.camCtrl.setStudioPanelOpen(true, false);

    const host = document.getElementById('preview-canvas-host');
    if (!this.studioPreview) {
      this.studioPreview = new CustomizerPreview(host);
    }
    this.studioPreview.updateConfig(this.currentConfig);
    this.studioPreview.start();

    this.renderDraftSlots();
    this.updatePlacementStatusUI();
    this.showToast('Pick an ornament, then open Colors & Finish to choose your colors.', 4200);
    this.santaSay('Pick your favorite ornament, style its colors, then tap any open branch on the tree.', 'wave', 6500);
  }

  closeStudio(clearUnsavedPreview = true) {
    this.studioOpen = false;
    this.mobilePlaceMode = false;
    document.getElementById('studio-drawer').classList.add('drawer-closed');
    document.getElementById('mobile-place-bar').classList.add('hidden');
    if (!this.camCtrl.isPlayingIntro()) {
      document.getElementById('bottom-dock').classList.remove('opacity-0', 'pointer-events-none');
    }
    this.camCtrl.setStudioPanelOpen(false, false);
    if (this.studioPreview) this.studioPreview.stop();

    if (clearUnsavedPreview) {
      this.pendingSpot = null;
      this.tree.clearPlacementPreview();
    }
    this.updateStudioButtonLabel();
  }

  renderStudioControls() {
    // Base Shapes
    const shapeHost = document.getElementById('shape-options');
    shapeHost.innerHTML = ORNAMENT_SHAPES.map(
      (s) => `<button type="button" data-single="shape" data-val="${s.id}" class="studio-chip rounded-xl px-3 py-2 text-xs font-medium text-left">${s.label}</button>`
    ).join('');

    // Material Finishes
    const matHost = document.getElementById('material-options');
    matHost.innerHTML = ORNAMENT_MATERIALS.map(
      (m) => `<button type="button" data-single="material" data-val="${m.id}" class="studio-chip rounded-xl px-3 py-2 text-xs font-medium text-left">${m.label}</button>`
    ).join('');

    // Patterns
    const patHost = document.getElementById('pattern-options');
    patHost.innerHTML = ORNAMENT_PATTERNS.map(
      (p) => `<button type="button" data-single="pattern" data-val="${p.id}" class="studio-chip rounded-lg px-2 py-1.5 text-[11px] font-medium text-center">${p.label}</button>`
    ).join('');

    // Single-select bindings (16 Standalone Ornaments, Surface Finish, Patterns)
    const shapeReactions = {
      gingerbread: 'A gingerbread friend — classic Christmas charm.',
      snowman: 'A cheerful snowman! He will look lovely in the pine.',
      reindeer: 'Rudolph would approve of that reindeer ornament.',
      santa_claus: 'Ho ho ho — a mini Santa on the tree!',
      snowflake: 'A crystalline snowflake — it will shimmer at night.',
      stocking: 'A cozy holiday stocking, ready for the branches.',
      giftbox: 'A neatly wrapped gift box with a gold ribbon.',
      angel: 'A golden holiday angel watching over the tree.',
      tree_mini: 'A tiny Christmas tree on our big tree — charming!',
      mitten: 'A cozy knit winter mitten — warm and festive.',
    };

    document.querySelectorAll('#studio-drawer [data-single]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-single');
        const val = btn.getAttribute('data-val');
        this.currentConfig[key] = val;
        this.syncStudioUI();

        if (key === 'shape') {
          const shapeObj = ORNAMENT_SHAPES.find((s) => s.id === val);
          const label = shapeObj ? shapeObj.label : 'Ornament';
          if (!this.hasVisitedColorsTab) {
            const dot = document.getElementById('colors-tab-dot');
            if (dot) dot.classList.remove('hidden');
            this.showToast(`${label} chosen — tap Colors & Finish to pick your colors!`, 3800);
          } else {
            this.showToast(`${label} selected — try matching colors in Colors & Finish.`, 3000);
          }
          if (shapeReactions[val]) {
            this.santaSay(shapeReactions[val], 'wave', 4200);
          }
        }
      });
    });

    // Swatches with friendly color-choosing toast guidance
    const buildSwatches = (hostId, key, pickerId) => {
      const host = document.getElementById(hostId);
      host.innerHTML = COLOR_PALETTE.map(
        (hex) => `<button type="button" data-swatch="${key}" data-val="${hex}" class="swatch-dot" style="background:${hex}"></button>`
      ).join('');
      host.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-val');
          this.currentConfig[key] = val;
          document.getElementById(pickerId).value = val;
          this.syncStudioUI();
          if (!this.hasPickedColorGuide) {
            this.hasPickedColorGuide = true;
            this.showToast(
              this.isMobile
                ? 'Nice color! Try an accent trim, then tap Place on Tree.'
                : 'Nice color! Try an accent trim, then tap any open branch on the tree.',
              3800
            );
          }
        });
      });
    };

    buildSwatches('primary-color-swatches', 'primaryColor', 'primary-color-picker');
    buildSwatches('accent-color-swatches', 'accentColor', 'accent-color-picker');

    this.syncStudioUI();
  }

  syncStudioUI() {
    document.querySelectorAll('#studio-drawer [data-single]').forEach((el) => {
      const k = el.getAttribute('data-single');
      el.classList.toggle('active', this.currentConfig[k] === el.getAttribute('data-val'));
    });

    document.querySelectorAll('#studio-drawer [data-swatch]').forEach((el) => {
      const k = el.getAttribute('data-swatch');
      const active = (this.currentConfig[k] || '').toLowerCase() === el.getAttribute('data-val').toLowerCase();
      el.classList.toggle('active', active);
    });

    this.refreshPreviews();
  }

  refreshPreviews() {
    if (this.studioPreview) {
      this.studioPreview.updateConfig(this.currentConfig);
    }
    if (this.pendingSpot) {
      this.tree.updatePlacementPreview(
        this.currentConfig,
        new THREE.Vector3(this.pendingSpot.x, this.pendingSpot.y, this.pendingSpot.z),
        this.pendingSpot.open
      );
    }
  }

  // Drag-and-Drop directly from Studio Handle onto any Branch of the 3D Tree!
  initDragToTree() {
    const dragBtn = document.getElementById('btn-drag-to-tree');
    const ghostPill = document.getElementById('drag-ghost-pill');

    dragBtn.addEventListener('pointerdown', (e) => {
      if (this.getRemainingAllowance() <= 0) {
        this.showToast('You have reached the 3 ornament limit. Click Finish & Sign.');
        return;
      }
      e.preventDefault();
      // On mobile, collapse the sheet automatically as soon as user starts dragging onto the tree!
      if (window.innerWidth < 768) {
        this.setMobilePlaceMode(true);
      }
      this.isDraggingToTree = true;
      this.controls.enabled = false;
      ghostPill.classList.remove('hidden');
      ghostPill.style.left = `${e.clientX}px`;
      ghostPill.style.top = `${e.clientY}px`;
      ghostPill.textContent = 'Drag onto a branch';
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDraggingToTree) return;
      ghostPill.style.left = `${e.clientX}px`;
      ghostPill.style.top = `${e.clientY}px`;

      const hit = this.raycastTreeSurface(e.clientX, e.clientY);
      if (hit) {
        const snapped = this.tree.snapPointToTreeSurface(hit);
        const open = this.tree.isSpotOpen(snapped);
        this.pendingSpot = {
          x: Number(snapped.x.toFixed(3)),
          y: Number(snapped.y.toFixed(3)),
          z: Number(snapped.z.toFixed(3)),
          open,
        };
        this.tree.updatePlacementPreview(this.currentConfig, snapped, open);
        ghostPill.textContent = open ? 'Release to preview here' : 'Spot occupied — move slightly';
      } else {
        ghostPill.textContent = 'Move over the Christmas tree';
      }
    });

    window.addEventListener('pointerup', () => {
      if (!this.isDraggingToTree) return;
      this.isDraggingToTree = false;
      this.controls.enabled = true;
      ghostPill.classList.add('hidden');
      this.updatePlacementStatusUI();
    });
  }

  raycastTreeSurface(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.tree.placementSurface, false);
    return hits.length > 0 ? hits[0].point : null;
  }

  updatePlacementStatusUI() {
    const statusEl = document.getElementById('placement-status-text');
    const confirmBtn = document.getElementById('btn-confirm-spot');
    const inlineCount = document.getElementById('draft-count-inline');
    const mobHint = document.getElementById('mobile-place-hint');
    const mobConfirm = document.getElementById('btn-mobile-confirm-spot');
    const mobFinish = document.getElementById('btn-mobile-finish');
    const mobCount = document.getElementById('mobile-draft-count');

    const totalUsed = Number(this.userSession.placedCount || 0) + this.draftOrnaments.length;

    inlineCount.textContent = String(totalUsed);
    if (mobCount) mobCount.textContent = String(totalUsed);
    if (mobFinish) mobFinish.disabled = this.draftOrnaments.length === 0;

    if (this.getRemainingAllowance() <= 0) {
      statusEl.textContent = 'All 3 ornaments placed. Click Finish & Sign below.';
      if (mobHint) mobHint.textContent = 'All 3 placed — tap Finish to sign your name';
      confirmBtn.disabled = true;
      if (mobConfirm) mobConfirm.disabled = true;
      return;
    }

    if (!this.pendingSpot) {
      statusEl.textContent = 'Click an open branch on the tree — or drag below to preview.';
      if (mobHint) mobHint.textContent = 'Rotate & tap any open branch to preview';
      confirmBtn.disabled = true;
      if (mobConfirm) mobConfirm.disabled = true;
    } else if (!this.pendingSpot.open) {
      statusEl.textContent = 'That spot is close to another ornament. Pick an open branch.';
      if (mobHint) mobHint.textContent = 'Spot taken — tap an open branch nearby';
      confirmBtn.disabled = true;
      if (mobConfirm) mobConfirm.disabled = true;
    } else {
      statusEl.textContent = 'Preview active on the tree. Adjust your design or confirm this spot.';
      if (mobHint) mobHint.textContent = 'Preview active — tap Confirm Spot to hang';
      confirmBtn.disabled = false;
      if (mobConfirm) mobConfirm.disabled = false;
    }
  }

  confirmCurrentSpot() {
    if (!this.pendingSpot || !this.pendingSpot.open) return;
    if (this.getRemainingAllowance() <= 0) return;

    const draftId = `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const draft = {
      id: draftId,
      studentName: 'Preview (Unsaved)',
      faculty: '',
      note: '',
      config: {
        ...this.currentConfig,
        charms: [...this.currentConfig.charms],
      },
      position: {
        x: this.pendingSpot.x,
        y: this.pendingSpot.y,
        z: this.pendingSpot.z,
      },
    };

    this.draftOrnaments.push(draft);
    this.tree.addOrnament(draft, true, true);
    festiveAudio.playHangSuccess();

    // Reset live preview so student can place a 2nd or 3rd ornament or click Finish & Sign!
    this.pendingSpot = null;
    this.tree.clearPlacementPreview();
    this.renderDraftSlots();
    this.updatePlacementStatusUI();

    const rem = this.getRemainingAllowance();
    if (rem > 0) {
      this.showToast(`Ornament placed. You can add ${rem} more or click Finish & Sign.`);
      this.santaSay(`Splendid placement! You can hang ${rem} more, or click Finish & Sign.`, 'celebrate', 5500);
    } else {
      this.showToast('3 of 3 ornaments placed. Click Finish & Sign to publish.');
      this.santaSay('All three placed beautifully. Click Finish & Sign to add your name.', 'celebrate', 6000);
    }
  }

  renderDraftSlots() {
    const row = document.getElementById('draft-slots-row');
    const footerCount = document.getElementById('draft-count-footer');
    const finishBtn = document.getElementById('btn-open-finalize');

    const totalUsed = Number(this.userSession.placedCount || 0) + this.draftOrnaments.length;
    footerCount.textContent = String(totalUsed);
    finishBtn.disabled = this.draftOrnaments.length === 0;
    const mobFinish = document.getElementById('btn-mobile-finish');
    const mobCount = document.getElementById('mobile-draft-count');
    if (mobFinish) mobFinish.disabled = this.draftOrnaments.length === 0;
    if (mobCount) mobCount.textContent = String(totalUsed);

    const publishedCount = Number(this.userSession.placedCount || 0);
    let html = '';
    for (let i = 0; i < MAX_ORNAMENTS_PER_STUDENT; i++) {
      if (i < publishedCount) {
        html += `
          <div class="flex-1 bg-emerald-500/10 border border-emerald-400/30 rounded-xl px-2.5 py-1.5 text-center text-[10px] text-emerald-300 font-medium">
            Published
          </div>`;
      } else {
        const draftIdx = i - publishedCount;
        const draft = this.draftOrnaments[draftIdx];
        if (draft) {
          const shapeName = ORNAMENT_SHAPES.find((s) => s.id === draft.config.shape)?.label || 'Ornament';
          html += `
            <div class="flex-1 bg-white/8 border border-amber-300/40 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1 text-[11px]">
              <span class="flex items-center gap-1.5 truncate">
                <span class="w-2 h-2 rounded-full shrink-0" style="background:${draft.config.primaryColor}"></span>
                <span class="truncate text-[#f5f2eb]">${shapeName}</span>
              </span>
              <button type="button" data-remove-draft="${draft.id}" class="text-slate-400 hover:text-rose-300 text-xs leading-none" title="Remove">×</button>
            </div>`;
        } else {
          html += `
            <div class="flex-1 border border-dashed border-white/15 rounded-xl px-2.5 py-1.5 text-center text-[10px] text-slate-500">
              Slot ${i + 1}
            </div>`;
        }
      }
    }
    row.innerHTML = html;

    row.querySelectorAll('[data-remove-draft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-remove-draft');
        this.draftOrnaments = this.draftOrnaments.filter((d) => d.id !== id);
        this.tree.removeOrnamentById(id);
        this.renderDraftSlots();
        this.updatePlacementStatusUI();
      });
    });
  }

  // =========================================================================
  // FINALIZE & SIGN FLOW (Only asked AFTER placing 1–3 ornaments!)
  // =========================================================================
  initFinalizeUI() {
    const modal = document.getElementById('finalize-modal');
    const facultySelect = document.getElementById('input-faculty');
    facultySelect.innerHTML = FACULTIES.map(
      (f) => `<option value="${f}" class="bg-slate-900">${f}</option>`
    ).join('');
    if (this.userSession.faculty) facultySelect.value = this.userSession.faculty;

    document.getElementById('btn-open-finalize').addEventListener('click', () => {
      if (this.draftOrnaments.length === 0) return;
      const nameInput = document.getElementById('input-student-name');
      if (this.userSession.studentName && !nameInput.value) {
        nameInput.value = this.userSession.studentName;
      }
      document.getElementById('finalize-error').classList.add('hidden');
      modal.classList.remove('hidden');
      nameInput.focus();
    });

    const closeModal = () => modal.classList.add('hidden');
    document.getElementById('btn-close-finalize').addEventListener('click', closeModal);
    document.getElementById('btn-cancel-finalize').addEventListener('click', closeModal);

    const publishBtn = document.getElementById('btn-publish-ornaments');
    publishBtn.addEventListener('click', async () => {
      if (this.isPublishing || this.draftOrnaments.length === 0) return;

      const nameVal = document.getElementById('input-student-name').value.trim();
      const facultyVal = document.getElementById('input-faculty').value;
      const noteVal = document.getElementById('input-student-note').value.trim();
      const errEl = document.getElementById('finalize-error');

      if (nameVal.length < 2) {
        errEl.textContent = 'Please enter your name.';
        errEl.classList.remove('hidden');
        return;
      }

      // 1. Smart Client Content Moderation Check (blocks negative / abusive content!)
      const modCheck = moderateSubmission({
        studentName: nameVal,
        note: noteVal,
        initials: this.draftOrnaments.map((d) => d.config.initials || '').join(' '),
      });
      if (!modCheck.safe) {
        errEl.textContent = modCheck.reason;
        errEl.classList.remove('hidden');
        return;
      }

      errEl.classList.add('hidden');
      this.isPublishing = true;
      publishBtn.disabled = true;
      publishBtn.textContent = 'Publishing…';

      try {
        // Build finalized ornament records
        const now = new Date().toISOString();
        const finalizedBatch = this.draftOrnaments.map((d, idx) => ({
          id: `orn_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          deviceId: this.deviceId,
          studentName: nameVal,
          faculty: facultyVal,
          note: noteVal,
          createdAt: now,
          config: d.config,
          position: d.position,
        }));

        // 2. Save to Backend with Server-Side Content Moderation!
        const saveRes = await ornamentStorage.saveBatch(finalizedBatch);
        if (!saveRes.ok && saveRes.flagged) {
          errEl.textContent = saveRes.error;
          errEl.classList.remove('hidden');
          return;
        }

        // Replace draft meshes with permanent signed records
        this.draftOrnaments.forEach((d) => this.tree.removeOrnamentById(d.id, true));
        this.draftOrnaments = [];

        let lastRec = null;
        finalizedBatch.forEach((orn) => {
          this.ornaments.push(orn);
          lastRec = this.tree.addOrnament(orn, false, false, { skipPoolSync: true });
          if (lastRec) this.tree.spawnSparkleBurst(lastRec.basePos, '#FDE68A', 28);
        });
        this.tree.syncInstancedPools();
        this.tree.updateLedStringDensity();

        this.userSession = {
          ...this.userSession,
          studentName: nameVal,
          faculty: facultyVal,
          hasSubmitted: true,
          placedCount: Number(this.userSession.placedCount || 0) + finalizedBatch.length,
          ownedIds: [...(this.userSession.ownedIds || []), ...finalizedBatch.map((o) => o.id)],
        };
        ornamentStorage.saveUserSession(this.userSession);

        // Unlock the Top Star wish!
        this.tree.unlockTopStar();
        this.updateOrnamentCount();
        this.updateStudioButtonLabel();
        this.showStarUnlockedBanner();

        closeModal();
        this.closeStudio(true);
        document.getElementById('input-student-note').value = '';
        festiveAudio.playGiftOpen();

        if (lastRec) {
          this.camCtrl.focusOnOrnament(lastRec.basePos, () => {
            this.showInspector(lastRec.data);
            this.showToast('Published to the tree. Click the Top Star for your Horizon Campus wish.');
            this.santaSay(`Wonderful work, ${nameVal}! Tap the golden star atop the tree for your Horizon wish.`, 'point_up', 7500);
          });
          document.getElementById('btn-reset-camera').classList.remove('hidden');
        }
      } finally {
        this.isPublishing = false;
        publishBtn.disabled = false;
        publishBtn.textContent = 'Publish to the Tree';
      }
    });
  }

  // =========================================================================
  // 3D CANVAS INTERACTIONS (Hover Tooltips, Click Branch, Click Ornament, Top Star)
  // =========================================================================
  initCanvasInteractions() {
    const tooltip = document.getElementById('hover-tooltip');
    const tipName = document.getElementById('tooltip-name');
    const tipSub = document.getElementById('tooltip-sub');

    const updateNdc = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const runHoverRaycast = (clientX, clientY) => {
      if (this.camCtrl.isPlayingIntro() || this.finale?.isPlaying || this.finale?.isRecording) {
        return { ornamentId: null, isTopStar: false, isSanta: false };
      }
      updateNdc(clientX, clientY);
      this.raycaster.setFromCamera(this.pointer, this.camera);

      // 1. Check Top Star
      if (this.tree.topStarPickTarget) {
        const starHits = this.raycaster.intersectObject(this.tree.topStarPickTarget, false);
        if (starHits.length > 0) return { ornamentId: null, isTopStar: true, isSanta: false };
      }

      // 2. Check Santa Claus (only while Santa is still standing by the tree!)
      if (this.santa && this.santa.root.visible && this.santa.pickTarget) {
        const santaHits = this.raycaster.intersectObject(this.santa.pickTarget, false);
        if (santaHits.length > 0) return { ornamentId: null, isTopStar: false, isSanta: true };
      }

      // 3. Check ALL published ornaments (Hero meshes + all 18,000 GPU Instanced ornaments!)
      if (!this.studioOpen) {
        const hitOrnamentId = this.tree.pickOrnament(this.raycaster);
        if (hitOrnamentId) {
          return { ornamentId: hitOrnamentId, isTopStar: false, isSanta: false };
        }
      }

      return { ornamentId: null, isTopStar: false, isSanta: false };
    };

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || this.isDraggingToTree) return;
      const { ornamentId, isTopStar, isSanta } = runHoverRaycast(e.clientX, e.clientY);

      this.tree.setHoveredOrnament(ornamentId);
      this.tree.setTopStarHovered(isTopStar);
      if (this.santa) this.santa.setHovered(isSanta);

      if (isTopStar) {
        this.canvas.style.cursor = 'pointer';
        tipName.textContent = 'Horizon Campus Star';
        tipSub.textContent = this.tree.topStarUnlocked
          ? 'Click to reveal your holiday wish'
          : 'Decorate the tree first to unlock your wish';
        tooltip.style.left = `${e.clientX}px`;
        tooltip.style.top = `${e.clientY}px`;
        tooltip.classList.remove('hidden');
        return;
      }

      if (isSanta) {
        this.canvas.style.cursor = 'pointer';
        tipName.textContent = 'Santa Claus';
        tipSub.textContent = 'Click for a guiding tip';
        tooltip.style.left = `${e.clientX}px`;
        tooltip.style.top = `${e.clientY}px`;
        tooltip.classList.remove('hidden');
        return;
      }

      if (ornamentId) {
        const rec = this.tree.getOrnamentRecord(ornamentId);
        if (rec && !rec.isDraft) {
          this.canvas.style.cursor = 'pointer';
          tipName.textContent = rec.data.studentName;
          tipSub.textContent = `${rec.data.faculty || 'Horizon Campus'} • Click to view`;
          tooltip.style.left = `${e.clientX}px`;
          tooltip.style.top = `${e.clientY}px`;
          tooltip.classList.remove('hidden');
          return;
        }
      }

      if (this.studioOpen) {
        const onTree = this.raycastTreeSurface(e.clientX, e.clientY);
        this.canvas.style.cursor = onTree ? 'crosshair' : 'grab';
      } else {
        this.canvas.style.cursor = 'grab';
      }
      tooltip.classList.add('hidden');
    });

    const activePointers = new Set();
    let wasMultiTouch = false;

    this.canvas.addEventListener('pointerdown', (e) => {
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) wasMultiTouch = true;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    this.canvas.addEventListener('pointercancel', (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) wasMultiTouch = false;
    });

    this.canvas.addEventListener('pointerup', (e) => {
      activePointers.delete(e.pointerId);
      if (wasMultiTouch) {
        if (activePointers.size === 0) wasMultiTouch = false;
        return; // Ignore 2-finger pinch-zoom release!
      }
      if (this.isDraggingToTree) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 8) return; // User rotated the tree

      tooltip.classList.add('hidden');

      // In Studio Mode -> clicking an empty branch previews the custom ornament right there!
      if (this.studioOpen) {
        if (this.getRemainingAllowance() <= 0) {
          this.showToast('You have placed 3 ornaments. Click Finish & Sign.');
          return;
        }
        const hit = this.raycastTreeSurface(e.clientX, e.clientY);
        if (hit) {
          const snapped = this.tree.snapPointToTreeSurface(hit);
          const open = this.tree.isSpotOpen(snapped);
          this.pendingSpot = {
            x: Number(snapped.x.toFixed(3)),
            y: Number(snapped.y.toFixed(3)),
            z: Number(snapped.z.toFixed(3)),
            open,
          };
          this.tree.updatePlacementPreview(this.currentConfig, snapped, open);
          this.updatePlacementStatusUI();
          if (!open) {
            this.showToast('That spot is occupied — tap an open branch.');
            this.santaSay('That branch is taken — try an open space nearby.', 'spot_taken', 4200);
          } else {
            festiveAudio.playInspectChime();
            this.santaSay('Lovely branch! Click Confirm Spot when it looks just right.', 'spot_preview', 4800, snapped);
          }
        }
        return;
      }

      const { ornamentId, isTopStar, isSanta } = runHoverRaycast(e.clientX, e.clientY);
      if (isTopStar) {
        this.handleTopStarClick();
      } else if (isSanta) {
        festiveAudio.playInspectChime();
        if (!this.userSession.hasSubmitted) {
          this.santaSay('Click Help Decorate the Tree below to craft up to 3 custom ornaments.', 'wave', 5800);
        } else {
          this.santaSay('The tree is glowing! Tap the golden Top Star whenever you would like a Horizon wish.', 'point_up', 5800);
        }
      } else if (ornamentId) {
        const rec = this.tree.getOrnamentRecord(ornamentId);
        if (rec && !rec.isDraft) this.inspectOrnamentById(ornamentId);
      }
    });
  }

  inspectOrnamentById(id) {
    const rec = this.tree.getOrnamentRecord(id);
    if (!rec) return;
    // Immediately hydrate full multi-charm 3D detail as camera zooms in!
    this.tree.setInspectedOrnament(id);
    festiveAudio.playInspectChime();
    this.camCtrl.focusOnOrnament(rec.basePos, () => {
      this.showInspector(rec.data);
    });
    document.getElementById('btn-reset-camera').classList.remove('hidden');
  }

  showInspector(ornament) {
    this.inspectedOrnament = ornament;
    document.getElementById('insp-name').textContent = ornament.studentName;
    document.getElementById('insp-faculty').textContent = ornament.faculty || 'Horizon Campus';

    const noteEl = document.getElementById('insp-note');
    if (ornament.note) {
      noteEl.textContent = ornament.note;
      noteEl.classList.remove('hidden');
    } else {
      noteEl.classList.add('hidden');
    }

    const shapeLabel = ORNAMENT_SHAPES.find((s) => s.id === ornament.config?.shape)?.label || 'Bauble';
    const charms = (ornament.config?.charms || [])
      .map((c) => ORNAMENT_CHARMS.find((x) => x.id === c)?.label)
      .filter(Boolean);

    document.getElementById('insp-meta').innerHTML = [shapeLabel, ...charms]
      .map((tag) => `<span class="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10">${tag}</span>`)
      .join('');

    document.getElementById('inspector-card').classList.remove('hidden');
  }

  hideInspector() {
    this.inspectedOrnament = null;
    if (this.tree) this.tree.setInspectedOrnament(null);
    document.getElementById('inspector-card').classList.add('hidden');
  }

  // Captures a crisp 16:10 live 3D snapshot taken right from the direction Santa is looking!
  // Frames Santa waving toward the lens, the lush decorated Christmas Tree in foreground-right,
  // AND the Horizon Campus Logo Building rising prominently on the left!
  captureTreeWithCampusLogo() {
    const postcardW = 960;
    const postcardH = 600;
    const prevPR = this.renderer.getPixelRatio();
    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);

    const postcardCam = new THREE.PerspectiveCamera(44, postcardW / postcardH, 0.1, 280);
    // Positioned along Santa's forward line of sight (Santa stands at -4.45, 0.06, 3.15 facing yaw +0.56)
    postcardCam.position.set(7.4, 4.7, 25.4);
    postcardCam.lookAt(-8.6, 7.1, -4.6);

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(postcardW, postcardH, false);
    this.renderer.render(this.scene, postcardCam);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');

    // Immediately restore live viewport renderer cleanly before next animation frame
    this.renderer.setPixelRatio(prevPR);
    this.renderer.setSize(prevSize.x, prevSize.y, false);
    this.renderer.render(this.scene, this.camera);
    return dataUrl;
  }

  // Collects ALL of the student's placed ornament configs (up to 3) so every ornament they added shows on their card!
  getStudentOrnamentConfigs(overrideConfigs = null) {
    if (Array.isArray(overrideConfigs) && overrideConfigs.length > 0) {
      return overrideConfigs.slice(0, MAX_ORNAMENTS_PER_STUDENT);
    }
    const ownedSet = new Set(this.userSession.ownedIds || []);
    const mine = this.ornaments
      .filter((o) => (o.deviceId && o.deviceId === this.deviceId) || ownedSet.has(o.id))
      .map((o) => o.config)
      .filter(Boolean);

    if (mine.length > 0) {
      return mine.slice(-MAX_ORNAMENTS_PER_STUDENT);
    }
    if (this.draftOrnaments.length > 0) {
      return this.draftOrnaments.map((d) => d.config).slice(0, MAX_ORNAMENTS_PER_STUDENT);
    }
    return [this.currentConfig];
  }

  // Renders ALL of the student's placed 3D ornaments (1–3) as die-cut white-bordered sticker PNGs!
  async captureStudentOrnamentStickers(overrideConfigs = null) {
    const configs = this.getStudentOrnamentConfigs(overrideConfigs);
    const host = document.getElementById('preview-canvas-host');
    if (!this.studioPreview && host) {
      this.studioPreview = new CustomizerPreview(host);
    }
    if (!this.studioPreview) return [];

    const results = [];
    for (const cfg of configs) {
      const rawPng = this.studioPreview.renderSnapshot(cfg, 280);
      const stickerUrl = await createDieCutStickerFromImage(rawPng, 320, 11);
      results.push(stickerUrl);
    }
    return results;
  }

  renderWishCardOrnamentStickers(stickerUrls) {
    const cluster = document.getElementById('wish-ornament-stickers-cluster');
    if (!cluster) return;
    const list = (stickerUrls || []).filter(Boolean).slice(0, 3);
    if (list.length === 0) {
      cluster.innerHTML = '';
      return;
    }

    // Artful fanned placement for 1, 2, or 3 die-cut ornament stickers around the right & bottom-right edge!
    const layouts = {
      1: [
        'right:-16px; bottom:-18px; width:84px; height:84px; transform:rotate(8deg); z-index:16;',
      ],
      2: [
        'right:-20px; bottom:32px; width:72px; height:72px; transform:rotate(12deg); z-index:15;',
        'right:-8px; bottom:-20px; width:76px; height:76px; transform:rotate(-6deg); z-index:17;',
      ],
      3: [
        'right:-22px; top:6%; width:62px; height:62px; transform:rotate(12deg); z-index:15;',
        'right:-22px; bottom:38px; width:66px; height:66px; transform:rotate(-7deg); z-index:16;',
        'right:-8px; bottom:-24px; width:64px; height:64px; transform:rotate(8deg); z-index:17;',
      ],
    };
    const styles = layouts[list.length] || layouts[1];

    cluster.innerHTML = list
      .map(
        (url, i) => `
        <img
          src="${url}"
          alt="Your custom ornament ${i + 1}"
          class="sticker-ornament-item object-contain"
          style="${styles[i]}"
        />`
      )
      .join('');
  }

  // Interactive TOP STAR Wish Trigger!
  handleTopStarClick(previewOptions = null) {
    const isAdminPreview = Boolean(previewOptions && previewOptions.isPreview);
    if (!isAdminPreview && !this.tree.topStarUnlocked) {
      this.tree.pulseTopStar();
      festiveAudio.playGiftLocked();
      this.showToast('Decorate the tree first to reveal your Horizon Campus wish from the Top Star.');
      return;
    }

    this.hideInspector();
    this.closeStudio(true);
    this.tree.pulseTopStar();
    festiveAudio.playGiftOpen();

    const studentName = (previewOptions && previewOptions.studentName) || this.userSession.studentName || 'Horizon Student';
    const pool = this.wishesList && this.wishesList.length > 0
      ? this.wishesList.map((w) => (typeof w === 'string' ? w : w.text))
      : HORIZON_WISHES;
    const rawWish = pool[Math.floor(Math.random() * pool.length)];
    this.currentWishText = rawWish.includes('{name}')
      ? rawWish.replaceAll('{name}', studentName)
      : `Dear ${studentName}, ${rawWish}`;

    // Capture live Tree + Horizon Logo Building photo (Santa's POV) & ALL of the student's 1–3 ornaments!
    const publishedCount = Array.from(this.tree.ornamentsMap.values()).filter((r) => !r.isDraft).length;
    this.currentWishCampusTreeUrl = this.captureTreeWithCampusLogo();
    const stickersPromise = this.captureStudentOrnamentStickers(previewOptions?.overrideConfigs || null).catch(() => []);

    const starPos = this.tree.getTopStarWorldPosition();
    this.tree.spawnSparkleBurst(starPos, '#FDE68A', 52);

    this.camCtrl.focusOnTopStar(starPos, async () => {
      this.currentWishOrnamentStickerUrls = await stickersPromise;

      document.getElementById('wish-student-name').textContent = studentName;
      document.getElementById('wish-message-text').textContent = this.currentWishText;

      const campusImg = document.getElementById('wish-campus-tree-img');
      if (campusImg && this.currentWishCampusTreeUrl) {
        campusImg.src = this.currentWishCampusTreeUrl;
      }

      this.renderWishCardOrnamentStickers(this.currentWishOrnamentStickerUrls);

      const countBadge = document.getElementById('wish-card-count-badge');
      if (countBadge) {
        countBadge.textContent = publishedCount > 0 ? `${publishedCount} ornaments` : '2026';
      }

      document.getElementById('wish-modal').classList.remove('hidden');
    });
    document.getElementById('btn-reset-camera').classList.remove('hidden');
  }

  // =========================================================================
  // SCREENSHOT & SHARE FLOW
  // =========================================================================
  initShareUI() {
    document.getElementById('btn-open-share').addEventListener('click', () => {
      this.openShareModal(this.inspectedOrnament);
    });
    document.getElementById('btn-close-share').addEventListener('click', () => {
      document.getElementById('share-modal').classList.add('hidden');
    });
    document.getElementById('btn-refresh-snapshot').addEventListener('click', async () => {
      await this.renderSharePreview(this.inspectedOrnament);
      this.showToast('Preview updated');
    });
    document.getElementById('btn-download-snapshot').addEventListener('click', async () => {
      await this.renderSharePreview(this.inspectedOrnament);
      downloadDataUrl(this.currentSnapshotDataUrl, 'Horizon-Campus-Christmas-Tree-2026.png');
      this.showToast('Image downloaded');
    });
    document.getElementById('btn-native-share').addEventListener('click', async () => {
      await this.renderSharePreview(this.inspectedOrnament);
      const msg = document.getElementById('share-message-input').value.trim();
      const res = await shareImageWithMessage(
        this.currentSnapshotDataUrl,
        'Horizon Campus Christmas Tree',
        `${msg}\n${window.location.href}`
      );
      if (res.fallback) {
        downloadDataUrl(this.currentSnapshotDataUrl, 'Horizon-Campus-Christmas-Tree-2026.png');
        await this.copyText(`${msg} ${window.location.href}`);
        this.showToast('Image saved & caption copied');
      }
    });
    document.getElementById('btn-whatsapp-share').addEventListener('click', () => {
      const msg = document.getElementById('share-message-input').value.trim();
      window.open(`https://wa.me/?text=${encodeURIComponent(`${msg} ${window.location.href}`)}`, '_blank', 'noopener');
    });
    document.getElementById('btn-copy-caption').addEventListener('click', async () => {
      const msg = document.getElementById('share-message-input').value.trim();
      await this.copyText(`${msg} ${window.location.href}`);
      this.showToast('Caption copied');
    });
  }

  async openShareModal(focusedOrnament = null) {
    festiveAudio.playShutter();
    const msgInput = document.getElementById('share-message-input');
    const name = focusedOrnament?.studentName || this.userSession.studentName;
    if (focusedOrnament) {
      msgInput.value = `${focusedOrnament.studentName}'s ornament on the Horizon Campus Christmas Tree. Come add yours.`;
    } else if (name) {
      msgInput.value = `I just helped decorate the Horizon Campus Christmas Tree. Find my ornament and add yours.`;
    } else {
      msgInput.value = `Help us decorate the Horizon Campus 3D Christmas Tree for 2026.`;
    }
    await this.renderSharePreview(focusedOrnament);
    document.getElementById('share-modal').classList.remove('hidden');
  }

  async renderSharePreview(focusedOrnament = null) {
    this.renderer.render(this.scene, this.camera);
    const msg = document.getElementById('share-message-input').value.trim();
    const name = focusedOrnament?.studentName || this.userSession.studentName || '';
    const publishedCount = Array.from(this.tree.ornamentsMap.values()).filter((r) => !r.isDraft).length;

    this.currentSnapshotDataUrl = await composeSceneShareImage(this.canvas, {
      studentName: name,
      message: msg,
      ornamentCount: publishedCount,
    });
    document.getElementById('share-preview-img').src = this.currentSnapshotDataUrl;
  }

  // =========================================================================
  // ADMIN MODERATION & CONTENT MANAGEMENT PANEL
  // =========================================================================
  initAdminUI() {
    const modal = document.getElementById('admin-modal');
    const pinGate = document.getElementById('admin-pin-gate');
    const dashboard = document.getElementById('admin-dashboard');
    const pinInput = document.getElementById('admin-pin-input');
    const pinErr = document.getElementById('admin-pin-error');

    const openAdmin = () => {
      modal.classList.remove('hidden');
      if (this.adminUnlocked) {
        pinGate.classList.add('hidden');
        dashboard.classList.remove('hidden');
        this.renderAdminList();
        this.renderAdminWishesList();
      } else {
        pinGate.classList.remove('hidden');
        dashboard.classList.add('hidden');
        pinErr.classList.add('hidden');
        pinInput.value = '';
        setTimeout(() => pinInput.focus(), 80);
      }
    };

    document.getElementById('btn-open-admin').addEventListener('click', openAdmin);
    document.getElementById('btn-close-admin').addEventListener('click', () => modal.classList.add('hidden'));

    const tryUnlock = async () => {
      const ok = await ornamentStorage.verifyAdminPin(pinInput.value.trim());
      if (ok) {
        this.adminUnlocked = true;
        pinGate.classList.add('hidden');
        dashboard.classList.remove('hidden');
        const modeEl = document.getElementById('admin-backend-mode');
        if (modeEl) modeEl.textContent = ornamentStorage.isCloudMode() ? 'Supabase Cloud' : 'Local';
        this.applyDecoratingPausedState(this.decoratingPaused, false);
        this.renderAdminList();
        this.renderAdminWishesList();
      } else {
        pinErr.textContent = 'Incorrect PIN.';
        pinErr.classList.remove('hidden');
      }
    };
    document.getElementById('btn-admin-unlock').addEventListener('click', tryUnlock);
    pinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });

    // Admin tab switcher (Ornaments vs Custom Wishes List)
    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.getAttribute('data-admin-tab');
        document.querySelectorAll('[data-admin-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('admin-tab-ornaments').classList.toggle('hidden', t !== 'ornaments');
        document.getElementById('admin-tab-wishes').classList.toggle('hidden', t !== 'wishes');
        if (t === 'wishes') this.renderAdminWishesList();
      });
    });

    // Custom Wishes Editor Actions
    const wishInput = document.getElementById('admin-new-wish-input');
    document.getElementById('btn-insert-name-tag').addEventListener('click', () => {
      wishInput.value = `${wishInput.value}${wishInput.value && !wishInput.value.endsWith(' ') ? ' ' : ''}{name}`;
      wishInput.focus();
    });
    document.getElementById('btn-admin-add-wish').addEventListener('click', async () => {
      const txt = wishInput.value.trim();
      if (txt.length < 6) {
        this.showToast('Please enter a wish message first.');
        return;
      }
      await ornamentStorage.addWish(txt);
      this.wishesList = await ornamentStorage.loadWishes();
      wishInput.value = '';
      this.renderAdminWishesList();
      this.showToast('Custom wish added to Top Star list');
    });

    const previewWishBtn = document.getElementById('btn-admin-preview-wish');
    if (previewWishBtn) {
      previewWishBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
        this.handleTopStarClick({ isPreview: true, studentName: this.userSession.studentName || 'Horizon Student' });
      });
    }

    document.getElementById('admin-filter-input').addEventListener('input', () => this.renderAdminList());

    // Admin Pause / Resume Decorating + Admin-Only 9:16 Finale Video Export!
    document.getElementById('btn-admin-toggle-pause')?.addEventListener('click', async () => {
      const nextPaused = !this.decoratingPaused;
      const res = await ornamentStorage.setDecoratingPaused(nextPaused);
      this.applyDecoratingPausedState(nextPaused, false);
      if (res.cloudSynced) {
        this.showToast(
          nextPaused
            ? 'Decorating paused! Visitors will now watch Santa’s Christmas Finale.'
            : 'Decorating resumed! Students can add ornaments again.',
          4600
        );
      } else {
        this.showToast('Saved locally — run the short SQL snippet in Supabase to sync Pause/Resume to all visitors.', 5500);
      }
    });

    document.getElementById('btn-admin-watch-finale')?.addEventListener('click', () => {
      modal.classList.add('hidden');
      this.finale.playLiveFinale();
    });

    document.getElementById('btn-admin-download-finale')?.addEventListener('click', async () => {
      modal.classList.add('hidden');
      festiveAudio.unlockAndStartMusic();
      await this.finale.recordFinaleVideo9x16({ cleanMode: false });
    });

    document.getElementById('btn-admin-download-clean')?.addEventListener('click', async () => {
      modal.classList.add('hidden');
      await this.finale.recordFinaleVideo9x16({ cleanMode: true });
    });

    // Sample Crowd Generator (100 - 1,000 Random Ornaments!)
    const sampleInput = document.getElementById('admin-sample-count-input');
    document.querySelectorAll('[data-sample-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const count = Number(btn.getAttribute('data-sample-preset'));
        sampleInput.value = String(count);
        this.generateSampleCrowd(count);
      });
    });
    document.getElementById('btn-admin-generate-samples').addEventListener('click', () => {
      const count = Math.max(1, Math.min(18000, Number(sampleInput.value) || 1000));
      sampleInput.value = String(count);
      this.generateSampleCrowd(count);
    });
    document.getElementById('btn-admin-clear-samples').addEventListener('click', () => {
      this.clearSampleCrowd();
      this.renderAdminList();
    });

    document.getElementById('btn-admin-clear-all').addEventListener('click', async () => {
      await ornamentStorage.clearAll();
      for (const id of Array.from(this.tree.ornamentsMap.keys())) {
        this.tree.removeOrnamentById(id, true);
      }
      this.tree.syncInstancedPools();
      this.tree.updateLedStringDensity();
      this.ornaments = [];
      this.draftOrnaments = [];
      this.demoActive = false;
      document.getElementById('btn-admin-clear-samples').classList.add('hidden');

      // Immediately refresh turns for this user & every connected student!
      this.reconcileUserSessionWithLiveTree([]);
      this.updateOrnamentCount();
      this.renderAdminList();
      this.showToast('All ornaments cleared & student turns refreshed');
    });
  }

  async renderAdminList() {
    const filter = (document.getElementById('admin-filter-input').value || '').trim().toLowerCase();
    const listHost = document.getElementById('admin-ornaments-list');
    const logHost = document.getElementById('admin-mod-log');

    const all = Array.from(this.tree.ornamentsMap.values())
      .filter((r) => !r.isDraft)
      .map((r) => r.data);

    document.getElementById('admin-total-count').textContent = String(all.length);
    const scaleReadout = document.getElementById('admin-scale-readout');
    if (scaleReadout) scaleReadout.textContent = `${Math.round(this.tree.autoScale * 100)}%`;

    const filtered = all.filter(
      (o) =>
        !filter ||
        o.studentName.toLowerCase().includes(filter) ||
        (o.note || '').toLowerCase().includes(filter) ||
        (o.faculty || '').toLowerCase().includes(filter)
    );

    const displayItems = filtered.slice(0, 60);

    if (displayItems.length === 0) {
      listHost.innerHTML = `<div class="text-xs text-slate-500 py-4 text-center border border-dashed border-white/10 rounded-xl">No ornaments published yet</div>`;
    } else {
      const overflowNote =
        filtered.length > displayItems.length
          ? `<div class="text-[11px] text-slate-400 text-center py-1.5">Showing first ${displayItems.length} of ${filtered.length} ornaments. Use filter above to search.</div>`
          : '';
      listHost.innerHTML =
        displayItems
          .map((o) => {
            const risk = scoreOrnamentRisk(o);
            const flaggedBadge = !risk.safe
              ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30">Flagged</span>`
              : '';
            const sampleTag = o.isDemo
              ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-slate-400">Sample</span>`
              : '';
            return `
              <div class="bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-medium text-[#f5f2eb] truncate">${this.escapeHtml(o.studentName)}</span>
                    <span class="text-[10px] text-slate-400 truncate">${this.escapeHtml(o.faculty || '')}</span>
                    ${sampleTag}${flaggedBadge}
                  </div>
                  ${o.note ? `<div class="text-[11px] text-slate-300 mt-0.5 truncate">“${this.escapeHtml(o.note)}”</div>` : ''}
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button data-admin-view="${o.id}" class="btn-ghost text-[10px] px-2.5 py-1 rounded-full">View</button>
                  <button data-admin-del="${o.id}" class="btn-ghost text-[10px] px-2.5 py-1 rounded-full text-rose-300 border-rose-400/30 hover:bg-rose-500/20">Delete</button>
                </div>
              </div>`;
          })
          .join('') + overflowNote;

      listHost.querySelectorAll('[data-admin-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-admin-del');
          await ornamentStorage.deleteById(id);
          this.ornaments = this.ornaments.filter((o) => o.id !== id);
          this.tree.removeOrnamentById(id);
          // Immediately refresh the student's turns when an entry is deleted!
          this.reconcileUserSessionWithLiveTree(this.ornaments);
          this.updateOrnamentCount();
          this.renderAdminList();
          this.showToast('Ornament deleted & student turn refreshed');
        });
      });

      listHost.querySelectorAll('[data-admin-view]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-admin-view');
          document.getElementById('admin-modal').classList.add('hidden');
          this.inspectOrnamentById(id);
        });
      });
    }

    // Load server moderation log
    const logs = await ornamentStorage.getModerationLog();
    if (!logs || logs.length === 0) {
      logHost.innerHTML = `<div class="text-slate-500">No blocked attempts recorded.</div>`;
    } else {
      logHost.innerHTML = logs
        .slice(-8)
        .reverse()
        .map(
          (l) => `
          <div class="bg-rose-950/30 border border-rose-400/20 rounded-lg px-3 py-1.5">
            <span class="text-rose-300 font-medium">${this.escapeHtml(l.studentName || 'Unknown')}</span>
            <span class="text-slate-400"> — ${this.escapeHtml(l.note || '(no note)')}</span>
            <span class="text-[10px] text-rose-400/80 block">${this.escapeHtml(l.reason || 'Blocked')}</span>
          </div>`
        )
        .join('');
    }
  }

  async renderAdminWishesList() {
    this.wishesList = await ornamentStorage.loadWishes(true);
    const host = document.getElementById('admin-wishes-list');
    const countEl = document.getElementById('admin-wishes-count');
    if (countEl) countEl.textContent = String(this.wishesList.length);
    if (!host) return;

    if (this.wishesList.length === 0) {
      host.innerHTML = `<div class="text-xs text-slate-500 py-4 text-center border border-dashed border-white/10 rounded-xl">No custom wishes yet. Add one above.</div>`;
      return;
    }

    host.innerHTML = this.wishesList
      .map((w, idx) => {
        const text = typeof w === 'string' ? w : w.text;
        const delKey = typeof w === 'object' && w.id !== undefined ? w.id : idx;
        return `
        <div class="bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-3">
          <div class="text-xs text-slate-200 leading-relaxed">${this.escapeHtml(text)}</div>
          <button data-del-wish="${delKey}" class="btn-ghost text-[10px] px-2.5 py-1 rounded-full text-rose-300 border-rose-400/30 hover:bg-rose-500/20 shrink-0">Delete</button>
        </div>`;
      })
      .join('');

    host.querySelectorAll('[data-del-wish]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-del-wish'));
        await ornamentStorage.deleteWish(idx);
        this.wishesList = await ornamentStorage.loadWishes();
        this.renderAdminWishesList();
        this.showToast('Wish removed');
      });
    });
  }

  // Instant GPU InstancedMesh Random Sample Crowd Generator (100 to 18,000 ornaments at 60 FPS!)
  generateSampleCrowd(count = 1000) {
    this.sampleGenToken = (this.sampleGenToken || 0) + 1;
    this.clearSampleCrowd(true);
    this.demoActive = true;

    const total = Math.max(1, Math.min(18000, count));
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // Pure data-only population + ONE single GPU InstancedMesh upload (takes ~15ms even for 6,000 ornaments!)
    for (let i = 0; i < total; i++) {
      const st = DEMO_STUDENTS[i % DEMO_STUDENTS.length];
      const suffix = i >= DEMO_STUDENTS.length ? ` #${i + 1}` : '';
      const primary = pick(COLOR_PALETTE);
      const accent = pick(COLOR_PALETTE);

      const data = {
        id: `demo_orn_${i}`,
        studentName: `${st.name}${suffix}`,
        faculty: pick(FACULTIES),
        note: st.note,
        config: {
          shape: pick(ORNAMENT_SHAPES).id,
          material: pick(ORNAMENT_MATERIALS).id,
          primaryColor: primary,
          accentColor: accent,
          pattern: pick(ORNAMENT_PATTERNS).id,
          charms: [],
          initials: '',
        },
        position: this.tree.computeRandomTreeSpot(i, total),
        isDemo: true,
      };
      this.tree.addOrnament(data, false, false, { skipPoolSync: true });
    }

    this.tree.recalculateAutoScale();
    this.tree.syncInstancedPools();
    this.tree.updateLedStringDensity();
    this.updateOrnamentCount();
    document.getElementById('btn-admin-clear-samples').classList.remove('hidden');
    this.renderAdminList();
    this.showToast(`GPU Preview: ${total.toLocaleString()} ornaments (Auto-scale: ${Math.round(this.tree.autoScale * 100)}%)`);
  }

  clearSampleCrowd(silent = false) {
    this.sampleGenToken = (this.sampleGenToken || 0) + 1;
    this.demoActive = false;
    for (const [id, rec] of Array.from(this.tree.ornamentsMap.entries())) {
      if (rec.data.isDemo) this.tree.removeOrnamentById(id, true);
    }
    this.tree.recalculateAutoScale();
    this.tree.syncInstancedPools();
    this.tree.updateLedStringDensity();
    this.updateOrnamentCount();
    const clearBtn = document.getElementById('btn-admin-clear-samples');
    if (clearBtn) clearBtn.classList.add('hidden');
    if (!silent) this.showToast('Sample crowd removed');
  }

  async copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  }

  showToast(message, durationMs = 3600) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => toast.classList.add('hidden'), durationMs);
  }

  escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[m]);
  }

  startAnimationLoop() {
    const animate = () => {
      requestAnimationFrame(animate);
      if (this.finale && this.finale.isRecording) {
        return; // Dedicated 9:16 video recorder drives scene stepping & rendering cleanly!
      }
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      const finaleDrivingCamera = this.finale ? this.finale.update(dt) : false;
      if (!finaleDrivingCamera) {
        this.camCtrl.update(dt);
      }
      this.campus.update(dt, elapsed);
      this.tree.update(dt, elapsed);
      if (this.santa && this.santa.root.visible) this.santa.update(dt, elapsed);
      this.updateSantaBubbleScreenPos();

      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__horizonApp = new HorizonChristmasApp();
});
