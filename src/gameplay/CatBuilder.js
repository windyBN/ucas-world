import * as THREE from 'three';

function createCatCoatTexture(coatType) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  if (coatType === 'orange' || coatType === 'cream_orange') {
    ctx.fillStyle = coatType === 'orange' ? '#e89643' : '#f5d29c';
    ctx.fillRect(0, 0, 256, 256);
    // Warm marmalade tabby stripes
    ctx.fillStyle = coatType === 'orange' ? '#c96f22' : '#e09a4a';
    for (let y = 12; y < 256; y += 28) {
      ctx.beginPath();
      ctx.ellipse(128, y, 130, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soft cream belly patch
    ctx.fillStyle = '#fff5e6';
    ctx.fillRect(0, 178, 256, 78);
  } else if (coatType === 'tuxedo') {
    ctx.fillStyle = '#22252b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#f4f6f9';
    ctx.fillRect(0, 168, 256, 88);
    ctx.beginPath();
    ctx.arc(70, 95, 38, 0, Math.PI * 2);
    ctx.arc(195, 135, 32, 0, Math.PI * 2);
    ctx.fill();
  } else if (coatType === 'calico') {
    ctx.fillStyle = '#faf7f2';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#df8534';
    ctx.beginPath();
    ctx.ellipse(68, 65, 58, 44, 0.3, 0, Math.PI * 2);
    ctx.ellipse(205, 145, 52, 38, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2b30';
    ctx.beginPath();
    ctx.ellipse(172, 62, 48, 36, -0.4, 0, Math.PI * 2);
    ctx.ellipse(62, 162, 46, 34, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (coatType === 'lihua') {
    ctx.fillStyle = '#9b8b76';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#3e352d';
    for (let y = 8; y < 256; y += 20) {
      ctx.fillRect(0, y, 256, 7);
    }
    ctx.fillStyle = '#d9cbb7';
    ctx.fillRect(0, 195, 256, 61);
  } else if (coatType === 'ragdoll') {
    ctx.fillStyle = '#f7efe3';
    ctx.fillRect(0, 0, 256, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#c8b099');
    grad.addColorStop(0.5, '#f7efe3');
    grad.addColorStop(1, '#fffaf2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  } else if (coatType === 'black') {
    ctx.fillStyle = '#1f2229';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#2c303a';
    for (let i = 0; i < 180; i++) {
      ctx.fillRect((i * 53) % 256, (i * 97) % 256, 12, 3);
    }
  } else if (coatType === 'white') {
    ctx.fillStyle = '#f8f9fb';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#eceff5';
    for (let i = 0; i < 140; i++) {
      ctx.fillRect((i * 61) % 256, (i * 89) % 256, 14, 3);
    }
  } else if (coatType === 'bicolor') {
    ctx.fillStyle = '#faf6f0';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#db8438';
    ctx.fillRect(0, 0, 256, 138);
    ctx.fillStyle = '#b9651f';
    for (let y = 16; y < 130; y += 26) {
      ctx.fillRect(0, y, 256, 7);
    }
  } else {
    // British Shorthair blue-grey
    ctx.fillStyle = '#788496';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#8a96a8';
    for (let i = 0; i < 160; i++) {
      ctx.fillRect((i * 47) % 256, (i * 73) % 256, 12, 3);
    }
  }

  // Subtle fur grain noise
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect((i * 71) % 256, (i * 113) % 256, 4, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCatLabelSprite(name, hearts = 0) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 92;
  const ctx = c.getContext('2d');

  ctx.fillStyle = 'rgba(26, 32, 46, 0.82)';
  ctx.beginPath();
  ctx.roundRect(14, 10, 292, 72, 36);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 198, 130, 0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#fff5e6';
  ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`🐱 ${name}`, 160, 34);

  const filled = '♥'.repeat(Math.min(5, Math.max(0, hearts)));
  const empty = '♡'.repeat(Math.max(0, 5 - hearts));
  ctx.fillStyle = '#ff8fab';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(filled + empty, 160, 62);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.45, 0.42, 1);
  return sprite;
}

export function updateCatLabelTexture(sprite, name, hearts) {
  const fresh = createCatLabelSprite(name, hearts);
  sprite.material.map?.dispose();
  sprite.material.map = fresh.material.map;
  sprite.material.needsUpdate = true;
}

export function createCatBubbleSprite(text) {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255, 250, 244, 0.96)';
  ctx.beginPath();
  ctx.roundRect(12, 10, 336, 68, 28);
  ctx.fill();
  ctx.strokeStyle = '#ff85a2';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#33242c';
  ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 180, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.75, 0.48, 1);
  return sprite;
}

/**
 * Builds an expressive, articulated 3D UCAS Campus Cat ("果壳喵")
 */
export function buildCampusCat(spec) {
  const root = new THREE.Group();
  root.userData.catId = spec.id;

  const coatTex = createCatCoatTexture(spec.coat);
  const furMat = new THREE.MeshStandardMaterial({ map: coatTex, roughness: 0.88, metalness: 0.0 });
  const accentColor = spec.accentColor || '#f7efe3';
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.88 });
  const pawMat = new THREE.MeshStandardMaterial({ color: spec.pawColor || '#faf6f2', roughness: 0.85 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: '#f3a4b3', roughness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.25 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const collarMat = new THREE.MeshStandardMaterial({ color: spec.collarColor || '#d9483b', roughness: 0.45 });
  const bellMat = new THREE.MeshStandardMaterial({ color: '#f4c44e', roughness: 0.22, metalness: 0.85 });
  const whiskerMat = new THREE.MeshBasicMaterial({ color: '#f2f4f8' });

  const chub = spec.chubby || 1.0;
  const scale = spec.scale || 1.0;

  const rig = new THREE.Group();
  rig.scale.setScalar(scale);
  root.add(rig);

  // 1. Torso & Soft Chest Fluff
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.30, 0);
  rig.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.145 * chub, 0.30, 10, 16), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.135 * chub, 12, 10), accentMat);
  chestFluff.position.set(0, -0.02, 0.17);
  chestFluff.scale.set(0.95, 0.92, 0.85);
  bodyGroup.add(chestFluff);

  // Cute Collar + Golden Bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115 * Math.min(chub, 1.15), 0.02, 8, 18), collarMat);
  collar.position.set(0, 0.06, 0.20);
  collar.rotation.x = 0.55;
  bodyGroup.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), bellMat);
  bell.position.set(0, -0.04, 0.285);
  bodyGroup.add(bell);

  // 2. Articulated Cute Head with Expressive Open & Happy-Squint Eyes!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.13, 0.25);
  bodyGroup.add(headPivot);

  const headMat = spec.coat === 'ragdoll'
    ? new THREE.MeshStandardMaterial({ color: '#5c4637', roughness: 0.85 })
    : furMat;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 14), headMat);
  cranium.scale.set(1.08, 0.96, 0.98);
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Chubby Cheek Puffs + Muzzle
  for (const sx of [-0.045, 0.045]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), accentMat);
    cheek.position.set(sx, -0.042, 0.118);
    headPivot.add(cheek);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.028, 3), pinkMat);
  nose.rotation.x = Math.PI / 2;
  nose.rotation.z = Math.PI;
  nose.position.set(0, -0.02, 0.152);
  headPivot.add(nose);

  // Triangular Cat Ears + Soft Pink Inner Ear Pads
  const earGeo = new THREE.ConeGeometry(0.056, 0.115, 4);
  const innerEarGeo = new THREE.ConeGeometry(0.034, 0.075, 4);
  const earL = new THREE.Group();
  earL.position.set(-0.088, 0.12, -0.01);
  earL.rotation.set(0.12, -0.15, 0.28);
  const earLMesh = new THREE.Mesh(earGeo, headMat);
  earLMesh.castShadow = true;
  const innerL = new THREE.Mesh(innerEarGeo, pinkMat);
  innerL.position.set(0, -0.005, 0.024);
  earL.add(earLMesh, innerL);
  headPivot.add(earL);

  const earR = new THREE.Group();
  earR.position.set(0.088, 0.12, -0.01);
  earR.rotation.set(0.12, 0.15, -0.28);
  const earRMesh = new THREE.Mesh(earGeo, headMat);
  earRMesh.castShadow = true;
  const innerR = new THREE.Mesh(innerEarGeo, pinkMat);
  innerR.position.set(0, -0.005, 0.024);
  earR.add(earRMesh, innerR);
  headPivot.add(earR);

  // Open Expressive Eyes (with optional heterochromia for Snow-White cat!)
  const openEyes = new THREE.Group();
  const eyeColorL = spec.eyeColorL || spec.eyeColor || '#e2a332';
  const eyeColorR = spec.eyeColorR || spec.eyeColor || '#e2a332';
  for (const [sx, col] of [[-0.058, eyeColorL], [0.058, eyeColorR]]) {
    const irisMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: new THREE.Color(col),
      emissiveIntensity: 0.22,
      roughness: 0.15,
    });
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), irisMat);
    iris.position.set(sx, 0.018, 0.125);
    iris.scale.set(1.0, 1.05, 0.6);
    openEyes.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), darkMat);
    pupil.position.set(sx, 0.018, 0.141);
    pupil.scale.set(0.62, 1.15, 0.45);
    openEyes.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), whiteMat);
    glint.position.set(sx + 0.008, 0.028, 0.149);
    openEyes.add(glint);
  }
  headPivot.add(openEyes);

  // Happy Smiling Crescent Eyes (`^ ^`) shown while being petted or napping!
  const happyEyes = new THREE.Group();
  happyEyes.visible = false;
  for (const sx of [-0.058, 0.058]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 12, Math.PI), darkMat);
    arc.position.set(sx, 0.012, 0.142);
    happyEyes.add(arc);
  }
  headPivot.add(happyEyes);

  // Delicate 3D Whiskers (3 on each cheek)
  for (const side of [-1, 1]) {
    for (let w = -1; w <= 1; w++) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0018, 0.13, 4), whiskerMat);
      wh.rotation.z = Math.PI / 2 + side * w * 0.16;
      wh.rotation.y = side * -0.18;
      wh.position.set(side * 0.115, -0.032 + w * 0.015, 0.125);
      headPivot.add(wh);
    }
  }

  // 3. Four Articulated Legs + Rounded Paws
  const makeLeg = (lx, lz) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.25, lz);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.15, 6, 10), furMat);
    limb.position.y = -0.105;
    limb.castShadow = true;
    pivot.add(limb);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), pawMat);
    paw.position.set(0, -0.21, 0.018);
    paw.scale.set(1.0, 0.72, 1.25);
    pivot.add(paw);
    rig.add(pivot);
    return pivot;
  };
  const legFL = makeLeg(-0.082 * chub, 0.16);
  const legFR = makeLeg(0.082 * chub, 0.16);
  const legBL = makeLeg(-0.088 * chub, -0.16);
  const legBR = makeLeg(0.088 * chub, -0.16);

  // 4. Multi-Segment Articulated Curving Tail
  const tailMat = spec.coat === 'ragdoll' ? headMat : furMat;
  const tailBase = new THREE.Group();
  tailBase.position.set(0, 0.06, -0.22);
  bodyGroup.add(tailBase);

  const tSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.15, 6, 10), tailMat);
  tSeg1.position.set(0, 0.075, -0.04);
  tSeg1.rotation.x = -0.45;
  tSeg1.castShadow = true;
  tailBase.add(tSeg1);

  const tailMid = new THREE.Group();
  tailMid.position.set(0, 0.15, -0.09);
  tailBase.add(tailMid);
  const tSeg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.15, 6, 10), tailMat);
  tSeg2.position.set(0, 0.08, -0.02);
  tSeg2.rotation.x = -0.2;
  tailMid.add(tSeg2);

  const tailTip = new THREE.Group();
  tailTip.position.set(0, 0.16, -0.04);
  tailMid.add(tailTip);
  const tSeg3 = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.12, 6, 10), accentMat);
  tSeg3.position.set(0, 0.06, 0.015);
  tSeg3.rotation.x = 0.25;
  tailTip.add(tSeg3);

  // 5. Floating Nameplate & Speech Bubble
  const labelSprite = createCatLabelSprite(spec.name, 0);
  labelSprite.position.set(0, 0.96, 0);
  root.add(labelSprite);

  const bubbleSlot = new THREE.Group();
  bubbleSlot.position.set(0, 1.38, 0);
  root.add(bubbleSlot);

  // Invisible slightly larger click-hitbox so clicking on a cat to pet is super effortless!
  const hitbox = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.set(0, 0.36, 0);
  hitbox.userData.catId = spec.id;
  root.add(hitbox);

  root.userData.parts = {
    rig,
    bodyGroup,
    headPivot,
    earL,
    earR,
    openEyes,
    happyEyes,
    legFL,
    legFR,
    legBL,
    legBR,
    tailBase,
    tailMid,
    tailTip,
    labelSprite,
    bubbleSlot,
    hitbox,
  };

  return root;
}
