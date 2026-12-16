import * as THREE from 'three';
import { buildAvatar } from '../avatar/AvatarBuilder.js';
import { animateAvatar } from '../avatar/AvatarAnimator.js';

const CAMPUS_NPCS = [
  {
    profile: {
      name: '林思远学姐',
      institute: '计算机科学与技术学院',
      body: 'slim',
      hair: 'ponytail',
      hairColor: '#473024',
      skin: '#fde0c8',
      glasses: 'round',
      top: 'blazer',
      topColor: '#194d8c',
      bottomColor: '#596370',
      accessory: 'tote',
    },
    waypoints: [[-105, 48], [-162, 48], [-162, 72], [-105, 72]],
    dialog: '欢迎来到国科大雁栖湖校区！图书馆正面的大台阶可以直接走上去，穿过格栅吊顶门洞能看到特别安静的阳光下沉中庭~',
  },
  {
    profile: {
      name: '陈明轩学长',
      institute: '物理科学学院',
      body: 'casual',
      hair: 'fluffy',
      hairColor: '#1d1e24',
      skin: '#f5cda9',
      glasses: 'black',
      top: 'hoodie',
      topColor: '#b64933',
      bottomColor: '#263042',
      accessory: 'backpack',
    },
    waypoints: [[-54, 15], [-54, -75], [-66, -75], [-66, 15]],
    dialog: '教一楼东南角的 44 米红砖钟塔挂着中国科学院院徽与郭沫若体校名，四面表盘跟着实时时间走动！按 B 骑上校园单车，向北就能直接骑上国科大桥去东区！',
  },
  {
    profile: {
      name: '苏晓星',
      institute: '天文与空间科学学院',
      body: 'slim',
      hair: 'bun',
      hairColor: '#2d4b73',
      skin: '#fde0c8',
      glasses: 'none',
      top: 'sweater',
      topColor: '#6c5ce7',
      bottomColor: '#22252b',
      accessory: 'backpack',
    },
    waypoints: [[-238, -222], [-290, -245], [-290, -315], [-244, -275]],
    dialog: '这里紧挨着学园二、二食堂、纪念水塔灯塔和果壳咖啡！点左上角切换到「🌙 夜色」，就能看到怀柔漫天繁星和灯塔的暖光！',
  },
  {
    profile: {
      name: '周沛然',
      institute: '中丹学院',
      body: 'athletic',
      hair: 'short',
      hairColor: '#7a4b32',
      skin: '#e4b389',
      glasses: 'shades',
      top: 'jacket',
      topColor: '#2e7d63',
      bottomColor: '#c4b196',
      accessory: 'none',
    },
    waypoints: [[154, 210], [154, 285], [154, 330], [136, 260]],
    dialog: '东区的科艺楼与中丹科教中心就在眼前，往西就是下穿京加路的果壳隧道！按 F 键开启无人机航拍，可以俯瞰东西全校、北山长城和东侧雁栖湖！',
  },
  {
    profile: {
      name: '许嘉禾',
      institute: '化学科学学院',
      body: 'casual',
      hair: 'long',
      hairColor: '#1d1e24',
      skin: '#fde0c8',
      glasses: 'round',
      top: 'labcoat',
      topColor: '#f0f3f7',
      bottomColor: '#263042',
      accessory: 'gradcap',
    },
    waypoints: [[108, -95], [208, -95], [208, -35], [108, -35]],
    dialog: '体育中心的双曲屋面双馆天桥和学生礼堂就在眼前！别忘了在校园十二大地标附近按 E 键打卡，集齐你的专属《雁栖湖打卡护照》印章哦！',
  },
  {
    profile: {
      name: '顾清扬',
      institute: '未来技术学院',
      body: 'casual',
      hair: 'short',
      hairColor: '#473024',
      skin: '#f5cda9',
      glasses: 'black',
      top: 'hoodie',
      topColor: '#2c3340',
      bottomColor: '#4e6c96',
      accessory: 'backpack',
    },
    waypoints: [[-48, -91], [19, -91], [86, -91], [19, -91]],
    dialog: '走在 160 米长的国科大桥上，西边是教一钟塔与西区学园，东边是体育中心与学生礼堂，南边还有果壳隧道可以下穿京加路！',
  },
];

export class NpcManager {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.npcs = [];

    for (const def of CAMPUS_NPCS) {
      const avatar = buildAvatar(def.profile, { showNameplate: true });
      const [sx, sz] = def.waypoints[0];
      const sy = physics.getGroundHeight(sx, sz, 2);
      avatar.position.set(sx, sy, sz);
      scene.add(avatar);

      this.npcs.push({
        def,
        avatar,
        wpIndex: 1,
        waitTimer: 0,
        speed: 2.1 + Math.random() * 0.6,
      });
    }
  }

  getNearestNpc(playerPos, maxDist = 5.2) {
    let best = null;
    let bestD = maxDist;
    for (const n of this.npcs) {
      const d = n.avatar.position.distanceTo(playerPos);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  update(dt, elapsed, playerPos) {
    for (const n of this.npcs) {
      const pos = n.avatar.position;
      const distToPlayer = pos.distanceTo(playerPos);

      // Pause and wave warmly when player walks close!
      if (distToPlayer < 4.5) {
        const dx = playerPos.x - pos.x;
        const dz = playerPos.z - pos.z;
        const targetYaw = Math.atan2(dx, dz);
        n.avatar.rotation.y = THREE.MathUtils.lerp(n.avatar.rotation.y, targetYaw, dt * 6);
        animateAvatar(n.avatar, 'wave', dt, elapsed);
        continue;
      }

      if (n.waitTimer > 0) {
        n.waitTimer -= dt;
        animateAvatar(n.avatar, 'idle', dt, elapsed);
        continue;
      }

      const [tx, tz] = n.def.waypoints[n.wpIndex];
      const dx = tx - pos.x;
      const dz = tz - pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.9) {
        n.wpIndex = (n.wpIndex + 1) % n.def.waypoints.length;
        n.waitTimer = 1.6 + Math.random() * 2.2;
        animateAvatar(n.avatar, 'idle', dt, elapsed);
      } else {
        const vx = (dx / dist) * n.speed * dt;
        const vz = (dz / dist) * n.speed * dt;
        pos.x += vx;
        pos.z += vz;
        pos.y = this.physics.getGroundHeight(pos.x, pos.z, pos.y + 0.5);

        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - n.avatar.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.avatar.rotation.y += diff * Math.min(1, dt * 8);
        animateAvatar(n.avatar, 'walk', dt, elapsed);
      }
    }
  }
}
