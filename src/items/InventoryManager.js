import {
  EQUIP_SLOTS,
  getAllItems,
  getCustomItemsList,
  getItemById,
  registerCustomItems,
  registerItem,
  unregisterCustomItem,
} from './ItemRegistry.js';

const STORAGE_KEY = 'ucas_world_inventory_v1';

export class InventoryManager {
  constructor(onChange = null) {
    this.onChange = onChange;
    this.bag = {}; // itemId -> quantity
    this.equipment = {
      weapon: null,
      skin: null,
      headgear: null,
      back: null,
    };
    this.buffs = {
      speed: { mul: 0, remaining: 0 },
      damage: { bonus: 0, remaining: 0 },
      shield: { reduce: 0, remaining: 0 },
    };
    this._loadLocal();
    this._ensureStarterItems();
  }

  _loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.customItems)) {
        registerCustomItems(parsed.customItems);
      }
      if (parsed.bag && typeof parsed.bag === 'object') {
        this.bag = { ...parsed.bag };
      }
      if (parsed.equipment && typeof parsed.equipment === 'object') {
        for (const s of EQUIP_SLOTS) {
          const id = parsed.equipment[s.id];
          this.equipment[s.id] = id && getItemById(id) ? id : null;
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  _ensureStarterItems() {
    let changed = false;
    for (const item of getAllItems()) {
      if (this.bag[item.id] === undefined && item.starterQty > 0) {
        this.bag[item.id] = item.starterQty;
        changed = true;
      }
    }
    if (changed) this._saveLocal();
  }

  _saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.exportState()));
    } catch {
      // ignore
    }
  }

  _emit() {
    this._saveLocal();
    this.onChange?.();
  }

  exportState() {
    return {
      bag: { ...this.bag },
      equipment: { ...this.equipment },
      customItems: getCustomItemsList(),
    };
  }

  importState(data) {
    if (!data || typeof data !== 'object') return;
    if (Array.isArray(data.customItems)) {
      registerCustomItems(data.customItems);
    }
    if (data.bag && typeof data.bag === 'object') {
      for (const [id, qty] of Object.entries(data.bag)) {
        const n = Math.max(0, Math.floor(Number(qty) || 0));
        if (n > 0 && getItemById(id)) {
          this.bag[id] = Math.max(this.bag[id] || 0, n);
        }
      }
    }
    if (data.equipment && typeof data.equipment === 'object') {
      for (const s of EQUIP_SLOTS) {
        const id = data.equipment[s.id];
        if (id && getItemById(id)) {
          this.equipment[s.id] = id;
          if (!this.bag[id]) this.bag[id] = 1;
        }
      }
    }
    this._ensureStarterItems();
    this._emit();
  }

  addItem(itemId, qty = 1) {
    const item = getItemById(itemId);
    if (!item || qty <= 0) return false;
    const prev = this.bag[itemId] || 0;
    this.bag[itemId] = item.stackable ? prev + Math.floor(qty) : Math.max(1, prev);
    this._emit();
    return true;
  }

  restockConsumablesOnly() {
    let added = 0;
    for (const item of getAllItems()) {
      if (item.category === 'consumable') {
        const target = Math.max(5, item.starterQty || 5);
        if ((this.bag[item.id] || 0) < target) {
          this.bag[item.id] = target;
          added++;
        }
      }
    }
    this._emit();
    return added;
  }

  restockAll() {
    let added = 0;
    for (const item of getAllItems()) {
      if (item.category === 'consumable') {
        const target = Math.max(8, item.starterQty || 5);
        if ((this.bag[item.id] || 0) < target) {
          this.bag[item.id] = target;
          added++;
        }
      } else if (!this.bag[item.id]) {
        this.bag[item.id] = 1;
        added++;
      }
    }
    this._emit();
    return added;
  }

  syncGlobalItems(items, grantToBag = false) {
    if (!Array.isArray(items) || items.length === 0) return;
    registerCustomItems(items);
    if (grantToBag) {
      for (const it of items) {
        if (it?.id && !this.bag[it.id]) {
          this.bag[it.id] = it.category === 'consumable' ? Math.max(3, it.starterQty || 3) : 1;
        }
      }
      this._emit();
    }
  }

  equip(itemId) {
    const item = getItemById(itemId);
    if (!item || !item.slot) return null;
    if (!this.bag[itemId]) this.bag[itemId] = 1;
    this.equipment[item.slot] = itemId;
    this._emit();
    return item;
  }

  unequip(slot) {
    if (!slot || !(slot in this.equipment) || !this.equipment[slot]) return null;
    const prev = getItemById(this.equipment[slot]);
    this.equipment[slot] = null;
    this._emit();
    return prev;
  }

  isEquipped(itemId) {
    return Object.values(this.equipment).includes(itemId);
  }

  getEquipment() {
    return { ...this.equipment };
  }

  getBagItems(category = 'all') {
    const out = [];
    for (const item of getAllItems()) {
      const qty = this.bag[item.id] || 0;
      if (qty <= 0) continue;
      if (category !== 'all' && item.category !== category) continue;
      out.push({ item, qty, equipped: this.isEquipped(item.id) });
    }
    const rarityOrder = { legendary: 0, epic: 1, rare: 2, common: 3 };
    out.sort((a, b) => {
      if (a.equipped !== b.equipped) return a.equipped ? -1 : 1;
      return (rarityOrder[a.item.rarity] ?? 9) - (rarityOrder[b.item.rarity] ?? 9);
    });
    return out;
  }

  getQuickConsumables(limit = 4) {
    return this.getBagItems('consumable').slice(0, limit);
  }

  useConsumable(itemId) {
    const item = getItemById(itemId);
    if (!item || item.category !== 'consumable') return null;
    const qty = this.bag[itemId] || 0;
    if (qty <= 0) return null;

    this.bag[itemId] = qty - 1;
    const eff = item.effect || {};
    const messages = [];

    if (eff.speedBuff && eff.speedBuff.mul > 0) {
      this.buffs.speed = {
        mul: Math.max(this.buffs.speed.mul, eff.speedBuff.mul),
        remaining: Math.max(this.buffs.speed.remaining, eff.speedBuff.sec || 15),
      };
      messages.push(`⚡ 移速 +${Math.round(eff.speedBuff.mul * 100)}% (${eff.speedBuff.sec}s)`);
    }
    if (eff.dmgBuff && eff.dmgBuff.bonus > 0) {
      this.buffs.damage = {
        bonus: Math.max(this.buffs.damage.bonus, eff.dmgBuff.bonus),
        remaining: Math.max(this.buffs.damage.remaining, eff.dmgBuff.sec || 20),
      };
      messages.push(`⚔️ 普攻伤害 +${eff.dmgBuff.bonus} (${eff.dmgBuff.sec}s)`);
    }
    if (eff.shieldBuff && eff.shieldBuff.reduce > 0) {
      this.buffs.shield = {
        reduce: Math.max(this.buffs.shield.reduce, eff.shieldBuff.reduce),
        remaining: Math.max(this.buffs.shield.remaining, eff.shieldBuff.sec || 20),
      };
      messages.push(`🛡️ 护盾减伤 ${Math.round(eff.shieldBuff.reduce * 100)}% (${eff.shieldBuff.sec}s)`);
    }

    this._emit();
    return { item, effect: eff, messages, remainingQty: this.bag[itemId] };
  }

  updateBuffs(dt) {
    let expired = false;
    if (this.buffs.speed.remaining > 0) {
      this.buffs.speed.remaining = Math.max(0, this.buffs.speed.remaining - dt);
      if (this.buffs.speed.remaining === 0) {
        this.buffs.speed.mul = 0;
        expired = true;
      }
    }
    if (this.buffs.damage.remaining > 0) {
      this.buffs.damage.remaining = Math.max(0, this.buffs.damage.remaining - dt);
      if (this.buffs.damage.remaining === 0) {
        this.buffs.damage.bonus = 0;
        expired = true;
      }
    }
    if (this.buffs.shield.remaining > 0) {
      this.buffs.shield.remaining = Math.max(0, this.buffs.shield.remaining - dt);
      if (this.buffs.shield.remaining === 0) {
        this.buffs.shield.reduce = 0;
        expired = true;
      }
    }
    return expired;
  }

  getComputedStats() {
    let maxHp = 100;
    let attackDamage = 16;
    let attackRange = 3.3;
    let knockbackMul = 1.0;
    let moveSpeedMul = 1.0;
    let damageReduction = 0;
    let weaponColor = '#ff6b6b';

    for (const slot of EQUIP_SLOTS) {
      const id = this.equipment[slot.id];
      const item = getItemById(id);
      if (!item) continue;
      const st = item.stats || {};
      if (st.maxHp) maxHp += Number(st.maxHp);
      if (st.attack) attackDamage += Number(st.attack);
      if (st.range) attackRange += Number(st.range);
      if (st.knockback) knockbackMul *= Number(st.knockback);
      if (st.speedMul) moveSpeedMul += Number(st.speedMul);
      if (st.dmgReduce) damageReduction += Number(st.dmgReduce);
      if (slot.id === 'weapon' && item.visual?.glowColor) {
        weaponColor = item.visual.glowColor;
      }
    }

    if (this.buffs.speed.remaining > 0) moveSpeedMul += this.buffs.speed.mul;
    if (this.buffs.damage.remaining > 0) attackDamage += this.buffs.damage.bonus;
    if (this.buffs.shield.remaining > 0) damageReduction += this.buffs.shield.reduce;

    damageReduction = Math.min(0.75, Math.max(0, damageReduction));

    return {
      maxHp: Math.round(maxHp),
      attackDamage: Math.round(attackDamage),
      attackRange: Number(attackRange.toFixed(2)),
      knockbackMul: Number(knockbackMul.toFixed(2)),
      moveSpeedMul: Number(moveSpeedMul.toFixed(2)),
      damageReduction: Number(damageReduction.toFixed(2)),
      weaponColor,
      shieldActive: this.buffs.shield.remaining > 0,
      activeBuffs: {
        speed: Math.ceil(this.buffs.speed.remaining),
        damage: Math.ceil(this.buffs.damage.remaining),
        shield: Math.ceil(this.buffs.shield.remaining),
      },
    };
  }

  createCustomItem(def) {
    const item = registerItem(def, true);
    if (!item) return null;
    this.bag[item.id] = item.category === 'consumable' ? Math.max(3, item.starterQty || 5) : 1;
    this._emit();
    return item;
  }

  deleteCustomItem(id) {
    for (const s of EQUIP_SLOTS) {
      if (this.equipment[s.id] === id) this.equipment[s.id] = null;
    }
    delete this.bag[id];
    const ok = unregisterCustomItem(id);
    this._emit();
    return ok;
  }
}
