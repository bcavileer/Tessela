import { describe, expect, it } from 'vitest';
import { Bounds } from '../geometry';
import { polygonArea, pointInPolygon } from '../geometry';
import {
  generatePenroseHalves,
  initialWheel,
  mergeHalves,
  penroseTiling,
  subdivideP2,
  subdivideP3,
} from '../penrose';
import { anglesMatch, checkCoverage, polygonAngles } from './helpers';

const ACUTE = [36, 72, 72];
const GNOMON = [36, 36, 108];

function triVertices(t: { a: any; b: any; c: any }) {
  return [t.a, t.b, t.c];
}

function expectValidSubdivision(
  subdivide: typeof subdivideP3,
  parent: { type: 0 | 1; a: any; b: any; c: any }
) {
  const children = subdivide([parent]);
  const parentVerts = triVertices(parent);
  const parentArea = polygonArea(parentVerts);
  let childArea = 0;
  for (const child of children) {
    const verts = triVertices(child);
    const expected = child.type === 0 ? ACUTE : GNOMON;
    expect(
      anglesMatch(polygonAngles(verts), expected, 0.1),
      `child angles ${polygonAngles(verts).map((a) => a.toFixed(1))} != ${expected}`
    ).toBe(true);
    childArea += polygonArea(verts);
    // Child centroid must lie inside the parent.
    const cx = (verts[0].x + verts[1].x + verts[2].x) / 3;
    const cy = (verts[0].y + verts[1].y + verts[2].y) / 3;
    expect(pointInPolygon({ x: cx, y: cy }, parentVerts)).toBe(true);
  }
  expect(childArea).toBeCloseTo(parentArea, 6);
}

const PHI = (1 + Math.sqrt(5)) / 2;

// Reference parents: acute (apex 36°, legs φ·L) and gnomon (apex 108°).
const acuteParent = {
  type: 0 as const,
  a: { x: 0, y: 0 },
  b: { x: 100 * PHI, y: 0 },
  c: {
    x: 100 * PHI * Math.cos(Math.PI / 5),
    y: 100 * PHI * Math.sin(Math.PI / 5),
  },
};
const gnomonParent = {
  type: 1 as const,
  a: { x: 0, y: 0 },
  b: { x: 100, y: 0 },
  c: {
    x: 100 * Math.cos((3 * Math.PI) / 5),
    y: 100 * Math.sin((3 * Math.PI) / 5),
  },
};

describe('Penrose substitution rules', () => {
  it('P3 subdivision conserves area and produces golden triangles', () => {
    expectValidSubdivision(subdivideP3, acuteParent);
    expectValidSubdivision(subdivideP3, gnomonParent);
  });

  it('P2 subdivision conserves area and produces golden triangles', () => {
    // P2 half tiles carry the apex as the 2nd vertex.
    expectValidSubdivision(subdivideP2, {
      type: 0,
      a: acuteParent.b,
      b: acuteParent.a,
      c: acuteParent.c,
    });
    expectValidSubdivision(subdivideP2, {
      type: 1,
      a: gnomonParent.b,
      b: gnomonParent.a,
      c: gnomonParent.c,
    });
  });

  it('initial wheels have correct triangle shapes', () => {
    for (const variant of ['P2', 'P3'] as const) {
      for (const t of initialWheel(100, variant)) {
        expect(anglesMatch(polygonAngles(triVertices(t)), ACUTE, 0.1)).toBe(true);
      }
    }
  });
});

const BOUNDS: Bounds = { minX: -300, minY: -300, maxX: 300, maxY: 300 };
const CORE: Bounds = { minX: -200, minY: -200, maxX: 200, maxY: 200 };

describe('Penrose tilings', () => {
  for (const variant of ['P3', 'P2'] as const) {
    it(`${variant} covers the plane without gaps or overlaps`, () => {
      const tiles = penroseTiling.generate(BOUNDS, 40, {
        penroseType: variant,
        iterations: 4,
      });
      expect(tiles.length).toBeGreaterThan(50);
      const coverage = checkCoverage(tiles, CORE, 1500);
      expect(coverage.sampled).toBeGreaterThan(800);
      expect(
        coverage.gaps,
        `${variant} gaps e.g. ${JSON.stringify(coverage.gaps[0])}`
      ).toHaveLength(0);
      expect(
        coverage.overlaps,
        `${variant} overlaps e.g. ${JSON.stringify(coverage.overlaps[0])}`
      ).toHaveLength(0);
    });
  }

  it('P3 merges halves into rhombi (thin 36/144, thick 72/108)', () => {
    const { tris, edge } = generatePenroseHalves(BOUNDS, 40, { iterations: 4 }, 'P3');
    const tiles = mergeHalves(tris, edge / 100);
    const quads = tiles.filter((t) => t.vertices.length === 4);
    expect(quads.length / tiles.length).toBeGreaterThan(0.95);
    for (const q of quads.slice(0, 500)) {
      const angles = polygonAngles(q.vertices);
      const thin = anglesMatch(angles, [36, 36, 144, 144], 0.1);
      const thick = anglesMatch(angles, [72, 72, 108, 108], 0.1);
      expect(thin || thick, `angles ${angles.map((a) => a.toFixed(1))}`).toBe(true);
    }
  });

  it('P2 merges halves into kites and darts', () => {
    const { tris, edge } = generatePenroseHalves(BOUNDS, 40, { iterations: 4, penroseType: 'P2' }, 'P2');
    const tiles = mergeHalves(tris, edge / 100);
    const quads = tiles.filter((t) => t.vertices.length === 4);
    expect(quads.length / tiles.length).toBeGreaterThan(0.95);
    for (const q of quads.slice(0, 500)) {
      const angles = polygonAngles(q.vertices);
      // acos reports the reflex dart vertex (216°) as 144°.
      const kite = anglesMatch(angles, [72, 72, 72, 144], 0.1);
      const dart = anglesMatch(angles, [36, 36, 72, 144], 0.1);
      expect(kite || dart, `angles ${angles.map((a) => a.toFixed(1))}`).toBe(true);
    }
  });

  it('respects the detail level parameter', () => {
    const coarse = penroseTiling.generate(BOUNDS, 40, { iterations: 2 });
    const fine = penroseTiling.generate(BOUNDS, 40, { iterations: 6 });
    expect(fine.length).toBeGreaterThan(coarse.length * 2);
  });
});
