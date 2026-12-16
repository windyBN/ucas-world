import { CAMPUS_LANDMARKS } from '../world/LandmarksData.js';
import { getJingjiaCenterX } from '../world/EnvironmentBuilder.js';

export class MinimapRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.size = canvas.width;
    this.scale = 0.16; // Fits real 1.3km campus scale cleanly!
  }

  render(playerPos, playerYaw, remotePositions = [], npcList = [], catList = [], wildlifeList = []) {
    const ctx = this.ctx;
    const s = this.size;
    const half = s / 2;
    const sc = this.scale;

    ctx.clearRect(0, 0, s, s);
    ctx.fillStyle = '#182b24';
    ctx.fillRect(0, 0, s, s);

    const toMap = (wx, wz) => [
      half + (wx - playerPos.x) * sc,
      half + (wz - playerPos.z) * sc,
    ];

    // Yanqi Lake to the East
    const [lakeX] = toMap(760, 0);
    if (lakeX < s) {
      ctx.fillStyle = '#194d6b';
      ctx.fillRect(Math.max(0, lakeX), 0, s - Math.max(0, lakeX), s);
    }

    // Real Tilted Jingjia Highway (G111)
    const [jx1, jz1] = toMap(getJingjiaCenterX(-750), -750);
    const [jx2, jz2] = toMap(getJingjiaCenterX(750), 750);
    ctx.strokeStyle = 'rgba(215, 224, 234, 0.55)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(jx1, jz1);
    ctx.lineTo(jx2, jz2);
    ctx.stroke();

    // West & East Campus main avenues
    ctx.strokeStyle = 'rgba(205, 214, 224, 0.25)';
    ctx.lineWidth = 2;
    for (const ax of [-55, -250, 105, 325, 465]) {
      const [mx1, mz1] = toMap(ax, -650);
      const [mx2, mz2] = toMap(ax, 620);
      ctx.beginPath();
      ctx.moveTo(mx1, mz1);
      ctx.lineTo(mx2, mz2);
      ctx.stroke();
    }
    for (const az of [-495, -260, -91, 59, 234, 355, 465]) {
      const [mx1, mz1] = toMap(-460, az);
      const [mx2, mz2] = toMap(640, az);
      ctx.beginPath();
      ctx.moveTo(mx1, mz1);
      ctx.lineTo(mx2, mz2);
      ctx.stroke();
    }

    // UCAS Bridge (red-orange highlight) & Guoke Underpass (cyan dashed highlight)
    const [bx1, bz1] = toMap(-52, -91);
    const [bx2, bz2] = toMap(90, -91);
    ctx.strokeStyle = '#e0624c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(bx1, bz1);
    ctx.lineTo(bx2, bz2);
    ctx.stroke();

    const [ux1, uz1] = toMap(2, 234);
    const [ux2, uz2] = toMap(108, 234);
    ctx.strokeStyle = '#64b5f6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ux1, uz1);
    ctx.lineTo(ux2, uz2);
    ctx.stroke();

    // Stadium ovals (NW West Stadium + SE East Stadium)
    ctx.strokeStyle = 'rgba(220, 96, 82, 0.7)';
    ctx.lineWidth = 2;
    for (const [sx, sz] of [[-475, -615], [645, 435]]) {
      const [mx, my] = toMap(sx, sz);
      if (mx > -30 && mx < s + 30 && my > -30 && my < s + 30) {
        ctx.beginPath();
        ctx.ellipse(mx, my, 6, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Landmark pins
    for (const lm of CAMPUS_LANDMARKS) {
      const [mx, my] = toMap(lm.pos[0], lm.pos[2]);
      if (mx < -10 || mx > s + 10 || my < -10 || my > s + 10) continue;
      ctx.fillStyle = lm.checkin ? '#ffd166' : 'rgba(220, 232, 245, 0.72)';
      ctx.beginPath();
      ctx.arc(mx, my, lm.checkin ? 3.5 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // NPCs
    ctx.fillStyle = '#6ee7b7';
    for (const n of npcList) {
      const [mx, my] = toMap(n.avatar.position.x, n.avatar.position.z);
      if (mx < 0 || mx > s || my < 0 || my > s) continue;
      ctx.beginPath();
      ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Campus Cats (warm pink-amber markers!)
    for (const c of catList) {
      const [mx, my] = toMap(c.position.x, c.position.z);
      if (mx < 0 || mx > s || my < 0 || my > s) continue;
      ctx.fillStyle = '#ff9ebb';
      ctx.strokeStyle = '#3d1927';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(mx, my, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Yanshan Wildlife (Boars: amber-brown, Snakes: vivid lime, Crows: slate-white ring)
    for (const w of wildlifeList) {
      const [mx, my] = toMap(w.x, w.z);
      if (mx < 0 || mx > s || my < 0 || my > s) continue;
      ctx.fillStyle = w.type === 'boar' ? '#d9913b' : w.type === 'snake' ? '#7ae582' : '#cbd5e1';
      ctx.strokeStyle = '#181c24';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(mx, my, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Remote multiplayer players
    ctx.fillStyle = '#38bdf8';
    for (const rp of remotePositions) {
      const [mx, my] = toMap(rp.x, rp.z);
      if (mx < 0 || mx > s || my < 0 || my > s) continue;
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player directional triangle at center
    ctx.save();
    ctx.translate(half, half);
    const canvasAng = Math.atan2(Math.sin(playerYaw), -Math.cos(playerYaw));
    ctx.rotate(canvasAng);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1b65c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5.5, 6);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-5.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
