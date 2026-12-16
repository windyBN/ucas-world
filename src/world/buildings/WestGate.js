import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox, addSculpturalLetters } from './BuildingUtils.js';

/**
 * 独立建筑模块：西区正门（巨型花岗片麻岩校名石 + 郭沫若体真迹红字 + 波浪花坛 + 射灯 + 双拱形玻璃通道 + 升旗台 + UCAS立体字）
 */
export function buildWestGate(mats, calligraphy, addCollider, animatedProps, walkables = []) {
  const gx = -34;
  const gz = 59;
  const g = new THREE.Group();
  g.position.set(gx, 0, gz);

  // 1. Central raised oval floral garden bed + tiered lawn mound
  addBox(g, 6.4, 0.24, 21.8, mats.stoneLight, 0.9, 0.12, 0, { cast: false });
  addBox(g, 5.8, 0.34, 21.0, mats.grassCourtyard, 0.9, 0.32, 0, { cast: false });

  const moundGeo = new THREE.CylinderGeometry(1.85, 2.3, 0.58, 24);
  moundGeo.scale(1.0, 1.0, 4.4);
  const mound = new THREE.Mesh(moundGeo, mats.grassCourtyard);
  mound.position.set(-0.2, 0.62, 0);
  mound.receiveShadow = true;
  g.add(mound);

  // 1b. Rectangular Emerald Front Lawn Island directly East of West Gate Boulder (exact west_axis_zoom_top.png!)
  addBox(g, 13.6, 0.2, 22.0, mats.stoneLight, 11.4, 0.10, 0, { cast: false });
  addBox(g, 12.8, 0.24, 21.2, mats.grassCourtyard, 11.4, 0.14, 0, { cast: false });

  // 2. Rich 3D wavy red/gold/green floral mosaic bed
  const flowerRed = new THREE.MeshStandardMaterial({ color: '#c43b31', roughness: 0.9 });
  const flowerGold = new THREE.MeshStandardMaterial({ color: '#e5b83e', roughness: 0.9 });
  const flowerLeaf = new THREE.MeshStandardMaterial({ color: '#6b9445', roughness: 0.92 });
  const tuftGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const tuftPts = [];
  for (let rz = -9.6; rz <= 9.6; rz += 0.56) {
    for (let rx = 0; rx < 4; rx++) {
      const wave = Math.sin(rz * 0.75) > 0.15;
      const matType = rx === 3 ? 'leaf' : (rx === 2 || (rx === 1 && wave) ? 'gold' : 'red');
      tuftPts.push([1.85 + rx * 0.55, 0.56 - rx * 0.04, rz, matType]);
    }
  }
  const buildFlowerLayer = (type, mat) => {
    const pts = tuftPts.filter((p) => p[3] === type);
    const inst = new THREE.InstancedMesh(tuftGeo, mat, pts.length);
    const d = new THREE.Object3D();
    pts.forEach(([fx, fy, fz], i) => {
      d.position.set(fx, fy, fz);
      d.rotation.set(i * 0.7, i * 1.1, 0);
      d.scale.set(1.1, 0.72, 1.15);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
    });
    g.add(inst);
  };
  buildFlowerLayer('red', flowerRed);
  buildFlowerLayer('gold', flowerGold);
  buildFlowerLayer('leaf', flowerLeaf);

  // 3. Four architectural landscape uplight fixtures along front stone curb
  for (const uz of [-8.2, -3.2, 3.2, 8.2]) {
    addBox(g, 0.52, 0.34, 0.62, mats.stoneDark, 4.35, 0.18, uz);
    addBox(g, 0.32, 0.12, 0.36, mats.lampGlow, 4.35, 0.38, uz, { cast: false });
  }

  // 4. Sculpted Asymmetric Granite Gneiss Name Boulder (13.63m x 3.81m x 2.23m)
  const rockProfile = [
    [-6.85, 0.78, -0.55, 0.62],
    [-5.95, 1.48, -0.78, 0.88],
    [-4.95, 2.02, -0.92, 1.05],
    [-3.70, 2.38, -1.02, 1.14],
    [-2.35, 2.75, -1.08, 1.18],
    [-1.05, 3.28, -1.12, 1.20],
    [ 0.10, 3.74, -1.16, 1.18],
    [ 0.95, 3.82, -1.14, 1.15],
    [ 2.05, 3.55, -1.08, 1.14],
    [ 3.15, 2.95, -0.98, 1.12],
    [ 4.20, 2.32, -0.88, 1.05],
    [ 5.15, 1.78, -0.76, 0.92],
    [ 6.10, 1.15, -0.60, 0.75],
    [ 6.75, 0.68, -0.42, 0.52],
  ];
  const rockPositions = [];
  const rockUVs = [];
  const rockIndices = [];
  const ringCount = 7;
  for (let s = 0; s < rockProfile.length; s++) {
    const [pz, topY, bx, fx] = rockProfile[s];
    const u = (pz + 6.85) / 13.6;
    const jitter = Math.sin(s * 2.3) * 0.07;
    const ring = [
      [fx + 0.06, 0.0, pz, u, 0.0],
      [fx + 0.02, Math.min(topY * 0.66, 2.18), pz, u, 0.55],
      [fx * 0.58 + jitter, topY * 0.88, pz, u, 0.84],
      [0.08 + jitter * 0.8, topY, pz, u, 1.0],
      [bx * 0.55 - jitter, topY * 0.82, pz, u, 0.78],
      [bx, topY * 0.42, pz, u, 0.4],
      [bx - 0.08, 0.0, pz, u, 0.0],
    ];
    for (const pt of ring) {
      rockPositions.push(pt[0], pt[1], pt[2]);
      rockUVs.push(pt[3], pt[4]);
    }
    if (s > 0) {
      const prev = (s - 1) * ringCount;
      const curr = s * ringCount;
      for (let r = 0; r < ringCount - 1; r++) {
        rockIndices.push(prev + r, curr + r, curr + r + 1);
        rockIndices.push(prev + r, curr + r + 1, prev + r + 1);
      }
    }
  }
  const addEndCap = (sliceIdx, flip) => {
    const base = sliceIdx * ringCount;
    const centerIdx = rockPositions.length / 3;
    const [pz, topY] = rockProfile[sliceIdx];
    rockPositions.push(0, topY * 0.35, pz);
    rockUVs.push(sliceIdx === 0 ? 0 : 1, 0.35);
    for (let r = 0; r < ringCount - 1; r++) {
      if (flip) rockIndices.push(centerIdx, base + r + 1, base + r);
      else rockIndices.push(centerIdx, base + r, base + r + 1);
    }
  };
  addEndCap(0, false);
  addEndCap(rockProfile.length - 1, true);

  const boulderGeo = new THREE.BufferGeometry();
  boulderGeo.setAttribute('position', new THREE.Float32BufferAttribute(rockPositions, 3));
  boulderGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rockUVs, 2));
  boulderGeo.setIndex(rockIndices);
  boulderGeo.computeVertexNormals();

  const boulder = new THREE.Mesh(boulderGeo, mats.graniteBoulder);
  boulder.position.set(0, 0.78, 0);
  boulder.castShadow = true;
  boulder.receiveShadow = true;
  g.add(boulder);

  // 5. OFFICIAL GUO MORUO (郭沫若体) VERMILION CALLIGRAPHY 「中国科学院大学」 ON FRONT & BACK FACES!
  const titleEast = new THREE.Mesh(new THREE.PlaneGeometry(8.9, 2.05), calligraphy.horizontalRed);
  titleEast.position.set(1.24, 1.92, 0.05);
  titleEast.rotation.y = Math.PI / 2;
  g.add(titleEast);
  const titleWest = titleEast.clone();
  titleWest.position.set(-1.14, 1.92, 0.05);
  titleWest.rotation.y = -Math.PI / 2;
  g.add(titleWest);

  // 6. Dual Arched Frosted-Glass Pedestrian Entrance / Exit Tunnels (「入口」「出口」) + White Steel Guardrails
  const buildArchTunnel = (tz, label) => {
    const tg = new THREE.Group();
    tg.position.set(0, 0, tz);

    const archGeo = new THREE.CylinderGeometry(2.75, 2.75, 9.2, 22, 1, true, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    const arch = new THREE.Mesh(archGeo, mats.glassFrosted);
    arch.position.set(0, 2.1, 0);
    tg.add(arch);

    for (const sz of [-2.75, 2.75]) {
      addBox(tg, 9.2, 2.1, 0.12, mats.glassFrosted, 0, 1.05, sz, { cast: false });
    }
    for (let rx = -4.5; rx <= 4.5; rx += 1.5) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.08, 6, 18, Math.PI), mats.steelLight);
      rib.rotation.y = Math.PI / 2;
      rib.position.set(rx, 2.1, 0);
      tg.add(rib);
    }
    // White tubular pedestrian queue railings outside tunnel mouth
    for (const rz of [-1.4, 1.4]) {
      addBox(tg, 3.2, 0.06, 0.06, mats.plasterWhite, 6.2, 0.95, rz);
      for (const rx of [4.8, 6.2, 7.6]) {
        addBox(tg, 0.06, 0.95, 0.06, mats.plasterWhite, rx, 0.48, rz);
      }
    }
    const signMat = createSignMaterial(label, { bg: '#1e4b85', fg: '#ffffff', width: 256, height: 96, fontSize: 52 });
    const sEast = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.82), signMat);
    sEast.position.set(4.65, 3.65, 0);
    sEast.rotation.y = Math.PI / 2;
    tg.add(sEast);
    const sWest = sEast.clone();
    sWest.position.set(-4.65, 3.65, 0);
    sWest.rotation.y = -Math.PI / 2;
    tg.add(sWest);
    g.add(tg);
  };
  buildArchTunnel(-15.5, '入 口');
  buildArchTunnel(15.5, '出 口');

  // 7. Perimeter Red-Brick Fence Piers, Wrought-Iron Railings, Timber Planters & Granite Bollards
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const pz = side * (22 + i * 7.5);
      addBox(g, 1.1, 3.1, 1.1, mats.brick, 0, 1.55, pz);
      addBox(g, 1.35, 0.25, 1.35, mats.stoneLight, 0, 3.18, pz);
      if (i < 3) {
        addBox(g, 0.14, 2.3, 6.4, mats.steelDark, 0, 1.5, pz + side * 3.75, { cast: false });
      }
    }
    addBox(g, 1.8, 0.95, 5.2, mats.timber, 4.2, 0.475, side * 24.5);
    addBox(g, 1.5, 0.35, 4.9, mats.grassCourtyard, 4.2, 1.02, side * 24.5, { cast: false });
    for (let b = 0; b < 3; b++) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mats.stoneLight);
      ball.position.set(6.5, 0.34, side * (8 + b * 4.5));
      ball.castShadow = true;
      g.add(ball);
    }
  }

  // 8. Giant 3D White 「UCAS」 Lawn Sculpture on the Unbroken Grand Green Lawn (world -89, 43.5 -> local -55, -15.5)
  //    & Exact 11.9m × 11.9m 4-Step Flagpole Platform with North/South Tubular Stainless Railings (exact flag_platform.png!)
  addSculpturalLetters(g, 'UCAS', -55, 0.25, -15.5, Math.PI / 2, '#f5f4ee', 1.38);

  const flagG = new THREE.Group();
  flagG.position.set(-57, 0.22, 0); // World (-91, 0.22, 59) — exact real UCAS Flagpole inside the Grand Green Lawn!
  // 4-step monumental square pale-stone podium (11.9m -> 10.6m -> 9.3m -> 8.0m!)
  addBox(flagG, 11.9, 0.20, 11.9, mats.stoneLight, 0, 0.10, 0);
  addBox(flagG, 10.6, 0.20, 10.6, mats.stoneLight, 0, 0.30, 0);
  addBox(flagG, 9.3, 0.20, 9.3, mats.stoneLight, 0, 0.50, 0);
  addBox(flagG, 8.0, 0.24, 8.0, mats.stoneWarm, 0, 0.72, 0);
  // Dark-granite central mast plinth with pale stone cap (exact flag_platform.png!)
  addBox(flagG, 1.85, 0.55, 1.85, mats.stoneDark, 0, 1.10, 0);
  addBox(flagG, 2.02, 0.14, 2.02, mats.stoneLight, 0, 1.44, 0);

  // Authentic Stainless-Steel Tubular Railings along North & South rims of top podium (exact flag_platform.png!)
  for (const rz of [-3.85, 3.85]) {
    addBox(flagG, 7.6, 0.06, 0.06, mats.steelLight, 0, 1.72, rz);
    addBox(flagG, 7.6, 0.04, 0.04, mats.steelLight, 0, 1.32, rz);
    for (let px = -3.8; px <= 3.81; px += 0.95) {
      addBox(flagG, 0.05, 0.92, 0.05, mats.steelLight, px, 1.28, rz);
    }
  }

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 19.5, 12), mats.steelLight);
  pole.position.set(0, 11.0, 0);
  pole.castShadow = true;
  flagG.add(pole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), mats.gold);
  finial.position.set(0, 20.9, 0);
  flagG.add(finial);

  const flagGeo = new THREE.PlaneGeometry(3.8, 2.5, 16, 8);
  flagGeo.translate(1.9, 0, 0);
  const fc = document.createElement('canvas');
  fc.width = 256;
  fc.height = 170;
  const fctx = fc.getContext('2d');
  fctx.fillStyle = '#de2910';
  fctx.fillRect(0, 0, 256, 170);
  fctx.fillStyle = '#ffde00';
  const drawStar = (cx, cy, r) => {
    fctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.4;
      if (i === 0) fctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      else fctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    fctx.closePath();
    fctx.fill();
  };
  drawStar(46, 46, 20);
  drawStar(84, 22, 7);
  drawStar(98, 38, 7);
  drawStar(98, 60, 7);
  drawStar(84, 76, 7);
  const flagTex = new THREE.CanvasTexture(fc);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.65 })
  );
  flagMesh.position.set(0.1, 19.4, 0);
  flagMesh.castShadow = true;
  flagG.add(flagMesh);
  animatedProps.flag = flagMesh;
  g.add(flagG);

  // Make the 4-step Flagpole Platform walkable so players can climb up for photos!
  walkables.push({
    minX: gx - 57 - 6.0,
    maxX: gx - 57 + 6.0,
    minZ: gz - 6.0,
    maxZ: gz + 6.0,
    getHeight: (wx, wz) => {
      const d = Math.max(Math.abs(wx - (gx - 57)), Math.abs(wz - gz));
      if (d <= 4.0) return 1.06;
      if (d <= 4.65) return 0.82;
      if (d <= 5.3) return 0.62;
      return 0.42;
    },
  });

  addCollider(gx, gz, 5.2, 22.6, 5);
  addCollider(gx, gz - 34, 1.8, 25, 4);
  addCollider(gx, gz + 34, 1.8, 25, 4);
  return g;
}
