import { getTerrainHeight, getJingjiaCenterX } from './EnvironmentBuilder.js';

/**
 * Real-scale 1:1 UCAS Yanqihu Physics Engine
 * Supports elevated decks/stairs (Library grand stairs, 160m UCAS Bridge) AND subterranean Guoke Underpass!
 */
export class PhysicsSystem {
  constructor(colliders = [], walkables = []) {
    this.colliders = colliders;
    this.walkables = walkables;
    this.worldLimit = 860;
  }

  getGroundHeight(x, z, currentY = 0) {
    let h = Math.max(0, getTerrainHeight(x, z));

    for (const w of this.walkables) {
      if (x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ) {
        const wh = w.getHeight(x, z);
        if (w.allowBelowZero) {
          // Subterranean Guoke Underpass ramp/floor overrides surface Y=0 cleanly
          if (currentY <= 1.2) return wh;
        } else if (wh <= currentY + 2.0 && wh > h) {
          h = wh;
        }
      }
    }
    return h;
  }

  resolveHorizontal(x, z, y, radius = 0.52) {
    let nx = Math.max(-this.worldLimit, Math.min(this.worldLimit, x));
    let nz = Math.max(-this.worldLimit, Math.min(this.worldLimit, z));

    // Prevent walking into Yanqi Lake water (except on the accessible Yanqi Lake Wooden Pier Z=181..259, X<=784!)
    const onLakePier = nz >= 182 && nz <= 258;
    const eastLakeBound = onLakePier ? 783 : 765;
    if (nx > eastLakeBound && nz > -240 && nz < 700) {
      nx = eastLakeBound;
    }

    // UCAS Bridge guardrail constraint when elevated on bridge deck (Z = -91)
    const bridgeCx = getJingjiaCenterX(-91);
    if (y > 1.2 && Math.abs(nx - bridgeCx) < 82 && Math.abs(nz + 91) < 6.8) {
      nz = Math.max(-91 - 3.8, Math.min(-91 + 3.8, nz));
    }

    // Guoke Underpass sidewall constraint when underground (Z = +234, 18.6m split-level width)
    const underCx = getJingjiaCenterX(234);
    if (y < -0.4 && Math.abs(nx - underCx) < 70 && Math.abs(nz - 234) < 11.5) {
      nz = Math.max(234 - 8.6, Math.min(234 + 8.6, nz));
    }

    for (const box of this.colliders) {
      if (y >= box.maxY - 0.1) continue;
      const minX = box.minX - radius;
      const maxX = box.maxX + radius;
      const minZ = box.minZ - radius;
      const maxZ = box.maxZ + radius;

      if (nx > minX && nx < maxX && nz > minZ && nz < maxZ) {
        const penLeft = nx - minX;
        const penRight = maxX - nx;
        const penTop = nz - minZ;
        const penBottom = maxZ - nz;
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);

        if (minPen === penLeft) nx = minX;
        else if (minPen === penRight) nx = maxX;
        else if (minPen === penTop) nz = minZ;
        else nz = maxZ;
      }
    }

    return { x: nx, z: nz };
  }
}
