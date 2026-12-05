import { PatternParameters, Point, Tile } from '@/types/tiling';
import {
  Bounds,
  add,
  forEachLatticeCell,
  makeTile,
  midpoint,
  rotate,
  scale,
  sub,
} from './geometry';
import { TilingEntry } from './types';

/**
 * Snub square tiling, vertex configuration 3.3.4.3.4. Squares alternately
 * rotated ±15° sit on a checkerboard lattice; every square edge carries an
 * outward equilateral triangle, and those triangles fill the plane exactly.
 * The tiling is chiral: the mirror image is obtained by negating the tilt.
 */
function generate(
  bounds: Bounds,
  tileSize: number,
  params: PatternParameters
): Tile[] {
  const s = tileSize; // edge length
  const a = s * Math.sqrt(2 + Math.sqrt(3)); // translation lattice constant
  const tilt =
    (params.snubChirality === 'left' ? -1 : 1) * (Math.PI / 12); // ±15°

  const u = { x: a, y: 0 };
  const v = { x: 0, y: a };

  const squareCorners = (center: Point, rotation: number): Point[] => {
    const h = s / 2;
    const offsets: Point[] = [
      { x: h, y: h },
      { x: -h, y: h },
      { x: -h, y: -h },
      { x: h, y: -h },
    ];
    return offsets.map((o) => add(center, rotate(o, rotation)));
  };

  const tiles: Tile[] = [];
  const triHeight = (Math.sqrt(3) / 2) * s;

  forEachLatticeCell(bounds, u, v, 2 * a, (p) => {
    const c1 = p;
    const c2 = add(p, { x: a / 2, y: a / 2 });
    const sq1 = squareCorners(c1, tilt);
    const sq2 = squareCorners(c2, -tilt);
    tiles.push(makeTile(sq1, 0));
    tiles.push(makeTile(sq2, 0));

    // Each triangle touches one edge of a +tilt square and one edge of a
    // −tilt square, so emitting the triangles on sq1's edges covers each
    // triangle exactly once.
    for (let i = 0; i < 4; i++) {
      const P = sq1[i];
      const Q = sq1[(i + 1) % 4];
      const m = midpoint(P, Q);
      const out = sub(m, c1);
      const len = Math.hypot(out.x, out.y);
      const apex = add(m, scale(out, triHeight / len));
      tiles.push(makeTile([P, Q, apex], 1));
    }
  });
  return tiles;
}

export const snubSquareTiling: TilingEntry = {
  id: 'snub-square',
  name: 'Snub Square',
  notation: '3.3.4.3.4',
  category: 'Semi-Regular',
  periodic: true,
  symmetryGroup: 'p4g',
  description:
    'Squares tilted alternately by ±15° with equilateral triangles between them. The pattern comes in left- and right-handed mirror forms.',
  controls: [
    {
      kind: 'select',
      key: 'snubChirality',
      label: 'Handedness',
      options: [
        { value: 'right', label: 'Right-handed' },
        { value: 'left', label: 'Left-handed (mirror)' },
      ],
      defaultValue: 'right',
    },
  ],
  generate,
};
