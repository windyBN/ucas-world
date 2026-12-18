import * as THREE from 'three';
import {
  UCAS_INSTITUTES,
  BODY_STYLES,
  HAIR_STYLES,
  HAIR_COLORS,
  SKIN_TONES,
  GLASSES_STYLES,
  TOP_STYLES,
  TOP_COLORS,
  BOTTOM_COLORS,
  ACCESSORIES,
  AVATAR_PRESETS,
  randomProfile,
  saveProfile,
} from '../avatar/AvatarConfig.js';
import { buildAvatar } from '../avatar/AvatarBuilder.js';
import { animateAvatar } from '../avatar/AvatarAnimator.js';
import { SPAWN_PRESETS } from '../world/LandmarksData.js';

export class CharacterCreatorUI {
  constructor(initialProfile, onEnterWorld) {
    this.profile = { ...initialProfile };
    this.spawnId = 'west-gate';
    this.realm = 'surface'; // 'surface' | 'upside_down'
    this.onEnterWorld = onEnterWorld;
    this.pose = 'idle';
    this.visible = false;
    this.clock = new THREE.Clock();
    this.turntableYaw = 0.25;
    this.camDist = 3.55;
    this.dragging = false;
    this.lastX = 0;

    this.screenEl = document.getElementById('creator-screen');
    this.canvasEl = document.getElementById('creator-canvas');

    this._initPreview3D();
    this._bindControls();
    this._renderFormState();
    this._rebuildPreviewAvatar();
  }

  _initPreview3D() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvasEl, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    this.camera.position.set(0, 1.22, this.camDist);
    this.camera.lookAt(0, 0.90, 0);

    // Studio 3-point lighting
    const key = new THREE.DirectionalLight('#fff6e8', 2.2);
    key.position.set(2.5, 4.2, 3.2);
    key.castShadow = true;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#8ec0ff', 1.0);
    fill.position.set(-3.2, 2.2, 1.8);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight('#ffbe78', 1.2);
    rim.position.set(0.4, 2.8, -3.5);
    this.scene.add(rim);

    this.scene.add(new THREE.HemisphereLight('#c4dcff', '#2c384a', 0.85));

    // Sleek UCAS illuminated pedestal turntable
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.96, 0.14, 36),
      new THREE.MeshStandardMaterial({ color: '#1b2b44', roughness: 0.35, metalness: 0.55 })
    );
    ped.position.y = -0.07;
    ped.receiveShadow = true;
    this.scene.add(ped);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.018, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#4da3ff' })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.005;
    this.scene.add(ring);

    this.avatarRoot = new THREE.Group();
    this.scene.add(this.avatarRoot);

    // Drag to rotate + wheel zoom
    this.canvasEl.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.canvasEl.setPointerCapture(e.pointerId);
    });
    this.canvasEl.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      this.lastX = e.clientX;
      this.turntableYaw += dx * 0.012;
    });
    this.canvasEl.addEventListener('pointerup', () => {
      this.dragging = false;
    });
    this.canvasEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.002, 2.1, 4.4);
    }, { passive: false });

    window.addEventListener('resize', () => this._resize());
  }

  _resize() {
    if (!this.visible) return;
    const rect = this.canvasEl.parentElement.getBoundingClientRect();
    const w = Math.max(200, rect.width);
    const h = Math.max(200, rect.height);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _rebuildPreviewAvatar() {
    while (this.avatarRoot.children.length) {
      this.avatarRoot.remove(this.avatarRoot.children[0]);
    }
    this.previewAvatar = buildAvatar(this.profile, { showNameplate: false });
    this.avatarRoot.add(this.previewAvatar);
  }

  _bindControls() {
    const nameInput = document.getElementById('char-name');
    const instSelect = document.getElementById('char-institute');

    instSelect.innerHTML = UCAS_INSTITUTES.map((i) => `<option value="${i}">${i}</option>`).join('');

    nameInput.addEventListener('input', () => {
      this.profile.name = nameInput.value.trim();
    });
    instSelect.addEventListener('change', () => {
      this.profile.institute = instSelect.value;
    });

    // Presets
    const presetGrid = document.getElementById('preset-grid');
    presetGrid.innerHTML = '';
    AVATAR_PRESETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.innerHTML = `<strong>${p.title}</strong><span>${p.sub}</span>`;
      btn.addEventListener('click', () => {
        const keepName = nameInput.value.trim();
        this.profile = { ...p.profile, name: keepName };
        this._renderFormState();
        this._rebuildPreviewAvatar();
      });
      presetGrid.appendChild(btn);
    });

    document.getElementById('btn-randomize').addEventListener('click', () => {
      this.profile = randomProfile(nameInput.value.trim());
      this._renderFormState();
      this._rebuildPreviewAvatar();
    });

    // Pose preview buttons
    document.querySelectorAll('.pose-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.pose-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.pose = btn.dataset.pose;
      });
    });

    // Helper for pill groups
    const bindPills = (containerId, items, key) => {
      const el = document.getElementById(containerId);
      el.innerHTML = '';
      items.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pill-btn';
        btn.dataset.val = item.id;
        btn.textContent = item.label;
        btn.addEventListener('click', () => {
          if (key === '_spawn') {
            this.spawnId = item.id;
          } else {
            this.profile[key] = item.id;
            this._rebuildPreviewAvatar();
          }
          this._renderFormState();
        });
        el.appendChild(btn);
      });
    };

    const bindSwatches = (containerId, items, key) => {
      const el = document.getElementById(containerId);
      el.innerHTML = '';
      items.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch-btn';
        btn.dataset.val = item.id;
        btn.title = item.label;
        btn.style.background = item.id;
        btn.addEventListener('click', () => {
          this.profile[key] = item.id;
          this._renderFormState();
          this._rebuildPreviewAvatar();
        });
        el.appendChild(btn);
      });
    };

    bindPills('opt-body', BODY_STYLES, 'body');
    bindPills('opt-hair', HAIR_STYLES, 'hair');
    bindSwatches('opt-hair-color', HAIR_COLORS, 'hairColor');
    bindSwatches('opt-skin', SKIN_TONES, 'skin');
    bindPills('opt-glasses', GLASSES_STYLES, 'glasses');
    bindPills('opt-top', TOP_STYLES, 'top');
    bindSwatches('opt-top-color', TOP_COLORS, 'topColor');
    bindSwatches('opt-bottom-color', BOTTOM_COLORS, 'bottomColor');
    bindPills('opt-accessory', ACCESSORIES, 'accessory');
    bindPills('opt-spawn', SPAWN_PRESETS, '_spawn');

    // Dual-Realm Selector (表界 Surface Campus vs 里界 Upside-Down Left 4 Dead!)
    document.querySelectorAll('#opt-realm .realm-card').forEach((card) => {
      card.addEventListener('click', () => {
        this.realm = card.dataset.realm === 'upside_down' ? 'upside_down' : 'surface';
        this._renderFormState();
      });
    });

    // Enter World button
    document.getElementById('btn-enter-world').addEventListener('click', () => {
      const rawName = nameInput.value.trim();
      this.profile.name = rawName;
      saveProfile(this.profile);
      this.hide();
      this.onEnterWorld({ ...this.profile }, this.spawnId, this.realm);
    });
  }

  _renderFormState() {
    document.getElementById('char-name').value = this.profile.name || '';
    document.getElementById('char-institute').value = this.profile.institute || UCAS_INSTITUTES[0];

    const markActive = (id, val) => {
      document.querySelectorAll(`#${id} button`).forEach((b) => {
        b.classList.toggle('active', b.dataset.val === val);
      });
    };

    markActive('opt-body', this.profile.body);
    markActive('opt-hair', this.profile.hair);
    markActive('opt-hair-color', this.profile.hairColor);
    markActive('opt-skin', this.profile.skin);
    markActive('opt-glasses', this.profile.glasses);
    markActive('opt-top', this.profile.top);
    markActive('opt-top-color', this.profile.topColor);
    markActive('opt-bottom-color', this.profile.bottomColor);
    markActive('opt-accessory', this.profile.accessory);
    markActive('opt-spawn', this.spawnId);

    document.querySelectorAll('#opt-realm .realm-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.realm === this.realm);
    });
    const ctaBtn = document.getElementById('btn-enter-world');
    if (ctaBtn) {
      ctaBtn.classList.toggle('upside-down-cta', this.realm === 'upside_down');
      const labelSpan = ctaBtn.querySelector('span');
      if (labelSpan) {
        labelSpan.textContent =
          this.realm === 'upside_down' ? '☣️ 踏入里界 · 开启雁栖求生之路' : '☀️ 进入表界 · 雁栖湖大世界';
      }
    }
  }

  show(currentProfile) {
    if (currentProfile) {
      this.profile = { ...currentProfile };
      this._renderFormState();
      this._rebuildPreviewAvatar();
    }
    this.visible = true;
    this.screenEl.classList.remove('hidden');
    requestAnimationFrame(() => this._resize());
  }

  hide() {
    this.visible = false;
    this.screenEl.classList.add('hidden');
  }

  update() {
    if (!this.visible) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;
    if (!this.dragging) {
      this.turntableYaw += dt * 0.28;
    }
    this.avatarRoot.rotation.y = this.turntableYaw;
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, this.camDist, 0.14);
    if (this.previewAvatar) {
      animateAvatar(this.previewAvatar, this.pose, dt, elapsed);
    }
    this.renderer.render(this.scene, this.camera);
  }
}
