/**
 * ============================================================================
 *  果壳大世界 · 自定义道具 / 皮肤 / 武器扩展配置文件 (CustomItems.js)
 * ============================================================================
 *
 *  以后你想自己新增【武器 / 皮肤 / 头饰 / 背饰 / 消耗品道具】，只需要往下面的
 *  `CUSTOM_ITEMS` 数组里追加一个对象即可！系统会自动：
 *    1. 在「🎒 背包与装备」界面展示并支持一键领取/装备/使用；
 *    2. 自动根据 `visual` 渲染 3D 模型到人物手部/头部/背部/外观；
 *    3. 自动生效攻击力、攻击距离、血量上限、移速、减伤、回血、Buff、烟花等数值；
 *    4. 自动同步到联机同学画面与账号云端存档！
 *
 *  此外，你也可以直接在大世界里按 `I` 打开背包 -> 切到「🛠️ 自定义工坊」可视化创建，
 *  创建完还可以一键复制 JSON 配置粘贴到这里永久内置到项目中！
 *
 *  可用字段速查：
 *  - id:       唯一字符串 ID（例如 'my_sword_01'）
 *  - name:     中文名称
 *  - category: 'weapon' | 'skin' | 'headgear' | 'back' | 'consumable'
 *  - slot:     装备槽位（消耗品留空 null）：'weapon' | 'skin' | 'headgear' | 'back'
 *  - rarity:   'common'（普通）| 'rare'（稀有）| 'epic'（史诗）| 'legendary'（传说）
 *  - icon:     Emoji 图标
 *  - desc:     道具说明文字
 *  - stackable: 是否可堆叠（消耗品为 true，装备为 false）
 *  - starterQty: 初始发放数量（0 表示可在补给库免费领取，>=1 表示默认在背包里）
 *  - stats:    装备属性加成（可选）
 *      { attack?: 12, range?: 0.8, knockback?: 1.2, maxHp?: 20, speedMul?: 0.12, dmgReduce?: 0.1 }
 *  - effect:   消耗品使用效果（可选）
 *      { heal?: 50, speedBuff?: { mul: 0.3, sec: 15 }, dmgBuff?: { bonus: 8, sec: 20 },
 *        shieldBuff?: { reduce: 0.45, sec: 20 }, catTreat?: true, firework?: true }
 *  - visual:   3D 外观定义（程序化自动建模）
 *      - 武器 modelType: 'sword' | 'halberd' | 'book' | 'racket' | 'staff' | 'hammer'
 *      - 皮肤 modelType: 'outfit'（配 topColor, innerColor, bottomColor, accentColor, emissive, emissiveIntensity, shoeColor）
 *      - 头饰 modelType: 'halo' | 'cat_ears' | 'visor' | 'crown'
 *      - 背饰 modelType: 'wings' | 'jetpack' | 'cape'
 * ============================================================================
 */

export const CUSTOM_ITEMS = [
  // 示例 1（取消注释即可启用）：自定义一把传说武器
  // {
  //   id: 'custom_example_blade',
  //   name: '雁栖星刃 · 示例光剑',
  //   category: 'weapon',
  //   slot: 'weapon',
  //   rarity: 'legendary',
  //   icon: '🗡️',
  //   desc: '由你在 CustomItems.js 中自定义的专属光刃！',
  //   stackable: false,
  //   starterQty: 1,
  //   stats: { attack: 18, range: 1.0, knockback: 1.3 },
  //   visual: { modelType: 'sword', color: '#38bdf8', glowColor: '#7dd3fc', scale: 1.08 },
  // },
];
