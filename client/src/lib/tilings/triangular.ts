import { PatternParameters, Point, Tile } from '@/types/tiling';
import { Bounds, forEachLatticeCell, makeTile, pointReflect } from './geometry';
import { TilingEntry } from './types';

/**
 * Any triangle tiles the plane: pair it with its 180°-rotated copy to form a
 * parallelogram, then repeat that parallelogram on the lattice spanned by two
 * of the triangle's edge vectors.
 */
function generate(
  bounds: Bounds,
  tileSize: number,
  params: PatternParameters
): Tile[] {
  const type = params.triangleType || 'equilateral';
  const t = tileSize;

  // Triangle: A = origin, B = (base, 0), C = apex.
  let base: number;
  let apex: Point;
  switch (type) {
    case 'isosceles':
      base = t * 0.8;
      apex = { x: t * 0.4, y: t * 1.2 };
      break;
    case 'scalene':
      base = t * 1.1;
      apex = { x: t * 1.1 * 0.3, y: t * 0.9 };
      break;
    case 'equilateral':
    default:
      base = t;
      apex = { x: t / 2, y: (t * Math.sqrt(3)) / 2 };
      break;
  }

  const u: Point = { x: base, y: 0 };
  const v: Point = apex;
  const reach = Math.max(base, Math.hypot(apex.x, apex.y)) * 2;

  const tiles: Tile[] = [];
  forEachLatticeCell(bounds, u, v, reach, (p) => {
    const A = p;
    const B = { x: p.x + u.x, y: p.y + u.y };
    const C = { x: p.x + v.x, y: p.y + v.y };
    // First triangle of the parallelogram cell.
    tiles.push(makeTile([A, B, C], 0));
    // Its 180° rotation about the midpoint of B–C completes the cell.
    const m = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
    tiles.push(makeTile([pointReflect(A, m), C, B], 1));
  });
  return tiles;
}

export const triangularTiling: TilingEntry = {
  id: 'triangular',
  name: 'Triangular Tiling',
  notation: '3.3.3.3.3.3',
  category: 'Regular',
  periodic: true,
  symmetryGroup: 'p6m',
  description:
    'A regular tiling of triangles. Equilateral is the classic form; any triangle shape tiles the plane when paired with its 180° rotation.',
  controls: [
    {
      kind: 'select',
      key: 'triangleType',
      label: 'Triangle Type',
      options: [
        { value: 'equilateral', label: 'Equilateral (60°-60°-60°)' },
        { value: 'isosceles', label: 'Isosceles (tall)' },
        { value: 'scalene', label: 'Scalene (asymmetric)' },
      ],
      defaultValue: 'equilateral',
    },
  ],
  generate,
};
