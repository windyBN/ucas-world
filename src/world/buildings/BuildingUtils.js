import * as THREE from 'three';

/**
 * Shared architectural precision primitives used across individual building modules
 */
export function addBox(parent, w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

/**
 * Architectural UCAS red-brick / stone academic wing with DEEP sculpted vertical pilasters,
 * recessed glass bays, stone plinth skirt, floor spandrels, roof fascia & mechanical penthouse
 */
export function addDeepFinAcademicBlock(parent, {
  w, h, d,
  x = 0, y = 0, z = 0,
  wallMat,
  glassMat,
  plinthMat,
  roofMat,
  floors = 4,
  baySpan = 5.4,
  finDepth = 1.45,
  finWidth = 1.15,
  hasPenthouse = true,
}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const plinthH = 1.25;
  addBox(g, w + 0.35, plinthH, d + 0.35, plinthMat, 0, plinthH / 2, 0);

  const bodyH = h - plinthH - 0.7;
  addBox(g, w - finDepth * 1.4, bodyH, d - finDepth * 1.4, glassMat, 0, plinthH + bodyH / 2, 0);

  const cw = Math.max(2.6, finWidth * 2.0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(g, cw, h - plinthH, cw, wallMat, sx * (w / 2 - cw / 2), plinthH + (h - plinthH) / 2, sz * (d / 2 - cw / 2));
    }
  }

  const countX = Math.max(3, Math.floor((w - cw * 2) / baySpan));
  const stepX = (w - cw * 2) / countX;
  for (let i = 1; i < countX; i++) {
    const px = -w / 2 + cw + i * stepX;
    const fw = i % 3 === 0 ? finWidth * 1.45 : finWidth;
    for (const sz of [-1, 1]) {
      addBox(g, fw, h - plinthH, finDepth, wallMat, px, plinthH + (h - plinthH) / 2, sz * (d / 2 - finDepth / 2));
    }
  }

  const countZ = Math.max(1, Math.floor((d - cw * 2) / baySpan));
  const stepZ = (d - cw * 2) / countZ;
  for (let i = 1; i < countZ; i++) {
    const pz = -d / 2 + cw + i * stepZ;
    for (const sx of [-1, 1]) {
      addBox(g, finDepth, h - plinthH, finWidth, wallMat, sx * (w / 2 - finDepth / 2), plinthH + (h - plinthH) / 2, pz);
    }
  }

  const floorH = bodyH / floors;
  for (let f = 1; f < floors; f++) {
    const fy = plinthH + f * floorH;
    addBox(g, w - finDepth * 0.9, 0.52, d - finDepth * 0.9, wallMat, 0, fy, 0, { cast: false });
  }

  addBox(g, w + 0.12, 1.15, d + 0.12, wallMat, 0, h - 0.55, 0);
  addBox(g, w + 0.36, 0.28, d + 0.36, plinthMat, 0, h + 0.12, 0);
  addBox(g, w - 0.8, 0.3, d - 0.8, roofMat, 0, h - 0.05, 0, { cast: false });

  if (hasPenthouse && w > 22 && d > 14) {
    addBox(g, Math.min(11, w * 0.22), 2.3, Math.min(6.5, d * 0.3), plinthMat, -w * 0.15, h + 1.15, 0);
  }

  parent.add(g);
  return g;
}

export function addCanopy(parent, mats, x, y, z, w, d, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  addBox(g, w, 0.22, d, mats.steelDark, 0, 0, 0);
  addBox(g, w - 0.4, 0.06, d - 0.4, mats.glassClear, 0, 0.08, 0, { cast: false });
  for (const sx of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, y, 8), mats.steelDark);
    col.position.set(sx * (w / 2 - 0.45), -y / 2, d / 2 - 0.35);
    col.castShadow = true;
    g.add(col);
  }
  parent.add(g);
}

export function addCurvedHallRoof(parent, w, d, rise, mat, x, y, z) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.quadraticCurveTo(0, rise, w / 2, 0);
  shape.lineTo(w / 2, -0.85);
  shape.quadraticCurveTo(0, rise - 0.85, -w / 2, -0.85);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addSculpturalLetters(parent, text, x, y, z, rotY, color = '#f2efe8', scale = 1.0) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.font = '900 124px "Segoe UI", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 86);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(7.2 * scale, 0.26, 1.3 * scale),
    new THREE.MeshStandardMaterial({ color: '#c8c4bc', roughness: 0.85 })
  );
  plinth.position.y = 0.13;
  plinth.receiveShadow = true;
  g.add(plinth);

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.4,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  for (let i = -2; i <= 2; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6.8 * scale, 2.1 * scale), mat);
    m.position.set(0, 1.15 * scale, i * 0.07);
    m.castShadow = i === 0;
    g.add(m);
  }
  parent.add(g);
}
