import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox, addDeepFinAcademicBlock, addCanopy } from './BuildingUtils.js';

/**
 * 独立建筑模块：东区体育中心（严格还原 sports_center.png！）与 学生礼堂（严格还原 auditorium.png！）
 *  - 体育中心：14 道阶梯错落红砖条带拱形屋面 + 全高通透玻璃幕墙（室外清晰可见北馆绿色羽毛球场与南馆蔚蓝游泳池！）+ 东西双阶梯红砖屋面架空连廊
 *  - 学生礼堂：同系列 14 道阶梯错落红砖条带屋面 + 竖向窄玻璃光缝 + 南/西大尺度内退暗玻璃门厅与大台阶
 */
export function buildSportsAndAuditorium(mats, addCollider) {
  const root = new THREE.Group();

  // Helper: Builds the award-winning STEPPED CASCADING RED-BRICK RIB VAULT HALL (exact sports_center.png & auditorium.png!)
  const buildSteppedTerracottaHall = (parent, { w, d, baseH, archRise, strips = 14, x = 0, z = 0, glassSide = 'south', interior = 'gym' }) => {
    const hg = new THREE.Group();
    hg.position.set(x, 0, z);

    const stripD = d / strips;
    for (let i = 0; i < strips; i++) {
      const t = (i + 0.5) / strips;
      const elev = baseH + Math.sin(t * Math.PI) * archRise;
      const sz = -d / 2 + (i + 0.5) * stripD;
      // Full-span stepped terracotta roof rib slab
      addBox(hg, w, 1.35, stripD - 0.16, mats.brick, 0, elev, sz);
      // Side brick flank wall piers descending down East & West flanks (with narrow vertical light slits!)
      for (const sx of [-w / 2 + 1.0, w / 2 - 1.0]) {
        addBox(hg, 2.0, elev, stripD - 0.28, mats.brick, sx, elev / 2, sz);
        // Thin vertical glass slit between brick ribs
        addBox(hg, 0.35, elev - 1.5, 0.24, mats.glassTall, sx + (sx > 0 ? -0.5 : 0.5), (elev - 1.5) / 2, sz + stripD / 2);
      }
    }

    // End facades: Courtyard-facing end is FULL-HEIGHT TRANSPARENT CURTAIN WALL revealing indoor courts/pool!
    const frontZ = glassSide === 'south' ? d / 2 - 0.4 : -d / 2 + 0.4;
    const backZ = -frontZ;
    // Full-height transparent glass curtain wall facing central plaza
    addBox(hg, w - 3.6, baseH - 0.6, 0.24, mats.glassClear, 0, (baseH - 0.6) / 2, frontZ, { cast: false });
    // Slim dark steel vertical & horizontal curtain-wall mullions
    for (let mx = -w / 2 + 4; mx <= w / 2 - 4; mx += 4.2) {
      addBox(hg, 0.14, baseH - 0.6, 0.34, mats.steelDark, mx, (baseH - 0.6) / 2, frontZ, { cast: false });
    }
    for (const my of [4.2, 8.4, 12.6]) {
      addBox(hg, w - 3.6, 0.14, 0.34, mats.steelDark, 0, my, frontZ, { cast: false });
    }
    // Back end brick & upper window wall
    addBox(hg, w - 2.0, baseH, 1.8, mats.brick, 0, baseH / 2, backZ);
    addBox(hg, w - 8.0, baseH * 0.45, 2.1, mats.glassTall, 0, baseH * 0.62, backZ);

    // VISIBLE INTERIOR DETAILS (exact sports_center.png!)
    addBox(hg, w - 4.0, 0.35, d - 3.0, mats.stoneLight, 0, 0.18, 0, { cast: false });
    if (interior === 'gym') {
      // Green badminton/basketball indoor courts + pale wood sidelines + tiered bleachers!
      addBox(hg, w - 8.0, 0.1, d - 10.0, mats.timber, 0, 0.4, 0, { cast: false });
      const courtMat = new THREE.MeshStandardMaterial({ color: '#3b9c78', roughness: 0.72 });
      for (let gx = -18; gx <= 18; gx += 12) {
        addBox(hg, 9.2, 0.12, 22, courtMat, gx, 0.46, 2, { cast: false });
      }
      // Interior stepped bleachers along back side
      for (let s = 0; s < 5; s++) {
        addBox(hg, w - 12, 0.7, 1.4, mats.stoneWarm, 0, 0.8 + s * 0.75, -d / 2 + 4 + s * 1.4, { cast: false });
      }
    } else if (interior === 'pool') {
      // Shimmering Olympic Blue Swimming Pool + white lane divider ropes!
      const poolMat = new THREE.MeshStandardMaterial({ color: '#2ea8d6', roughness: 0.12, metalness: 0.15 });
      addBox(hg, w - 14.0, 0.25, d - 16.0, poolMat, 0, 0.32, 0, { cast: false });
      for (let pz = -14; pz <= 14; pz += 3.5) {
        addBox(hg, w - 15.0, 0.08, 0.14, mats.plasterWhite, 0, 0.48, pz, { cast: false });
      }
    }

    // Modern cantilevered entry canopy on courtyard side
    addCanopy(hg, mats, 0, 4.2, frontZ + (glassSide === 'south' ? 2.6 : -2.6), 12, 4.2);

    parent.add(hg);
    return hg;
  };

  // --- 1. 体育中心 (Sports Center: (157, -75), 72m × 154m!) ---
  {
    const sx = 157;
    const sz = -75;
    const g = new THREE.Group();
    g.position.set(sx, 0, sz);

    // North Gymnasium Hall (Z = -44, 68m x 54m)
    buildSteppedTerracottaHall(g, {
      w: 68, d: 54, baseH: 14.5, archRise: 7.5, strips: 12, x: 0, z: -44, glassSide: 'south', interior: 'gym',
    });
    // South Natatorium / Swimming Hall (Z = +44, 68m x 54m)
    buildSteppedTerracottaHall(g, {
      w: 68, d: 54, baseH: 13.5, archRise: 6.2, strips: 12, x: 0, z: 44, glassSide: 'north', interior: 'pool',
    });

    // Twin Iconic Stepped-Terracotta-Roof Open-Colonnade Skybridges on West & East flanks (exact sports_center.png!)
    for (const bx of [-29, 29]) {
      // Skybridge floor deck at Y = 6.2m + railings + red-brick supporting piers
      addBox(g, 8.8, 0.75, 36.0, mats.brick, bx, 6.2, 0);
      addBox(g, 8.4, 0.12, 36.0, mats.stoneLight, bx, 6.62, 0, { cast: false });
      // Stepped terracotta roof slabs overhead at Y = 10.6m!
      for (let i = 0; i < 6; i++) {
        const rz = -15 + i * 6;
        const rh = 10.2 + Math.sin(((i + 0.5) / 6) * Math.PI) * 1.1;
        addBox(g, 9.4, 0.85, 5.85, mats.brick, bx, rh, rz);
      }
      // Red-brick structural columns down to plaza + slim glass-corridor posts + railings
      for (let rz = -14; rz <= 14; rz += 7) {
        addBox(g, 1.0, 6.2, 1.0, mats.brick, bx, 3.1, rz);
        for (const sx2 of [-3.9, 3.9]) {
          addBox(g, 0.45, 4.2, 0.45, mats.brick, bx + sx2, 8.5, rz);
        }
      }
      for (const sx2 of [-4.1, 4.1]) {
        addBox(g, 0.1, 1.1, 35.5, mats.steelDark, bx + sx2, 7.2, 0, { cast: false });
      }
    }

    // Wide Open Central Courtyard Plaza
    addBox(g, 68, 0.16, 36, mats.plazaGrey, 0, 0.08, 0, { cast: false });

    addCollider(sx, sz - 44, 68.5, 54.5, 22);
    addCollider(sx, sz + 44, 68.5, 54.5, 20);
    root.add(g);
  }

  // --- 2. 学生礼堂 (Student Auditorium: (259, -50), 56m × 86m — exact auditorium.png!) ---
  {
    const ax = 259;
    const az = -50;
    const g = new THREE.Group();
    g.position.set(ax, 0, az);

    // 14 Stepped Parallel Terracotta Red-Brick Rib Strips rising up to 28m!
    const W = 54;
    const D = 84;
    const strips = 14;
    const stripD = D / strips;
    for (let i = 0; i < strips; i++) {
      const t = (i + 0.5) / strips;
      const elev = 18.0 + Math.sin(t * Math.PI) * 10.0;
      const sz = -D / 2 + (i + 0.5) * stripD;
      addBox(g, W, 1.6, stripD - 0.15, mats.brick, 0, elev, sz);
      for (const sx of [-W / 2 + 1.2, W / 2 - 1.2]) {
        addBox(g, 2.4, elev, stripD - 0.28, mats.brick, sx, elev / 2, sz);
        addBox(g, 0.35, elev - 2.0, 0.22, mats.glassTall, sx + (sx > 0 ? -0.6 : 0.6), (elev - 2.0) / 2, sz + stripD / 2);
      }
    }
    // Back (North) solid red-brick wall
    addBox(g, W, 19.0, 2.4, mats.brick, 0, 9.5, -D / 2 + 1.2);
    // Front (South) monumental recessed dark-glass lobby portal + broad granite steps + 「学生礼堂」 sign!
    addBox(g, W - 4.8, 16.5, 1.2, mats.glassTall, 0, 8.8, D / 2 - 3.0);
    for (let s = 0; s < 5; s++) {
      addBox(g, W - 4.0, 0.3, 1.8 + (4 - s) * 0.9, mats.stoneLight, 0, 0.15 + s * 0.3, D / 2 + 1.5);
    }
    const audSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 1.5),
      createSignMaterial('学 生 礼 堂', { fg: '#f4efe6', width: 512, height: 112, fontSize: 64, transparent: true })
    );
    audSign.position.set(0, 10.2, D / 2 - 2.3);
    g.add(audSign);

    // Side canopy on West flank facing Sports Plaza
    addCanopy(g, mats, -W / 2 - 2.2, 4.2, 0, 4.4, 10, Math.PI / 2);

    addCollider(ax, az, 55, 85, 29);
    root.add(g);
  }

  // --- 3. 学生服务中心 (Student Service Center: (259, -112), 56m × 36m) ---
  addDeepFinAcademicBlock(root, {
    w: 54, h: 13.8, d: 34,
    x: 259, y: 0, z: -112,
    wallMat: mats.stoneWarm, glassMat: mats.glassMain, plinthMat: mats.stoneGrey, roofMat: mats.roofGrey,
    floors: 3, baySpan: 5.4, finDepth: 1.0,
  });
  addCollider(259, -112, 54.5, 34.5, 14.5);

  return root;
}
