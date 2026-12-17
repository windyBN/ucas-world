import './style.css';
import * as THREE from 'three';
import { createCampusMaterials } from './world/Materials.js';
import { SkyAtmosphere } from './world/SkyAtmosphere.js';
import { CAMPUS_LANDMARKS } from './world/LandmarksData.js';
import { buildCampusBuildings } from './world/BuildingsBuilder.js';
import { buildCampusEnvironment } from './world/EnvironmentBuilder.js';
import { buildCampusTrees } from './world/TreeSystem.js';
import { PhysicsSystem } from './world/PhysicsSystem.js';
import { getDefaultProfile, saveProfile } from './avatar/AvatarConfig.js';
import { buildAvatar } from './avatar/AvatarBuilder.js';
import { PlayerController } from './gameplay/PlayerController.js';
import { NpcManager } from './gameplay/NpcManager.js';
import { CatManager } from './gameplay/CatManager.js';
import { WildlifeManager } from './gameplay/WildlifeManager.js';
import { CombatEffects } from './gameplay/CombatEffects.js';
import { MultiplayerClient } from './gameplay/MultiplayerClient.js';
import { AccountClient } from './gameplay/AccountClient.js';
import { InventoryManager } from './items/InventoryManager.js';
import { applyEquipmentToAvatar, setAvatarShieldVisual } from './items/EquipmentRenderer.js';
import { getVehicleSpec } from './vehicles/VehicleCatalog.js';
import { CharacterCreatorUI } from './ui/CharacterCreatorUI.js';
import { HudUI } from './ui/HudUI.js';
import { AccountUI } from './ui/AccountUI.js';
import { InventoryUI } from './ui/InventoryUI.js';
import { MinimapRenderer } from './ui/MinimapRenderer.js';

const setProgress = (pct, msg) => {
  const bar = document.getElementById('loading-bar');
  const status = document.getElementById('loading-status');
  if (bar) bar.style.width = `${pct}%`;
  if (status) status.textContent = msg;
};

async function bootstrap() {
  const yieldFrame = () => new Promise((r) => requestAnimationFrame(r));

  setProgress(12, '初始化 WebGL 渲染管线与大气物理天空...');
  await yieldFrame();

  const canvas = document.getElementById('world-canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true, // Enables crisp P-key postcard screenshots!
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.45, 3200);
  camera.position.set(-10, 42, 130);

  setProgress(28, '生成国科大红砖、石材、玻璃幕墙 PBR 纹理...');
  await yieldFrame();
  const mats = createCampusMaterials();
  const sky = new SkyAtmosphere(scene, renderer, mats);

  setProgress(48, '正在构建雁栖湖校区西区与东区地标建筑...');
  await yieldFrame();
  const buildings = buildCampusBuildings(mats);
  scene.add(buildings.group);

  setProgress(68, '正在铺设燕山余脉、长城山脊、雁栖湖与国科大桥...');
  await yieldFrame();
  const env = buildCampusEnvironment(mats);
  scene.add(env.group);

  const allColliders = [...buildings.colliders, ...env.colliders];
  const allWalkables = [...buildings.walkables, ...env.walkables];
  const physics = new PhysicsSystem(allColliders, allWalkables);

  setProgress(84, '正在种植校园银杏大道与松林植被...');
  await yieldFrame();
  const trees = buildCampusTrees(allColliders);
  scene.add(trees.group);

  setProgress(95, '正在唤醒校园 NPC、果壳猫与燕山野生生态（野猪/蛇/乌鸦）...');
  await yieldFrame();
  const npcs = new NpcManager(scene, physics);
  const cats = new CatManager(scene, physics);
  const wildlife = new WildlifeManager(scene, physics);
  const combatFx = new CombatEffects(scene);
  const controller = new PlayerController(camera, canvas, physics, scene);
  const minimap = new MinimapRenderer(document.getElementById('minimap-canvas'));

  let inWorld = false;
  let playerProfile = getDefaultProfile();
  let playerAvatar = null;
  let currentInteractTarget = null;
  let nearbyCat = null;
  let nearbyBoardableDriver = null;
  const collisionCooldowns = new Map(); // remoteId -> timestamp ms
  const accountStats = { hitsDealt: 0, hitsTaken: 0, koCount: 0, ridesCount: 0 };

  const mp = new MultiplayerClient(scene, {
    onOnlineCount: (n) => hud.setOnlineCount(n),
    onRosterChange: () => hud.renderLanModal(),
    onSystemMessage: (msg) => hud.addSystemMessage(msg),
    onChatMessage: (msg) => hud.addChatMessage(msg),
    onHitReceived: (hit) => {
      const applied = controller.takeDamage(hit.damage, hit.knockback, hit.attackerName, hit.kind);
      if (applied) {
        if (hit.kind === 'vehicle') combatFx.playCrashSound(1.1);
        else combatFx.playPunchSound();
        combatFx.spawnImpactBurst(controller.position, hit.kind === 'vehicle' ? '#ff9f43' : '#ff5a5f', 12);
        combatFx.spawnDamagePopup(controller.position, `-${hit.damage}${hit.kind === 'vehicle' ? ' 💥' : ''}`, '#ff5a5f');
        hud.flashDamage();
      }
    },
    onRemoteHitVisual: (hit, victim) => {
      combatFx.spawnImpactBurst(victim.currentPos, hit.kind === 'vehicle' ? '#ff9f43' : '#ffd166', 10);
      combatFx.spawnDamagePopup(victim.currentPos, `-${hit.damage}`, '#ffd166');
    },
  });

  controller.onDamageTaken = ({ damage, hp, maxHp, attackerName, kind, ko }) => {
    accountStats.hitsTaken += 1;
    if (ko) accountStats.koCount += 1;
    hud.updateHp(hp, maxHp);
    hud.flashDamage();
    if (ko) {
      hud.showToast('💫 你被击倒了！', `遭到 ${attackerName || '碰撞'} 致命一击，3 秒后将在西区正门满血复活...`);
    } else {
      const label = kind === 'vehicle' ? '载具撞击' : kind === 'crash' ? '高速撞墙' : '普通攻击';
      hud.showToast(`💥 受到 ${attackerName || '意外'} ${label} (-${damage} HP)`, `当前生命值 ${Math.round(hp)} / ${maxHp}`);
    }
    scheduleCloudAccountSave();
  };
  controller.onRespawn = () => {
    hud.updateHp(controller.hp, controller.maxHp);
    hud.showToast('✨ 满血复活！', '已回到西区正门广场，继续畅游雁栖湖吧~');
  };
  controller.onVehicleWallCrash = (spd, pos) => {
    combatFx.playCrashSound(Math.min(1.4, spd / 18));
    combatFx.spawnImpactBurst(pos, '#ffbe3d', 12);
    if (spd > 26) {
      combatFx.spawnDamagePopup(pos, `💥 碰撞!`, '#ff9f43');
    }
  };

  const spawnPlayer = (profile, spawnLandmarkId = 'west-gate', keepPos = false) => {
    playerProfile = profile;
    if (playerAvatar) {
      scene.remove(playerAvatar);
    }
    playerAvatar = buildAvatar(profile, { showNameplate: true });
    scene.add(playerAvatar);
    controller.setAvatar(playerAvatar);
    if (inventory) {
      applyEquipmentToAvatar(playerAvatar, inventory.getEquipment());
      const eqStats = inventory.getComputedStats();
      controller.applyEquipmentStats(eqStats);
      setAvatarShieldVisual(playerAvatar, eqStats.shieldActive);
    }

    if (!keepPos) {
      const lm = CAMPUS_LANDMARKS.find((l) => l.id === spawnLandmarkId) || CAMPUS_LANDMARKS[0];
      controller.teleport(lm.spawn, lm.lookAt);
    } else {
      controller.droneMode = false;
      controller.firstPerson = false;
      playerAvatar.visible = true;
    }

    inWorld = true;
    controller.inputEnabled = true;
    hud.show();
    mp.connect(profile, [controller.position.x, controller.position.y, controller.position.z], controller.activeVehicleId);
    scheduleCloudAccountSave();
  };

  const creator = new CharacterCreatorUI(playerProfile, (profile, spawnId) => {
    const alreadyInWorld = Boolean(playerAvatar);
    spawnPlayer(profile, spawnId, false);
    if (!alreadyInWorld) {
      hud.addSystemMessage(`欢迎 ${profile.name}（${profile.institute}）来到中国科学院大学雁栖湖校区！`);
      hud.addSystemMessage('提示：按 T 打开果壳车库（单车/小电驴/摩托/超跑/劳斯莱斯），按 K 打开猫谱撸猫，按 M 传送全校地标！');
    } else {
      hud.addSystemMessage(`已更新人物形象：${profile.name}`);
    }
  });

  const hud = new HudUI({
    onTimeChange: (hours) => sky.setTimeOfDay(hours),
    onTeleport: (lm) => {
      controller.teleport(lm.spawn, lm.lookAt);
      hud.showToast(`已传送至 ${lm.name}`, lm.desc);
    },
    onOpenCreator: () => {
      controller.inputEnabled = false;
      hud.hide();
      creator.show(playerProfile);
    },
    onToggleBike: () => {
      const spec = controller.toggleBike();
      hud.showToast(
        spec ? `${spec.icon} 已驾驶：${spec.name}` : '🚶 已下车步行',
        spec ? 'WASD 驾驶 · Shift 氮气加速 · H 鸣笛 · T 打开车库换车！' : '已切换为校园漫步模式'
      );
    },
    onSelectVehicle: (vehicleId) => {
      const spec = controller.mountVehicle(vehicleId);
      hud.showToast(`${spec.icon} 已提车：${spec.name}`, `${spec.desc}（Shift 氮气加速 · H 鸣笛）`);
    },
    onDismountVehicle: () => {
      if (controller.activeVehicleId) {
        controller.dismountVehicle();
        hud.showToast('🚶 已下车步行', '随时可按 T 打开车库或按 B 快速上车');
      }
    },
    onHonkHorn: () => {
      if (controller.honkHorn() && controller.vehicleSpec) {
        mp.sendHorn(controller.vehicleSpec.hornType);
        hud.showToast(`🔊 ${controller.vehicleSpec.name} 鸣笛！`, '滴滴！请注意校园礼让行人~');
      }
    },
    getLanState: () => ({
      connected: mp.connected,
      transport: mp.transport,
      staticCloudMode: mp.staticCloudMode,
      latencyMs: mp.latencyMs,
      self: {
        name: playerProfile.name,
        institute: playerProfile.institute,
        vehicleId: controller.activeVehicleId,
        pos: [controller.position.x, controller.position.y, controller.position.z],
      },
      remotes: mp.getRemoteRoster(),
    }),
    onTeleportToPlayer: (playerId) => {
      const r = mp.getRemoteById(playerId);
      if (!r) return;
      const rx = r.currentPos.x;
      const ry = r.currentPos.y;
      const rz = r.currentPos.z;
      controller.teleport([rx + 3.2, ry, rz + 3.2], [rx, ry + 1.2, rz]);
      hud.showToast(`🌐 已传送至 ${r.profile?.name || '同学'} 身边`, '可以按 Enter 打字聊天或按 1 挥手打招呼！');
    },
    onToggleCamera: () => {
      const fp = controller.toggleFirstPerson();
      hud.showToast(fp ? '👁️ 第一人称漫游视角' : '🎥 第三人称跟随视角', '也可以滚动鼠标滚轮自由缩放视距');
    },
    onToggleDrone: () => {
      const drone = controller.toggleDrone();
      hud.showToast(
        drone ? '🛸 无人机航拍模式已开启' : '🚶 已返回地面人物视角',
        drone ? 'WASD 飞行 · Space 上升 · C 下降 · Shift 加速 · P 拍明信片' : '继续漫步雁栖湖校园'
      );
    },
    onTakePhoto: () => {
      renderer.render(scene, camera);
      const link = document.createElement('a');
      link.download = `UCAS_Yanqihu_${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      hud.showToast('📷 校园明信片已保存', '已将当前 3D 雁栖湖视角保存为高清 PNG 图片');
    },
    onEmote: (emote) => {
      controller.triggerEmote(emote);
      mp.sendEmote(emote);
    },
    onAttack: () => handleBasicAttack(),
    onTogglePassenger: () => handleTogglePassenger(),
    onBoardPlayerVehicle: (driverId) => {
      const drv = mp.getRemoteById(driverId);
      if (!drv || !drv.vehicleId) {
        hud.showToast('🚘 无法同乘', '对方当前未驾驶载具');
        return;
      }
      const seatIdx = mp.getFreeSeatIndexForDriver(driverId);
      const spec = controller.boardPassenger(driverId, drv.vehicleId, seatIdx);
      controller.syncWithDriver(drv.currentPos, drv.currentYaw, drv.vehicleId);
      hud.showToast(`🚘 已上车同乘：${drv.profile?.name || '同学'} 的 ${spec.name}`, '按 R 或 B 可随时下车！');
    },
    onSendChat: (text) => {
      mp.sendChat(text);
      if (playerAvatar) mp.showBubbleOnAvatar(playerAvatar, text);
    },
    onInteract: () => handleInteract(),
    getCatStats: () => cats.getCatStats(),
    onPetNearbyCat: (isTreat = false) => {
      if (nearbyCat) petSpecificCat(nearbyCat.id, isTreat);
    },
    onToggleNearbyCatFollow: () => {
      if (nearbyCat) {
        const nowFollow = cats.toggleFollow(nearbyCat.id);
        hud.setNearbyCat(nearbyCat);
        hud.showToast(
          nowFollow ? `🐾 ${nearbyCat.name} 开始跟着你啦！` : `🐱 ${nearbyCat.name} 留下来继续晒太阳`,
          nowFollow ? '它会陪你一起漫步雁栖湖校区、过国科大桥和穿果壳隧道！' : '随时可以回来再找它玩哦'
        );
      }
    },
    onToggleCatFollow: (catId) => {
      const cat = cats.getCatById(catId);
      if (!cat) return;
      const nowFollow = cats.toggleFollow(catId);
      hud.showToast(
        nowFollow ? `🐾 ${cat.name} 开始跟着你啦！` : `🐱 ${cat.name} 回到地盘休息`,
        nowFollow ? '它正在向你小跑过来！' : '随时可以从果壳猫谱再召唤它'
      );
    },
    onTeleportToCat: (catId) => {
      const cat = cats.getCatById(catId);
      if (!cat) return;
      const cx = cat.position.x;
      const cy = cat.position.y;
      const cz = cat.position.z;
      controller.teleport([cx, cy, cz + 2.6], [cx, cy + 0.4, cz]);
      hud.showToast(`🐱 已找到 ${cat.name}（${cat.breed}）`, `${cat.landmark} · 按 E 撸猫，按 G 喂小鱼干！`);
    },
  });

  const initCatStats = cats.getCatStats();
  hud.updateCatBadge(initCatStats.discoveredCount, initCatStats.totalCats);

  // ================= UCAS INVENTORY, EQUIPMENT & CUSTOM ITEM FORGE =================
  let inventory = null;
  let inventoryUI = null;

  const syncEquipmentVisualAndStats = () => {
    if (!inventory) return;
    const eq = inventory.getEquipment();
    const st = inventory.getComputedStats();
    if (playerAvatar) {
      applyEquipmentToAvatar(playerAvatar, eq);
      setAvatarShieldVisual(playerAvatar, st.shieldActive);
    }
    controller.applyEquipmentStats(st);
    hud.updateHp(controller.hp, controller.maxHp);
    inventoryUI?.renderHudBuffs();
    scheduleCloudAccountSave();
  };

  function useConsumableItem(itemId) {
    if (!inventory) return;
    const res = inventory.useConsumable(itemId);
    if (!res) return;
    const { item, effect, messages } = res;
    const descParts = [...messages];

    if (effect?.heal > 0) {
      const gained = controller.heal(effect.heal);
      hud.updateHp(controller.hp, controller.maxHp);
      combatFx.spawnDamagePopup(controller.position, `+${gained > 0 ? gained : effect.heal} HP`, '#4ade80');
      combatFx.spawnImpactBurst(controller.position, '#4ade80', 10);
      descParts.unshift(`💚 恢复 ${gained > 0 ? gained : effect.heal} 点生命`);
    }

    if (effect?.catTreat) {
      const nearCat = cats.getNearestCat(controller.position, 8.5);
      if (nearCat) {
        petSpecificCat(nearCat.id, true);
        descParts.push(`🐱 ${nearCat.name} 开心得直打呼噜！`);
      }
    }

    if (effect?.firework) {
      const skyPos = controller.position.clone().add(new THREE.Vector3(0, 5.2, 0));
      const fwColors = ['#f43f5e', '#fbbf24', '#38bdf8', '#a855f7', '#4ade80'];
      fwColors.forEach((col, i) => {
        const offset = new THREE.Vector3(
          Math.cos(i * 1.25) * 1.6,
          (i % 2) * 0.9,
          Math.sin(i * 1.25) * 1.6
        );
        combatFx.spawnImpactBurst(skyPos.clone().add(offset), col, 16);
      });
      combatFx.spawnDamagePopup(skyPos, '🎆 雁栖星夜!', '#fde047');
      descParts.push('🎆 头顶绽放雁栖湖绚丽烟花！');
    }

    syncEquipmentVisualAndStats();
    inventoryUI?.renderAll();
    hud.showToast(`${item.icon} 使用了「${item.name}」`, descParts.join(' · ') || '道具已生效！');
  }

  inventory = new InventoryManager(() => {
    inventoryUI?.renderQuickBar();
  });

  inventoryUI = new InventoryUI(inventory, {
    onEquipmentChange: () => {
      syncEquipmentVisualAndStats();
      hud.showToast('🛡️ 装备已更新', '3D 外观与属性加成已实时生效并同步至全服！');
    },
    onUseItem: (itemId) => useConsumableItem(itemId),
    onRestock: (scope) => {
      hud.showToast(
        scope === 'all' ? '👑 超级管理员全量补给完成！' : '🛡️ 管理员消耗品补给完成！',
        scope === 'all' ? '全部武器、皮肤、头饰、背饰与消耗品均已就绪！' : '全部校园消耗品道具已补满！'
      );
      scheduleCloudAccountSave();
    },
    onPublishGlobalItem: async (item) => {
      if (!accountClient?.isAdmin()) return null;
      return accountClient.publishGlobalItem(item);
    },
    onDeleteGlobalItem: async (itemId) => {
      if (!accountClient?.isSuperAdmin()) return null;
      return accountClient.deleteGlobalItem(itemId);
    },
    onCustomItemCreated: (created) => {
      hud.showToast(`🛠️ 铸造成功：${created.icon} ${created.name}`, created.slot ? '已自动装备到你的角色身上！' : '已放入背包，可随时快捷使用！');
    },
  });

  document.getElementById('btn-inv-dock')?.addEventListener('click', () => inventoryUI.toggle());

  // ================= UCAS ACCOUNT MANAGEMENT & CLOUD SAVE SYNC =================
  const getCurrentAccountSnapshot = () => {
    const activeProf = creator.visible ? { ...creator.profile } : { ...playerProfile };
    return {
      avatarProfile: activeProf,
      saveData: {
        stamps: hud.exportStamps(),
        cats: cats.exportState(),
        favoriteVehicle: controller.activeVehicleId || null,
        stats: { ...accountStats },
        inventory: inventory.exportState(),
      },
    };
  };

  const applyAccountUser = (user, announce = false) => {
    if (!user) return;
    if (user.saveData?.stamps) hud.importStamps(user.saveData.stamps);
    if (user.saveData?.cats) {
      cats.importState(user.saveData.cats);
      const st = cats.getCatStats();
      hud.updateCatBadge(st.discoveredCount, st.totalCats);
    }
    if (user.saveData?.inventory) {
      inventory.importState(user.saveData.inventory);
      inventoryUI?.renderAll();
      syncEquipmentVisualAndStats();
    }
    if (user.saveData?.stats) {
      accountStats.hitsDealt = Math.max(accountStats.hitsDealt, Number(user.saveData.stats.hitsDealt || 0));
      accountStats.hitsTaken = Math.max(accountStats.hitsTaken, Number(user.saveData.stats.hitsTaken || 0));
      accountStats.koCount = Math.max(accountStats.koCount, Number(user.saveData.stats.koCount || 0));
      accountStats.ridesCount = Math.max(accountStats.ridesCount, Number(user.saveData.stats.ridesCount || 0));
    }

    const mergedProfile = {
      ...(user.avatarProfile || playerProfile),
      name: user.displayName || user.avatarProfile?.name || playerProfile.name,
      institute: user.institute || user.avatarProfile?.institute || playerProfile.institute,
    };
    playerProfile = mergedProfile;
    saveProfile(mergedProfile);

    if (creator.visible) {
      creator.show(mergedProfile);
    } else if (inWorld) {
      spawnPlayer(mergedProfile, undefined, true);
      if (announce) {
        hud.showToast(`🔐 已登录果壳账号：${user.displayName}`, `@${user.username} · 云端形象与打卡/猫谱进度已同步！`);
      }
    }
  };

  let accountClient = null;
  let accountUI = null;

  function scheduleCloudAccountSave() {
    if (accountClient && accountClient.isLoggedIn()) {
      accountClient.scheduleSave(getCurrentAccountSnapshot, 2200);
    }
  }

  accountClient = new AccountClient({
    onAuthChange: () => {
      accountUI?.renderStatusBars();
      inventoryUI?.setRole(accountClient.getRole());
    },
  });

  accountUI = new AccountUI(accountClient, {
    getCurrentSnapshot: getCurrentAccountSnapshot,
    onLoginSuccess: (user) => {
      inventoryUI?.setRole(user?.role || 'student');
      applyAccountUser(user, true);
    },
    onProfileUpdated: (user) => applyAccountUser(user, false),
    onSelfItemGranted: (itemId, qty) => {
      inventory.addItem(itemId, qty);
      inventoryUI?.renderAll();
    },
    onLogout: () => {
      inventoryUI?.setRole('guest');
      if (inWorld) {
        hud.showToast('👋 已退出登录', '当前以游客身份继续畅游雁栖湖');
      }
    },
  });

  window.addEventListener('beforeunload', () => {
    if (accountClient.isLoggedIn()) {
      const snap = getCurrentAccountSnapshot();
      fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accountClient.token}` },
        body: JSON.stringify({ action: 'saveProgress', avatarProfile: snap.avatarProfile, ...snap.saveData }),
        keepalive: true,
      }).catch(() => {});
    }
  });

  function petSpecificCat(catId, isTreat = false) {
    const cat = cats.getCatById(catId);
    if (!cat) return;
    // Face the cat affectionately & play crouching petting animation!
    const dx = cat.position.x - controller.position.x;
    const dz = cat.position.z - controller.position.z;
    controller.facingYaw = Math.atan2(dx, dz);
    controller.triggerEmote('pet');
    mp.sendEmote('pet');

    const res = cats.petCat(catId, controller.position, isTreat);
    if (!res) return;
    const stats = cats.getCatStats();
    hud.updateCatBadge(stats.discoveredCount, stats.totalCats);
    hud.setNearbyCat(cat);
    hud.showToast(
      isTreat ? `🐟 投喂了 ${cat.name} 小鱼干！` : `🐾 正在撸 ${cat.name}（${cat.breed}）`,
      `${res.line} · 好感度 ${'♥'.repeat(cat.affection)}${'♡'.repeat(5 - cat.affection)}`
    );
    scheduleCloudAccountSave();
  }

  function handleBasicAttack() {
    if (controller.activeVehicleId || controller.ridingDriverId) {
      hud.showToast('👊 请先下车再发动普攻', '按 B 下车步行即可出拳，或在车上按 H 鸣笛 / 加速碰撞！');
      return;
    }
    if (!controller.performAttack()) return;
    combatFx.playPunchSound();

    const cStats = inventory.getComputedStats();
    const fwdX = Math.sin(controller.facingYaw);
    const fwdZ = Math.cos(controller.facingYaw);
    const hitPoint = new THREE.Vector3(
      controller.position.x + fwdX * 1.45,
      controller.position.y,
      controller.position.z + fwdZ * 1.45
    );
    combatFx.spawnImpactBurst(hitPoint, cStats.weaponColor || '#ffe082', 8);

    // 1. Check PvP hits against all online remote players within weapon range!
    let hitAny = false;
    for (const r of mp.remotes.values()) {
      if (r.ridingDriverId && r.ridingDriverId === mp.myId) continue;
      const dx = r.currentPos.x - controller.position.x;
      const dz = r.currentPos.z - controller.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= cStats.attackRange) {
        const nx = dist > 0.01 ? dx / dist : fwdX;
        const nz = dist > 0.01 ? dz / dist : fwdZ;
        const dmg = cStats.attackDamage;
        const kb = cStats.knockbackMul;
        mp.sendHit(r.id, dmg, [nx * 8.5 * kb, 4.2 * Math.min(1.5, kb), nz * 8.5 * kb], 'punch');
        combatFx.spawnImpactBurst(r.currentPos, cStats.weaponColor || '#ff6b6b', 14);
        combatFx.spawnDamagePopup(r.currentPos, `-${dmg}`, cStats.weaponColor || '#ff6b6b');
        hud.showToast(`⚔️ 命中 ${r.profile?.name || '同学'}！`, `造成 ${dmg} 点攻击伤害并击退对方！`);
        accountStats.hitsDealt += 1;
        scheduleCloudAccountSave();
        hitAny = true;
      }
    }

    // 2. Playful local feedback against nearby NPCs or wild boars!
    if (!hitAny) {
      const nearNpc = npcs.getNearestNpc(controller.position, Math.max(3.0, cStats.attackRange));
      if (nearNpc) {
        combatFx.spawnImpactBurst(nearNpc.avatar.position, cStats.weaponColor || '#ffd166', 10);
        combatFx.spawnDamagePopup(nearNpc.avatar.position, `-${cStats.attackDamage}`, cStats.weaponColor || '#ffd166');
        mp.showBubbleOnAvatar(nearNpc.avatar, '哎呀！同学手下留情呀~');
      } else {
        const nearWild = wildlife.getNearestWildlife(controller.position, 3.6);
        if (nearWild) {
          combatFx.spawnImpactBurst(nearWild.position, '#ffd166', 8);
          combatFx.spawnDamagePopup(nearWild.position, '惊走!', '#ffd166');
          wildlife.observeAnimal(nearWild);
        }
      }
    }
  }

  function handleTogglePassenger() {
    if (controller.ridingDriverId) {
      controller.leavePassenger();
      hud.showToast('🚶 已下车', '已安全离开同车载具');
      return;
    }
    if (!nearbyBoardableDriver) return;
    const drv = nearbyBoardableDriver;
    const seatIdx = mp.getFreeSeatIndexForDriver(drv.id);
    const spec = controller.boardPassenger(drv.id, drv.vehicleId, seatIdx);
    controller.syncWithDriver(drv.currentPos, drv.currentYaw, drv.vehicleId);
    accountStats.ridesCount += 1;
    scheduleCloudAccountSave();
    hud.showToast(`🚘 已上车同乘：${drv.profile?.name || '同学'} 的 ${spec.name}`, '按 R 或 B 可随时下车！');
  }

  function handleInteract() {
    if (hud.isNpcDialogOpen()) {
      hud.hideNpcDialog();
      return;
    }
    if (nearbyCat) {
      petSpecificCat(nearbyCat.id, false);
      return;
    }
    if (!currentInteractTarget) return;
    if (currentInteractTarget.type === 'npc') {
      const { def } = currentInteractTarget.npc;
      hud.showNpcDialog(def.profile.name, def.profile.institute, def.dialog);
    } else if (currentInteractTarget.type === 'wildlife') {
      const info = wildlife.observeAnimal(currentInteractTarget.animal);
      if (info) hud.showToast(info.title, info.desc);
    } else if (currentInteractTarget.type === 'landmark') {
      const wasNew = !hud.collectedStamps.has(currentInteractTarget.landmark.id);
      hud.collectStamp(currentInteractTarget.landmark);
      if (wasNew) {
        inventory.addItem('item_coffee', 1);
        inventory.addItem('item_firework', 1);
        inventoryUI.renderQuickBar();
        hud.addSystemMessage(`🎁 首次打卡「${currentInteractTarget.landmark.name}」奖励：☕ 冰美式 ×1、🎆 雁栖礼花 ×1 已放入背包！`);
      }
      controller.triggerEmote('cheer');
      mp.sendEmote('cheer');
      scheduleCloudAccountSave();
    }
  }

  // Click directly on any campus cat in the 3D scene to pet it!
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!inWorld || creator.visible || hud.isModalOpen() || accountUI.isOpen() || inventoryUI.isOpen()) return;
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 7) return; // Ignore camera drag
    pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(cats.getHitboxes(), false);
    if (hits.length > 0) {
      const catId = hits[0].object.userData.catId;
      const cat = cats.getCatById(catId);
      if (cat && cat.position.distanceTo(controller.position) < 9.0) {
        petSpecificCat(catId, false);
      } else if (cat) {
        hud.showToast(`🐱 发现 ${cat.name}！`, `走近一点或按 K 从猫谱传送过去就能撸它啦~`);
      }
    }
  });

  // Global keyboard shortcuts inside the world
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (accountUI.isOpen()) {
        accountUI.close();
        return;
      }
      if (inventoryUI.isOpen()) {
        inventoryUI.close();
        return;
      }
    }
    if (!inWorld || creator.visible || accountUI.isOpen()) return;
    const inInput =
      document.activeElement?.tagName === 'INPUT' ||
      document.activeElement?.tagName === 'TEXTAREA' ||
      document.activeElement?.tagName === 'SELECT';

    if (e.code === 'KeyI' && !inInput) {
      inventoryUI.toggle();
      return;
    }
    if (inventoryUI.isOpen()) return;

    if (e.code === 'Enter' && !inInput) {
      e.preventDefault();
      document.getElementById('chat-input').focus();
      return;
    }
    if (e.code === 'Escape') {
      if (inInput) document.activeElement.blur();
      hud.closeModals();
      hud.hideNpcDialog();
      return;
    }
    if (inInput) return;

    if (e.code === 'KeyM') {
      hud.toggleMapModal();
    } else if (e.code === 'KeyB') {
      hud.handlers.onToggleBike();
    } else if (e.code === 'KeyV') {
      hud.handlers.onToggleCamera();
    } else if (e.code === 'KeyF') {
      hud.handlers.onToggleDrone();
    } else if (e.code === 'KeyP') {
      hud.handlers.onTakePhoto();
    } else if (e.code === 'KeyE') {
      handleInteract();
    } else if (e.code === 'KeyG') {
      if (nearbyCat) petSpecificCat(nearbyCat.id, true);
    } else if (e.code === 'KeyK') {
      hud.toggleCatModal();
    } else if (e.code === 'KeyT') {
      hud.toggleGarageModal();
    } else if (e.code === 'KeyL') {
      hud.toggleLanModal();
    } else if (e.code === 'KeyU') {
      if (accountUI.isOpen()) accountUI.close();
      else accountUI.open();
    } else if (e.code === 'KeyJ') {
      handleBasicAttack();
    } else if (e.code === 'KeyR') {
      handleTogglePassenger();
    } else if (e.code === 'KeyH') {
      hud.handlers.onHonkHorn();
    } else if (e.code === 'Digit1') {
      hud.handlers.onEmote('wave');
    } else if (e.code === 'Digit2') {
      hud.handlers.onEmote('cheer');
    } else if (e.code === 'Digit3') {
      hud.handlers.onEmote('sit');
    } else if (e.code === 'Digit4') {
      hud.handlers.onEmote('dance');
    } else if (['Digit5', 'Digit6', 'Digit7', 'Digit8'].includes(e.code)) {
      const idx = Number(e.code.slice(5)) - 5;
      const quick = inventory.getQuickConsumables(4);
      if (quick[idx]) useConsumableItem(quick[idx].item.id);
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Finish loading -> fetch global custom items + restore account session (if any) & open Character Creator Studio!
  setProgress(100, `雁栖湖校区构建完成（共 ${trees.count} 棵植被与 ${CAMPUS_LANDMARKS.length} 处地标）`);
  const [globalItems, restoredUser] = await Promise.all([
    accountClient.fetchGlobalItems(),
    accountClient.restoreSession(),
  ]);
  if (globalItems.length > 0) {
    inventory.syncGlobalItems(globalItems, false);
    inventoryUI.renderAll();
  }
  if (restoredUser) {
    applyAccountUser(restoredUser, false);
  }
  inventoryUI.setRole(accountClient.getRole());
  accountUI.renderStatusBars();
  await new Promise((r) => setTimeout(r, 280));
  const loadingEl = document.getElementById('loading-screen');
  loadingEl.classList.add('fade-out');
  setTimeout(() => loadingEl.classList.add('hidden'), 650);
  creator.show(playerProfile);

  // ================= MAIN ANIMATION LOOP =================
  const clock = new THREE.Clock();
  let lastClockDraw = 0;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;

    // 1. Animate waving national flag at West Gate Flagpole Plaza!
    if (buildings.animatedProps.flag) {
      const posAttr = buildings.animatedProps.flag.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        const wave = Math.sin(vx * 2.2 - elapsed * 4.2 + vy * 0.6) * (vx * 0.11);
        posAttr.setZ(i, wave);
      }
      posAttr.needsUpdate = true;
      buildings.animatedProps.flag.geometry.computeVertexNormals();
    }

    // 2. Update real-time ticking Clock Tower dial every second & animate Jingjia Road traffic + Yanqi Lake swans!
    if (elapsed - lastClockDraw >= 1.0) {
      lastClockDraw = elapsed;
      mats.liveClock.update();
    }
    if (env.update) env.update(dt, elapsed);

    if (creator.visible) {
      // Gentle cinematic aerial orbit over true-scale UCAS Yanqihu Campus behind the Character Creator!
      const orbitAng = elapsed * 0.06 + 0.55;
      camera.position.set(
        -20 + Math.cos(orbitAng) * 280,
        95 + Math.sin(elapsed * 0.15) * 10,
        20 + Math.sin(orbitAng) * 280
      );
      camera.lookAt(-20, 8, 20);
      sky.update(dt, new THREE.Vector3(-20, 0, 20));
      creator.update();
    } else if (inWorld) {
      // Sync passenger transform with live driver BEFORE controller.update!
      if (controller.ridingDriverId) {
        const drv = mp.getRemoteById(controller.ridingDriverId);
        if (!drv || !drv.vehicleId) {
          controller.leavePassenger();
          hud.showToast('🚶 司机已下车或离开', '你已安全返回地面步行');
        } else {
          controller.syncWithDriver(drv.currentPos, drv.currentYaw, drv.vehicleId);
        }
      }

      // Disable character WASD while Account/Inventory or any HUD Modal is open
      controller.inputEnabled = !accountUI.isOpen() && !inventoryUI.isOpen() && !hud.isModalOpen();

      // Tick active item buffs (speed / damage / shield) & update HUD buff pills
      const buffExpired = inventory.updateBuffs(dt);
      if (buffExpired) {
        syncEquipmentVisualAndStats();
      }
      if (Math.floor(elapsed * 2) !== Math.floor((elapsed - dt) * 2)) {
        inventoryUI.renderHudBuffs();
      }

      controller.update(dt, elapsed);
      npcs.update(dt, elapsed, controller.position);
      cats.update(dt, elapsed, controller.position);
      wildlife.update(dt, elapsed, controller.position);
      combatFx.update(dt);
      mp.update(dt, elapsed, {
        pos: controller.position,
        yaw: controller.facingYaw,
        vehicleId: controller.activeVehicleId,
      });

      // Live Vehicle-to-Player & Vehicle-to-Vehicle Collision Physics!
      if (controller.activeVehicleId && controller.vehicleSpec && Math.abs(controller.vehicleSpeed) > 4.2) {
        const nowMs = performance.now();
        const myR = controller.vehicleSpec.radius || 1.2;
        const absSpd = Math.abs(controller.vehicleSpeed);
        for (const r of mp.remotes.values()) {
          if (r.ridingDriverId === mp.myId) continue; // Never collide with our own passengers!
          const prevCd = collisionCooldowns.get(r.id) || 0;
          if (nowMs - prevCd < 1100) continue;

          const otherR = r.vehicleId ? (getVehicleSpec(r.vehicleId).radius || 1.2) : 0.65;
          const dx = r.currentPos.x - controller.position.x;
          const dz = r.currentPos.z - controller.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < myR + otherR + 0.35) {
            collisionCooldowns.set(r.id, nowMs);
            const nx = dist > 0.05 ? dx / dist : Math.sin(controller.facingYaw);
            const nz = dist > 0.05 ? dz / dist : Math.cos(controller.facingYaw);

            if (r.vehicleId) {
              // Vehicle-to-Vehicle Supercar Bumper Crash!
              const dmg = Math.min(28, Math.max(8, Math.round(absSpd * 0.65)));
              mp.sendHit(r.id, dmg, [nx * 11, 2.5, nz * 11], 'vehicle');
              controller.vehicleSpeed = -controller.vehicleSpeed * 0.35;
              controller.knockbackVel.set(-nx * 5.5, 0, -nz * 5.5);
              controller.cameraShake = 0.5;
              combatFx.playCrashSound(1.25);
              combatFx.spawnImpactBurst(r.currentPos, '#ffbe3d', 16);
              combatFx.spawnDamagePopup(r.currentPos, `-${dmg} 💥`, '#ff9f43');
              hud.showToast(`💥 与 ${r.profile?.name || '同学'} 发生载具碰撞！`, `双方弹开，对方承受 ${dmg} 点撞击伤害`);
            } else {
              // Vehicle Hitting On-Foot Player!
              const dmg = Math.min(42, Math.max(14, Math.round(absSpd * 1.15)));
              mp.sendHit(r.id, dmg, [nx * 14, 7.6, nz * 14], 'vehicle');
              controller.vehicleSpeed *= 0.72;
              controller.cameraShake = 0.32;
              combatFx.playCrashSound(1.1);
              combatFx.spawnImpactBurst(r.currentPos, '#ff5a5f', 14);
              combatFx.spawnDamagePopup(r.currentPos, `-${dmg} 💥`, '#ff5a5f');
              hud.showToast(`🚗 撞飞了 ${r.profile?.name || '同学'}！`, `造成 ${dmg} 点载具碰撞伤害（校园行车请注意安全~）`);
            }
          }
        }
      }

      const focusPos = controller.droneMode ? controller.dronePos : controller.position;
      sky.update(dt, focusPos);

      mp.sendMove(
        controller.position,
        controller.facingYaw,
        controller.currentAnim,
        controller.onBike,
        controller.activeVehicleId,
        controller.vehicleSpeed,
        controller.vehicleSteer,
        controller.hp,
        controller.ridingDriverId,
        controller.ridingSeatIndex,
        controller.maxHp,
        inventory.getEquipment()
      );
      hud.updateHp(controller.hp, controller.maxHp);

      // Update Co-Riding Passenger Prompt!
      if (controller.ridingDriverId && controller.ridingSpec) {
        const drv = mp.getRemoteById(controller.ridingDriverId);
        hud.setPassengerPrompt(`🚘 正在同乘 ${drv?.profile?.name || '同学'} 的 ${controller.ridingSpec.name}（按 R 下车）`, true);
        nearbyBoardableDriver = null;
      } else if (!controller.activeVehicleId && !controller.droneMode) {
        nearbyBoardableDriver = mp.getNearestBoardableDriver(controller.position, 6.2);
        if (nearbyBoardableDriver) {
          const vSpec = getVehicleSpec(nearbyBoardableDriver.vehicleId);
          hud.setPassengerPrompt(`🚘 乘坐 ${nearbyBoardableDriver.profile?.name || '同学'} 的 ${vSpec.name}`, false);
        } else {
          hud.setPassengerPrompt(null);
        }
      } else {
        nearbyBoardableDriver = null;
        hud.setPassengerPrompt(null);
      }

      // Update nearest landmark zone + interaction prompt
      let nearestLm = null;
      let bestDist = Infinity;
      for (const lm of CAMPUS_LANDMARKS) {
        const d = Math.hypot(controller.position.x - lm.pos[0], controller.position.z - lm.pos[2]);
        if (d < lm.radius && d < bestDist) {
          bestDist = d;
          nearestLm = lm;
        }
      }
      hud.updateCurrentZone(nearestLm);

      nearbyCat = cats.getNearestCat(controller.position, 4.4);
      hud.setNearbyCat(nearbyCat);

      const nearNpc = npcs.getNearestNpc(controller.position, 5.0);
      const nearWild = wildlife.getNearestWildlife(controller.position, 9.0);
      if (nearbyCat) {
        currentInteractTarget = null;
        hud.setInteractPrompt(null);
      } else if (nearNpc) {
        currentInteractTarget = { type: 'npc', npc: nearNpc };
        hud.setInteractPrompt(`与 ${nearNpc.def.profile.name} 交谈`);
      } else if (nearWild) {
        currentInteractTarget = { type: 'wildlife', animal: nearWild };
        const icon = nearWild.type === 'boar' ? '🐗' : nearWild.type === 'crow' ? '🐦‍⬛' : '🐍';
        hud.setInteractPrompt(`${icon} 生态观察：${nearWild.name}`);
      } else if (nearestLm && nearestLm.checkin) {
        currentInteractTarget = { type: 'landmark', landmark: nearestLm };
        const done = hud.collectedStamps.has(nearestLm.id);
        hud.setInteractPrompt(done ? `重新打卡：${nearestLm.name}` : `打卡集章：${nearestLm.name}`);
      } else {
        currentInteractTarget = null;
        hud.setInteractPrompt(null);
      }

      hud.updateStatus(controller.position, {
        onBike: controller.onBike,
        vehicleSpec: controller.vehicleSpec,
        vehicleSpeed: controller.vehicleSpeed,
        droneMode: controller.droneMode,
        firstPerson: controller.firstPerson,
      });

      minimap.render(
        controller.droneMode ? controller.dronePos : controller.position,
        controller.droneMode ? controller.camYaw : controller.facingYaw,
        mp.getRemotePositions(),
        npcs.npcs,
        cats.cats,
        wildlife.getAllForMinimap()
      );
    }

    renderer.render(scene, camera);
  }

  animate();
}

bootstrap();
