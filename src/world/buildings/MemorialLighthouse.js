import * as THREE from 'three';
import { addBox } from './BuildingUtils.js';

/**
 * 独立建筑模块：两弹一星纪念灯塔与水塔书吧
 * 怀柔火箭试验基地老水塔改造遗产：
 *  - 圆柱红砖水塔 + 6道横向/8道竖向浅灰混凝土环肋 + 室外钢爬梯与检修窗
 *  - 挑出红陶大水箱圆筒 + 玻璃观景灯冠
 *  - 360°环形玻璃书吧（室内可见木质书架与阅读长桌）+ 大挑檐红陶圆盘雨棚 + 室外雕塑旋转楼梯
 */
export function buildMemorialLighthouse(mats, addCollider) {
  const lx = -261;
  const lz = -238;
  const g = new THREE.Group();
  g.position.set(lx, 0, lz);

  // 1. Circular stone terrace base
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.8, 0.26, 36), mats.walkway);
  basePlinth.position.y = 0.13;
  basePlinth.receiveShadow = true;
  g.add(basePlinth);

  // 2. Ground-floor 360° Circular Glass Bookbar Pavilion with visible interior shelves & reading tables!
  const bookbarGlass = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 4.2, 32), mats.glassClear);
  bookbarGlass.position.y = 2.2;
  g.add(bookbarGlass);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.2, 0.08), mats.steelDark);
    mull.position.set(Math.cos(a) * 7.65, 2.2, Math.sin(a) * 7.65);
    g.add(mull);
  }
  // Interior curved bookshelves & warm reading counter visible through glass!
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.6, 2.2), mats.timberDark);
    shelf.position.set(Math.cos(a) * 5.2, 1.5, Math.sin(a) * 5.2);
    shelf.rotation.y = -a;
    g.add(shelf);
  }

  // 3. Sweeping Overhanging Circular Terracotta Canopy Disc
  const canopyDisc = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 10.2, 0.55, 36), mats.terracottaHead);
  canopyDisc.position.y = 4.55;
  canopyDisc.castShadow = true;
  canopyDisc.receiveShadow = true;
  g.add(canopyDisc);

  // 4. Sculptural Exterior Spiral Staircase + Handrail wrapping up to canopy terrace
  for (let s = 0; s < 18; s++) {
    const a = s * 0.22 + 0.5;
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.65), mats.terracottaHead);
    step.position.set(Math.cos(a) * 5.8 + 4.0, 0.4 + s * 0.23, Math.sin(a) * 5.8 + 4.0);
    step.rotation.y = -a;
    step.castShadow = true;
    g.add(step);
  }

  // 5. Cylindrical Red-Brick Water-Tower Shaft + 6 Horizontal Concrete Ring Bands + 8 Vertical Concrete Ribs
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.2, 23.5, 28), mats.brick);
  shaft.position.y = 12.0;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  for (let ry = 7.2; ry <= 22.8; ry += 3.1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.18, 0.16, 8, 28), mats.stoneLight);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.28, 19.2, 0.28), mats.stoneLight);
    rib.position.set(Math.cos(a) * 4.14, 14.2, Math.sin(a) * 4.14);
    rib.rotation.y = -a;
    g.add(rib);
  }

  // Industrial steel service ladder & small maintenance hatch near top collar (exact scout 05 detail!)
  addBox(g, 0.48, 3.6, 0.12, mats.steelDark, 4.25, 22.6, 0);
  addBox(g, 0.14, 0.72, 0.72, mats.glassTall, 4.22, 21.8, 1.05);

  // 6. Cantilevered Concrete Collar + Wider Terracotta Upper Tank Drum + White Vertical Accent Fins
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 4.25, 1.3, 28), mats.stoneLight);
  collar.position.y = 24.3;
  collar.castShadow = true;
  g.add(collar);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.05, 4.95, 5.2, 32), mats.terracottaHead);
  drum.position.y = 27.5;
  drum.castShadow = true;
  g.add(drum);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.1, 0.55), mats.plasterWhite);
    fin.position.set(Math.cos(a) * 5.15, 27.8, Math.sin(a) * 5.15);
    fin.rotation.y = -a;
    g.add(fin);
  }

  // 7. Angled-Mullion Circular Glass Observatory Lantern Crown
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(4.45, 4.15, 2.35, 28), mats.beaconGlow);
  lantern.position.y = 31.25;
  g.add(lantern);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.14), mats.steelDark);
    bar.position.set(Math.cos(a) * 4.35, 31.25, Math.sin(a) * 4.35);
    bar.rotation.y = -a;
    g.add(bar);
  }
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 0.42, 28), mats.stoneLight);
  topCap.position.y = 32.6;
  topCap.castShadow = true;
  g.add(topCap);

  addCollider(lx, lz, 15.6, 15.6, 33);
  return g;
}
