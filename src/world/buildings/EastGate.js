import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox } from './BuildingUtils.js';

/**
 * 独立建筑模块：东区北门 / 东区正门（真实坐标 (+89, +55)，正对京加路西侧西区正门！）
 * 严格还原 east-north.blend 实景构造：
 *  - 28m 宽悬挑浅灰石/铝板平雨棚（含深灰檐口边带）
 *  - 南北双红砖石带门柱 + 钢斜撑 + 黑色车行隔离桩
 *  - 正中玻璃红顶门房岗亭 + 正对西门方向的深灰底白字「中国科学院大学」大门匾额
 */
export function buildEastGate(mats, calligraphy, addCollider) {
  const gx = 89;
  const gz = 55;
  const g = new THREE.Group();
  g.position.set(gx, 0, gz);

  // 1. Wide cantilevered pale-stone horizontal gate canopy (28m Z × 7.6m X at Y=5.8m)
  addBox(g, 7.6, 0.34, 28.4, mats.stoneLight, 0, 5.85, 0);
  addBox(g, 7.8, 0.22, 28.6, mats.steelDark, 0, 5.65, 0);
  // Warm recessed LED under-canopy lighting strips
  for (const sz of [-7.5, 7.5]) {
    addBox(g, 0.32, 0.06, 8.6, mats.lampGlow, 0, 5.52, sz, { cast: false });
  }

  // 2. North & South red-brick outer gate piers with grey-stone base wrap + V-struts + bollards
  for (const sz of [-13.2, 13.2]) {
    addBox(g, 1.5, 5.1, 1.5, mats.brick, 0, 2.55, sz);
    addBox(g, 1.75, 1.25, 1.75, mats.stoneGrey, 0, 1.1, sz);
    addBox(g, 1.65, 0.22, 1.65, mats.stoneLight, 0, 5.15, sz);
    // Steel diagonal brace struts supporting the wide canopy
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8), mats.steelLight);
    strut.position.set(0, 5.2, sz + (sz > 0 ? -0.55 : 0.55));
    strut.rotation.x = sz > 0 ? -0.65 : 0.65;
    g.add(strut);
    // 3 dark steel bollards beside each pier
    for (let b = 0; b < 3; b++) {
      addBox(g, 0.16, 1.15, 0.16, mats.steelDark, -1.2 + b * 1.2, 0.58, sz + (sz > 0 ? -1.4 : 1.4));
    }
  }

  // 3. Central glazed security guardhouse with terracotta flat roof & dark corner posts
  addBox(g, 3.6, 1.1, 4.4, mats.stoneLight, 0.4, 0.55, 0);
  addBox(g, 3.4, 2.1, 4.2, mats.glassTall, 0.4, 2.1, 0);
  addBox(g, 3.8, 0.32, 4.6, mats.stoneLight, 0.4, 3.3, 0);
  addBox(g, 3.4, 0.72, 4.2, mats.brick, 0.4, 3.82, 0);
  for (const sx of [-1.4, 2.2]) {
    for (const sz of [-2.0, 2.0]) {
      addBox(g, 0.2, 4.2, 0.2, mats.steelDark, sx, 2.1, sz);
    }
  }

  // 4. Prominent dark-slate horizontal signboard with OFFICIAL Guo Moruo white calligraphy + CAS emblem!
  const signBacking = addBox(g, 0.24, 1.48, 10.6, mats.steelDark, -3.86, 5.62, 0);
  const signFaceW = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.32), calligraphy.horizontalWhiteBoard);
  signFaceW.position.set(-4.01, 5.62, 0);
  signFaceW.rotation.y = -Math.PI / 2;
  g.add(signFaceW);
  const signFaceE = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.32), calligraphy.horizontalWhiteBoard);
  signFaceE.position.set(3.96, 5.62, 0);
  signFaceE.rotation.y = Math.PI / 2;
  g.add(signFaceE);

  // Automatic campus vehicle barrier arms (open/raised welcomingly for students) + card reader posts
  const barrierRed = new THREE.MeshStandardMaterial({ color: '#d43a2e', roughness: 0.45 });
  for (const sz of [-6.8, 6.8]) {
    addBox(g, 0.45, 1.05, 0.45, mats.stoneLight, -1.6, 0.52, sz > 0 ? 2.6 : -2.6);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 4.2), barrierRed);
    arm.position.set(-1.6, 1.95, sz > 0 ? 4.4 : -4.4);
    arm.rotation.x = sz > 0 ? -0.45 : 0.45;
    g.add(arm);
  }

  // Flanking floral planter beds on West approach to East Gate
  const bloomMat = new THREE.MeshStandardMaterial({ color: '#d4493b', roughness: 0.88 });
  for (const sz of [-15.8, 15.8]) {
    addBox(g, 2.8, 0.42, 4.6, mats.stoneLight, -3.2, 0.21, sz);
    addBox(g, 2.4, 0.36, 4.2, mats.grassCourtyard, -3.2, 0.52, sz, { cast: false });
    addBox(g, 1.6, 0.24, 3.2, bloomMat, -3.2, 0.72, sz, { cast: false });
  }

  // Subtle wing fence walls extending North & South
  for (const side of [-1, 1]) {
    for (let i = 1; i <= 3; i++) {
      const pz = side * (14 + i * 7.2);
      addBox(g, 0.9, 2.8, 0.9, mats.brick, 0, 1.4, pz);
      addBox(g, 0.12, 2.2, 6.4, mats.steelDark, 0, 1.4, pz - side * 3.6, { cast: false });
    }
  }

  // Colliders for piers & central guardhouse (leaving North & South vehicle/pedestrian lanes open!)
  addCollider(gx, gz - 13.2, 1.8, 1.8, 6);
  addCollider(gx, gz + 13.2, 1.8, 1.8, 6);
  addCollider(gx + 0.4, gz, 3.8, 4.6, 4.5);

  return g;
}
