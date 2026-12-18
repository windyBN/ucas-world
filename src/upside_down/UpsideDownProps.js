import * as THREE from 'three';

export const SAFE_HOUSES = [
  {
    id: 'sh-west-gate',
    name: '西区正门防线安全屋',
    pos: [-14, 0, 59],
    radius: 10,
  },
  {
    id: 'sh-library',
    name: '图书馆赤岩避难所',
    pos: [-170, 0, 58],
    radius: 11,
  },
  {
    id: 'sh-sports',
    name: '东区体育馆撤离点',
    pos: [150, 0, -70],
    radius: 11,
  },
];

function createSupplyLabel(text, bg = '#064e3b', border = '#34d399') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, 244, 52, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(2.4, 0.6, 1);
  return sp;
}

/**
 * Left 4 Dead Apocalyptic Upside-Down Environment Props:
 * - 3 Safe Houses (glowing emerald rings, Ammo Crates, Medkit Stations, Floodlights & Flares)
 * - Apocalyptic campus hazard barricades & burning fire barrels
 * - Drifting volcanic ash & glowing ember particle field
 */
export class UpsideDownProps {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.active = false;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);

    this.stations = [];
    this.rings = [];
    this.fireLights = [];
    this.fireCones = [];
    this.ashPoints = null;

    this._buildSafeHouses();
    this._buildBarricadesAndFires();
    this._buildAshParticles();
  }

  _buildSafeHouses() {
    const ammoMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.55, metalness: 0.45 });
    const ammoTrimMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.6 });
    const medMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 0.75 });
    const flareMat = new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff2d55', emissiveIntensity: 2.8 });

    for (const sh of SAFE_HOUSES) {
      const [sx, , sz] = sh.pos;
      const gy = this.physics.getGroundHeight(sx, sz, 2);
      const grp = new THREE.Group();
      grp.position.set(sx, gy, sz);

      // Emerald perimeter torus ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.58,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(sh.radius, 0.14, 8, 64), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.08;
      grp.add(ring);

      const floorGlow = new THREE.Mesh(
        new THREE.RingGeometry(sh.radius - 0.55, sh.radius + 0.15, 64),
        new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      floorGlow.rotation.x = -Math.PI / 2;
      floorGlow.position.y = 0.04;
      grp.add(floorGlow);
      this.rings.push({ ring, floorGlow });

      // Ammo Crate (+3.2, -2.5)
      const ammoX = sx + 3.2;
      const ammoZ = sz - 2.5;
      const ammoY = this.physics.getGroundHeight(ammoX, ammoZ, gy + 1);
      const ammoBox = new THREE.Group();
      ammoBox.position.set(ammoX, ammoY, ammoZ);
      const crateMesh = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.78, 0.85), ammoMat);
      crateMesh.position.y = 0.39;
      crateMesh.castShadow = true;
      ammoBox.add(crateMesh);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 0.88), ammoTrimMat);
      stripe.position.y = 0.56;
      ammoBox.add(stripe);
      const ammoLabel = createSupplyLabel('🔫 弹药补给箱 [E]', '#14532d', '#facc15');
      ammoLabel.position.y = 1.45;
      ammoBox.add(ammoLabel);
      this.root.add(ammoBox);
      this.stations.push({ type: 'ammo', house: sh, pos: new THREE.Vector3(ammoX, ammoY, ammoZ) });

      // First-Aid Medkit Station (-3.2, -2.5)
      const medX = sx - 3.2;
      const medZ = sz - 2.5;
      const medY = this.physics.getGroundHeight(medX, medZ, gy + 1);
      const medBox = new THREE.Group();
      medBox.position.set(medX, medY, medZ);
      const medBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.75, 0.8), medMat);
      medBody.position.y = 0.38;
      medBody.castShadow = true;
      medBox.add(medBody);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.84), redMat);
      crossH.position.y = 0.42;
      medBox.add(crossH);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.84), redMat);
      crossV.position.y = 0.42;
      medBox.add(crossV);
      const medLabel = createSupplyLabel('➕ 急救包 [E]', '#7f1d1d', '#fca5a5');
      medLabel.position.y = 1.45;
      medBox.add(medLabel);
      this.root.add(medBox);
      this.stations.push({ type: 'medkit', house: sh, pos: new THREE.Vector3(medX, medY, medZ) });

      // Emergency Flare Pole & Safe House Emerald Floodlight
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8),
        new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.4 })
      );
      pole.position.set(0, 1.8, -sh.radius * 0.65);
      grp.add(pole);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), flareMat);
      beacon.position.set(0, 3.68, -sh.radius * 0.65);
      grp.add(beacon);

      const safeLight = new THREE.PointLight('#34d399', 2.4, 24, 1.5);
      safeLight.position.set(0, 4.2, 0);
      grp.add(safeLight);

      this.root.add(grp);
    }
  }

  _buildBarricadesAndFires() {
    // Placed thoughtfully beside plazas/roads without blocking main travel corridors
    const spots = [
      { pos: [-26, 52], rot: 0.35 },
      { pos: [-26, 66], rot: -0.3 },
      { pos: [-82, 46], rot: 0.2 },
      { pos: [-110, 68], rot: -0.4 },
      { pos: [-156, 48], rot: 0.5 },
      { pos: [-54, -18], rot: 0.8 },
      { pos: [6, -84], rot: 0.1 },
      { pos: [35, 224], rot: 0.25 },
      { pos: [82, 47], rot: -0.25 },
      { pos: [134, -64], rot: 0.6 },
    ];

    const metalMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65, metalness: 0.6 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.5 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.6, metalness: 0.55 });
    const fireMat = new THREE.MeshBasicMaterial({ color: '#ff7b00', transparent: true, opacity: 0.88 });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.92 });

    spots.forEach((sp, i) => {
      const [bx, bz] = sp.pos;
      const by = this.physics.getGroundHeight(bx, bz, 3);
      const grp = new THREE.Group();
      grp.position.set(bx, by, bz);
      grp.rotation.y = sp.rot;

      // Steel-wood barricade barrier
      const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 0.22), metalMat);
      board.position.y = 0.62;
      board.castShadow = true;
      grp.add(board);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.2, 0.25), hazardMat);
      stripe.position.y = 0.88;
      grp.add(stripe);

      for (const lx of [-1.25, 1.25]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.72), metalMat);
        leg.position.set(lx, 0.52, 0);
        grp.add(leg);
      }

      // Burning barrel beside barricade
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 1.05, 12), barrelMat);
      barrel.position.set(2.1, 0.52, 0.2);
      barrel.castShadow = true;
      grp.add(barrel);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.75, 8), fireMat);
      flame.position.set(2.1, 1.32, 0.2);
      grp.add(flame);

      const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 7), coreMat);
      innerFlame.position.set(2.1, 1.22, 0.2);
      grp.add(innerFlame);
      this.fireCones.push({ flame, innerFlame, phase: i * 1.3 });

      if (i % 2 === 0) {
        const fLight = new THREE.PointLight('#ff7722', 2.2, 22, 1.6);
        fLight.position.set(2.1, 1.9, 0.2);
        fLight.userData.baseInt = 2.2;
        fLight.userData.phase = i * 2.1;
        grp.add(fLight);
        this.fireLights.push(fLight);
      }

      this.root.add(grp);
    });
  }

  _buildAshParticles() {
    const count = 350;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = Math.random() * 24;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
      const isEmber = Math.random() < 0.35;
      cols[i * 3] = isEmber ? 1.0 : 0.75;
      cols[i * 3 + 1] = isEmber ? 0.38 : 0.65;
      cols[i * 3 + 2] = isEmber ? 0.12 : 0.68;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.32,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.ashPoints = new THREE.Points(geo, mat);
    this.root.add(this.ashPoints);
  }

  setActive(active) {
    this.active = Boolean(active);
    this.root.visible = this.active;
  }

  isInSafeHouse(pos) {
    if (!this.active || !pos) return null;
    for (const sh of SAFE_HOUSES) {
      const d = Math.hypot(pos.x - sh.pos[0], pos.z - sh.pos[2]);
      if (d <= sh.radius) return sh;
    }
    return null;
  }

  getNearestStation(pos, maxDist = 4.2) {
    if (!this.active || !pos) return null;
    let best = null;
    let bestD = maxDist;
    for (const st of this.stations) {
      const d = Math.hypot(pos.x - st.pos.x, pos.z - st.pos.z);
      if (d < bestD && Math.abs(pos.y - st.pos.y) < 3.5) {
        bestD = d;
        best = st;
      }
    }
    return best;
  }

  update(dt, elapsed, focusPos) {
    if (!this.active) return;

    for (let i = 0; i < this.rings.length; i++) {
      const { ring, floorGlow } = this.rings[i];
      ring.material.opacity = 0.45 + Math.sin(elapsed * 3.2 + i) * 0.18;
      floorGlow.material.opacity = 0.16 + Math.sin(elapsed * 3.2 + i) * 0.08;
    }

    for (const fc of this.fireCones) {
      const sy = 0.8 + Math.sin(elapsed * 16 + fc.phase) * 0.25;
      const sx = 0.9 + Math.cos(elapsed * 11 + fc.phase) * 0.12;
      fc.flame.scale.set(sx, sy, sx);
      fc.innerFlame.scale.set(sx, sy * 0.95, sx);
    }

    for (const fl of this.fireLights) {
      fl.intensity = fl.userData.baseInt + Math.sin(elapsed * 19 + fl.userData.phase) * 0.55;
    }

    if (this.ashPoints && focusPos) {
      const attr = this.ashPoints.geometry.attributes.position;
      const fx = focusPos.x;
      const fz = focusPos.z;
      for (let i = 0; i < attr.count; i++) {
        let x = attr.getX(i) + Math.sin(elapsed * 0.8 + i) * 1.1 * dt;
        let y = attr.getY(i) - 1.3 * dt;
        let z = attr.getZ(i) + Math.cos(elapsed * 0.65 + i) * 1.0 * dt;
        if (y < 0.2) y = 22 + Math.random() * 4;
        if (x - fx > 45) x -= 90;
        else if (x - fx < -45) x += 90;
        if (z - fz > 45) z -= 90;
        else if (z - fz < -45) z += 90;
        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
    }
  }
}
