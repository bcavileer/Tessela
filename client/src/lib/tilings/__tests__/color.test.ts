import { describe, expect, it } from 'vitest';
import { getTileColor } from '@/lib/tiling-algorithms';
import { ColorScheme, Tile } from '@/types/tiling';

describe('tile colors', () => {
  it('returns a color for positions whose hash would otherwise be negative', () => {
    const tile: Tile = { center: { x: 60, y: 20 }, vertices: [] };
    const palettes: ColorScheme[] = ['default', 'pastel', 'ocean', 'sunset', 'forest', 'neon', 'earth'];
    for (const palette of palettes) {
      expect(getTileColor(palette, tile), palette).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
