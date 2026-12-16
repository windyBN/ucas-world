import * as THREE from 'three';
import { getTerrainHeight, getJingjiaCenterX } from './EnvironmentBuilder.js';

function randSeed(i) {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * High-craft InstancedMesh Tree System (~1,150 lush UCAS Yanqihu campus & hillside trees!)
 * Aligned with the REAL tilted Jingjia Road greenbelts, Library ceremonial plaza, Teaching 1 ginkgo lane,
 * Guoke Cafe & Lighthouse grove, and surrounding Yanshan mountain pine slopes.
 */
export function buildCampusTrees(colliders) {
  const group = new THREE.Group();
  const placements = [];

  const isClear = (x, z) => {
    // Keep tilted Jingjia Road clear
    const jx = getJingjiaCenterX(z);
    if (Math.abs(x - jx) < 16.5) return false;
    // Keep UCAS Bridge (Z=-91) & Guoke Underpass (Z=234) corridors clear (including full approach ramps!)
    if (Math.abs(z + 91) < 14 && Math.abs(x - jx) < 88) return false;
    if (Math.abs(z - 234) < 16 && Math.abs(x - jx) < 78) return false;
    // Keep entire West Gate -> Entry Square -> Grand Green Lawn -> Rose Plaza -> Library Axis clear of random trees
    // (we plant the exact 1:1 real formal tree ranks & forecourt groves explicitly below!)
    if (Math.abs(z - 59) < 62 && x > -210 && x < -10) return false;
    // Keep main N-S avenues clear
    if (Math.abs(x + 55) < 9 || Math.abs(x + 250) < 8 || Math.abs(x - 105) < 8 || Math.abs(x - 325) < 8) return false;
    // Keep West & East Stadiums clear
    if (Math.abs(x + 475) < 52 && Math.abs(z + 615) < 92) return false;
    if (Math.abs(x - 645) < 52 && Math.abs(z - 435) < 92) return false;
    // Keep Two Bombs Museum, Yanqi Overlook & Lakefront Pier clear
    if (Math.abs(x + 165) < 48 && Math.abs(z + 755) < 42) return false;
    if (Math.abs(x + 52) < 26 && Math.abs(z + 735) < 56) return false;
    if (x > 735 && Math.abs(z - 220) < 48) return false;
    // Keep all building footprints clear (+4m buffer)
    for (const c of colliders) {
      if (x > c.minX - 4.0 && x < c.maxX + 4.0 && z > c.minZ - 4.0 && z < c.maxZ + 4.0) {
        return false;
      }
    }
    return true;
  };

  // 1. Formal Tree-Lined Avenues along Tilted Jingjia Road Greenbelt & Main Spines!
  for (let z = -540; z <= 540; z += 18) {
    const jx = getJingjiaCenterX(z);
    for (const tx of [jx - 21, jx + 21, -44, -66, 94, 116]) {
      if (isClear(tx, z)) {
        placements.push({
          x: tx,
          y: 0,
          z,
          scale: 0.94 + randSeed(placements.length) * 0.3,
          rotY: randSeed(placements.length + 7) * Math.PI * 2,
          species: tx === -44 && z > -160 && z < 80 ? 'ginkgo' : 'deciduous',
        });
      }
    }
  }

  // 2. EXACT 1:1 West Zone Central Axis Formal Tree Ranks & Library Forecourt Groves (matching west_axis_zoom_top.png!)
  // 2a. Twin formal 7-tree ranks along North (Z=14.5) & South (Z=103.5) edges of the Grand Unbroken Green Lawn!
  for (let i = 0; i < 7; i++) {
    const tx = -83 - i * 7.4;
    for (const tz of [14.5, 103.5]) {
      placements.push({
        x: tx,
        y: 0.23,
        z: tz,
        scale: 0.92 + randSeed(i * 13 + tz) * 0.16,
        rotY: randSeed(i * 7 + tz) * Math.PI * 2,
        species: 'deciduous',
      });
    }
  }
  // 2b. Embedded Rose Plaza Corner Green Lawn Island Trees (NW island: 3 trees, SW island: 3 trees)
  for (const [tx, tz] of [
    [-166, 15.5], [-160, 18.5], [-154, 15.5],
    [-165, 100.5], [-158, 102.5], [-151, 100.5],
  ]) {
    placements.push({
      x: tx,
      y: 0.23,
      z: tz,
      scale: 0.86 + randSeed(tx + tz) * 0.18,
      rotY: randSeed(tx * 3) * Math.PI * 2,
      species: 'deciduous',
    });
  }
  // 2c. Library Flanking Twin Forecourt Groves (exact 2×4 tree groves North & South of the 18-step Library staircase!)
  for (const gx of [-188, -196]) {
    for (const gz of [16, 23, 30, 37, 81, 88, 95, 102]) {
      placements.push({
        x: gx,
        y: 0.22,
        z: gz,
        scale: 0.9 + randSeed(gx * 5 + gz) * 0.2,
        rotY: randSeed(gx + gz * 2) * Math.PI * 2,
        species: 'deciduous',
      });
    }
  }
  // 2d. Teaching Building 1 South Facade Row (Z = -8.5) & South Axis Road Curb Row (Z = 123.5)
  for (let x = -86; x >= -190; x -= 11) {
    if (x < -126 || x > -110) {
      placements.push({ x, y: 0, z: -8.5, scale: 0.95, rotY: x * 0.7, species: 'deciduous' });
    }
    placements.push({ x, y: 0, z: 123.5, scale: 0.95, rotY: x * 0.5, species: 'deciduous' });
  }
  // 2e. Library Sunken Inner Courtyard Trees (3 slender trees inside the Library courtyard!)
  for (const [tx, tz] of [[-244, 49], [-244, 67], [-253, 66]]) {
    placements.push({ x: tx, y: 3.92, z: tz, scale: 0.62, rotY: tx, species: 'deciduous' });
  }

  // 3. Memorial Lighthouse & Guoke Cafe Lush Grove
  for (let i = 0; i < 65; i++) {
    const a = randSeed(i * 3 + 11) * Math.PI * 2;
    const r = 18 + randSeed(i * 5 + 19) * 70;
    const tx = -285 + Math.cos(a) * r;
    const tz = -285 + Math.sin(a) * r;
    if (isClear(tx, tz)) {
      placements.push({
        x: tx,
        y: 0,
        z: tz,
        scale: 0.9 + randSeed(i * 7) * 0.42,
        rotY: randSeed(i * 11) * Math.PI * 2,
        species: i % 4 === 0 ? 'ginkgo' : 'deciduous',
      });
    }
  }

  // 4. Campus Parkland & Surrounding Yanshan Mountain Pine Forests!
  for (let i = 0; i < 1150; i++) {
    const rx = (randSeed(i * 2.1 + 100) - 0.5) * 1850 + 60;
    const rz = (randSeed(i * 3.7 + 200) - 0.5) * 1850 - 40;
    if (rx > 720 && rz > -240 && rz < 700) continue; // Keep Yanqi Lake clear
    const y = getTerrainHeight(rx, rz);
    if (y > 120) continue; // Rocky summits
    if (y < 0.5 && !isClear(rx, rz)) continue;

    placements.push({
      x: rx,
      y,
      z: rz,
      scale: y > 5 ? 1.35 + randSeed(i * 9) * 0.85 : 0.88 + randSeed(i * 9) * 0.48,
      rotY: randSeed(i * 13) * Math.PI * 2,
      species: y > 4 ? 'pine' : (i % 7 === 0 ? 'ginkgo' : 'deciduous'),
    });
  }

  const broad = placements.filter((p) => p.species !== 'pine');
  const pines = placements.filter((p) => p.species === 'pine');

  if (broad.length > 0) {
    const lowerTrunkGeo = new THREE.CylinderGeometry(0.18, 0.25, 1.35, 7);
    lowerTrunkGeo.translate(0, 0.675, 0);
    const upperTrunkGeo = new THREE.CylinderGeometry(0.11, 0.18, 2.4, 7);
    upperTrunkGeo.translate(0, 2.5, 0);

    const whiteMat = new THREE.MeshStandardMaterial({ color: '#e8e5dc', roughness: 0.92 });
    const barkMat = new THREE.MeshStandardMaterial({ color: '#5c4534', roughness: 0.95 });

    const leafC = document.createElement('canvas');
    leafC.width = 256;
    leafC.height = 256;
    const lctx = leafC.getContext('2d');
    lctx.fillStyle = '#c8d6a8';
    lctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const lx = randSeed(i * 1.7 + 3) * 256;
      const ly = randSeed(i * 3.1 + 9) * 256;
      const lr = 3 + randSeed(i * 5.3) * 8;
      const shade = randSeed(i * 7.9);
      lctx.fillStyle = shade > 0.62 ? 'rgba(255,255,230,0.45)' : (shade < 0.35 ? 'rgba(30,55,20,0.42)' : 'rgba(120,165,75,0.45)');
      lctx.beginPath();
      lctx.arc(lx, ly, lr, 0, Math.PI * 2);
      lctx.fill();
    }
    const leafTex = new THREE.CanvasTexture(leafC);
    leafTex.wrapS = THREE.RepeatWrapping;
    leafTex.wrapT = THREE.RepeatWrapping;
    leafTex.repeat.set(2, 2);
    leafTex.colorSpace = THREE.SRGBColorSpace;

    const crown1Geo = new THREE.IcosahedronGeometry(2.05, 2);
    crown1Geo.scale(1.02, 1.18, 1.02);
    crown1Geo.translate(0, 5.15, 0);

    const crown2Geo = new THREE.IcosahedronGeometry(1.58, 2);
    crown2Geo.scale(1.0, 1.08, 1.0);
    crown2Geo.translate(1.12, 4.35, 0.62);

    const crown3Geo = new THREE.IcosahedronGeometry(1.52, 2);
    crown3Geo.scale(1.0, 1.08, 1.0);
    crown3Geo.translate(-1.05, 4.45, -0.58);

    const foliageMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: leafTex,
      bumpMap: leafTex,
      bumpScale: 0.14,
      roughness: 0.9,
      metalness: 0.0,
    });

    const mLow = new THREE.InstancedMesh(lowerTrunkGeo, whiteMat, broad.length);
    const mUp = new THREE.InstancedMesh(upperTrunkGeo, barkMat, broad.length);
    const mC1 = new THREE.InstancedMesh(crown1Geo, foliageMat, broad.length);
    const mC2 = new THREE.InstancedMesh(crown2Geo, foliageMat, broad.length);
    const mC3 = new THREE.InstancedMesh(crown3Geo, foliageMat, broad.length);
    mLow.castShadow = true;
    mC1.castShadow = true;
    mC1.receiveShadow = true;
    mC2.castShadow = true;
    mC3.castShadow = true;

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    broad.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mLow.setMatrixAt(idx, dummy.matrix);
      mUp.setMatrixAt(idx, dummy.matrix);
      mC1.setMatrixAt(idx, dummy.matrix);
      mC2.setMatrixAt(idx, dummy.matrix);
      mC3.setMatrixAt(idx, dummy.matrix);

      const n = randSeed(idx * 5.3);
      if (p.species === 'ginkgo') {
        col.setHSL(0.13 + n * 0.04, 0.56, 0.34 + n * 0.08);
      } else {
        col.setHSL(0.28 + (n - 0.5) * 0.06, 0.44 + n * 0.12, 0.22 + n * 0.09);
      }
      mC1.setColorAt(idx, col);
      mC2.setColorAt(idx, col.clone().offsetHSL(0.01, 0.03, 0.04));
      mC3.setColorAt(idx, col.clone().offsetHSL(-0.01, 0, -0.04));
    });

    mC1.instanceColor.needsUpdate = true;
    mC2.instanceColor.needsUpdate = true;
    mC3.instanceColor.needsUpdate = true;
    group.add(mLow, mUp, mC1, mC2, mC3);
  }

  if (pines.length > 0) {
    const pTrunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 3.2, 6);
    pTrunkGeo.translate(0, 1.6, 0);
    const pTier1 = new THREE.ConeGeometry(2.6, 5.2, 7);
    pTier1.translate(0, 5.1, 0);
    const pTier2 = new THREE.ConeGeometry(1.9, 4.4, 7);
    pTier2.translate(0, 7.6, 0);

    const pBark = new THREE.MeshStandardMaterial({ color: '#4d392b', roughness: 0.96 });
    const pFoliage = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true });

    const mTr = new THREE.InstancedMesh(pTrunkGeo, pBark, pines.length);
    const mT1 = new THREE.InstancedMesh(pTier1, pFoliage, pines.length);
    const mT2 = new THREE.InstancedMesh(pTier2, pFoliage, pines.length);
    mT1.castShadow = true;

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    pines.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mTr.setMatrixAt(idx, dummy.matrix);
      mT1.setMatrixAt(idx, dummy.matrix);
      mT2.setMatrixAt(idx, dummy.matrix);

      const n = randSeed(idx * 7.1 + 50);
      col.setHSL(0.32 + (n - 0.5) * 0.05, 0.38, 0.21 + n * 0.08);
      mT1.setColorAt(idx, col);
      mT2.setColorAt(idx, col.clone().offsetHSL(0, 0, 0.04));
    });

    mT1.instanceColor.needsUpdate = true;
    mT2.instanceColor.needsUpdate = true;
    group.add(mTr, mT1, mT2);
  }

  return { group, count: placements.length };
}
