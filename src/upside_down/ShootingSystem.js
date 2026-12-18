import * as THREE from 'three';
import { FIREARMS_CATALOG, getFirearmSpec } from './FirearmsCatalog.js';

export class ShootingSystem {
  constructor(scene) {
    this.scene = scene;
    this.ctx = null;

    this.activeGunId = 'rifle';
    this.ammoState = {};
    this.grenades = 3;
    this.maxGrenades = 6;
    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.reloadTotal = 0;
    this.recoil = 0;
    this.adrenalineTimer = 0;

    this.tracers = [];
    this.thrownGrenades = [];
    this.shockwaves = [];
    this.raycaster = new THREE.Raycaster();

    this.muzzleLight = new THREE.PointLight('#fbbf24', 0, 14, 2);
    this.scene.add(this.muzzleLight);
    this.muzzleLightTimer = 0;

    this.resetLoadout();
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

  playGunshot(gunId) {
    const ctx = this._ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = gunId === 'sniper' ? 0.28 : gunId === 'shotgun' ? 0.22 : 0.11;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = gunId === 'smg' ? 2800 : gunId === 'sniper' ? 1400 : 2100;

      const gain = ctx.createGain();
      const vol = gunId === 'sniper' ? 0.24 : gunId === 'shotgun' ? 0.22 : 0.14;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);

      // Low punch transient
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(gunId === 'sniper' ? 140 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      og.gain.setValueAtTime(0.16, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {
      // ignore
    }
  }

  playReloadSound() {
    const ctx = this._ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      for (const [offset, freq] of [
        [0, 520],
        [0.14, 780],
      ]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + offset);
        g.gain.setValueAtTime(0.06, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.07);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.08);
      }
    } catch {
      // ignore
    }
  }

  playExplosionSound() {
    const ctx = this._ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.55);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(750, now);
      lp.frequency.exponentialRampToValueAtTime(110, now + 0.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      src.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    } catch {
      // ignore
    }
  }

  playEmptyClick() {
    const ctx = this._ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {
      // ignore
    }
  }

  resetLoadout() {
    this.ammoState = {};
    for (const g of FIREARMS_CATALOG) {
      this.ammoState[g.id] = {
        mag: g.magSize,
        reserve: g.reserveMax,
      };
    }
    this.activeGunId = 'rifle';
    this.grenades = 3;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.recoil = 0;
    this.adrenalineTimer = 0;
  }

  refillAllAmmo() {
    for (const g of FIREARMS_CATALOG) {
      this.ammoState[g.id] = {
        mag: g.magSize,
        reserve: g.reserveMax,
      };
    }
    this.grenades = Math.min(this.maxGrenades, Math.max(3, this.grenades + 2));
    this.reloadTimer = 0;
    this.playReloadSound();
  }

  activateAdrenaline(sec = 12) {
    this.adrenalineTimer = Math.max(this.adrenalineTimer, sec);
  }

  getActiveSpec() {
    return getFirearmSpec(this.activeGunId);
  }

  selectWeapon(gunId) {
    const spec = getFirearmSpec(gunId);
    if (spec.id === this.activeGunId) return spec;
    this.activeGunId = spec.id;
    this.reloadTimer = 0;
    this.fireCooldown = 0.08;
    return spec;
  }

  startReload() {
    if (this.reloadTimer > 0) return false;
    const spec = this.getActiveSpec();
    const st = this.ammoState[spec.id];
    if (!st || st.mag >= spec.magSize) return false;
    if (st.reserve !== Infinity && st.reserve <= 0) return false;
    this.reloadTotal = spec.reloadSec * (this.adrenalineTimer > 0 ? 0.55 : 1.0);
    this.reloadTimer = this.reloadTotal;
    this.playReloadSound();
    return true;
  }

  _finishReload() {
    const spec = this.getActiveSpec();
    const st = this.ammoState[spec.id];
    if (!st) return;
    const needed = spec.magSize - st.mag;
    if (st.reserve === Infinity) {
      st.mag = spec.magSize;
    } else {
      const take = Math.min(needed, st.reserve);
      st.mag += take;
      st.reserve -= take;
    }
  }

  _spawnTracer(startPos, endPos, color = '#fde047') {
    const dir = new THREE.Vector3().subVectors(endPos, startPos);
    const len = Math.max(0.2, dir.length());
    const geo = new THREE.CylinderGeometry(0.022, 0.022, len, 5);
    geo.translate(0, len / 2, 0);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(startPos);
    mesh.lookAt(endPos);
    this.scene.add(mesh);
    this.tracers.push({ mesh, life: 0, maxLife: 0.095 });
  }

  tryFire({ camera, muzzleWorldPos, zombieHitboxes, zombieManager, combatFx, onHitMarker, damageMul = 1.0 }) {
    if (this.fireCooldown > 0 || this.reloadTimer > 0) return { fired: false };
    const spec = this.getActiveSpec();
    const st = this.ammoState[spec.id];

    if (this.adrenalineTimer <= 0 && st.mag <= 0) {
      this.playEmptyClick();
      const reloaded = this.startReload();
      return { fired: false, empty: true, autoReload: reloaded };
    }

    if (this.adrenalineTimer <= 0) {
      st.mag -= 1;
    }
    this.fireCooldown = spec.rof * (this.adrenalineTimer > 0 ? 0.65 : 1.0);
    this.recoil = Math.min(1.0, this.recoil + (spec.id === 'sniper' || spec.id === 'shotgun' ? 0.95 : 0.48));

    this.playGunshot(spec.id);

    // Muzzle flash light
    this.muzzleLight.color.set(spec.color);
    this.muzzleLight.position.copy(muzzleWorldPos);
    this.muzzleLight.intensity = 4.2;
    this.muzzleLightTimer = 0.055;

    let anyHit = false;
    let anyHeadshot = false;
    const hitZombieCounts = new Map();

    // Base aim ray straight from center crosshair (NDC 0, 0)
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const baseOrigin = this.raycaster.ray.origin.clone();
    const baseDir = this.raycaster.ray.direction.clone();

    for (let p = 0; p < spec.pellets; p++) {
      const dir = baseDir.clone();
      if (spec.spread > 0) {
        dir.x += (Math.random() - 0.5) * spec.spread;
        dir.y += (Math.random() - 0.5) * spec.spread;
        dir.z += (Math.random() - 0.5) * spec.spread;
        dir.normalize();
      }
      this.raycaster.set(baseOrigin, dir);
      this.raycaster.far = spec.range;

      const hits = zombieHitboxes?.length ? this.raycaster.intersectObjects(zombieHitboxes, false) : [];
      const hitZombiesThisPellet = new Set();
      let tracerEnd = baseOrigin.clone().addScaledVector(dir, spec.range * 0.72);

      for (const h of hits) {
        const zId = h.object.userData?.zombieId;
        if (!zId || hitZombiesThisPellet.has(zId)) continue;
        hitZombiesThisPellet.add(zId);

        const isHead = Boolean(h.object.userData?.isHead);
        const dmg = Math.round(spec.dmg * (isHead ? spec.headshotMul : 1.0) * damageMul);
        tracerEnd = h.point.clone();

        anyHit = true;
        if (isHead) anyHeadshot = true;

        const prev = hitZombieCounts.get(zId) || { totalDmg: 0, isHead: false, point: h.point.clone() };
        prev.totalDmg += dmg;
        prev.isHead = prev.isHead || isHead;
        prev.point = h.point.clone();
        hitZombieCounts.set(zId, prev);

        combatFx?.spawnImpactBurst(h.point, isHead ? '#fde047' : '#ef4444', isHead ? 8 : 5);

        if (hitZombiesThisPellet.size >= (spec.pierce || 1)) break;
      }

      this._spawnTracer(muzzleWorldPos, tracerEnd, spec.color);
    }

    for (const [zId, info] of hitZombieCounts.entries()) {
      const z = zombieManager.getZombieById(zId);
      if (z) {
        const kb = baseDir.clone().setY(0).normalize().multiplyScalar(spec.knockback);
        zombieManager.damageZombie(z, info.totalDmg, info.isHead, kb, spec.color);
      }
    }

    if (anyHit) onHitMarker?.(anyHeadshot);

    // Auto-reload cleanly when mag hits 0 and reserve ammo remains
    if (st.mag === 0 && (st.reserve === Infinity || st.reserve > 0) && this.adrenalineTimer <= 0) {
      this.startReload();
    }

    return { fired: true, spec, anyHit, anyHeadshot };
  }

  throwGrenade(originPos, camYaw, camPitch) {
    if (this.grenades <= 0) return false;
    this.grenades -= 1;

    const dir = new THREE.Vector3(
      Math.sin(camYaw) * Math.cos(camPitch),
      Math.max(0.18, -Math.sin(camPitch) + 0.32),
      Math.cos(camYaw) * Math.cos(camPitch)
    ).normalize();

    const mesh = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#14532d', emissive: '#ef4444', emissiveIntensity: 0.9, roughness: 0.4 })
    );
    mesh.add(body);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    beacon.position.y = 0.16;
    mesh.add(beacon);

    mesh.position.set(originPos.x, originPos.y + 1.5, originPos.z);
    this.scene.add(mesh);

    this.thrownGrenades.push({
      mesh,
      vel: dir.multiplyScalar(21),
      life: 0,
      fuse: 1.55,
    });
    return true;
  }

  _detonateGrenade(pos, zombieManager, combatFx) {
    this.playExplosionSound();
    combatFx?.spawnImpactBurst(pos, '#fb923c', 26);
    combatFx?.spawnImpactBurst(pos, '#fde047', 16);

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 18, 14),
      new THREE.MeshBasicMaterial({ color: '#ff7b00', transparent: true, opacity: 0.72, wireframe: false })
    );
    sphere.position.copy(pos);
    this.scene.add(sphere);
    this.shockwaves.push({ mesh: sphere, life: 0, maxLife: 0.42, maxRadius: 9.2 });

    const hits = zombieManager.damageInRadius(pos, 9.5, 195);
    if (hits > 0) {
      combatFx?.spawnDamagePopup(pos, `💣 炸飞 ${hits} 只!`, '#fbbf24');
    }
  }

  update(dt, physics, zombieManager, combatFx) {
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.adrenalineTimer > 0) this.adrenalineTimer = Math.max(0, this.adrenalineTimer - dt);
    this.recoil = Math.max(0, this.recoil - dt * 5.2);

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloadTimer = 0;
        this._finishReload();
      }
    }

    if (this.muzzleLightTimer > 0) {
      this.muzzleLightTimer -= dt;
      if (this.muzzleLightTimer <= 0) this.muzzleLight.intensity = 0;
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        this.scene.remove(tr.mesh);
        tr.mesh.geometry.dispose();
        tr.mesh.material.dispose();
        this.tracers.splice(i, 1);
      } else {
        tr.mesh.material.opacity = 0.9 * (1 - tr.life / tr.maxLife);
      }
    }

    for (let i = this.thrownGrenades.length - 1; i >= 0; i--) {
      const g = this.thrownGrenades[i];
      g.life += dt;
      g.vel.y -= 20.0 * dt;
      g.mesh.position.addScaledVector(g.vel, dt);
      g.mesh.rotation.x += 8 * dt;
      g.mesh.rotation.z += 6 * dt;

      const gy = physics.getGroundHeight(g.mesh.position.x, g.mesh.position.z, g.mesh.position.y);
      if (g.mesh.position.y <= gy + 0.16) {
        g.mesh.position.y = gy + 0.16;
        g.vel.y = Math.abs(g.vel.y) * 0.42;
        g.vel.x *= 0.65;
        g.vel.z *= 0.65;
      }

      if (g.life >= g.fuse) {
        const detPos = g.mesh.position.clone();
        this.scene.remove(g.mesh);
        this.thrownGrenades.splice(i, 1);
        this._detonateGrenade(detPos, zombieManager, combatFx);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const t = sw.life / sw.maxLife;
        sw.mesh.scale.setScalar(1 + t * sw.maxRadius);
        sw.mesh.material.opacity = 0.72 * (1 - t);
      }
    }
  }

  clearProjectiles() {
    for (const tr of this.tracers) {
      this.scene.remove(tr.mesh);
      tr.mesh.geometry.dispose();
      tr.mesh.material.dispose();
    }
    this.tracers = [];
    for (const g of this.thrownGrenades) this.scene.remove(g.mesh);
    this.thrownGrenades = [];
    for (const sw of this.shockwaves) {
      this.scene.remove(sw.mesh);
      sw.mesh.geometry.dispose();
      sw.mesh.material.dispose();
    }
    this.shockwaves = [];
    this.muzzleLight.intensity = 0;
  }

  getHudState() {
    const spec = this.getActiveSpec();
    const st = this.ammoState[spec.id] || { mag: spec.magSize, reserve: spec.reserveMax };
    return {
      spec,
      mag: st.mag,
      reserve: st.reserve,
      grenades: this.grenades,
      reloading: this.reloadTimer > 0,
      reloadProgress: this.reloadTotal > 0 && this.reloadTimer > 0 ? 1 - this.reloadTimer / this.reloadTotal : 0,
      adrenalineSec: Math.ceil(this.adrenalineTimer),
      allAmmo: this.ammoState,
    };
  }
}
