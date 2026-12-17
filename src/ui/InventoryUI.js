import {
  EQUIP_SLOTS,
  ITEM_CATEGORIES,
  RARITY_META,
  getItemById,
} from '../items/ItemRegistry.js';

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

const MODEL_OPTIONS = {
  weapon: [
    { val: 'sword', label: '⚡ 等离子光剑' },
    { val: 'halberd', label: '🔱 荣誉长戟' },
    { val: 'staff', label: '🪄 量子星杖' },
    { val: 'hammer', label: '🔨 重装战锤' },
    { val: 'book', label: '📘 精装典藏书' },
    { val: 'racket', label: '🎾 运动球拍' },
  ],
  headgear: [
    { val: 'halo', label: '😇 悬浮光环' },
    { val: 'crown', label: '👑 荣耀皇冠' },
    { val: 'cat_ears', label: '🎀 萌系猫耳' },
    { val: 'visor', label: '🥽 赛博护目镜' },
  ],
  back: [
    { val: 'wings', label: '🪽 星辰光翼' },
    { val: 'jetpack', label: '🚀 喷射推进背包' },
    { val: 'cape', label: '🦸 荣誉披风' },
  ],
  skin: [
    { val: 'outfit', label: '✨ 全身发光/配色套装' },
  ],
  consumable: [
    { val: 'none', label: '🧪 消耗品（无需3D模型）' },
  ],
};

function formatStatBadges(item) {
  const pills = [];
  const st = item.stats || {};
  if (st.attack) pills.push(`⚔️ 攻击 +${st.attack}`);
  if (st.range) pills.push(`📏 射程 +${st.range}m`);
  if (st.knockback && st.knockback > 1) pills.push(`💥 击退 ×${st.knockback}`);
  if (st.maxHp) pills.push(`❤️ 生命 +${st.maxHp}`);
  if (st.speedMul) pills.push(`⚡ 移速 +${Math.round(st.speedMul * 100)}%`);
  if (st.dmgReduce) pills.push(`🛡️ 减伤 +${Math.round(st.dmgReduce * 100)}%`);

  const ef = item.effect || {};
  if (ef.heal) pills.push(`💚 回血 +${ef.heal}`);
  if (ef.speedBuff) pills.push(`⚡ 加速 +${Math.round(ef.speedBuff.mul * 100)}% (${ef.speedBuff.sec}s)`);
  if (ef.dmgBuff) pills.push(`🔥 攻强 +${ef.dmgBuff.bonus} (${ef.dmgBuff.sec}s)`);
  if (ef.shieldBuff) pills.push(`🛡️ 护盾 ${Math.round(ef.shieldBuff.reduce * 100)}% (${ef.shieldBuff.sec}s)`);
  if (ef.catTreat) pills.push('🐱 撸猫双倍好感');
  if (ef.firework) pills.push('🎆 3D 校园烟花');
  return pills;
}

export class InventoryUI {
  constructor(inventoryManager, handlers = {}) {
    this.inv = inventoryManager;
    this.handlers = handlers;

    this.modalEl = document.getElementById('inventory-modal');
    this.tabsEl = document.getElementById('inv-tabs');
    this.gridEl = document.getElementById('inv-grid');
    this.slotsEl = document.getElementById('inv-equip-slots');
    this.statsEl = document.getElementById('inv-stats-panel');
    this.forgeWrapEl = document.getElementById('inv-forge-panel');
    this.forgeExportEl = document.getElementById('forge-export-code');
    this.forgeFeedbackEl = document.getElementById('forge-feedback');
    this.quickBarEl = document.getElementById('quick-item-bar');
    this.hudBuffsEl = document.getElementById('hud-buffs');
    this.restockBtn = document.getElementById('btn-inv-restock');
    this.roleNoticeEl = document.getElementById('inv-role-notice');

    this.role = 'guest'; // 'guest' | 'student' | 'admin' | 'superadmin'
    this.activeTab = 'all'; // 'all' | 'weapon' | 'skin' | 'headgear' | 'back' | 'consumable' | 'forge'

    this._bindEvents();
    this._syncForgeRoleOptions();
    this.renderAll();
  }

  setRole(role = 'guest') {
    this.role = ['student', 'admin', 'superadmin'].includes(role) ? role : 'guest';
    if (this.activeTab === 'forge' && !this._canAccessForge()) {
      this.activeTab = 'all';
    }
    this._syncForgeRoleOptions();
    this.renderAll();
  }

  _canAccessForge() {
    return this.role === 'superadmin' || this.role === 'admin';
  }

  _syncForgeRoleOptions() {
    const catSel = document.getElementById('forge-category');
    const forgeHint = document.getElementById('forge-role-hint');
    if (!catSel) return;

    if (this.role === 'superadmin') {
      catSel.innerHTML = `
        <option value="weapon">⚔️ 武器（右手 3D 持握）</option>
        <option value="skin">✨ 皮肤套装（外观/发光）</option>
        <option value="headgear">👑 头饰护具（头部 3D）</option>
        <option value="back">🪽 背饰光翼（背部 3D）</option>
        <option value="consumable">🧪 消耗品道具</option>
      `;
      if (forgeHint) {
        forgeHint.innerHTML = '👑 <strong>超级管理员完全权限</strong>：可自由铸造所有类型的<strong>武器、皮肤套装、头饰、背饰与消耗品</strong>，并可勾选发布至全服供所有玩家同步体验！';
      }
      this._syncForgeModelOptions('weapon');
    } else if (this.role === 'admin') {
      catSel.innerHTML = `<option value="consumable">🧪 校园活动消耗品道具（普通管理员权限）</option>`;
      if (forgeHint) {
        forgeHint.innerHTML = '🛡️ <strong>普通管理员权限</strong>：可铸造校园活动<strong>消耗品道具</strong>（回血/加速/烟花）；自定义武器、皮肤与 3D 装备仅限超级管理员操作。';
      }
      this._syncForgeModelOptions('consumable');
    }
  }

  _bindEvents() {
    document.getElementById('btn-inventory')?.addEventListener('click', () => this.toggle());
    document.getElementById('btn-close-inventory')?.addEventListener('click', () => this.close());
    this.modalEl?.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    document.getElementById('btn-inv-restock')?.addEventListener('click', () => {
      if (this.role === 'superadmin') {
        this.inv.restockAll();
        this.handlers.onRestock?.('all');
      } else if (this.role === 'admin') {
        this.inv.restockConsumablesOnly();
        this.handlers.onRestock?.('consumable');
      }
      this.renderAll();
    });

    this.tabsEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      if (btn.dataset.tab === 'forge' && !this._canAccessForge()) return;
      this.activeTab = btn.dataset.tab;
      this._renderTabs();
      this._renderGrid();
    });

    const catSel = document.getElementById('forge-category');
    catSel?.addEventListener('change', () => {
      this._syncForgeModelOptions(catSel.value);
    });

    document.getElementById('forge-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this._handleForgeSubmit();
    });

    document.getElementById('btn-copy-forge-json')?.addEventListener('click', async () => {
      const text = this.forgeExportEl?.textContent || '';
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        if (this.forgeFeedbackEl) {
          this.forgeFeedbackEl.textContent = '📋 已复制！可粘贴到 src/items/CustomItems.js 的 CUSTOM_ITEMS 数组中永久内置。';
          this.forgeFeedbackEl.classList.remove('hidden');
        }
      } catch {
        // ignore clipboard error
      }
    });
  }

  _syncForgeModelOptions(category) {
    const modelSel = document.getElementById('forge-model');
    if (modelSel) {
      const opts = MODEL_OPTIONS[category] || MODEL_OPTIONS.weapon;
      modelSel.innerHTML = opts.map((o) => `<option value="${o.val}">${o.label}</option>`).join('');
    }
    const isConsumable = category === 'consumable';
    const isSkin = category === 'skin';
    document.getElementById('forge-equip-fields')?.classList.toggle('hidden', isConsumable);
    document.getElementById('forge-consumable-fields')?.classList.toggle('hidden', !isConsumable);
    document.getElementById('forge-skin-extra')?.classList.toggle('hidden', !isSkin);
  }

  async _handleForgeSubmit() {
    if (!this._canAccessForge()) return;
    const category = document.getElementById('forge-category').value;
    if (this.role === 'admin' && category !== 'consumable') return;
    const name = document.getElementById('forge-name').value.trim();
    if (!name) return;
    const icon = document.getElementById('forge-icon').value.trim() || (category === 'weapon' ? '⚔️' : category === 'skin' ? '✨' : category === 'headgear' ? '👑' : category === 'back' ? '🪽' : '🧪');
    const rarity = document.getElementById('forge-rarity').value;
    const desc = document.getElementById('forge-desc').value.trim() || `由玩家亲手铸造的专属${category === 'weapon' ? '武器' : category === 'skin' ? '皮肤' : '物品'}！`;
    const color = document.getElementById('forge-color').value || '#38bdf8';
    const glowColor = document.getElementById('forge-glow').value || '#fbbf24';
    const modelType = document.getElementById('forge-model').value || 'sword';

    const slug = `custom_${category}_${Date.now().toString(36)}`;
    const def = {
      id: slug,
      name,
      category,
      slot: category === 'consumable' ? null : category,
      rarity,
      icon,
      desc,
      stackable: category === 'consumable',
      starterQty: category === 'consumable' ? 5 : 1,
      stats: {},
      effect: null,
      visual: null,
    };

    if (category === 'consumable') {
      const heal = Math.max(0, Math.min(200, Number(document.getElementById('forge-heal').value) || 0));
      const speedPct = Math.max(0, Math.min(80, Number(document.getElementById('forge-buff-speed').value) || 0));
      const firework = document.getElementById('forge-firework').checked;
      def.effect = {};
      if (heal > 0) def.effect.heal = heal;
      if (speedPct > 0) def.effect.speedBuff = { mul: speedPct / 100, sec: 18 };
      if (firework) def.effect.firework = true;
    } else {
      const atk = Math.max(0, Math.min(60, Number(document.getElementById('forge-attack').value) || 0));
      const maxHp = Math.max(0, Math.min(120, Number(document.getElementById('forge-maxhp').value) || 0));
      const spdPct = Math.max(0, Math.min(50, Number(document.getElementById('forge-speed').value) || 0));
      if (atk > 0) def.stats.attack = atk;
      if (category === 'weapon' && atk > 0) def.stats.range = 0.85;
      if (maxHp > 0) def.stats.maxHp = maxHp;
      if (spdPct > 0) def.stats.speedMul = spdPct / 100;

      if (category === 'skin') {
        const bottomColor = document.getElementById('forge-bottom-color').value || '#1e293b';
        def.visual = {
          modelType: 'outfit',
          topColor: color,
          innerColor: glowColor,
          bottomColor,
          accentColor: glowColor,
          shoeColor: bottomColor,
          emissive: glowColor,
          emissiveIntensity: 0.35,
        };
      } else {
        def.visual = { modelType, color, glowColor, scale: 1.05 };
      }
    }

    const created = this.inv.createCustomItem(def);
    if (!created) return;

    // Auto-equip newly forged weapon/skin/headgear/back so the player sees it immediately in 3D!
    if (created.slot) {
      this.inv.equip(created.id);
    }

    const publishGlobal = document.getElementById('forge-publish-global')?.checked;
    let publishedNote = '';
    if (publishGlobal && this.handlers.onPublishGlobalItem) {
      try {
        await this.handlers.onPublishGlobalItem(created);
        publishedNote = '，并已同步发布到全服物品库！';
      } catch (err) {
        publishedNote = `（本地已创建，全服发布失败：${err.message}）`;
      }
    }

    this.handlers.onEquipmentChange?.();
    this.handlers.onCustomItemCreated?.(created);

    if (this.forgeExportEl) {
      this.forgeExportEl.textContent = JSON.stringify(created, null, 2);
      document.getElementById('forge-export-wrap')?.classList.remove('hidden');
    }
    if (this.forgeFeedbackEl) {
      this.forgeFeedbackEl.textContent = `🎉 铸造成功！「${created.icon} ${created.name}」已放入背包${created.slot ? '并自动装备到角色身上' : ''}${publishedNote}`;
      this.forgeFeedbackEl.classList.remove('hidden');
    }
    document.getElementById('forge-name').value = '';
    this.renderAll();
  }

  isOpen() {
    return this.modalEl && !this.modalEl.classList.contains('hidden');
  }

  open(tab = null) {
    if (tab) this.activeTab = tab;
    this.modalEl?.classList.remove('hidden');
    this.renderAll();
  }

  close() {
    this.modalEl?.classList.add('hidden');
  }

  toggle() {
    if (this.isOpen()) this.close();
    else this.open();
  }

  renderAll() {
    this._renderTabs();
    this._renderEquipSlots();
    this._renderStats();
    this._renderGrid();
    this.renderQuickBar();
    this.renderHudBuffs();
  }

  _renderTabs() {
    if (!this.tabsEl) return;
    const tabs = [...ITEM_CATEGORIES];
    if (this._canAccessForge()) {
      tabs.push({
        id: 'forge',
        label: this.role === 'superadmin' ? '👑 超级工坊（全道具自定义）' : '🛡️ 活动工坊（道具自定义）',
      });
    }
    const sig = tabs.map((t) => `${t.id}:${t.label}`).join('|');
    if (this.tabsEl.dataset.sig !== sig) {
      this.tabsEl.dataset.sig = sig;
      this.tabsEl.innerHTML = '';
      for (const t of tabs) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.tab = t.id;
        btn.className = `map-tab${t.id === 'forge' ? ' forge-tab' : ''}`;
        btn.textContent = t.label;
        this.tabsEl.appendChild(btn);
      }
    }
    for (const btn of this.tabsEl.children) {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    }

    // Update role-based restock button & permission notice in left column
    if (this.restockBtn) {
      if (this.role === 'superadmin') {
        this.restockBtn.classList.remove('hidden');
        this.restockBtn.textContent = '👑 超管一键获取全道具与全装备';
      } else if (this.role === 'admin') {
        this.restockBtn.classList.remove('hidden');
        this.restockBtn.textContent = '🛡️ 管理员补充校园消耗品';
      } else {
        this.restockBtn.classList.add('hidden');
      }
    }
    if (this.roleNoticeEl) {
      if (this.role === 'superadmin') {
        this.roleNoticeEl.className = 'inv-role-notice superadmin';
        this.roleNoticeEl.innerHTML = '👑 <strong>超级管理员</strong> · 拥有全部道具、皮肤、武器自定义与全服发放权限';
      } else if (this.role === 'admin') {
        this.roleNoticeEl.className = 'inv-role-notice admin';
        this.roleNoticeEl.innerHTML = '🛡️ <strong>普通管理员</strong> · 可补充/自定义校园消耗品并管理普通账号';
      } else {
        this.roleNoticeEl.className = 'inv-role-notice student';
        this.roleNoticeEl.innerHTML = '🎓 <strong>普通权限</strong> · 可自由使用背包道具与穿戴已有装备（自定义权限仅对管理员开放）';
      }
    }
  }

  _renderEquipSlots() {
    if (!this.slotsEl) return;
    const eq = this.inv.getEquipment();
    this.slotsEl.innerHTML = '';
    for (const slot of EQUIP_SLOTS) {
      const item = getItemById(eq[slot.id]);
      const rarity = item ? RARITY_META[item.rarity] || RARITY_META.common : null;
      const card = document.createElement('div');
      card.className = `equip-slot-card${item ? ' filled' : ''}`;
      if (rarity) card.style.borderColor = rarity.border;

      card.innerHTML = item
        ? `
          <div class="equip-slot-top">
            <span class="equip-slot-tag">${slot.icon} ${slot.label}</span>
            <span class="rarity-pill" style="color:${rarity.color};background:${rarity.bg};border-color:${rarity.border};">${rarity.label}</span>
          </div>
          <div class="equip-slot-main">
            <span class="equip-item-icon">${esc(item.icon)}</span>
            <div class="equip-item-info">
              <div class="equip-item-name">${esc(item.name)}</div>
              <div class="equip-item-stats">${formatStatBadges(item).slice(0, 2).join(' · ') || '专属外观'}</div>
            </div>
            <button type="button" class="mini-btn ghost equip-unequip-btn">卸下</button>
          </div>
        `
        : `
          <div class="equip-slot-top">
            <span class="equip-slot-tag">${slot.icon} ${slot.label}</span>
          </div>
          <div class="equip-slot-empty">${slot.emptyHint}</div>
        `;

      const unBtn = card.querySelector('.equip-unequip-btn');
      if (unBtn) {
        unBtn.addEventListener('click', () => {
          this.inv.unequip(slot.id);
          this.handlers.onEquipmentChange?.();
          this.renderAll();
        });
      }
      this.slotsEl.appendChild(card);
    }
  }

  _renderStats() {
    if (!this.statsEl) return;
    const st = this.inv.getComputedStats();
    this.statsEl.innerHTML = `
      <div class="inv-stat-row"><span>❤️ 生命上限</span><strong>${st.maxHp}</strong></div>
      <div class="inv-stat-row"><span>⚔️ 普攻伤害</span><strong>${st.attackDamage}</strong></div>
      <div class="inv-stat-row"><span>📏 攻击距离</span><strong>${st.attackRange} m</strong></div>
      <div class="inv-stat-row"><span>⚡ 移动速度</span><strong>${Math.round(st.moveSpeedMul * 100)}%</strong></div>
      <div class="inv-stat-row"><span>🛡️ 伤害减免</span><strong>${Math.round(st.damageReduction * 100)}%</strong></div>
    `;
  }

  _renderGrid() {
    if (!this.gridEl || !this.forgeWrapEl) return;
    const isForge = this.activeTab === 'forge' && this._canAccessForge();
    this.gridEl.classList.toggle('hidden', isForge);
    this.forgeWrapEl.classList.toggle('hidden', !isForge);
    if (isForge) return;

    const entries = this.inv.getBagItems(this.activeTab);
    this.gridEl.innerHTML = '';
    if (entries.length === 0) {
      this.gridEl.innerHTML = this._canAccessForge()
        ? '<div class="acc-dir-empty">该分类下暂无物品，点击左侧补给按钮或前往工坊铸造新物品！</div>'
        : '<div class="acc-dir-empty">该分类下暂无物品，去校园地标打卡或等待管理员发放校园福利吧~</div>';
      return;
    }

    const canDeleteCustom = this.role === 'superadmin';
    for (const { item, qty, equipped } of entries) {
      const rarity = RARITY_META[item.rarity] || RARITY_META.common;
      const pills = formatStatBadges(item);
      const card = document.createElement('div');
      card.className = `inv-item-card${equipped ? ' equipped' : ''}`;
      card.style.borderColor = equipped ? '#4ade80' : rarity.border;

      card.innerHTML = `
        <div class="inv-item-head">
          <div class="inv-item-icon-box" style="background:${rarity.bg};border-color:${rarity.border};">${esc(item.icon)}</div>
          <div style="flex:1;min-width:0;">
            <div class="inv-item-name">${esc(item.name)}</div>
            <div class="inv-item-badges">
              <span class="rarity-pill" style="color:${rarity.color};background:${rarity.bg};border-color:${rarity.border};">${rarity.label}</span>
              ${item.isCustom ? '<span class="rarity-pill custom">🛠️ 自定义</span>' : ''}
              ${item.stackable ? `<span class="qty-pill">×${qty}</span>` : ''}
              ${equipped ? '<span class="equipped-pill">已装备</span>' : ''}
            </div>
          </div>
        </div>
        <div class="inv-item-desc">${esc(item.desc)}</div>
        ${pills.length ? `<div class="inv-stat-pills">${pills.map((p) => `<span>${esc(p)}</span>`).join('')}</div>` : ''}
        <div class="inv-item-actions">
          ${
            item.category === 'consumable'
              ? '<button type="button" class="inv-act-btn use">✨ 使用道具</button>'
              : equipped
                ? '<button type="button" class="inv-act-btn unequip">卸下装备</button>'
                : '<button type="button" class="inv-act-btn equip">⚡ 立即装备</button>'
          }
          ${item.isCustom && canDeleteCustom ? '<button type="button" class="inv-act-btn del" title="删除自定义物品">🗑️</button>' : ''}
        </div>
      `;

      const actBtn = card.querySelector('.inv-act-btn.equip, .inv-act-btn.unequip, .inv-act-btn.use');
      actBtn?.addEventListener('click', () => {
        if (item.category === 'consumable') {
          this.handlers.onUseItem?.(item.id);
        } else if (equipped) {
          this.inv.unequip(item.slot);
          this.handlers.onEquipmentChange?.();
        } else {
          this.inv.equip(item.id);
          this.handlers.onEquipmentChange?.();
        }
        this.renderAll();
      });

      const delBtn = card.querySelector('.inv-act-btn.del');
      delBtn?.addEventListener('click', async () => {
        if (!canDeleteCustom) return;
        this.inv.deleteCustomItem(item.id);
        if (this.handlers.onDeleteGlobalItem) {
          try { await this.handlers.onDeleteGlobalItem(item.id); } catch {}
        }
        this.handlers.onEquipmentChange?.();
        this.renderAll();
      });

      this.gridEl.appendChild(card);
    }
  }

  renderQuickBar() {
    if (!this.quickBarEl) return;
    const quick = this.inv.getQuickConsumables(4);
    this.quickBarEl.innerHTML = '';
    quick.forEach(({ item, qty }, idx) => {
      const keyNum = idx + 5; // Keys 5, 6, 7, 8!
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-item-btn';
      btn.title = `${item.name}（按 ${keyNum} 或点击使用）`;
      btn.innerHTML = `
        <span class="qi-icon">${esc(item.icon)}</span>
        <span class="qi-qty">×${qty}</span>
        <kbd>${keyNum}</kbd>
      `;
      btn.addEventListener('click', () => {
        this.handlers.onUseItem?.(item.id);
        this.renderAll();
      });
      this.quickBarEl.appendChild(btn);
    });
  }

  renderHudBuffs() {
    if (!this.hudBuffsEl) return;
    const { activeBuffs } = this.inv.getComputedStats();
    const badges = [];
    if (activeBuffs.speed > 0) badges.push(`<span class="buff-pill speed">⚡ 加速 ${activeBuffs.speed}s</span>`);
    if (activeBuffs.damage > 0) badges.push(`<span class="buff-pill dmg">🔥 增伤 ${activeBuffs.damage}s</span>`);
    if (activeBuffs.shield > 0) badges.push(`<span class="buff-pill shield">🛡️ 护盾 ${activeBuffs.shield}s</span>`);
    this.hudBuffsEl.innerHTML = badges.join('');
    this.hudBuffsEl.classList.toggle('hidden', badges.length === 0);
  }
}
