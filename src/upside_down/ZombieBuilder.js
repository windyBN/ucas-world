import * as THREE from 'three';

export const ZOMBIE_TYPES = {
  walker: {
    id: 'walker',
    label: '感染者',
    hp: 85,
    speed: 3.1,
    damage: 10,
    attackRange: 1.7,
    attackCd: 1.15,
    scale: 1.0,
    skinColor: '#6b7d65',
    clothColor: '#3f2e30',
    eyeColor: '#facc15',
    radius: 0.55,
    isBoss: false,
  },
  runner: {
    id: 'runner',
    label: '狂奔丧尸',
    hp: 65,
    speed: 6.4,
    damage: 12,
    attackRange: 1.75,
    attackCd: 0.85,
    scale: 0.96,
    skinColor: '#5a6e58',
    clothColor: '#7f1d1d',
    eyeColor: '#ff3b30',
    radius: 0.52,
    isBoss: false,
  },
  boomer: {
    id: 'boomer',
    label: 'Boomer 自爆胖子',
    hp: 150,
    speed: 2.35,
    damage: 14,
    attackRange: 1.9,
    attackCd: 1.4,
    scale: 1.24,
    skinColor: '#4d6b47',
    clothColor: '#273b24',
    eyeColor: '#a3e635',
    radius: 0.78,
    isBoss: false,
    explodesOnDeath: true,
  },
  hunter: {
    id: 'hunter',
    label: 'Hunter 暗影猎手',
    hp: 130,
    speed: 7.4,
    damage: 18,
    attackRange: 1.85,
    attackCd: 0.9,
    scale: 0.98,
    skinColor: '#384152',
    clothColor: '#1e1b4b',
    eyeColor: '#e879f9',
    radius: 0.55,
    isBoss: false,
    canPounce: true,
  },
  tank: {
    id: 'tank',
    label: 'Tank · 末日领主',
    hp: 1200,
    speed: 4.5,
    damage: 28,
    attackRange: 2.7,
    attackCd: 1.25,
    scale: 2.25,
    skinColor: '#5c2d2d',
    clothColor: '#18181b',
    eyeColor: '#ff4500',
    radius: 1.25,
    isBoss: true,
    throwsBoulders: true,
  },
};

function drawZombieHp(ctx, w, h, hp, maxHp, isBoss) {
  const frac = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(15, 10, 14, 0.85)';
  ctx.beginPath();
  ctx.roundRect(3, 3, w - 6, h - 6, 8);
  ctx.fill();
  ctx.fillStyle = isBoss ? '#ff3b30' : '#ef4444';
  const fw = Math.max(0, (w - 12) * frac);
  if (fw > 2) {
    ctx.beginPath();
    ctx.roundRect(6, 6, fw, h - 12, 5);
    ctx.fill();
  }
}

export function updateZombieHpBar(z) {
  const sp = z.hpBar;
  if (!sp) return;
  const rounded = Math.round(z.hp);
  if (sp.userData.lastHp === rounded) return;
  sp.userData.lastHp = rounded;
  const { canvas, tex } = sp.userData;
  drawZombieHp(canvas.getContext('2d'), canvas.width, canvas.height, rounded, z.maxHp, z.spec.isBoss);
  tex.needsUpdate = true;
}

/**
 * Builds an articulated 3D L4D Zombie with dedicated Head & Body raycast hitboxes!
 */
export function buildZombieMesh(zombieId, typeId = 'walker') {
  const spec = ZOMBIE_TYPES[typeId] || ZOMBIE_TYPES.walker;
  const root = new THREE.Group();
  root.scale.setScalar(spec.scale);

  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skinColor, roughness: 0.78 });
  const clothMat = new THREE.MeshStandardMaterial({ color: spec.clothColor, roughness: 0.85 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: spec.eyeColor });

  const rig = new THREE.Group();
  root.add(rig);

  // Pelvis
  const hips = new THREE.Group();
  hips.position.y = 0.88;
  rig.add(hips);

  const pelvis = new THREE.Mesh(
    new THREE.BoxGeometry(spec.id === 'boomer' ? 0.48 : 0.34, 0.16, spec.id === 'boomer' ? 0.38 : 0.22),
    clothMat
  );
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const chestW = spec.id === 'boomer' ? 0.56 : spec.id === 'tank' ? 0.52 : 0.38;
  const chestD = spec.id === 'boomer' ? 0.44 : spec.id === 'tank' ? 0.32 : 0.23;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(chestW, 0.5, chestD), clothMat);
  chest.position.y = 0.25;
  chest.castShadow = true;
  torso.add(chest);

  if (spec.id === 'boomer') {
    // Glowing toxic bile belly & pustules
    const bileMat = new THREE.MeshStandardMaterial({
      color: '#84cc16',
      emissive: '#65a30d',
      emissiveIntensity: 0.9,
      roughness: 0.35,
    });
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), bileMat);
    belly.position.set(0, 0.18, 0.16);
    torso.add(belly);
  } else if (spec.id === 'tank') {
    // Massive glowing molten veins & hulking shoulders
    const veinMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#ef4444',
      emissiveIntensity: 0.85,
      roughness: 0.5,
    });
    const muscleL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), skinMat);
    muscleL.position.set(-0.28, 0.44, 0.02);
    torso.add(muscleL);
    const muscleR = muscleL.clone();
    muscleR.position.x = 0.28;
    torso.add(muscleR);
    const scar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.35), veinMat);
    scar.position.set(0, 0.28, 0);
    torso.add(scar);
  }

  // Head
  const head = new THREE.Group();
  head.position.y = 0.58;
  torso.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), skinMat);
  headMesh.position.y = 0.15;
  headMesh.castShadow = true;
  head.add(headMesh);

  if (spec.id === 'hunter') {
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
      clothMat
    );
    hood.position.y = 0.16;
    hood.rotation.x = -0.25;
    head.add(hood);
  }

  // Glowing zombie eyes
  for (const ex of [-0.068, 0.068]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
    eye.position.set(ex, 0.17, 0.165);
    head.add(eye);
  }

  // Outstretched zombie arms!
  const buildArm = (sx) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * (chestW * 0.5 + 0.07), 0.44, 0);
    torso.add(shoulder);
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(spec.id === 'tank' ? 0.08 : 0.055, 0.44, 5, 8),
      skinMat
    );
    arm.position.y = -0.24;
    arm.castShadow = true;
    shoulder.add(arm);
    // Raised forward zombie reach pose
    shoulder.rotation.x = -1.25;
    return shoulder;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Legs
  const buildLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx * (spec.id === 'boomer' ? 0.16 : 0.11), -0.05, 0);
    hips.add(hip);
    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(spec.id === 'tank' ? 0.095 : 0.068, 0.64, 5, 8),
      clothMat
    );
    leg.position.y = -0.38;
    leg.castShadow = true;
    hip.add(leg);
    return hip;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Generous invisible raycast hitboxes (Body + Head for Headshot Crits!)
  const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
  const bodyHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.75, chestW + 0.28), 1.32, Math.max(0.65, chestD + 0.3)),
    hitboxMat
  );
  bodyHitbox.position.set(0, 0.72, 0.04);
  bodyHitbox.userData = { zombieId, isHead: false };
  rig.add(bodyHitbox);

  const headHitbox = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), hitboxMat);
  headHitbox.position.set(0, 1.62, 0.06);
  headHitbox.userData = { zombieId, isHead: true };
  rig.add(headHitbox);

  // Overhead HP bar for Specials & Tank Boss (plus normal once damaged)
  const hc = document.createElement('canvas');
  hc.width = 180;
  hc.height = 24;
  drawZombieHp(hc.getContext('2d'), hc.width, hc.height, spec.hp, spec.hp, spec.isBoss);
  const hTex = new THREE.CanvasTexture(hc);
  hTex.colorSpace = THREE.SRGBColorSpace;
  const hpBar = new THREE.Sprite(new THREE.SpriteMaterial({ map: hTex, transparent: true, depthTest: false }));
  hpBar.scale.set(spec.isBoss ? 1.7 : 1.05, spec.isBoss ? 0.22 : 0.14, 1);
  hpBar.position.set(0, 2.08, 0);
  hpBar.visible = spec.hp > 90;
  hpBar.userData = { canvas: hc, tex: hTex, lastHp: spec.hp };
  root.add(hpBar);

  root.userData = {
    rig,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    skinMat,
    clothMat,
    hpBar,
    bodyHitbox,
    headHitbox,
  };

  return root;
}

export function animateZombie(z, dt, elapsed) {
  const u = z.mesh.userData;
  const phase = elapsed * (z.spec.speed * 2.1) + z.seed;

  if (z.dying) {
    z.mesh.rotation.x = THREE.MathUtils.lerp(z.mesh.rotation.x, -Math.PI / 2, Math.min(1, dt * 10));
    return;
  }

  // Hit flash recovery
  if (z.flashTimer > 0) {
    z.flashTimer = Math.max(0, z.flashTimer - dt);
    const val = z.flashTimer > 0 ? 1.0 : 0;
    u.skinMat.emissive.set('#ffffff');
    u.skinMat.emissiveIntensity = val * 0.7;
  } else {
    u.skinMat.emissiveIntensity = 0;
  }

  // Shambling vs sprinting stride
  const stride = Math.sin(phase) * (z.spec.speed > 5 ? 0.75 : 0.5);
  u.leftLeg.rotation.x = stride;
  u.rightLeg.rotation.x = -stride;

  // Zombie swaying & outstretched arms (+ attack lunge)
  const swipe = z.attackAnim > 0 ? Math.sin((z.attackAnim / 0.35) * Math.PI) * 1.1 : 0;
  u.leftArm.rotation.x = -1.25 + Math.sin(phase) * 0.18 - swipe;
  u.rightArm.rotation.x = -1.25 - Math.sin(phase) * 0.18 - swipe;

  u.torso.rotation.z = Math.sin(phase * 0.5) * 0.08;
  u.torso.rotation.x = z.spec.speed > 5 ? 0.25 : 0.12;
  u.head.rotation.z = Math.cos(phase * 0.5) * 0.1;
}
