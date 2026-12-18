import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

export class SkyAtmosphere {
  constructor(scene, renderer, materials) {
    this.scene = scene;
    this.renderer = renderer;
    this.materials = materials;
    this.timeOfDay = 10.8; // Hours 0..24
    this.realm = 'surface'; // 'surface' | 'upside_down'
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
    this.envTarget = null;
    this.lastEnvHour = -999;

    // 1. Physical Atmospheric Scattering Sky Dome
    this.sky = new Sky();
    this.sky.scale.setScalar(4500);
    scene.add(this.sky);

    this.sunVec = new THREE.Vector3();

    // 2. Main Directional Sun/Moon Light with Shadow Map that follows the player
    this.sunLight = new THREE.DirectionalLight('#fff8eb', 2.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 520;
    const d = 140;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.04;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    // 3. Hemisphere Sky-Ground Bounce Light + Subtle Fill
    this.hemiLight = new THREE.HemisphereLight('#9ec7f0', '#5b664f', 0.85);
    scene.add(this.hemiLight);

    // 4. Atmospheric Fog
    this.fog = new THREE.FogExp2('#c8dcf0', 0.00085);
    scene.fog = this.fog;

    // 5. Starry Night Sky (Yanqihu is famous for clear Huairou starry skies!)
    this.stars = this._createStarfield();
    scene.add(this.stars);

    // 6. Soft Stylized-Realistic Drifting Clouds
    this.clouds = this._createClouds();
    scene.add(this.clouds);

    // 7. Key Campus Night Point Lights (Lighthouse beacon + Library + Clock Tower + Bridge)
    this.nightLights = [];
    this._setupCampusNightLights();

    this.setTimeOfDay(this.timeOfDay, true);
  }

  _createStarfield() {
    const count = 1400;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.12 + Math.random() * 0.88);
      const r = 1600 + Math.random() * 200;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      c.setHSL(0.58 + (Math.random() - 0.5) * 0.14, 0.25, 0.78 + Math.random() * 0.22);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mat = new THREE.PointsMaterial({
      size: 4.5,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  _createClouds() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 1.0,
      metalness: 0.0,
      transparent: true,
      opacity: 0.84,
      fog: true,
    });
    this.cloudMat = mat;

    const puffGeo = new THREE.IcosahedronGeometry(1, 2);
    for (let i = 0; i < 26; i++) {
      const cloud = new THREE.Group();
      const puffs = 4 + (i % 4);
      for (let p = 0; p < puffs; p++) {
        const m = new THREE.Mesh(puffGeo, mat);
        const sx = 18 + ((i * 7 + p * 13) % 24);
        const sy = 6 + ((i + p * 5) % 7);
        const sz = 14 + ((i * 3 + p * 11) % 18);
        m.scale.set(sx, sy, sz);
        m.position.set((p - puffs / 2) * 18, ((p * 3) % 5) - 2, ((p * 7) % 12) - 6);
        cloud.add(m);
      }
      cloud.position.set(
        (Math.random() - 0.5) * 1400,
        175 + Math.random() * 85,
        (Math.random() - 0.5) * 1400
      );
      cloud.userData.speed = 1.6 + Math.random() * 2.2;
      group.add(cloud);
    }
    return group;
  }

  _setupCampusNightLights() {
    const spots = [
      { pos: [-261, 31, -238], color: '#ffbe55', dist: 110, maxInt: 3.6 },  // Memorial Lighthouse beacon
      { pos: [-175, 13, 59], color: '#ffdba0', dist: 90, maxInt: 2.2 },     // Library plaza glow
      { pos: [19, 12, -91], color: '#ffcf88', dist: 95, maxInt: 2.2 },      // UCAS Bridge glow
      { pos: [-69, 36, -21], color: '#ffdf9e', dist: 95, maxInt: 4.2 },     // 44m Clock Tower belfry & clock crown
      { pos: [-69, 25, -13], color: '#84ccff', dist: 58, maxInt: 3.2 },     // Clock Tower South backlit emblem & calligraphy glow
      { pos: [-61, 25, -21], color: '#84ccff', dist: 58, maxInt: 3.2 },     // Clock Tower East backlit emblem & calligraphy glow
      { pos: [157, 15, -75], color: '#ffd99e', dist: 95, maxInt: 2.2 },     // Sports Center court
      { pos: [-314, 7, -340], color: '#ffbe70', dist: 50, maxInt: 2.4 },    // Guoke Cafe warm glow
    ];
    for (const s of spots) {
      const light = new THREE.PointLight(s.color, 0, s.dist, 1.5);
      light.position.set(...s.pos);
      light.userData.maxInt = s.maxInt;
      this.scene.add(light);
      this.nightLights.push(light);
    }
  }

  setRealm(realm) {
    this.realm = realm === 'upside_down' ? 'upside_down' : 'surface';
    this.setTimeOfDay(this.timeOfDay, true);
  }

  setTimeOfDay(hours, forceEnv = false) {
    this.timeOfDay = hours;
    const u = this.sky.material.uniforms;

    if (this.realm === 'upside_down') {
      // Left 4 Dead Upside-Down Blood-Eclipse Apocalypse Atmosphere!
      const elev = -0.14;
      const phi = Math.PI / 2 - elev;
      this.sunVec.setFromSphericalCoords(1, phi, -0.75);
      u.sunPosition.value.copy(this.sunVec);
      u.turbidity.value = 10.0;
      u.rayleigh.value = 4.0;
      u.mieCoefficient.value = 0.024;
      u.mieDirectionalG.value = 0.86;

      this.sunLight.color.set('#ff8b78');
      this.sunLight.intensity = 0.95;

      this.hemiLight.color.set('#4a2a38');
      this.hemiLight.groundColor.set('#181216');
      this.hemiLight.intensity = 0.58;

      this.fog.color.set('#1c0d12');
      this.fog.density = 0.0052;

      this.renderer.toneMappingExposure = 0.88;
      this.scene.environmentIntensity = 0.32;

      this.stars.material.opacity = 0.65;
      this.cloudMat.color.set('#2b1a20');
      this.cloudMat.opacity = 0.78;

      for (const m of this.materials.nightWindowMats) {
        m.emissiveIntensity = 1.45;
      }
      this.materials.lampGlow.emissiveIntensity = 3.2;
      this.materials.beaconGlow.emissiveIntensity = 4.0;
      this.materials.liveClock.material.emissiveIntensity = 2.1;
      if (this.materials.nightSignMats) {
        for (const sm of this.materials.nightSignMats) {
          sm.emissiveIntensity = sm.userData.nightMax || 2.4;
        }
      }
      for (const nl of this.nightLights) {
        nl.intensity = nl.userData.maxInt * 1.15;
      }
      return;
    }

    // Sun angle from 6:00 sunrise to 18:30 sunset
    const dayPhase = (hours - 6.0) / 12.5; // 0 = sunrise, 0.5 = noon, 1.0 = sunset
    const elevRad = Math.sin(Math.max(0, Math.min(1, dayPhase)) * Math.PI) * 1.12 - 0.04;
    const isNight = hours < 5.7 || hours > 18.8;
    const elev = isNight ? -0.18 : elevRad;
    const azim = THREE.MathUtils.lerp(-1.25, 1.35, Math.max(0, Math.min(1, dayPhase)));

    const phi = Math.PI / 2 - elev;
    this.sunVec.setFromSphericalCoords(1, phi, azim);
    u.sunPosition.value.copy(this.sunVec);

    // Smooth daylight factor 0 (night) -> 1 (bright day)
    const dayFactor = THREE.MathUtils.smoothstep(elev, -0.06, 0.28);
    // Warm sunset/sunrise factor
    const goldenFactor = Math.max(0, 1 - Math.abs(elev - 0.1) / 0.22) * THREE.MathUtils.smoothstep(elev, -0.08, 0.06);
    const nightFactor = 1 - dayFactor;

    u.turbidity.value = THREE.MathUtils.lerp(2.2, 8.5, goldenFactor);
    u.rayleigh.value = THREE.MathUtils.lerp(1.4, 3.2, goldenFactor);
    u.mieCoefficient.value = THREE.MathUtils.lerp(0.004, 0.018, goldenFactor);
    u.mieDirectionalG.value = 0.82;

    // Directional sun / moonlight (balanced for crisp architectural contrast without blown-out highlights)
    const sunColor = new THREE.Color('#fff5e4')
      .lerp(new THREE.Color('#ff9445'), goldenFactor * 0.85)
      .lerp(new THREE.Color('#6c8ec4'), nightFactor * 0.92);
    this.sunLight.color.copy(sunColor);
    this.sunLight.intensity = THREE.MathUtils.lerp(0.45, 1.85, dayFactor) + goldenFactor * 0.35;

    // Hemisphere sky/ground bounce
    const skyHemi = new THREE.Color('#8ec5fc')
      .lerp(new THREE.Color('#f4a272'), goldenFactor * 0.65)
      .lerp(new THREE.Color('#1d2c4a'), nightFactor * 0.9);
    const gndHemi = new THREE.Color('#4a593f')
      .lerp(new THREE.Color('#523d2e'), goldenFactor * 0.5)
      .lerp(new THREE.Color('#0f1622'), nightFactor * 0.85);
    this.hemiLight.color.copy(skyHemi);
    this.hemiLight.groundColor.copy(gndHemi);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.32, 0.52, dayFactor);

    // Atmospheric fog
    const fogCol = new THREE.Color('#bdd8f2')
      .lerp(new THREE.Color('#e3a782'), goldenFactor * 0.78)
      .lerp(new THREE.Color('#0c1526'), nightFactor * 0.95);
    this.fog.color.copy(fogCol);
    this.fog.density = THREE.MathUtils.lerp(0.00058, 0.00092, goldenFactor + nightFactor * 0.5);

    // Exposure & environment intensity balanced so stone & plaza textures stay rich and crisp
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(0.74, 0.86, dayFactor);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.28, 0.48, dayFactor);

    // Stars & Clouds
    this.stars.material.opacity = THREE.MathUtils.smoothstep(nightFactor, 0.35, 0.95) * 0.95;
    this.cloudMat.color.copy(
      new THREE.Color('#ffffff')
        .lerp(new THREE.Color('#ffd3a8'), goldenFactor * 0.85)
        .lerp(new THREE.Color('#1f2f4d'), nightFactor * 0.9)
    );
    this.cloudMat.opacity = THREE.MathUtils.lerp(0.28, 0.82, dayFactor);

    // Building windows, streetlamps & night beacons!
    const nightGlow = THREE.MathUtils.smoothstep(nightFactor + goldenFactor * 0.45, 0.25, 0.95);
    for (const m of this.materials.nightWindowMats) {
      m.emissiveIntensity = 0.04 + nightGlow * 1.45;
    }
    this.materials.lampGlow.emissiveIntensity = 0.1 + nightGlow * 2.8;
    this.materials.beaconGlow.emissiveIntensity = 0.35 + nightGlow * 3.4;
    this.materials.liveClock.material.emissiveIntensity = 0.08 + nightGlow * 2.0;
    if (this.materials.nightSignMats) {
      for (const sm of this.materials.nightSignMats) {
        sm.emissiveIntensity = (sm.userData.nightMax || 2.2) * nightGlow;
      }
    }

    for (const nl of this.nightLights) {
      nl.intensity = nl.userData.maxInt * nightGlow;
    }

    // Update PMREM reflections occasionally (cost-effective)
    if (forceEnv || Math.abs(hours - this.lastEnvHour) >= 0.45) {
      this.lastEnvHour = hours;
      const envScene = new THREE.Scene();
      const skyClone = new Sky();
      skyClone.scale.setScalar(100);
      Object.keys(u).forEach((k) => {
        if (skyClone.material.uniforms[k]) {
          skyClone.material.uniforms[k].value = u[k].value.clone ? u[k].value.clone() : u[k].value;
        }
      });
      envScene.add(skyClone);
      const nextTarget = this.pmrem.fromScene(envScene, 0.04);
      if (this.envTarget) this.envTarget.dispose();
      this.envTarget = nextTarget;
      this.scene.environment = nextTarget.texture;
    }
  }

  update(dt, focusPos) {
    // Keep shadow frustum centered around player for razor-sharp shadows across the 2km campus!
    const dir = this.sunVec.clone();
    if (dir.y < 0.2) {
      // Moonlight angle at night
      dir.set(-0.45, 0.65, -0.55).normalize();
    }
    this.sunLight.target.position.set(focusPos.x, focusPos.y, focusPos.z);
    this.sunLight.position.set(
      focusPos.x + dir.x * 220,
      focusPos.y + dir.y * 220,
      focusPos.z + dir.z * 220
    );

    // Slowly drift clouds across Yanqi valley
    for (const cloud of this.clouds.children) {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > 760) cloud.position.x = -760;
    }

    // Gentle star rotation
    this.stars.rotation.y += dt * 0.0025;
  }
}
