import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox } from './BuildingUtils.js';

/**
 * 独立环境精修模块：国科大雁栖湖校园人文小品与生活烟火设施
 *  - 「博学笃志 格物明德」校训石（图书馆前轴线北草坪）
 *  - 科学大师纪念雕塑（李佩/郭永怀与钱学森青铜半身像 + 花岗岩基座铭牌）
 *  - 蓝白国科大官方校园路标指示牌（8 处主干道交叉口）
 *  - 校园自行车停放雨棚 + 成排多彩学生单车（6 处教学楼/食堂/图书馆外）
 *  - 校园学术海报宣传栏（玻璃橱窗 + 彩色讲座海报）
 *  - 广场低矮四季常青灌木花坛绿篱
 */
export function buildCampusDetails(mats, addCollider) {
  const root = new THREE.Group();

  // =========================================================================
  // 1. 「博学笃志 格物明德」UCAS Motto Monolith inside NW Rose Plaza Lawn Island (-156, 20)
  // =========================================================================
  {
    const mg = new THREE.Group();
    mg.position.set(-156, 0.22, 20);
    addBox(mg, 8.6, 0.34, 4.4, mats.stoneLight, 0, 0.17, 0);
    addBox(mg, 7.6, 0.32, 3.6, mats.grassCourtyard, 0, 0.46, 0, { cast: false });
    // Sculpted polished grey-granite motto stele
    const stele = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.35, 1.05), mats.graniteBoulder);
    stele.position.set(0, 1.62, 0);
    stele.castShadow = true;
    stele.receiveShadow = true;
    mg.add(stele);

    const mottoMat = createSignMaterial('博学笃志  格物明德', {
      fg: '#b8251a',
      width: 768,
      height: 160,
      fontSize: 70,
      transparent: true,
      serif: true,
    });
    const mFront = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.35), mottoMat);
    mFront.position.set(0, 1.72, 0.56);
    mg.add(mFront);
    const mBack = mFront.clone();
    mBack.position.z = -0.56;
    mBack.rotation.y = Math.PI;
    mg.add(mBack);

    addCollider(-156, 20, 7.4, 3.2, 3.0);
    root.add(mg);
  }

  // =========================================================================
  // 2. Scientific Masters Bronze Bust Memorials (图书馆南草坪 & 东区科艺广场)
  // =========================================================================
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.34, metalness: 0.72 });
  const buildStatue = (sx, sz, title, rotY = 0) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = rotY;
    addBox(sg, 3.6, 0.24, 3.6, mats.stoneLight, 0, 0.12, 0);
    addBox(sg, 1.65, 2.1, 1.65, mats.stoneDark, 0, 1.25, 0);
    addBox(sg, 1.85, 0.22, 1.85, mats.stoneLight, 0, 2.35, 0);
    // Bronze draped torso + sculpted head
    const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.78, 16), bronzeMat);
    shoulders.position.y = 2.85;
    shoulders.castShadow = true;
    sg.add(shoulders);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.22, 12), bronzeMat);
    neck.position.y = 3.3;
    sg.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), bronzeMat);
    head.scale.set(0.92, 1.12, 0.98);
    head.position.y = 3.62;
    head.castShadow = true;
    sg.add(head);

    const pMat = createSignMaterial(title, {
      bg: '#232830',
      fg: '#ebd08a',
      width: 384,
      height: 112,
      fontSize: 38,
      serif: true,
    });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.42), pMat);
    plaque.position.set(0, 1.45, 0.85);
    sg.add(plaque);

    addCollider(sx, sz, 2.2, 2.2, 4.0);
    root.add(sg);
  };
  buildStatue(-156, 98, '郭永怀 · 李佩 纪念塑像', Math.PI);
  buildStatue(158, 178, '钱学森先生 科学精神碑', -Math.PI / 2);

  // =========================================================================
  // 3. Official Blue-and-White UCAS Campus Wayfinding Signposts (8 Key Crossroads)
  // =========================================================================
  const buildWayfinder = (wx, wz, rotY, lines) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0, wz);
    wg.rotation.y = rotY;
    addBox(wg, 0.95, 0.35, 0.45, mats.stoneDark, 0, 0.17, 0);
    addBox(wg, 0.82, 2.55, 0.18, mats.steelDark, 0, 1.55, 0);

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#184b8e';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 10, 236, 68);
    ctx.fillStyle = '#184b8e';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UCAS 校园导视', 128, 54);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    lines.forEach((line, idx) => {
      const y = 132 + idx * 82;
      ctx.fillText(line, 22, y);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(20, y + 22, 216, 2);
      ctx.fillStyle = '#ffffff';
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
    for (const sz of [0.11, -0.11]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 2.25), sMat);
      face.position.set(0, 1.62, sz);
      if (sz < 0) face.rotation.y = Math.PI;
      wg.add(face);
    }
    root.add(wg);
  };

  buildWayfinder(-76, 12, 0.3, ['← 图书馆', '↑ 教一楼·钟塔', '→ 西区正门', '↓ 行政办公楼']);
  buildWayfinder(-78, -82, 0.1, ['→ 国科大桥(东区)', '← 教三楼', '↑ 学园一·二', '↓ 教一楼']);
  buildWayfinder(-24, 220, 0.2, ['→ 果壳隧道(东区)', '← 国际会议中心', '↑ 图书馆广场']);
  buildWayfinder(122, 220, -0.2, ['→ 科学与艺术大楼', '↓ 中丹科教中心', '↑ 教二楼', '← 果壳隧道']);
  buildWayfinder(118, 42, -0.1, ['← 东区正门', '↑ 体育中心·礼堂', '↓ 教二楼']);
  buildWayfinder(122, -82, 0.0, ['← 国科大桥(西区)', '→ 体育中心', '→ 学生礼堂']);
  buildWayfinder(332, 272, 0.0, ['→ 三四食堂', '← 中丹科教中心', '↓ 学园三·四']);
  buildWayfinder(-245, -268, 0.4, ['← 二食堂·五食堂', '↑ 果壳咖啡', '↓ 纪念灯塔']);

  // =========================================================================
  // 4. Campus Bicycle Parking Sheds & Colorful Parked Bike Rows (6 Busy Spots!)
  // =========================================================================
  const shedSpots = [
    [-192, -10, 0, 9],     // North of Library beside North Road
    [-92, -12, 0, 10],     // Teaching 1 South entrance
    [-294, -260, Math.PI / 2, 8], // West Canteen 2
    [138, 128, Math.PI / 2, 9],   // Teaching 2 West side
    [336, 336, Math.PI / 2, 10],  // East Canteens 3 & 4
    [144, 286, Math.PI / 2, 8],   // Sino-Danish Center
  ];
  const bikeColors = ['#2d6ab8', '#d9483b', '#e5a92a', '#2e9b71', '#e8ecf2', '#4c5768'];
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1f2329', roughness: 0.85 });
  const frameMats = bikeColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.45 }));
  const wheelGeo = new THREE.TorusGeometry(0.32, 0.04, 6, 14);
  const barGeo = new THREE.BoxGeometry(0.05, 0.05, 0.92);

  for (const [sx, sz, rotY, count] of shedSpots) {
    const bg = new THREE.Group();
    bg.position.set(sx, 0, sz);
    bg.rotation.y = rotY;
    const len = count * 1.15 + 1.8;

    // Concrete parking pad + curved translucent polycarbonate roof shed
    addBox(bg, len, 0.08, 3.0, mats.walkway, 0, 0.04, 0, { cast: false });
    const canopy = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, len, 12, 1, true, -0.55, 1.1),
      mats.glassFrosted
    );
    canopy.rotation.z = Math.PI / 2;
    canopy.position.set(0, 0.42, 0);
    bg.add(canopy);
    for (const px of [-len / 2 + 0.5, 0, len / 2 - 0.5]) {
      addBox(bg, 0.1, 2.45, 0.1, mats.steelDark, px, 1.22, -1.2);
      addBox(bg, 0.1, 2.15, 0.1, mats.steelDark, px, 1.08, 1.2);
    }

    // Neat row of parked student bicycles
    for (let i = 0; i < count; i++) {
      const bx = -len / 2 + 1.2 + i * 1.12;
      const bike = new THREE.Group();
      bike.position.set(bx, 0.08, 0);
      bike.rotation.y = (i % 2 === 0 ? 0.06 : -0.05);
      const w1 = new THREE.Mesh(wheelGeo, tireMat);
      w1.rotation.y = Math.PI / 2;
      w1.position.set(0, 0.34, -0.45);
      const w2 = w1.clone();
      w2.position.z = 0.45;
      const fm = frameMats[i % frameMats.length];
      const frame = new THREE.Mesh(barGeo, fm);
      frame.position.set(0, 0.62, 0);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), fm);
      stem.position.set(0, 0.72, 0.42);
      const hbar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.04), mats.steelDark);
      hbar.position.set(0, 0.94, 0.42);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.24), tireMat);
      seat.position.set(0, 0.78, -0.25);
      bike.add(w1, w2, frame, stem, hbar, seat);
      bg.add(bike);
    }
    root.add(bg);
  }

  // =========================================================================
  // 5. Academic Poster & Campus Noticeboards (Red & Navy Glass Showcase Cases)
  // =========================================================================
  const buildNoticeboard = (nx, nz, rotY) => {
    const ng = new THREE.Group();
    ng.position.set(nx, 0, nz);
    ng.rotation.y = rotY;
    addBox(ng, 4.4, 2.35, 0.22, mats.brickDark, 0, 1.55, 0);
    addBox(ng, 4.7, 0.18, 0.55, mats.stoneLight, 0, 2.75, 0);
    for (const px of [-2.05, 2.05]) {
      addBox(ng, 0.16, 2.7, 0.16, mats.steelDark, px, 1.35, 0);
    }
    const posterColors = ['#1f5ea8', '#c84b36', '#2e8a6b', '#d99b2a'];
    for (let i = 0; i < 4; i++) {
      const pMat = new THREE.MeshStandardMaterial({ color: posterColors[i], roughness: 0.55 });
      addBox(ng, 0.85, 1.25, 0.04, pMat, -1.45 + i * 0.96, 1.55, 0.13, { cast: false });
      addBox(ng, 0.85, 1.25, 0.04, pMat, -1.45 + i * 0.96, 1.55, -0.13, { cast: false });
    }
    root.add(ng);
  };
  buildNoticeboard(-134, 7, 0);
  buildNoticeboard(-134, 111, 0);
  buildNoticeboard(198, -22, Math.PI / 2);
  buildNoticeboard(354, 294, Math.PI / 2);

  // =========================================================================
  // 6. Manicured Evergreen Plaza Hedge Borders (East Sports Plaza & East Science Plaza)
  // =========================================================================
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#456f39', roughness: 0.9 });
  for (const [hx, hz, hw, hd] of [
    [172, -62, 1.4, 96],
    [122, 272, 1.4, 58],
  ]) {
    addBox(root, hw, 0.72, hd, hedgeMat, hx, 0.36, hz);
    addBox(root, hw + 0.3, 0.24, hd + 0.3, mats.stoneLight, hx, 0.12, hz, { cast: false });
  }

  // =========================================================================
  // 7. Authentic Yellow-and-Black Yanshan Mountain Wildlife Warning Signs (野猪/蛇/乌鸦提示牌)
  // =========================================================================
  const buildWildlifeSign = (sx, sz, rotY) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = rotY;
    addBox(sg, 0.1, 2.1, 0.1, mats.steelDark, -0.55, 1.05, 0);
    addBox(sg, 0.1, 2.1, 0.1, mats.steelDark, 0.55, 1.05, 0);

    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f2be22';
    ctx.fillRect(0, 0, 384, 256);
    ctx.strokeStyle = '#1b1d22';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 364, 236);
    ctx.fillStyle = '#1b1d22';
    ctx.font = 'bold 34px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ 燕山生态安全提示', 192, 62);
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('林区常有 野猪 · 蛇 · 乌鸦', 192, 128);
    ctx.fillStyle = '#9e1c14';
    ctx.font = 'bold 25px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('请文明观赏 · 保持安全距离', 192, 194);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.02, 0.08), mat);
    board.position.set(0, 1.65, 0);
    sg.add(board);
    root.add(sg);
  };
  buildWildlifeSign(-204, -404, 0);
  buildWildlifeSign(-148, -714, 0.2);
  buildWildlifeSign(232, -162, -0.4);

  return root;
}
