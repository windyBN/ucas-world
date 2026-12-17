export const UCAS_INSTITUTES = [
  '计算机科学与技术学院',
  '人工智能学院',
  '物理科学学院',
  '天文与空间科学学院',
  '微电子学院',
  '集成电路学院',
  '数学科学学院',
  '化学科学学院',
  '生命科学学院',
  '中丹学院',
  '未来技术学院',
  '材料科学与光电技术学院',
  '地球与行星科学学院',
  '经济与管理学院',
  '人文学院',
  '国科大校友 · 访客',
];

export const BODY_STYLES = [
  { id: 'casual', label: '青春标准', shoulderW: 1.0, waistW: 0.94, heightScale: 1.0 },
  { id: 'slim', label: '学院纤细', shoulderW: 0.88, waistW: 0.84, heightScale: 0.96 },
  { id: 'athletic', label: '阳光健朗', shoulderW: 1.12, waistW: 1.02, heightScale: 1.05 },
];

export const HAIR_STYLES = [
  { id: 'short', label: '清爽短发' },
  { id: 'fluffy', label: '日系碎盖' },
  { id: 'ponytail', label: '高马尾' },
  { id: 'twintails', label: '双马尾' },
  { id: 'long', label: '柔顺长发' },
  { id: 'bun', label: '丸子头' },
];

export const HAIR_COLORS = [
  { id: '#1d1e24', label: '墨黑' },
  { id: '#473024', label: '深栗棕' },
  { id: '#7a4b32', label: '焦糖棕' },
  { id: '#c79758', label: '亚麻金' },
  { id: '#8a2b34', label: '酒红' },
  { id: '#2d4b73', label: '星海蓝' },
  { id: '#d8dce3', label: '银灰' },
  { id: '#e39cb4', label: '樱花粉' },
];

export const SKIN_TONES = [
  { id: '#fde0c8', label: '白皙' },
  { id: '#f5cda9', label: '自然暖白' },
  { id: '#e4b389', label: '健康小麦' },
  { id: '#c88f63', label: '阳光古铜' },
  { id: '#9c6744', label: '深棕' },
];

export const GLASSES_STYLES = [
  { id: 'none', label: '无眼镜' },
  { id: 'black', label: '黑框学霸镜' },
  { id: 'round', label: '金丝圆框' },
  { id: 'shades', label: '潮流墨镜' },
];

export const TOP_STYLES = [
  { id: 'hoodie', label: '国科大卫衣' },
  { id: 'blazer', label: '学院西装' },
  { id: 'jacket', label: '校园冲锋衣' },
  { id: 'labcoat', label: '科研白大褂' },
  { id: 'sweater', label: '休闲针织衫' },
];

export const TOP_COLORS = [
  { id: '#194d8c', label: '国科大蓝' },
  { id: '#b64933', label: '红砖暖橘' },
  { id: '#f0f3f7', label: '科研白' },
  { id: '#2c3340', label: '暗夜黑' },
  { id: '#2e7d63', label: '雁栖青' },
  { id: '#d98fa7', label: '樱花粉' },
  { id: '#6c5ce7', label: '星云紫' },
  { id: '#d9a441', label: '银杏金' },
];

export const BOTTOM_COLORS = [
  { id: '#263042', label: '藏青牛仔' },
  { id: '#22252b', label: '经典黑' },
  { id: '#596370', label: '学院灰' },
  { id: '#c4b196', label: '卡其米' },
  { id: '#4e6c96', label: '浅蓝牛仔' },
  { id: '#6b3b36', label: '酒红格纹' },
];

export const ACCESSORIES = [
  { id: 'backpack', label: '双肩书包' },
  { id: 'tote', label: '帆布斜挎包' },
  { id: 'gradcap', label: '毕业学士帽' },
  { id: 'none', label: '轻装上阵' },
];

export const AVATAR_PRESETS = [
  {
    title: '国科卫衣少年',
    sub: '计算机学院 · 经典校园风',
    profile: {
      name: '果壳探索者',
      institute: '计算机科学与技术学院',
      body: 'casual',
      hair: 'fluffy',
      hairColor: '#1d1e24',
      skin: '#f5cda9',
      glasses: 'black',
      top: 'hoodie',
      topColor: '#194d8c',
      bottomColor: '#263042',
      accessory: 'backpack',
    },
  },
  {
    title: '雁栖文艺学姐',
    sub: '中丹学院 · 学院风西装',
    profile: {
      name: '雁栖拾光',
      institute: '中丹学院',
      body: 'slim',
      hair: 'ponytail',
      hairColor: '#473024',
      skin: '#fde0c8',
      glasses: 'round',
      top: 'blazer',
      topColor: '#b64933',
      bottomColor: '#596370',
      accessory: 'tote',
    },
  },
  {
    title: '科研实验大神',
    sub: '化学科学学院 · 白大褂',
    profile: {
      name: '实验满绩王',
      institute: '化学科学学院',
      body: 'casual',
      hair: 'short',
      hairColor: '#1d1e24',
      skin: '#f5cda9',
      glasses: 'round',
      top: 'labcoat',
      topColor: '#f0f3f7',
      bottomColor: '#22252b',
      accessory: 'backpack',
    },
  },
  {
    title: '逐梦毕业生',
    sub: '物理科学学院 · 学士帽',
    profile: {
      name: '怀柔追星人',
      institute: '物理科学学院',
      body: 'slim',
      hair: 'long',
      hairColor: '#7a4b32',
      skin: '#fde0c8',
      glasses: 'none',
      top: 'sweater',
      topColor: '#2e7d63',
      bottomColor: '#c4b196',
      accessory: 'gradcap',
    },
  },
];

const STORAGE_KEY = 'ucas_world_avatar_v1';

export function getDefaultProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      return {
        ...AVATAR_PRESETS[0].profile,
        ...saved,
        name: saved.name === '果壳探索者' ? '' : (saved.name || ''),
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...AVATAR_PRESETS[0].profile, name: '' };
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function randomProfile(keepName = '') {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  return {
    name: keepName,
    institute: pick(UCAS_INSTITUTES),
    body: pick(BODY_STYLES).id,
    hair: pick(HAIR_STYLES).id,
    hairColor: pick(HAIR_COLORS).id,
    skin: pick(SKIN_TONES).id,
    glasses: pick(GLASSES_STYLES).id,
    top: pick(TOP_STYLES).id,
    topColor: pick(TOP_COLORS).id,
    bottomColor: pick(BOTTOM_COLORS).id,
    accessory: pick(ACCESSORIES).id,
  };
}
