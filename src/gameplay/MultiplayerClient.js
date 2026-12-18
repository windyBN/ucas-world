import * as THREE from 'three';
import { buildAvatar, createSpeechBubble, updateAvatarHpBar } from '../avatar/AvatarBuilder.js';
import { animateAvatar } from '../avatar/AvatarAnimator.js';
import { applyEquipmentToAvatar, animateAvatarEquipment } from '../items/EquipmentRenderer.js';
import { applyGunToAvatar } from '../upside_down/GunRenderer.js';
import { buildVehicleMesh } from '../vehicles/VehicleBuilder.js';
import { getVehicleSpec } from '../vehicles/VehicleCatalog.js';

function isLocalOrLanHost(hostname) {
  if (!hostname) return true;
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return true;
  if (/^10\./.test(hostname) || /^192\.168\./.test(hostname) || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)) {
    return true;
  }
  return false;
}

export class MultiplayerClient {
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.ws = null;
    this.connected = false;
    this.transport = 'none'; // 'ws' | 'cloud' | 'none'
    this.myId = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    this.latencyMs = null;
    this.remotes = new Map();
    this.lastSendTime = 0;

    this.localProfile = null;
    this.localPos = [-14, 0, 59];
    this.localRotY = 0;
    this.localAnim = 'idle';
    this.localVehicleId = null;
    this.localSpeed = 0;
    this.localSteer = 0;
    this.localHp = 100;
    this.localMaxHp = 100;
    this.localEquipment = {};
    this.localRealm = 'surface';
    this.localGunId = null;
    this.localRidingDriverId = null;
    this.localSeatIndex = 0;

    this.reconnectTimer = null;
    this.pingTimer = null;
    this.cloudTimer = null;
    this.cloudInFlight = false;
    this.lastChatSeq = 0;
    this.lastHitSeq = 0;
    this.seenHitIds = new Set();
    this.cloudBootstrapped = false;
    this.everConnectedWs = false;
    this.staticCloudMode = false;

    this._bindUnload();
  }

  _bindUnload() {
    window.addEventListener('pagehide', () => {
      if (this.transport === 'cloud' && this.myId && navigator.sendBeacon) {
        try {
          const blob = new Blob([JSON.stringify({ action: 'leave', id: this.myId })], { type: 'application/json' });
          navigator.sendBeacon('/api/world', blob);
        } catch {
          // ignore
        }
      }
    });
  }

  connect(profile, initialPos, vehicleId = null) {
    this.localProfile = profile;
    this.localPos = initialPos || this.localPos;
    this.localVehicleId = vehicleId;

    // If already running Cloud Realtime Sync, immediately push updated profile!
    if (this.transport === 'cloud') {
      this._cloudSyncNow({ profile });
      return;
    }

    // If already running WebSocket, immediately push updated profile!
    if (this.ws && this.ws.readyState === 1) {
      this._send({
        type: 'profile',
        profile,
        pos: this.localPos,
        rotY: this.localRotY,
        vehicleId: this.localVehicleId,
      });
      return;
    }
    if (this.ws && this.ws.readyState === 0) return;

    // On public cloud domains (e.g., ucas-world.vercel.app), connect directly to Vercel /api/world Realtime Sync!
    if (!isLocalOrLanHost(location.hostname)) {
      this._startCloudSync();
      return;
    }

    // On localhost / Campus LAN, connect via low-latency WebSocket (/ws) with automatic fallback to /api/world!
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${location.host}/ws`;

    try {
      this.ws = new WebSocket(url);
    } catch {
      this._startCloudSync();
      return;
    }

    this.ws.addEventListener('open', () => {
      this.connected = true;
      this.transport = 'ws';
      this.everConnectedWs = true;
      this.staticCloudMode = false;
      clearTimeout(this.reconnectTimer);
      this._send({
        type: 'join',
        profile: this.localProfile,
        pos: this.localPos,
        rotY: this.localRotY,
        vehicleId: this.localVehicleId,
      });
      this._startPingLoop();
      this._emitStateChange();
    });

    this.ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }

      if (msg.type === 'pong' && typeof msg.ts === 'number') {
        this.latencyMs = Math.max(1, Math.round(performance.now() - msg.ts));
        this._emitStateChange();
        return;
      }

      if (msg.type === 'welcome') {
        this.myId = msg.id;
        for (const p of msg.players || []) {
          this._upsertRemote(p);
        }
        this._emitStateChange();
      } else if (msg.type === 'player_join') {
        this._upsertRemote(msg);
        this.callbacks.onSystemMessage?.(`🌐 ${msg.profile?.name || '一位果壳同学'} 进入了雁栖湖校区！`);
        this._emitStateChange();
      } else if (msg.type === 'player_profile') {
        this._upsertRemote(msg);
        this._emitStateChange();
      } else if (msg.type === 'player_move') {
        const r = this.remotes.get(msg.id);
        if (r && Array.isArray(msg.pos)) {
          r.targetPos.set(msg.pos[0], msg.pos[1], msg.pos[2]);
          r.targetYaw = msg.rotY || 0;
          r.anim = msg.anim || 'idle';
          r.speed = Number(msg.speed || 0);
          r.steer = Number(msg.steer || 0);
          if (typeof msg.hp === 'number') {
            r.hp = msg.hp;
            if (typeof msg.maxHp === 'number') r.maxHp = msg.maxHp;
            updateAvatarHpBar(r.avatar, r.hp, r.maxHp || 100);
          }
          if (msg.equipment && typeof msg.equipment === 'object') {
            r.equipment = msg.equipment;
            if (r.realm !== 'upside_down') applyEquipmentToAvatar(r.avatar, r.equipment);
          }
          r.realm = msg.realm === 'upside_down' ? 'upside_down' : 'surface';
          r.gunId = msg.gunId || null;
          if (r.realm === 'upside_down' && r.gunId) {
            applyGunToAvatar(r.avatar, r.gunId);
          } else {
            applyGunToAvatar(r.avatar, null);
            applyEquipmentToAvatar(r.avatar, r.equipment || {});
          }
          r.ridingDriverId = msg.ridingDriverId || null;
          r.seatIndex = Number(msg.seatIndex || 0);
          const nextVeh = msg.vehicleId || (msg.bike ? 'bike' : null);
          if (r.vehicleId !== nextVeh) {
            this._setRemoteVehicle(r, nextVeh);
            this._emitStateChange();
          }
        }
      } else if (msg.type === 'player_leave') {
        const r = this.remotes.get(msg.id);
        if (r) {
          this.scene.remove(r.avatar);
          if (r.vehicleMesh) this.scene.remove(r.vehicleMesh);
          this.remotes.delete(msg.id);
          this.callbacks.onSystemMessage?.(`${msg.name || r.profile?.name || '一位同学'} 离开了校园`);
          this._emitStateChange();
        }
      } else if (msg.type === 'chat') {
        this.callbacks.onChatMessage?.(msg);
        if (msg.id !== this.myId) {
          const r = this.remotes.get(msg.id);
          if (r) this.showBubbleOnAvatar(r.avatar, msg.text);
        }
      } else if (msg.type === 'emote') {
        const r = this.remotes.get(msg.id);
        if (r) r.anim = msg.emote;
      } else if (msg.type === 'horn') {
        const r = this.remotes.get(msg.id);
        if (r) this.showBubbleOnAvatar(r.avatar, '🔊 嘀嘀！让一让~');
      } else if (msg.type === 'hit') {
        this._handleIncomingHit(msg);
      }
    });

    this.ws.addEventListener('close', () => {
      this.connected = false;
      this.latencyMs = null;
      clearInterval(this.pingTimer);
      for (const r of this.remotes.values()) {
        this.scene.remove(r.avatar);
        if (r.vehicleMesh) this.scene.remove(r.vehicleMesh);
      }
      this.remotes.clear();
      if (!this.everConnectedWs) {
        // Fallback smoothly to Cloud Realtime Sync if local /ws isn't running
        this._startCloudSync();
        return;
      }
      this._emitStateChange();
      this._scheduleReconnect();
    });
  }

  // =========================================================================
  // VERCEL CLOUD SHARED-WORLD REALTIME SYNC (/api/world)
  // =========================================================================
  _startCloudSync() {
    this.transport = 'cloud';
    clearInterval(this.cloudTimer);
    this._cloudSyncNow({ profile: this.localProfile });
    this.cloudTimer = setInterval(() => {
      this._cloudSyncNow();
    }, 450);
  }

  async _cloudSyncNow(extra = {}) {
    if (!this.localProfile) return;
    const isUrgent = Boolean(extra.chatText || extra.emote || extra.horn || extra.profile);
    if (this.cloudInFlight && !isUrgent) return;
    this.cloudInFlight = true;

    const t0 = performance.now();
    try {
      const res = await fetch('/api/world', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          action: 'sync',
          id: this.myId,
          profile: this.localProfile,
          pos: [
            Number(this.localPos[0].toFixed(2)),
            Number(this.localPos[1].toFixed(2)),
            Number(this.localPos[2].toFixed(2)),
          ],
          rotY: Number(this.localRotY.toFixed(3)),
          anim: this.localAnim,
          vehicleId: this.localVehicleId,
          speed: Number(this.localSpeed.toFixed(2)),
          steer: Number(this.localSteer.toFixed(2)),
          hp: Math.round(this.localHp),
          maxHp: Math.round(this.localMaxHp || 100),
          equipment: this.localEquipment || {},
          realm: this.localRealm || 'surface',
          gunId: this.localGunId || null,
          ridingDriverId: this.localRidingDriverId,
          seatIndex: this.localSeatIndex,
          sinceChatSeq: this.lastChatSeq,
          sinceHitSeq: this.lastHitSeq,
          ...extra,
        }),
      });

      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'sync_err');

      this.connected = true;
      this.staticCloudMode = false;
      this.latencyMs = Math.max(1, Math.round(performance.now() - t0));

      // Reconcile active remote players
      const seenIds = new Set();
      let rosterChanged = false;

      for (const p of data.players || []) {
        if (!p?.id || p.id === this.myId) continue;
        seenIds.add(p.id);
        const existing = this.remotes.get(p.id);

        if (!existing) {
          this._upsertRemote(p);
          if (this.cloudBootstrapped) {
            this.callbacks.onSystemMessage?.(`🌐 ${p.profile?.name || '一位果壳同学'} 进入了雁栖湖校区！`);
          }
          rosterChanged = true;
        } else {
          // Rebuild avatar only if profile changed
          const sig = JSON.stringify(p.profile || {});
          if (existing.profileSig !== sig) {
            this._upsertRemote(p);
            rosterChanged = true;
          } else {
            if (Array.isArray(p.pos)) {
              existing.targetPos.set(p.pos[0], p.pos[1], p.pos[2]);
            }
            existing.targetYaw = p.rotY || 0;
            existing.anim = p.anim || 'idle';
            existing.speed = Number(p.speed || 0);
            existing.steer = Number(p.steer || 0);
            if (typeof p.hp === 'number') {
              existing.hp = p.hp;
              if (typeof p.maxHp === 'number') existing.maxHp = p.maxHp;
              updateAvatarHpBar(existing.avatar, existing.hp, existing.maxHp || 100);
            }
            if (p.equipment && typeof p.equipment === 'object') {
              existing.equipment = p.equipment;
              if (existing.realm !== 'upside_down') applyEquipmentToAvatar(existing.avatar, existing.equipment);
            }
            existing.realm = p.realm === 'upside_down' ? 'upside_down' : 'surface';
            existing.gunId = p.gunId || null;
            if (existing.realm === 'upside_down' && existing.gunId) {
              applyGunToAvatar(existing.avatar, existing.gunId);
            } else {
              applyGunToAvatar(existing.avatar, null);
              applyEquipmentToAvatar(existing.avatar, existing.equipment || {});
            }
            existing.ridingDriverId = p.ridingDriverId || null;
            existing.seatIndex = Number(p.seatIndex || 0);
            const nextVeh = p.vehicleId || null;
            if (existing.vehicleId !== nextVeh) {
              this._setRemoteVehicle(existing, nextVeh);
              rosterChanged = true;
            }
            if (p.hornTs && p.hornTs > (existing.lastHornTs || 0)) {
              existing.lastHornTs = p.hornTs;
              this.showBubbleOnAvatar(existing.avatar, '🔊 嘀嘀！让一让~');
            }
          }
        }
      }

      // Remove players who left or timed out
      for (const [rid, r] of this.remotes.entries()) {
        if (!seenIds.has(rid)) {
          this.scene.remove(r.avatar);
          if (r.vehicleMesh) this.scene.remove(r.vehicleMesh);
          this.remotes.delete(rid);
          this.callbacks.onSystemMessage?.(`${r.profile?.name || '一位同学'} 离开了校园`);
          rosterChanged = true;
        }
      }

      // Process newly arrived world chat messages!
      if (Array.isArray(data.messages) && data.messages.length > 0) {
        for (const m of data.messages) {
          if (m.seq <= this.lastChatSeq) continue;
          this.lastChatSeq = m.seq;
          // On initial bootstrap only show recent chat if not already echoed locally
          if (this.cloudBootstrapped || m.id !== this.myId) {
            this.callbacks.onChatMessage?.(m);
            if (m.id !== this.myId) {
              const r = this.remotes.get(m.id);
              if (r) this.showBubbleOnAvatar(r.avatar, m.text);
            }
          }
        }
      } else if (typeof data.chatSeq === 'number' && !this.cloudBootstrapped) {
        this.lastChatSeq = data.chatSeq;
      }

      // Process newly arrived PvP / vehicle collision hit events!
      if (Array.isArray(data.hits) && data.hits.length > 0) {
        for (const h of data.hits) {
          if (h.seq <= this.lastHitSeq) continue;
          this.lastHitSeq = h.seq;
          if (this.cloudBootstrapped) this._handleIncomingHit(h);
        }
      } else if (typeof data.hitSeq === 'number' && !this.cloudBootstrapped) {
        this.lastHitSeq = data.hitSeq;
      }

      this.cloudBootstrapped = true;
      this.callbacks.onOnlineCount?.(this.remotes.size + 1);
      if (rosterChanged) this.callbacks.onRosterChange?.();
    } catch {
      this.connected = false;
      this.staticCloudMode = true;
      this._emitStateChange();
    } finally {
      this.cloudInFlight = false;
    }
  }

  _startPingLoop() {
    clearInterval(this.pingTimer);
    this._send({ type: 'ping', ts: performance.now() });
    this.pingTimer = setInterval(() => {
      if (this.connected && this.transport === 'ws') this._send({ type: 'ping', ts: performance.now() });
    }, 5000);
  }

  _scheduleReconnect() {
    clearTimeout(this.reconnectTimer);
    if (!this.localProfile) return;
    this.reconnectTimer = setTimeout(() => {
      this.connect(this.localProfile, this.localPos, this.localVehicleId);
    }, 3000);
  }

  _emitStateChange() {
    this.callbacks.onOnlineCount?.(this.remotes.size + 1);
    this.callbacks.onRosterChange?.();
  }

  _setRemoteVehicle(remote, vehicleId) {
    if (remote.vehicleMesh) {
      this.scene.remove(remote.vehicleMesh);
      remote.vehicleMesh = null;
    }
    remote.vehicleId = vehicleId || null;
    if (remote.vehicleId) {
      const vm = buildVehicleMesh(remote.vehicleId);
      vm.position.copy(remote.currentPos);
      vm.rotation.y = remote.currentYaw;
      this.scene.add(vm);
      remote.vehicleMesh = vm;
    } else {
      remote.avatar.scale.setScalar(1.0);
    }
  }

  _upsertRemote(data) {
    if (!data.id || data.id === this.myId) return;
    const existing = this.remotes.get(data.id);
    if (existing) {
      this.scene.remove(existing.avatar);
      if (existing.vehicleMesh) this.scene.remove(existing.vehicleMesh);
    }
    const avatar = buildAvatar(data.profile || {}, { showNameplate: true });
    const pos = data.pos || [-14, 0, 59];
    const vpos = new THREE.Vector3(pos[0], pos[1], pos[2]);
    avatar.position.copy(vpos);
    avatar.rotation.y = data.rotY || 0;
    this.scene.add(avatar);

    const entry = {
      id: data.id,
      avatar,
      vehicleMesh: null,
      vehicleId: null,
      currentPos: vpos.clone(),
      currentYaw: data.rotY || 0,
      targetPos: vpos.clone(),
      targetYaw: data.rotY || 0,
      anim: data.anim || 'idle',
      speed: Number(data.speed || 0),
      steer: Number(data.steer || 0),
      hp: typeof data.hp === 'number' ? data.hp : 100,
      maxHp: typeof data.maxHp === 'number' ? data.maxHp : 100,
      equipment: data.equipment && typeof data.equipment === 'object' ? data.equipment : {},
      realm: data.realm === 'upside_down' ? 'upside_down' : 'surface',
      gunId: data.gunId || null,
      ridingDriverId: data.ridingDriverId || null,
      seatIndex: Number(data.seatIndex || 0),
      profile: data.profile || {},
      profileSig: JSON.stringify(data.profile || {}),
      lastHornTs: data.hornTs || 0,
    };
    updateAvatarHpBar(avatar, entry.hp, entry.maxHp || 100);
    applyEquipmentToAvatar(avatar, entry.equipment);
    if (entry.realm === 'upside_down' && entry.gunId) {
      applyGunToAvatar(avatar, entry.gunId);
    }
    const initVeh = data.vehicleId || (data.bike ? 'bike' : null);
    if (initVeh) this._setRemoteVehicle(entry, initVeh);
    this.remotes.set(data.id, entry);
  }

  _handleIncomingHit(hit) {
    if (!hit?.hitId || this.seenHitIds.has(hit.hitId)) return;
    this.seenHitIds.add(hit.hitId);
    if (this.seenHitIds.size > 120) {
      const first = this.seenHitIds.values().next().value;
      this.seenHitIds.delete(first);
    }
    if (hit.targetId === this.myId) {
      this.callbacks.onHitReceived?.(hit);
    } else {
      const victim = this.remotes.get(hit.targetId);
      if (victim) {
        this.callbacks.onRemoteHitVisual?.(hit, victim);
      }
    }
  }

  showBubbleOnAvatar(avatar, text) {
    if (!avatar?.userData) return;
    if (avatar.userData.speechBubble) {
      avatar.remove(avatar.userData.speechBubble);
    }
    const bubble = createSpeechBubble(text);
    avatar.add(bubble);
    avatar.userData.speechBubble = bubble;
    avatar.userData.speechTimer = 5.5;
  }

  sendMove(pos, rotY, anim, bike, vehicleId = null, speed = 0, steer = 0, hp = 100, ridingDriverId = null, seatIndex = 0, maxHp = 100, equipment = null, realm = 'surface', gunId = null) {
    const prevVeh = this.localVehicleId;
    const prevRide = this.localRidingDriverId;
    const prevEqSig = JSON.stringify(this.localEquipment || {});
    const prevRealm = this.localRealm;
    const prevGun = this.localGunId;
    this.localPos = [pos.x, pos.y, pos.z];
    this.localRotY = rotY;
    this.localAnim = anim;
    this.localVehicleId = vehicleId;
    this.localSpeed = speed;
    this.localSteer = steer;
    this.localHp = hp;
    this.localMaxHp = maxHp || 100;
    this.localRealm = realm === 'upside_down' ? 'upside_down' : 'surface';
    this.localGunId = gunId || null;
    if (equipment && typeof equipment === 'object') {
      this.localEquipment = { ...equipment };
    }
    this.localRidingDriverId = ridingDriverId;
    this.localSeatIndex = seatIndex;

    const eqChanged = JSON.stringify(this.localEquipment || {}) !== prevEqSig || prevRealm !== this.localRealm || prevGun !== this.localGunId;
    if (this.transport === 'cloud') {
      if (prevVeh !== vehicleId || prevRide !== ridingDriverId || eqChanged) this._cloudSyncNow();
      return;
    }

    const now = performance.now();
    if (!this.connected || (!eqChanged && now - this.lastSendTime < 60)) return;
    this.lastSendTime = now;
    this._send({
      type: 'move',
      pos: [Number(pos.x.toFixed(2)), Number(pos.y.toFixed(2)), Number(pos.z.toFixed(2))],
      rotY: Number(rotY.toFixed(3)),
      anim,
      bike: Boolean(bike || vehicleId),
      vehicleId: vehicleId || null,
      speed: Number(speed.toFixed(2)),
      steer: Number(steer.toFixed(2)),
      hp: Math.round(hp),
      maxHp: Math.round(this.localMaxHp),
      equipment: this.localEquipment,
      realm: this.localRealm,
      gunId: this.localGunId,
      ridingDriverId: ridingDriverId || null,
      seatIndex: seatIndex || 0,
    });
  }

  sendHit(targetId, damage, knockback, kind = 'punch') {
    const hitId = `h_${this.myId}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const payload = { hitId, targetId, damage, knockback, kind };
    if (this.transport === 'cloud') {
      this._cloudSyncNow({ hitEvent: payload });
    } else if (this.connected) {
      this._send({ type: 'hit', ...payload });
    }
  }

  getNearestBoardableDriver(playerPos, maxDist = 5.8) {
    let best = null;
    let bestD = maxDist;
    for (const r of this.remotes.values()) {
      if (!r.vehicleId) continue;
      const spec = getVehicleSpec(r.vehicleId);
      if (!spec.passengerSeats?.length) continue;
      const d = r.currentPos.distanceTo(playerPos);
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    return best;
  }

  getFreeSeatIndexForDriver(driverId) {
    const driver = this.remotes.get(driverId);
    if (!driver?.vehicleId) return 0;
    const spec = getVehicleSpec(driver.vehicleId);
    const total = spec.passengerSeats?.length || 1;
    const used = new Set();
    for (const r of this.remotes.values()) {
      if (r.ridingDriverId === driverId) used.add(r.seatIndex || 0);
    }
    for (let i = 0; i < total; i++) {
      if (!used.has(i)) return i;
    }
    return 0;
  }

  sendChat(text) {
    if (this.transport === 'cloud') {
      this._cloudSyncNow({ chatText: text });
      return;
    }
    if (this.connected) {
      this._send({ type: 'chat', text });
    } else {
      this.callbacks.onChatMessage?.({
        id: 'local',
        name: this.localProfile?.name || '果壳同学',
        institute: this.localProfile?.institute || '',
        text,
      });
    }
  }

  sendEmote(emote) {
    if (this.transport === 'cloud') {
      this._cloudSyncNow({ emote });
    } else if (this.connected) {
      this._send({ type: 'emote', emote });
    }
  }

  sendHorn(hornType) {
    if (this.transport === 'cloud') {
      this._cloudSyncNow({ horn: hornType || 'car' });
    } else if (this.connected) {
      this._send({ type: 'horn', hornType });
    }
  }

  _send(obj) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  getRemotePositions() {
    const list = [];
    for (const r of this.remotes.values()) {
      list.push(r.currentPos);
    }
    return list;
  }

  getRemoteRoster() {
    const list = [];
    for (const r of this.remotes.values()) {
      list.push({
        id: r.id,
        name: r.profile?.name || '果壳同学',
        institute: r.profile?.institute || '',
        vehicleId: r.vehicleId,
        pos: [r.currentPos.x, r.currentPos.y, r.currentPos.z],
      });
    }
    return list;
  }

  getRemoteById(id) {
    return this.remotes.get(id) || null;
  }

  update(dt, elapsed, localPlayerInfo = null) {
    const posLerp = this.transport === 'cloud' ? Math.min(1, dt * 6.5) : Math.min(1, dt * 11);
    // First pass: update drivers & on-foot players
    for (const r of this.remotes.values()) {
      const sameRealm = (r.realm || 'surface') === this.localRealm;
      r.avatar.visible = sameRealm;
      if (r.vehicleMesh) r.vehicleMesh.visible = sameRealm;
      if (r.ridingDriverId) continue;
      r.currentPos.lerp(r.targetPos, posLerp);
      let diff = r.targetYaw - r.currentYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      r.currentYaw += diff * Math.min(1, dt * 9);

      if (r.vehicleMesh && r.vehicleId) {
        const spec = getVehicleSpec(r.vehicleId);
        r.vehicleMesh.position.copy(r.currentPos);
        r.vehicleMesh.rotation.y = r.currentYaw;
        const vu = r.vehicleMesh.userData;
        const wheelSpinDt = r.speed * dt * 2.8;
        for (const w of vu.spinWheels) w.rotation.x += wheelSpinDt;
        for (const sp of vu.steerPivots) sp.rotation.y = r.steer * 0.42;
        if (vu.leanGroup) {
          vu.leanGroup.rotation.z = THREE.MathUtils.lerp(
            vu.leanGroup.rotation.z,
            -r.steer * spec.leanAmount * Math.min(1, Math.abs(r.speed) / 4.5),
            Math.min(1, dt * 8)
          );
        }

        const [sx, sy, sz] = spec.seatPos;
        const cosY = Math.cos(r.currentYaw);
        const sinY = Math.sin(r.currentYaw);
        r.avatar.scale.setScalar(spec.seatScale || 1.0);
        r.avatar.position.set(
          r.currentPos.x + sx * cosY + sz * sinY,
          r.currentPos.y + sy,
          r.currentPos.z - sx * sinY + sz * cosY
        );
        r.avatar.rotation.y = r.currentYaw;
      } else {
        r.avatar.scale.setScalar(1.0);
        r.avatar.position.copy(r.currentPos);
        r.avatar.rotation.y = r.currentYaw;
      }

      animateAvatar(r.avatar, r.anim, dt, elapsed);
      animateAvatarEquipment(r.avatar, elapsed);
    }

    // Second pass: seat remote passengers smoothly inside their driver's vehicle (either OUR vehicle or another remote player's!)
    for (const r of this.remotes.values()) {
      if (!r.ridingDriverId) continue;
      let dPos = null;
      let dYaw = 0;
      let dVehId = null;

      if (localPlayerInfo && r.ridingDriverId === this.myId && localPlayerInfo.vehicleId) {
        dPos = localPlayerInfo.pos;
        dYaw = localPlayerInfo.yaw;
        dVehId = localPlayerInfo.vehicleId;
      } else {
        const drv = this.remotes.get(r.ridingDriverId);
        if (drv && drv.vehicleId) {
          dPos = drv.currentPos;
          dYaw = drv.currentYaw;
          dVehId = drv.vehicleId;
        }
      }

      if (dPos && dVehId) {
        const spec = getVehicleSpec(dVehId);
        const seats = spec.passengerSeats || [[0.36, 0.2, 0]];
        const [sx, sy, sz] = seats[(r.seatIndex || 0) % seats.length];
        const cosY = Math.cos(dYaw);
        const sinY = Math.sin(dYaw);
        r.currentPos.copy(dPos);
        r.currentYaw = dYaw;
        r.avatar.scale.setScalar(spec.seatScale || 0.9);
        r.avatar.position.set(
          dPos.x + sx * cosY + sz * sinY,
          dPos.y + sy,
          dPos.z - sx * sinY + sz * cosY
        );
        r.avatar.rotation.y = dYaw;
        animateAvatar(r.avatar, spec.riderPose === 'drive' ? 'drive' : 'sit', dt, elapsed);
        animateAvatarEquipment(r.avatar, elapsed);
      } else {
        r.currentPos.lerp(r.targetPos, posLerp);
        r.avatar.scale.setScalar(1.0);
        r.avatar.position.copy(r.currentPos);
        animateAvatar(r.avatar, r.anim, dt, elapsed);
        animateAvatarEquipment(r.avatar, elapsed);
      }
    }
  }
}
