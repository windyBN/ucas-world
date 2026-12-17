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

    this.activeTab = 'all'; // 'all' | 'weapon' | 'skin' | 'headgear' | 'back' | 'consumable' | 'forge'

    this._bindEvents();
    this._syncForgeModelOptions('weapon');
    this.renderAll();
  }

  _bindEvents() {
    document.getElementById('btn-inventory')?.addEventListener('click', () => this.toggle());
    document.getElementById('btn-close-inventory')?.addEventListener('click', () => this.close());
    this.modalEl?.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    document.getElementById('btn-inv-restock')?.addEventListener('click', () => {
      this.inv.restockConsumables();
      this.handlers.onRestock?.();
      this.renderAll();
    });

    this.tabsEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tab]');
      if (!btn) return;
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

  _handleForgeSubmit() {
    const category = document.getElementById('forge-category').value;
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
    this.handlers.onEquipmentChange?.();
    this.handlers.onCustomItemCreated?.(created);

    if (this.forgeExportEl) {
      this.forgeExportEl.textContent = JSON.stringify(created, null, 2);
      document.getElementById('forge-export-wrap')?.classList.remove('hidden');
    }
    if (this.forgeFeedbackEl) {
      this.forgeFeedbackEl.textContent = `🎉 铸造成功！「${created.icon} ${created.name}」已放入背包${created.slot ? '并自动装备到角色身上' : ''}！`;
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
    const tabs = [...ITEM_CATEGORIES, { id: 'forge', label: '🛠️ 自定义工坊' }];
    if (this.tabsEl.children.length !== tabs.length) {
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
    const isForge = this.activeTab === 'forge';
    this.gridEl.classList.toggle('hidden', isForge);
    this.forgeWrapEl.classList.toggle('hidden', !isForge);
    if (isForge) return;

    const entries = this.inv.getBagItems(this.activeTab);
    this.gridEl.innerHTML = '';
    if (entries.length === 0) {
      this.gridEl.innerHTML = '<div class="acc-dir-empty">该分类下暂无物品，点击左侧「🎁 领取免费补给」或前往「🛠️ 自定义工坊」铸造新物品！</div>';
      return;
    }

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
          ${item.isCustom ? '<button type="button" class="inv-act-btn del" title="删除自定义物品">🗑️</button>' : ''}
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
      delBtn?.addEventListener('click', () => {
        this.inv.deleteCustomItem(item.id);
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
