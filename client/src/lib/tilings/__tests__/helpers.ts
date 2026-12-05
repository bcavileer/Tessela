import { Tile, Point } from '@/types/tiling';
import {
  Bounds,
  bbox,
  pointInPolygon,
  polygonArea,
} from '../geometry';

/** Deterministic PRNG so test failures are reproducible. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function quantize(value: number, epsilon: number): number {
  return Math.round(value / epsilon);
}

function pointKey(p: Point, epsilon: number): string {
  return `${quantize(p.x, epsilon)},${quantize(p.y, epsilon)}`;
}

function edgeKey(a: Point, b: Point, epsilon: number): string {
  const ka = pointKey(a, epsilon);
  const kb = pointKey(b, epsilon);
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
}

/** Distance from point p to segment a–b. */
function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function minEdgeDistance(p: Point, tile: Tile): number {
  let min = Infinity;
  const v = tile.vertices;
  for (let i = 0; i < v.length; i++) {
    min = Math.min(min, distToSegment(p, v[i], v[(i + 1) % v.length]));
  }
  return min;
}

export interface CoverageResult {
  sampled: number;
  gaps: Point[];
  overlaps: Point[];
}

/**
 * Sample random points in `core` and verify each is covered by exactly one
 * tile. Points within `edgeEpsilon` of any tile edge are skipped (boundary
 * ambiguity). Returns the offending points for diagnostics.
 */
export function checkCoverage(
  tiles: Tile[],
  core: Bounds,
  samples = 2000,
  edgeEpsilon = 1e-3,
  seed = 42
): CoverageResult {
  const rand = mulberry32(seed);
  const gaps: Point[] = [];
  const overlaps: Point[] = [];
  // Pre-filter tiles whose bbox touches the core to keep this fast.
  const candidates = tiles
    .map((t) => ({ t, box: bbox(t.vertices) }))
    .filter(
      ({ box }) =>
        box.maxX >= core.minX &&
        box.minX <= core.maxX &&
        box.maxY >= core.minY &&
        box.minY <= core.maxY
    );
  let sampled = 0;
  for (let i = 0; i < samples; i++) {
    const p: Point = {
      x: core.minX + rand() * (core.maxX - core.minX),
      y: core.minY + rand() * (core.maxY - core.minY),
    };
    let count = 0;
    let nearEdge = false;
    for (const { t, box } of candidates) {
      if (p.x < box.minX || p.x > box.maxX || p.y < box.minY || p.y > box.maxY)
        continue;
      if (minEdgeDistance(p, t) < edgeEpsilon) {
        nearEdge = true;
        break;
      }
      if (pointInPolygon(p, t.vertices)) count++;
    }
    if (nearEdge) continue;
    sampled++;
    if (count === 0) gaps.push(p);
    if (count > 1) overlaps.push(p);
  }
  return { sampled, gaps, overlaps };
}

export interface EdgeMatchResult {
  interiorEdges: number;
  mismatched: string[];
}

/**
 * Verify the tiling is edge-to-edge: every edge of a tile that lies well
 * inside `core` must be shared by exactly one other tile (appear exactly
 * twice across all tiles).
 */
export function checkEdgeToEdge(
  tiles: Tile[],
  core: Bounds,
  epsilon = 1e-4
): EdgeMatchResult {
  const counts = new Map<string, number>();
  for (const tile of tiles) {
    const v = tile.vertices;
    for (let i = 0; i < v.length; i++) {
      const a = v[i];
      const b = v[(i + 1) % v.length];
      const key = edgeKey(a, b, epsilon);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  let interiorEdges = 0;
  const mismatched: string[] = [];
  for (const tile of tiles) {
    const v = tile.vertices;
    for (let i = 0; i < v.length; i++) {
      const a = v[i];
      const b = v[(i + 1) % v.length];
      // Only judge edges fully inside the core region.
      const inside =
        a.x > core.minX && a.x < core.maxX && a.y > core.minY && a.y < core.maxY &&
        b.x > core.minX && b.x < core.maxX && b.y > core.minY && b.y < core.maxY;
      if (!inside) continue;
      interiorEdges++;
      const count = counts.get(edgeKey(a, b, epsilon)) || 0;
      if (count !== 2) {
        mismatched.push(
          `edge (${a.x.toFixed(3)},${a.y.toFixed(3)})-(${b.x.toFixed(3)},${b.y.toFixed(3)}) shared by ${count} tiles`
        );
      }
    }
  }
  return { interiorEdges, mismatched };
}

/** Sum of tile areas clipped roughly to tiles intersecting the core. */
export function totalArea(tiles: Tile[]): number {
  return tiles.reduce((sum, t) => sum + polygonArea(t.vertices), 0);
}

/** Interior angles of a polygon in degrees, sorted ascending. */
export function polygonAngles(vertices: Point[]): number[] {
  const n = vertices.length;
  const angles: number[] = [];
  for (let i = 0; i < n; i++) {
    const prev = vertices[(i + n - 1) % n];
    const cur = vertices[i];
    const next = vertices[(i + 1) % n];
    const v1 = { x: prev.x - cur.x, y: prev.y - cur.y };
    const v2 = { x: next.x - cur.x, y: next.y - cur.y };
    const dot = v1.x * v2.x + v1.y * v2.y;
    const mag = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
    angles.push((Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180) / Math.PI);
  }
  return angles.sort((a, b) => a - b);
}

/** True if the sorted angle lists match within tolerance. */
export function anglesMatch(
  actual: number[],
  expected: number[],
  tolerance = 0.01
): boolean {
  if (actual.length !== expected.length) return false;
  return actual.every((a, i) => Math.abs(a - expected[i]) < tolerance);
}
