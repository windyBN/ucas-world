import * as THREE from 'three';

function createBoarFurTexture(isPiglet = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  if (isPiglet) {
    // Cute wild boar piglet longitudinal cream-and-brown camouflage stripes!
    ctx.fillStyle = '#7a5436';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#d7b589';
    for (let y = 24; y < 236; y += 44) {
      ctx.fillRect(0, y, 256, 16);
    }
  } else {
    // Coarse bristly dark umber-charcoal Yanshan wild boar hide
    ctx.fillStyle = '#3d3028';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#57463a' : i % 3 === 1 ? '#29201b' : '#6c5a4b';
      ctx.fillRect((i * 59) % 256, (i * 97) % 256, 14, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnakeScaleTexture(species) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  if (species === 'green') {
    // 翠青蛇 (Emerald Green Snake)
    ctx.fillStyle = '#2fa84f';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#207d3a';
    for (let x = 0; x < 256; x += 16) {
      for (let y = 0; y < 128; y += 16) {
        ctx.beginPath();
        ctx.arc(x + ((y / 16) % 2) * 8, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (species === 'redband') {
    // 赤链蛇 (Red-and-Black Banded Snake)
    ctx.fillStyle = '#1e1c21';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#d13d2e';
    for (let x = 0; x < 256; x += 28) {
      ctx.fillRect(x, 0, 12, 128);
    }
  } else {
    // 王锦蛇 / 菜花蛇 (Golden-Olive Reticulated King Rat Snake)
    ctx.fillStyle = '#c4a644';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#2b281c';
    for (let x = 0; x < 256; x += 24) {
      ctx.fillRect(x, 0, 10, 52);
      ctx.fillRect(x + 12, 56, 10, 56);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createWildlifeTag(icon, label, borderColor = '#f2b84b') {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 76;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(20, 26, 36, 0.84)';
  ctx.beginPath();
  ctx.roundRect(14, 10, 292, 56, 28);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f8f5ee';
  ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}`, 160, 38);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.6, 0.38, 1);
  return sp;
}

function createAlertBubble(text) {
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 88;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255, 248, 228, 0.96)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 380, 64, 24);
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#332418';
  ctx.font = 'bold 23px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 200, 42);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(2.1, 0.46, 1);
  return sp;
}

/**
 * Builds an articulated 3D Yanshan Wild Boar (Adult tusker or striped piglet!)
 */
function buildWildBoar(spec) {
  const isPiglet = Boolean(spec.isPiglet);
  const scale = isPiglet ? 0.56 : (spec.scale || 1.08);
  const root = new THREE.Group();

  const furMat = new THREE.MeshStandardMaterial({
    map: createBoarFurTexture(isPiglet),
    roughness: 0.92,
  });
  const maneMat = new THREE.MeshStandardMaterial({ color: '#241c17', roughness: 0.95 });
  const snoutMat = new THREE.MeshStandardMaterial({ color: '#59423a', roughness: 0.72 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: '#1b1817', roughness: 0.65 });
  const tuskMat = new THREE.MeshStandardMaterial({ color: '#f3ebd8', roughness: 0.32 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#171412', roughness: 0.2 });

  const rig = new THREE.Group();
  rig.scale.setScalar(scale);
  root.add(rig);

  // Stocky muscular barrel torso
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.62, 0);
  rig.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.62, 10, 16), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(0.92, 1.0, 1.06);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Broad muscular shoulders + iconic dark dorsal bristle crest!
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.37, 14, 12), furMat);
  shoulder.position.set(0, 0.05, 0.24);
  shoulder.scale.set(0.94, 1.05, 0.95);
  shoulder.castShadow = true;
  bodyGroup.add(shoulder);

  if (!isPiglet) {
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.78), maneMat);
    crest.position.set(0, 0.39, 0.08);
    crest.rotation.x = -0.1;
    bodyGroup.add(crest);
  }

  // Articulated wedge head + long rooting snout + curved tusks + alert ears
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.04, 0.56);
  bodyGroup.add(headPivot);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), furMat);
  skull.scale.set(0.92, 0.96, 1.18);
  skull.castShadow = true;
  headPivot.add(skull);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.34, 12), furMat);
  snout.rotation.x = Math.PI / 2 + 0.12;
  snout.position.set(0, -0.06, 0.28);
  snout.castShadow = true;
  headPivot.add(snout);

  const noseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 12), snoutMat);
  noseDisc.rotation.x = Math.PI / 2 + 0.12;
  noseDisc.position.set(0, -0.08, 0.45);
  headPivot.add(noseDisc);

  // Nostrils + small alert eyes
  for (const sx of [-0.04, 0.04]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), hoofMat);
    nostril.position.set(sx, -0.08, 0.475);
    headPivot.add(nostril);
  }
  for (const sx of [-0.15, 0.15]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat);
    eye.position.set(sx, 0.06, 0.15);
    headPivot.add(eye);
  }

  // Pointed hairy ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 5), maneMat);
    ear.position.set(side * 0.17, 0.22, -0.02);
    ear.rotation.set(0.25, 0, -side * 0.42);
    headPivot.add(ear);
  }

  // Curved upward ivory tusks for adult wild boars!
  if (!isPiglet) {
    for (const side of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 12, Math.PI * 0.65), tuskMat);
      tusk.position.set(side * 0.12, -0.06, 0.30);
      tusk.rotation.set(0.3, side * 0.6, side * 0.4);
      headPivot.add(tusk);
    }
  }

  // 4 Articulated sturdy legs + hooves
  const makeLeg = (lx, lz) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.44, lz);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 6, 10), furMat);
    leg.position.y = -0.19;
    leg.castShadow = true;
    pivot.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.1, 8), hoofMat);
    hoof.position.y = -0.38;
    pivot.add(hoof);
    rig.add(pivot);
    return pivot;
  };
  const legFL = makeLeg(-0.19, 0.32);
  const legFR = makeLeg(0.19, 0.32);
  const legBL = makeLeg(-0.18, -0.32);
  const legBR = makeLeg(0.18, -0.32);

  // Short flicking tufted tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.12, -0.52);
  bodyGroup.add(tailPivot);
  const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.014, 0.24, 6), maneMat);
  tailStem.position.set(0, -0.09, -0.05);
  tailStem.rotation.x = 0.45;
  tailPivot.add(tailStem);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), maneMat);
  tuft.position.set(0, -0.19, -0.11);
  tailPivot.add(tuft);

  const tag = createWildlifeTag('🐗', spec.name, '#d9913b');
  tag.position.set(0, isPiglet ? 0.95 : 1.48, 0);
  root.add(tag);

  const bubbleSlot = new THREE.Group();
  bubbleSlot.position.set(0, isPiglet ? 1.32 : 1.92, 0);
  root.add(bubbleSlot);

  root.userData.parts = {
    bodyGroup,
    headPivot,
    legFL,
    legFR,
    legBL,
    legBR,
    tailPivot,
    tag,
    bubbleSlot,
  };
  return root;
}

/**
 * Builds a realistic multi-segment sinuous 3D Snake (12 articulated tapering segments + flickering forked tongue!)
 */
function buildSnake(spec) {
  const root = new THREE.Group();
  const scaleMat = new THREE.MeshStandardMaterial({
    map: createSnakeScaleTexture(spec.species),
    roughness: 0.36,
    metalness: 0.08,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#f2b824',
    emissive: new THREE.Color('#c98d12'),
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#111111' });
  const tongueMat = new THREE.MeshBasicMaterial({ color: '#e63946' });

  const segCount = 12;
  const segLen = spec.segLen || 0.21;
  const baseRad = spec.radius || 0.062;
  const segments = [];

  // Head segment (index 0)
  const head = new THREE.Group();
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(baseRad * 1.28, 12, 10), scaleMat);
  headMesh.scale.set(1.08, 0.72, 1.55);
  headMesh.castShadow = true;
  head.add(headMesh);
  for (const sx of [-baseRad * 0.72, baseRad * 0.72]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(baseRad * 0.34, 8, 8), eyeMat);
    eye.position.set(sx, baseRad * 0.34, baseRad * 0.72);
    head.add(eye);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(baseRad * 0.18, 6, 6), pupilMat);
    pup.position.set(sx * 1.05, baseRad * 0.35, baseRad * 0.94);
    head.add(pup);
  }

  // Flickering red forked tongue!
  const tongue = new THREE.Group();
  tongue.position.set(0, -0.005, baseRad * 1.75);
  const tStem = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.14), tongueMat);
  tStem.position.z = 0.06;
  const forkL = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.007, 0.07), tongueMat);
  forkL.position.set(-0.022, 0, 0.145);
  forkL.rotation.y = -0.45;
  const forkR = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.007, 0.07), tongueMat);
  forkR.position.set(0.022, 0, 0.145);
  forkR.rotation.y = 0.45;
  tongue.add(tStem, forkL, forkR);
  head.add(tongue);

  root.add(head);
  segments.push(head);

  // Tapered body & tail segments (1..11)
  for (let i = 1; i < segCount; i++) {
    const t = i / (segCount - 1);
    const rad = baseRad * (1.0 - t * 0.72);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(rad, segLen * 0.78, 6, 10), scaleMat);
    seg.rotation.x = Math.PI / 2;
    seg.castShadow = true;
    root.add(seg);
    segments.push(seg);
  }

  const tag = createWildlifeTag('🐍', spec.name, '#6ee787');
  tag.position.set(0, 0.78, 0);
  root.add(tag);

  const bubbleSlot = new THREE.Group();
  bubbleSlot.position.set(0, 1.18, 0);
  root.add(bubbleSlot);

  root.userData.parts = {
    head,
    tongue,
    segments,
    segLen,
    baseRad,
    tag,
    bubbleSlot,
  };
  return root;
}

/**
 * Builds an articulated 3D UCAS Crow (乌鸦) with glossy iridescent black plumage,
 * articulated flapping left/right wings, fanned tail & tapered beak!
 */
function buildCrow(spec) {
  const root = new THREE.Group();
  const featherMat = new THREE.MeshStandardMaterial({
    color: '#181c26',
    roughness: 0.42,
    metalness: 0.25,
  });
  const wingTipMat = new THREE.MeshStandardMaterial({
    color: '#11141c',
    roughness: 0.5,
    metalness: 0.18,
  });
  const beakMat = new THREE.MeshStandardMaterial({ color: '#282c34', roughness: 0.45 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#090a0d' });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#dbe4f0' });

  const rig = new THREE.Group();
  rig.scale.setScalar(spec.scale || 1.0);
  root.add(rig);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.22, 0);
  rig.add(bodyGroup);

  // Sleek oval crow body
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 8, 12), featherMat);
  torso.rotation.x = Math.PI / 2 - 0.22;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Head + stout dark crow beak + gleaming eyes
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.14, 0.19);
  bodyGroup.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), featherMat);
  head.scale.set(0.92, 0.94, 1.1);
  headPivot.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.13, 6), beakMat);
  beak.rotation.x = Math.PI / 2 + 0.08;
  beak.position.set(0, -0.01, 0.12);
  headPivot.add(beak);

  for (const sx of [-0.056, 0.056]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), eyeMat);
    eye.position.set(sx, 0.018, 0.045);
    headPivot.add(eye);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), glintMat);
    gl.position.set(sx * 1.08, 0.024, 0.056);
    headPivot.add(gl);
  }

  // Fanned tail feathers
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.26), wingTipMat);
  tail.position.set(0, -0.04, -0.26);
  tail.rotation.x = -0.18;
  bodyGroup.add(tail);

  // Articulated Left & Right Wings (extend outward when soaring, fold neatly when hopping!)
  const makeWing = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.095, 0.05, 0.04);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.026, 0.20), featherMat);
    inner.position.set(side * 0.16, 0, -0.02);
    inner.castShadow = true;
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.14), wingTipMat);
    outer.position.set(side * 0.41, 0, -0.05);
    outer.rotation.y = -side * 0.18;
    pivot.add(inner, outer);
    bodyGroup.add(pivot);
    return pivot;
  };
  const wingL = makeWing(-1);
  const wingR = makeWing(1);

  // Slender black legs & feet (visible when perched/hopping on ground)
  const legs = new THREE.Group();
  for (const sx of [-0.045, 0.045]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.18, 6), beakMat);
    leg.position.set(sx, 0.09, 0.01);
    legs.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.075), beakMat);
    foot.position.set(sx, 0.008, 0.03);
    legs.add(foot);
  }
  rig.add(legs);

  const tag = createWildlifeTag('🐦‍⬛', spec.name || '雁栖湖乌鸦', '#94a3b8');
  tag.position.set(0, 0.88, 0);
  tag.visible = false;
  root.add(tag);

  const bubbleSlot = new THREE.Group();
  bubbleSlot.position.set(0, 1.25, 0);
  root.add(bubbleSlot);

  root.userData.parts = {
    bodyGroup,
    headPivot,
    wingL,
    wingR,
    legs,
    tag,
    bubbleSlot,
  };
  return root;
}

class WildlifeAudioSynth {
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

  playBoarGrunt() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      for (let g = 0; g < 2; g++) {
        const t0 = now + g * 0.24;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(125, t0);
        osc.frequency.exponentialRampToValueAtTime(76, t0 + 0.16);
        filter.type = 'lowpass';
        filter.frequency.value = 340;
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.08, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.2);
      }
    } catch {
      // ignore
    }
  }

  playSnakeHiss() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const bufSize = Math.floor(ctx.sampleRate * 0.42);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 4600;
      bp.Q.value = 2.0;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch {
      // ignore
    }
  }

  playCrowCaw() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        const t0 = now + i * 0.34;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(640, t0);
        osc.frequency.linearRampToValueAtTime(520, t0 + 0.22);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1450, t0);
        filter.Q.value = 2.6;
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.065, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.27);
      }
    } catch {
      // ignore
    }
  }
}

export const WILDLIFE_BOARS = [
  {
    id: 'boar-chief',
    name: '燕山大野猪',
    home: [-210, -425],
    roamRadius: 16,
    scale: 1.18,
    bio: '燕山余脉下山觅食的成年大野猪，鬃毛厚实、獠牙微弯。国科大生态极佳，偶遇请保持安全距离，切勿投喂或追逐！',
  },
  {
    id: 'boar-mom',
    name: '野猪妈妈',
    home: [-198, -432],
    roamRadius: 14,
    scale: 1.0,
    bio: '带着两只条纹小野猪在西区北侧林带拱土觅食的野猪妈妈，警觉性强，文明远观即可~',
  },
  {
    id: 'boar-piglet-1',
    name: '条纹小野猪·大宝',
    home: [-195, -434],
    roamRadius: 10,
    isPiglet: true,
    followBoarId: 'boar-mom',
    bio: '身披浅棕条纹保护色的小野猪崽，正屁颠屁颠跟在野猪妈妈身后学拱土。',
  },
  {
    id: 'boar-piglet-2',
    name: '条纹小野猪·二宝',
    home: [-200, -436],
    roamRadius: 10,
    isPiglet: true,
    followBoarId: 'boar-mom',
    bio: '好奇心爆棚的小野猪幼崽，圆滚滚的条纹背影是燕山林带独特风景。',
  },
  {
    id: 'boar-east-hill',
    name: '东山林间野猪',
    home: [245, -175],
    roamRadius: 18,
    scale: 1.08,
    bio: '出没于东区体育中心北侧燕山林缘的野猪，傍晚常在松林边悠闲觅食。',
  },
  {
    id: 'boar-museum',
    name: '后山坡野猪',
    home: [-118, -708],
    roamRadius: 14,
    scale: 1.06,
    bio: '栖息在“两弹一星”纪念馆与后山观景台之间山林斜坡上的原生野猪。',
  },
];

export const WILDLIFE_SNAKES = [
  {
    id: 'snake-redband-eco',
    name: '赤链蛇',
    species: 'redband',
    home: [-209, -417],
    roamRadius: 8,
    radius: 0.092,
    segLen: 0.29,
    bio: '红黑相间醒目环纹的赤链蛇，常在燕山林带与潮湿草丛间优雅S形穿行，见人会自动游走避让。',
  },
  {
    id: 'snake-green-west',
    name: '翠青蛇',
    species: 'green',
    home: [-202, -415],
    roamRadius: 9,
    radius: 0.086,
    segLen: 0.27,
    bio: '通体翠绿温顺的无毒小蛇（翠青蛇），常在雁栖湖草丛与松林间优雅穿行，以蚯蚓与昆虫为食。',
  },
  {
    id: 'snake-redband-west',
    name: '水塔赤链蛇',
    species: 'redband',
    home: [-268, -288],
    roamRadius: 11,
    radius: 0.088,
    segLen: 0.28,
    bio: '红黑相间醒目环纹的赤链蛇，常在纪念灯塔与果壳咖啡周边潮湿草丛活动，见人会自动游走避让。',
  },
  {
    id: 'snake-king-museum',
    name: '燕山王锦蛇（菜花蛇）',
    species: 'king',
    home: [-142, -718],
    roamRadius: 12,
    radius: 0.098,
    segLen: 0.30,
    bio: '俗称“菜花蛇”的华北大型无毒游蛇，是燕山鼠类天敌与校园生态平衡守护者。',
  },
  {
    id: 'snake-green-lake',
    name: '湖畔翠青蛇',
    species: 'green',
    home: [734, 212],
    roamRadius: 12,
    radius: 0.086,
    segLen: 0.27,
    bio: '栖息在雁栖湖畔木栈道草坡边的翡翠绿小蛇，晴天喜欢盘成一圈在暖阳下晒太阳。',
  },
  {
    id: 'snake-redband-east',
    name: '东林赤链蛇',
    species: 'redband',
    home: [262, -162],
    roamRadius: 12,
    radius: 0.088,
    segLen: 0.28,
    bio: '活动在东区体育中心北侧山林草坪间的赤链蛇，色彩鲜明，提醒路过同学留意脚下。',
  },
  {
    id: 'snake-king-south',
    name: '松林菜花蛇',
    species: 'king',
    home: [-238, 178],
    roamRadius: 10,
    radius: 0.092,
    segLen: 0.28,
    bio: '栖息在国际会议中心西侧绿林坡地的王锦蛇，安静优雅，保持安全距离观察即可。',
  },
];

export const WILDLIFE_GROUND_CROWS = [
  {
    id: 'crow-lawn-1',
    name: '大草坪乌鸦',
    home: [-112, 46],
    roamRadius: 10,
    scale: 1.15,
    bio: '国科大雁栖湖“原住民”大乌鸦！油亮黑羽，胆大机灵，最爱在西门大草坪蹦跶觅食、顺便围观下课同学。',
  },
  {
    id: 'crow-lawn-2',
    name: '钟塔巡逻乌鸦',
    home: [-106, 74],
    roamRadius: 10,
    scale: 1.1,
    bio: '常在钟塔与大草坪之间低空盘旋的大乌鸦，傍晚还会成群归巢发出响亮的“哑—哑—”声。',
  },
  {
    id: 'crow-eco-1',
    name: '燕山林带乌鸦',
    home: [-202, -418],
    roamRadius: 11,
    scale: 1.18,
    bio: '栖息在燕山生态林带的聪明乌鸦，常跟着野猪家族在林间草坪捡食松果与小虫。',
  },
  {
    id: 'crow-eco-2',
    name: '松林黑羽乌鸦',
    home: [-214, -424],
    roamRadius: 11,
    scale: 1.12,
    bio: '怀柔燕山常见的大嘴乌鸦，智商极高，遇到人靠近会扑棱翅膀低空滑翔到几米外继续观察。',
  },
  {
    id: 'crow-lighthouse',
    name: '水塔书吧乌鸦',
    home: [-248, -220],
    roamRadius: 9,
    scale: 1.14,
    bio: '爱停在纪念灯塔树冠与书吧广场上的大乌鸦，陪伴往来学子。',
  },
];

export class WildlifeManager {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.audio = new WildlifeAudioSynth();
    this.boars = [];
    this.snakes = [];
    this.groundCrows = [];
    this.skyCrows = [];
    this._spawnAll();
  }

  _spawnAll() {
    // 1. Spawn Wild Boars (Adults + Striped Piglets)
    WILDLIFE_BOARS.forEach((spec, idx) => {
      const mesh = buildWildBoar(spec);
      const y = this.physics.getGroundHeight(spec.home[0], spec.home[1], 10);
      mesh.position.set(spec.home[0], y, spec.home[1]);
      mesh.rotation.y = (idx * 1.4) % (Math.PI * 2);
      this.scene.add(mesh);

      this.boars.push({
        type: 'boar',
        ...spec,
        mesh,
        parts: mesh.userData.parts,
        position: mesh.position,
        yaw: mesh.rotation.y,
        state: idx % 2 === 0 ? 'forage' : 'roam',
        stateTimer: 3 + (idx % 4) * 2,
        target: new THREE.Vector3(spec.home[0], y, spec.home[1]),
        alertCooldown: 0,
        bubbleTimer: 0,
      });
    });

    // 2. Spawn Multi-Segment Sinuous Snakes
    WILDLIFE_SNAKES.forEach((spec, idx) => {
      const mesh = buildSnake(spec);
      const y = this.physics.getGroundHeight(spec.home[0], spec.home[1], 10);
      mesh.position.set(spec.home[0], y, spec.home[1]);
      this.scene.add(mesh);

      const yaw = (idx * 1.1) % (Math.PI * 2);
      // Initialize smooth trailing path history for realistic travelling S-wave slithering!
      const trail = [];
      for (let s = 0; s < 16; s++) {
        trail.push(new THREE.Vector3(
          spec.home[0] - Math.sin(yaw) * s * 0.22,
          y,
          spec.home[1] - Math.cos(yaw) * s * 0.22
        ));
      }

      this.snakes.push({
        type: 'snake',
        ...spec,
        mesh,
        parts: mesh.userData.parts,
        position: new THREE.Vector3(spec.home[0], y, spec.home[1]),
        yaw,
        phase: idx * 1.7,
        state: idx % 3 === 0 ? 'coil' : 'slither',
        stateTimer: 4 + (idx % 4) * 2.5,
        target: new THREE.Vector3(spec.home[0], y, spec.home[1]),
        trail,
        alertCooldown: 0,
        bubbleTimer: 0,
      });
    });

    // 3. Spawn Ground-Hopping Campus Crows (乌鸦)
    WILDLIFE_GROUND_CROWS.forEach((spec, idx) => {
      const mesh = buildCrow(spec);
      const y = this.physics.getGroundHeight(spec.home[0], spec.home[1], 10);
      mesh.position.set(spec.home[0], y, spec.home[1]);
      mesh.rotation.y = (idx * 1.6) % (Math.PI * 2);
      this.scene.add(mesh);

      this.groundCrows.push({
        type: 'crow',
        ...spec,
        mesh,
        parts: mesh.userData.parts,
        position: mesh.position,
        yaw: mesh.rotation.y,
        state: idx % 2 === 0 ? 'peck' : 'hop',
        stateTimer: 2 + (idx % 3) * 2,
        target: new THREE.Vector3(spec.home[0], y, spec.home[1]),
        flightTimer: 0,
        flightHeight: 0,
        alertCooldown: 0,
        bubbleTimer: 0,
      });
    });

    // 4. Spawn 12 Soaring & Circling Sky Crows (盘旋空中的雁栖湖乌鸦群!)
    const flockCenters = [
      [-110, 26, 48, 42],   // Circling over West Lawn, Library & Clock Tower
      [-205, 22, -420, 38], // Circling over Yanshan Ecology Woods
      [185, 28, -50, 48],   // Circling over East Sports Center & Auditorium
    ];
    for (let i = 0; i < 12; i++) {
      const fc = flockCenters[i % flockCenters.length];
      const mesh = buildCrow({ name: '盘旋乌鸦', scale: 1.25 + (i % 3) * 0.12 });
      mesh.userData.parts.legs.visible = false;
      this.scene.add(mesh);
      this.skyCrows.push({
        mesh,
        parts: mesh.userData.parts,
        cx: fc[0] + ((i % 4) - 1.5) * 14,
        cy: fc[1] + (i % 4) * 5.5,
        cz: fc[2] + ((i % 3) - 1) * 14,
        radius: fc[3] + (i % 5) * 8,
        speed: (0.26 + (i % 4) * 0.055) * (i % 2 === 0 ? 1 : -1),
        phase: i * 1.35,
      });
    }
  }

  _showBubble(animal, text, duration = 3.2) {
    const slot = animal.parts.bubbleSlot;
    while (slot.children.length > 0) {
      const old = slot.children.pop();
      old.material?.map?.dispose();
      old.material?.dispose();
    }
    slot.add(createAlertBubble(text));
    animal.bubbleTimer = duration;
  }

  getNearestWildlife(playerPos, maxDist = 8.5) {
    let best = null;
    let bestD = maxDist;
    for (const a of [...this.boars, ...this.snakes, ...this.groundCrows]) {
      const d = a.position.distanceTo(playerPos);
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  observeAnimal(animal) {
    if (!animal) return null;
    if (animal.type === 'boar') {
      this.audio.playBoarGrunt();
      this._showBubble(animal, '🐗 哼哧哼哧！请保持安全距离观赏~', 3.4);
    } else if (animal.type === 'crow') {
      this.audio.playCrowCaw();
      this._showBubble(animal, '🐦‍⬛ 哑—哑—！雁栖湖的天空归我管！', 3.4);
    } else {
      this.audio.playSnakeHiss();
      this._showBubble(animal, '🐍 嘶嘶~ 我是燕山生态小卫士！', 3.4);
    }
    const icon = animal.type === 'boar' ? '🐗' : animal.type === 'crow' ? '🐦‍⬛' : '🐍';
    return {
      title: `${icon} 生态观察：${animal.name}`,
      desc: animal.bio,
    };
  }

  getAllForMinimap() {
    return [
      ...this.boars.map((b) => ({ type: 'boar', x: b.position.x, z: b.position.z })),
      ...this.snakes.map((s) => ({ type: 'snake', x: s.position.x, z: s.position.z })),
      ...this.groundCrows.map((c) => ({ type: 'crow', x: c.position.x, z: c.position.z })),
    ];
  }

  _pickRoamTarget(animal) {
    const a = Math.random() * Math.PI * 2;
    const r = 2 + Math.random() * animal.roamRadius;
    const tx = animal.home[0] + Math.cos(a) * r;
    const tz = animal.home[1] + Math.sin(a) * r;
    const ty = this.physics.getGroundHeight(tx, tz, animal.position.y + 3);
    animal.target.set(tx, ty, tz);
  }

  update(dt, elapsed, playerPos) {
    // ================= 1. UPDATE WILD BOARS =================
    for (const boar of this.boars) {
      const { parts } = boar;
      const distP = playerPos ? boar.position.distanceTo(playerPos) : 999;
      parts.tag.visible = distP < 26;

      if (boar.alertCooldown > 0) boar.alertCooldown -= dt;
      if (boar.bubbleTimer > 0) {
        boar.bubbleTimer -= dt;
        if (boar.bubbleTimer <= 0) {
          while (parts.bubbleSlot.children.length > 0) {
            const old = parts.bubbleSlot.children.pop();
            old.material?.map?.dispose();
            old.material?.dispose();
          }
        }
      }

      let speed = 0;
      if (boar.followBoarId) {
        const mom = this.boars.find((b) => b.id === boar.followBoarId);
        if (mom) {
          const offsetA = boar.id.endsWith('1') ? 2.4 : -2.4;
          const desiredX = mom.position.x - Math.sin(mom.yaw + offsetA * 0.25) * 1.9;
          const desiredZ = mom.position.z - Math.cos(mom.yaw + offsetA * 0.25) * 1.9;
          const dx = desiredX - boar.position.x;
          const dz = desiredZ - boar.position.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.65) {
            boar.yaw = Math.atan2(dx, dz);
            speed = d > 3.5 ? 3.8 : 2.1;
            boar.state = 'roam';
          } else {
            boar.state = 'forage';
          }
        }
      } else if (distP < 4.5 && playerPos) {
        // Startled boar grunts & trots briskly away from player (keeping safe campus distance!)
        const awayX = boar.position.x - playerPos.x;
        const awayZ = boar.position.z - playerPos.z;
        boar.yaw = Math.atan2(awayX, awayZ);
        speed = 4.4;
        boar.state = 'flee';
        if (boar.alertCooldown <= 0) {
          boar.alertCooldown = 9.0;
          this.audio.playBoarGrunt();
          this._showBubble(boar, '🐗 哼哧！山林野猪出没，请保持距离！', 3.0);
        }
      } else {
        boar.stateTimer -= dt;
        if (boar.state === 'roam' || boar.state === 'flee') {
          const dx = boar.target.x - boar.position.x;
          const dz = boar.target.z - boar.position.z;
          if (Math.hypot(dx, dz) < 0.7 || boar.stateTimer <= 0) {
            boar.state = 'forage';
            boar.stateTimer = 3.5 + Math.random() * 4;
          } else {
            boar.yaw = Math.atan2(dx, dz);
            speed = 1.95;
          }
        } else if (boar.stateTimer <= 0) {
          this._pickRoamTarget(boar);
          boar.state = 'roam';
          boar.stateTimer = 5 + Math.random() * 5;
        }
      }

      if (speed > 0) {
        const nx = boar.position.x + Math.sin(boar.yaw) * speed * dt;
        const nz = boar.position.z + Math.cos(boar.yaw) * speed * dt;
        const res = this.physics.resolveHorizontal(nx, nz, boar.position.y, 0.55);
        const ny = this.physics.getGroundHeight(res.x, res.z, boar.position.y + 1.0);
        boar.position.set(res.x, ny, res.z);
      }

      let dyaw = boar.yaw - boar.mesh.rotation.y;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      boar.mesh.rotation.y += dyaw * Math.min(1, dt * 7);

      // Boar gait & rooting snout animation
      if (speed > 0.1) {
        const t = elapsed * (speed > 3 ? 13 : 8.5);
        parts.bodyGroup.position.y = 0.62 + Math.abs(Math.sin(t)) * 0.04;
        parts.headPivot.rotation.x = 0.14 + Math.sin(t) * 0.06;
        parts.legFL.rotation.x = Math.sin(t) * 0.55;
        parts.legBR.rotation.x = Math.sin(t) * 0.55;
        parts.legFR.rotation.x = -Math.sin(t) * 0.55;
        parts.legBL.rotation.x = -Math.sin(t) * 0.55;
        parts.tailPivot.rotation.z = Math.sin(t * 1.4) * 0.35;
      } else {
        // Rooting / foraging nose dip
        const rootAnim = Math.sin(elapsed * 4.5 + boar.home[0]);
        parts.bodyGroup.position.y = 0.60;
        parts.headPivot.rotation.x = 0.58 + rootAnim * 0.14;
        parts.headPivot.rotation.y = Math.sin(elapsed * 2.2) * 0.18;
        parts.legFL.rotation.x = 0;
        parts.legFR.rotation.x = 0;
        parts.legBL.rotation.x = 0;
        parts.legBR.rotation.x = 0;
        parts.tailPivot.rotation.z = Math.sin(elapsed * 3.5) * 0.22;
      }
    }

    // ================= 2. UPDATE SINUOUS 3D SNAKES =================
    for (const snake of this.snakes) {
      const { parts } = snake;
      const distP = playerPos ? snake.position.distanceTo(playerPos) : 999;
      parts.tag.visible = distP < 20;

      if (snake.alertCooldown > 0) snake.alertCooldown -= dt;
      if (snake.bubbleTimer > 0) {
        snake.bubbleTimer -= dt;
        if (snake.bubbleTimer <= 0) {
          while (parts.bubbleSlot.children.length > 0) {
            const old = parts.bubbleSlot.children.pop();
            old.material?.map?.dispose();
            old.material?.dispose();
          }
        }
      }

      let speed = 0;
      if (distP < 4.2 && playerPos) {
        // Gently hisses and slithers swiftly away into the grass!
        const awayX = snake.position.x - playerPos.x;
        const awayZ = snake.position.z - playerPos.z;
        snake.yaw = Math.atan2(awayX, awayZ);
        speed = 2.9;
        snake.state = 'slither';
        if (snake.alertCooldown <= 0) {
          snake.alertCooldown = 9.0;
          this.audio.playSnakeHiss();
          this._showBubble(snake, '🐍 嘶嘶~ 草丛小蛇出没，请注意脚下！', 3.0);
        }
      } else {
        snake.stateTimer -= dt;
        if (snake.state === 'slither') {
          const dx = snake.target.x - snake.position.x;
          const dz = snake.target.z - snake.position.z;
          if (Math.hypot(dx, dz) < 0.7 || snake.stateTimer <= 0) {
            snake.state = 'coil';
            snake.stateTimer = 4.0 + Math.random() * 4.5;
          } else {
            const desiredYaw = Math.atan2(dx, dz);
            let dy = desiredYaw - snake.yaw;
            while (dy > Math.PI) dy -= Math.PI * 2;
            while (dy < -Math.PI) dy += Math.PI * 2;
            snake.yaw += dy * Math.min(1, dt * 3.5);
            speed = 1.45;
          }
        } else if (snake.stateTimer <= 0) {
          this._pickRoamTarget(snake);
          snake.state = 'slither';
          snake.stateTimer = 6 + Math.random() * 6;
        }
      }

      // Move snake head + position all 12 segments in a smooth local S-curve or basking coil!
      if (speed > 0.05) {
        const wobbleYaw = snake.yaw + Math.sin(elapsed * 5.2 + snake.phase) * 0.42;
        const nx = snake.position.x + Math.sin(wobbleYaw) * speed * dt;
        const nz = snake.position.z + Math.cos(wobbleYaw) * speed * dt;
        const res = this.physics.resolveHorizontal(nx, nz, snake.position.y, 0.25);
        const ny = this.physics.getGroundHeight(res.x, res.z, snake.position.y + 0.8);
        snake.position.set(res.x, ny, res.z);
      }

      // Keep root anchored at snake.position, and animate segments smoothly relative to root!
      snake.mesh.position.copy(snake.position);
      snake.mesh.rotation.y = snake.yaw;

      const baseR = parts.baseRad;
      if (snake.state === 'coil') {
        // Basking spiral coil with subtly raised head!
        parts.segments.forEach((seg, i) => {
          if (i === 0) {
            seg.position.set(0.06, baseR + 0.14 + Math.sin(elapsed * 2.4 + snake.phase) * 0.02, 0.08);
            seg.rotation.set(-0.2, Math.sin(elapsed * 1.4 + snake.phase) * 0.25, 0);
          } else {
            const a = i * 0.62;
            const r = 0.12 + i * 0.032;
            seg.position.set(Math.cos(a) * r, baseR + 0.02, Math.sin(a) * r);
            seg.rotation.set(Math.PI / 2, 0, -a);
          }
        });
      } else {
        // Travelling sinusoidal S-wave slither!
        const freq = speed > 2.2 ? 9.5 : 5.5;
        const amp = 0.22;
        parts.segments.forEach((seg, i) => {
          const zOff = -i * parts.segLen;
          const wave = Math.sin(elapsed * freq - i * 0.65 + snake.phase) * amp * Math.min(1, 0.35 + i * 0.16);
          const dWave = Math.cos(elapsed * freq - i * 0.65 + snake.phase) * 0.45;
          seg.position.set(wave, baseR + (i === 0 ? 0.04 : 0.015), zOff);
          if (i === 0) {
            seg.rotation.set(-0.08, dWave * 0.5, 0);
          } else {
            seg.rotation.set(Math.PI / 2, 0, -dWave);
          }
        });
      }

      // Flickering forked red tongue bursts!
      const flick = Math.sin(elapsed * 4.2 + snake.phase * 2.1);
      parts.tongue.visible = flick > 0.45;
      parts.tongue.scale.z = 0.7 + Math.max(0, flick) * 0.6;
    }

    // ================= 3. UPDATE GROUND-HOPPING CAMPUS CROWS =================
    for (const crow of this.groundCrows) {
      const { parts } = crow;
      const distP = playerPos ? crow.position.distanceTo(playerPos) : 999;
      parts.tag.visible = distP < 22;

      if (crow.alertCooldown > 0) crow.alertCooldown -= dt;
      if (crow.bubbleTimer > 0) {
        crow.bubbleTimer -= dt;
        if (crow.bubbleTimer <= 0) {
          while (parts.bubbleSlot.children.length > 0) {
            const old = parts.bubbleSlot.children.pop();
            old.material?.map?.dispose();
            old.material?.dispose();
          }
        }
      }

      if (crow.flightTimer > 0) {
        // Short startling swoop arc away from player!
        crow.flightTimer -= dt;
        const frac = 1 - Math.max(0, crow.flightTimer) / 1.8;
        const arcH = Math.sin(frac * Math.PI) * 3.4;
        const nx = crow.position.x + Math.sin(crow.yaw) * 6.5 * dt;
        const nz = crow.position.z + Math.cos(crow.yaw) * 6.5 * dt;
        const res = this.physics.resolveHorizontal(nx, nz, crow.position.y, 0.25);
        const gy = this.physics.getGroundHeight(res.x, res.z, crow.position.y + 4);
        crow.position.set(res.x, gy + arcH, res.z);
        crow.mesh.rotation.y = crow.yaw;

        const flap = Math.sin(elapsed * 18) * 0.72;
        parts.wingL.rotation.set(0, 0, flap);
        parts.wingR.rotation.set(0, 0, -flap);
        parts.legs.visible = false;
        parts.headPivot.rotation.set(-0.1, 0, 0);
        continue;
      }

      parts.legs.visible = true;
      if (distP < 3.6 && playerPos) {
        // Caw & flap into a graceful short swoop!
        const awayX = crow.position.x - playerPos.x;
        const awayZ = crow.position.z - playerPos.z;
        crow.yaw = Math.atan2(awayX, awayZ);
        crow.flightTimer = 1.8;
        if (crow.alertCooldown <= 0) {
          crow.alertCooldown = 8.0;
          this.audio.playCrowCaw();
          this._showBubble(crow, '🐦‍⬛ 哑—哑—！飞走啦！', 2.6);
        }
        continue;
      }

      crow.stateTimer -= dt;
      if (crow.state === 'hop') {
        const dx = crow.target.x - crow.position.x;
        const dz = crow.target.z - crow.position.z;
        if (Math.hypot(dx, dz) < 0.5 || crow.stateTimer <= 0) {
          crow.state = 'peck';
          crow.stateTimer = 2.5 + Math.random() * 3.5;
        } else {
          crow.yaw = Math.atan2(dx, dz);
          const nx = crow.position.x + Math.sin(crow.yaw) * 1.45 * dt;
          const nz = crow.position.z + Math.cos(crow.yaw) * 1.45 * dt;
          const res = this.physics.resolveHorizontal(nx, nz, crow.position.y, 0.25);
          const gy = this.physics.getGroundHeight(res.x, res.z, crow.position.y + 1);
          const hop = Math.abs(Math.sin(elapsed * 9.5 + crow.home[0])) * 0.16;
          crow.position.set(res.x, gy + hop, res.z);
          parts.wingL.rotation.set(0, 0.25, -1.12);
          parts.wingR.rotation.set(0, -0.25, 1.12);
          parts.headPivot.rotation.set(0.08, Math.sin(elapsed * 5) * 0.2, 0);
        }
      } else {
        // Bold pecking & curious head-tilting on the lawn
        const gy = this.physics.getGroundHeight(crow.position.x, crow.position.z, crow.position.y + 1);
        crow.position.y = gy;
        const peck = Math.sin(elapsed * 5.2 + crow.home[1]);
        parts.headPivot.rotation.set(peck > 0.5 ? 0.85 : 0.05, Math.sin(elapsed * 2.1) * 0.35, 0);
        parts.wingL.rotation.set(0, 0.32, -1.24);
        parts.wingR.rotation.set(0, -0.32, 1.24);
        if (crow.stateTimer <= 0) {
          this._pickRoamTarget(crow);
          crow.state = 'hop';
          crow.stateTimer = 3.5 + Math.random() * 4;
        }
      }

      let dyaw = crow.yaw - crow.mesh.rotation.y;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      crow.mesh.rotation.y += dyaw * Math.min(1, dt * 8);
    }

    // ================= 4. UPDATE SOARING & CIRCLING SKY CROWS =================
    for (const sc of this.skyCrows) {
      const a = elapsed * sc.speed + sc.phase;
      const nx = sc.cx + Math.cos(a) * sc.radius;
      const nz = sc.cz + Math.sin(a) * sc.radius * 0.82;
      const ny = sc.cy + Math.sin(a * 2.0 + sc.phase) * 2.8;
      sc.mesh.position.set(nx, ny, nz);

      // Face tangent along circular flight path + bank slightly into the turn!
      const dx = -Math.sin(a) * sc.speed * sc.radius;
      const dz = Math.cos(a) * sc.speed * sc.radius * 0.82;
      sc.mesh.rotation.y = Math.atan2(dx, dz);
      sc.mesh.rotation.z = sc.speed > 0 ? 0.22 : -0.22;

      // Alternate between strong wing flaps and smooth soaring glides!
      const glideCycle = Math.sin(elapsed * 0.9 + sc.phase);
      const flap = glideCycle > -0.15 ? Math.sin(elapsed * 11 + sc.phase) * 0.62 : 0.08;
      sc.parts.wingL.rotation.set(0, 0, flap);
      sc.parts.wingR.rotation.set(0, 0, -flap);
    }
  }
}
