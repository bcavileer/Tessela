import { Tile } from '@/types/tiling';
import { Bounds, forEachLatticeCell, makeTile, regularPolygon } from './geometry';
import { TilingEntry } from './types';

/**
 * Truncated hexagonal tiling, vertex configuration 3.12.12: regular dodecagons
 * on a triangular lattice, sharing edges, with small triangles in the gaps.
 */
function generate(bounds: Bounds, tileSize: number): Tile[] {
  const s = tileSize; // edge length
  const R = s / (2 * Math.sin(Math.PI / 12)); // dodecagon circumradius
  const apothem = s / (2 * Math.tan(Math.PI / 12));
  const D = 2 * apothem; // center-to-center spacing
  const u = { x: D, y: 0 };
  const v = { x: D / 2, y: (D * Math.sqrt(3)) / 2 };

  // Triangle corner offsets (derived from shared dodecagon vertices).
  const g = (s * (1 + Math.sqrt(3))) / 2;

  const tiles: Tile[] = [];
  forEachLatticeCell(bounds, u, v, D + R, (p) => {
    // Dodecagon with edges facing its six neighbors (vertices at 15° + 30°k).
    tiles.push(makeTile(regularPolygon(p, 12, R, Math.PI / 12), 0));
    // Up triangle between dodecagons p, p+u, p+v.
    tiles.push(
      makeTile([
        { x: p.x + apothem, y: p.y + s / 2 },
        { x: p.x + D - g, y: p.y + g },
        { x: p.x + g, y: p.y + g },
      ], 1)
    );
    // Down triangle between dodecagons p, p+u, p+u-v.
    tiles.push(
      makeTile([
        { x: p.x + apothem, y: p.y - s / 2 },
        { x: p.x + g, y: p.y - g },
        { x: p.x + D - g, y: p.y - g },
      ], 1)
    );
  });
  return tiles;
}

export const truncatedHexagonalTiling: TilingEntry = {
  id: 'truncated-hexagonal',
  name: 'Truncated Hexagonal',
  notation: '3.12.12',
  category: 'Semi-Regular',
  periodic: true,
  symmetryGroup: 'p6m',
  description:
    'Regular dodecagons sharing edges with small triangles tucked between them, made by truncating the vertices of a triangular tiling.',
  controls: [],
  generate,
};
