import * as THREE from 'three';
import { ZOMBIE_TYPES, buildZombieMesh, animateZombie, updateZombieHpBar } from './ZombieBuilder.js';

const BEST_STATS_KEY = 'ucas_world_l4d_stats_v1';
const MAX_ACTIVE_ZOMBIES = 24;

export class ZombieManager {
  constructor(scene, physics, upsideDownProps, combatFx) {
    this.scene = scene;
    this.physics = physics;
    this.props = upsideDownProps;
    this.combatFx = combatFx;

    this.active = false;
    this.wave = 1;
    this.kills = 0;
    this.headshots = 0;
    this.combo = 0;
    this.comboTimer = 0;

    this.zombies = [];
    this.zombieMap = new Map();
    this.boulders = [];
    this.pickups = [];

    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.intermissionTimer = 0;
    this.nextId = 1;

    this.onWaveUpdate = null;
    this.onPickup = null;

    this.audioCtx = null;
    this.bestStats = this._loadStats();
  }

  _loadStats() {
    try {
      return JSON.parse(localStorage.getItem(BEST_STATS_KEY) || '{"bestWave":1,"totalKills":0}');
    } catch {
      return { bestWave: 1, totalKills: 0 };
    }
  }

  _saveStats() {
    try {
      if (this.wave > (this.bestStats.bestWave || 1)) this.bestStats.bestWave = this.wave;
      localStorage.setItem(BEST_STATS_KEY, JSON.stringify(this.bestStats));
    } catch {
      // ignore
    }
  }

  _ensureAudio() {
    try {
      if (!this.audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  _playGrowl(pitch = 95) {
    const ctx = this._ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, now + 0.25);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // ignore
    }
  }

  setActive(active, playerPos = null) {
    this.active = Boolean(active);
    if (!this.active) {
      this.clearAll();
      return;
    }
    this.startNewRun(playerPos);
  }

  startNewRun(playerPos = null) {
    this.clearAll();
    this.wave = 1;
    this.kills = 0;
    this.headshots = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this._setupWave(1, playerPos);
  }

  _setupWave(waveNum, playerPos = null) {
    this.wave = waveNum;
    const queue = [];
    const totalCount = Math.min(46, 10 + waveNum * 5);

    for (let i = 0; i < totalCount; i++) {
      const r = Math.random();
      if (waveNum >= 2 && i === 3) {
        queue.push('boomer');
      } else if (waveNum >= 2 && i === 6) {
        queue.push('hunter');
      } else if (waveNum >= 2 && i === totalCount - 2) {
        queue.push('tank');
      } else if (waveNum >= 3 && r < 0.14) {
        queue.push('boomer');
      } else if (waveNum >= 3 && r < 0.28) {
        queue.push('hunter');
      } else if (r < 0.35 + Math.min(0.25, waveNum * 0.04)) {
        queue.push('runner');
      } else {
        queue.push('walker');
      }
    }

    this.spawnQueue = queue;
    this.spawnTimer = 0.2;
    this.intermissionTimer = 0;

    // Immediately spawn 5 initial zombies so the player sees action right away!
    if (playerPos) {
      for (let i = 0; i < 5 && this.spawnQueue.length > 0; i++) {
        this._spawnOne(this.spawnQueue.shift(), playerPos);
      }
    }
    this.onWaveUpdate?.(this.getHudState());
  }

  _spawnOne(typeId, playerPos) {
    if (!playerPos || this.zombies.length >= MAX_ACTIVE_ZOMBIES) return;
    const spec = ZOMBIE_TYPES[typeId] || ZOMBIE_TYPES.walker;

    let sx = playerPos.x;
    let sz = playerPos.z;
    for (let attempt = 0; attempt < 8; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 18 + Math.random() * 24;
      const tx = playerPos.x + Math.cos(ang) * dist;
      const tz = playerPos.z + Math.sin(ang) * dist;
      const resolved = this.physics.resolveHorizontal(tx, tz, playerPos.y, spec.radius);
      if (!this.props.isInSafeHouse(resolved)) {
        sx = resolved.x;
        sz = resolved.z;
        break;
      }
    }

    const sy = this.physics.getGroundHeight(sx, sz, playerPos.y + 1);
    const id = `z_${this.nextId++}`;
    const mesh = buildZombieMesh(id, typeId);
    mesh.position.set(sx, sy, sz);
    this.scene.add(mesh);

    const hpScale = 1 + (this.wave - 1) * 0.14;
    const maxHp = Math.round(spec.hp * hpScale);
    const z = {
      id,
      typeId,
      spec,
      mesh,
      position: mesh.position,
      vel: new THREE.Vector3(),
      hp: maxHp,
      maxHp,
      yaw: 0,
      seed: Math.random() * 10,
      attackCd: 0.4,
      attackAnim: 0,
      pounceCd: 3.5 + Math.random() * 3,
      boulderCd: 4.5,
      flashTimer: 0,
      dying: false,
      deathTimer: 0,
    };
    this.zombies.push(z);
    this.zombieMap.set(id, z);

    if (spec.isBoss) {
      this._playGrowl(58);
    }
  }

  getZombieById(id) {
    return this.zombieMap.get(id) || null;
  }

  getHitboxes() {
    const list = [];
    for (const z of this.zombies) {
      if (z.dying) continue;
      const u = z.mesh.userData;
      if (u.headHitbox) list.push(u.headHitbox);
      if (u.bodyHitbox) list.push(u.bodyHitbox);
    }
    return list;
  }

  damageZombie(z, amount, isHeadshot = false, knockbackVec = null, hitColor = '#fde047') {
    if (!z || z.dying) return false;
    const dmg = Math.max(1, Math.round(amount));
    z.hp = Math.max(0, z.hp - dmg);
    z.flashTimer = 0.14;
    z.mesh.userData.hpBar.visible = true;
    updateZombieHpBar(z);

    if (knockbackVec) {
      const kbMul = z.spec.isBoss ? 0.22 : 1.0;
      z.vel.x += knockbackVec.x * kbMul;
      z.vel.z += knockbackVec.z * kbMul;
    }

    this.combatFx.spawnDamagePopup(
      z.position,
      isHeadshot ? `💥暴击 -${dmg}` : `-${dmg}`,
      isHeadshot ? '#fde047' : hitColor
    );

    if (z.hp <= 0) {
      this._killZombie(z, isHeadshot);
    }
    return true;
  }

  damageInRadius(centerPos, radius, baseDamage) {
    let hitCount = 0;
    for (const z of [...this.zombies]) {
      if (z.dying) continue;
      const d = z.position.distanceTo(centerPos);
      if (d <= radius) {
        const falloff = Math.max(0.35, 1 - d / (radius * 1.1));
        const dir = new THREE.Vector3().subVectors(z.position, centerPos).setY(0).normalize();
        this.damageZombie(z, Math.round(baseDamage * falloff), false, dir.multiplyScalar(12), '#fb923c');
        hitCount++;
      }
    }
    return hitCount;
  }

  _killZombie(z, isHeadshot) {
    if (z.dying) return;
    z.dying = true;
    z.deathTimer = 0.65;
    this.kills += 1;
    this.bestStats.totalKills = (this.bestStats.totalKills || 0) + 1;
    if (isHeadshot) this.headshots += 1;

    this.combo += 1;
    this.comboTimer = 4.2;

    this._playGrowl(z.spec.isBoss ? 48 : 115);

    // Boomer Bile Explosion!
    if (z.spec.explodesOnDeath) {
      this.combatFx.spawnImpactBurst(z.position, '#a3e635', 22);
      this.combatFx.spawnDamagePopup(z.position, '☣️ 自爆!', '#a3e635');
      this.damageInRadius(z.position, 5.5, 95);
    }

    // Spawn Loot Drop Pickup!
    const dropChance = z.spec.isBoss ? 1.0 : z.spec.id === 'boomer' || z.spec.id === 'hunter' ? 0.78 : 0.28;
    if (Math.random() < dropChance) {
      const r = Math.random();
      const dropType = r < 0.38 ? 'medkit' : r < 0.76 ? 'ammo' : 'adrenaline';
      this._spawnPickup(z.position, dropType);
    }

    this._saveStats();
    this.onWaveUpdate?.(this.getHudState());
  }

  _spawnPickup(pos, type) {
    const color = type === 'medkit' ? '#ef4444' : type === 'ammo' ? '#facc15' : '#38bdf8';
    const grp = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.75,
        roughness: 0.3,
      })
    );
    grp.add(box);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.04, 6, 18),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.25;
    grp.add(ring);

    const gy = this.physics.getGroundHeight(pos.x, pos.z, pos.y + 1);
    grp.position.set(pos.x, gy + 0.55, pos.z);
    this.scene.add(grp);
    this.pickups.push({ mesh: grp, type, life: 28, baseY: gy + 0.55 });
  }

  _throwBoulder(tankZ, targetPos) {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: '#44403c', emissive: '#991b1b', emissiveIntensity: 0.35, roughness: 0.9 })
    );
    mesh.position.set(tankZ.position.x, tankZ.position.y + 2.8, tankZ.position.z);
    this.scene.add(mesh);

    const dir = new THREE.Vector3().subVectors(targetPos, mesh.position);
    const dist = Math.max(4, dir.length());
    dir.normalize();
    const vel = dir.multiplyScalar(22);
    vel.y += Math.min(8, dist * 0.14);

    this.boulders.push({ mesh, vel, life: 0 });
  }

  handleVehicleCollisions(playerPos, vehicleSpec, vehicleSpeed, onPlayerBounce) {
    if (!this.active || !vehicleSpec || Math.abs(vehicleSpeed) < 4.2) return;
    const myR = vehicleSpec.radius || 1.3;
    const absSpd = Math.abs(vehicleSpeed);

    for (const z of this.zombies) {
      if (z.dying) continue;
      const dx = z.position.x - playerPos.x;
      const dz = z.position.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < myR + z.spec.radius + 0.2) {
        const nx = dist > 0.05 ? dx / dist : 1;
        const nz = dist > 0.05 ? dz / dist : 0;
        const dmg = Math.round(absSpd * 3.8);
        this.damageZombie(z, dmg, false, new THREE.Vector3(nx * 16, 0, nz * 16), '#ff9f43');
        this.combatFx.playCrashSound(0.75);
        this.combatFx.spawnImpactBurst(z.position, '#ff9f43', 10);
        if (z.spec.isBoss) {
          onPlayerBounce?.(-nx * 6, -nz * 6);
        }
      }
    }
  }

  update(dt, elapsed, playerPos, controller) {
    if (!this.active || !playerPos) return;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Check if player is inside a Safe House (gentle heal inside green zone!)
    const inSafe = Boolean(this.props.isInSafeHouse(playerPos));
    if (inSafe && controller.hp < controller.maxHp && controller.koTimer <= 0) {
      controller.heal(dt * 8);
    }

    // Wave spawn pipeline
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.zombies.length < MAX_ACTIVE_ZOMBIES) {
        const nextType = this.spawnQueue.shift();
        this._spawnOne(nextType, playerPos);
        this.spawnTimer = Math.max(0.45, 1.4 - this.wave * 0.08);
      }
    } else if (this.zombies.length === 0) {
      if (this.intermissionTimer <= 0) {
        this.intermissionTimer = 5.0;
        this.onWaveUpdate?.(this.getHudState());
      } else {
        this.intermissionTimer -= dt;
        if (this.intermissionTimer <= 0) {
          this._setupWave(this.wave + 1, playerPos);
        }
      }
    }

    // Update live zombies
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (z.dying) {
        z.deathTimer -= dt;
        animateZombie(z, dt, elapsed);
        if (z.deathTimer <= 0) {
          this.scene.remove(z.mesh);
          this.zombies.splice(i, 1);
          this.zombieMap.delete(z.id);
        }
        continue;
      }

      if (z.attackCd > 0) z.attackCd -= dt;
      if (z.attackAnim > 0) z.attackAnim = Math.max(0, z.attackAnim - dt);

      const dx = playerPos.x - z.position.x;
      const dz = playerPos.z - z.position.z;
      const dist = Math.hypot(dx, dz);

      // Face player
      if (dist > 0.05) {
        z.yaw = Math.atan2(dx, dz);
        z.mesh.rotation.y = z.yaw;
      }

      // Special abilities: Hunter Pounce & Tank Boulder Throw
      if (z.spec.canPounce && dist > 6 && dist < 16 && !inSafe) {
        z.pounceCd -= dt;
        if (z.pounceCd <= 0) {
          z.pounceCd = 5.0;
          z.vel.x += (dx / dist) * 14;
          z.vel.z += (dz / dist) * 14;
        }
      }
      if (z.spec.throwsBoulders && dist > 9 && dist < 34) {
        z.boulderCd -= dt;
        if (z.boulderCd <= 0) {
          z.boulderCd = 5.2;
          this._throwBoulder(z, playerPos);
        }
      }

      // Chase movement (halt right outside Safe House perimeter if player is sheltered!)
      const zInSafe = Boolean(this.props.isInSafeHouse(z.position));
      let moveSpd = z.spec.speed;
      if (inSafe && !zInSafe && dist < 12) moveSpd = 0;

      if (dist > z.spec.attackRange * 0.82 && moveSpd > 0) {
        const vx = (dx / dist) * moveSpd + z.vel.x;
        const vz = (dz / dist) * moveSpd + z.vel.z;
        const res = this.physics.resolveHorizontal(
          z.position.x + vx * dt,
          z.position.z + vz * dt,
          z.position.y,
          z.spec.radius
        );
        z.position.x = res.x;
        z.position.z = res.z;
      } else if (z.vel.lengthSq() > 0.05) {
        const res = this.physics.resolveHorizontal(
          z.position.x + z.vel.x * dt,
          z.position.z + z.vel.z * dt,
          z.position.y,
          z.spec.radius
        );
        z.position.x = res.x;
        z.position.z = res.z;
      }

      // Dampen knockback
      z.vel.multiplyScalar(Math.max(0, 1 - dt * 7.5));
      z.position.y = this.physics.getGroundHeight(z.position.x, z.position.z, z.position.y);
      z.mesh.position.copy(z.position);

      // Zombie Melee Attack
      if (!inSafe && dist <= z.spec.attackRange && z.attackCd <= 0 && controller.koTimer <= 0) {
        z.attackCd = z.spec.attackCd;
        z.attackAnim = 0.35;
        const nx = dist > 0.05 ? dx / dist : 0;
        const nz = dist > 0.05 ? dz / dist : 1;
        controller.takeDamage(z.spec.damage, [nx * 5.2, 2.2, nz * 5.2], z.spec.label, 'punch');
      }

      // Teleport zombies back closer if player speeds far away in a supercar
      if (dist > 82 && !z.spec.isBoss) {
        const ang = Math.random() * Math.PI * 2;
        const r = 24 + Math.random() * 14;
        const rx = playerPos.x + Math.cos(ang) * r;
        const rz = playerPos.z + Math.sin(ang) * r;
        const res = this.physics.resolveHorizontal(rx, rz, playerPos.y, z.spec.radius);
        z.position.set(res.x, this.physics.getGroundHeight(res.x, res.z, playerPos.y), res.z);
      }

      animateZombie(z, dt, elapsed);
    }

    // Update Tank Boulders
    for (let i = this.boulders.length - 1; i >= 0; i--) {
      const b = this.boulders[i];
      b.life += dt;
      b.vel.y -= 16 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.rotation.x += 5 * dt;

      const d = b.mesh.position.distanceTo(playerPos);
      if (d < 1.55 && !inSafe && controller.koTimer <= 0) {
        controller.takeDamage(22, [b.vel.x * 0.4, 3.8, b.vel.z * 0.4], 'Tank 投掷巨石', 'vehicle');
        this.combatFx.spawnImpactBurst(b.mesh.position, '#ef4444', 12);
        this.scene.remove(b.mesh);
        this.boulders.splice(i, 1);
        continue;
      }
      const gy = this.physics.getGroundHeight(b.mesh.position.x, b.mesh.position.z, b.mesh.position.y);
      if (b.mesh.position.y <= gy + 0.3 || b.life > 4.5) {
        this.combatFx.spawnImpactBurst(b.mesh.position, '#78716c', 8);
        this.scene.remove(b.mesh);
        this.boulders.splice(i, 1);
      }
    }

    // Update Loot Pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.mesh.rotation.y += 2.2 * dt;
      pk.mesh.position.y = pk.baseY + Math.sin(elapsed * 3.5 + i) * 0.14;

      if (pk.mesh.position.distanceTo(playerPos) < 2.1) {
        this.onPickup?.(pk.type);
        this.scene.remove(pk.mesh);
        this.pickups.splice(i, 1);
        continue;
      }
      if (pk.life <= 0) {
        this.scene.remove(pk.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  getHudState() {
    const tank = this.zombies.find((z) => !z.dying && z.spec.isBoss) || null;
    const remaining = this.spawnQueue.length + this.zombies.filter((z) => !z.dying).length;
    return {
      wave: this.wave,
      remaining,
      kills: this.kills,
      headshots: this.headshots,
      combo: this.combo,
      intermissionSec: Math.ceil(this.intermissionTimer),
      tankBoss: tank ? { name: tank.spec.label, hp: tank.hp, maxHp: tank.maxHp } : null,
    };
  }

  clearAll() {
    for (const z of this.zombies) this.scene.remove(z.mesh);
    this.zombies = [];
    this.zombieMap.clear();
    this.spawnQueue = [];
    for (const b of this.boulders) this.scene.remove(b.mesh);
    this.boulders = [];
    for (const p of this.pickups) this.scene.remove(p.mesh);
    this.pickups = [];
  }
}
