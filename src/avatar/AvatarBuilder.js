import * as THREE from 'three';
import { BODY_STYLES } from './AvatarConfig.js';

/**
 * Generates crisp nameplate sprite above character's head
 */
function createNameplateSprite(name, institute) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Rounded pill background
  const padX = 28;
  ctx.fillStyle = 'rgba(12, 22, 38, 0.78)';
  ctx.strokeStyle = 'rgba(130, 186, 255, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(padX, 18, 512 - padX * 2, 92, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(name || '果壳同学', 256, 52);

  ctx.fillStyle = '#9ecbff';
  ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(institute || '中国科学院大学', 256, 88);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.75, 0.44, 1);
  sprite.position.y = 2.18;
  return sprite;
}

/**
 * Generates floating chat speech bubble sprite
 */
export function createSpeechBubble(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 140;
  const ctx = c.getContext('2d');

  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.strokeStyle = '#1b5fb5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(18, 14, 476, 94, 22);
  ctx.fill();
  ctx.stroke();

  // Tail triangle
  ctx.beginPath();
  ctx.moveTo(240, 108);
  ctx.lineTo(256, 130);
  ctx.lineTo(272, 108);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#16253b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
  const clipped = text.length > 18 ? `${text.slice(0, 17)}…` : text;
  ctx.fillText(clipped, 256, 61);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.6, 1);
  sprite.position.y = 2.66;
  return sprite;
}

/**
 * Builds a sleek 3D UCAS Campus Bicycle (toggled on/off with B key!)
 */
function buildCampusBike() {
  const bike = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1b65c4', roughness: 0.3, metalness: 0.65 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#20242c', roughness: 0.75, metalness: 0.2 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#d0d5dc', roughness: 0.25, metalness: 0.85 });

  const makeWheel = (z) => {
    const wg = new THREE.Group();
    wg.position.set(0, 0.36, z);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 10, 24), darkMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.02, 8, 24), rimMat);
    rim.rotation.y = Math.PI / 2;
    wg.add(rim);
    // Spokes
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 4), rimMat);
      sp.rotation.x = (i / 6) * Math.PI;
      wg.add(sp);
    }
    return wg;
  };

  const frontWheel = makeWheel(0.62);
  const rearWheel = makeWheel(-0.56);
  bike.add(frontWheel, rearWheel);

  // Frame tubes
  const addTube = (p1, p2, r = 0.026, mat = frameMat) => {
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);
    const len = v1.distanceTo(v2);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
    mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize());
    mesh.castShadow = true;
    bike.add(mesh);
  };

  addTube([0, 0.36, -0.56], [0, 0.86, -0.18]); // seat stay
  addTube([0, 0.36, -0.56], [0, 0.40, -0.06]); // chain stay
  addTube([0, 0.40, -0.06], [0, 0.90, -0.22]); // seat tube
  addTube([0, 0.40, -0.06], [0, 0.88, 0.44]);  // down tube
  addTube([0, 0.86, -0.20], [0, 0.90, 0.44]);  // top tube
  addTube([0, 0.36, 0.62], [0, 1.04, 0.40], 0.024, rimMat); // fork & stem

  // Handlebar
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8), darkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.04, 0.40);
  bike.add(bar);

  // Front Basket
  const basket = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.22, 0.24),
    new THREE.MeshStandardMaterial({ color: '#394352', roughness: 0.6, metalness: 0.5, wireframe: false })
  );
  basket.position.set(0, 0.90, 0.58);
  bike.add(basket);

  // Saddle
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.28), darkMat);
  saddle.position.set(0, 0.95, -0.22);
  bike.add(saddle);

  bike.visible = false;
  bike.userData = { frontWheel, rearWheel };
  return bike;
}

/**
 * Builds a finely sculpted, articulated 3D character from a profile config!
 */
export function buildAvatar(profile, { showNameplate = true } = {}) {
  const root = new THREE.Group();
  const bodyStyle = BODY_STYLES.find((b) => b.id === profile.body) || BODY_STYLES[0];

  const skinMat = new THREE.MeshStandardMaterial({ color: profile.skin || '#f5cda9', roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: profile.hairColor || '#1d1e24', roughness: 0.52, metalness: 0.05 });
  const topMat = new THREE.MeshStandardMaterial({
    color: profile.top === 'labcoat' ? '#f3f6fa' : (profile.topColor || '#194d8c'),
    roughness: 0.76,
  });
  const innerShirtMat = new THREE.MeshStandardMaterial({
    color: profile.top === 'labcoat' ? (profile.topColor || '#194d8c') : '#f4f6f9',
    roughness: 0.75,
  });
  const bottomMat = new THREE.MeshStandardMaterial({ color: profile.bottomColor || '#263042', roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#f2f4f7', roughness: 0.55 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#262b33', roughness: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#e5b953', roughness: 0.35, metalness: 0.6 });

  const rig = new THREE.Group();
  rig.scale.set(bodyStyle.shoulderW, bodyStyle.heightScale, bodyStyle.waistW);
  root.add(rig);

  // ---------- PELVIS / HIPS ----------
  const hips = new THREE.Group();
  hips.position.y = 0.88;
  rig.add(hips);

  const pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.21), bottomMat);
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  // ---------- TORSO ----------
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);

  // Main upper torso
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.22), topMat);
  chest.position.y = 0.25;
  chest.castShadow = true;
  torso.add(chest);

  // Outfit-specific sculptural details!
  if (profile.top === 'hoodie') {
    // Hood resting behind neck + front kangaroo pocket + drawstrings + UCAS chest badge!
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.055, 8, 16), topMat);
    hood.rotation.x = Math.PI / 2 + 0.28;
    hood.position.set(0, 0.49, -0.05);
    torso.add(hood);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.03), topMat);
    pocket.position.set(0, 0.14, 0.115);
    torso.add(pocket);
    for (const sx of [-0.045, 0.045]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), innerShirtMat);
      cord.position.set(sx, 0.39, 0.12);
      torso.add(cord);
    }
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.015), accentMat);
    badge.position.set(0.09, 0.37, 0.115);
    torso.add(badge);
  } else if (profile.top === 'blazer') {
    // Inner white shirt V + academic necktie + lapels!
    const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.02), innerShirtMat);
    shirtV.position.set(0, 0.36, 0.108);
    torso.add(shirtV);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.025), new THREE.MeshStandardMaterial({ color: '#8f2626', roughness: 0.5 }));
    tie.position.set(0, 0.33, 0.116);
    torso.add(tie);
  } else if (profile.top === 'labcoat') {
    // White lab coat over colored inner shirt + longer coat tail!
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.025), innerShirtMat);
    inner.position.set(0, 0.26, 0.108);
    torso.add(inner);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.28, 0.23), topMat);
    skirt.position.set(0, -0.06, -0.01);
    skirt.castShadow = true;
    torso.add(skirt);
  } else if (profile.top === 'jacket') {
    // High collar + contrasting front zipper stripe
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 12), topMat);
    collar.position.set(0, 0.51, 0);
    torso.add(collar);
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.46, 0.02), soleMat);
    zip.position.set(0, 0.25, 0.112);
    torso.add(zip);
  } else {
    // Sweater crew collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 16), innerShirtMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.49, 0);
    torso.add(collar);
  }

  // ---------- ACCESSORIES (Backpack / Tote / Graduation Cap) ----------
  if (profile.accessory === 'backpack') {
    const bagMat = new THREE.MeshStandardMaterial({ color: '#2b3648', roughness: 0.72 });
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.14), bagMat);
    bag.position.set(0, 0.25, -0.175);
    bag.castShadow = true;
    torso.add(bag);
    const frontPouch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.05), new THREE.MeshStandardMaterial({ color: '#3e4f6b', roughness: 0.7 }));
    frontPouch.position.set(0, 0.17, -0.25);
    torso.add(frontPouch);
    // Shoulder straps
    for (const sx of [-0.11, 0.11]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.24), bagMat);
      strap.position.set(sx, 0.27, 0);
      torso.add(strap);
    }
  } else if (profile.accessory === 'tote') {
    const toteMat = new THREE.MeshStandardMaterial({ color: '#ece5d5', roughness: 0.85 });
    const tote = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.26), toteMat);
    tote.position.set(0.23, 0.02, -0.02);
    tote.castShadow = true;
    torso.add(tote);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.56, 0.03), toteMat);
    strap.position.set(0.05, 0.26, 0.12);
    strap.rotation.z = -0.45;
    torso.add(strap);
  }

  // ---------- NECK & HEAD ----------
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.1, 10), skinMat);
  neck.position.set(0, 0.52, 0);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  torso.add(head);

  // Sculpted smooth head sphere slightly oval
  const headGeo = new THREE.SphereGeometry(0.175, 22, 18);
  headGeo.scale(0.96, 1.05, 0.98);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), skinMat);
    ear.position.set(sx * 0.165, -0.01, 0);
    head.add(ear);
  }

  // Expressive Eyes (sclera + dark iris + white catchlight!) & Eyebrows & Smile
  const whiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const irisMat = new THREE.MeshBasicMaterial({ color: '#1b1d24' });
  const blushMat = new THREE.MeshBasicMaterial({ color: '#f29f9f', transparent: true, opacity: 0.45 });

  for (const sx of [-1, 1]) {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 10), whiteMat);
    eyeW.scale.set(1, 1.15, 0.5);
    eyeW.position.set(sx * 0.062, 0.015, 0.155);
    head.add(eyeW);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), irisMat);
    pupil.scale.set(1, 1.15, 0.55);
    pupil.position.set(sx * 0.062, 0.015, 0.166);
    head.add(pupil);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), whiteMat);
    shine.position.set(sx * 0.062 + 0.007, 0.024, 0.175);
    head.add(shine);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.012), hairMat);
    brow.position.set(sx * 0.062, 0.058, 0.16);
    brow.rotation.z = sx * -0.08;
    head.add(brow);

    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.024, 12), blushMat);
    blush.position.set(sx * 0.092, -0.025, 0.154);
    blush.rotation.y = sx * 0.35;
    head.add(blush);
  }

  // Subtle nose & friendly smile
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), skinMat);
  nose.position.set(0, -0.015, 0.174);
  head.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.0055, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#b55c54' })
  );
  smile.position.set(0, -0.048, 0.162);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // ---------- GLASSES (Open thin frame rims so eyes stay clearly visible!) ----------
  if (profile.glasses && profile.glasses !== 'none') {
    const frameCol = profile.glasses === 'round' ? '#d4af52' : '#1b1f26';
    const frameMat = new THREE.MeshStandardMaterial({ color: frameCol, roughness: 0.3, metalness: 0.7 });
    const lensMat = profile.glasses === 'shades'
      ? new THREE.MeshStandardMaterial({ color: '#141921', roughness: 0.12, metalness: 0.6, transparent: true, opacity: 0.88 })
      : new THREE.MeshStandardMaterial({ color: '#d8efff', transparent: true, opacity: 0.18, roughness: 0.08 });

    for (const sx of [-1, 1]) {
      const gx = sx * 0.062;
      const gy = 0.015;
      const gz = 0.178;
      if (profile.glasses === 'round') {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 8, 20), frameMat);
        rim.position.set(gx, gy, gz);
        head.add(rim);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.034, 16), lensMat);
        lens.position.set(gx, gy, gz - 0.001);
        head.add(lens);
      } else {
        // Hollow rectangular frame (4 crisp slim bars!)
        const w = 0.072;
        const h = 0.048;
        const t = 0.006;
        const topB = new THREE.Mesh(new THREE.BoxGeometry(w, t, 0.008), frameMat);
        topB.position.set(gx, gy + h / 2, gz);
        const botB = new THREE.Mesh(new THREE.BoxGeometry(w, t, 0.008), frameMat);
        botB.position.set(gx, gy - h / 2, gz);
        const leftB = new THREE.Mesh(new THREE.BoxGeometry(t, h, 0.008), frameMat);
        leftB.position.set(gx - w / 2, gy, gz);
        const rightB = new THREE.Mesh(new THREE.BoxGeometry(t, h, 0.008), frameMat);
        rightB.position.set(gx + w / 2, gy, gz);
        head.add(topB, botB, leftB, rightB);
        const lens = new THREE.Mesh(new THREE.PlaneGeometry(w - t, h - t), lensMat);
        lens.position.set(gx, gy, gz - 0.001);
        head.add(lens);
      }
      // Side temple arms
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.14), frameMat);
      arm.position.set(gx + sx * 0.036, gy + 0.01, gz - 0.07);
      head.add(arm);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.006, 0.008), frameMat);
    bridge.position.set(0, 0.02, 0.178);
    head.add(bridge);
  }

  // ---------- SCULPTED 3D HAIRSTYLES ----------
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.184, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.012, -0.005);
  hairCap.castShadow = true;
  head.add(hairCap);

  // Back hair crown volume
  const backCrown = new THREE.Mesh(new THREE.SphereGeometry(0.176, 16, 14), hairMat);
  backCrown.position.set(0, 0.0, -0.035);
  head.add(backCrown);

  if (profile.hair === 'fluffy') {
    for (let i = -2; i <= 2; i++) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), hairMat);
      tuft.scale.set(1.1, 0.85, 0.8);
      tuft.position.set(i * 0.045, 0.105 - Math.abs(i) * 0.008, 0.138);
      head.add(tuft);
    }
  } else if (profile.hair === 'ponytail') {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 12), accentMat);
    tie.position.set(0, 0.07, -0.185);
    head.add(tie);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 8, 12), hairMat);
    tail.position.set(0, -0.04, -0.24);
    tail.rotation.x = 0.28;
    tail.castShadow = true;
    head.add(tail);
  } else if (profile.hair === 'twintails') {
    for (const sx of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.24, 8, 12), hairMat);
      tail.position.set(sx * 0.19, -0.06, -0.08);
      tail.rotation.z = sx * -0.2;
      tail.castShadow = true;
      head.add(tail);
    }
  } else if (profile.hair === 'long') {
    const backFlow = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.42, 0.14), hairMat);
    backFlow.position.set(0, -0.18, -0.11);
    backFlow.castShadow = true;
    head.add(backFlow);
    for (const sx of [-1, 1]) {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.24, 6, 10), hairMat);
      sideLock.position.set(sx * 0.155, -0.11, 0.04);
      head.add(sideLock);
    }
  } else if (profile.hair === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), hairMat);
    bun.position.set(0, 0.22, -0.05);
    bun.castShadow = true;
    head.add(bun);
  }

  // Optional Graduation Cap (毕业学士帽!)
  if (profile.accessory === 'gradcap') {
    const capMat = new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: 0.7 });
    const skull = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.09, 16), capMat);
    skull.position.set(0, 0.17, 0);
    head.add(skull);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.36), capMat);
    board.position.set(0, 0.22, 0);
    board.rotation.y = Math.PI / 4;
    board.castShadow = true;
    head.add(board);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.16, 6), accentMat);
    tassel.position.set(0.18, 0.14, 0.06);
    head.add(tassel);
  }

  // ---------- ARTICULATED ARMS ----------
  const buildArm = (sx) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.245, 0.44, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.22, 6, 10), topMat);
    upper.position.y = -0.13;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.20, 6, 10), topMat);
    lower.position.y = -0.12;
    lower.castShadow = true;
    elbow.add(lower);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), skinMat);
    hand.position.y = -0.25;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // ---------- EQUIPMENT MOUNT ANCHORS (Weapons, Headgear, Back Wings/Jetpack, Shield Aura) ----------
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.32, 0.05);
  rightArm.elbow.add(weaponMount);

  const headgearMount = new THREE.Group();
  head.add(headgearMount);

  const backMount = new THREE.Group();
  backMount.position.set(0, 0.29, -0.14);
  torso.add(backMount);

  const auraMount = new THREE.Group();
  root.add(auraMount);

  // ---------- ARTICULATED LEGS & SNEAKERS ----------
  const buildLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.095, -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.30, 6, 10), bottomMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.39;
    hip.add(knee);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.30, 6, 10), bottomMat);
    calf.position.y = -0.19;
    calf.castShadow = true;
    knee.add(calf);

    // Sneaker
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.09, 0.23), shoeMat);
    shoe.position.set(0, -0.39, 0.045);
    shoe.castShadow = true;
    knee.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.032, 0.24), soleMat);
    sole.position.set(0, -0.435, 0.045);
    knee.add(sole);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // ---------- CAMPUS BICYCLE ----------
  const bike = buildCampusBike();
  root.add(bike);

  // ---------- FLOATING NAMEPLATE ----------
  let nameplate = null;
  if (showNameplate) {
    nameplate = createNameplateSprite(profile.name, profile.institute);
    root.add(nameplate);
  }

  let hpBar = null;
  if (showNameplate) {
    hpBar = createHpBarSprite(100, 100);
    root.add(hpBar);
  }

  root.userData = {
    rig,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    bike,
    weaponMount,
    headgearMount,
    backMount,
    auraMount,
    materials: { topMat, innerShirtMat, bottomMat, accentMat, shoeMat },
    baseColors: {
      topColor: `#${topMat.color.getHexString()}`,
      innerColor: `#${innerShirtMat.color.getHexString()}`,
      bottomColor: `#${bottomMat.color.getHexString()}`,
      accentColor: `#${accentMat.color.getHexString()}`,
      shoeColor: `#${shoeMat.color.getHexString()}`,
    },
    equipment: {},
    appliedEquipSig: '',
    shieldMesh: null,
    nameplate,
    hpBar,
    hp: 100,
    maxHp: 100,
    speechBubble: null,
    speechTimer: 0,
    profile,
  };

  return root;
}

function drawHpBarCanvas(ctx, w, h, hp, maxHp) {
  const frac = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(15, 22, 34, 0.82)';
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const col = frac > 0.55 ? '#4ade80' : frac > 0.25 ? '#facc15' : '#f87171';
  const fillW = Math.max(0, (w - 16) * frac);
  if (fillW > 2) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(8, 8, fillW, h - 16, 8);
    ctx.fill();
  }
}

export function createHpBarSprite(hp = 100, maxHp = 100) {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 30;
  drawHpBarCanvas(c.getContext('2d'), c.width, c.height, hp, maxHp);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.18, 0.16, 1);
  sp.position.set(0, 1.97, 0);
  sp.userData = { canvas: c, tex, lastHp: hp };
  return sp;
}

export function updateAvatarHpBar(avatar, hp, maxHp = 100) {
  const u = avatar?.userData;
  if (!u?.hpBar) return;
  const rounded = Math.round(hp);
  const roundedMax = Math.max(1, Math.round(maxHp));
  if (u.hpBar.userData.lastHp === rounded && u.hpBar.userData.lastMaxHp === roundedMax) return;
  u.hpBar.userData.lastHp = rounded;
  u.hpBar.userData.lastMaxHp = roundedMax;
  u.hp = rounded;
  u.maxHp = roundedMax;
  const { canvas, tex } = u.hpBar.userData;
  drawHpBarCanvas(canvas.getContext('2d'), canvas.width, canvas.height, rounded, roundedMax);
  tex.needsUpdate = true;
}
