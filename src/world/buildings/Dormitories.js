import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox, addDeepFinAcademicBlock, addCanopy } from './BuildingUtils.js';

/**
 * 独立建筑模块：真实坐标西区与东区研究生公寓群 + 西区羽毛球馆/校医院/邮局配套楼群
 * 含各公寓楼号标牌（一公寓~八公寓）、入口雨棚、庭院步道与室外乒乓球台！
 */
export function buildDormitories(mats, addCollider) {
  const root = new THREE.Group();

  const pingpongMat = new THREE.MeshStandardMaterial({ color: '#1f64a8', roughness: 0.45 });

  // ================= WEST CAMPUS DORMITORIES (NW Residential Zone!) =================
  const buildCourtyardDorm = (cx, cz, w, d, h = 23.0, label = '') => {
    addDeepFinAcademicBlock(root, {
      w, h, d: 18,
      x: cx, y: 0, z: cz - d / 2 + 9,
      wallMat: mats.brickDorm, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
      floors: 7, baySpan: 3.8, finDepth: 0.72, finWidth: 0.78, hasPenthouse: false,
    });
    addDeepFinAcademicBlock(root, {
      w, h, d: 18,
      x: cx, y: 0, z: cz + d / 2 - 9,
      wallMat: mats.brickDorm, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
      floors: 7, baySpan: 3.8, finDepth: 0.72, finWidth: 0.78, hasPenthouse: false,
    });
    addDeepFinAcademicBlock(root, {
      w: 18, h, d: Math.max(20, d - 34),
      x: cx - w / 2 + 9, y: 0, z: cz,
      wallMat: mats.brickFine, glassMat: mats.glassMain, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
      floors: 7, baySpan: 3.8, finDepth: 0.72, finWidth: 0.78, hasPenthouse: false,
    });

    // Entrance canopy + glowing lobby glass + authentic UCAS dormitory building number plaque
    const southFaceZ = cz + d / 2;
    addCanopy(root, mats, cx + w * 0.14, 3.6, southFaceZ + 1.8, 7.6, 3.2);
    if (label) {
      const signMat = createSignMaterial(label, { bg: '#214c84', fg: '#ffffff', width: 256, height: 96, fontSize: 48 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.35), signMat);
      sign.position.set(cx + w * 0.14, 4.9, southFaceZ + 0.35);
      root.add(sign);
    }

    // Courtyard paved square + outdoor stone ping-pong tables!
    addBox(root, Math.max(16, w - 34), 0.12, Math.max(14, d - 42), mats.walkway, cx + 8, 0.06, cz, { cast: false });
    for (const tz of [-5.5, 5.5]) {
      addBox(root, 2.74, 0.08, 1.52, pingpongMat, cx + 10, 0.78, cz + tz);
      addBox(root, 0.1, 0.16, 1.54, mats.plasterWhite, cx + 10, 0.88, cz + tz, { cast: false });
      addBox(root, 1.6, 0.72, 0.9, mats.stoneGrey, cx + 10, 0.36, cz + tz);
    }

    addCollider(cx, cz - d / 2 + 9, w + 0.5, 18.5, h + 1);
    addCollider(cx, cz + d / 2 - 9, w + 0.5, 18.5, h + 1);
    addCollider(cx - w / 2 + 9, cz, 18.5, Math.max(20, d - 34), h + 1);
  };

  buildCourtyardDorm(-382, -610, 86, 98, 24, '公寓一');
  buildCourtyardDorm(-332, -522, 68, 66, 23, '公寓三');
  buildCourtyardDorm(-272, -685, 92, 82, 24, '公寓五');
  buildCourtyardDorm(-231, -607, 86, 76, 23, '公寓七');

  // 西区羽毛球馆 (-254, -473), 校医院 (-113, -494), 邮局/快递站 (-119, -531) — pitched slate-blue roof red-brick wings!
  for (const [px, pz, pw, pd, ph, label] of [
    [-254, -473, 62, 24, 8.8, '西区羽毛球馆'],
    [-113, -494, 34, 16, 5.4, '国科大校医院'],
    [-119, -531, 31, 16, 5.0, '校园邮局 · 驿站'],
  ]) {
    addBox(root, pw, ph, pd, mats.brick, px, ph / 2, pz);
    addBox(root, pw - 2.4, ph * 0.45, pd + 0.3, mats.glassMain, px, ph * 0.52, pz);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(pd * 0.54, pd * 0.54, pw + 1.0, 3), mats.roofBlueGrey);
    roof.rotation.z = Math.PI / 2;
    roof.scale.set(0.28, 1.0, 1.0);
    roof.position.set(px, ph + pd * 0.14, pz);
    roof.castShadow = true;
    root.add(roof);
    const sMat = createSignMaterial(label, { bg: '#214c84', fg: '#ffffff', width: 384, height: 96, fontSize: 42 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.25), sMat);
    sign.position.set(px, ph - 1.0, pz + pd / 2 + 0.25);
    root.add(sign);
    addCollider(px, pz, pw + 0.5, pd + 0.5, ph + 2);
  }

  // ================= EAST CAMPUS DORMITORIES (SE Residential Zone!) =================
  buildCourtyardDorm(511, 282, 84, 52, 24, '公寓二');
  buildCourtyardDorm(549, 385, 96, 84, 24, '公寓四');
  buildCourtyardDorm(560, 500, 82, 56, 24, '公寓六');
  buildCourtyardDorm(448, 452, 82, 56, 24, '公寓八');

  return root;
}
