import { PatternParameters, Tile } from '@/types/tiling';
import { Bounds, forEachLatticeCell, makeTile } from './geometry';
import { TilingEntry } from './types';

/**
 * Parametric truncated square tiling. Each square cell of side `a` has its
 * corners cut back by `c` along both edges, producing an octagon per cell and
 * a small rotated square at each lattice point. The result is edge-to-edge for
 * every cut 0 < c <= a/2; at c = a/(2+sqrt(2)) the octagons are regular and
 * the tiling is the semi-regular 4.8.8.
 */
function generate(
  bounds: Bounds,
  tileSize: number,
  params: PatternParameters
): Tile[] {
  const a = tileSize * 2; // lattice spacing (cell size)
  const t = params.truncationLevel ?? 1.0;
  // t = 1 produces the regular 4.8.8 tiling; t = 0 degenerates to squares.
  const c = t * (a / (2 + Math.SQRT2));

  const tiles: Tile[] = [];
  const u = { x: a, y: 0 };
  const v = { x: 0, y: a };
  forEachLatticeCell(bounds, u, v, 2 * a, (p) => {
    const { x, y } = p;
    if (c < 1e-9) {
      // No truncation: plain square cell.
      tiles.push(
        makeTile([
          { x, y },
          { x: x + a, y },
          { x: x + a, y: y + a },
          { x, y: y + a },
        ], 0)
      );
      return;
    }
    // Octagon: the cell with all four corners cut by c.
    tiles.push(
      makeTile([
        { x: x + c, y },
        { x: x + a - c, y },
        { x: x + a, y: y + c },
        { x: x + a, y: y + a - c },
        { x: x + a - c, y: y + a },
        { x: x + c, y: y + a },
        { x, y: y + a - c },
        { x, y: y + c },
      ], 0)
    );
    // The four cut corners meeting at each lattice point form a rotated square.
    tiles.push(
      makeTile([
        { x: x + c, y },
        { x, y: y + c },
        { x: x - c, y },
        { x, y: y - c },
      ], 1)
    );
  });
  return tiles;
}

export const truncatedSquareTiling: TilingEntry = {
  id: 'truncated-square',
  name: 'Truncated Square',
  notation: '4.8.8',
  category: 'Semi-Regular',
  periodic: true,
  symmetryGroup: 'p4m',
  description:
    'Octagons and squares produced by truncating the corners of a square tiling. At full truncation the octagons are regular (the 4.8.8 tiling).',
  controls: [
    {
      kind: 'slider',
      key: 'truncationLevel',
      label: 'Truncation Level',
      min: 0,
      max: 1,
      step: 0.05,
      defaultValue: 1,
      format: (v) => `${Math.round(v * 100)}% (100% = regular 4.8.8)`,
    },
  ],
  generate,
};
