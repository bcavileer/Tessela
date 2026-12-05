import { Tile } from '@/types/tiling';
import { Bounds, forEachLatticeCell, makeTile, regularPolygon } from './geometry';
import { TilingEntry } from './types';

/**
 * Trihexagonal (kagome) tiling, vertex configuration 3.6.3.6: hexagons on a
 * triangular lattice of spacing 2s, meeting at vertices, with alternating
 * up/down triangles filling the gaps.
 */
function generate(bounds: Bounds, tileSize: number): Tile[] {
  const s = tileSize; // shared edge length = hexagon circumradius
  const u = { x: 2 * s, y: 0 };
  const v = { x: s, y: Math.sqrt(3) * s };
  const h = (Math.sqrt(3) / 2) * s;

  const tiles: Tile[] = [];
  forEachLatticeCell(bounds, u, v, 3 * s, (p) => {
    // Flat-top hexagon at the lattice point.
    tiles.push(makeTile(regularPolygon(p, 6, s, 0), 0));
    // Down-pointing triangle between hexagons p, p+u, p+v.
    tiles.push(
      makeTile([
        { x: p.x + s, y: p.y },
        { x: p.x + 1.5 * s, y: p.y + h },
        { x: p.x + 0.5 * s, y: p.y + h },
      ], 1)
    );
    // Up-pointing triangle between hexagons p, p+u, p+u-v.
    tiles.push(
      makeTile([
        { x: p.x + s, y: p.y },
        { x: p.x + 0.5 * s, y: p.y - h },
        { x: p.x + 1.5 * s, y: p.y - h },
      ], 1)
    );
  });
  return tiles;
}

export const trihexagonalTiling: TilingEntry = {
  id: 'trihexagonal',
  name: 'Trihexagonal',
  notation: '3.6.3.6',
  category: 'Semi-Regular',
  periodic: true,
  symmetryGroup: 'p6m',
  description:
    'Alternating triangles and hexagons — the kagome lattice. Every edge separates a triangle from a hexagon.',
  controls: [],
  generate,
};
