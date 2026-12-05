import { Point, Tile } from '@/types/tiling';

/** Axis-aligned world-space rectangle that generated tiles must cover. */
export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function boundsWidth(b: Bounds): number {
  return b.maxX - b.minX;
}

export function boundsHeight(b: Bounds): number {
  return b.maxY - b.minY;
}

export function expandBounds(b: Bounds, margin: number): Bounds {
  return {
    minX: b.minX - margin,
    minY: b.minY - margin,
    maxX: b.maxX + margin,
    maxY: b.maxY + margin,
  };
}

export function pointInBounds(p: Point, b: Bounds): boolean {
  return p.x >= b.minX && p.x <= b.maxX && p.y >= b.minY && p.y <= b.maxY;
}

/** Bounding box of a set of points. */
export function bbox(points: Point[]): Bounds {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

export function boundsIntersect(a: Bounds, b: Bounds): boolean {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

export function add(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(p: Point, s: number): Point {
  return { x: p.x * s, y: p.y * s };
}

export function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function midpoint(a: Point, b: Point): Point {
  return lerp(a, b, 0.5);
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function rotate(p: Point, angle: number): Point {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

/** Point reflection (180° rotation) of p about center c. */
export function pointReflect(p: Point, c: Point): Point {
  return { x: 2 * c.x - p.x, y: 2 * c.y - p.y };
}

/** Signed polygon area (positive for counter-clockwise in math coords). */
export function signedArea(vertices: Point[]): number {
  let area = 0;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area / 2;
}

export function polygonArea(vertices: Point[]): number {
  return Math.abs(signedArea(vertices));
}

export function centroid(vertices: Point[]): Point {
  let x = 0, y = 0;
  for (const v of vertices) {
    x += v.x;
    y += v.y;
  }
  return { x: x / vertices.length, y: y / vertices.length };
}

/** Build a tile from vertices, computing its centroid as the center. */
export function makeTile(vertices: Point[], colorIndex?: number): Tile {
  const tile: Tile = { vertices, center: centroid(vertices) };
  if (colorIndex !== undefined) tile.colorIndex = colorIndex;
  return tile;
}

/** Regular polygon vertices around a center. */
export function regularPolygon(
  center: Point,
  sides: number,
  circumradius: number,
  startAngle = 0
): Point[] {
  const vertices: Point[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = startAngle + (2 * Math.PI * i) / sides;
    vertices.push({
      x: center.x + circumradius * Math.cos(angle),
      y: center.y + circumradius * Math.sin(angle),
    });
  }
  return vertices;
}

/** Point-in-polygon test (ray casting). */
export function pointInPolygon(p: Point, vertices: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const vi = vertices[i];
    const vj = vertices[j];
    if (
      vi.y > p.y !== vj.y > p.y &&
      p.x < ((vj.x - vi.x) * (p.y - vi.y)) / (vj.y - vi.y) + vi.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Iterate lattice cells i*u + j*v whose cell could intersect bounds.
 * `u` and `v` are the lattice basis vectors; `reach` is the maximum distance
 * any geometry extends from its lattice point. Calls fn(origin, i, j).
 */
export function forEachLatticeCell(
  bounds: Bounds,
  u: Point,
  v: Point,
  reach: number,
  fn: (origin: Point, i: number, j: number) => void
): void {
  // Invert the lattice basis to find the (i, j) ranges covering the bounds.
  const det = u.x * v.y - u.y * v.x;
  if (Math.abs(det) < 1e-12) return;
  const corners: Point[] = [
    { x: bounds.minX - reach, y: bounds.minY - reach },
    { x: bounds.maxX + reach, y: bounds.minY - reach },
    { x: bounds.maxX + reach, y: bounds.maxY + reach },
    { x: bounds.minX - reach, y: bounds.maxY + reach },
  ];
  let minI = Infinity, maxI = -Infinity, minJ = Infinity, maxJ = -Infinity;
  for (const c of corners) {
    const i = (c.x * v.y - c.y * v.x) / det;
    const j = (c.y * u.x - c.x * u.y) / det;
    minI = Math.min(minI, i);
    maxI = Math.max(maxI, i);
    minJ = Math.min(minJ, j);
    maxJ = Math.max(maxJ, j);
  }
  for (let i = Math.floor(minI); i <= Math.ceil(maxI); i++) {
    for (let j = Math.floor(minJ); j <= Math.ceil(maxJ); j++) {
      fn({ x: i * u.x + j * v.x, y: i * u.y + j * v.y }, i, j);
    }
  }
}
