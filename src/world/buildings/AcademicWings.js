import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox, addDeepFinAcademicBlock, addCanopy } from './BuildingUtils.js';

function addBuildingPlaque(parent, text, x, y, z, rotY = 0, w = 5.4) {
  const sMat = createSignMaterial(text, { bg: '#223b5e', fg: '#f5f8fc', width: 384, height: 96, fontSize: 44, serif: true });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.25), sMat);
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  parent.add(m);
}

/**
 * 独立建筑模块：全校教学科研与会议综合群（严格还原 teaching_02.png 与 college_03.png！）
 *  - 西区：教三楼与西实验楼 (-174, -122)、学园二 (-168, -209)、学园一 (-203, -304)
 *  - 西区南侧：行政办公楼 (-176, 138)、会宾楼 (-275, 170)、国际会议中心 (-115, 188)
 *  - 东区：教二楼 (221, 122 — 标志性阶梯折线月牙弧翼 + 梭形内天井！)、学园三 (262, 404 — 完整回字形红砖院落)、学园四 (276, 487 — 完整回字形红砖院落)、东实验楼 (266, 567)
 */
export function buildAcademicWings(mats, addCollider) {
  const root = new THREE.Group();

  // ================= WEST CAMPUS ACADEMIC SPINE =================
  addDeepFinAcademicBlock(root, {
    w: 122, h: 18.0, d: 24,
    x: -174, y: 0, z: -112,
    wallMat: mats.brickFine, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.5,
  });
  addDeepFinAcademicBlock(root, {
    w: 76, h: 16.8, d: 22,
    x: -192, y: 0, z: -138,
    wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.35,
  });
  addCanopy(root, mats, -174, 3.8, -98, 10.5, 3.8);
  addBuildingPlaque(root, '教 三 楼', -174, 5.2, -99.6, 0, 5.2);
  addCollider(-174, -112, 122.5, 24.5, 18.5);
  addCollider(-192, -138, 76.5, 22.5, 17.5);

  // 学园二 (-168, -209)
  addDeepFinAcademicBlock(root, {
    w: 112, h: 17.2, d: 22,
    x: -168, y: 0, z: -185,
    wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneWarm, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.35,
  });
  addDeepFinAcademicBlock(root, {
    w: 112, h: 17.2, d: 22,
    x: -168, y: 0, z: -233,
    wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneWarm, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.35,
  });
  addDeepFinAcademicBlock(root, {
    w: 22, h: 17.2, d: 30,
    x: -124, y: 0, z: -209,
    wallMat: mats.brickFine, glassMat: mats.glassMain, plinthMat: mats.stoneWarm, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.2, finDepth: 1.2, hasPenthouse: false,
  });
  addCollider(-168, -185, 112.5, 22.5, 18);
  addCollider(-168, -233, 112.5, 22.5, 18);
  addCollider(-124, -209, 22.5, 30.5, 18);
  addBuildingPlaque(root, '学 园 二', -112.5, 5.2, -209, Math.PI / 2, 5.0);

  // 学园一 (-203, -304)
  addDeepFinAcademicBlock(root, {
    w: 124, h: 17.2, d: 22,
    x: -203, y: 0, z: -280,
    wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneWarm, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.35,
  });
  addDeepFinAcademicBlock(root, {
    w: 124, h: 17.2, d: 22,
    x: -203, y: 0, z: -328,
    wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneWarm, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.35,
  });
  addBox(root, 7.5, 4.4, 28, mats.glassMain, -162, 10.6, -304);
  addBox(root, 8.0, 0.5, 28.4, mats.steelDark, -162, 8.2, -304);
  addBox(root, 8.0, 0.5, 28.4, mats.steelDark, -162, 13.0, -304);
  addCollider(-203, -280, 124.5, 22.5, 18);
  addCollider(-203, -328, 124.5, 22.5, 18);
  addBuildingPlaque(root, '学 园 一', -140.5, 5.2, -280, Math.PI / 2, 5.0);

  // ================= WEST SOUTH: ADMIN (FRAMING SOUTH EDGE OF GRAND AXIS!), GUEST HOUSE & CONFERENCE CENTER =================
  // Exact 2-wing South Administration Complex (East red-brick wing + central glass link + West warm-stone wing matching west_axis_zoom_top.png!)
  addDeepFinAcademicBlock(root, {
    w: 62, h: 17.5, d: 24,
    x: -108, y: 0, z: 140,
    wallMat: mats.brick, glassMat: mats.glassTall, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.35,
  });
  addBox(root, 18, 12.2, 14, mats.glassTall, -142, 8.8, 140);
  addBox(root, 18.6, 1.2, 14.8, mats.stoneGrey, -142, 15.2, 140);
  addDeepFinAcademicBlock(root, {
    w: 58, h: 17.5, d: 24,
    x: -176, y: 0, z: 140,
    wallMat: mats.stoneWarm, glassMat: mats.glassTall, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.4, finDepth: 1.15,
  });
  addBuildingPlaque(root, '行政办公楼', -142, 5.4, 127.6, Math.PI, 6.4);
  addCollider(-142, 140, 128.5, 24.5, 18);

  addDeepFinAcademicBlock(root, {
    w: 34, h: 10.8, d: 58,
    x: -275, y: 0, z: 170,
    wallMat: mats.brickFine, glassMat: mats.glassWarm, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 3, baySpan: 5.2, finDepth: 1.0,
  });
  addCollider(-275, 170, 34.5, 58.5, 11.5);

  const cx = -115;
  const cz = 188;
  addDeepFinAcademicBlock(root, {
    w: 128, h: 19.5, d: 26,
    x: cx, y: 0, z: cz + 26,
    wallMat: mats.brickDark, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 5, baySpan: 5.8, finDepth: 1.55,
  });
  addDeepFinAcademicBlock(root, {
    w: 24, h: 24.5, d: 52,
    x: cx - 52, y: 0, z: cz - 10,
    wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 6, baySpan: 5.2, finDepth: 1.25,
  });
  addDeepFinAcademicBlock(root, {
    w: 24, h: 24.5, d: 52,
    x: cx + 52, y: 0, z: cz - 10,
    wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 6, baySpan: 5.2, finDepth: 1.25,
  });
  addBox(root, 48, 0.28, 22, mats.stoneGrey, cx, 0.14, cz - 12, { cast: false });
  addBox(root, 45, 0.1, 19, mats.water, cx, 0.26, cz - 12, { cast: false });
  // Elegant reflecting pool fountain jets + Conference Center porte-cochere & plaque
  for (const fx of [-12, 0, 12]) {
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.42, 2.2, 10), mats.glassFrosted);
    jet.position.set(cx + fx, 1.3, cz - 12);
    root.add(jet);
  }
  addCanopy(root, mats, cx, 4.6, cz + 11.2, 16.0, 5.2);
  addBuildingPlaque(root, '国际会议中心', cx, 6.4, cz + 12.6, Math.PI, 7.6);
  addCollider(cx, cz + 26, 128.5, 26.5, 20);
  addCollider(cx - 52, cz - 10, 24.5, 52.5, 25);
  addCollider(cx + 52, cz - 10, 24.5, 52.5, 25);

  // ================= EAST CAMPUS: 教二楼 (STEPPED SAWTOOTH CRESCENT WITH LENS INNER COURTYARD — exact teaching_02.png!) =================
  {
    const t2x = 221;
    const t2z = 122;
    const g = new THREE.Group();
    g.position.set(t2x, 0, t2z);

    // Long straight South backbone wing (168m x 18m)
    addDeepFinAcademicBlock(g, {
      w: 168, h: 17.6, d: 18,
      x: 0, y: 0, z: 16,
      wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
      floors: 4, baySpan: 5.2, finDepth: 1.1, hasPenthouse: false,
    });

    // Sweeping Stepped Sawtooth Crescent Arc on North side wrapping a lens/eye-shaped inner courtyard!
    const arcBlocks = [
      // [lx, lz, w, d, rotY] — stepped sawtooth arc segments!
      [-64, 2, 24, 15, 0.18],
      [-44, -10, 22, 16, 0.36],
      [-22, -20, 22, 16, 0.22],
      [0, -24, 24, 16, 0.0],
      [22, -20, 22, 16, -0.22],
      [44, -10, 22, 16, -0.36],
      [64, 2, 24, 15, -0.18],
    ];
    for (const [ax, az, aw, ad, rot] of arcBlocks) {
      const seg = addDeepFinAcademicBlock(g, {
        w: aw, h: 17.6, d: ad,
        x: ax, y: 0, z: az,
        wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
        floors: 4, baySpan: 4.8, finDepth: 0.9, hasPenthouse: false,
      });
      seg.rotation.y = rot;
    }

    // Inner lens-shaped sunlit courtyard plaza
    addBox(g, 92, 0.14, 18, mats.plazaGrey, 0, 0.07, -3, { cast: false });
    addCanopy(g, mats, -85.8, 4.0, 16, 4.2, 11, Math.PI / 2);
    addBuildingPlaque(g, '教 二 楼', -84.6, 5.6, 16, -Math.PI / 2, 5.4);

    addCollider(t2x, t2z + 16, 168.5, 18.5, 18.5);
    addCollider(t2x, t2z - 16, 124, 24, 18.5);
    root.add(g);
  }

  // ================= EAST CAMPUS: 学园三 & 学园四 (AUTHENTIC CLOSED 「回」-SHAPED RED-BRICK QUADS — exact college_03.png!) =================
  const buildCollegeQuad = (cx, cz, w, d, label = '') => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const wing = 17.5;
    // North long main bar
    addDeepFinAcademicBlock(cg, {
      w, h: 16.8, d: wing,
      x: 0, y: 0, z: -d / 2 + wing / 2,
      wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
      floors: 4, baySpan: 4.6, finDepth: 0.75, hasPenthouse: true,
    });
    // South bar
    addDeepFinAcademicBlock(cg, {
      w: w * 0.78, h: 16.8, d: wing,
      x: w * 0.08, y: 0, z: d / 2 - wing / 2,
      wallMat: mats.brick, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
      floors: 4, baySpan: 4.6, finDepth: 0.75, hasPenthouse: false,
    });
    // West & East side wings closing the courtyard quad!
    const innerD = d - wing * 2 + 2;
    addDeepFinAcademicBlock(cg, {
      w: wing, h: 16.8, d: innerD,
      x: -w * 0.28, y: 0, z: 0,
      wallMat: mats.brickFine, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
      floors: 4, baySpan: 4.6, finDepth: 0.75, hasPenthouse: false,
    });
    addDeepFinAcademicBlock(cg, {
      w: wing, h: 16.8, d: innerD,
      x: w * 0.36, y: 0, z: 0,
      wallMat: mats.brickFine, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
      floors: 4, baySpan: 4.6, finDepth: 0.75, hasPenthouse: false,
    });
    // Inner courtyard stone paving + lawn
    addBox(cg, w * 0.5, 0.14, innerD - 4, mats.plazaGrey, w * 0.04, 0.07, 0, { cast: false });
    addBox(cg, w * 0.25, 0.2, innerD * 0.5, mats.grassCourtyard, w * 0.04, 0.12, 0, { cast: false });
    if (label) {
      addBuildingPlaque(cg, label, -w / 2 - 0.35, 5.2, -d / 2 + wing / 2, -Math.PI / 2, 5.0);
    }

    addCollider(cx, cz - d / 2 + wing / 2, w + 0.5, wing + 0.5, 17.5);
    addCollider(cx + w * 0.08, cz + d / 2 - wing / 2, w * 0.78 + 0.5, wing + 0.5, 17.5);
    addCollider(cx - w * 0.28, cz, wing + 0.5, innerD, 17.5);
    addCollider(cx + w * 0.36, cz, wing + 0.5, innerD, 17.5);
    root.add(cg);
  };

  buildCollegeQuad(262, 404, 136, 72, '学 园 三'); // 学园三
  buildCollegeQuad(276, 487, 114, 86, '学 园 四'); // 学园四

  // 东实验楼 (266, 567)
  addDeepFinAcademicBlock(root, {
    w: 122, h: 19.5, d: 28,
    x: 266, y: 0, z: 567,
    wallMat: mats.brickDark, glassMat: mats.glassTall, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 5, baySpan: 5.4, finDepth: 1.4,
  });
  addCollider(266, 567, 122.5, 28.5, 20);

  return root;
}
