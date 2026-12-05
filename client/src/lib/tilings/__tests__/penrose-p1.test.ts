import { describe, expect, it } from 'vitest';
import { Bounds } from '../geometry';
import { generateP1 } from '../penrose-p1';
import { penroseTiling } from '../penrose';
import { anglesMatch, checkCoverage, polygonAngles } from './helpers';

const BOUNDS: Bounds = { minX: -300, minY: -300, maxX: 300, maxY: 300 };
const CORE: Bounds = { minX: -200, minY: -200, maxX: 200, maxY: 200 };

// Interior angles as reported by acos (reflex angles appear as 360 − x).
const PENT = [108, 108, 108, 108, 108];
const STAR = [36, 36, 36, 36, 36, 108, 108, 108, 108, 108];
const BOAT = [36, 36, 36, 108, 108, 144, 144];
const DIAMOND = [36, 36, 144, 144];

describe('Penrose P1 tiling', () => {
  it('covers the plane without gaps or overlaps', () => {
    const tiles = generateP1(BOUNDS, 40, 4);
    expect(tiles.length).toBeGreaterThan(50);
    const coverage = checkCoverage(tiles, CORE, 1500);
    expect(coverage.sampled).toBeGreaterThan(800);
    expect(
      coverage.gaps,
      `gaps e.g. ${JSON.stringify(coverage.gaps[0])}`
    ).toHaveLength(0);
    expect(
      coverage.overlaps,
      `overlaps e.g. ${JSON.stringify(coverage.overlaps[0])}`
    ).toHaveLength(0);
  });

  it('contains all four tile shapes with correct angles', () => {
    const tiles = generateP1(BOUNDS, 40, 4);
    const counts = { pent: 0, star: 0, boat: 0, diamond: 0 };
    for (const t of tiles) {
      const angles = polygonAngles(t.vertices);
      if (t.vertices.length === 5 && anglesMatch(angles, PENT, 0.1)) counts.pent++;
      else if (t.vertices.length === 10 && anglesMatch(angles, STAR, 0.1)) counts.star++;
      else if (t.vertices.length === 7 && anglesMatch(angles, BOAT, 0.1)) counts.boat++;
      else if (t.vertices.length === 4 && anglesMatch(angles, DIAMOND, 0.1)) counts.diamond++;
      else throw new Error(`unrecognized tile: ${t.vertices.length} vertices, angles ${angles.map((a) => a.toFixed(1))}`);
    }
    expect(counts.pent).toBeGreaterThan(20);
    expect(counts.star).toBeGreaterThan(0);
    expect(counts.boat).toBeGreaterThan(0);
    expect(counts.diamond).toBeGreaterThan(0);
  });

  it('is reachable through the registry entry', () => {
    const tiles = penroseTiling.generate(BOUNDS, 40, {
      penroseType: 'P1',
      iterations: 4,
    });
    expect(tiles.length).toBeGreaterThan(50);
    // P1 tiles are pentagons/stars/boats/diamonds — not rhombi.
    expect(tiles.some((t) => t.vertices.length === 5)).toBe(true);
  });
});
