import { Tile } from '@/types/tiling';
import { Bounds, makeTile } from './geometry';
import { TilingEntry } from './types';

/**
 * Elongated triangular tiling (3.3.3.4.4), built from offset rows of squares.
 * The gaps between rows are filled by alternating up- and down-pointing
 * equilateral triangles.
 */
function generate(bounds: Bounds, tileSize: number): Tile[] {
  const s = tileSize;
  const triangleHeight = (Math.sqrt(3) / 2) * s;
  const rowHeight = s + triangleHeight;
  const rowStart = Math.floor((bounds.minY - 3 * s) / rowHeight);
  const rowEnd = Math.ceil((bounds.maxY + 3 * s) / rowHeight);
  const tiles: Tile[] = [];

  for (let row = rowStart; row <= rowEnd; row++) {
    const y = row * rowHeight;
    const shift = ((row % 2 + 2) % 2) * s / 2;
    const columnStart = Math.floor((bounds.minX - shift - 2 * s) / s);
    const columnEnd = Math.ceil((bounds.maxX - shift + 2 * s) / s);

    for (let column = columnStart; column <= columnEnd; column++) {
      const x = shift + column * s;
      tiles.push(makeTile([
        { x, y },
        { x: x + s, y },
        { x: x + s, y: y + s },
        { x, y: y + s },
      ], 0));
      tiles.push(makeTile([
        { x, y: y + s },
        { x: x + s, y: y + s },
        { x: x + s / 2, y: y + s + triangleHeight },
      ], 1));
      tiles.push(makeTile([
        { x: x + s, y: y + s },
        { x: x + s / 2, y: y + s + triangleHeight },
        { x: x + 1.5 * s, y: y + s + triangleHeight },
      ], 1));
    }
  }
  return tiles;
}

export const elongatedTriangularTiling: TilingEntry = {
  id: 'elongated-triangular',
  name: 'Elongated Triangular',
  notation: '3.3.3.4.4',
  category: 'Semi-Regular',
  periodic: true,
  symmetryGroup: 'pmm',
  description:
    'Offset rows of squares are joined by equilateral triangles. Three triangles and two squares meet at every vertex.',
  controls: [],
  generate,
};
