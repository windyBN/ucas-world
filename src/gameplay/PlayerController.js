import * as THREE from 'three';
import { animateAvatar } from '../avatar/AvatarAnimator.js';
import { getVehicleSpec } from '../vehicles/VehicleCatalog.js';
import { buildVehicleMesh } from '../vehicles/VehicleBuilder.js';
import { VehicleAudio } from '../vehicles/VehicleAudio.js';

/**
 * Full-featured Open-World Player, Vehicle & Camera Controller:
 * - WASD movement / vehicle driving, Shift sprint / nitro boost, Space jump / handbrake
 * - 8 Drivable Vehicles: Bicycle, E-Scooter, Superbike, EV Sedan, Porsche 911, Ferrari V12, Lamborghini, Rolls-Royce Phantom!
 * - B key: Quick mount/dismount last selected vehicle; T key: Open Vehicle Garage; H key: Horn!
 * - V key: Toggle 3rd-Person / 1st-Person perspective
 * - F key: Toggle Free-Fly Drone Photography Mode
 */
export class PlayerController {
  constructor(camera, domElement, physics, scene = null) {
    this.camera = camera;
    this.domElement = domElement;
    this.physics = physics;
    this.scene = scene;

    this.avatar = null;
    this.position = new THREE.Vector3(-24, 0, 75);
    this.velocityY = 0;
    this.grounded = true;
    this.facingYaw = -Math.PI / 2;

    this.camYaw = -Math.PI / 2;
    this.camPitch = 0.24;
    this.camDist = 6.5;
    this.firstPerson = false;

    this.onBike = false; // True whenever riding/driving ANY vehicle (backwards compatible)
    this.activeVehicleId = null;
    this.preferredVehicleId = 'bike';
    this.vehicleSpec = null;
    this.vehicleMesh = null;
    this.vehicleSpeed = 0;
    this.vehicleSteer = 0;
    this.vehicleLean = 0;
    this.vehicleAudio = new VehicleAudio();

    this.droneMode = false;
    this.dronePos = new THREE.Vector3(-24, 24, 95);

    this.activeEmote = null;
    this.emoteTimer = 0;
    this.currentAnim = 'idle';

    this.keys = {};
    this.dragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.inputEnabled = false;

    this._bindEvents();
  }

  setAvatar(avatarMesh) {
    this.avatar = avatarMesh;
    this.avatar.position.copy(this.position);
    this.avatar.rotation.y = this.facingYaw;
    this._syncAvatarToVehicle();
  }

  _syncAvatarToVehicle() {
    if (!this.avatar) return;
    if (this.activeVehicleId && this.vehicleSpec) {
      const [sx, sy, sz] = this.vehicleSpec.seatPos;
      const cosY = Math.cos(this.facingYaw);
      const sinY = Math.sin(this.facingYaw);
      this.avatar.scale.setScalar(this.vehicleSpec.seatScale || 1.0);
      this.avatar.position.set(
        this.position.x + sx * cosY + sz * sinY,
        this.position.y + sy,
        this.position.z - sx * sinY + sz * cosY
      );
      this.avatar.rotation.y = this.facingYaw;
    } else {
      this.avatar.scale.setScalar(1.0);
      this.avatar.position.copy(this.position);
      this.avatar.rotation.y = this.facingYaw;
    }
  }

  mountVehicle(vehicleId) {
    const spec = getVehicleSpec(vehicleId);
    if (this.vehicleMesh && this.scene) {
      this.scene.remove(this.vehicleMesh);
    }
    this.activeVehicleId = spec.id;
    this.preferredVehicleId = spec.id;
    this.vehicleSpec = spec;
    this.onBike = true;
    this.vehicleSpeed = 0;
    this.vehicleSteer = 0;
    this.vehicleLean = 0;
    this.activeEmote = null;
    if (this.droneMode) this.droneMode = false;

    this.vehicleMesh = buildVehicleMesh(spec.id);
    this.vehicleMesh.position.copy(this.position);
    this.vehicleMesh.rotation.y = this.facingYaw;
    if (this.scene) this.scene.add(this.vehicleMesh);

    this.camDist = Math.max(this.camDist, spec.camDist);
    this.camPitch = 0.24;
    if (this.avatar) this.avatar.visible = !this.firstPerson;
    this._syncAvatarToVehicle();
    this.vehicleAudio.playHorn(spec.hornType);
    return spec;
  }

  dismountVehicle() {
    if (this.vehicleMesh && this.scene) {
      this.scene.remove(this.vehicleMesh);
    }
    this.vehicleMesh = null;
    this.activeVehicleId = null;
    this.vehicleSpec = null;
    this.onBike = false;
    this.vehicleSpeed = 0;
    this.vehicleSteer = 0;
    this.vehicleLean = 0;
    this.camDist = Math.min(this.camDist, 7.0);
    if (this.avatar) {
      this.avatar.scale.setScalar(1.0);
      this.avatar.visible = !this.firstPerson;
      this.avatar.position.copy(this.position);
    }
  }

  honkHorn() {
    if (this.vehicleSpec) {
      this.vehicleAudio.playHorn(this.vehicleSpec.hornType);
      return true;
    }
    return false;
  }

  teleport(pos, lookAtPos = null) {
    const gy = this.physics.getGroundHeight(pos[0], pos[2], pos[1] + 2);
    this.position.set(pos[0], Math.max(pos[1], gy), pos[2]);
    this.velocityY = 0;
    this.vehicleSpeed = 0;
    this.grounded = true;
    this.activeEmote = null;

    // Always restore clear 3rd-person view so the player clearly sees their character & vehicle!
    this.droneMode = false;
    this.firstPerson = false;
    const minDist = this.vehicleSpec ? this.vehicleSpec.camDist : 6.4;
    this.camDist = Math.max(minDist, Math.min(this.camDist, Math.max(9.5, minDist + 1.5)));

    if (lookAtPos) {
      const dx = lookAtPos[0] - pos[0];
      const dz = lookAtPos[2] - pos[2];
      const yaw = Math.atan2(dx, dz);
      this.facingYaw = yaw;
      this.camYaw = yaw;
      this.camPitch = 0.22;
    }

    if (this.vehicleMesh) {
      this.vehicleMesh.position.copy(this.position);
      this.vehicleMesh.rotation.y = this.facingYaw;
    }
    if (this.avatar) {
      this.avatar.visible = true;
      this._syncAvatarToVehicle();
    }

    // Snap camera immediately behind player/vehicle
    const pivot = new THREE.Vector3(this.position.x, this.position.y + 1.55, this.position.z);
    this.camera.position.set(
      pivot.x - Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist,
      pivot.y + Math.sin(this.camPitch) * this.camDist,
      pivot.z - Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist
    );
    this.camera.lookAt(pivot);
  }

  toggleBike() {
    if (this.activeVehicleId) {
      this.dismountVehicle();
      return null;
    }
    return this.mountVehicle(this.preferredVehicleId || 'bike');
  }

  toggleFirstPerson() {
    // If currently in drone mode, return cleanly to 3rd-person behind the player!
    if (this.droneMode) {
      this.droneMode = false;
      this.firstPerson = false;
      this.camDist = Math.max(this.camDist, 6.4);
      if (this.avatar) this.avatar.visible = true;
      return false;
    }
    this.firstPerson = !this.firstPerson;
    if (!this.firstPerson) {
      this.camDist = Math.max(this.camDist, 6.4);
      if (this.avatar) this.avatar.visible = true;
    }
    return this.firstPerson;
  }

  toggleDrone() {
    this.droneMode = !this.droneMode;
    if (this.droneMode) {
      this.firstPerson = false;
      if (this.avatar) this.avatar.visible = true;
      this.dronePos.copy(this.camera.position);
      if (this.dronePos.y < 14) this.dronePos.y = 18;
    } else {
      if (this.avatar) this.avatar.visible = true;
      this.camDist = Math.max(this.camDist, 6.4);
    }
    return this.droneMode;
  }

  triggerEmote(emote) {
    if (this.activeVehicleId) this.dismountVehicle();
    this.activeEmote = emote;
    this.emoteTimer = emote === 'sit' ? 999 : 3.2;
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (!this.inputEnabled) return;
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener('blur', () => {
      this.keys = {};
      this.dragging = false;
    });

    this.domElement.addEventListener('pointerdown', (e) => {
      if (!this.inputEnabled) return;
      this.dragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging || !this.inputEnabled) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      this.camYaw -= dx * 0.0055;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, -0.55, 1.25);
    });
    window.addEventListener('pointerup', () => {
      this.dragging = false;
    });

    this.domElement.addEventListener('wheel', (e) => {
      if (!this.inputEnabled || this.droneMode) return;
      // Keep zoom cleanly in 3rd-person so zooming in never accidentally hides the player!
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.005, 3.2, 20.0);
    }, { passive: true });
  }

  update(dt, elapsed) {
    if (!this.avatar) return;

    const fwd = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
    const right = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
    const sprint = Boolean(this.keys.ShiftLeft || this.keys.ShiftRight);

    // Camera basis vectors in XZ plane
    const forwardVec = new THREE.Vector3(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
    const rightVec = new THREE.Vector3(-Math.cos(this.camYaw), 0, Math.sin(this.camYaw));

    // ---- DRONE / FREE-FLY PHOTO MODE ----
    if (this.droneMode) {
      const flySpeed = sprint ? 68 : 30;
      const move = new THREE.Vector3();
      move.addScaledVector(forwardVec, fwd);
      move.addScaledVector(rightVec, right);
      if (this.keys.Space || this.keys.KeyQ) move.y += 1;
      if (this.keys.ControlLeft || this.keys.KeyC) move.y -= 1;
      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(flySpeed * dt);
        this.dronePos.add(move);
      }
      this.dronePos.x = THREE.MathUtils.clamp(this.dronePos.x, -820, 820);
      this.dronePos.z = THREE.MathUtils.clamp(this.dronePos.z, -820, 820);
      const minY = this.physics.getGroundHeight(this.dronePos.x, this.dronePos.z, this.dronePos.y) + 2.0;
      this.dronePos.y = THREE.MathUtils.clamp(this.dronePos.y, minY, 320);

      this.camera.position.copy(this.dronePos);
      const lookDir = new THREE.Vector3(
        Math.sin(this.camYaw) * Math.cos(this.camPitch),
        -Math.sin(this.camPitch),
        Math.cos(this.camYaw) * Math.cos(this.camPitch)
      );
      this.camera.lookAt(this.dronePos.clone().add(lookDir.multiplyScalar(20)));
      this.avatar.visible = true;
      animateAvatar(this.avatar, 'idle', dt, elapsed);
      return;
    }

    // ---- VEHICLE DRIVING OR ON-FOOT CHARACTER MOVEMENT ----
    let isMoving = false;
    if (this.activeVehicleId && this.vehicleSpec) {
      const spec = this.vehicleSpec;
      const topSpeed = sprint ? spec.boostSpeed : spec.maxSpeed;
      const steerInput = (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) - (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0);
      const handbrake = Boolean(this.keys.Space && spec.id !== 'bike');

      // Acceleration / Braking / Natural Drag
      if (handbrake) {
        this.vehicleSpeed = THREE.MathUtils.lerp(this.vehicleSpeed, 0, Math.min(1, dt * 6.5));
      } else if (fwd > 0) {
        this.vehicleSpeed = Math.min(topSpeed, this.vehicleSpeed + spec.accel * (sprint ? 1.45 : 1.0) * dt);
      } else if (fwd < 0) {
        const revLimit = -Math.min(14, spec.maxSpeed * 0.35);
        this.vehicleSpeed = Math.max(revLimit, this.vehicleSpeed - spec.accel * 1.4 * dt);
      } else {
        // Gentle coasting deceleration
        const drag = Math.abs(this.vehicleSpeed) < 0.8 ? 10 : 2.8;
        this.vehicleSpeed = THREE.MathUtils.lerp(this.vehicleSpeed, 0, Math.min(1, dt * drag));
        if (Math.abs(this.vehicleSpeed) < 0.12) this.vehicleSpeed = 0;
      }

      // Responsive steering (works cleanly both at speed and slow turns!)
      this.vehicleSteer = THREE.MathUtils.lerp(this.vehicleSteer, steerInput, Math.min(1, dt * 9));
      const speedFactor = Math.min(1, Math.abs(this.vehicleSpeed) / 4.5);
      const steerSign = this.vehicleSpeed >= -0.2 ? 1 : -1;
      if (Math.abs(this.vehicleSpeed) > 0.25) {
        this.facingYaw += this.vehicleSteer * spec.turnRate * (0.45 + 0.55 * speedFactor) * steerSign * dt;
      } else if (Math.abs(steerInput) > 0 && spec.id === 'bike') {
        this.facingYaw += steerInput * 1.5 * dt;
      }

      // Advance vehicle position with collision resolution
      if (Math.abs(this.vehicleSpeed) > 0.05) {
        isMoving = true;
        const nextX = this.position.x + Math.sin(this.facingYaw) * this.vehicleSpeed * dt;
        const nextZ = this.position.z + Math.cos(this.facingYaw) * this.vehicleSpeed * dt;
        const resolved = this.physics.resolveHorizontal(nextX, nextZ, this.position.y, spec.radius);
        // Gentle speed damp if bumping a wall
        if (Math.hypot(resolved.x - nextX, resolved.z - nextZ) > 0.05) {
          this.vehicleSpeed *= 0.45;
        }
        this.position.x = resolved.x;
        this.position.z = resolved.z;
      }

      // Smooth chase camera alignment behind vehicle when player isn't dragging mouse!
      if (!this.dragging && Math.abs(this.vehicleSpeed) > 1.2) {
        const targetCamYaw = this.vehicleSpeed >= 0 ? this.facingYaw : this.facingYaw + Math.PI;
        let diff = targetCamYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * Math.min(1, dt * 3.8);
      }

      // Update 3D Vehicle Mesh (wheels spinning, front wheels steering, leaning in turns, nitro flames & brake lights!)
      if (this.vehicleMesh) {
        this.vehicleMesh.position.copy(this.position);
        this.vehicleMesh.rotation.y = this.facingYaw;
        const vu = this.vehicleMesh.userData;
        const targetLean = -this.vehicleSteer * spec.leanAmount * speedFactor;
        this.vehicleLean = THREE.MathUtils.lerp(this.vehicleLean, targetLean, Math.min(1, dt * 8));
        if (vu.leanGroup) vu.leanGroup.rotation.z = this.vehicleLean;

        const wheelSpinDt = this.vehicleSpeed * dt * 2.8;
        for (const w of vu.spinWheels) w.rotation.x += wheelSpinDt;
        for (const sp of vu.steerPivots) sp.rotation.y = this.vehicleSteer * 0.42;

        const boosting = Boolean(sprint && fwd > 0 && this.vehicleSpeed > spec.maxSpeed * 0.65 && spec.hasExhaustFlame);
        for (const fl of vu.flames) {
          fl.visible = boosting;
          if (boosting) fl.scale.set(1, 0.75 + Math.sin(elapsed * 42) * 0.35, 1);
        }
        const braking = fwd < 0 || handbrake;
        for (const bm of vu.brakeMats) {
          bm.emissiveIntensity = braking ? 3.8 : 1.4;
        }
      }
    } else {
      const moveDir = new THREE.Vector3();
      moveDir.addScaledVector(forwardVec, fwd);
      moveDir.addScaledVector(rightVec, right);
      isMoving = moveDir.lengthSq() > 0.001;

      if (isMoving) {
        this.activeEmote = null;
        moveDir.normalize();
        const baseSpeed = sprint ? 12.0 : 6.0;
        const nextX = this.position.x + moveDir.x * baseSpeed * dt;
        const nextZ = this.position.z + moveDir.z * baseSpeed * dt;
        const resolved = this.physics.resolveHorizontal(nextX, nextZ, this.position.y);
        this.position.x = resolved.x;
        this.position.z = resolved.z;

        const targetYaw = Math.atan2(moveDir.x, moveDir.z);
        let diff = targetYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * Math.min(1, dt * 12);
      }
    }

    // Jump & Gravity (Space jumps on foot or on bicycle)
    if (this.keys.Space && this.grounded && (!this.activeVehicleId || this.activeVehicleId === 'bike')) {
      this.velocityY = this.activeVehicleId ? 6.6 : 7.8;
      this.grounded = false;
      this.activeEmote = null;
    }

    this.velocityY -= 21.5 * dt;
    this.position.y += this.velocityY * dt;

    const groundY = this.physics.getGroundHeight(this.position.x, this.position.z, this.position.y);
    if (this.position.y <= groundY) {
      this.position.y = groundY;
      this.velocityY = 0;
      this.grounded = true;
    } else if (this.position.y > groundY + 0.15) {
      this.grounded = false;
    }

    // Animation state selection
    if (this.activeEmote) {
      this.emoteTimer -= dt;
      if (this.emoteTimer <= 0) this.activeEmote = null;
      this.currentAnim = this.activeEmote || 'idle';
    } else if (this.activeVehicleId && this.vehicleSpec) {
      if (this.vehicleSpec.riderPose === 'bike') {
        this.currentAnim = Math.abs(this.vehicleSpeed) > 0.4 ? 'bike' : 'bike_idle';
      } else {
        this.currentAnim = this.vehicleSpec.riderPose;
      }
    } else if (!this.grounded && this.velocityY > -4) {
      this.currentAnim = 'jump';
    } else if (isMoving) {
      this.currentAnim = sprint ? 'run' : 'walk';
    } else {
      this.currentAnim = 'idle';
    }

    if (this.vehicleMesh) this.vehicleMesh.position.y = this.position.y;
    this._syncAvatarToVehicle();
    animateAvatar(this.avatar, this.currentAnim, dt, elapsed);

    // ---- CAMERA FOLLOW (Smooth 3rd-Person or 1st-Person) ----
    if (this.firstPerson) {
      this.avatar.visible = false;
      const eyeY = this.position.y + (this.activeVehicleId && this.vehicleSpec.riderPose === 'drive' ? 1.28 : 1.62);
      this.camera.position.set(this.position.x, eyeY, this.position.z);
      const lookTarget = new THREE.Vector3(
        this.position.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * 15,
        eyeY - Math.sin(this.camPitch) * 15,
        this.position.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * 15
      );
      this.camera.lookAt(lookTarget);
    } else {
      this.avatar.visible = true;
      const pivotH = this.activeVehicleId && this.vehicleSpec.riderPose === 'drive' ? 1.35 : 1.55;
      const pivot = new THREE.Vector3(this.position.x, this.position.y + pivotH, this.position.z);
      const minDist = this.vehicleSpec ? this.vehicleSpec.camDist : this.camDist;
      const dist = Math.max(this.camDist, minDist);
      const offsetX = -Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist;
      const offsetY = Math.sin(this.camPitch) * dist;
      const offsetZ = -Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist;

      const desired = new THREE.Vector3(pivot.x + offsetX, pivot.y + offsetY, pivot.z + offsetZ);
      const camGround = this.physics.getGroundHeight(desired.x, desired.z, desired.y) + 0.65;
      if (desired.y < camGround) desired.y = camGround;
      // Inside Guoke Underpass covered culvert (X=33..77, Z=224..244), keep 3rd-person camera cleanly below ceiling
      if (this.position.y < -1.1 && Math.abs(this.position.x - 55.2) < 28 && Math.abs(this.position.z - 234) < 11) {
        desired.y = Math.min(desired.y, -0.95);
      }

      this.camera.position.lerp(desired, Math.min(1, dt * 14));
      this.camera.lookAt(pivot);
    }
  }
}
