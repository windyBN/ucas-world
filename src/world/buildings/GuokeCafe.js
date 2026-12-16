import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox } from './BuildingUtils.js';

/**
 * 独立建筑模块：果壳咖啡与二层书吧
 * 弧形白色现代两层建筑：
 *  - 二层：密排白色竖向混凝土遮阳格栅 + 内部暴露木梁吊顶
 *  - 一层：高透黑框落地幕墙，室外清晰可见咖啡吧台、书架、珊瑚橙沙发、圆桌、暖光吊灯与室内木质旋转楼梯
 */
export function buildGuokeCafe(mats, addCollider) {
  const cx = -314;
  const cz = -340;
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);

  // Plaza apron & stepped entry stoop
  addBox(g, 28, 0.2, 24, mats.walkway, 0, 0.1, 0, { cast: false });
  addBox(g, 1.4, 0.24, 4.4, mats.stoneGrey, 10.9, 0.22, 0);

  const R = 10.6;
  const floor1Slab = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.25, 32), mats.stoneLight);
  floor1Slab.position.y = 0.22;
  floor1Slab.receiveShadow = true;
  g.add(floor1Slab);

  const floor2Slab = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.55, R + 0.55, 0.55, 32), mats.plasterWhite);
  floor2Slab.position.y = 4.45;
  floor2Slab.castShadow = true;
  g.add(floor2Slab);

  const roofSlab = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.6, R + 0.6, 0.65, 32), mats.plasterWhite);
  roofSlab.position.y = 9.05;
  roofSlab.castShadow = true;
  g.add(roofSlab);

  // Interior Back Wall Arc + Exposed Wooden Ceiling Rafters
  const backArc = new THREE.Mesh(
    new THREE.CylinderGeometry(R - 0.5, R - 0.5, 4.1, 24, 1, false, Math.PI * 0.75, Math.PI * 1.15),
    mats.plasterWhite
  );
  backArc.position.y = 2.3;
  g.add(backArc);

  for (let bz = -6; bz <= 6; bz += 1.5) {
    addBox(g, 14.5, 0.14, 0.16, mats.timber, 0, 4.12, bz, { cast: false });
  }

  // Detailed Visible Interior: Bookshelves, Coffee Bar Counter, Coral Sofas, Tables, Warm Pendant Lamps & Spiral Staircase!
  addBox(g, 0.75, 3.1, 6.2, mats.timberDark, -2.5, 1.85, -1.5);
  addBox(g, 0.75, 3.1, 4.4, mats.timberDark, -1.2, 1.85, 5.2);
  addBox(g, 1.1, 1.05, 4.0, mats.timber, 2.2, 0.85, -5.8); // Coffee counter bar

  for (const [sx, sz] of [[4.6, -2.4], [4.6, 2.4], [1.8, 5.4]]) {
    addBox(g, 1.25, 0.92, 2.5, mats.sofaCoral, sx, 0.78, sz);
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 12), mats.timber);
    tbl.position.set(sx - 1.25, 0.88, sz);
    g.add(tbl);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), mats.lampGlow);
    lamp.position.set(sx - 1.25, 3.45, sz);
    g.add(lamp);
  }

  for (let s = 0; s < 14; s++) {
    const a = s * 0.25;
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.55), mats.timber);
    st.position.set(Math.cos(a) * 2.2, 0.45 + s * 0.28, Math.sin(a) * 2.2);
    st.rotation.y = -a;
    g.add(st);
  }

  // Floor 1 High-Transparency Black-Mullion Glass Storefront + Double Entry Doors with Brass Handles
  const glass1 = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 4.0, 32, 1, true), mats.glassClear);
  glass1.position.y = 2.35;
  g.add(glass1);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.0, 0.14), mats.steelDark);
    col.position.set(Math.cos(a) * R, 2.35, Math.sin(a) * R);
    col.rotation.y = -a;
    g.add(col);
  }
  for (const hz of [-0.18, 0.18]) {
    addBox(g, 0.08, 0.65, 0.05, mats.gold, R + 0.06, 1.35, hz);
  }

  // Floor 2 Glazed Curtain Wall wrapped in 40 Dense Vertical White Concrete Architectural Fins
  const glass2 = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.15, R - 0.15, 4.1, 32, 1, true), mats.glassWarm);
  glass2.position.y = 6.75;
  g.add(glass2);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.64, 4.35, 0.16), mats.plasterWhite);
    fin.position.set(Math.cos(a) * (R + 0.22), 6.75, Math.sin(a) * (R + 0.22));
    fin.rotation.y = -a;
    fin.castShadow = true;
    g.add(fin);
  }

  // High-Contrast 「果壳+ GUOKE CAFE」 Signboard with Custom Orange-Blue Split Dot Logo + Sidewalk A-Frame Board
  const logoC = document.createElement('canvas');
  logoC.width = 640;
  logoC.height = 120;
  const lctx = logoC.getContext('2d');
  lctx.fillStyle = '#20252c';
  lctx.fillRect(0, 0, 640, 120);
  // Iconic half-orange / half-blue Guoke Cafe circle logo
  lctx.fillStyle = '#f09c38';
  lctx.beginPath();
  lctx.arc(62, 60, 28, Math.PI, 0);
  lctx.fill();
  lctx.fillStyle = '#1f7cc4';
  lctx.beginPath();
  lctx.arc(62, 60, 28, 0, Math.PI);
  lctx.fill();
  lctx.fillStyle = '#ffffff';
  lctx.font = '700 44px "PingFang SC", "Microsoft YaHei", sans-serif';
  lctx.textAlign = 'left';
  lctx.textBaseline = 'middle';
  lctx.fillText('果壳⁺ GUOKE CAFE', 106, 62);
  const logoTex = new THREE.CanvasTexture(logoC);
  logoTex.colorSpace = THREE.SRGBColorSpace;
  const cafeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.9, 1.1),
    new THREE.MeshStandardMaterial({ map: logoTex, roughness: 0.35 })
  );
  cafeSign.position.set(R + 0.24, 3.85, 0);
  cafeSign.rotation.y = Math.PI / 2;
  g.add(cafeSign);

  const aFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.15, 0.72),
    createSignMaterial('COFFEE\nLATTE', { bg: '#f4ece0', fg: '#c95c38', width: 128, height: 192, fontSize: 28 })
  );
  aFrame.position.set(R + 1.45, 0.65, 2.5);
  aFrame.rotation.y = 0.2;
  g.add(aFrame);

  addCollider(cx, cz, 21.5, 21.5, 9.5);
  return g;
}
