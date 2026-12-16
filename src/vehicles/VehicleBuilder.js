import * as THREE from 'three';

function createLicensePlateMat(text, bg = '#154d9e', fg = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 80);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, 246, 70);
  ctx.fillStyle = fg;
  ctx.font = 'bold 36px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 42);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
}

function makeCarWheel(radius = 0.36, width = 0.24, rimColor = '#cfd6e0', isLuxuryDisc = false) {
  const pivot = new THREE.Group();
  const spin = new THREE.Group();
  pivot.add(spin);

  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.22, metalness: 0.86 });
  const brakeMat = new THREE.MeshStandardMaterial({ color: '#c43a2e', roughness: 0.4, metalness: 0.5 });

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 20), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  spin.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width + 0.02, 16), rimMat);
  rim.rotation.z = Math.PI / 2;
  spin.add(rim);

  if (isLuxuryDisc) {
    // Rolls-Royce polished solid floating-hub disc wheel!
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.05, 14), tireMat);
    hub.rotation.z = Math.PI / 2;
    spin.add(hub);
  } else {
    // 5 sporty spokes so wheel rotation is super crisp & visible!
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, radius * 1.18, 0.045), rimMat);
      spoke.rotation.x = a;
      spin.add(spoke);
    }
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(width * 0.65, radius * 0.34, 0.09), brakeMat);
    caliper.position.set(0, 0, radius * 0.38);
    pivot.add(caliper);
  }

  return { pivot, spin };
}

function createSharedVehicleMats() {
  return {
    tire: new THREE.MeshStandardMaterial({ color: '#1a1d22', roughness: 0.88 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#eef3f8', roughness: 0.12, metalness: 0.94 }),
    gold: new THREE.MeshStandardMaterial({ color: '#e6be5a', roughness: 0.18, metalness: 0.92 }),
    carbon: new THREE.MeshStandardMaterial({ color: '#22262e', roughness: 0.42, metalness: 0.38 }),
    leather: new THREE.MeshStandardMaterial({ color: '#2e2420', roughness: 0.78 }),
    creamLeather: new THREE.MeshStandardMaterial({ color: '#e6d8c3', roughness: 0.72 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#1b2b3b',
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.56,
      clearcoat: 1.0,
    }),
    headlight: new THREE.MeshStandardMaterial({
      color: '#fffbe6',
      emissive: new THREE.Color('#fff4c4'),
      emissiveIntensity: 2.2,
      roughness: 0.1,
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: '#ff2b2b',
      emissive: new THREE.Color('#ff1c1c'),
      emissiveIntensity: 1.6,
      roughness: 0.18,
    }),
    flame: new THREE.MeshBasicMaterial({
      color: '#5ecbff',
      transparent: true,
      opacity: 0.85,
    }),
  };
}

function addFlameCone(parent, x, y, z, mats) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.58, 8), mats.flame);
  cone.rotation.x = -Math.PI / 2;
  cone.position.set(x, y, z);
  cone.visible = false;
  parent.add(cone);
  return cone;
}

/**
 * Builds any of the 8 detailed 3D vehicles in pure Three.js.
 * Returns a THREE.Group whose userData exposes wheels, steerPivots, flames, brakeLights & leanGroup!
 */
export function buildVehicleMesh(vehicleId) {
  const m = createSharedVehicleMats();
  const root = new THREE.Group();
  const leanGroup = new THREE.Group();
  root.add(leanGroup);

  const spinWheels = [];
  const steerPivots = [];
  const flames = [];
  const brakeMats = [m.taillight];

  // =========================================================================
  // 1. 🚲 国科大校园单车 (Classic UCAS Blue/Silver Bicycle)
  // =========================================================================
  if (vehicleId === 'bike') {
    const frameMat = new THREE.MeshStandardMaterial({ color: '#1d65c1', roughness: 0.32, metalness: 0.55 });
    const makeBikeWheel = (z) => {
      const pv = new THREE.Group();
      pv.position.set(0, 0.34, z);
      const sp = new THREE.Group();
      pv.add(sp);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 8, 22), m.tire);
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      sp.add(tire);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 6, 20), m.chrome);
      rim.rotation.y = Math.PI / 2;
      sp.add(rim);
      for (let i = 0; i < 6; i++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.56, 4), m.chrome);
        spoke.rotation.x = (i / 6) * Math.PI;
        sp.add(spoke);
      }
      leanGroup.add(pv);
      spinWheels.push(sp);
      return pv;
    };
    const fw = makeBikeWheel(0.56);
    steerPivots.push(fw);
    makeBikeWheel(-0.56);

    const tube = (len, x, y, z, rx = 0, rz = 0, rad = 0.024, mat = frameMat) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 8), mat);
      t.position.set(x, y, z);
      t.rotation.set(rx, 0, rz);
      t.castShadow = true;
      leanGroup.add(t);
    };
    tube(0.76, 0, 0.66, 0.02, Math.PI / 2 - 0.14);
    tube(0.78, 0, 0.48, 0.14, -0.78);
    tube(0.58, 0, 0.56, -0.22, -0.25);
    tube(0.66, 0, 0.64, 0.42, -0.28, 0, 0.026, m.chrome);
    tube(0.56, 0, 0.96, 0.34, 0, Math.PI / 2, 0.018, m.chrome); // Handlebar

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.28), m.leather);
    seat.position.set(0, 0.87, -0.28);
    leanGroup.add(seat);
    // Cute front wire basket
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.24), m.carbon);
    basket.position.set(0, 0.84, 0.56);
    leanGroup.add(basket);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), m.headlight);
    hl.position.set(0, 0.84, 0.7);
    leanGroup.add(hl);
  }

  // =========================================================================
  // 2. 🛵 雁栖小电驴 (Cute Mint-Teal Campus Electric Scooter!)
  // =========================================================================
  else if (vehicleId === 'ebike') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#38c7a8', roughness: 0.26, metalness: 0.22 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f5f7fa', roughness: 0.32 });

    const fw = makeCarWheel(0.24, 0.12, '#dde4ec');
    fw.pivot.position.set(0, 0.24, 0.64);
    leanGroup.add(fw.pivot);
    steerPivots.push(fw.pivot);
    spinWheels.push(fw.spin);

    const rw = makeCarWheel(0.24, 0.14, '#dde4ec');
    rw.pivot.position.set(0, 0.24, -0.60);
    leanGroup.add(rw.pivot);
    spinWheels.push(rw.spin);

    // Flat step-through deck + rear scooter fender body + front apron shield
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.86), m.carbon);
    deck.position.set(0, 0.28, 0.0);
    deck.castShadow = true;
    leanGroup.add(deck);

    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.72), bodyMat);
    rearBody.position.set(0, 0.54, -0.44);
    rearBody.castShadow = true;
    leanGroup.add(rearBody);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.66), m.creamLeather);
    seat.position.set(0, 0.80, -0.36);
    leanGroup.add(seat);

    // Cute rear campus delivery/storage box!
    const topBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.34), whiteMat);
    topBox.position.set(0, 0.94, -0.82);
    topBox.castShadow = true;
    leanGroup.add(topBox);

    // Front leg shield + round retro LED headlight + handlebars + mirrors + windshield!
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.76, 0.18), bodyMat);
    shield.position.set(0, 0.68, 0.50);
    shield.rotation.x = -0.18;
    shield.castShadow = true;
    leanGroup.add(shield);

    const cowling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 12), whiteMat);
    cowling.position.set(0, 1.06, 0.46);
    leanGroup.add(cowling);

    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), m.chrome);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 1.08, 0.42);
    leanGroup.add(hbar);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.04), m.glass);
    wind.position.set(0, 1.24, 0.52);
    wind.rotation.x = -0.25;
    leanGroup.add(wind);

    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 16), m.headlight);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.88, 0.62);
    leanGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.06), m.taillight);
    tl.position.set(0, 0.66, -0.82);
    leanGroup.add(tl);

    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), createLicensePlateMat('京·果壳88', '#f4c532', '#1b1d22'));
    plate.position.set(0, 0.46, -0.82);
    plate.rotation.y = Math.PI;
    leanGroup.add(plate);
  }

  // =========================================================================
  // 3. 🏍️ 赤焰重机摩托 (Ducati-Style Crimson Sport Superbike!)
  // =========================================================================
  else if (vehicleId === 'moto') {
    const paint = new THREE.MeshStandardMaterial({ color: '#d41b24', roughness: 0.2, metalness: 0.48, clearcoat: 0.9 });
    const fw = makeCarWheel(0.32, 0.15, '#2a2e38');
    fw.pivot.position.set(0, 0.32, 0.84);
    leanGroup.add(fw.pivot);
    steerPivots.push(fw.pivot);
    spinWheels.push(fw.spin);

    const rw = makeCarWheel(0.33, 0.22, '#2a2e38');
    rw.pivot.position.set(0, 0.33, -0.78);
    leanGroup.add(rw.pivot);
    spinWheels.push(rw.spin);

    // Twin gold inverted front forks
    for (const sx of [-0.11, 0.11]) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.78, 8), m.gold);
      fork.position.set(sx, 0.64, 0.66);
      fork.rotation.x = -0.42;
      leanGroup.add(fork);
    }

    // Muscular engine block + sculpted crimson fairing + fuel tank + sharp tail cowl
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.64), m.carbon);
    engine.position.set(0, 0.46, 0.05);
    engine.castShadow = true;
    leanGroup.add(engine);

    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.92), paint);
    fairing.position.set(0, 0.68, 0.32);
    fairing.rotation.x = 0.12;
    fairing.castShadow = true;
    leanGroup.add(fairing);

    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), paint);
    tank.scale.set(0.88, 0.68, 1.45);
    tank.position.set(0, 0.88, 0.14);
    leanGroup.add(tank);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 4), paint);
    nose.rotation.set(Math.PI / 2 + 0.22, Math.PI / 4, 0);
    nose.position.set(0, 0.84, 0.88);
    leanGroup.add(nose);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.04), m.glass);
    screen.position.set(0, 1.06, 0.62);
    screen.rotation.x = -0.78;
    leanGroup.add(screen);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.20, 0.72), paint);
    tail.position.set(0, 0.92, -0.62);
    tail.rotation.x = -0.26;
    leanGroup.add(tail);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.44), m.leather);
    seat.position.set(0, 0.82, -0.24);
    leanGroup.add(seat);

    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 8), m.carbon);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 0.96, 0.48);
    leanGroup.add(hbar);

    // Twin aggressive LED headlight eyes + dual chrome exhausts + nitro flame!
    for (const sx of [-0.11, 0.11]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.045, 0.06), m.headlight);
      hl.position.set(sx, 0.82, 0.98);
      leanGroup.add(hl);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.64, 10), m.chrome);
      pipe.rotation.x = Math.PI / 2 + 0.18;
      pipe.position.set(sx * 1.9, 0.56, -0.72);
      leanGroup.add(pipe);
      flames.push(addFlameCone(leanGroup, sx * 1.9, 0.62, -1.24, m));
    }
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.06), m.taillight);
    tl.position.set(0, 0.98, -0.96);
    leanGroup.add(tl);
  }

  // =========================================================================
  // 4–8. FOUR-WHEEL AUTOMOBILES (EV Sedan, Porsche 911, Ferrari, Lamborghini, Rolls-Royce Phantom!)
  // =========================================================================
  else {
    const isRolls = vehicleId === 'rolls';
    const isLambo = vehicleId === 'lambo';
    const isFerrari = vehicleId === 'ferrari';
    const isPorsche = vehicleId === 'porsche';

    const L = isRolls ? 5.65 : isLambo ? 4.78 : isFerrari ? 4.65 : isPorsche ? 4.52 : 4.86;
    const W = isRolls ? 2.04 : isLambo ? 2.06 : isFerrari ? 2.02 : 1.92;
    const bodyH = isRolls ? 0.82 : isLambo ? 0.56 : isFerrari ? 0.58 : isPorsche ? 0.64 : 0.68;
    const wheelR = isRolls ? 0.42 : 0.37;
    const wheelW = isLambo || isFerrari ? 0.30 : 0.25;
    const rimColor = isFerrari ? '#e5c158' : isLambo ? '#232730' : isRolls ? '#edf2f7' : '#cfd6e0';

    const paintColors = {
      sedan: '#2394c9',
      porsche: '#bfc7d4',
      ferrari: '#d91820',
      lambo: '#f5be18',
      rolls: '#181c26',
    };
    const bodyPaint = new THREE.MeshPhysicalMaterial({
      color: paintColors[vehicleId] || '#2394c9',
      roughness: isRolls ? 0.12 : 0.16,
      metalness: isPorsche || isRolls ? 0.72 : 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const rollsTwoTone = new THREE.MeshPhysicalMaterial({
      color: '#d9be86',
      roughness: 0.14,
      metalness: 0.78,
      clearcoat: 1.0,
    });

    // 4 Articulated Wheels (front pair steers!)
    const wx = W / 2 - 0.10;
    const wzF = L * 0.31;
    const wzR = -L * 0.31;
    for (const [x, z, isFront] of [
      [-wx, wzF, true], [wx, wzF, true],
      [-wx, wzR, false], [wx, wzR, false],
    ]) {
      const wh = makeCarWheel(wheelR, wheelW, rimColor, isRolls);
      wh.pivot.position.set(x, wheelR, z);
      leanGroup.add(wh.pivot);
      spinWheels.push(wh.spin);
      if (isFront) steerPivots.push(wh.pivot);
    }

    // Lower Carbon Chassis & Underbody Skirt
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 0.16, L - 0.12), m.carbon);
    skirt.position.set(0, wheelR * 0.65, 0);
    leanGroup.add(skirt);

    // Main Sculpted Lower Body Shell
    const lowerY = wheelR * 0.75 + bodyH / 2;
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(W, bodyH, L), bodyPaint);
    mainBody.position.set(0, lowerY, 0);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    leanGroup.add(mainBody);

    // Interior Cabin Floor, Dashboard, Steering Wheel & Twin Luxury Seats (so avatar inside looks awesome!)
    const seatMat = isRolls ? m.creamLeather : m.leather;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(W - 0.34, 0.32, 0.55), m.carbon);
    dash.position.set(0, lowerY + bodyH * 0.42, 0.78);
    leanGroup.add(dash);
    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 16), m.leather);
    steerWheel.position.set(-0.38, lowerY + bodyH * 0.62, 0.52);
    steerWheel.rotation.x = 0.4;
    leanGroup.add(steerWheel);
    for (const sx of [-0.38, 0.38]) {
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.55, 0.12), seatMat);
      backrest.position.set(sx, lowerY + bodyH * 0.48, -0.38);
      backrest.rotation.x = -0.18;
      leanGroup.add(backrest);
    }

    // ---- UNIQUE ICONIC SILHOUETTE PER CAR ----
    if (isRolls) {
      // ROLLS-ROYCE PHANTOM: Tall Two-Tone Champagne Gold Hood & Roof + Pantheon Chrome Grille + Golden Spirit of Ecstasy!!
      const hoodCap = new THREE.Mesh(new THREE.BoxGeometry(W - 0.24, 0.12, L * 0.42), rollsTwoTone);
      hoodCap.position.set(0, lowerY + bodyH / 2 + 0.04, L * 0.27);
      leanGroup.add(hoodCap);

      // Stately Tall Glass Greenhouse & Champagne-Gold Roof
      const cabinH = 0.70;
      const cabinY = lowerY + bodyH / 2 + cabinH / 2;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, cabinH, L * 0.52), m.glass);
      cabin.position.set(0, cabinY, -0.34);
      leanGroup.add(cabin);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.12, L * 0.50), rollsTwoTone);
      roof.position.set(0, cabinY + cabinH / 2, -0.36);
      roof.castShadow = true;
      leanGroup.add(roof);

      // Thick iconic Rolls-Royce C-pillars & chrome window waist trim
      for (const sx of [-(W - 0.16) / 2, (W - 0.16) / 2]) {
        const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, cabinH, 0.72), bodyPaint);
        cPillar.position.set(sx, cabinY, -1.42);
        leanGroup.add(cPillar);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, L - 0.24), m.chrome);
        trim.position.set(sx + (sx > 0 ? 0.08 : -0.08), lowerY + bodyH / 2 - 0.04, 0);
        leanGroup.add(trim);
      }

      // ICONIC PARTHENON VERTICAL CHROME RADIATOR GRILLE!
      const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.76, 0.14), m.chrome);
      grilleFrame.position.set(0, lowerY + 0.08, L / 2 + 0.03);
      leanGroup.add(grilleFrame);
      const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.66, 0.12), m.carbon);
      grilleBack.position.set(0, lowerY + 0.08, L / 2 + 0.05);
      leanGroup.add(grilleBack);
      for (let gx = -0.38; gx <= 0.39; gx += 0.076) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.64, 0.05), m.chrome);
        slat.position.set(gx, lowerY + 0.08, L / 2 + 0.11);
        leanGroup.add(slat);
      }

      // GOLDEN SPIRIT OF ECSTASY (欢庆女神) HOOD ORNAMENT!
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.12), m.gold);
      ped.position.set(0, lowerY + bodyH / 2 + 0.12, L / 2 - 0.08);
      leanGroup.add(ped);
      const statueBody = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 8), m.gold);
      statueBody.position.set(0, lowerY + bodyH / 2 + 0.22, L / 2 - 0.08);
      statueBody.rotation.x = 0.22;
      leanGroup.add(statueBody);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.12, 0.14), m.gold);
        wing.position.set(side * 0.05, lowerY + bodyH / 2 + 0.24, L / 2 - 0.15);
        wing.rotation.set(-0.3, side * 0.45, side * 0.25);
        leanGroup.add(wing);
      }

      // Rectangular Crystal-Ring LED Headlights + Jewel Taillights + 京A·88888 Prestige Plate!
      for (const sx of [-0.72, 0.72]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), m.headlight);
        hl.position.set(sx, lowerY + 0.14, L / 2 + 0.02);
        leanGroup.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), m.taillight);
        tl.position.set(sx * 1.12, lowerY + 0.08, -L / 2 - 0.02);
        leanGroup.add(tl);
      }
      const plateMat = createLicensePlateMat('京A·88888', '#154d9e', '#ffffff');
      const pRear = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.16), plateMat);
      pRear.position.set(0, lowerY - 0.08, -L / 2 - 0.02);
      pRear.rotation.y = Math.PI;
      leanGroup.add(pRear);
    } else if (isLambo || isFerrari) {
      // HYPERCAR / SUPERCAR: Low-slung sloped nose, tear-drop cockpit, side intakes, engine louvers, rear GT wing & quad exhausts!
      const noseSlope = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.30, 1.35), bodyPaint);
      noseSlope.position.set(0, lowerY + 0.14, L * 0.32);
      noseSlope.rotation.x = 0.22;
      noseSlope.castShadow = true;
      leanGroup.add(noseSlope);

      // Sleek fighter-jet cockpit canopy
      const cabinH = isLambo ? 0.46 : 0.48;
      const cabinY = lowerY + bodyH / 2 + cabinH * 0.42;
      const cockpit = new THREE.Mesh(new THREE.BoxGeometry(W - 0.42, cabinH, 1.95), m.glass);
      cockpit.position.set(0, cabinY, -0.02);
      leanGroup.add(cockpit);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(W - 0.48, 0.09, 1.25), isLambo ? m.carbon : bodyPaint);
      roof.position.set(0, cabinY + cabinH / 2, -0.18);
      leanGroup.add(roof);

      // Sloped rear engine bay deck + Ferrari red V12 intake visible through glass!
      const deck = new THREE.Mesh(new THREE.BoxGeometry(W - 0.32, 0.24, 1.35), m.carbon);
      deck.position.set(0, lowerY + bodyH / 2 + 0.08, -L * 0.30);
      deck.rotation.x = -0.14;
      leanGroup.add(deck);

      if (isFerrari) {
        const v12Mat = new THREE.MeshStandardMaterial({ color: '#e62222', roughness: 0.35, metalness: 0.4 });
        for (const sx of [-0.18, 0.18]) {
          const bank = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.72), v12Mat);
          bank.position.set(sx, lowerY + bodyH / 2 + 0.18, -L * 0.28);
          leanGroup.add(bank);
        }
      }

      // Dramatic Carbon GT Rear Wing (especially bold on Lamborghini!)
      if (isLambo) {
        for (const sx of [-0.62, 0.62]) {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.26), m.carbon);
          strut.position.set(sx, lowerY + bodyH / 2 + 0.22, -L / 2 + 0.22);
          leanGroup.add(strut);
        }
        const wing = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.07, 0.34), m.carbon);
        wing.position.set(0, lowerY + bodyH / 2 + 0.38, -L / 2 + 0.14);
        wing.rotation.x = 0.12;
        wing.castShadow = true;
        leanGroup.add(wing);
      }

      // Sculpted Carbon Side Air Intakes + Aggressive Rear Diffuser + Quad Exhausts + Nitro Flames!
      for (const sx of [-W / 2 - 0.01, W / 2 + 0.01]) {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.85), m.carbon);
        vent.position.set(sx, lowerY, -0.32);
        leanGroup.add(vent);
      }
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.22, 0.22), m.carbon);
      diffuser.position.set(0, wheelR * 0.65, -L / 2 - 0.03);
      leanGroup.add(diffuser);

      for (const sx of [-0.68, 0.68]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.10), m.headlight);
        hl.position.set(sx, lowerY + 0.08, L / 2 + 0.01);
        hl.rotation.y = sx > 0 ? -0.22 : 0.22;
        leanGroup.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.08), m.taillight);
        tl.position.set(sx, lowerY + 0.14, -L / 2 - 0.02);
        leanGroup.add(tl);
      }
      for (const ex of [-0.42, -0.22, 0.22, 0.42]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.18, 10), m.chrome);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(ex, wheelR * 0.72, -L / 2 - 0.08);
        leanGroup.add(pipe);
        flames.push(addFlameCone(leanGroup, ex, wheelR * 0.72, -L / 2 - 0.38, m));
      }

      const plateMat = createLicensePlateMat(isLambo ? '京A·UCAS9' : '京A·UCAS7', '#154d9e', '#ffffff');
      const pRear = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.15), plateMat);
      pRear.position.set(0, lowerY - 0.04, -L / 2 - 0.02);
      pRear.rotation.y = Math.PI;
      leanGroup.add(pRear);
    } else {
      // PORSCHE 911 COUPE / MODERN SMART EV SEDAN: Sculpted fastback cabin, full LED lightbar & clean proportions!
      const cabinH = isPorsche ? 0.52 : 0.58;
      const cabinY = lowerY + bodyH / 2 + cabinH * 0.45;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(W - 0.26, cabinH, isPorsche ? 2.15 : 2.55), m.glass);
      cabin.position.set(0, cabinY, -0.18);
      leanGroup.add(cabin);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(W - 0.30, 0.10, isPorsche ? 1.55 : 1.95), isPorsche ? bodyPaint : m.glass);
      roof.position.set(0, cabinY + cabinH / 2, -0.22);
      roof.castShadow = true;
      leanGroup.add(roof);

      if (isPorsche) {
        // Iconic 911 round frog-eye headlights + subtle ducktail spoiler + twin exhausts!
        for (const sx of [-0.66, 0.66]) {
          const pod = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bodyPaint);
          pod.position.set(sx, lowerY + 0.20, L / 2 - 0.22);
          leanGroup.add(pod);
          const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 14), m.headlight);
          eye.rotation.x = Math.PI / 2 - 0.35;
          eye.position.set(sx, lowerY + 0.24, L / 2 - 0.08);
          leanGroup.add(eye);
        }
        const ducktail = new THREE.Mesh(new THREE.BoxGeometry(W - 0.26, 0.09, 0.28), bodyPaint);
        ducktail.position.set(0, lowerY + bodyH / 2 + 0.12, -L / 2 + 0.18);
        ducktail.rotation.x = 0.25;
        leanGroup.add(ducktail);
        for (const ex of [-0.45, 0.45]) {
          flames.push(addFlameCone(leanGroup, ex, wheelR * 0.72, -L / 2 - 0.32, m));
        }
      } else {
        // Sleek Modern EV Sedan twin LED blade headlights
        for (const sx of [-0.68, 0.68]) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.08), m.headlight);
          hl.position.set(sx, lowerY + 0.12, L / 2 + 0.02);
          leanGroup.add(hl);
        }
      }

      // Full-width modern crimson LED rear lightbar!
      const lightbar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.11, 0.08), m.taillight);
      lightbar.position.set(0, lowerY + 0.14, -L / 2 - 0.02);
      leanGroup.add(lightbar);

      const plateMat = isPorsche
        ? createLicensePlateMat('京A·91100', '#154d9e', '#ffffff')
        : createLicensePlateMat('京AD·UCAS', '#2eb872', '#102418');
      const pRear = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.15), plateMat);
      pRear.position.set(0, lowerY - 0.08, -L / 2 - 0.02);
      pRear.rotation.y = Math.PI;
      leanGroup.add(pRear);
    }
  }

  root.userData = {
    vehicleId,
    leanGroup,
    spinWheels,
    steerPivots,
    flames,
    brakeMats,
  };
  return root;
}
