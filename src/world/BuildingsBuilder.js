import * as THREE from 'three';
import { createOfficialCalligraphyMaterials } from './buildings/CalligraphyAssets.js';
import { buildWestGate } from './buildings/WestGate.js';
import { buildEastGate } from './buildings/EastGate.js';
import { buildLibrary } from './buildings/Library.js';
import { buildTeaching1AndClock } from './buildings/Teaching1AndClock.js';
import { buildMemorialLighthouse } from './buildings/MemorialLighthouse.js';
import { buildGuokeCafe } from './buildings/GuokeCafe.js';
import { buildSinoDanishCenter } from './buildings/SinoDanishCenter.js';
import { buildSportsAndAuditorium } from './buildings/SportsAndAuditorium.js';
import { buildScienceAndArt } from './buildings/ScienceAndArt.js';
import { buildCanteens } from './buildings/Canteens.js';
import { buildAcademicWings } from './buildings/AcademicWings.js';
import { buildDormitories } from './buildings/Dormitories.js';
import { buildTwoBombsMuseumAndOverlook } from './buildings/TwoBombsMuseumAndOverlook.js';
import { buildCampusDetails } from './buildings/CampusDetails.js';

/**
 * Modular Campus Building Orchestrator — each landmark is built in its own dedicated module under src/world/buildings/
 */
export function buildCampusBuildings(mats) {
  const root = new THREE.Group();
  const colliders = [];
  const walkables = [];
  const animatedProps = {};

  const addCollider = (cx, cz, w, d, maxY = 24) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      maxY,
    });
  };

  const calligraphy = createOfficialCalligraphyMaterials(mats);

  // Assemble each independent building module
  root.add(buildWestGate(mats, calligraphy, addCollider, animatedProps, walkables));
  root.add(buildEastGate(mats, calligraphy, addCollider));
  root.add(buildLibrary(mats, addCollider, walkables));
  root.add(buildTeaching1AndClock(mats, calligraphy, addCollider));
  root.add(buildMemorialLighthouse(mats, addCollider));
  root.add(buildGuokeCafe(mats, addCollider));
  root.add(buildSinoDanishCenter(mats, addCollider));
  root.add(buildSportsAndAuditorium(mats, addCollider));
  root.add(buildScienceAndArt(mats, addCollider));
  root.add(buildCanteens(mats, calligraphy, addCollider));
  root.add(buildAcademicWings(mats, addCollider));
  root.add(buildDormitories(mats, addCollider));
  root.add(buildTwoBombsMuseumAndOverlook(mats, addCollider, walkables));
  root.add(buildCampusDetails(mats, addCollider));

  return { group: root, colliders, walkables, animatedProps };
}
