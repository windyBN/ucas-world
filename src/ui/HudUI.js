import { CAMPUS_LANDMARKS } from '../world/LandmarksData.js';
import { VEHICLE_CATALOG, getVehicleSpec } from '../vehicles/VehicleCatalog.js';

const STAMP_KEY = 'ucas_world_stamps_v1';

export class HudUI {
  constructor(handlers) {
    this.handlers = handlers;
    this.hudEl = document.getElementById('hud');
    this.zoneEl = document.getElementById('hud-zone');
    this.onlineEl = document.getElementById('hud-online');
    this.coordsEl = document.getElementById('hud-coords');
    this.stampsEl = document.getElementById('hud-stamps');
    this.modeEl = document.getElementById('minimap-mode');

    this.toastEl = document.getElementById('landmark-toast');
    this.toastKicker = document.getElementById('toast-kicker');
    this.toastTitle = document.getElementById('toast-title');
    this.toastDesc = document.getElementById('toast-desc');
    this.toastTimer = null;

    this.interactEl = document.getElementById('interact-prompt');
    this.interactText = document.getElementById('interact-text');
    this.passengerEl = document.getElementById('passenger-prompt');
    this.passengerText = document.getElementById('passenger-text');
    this.hpFillEl = document.getElementById('hud-hp-fill');
    this.hpTextEl = document.getElementById('hud-hp-text');
    this.damageFlashEl = document.getElementById('damage-flash');
    this.damageFlashTimer = null;

    this.catBarEl = document.getElementById('cat-action-bar');
    this.catPetLabel = document.getElementById('cat-pet-label');
    this.catFollowBtn = document.getElementById('btn-follow-cat');
    this.catFollowLabel = document.getElementById('cat-follow-label');
    this.catsBadgeEl = document.getElementById('hud-cats');

    this.npcDialogEl = document.getElementById('npc-dialog');
    this.npcNameEl = document.getElementById('npc-dialog-name');
    this.npcTagEl = document.getElementById('npc-dialog-tag');
    this.npcTextEl = document.getElementById('npc-dialog-text');

    this.mapModal = document.getElementById('map-modal');
    this.passportModal = document.getElementById('passport-modal');
    this.catModal = document.getElementById('cat-modal');
    this.garageModal = document.getElementById('garage-modal');
    this.lanModal = document.getElementById('lan-modal');
    this.lanInfoCache = null;
    this.speedometerEl = document.getElementById('speedometer');
    this.speedIconEl = document.getElementById('speed-icon');
    this.speedNameEl = document.getElementById('speed-veh-name');
    this.speedValEl = document.getElementById('speed-val');
    this.chatMessages = document.getElementById('chat-messages');
    this.chatInput = document.getElementById('chat-input');

    this.collectedStamps = new Set(this._loadStamps());
    this.checkinLandmarks = CAMPUS_LANDMARKS.filter((l) => l.checkin);
    this.activeCategory = '全部';
    this.activeGarageCategory = '全部';
    this.activeVehicleId = null;
    this.lastZoneId = null;

    this._bindEvents();
    this._updateStampBadge();
    this._renderMapModal();
    this._renderPassportModal();
    this._renderGarageModal();
  }

  _loadStamps() {
    try {
      return JSON.parse(localStorage.getItem(STAMP_KEY) || '[]');
    } catch {
      return [];
    }
  }

  _saveStamps() {
    try {
      localStorage.setItem(STAMP_KEY, JSON.stringify([...this.collectedStamps]));
    } catch {
      // ignore
    }
  }

  exportStamps() {
    return [...this.collectedStamps];
  }

  importStamps(stampsArr) {
    if (!Array.isArray(stampsArr)) return;
    let changed = false;
    for (const id of stampsArr) {
      if (typeof id === 'string' && !this.collectedStamps.has(id)) {
        this.collectedStamps.add(id);
        changed = true;
      }
    }
    if (changed) {
      this._saveStamps();
      this._updateStampBadge();
      this._renderPassportModal();
    }
  }

  show() {
    this.hudEl.classList.remove('hidden');
  }

  hide() {
    this.hudEl.classList.add('hidden');
  }

  _bindEvents() {
    // Time-of-day buttons & slider
    const slider = document.getElementById('time-slider');
    const timeBtns = document.querySelectorAll('.time-btn');

    timeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const h = Number(btn.dataset.time);
        slider.value = h;
        timeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.handlers.onTimeChange?.(h);
      });
    });

    slider.addEventListener('input', () => {
      timeBtns.forEach((b) => b.classList.remove('active'));
      this.handlers.onTimeChange?.(Number(slider.value));
    });

    // Quick actions
    document.getElementById('btn-open-map').addEventListener('click', () => this.toggleMapModal());
    document.getElementById('btn-close-map').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-passport').addEventListener('click', () => this.togglePassportModal());
    document.getElementById('btn-close-passport').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-cat-dex').addEventListener('click', () => this.toggleCatModal());
    document.getElementById('btn-close-cats').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-pet-cat').addEventListener('click', () => this.handlers.onPetNearbyCat?.(false));
    document.getElementById('btn-feed-cat').addEventListener('click', () => this.handlers.onPetNearbyCat?.(true));
    this.catFollowBtn.addEventListener('click', () => this.handlers.onToggleNearbyCatFollow?.());
    document.getElementById('btn-edit-avatar').addEventListener('click', () => this.handlers.onOpenCreator?.());
    document.getElementById('btn-garage').addEventListener('click', () => this.toggleGarageModal());
    document.getElementById('btn-close-garage').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-garage-dismount').addEventListener('click', () => {
      this.closeModals();
      this.handlers.onDismountVehicle?.();
    });
    document.getElementById('btn-horn').addEventListener('click', () => this.handlers.onHonkHorn?.());
    document.getElementById('btn-switch-veh').addEventListener('click', () => this.toggleGarageModal());
    document.getElementById('btn-dismount').addEventListener('click', () => this.handlers.onDismountVehicle?.());
    document.getElementById('btn-lan-lobby').addEventListener('click', () => this.toggleLanModal());
    document.getElementById('btn-lan-pill').addEventListener('click', () => this.toggleLanModal());
    document.getElementById('btn-close-lan').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-camera').addEventListener('click', () => this.handlers.onToggleCamera?.());
    document.getElementById('btn-drone').addEventListener('click', () => this.handlers.onToggleDrone?.());
    document.getElementById('btn-photo').addEventListener('click', () => this.handlers.onTakePhoto?.());

    // Emotes & Basic Attack
    document.getElementById('btn-attack').addEventListener('click', () => this.handlers.onAttack?.());
    document.querySelectorAll('.emote-btn[data-emote]').forEach((btn) => {
      btn.addEventListener('click', () => this.handlers.onEmote?.(btn.dataset.emote));
    });

    // Interact & Co-Riding Passenger click
    this.interactEl.addEventListener('click', () => this.handlers.onInteract?.());
    this.passengerEl.addEventListener('click', () => this.handlers.onTogglePassenger?.());
    this.npcDialogEl.addEventListener('click', () => this.hideNpcDialog());

    // Chat form
    document.getElementById('chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.chatInput.value.trim();
      if (text) {
        this.handlers.onSendChat?.(text);
        this.chatInput.value = '';
      }
      this.chatInput.blur();
    });

    // Modal backdrop click close
    [this.mapModal, this.passportModal, this.catModal, this.garageModal, this.lanModal].forEach((m) => {
      m.addEventListener('click', (e) => {
        if (e.target === m) this.closeModals();
      });
    });
  }

  _renderMapModal() {
    const categories = ['全部', '核心地标', '教学科研', '餐饮生活', '文体运动', '宿舍公寓'];
    const tabsEl = document.getElementById('map-tabs');
    tabsEl.innerHTML = '';
    categories.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn${this.activeCategory === cat ? ' active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        this.activeCategory = cat;
        this._renderMapModal();
      });
      tabsEl.appendChild(btn);
    });

    const grid = document.getElementById('map-grid');
    grid.innerHTML = '';
    const filtered = this.activeCategory === '全部'
      ? CAMPUS_LANDMARKS
      : CAMPUS_LANDMARKS.filter((l) => l.category === this.activeCategory);

    filtered.forEach((lm) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'landmark-card';
      const stamped = lm.checkin && this.collectedStamps.has(lm.id) ? ' · ✓ 已打卡' : '';
      card.innerHTML = `
        <div class="lm-cat">${lm.category}${stamped}</div>
        <div class="lm-name">${lm.name}</div>
        <div class="lm-desc">${lm.desc}</div>
      `;
      card.addEventListener('click', () => {
        this.closeModals();
        this.handlers.onTeleport?.(lm);
      });
      grid.appendChild(card);
    });
  }

  _renderPassportModal() {
    const grid = document.getElementById('passport-grid');
    grid.innerHTML = '';
    this.checkinLandmarks.forEach((lm) => {
      const has = this.collectedStamps.has(lm.id);
      const card = document.createElement('div');
      card.className = `stamp-card${has ? ' collected' : ''}`;
      card.innerHTML = `
        <div class="stamp-badge">${has ? '🏅 已集章 · UCAS' : '○ 待探索'}</div>
        <div style="font-size:14.5px;font-weight:700;">${lm.name}</div>
        <div style="font-size:11.5px;color:rgba(226,234,245,0.72);line-height:1.45;">${lm.desc}</div>
      `;
      grid.appendChild(card);
    });
  }

  _updateStampBadge() {
    this.stampsEl.textContent = `${this.collectedStamps.size}/${this.checkinLandmarks.length}`;
  }

  collectStamp(landmark) {
    const isNew = !this.collectedStamps.has(landmark.id);
    this.collectedStamps.add(landmark.id);
    this._saveStamps();
    this._updateStampBadge();
    this._renderMapModal();
    this._renderPassportModal();
    this.showToast(
      isNew ? `🎉 打卡成功：${landmark.name}` : `已打卡：${landmark.name}`,
      isNew
        ? `已收录至《雁栖湖打卡护照》（${this.collectedStamps.size}/${this.checkinLandmarks.length}）`
        : landmark.desc
    );
    return isNew;
  }

  toggleMapModal() {
    const open = this.mapModal.classList.contains('hidden');
    this.closeModals();
    if (open) {
      this._renderMapModal();
      this.mapModal.classList.remove('hidden');
    }
  }

  togglePassportModal() {
    const open = this.passportModal.classList.contains('hidden');
    this.closeModals();
    if (open) {
      this._renderPassportModal();
      this.passportModal.classList.remove('hidden');
    }
  }

  toggleCatModal() {
    const open = this.catModal.classList.contains('hidden');
    this.closeModals();
    if (open) {
      const stats = this.handlers.getCatStats?.();
      if (stats) this.renderCatModal(stats);
      this.catModal.classList.remove('hidden');
    }
  }

  updateCatBadge(discovered, total) {
    if (this.catsBadgeEl) this.catsBadgeEl.textContent = `${discovered}/${total}`;
  }

  renderCatModal(stats) {
    this.updateCatBadge(stats.discoveredCount, stats.totalCats);
    const sub = document.getElementById('cat-modal-sub');
    if (sub) {
      sub.textContent = `已结识 ${stats.discoveredCount}/${stats.totalCats} 位果壳校园猫 · 累计撸猫 ${stats.totalPets} 次 · 点击「去找它」可一键传送至猫咪身旁！`;
    }
    const grid = document.getElementById('cat-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (const c of stats.cats) {
      const card = document.createElement('div');
      card.className = `cat-card${c.discovered ? ' discovered' : ''}`;
      const hearts = '♥'.repeat(c.affection) + '♡'.repeat(5 - c.affection);
      card.innerHTML = `
        <div class="cat-card-head">
          <div class="cat-card-name">
            <span class="cat-dot" style="background:${c.collarColor}"></span>
            <span>${c.name}</span>
          </div>
          <span class="cat-breed">${c.breed}</span>
        </div>
        <div class="cat-hearts">${hearts} <span style="font-size:11px;color:rgba(255,255,255,0.62);letter-spacing:0;">${c.petCount > 0 ? `已撸 ${c.petCount} 次` : '等你来撸~'}</span></div>
        <div class="cat-loc">📍 ${c.landmark}</div>
        <div class="cat-bio">${c.bio}</div>
        <div class="cat-card-actions">
          <button type="button" class="cat-mini-btn goto-btn">📍 去找它</button>
          <button type="button" class="cat-mini-btn follow-btn${c.following ? ' active' : ''}">${c.following ? '🐾 正在跟随' : '🐾 带它散步'}</button>
        </div>
      `;
      card.querySelector('.goto-btn').addEventListener('click', () => {
        this.closeModals();
        this.handlers.onTeleportToCat?.(c.id);
      });
      card.querySelector('.follow-btn').addEventListener('click', () => {
        this.handlers.onToggleCatFollow?.(c.id);
        const updated = this.handlers.getCatStats?.();
        if (updated) this.renderCatModal(updated);
      });
      grid.appendChild(card);
    }
  }

  setNearbyCat(cat) {
    if (!cat) {
      this.catBarEl.classList.add('hidden');
      return;
    }
    const hearts = '♥'.repeat(cat.affection) + '♡'.repeat(5 - cat.affection);
    this.catPetLabel.textContent = `撸猫：${cat.name} (${hearts})`;
    this.catFollowBtn.classList.toggle('active', Boolean(cat.following));
    this.catFollowLabel.textContent = cat.following ? '🐾 停止跟随' : '🐾 带它散步';
    this.catBarEl.classList.remove('hidden');
  }

  toggleGarageModal() {
    const open = this.garageModal.classList.contains('hidden');
    this.closeModals();
    if (open) {
      this._renderGarageModal();
      this.garageModal.classList.remove('hidden');
    }
  }

  _renderGarageModal() {
    const cats = ['全部', '两轮校园', '城市座驾', '传奇跑车', '顶级奢华'];
    const tabsEl = document.getElementById('garage-tabs');
    if (!tabsEl) return;
    tabsEl.innerHTML = '';
    cats.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn${this.activeGarageCategory === cat ? ' active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        this.activeGarageCategory = cat;
        this._renderGarageModal();
      });
      tabsEl.appendChild(btn);
    });

    const grid = document.getElementById('garage-grid');
    grid.innerHTML = '';
    const list = this.activeGarageCategory === '全部'
      ? VEHICLE_CATALOG
      : VEHICLE_CATALOG.filter((v) => v.category === this.activeGarageCategory);

    for (const v of list) {
      const isCurrent = this.activeVehicleId === v.id;
      const topKmh = Math.round(v.boostSpeed * 3.6);
      const speedPct = Math.min(100, Math.round((v.boostSpeed / 76) * 100));
      const card = document.createElement('div');
      card.className = `vehicle-card${isCurrent ? ' active' : ''}`;
      card.innerHTML = `
        <div class="veh-head">
          <div class="veh-title">
            <span>${v.icon}</span>
            <span class="veh-swatch" style="background:${v.color}"></span>
            <span>${v.name}</span>
          </div>
          <span class="veh-cat">${v.category}</span>
        </div>
        <div class="veh-stat-row">
          <span>极速 ${topKmh} km/h</span>
          <div class="veh-bar-track"><div class="veh-bar-fill" style="width:${speedPct}%"></div></div>
        </div>
        <div style="font-size:11.5px;color:rgba(226,234,245,0.78);line-height:1.45;flex:1;">${v.desc}</div>
        <button type="button" class="veh-drive-btn">${isCurrent ? '✓ 正在驾驶此座驾' : `🚀 立即驾驶 ${v.name}`}</button>
      `;
      card.querySelector('.veh-drive-btn').addEventListener('click', () => {
        this.closeModals();
        this.handlers.onSelectVehicle?.(v.id);
      });
      grid.appendChild(card);
    }
  }

  async toggleLanModal() {
    const open = this.lanModal.classList.contains('hidden');
    this.closeModals();
    if (open) {
      this.lanModal.classList.remove('hidden');
      this.renderLanModal();
      try {
        const res = await fetch('/api/lan-info', { cache: 'no-store' });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          this.lanInfoCache = await res.json();
          this.renderLanModal();
        }
      } catch {
        // Fallback to current location.origin
      }
    }
  }

  renderLanModal() {
    if (!this.lanModal || this.lanModal.classList.contains('hidden')) return;
    const state = this.handlers.getLanState?.() || { connected: false, latencyMs: null, self: null, remotes: [] };
    const dot = document.getElementById('lan-conn-dot');
    const txt = document.getElementById('lan-conn-text');
    const ping = document.getElementById('lan-ping-badge');
    dot.classList.toggle('offline', !state.connected);
    txt.textContent = state.connected
      ? state.transport === 'cloud'
        ? `已接入云端全网同服联机（${location.host}）`
        : `已接入校园网局域网联机服（${location.host}）`
      : state.staticCloudMode
        ? `云端联机暂不可用，当前离线单人模式（${location.host}）`
        : '正在连接多人联机服务器...';
    ping.textContent = state.connected && state.latencyMs
      ? `延迟 ${state.latencyMs} ms`
      : state.staticCloudMode
        ? '离线模式'
        : '等待连接';

    // Render shareable LAN URLs
    const urlListEl = document.getElementById('lan-url-list');
    urlListEl.innerHTML = '';
    const urls = this.lanInfoCache?.lanAddresses?.length
      ? this.lanInfoCache.lanAddresses
      : [{ name: '当前地址', url: location.origin }];

    for (const item of urls) {
      const row = document.createElement('div');
      row.className = 'lan-url-row';
      row.innerHTML = `
        <div>
          <span class="lan-url-text">${this._esc(item.url)}</span>
          <span class="lan-url-adapter">${this._esc(item.name)}</span>
        </div>
        <button type="button" class="lan-copy-btn">📋 复制链接</button>
      `;
      row.querySelector('.lan-copy-btn').addEventListener('click', async (ev) => {
        const btn = ev.currentTarget;
        try {
          await navigator.clipboard.writeText(item.url);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = item.url;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        btn.textContent = '✓ 已复制！';
        this.showToast('📋 已复制校园网联机地址', `把 ${item.url} 发给同一 Wi-Fi / 校园网的同学打开即可联机！`);
        setTimeout(() => {
          btn.textContent = '📋 复制链接';
        }, 2000);
      });
      urlListEl.appendChild(row);
    }

    // Render live online players roster!
    const rosterEl = document.getElementById('lan-player-list');
    rosterEl.innerHTML = '';
    const countEl = document.getElementById('lan-online-count');
    const total = (state.remotes?.length || 0) + 1;
    countEl.textContent = String(total);

    const fmtVeh = (vid) => {
      if (!vid) return '🚶 步行漫游';
      const s = getVehicleSpec(vid);
      return `${s.icon} ${s.name}`;
    };

    if (state.self) {
      const selfRow = document.createElement('div');
      selfRow.className = 'lan-player-row self';
      selfRow.innerHTML = `
        <div>
          <div class="lan-p-name">${this._esc(state.self.name)} <span style="font-size:11px;color:#86efac;">(我)</span></div>
          <div class="lan-p-meta">${this._esc(state.self.institute || '中国科学院大学')} · ${fmtVeh(state.self.vehicleId)} · X:${Math.round(state.self.pos[0])} Z:${Math.round(state.self.pos[2])}</div>
        </div>
        <span style="font-size:11.5px;color:#86efac;font-weight:700;">当前在线</span>
      `;
      rosterEl.appendChild(selfRow);
    }

    if (!state.remotes || state.remotes.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'padding:14px;text-align:center;color:rgba(215,228,245,0.65);font-size:12.5px;';
      empty.textContent = '暂无其他局域网同学在线 — 复制上方校园网地址发给室友/同学，打开浏览器即可立刻同屏相见！';
      rosterEl.appendChild(empty);
    } else {
      for (const p of state.remotes) {
        const row = document.createElement('div');
        row.className = 'lan-player-row';
        const canRide = Boolean(p.vehicleId);
        row.innerHTML = `
          <div>
            <div class="lan-p-name">${this._esc(p.name)}</div>
            <div class="lan-p-meta">${this._esc(p.institute || '中国科学院大学')} · ${fmtVeh(p.vehicleId)} · X:${Math.round(p.pos[0])} Z:${Math.round(p.pos[2])}</div>
          </div>
          <div style="display:flex;gap:6px;">
            ${canRide ? '<button type="button" class="lan-ride-btn">🚘 上车同乘</button>' : ''}
            <button type="button" class="lan-tp-btn">📍 传送到TA身边</button>
          </div>
        `;
        row.querySelector('.lan-tp-btn').addEventListener('click', () => {
          this.closeModals();
          this.handlers.onTeleportToPlayer?.(p.id);
        });
        const rideBtn = row.querySelector('.lan-ride-btn');
        if (rideBtn) {
          rideBtn.addEventListener('click', () => {
            this.closeModals();
            this.handlers.onBoardPlayerVehicle?.(p.id);
          });
        }
        rosterEl.appendChild(row);
      }
    }
  }

  closeModals() {
    this.mapModal.classList.add('hidden');
    this.passportModal.classList.add('hidden');
    this.catModal.classList.add('hidden');
    this.garageModal.classList.add('hidden');
    this.lanModal.classList.add('hidden');
  }

  isModalOpen() {
    return (
      !this.mapModal.classList.contains('hidden') ||
      !this.passportModal.classList.contains('hidden') ||
      !this.catModal.classList.contains('hidden') ||
      !this.garageModal.classList.contains('hidden') ||
      !this.lanModal.classList.contains('hidden')
    );
  }

  setOnlineCount(n) {
    this.onlineEl.textContent = `在线 ${n} 人`;
  }

  updateStatus(pos, { onBike, vehicleSpec, vehicleSpeed = 0, droneMode, firstPerson }) {
    this.activeVehicleId = vehicleSpec ? vehicleSpec.id : null;
    this.coordsEl.textContent = `X:${Math.round(pos.x)} Z:${Math.round(pos.z)}`;
    if (droneMode) this.modeEl.textContent = '🛸 无人机航拍';
    else if (vehicleSpec) this.modeEl.textContent = `${vehicleSpec.icon} ${vehicleSpec.name}`;
    else if (firstPerson) this.modeEl.textContent = '👁️ 第一人称';
    else this.modeEl.textContent = '🚶 校园漫步中';

    document.getElementById('btn-garage').classList.toggle('active', Boolean(vehicleSpec));
    document.getElementById('btn-drone').classList.toggle('active', droneMode);
    document.getElementById('btn-camera').classList.toggle('active', firstPerson);

    if (vehicleSpec && !droneMode) {
      this.speedometerEl.classList.remove('hidden');
      this.speedIconEl.textContent = vehicleSpec.icon;
      this.speedNameEl.textContent = vehicleSpec.name;
      this.speedValEl.textContent = Math.round(Math.abs(vehicleSpeed) * 3.6);
    } else {
      this.speedometerEl.classList.add('hidden');
    }
  }

  updateCurrentZone(landmark) {
    if (!landmark) {
      this.zoneEl.textContent = '雁栖湖校园林荫道';
      return;
    }
    this.zoneEl.textContent = landmark.name;
    if (landmark.id !== this.lastZoneId) {
      this.lastZoneId = landmark.id;
      this.showToast(landmark.name, landmark.desc, '已抵达地标');
    }
  }

  showToast(title, desc, kicker = '果壳校园动态') {
    if (this.toastKicker) this.toastKicker.textContent = kicker;
    this.toastTitle.textContent = title;
    this.toastDesc.textContent = desc;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 3600);
  }

  updateHp(hp, maxHp = 100) {
    const pct = Math.max(0, Math.min(100, Math.round((hp / Math.max(1, maxHp)) * 100)));
    if (this.hpFillEl) {
      this.hpFillEl.style.width = `${pct}%`;
      this.hpFillEl.classList.toggle('mid', pct <= 55 && pct > 25);
      this.hpFillEl.classList.toggle('low', pct <= 25);
    }
    if (this.hpTextEl) {
      this.hpTextEl.textContent = `${Math.round(hp)} / ${maxHp}`;
    }
  }

  flashDamage() {
    if (!this.damageFlashEl) return;
    this.damageFlashEl.classList.add('show');
    clearTimeout(this.damageFlashTimer);
    this.damageFlashTimer = setTimeout(() => {
      this.damageFlashEl.classList.remove('show');
    }, 240);
  }

  setPassengerPrompt(text, isRiding = false) {
    if (!this.passengerEl) return;
    if (!text) {
      this.passengerEl.classList.add('hidden');
      this.passengerEl.classList.remove('riding');
    } else {
      this.passengerText.textContent = text;
      this.passengerEl.classList.toggle('riding', isRiding);
      this.passengerEl.classList.remove('hidden');
    }
  }

  setInteractPrompt(label) {
    if (!label) {
      this.interactEl.classList.add('hidden');
    } else {
      this.interactText.textContent = label;
      this.interactEl.classList.remove('hidden');
    }
  }

  showNpcDialog(name, tag, text) {
    this.npcNameEl.textContent = name;
    this.npcTagEl.textContent = tag;
    this.npcTextEl.textContent = text;
    this.npcDialogEl.classList.remove('hidden');
  }

  hideNpcDialog() {
    this.npcDialogEl.classList.add('hidden');
  }

  isNpcDialogOpen() {
    return !this.npcDialogEl.classList.contains('hidden');
  }

  addSystemMessage(text) {
    const div = document.createElement('div');
    div.className = 'chat-msg';
    div.innerHTML = `<span class="chat-sys">✦ ${this._esc(text)}</span>`;
    this.chatMessages.appendChild(div);
    this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
  }

  addChatMessage({ name, institute, text }) {
    const div = document.createElement('div');
    div.className = 'chat-msg';
    const instShort = institute ? institute.replace(/学院|研究所/g, '') : '';
    div.innerHTML = `<span class="chat-author">${this._esc(name)}</span>${instShort ? `<span class="chat-inst">[${this._esc(instShort)}]</span>` : ''}<span>${this._esc(text)}</span>`;
    this.chatMessages.appendChild(div);
    this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
  }

  _esc(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
}
