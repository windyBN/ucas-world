import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox, addDeepFinAcademicBlock } from './BuildingUtils.js';

/**
 * 独立建筑模块：科学与艺术大楼与雕塑感多棱面荣誉塔（严格还原 sci_art.png！）
 *  - 暖陶土红砖围合院落，西立面正中切出 28 米宽巨型弧形砖券拱门（可直接穿行入内院！）
 *  - 拱门上方设竖向玻璃幕墙与「科学与艺术大楼」标识
 *  - 北/东退台高耸出标志性「蓝灰+银白方格拼贴幕墙体块」
 *  - 东南角矗立多棱柱阶梯式红砖与折面蓝玻璃「荣誉塔」
 */
export function buildScienceAndArt(mats, addCollider) {
  const bx = 219;
  const bz = 224;
  const g = new THREE.Group();
  g.position.set(bx, 0, bz);

  // 1. Checkered multi-tone blue-grey & silver glass curtain-wall material (exact sci_art.png north setback wing!)
  const chkC = document.createElement('canvas');
  chkC.width = 512;
  chkC.height = 512;
  const cctx = chkC.getContext('2d');
  cctx.fillStyle = '#202b36';
  cctx.fillRect(0, 0, 512, 512);
  const cols = 12;
  const rows = 10;
  const pw = 512 / cols;
  const ph = 512 / rows;
  const palette = ['#2d4d63', '#496e84', '#7a9eb2', '#395c72', '#a2bcc9', '#253f52'];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (r * 7 + c * 5 + (r % 2) * 3) % palette.length;
      cctx.fillStyle = palette[idx];
      cctx.fillRect(c * pw + 2, r * ph + 2, pw - 4, ph - 4);
    }
  }
  const chkTex = new THREE.CanvasTexture(chkC);
  chkTex.wrapS = THREE.RepeatWrapping;
  chkTex.wrapT = THREE.RepeatWrapping;
  chkTex.repeat.set(2, 1);
  chkTex.colorSpace = THREE.SRGBColorSpace;
  const checkeredGlassMat = new THREE.MeshStandardMaterial({
    map: chkTex,
    roughness: 0.16,
    metalness: 0.35,
    envMapIntensity: 1.5,
  });

  // 2. MONUMENTAL WEST RED-BRICK FACADE WITH WIDE CURVED ARCHWAY CUTOUT (西拱 — exact sci_art.png!)
  // Spans Z = -48..+48, height 18m, with a sweeping 28m-wide × 8.5m-tall curved arch opening at center!
  const archShape = new THREE.Shape();
  archShape.moveTo(-48, 0);
  archShape.lineTo(-48, 18.5);
  archShape.lineTo(48, 18.5);
  archShape.lineTo(48, 0);
  archShape.lineTo(15, 0);
  archShape.quadraticCurveTo(0, 9.2, -15, 0);
  archShape.closePath();

  const archWallGeo = new THREE.ExtrudeGeometry(archShape, { depth: 18, bevelEnabled: false });
  archWallGeo.translate(0, 0, -9);
  const archWall = new THREE.Mesh(archWallGeo, mats.brick);
  archWall.rotation.y = Math.PI / 2;
  archWall.position.set(-34, 0, 0);
  archWall.castShadow = true;
  archWall.receiveShadow = true;
  g.add(archWall);

  // Crisp white stone parapet coping on top of West Arch Wing + rhythmic vertical blue-glass window slits!
  addBox(g, 18.6, 0.5, 96.6, mats.stoneLight, -34, 18.7, 0);
  addBox(g, 17.6, 0.25, 95.4, mats.roofGrey, -34, 18.55, 0, { cast: false });
  for (let wz = -44; wz <= 44; wz += 6.2) {
    if (Math.abs(wz) < 16) continue;
    addBox(g, 0.5, 16.5, 2.2, mats.glassTall, -43.1, 9.2, wz);
  }
  // Tall signature center glass slit & white emblem right above the West Arch!
  addBox(g, 0.5, 10.2, 4.4, mats.glassTall, -43.1, 13.0, 0);
  const saSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 3.2),
    createSignMaterial('科学与艺术大楼', { subtext: 'SCIENCE & ART', bg: '#ffffff', fg: '#2b3642', width: 384, height: 220, fontSize: 44 })
  );
  saSign.position.set(-43.42, 11.4, 0);
  saSign.rotation.y = -Math.PI / 2;
  g.add(saSign);

  // 3. South Red-Brick Courtyard Wing (Z = +36, X = -25..+38) & East Red-Brick Wing (X = +32, Z = -46..+46)
  addDeepFinAcademicBlock(g, {
    w: 66, h: 18.5, d: 20,
    x: 8, y: 0, z: 38,
    wallMat: mats.brick, glassMat: mats.glassTall, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.2, finDepth: 1.25, hasPenthouse: false,
  });
  addDeepFinAcademicBlock(g, {
    w: 20, h: 18.5, d: 76,
    x: 32, y: 0, z: -4,
    wallMat: mats.brick, glassMat: mats.glassTall, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 4, baySpan: 5.2, finDepth: 1.25, hasPenthouse: false,
  });

  // 4. ICONIC CHECKERED BLUE-GREY & SILVER GLASS SETBACK WING on North side (exact sci_art.png!)
  addBox(g, 48, 25.5, 36, checkeredGlassMat, 2, 12.75, -30);
  addBox(g, 48.8, 0.65, 36.8, mats.brick, 2, 25.7, -30);
  addBox(g, 47.4, 0.3, 35.4, mats.roofGrey, 2, 25.6, -30, { cast: false });
  // Rooftop mechanical skylights on checkered wing
  for (const [mx, mz] of [[-12, -36], [2, -36], [16, -36], [-8, -24], [12, -24]]) {
    addBox(g, 5.2, 1.5, 3.6, mats.stoneLight, mx, 26.5, mz);
  }

  // 5. Open Paved Courtyard accessible straight through the West Archway!
  addBox(g, 56, 0.16, 48, mats.plazaGrey, -4, 0.08, 6, { cast: false });

  // 6. SCULPTURAL FACETED MULTI-PRISM HONOR TOWER (荣誉塔 at SE corner — exact sci_art.png right!)
  const ht = new THREE.Group();
  ht.position.set(36, 0, 42);
  // Stepped red-brick central core slab rising 34m
  addBox(ht, 9.2, 34.0, 5.8, mats.brick, 0, 17.0, 0);
  // Flanking lower stepped angled blue-glass & brick prism towers!
  for (const [px, pz, h] of [[-5.2, 2.2, 27.5], [5.2, 2.2, 25.0], [0, 4.8, 29.5], [-4.8, -3.5, 24.0]]) {
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, h, 6), mats.glassTall);
    prism.position.set(px, h / 2, pz);
    prism.castShadow = true;
    ht.add(prism);
    addBox(ht, 2.4, h - 4.0, 2.4, mats.brick, px * 1.15, (h - 4.0) / 2, pz * 1.15);
  }
  g.add(ht);

  // Colliders leave the 28m-wide West Archway completely walkable into the courtyard!
  addCollider(bx - 34, bz - 31.5, 18.5, 33, 19);
  addCollider(bx - 34, bz + 31.5, 18.5, 33, 19);
  addCollider(bx + 8, bz + 38, 66.5, 20.5, 19);
  addCollider(bx + 32, bz - 4, 20.5, 76.5, 19);
  addCollider(bx + 2, bz - 30, 48.5, 36.5, 26);
  addCollider(bx + 36, bz + 42, 14, 12, 35);
  return g;
}
