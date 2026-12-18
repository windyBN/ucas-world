import * as THREE from 'three';

/**
 * Smooth procedural skeletal animator for all UCAS avatars (player, remote players, NPCs, studio preview)
 */
export function animateAvatar(avatar, state, dt, time) {
  const u = avatar.userData;
  if (!u || !u.hips) return;

  const { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, bike } = u;
  const lerp = (a, b, f) => THREE.MathUtils.lerp(a, b, Math.min(1, dt * f));

  // Legacy built-in bicycle stays hidden because modular VehicleBuilder renders all 8 vehicles!
  if (bike) {
    bike.visible = false;
  }

  // Update speech bubble countdown if active
  if (u.speechBubble && u.speechTimer > 0) {
    u.speechTimer -= dt;
    if (u.speechTimer <= 0) {
      avatar.remove(u.speechBubble);
      u.speechBubble.material.map?.dispose();
      u.speechBubble.material.dispose();
      u.speechBubble = null;
    }
  }

  let hipY = 0.88;
  let torsoX = 0;
  let torsoY = 0;
  let headX = 0;
  let headY = 0;

  let laX = 0, laZ = 0.08, leX = -0.12;
  let raX = 0, raZ = -0.08, reX = -0.12;
  let llX = 0, lkX = 0;
  let rlX = 0, rkX = 0;

  if (state === 'idle') {
    const breath = Math.sin(time * 2.1);
    hipY = 0.88 + breath * 0.012;
    laZ = 0.1 + breath * 0.025;
    raZ = -0.1 - breath * 0.025;
    headY = Math.sin(time * 0.7) * 0.08;
  } else if (state === 'walk') {
    const t = time * 8.2;
    const s = Math.sin(t);
    hipY = 0.88 + Math.abs(Math.cos(t)) * 0.045;
    torsoX = 0.07;
    torsoY = -s * 0.08;
    llX = s * 0.58;
    rlX = -s * 0.58;
    lkX = Math.max(0, -Math.cos(t)) * 0.65;
    rkX = Math.max(0, Math.cos(t)) * 0.65;
    laX = -s * 0.52;
    raX = s * 0.52;
    leX = -0.25 - Math.max(0, -s) * 0.25;
    reX = -0.25 - Math.max(0, s) * 0.25;
  } else if (state === 'run') {
    const t = time * 13.0;
    const s = Math.sin(t);
    hipY = 0.86 + Math.abs(Math.cos(t)) * 0.085;
    torsoX = 0.22;
    torsoY = -s * 0.14;
    llX = s * 0.95;
    rlX = -s * 0.95;
    lkX = Math.max(0, -Math.cos(t)) * 1.15;
    rkX = Math.max(0, Math.cos(t)) * 1.15;
    laX = -s * 0.95;
    raX = s * 0.95;
    leX = -1.1;
    reX = -1.1;
  } else if (state === 'jump') {
    hipY = 0.96;
    torsoX = 0.1;
    llX = -0.45;
    lkX = 0.75;
    rlX = 0.25;
    rkX = 0.4;
    laX = -0.8;
    raX = -0.8;
    laZ = 0.35;
    raZ = -0.35;
  } else if (state === 'bike' || state === 'bike_idle') {
    const pedaling = state === 'bike';
    const t = pedaling ? time * 10.5 : 0;
    hipY = 1.03;
    torsoX = 0.32;
    // Hands holding handlebars
    laX = -0.95;
    raX = -0.95;
    laZ = 0.14;
    raZ = -0.14;
    leX = -0.22;
    reX = -0.22;
    // Pedaling legs
    llX = -0.55 + Math.sin(t) * (pedaling ? 0.35 : 0);
    rlX = -0.55 - Math.sin(t) * (pedaling ? 0.35 : 0);
    lkX = 0.85 + Math.cos(t) * (pedaling ? 0.4 : 0);
    rkX = 0.85 - Math.cos(t) * (pedaling ? 0.4 : 0);
    if (pedaling && bike?.userData) {
      bike.userData.frontWheel.rotation.x += dt * 11;
      bike.userData.rearWheel.rotation.x += dt * 11;
    }
  } else if (state === 'scooter') {
    hipY = 0.72;
    torsoX = 0.08;
    laX = -0.78;
    raX = -0.78;
    laZ = 0.16;
    raZ = -0.16;
    leX = -0.22;
    reX = -0.22;
    llX = -1.25;
    rlX = -1.25;
    lkX = 1.28;
    rkX = 1.28;
  } else if (state === 'moto') {
    hipY = 0.74;
    torsoX = 0.54;
    headX = -0.28;
    laX = -1.18;
    raX = -1.18;
    laZ = 0.14;
    raZ = -0.14;
    leX = -0.32;
    reX = -0.32;
    llX = -0.78;
    rlX = -0.78;
    lkX = 1.48;
    rkX = 1.48;
  } else if (state === 'drive') {
    hipY = 0.56;
    torsoX = -0.08;
    laX = -0.95;
    raX = -0.95;
    laZ = 0.18;
    raZ = -0.18;
    leX = -0.38;
    reX = -0.38;
    llX = -1.32;
    rlX = -1.32;
    lkX = 1.15;
    rkX = 1.15;
  } else if (state === 'wave') {
    const w = Math.sin(time * 9.0);
    hipY = 0.88 + Math.sin(time * 3) * 0.015;
    raX = -2.45;
    raZ = -0.45 + w * 0.35;
    reX = -0.45 + w * 0.25;
    headY = 0.12;
  } else if (state === 'cheer') {
    const b = Math.abs(Math.sin(time * 7.5));
    hipY = 0.88 + b * 0.16;
    laX = -2.75;
    raX = -2.75;
    laZ = 0.35 + b * 0.2;
    raZ = -0.35 - b * 0.2;
    leX = -0.2;
    reX = -0.2;
    headX = -0.15;
  } else if (state === 'sit') {
    hipY = 0.54;
    torsoX = 0.08;
    llX = -1.42;
    rlX = -1.42;
    lkX = 1.45;
    rkX = 1.45;
    laX = -0.4;
    raX = -0.4;
    leX = -0.45;
    reX = -0.45;
  } else if (state === 'pet') {
    // Gentle crouch & affectionate rhythmic petting stroke toward a campus cat!
    const stroke = Math.sin(time * 9.5);
    hipY = 0.62;
    torsoX = 0.56;
    headX = 0.38;
    llX = -1.05;
    rlX = -0.82;
    lkX = 1.25;
    rkX = 1.05;
    raX = -1.12 + stroke * 0.22;
    raZ = -0.14;
    reX = -0.35 + stroke * 0.25;
    laX = -0.62;
    laZ = 0.16;
    leX = -0.55;
  } else if (state === 'attack') {
    // Crisp energetic punch combo swing with torso twist!
    const swing = Math.sin(time * 22);
    hipY = 0.85;
    torsoX = 0.18;
    torsoY = swing * 0.52;
    raX = -1.65 - Math.max(0, swing) * 0.45;
    raZ = -0.15;
    reX = -0.15 - Math.max(0, -swing) * 1.1;
    laX = -1.35 - Math.max(0, -swing) * 0.45;
    laZ = 0.15;
    leX = -0.15 - Math.max(0, swing) * 1.1;
    llX = -0.25;
    rlX = 0.25;
    lkX = 0.25;
    rkX = 0.25;
  } else if (state === 'ko') {
    // Knocked down flat on ground briefly before clinic respawn
    hipY = 0.22;
    torsoX = -1.35;
    laX = -0.4;
    raX = -0.4;
    laZ = 0.75;
    raZ = -0.75;
    llX = 0.1;
    rlX = -0.1;
  } else if (state === 'dance') {
    const t = time * 6.5;
    hipY = 0.86 + Math.abs(Math.sin(t)) * 0.09;
    torsoY = Math.sin(t * 0.5) * 0.45;
    laX = -1.4 + Math.sin(t) * 0.8;
    raX = -1.4 - Math.sin(t) * 0.8;
    laZ = 0.65;
    raZ = -0.65;
    llX = Math.sin(t) * 0.35;
    rlX = -Math.sin(t) * 0.35;
    lkX = Math.max(0, -Math.sin(t)) * 0.5;
    rkX = Math.max(0, Math.sin(t)) * 0.5;
  }

  // Tactical leveled firearm aiming stance in 里界 when holding a 3D gun!
  if (avatar.userData.activeGunId && ['idle', 'walk', 'run', 'jump'].includes(state)) {
    raX = -1.32;
    raZ = -0.06;
    reX = -0.18;
    laX = -0.95;
    laZ = 0.32;
    leX = -0.65;
  }

  hips.position.y = lerp(hips.position.y, hipY, 14);
  torso.rotation.x = lerp(torso.rotation.x, torsoX, 14);
  torso.rotation.y = lerp(torso.rotation.y, torsoY, 14);
  head.rotation.x = lerp(head.rotation.x, headX, 12);
  head.rotation.y = lerp(head.rotation.y, headY, 12);

  leftArm.shoulder.rotation.x = lerp(leftArm.shoulder.rotation.x, laX, 14);
  leftArm.shoulder.rotation.z = lerp(leftArm.shoulder.rotation.z, laZ, 14);
  leftArm.elbow.rotation.x = lerp(leftArm.elbow.rotation.x, leX, 14);

  rightArm.shoulder.rotation.x = lerp(rightArm.shoulder.rotation.x, raX, 14);
  rightArm.shoulder.rotation.z = lerp(rightArm.shoulder.rotation.z, raZ, 14);
  rightArm.elbow.rotation.x = lerp(rightArm.elbow.rotation.x, reX, 14);

  leftLeg.hip.rotation.x = lerp(leftLeg.hip.rotation.x, llX, 14);
  leftLeg.knee.rotation.x = lerp(leftLeg.knee.rotation.x, lkX, 14);

  rightLeg.hip.rotation.x = lerp(rightLeg.hip.rotation.x, rlX, 14);
  rightLeg.knee.rotation.x = lerp(rightLeg.knee.rotation.x, rkX, 14);
}
