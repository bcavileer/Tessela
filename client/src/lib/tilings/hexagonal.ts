import { PatternParameters, Point, Tile } from '@/types/tiling';
import { Bounds, forEachLatticeCell, makeTile, regularPolygon } from './geometry';
import { TilingEntry } from './types';

function generate(
  bounds: Bounds,
  tileSize: number,
  params: PatternParameters
): Tile[] {
  const r = tileSize; // circumradius
  const orientation = params.hexOrientation || 'pointy';

  let u: Point;
  let v: Point;
  let startAngle: number;
  if (orientation === 'flat') {
    // Flat-top hexagons: vertices at 0°, 60°, ...
    startAngle = 0;
    u = { x: 1.5 * r, y: (Math.sqrt(3) / 2) * r };
    v = { x: 1.5 * r, y: -(Math.sqrt(3) / 2) * r };
  } else {
    // Pointy-top hexagons: vertices at 90°, 150°, ...
    startAngle = Math.PI / 2;
    u = { x: (Math.sqrt(3) / 2) * r, y: 1.5 * r };
    v = { x: -(Math.sqrt(3) / 2) * r, y: 1.5 * r };
  }

  const tiles: Tile[] = [];
  forEachLatticeCell(bounds, u, v, 2 * r, (p) => {
    tiles.push(makeTile(regularPolygon(p, 6, r, startAngle)));
  });
  return tiles;
}

export const hexagonalTiling: TilingEntry = {
  id: 'hexagonal',
  name: 'Hexagonal Tiling',
  notation: '6.6.6',
  category: 'Regular',
  periodic: true,
  symmetryGroup: 'p6m',
  description:
    'A regular tiling of hexagons, as found in honeycombs. Three hexagons meet at each vertex.',
  controls: [
    {
      kind: 'select',
      key: 'hexOrientation',
      label: 'Hexagon Orientation',
      options: [
        { value: 'pointy', label: 'Pointy Top' },
        { value: 'flat', label: 'Flat Top' },
      ],
      defaultValue: 'pointy',
    },
  ],
  generate,
};
