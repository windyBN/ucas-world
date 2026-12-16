import * as THREE from 'three';

/**
 * Loads the official UCAS transparent Guo Moruo calligraphy + CAS emblem PNG (/textures/ucas_official_logo.png)
 * and produces razor-sharp tinted Three.js materials for:
 *  1. West Gate Boulder horizontal vermilion Guo Moruo calligraphy 「中国科学院大学」
 *  2. Clock Tower vertical ultramarine Guo Moruo calligraphy 「中国科学院大学」
 *  3. Clock Tower official circular blue-and-white CAS 6-petal emblem
 */
export function createOfficialCalligraphyMaterials(mats = null) {
  // 1. Horizontal Vermilion Calligraphy (West Gate Boulder)
  const hCanvas = document.createElement('canvas');
  hCanvas.width = 1024;
  hCanvas.height = 240;
  const hTex = new THREE.CanvasTexture(hCanvas);
  hTex.colorSpace = THREE.SRGBColorSpace;
  hTex.anisotropy = 8;

  // 2. Vertical Ultramarine Calligraphy (44m Clock Tower South & East faces) + dedicated Night LED Emissive Map!
  const vCanvas = document.createElement('canvas');
  vCanvas.width = 256;
  vCanvas.height = 1536;
  const vTex = new THREE.CanvasTexture(vCanvas);
  vTex.colorSpace = THREE.SRGBColorSpace;
  vTex.anisotropy = 8;

  const vEmitCanvas = document.createElement('canvas');
  vEmitCanvas.width = 256;
  vEmitCanvas.height = 1536;
  const vEmitTex = new THREE.CanvasTexture(vEmitCanvas);
  vEmitTex.colorSpace = THREE.SRGBColorSpace;
  vEmitTex.anisotropy = 8;

  // 3. Official Circular CAS 6-petal Emblem (44m Clock Tower)
  const eCanvas = document.createElement('canvas');
  eCanvas.width = 512;
  eCanvas.height = 512;
  const eTex = new THREE.CanvasTexture(eCanvas);
  eTex.colorSpace = THREE.SRGBColorSpace;
  eTex.anisotropy = 8;

  // 4. Horizontal White Official Guo Moruo Calligraphy + CAS Emblem on Dark Slate (East Gate & Signs)
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 1024;
  wCanvas.height = 240;
  const wTex = new THREE.CanvasTexture(wCanvas);
  wTex.colorSpace = THREE.SRGBColorSpace;
  wTex.anisotropy = 8;

  // Fallback brush render before image finishes loading
  const drawFallback = () => {
    const hctx = hCanvas.getContext('2d');
    hctx.clearRect(0, 0, hCanvas.width, hCanvas.height);
    hctx.fillStyle = '#b42318';
    hctx.font = '700 120px "STXingkai", "FZShuTi", "KaiTi", serif';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    hctx.fillText('中国科学院大学', 512, 120);
    hTex.needsUpdate = true;

    const vctx = vCanvas.getContext('2d');
    vctx.clearRect(0, 0, vCanvas.width, vCanvas.height);
    vctx.fillStyle = '#1750a3';
    vctx.font = '700 150px "STXingkai", "FZShuTi", "KaiTi", serif';
    vctx.textAlign = 'center';
    vctx.textBaseline = 'middle';
    [...'中国科学院大学'].forEach((ch, idx) => {
      vctx.fillText(ch, 128, 120 + idx * 212);
    });
    vTex.needsUpdate = true;

    const vectx = vEmitCanvas.getContext('2d');
    vectx.clearRect(0, 0, vEmitCanvas.width, vEmitCanvas.height);
    vectx.fillStyle = '#bfe6ff';
    vectx.font = '700 150px "STXingkai", "FZShuTi", "KaiTi", serif';
    vectx.textAlign = 'center';
    vectx.textBaseline = 'middle';
    [...'中国科学院大学'].forEach((ch, idx) => {
      vectx.fillText(ch, 128, 120 + idx * 212);
    });
    vEmitTex.needsUpdate = true;

    const wctx = wCanvas.getContext('2d');
    wctx.fillStyle = '#252e38';
    wctx.fillRect(0, 0, wCanvas.width, wCanvas.height);
    wctx.fillStyle = '#f2f6fb';
    wctx.font = '700 108px "STXingkai", "FZShuTi", "KaiTi", serif';
    wctx.textAlign = 'center';
    wctx.textBaseline = 'middle';
    wctx.fillText('中国科学院大学', 512, 120);
    wTex.needsUpdate = true;
  };
  drawFallback();

  // Load the genuine official UCAS Guo Moruo calligraphy + CAS emblem asset
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const iw = img.naturalWidth || 462;
    const ih = img.naturalHeight || 102;

    // --- 1. Horizontal Vermilion Guo Moruo Calligraphy 「中国科学院大学」 ---
    const hctx = hCanvas.getContext('2d');
    hctx.clearRect(0, 0, hCanvas.width, hCanvas.height);
    // Source calligraphy box in ucas_official_logo.png: x=[100..462], y=[0..77]
    const sx = Math.round(iw * (100 / 462));
    const sw = iw - sx;
    const sh = Math.round(ih * (77 / 102));

    // Subtle carved stone shadow pass
    const shadowTmp = document.createElement('canvas');
    shadowTmp.width = hCanvas.width;
    shadowTmp.height = hCanvas.height;
    const sctx = shadowTmp.getContext('2d');
    sctx.drawImage(img, sx, 0, sw, sh, 28, 18, hCanvas.width - 56, hCanvas.height - 36);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = 'rgba(42, 12, 8, 0.55)';
    sctx.fillRect(0, 0, shadowTmp.width, shadowTmp.height);

    // Main vermilion tint pass
    const redTmp = document.createElement('canvas');
    redTmp.width = hCanvas.width;
    redTmp.height = hCanvas.height;
    const rctx = redTmp.getContext('2d');
    rctx.drawImage(img, sx, 0, sw, sh, 24, 14, hCanvas.width - 56, hCanvas.height - 36);
    rctx.globalCompositeOperation = 'source-in';
    rctx.fillStyle = '#b62419';
    rctx.fillRect(0, 0, redTmp.width, redTmp.height);

    hctx.drawImage(shadowTmp, 0, 0);
    hctx.drawImage(redTmp, 0, 0);
    hTex.needsUpdate = true;

    // --- 2. Vertical Ultramarine Guo Moruo Calligraphy 「中国科学院大学」 (7 sliced authentic chars!) ---
    const vctx = vCanvas.getContext('2d');
    vctx.clearRect(0, 0, vCanvas.width, vCanvas.height);
    // Measured exact X-slices for each of the 7 Guo Moruo characters in 462x102 logo:
    const charSlices = [
      [102, 148], // 中
      [148, 193], // 国
      [193, 247], // 科
      [246, 297], // 学
      [297, 357], // 院
      [357, 407], // 大
      [406, 462], // 学
    ];
    const tmpV = document.createElement('canvas');
    tmpV.width = vCanvas.width;
    tmpV.height = vCanvas.height;
    const tvctx = tmpV.getContext('2d');

    const slotH = vCanvas.height / 7;
    charSlices.forEach(([x0, x1], idx) => {
      const cx0 = Math.round(iw * (x0 / 462));
      const cw = Math.round(iw * ((x1 - x0) / 462));
      const aspect = cw / sh;
      const drawH = slotH * 0.86;
      const drawW = Math.min(vCanvas.width * 0.86, drawH * aspect * 1.12);
      const dx = (vCanvas.width - drawW) / 2;
      const dy = idx * slotH + (slotH - drawH) / 2;
      tvctx.drawImage(img, cx0, 0, cw, sh, dx, dy, drawW, drawH);
    });
    tvctx.globalCompositeOperation = 'source-in';
    tvctx.fillStyle = '#1854a8';
    tvctx.fillRect(0, 0, tmpV.width, tmpV.height);

    // Subtle 3D relief drop shadow behind vertical blue characters
    vctx.shadowColor = 'rgba(18, 12, 10, 0.55)';
    vctx.shadowBlur = 6;
    vctx.shadowOffsetX = 4;
    vctx.shadowOffsetY = 5;
    vctx.drawImage(tmpV, 0, 0);
    vTex.needsUpdate = true;

    // Bright Nighttime Backlit LED Emissive Map for the exact same 7 Guo Moruo characters!
    const tmpGlow = document.createElement('canvas');
    tmpGlow.width = vEmitCanvas.width;
    tmpGlow.height = vEmitCanvas.height;
    const tgctx = tmpGlow.getContext('2d');
    charSlices.forEach(([x0, x1], idx) => {
      const cx0 = Math.round(iw * (x0 / 462));
      const cw = Math.round(iw * ((x1 - x0) / 462));
      const aspect = cw / sh;
      const drawH = slotH * 0.86;
      const drawW = Math.min(vEmitCanvas.width * 0.86, drawH * aspect * 1.12);
      const dx = (vEmitCanvas.width - drawW) / 2;
      const dy = idx * slotH + (slotH - drawH) / 2;
      tgctx.drawImage(img, cx0, 0, cw, sh, dx, dy, drawW, drawH);
    });
    tgctx.globalCompositeOperation = 'source-in';
    tgctx.fillStyle = '#d4efff';
    tgctx.fillRect(0, 0, tmpGlow.width, tmpGlow.height);

    const vectx = vEmitCanvas.getContext('2d');
    vectx.clearRect(0, 0, vEmitCanvas.width, vEmitCanvas.height);
    vectx.shadowColor = '#3ea6ff';
    vectx.shadowBlur = 16;
    vectx.drawImage(tmpGlow, 0, 0);
    vectx.drawImage(tmpGlow, 0, 0);
    vEmitTex.needsUpdate = true;

    // --- 3. Official Circular CAS Blue-and-White Emblem (left side of ucas_official_logo.png) ---
    const ectx = eCanvas.getContext('2d');
    ectx.clearRect(0, 0, 512, 512);
    // White outer ring
    ectx.fillStyle = '#f2f5fa';
    ectx.beginPath();
    ectx.arc(256, 256, 248, 0, Math.PI * 2);
    ectx.fill();
    // Official ultramarine blue disc background
    ectx.fillStyle = '#1954a6';
    ectx.beginPath();
    ectx.arc(256, 256, 232, 0, Math.PI * 2);
    ectx.fill();
    // Draw the crisp white official CAS emblem from x=[0..96], y=[0..98] centered inside!
    const ew = Math.round(iw * (95 / 462));
    const eh = Math.round(ih * (96 / 102));
    ectx.drawImage(img, 0, 2, ew, eh, 28, 28, 456, 456);
    eTex.needsUpdate = true;

    // --- 4. Horizontal White Official Full Logo (Emblem + Guo Moruo Calligraphy) on Dark Slate ---
    const wctx = wCanvas.getContext('2d');
    wctx.fillStyle = '#232c36';
    wctx.fillRect(0, 0, wCanvas.width, wCanvas.height);
    wctx.strokeStyle = 'rgba(218, 228, 240, 0.25)';
    wctx.lineWidth = 6;
    wctx.strokeRect(8, 8, wCanvas.width - 16, wCanvas.height - 16);
    const whiteTmp = document.createElement('canvas');
    whiteTmp.width = wCanvas.width;
    whiteTmp.height = wCanvas.height;
    const wtctx = whiteTmp.getContext('2d');
    wtctx.drawImage(img, 0, 0, iw, ih, 48, 26, wCanvas.width - 96, wCanvas.height - 52);
    wtctx.globalCompositeOperation = 'source-in';
    wtctx.fillStyle = '#f3f7fc';
    wtctx.fillRect(0, 0, whiteTmp.width, whiteTmp.height);
    wctx.drawImage(whiteTmp, 0, 0);
    wTex.needsUpdate = true;
  };
  img.src = '/textures/ucas_official_logo.png';

  const horizontalRed = new THREE.MeshStandardMaterial({
    map: hTex,
    emissive: new THREE.Color('#ff5442'),
    emissiveMap: hTex,
    emissiveIntensity: 0,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.45,
    metalness: 0.08,
  });
  horizontalRed.userData.nightMax = 1.15;

  const verticalBlue = new THREE.MeshStandardMaterial({
    map: vTex,
    emissive: new THREE.Color('#7ed2ff'),
    emissiveMap: vEmitTex,
    emissiveIntensity: 0,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.38,
    metalness: 0.15,
  });
  verticalBlue.userData.nightMax = 2.6;

  const officialEmblem = new THREE.MeshStandardMaterial({
    map: eTex,
    emissive: new THREE.Color('#cbe8ff'),
    emissiveMap: eTex,
    emissiveIntensity: 0,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.35,
    metalness: 0.15,
  });
  officialEmblem.userData.nightMax = 2.4;

  const horizontalWhiteBoard = new THREE.MeshStandardMaterial({
    map: wTex,
    emissive: new THREE.Color('#c8e4ff'),
    emissiveMap: wTex,
    emissiveIntensity: 0,
    roughness: 0.36,
    metalness: 0.18,
  });
  horizontalWhiteBoard.userData.nightMax = 1.25;

  if (mats?.nightSignMats) {
    mats.nightSignMats.push(horizontalRed, verticalBlue, officialEmblem, horizontalWhiteBoard);
  }

  return {
    horizontalRed,
    verticalBlue,
    officialEmblem,
    horizontalWhiteBoard,
  };
}
