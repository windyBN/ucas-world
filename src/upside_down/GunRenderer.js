import * as THREE from 'three';

function disposeGroupChildren(group) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse?.((node) => {
      node.geometry?.dispose?.();
      if (node.material) {
        if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose?.());
        else node.material.dispose?.();
      }
    });
  }
}

/**
 * Procedural 3D Left 4 Dead Firearm Builder (M9, MP5, M870, M4A1, AWM)
 * Oriented along +Z barrel forward so rightArm.elbow weaponMount points straight ahead.
 */
export function buildGunMesh(gunId = 'rifle') {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1e2430', metalness: 0.8, roughness: 0.3 });
  const gunmetal = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.35 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 });
  const oliveMat = new THREE.MeshStandardMaterial({ color: '#365314', roughness: 0.55, metalness: 0.25 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.75 });
  const lensMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 0.7 });

  let muzzleZ = 0.65;
  let muzzleY = 0.05;

  if (gunId === 'pistol') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.28), darkMetal);
    slide.position.set(0, 0.04, 0.14);
    g.add(slide);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.24), gunmetal);
    frame.position.set(0, -0.005, 0.12);
    g.add(frame);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.065), gripMat);
    grip.position.set(0, -0.065, 0.03);
    grip.rotation.x = 0.2;
    g.add(grip);
    muzzleZ = 0.3;
    muzzleY = 0.04;
  } else if (gunId === 'smg') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.42), darkMetal);
    body.position.set(0, 0.04, 0.18);
    g.add(body);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.05, 0.48);
    g.add(barrel);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.06), gripMat);
    grip.position.set(0, -0.06, 0.04);
    grip.rotation.x = 0.18;
    g.add(grip);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.055), darkMetal);
    mag.position.set(0, -0.1, 0.22);
    mag.rotation.x = -0.22;
    g.add(mag);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.18), gunmetal);
    stock.position.set(0, 0.035, -0.1);
    g.add(stock);
    muzzleZ = 0.61;
    muzzleY = 0.05;
  } else if (gunId === 'shotgun') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.32), darkMetal);
    receiver.position.set(0, 0.04, 0.12);
    g.add(receiver);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.56, 10), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.06, 0.54);
    g.add(barrel);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.48, 8), darkMetal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.02, 0.49);
    g.add(tube);
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 8), woodMat);
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, 0.015, 0.44);
    g.add(pump);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.26), woodMat);
    stock.position.set(0, 0.015, -0.14);
    stock.rotation.x = 0.12;
    g.add(stock);
    muzzleZ = 0.84;
    muzzleY = 0.06;
  } else if (gunId === 'sniper') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.52), oliveMat);
    body.position.set(0, 0.035, 0.18);
    g.add(body);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.11, 0.28), oliveMat);
    stock.position.set(0, 0.02, -0.18);
    g.add(stock);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 0.72, 10), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.055, 0.78);
    g.add(barrel);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.34, 10), darkMetal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.125, 0.18);
    g.add(scope);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.125, 0.355);
    g.add(lens);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.06), gripMat);
    grip.position.set(0, -0.055, 0.02);
    grip.rotation.x = 0.22;
    g.add(grip);
    muzzleZ = 1.15;
    muzzleY = 0.055;
  } else {
    // 'rifle' M4A1
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.095, 0.44), darkMetal);
    body.position.set(0, 0.04, 0.18);
    g.add(body);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.075, 0.28), gunmetal);
    handguard.position.set(0, 0.048, 0.5);
    g.add(handguard);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.26, 8), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.05, 0.74);
    g.add(barrel);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.06), gripMat);
    grip.position.set(0, -0.06, 0.04);
    grip.rotation.x = 0.2;
    g.add(grip);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.068), gunmetal);
    mag.position.set(0, -0.09, 0.24);
    mag.rotation.x = -0.18;
    g.add(mag);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.1, 0.22), darkMetal);
    stock.position.set(0, 0.03, -0.14);
    g.add(stock);
    const holo = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.048, 0.09), darkMetal);
    holo.position.set(0, 0.11, 0.18);
    g.add(holo);
    muzzleZ = 0.89;
    muzzleY = 0.05;
  }

  // Muzzle attachment point + fiery flash cone (hidden until fired!)
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, muzzleY, muzzleZ);
  g.add(muzzlePoint);

  const flashMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 7), flashMat);
  muzzleFlash.rotation.x = Math.PI / 2;
  muzzleFlash.position.set(0, muzzleY, muzzleZ + 0.16);
  muzzleFlash.visible = false;
  g.add(muzzleFlash);

  g.userData = { gunId, muzzlePoint, muzzleFlash };
  return g;
}

/**
 * Attach (or remove) a 3D firearm on an avatar's right hand without corrupting their 表界 melee equipment!
 */
export function applyGunToAvatar(avatar, gunId = null) {
  const u = avatar?.userData;
  if (!u || !u.weaponMount) return;
  if (u.activeGunId === gunId) return;
  u.activeGunId = gunId;
  u.gunMuzzle = null;
  u.gunFlash = null;

  disposeGroupChildren(u.weaponMount);
  if (gunId) {
    // Force applyEquipmentToAvatar to rebuild melee weapon later when returning to 表界
    u.appliedEquipSig = '';
    const gun = buildGunMesh(gunId);
    // Point gun barrel along forearm (-Y -> world +Z when shoulder/elbow raised ~-1.5 rad)
    gun.rotation.x = Math.PI / 2;
    u.weaponMount.add(gun);
    u.gunMuzzle = gun.userData.muzzlePoint;
    u.gunFlash = gun.userData.muzzleFlash;
  }
}

/**
 * Create a 1st-Person FPS Viewmodel attached to the main camera for 里界 shooting!
 */
export function createFirstPersonViewmodel(camera) {
  const root = new THREE.Group();
  root.position.set(0.26, -0.22, -0.46);
  root.visible = false;
  camera.add(root);

  // Subtle key light attached to FPS rig so gun steel/olive stock shines crisply even in horror darkness
  const gunLight = new THREE.PointLight('#fff4e0', 1.6, 2.5);
  gunLight.position.set(-0.2, 0.35, 0.2);
  root.add(gunLight);

  let currentGunId = null;
  let gunMesh = null;

  return {
    root,
    setGun(gunId) {
      if (currentGunId === gunId && gunMesh) return;
      currentGunId = gunId;
      if (gunMesh) {
        root.remove(gunMesh);
        gunMesh.traverse?.((node) => {
          node.geometry?.dispose?.();
          if (node.material) {
            if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose?.());
            else node.material.dispose?.();
          }
        });
        gunMesh = null;
      }
      if (!gunId) return;
      gunMesh = buildGunMesh(gunId);
      // Point barrel away from camera (-Z in camera local space)
      gunMesh.rotation.y = Math.PI - 0.04;
      gunMesh.scale.setScalar(0.96);
      root.add(gunMesh);
    },
    getMuzzleWorldPos(outVec) {
      if (gunMesh?.userData?.muzzlePoint) {
        gunMesh.userData.muzzlePoint.getWorldPosition(outVec);
        return outVec;
      }
      return root.getWorldPosition(outVec);
    },
    updateVisual(visible, recoil, reloadProgress) {
      root.visible = Boolean(visible && gunMesh);
      if (!root.visible) return;
      const dip = reloadProgress > 0 ? Math.sin(reloadProgress * Math.PI) * 0.24 : 0;
      root.position.set(0.26, -0.22 - dip, -0.46 + recoil * 0.11);
      root.rotation.set(recoil * 0.22 - dip * 0.7, 0, -dip * 0.45);
      if (gunMesh?.userData?.muzzleFlash) {
        gunMesh.userData.muzzleFlash.visible = recoil > 0.55;
      }
    },
  };
}
