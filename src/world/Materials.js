import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTex(canvas, repeatX = 1, repeatY = 1, isSRGB = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Authentic UCAS fine terracotta face-brick PBR material (subtle refined mortar, NOT noisy cartoon bricks!)
 */
function createBrickMaterial(baseHex = '#a84b31', mortarHex = '#8c4430', repeatX = 4, repeatY = 2) {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const roughC = makeCanvas(w, h);
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  dCtx.fillStyle = mortarHex;
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#5a5a5a';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#e5e5e5';
  rCtx.fillRect(0, 0, w, h);

  const baseCol = new THREE.Color(baseHex);
  const rows = 24;
  const cols = 10;
  const bh = h / rows;
  const bw = w / cols;
  const mortar = 1.6;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const n = hash2(c + 13, r + 7);
      const n2 = hash2(c * 3.1, r * 5.7);

      const col = baseCol.clone();
      col.offsetHSL((n - 0.5) * 0.015, (n2 - 0.5) * 0.05, (n - 0.5) * 0.045);
      dCtx.fillStyle = `#${col.getHexString()}`;
      dCtx.fillRect(x + mortar, y + mortar, bw - mortar * 2, bh - mortar * 2);

      const bv = Math.floor(205 + (n - 0.5) * 22);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + mortar, y + mortar, bw - mortar * 2, bh - mortar * 2);

      const rv = Math.floor(185 + (n2 - 0.5) * 25);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + mortar, y + mortar, bw - mortar * 2, bh - mortar * 2);
    }
  }

  // Subtle architectural stone/clay micro-grain
  for (let i = 0; i < 3200; i++) {
    const gx = Math.floor(hash2(i, 2.3) * w);
    const gy = Math.floor(hash2(i, 6.1) * h);
    dCtx.fillStyle = hash2(i, 9.2) > 0.5 ? 'rgba(255,235,220,0.03)' : 'rgba(35,12,5,0.04)';
    dCtx.fillRect(gx, gy, 2, 2);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTex(diffC, repeatX, repeatY, true),
    bumpMap: finalizeTex(bumpC, repeatX, repeatY, false),
    bumpScale: 0.028,
    roughnessMap: finalizeTex(roughC, repeatX, repeatY, false),
    roughness: 0.84,
    metalness: 0.02,
  });
}

/**
 * Large-format architectural limestone / travertine slabs (exact UCAS Library facade look!)
 */
function createStoneMaterial(baseHex = '#dbd4c6', seamHex = '#a8a091', cols = 4, rows = 8, repeatX = 2, repeatY = 2) {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  dCtx.fillStyle = seamHex;
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#555555';
  bCtx.fillRect(0, 0, w, h);

  const baseCol = new THREE.Color(baseHex);
  const pw = w / cols;
  const ph = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = hash2(c + 5, r + 17);
      const col = baseCol.clone().offsetHSL(0, (n - 0.5) * 0.018, (n - 0.5) * 0.025);
      dCtx.fillStyle = `#${col.getHexString()}`;
      dCtx.fillRect(c * pw + 1.5, r * ph + 1.5, pw - 3, ph - 3);

      const bv = Math.floor(220 + (n - 0.5) * 14);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(c * pw + 1.5, r * ph + 1.5, pw - 3, ph - 3);
    }
  }

  for (let i = 0; i < 2800; i++) {
    const gx = Math.floor(hash2(i, 1.3) * w);
    const gy = Math.floor(hash2(i, 7.7) * h);
    dCtx.fillStyle = hash2(i, 3.9) > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(65,58,48,0.035)';
    dCtx.fillRect(gx, gy, 2, 2);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTex(diffC, repeatX, repeatY, true),
    bumpMap: finalizeTex(bumpC, repeatX, repeatY, false),
    bumpScale: 0.02,
    roughness: 0.78,
    metalness: 0.02,
  });
}

/**
 * Coffered acoustic grid ceiling (Library giant archway ceiling!)
 */
function createCofferedCeilingMaterial() {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9c9586';
  ctx.fillRect(0, 0, w, h);
  const grid = 8;
  const step = w / grid;
  for (let r = 0; r < grid; r++) {
    for (let col = 0; col < grid; col++) {
      ctx.fillStyle = '#d4cbb9';
      ctx.fillRect(col * step + 3, r * step + 3, step - 6, step - 6);
      // Recessed downlight every 4th tile
      if (r % 4 === 1 && col % 4 === 1) {
        ctx.fillStyle = '#fff5dc';
        ctx.fillRect(col * step + step * 0.35, r * step + step * 0.42, step * 0.3, step * 0.16);
      }
    }
  }
  return new THREE.MeshStandardMaterial({
    map: finalizeTex(c, 3, 2, true),
    roughness: 0.85,
  });
}

/**
 * Realistic multi-tone reflective architectural curtain-wall glass (matching Teaching 1 & Library!)
 * Features subtle per-pane sky tint variation, crisp slim dark mullions, and warm night illumination!
 */
function createCurtainWallMaterial(tintHex = '#37586c', mullionHex = '#1b222a', cols = 6, rows = 6, repeatX = 1, repeatY = 1) {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const emisC = makeCanvas(w, h);
  const roughC = makeCanvas(w, h);
  const dCtx = diffC.getContext('2d');
  const eCtx = emisC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  dCtx.fillStyle = mullionHex;
  dCtx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#b0b0b0';
  rCtx.fillRect(0, 0, w, h);

  const tint = new THREE.Color(tintHex);
  const pw = w / cols;
  const ph = h / rows;
  const frame = 3.5;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = hash2(c * 3.7 + 5, r * 5.3 + 11);
      const n2 = hash2(c * 1.9 + 2, r * 2.7 + 4);
      const x = c * pw + frame;
      const y = r * ph + frame;
      const gw = pw - frame * 2;
      const gh = ph - frame * 2;

      // Notice in real UCAS Teaching 1 & Library: some panes reflect pale sky, some look deep slate-teal!
      const isSpandrel = r % 3 === 2;
      const lShift = isSpandrel ? -0.10 : (n > 0.68 ? 0.14 : (n < 0.3 ? -0.07 : 0.02));
      const grad = dCtx.createLinearGradient(x, y, x, y + gh);
      const topCol = tint.clone().offsetHSL((n2 - 0.5) * 0.02, 0.02, lShift + 0.04);
      const botCol = tint.clone().offsetHSL((n2 - 0.5) * 0.02, -0.02, lShift - 0.05);
      grad.addColorStop(0, `#${topCol.getHexString()}`);
      grad.addColorStop(1, `#${botCol.getHexString()}`);
      dCtx.fillStyle = grad;
      dCtx.fillRect(x, y, gw, gh);

      // Subtle interior floor slab / blind silhouette
      if (!isSpandrel && n2 > 0.55) {
        dCtx.fillStyle = 'rgba(215, 228, 236, 0.14)';
        dCtx.fillRect(x, y, gw, gh * 0.35);
      }

      rCtx.fillStyle = isSpandrel ? '#383838' : '#141414';
      rCtx.fillRect(x, y, gw, gh);

      // Night interior study-room illumination
      if (!isSpandrel && n > 0.42) {
        const warm = n > 0.72 ? '#ffe5b0' : '#ffcf86';
        const eGrad = eCtx.createLinearGradient(x, y, x, y + gh);
        eGrad.addColorStop(0, warm);
        eGrad.addColorStop(0.75, '#cc9049');
        eGrad.addColorStop(1, '#4c3015');
        eCtx.fillStyle = eGrad;
        eCtx.fillRect(x + 2, y + 2, gw - 4, gh - 4);
      }
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTex(diffC, repeatX, repeatY, true),
    roughnessMap: finalizeTex(roughC, repeatX, repeatY, false),
    emissive: new THREE.Color('#ffcf87'),
    emissiveMap: finalizeTex(emisC, repeatX, repeatY, true),
    emissiveIntensity: 0.04,
    roughness: 0.14,
    metalness: 0.34,
    envMapIntensity: 1.55,
  });
}

function createStandingSeamRoof(baseHex = '#ad492d', repeatX = 8, repeatY = 3) {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  dCtx.fillStyle = baseHex;
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, w, h);

  const ribs = 20;
  const step = w / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * step;
    dCtx.fillStyle = 'rgba(255,255,255,0.11)';
    dCtx.fillRect(x, 0, 2.5, h);
    dCtx.fillStyle = 'rgba(0,0,0,0.22)';
    dCtx.fillRect(x + 2.5, 0, 2.5, h);
    bCtx.fillStyle = '#ffffff';
    bCtx.fillRect(x, 0, 3, h);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(x + 3, 0, 3, h);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTex(diffC, repeatX, repeatY, true),
    bumpMap: finalizeTex(bumpC, repeatX, repeatY, false),
    bumpScale: 0.05,
    roughness: 0.48,
    metalness: 0.32,
  });
}

function createTimberMaterial(baseHex = '#a66238', repeatX = 3, repeatY = 2) {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  const base = new THREE.Color(baseHex);
  const slats = 16;
  const sw = w / slats;
  for (let i = 0; i < slats; i++) {
    const n = hash2(i + 2, 9.1);
    const col = base.clone().offsetHSL(0, (n - 0.5) * 0.05, (n - 0.5) * 0.06);
    dCtx.fillStyle = `#${col.getHexString()}`;
    dCtx.fillRect(i * sw + 2, 0, sw - 4, h);
    dCtx.fillStyle = '#472a18';
    dCtx.fillRect(i * sw, 0, 2, h);

    bCtx.fillStyle = '#dcdcdc';
    bCtx.fillRect(i * sw + 2, 0, sw - 4, h);
    bCtx.fillStyle = '#252525';
    bCtx.fillRect(i * sw, 0, 2, h);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTex(diffC, repeatX, repeatY, true),
    bumpMap: finalizeTex(bumpC, repeatX, repeatY, false),
    bumpScale: 0.035,
    roughness: 0.66,
    metalness: 0.04,
  });
}

/**
 * Realistic smooth campus asphalt road (matching scout 04 & 02 grey-slate asphalt + crisp white dashed stripes)
 */
function createRoadMaterial(hasDoubleCenter = false, repeatX = 1, repeatY = 18) {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  dCtx.fillStyle = '#565d66';
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  for (let i = 0; i < 6500; i++) {
    const x = Math.floor(hash2(i, 2.7) * w);
    const y = Math.floor(hash2(i, 8.3) * h);
    const v = Math.floor(76 + hash2(i, 5.1) * 24);
    dCtx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    dCtx.fillRect(x, y, 2, 2);
    const bv = Math.floor(110 + hash2(i, 9.7) * 40);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  // Crisp edge lines
  dCtx.fillStyle = 'rgba(242, 245, 248, 0.85)';
  dCtx.fillRect(16, 0, 7, h);
  dCtx.fillRect(w - 23, 0, 7, h);

  if (hasDoubleCenter) {
    dCtx.fillStyle = '#e0b243';
    dCtx.fillRect(w / 2 - 8, 0, 5, h);
    dCtx.fillRect(w / 2 + 3, 0, 5, h);
    dCtx.fillStyle = 'rgba(242, 245, 248, 0.8)';
    for (let y = 20; y < h; y += 128) {
      dCtx.fillRect(w * 0.26, y, 6, 68);
      dCtx.fillRect(w * 0.74, y, 6, 68);
    }
  } else {
    dCtx.fillStyle = 'rgba(242, 245, 248, 0.85)';
    for (let y = 24; y < h; y += 128) {
      dCtx.fillRect(w / 2 - 4, y, 8, 66);
    }
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTex(diffC, repeatX, repeatY, true),
    bumpMap: finalizeTex(bumpC, repeatX, repeatY, false),
    bumpScale: 0.018,
    roughness: 0.86,
    metalness: 0.02,
  });
}

/**
 * Authentic UCAS Library Plaza rose-terracotta stone slabs with white-stone divider bands (see scout 03!)
 */
function createPlazaMaterial(baseHex = '#cfa99b', repeatX = 12, repeatY = 10) {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  dCtx.fillStyle = '#ab877a';
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, w, h);

  const base = new THREE.Color(baseHex);
  const grid = 6;
  const step = w / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const n = hash2(c * 4.7, r * 3.1);
      const col = base.clone().offsetHSL(0, (n - 0.5) * 0.025, (n - 0.5) * 0.03);
      dCtx.fillStyle = `#${col.getHexString()}`;
      dCtx.fillRect(c * step + 1.5, r * step + 1.5, step - 3, step - 3);
      bCtx.fillStyle = '#d4d4d4';
      bCtx.fillRect(c * step + 1.5, r * step + 1.5, step - 3, step - 3);
    }
  }
  // Iconic pale granite structural band across plaza tiles
  dCtx.fillStyle = '#ddd4c8';
  dCtx.fillRect(0, 0, w, 12);

  return new THREE.MeshStandardMaterial({
    map: finalizeTex(diffC, repeatX, repeatY, true),
    bumpMap: finalizeTex(bumpC, repeatX, repeatY, false),
    bumpScale: 0.016,
    roughness: 0.82,
    metalness: 0.02,
  });
}

/**
 * Refined natural sage-green campus lawn (smooth, NOT noisy pixel squares!)
 */
function createGrassMaterial(baseHex = '#749458', repeatX = 22, repeatY = 22) {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const dCtx = diffC.getContext('2d');

  dCtx.fillStyle = baseHex;
  dCtx.fillRect(0, 0, w, h);

  const base = new THREE.Color(baseHex);
  for (let i = 0; i < 6000; i++) {
    const x = Math.floor(hash2(i, 1.1) * w);
    const y = Math.floor(hash2(i, 4.9) * h);
    const n = hash2(i, 8.7);
    const col = base.clone().offsetHSL((n - 0.5) * 0.025, (n - 0.5) * 0.06, (n - 0.5) * 0.06);
    dCtx.fillStyle = `#${col.getHexString()}`;
    dCtx.fillRect(x, y, 2, 4);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTex(diffC, repeatX, repeatY, true),
    roughness: 0.94,
    metalness: 0.0,
  });
}

export function createSignMaterial(text, {
  subtext = '',
  bg = '#242b35',
  fg = '#f4d58d',
  width = 512,
  height = 128,
  fontSize = 54,
  vertical = false,
  transparent = false,
  serif = false,
} = {}) {
  const c = makeCanvas(width, height);
  const ctx = c.getContext('2d');

  if (!transparent) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const family = serif
    ? '"KaiTi", "STKaiti", "Songti SC", "SimSun", serif'
    : '"PingFang SC", "Microsoft YaHei", sans-serif';

  if (vertical) {
    ctx.font = `700 ${fontSize}px ${family}`;
    const chars = [...text];
    const step = (height - 32) / Math.max(1, chars.length);
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, width / 2, 16 + step * (idx + 0.5));
    });
  } else {
    ctx.font = `700 ${fontSize}px ${family}`;
    if (subtext) {
      ctx.fillText(text, width / 2, height * 0.42);
      ctx.font = `600 ${Math.round(fontSize * 0.34)}px "Segoe UI", sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText(subtext, width / 2, height * 0.78);
    } else {
      ctx.fillText(text, width / 2, height * 0.52);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map: tex,
    transparent,
    roughness: 0.35,
    metalness: 0.25,
  });
}

/**
 * Vertical striated natural granite gneiss rock material (花岗片麻岩 — exact West Gate boulder texture!)
 */
function createGraniteGneissMaterial() {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  dCtx.fillStyle = '#9b978f';
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Vertical gneiss mineral striations (matching gate_front.png!)
  for (let x = 0; x < w; x += 2) {
    const n1 = Math.sin(x * 0.08) * 0.5 + Math.sin(x * 0.23 + 1.4) * 0.3 + hash2(x, 3.1) * 0.2;
    const base = Math.floor(136 + n1 * 42);
    dCtx.fillStyle = `rgb(${base + 4},${base + 2},${base - 2})`;
    dCtx.fillRect(x, 0, 2, h);
    const bv = Math.floor(110 + n1 * 70);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, 2, h);
  }
  // Vertical mineral veins & weathering streaks
  for (let i = 0; i < 420; i++) {
    const vx = hash2(i, 1.7) * w;
    const vy = hash2(i, 4.3) * h;
    const vw = 2 + hash2(i, 7.1) * 6;
    const vh = 40 + hash2(i, 9.3) * 190;
    const dark = hash2(i, 2.9) > 0.45;
    dCtx.fillStyle = dark ? 'rgba(62,59,54,0.18)' : 'rgba(225,220,212,0.16)';
    dCtx.fillRect(vx, vy, vw, vh);
    bCtx.fillStyle = dark ? 'rgba(40,40,40,0.28)' : 'rgba(225,225,225,0.25)';
    bCtx.fillRect(vx, vy, vw, vh);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTex(diffC, 2, 1, true),
    bumpMap: finalizeTex(bumpC, 2, 1, false),
    bumpScale: 0.08,
    roughness: 0.9,
    metalness: 0.02,
  });
}

/**
 * Authentic Chinese Academy of Sciences (中国科学院) circular blue-and-white atomic star emblem!
 */
export function createCasEmblemMaterial() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;

  ctx.clearRect(0, 0, 512, 512);
  // White bevel border
  ctx.fillStyle = '#f2f5f9';
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  // Ultramarine CAS outer ring
  ctx.fillStyle = '#1b55a4';
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.fill();

  // White inner circle
  ctx.fillStyle = '#f6f8fb';
  ctx.beginPath();
  ctx.arc(cx, cy, 166, 0, Math.PI * 2);
  ctx.fill();

  // Inner blue gear/atomic 6-pointed star motif (iconic CAS emblem!)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#1b55a4';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    // Stylized atomic lobe petal
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.bezierCurveTo(32, -45, 36, -110, 0, -138);
    ctx.bezierCurveTo(-36, -110, -32, -45, 0, -18);
    ctx.fill();
    // White dot inside each petal
    ctx.fillStyle = '#f6f8fb';
    ctx.beginPath();
    ctx.arc(0, -96, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b55a4';
    ctx.restore();
  }
  // Center white nucleus
  ctx.fillStyle = '#f6f8fb';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b55a4';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Top curved Chinese text "中 国 科 学 院"
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px "KaiTi", "STKaiti", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const topChars = ['中', '国', '科', '学', '院'];
  topChars.forEach((ch, idx) => {
    const a = -Math.PI / 2 + (idx - 2) * 0.36;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });

  // Bottom curved English text "CHINESE ACADEMY OF SCIENCES"
  ctx.font = '700 20px "Segoe UI", sans-serif';
  const botText = 'CHINESE ACADEMY OF SCIENCES';
  for (let i = 0; i < botText.length; i++) {
    const frac = i / (botText.length - 1) - 0.5;
    const a = Math.PI / 2 - frac * 2.15;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
    ctx.rotate(a - Math.PI / 2);
    ctx.fillText(botText[i], 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    roughness: 0.35,
    metalness: 0.15,
  });
}

/**
 * Real-time ticking Clock Tower square dial (matching clock_top.png — crisp modern white dial with bold 12/3/6/9 & hour dots!)
 */
export function createLiveClockFace() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const drawClock = () => {
    const now = new Date();
    const cx = 128;
    const cy = 128;
    ctx.fillStyle = '#ece9e1';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#24272c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();

    // Bold 12 / 3 / 6 / 9 numerals + black hour dots (matching clock_top.png!)
    ctx.fillStyle = '#1e2126';
    ctx.font = '700 32px "Segoe UI", "Arial", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labels = { 0: '12', 3: '3', 6: '6', 9: '9' };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      if (labels[i]) {
        ctx.fillText(labels[i], cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
      } else {
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 88, cy + Math.sin(a) * 88, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const sec = now.getSeconds();
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;

    const ha = (hr / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#1b1d20';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ha) * 54, cy + Math.sin(ha) * 54);
    ctx.stroke();

    const ma = (min / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ma) * 80, cy + Math.sin(ma) * 80);
    ctx.stroke();

    const sa = (sec / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#c43627';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sa) * 88, cy + Math.sin(sa) * 88);
    ctx.stroke();

    ctx.fillStyle = '#1b1d20';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    tex.needsUpdate = true;
  };

  drawClock();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color('#fff1cf'),
    emissiveMap: tex,
    emissiveIntensity: 0.08,
    roughness: 0.4,
  });

  return { material: mat, update: drawClock };
}

export function createCampusMaterials() {
  const glassMain = createCurtainWallMaterial('#385a6f', '#1a2129', 6, 6, 1, 1);
  const glassTall = createCurtainWallMaterial('#2d4d61', '#181f27', 4, 8, 1, 1);
  const glassWarm = createCurtainWallMaterial('#4c5c66', '#231f1b', 4, 4, 1, 1);
  const glassNordic = createCurtainWallMaterial('#395b70', '#1d242b', 6, 4, 2, 1);

  const lampGlow = new THREE.MeshStandardMaterial({
    color: '#fff6de',
    emissive: new THREE.Color('#ffcf78'),
    emissiveIntensity: 0.12,
    roughness: 0.2,
  });
  const beaconGlow = new THREE.MeshStandardMaterial({
    color: '#dcebf0',
    emissive: new THREE.Color('#ffbe5e'),
    emissiveIntensity: 0.3,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88,
  });

  const liveClock = createLiveClockFace();

  return {
    brick: createBrickMaterial('#b25236', '#8d432e', 5, 2),
    brickFine: createBrickMaterial('#a84a2f', '#873f2a', 3, 2),
    brickDark: createBrickMaterial('#98422b', '#7a3724', 4, 3),
    brickDorm: createBrickMaterial('#b4593d', '#944b35', 5, 3),
    copperLouver: new THREE.MeshStandardMaterial({ color: '#9e532b', roughness: 0.56, metalness: 0.16 }),
    terracottaHead: new THREE.MeshStandardMaterial({ color: '#cc6f4c', roughness: 0.72, metalness: 0.02 }),

    stoneLight: createStoneMaterial('#dcd5c6', '#b7afa0', 4, 6, 2, 2),
    stoneWarm: createStoneMaterial('#d0c8b8', '#aba292', 4, 6, 2, 2),
    stoneGrey: createStoneMaterial('#8f9499', '#6e7378', 4, 6, 2, 2),
    stoneDark: createStoneMaterial('#3c4148', '#2a2e34', 4, 6, 2, 2),
    concrete: createStoneMaterial('#c9c5bc', '#a8a49c', 2, 2, 3, 3),
    cofferedCeiling: createCofferedCeilingMaterial(),

    plasterWhite: new THREE.MeshStandardMaterial({ color: '#ebe7de', roughness: 0.78 }),
    graniteBoulder: createGraniteGneissMaterial(),
    casEmblem: createCasEmblemMaterial(),

    glassMain,
    glassTall,
    glassWarm,
    glassNordic,
    glassClear: new THREE.MeshPhysicalMaterial({
      color: '#a9cadc',
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: 0.42,
      envMapIntensity: 1.5,
    }),
    glassFrosted: new THREE.MeshPhysicalMaterial({
      color: '#cfdce3',
      roughness: 0.35,
      metalness: 0.08,
      transparent: true,
      opacity: 0.72,
    }),

    roofRedMetal: createStandingSeamRoof('#b04d31', 8, 3),
    roofGrey: new THREE.MeshStandardMaterial({ color: '#787e85', roughness: 0.85, metalness: 0.08 }),
    roofBlueGrey: new THREE.MeshStandardMaterial({ color: '#5c6e7d', roughness: 0.75, metalness: 0.18 }),
    timber: createTimberMaterial('#ae784b', 3, 2),
    timberDark: createTimberMaterial('#754a2c', 2, 2),

    steelDark: new THREE.MeshStandardMaterial({ color: '#282f37', roughness: 0.42, metalness: 0.68 }),
    steelLight: new THREE.MeshStandardMaterial({ color: '#cfd5dc', roughness: 0.35, metalness: 0.62 }),
    steelRed: new THREE.MeshStandardMaterial({ color: '#cf643c', roughness: 0.38, metalness: 0.42 }),
    ucasBlue: new THREE.MeshStandardMaterial({ color: '#1b5091', roughness: 0.42, metalness: 0.15 }),
    gold: new THREE.MeshStandardMaterial({ color: '#d4ac54', roughness: 0.32, metalness: 0.78 }),
    sofaCoral: new THREE.MeshStandardMaterial({ color: '#d97059', roughness: 0.85 }),

    roadMain: createRoadMaterial(true, 1, 24),
    roadCampus: createRoadMaterial(false, 1, 14),
    roadCampusH: createRoadMaterial(false, 1, 10),
    plazaRose: createPlazaMaterial('#cfa99b', 14, 12),
    plazaGrey: createPlazaMaterial('#c8c6be', 10, 10),
    walkway: createPlazaMaterial('#dad5ca', 8, 8),
    grass: createGrassMaterial('#759458', 24, 24),
    grassCourtyard: createGrassMaterial('#7da05c', 8, 8),
    trackRed: new THREE.MeshStandardMaterial({ color: '#bc5244', roughness: 0.86 }),
    turfGreen: createGrassMaterial('#4a8d4d', 6, 10),
    courtBlue: new THREE.MeshStandardMaterial({ color: '#3975a8', roughness: 0.78 }),
    courtRed: new THREE.MeshStandardMaterial({ color: '#bc5749', roughness: 0.78 }),
    water: new THREE.MeshPhysicalMaterial({
      color: '#256c8c',
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.75,
      transparent: true,
      opacity: 0.9,
    }),

    lampGlow,
    beaconGlow,
    liveClock,

    nightWindowMats: [glassMain, glassTall, glassWarm, glassNordic],
    nightLampMats: [lampGlow, beaconGlow, liveClock.material],
    nightSignMats: [],
  };
}
