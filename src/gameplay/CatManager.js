import * as THREE from 'three';
import {
  buildCampusCat,
  createCatBubbleSprite,
  updateCatLabelTexture,
} from './CatBuilder.js';

export const CAMPUS_CATS = [
  {
    id: 'moshui',
    name: '墨水',
    breed: '奶牛猫',
    coat: 'tuxedo',
    accentColor: '#f6f8fb',
    pawColor: '#f8fafd',
    collarColor: '#1f64b5',
    eyeColor: '#77c252',
    chubby: 1.04,
    scale: 1.05,
    landmark: '西区正门大草坪',
    home: [-82, 52],
    roamRadius: 9,
    bio: '西区正门“迎宾礼仪官”，黑白燕尾服配白手套，最爱在花岗岩校名石旁蹭新生裤脚。',
    petLines: ['喵呜~ 欢迎来到国科大！', '咕噜咕噜~ 再摸两下下巴嘛♡', '我是西门最帅的奶牛警长！'],
  },
  {
    id: 'juzuo',
    name: '橘座',
    breed: '大橘猫',
    coat: 'orange',
    accentColor: '#fff4e3',
    pawColor: '#fff6eb',
    collarColor: '#d9483b',
    eyeColor: '#e69f2c',
    chubby: 1.28,
    scale: 1.12,
    landmark: '图书馆大台阶',
    home: [-174, 54],
    roamRadius: 8,
    bio: '十橘九胖，压塌图书馆台阶的“馆长大人”。晒太阳时最爱翻肚皮求抚摸。',
    petLines: ['咕噜噜噜~ 肚皮给你摸♡', '今天也在图书馆晒太阳监督学习~', '喵~ 同学带小鱼干了吗？'],
  },
  {
    id: 'sanhua',
    name: '果壳三花',
    breed: '三花猫',
    coat: 'calico',
    accentColor: '#faf7f2',
    pawColor: '#faf7f2',
    collarColor: '#e87fa0',
    eyeColor: '#d6992e',
    chubby: 0.98,
    scale: 1.0,
    landmark: '教一楼钟塔银杏道',
    home: [-58, 6],
    roamRadius: 10,
    bio: '常去教一楼蹭高等代数课的颜值担当，平时高冷优雅，一顺毛立马开启呼噜引擎。',
    petLines: ['喵♡ 听完高数终于有人撸我啦~', '咕噜~ 你的手法很专业嘛！', '钟塔整点报时，该摸猫休息啦~'],
  },
  {
    id: 'lihua',
    name: '学霸狸花',
    breed: '中华田园狸花',
    coat: 'lihua',
    accentColor: '#dfd3c0',
    pawColor: '#d8ccb9',
    collarColor: '#2e8b6a',
    eyeColor: '#98c448',
    chubby: 1.0,
    scale: 1.06,
    landmark: '两弹一星纪念灯塔',
    home: [-240, -230],
    roamRadius: 10,
    bio: '守护老水塔书吧的飒爽大侠，身手矫健、眼神犀利，对科研学子格外温柔。',
    petLines: ['喵！守塔执勤中，但可以让你撸一下~', '咕噜噜~ 致敬科学精神！', '水塔书吧里很安静，一起来晒太阳吧~'],
  },
  {
    id: 'natie',
    name: '拿铁',
    breed: '重点色布偶',
    coat: 'ragdoll',
    accentColor: '#fbf5ec',
    pawColor: '#5c4637',
    collarColor: '#b97b48',
    eyeColor: '#4fa8eb',
    chubby: 1.1,
    scale: 1.04,
    landmark: '果壳咖啡门口',
    home: [-298, -334],
    roamRadius: 7,
    bio: '果壳咖啡头号“店长”，毛色像一杯刚拉好花的燕麦拿铁，蓝眼睛清澈治愈。',
    petLines: ['喵~ 点杯拿铁，顺便撸撸我吧♡', '咕噜咕噜~ 咖啡香配呼噜声最治愈~', '咪呜~ 轻轻挠耳朵后面最舒服啦！'],
  },
  {
    id: 'meiqiu',
    name: '煤球',
    breed: '玄猫',
    coat: 'black',
    accentColor: '#242730',
    pawColor: '#1f2229',
    collarColor: '#e53935',
    eyeColor: '#f5b82e',
    chubby: 1.05,
    scale: 1.02,
    landmark: '三四食堂玻璃连廊',
    home: [350, 309],
    roamRadius: 9,
    bio: '东区三四食堂常驻干饭王，漆黑油亮的皮毛配红铃铛项圈，一到饭点准时营业。',
    petLines: ['喵！三食堂的鱼香肉丝真香呀~', '咕噜~ 摸了我就得请我吃小鱼干哦！', '嘿嘿，我才不是煤球，我是吉祥玄猫♡'],
  },
  {
    id: 'nuomi',
    name: '糯米',
    breed: '鸳鸯眼白猫',
    coat: 'white',
    accentColor: '#ffffff',
    pawColor: '#ffffff',
    collarColor: '#5b8def',
    eyeColorL: '#3fa7f5',
    eyeColorR: '#f0b638',
    chubby: 1.04,
    scale: 1.0,
    landmark: '中丹科教中心前',
    home: [164, 304],
    roamRadius: 8,
    bio: '拥有罕见蓝金鸳鸯眼的雪白小仙女，喜欢在中丹中心铜格栅的光影里踱步。',
    petLines: ['喵呜♡ 今天也在中丹晒日光浴~', '咕噜噜~ 喜欢我的蓝金鸳鸯眼吗？', '软绵绵的糯米团子请求贴贴！'],
  },
  {
    id: 'huasheng',
    name: '花生',
    breed: '橘白虎斑',
    coat: 'bicolor',
    accentColor: '#faf6ef',
    pawColor: '#ffffff',
    collarColor: '#e08b2c',
    eyeColor: '#d9982c',
    chubby: 1.12,
    scale: 1.05,
    landmark: '科学与艺术大楼拱门',
    home: [162, 224],
    roamRadius: 9,
    bio: '穿过果壳隧道就能偶遇的东区巡逻队长，性格超级社牛，见人就主动小跑过来。',
    petLines: ['喵！欢迎穿过果壳隧道来到东区~', '咕噜~ 科学与艺术，还有撸猫的快乐！', '贴贴！要不要带我一起逛校园呀？'],
  },
  {
    id: 'yunduo',
    name: '云朵',
    breed: '英短蓝猫',
    coat: 'blue',
    accentColor: '#98a4b6',
    pawColor: '#8d99ab',
    collarColor: '#7b5cd6',
    eyeColor: '#eba62d',
    chubby: 1.2,
    scale: 1.06,
    landmark: '东区体育中心广场',
    home: [112, -72],
    roamRadius: 9,
    bio: '圆脸腮帮子像朵胖云，最爱坐在体育中心红砖台阶上看同学们打羽毛球和游泳。',
    petLines: ['喵~ 运动完来揉揉我的圆脸吧♡', '咕噜噜~ 我也在努力减肥（明天开始）', '国科大桥的风吹得毛毛好舒服~'],
  },
  {
    id: 'mantou',
    name: '馒头',
    breed: '大白橘',
    coat: 'cream_orange',
    accentColor: '#fff9f0',
    pawColor: '#ffffff',
    collarColor: '#e66c40',
    eyeColor: '#d6972c',
    chubby: 1.22,
    scale: 1.08,
    landmark: '雁栖湖全景观景台',
    home: [-48, -734],
    roamRadius: 5,
    bio: '隐居后山 18 米全景观景台的“看日落仙猫”，陪你俯瞰整个雁栖湖校区与长空晚霞。',
    petLines: ['喵~ 从观景台看雁栖湖是不是超美？', '咕噜噜~ 陪你一起等燕山日落♡', '爬山辛苦啦，快撸撸大馒头回回血！'],
  },
];

const STORAGE_KEY = 'ucas_world_cats_v1';

function createHeartSprite(color = '#ff6b9d') {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(32, 54);
  ctx.bezierCurveTo(6, 36, 4, 16, 18, 12);
  ctx.bezierCurveTo(26, 9, 32, 18, 32, 22);
  ctx.bezierCurveTo(32, 18, 38, 9, 46, 12);
  ctx.bezierCurveTo(60, 16, 58, 36, 32, 54);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(21, 21, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(0.38, 0.38, 1);
  return sp;
}

/**
 * Pure Web Audio API Cute Meow & Cozy Purr Synthesizer (zero external files!)
 */
class CatAudioSynth {
  constructor() {
    this.ctx = null;
  }

  _ensureCtx() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  playMeow(pitchMul = 1.0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(840 * pitchMul, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(560 * pitchMul, now + 0.36);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100 * pitchMul, now);
      filter.Q.value = 2.2;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch {
      // Ignore WebAudio restrictions in headless environments
    }
  }

  playPurr() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(64, now);
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(24, now);
      lfoGain.gain.setValueAtTime(0.035, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 1.0);
      lfo.stop(now + 1.0);
    } catch {
      // Ignore WebAudio restrictions
    }
  }
}

export class CatManager {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.cats = [];
    this.particles = [];
    this.audio = new CatAudioSynth();
    this.savedState = this._loadState();

    this._spawnCats();
  }

  _loadState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  _saveState() {
    try {
      const out = this.exportState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
    } catch {
      // ignore storage errors
    }
  }

  exportState() {
    const out = {};
    for (const c of this.cats) {
      out[c.id] = {
        affection: c.affection,
        petCount: c.petCount,
        discovered: c.discovered,
      };
    }
    return out;
  }

  importState(savedMap) {
    if (!savedMap || typeof savedMap !== 'object') return;
    let changed = false;
    for (const c of this.cats) {
      const incoming = savedMap[c.id];
      if (!incoming) continue;
      const nextAff = Math.max(c.affection || 0, Number(incoming.affection || 0));
      const nextPet = Math.max(c.petCount || 0, Number(incoming.petCount || 0));
      const nextDisc = Boolean(c.discovered || incoming.discovered || nextAff > 0);
      if (nextAff !== c.affection || nextPet !== c.petCount || nextDisc !== c.discovered) {
        c.affection = nextAff;
        c.petCount = nextPet;
        c.discovered = nextDisc;
        updateCatLabelTexture(c.parts.labelSprite, c.name, c.affection);
        changed = true;
      }
    }
    if (changed) this._saveState();
  }

  _spawnCats() {
    CAMPUS_CATS.forEach((spec, idx) => {
      const mesh = buildCampusCat(spec);
      const saved = this.savedState[spec.id] || {};
      const affection = saved.affection || 0;
      const startY = this.physics.getGroundHeight(spec.home[0], spec.home[1], 24);

      mesh.position.set(spec.home[0], startY, spec.home[1]);
      mesh.rotation.y = (idx * 1.3) % (Math.PI * 2);
      updateCatLabelTexture(mesh.userData.parts.labelSprite, spec.name, affection);
      this.scene.add(mesh);

      this.cats.push({
        ...spec,
        mesh,
        parts: mesh.userData.parts,
        position: mesh.position,
        yaw: mesh.rotation.y,
        state: idx % 3 === 0 ? 'sit' : 'walk',
        stateTimer: 2 + (idx % 4) * 2.5,
        target: new THREE.Vector3(spec.home[0], startY, spec.home[1]),
        petTimer: 0,
        bubbleTimer: 0,
        greetCooldown: 0,
        affection,
        petCount: saved.petCount || 0,
        discovered: Boolean(saved.discovered),
        following: false,
        pitchMul: 0.92 + (idx % 5) * 0.06,
      });
    });
  }

  getHitboxes() {
    return this.cats.map((c) => c.parts.hitbox);
  }

  getCatById(id) {
    return this.cats.find((c) => c.id === id) || null;
  }

  getNearestCat(playerPos, maxDist = 4.2) {
    let best = null;
    let bestD = maxDist;
    for (const c of this.cats) {
      const d = c.position.distanceTo(playerPos);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  getCatStats() {
    const discoveredCount = this.cats.filter((c) => c.discovered).length;
    const totalPets = this.cats.reduce((acc, c) => acc + c.petCount, 0);
    return {
      discoveredCount,
      totalCats: this.cats.length,
      totalPets,
      cats: this.cats.map((c) => ({
        id: c.id,
        name: c.name,
        breed: c.breed,
        coat: c.coat,
        collarColor: c.collarColor,
        landmark: c.landmark,
        bio: c.bio,
        affection: c.affection,
        petCount: c.petCount,
        discovered: c.discovered,
        following: c.following,
        pos: [c.position.x, c.position.y, c.position.z],
      })),
    };
  }

  _showBubble(cat, text, duration = 3.2) {
    const slot = cat.parts.bubbleSlot;
    while (slot.children.length > 0) {
      const old = slot.children.pop();
      old.material?.map?.dispose();
      old.material?.dispose();
    }
    slot.add(createCatBubbleSprite(text));
    cat.bubbleTimer = duration;
  }

  _spawnHearts(pos, count = 6, gold = false) {
    const colors = gold ? ['#ff6b9d', '#ffbe3d', '#ff85a2'] : ['#ff6b9d', '#ff8fb3', '#ff5c8a'];
    for (let i = 0; i < count; i++) {
      const sp = createHeartSprite(colors[i % colors.length]);
      sp.position.set(
        pos.x + (Math.random() - 0.5) * 0.65,
        pos.y + 0.55 + Math.random() * 0.3,
        pos.z + (Math.random() - 0.5) * 0.65
      );
      this.scene.add(sp);
      this.particles.push({
        sprite: sp,
        vx: (Math.random() - 0.5) * 0.45,
        vy: 0.75 + Math.random() * 0.45,
        vz: (Math.random() - 0.5) * 0.45,
        life: 0,
        maxLife: 1.25 + Math.random() * 0.5,
      });
    }
  }

  /**
   * Pet a campus cat! Triggers happy squint eyes, purr vibration, floating hearts, meow & affection level-up.
   */
  petCat(catId, playerPos, isTreat = false) {
    const cat = this.getCatById(catId);
    if (!cat) return null;

    // Face the player affectionately
    if (playerPos) {
      const dx = playerPos.x - cat.position.x;
      const dz = playerPos.z - cat.position.z;
      cat.yaw = Math.atan2(dx, dz);
    }

    cat.state = 'petting';
    cat.petTimer = isTreat ? 3.2 : 2.6;
    cat.petCount += 1;
    cat.discovered = true;

    const prevAff = cat.affection;
    const gain = isTreat ? 2 : 1;
    cat.affection = Math.min(5, cat.affection + gain);
    updateCatLabelTexture(cat.parts.labelSprite, cat.name, cat.affection);
    this._saveState();

    const line = isTreat
      ? `咔嚓咔嚓！谢谢小鱼干♡ 超级喜欢你！`
      : cat.petLines[(cat.petCount - 1) % cat.petLines.length];
    this._showBubble(cat, line, 3.6);
    this._spawnHearts(cat.position, isTreat ? 10 : 7, isTreat || cat.affection >= 5);

    this.audio.playMeow(cat.pitchMul);
    this.audio.playPurr();

    return {
      cat,
      leveledUp: cat.affection > prevAff,
      line,
    };
  }

  toggleFollow(catId) {
    const cat = this.getCatById(catId);
    if (!cat) return false;
    cat.following = !cat.following;
    if (cat.following) {
      this._showBubble(cat, '好耶！跟着你一起逛雁栖湖~', 3.0);
      this.audio.playMeow(cat.pitchMul * 1.08);
    } else {
      this._showBubble(cat, '那我先回地盘晒太阳啦~', 2.8);
    }
    return cat.following;
  }

  _pickNewRoamTarget(cat) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * cat.roamRadius;
    const tx = cat.home[0] + Math.cos(a) * r;
    const tz = cat.home[1] + Math.sin(a) * r;
    const ty = this.physics.getGroundHeight(tx, tz, cat.position.y + 2);
    cat.target.set(tx, ty, tz);
  }

  update(dt, elapsed, playerPos) {
    // Update rising heart particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.sprite);
        p.sprite.material.map?.dispose();
        p.sprite.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      p.sprite.material.opacity = 1 - t * t;
      const sc = 0.34 + Math.sin(t * Math.PI) * 0.2;
      p.sprite.scale.set(sc, sc, 1);
    }

    for (const cat of this.cats) {
      const { parts } = cat;
      const distPlayer = playerPos ? cat.position.distanceTo(playerPos) : 999;

      // Label fades in smoothly within 22m
      parts.labelSprite.visible = distPlayer < 24;

      if (cat.bubbleTimer > 0) {
        cat.bubbleTimer -= dt;
        if (cat.bubbleTimer <= 0) {
          while (parts.bubbleSlot.children.length > 0) {
            const old = parts.bubbleSlot.children.pop();
            old.material?.map?.dispose();
            old.material?.dispose();
          }
        }
      }
      if (cat.greetCooldown > 0) cat.greetCooldown -= dt;

      // ---- STATE MACHINE ----
      let speed = 0;
      if (cat.state === 'petting') {
        cat.petTimer -= dt;
        if (cat.petTimer <= 0) {
          cat.state = 'sit';
          cat.stateTimer = 4.0;
        }
      } else if (cat.following && playerPos) {
        // Trot happily behind/beside the player across campus!
        const followDist = distPlayer;
        if (followDist > 24) {
          // Catch up cleanly if player teleported
          const nx = playerPos.x + 1.8;
          const nz = playerPos.z + 1.2;
          const ny = this.physics.getGroundHeight(nx, nz, playerPos.y + 1.5);
          cat.position.set(nx, ny, nz);
        } else if (followDist > 2.3) {
          const dx = playerPos.x - cat.position.x;
          const dz = playerPos.z - cat.position.z;
          cat.yaw = Math.atan2(dx, dz);
          speed = followDist > 6 ? 5.6 : 3.2;
          cat.state = 'walk';
        } else {
          cat.state = 'sit';
        }
      } else if (distPlayer < 6.0 && distPlayer > 1.75) {
        // Friendly UCAS cat notices player & trots over curiously!
        const dx = playerPos.x - cat.position.x;
        const dz = playerPos.z - cat.position.z;
        cat.yaw = Math.atan2(dx, dz);
        speed = 1.65;
        cat.state = 'walk';
        if (cat.greetCooldown <= 0 && distPlayer < 4.5) {
          cat.greetCooldown = 14.0;
          this._showBubble(cat, '喵~ 来撸我呀！', 2.4);
        }
      } else if (distPlayer <= 1.75) {
        const dx = playerPos.x - cat.position.x;
        const dz = playerPos.z - cat.position.z;
        cat.yaw = Math.atan2(dx, dz);
        cat.state = 'sit';
      } else {
        cat.stateTimer -= dt;
        if (cat.state === 'walk') {
          const dx = cat.target.x - cat.position.x;
          const dz = cat.target.z - cat.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.45 || cat.stateTimer <= 0) {
            cat.state = Math.random() < 0.55 ? 'sit' : 'sleep';
            cat.stateTimer = 4 + Math.random() * 5;
          } else {
            cat.yaw = Math.atan2(dx, dz);
            speed = 1.25;
          }
        } else if (cat.stateTimer <= 0) {
          this._pickNewRoamTarget(cat);
          cat.state = 'walk';
          cat.stateTimer = 5 + Math.random() * 5;
        }
      }

      if (speed > 0) {
        const nx = cat.position.x + Math.sin(cat.yaw) * speed * dt;
        const nz = cat.position.z + Math.cos(cat.yaw) * speed * dt;
        const resolved = this.physics.resolveHorizontal(nx, nz, cat.position.y, 0.32);
        const ny = this.physics.getGroundHeight(resolved.x, resolved.z, cat.position.y + 0.6);
        cat.position.set(resolved.x, ny, resolved.z);
      }

      // Smooth yaw interpolation
      let dyaw = cat.yaw - cat.mesh.rotation.y;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      cat.mesh.rotation.y += dyaw * Math.min(1, dt * 8);

      // ---- EXPRESSIVE ANIMATION ----
      const isHappy = cat.state === 'petting' || cat.state === 'sleep';
      parts.openEyes.visible = !isHappy;
      parts.happyEyes.visible = isHappy;

      if (cat.state === 'petting') {
        // Joyful purr bounce, happy nuzzling head tilt & tall curled tail!
        const p = elapsed * 14;
        parts.bodyGroup.position.y = 0.29 + Math.sin(p) * 0.015;
        parts.bodyGroup.rotation.z = Math.sin(elapsed * 6.5) * 0.12;
        parts.bodyGroup.rotation.x = -0.08 + Math.sin(elapsed * 4.5) * 0.06;
        parts.headPivot.rotation.set(-0.24 + Math.sin(elapsed * 7) * 0.08, Math.sin(elapsed * 5) * 0.18, Math.sin(elapsed * 6) * 0.14);
        parts.tailBase.rotation.set(0.55, Math.sin(elapsed * 8) * 0.25, 0);
        parts.tailMid.rotation.x = 0.25;
        parts.tailTip.rotation.x = 0.35;
        parts.legFL.rotation.x = -0.15;
        parts.legFR.rotation.x = -0.15;
        parts.legBL.rotation.x = 0.1;
        parts.legBR.rotation.x = 0.1;
      } else if (cat.state === 'walk') {
        const stride = elapsed * (speed > 3 ? 13 : 8);
        parts.bodyGroup.position.y = 0.30 + Math.abs(Math.sin(stride)) * 0.025;
        parts.bodyGroup.rotation.set(0, 0, Math.sin(stride) * 0.03);
        parts.headPivot.rotation.set(0.05, Math.sin(stride * 0.5) * 0.06, 0);
        parts.legFL.rotation.x = Math.sin(stride) * 0.55;
        parts.legBR.rotation.x = Math.sin(stride) * 0.55;
        parts.legFR.rotation.x = -Math.sin(stride) * 0.55;
        parts.legBL.rotation.x = -Math.sin(stride) * 0.55;
        parts.tailBase.rotation.set(0.2, Math.sin(stride * 0.7) * 0.32, 0);
        parts.tailMid.rotation.x = 0.12;
        parts.tailTip.rotation.x = 0.18;
      } else if (cat.state === 'sleep') {
        // Curled cozy nap with gentle breathing
        parts.bodyGroup.position.y = 0.15 + Math.sin(elapsed * 2.2) * 0.008;
        parts.bodyGroup.rotation.set(0.05, 0, 0.15);
        parts.headPivot.rotation.set(0.32, 0.38, 0.22);
        parts.legFL.rotation.x = -1.1;
        parts.legFR.rotation.x = -1.1;
        parts.legBL.rotation.x = 1.05;
        parts.legBR.rotation.x = 1.05;
        parts.tailBase.rotation.set(-0.65, 0.65, 0);
        parts.tailMid.rotation.x = -0.2;
      } else {
        // Polite sitting pose looking up attentively
        parts.bodyGroup.position.y = 0.26 + Math.sin(elapsed * 2.6) * 0.006;
        parts.bodyGroup.rotation.set(-0.22, 0, 0);
        parts.headPivot.rotation.set(0.18, Math.sin(elapsed * 1.4) * 0.12, Math.sin(elapsed * 1.1) * 0.06);
        parts.legFL.rotation.x = 0.22;
        parts.legFR.rotation.x = 0.22;
        parts.legBL.rotation.x = -0.75;
        parts.legBR.rotation.x = -0.75;
        parts.tailBase.rotation.set(-0.2, Math.sin(elapsed * 2.2) * 0.35, 0);
        parts.tailMid.rotation.x = 0.1;
        parts.tailTip.rotation.x = 0.15;
      }

      // Cute occasional ear twitch
      const twitch = Math.sin(elapsed * 3.7 + cat.home[0]) > 0.96 ? 0.18 : 0;
      parts.earL.rotation.z = 0.28 + twitch;
      parts.earR.rotation.z = -0.28 - twitch * 0.5;
    }
  }
}
