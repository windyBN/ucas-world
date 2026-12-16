import * as THREE from 'three';
import { addBox, addSculpturalLetters } from './BuildingUtils.js';

/**
 * 独立建筑模块：中丹科教中心（Sino-Danish Center）
 *  - 四面包裹 3D 铜红/木色纵横深挑立体格栅笼（含转角收口）
 *  - 屋顶下沉椭圆形庭院 + 12 座错落有致的圆形分格玻璃采光天窗
 *  - 屋顶深灰玻璃圆筒 + 铜色格栅圆笼 + 入口「UCAS·SDC」立体字与圆形树池
 */
export function buildSinoDanishCenter(mats, addCollider) {
  const sx = 210;
  const sz = 319;
  const g = new THREE.Group();
  g.position.set(sx, 0, sz);

  const W = 64;
  const D = 43;
  const H = 16.8;

  // 1. Base stone plinth + 4-story glazed curtain-wall core + white roof slab
  addBox(g, W + 2.2, 0.5, D + 2.2, mats.stoneLight, 0, 0.25, 0);
  addBox(g, W - 1.6, H - 0.8, D - 1.6, mats.glassNordic, 0, 0.5 + (H - 0.8) / 2, 0);
  addBox(g, W + 0.6, 0.8, D + 0.6, mats.plasterWhite, 0, H, 0);

  // 2. Full 3D Terracotta-Copper Horizontal & Vertical Lattice Louver Cage wrapping all 4 facades
  for (let f = 0; f <= 4; f++) {
    const fy = 0.6 + f * 3.82;
    addBox(g, W + 1.0, 0.26, 1.38, mats.copperLouver, 0, fy, D / 2 + 0.05);
    addBox(g, W + 1.0, 0.26, 1.38, mats.copperLouver, 0, fy, -D / 2 - 0.05);
    addBox(g, 1.38, 0.26, D + 1.0, mats.copperLouver, W / 2 + 0.05, fy, 0);
    addBox(g, 1.38, 0.26, D + 1.0, mats.copperLouver, -W / 2 - 0.05, fy, 0);
  }

  const finGeoZ = new THREE.BoxGeometry(0.18, H - 0.5, 1.28);
  const finGeoX = new THREE.BoxGeometry(1.28, H - 0.5, 0.18);
  const dummy = new THREE.Object3D();

  const finInstNS = new THREE.InstancedMesh(finGeoZ, mats.copperLouver, 72);
  finInstNS.castShadow = true;
  let idx = 0;
  for (const szSide of [-D / 2 - 0.05, D / 2 + 0.05]) {
    for (let i = 0; i < 36; i++) {
      const fx = -W / 2 + 0.6 + (i / 35) * (W - 1.2);
      dummy.position.set(fx, H / 2 + 0.2, szSide);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      finInstNS.setMatrixAt(idx++, dummy.matrix);
    }
  }
  g.add(finInstNS);

  const finInstEW = new THREE.InstancedMesh(finGeoX, mats.copperLouver, 48);
  finInstEW.castShadow = true;
  idx = 0;
  for (const sxSide of [-W / 2 - 0.05, W / 2 + 0.05]) {
    for (let i = 0; i < 24; i++) {
      const fz = -D / 2 + 0.6 + (i / 23) * (D - 1.2);
      dummy.position.set(sxSide, H / 2 + 0.2, fz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      finInstEW.setMatrixAt(idx++, dummy.matrix);
    }
  }
  g.add(finInstEW);

  // 3. Rooftop Sunken Oval Terrace with 12 Circular Glass-Grid Bubble Skylights
  addBox(g, 28, 0.35, 16, mats.stoneWarm, -4, H + 0.42, 0, { cast: false });
  addBox(g, 29, 1.35, 0.55, mats.plasterWhite, -4, H + 1.0, 8.2);
  addBox(g, 29, 1.35, 0.55, mats.plasterWhite, -4, H + 1.0, -8.2);
  addBox(g, 0.55, 1.35, 16.8, mats.plasterWhite, -18.5, H + 1.0, 0);
  addBox(g, 0.55, 1.35, 16.8, mats.plasterWhite, 10.5, H + 1.0, 0);

  const skylightSpecs = [
    [-13, -3.5, 2.2], [-12, 3.2, 1.4], [-7.5, -4.0, 1.5], [-6.5, 1.2, 2.6],
    [-2.0, -2.5, 1.9], [-1.0, 4.2, 1.3], [3.5, -3.8, 2.3], [4.5, 2.0, 2.5],
    [8.0, -1.0, 1.3], [-15, 0.2, 1.1], [1.2, 0.4, 1.2], [7.2, 4.6, 1.1],
  ];
  for (const [bx, bz, br] of skylightSpecs) {
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(br, br, 0.85, 20), mats.timber);
    curb.position.set(bx, H + 0.88, bz);
    curb.castShadow = true;
    g.add(curb);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(br * 0.92, br * 0.92, 0.14, 20), mats.glassNordic);
    dome.position.set(bx, H + 1.34, bz);
    g.add(dome);
  }

  // 4. Twin Iconic Rooftop Drums: Dark-Slate Glazed Drum + Cylindrical Copper-Lattice Birdcage Tower
  const slateDrum = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 4.6, 28), mats.stoneDark);
  slateDrum.position.set(16, H + 2.6, 8);
  slateDrum.castShadow = true;
  g.add(slateDrum);
  const drumGlass = new THREE.Mesh(new THREE.CylinderGeometry(4.38, 4.38, 1.7, 28, 1, true), mats.glassNordic);
  drumGlass.position.set(16, H + 3.4, 8);
  g.add(drumGlass);
  const drumCap = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.35, 28), mats.plasterWhite);
  drumCap.position.set(16, H + 5.05, 8);
  g.add(drumCap);

  const cageX = 16;
  const cageZ = -8;
  const innerCore = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 4.2, 20), mats.stoneDark);
  innerCore.position.set(cageX, H + 2.4, cageZ);
  g.add(innerCore);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.0, 0.18), mats.copperLouver);
    bar.position.set(cageX + Math.cos(a) * 4.2, H + 2.8, cageZ + Math.sin(a) * 4.2);
    bar.rotation.y = -a;
    g.add(bar);
  }
  for (const ry of [1.2, 2.8, 4.4, 5.2]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.1, 6, 28), mats.copperLouver);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cageX, H + ry, cageZ);
    g.add(ring);
  }

  addBox(g, 9.5, 3.2, 6.0, mats.stoneDark, -21, H + 1.9, -11);
  addBox(g, 7.0, 2.8, 5.2, mats.stoneDark, -4, H + 1.7, -14);

  // 5. Forecourt 3D 「UCAS·SDC」 Sign + Circular Stone Tree Planters
  addSculpturalLetters(g, 'UCAS·SDC', -W / 2 - 5.5, 0.08, 0, -Math.PI / 2, '#f2efe8', 0.88);
  for (const pz of [-9, 9]) {
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.65, 24), mats.stoneWarm);
    planter.position.set(-W / 2 - 7.5, 0.325, pz);
    planter.castShadow = true;
    g.add(planter);
  }

  addCollider(sx, sz, W + 2, D + 2, H + 2);
  return g;
}
