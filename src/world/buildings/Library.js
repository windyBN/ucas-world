import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox } from './BuildingUtils.js';

/**
 * 独立建筑模块：图书馆（真实坐标 (-234, 59)，真实尺度 96m × 92m × 19.5m！）
 *  - 大板干挂暖米白石材立面 + 精确非对称蓝灰玻璃幕墙开间 + 竖向石材百叶缝
 *  - 36米宽 18级迎宾大台阶 + 三列不锈钢管扶手 + 侧翼石材护墙
 *  - 巨型门洞方形格栅吊顶 + 双层通高玻璃门厅 + 下沉景观内院 + 三层连续玻璃幕墙西翼阅览厅
 */
export function buildLibrary(mats, addCollider, walkables) {
  const lx = -246;
  const lz = 59;
  const g = new THREE.Group();
  g.position.set(lx, 0, lz);

  const H = 19.6;
  const W = 94; // East-West depth (real 97m)
  const D = 92; // North-South width (real 94m)

  // 1. Monumental elevated limestone podium deck (Y = 0 -> 3.8m)
  addBox(g, W + 2, 3.8, D + 2, mats.stoneLight, 0, 1.9, 0);

  // 2. Wide 18-step grand limestone staircase (X = +62 -> +47, width 34m!)
  const numSteps = 18;
  const stairStartX = 62.0;
  const stairEndX = 47.0;
  const stepD = (stairStartX - stairEndX) / numSteps;
  const stepH = 3.8 / numSteps;
  for (let i = 0; i < numSteps; i++) {
    const sx = stairStartX - (i + 0.5) * stepD;
    const sh = (i + 1) * stepH;
    addBox(g, stepD + 0.14, sh, 34.0, mats.stoneLight, sx, sh / 2, 0);
  }
  for (const sz of [-17.6, 17.6]) {
    addBox(g, 15.6, 2.3, 1.2, mats.stoneWarm, 54.5, 1.15, sz);
    // Ornamental limestone floral planters flanking the grand staircase
    addBox(g, 2.2, 0.9, 2.2, mats.stoneLight, 61.5, 0.45, sz + (sz > 0 ? 2.4 : -2.4));
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.92, 12, 10), mats.grassCourtyard);
    bush.scale.set(1.1, 0.85, 1.1);
    bush.position.set(61.5, 1.35, sz + (sz > 0 ? 2.4 : -2.4));
    bush.castShadow = true;
    g.add(bush);
  }
  // Three tubular metallic handrails (Left, Center, Right)
  for (const sz of [-15.8, 0, 15.8]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 15.8, 8), mats.steelLight);
    rail.position.set(54.5, 2.85, sz);
    rail.rotation.z = Math.PI / 2 - Math.atan2(3.8, 15.0);
    g.add(rail);
    for (const t of [0.08, 0.36, 0.68, 0.94]) {
      const px = THREE.MathUtils.lerp(stairStartX, stairEndX, t);
      const py = t * 3.8;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.05, 6), mats.steelLight);
      post.position.set(px, py + 0.52, sz);
      g.add(post);
    }
  }

  // Register walkable stairs + elevated grand archway terrace!
  walkables.push({
    minX: lx + stairEndX - 1.0,
    maxX: lx + stairStartX + 1.0,
    minZ: lz - 17.0,
    maxZ: lz + 17.0,
    getHeight: (wx) => THREE.MathUtils.clamp((lx + stairStartX - wx) / (stairStartX - stairEndX), 0, 1) * 3.8,
  });
  walkables.push({
    minX: lx - 28,
    maxX: lx + 48,
    minZ: lz - 18.5,
    maxZ: lz + 18.5,
    getHeight: () => 3.8,
  });

  // 3. Monumental East Limestone Main Facade + Coffered Ceiling Sky-Portal Archway
  const frontX = 36;
  const frontThick = 22;
  const portalHalfZ = 15.5;
  const wingZ = D / 2 - portalHalfZ; // 30.5m each side!

  addBox(g, frontThick, H - 3.8, wingZ, mats.stoneLight, frontX, 3.8 + (H - 3.8) / 2, portalHalfZ + wingZ / 2);
  addBox(g, frontThick, H - 3.8, wingZ, mats.stoneLight, frontX, 3.8 + (H - 3.8) / 2, -(portalHalfZ + wingZ / 2));
  addBox(g, frontThick, 4.6, portalHalfZ * 2 + 0.4, mats.stoneLight, frontX, 17.3, 0);

  // Authentic Coffered Acoustic Grid Ceiling under Giant Sky Portal
  const soffit = new THREE.Mesh(new THREE.PlaneGeometry(frontThick, portalHalfZ * 2), mats.cofferedCeiling);
  soffit.rotation.x = Math.PI / 2;
  soffit.position.set(frontX, 14.98, 0);
  g.add(soffit);

  // Asymmetric Recessed Dark-Teal Glass Curtain Bays on East Facade (exact scout 03 rhythm!)
  for (const [gz, gw] of [[22.5, 5.8], [29.2, 4.8], [-21.5, 5.4], [-36.5, 2.8], [-40.0, 1.6]]) {
    addBox(g, 1.3, H - 4.6, gw, mats.glassTall, frontX + frontThick / 2 - 0.35, 3.8 + (H - 4.6) / 2, gz);
    // Visible warm interior floor slabs & reading lamp ceiling strips behind glass
    for (const fy of [7.8, 11.8, 15.8]) {
      addBox(g, 0.6, 0.28, gw - 0.3, mats.stoneWarm, frontX + frontThick / 2 - 0.8, fy, gz, { cast: false });
    }
  }
  for (const gz of [41.5, -43.0]) {
    addBox(g, 0.85, H - 5.4, 1.1, mats.stoneDark, frontX + frontThick / 2 - 0.2, 3.8 + (H - 5.4) / 2, gz);
  }

  // Interior Double-Height Atrium Glass Entrance Portals flanking the giant archway + illuminated entrance vestibule
  for (const sz of [-portalHalfZ, portalHalfZ]) {
    const inward = sz > 0 ? -0.4 : 0.4;
    addBox(g, 16.0, 10.2, 0.85, mats.glassTall, frontX, 9.2, sz + inward);
    addBox(g, 16.6, 1.2, 1.15, mats.stoneLight, frontX, 7.9, sz + inward);
    addBox(g, 14.4, 3.8, 0.55, mats.glassMain, frontX, 5.7, sz + inward * 1.4);
    // Warm coffered ceiling downlights above entrance doors
    addBox(g, 8.0, 0.12, 0.4, mats.lampGlow, frontX, 7.25, sz + inward * 1.8, { cast: false });
  }
  // Quiet stone reading benches on the elevated grand archway terrace
  for (const bz of [-11.5, 11.5]) {
    addBox(g, 3.4, 0.48, 0.72, mats.stoneWarm, 24.5, 4.04, bz);
  }

  // 4. North, South & West Courtyard Wings wrapping the sunlit inner courtyard!
  addBox(g, 72, H - 3.8, 22, mats.stoneLight, -11, 3.8 + (H - 3.8) / 2, -35);
  addBox(g, 56, H - 5.4, 1.2, mats.glassMain, -8, 3.8 + (H - 5.4) / 2, -24.2);

  addBox(g, 72, H - 3.8, 22, mats.stoneLight, -11, 3.8 + (H - 3.8) / 2, 35);
  addBox(g, 56, H - 5.4, 1.2, mats.glassMain, -8, 3.8 + (H - 5.4) / 2, 24.2);

  // West Back Courtyard Wing (3-story continuous ribbon glazing framed by white limestone bands!)
  addBox(g, 22, H - 3.8, 48, mats.stoneLight, -36, 3.8 + (H - 3.8) / 2, 0);
  addBox(g, 1.3, H - 5.0, 46, mats.glassMain, -25.2, 3.8 + (H - 5.0) / 2, 0);
  for (const fy of [7.9, 12.0, 16.1]) {
    addBox(g, 1.7, 0.58, 46.6, mats.stoneLight, -25.0, fy, 0);
  }
  for (const fz of [-14, -4.5, 4.5, 14]) {
    addBox(g, 1.6, H - 4.8, 0.7, mats.stoneLight, -25.0, 3.8 + (H - 4.8) / 2, fz);
  }

  // Rooftop perimeter parapet coping, 4 dark-blue solar panel arrays & skylight louver vents (exact west_axis_zoom_top.png!)
  addBox(g, W + 0.6, 0.45, D + 0.6, mats.stoneWarm, 0, H + 0.15, 0, { cast: false });
  const solarMat = new THREE.MeshStandardMaterial({ color: '#1b3556', roughness: 0.22, metalness: 0.65 });
  for (let i = 0; i < 4; i++) {
    addBox(g, 16.5, 0.32, 1.85, solarMat, 14, H + 0.55, -36 + i * 3.4, { cast: false });
  }
  for (let i = 0; i < 6; i++) {
    addBox(g, 2.4, 0.42, 1.4, mats.stoneGrey, 37, H + 0.52, -33 + i * 3.1, { cast: false });
    addBox(g, 2.4, 0.42, 1.4, mats.stoneGrey, 37, H + 0.52, 18 + i * 3.1, { cast: false });
  }

  // 5. Inner Sunken Courtyard Railing & Landscaped Garden
  const railX = 20.5;
  addBox(g, 0.12, 0.08, 31.0, mats.steelDark, railX, 4.95, 0);
  addBox(g, 0.08, 0.05, 31.0, mats.steelDark, railX, 4.45, 0);
  for (let pz = -15; pz <= 15; pz += 3) {
    addBox(g, 0.08, 1.15, 0.08, mats.steelDark, railX, 4.38, pz);
  }
  addBox(g, 34, 0.24, 34, mats.grassCourtyard, -2, 3.92, 0, { cast: false });

  // 6. Vertical Bronze-Gold Brush Lettering 「图书馆」 on North corner of East Facade
  const libSignMat = createSignMaterial('图书馆', {
    fg: '#b89452',
    width: 128,
    height: 384,
    fontSize: 82,
    vertical: true,
    transparent: true,
    serif: true,
  });
  const libSign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 7.0), libSignMat);
  libSign.position.set(frontX + frontThick / 2 + 0.08, 14.2, -39.5);
  libSign.rotation.y = Math.PI / 2;
  g.add(libSign);

  addCollider(lx, lz - 30.8, W + 1, 30.5, H);
  addCollider(lx, lz + 30.8, W + 1, 30.5, H);
  addCollider(lx - 36, lz, 22.5, 48, H);
  return g;
}
