import * as THREE from 'three';
import { addBox, addDeepFinAcademicBlock, addCanopy } from './BuildingUtils.js';

/**
 * 独立建筑模块：教一楼（真实坐标 (-154, -48)，真实尺度 158m × 80m）与 44 米红砖钟塔（真实坐标 (-69, -21)）
 *  - 教一楼：南侧 158m 深挑红砖柱廊主翼 + 东西合围翼 + 北院步阶花园 + 西侧花园 + 细钢柱玻璃雨棚
 *  - 钟塔：严格 6.22m × 6.68m × 44.0m，南/东双面官方 6 瓣蓝白中国科学院院徽 + 官方郭沫若体竖排群青校名
 *          + 居中竖向镂空砖屏 + 三道凸砖腰线 + 敞开层铁艺观景栏杆 + 悬吊铜钟 + 四面 12/3/6/9 实时大钟
 */
export function buildTeaching1AndClock(mats, calligraphy, addCollider) {
  const tx = -154;
  const tz = -48;
  const g = new THREE.Group();
  g.position.set(tx, 0, tz);

  // 1. Teaching Building 1 Monumental Dual-Courtyard Red-Brick Complex (real 158m × 80m!)
  // South Monumental Colonnade Wing (Z = +26, length 158m!)
  addDeepFinAcademicBlock(g, {
    w: 158, h: 18.2, d: 22,
    x: 0, y: 0, z: 26,
    wallMat: mats.brick, glassMat: mats.glassTall, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.9, finWidth: 1.3,
  });
  // West Wing
  addDeepFinAcademicBlock(g, {
    w: 22, h: 17.0, d: 58,
    x: -68, y: 0, z: -12,
    wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.4,
  });
  // Central Cross Bridge Wing dividing West Garden & North Courtyard
  addDeepFinAcademicBlock(g, {
    w: 20, h: 16.5, d: 52,
    x: -4, y: 0, z: -10,
    wallMat: mats.brickFine, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.2, finDepth: 1.3,
  });
  // East Wing (leading directly to the 44m Clock Tower at its SE corner!)
  addDeepFinAcademicBlock(g, {
    w: 22, h: 17.2, d: 54,
    x: 68, y: 0, z: -10,
    wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.45,
  });

  // Landscaped Courtyards (East Courtyard & West Courtyard) + Entrance Canopies
  addBox(g, 52, 0.14, 42, mats.plazaGrey, 32, 0.07, -14, { cast: false });
  addBox(g, 24, 0.28, 18, mats.grassCourtyard, 32, 0.16, -14, { cast: false });
  addBox(g, 44, 0.14, 42, mats.walkway, -36, 0.07, -14, { cast: false });
  addBox(g, 22, 0.28, 22, mats.grassCourtyard, -36, 0.16, -14, { cast: false });

  addCanopy(g, mats, 28, 3.8, 38.8, 10.5, 3.8);
  addCanopy(g, mats, -32, 3.8, 38.8, 8.8, 3.6);

  // 2. 44-METER RED-BRICK CLOCK TOWER at exact real world position (-69, -21) -> local (+85, +27)!
  const towerG = new THREE.Group();
  towerG.position.set(85, 0, 27); // World (-69, 0, -21)
  const tw = 6.22;
  const td = 6.68;

  addBox(towerG, tw + 0.3, 3.0, td + 0.3, mats.stoneLight, 0, 1.5, 0);
  addBox(towerG, tw, 31.0, td, mats.brick, 0, 18.5, 0);

  // Triple projecting horizontal brick molding bands wrapping all 4 corners
  for (let my = 8.0; my <= 35.5; my += 4.6) {
    for (const dy of [-0.22, 0, 0.22]) {
      addBox(towerG, tw + 0.24, 0.11, td + 0.24, mats.brickFine, 0, my + dy, 0, { cast: false });
    }
  }

  // Perforated brick lattice ventilation screen down center of all 4 faces
  const latticeC = document.createElement('canvas');
  latticeC.width = 128;
  latticeC.height = 512;
  const lctx = latticeC.getContext('2d');
  lctx.fillStyle = '#a64d33';
  lctx.fillRect(0, 0, 128, 512);
  lctx.fillStyle = '#582416';
  for (let row = 0; row < 48; row++) {
    if (row % 8 === 0) continue;
    for (let col = 0; col < 5; col++) {
      lctx.fillRect(10 + col * 23, 4 + row * 10.5, 13, 6.5);
    }
  }
  const latticeTex = new THREE.CanvasTexture(latticeC);
  latticeTex.colorSpace = THREE.SRGBColorSpace;
  const latticeMat = new THREE.MeshStandardMaterial({ map: latticeTex, roughness: 0.9 });
  for (const [px, pz, rot] of [
    [0, td / 2 + 0.03, 0],
    [0, -td / 2 - 0.03, Math.PI],
    [tw / 2 + 0.03, 0, Math.PI / 2],
    [-tw / 2 - 0.03, 0, -Math.PI / 2],
  ]) {
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 25.5), latticeMat);
    scr.position.set(px, 19.8, pz);
    scr.rotation.y = rot;
    towerG.add(scr);
  }

  // OFFICIAL CAS CIRCULAR EMBLEM + OFFICIAL GUO MORUO VERTICAL ULTRAMARINE CALLIGRAPHY (South & East!)
  const emblemGeo = new THREE.CircleGeometry(1.42, 36);
  const emblemRimGeo = new THREE.CylinderGeometry(1.47, 1.47, 0.16, 36);
  const mountEmblemAndCalligraphy = (face) => {
    const fg = new THREE.Group();
    if (face === 'south') {
      fg.position.set(0, 0, td / 2 + 0.08);
    } else {
      fg.position.set(tw / 2 + 0.08, 0, 0);
      fg.rotation.y = Math.PI / 2;
    }
    const rim = new THREE.Mesh(emblemRimGeo, mats.ucasBlue);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 31.2, 0.04);
    fg.add(rim);

    const disc = new THREE.Mesh(emblemGeo, calligraphy.officialEmblem);
    disc.position.set(0, 31.2, 0.13);
    fg.add(disc);

    const txt = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 18.8), calligraphy.verticalBlue);
    txt.position.set(0, 19.5, 0.12);
    fg.add(txt);
    towerG.add(fg);
  };
  mountEmblemAndCalligraphy('south');
  mountEmblemAndCalligraphy('east');

  // Open Viewing Belfry Chamber (34.0m -> 37.2m) + Recessed Dark-Iron Railings + Cast Bronze Bell
  for (const sx of [-tw / 2 + 0.85, tw / 2 - 0.85]) {
    for (const sz of [-td / 2 + 0.85, td / 2 - 0.85]) {
      addBox(towerG, 1.7, 3.3, 1.7, mats.brick, sx, 35.65, sz);
    }
  }
  const addBelfryRailing = (rx, rz, len, rotY) => {
    const rg = new THREE.Group();
    rg.position.set(rx, 34.05, rz);
    rg.rotation.y = rotY;
    addBox(rg, len, 0.07, 0.07, mats.steelDark, 0, 1.15, 0);
    addBox(rg, len, 0.06, 0.06, mats.steelDark, 0, 0.12, 0);
    const bars = Math.floor(len / 0.24);
    for (let i = 0; i <= bars; i++) {
      const bx = -len / 2 + (i / bars) * len;
      addBox(rg, 0.035, 1.12, 0.035, mats.steelDark, bx, 0.62, 0, { cast: false });
    }
    towerG.add(rg);
  };
  addBelfryRailing(0, td / 2 - 0.45, 2.9, 0);
  addBelfryRailing(0, -td / 2 + 0.45, 2.9, 0);
  addBelfryRailing(tw / 2 - 0.45, 0, 3.2, Math.PI / 2);
  addBelfryRailing(-tw / 2 + 0.45, 0, 3.2, Math.PI / 2);

  addBox(towerG, tw - 1.4, 0.26, 0.26, mats.steelDark, 0, 36.85, 0);
  // Warm golden illuminated belfry ceiling glow + bronze bell (lights up the open viewing chamber at night!)
  addBox(towerG, tw - 2.6, 0.18, td - 2.6, mats.beaconGlow, 0, 37.05, 0, { cast: false });
  const bell = new THREE.Mesh(
    new THREE.ConeGeometry(0.92, 1.55, 18),
    new THREE.MeshStandardMaterial({ color: '#47433b', roughness: 0.45, metalness: 0.72 })
  );
  bell.position.set(0, 35.95, 0);
  bell.castShadow = true;
  towerG.add(bell);

  // Upper Clock Head (37.2m -> 44.0m) + 4 Square Real-Time 12/3/6/9 Clock Dials
  addBox(towerG, tw, 6.8, td, mats.brick, 0, 40.6, 0);
  addBox(towerG, tw + 0.36, 0.42, td + 0.36, mats.stoneLight, 0, 44.15, 0);
  const dialGeo = new THREE.PlaneGeometry(4.25, 4.25);
  for (const d of [
    { pos: [0, 40.6, td / 2 + 0.04], rotY: 0 },
    { pos: [0, 40.6, -td / 2 - 0.04], rotY: Math.PI },
    { pos: [tw / 2 + 0.04, 40.6, 0], rotY: Math.PI / 2 },
    { pos: [-tw / 2 - 0.04, 40.6, 0], rotY: -Math.PI / 2 },
  ]) {
    const dial = new THREE.Mesh(dialGeo, mats.liveClock.material);
    dial.position.set(...d.pos);
    dial.rotation.y = d.rotY;
    towerG.add(dial);
  }
  g.add(towerG);

  addCollider(tx, tz + 26, 158.5, 22.5, 19);
  addCollider(tx - 68, tz - 12, 22.5, 58.5, 17.5);
  addCollider(tx - 4, tz - 10, 20.5, 52.5, 17);
  addCollider(tx + 68, tz - 10, 22.5, 54.5, 17.5);
  addCollider(tx + 85, tz + 27, 7.2, 7.2, 45);
  return g;
}
