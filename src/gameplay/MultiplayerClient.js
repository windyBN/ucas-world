import * as THREE from 'three';
import { buildAvatar, createSpeechBubble } from '../avatar/AvatarBuilder.js';
import { animateAvatar } from '../avatar/AvatarAnimator.js';
import { buildVehicleMesh } from '../vehicles/VehicleBuilder.js';
import { getVehicleSpec } from '../vehicles/VehicleCatalog.js';

export class MultiplayerClient {
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.ws = null;
    this.connected = false;
    this.myId = null;
    this.latencyMs = null;
    this.remotes = new Map(); // id -> { avatar, vehicleMesh, vehicleId, targetPos, targetYaw, anim, speed, steer, profile }
    this.lastSendTime = 0;
    this.localProfile = null;
    this.localPos = [-14, 0, 59];
    this.localVehicleId = null;
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.everConnected = false;
    this.failCount = 0;
    this.staticCloudMode = false;
  }

  connect(profile, initialPos, vehicleId = null) {
    this.localProfile = profile;
    this.localPos = initialPos;
    this.localVehicleId = vehicleId;

    if (this.ws && this.ws.readyState === 1) {
      this._send({
        type: 'profile',
        profile,
        pos: initialPos,
        rotY: 0,
        vehicleId: this.localVehicleId,
      });
      return;
    }
    if (this.ws && this.ws.readyState === 0) return;

    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${location.host}/ws`;

    try {
      this.ws = new WebSocket(url);
    } catch {
      this._scheduleReconnect();
      return;
    }

    this.ws.addEventListener('open', () => {
      this.connected = true;
      this.everConnected = true;
      this.failCount = 0;
      this.staticCloudMode = false;
      clearTimeout(this.reconnectTimer);
      this._send({
        type: 'join',
        profile: this.localProfile,
        pos: this.localPos,
        rotY: 0,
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
        this.callbacks.onSystemMessage?.(`🌐 ${msg.profile?.name || '一位果壳同学'} 通过局域网加入了雁栖湖校区！`);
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
      if (!this.everConnected) {
        this.failCount += 1;
        if (this.failCount >= 2) {
          this.staticCloudMode = true;
          this._emitStateChange();
          return; // Stop retrying infinitely on static hosts like Vercel / GitHub Pages
        }
      }
      this._emitStateChange();
      this._scheduleReconnect();
    });
  }

  _startPingLoop() {
    clearInterval(this.pingTimer);
    this._send({ type: 'ping', ts: performance.now() });
    this.pingTimer = setInterval(() => {
      if (this.connected) this._send({ type: 'ping', ts: performance.now() });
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
      profile: data.profile || {},
    };
    const initVeh = data.vehicleId || (data.bike ? 'bike' : null);
    if (initVeh) this._setRemoteVehicle(entry, initVeh);
    this.remotes.set(data.id, entry);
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

  sendMove(pos, rotY, anim, bike, vehicleId = null, speed = 0, steer = 0) {
    this.localPos = [pos.x, pos.y, pos.z];
    this.localVehicleId = vehicleId;
    const now = performance.now();
    if (!this.connected || now - this.lastSendTime < 60) return;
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
    });
  }

  sendChat(text) {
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
    if (this.connected) this._send({ type: 'emote', emote });
  }

  sendHorn(hornType) {
    if (this.connected) this._send({ type: 'horn', hornType });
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

  update(dt, elapsed) {
    for (const r of this.remotes.values()) {
      r.currentPos.lerp(r.targetPos, Math.min(1, dt * 11));
      let diff = r.targetYaw - r.currentYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      r.currentYaw += diff * Math.min(1, dt * 11);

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

        // Seat remote player's customized 3D avatar smoothly inside/on their 3D vehicle!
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
    }
  }
}
