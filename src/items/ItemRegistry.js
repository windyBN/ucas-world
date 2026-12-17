import { CUSTOM_ITEMS } from './CustomItems.js';

export const RARITY_META = {
  common: { label: '普通', color: '#94a3b8', bg: 'rgba(148,163,184,0.16)', border: 'rgba(148,163,184,0.45)' },
  rare: { label: '稀有', color: '#60a5fa', bg: 'rgba(59,130,246,0.18)', border: 'rgba(96,165,250,0.58)' },
  epic: { label: '史诗', color: '#c084fc', bg: 'rgba(168,85,247,0.2)', border: 'rgba(192,132,252,0.65)' },
  legendary: { label: '传说', color: '#fbbf24', bg: 'rgba(245,158,11,0.22)', border: 'rgba(251,191,36,0.75)' },
};

export const EQUIP_SLOTS = [
  { id: 'weapon', label: '武器', icon: '⚔️', emptyHint: '未装备武器（徒手普攻）' },
  { id: 'skin', label: '皮肤套装', icon: '✨', emptyHint: '使用默认自定义穿搭' },
  { id: 'headgear', label: '头饰护具', icon: '👑', emptyHint: '未佩戴头饰' },
  { id: 'back', label: '背饰光翼', icon: '🪽', emptyHint: '未装备背饰' },
];

export const ITEM_CATEGORIES = [
  { id: 'all', label: '全部' },
  { id: 'weapon', label: '⚔️ 武器' },
  { id: 'skin', label: '✨ 皮肤' },
  { id: 'headgear', label: '👑 头饰' },
  { id: 'back', label: '🪽 背饰' },
  { id: 'consumable', label: '🧪 道具' },
];

/**
 * Built-in UCAS Yanqihu Starter Item, Skin, Headgear, Back & Weapon Catalog
 */
export const BUILTIN_ITEMS = [
  // ==================== ⚔️ WEAPONS ====================
  {
    id: 'weapon_textbook',
    name: '《高等量子力学》精装典藏',
    category: 'weapon',
    slot: 'weapon',
    rarity: 'rare',
    icon: '📘',
    desc: '沉甸甸的果壳硬核精装教材！普攻附带金色学术火花，一书拍出扎实伤害。',
    stackable: false,
    starterQty: 1,
    stats: { attack: 8, range: 0.35, knockback: 1.15 },
    visual: { modelType: 'book', color: '#1d4ed8', glowColor: '#fbbf24', scale: 1.0 },
  },
  {
    id: 'weapon_tennis',
    name: '东区体育馆碳素网球拍',
    category: 'weapon',
    slot: 'weapon',
    rarity: 'common',
    icon: '🎾',
    desc: '挥拍轻盈、击退距离极远的碳素球拍，在西区大草坪切磋趣味拉满！',
    stackable: false,
    starterQty: 1,
    stats: { attack: 6, range: 0.55, knockback: 1.55 },
    visual: { modelType: 'racket', color: '#22c55e', glowColor: '#bbf7d0', scale: 1.0 },
  },
  {
    id: 'weapon_laser_sword',
    name: '中科院光子激光剑',
    category: 'weapon',
    slot: 'weapon',
    rarity: 'epic',
    icon: '⚡',
    desc: '怀柔科学城实验室特制等离子光剑！攻击距离大幅提升，挥舞伴随青蓝光效。',
    stackable: false,
    starterQty: 1,
    stats: { attack: 14, range: 0.95, knockback: 1.25 },
    visual: { modelType: 'sword', color: '#06b6d4', glowColor: '#67e8f9', scale: 1.05 },
  },
  {
    id: 'weapon_guoke_halberd',
    name: '雁栖星穹长戟',
    category: 'weapon',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '🔱',
    desc: '传说级国科大荣誉星穹长戟！金红流光刃身，拥有极高普攻威力与超强击飞。',
    stackable: false,
    starterQty: 1,
    stats: { attack: 20, range: 1.2, knockback: 1.45 },
    visual: { modelType: 'halberd', color: '#dc2626', glowColor: '#fbbf24', scale: 1.08 },
  },

  // ==================== ✨ SKINS / OUTFITS ====================
  {
    id: 'skin_ucas_scholar',
    name: '果壳荣誉礼服',
    category: 'skin',
    slot: 'skin',
    rarity: 'rare',
    icon: '🎓',
    desc: '国科大典藏深蓝鎏金礼服套装，搭配金丝饰边与象牙白内衬，学术气质拉满。',
    stackable: false,
    starterQty: 1,
    stats: { maxHp: 15 },
    visual: {
      modelType: 'outfit',
      topColor: '#102a5c',
      innerColor: '#f8fafc',
      bottomColor: '#0f172a',
      accentColor: '#f5c542',
      shoeColor: '#1e293b',
      emissive: '#1e3a8a',
      emissiveIntensity: 0.16,
    },
  },
  {
    id: 'skin_cyber_yanqi',
    name: '赛博雁栖战甲',
    category: 'skin',
    slot: 'skin',
    rarity: 'epic',
    icon: '🤖',
    desc: '未来科技感暗黑霓虹青蓝战甲，夜色模式下在钟塔与科学艺术大楼前酷炫发光！',
    stackable: false,
    starterQty: 1,
    stats: { maxHp: 20, speedMul: 0.08, dmgReduce: 0.08 },
    visual: {
      modelType: 'outfit',
      topColor: '#0f172a',
      innerColor: '#06b6d4',
      bottomColor: '#111827',
      accentColor: '#22d3ee',
      shoeColor: '#0891b2',
      emissive: '#06b6d4',
      emissiveIntensity: 0.55,
    },
  },
  {
    id: 'skin_rocket_pilot',
    name: '两弹一星航天服',
    category: 'skin',
    slot: 'skin',
    rarity: 'legendary',
    icon: '🧑‍🚀',
    desc: '致敬“两弹一星”功勋科学家的典藏纯白金边宇航服，自带全套高额护甲与生命加成！',
    stackable: false,
    starterQty: 1,
    stats: { maxHp: 35, dmgReduce: 0.15 },
    visual: {
      modelType: 'outfit',
      topColor: '#f1f5f9',
      innerColor: '#dc2626',
      bottomColor: '#e2e8f0',
      accentColor: '#f59e0b',
      shoeColor: '#334155',
      emissive: '#60a5fa',
      emissiveIntensity: 0.18,
    },
  },
  {
    id: 'skin_orange_cat',
    name: '图书馆橘座萌宠装',
    category: 'skin',
    slot: 'skin',
    rarity: 'rare',
    icon: '🐱',
    desc: '以图书馆人气大橘猫为灵感的暖橘毛绒校园卫衣套装，撸猫回头率 100%！',
    stackable: false,
    starterQty: 1,
    stats: { maxHp: 10, speedMul: 0.06 },
    visual: {
      modelType: 'outfit',
      topColor: '#ea8c2e',
      innerColor: '#fff7ed',
      bottomColor: '#9a4f1b',
      accentColor: '#fde68a',
      shoeColor: '#fff7ed',
      emissive: '#ea580c',
      emissiveIntensity: 0.12,
    },
  },

  // ==================== 👑 HEADGEAR ====================
  {
    id: 'head_halo',
    name: '格物明德光环',
    category: 'headgear',
    slot: 'headgear',
    rarity: 'legendary',
    icon: '😇',
    desc: '悬浮在头顶缓缓旋转的金色圣洁学术光环，大幅提升生命上限。',
    stackable: false,
    starterQty: 1,
    stats: { maxHp: 30 },
    visual: { modelType: 'halo', color: '#fbbf24', glowColor: '#fef08a' },
  },
  {
    id: 'head_cat_ears',
    name: '果壳猫耳发箍',
    category: 'headgear',
    slot: 'headgear',
    rarity: 'rare',
    icon: '🎀',
    desc: '软萌可爱的橘白猫耳发箍，与校园十只果壳猫合影绝配！',
    stackable: false,
    starterQty: 1,
    stats: { maxHp: 15 },
    visual: { modelType: 'cat_ears', color: '#f59e0b', glowColor: '#fda4af' },
  },
  {
    id: 'head_visor',
    name: '量子全息护目镜',
    category: 'headgear',
    slot: 'headgear',
    rarity: 'epic',
    icon: '🥽',
    desc: '发着青色霓虹光的量子视觉护目镜，提升生命上限并减少 10% 所受伤害。',
    stackable: false,
    starterQty: 1,
    stats: { maxHp: 20, dmgReduce: 0.1 },
    visual: { modelType: 'visor', color: '#06b6d4', glowColor: '#67e8f9' },
  },

  // ==================== 🪽 BACK ACCESSORIES ====================
  {
    id: 'back_wings',
    name: '星辰光翼',
    category: 'back',
    slot: 'back',
    rarity: 'legendary',
    icon: '🪽',
    desc: '流光溢彩的半透明星蓝鎏金光翼，装备后步行与疾跑速度提升 18%！',
    stackable: false,
    starterQty: 1,
    stats: { speedMul: 0.18, maxHp: 15 },
    visual: { modelType: 'wings', color: '#38bdf8', glowColor: '#fde047' },
  },
  {
    id: 'back_jetpack',
    name: '怀柔推进器背包',
    category: 'back',
    slot: 'back',
    rarity: 'epic',
    icon: '🚀',
    desc: '双喷口蓝焰科研推进背包，让你在西区大草坪与国科大桥上健步如飞！',
    stackable: false,
    starterQty: 1,
    stats: { speedMul: 0.15 },
    visual: { modelType: 'jetpack', color: '#cbd5e1', glowColor: '#38bdf8' },
  },
  {
    id: 'back_cape',
    name: '国科大荣誉红金披风',
    category: 'back',
    slot: 'back',
    rarity: 'rare',
    icon: '🦸',
    desc: '印有金边纹饰的飘逸深红校园荣誉披风，兼具速度与血量加成。',
    stackable: false,
    starterQty: 1,
    stats: { maxHp: 15, speedMul: 0.08 },
    visual: { modelType: 'cape', color: '#b91c1c', glowColor: '#fbbf24' },
  },

  // ==================== 🧪 CONSUMABLE ITEMS ====================
  {
    id: 'item_coffee',
    name: '果壳咖啡 · 冰美式',
    category: 'consumable',
    slot: null,
    rarity: 'common',
    icon: '☕',
    desc: '西区果壳咖啡现磨冰美式！立即恢复 40 点生命，并获得 15 秒 +25% 移速加成。',
    stackable: true,
    starterQty: 5,
    effect: { heal: 40, speedBuff: { mul: 0.25, sec: 15 } },
  },
  {
    id: 'item_canteen_meal',
    name: '三食堂豪华大鸡腿饭',
    category: 'consumable',
    slot: null,
    rarity: 'rare',
    icon: '🍗',
    desc: '东区三食堂招牌香酥鸡腿饭，一口满血复活感！瞬间恢复 70 点生命值。',
    stackable: true,
    starterQty: 4,
    effect: { heal: 70 },
  },
  {
    id: 'item_speed_drink',
    name: '科研续命能量饮',
    category: 'consumable',
    slot: null,
    rarity: 'epic',
    icon: '⚡',
    desc: '通宵赶论文必备！25 秒内移速 +35% 且普通攻击伤害额外 +8。',
    stackable: true,
    starterQty: 3,
    effect: { heal: 20, speedBuff: { mul: 0.35, sec: 25 }, dmgBuff: { bonus: 8, sec: 25 } },
  },
  {
    id: 'item_shield_charm',
    name: '两弹一星能量护盾符',
    category: 'consumable',
    slot: null,
    rarity: 'epic',
    icon: '🛡️',
    desc: '激活 20 秒强效护盾：所受攻击与载具撞击伤害减免 45%！',
    stackable: true,
    starterQty: 3,
    effect: { shieldBuff: { reduce: 0.45, sec: 20 } },
  },
  {
    id: 'item_cat_fish',
    name: '顶级三文鱼小鱼干',
    category: 'consumable',
    slot: null,
    rarity: 'rare',
    icon: '🐟',
    desc: '回复 25 点生命；若身旁 8 米内有校园猫，立即投喂并大幅提升好感度！',
    stackable: true,
    starterQty: 5,
    effect: { heal: 25, catTreat: true },
  },
  {
    id: 'item_firework',
    name: '雁栖湖星夜礼花',
    category: 'consumable',
    slot: null,
    rarity: 'legendary',
    icon: '🎆',
    desc: '在头顶燃放绚丽多彩的 3D 雁栖湖烟花粒子！夜晚在钟塔与湖畔燃放绝美。',
    stackable: true,
    starterQty: 6,
    effect: { firework: true },
  },
];

// Dynamic Master Item Map (Builtin + CustomItems.js + Runtime User-Created Items)
const registryMap = new Map();
const runtimeCustomIds = new Set();

function normalizeItemDef(raw, isCustom = false) {
  if (!raw || !raw.id || !raw.name) return null;
  const category = ['weapon', 'skin', 'headgear', 'back', 'consumable'].includes(raw.category)
    ? raw.category
    : 'consumable';
  const slot = category === 'consumable' ? null : raw.slot || category;
  const rarity = RARITY_META[raw.rarity] ? raw.rarity : 'rare';
  return {
    id: String(raw.id).trim(),
    name: String(raw.name).trim().slice(0, 24),
    category,
    slot,
    rarity,
    icon: String(raw.icon || (category === 'weapon' ? '⚔️' : category === 'skin' ? '✨' : category === 'headgear' ? '👑' : category === 'back' ? '🪽' : '🧪')),
    desc: String(raw.desc || '自定义果壳校园专属物品').slice(0, 120),
    stackable: category === 'consumable' ? true : Boolean(raw.stackable),
    starterQty: Number.isFinite(raw.starterQty) ? Math.max(0, Math.floor(raw.starterQty)) : (category === 'consumable' ? 3 : 1),
    stats: raw.stats && typeof raw.stats === 'object' ? { ...raw.stats } : {},
    effect: raw.effect && typeof raw.effect === 'object' ? { ...raw.effect } : null,
    visual: raw.visual && typeof raw.visual === 'object' ? { ...raw.visual } : null,
    isCustom: Boolean(isCustom || raw.isCustom),
  };
}

// Seed built-in items + CustomItems.js entries immediately
for (const item of BUILTIN_ITEMS) {
  const norm = normalizeItemDef(item, false);
  if (norm) registryMap.set(norm.id, norm);
}
for (const item of CUSTOM_ITEMS) {
  const norm = normalizeItemDef(item, true);
  if (norm) registryMap.set(norm.id, norm);
}

/**
 * Register or update any custom item/skin/weapon at runtime!
 */
export function registerItem(rawDef, isCustom = true) {
  const norm = normalizeItemDef(rawDef, isCustom);
  if (!norm) return null;
  registryMap.set(norm.id, norm);
  if (isCustom) runtimeCustomIds.add(norm.id);
  return norm;
}

export function registerCustomItems(list) {
  if (!Array.isArray(list)) return;
  for (const item of list) {
    registerItem(item, true);
  }
}

export function unregisterCustomItem(id) {
  if (!runtimeCustomIds.has(id)) return false;
  runtimeCustomIds.delete(id);
  registryMap.delete(id);
  return true;
}

export function getItemById(id) {
  if (!id) return null;
  return registryMap.get(id) || null;
}

export function getAllItems() {
  return [...registryMap.values()];
}

export function getCustomItemsList() {
  return [...runtimeCustomIds].map((id) => registryMap.get(id)).filter(Boolean);
}

export function getItemsByCategory(category = 'all') {
  const all = getAllItems();
  if (!category || category === 'all') return all;
  return all.filter((i) => i.category === category);
}
