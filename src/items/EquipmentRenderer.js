import * as THREE from 'three';
import { getItemById } from './ItemRegistry.js';

function clearGroup(group) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse?.((node) => {
      if (node.geometry) node.geometry.dispose?.();
      if (node.material) {
        if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose?.());
        else node.material.dispose?.();
      }
    });
  }
}

function buildWeaponMesh(visual = {}) {
  const g = new THREE.Group();
  const type = visual.modelType || 'sword';
  const mainCol = visual.color || '#38bdf8';
  const glowCol = visual.glowColor || '#fbbf24';
  const sc = Number(visual.scale || 1.0);

  const metalMat = new THREE.MeshStandardMaterial({ color: '#273244', roughness: 0.3, metalness: 0.85 });
  const mainMat = new THREE.MeshStandardMaterial({
    color: mainCol,
    roughness: 0.28,
    metalness: 0.55,
    emissive: glowCol,
    emissiveIntensity: type === 'sword' || type === 'staff' ? 0.65 : 0.18,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowCol,
    emissive: glowCol,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.3,
  });

  if (type === 'book') {
    // 《高等量子力学》精装砖头书
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.085), mainMat);
    cover.position.set(0, 0.02, 0.14);
    cover.rotation.x = Math.PI / 2 - 0.25;
    cover.castShadow = true;
    g.add(cover);
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.33, 0.068),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 })
    );
    pages.position.set(0.008, 0.02, 0.14);
    pages.rotation.copy(cover.rotation);
    g.add(pages);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.092), glowMat);
    emblem.position.set(0, 0.04, 0.14);
    emblem.rotation.copy(cover.rotation);
    g.add(emblem);
  } else if (type === 'racket') {
    // 东区网球拍
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.32, 8), metalMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0, 0.16);
    g.add(handle);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 22), mainMat);
    hoop.position.set(0, 0, 0.48);
    hoop.scale.set(0.86, 1.12, 1.0);
    hoop.rotation.x = Math.PI / 2;
    g.add(hoop);
    const net = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.008, 16),
      new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0.42, wireframe: true })
    );
    net.position.set(0, 0, 0.48);
    g.add(net);
  } else if (type === 'halberd') {
    // 雁栖星穹长戟
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 1.65, 10), metalMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, 0.56);
    g.add(shaft);
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.38, 6), glowMat);
    spear.rotation.x = Math.PI / 2;
    spear.position.set(0, 0, 1.52);
    g.add(spear);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 8, 16, Math.PI * 1.15), mainMat);
    crescent.position.set(0.09, 0, 1.24);
    crescent.rotation.set(Math.PI / 2, 0, -Math.PI * 0.55);
    g.add(crescent);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 10), glowMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0, 1.32);
    g.add(collar);
  } else if (type === 'hammer') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.85, 8), metalMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, 0.38);
    g.add(shaft);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.22), mainMat);
    head.position.set(0, 0, 0.82);
    g.add(head);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.24), glowMat);
    band.position.set(0, 0, 0.82);
    g.add(band);
  } else if (type === 'staff') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.45, 10), metalMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, 0.52);
    g.add(shaft);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 1), glowMat);
    orb.position.set(0, 0, 1.32);
    orb.userData.spinAnim = true;
    g.add(orb);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 20), mainMat);
    ring.position.set(0, 0, 1.32);
    ring.userData.spinAnim = true;
    g.add(ring);
  } else {
    // 'sword' — 中科院光子激光剑 / 自定义光剑
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.24, 10), metalMat);
    hilt.rotation.x = Math.PI / 2;
    hilt.position.set(0, 0, 0.06);
    g.add(hilt);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.05), glowMat);
    guard.position.set(0, 0, 0.2);
    g.add(guard);
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.98, 12), mainMat);
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0, 0, 0.72);
    g.add(blade);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.015, 0.96, 8),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0, 0.72);
    g.add(core);
  }

  g.scale.setScalar(sc);
  return g;
}

function buildHeadgearMesh(visual = {}) {
  const g = new THREE.Group();
  const type = visual.modelType || 'halo';
  const mainCol = visual.color || '#fbbf24';
  const glowCol = visual.glowColor || '#fef08a';

  if (type === 'cat_ears') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.165, 0.018, 8, 22, Math.PI),
      new THREE.MeshStandardMaterial({ color: mainCol, roughness: 0.45 })
    );
    band.position.set(0, 0.18, 0.01);
    g.add(band);
    const earMat = new THREE.MeshStandardMaterial({ color: mainCol, roughness: 0.55 });
    const innerMat = new THREE.MeshStandardMaterial({ color: glowCol, roughness: 0.5 });
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 4), earMat);
      ear.position.set(sx * 0.12, 0.34, 0.01);
      ear.rotation.z = -sx * 0.28;
      ear.rotation.y = Math.PI / 4;
      g.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 4), innerMat);
      inner.position.set(sx * 0.12, 0.33, 0.035);
      inner.rotation.z = -sx * 0.28;
      inner.rotation.y = Math.PI / 4;
      g.add(inner);
    }
  } else if (type === 'visor') {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.095, 0.12),
      new THREE.MeshStandardMaterial({
        color: mainCol,
        emissive: glowCol,
        emissiveIntensity: 0.75,
        roughness: 0.15,
        metalness: 0.7,
        transparent: true,
        opacity: 0.86,
      })
    );
    visor.position.set(0, 0.165, 0.135);
    g.add(visor);
    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.168, 0.168, 0.04, 18, 1, true),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 })
    );
    strap.position.set(0, 0.165, 0);
    g.add(strap);
  } else if (type === 'crown') {
    const crownMat = new THREE.MeshStandardMaterial({
      color: mainCol,
      emissive: glowCol,
      emissiveIntensity: 0.35,
      metalness: 0.8,
      roughness: 0.25,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.07, 12), crownMat);
    base.position.set(0, 0.34, 0);
    g.add(base);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 4), crownMat);
      spike.position.set(Math.cos(a) * 0.13, 0.41, Math.sin(a) * 0.13);
      g.add(spike);
    }
  } else {
    // 'halo' — 格物明德悬浮旋转光环
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.024, 10, 32),
      new THREE.MeshStandardMaterial({
        color: mainCol,
        emissive: glowCol,
        emissiveIntensity: 0.95,
        roughness: 0.2,
        metalness: 0.6,
      })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.46, 0);
    halo.userData.floatAnim = true;
    g.add(halo);
  }
  return g;
}

function buildBackMesh(visual = {}) {
  const g = new THREE.Group();
  const type = visual.modelType || 'wings';
  const mainCol = visual.color || '#38bdf8';
  const glowCol = visual.glowColor || '#fde047';

  if (type === 'jetpack') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: mainCol, metalness: 0.65, roughness: 0.3 });
    const flameMat = new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0.85 });
    for (const sx of [-0.1, 0.1]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.42, 12), bodyMat);
      tank.position.set(sx, 0, -0.04);
      tank.castShadow = true;
      g.add(tank);
      const nozzle = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.12, 10),
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8, roughness: 0.3 })
      );
      nozzle.position.set(sx, -0.24, -0.04);
      g.add(nozzle);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.24, 8), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(sx, -0.38, -0.04);
      flame.userData.pulseAnim = true;
      g.add(flame);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), bodyMat);
    bridge.position.set(0, 0.06, -0.03);
    g.add(bridge);
  } else if (type === 'cape') {
    const capeMat = new THREE.MeshStandardMaterial({
      color: mainCol,
      roughness: 0.62,
      side: THREE.DoubleSide,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: glowCol,
      emissive: glowCol,
      emissiveIntensity: 0.35,
      metalness: 0.6,
      roughness: 0.3,
    });
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 0.18, 0.02);
    capePivot.userData.capeAnim = true;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.84, 0.025), capeMat);
    cloth.position.set(0, -0.42, -0.05);
    cloth.rotation.x = 0.18;
    cloth.castShadow = true;
    capePivot.add(cloth);
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.032), trimMat);
    border.position.set(0, -0.82, -0.12);
    border.rotation.x = 0.18;
    capePivot.add(border);
    g.add(capePivot);
  } else {
    // 'wings' — 星辰光翼
    const wingMat = new THREE.MeshStandardMaterial({
      color: mainCol,
      emissive: mainCol,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.78,
      roughness: 0.2,
      side: THREE.DoubleSide,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: glowCol,
      emissive: glowCol,
      emissiveIntensity: 0.75,
      metalness: 0.5,
      roughness: 0.25,
    });

    for (const sx of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(sx * 0.06, 0.08, -0.02);
      wingPivot.userData.wingSide = sx;

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.022), wingMat);
      upper.position.set(sx * 0.36, 0.16, -0.06);
      upper.rotation.z = sx * 0.36;
      upper.rotation.y = -sx * 0.34;
      wingPivot.add(upper);

      const mid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.02), wingMat);
      mid.position.set(sx * 0.3, -0.02, -0.07);
      mid.rotation.z = sx * 0.12;
      mid.rotation.y = -sx * 0.36;
      wingPivot.add(mid);

      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.018), trimMat);
      lower.position.set(sx * 0.22, -0.18, -0.06);
      lower.rotation.z = -sx * 0.14;
      lower.rotation.y = -sx * 0.32;
      wingPivot.add(lower);

      g.add(wingPivot);
    }
  }
  return g;
}

/**
 * Apply complete equipment loadout ({ weapon, skin, headgear, back }) onto ANY 3D avatar (local or remote!).
 */
export function applyEquipmentToAvatar(avatar, equipment = {}) {
  const u = avatar?.userData;
  if (!u) return;

  const eq = equipment || {};
  const sig = JSON.stringify({
    w: eq.weapon || null,
    s: eq.skin || null,
    h: eq.headgear || null,
    b: eq.back || null,
  });
  if (u.appliedEquipSig === sig) return;
  u.appliedEquipSig = sig;
  u.equipment = { ...eq };

  // 1. Weapon on Right Hand
  if (u.weaponMount) {
    clearGroup(u.weaponMount);
    const wItem = getItemById(eq.weapon);
    if (wItem && wItem.visual) {
      u.weaponMount.add(buildWeaponMesh(wItem.visual));
    }
  }

  // 2. Headgear on Head
  if (u.headgearMount) {
    clearGroup(u.headgearMount);
    const hItem = getItemById(eq.headgear);
    if (hItem && hItem.visual) {
      u.headgearMount.add(buildHeadgearMesh(hItem.visual));
    }
  }

  // 3. Back accessory on Torso
  if (u.backMount) {
    clearGroup(u.backMount);
    const bItem = getItemById(eq.back);
    if (bItem && bItem.visual) {
      u.backMount.add(buildBackMesh(bItem.visual));
    }
  }

  // 4. Skin / Outfit color & emissive override (gracefully restores original profile colors when unequipped!)
  if (u.materials && u.baseColors) {
    const sItem = getItemById(eq.skin);
    const { topMat, innerShirtMat, bottomMat, accentMat, shoeMat } = u.materials;
    const base = u.baseColors;

    if (sItem && sItem.visual) {
      const v = sItem.visual;
      topMat.color.set(v.topColor || base.topColor);
      innerShirtMat.color.set(v.innerColor || base.innerColor);
      bottomMat.color.set(v.bottomColor || base.bottomColor);
      accentMat.color.set(v.accentColor || base.accentColor);
      shoeMat.color.set(v.shoeColor || base.shoeColor);
      if (v.emissive) {
        topMat.emissive.set(v.emissive);
        topMat.emissiveIntensity = Number(v.emissiveIntensity ?? 0.25);
        accentMat.emissive.set(v.accentColor || v.emissive);
        accentMat.emissiveIntensity = Number(v.emissiveIntensity ?? 0.4);
      } else {
        topMat.emissive.set('#000000');
        topMat.emissiveIntensity = 0;
        accentMat.emissive.set('#000000');
        accentMat.emissiveIntensity = 0;
      }
    } else {
      topMat.color.set(base.topColor);
      innerShirtMat.color.set(base.innerColor);
      bottomMat.color.set(base.bottomColor);
      accentMat.color.set(base.accentColor);
      shoeMat.color.set(base.shoeColor);
      topMat.emissive.set('#000000');
      topMat.emissiveIntensity = 0;
      accentMat.emissive.set('#000000');
      accentMat.emissiveIntensity = 0;
    }
  }
}

/**
 * Toggle visible translucent energy shield bubble around avatar when Shield Buff is active!
 */
export function setAvatarShieldVisual(avatar, active) {
  const u = avatar?.userData;
  if (!u || !u.auraMount) return;
  if (active && !u.shieldMesh) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.98, 22, 16),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.22,
        roughness: 0.15,
        depthWrite: false,
      })
    );
    mesh.position.y = 0.96;
    u.auraMount.add(mesh);
    u.shieldMesh = mesh;
  } else if (!active && u.shieldMesh) {
    u.auraMount.remove(u.shieldMesh);
    u.shieldMesh.geometry?.dispose?.();
    u.shieldMesh.material?.dispose?.();
    u.shieldMesh = null;
  }
}

/**
 * Per-frame gentle animation for equipped halos, star wings, jetpack flames, capes & shield bubbles!
 */
export function animateAvatarEquipment(avatar, elapsed) {
  const u = avatar?.userData;
  if (!u) return;

  if (u.headgearMount) {
    u.headgearMount.traverse((node) => {
      if (node.userData?.floatAnim) {
        node.position.y = 0.46 + Math.sin(elapsed * 2.8) * 0.025;
        node.rotation.z = elapsed * 1.1;
      }
    });
  }
  if (u.backMount) {
    u.backMount.traverse((node) => {
      if (node.userData?.wingSide) {
        const s = node.userData.wingSide;
        node.rotation.y = Math.sin(elapsed * 3.6) * 0.16 * s;
      } else if (node.userData?.pulseAnim) {
        const sc = 0.85 + Math.sin(elapsed * 18) * 0.22;
        node.scale.set(1, sc, 1);
      } else if (node.userData?.capeAnim) {
        node.rotation.x = 0.14 + Math.sin(elapsed * 3.2) * 0.08;
      }
    });
  }
  if (u.weaponMount) {
    u.weaponMount.traverse((node) => {
      if (node.userData?.spinAnim) {
        node.rotation.y = elapsed * 2.4;
        node.rotation.x = elapsed * 1.4;
      }
    });
  }
  if (u.shieldMesh) {
    u.shieldMesh.rotation.y = elapsed * 0.8;
    u.shieldMesh.material.opacity = 0.18 + Math.sin(elapsed * 4.5) * 0.05;
  }
}
