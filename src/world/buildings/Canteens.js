import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox, addDeepFinAcademicBlock, addCanopy } from './BuildingUtils.js';

/**
 * 独立建筑模块：全校五大食堂群（严格还原 canteens_34.png！）
 *  - 西区一食堂 (-203, -537)、二食堂 (-338, -259) 与 五食堂 (-374, -257)
 *  - 东区三四食堂 (405, 309)：南北 3 层红砖连续高窗双馆 + 贯通全长 76 米的拱形钢构玻璃天廊
 *    + 西端拱门立面居中挂装官方 6 瓣蓝白中国科学院院徽 + 钢索悬挑深灰铝檐雨棚与蓝色「三食堂 / 四食堂」门牌！
 */
export function buildCanteens(mats, calligraphy, addCollider) {
  const root = new THREE.Group();

  // --- 1. 西区一食堂 (-203, -537) ---
  addDeepFinAcademicBlock(root, {
    w: 78, h: 15.2, d: 52,
    x: -203, y: 0, z: -537,
    wallMat: mats.stoneWarm, glassMat: mats.glassWarm, plinthMat: mats.stoneGrey, roofMat: mats.roofGrey,
    floors: 3, baySpan: 5.6, finDepth: 1.1,
  });
  addCanopy(root, mats, -203, 3.8, -509, 14, 4.2);
  addCollider(-203, -537, 78.5, 52.5, 16);

  // --- 2. 西区二食堂 (-338, -259) & 五食堂 (-374, -257) ---
  addDeepFinAcademicBlock(root, {
    w: 40, h: 12.2, d: 46,
    x: -338, y: 0, z: -259,
    wallMat: mats.brickDorm, glassMat: mats.glassWarm, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 3, baySpan: 5.2, finDepth: 1.0,
  });
  addCanopy(root, mats, -316.2, 3.6, -259, 4.0, 14, Math.PI / 2);
  const c2Sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.5),
    createSignMaterial('第二食堂  CANTEEN 2', { bg: '#2c221d', fg: '#ffd485', fontSize: 44 })
  );
  c2Sign.position.set(-317.6, 5.4, -259);
  c2Sign.rotation.y = Math.PI / 2;
  root.add(c2Sign);
  addCollider(-338, -259, 40.5, 46.5, 13);

  addDeepFinAcademicBlock(root, {
    w: 19, h: 11.8, d: 48,
    x: -374, y: 0, z: -257,
    wallMat: mats.brickFine, glassMat: mats.glassWarm, plinthMat: mats.stoneLight, roofMat: mats.roofGrey,
    floors: 3, baySpan: 5.0, finDepth: 0.9, hasPenthouse: false,
  });
  addCollider(-374, -257, 19.5, 48.5, 12.5);

  // --- 3. 东区三四食堂与 76 米贯通拱形玻璃连廊 (405, 309 — exact canteens_34.png!) ---
  {
    const cx = 405;
    const cz = 309;
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);

    // North Canteen 3 (Z = -26, 76m × 34m × 15.5m)
    addDeepFinAcademicBlock(g, {
      w: 76, h: 15.5, d: 34,
      x: 0, y: 0, z: -26,
      wallMat: mats.brickDorm, glassMat: mats.glassMain, plinthMat: mats.stoneDark, roofMat: mats.roofGrey,
      floors: 3, baySpan: 5.8, finDepth: 0.75, hasPenthouse: true,
    });
    // South Canteen 4 (Z = +26, 76m × 34m × 15.5m)
    addDeepFinAcademicBlock(g, {
      w: 76, h: 15.5, d: 34,
      x: 0, y: 0, z: 26,
      wallMat: mats.brickDorm, glassMat: mats.glassMain, plinthMat: mats.stoneDark, roofMat: mats.roofGrey,
      floors: 3, baySpan: 5.8, finDepth: 0.75, hasPenthouse: true,
    });

    // Cable-stayed dark aluminum cantilevered entrance canopies + bold BLUE 「三食堂」「四食堂」 signs on West facade!
    const addCableCanopy = (czPos, label) => {
      addBox(g, 4.6, 0.35, 13.5, mats.steelDark, -40.2, 4.8, czPos);
      // 5 diagonal tension cables anchoring canopy back to brick wall
      for (let i = -2; i <= 2; i++) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 5.2, 6), mats.steelLight);
        rod.position.set(-40.0, 6.7, czPos + i * 2.6);
        rod.rotation.z = -0.68;
        g.add(rod);
      }
      // Entrance steps
      addBox(g, 3.2, 0.9, 7.6, mats.stoneLight, -39.5, 0.45, czPos);
      // Bold UCAS blue signage 「三食堂」 / 「四食堂」 mounted on canopy fascia
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 1.45),
        createSignMaterial(label, { bg: '#1e5aa8', fg: '#ffffff', width: 384, height: 96, fontSize: 58 })
      );
      sign.position.set(-42.55, 5.55, czPos);
      sign.rotation.y = -Math.PI / 2;
      g.add(sign);
    };
    addCableCanopy(-24, '三 食 堂');
    addCableCanopy(24, '四 食 堂');

    // FULL-LENGTH 76-METER EAST-WEST ARCHED GLASS BARREL-VAULT GALLERY spanning between Canteen 3 & Canteen 4!
    // Radius 9.0m spanning Z = -9..+9, running the entire length X = -37..+37 (exact canteens_34.png!)
    const vaultR = 9.0;
    const vaultLen = 74.0;
    const vault = new THREE.Mesh(
      new THREE.CylinderGeometry(vaultR, vaultR, vaultLen, 24, 1, true, 0, Math.PI),
      mats.glassClear
    );
    vault.rotation.z = Math.PI / 2;
    vault.position.set(0, 12.6, 0);
    g.add(vault);

    // Steel structural arch ribs every 6.2m along the entire 74m barrel vault
    for (let rx = -37; rx <= 37; rx += 6.16) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(vaultR + 0.08, 0.16, 8, 26, Math.PI), mats.steelDark);
      rib.rotation.y = Math.PI / 2;
      rib.position.set(rx, 12.6, 0);
      g.add(rib);
    }

    // West Arch Portal Glass Curtain Wall Lunette + GIANT OFFICIAL CIRCULAR BLUE-AND-WHITE CAS EMBLEM!
    const lunette = new THREE.Mesh(new THREE.CircleGeometry(vaultR, 26, 0, Math.PI), mats.glassClear);
    lunette.rotation.y = -Math.PI / 2;
    lunette.position.set(-37.0, 12.6, 0);
    g.add(lunette);

    const embDisc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), calligraphy.officialEmblem);
    embDisc.rotation.y = -Math.PI / 2;
    embDisc.position.set(-37.18, 16.5, 0);
    g.add(embDisc);

    // Paved sunlit granite gallery floor running the entire 76m length between Canteen 3 & Canteen 4!
    addBox(g, 76, 0.24, 19, mats.walkway, 0, 0.12, 0, { cast: false });

    // Visible gallery dining tables down the central sunlit street between Canteen 3 & 4
    for (let tx = -28; tx <= 28; tx += 8) {
      addBox(g, 3.4, 0.1, 1.5, mats.timber, tx, 0.85, 0);
      addBox(g, 3.0, 0.8, 0.16, mats.steelDark, tx, 0.4, 0);
    }

    addCollider(cx, cz - 26, 76.5, 34.5, 16);
    addCollider(cx, cz + 26, 76.5, 34.5, 16);
    root.add(g);
  }

  return root;
}
