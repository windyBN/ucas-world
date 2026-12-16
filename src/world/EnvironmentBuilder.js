import * as THREE from 'three';

function addFlat(parent, w, d, mat, x, y, z, rotY = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = rotY;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Exact real-world tilted Jingjia Road (G111) centerline X as a function of Z!
 * Passes through X≈-40 at Z=-650 (NW), X≈18 at Z=-91 (UCAS Bridge), X≈36 at Z=+59 (West Gate), X≈56 at Z=+234 (Underpass), X≈95 at Z=+600 (SE)
 */
export function getJingjiaCenterX(z) {
  return 29 + z * 0.112;
}

/**
 * Real-world Yanshan Mountain Valley terrain wrapping cleanly around the true 1.3km Yanqihu campus footprint!
 */
export function getTerrainHeight(x, z) {
  // Carve deep open sunken trench in the coarse terrain mesh for Guoke Underpass (Z = 224..244, X = -16..+126)
  // Widened to uLx < 88, uLz < 32 so coarse 20.7m terrain vertices drop cleanly below the -4.6m roadway;
  // crisp split grass planes at Y=0.04 frame the exact Z=224..244 trench edges (and physics clamps surface terrain >= 0).
  const uCx = getJingjiaCenterX(234); // ~55.2
  const uLx = Math.abs(x - uCx);
  const uLz = Math.abs(z - 234);
  if (uLx < 88 && uLz < 32) {
    return -6.0;
  }

  // Flat campus valley envelope covering West Dorms (-540,-700) to East Stadium (+720,+620)
  const dx = Math.max(0, Math.abs(x - 85) - 660);
  const dz = Math.max(0, Math.abs(z + 30) - 700);
  const distOutside = Math.hypot(dx, dz);
  if (distOutside <= 0.1) return 0;

  // East / Southeast Yanqi Lake basin stays low!
  if (x > 745 && z > -250 && z < 720) {
    const lakeRamp = THREE.MathUtils.smoothstep(x, 745, 830);
    return -lakeRamp * 2.5;
  }

  const ramp = THREE.MathUtils.smoothstep(distOutside, 0, 380);
  const n1 = Math.sin(x * 0.0038 + 0.7) * Math.cos(z * 0.0042 - 0.4);
  const n2 = Math.sin(x * 0.009 - z * 0.008) * 0.45;
  const n3 = Math.cos(x * 0.018 + z * 0.016) * 0.18;
  const ridge = Math.abs(n1 + n2) * 0.78 + 0.36 + n3;

  // Northern Yanshan & Great Wall ridge rises dramatically behind West Dorms & Sports Center
  const northBoost = z < -620 ? 1.48 : 1.0;
  return ramp * (72 + ridge * 145) * northBoost;
}

/**
 * Builds true-to-map Yanqihu Campus Ground, Tilted Jingjia Highway, Campus Roads & Plazas,
 * Walkable 160m UCAS Bridge, Walkable Illuminated Guoke Underpass, West & East Stadiums,
 * Surrounding Yanshan Mountains, Distant Great Wall, Yanqi Lake & Sunrise Kempinski!
 */
export function buildCampusEnvironment(mats) {
  const root = new THREE.Group();
  const walkables = [];
  const colliders = [];
  const movingVehicles = [];
  const floatingSwans = [];

  // =========================================================================
  // 1. Sculpted Valley & Yanshan Mountain Terrain (2800m x 2800m)
  // =========================================================================
  {
    const size = 2900;
    const segs = 140;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const colValley = new THREE.Color('#749458');
    const colSlope = new THREE.Color('#4f7440');
    const colForest = new THREE.Color('#395c35');
    const colRock = new THREE.Color('#7a7c72');
    const colSand = new THREE.Color('#b8ab8e');
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const h = getTerrainHeight(vx, vz);
      pos.setY(i, h);

      if (h < -0.2) c.copy(colSand);
      else if (h < 1.5) c.copy(colValley);
      else if (h < 60) c.copy(colValley).lerp(colSlope, h / 60);
      else if (h < 140) c.copy(colSlope).lerp(colForest, (h - 60) / 80);
      else c.copy(colForest).lerp(colRock, Math.min(1, (h - 140) / 85));

      const jitter = Math.sin(vx * 0.03) * Math.cos(vz * 0.03) * 0.025;
      c.offsetHSL(0, 0, jitter);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrain = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0 })
    );
    terrain.receiveShadow = true;
    root.add(terrain);

    // Crisp campus grass overlay split around the Guoke Underpass open trench (Z=224..244, X=-16..126) so the trench is 100% open!
    addFlat(root, 1340, 974, mats.grass, 85, 0.04, -263); // North of underpass (Z = -750..+224)
    addFlat(root, 1340, 446, mats.grass, 85, 0.04, 467);  // South of underpass (Z = +244..+690)
    addFlat(root, 569, 20, mats.grass, -300.5, 0.04, 234); // West of underpass mouth (X = -585..-16)
    addFlat(root, 629, 20, mats.grass, 440.5, 0.04, 234);  // East of underpass mouth (X = +126..+755)
  }

  // =========================================================================
  // 2. Yanqi Lake Vista (East-Southeast) + Sunrise Kempinski + Yanqi Pagoda + Waterfront Pier!
  // =========================================================================
  {
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(760, 1200), mats.water);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(1140, -0.65, 220);
    lake.receiveShadow = true;
    root.add(lake);

    // Sunrise Kempinski Hotel (日出东方凯宾斯基酒店)
    const kempG = new THREE.Group();
    kempG.position.set(1160, 32, 160);
    const kempMat = new THREE.MeshStandardMaterial({
      color: '#d4b37a',
      roughness: 0.18,
      metalness: 0.65,
      emissive: new THREE.Color('#f0b45b'),
      emissiveIntensity: 0.16,
    });
    mats.nightWindowMats.push(kempMat);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(42, 28, 20), kempMat);
    sphere.scale.set(0.45, 1.0, 1.0);
    kempG.add(sphere);
    const kBase = new THREE.Mesh(new THREE.CylinderGeometry(52, 60, 10, 24), mats.stoneGrey);
    kBase.position.y = -30;
    kempG.add(kBase);
    root.add(kempG);

    // Iconic 9-tier Han-Tang Yanqi Pagoda (雁栖塔) on Yanqi Island North of Kempinski!
    const pagG = new THREE.Group();
    pagG.position.set(1070, 0, -25);
    const pagIsland = new THREE.Mesh(new THREE.CylinderGeometry(42, 58, 7, 20), mats.grassCourtyard);
    pagIsland.position.y = 2.5;
    pagG.add(pagIsland);
    const pagRoofMat = new THREE.MeshStandardMaterial({ color: '#46515c', roughness: 0.65 });
    const pagWallMat = new THREE.MeshStandardMaterial({ color: '#8f3928', roughness: 0.72 });
    for (let tier = 0; tier < 9; tier++) {
      const r = 11.5 - tier * 0.85;
      const ty = 8.0 + tier * 5.2;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.78, 3.8, 8), pagWallMat);
      body.position.y = ty;
      pagG.add(body);
      const eave = new THREE.Mesh(new THREE.ConeGeometry(r * 1.25, 2.2, 8), pagRoofMat);
      eave.position.y = ty + 2.3;
      pagG.add(eave);
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.4, 9.5, 8), mats.gold);
    spire.position.y = 59.5;
    pagG.add(spire);
    root.add(pagG);

    // Walkable Yanqi Lake Wooden Waterfront Boardwalk & Viewing Pier (X = 740..792, Z = 200..240)!
    const pierG = new THREE.Group();
    pierG.position.set(764, 0, 220);
    const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(10, 0.36, 78), mats.timber);
    boardwalk.position.set(-12, 0.45, 0);
    boardwalk.receiveShadow = true;
    pierG.add(boardwalk);
    const jetty = new THREE.Mesh(new THREE.BoxGeometry(28, 0.36, 12), mats.timber);
    jetty.position.set(6, 0.45, 0);
    jetty.receiveShadow = true;
    pierG.add(jetty);
    // Pier support stilts & perimeter railings + warm lakeside lanterns
    for (const px of [-6, 4, 14, 19]) {
      for (const pz of [-5.4, 5.4]) {
        const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.4, 8), mats.timberDark);
        stilt.position.set(px, -0.5, pz);
        pierG.add(stilt);
        const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.12), mats.timberDark);
        rPost.position.set(px, 1.15, pz);
        pierG.add(rPost);
      }
    }
    for (const pz of [-5.4, 5.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(26, 0.08, 0.1), mats.timberDark);
      rail.position.set(6.5, 1.62, pz);
      pierG.add(rail);
    }
    for (const lz of [-5.2, 5.2]) {
      const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), mats.steelDark);
      lPole.position.set(19, 2.1, lz);
      pierG.add(lPole);
      const lOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mats.lampGlow);
      lOrb.position.set(19, 3.75, lz);
      pierG.add(lOrb);
    }
    root.add(pierG);
    walkables.push({
      minX: 747,
      maxX: 785,
      minZ: 181,
      maxZ: 259,
      getHeight: () => 0.65,
    });

    // Graceful White Swans gliding near the Yanqi Lake viewing pier!
    const swanWhite = new THREE.MeshStandardMaterial({ color: '#f7f8fa', roughness: 0.45 });
    const beakOrange = new THREE.MeshStandardMaterial({ color: '#e67828', roughness: 0.5 });
    for (let s = 0; s < 5; s++) {
      const sg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), swanWhite);
      body.scale.set(1.4, 0.72, 0.85);
      sg.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 8), swanWhite);
      neck.position.set(0.55, 0.42, 0);
      neck.rotation.z = -0.25;
      sg.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), swanWhite);
      head.position.set(0.65, 0.82, 0);
      sg.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), beakOrange);
      beak.rotation.z = -Math.PI / 2;
      beak.position.set(0.84, 0.8, 0);
      sg.add(beak);
      const baseX = 805 + s * 14;
      const baseZ = 188 + s * 17;
      sg.position.set(baseX, -0.42, baseZ);
      root.add(sg);
      floatingSwans.push({ mesh: sg, baseX, baseZ, phase: s * 1.4, radius: 5 + (s % 3) * 3 });
    }
  }

  // =========================================================================
  // 3. Distant Great Wall & Watchtowers along Northern Yanshan Ridge!
  // =========================================================================
  {
    const gwGroup = new THREE.Group();
    const wallPts = [];
    for (let x = -720; x <= 640; x += 40) {
      const z = -960 + Math.sin(x * 0.0055) * 85;
      const y = getTerrainHeight(x, z);
      wallPts.push(new THREE.Vector3(x, y, z));
    }
    for (let i = 0; i < wallPts.length - 1; i++) {
      const p1 = wallPts[i];
      const p2 = wallPts[i + 1];
      const dist = p1.distanceTo(p2);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(dist + 2.0, 7.0, 4.0), mats.stoneWarm);
      seg.position.set(mid.x, mid.y + 3.0, mid.z);
      seg.lookAt(p2.x, p2.y + 3.0, p2.z);
      seg.rotateY(Math.PI / 2);
      gwGroup.add(seg);

      if (i % 5 === 2) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(13, 14, 13), mats.stoneWarm);
        tower.position.set(p1.x, p1.y + 6.5, p1.z);
        gwGroup.add(tower);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(14.5, 2.0, 14.5), mats.stoneGrey);
        cap.position.set(p1.x, p1.y + 14.0, p1.z);
        gwGroup.add(cap);
      }
    }
    root.add(gwGroup);
  }

  // =========================================================================
  // 4. REAL-MAP ROAD NETWORK (Tilted Jingjia Road G111 + West & East Campus Loops & Plazas!)
  // =========================================================================
  {
    // Tilted Jingjia Road (G111) running NW -> SE dividing West & East Campuses!
    // Matches getJingjiaCenterX(z) = 29 + z * 0.112 (Rx(-pi/2)*Rz(+ang) maps local +y -> worldX = worldZ * tan(+ang))
    const jingjiaAngle = Math.atan(0.112); // ~ +6.4 degrees -> X = 29 + 0.112*Z
    addFlat(root, 24, 1480, mats.roadMain, 29, 0.14, 0, jingjiaAngle);

    // --- WEST CAMPUS ROADS ---
    // Wide West Gate Entry Asphalt Square (smooth seamless asphalt between West Gate -38 and Grand Lawn -76, matching west_axis_gate_persp.png!)
    const entryAsphaltMat = new THREE.MeshStandardMaterial({ color: '#4d5866', roughness: 0.88, metalness: 0.04 });
    addFlat(root, 14, 920, mats.roadCampus, -55, 0.15, -180);
    addFlat(root, 38, 136, entryAsphaltMat, -57, 0.165, 59);   // Seamless wide West Gate Entry Plaza (X=-76..-38, Z=-9..+127)
    addFlat(root, 11, 760, mats.roadCampus, -250, 0.15, -240);
    addFlat(root, 10, 480, mats.roadCampus, -395, 0.15, -450);

    // West Gate East connection from Jingjia Rd (X=+28) cleanly up to West Gate (-34) — no dead-end lane lines behind the boulder!
    addFlat(root, 14, 64, mats.roadCampusH, -2, 0.16, 59, Math.PI / 2);
    // North & South Ceremonial Axis Perimeter Roads framing Teaching 1 (North) and Administration (South)!
    addFlat(root, 10, 220, mats.roadCampusH, -172, 0.17, 0, Math.PI / 2);   // North Axis Road (Z = 0)
    addFlat(root, 10, 220, mats.roadCampusH, -172, 0.17, 118, Math.PI / 2); // South Axis Road (Z = 118)
    // Library Front N-S Road (X = -179, separating Rose Ceremonial Plaza from Library Forecourt Groves & Grand Stairs!)
    addFlat(root, 8, 122, mats.roadCampus, -179, 0.17, 59);
    addFlat(root, 10, 290, mats.roadCampusH, -165, 0.17, -91, Math.PI / 2);
    addFlat(root, 10, 320, mats.roadCampusH, -210, 0.17, -164, Math.PI / 2);
    addFlat(root, 10, 340, mats.roadCampusH, -225, 0.17, -260, Math.PI / 2);
    addFlat(root, 10, 340, mats.roadCampusH, -225, 0.17, -365, Math.PI / 2);
    addFlat(root, 11, 420, mats.roadCampusH, -270, 0.17, -495, Math.PI / 2);
    // West approach to Guoke Underpass stops cleanly at West ramp mouth (X = -16)
    addFlat(root, 10, 165, mats.roadCampusH, -98, 0.17, 234, Math.PI / 2);

    // --- EAST CAMPUS ROADS ---
    // Split X=105 N-S spine cleanly around Guoke Underpass open East trench (Z = 224..244)!
    addFlat(root, 12, 444, mats.roadCampus, 105, 0.15, 2);    // North segment: Z = -220..+224
    addFlat(root, 12, 396, mats.roadCampus, 105, 0.15, 442);  // South segment: Z = +244..+640
    addFlat(root, 11, 780, mats.roadCampus, 325, 0.15, 230);
    addFlat(root, 10, 560, mats.roadCampus, 465, 0.15, 360);

    addFlat(root, 12, 240, mats.roadCampusH, 195, 0.17, -75, Math.PI / 2);
    // Continuous paved East Gate entrance avenue connecting Jingjia Rd (X=44) straight through East Gate (X=89) into East Campus!
    addFlat(root, 14, 316, mats.roadCampusH, 200, 0.17, 55, Math.PI / 2);
    addFlat(root, 10, 340, mats.roadCampusH, 255, 0.17, 168, Math.PI / 2);
    // East exit from Guoke Underpass starts cleanly at East ramp mouth (X = +126)
    addFlat(root, 11, 360, mats.roadCampusH, 306, 0.17, 234, Math.PI / 2);
    addFlat(root, 10, 440, mats.roadCampusH, 325, 0.17, 355, Math.PI / 2);
    addFlat(root, 10, 440, mats.roadCampusH, 345, 0.17, 465, Math.PI / 2);
    addFlat(root, 10, 320, mats.roadCampusH, 275, 0.17, 610, Math.PI / 2);

    // --- EXACT 1:1 WEST ZONE CEREMONIAL AXIS (matching west_axis_zoom_top.png & west_axis_gate_persp.png!) ---
    // 1. Grand Central Super-Block Rose-Sandstone Perimeter Promenade & Library Plaza (X = -175..-76, Z = 6..112 -> 99m x 106m!)
    addFlat(root, 99, 106, mats.plazaRose, -125.5, 0.21, 59);

    // 2. ONE MASSIVE UNBROKEN EMERALD-GREEN GRAND LAWN occupying the ENTIRE Eastern half (X = -130..-79, Z = 10..108 -> 51m x 98m!)
    //    NO central concrete path cutting the lawn — Flagpole & white UCAS letters sit directly on the lush green turf!
    addFlat(root, 51, 98, mats.grassCourtyard, -104.5, 0.23, 59);

    // 3. Three Iconic Embedded Green Lawn & Tree Islands inside the Library Rose-Sandstone Plaza (exact west_axis_zoom_top.png!)
    addFlat(root, 21, 16, mats.grassCourtyard, -160.5, 0.23, 17);  // North-West Lawn Island (with 3 trees)
    addFlat(root, 13, 16, mats.grassCourtyard, -140.5, 0.23, 17);  // North-Mid Square Lawn Island
    addFlat(root, 26, 16, mats.grassCourtyard, -158.0, 0.23, 101); // South-West Lawn Island (with 3 trees)

    // Crisp pale-stone geometric grid divider strips across the Rose Ceremonial Plaza
    addFlat(root, 44, 0.55, mats.stoneLight, -153, 0.225, 27);
    addFlat(root, 44, 0.55, mats.stoneLight, -153, 0.225, 91);
    addFlat(root, 0.55, 102, mats.stoneLight, -133.2, 0.225, 59);
    addFlat(root, 0.55, 102, mats.stoneLight, -173.8, 0.225, 59);

    // 4. Library Forecourt Pale-Stone Apron & Twin Flanking Tree Grove Lawns (North & South of 18-step stairs!)
    addFlat(root, 22, 108, mats.walkway, -194, 0.19, 59);
    addFlat(root, 16, 30, mats.grassCourtyard, -192, 0.22, 26);   // North Forecourt Tree Grove Lawn (2x4 trees)
    addFlat(root, 16, 30, mats.grassCourtyard, -192, 0.22, 92);   // South Forecourt Tree Grove Lawn (2x4 trees)

    // 5. Twin Symmetric Raised Capsule Red-and-Green Floral Median Islands inside West Gate Asphalt Entry Square (X=-58, Z=39 & Z=79)!
    const medianRedMat = new THREE.MeshStandardMaterial({ color: '#c44a3c', roughness: 0.88 });
    const medianGreenMat = new THREE.MeshStandardMaterial({ color: '#6b9445', roughness: 0.9 });
    const buildCapsuleIsland = (ix, iz, w, len) => {
      const ig = new THREE.Group();
      ig.position.set(ix, 0.16, iz);
      const r = w / 2;
      const straight = Math.max(0.5, len - w);
      const addCapLayer = (rad, stLen, h, y, mat) => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(rad * 2, h, stLen), mat);
        box.position.y = y;
        box.receiveShadow = true;
        ig.add(box);
        for (const sz of [-stLen / 2, stLen / 2]) {
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 18), mat);
          cap.position.set(0, y, sz);
          cap.receiveShadow = true;
          ig.add(cap);
        }
      };
      addCapLayer(r + 0.22, straight, 0.22, 0.11, mats.stoneLight);     // Crisp white outer curb
      addCapLayer(r, straight, 0.28, 0.16, medianGreenMat);             // Lush outer evergreen rim
      addCapLayer(r - 0.55, straight, 0.32, 0.18, medianRedMat);        // Iconic crimson-red floral oval ring
      addCapLayer(r - 1.25, straight, 0.36, 0.20, mats.grassCourtyard); // Bright green inner lawn core
      root.add(ig);
    };
    buildCapsuleIsland(-58, 39, 4.8, 21.5);
    buildCapsuleIsland(-58, 79, 4.8, 21.5);

    // 6. Crisp White Pedestrian Zebra Crosswalks along the West Ceremonial Axis!
    const addCrosswalk = (cx, cz, vertical = false, stripes = 7) => {
      for (let i = 0; i < stripes; i++) {
        const off = (i - (stripes - 1) / 2) * 1.35;
        if (vertical) addFlat(root, 0.65, 4.8, mats.plasterWhite, cx + off, 0.20, cz);
        else addFlat(root, 4.8, 0.65, mats.plasterWhite, cx, 0.20, cz + off);
      }
    };
    addCrosswalk(-69, 59, false, 8);  // Main West Gate -> Flagpole Lawn crosswalk
    addCrosswalk(-179, 59, false, 7); // Rose Plaza -> Library 18-step Grand Stairs crosswalk
    addCrosswalk(-76, 0, true, 6);    // North Road crosswalk
    addCrosswalk(-76, 118, true, 6);  // South Road crosswalk

    // East & other campus plazas
    addFlat(root, 88, 158, mats.plazaRose, 212, 0.22, -62);
    addFlat(root, 72, 165, mats.plazaGrey, 152, 0.21, 270);
    addFlat(root, 86, 66, mats.walkway, -295, 0.21, -248);
    addFlat(root, 64, 110, mats.walkway, 352, 0.21, 309);
  }

  // =========================================================================
  // 5. ICONIC 167-METER 国科大桥 (EXACT 3-ARCH GOLDEN-ORANGE BRIDGE — matching bridge.png!)
  //    3 sets of golden-orange double arches (giant main span + 2 flanking side arches),
  //    crimson running-track paving, white railings, pale-blue 「国科大桥」 signs & red height-limit circles!
  // =========================================================================
  {
    const bridgeZ = -91;
    const bridgeCenterX = getJingjiaCenterX(bridgeZ);
    const bridgeG = new THREE.Group();
    bridgeG.position.set(bridgeCenterX, 0, bridgeZ);

    const deckH = 6.6;
    const deckW = 8.4;
    const flatHalf = 46.0; // Wide 3-arch elevated span (-46..+46)
    const rampLen = 36.0;  // Smooth approach ramps (-82..-46 and +46..+82!)

    const bridgeHeightLocal = (lx) => {
      const ax = Math.abs(lx);
      if (ax <= flatHalf) return deckH;
      if (ax >= flatHalf + rampLen) return 0;
      const t = 1 - (ax - flatHalf) / rampLen;
      return deckH * (t * t * (3 - 2 * t));
    };

    walkables.push({
      minX: bridgeCenterX - (flatHalf + rampLen),
      maxX: bridgeCenterX + (flatHalf + rampLen),
      minZ: bridgeZ - deckW / 2 - 0.3,
      maxZ: bridgeZ + deckW / 2 + 0.3,
      getHeight: (wx) => bridgeHeightLocal(wx - bridgeCenterX),
    });

    const archOrangeMat = new THREE.MeshStandardMaterial({ color: '#e29842', roughness: 0.36, metalness: 0.38 });
    const deckCrimsonMat = new THREE.MeshStandardMaterial({ color: '#a8584d', roughness: 0.82 });
    const beamBrickMat = new THREE.MeshStandardMaterial({ color: '#6b3830', roughness: 0.72 });

    const segs = 50;
    const xMin = -(flatHalf + rampLen);
    const xMax = flatHalf + rampLen;
    const dx = (xMax - xMin) / segs;

    for (let i = 0; i < segs; i++) {
      const x1 = xMin + i * dx;
      const x2 = x1 + dx;
      const y1 = bridgeHeightLocal(x1);
      const y2 = bridgeHeightLocal(x2);
      const xm = (x1 + x2) / 2;
      const ym = (y1 + y2) / 2;
      const slopeLen = Math.hypot(dx, y2 - y1);
      const slopeAng = Math.atan2(y2 - y1, dx);

      // Steel box girder + dark red-brown fascia side beam + crimson deck paving
      const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.14, 0.95, deckW), beamBrickMat);
      slab.position.set(xm, ym - 0.48, 0);
      slab.rotation.z = slopeAng;
      slab.castShadow = true;
      slab.receiveShadow = true;
      bridgeG.add(slab);

      const top = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.1, 0.08, deckW - 0.6), deckCrimsonMat);
      top.position.set(xm, ym + 0.02, 0);
      top.rotation.z = slopeAng;
      top.receiveShadow = true;
      bridgeG.add(top);

      // Crisp white horizontal tubular bridge railings (exact bridge.png!)
      for (const sz of [-deckW / 2 + 0.14, deckW / 2 - 0.14]) {
        for (const rh of [0.35, 0.68, 1.05]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.06, 0.06, 0.08), mats.plasterWhite);
          rail.position.set(xm, ym + rh, sz);
          rail.rotation.z = slopeAng;
          bridgeG.add(rail);
        }
      }
    }

    // Helper to build one golden-orange double arch set (center main arch + 2 flanking side arches!)
    const addArchSet = (cx, halfSpan, rise, cableStep, groundSpring) => {
      const pts = [];
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const ax = THREE.MathUtils.lerp(cx - halfSpan, cx + halfSpan, t);
        const ay = groundSpring
          ? THREE.MathUtils.lerp(1.4, deckH + rise, Math.sin(t * Math.PI))
          : deckH + Math.sin(t * Math.PI) * rise;
        pts.push(new THREE.Vector3(ax, ay, 0));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, halfSpan > 25 ? 0.48 : 0.34, 10, false);
      for (const sz of [-deckW / 2 - 0.25, deckW / 2 + 0.25]) {
        const arch = new THREE.Mesh(geo, archOrangeMat);
        arch.position.z = sz;
        arch.castShadow = true;
        bridgeG.add(arch);

        // Vertical steel suspender cables
        for (let hx = cx - halfSpan + 6; hx <= cx + halfSpan - 6; hx += cableStep) {
          const t = (hx - (cx - halfSpan)) / (halfSpan * 2);
          const ay = groundSpring
            ? THREE.MathUtils.lerp(1.4, deckH + rise, Math.sin(t * Math.PI))
            : deckH + Math.sin(t * Math.PI) * rise;
          if (ay > deckH + 0.5) {
            const cH = ay - deckH;
            const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, cH, 6), mats.steelLight);
            cable.position.set(hx, deckH + cH / 2, sz);
            bridgeG.add(cable);
          }
        }
      }
      // Overhead lateral bracing struts between the twin arches
      for (const frac of [0.35, 0.5, 0.65]) {
        const bx = cx + (frac - 0.5) * halfSpan * 2;
        const ay = groundSpring
          ? THREE.MathUtils.lerp(1.4, deckH + rise, Math.sin(frac * Math.PI))
          : deckH + Math.sin(frac * Math.PI) * rise;
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, deckW + 0.5, 8), archOrangeMat);
        strut.rotation.x = Math.PI / 2;
        strut.position.set(bx, ay, 0);
        bridgeG.add(strut);
      }
    };

    // 3 sets of golden-orange double arches (exact bridge.png!)
    addArchSet(0, 32, 13.0, 5.2, true);      // Giant central soaring arch springing from concrete footings!
    addArchSet(-48, 17, 6.2, 5.5, false);    // West flanking arch
    addArchSet(48, 17, 6.2, 5.5, false);     // East flanking arch

    // Concrete arch spring footings + bridge support piers
    for (const px of [-32, 32]) {
      for (const pz of [-deckW / 2 - 0.25, deckW / 2 + 0.25]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 2.2), mats.stoneLight);
        foot.position.set(px, 0.9, pz);
        bridgeG.add(foot);
      }
    }
    for (const px of [-46, 46]) {
      for (const pz of [-2.4, 2.4]) {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, deckH, 10), mats.stoneGrey);
        pier.position.set(px, deckH / 2, pz);
        pier.castShadow = true;
        bridgeG.add(pier);
      }
    }

    // Iconic Pale-Blue White-Outlined 「国科大桥」 Bridge Nameplates + Red Height-Limit Circle Signs on BOTH sides!
    const bSignC = document.createElement('canvas');
    bSignC.width = 512;
    bSignC.height = 128;
    const bsctx = bSignC.getContext('2d');
    bsctx.font = '900 78px "PingFang SC", "Microsoft YaHei", sans-serif';
    bsctx.textAlign = 'center';
    bsctx.textBaseline = 'middle';
    bsctx.lineWidth = 10;
    bsctx.strokeStyle = '#ffffff';
    bsctx.strokeText('国 科 大 桥', 256, 66);
    bsctx.fillStyle = '#6ec2eb';
    bsctx.fillText('国 科 大 桥', 256, 66);
    const bSignTex = new THREE.CanvasTexture(bSignC);
    bSignTex.colorSpace = THREE.SRGBColorSpace;
    const bSignMat = new THREE.MeshStandardMaterial({ map: bSignTex, transparent: true, roughness: 0.3 });

    for (const sz of [-deckW / 2 - 0.08, deckW / 2 + 0.08]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.2), bSignMat);
      sign.position.set(0, deckH - 0.1, sz);
      if (sz < 0) sign.rotation.y = Math.PI;
      bridgeG.add(sign);
    }

    root.add(bridgeG);
  }

  // =========================================================================
  // 6. 果壳隧道 (EXACT 3-CHANNEL SPLIT-LEVEL UNDERPASS — matching underpass.png!)
  //    Central sunken 7m two-lane asphalt roadway + elevated North & South 5.6m pedestrian walkways
  //    with guardrails, concrete retaining walls, teal-and-red tunnel stripe bands & overhead LED strips!
  // =========================================================================
  {
    const uz = 234;
    const ux = getJingjiaCenterX(uz);
    const ug = new THREE.Group();
    ug.position.set(ux, 0, uz);

    const roadW = 7.4;       // Central sunken roadway
    const walkW = 5.6;       // Each elevated North & South pedestrian walkway
    const totalW = roadW + walkW * 2; // 18.6m total width!
    const roadDepth = -4.6;
    const walkDepth = -3.0;  // Elevated pedestrian shelves 1.6m above central roadway (exact underpass.png!)
    const portalHalf = 22.0; // Covered box-culvert tunnel section under Jingjia Road (X = 33.2..77.2)
    const rampLen = 48.0;    // Long gentle descending approach ramps (-70..+70 local!)

    const rampFactor = (lx) => {
      const ax = Math.abs(lx);
      if (ax <= portalHalf) return 1.0;
      if (ax >= portalHalf + rampLen) return 0.0;
      const t = 1 - (ax - portalHalf) / rampLen;
      return t * t * (3 - 2 * t);
    };

    // Register walkable surfaces: elevated pedestrian shelves + central roadway!
    walkables.push({
      minX: ux - (portalHalf + rampLen),
      maxX: ux + (portalHalf + rampLen),
      minZ: uz - totalW / 2,
      maxZ: uz + totalW / 2,
      allowBelowZero: true,
      getHeight: (wx, wz) => {
        const f = rampFactor(wx - ux);
        const dz = Math.abs(wz - uz);
        return dz <= roadW / 2 ? f * roadDepth : f * walkDepth;
      },
    });

    const segs = 32;
    const xMin = -(portalHalf + rampLen);
    const xMax = portalHalf + rampLen;
    const dx = (xMax - xMin) / segs;

    for (let i = 0; i < segs; i++) {
      const x1 = xMin + i * dx;
      const x2 = x1 + dx;
      const f1 = rampFactor(x1);
      const f2 = rampFactor(x2);
      const xm = (x1 + x2) / 2;

      // Central asphalt roadway ramp segment
      const ry1 = f1 * roadDepth;
      const ry2 = f2 * roadDepth;
      const rLen = Math.hypot(dx, ry2 - ry1);
      const rAng = Math.atan2(ry2 - ry1, dx);
      const rSlab = new THREE.Mesh(new THREE.BoxGeometry(rLen + 0.14, 0.25, roadW), mats.roadCampusH);
      rSlab.position.set(xm, (ry1 + ry2) / 2 - 0.12, 0);
      rSlab.rotation.z = rAng;
      rSlab.receiveShadow = true;
      ug.add(rSlab);

      // North & South elevated light-stone pedestrian walkway segments + separator guardrails!
      const wy1 = f1 * walkDepth;
      const wy2 = f2 * walkDepth;
      const wLen = Math.hypot(dx, wy2 - wy1);
      const wAng = Math.atan2(wy2 - wy1, dx);
      for (const side of [-1, 1]) {
        const wz = side * (roadW / 2 + walkW / 2);
        const wSlab = new THREE.Mesh(new THREE.BoxGeometry(wLen + 0.14, 0.3, walkW), mats.walkway);
        wSlab.position.set(xm, (wy1 + wy2) / 2 - 0.15, wz);
        wSlab.rotation.z = wAng;
        wSlab.receiveShadow = true;
        ug.add(wSlab);

        // Separator barrier wall & railing between elevated walkway and lower roadway
        const sepZ = side * (roadW / 2 + 0.2);
        const sepH = Math.max(0.4, (wy1 + wy2) / 2 - (ry1 + ry2) / 2 + 0.4);
        const sepWall = new THREE.Mesh(new THREE.BoxGeometry(dx + 0.1, sepH, 0.35), mats.concrete);
        sepWall.position.set(xm, (ry1 + ry2) / 2 + sepH / 2, sepZ);
        ug.add(sepWall);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(wLen + 0.08, 0.07, 0.07), mats.steelDark);
        rail.position.set(xm, (wy1 + wy2) / 2 + 1.05, sepZ);
        rail.rotation.z = wAng;
        ug.add(rail);
      }
    }

    // Outer architectural concrete retaining walls + upper surface safety railings + signature teal/red interior color stripe!
    const tealBandMat = new THREE.MeshStandardMaterial({ color: '#2b8a9c', roughness: 0.65 });
    const redStripeMat = new THREE.MeshStandardMaterial({ color: '#c44638', roughness: 0.65 });
    for (const side of [-1, 1]) {
      const wallZ = side * (totalW / 2 + 0.45);
      const wall = new THREE.Mesh(new THREE.BoxGeometry((portalHalf + rampLen) * 2, 5.4, 0.9), mats.concrete);
      wall.position.set(0, -2.3, wallZ);
      ug.add(wall);
      // Signature teal interior stripe inside tunnel
      const teal = new THREE.Mesh(new THREE.BoxGeometry(portalHalf * 2 + 16, 0.58, 0.14), tealBandMat);
      teal.position.set(0, walkDepth + 1.25, wallZ - side * 0.46);
      ug.add(teal);
      // Top surface pedestrian guardrail along retaining wall coping
      const topRail = new THREE.Mesh(new THREE.BoxGeometry((portalHalf + rampLen) * 2, 0.08, 0.08), mats.steelDark);
      topRail.position.set(0, 1.15, wallZ);
      ug.add(topRail);
    }

    // Covered concrete portal deck (cleanly under Jingjia Road at Y=0.14) + red clearance accent beam + divider columns + glowing LED strips!
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(portalHalf * 2, 0.6, totalW + 2.0), mats.concrete);
    roofDeck.position.set(0, -0.25, 0);
    ug.add(roofDeck);
    for (const sx of [-portalHalf, portalHalf]) {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, totalW + 1.0), redStripeMat);
      lintel.position.set(sx, -0.58, 0);
      ug.add(lintel);
      const pRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, totalW + 2.0), mats.steelDark);
      pRail.position.set(sx, 0.6, 0);
      ug.add(pRail);
    }
    // Concrete structural columns separating central road from side walkways inside the covered tunnel
    for (let px = -16; px <= 16; px += 8) {
      for (const side of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.4, 0.55), mats.concrete);
        col.position.set(px, -2.5, side * (roadW / 2 + 0.25));
        ug.add(col);
      }
      // Overhead LED tunnel light strips above road & walkways
      for (const lz of [-6.5, 0, 6.5]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.35), mats.lampGlow);
        led.position.set(px, -0.64, lz);
        ug.add(led);
      }
    }

    root.add(ug);
  }

  // =========================================================================
  // 7. TRUE-TO-MAP WEST & EAST SPORTS STADIUMS (400m Track + Soccer + Courts!)
  // =========================================================================
  const buildStadium = (cx, cz, rotY = 0) => {
    const sg = new THREE.Group();
    sg.position.set(cx, 0, cz);
    sg.rotation.y = rotY;

    const outerTrack = new THREE.Mesh(new THREE.BoxGeometry(66, 0.12, 110), mats.trackRed);
    outerTrack.position.y = 0.06;
    outerTrack.receiveShadow = true;
    sg.add(outerTrack);

    for (const sz of [-55, 55]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(33, 33, 0.12, 28), mats.trackRed);
      cap.position.set(0, 0.06, sz);
      cap.receiveShadow = true;
      sg.add(cap);
    }

    const pitch = new THREE.Mesh(new THREE.BoxGeometry(48, 0.15, 94), mats.turfGreen);
    pitch.position.y = 0.08;
    pitch.receiveShadow = true;
    sg.add(pitch);

    const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const midLine = new THREE.Mesh(new THREE.PlaneGeometry(47, 0.35), lineMat);
    midLine.rotation.x = -Math.PI / 2;
    midLine.position.y = 0.17;
    sg.add(midLine);

    const centerRing = new THREE.Mesh(new THREE.RingGeometry(7.0, 7.35, 32), lineMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.17;
    sg.add(centerRing);

    // Concrete Stadium Bleachers
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55 + s * 0.55, 78), mats.stoneLight);
      step.position.set(-36.5 - s * 1.5, (0.55 + s * 0.55) / 2, 0);
      step.castShadow = true;
      step.receiveShadow = true;
      sg.add(step);
    }

    // Outdoor Basketball & Tennis Courts beside stadium
    for (let c = 0; c < 3; c++) {
      const court = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 15), c % 2 === 0 ? mats.courtBlue : mats.courtRed);
      court.position.set(52, 0.06, -34 + c * 22);
      court.receiveShadow = true;
      sg.add(court);
    }

    root.add(sg);
  };

  buildStadium(-475, -615, 0.12); // West Stadium (Far NW behind West Dorms — exact campus.jpg!)
  buildStadium(645, 435, -0.08);  // East Stadium (Far SE beside East Dorms — exact campus.jpg!)

  // =========================================================================
  // 8. Instanced Campus Street Lamps & Park Benches along real campus avenues
  // =========================================================================
  {
    const lampPositions = [];
    for (let z = -520; z <= 520; z += 44) {
      const jx = getJingjiaCenterX(z);
      if (Math.abs(z + 91) > 25 && Math.abs(z - 234) > 25) {
        lampPositions.push([jx - 13.5, z], [jx + 13.5, z]);
      }
      if (z > -460 && z < 200 && (z < -12 || z > 130)) lampPositions.push([-48, z], [-62, z]);
      if (z > -120 && z < 560 && Math.abs(z - 234) > 20) lampPositions.push([98, z], [112, z]);
    }
    for (let x = -172; x <= -82; x += 30) {
      lampPositions.push([x, 7.5], [x, 110.5]); // Frame North & South perimeter promenade of West Axis!
    }
    for (let x = 180; x <= 245; x += 30) {
      lampPositions.push([x, -110], [x, -10]); // Sports Plaza
    }

    const count = lampPositions.length;
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.13, 5.6, 8);
    poleGeo.translate(0, 2.8, 0);
    const armGeo = new THREE.BoxGeometry(0.95, 0.1, 0.1);
    armGeo.translate(0.45, 5.45, 0);
    const bulbGeo = new THREE.SphereGeometry(0.24, 10, 10);
    bulbGeo.translate(0.82, 5.3, 0);

    const poleInst = new THREE.InstancedMesh(poleGeo, mats.steelDark, count);
    const armInst = new THREE.InstancedMesh(armGeo, mats.steelDark, count);
    const bulbInst = new THREE.InstancedMesh(bulbGeo, mats.lampGlow, count);
    poleInst.castShadow = true;

    const dummy = new THREE.Object3D();
    lampPositions.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 0, lz);
      dummy.rotation.y = lx < 25 ? 0 : Math.PI;
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);
      armInst.setMatrixAt(i, dummy.matrix);
      bulbInst.setMatrixAt(i, dummy.matrix);
    });
    root.add(poleInst, armInst, bulbInst);

    const benchSpots = [
      // Exact 4 subtle timber benches along the outer North & South stretches of the Grand Green Lawn + 4 along Rose Plaza!
      [-98, 26, 0], [-118, 26, 0], [-146, 27, 0], [-164, 27, 0],
      [-98, 92, Math.PI], [-118, 92, Math.PI], [-146, 91, Math.PI], [-164, 91, Math.PI],
      [-236, -238, Math.PI / 2], [-285, -220, 0],
      [205, -80, Math.PI / 2], [205, -40, Math.PI / 2],
      [152, 240, Math.PI / 2], [152, 295, Math.PI / 2],
    ];
    const seatGeo = new THREE.BoxGeometry(2.2, 0.12, 0.6);
    const backGeo = new THREE.BoxGeometry(2.2, 0.45, 0.1);
    const legGeo = new THREE.BoxGeometry(0.12, 0.48, 0.55);
    for (const [bx, bz, rot] of benchSpots) {
      const b = new THREE.Group();
      b.position.set(bx, 0.08, bz);
      b.rotation.y = rot;
      const seat = new THREE.Mesh(seatGeo, mats.timberDark);
      seat.position.y = 0.48;
      seat.castShadow = true;
      b.add(seat);
      const back = new THREE.Mesh(backGeo, mats.timberDark);
      back.position.set(0, 0.78, -0.26);
      back.rotation.x = -0.18;
      b.add(back);
      for (const sx of [-0.85, 0.85]) {
        const leg = new THREE.Mesh(legGeo, mats.steelDark);
        leg.position.set(sx, 0.24, 0);
        b.add(leg);
      }
      root.add(b);
    }
  }

  // =========================================================================
  // 9. Living Animated Traffic & UCAS Campus Shuttle Buses on Tilted Jingjia Road (G111)
  // =========================================================================
  {
    const carColors = ['#dce2ea', '#2c3d55', '#b83c32', '#3d6998', '#68707a', '#d8a642'];
    const headMat = new THREE.MeshStandardMaterial({ color: '#fff8d6', emissive: new THREE.Color('#fff2b2'), emissiveIntensity: 1.4 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: new THREE.Color('#ff2218'), emissiveIntensity: 1.3 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#1b1e24', roughness: 0.85 });
    const jingjiaYaw = Math.atan(0.112);

    for (let i = 0; i < 12; i++) {
      const dir = i % 2 === 0 ? 1 : -1; // +1 Southbound (East lane), -1 Northbound (West lane)
      const isShuttle = i % 4 === 0;
      const vg = new THREE.Group();

      if (isShuttle) {
        // Iconic Blue-and-White UCAS Campus Shuttle Bus (校园摆渡车)
        const busWhite = new THREE.MeshStandardMaterial({ color: '#edf2f8', roughness: 0.35 });
        const busBlue = new THREE.MeshStandardMaterial({ color: '#1b559e', roughness: 0.38 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.2, 8.2), busWhite);
        body.position.y = 1.45;
        body.castShadow = true;
        vg.add(body);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 8.24), busBlue);
        stripe.position.y = 0.85;
        vg.add(stripe);
        const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.39, 0.9, 7.2), mats.glassTall);
        winBand.position.y = 1.85;
        vg.add(winBand);
        for (const wz of [-2.4, 2.4]) {
          for (const wx of [-1.15, 1.15]) {
            const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12), wheelMat);
            wh.rotation.z = Math.PI / 2;
            wh.position.set(wx, 0.42, wz);
            vg.add(wh);
          }
        }
        for (const lx of [-0.75, 0.75]) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), headMat);
          hl.position.set(lx, 0.82, 4.12);
          vg.add(hl);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.08), tailMat);
          tl.position.set(lx, 0.88, -4.12);
          vg.add(tl);
        }
      } else {
        // Modern Sedan
        const cMat = new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.28, metalness: 0.42 });
        const lower = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.68, 4.35), cMat);
        lower.position.y = 0.65;
        lower.castShadow = true;
        vg.add(lower);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.58, 2.2), mats.glassTall);
        cabin.position.set(0, 1.24, -0.15);
        vg.add(cabin);
        for (const wz of [-1.3, 1.3]) {
          for (const wx of [-0.9, 0.9]) {
            const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10), wheelMat);
            wh.rotation.z = Math.PI / 2;
            wh.position.set(wx, 0.32, wz);
            vg.add(wh);
          }
        }
        for (const lx of [-0.62, 0.62]) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headMat);
          hl.position.set(lx, 0.68, 2.2);
          vg.add(hl);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), tailMat);
          tl.position.set(lx, 0.72, -2.2);
          vg.add(tl);
        }
      }

      const zStart = -640 + i * 110;
      const laneOffset = dir > 0 ? -5.2 : 5.2;
      vg.rotation.y = dir > 0 ? jingjiaYaw : jingjiaYaw + Math.PI;
      vg.position.set(getJingjiaCenterX(zStart) + laneOffset, 0.15, zStart);
      root.add(vg);
      movingVehicles.push({
        mesh: vg,
        z: zStart,
        dir,
        laneOffset,
        speed: isShuttle ? 15.5 : 21 + (i % 3) * 4.5,
      });
    }
  }

  const update = (dt, elapsed) => {
    for (const v of movingVehicles) {
      v.z += v.dir * v.speed * dt;
      if (v.z > 680) v.z = -680;
      if (v.z < -680) v.z = 680;
      v.mesh.position.set(getJingjiaCenterX(v.z) + v.laneOffset, 0.15, v.z);
    }
    for (const s of floatingSwans) {
      const a = elapsed * 0.22 + s.phase;
      const nx = s.baseX + Math.cos(a) * s.radius;
      const nz = s.baseZ + Math.sin(a) * s.radius * 0.7;
      s.mesh.position.set(nx, -0.42 + Math.sin(elapsed * 2.1 + s.phase) * 0.05, nz);
      s.mesh.rotation.y = -a + Math.PI / 2;
    }
  };

  return { group: root, walkables, colliders, update };
}
