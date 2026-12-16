import * as THREE from 'three';
import { createSignMaterial } from '../Materials.js';
import { addBox } from './BuildingUtils.js';

/**
 * 独立建筑模块：中国科学院与“两弹一星”纪念馆 + 雁栖湖后山观景台
 *  - 怀柔火箭试验基地旧址（S1/S2/S3 红砖坡顶展馆 + 功勋纪念墙 + 东方红卫星与火箭室外雕塑）
 *  - 后山全景木石观景台（可步行登台至 Y=+18m，配观景望远镜与护栏，一览雁栖湖全校风光！）
 */
export function buildTwoBombsMuseumAndOverlook(mats, addCollider, walkables) {
  const root = new THREE.Group();

  // =========================================================================
  // 1. 中国科学院与“两弹一星”纪念馆 (-165, -755, perched on northern foothill terrace)
  // =========================================================================
  {
    const mx = -165;
    const mz = -755;
    const baseY = 6.2;
    const g = new THREE.Group();
    g.position.set(mx, baseY, mz);

    // Broad terraced granite forecourt & approach steps from campus level
    addBox(g, 84, baseY + 0.5, 48, mats.stoneGrey, 0, -(baseY + 0.5) / 2, 0);
    addBox(g, 80, 0.24, 44, mats.plazaGrey, 0, 0.12, 0, { cast: false });

    // Walkable stone stair flight climbing up from Z = -715 (Y=0) to Z = -733 (Y=6.2)
    const stairSteps = 24;
    for (let i = 0; i < stairSteps; i++) {
      const t = i / stairSteps;
      const sz = 40 - t * 18;
      const sy = t * baseY;
      addBox(g, 14, sy + 0.35, 1.05, mats.stoneLight, 0, (sy + 0.35) / 2 - baseY, sz);
    }
    walkables.push({
      minX: mx - 7.5,
      maxX: mx + 7.5,
      minZ: mz + 21,
      maxZ: mz + 41,
      getHeight: (_wx, wz) => THREE.MathUtils.clamp((mz + 40 - wz) / 18, 0, 1) * baseY,
    });
    walkables.push({
      minX: mx - 41,
      maxX: mx + 41,
      minZ: mz - 23,
      maxZ: mz + 22,
      getHeight: () => baseY + 0.24,
    });

    // Three Historic 1958 Red-Brick Pitched-Roof Exhibition Halls (S1 Main, S2 West, S3 East)
    const buildHeritageHall = (hx, hz, hw, hd, hh) => {
      addBox(g, hw, hh, hd, mats.brickDark, hx, hh / 2, hz);
      addBox(g, hw + 0.5, 0.9, hd + 0.5, mats.stoneGrey, hx, 0.45, hz);
      // White-framed retro industrial tall windows
      const nWin = Math.max(3, Math.floor((hw - 4) / 4.2));
      for (let i = 0; i < nWin; i++) {
        const wx = hx - (hw - 5) / 2 + (i / Math.max(1, nWin - 1)) * (hw - 5);
        addBox(g, 2.2, hh * 0.48, hd + 0.28, mats.plasterWhite, wx, hh * 0.56, hz, { cast: false });
        addBox(g, 1.85, hh * 0.42, hd + 0.36, mats.glassTall, wx, hh * 0.56, hz, { cast: false });
      }
      // Classic pitched slate-grey gable roof
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(hd * 0.58, hd * 0.58, hw + 1.4, 3), mats.roofBlueGrey);
      roof.rotation.z = Math.PI / 2;
      roof.scale.set(0.38, 1.0, 1.0);
      roof.position.set(hx, hh + hd * 0.16, hz);
      roof.castShadow = true;
      g.add(roof);
    };

    buildHeritageHall(0, -10, 36, 15, 7.6);     // S1 主展馆
    buildHeritageHall(-28, 3, 18, 13, 6.4);     // S2 人物馆
    buildHeritageHall(28, 3, 18, 13, 6.4);      // S3 历史旧址馆

    // Solemn Crimson-and-Gold Memorial Title Plaque on S1 Hall
    const titleMat = createSignMaterial('中国科学院与“两弹一星”纪念馆', {
      bg: '#8c1d18',
      fg: '#f7d98c',
      width: 1024,
      height: 128,
      fontSize: 54,
      serif: true,
    });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 1.8), titleMat);
    plaque.position.set(0, 6.2, -2.32);
    g.add(plaque);

    // Outdoor Iconic Rocket & Dongfanghong-1 Satellite Monument in Forecourt Center!
    const monG = new THREE.Group();
    monG.position.set(0, 0.24, 9.5);
    addBox(monG, 7.2, 0.45, 7.2, mats.stoneLight, 0, 0.22, 0);
    addBox(monG, 5.0, 0.45, 5.0, mats.stoneDark, 0, 0.65, 0);
    // Sleek silver-white rocket body + nosecone + 4 stabilizing fins
    const rocketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 7.6, 16), mats.plasterWhite);
    rocketBody.position.y = 4.9;
    rocketBody.castShadow = true;
    monG.add(rocketBody);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.8, 16), mats.brick);
    nose.position.y = 9.6;
    nose.castShadow = true;
    monG.add(nose);
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 0.95), mats.steelDark);
      fin.position.set(Math.cos(a) * 0.62, 1.9, Math.sin(a) * 0.62);
      fin.rotation.y = -a + Math.PI / 2;
      monG.add(fin);
    }
    // Orbiting gold satellite ring + Dongfanghong-1 polyhedron sphere
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.045, 8, 40), mats.gold);
    orbit.position.y = 5.4;
    orbit.rotation.set(0.55, 0.3, 0.25);
    monG.add(orbit);
    const sat = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), mats.gold);
    sat.position.set(2.2, 6.4, 0.8);
    monG.add(sat);
    g.add(monG);

    addCollider(mx, mz - 10, 36.5, 15.5, baseY + 12);
    addCollider(mx - 28, mz + 3, 18.5, 13.5, baseY + 10);
    addCollider(mx + 28, mz + 3, 18.5, 13.5, baseY + 10);
    root.add(g);
  }

  // =========================================================================
  // 2. 雁栖湖后山全景观景台 (-52, -745, Y = +18m panoramic overlook deck!)
  // =========================================================================
  {
    const ox = -52;
    const oz = -745;
    const deckY = 18.0;
    const og = new THREE.Group();
    og.position.set(ox, 0, oz);

    // Sculpted stone retaining bastion + broad cantilevered timber viewing deck
    const bastion = new THREE.Mesh(new THREE.CylinderGeometry(16, 22, deckY, 24), mats.stoneGrey);
    bastion.position.y = deckY / 2;
    bastion.castShadow = true;
    bastion.receiveShadow = true;
    og.add(bastion);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 17.0, 0.6, 28), mats.timber);
    deck.position.y = deckY + 0.1;
    deck.receiveShadow = true;
    og.add(deck);

    // Glass-and-timber panoramic safety railing around South/East/West viewing rim
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      // Leave narrow opening at South-West stair entry (around a = 2.0..2.5)
      if (a > 1.95 && a < 2.45) continue;
      const px = Math.cos(a) * 16.8;
      const pz = Math.sin(a) * 16.8;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), mats.steelDark);
      post.position.set(px, deckY + 0.95, pz);
      og.add(post);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 0.08), mats.glassClear);
      panel.position.set(Math.cos(a + 0.13) * 16.8, deckY + 0.9, Math.sin(a + 0.13) * 16.8);
      panel.rotation.y = -(a + 0.13) + Math.PI / 2;
      og.add(panel);
    }

    // Timber shade pergola set cleanly along North back rim so South panoramic view is 100% unobstructed!
    for (const px of [-7.5, 7.5]) {
      addBox(og, 0.45, 4.2, 0.45, mats.timberDark, px, deckY + 2.4, -10.5);
      addBox(og, 0.45, 4.2, 0.45, mats.timberDark, px, deckY + 2.4, -14.5);
    }
    for (let r = -8.5; r <= 8.5; r += 1.7) {
      addBox(og, 0.22, 0.24, 4.8, mats.timberDark, r, deckY + 4.5, -12.5);
    }

    // Two brass scenic telescopes facing South toward Campus & Yanqi Lake
    for (const tx of [-5.5, 5.5]) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.35, 10), mats.steelDark);
      stand.position.set(tx, deckY + 1.05, 13.8);
      og.add(stand);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.85, 12), mats.gold);
      scope.rotation.x = Math.PI / 2 + 0.15;
      scope.position.set(tx, deckY + 1.75, 13.9);
      og.add(scope);
    }

    const overSign = createSignMaterial('雁栖湖全景观景台', {
      bg: '#3b2b20',
      fg: '#f6d99a',
      width: 512,
      height: 112,
      fontSize: 50,
      serif: true,
    });
    const oPlaque = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.25), overSign);
    oPlaque.position.set(0, deckY + 4.1, -10.0);
    og.add(oPlaque);

    // Walkable stepped timber-and-stone switchback ramp climbing from (ox - 12, oz + 54, Y=0) up to deckY!
    const rampSegs = 36;
    for (let i = 0; i < rampSegs; i++) {
      const t = i / rampSegs;
      const rz = 54 - t * 40;
      const ry = t * deckY;
      addBox(og, 4.8, ry + 0.4, 1.35, mats.stoneLight, -10.5, (ry + 0.4) / 2, rz);
    }
    walkables.push({
      minX: ox - 13.2,
      maxX: ox - 7.8,
      minZ: oz + 13,
      maxZ: oz + 55,
      getHeight: (_wx, wz) => THREE.MathUtils.clamp((oz + 54 - wz) / 40, 0, 1) * deckY + 0.4,
    });
    walkables.push({
      minX: ox - 17.5,
      maxX: ox + 17.5,
      minZ: oz - 17.5,
      maxZ: oz + 17.5,
      getHeight: () => deckY + 0.42,
    });

    root.add(og);
  }

  return root;
}
