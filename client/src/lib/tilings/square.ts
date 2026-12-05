import { Tile } from '@/types/tiling';
import { Bounds, makeTile } from './geometry';
import { TilingEntry } from './types';

function generate(bounds: Bounds, tileSize: number): Tile[] {
  const tiles: Tile[] = [];
  const s = tileSize;
  const i0 = Math.floor(bounds.minX / s);
  const i1 = Math.ceil(bounds.maxX / s);
  const j0 = Math.floor(bounds.minY / s);
  const j1 = Math.ceil(bounds.maxY / s);
  for (let i = i0; i < i1; i++) {
    for (let j = j0; j < j1; j++) {
      const x = i * s;
      const y = j * s;
      tiles.push(
        makeTile([
          { x, y },
          { x: x + s, y },
          { x: x + s, y: y + s },
          { x, y: y + s },
        ])
      );
    }
  }
  return tiles;
}

export const squareTiling: TilingEntry = {
  id: 'square',
  name: 'Square Tiling',
  notation: '4.4.4.4',
  category: 'Regular',
  periodic: true,
  symmetryGroup: 'p4m',
  description:
    'The simplest regular tiling, where four squares meet at each vertex.',
  controls: [],
  generate,
};
