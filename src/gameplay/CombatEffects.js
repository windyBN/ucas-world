import * as THREE from 'three';

function createDamagePopupSprite(text, color = '#ff5a5f') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.font = '900 54px "Segoe UI", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(12, 16, 24, 0.9)';
  ctx.strokeText(text, 128, 48);
  ctx.fillStyle = color;
  ctx.fillText(text, 128, 48);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.45, 0.54, 1);
  return sp;
}

/**
 * 3D Combat & Vehicle Collision VFX + Pure Web Audio SFX Manager
 */
export class CombatEffects {
  constructor(scene) {
    this.scene = scene;
    this.popups = [];
    this.sparks = [];
    this.ctx = null;
  }

  _ensureAudio() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  playPunchSound() {
    const ctx = this._ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // ignore
    }
  }

  playCrashSound(intensity = 1.0) {
    const ctx = this._ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // Low metallic thud
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
      gain.gain.setValueAtTime(Math.min(0.22, 0.14 * intensity), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);

      // Metallic crunch noise burst
      const len = Math.floor(ctx.sampleRate * 0.22);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(Math.min(0.15, 0.09 * intensity), now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
    } catch {
      // ignore
    }
  }

  spawnDamagePopup(pos, text, color = '#ff5a5f') {
    const sp = createDamagePopupSprite(text, color);
    sp.position.set(
      pos.x + (Math.random() - 0.5) * 0.4,
      pos.y + 2.05,
      pos.z + (Math.random() - 0.5) * 0.4
    );
    this.scene.add(sp);
    this.popups.push({
      sprite: sp,
      vy: 1.65,
      life: 0,
      maxLife: 1.05,
    });
  }

  spawnImpactBurst(pos, color = '#ffd166', count = 10) {
    const geo = new THREE.SphereGeometry(0.09, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat.clone());
      m.position.set(pos.x, pos.y + 1.0, pos.z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.2;
      this.scene.add(m);
      this.sparks.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + Math.random() * 3.5,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.25,
      });
    }
  }

  update(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.sprite);
        p.sprite.material.map?.dispose();
        p.sprite.material.dispose();
        this.popups.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.sprite.position.y += p.vy * (1 - t * 0.6) * dt;
      p.sprite.material.opacity = 1 - t * t;
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
        this.sparks.splice(i, 1);
        continue;
      }
      const t = s.life / s.maxLife;
      s.vy -= 14 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.material.opacity = 1 - t;
      s.mesh.scale.setScalar(1 - t * 0.7);
    }
  }
}
