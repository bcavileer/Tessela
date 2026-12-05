import { describe, expect, it } from 'vitest';
import { INITIAL_STATE, readPermalink, writePermalink } from '@/lib/permalink';

describe('permalinks', () => {
  it('round-trips the complete view while preserving unrelated URL parts', () => {
    const state = {
      ...INITIAL_STATE,
      currentTiling: 'penrose' as const,
      zoomLevel: 4.2,
      panX: -123.456,
      panY: 87.5,
      colorScheme: 'sunset' as const,
      showGridLines: false,
      animationSpeed: 'fast' as const,
      tileSize: 75,
      rotation: 135,
      tileSpacing: 0.2,
      patternParams: {
        truncationLevel: 0.45,
        triangleType: 'scalene' as const,
        hexOrientation: 'flat' as const,
        penroseType: 'P1' as const,
        iterations: 3,
        snubChirality: 'left' as const,
      },
    };
    const url = writePermalink(new URL('https://example.com/Tessella/?other=keep#section'), state);
    expect(url.pathname).toBe('/Tessella/');
    expect(url.searchParams.get('other')).toBe('keep');
    expect(url.hash).toBe('#section');
    expect(readPermalink(url.search)).toEqual({ state, invalid: [] });
  });

  it('reports invalid, duplicate, non-finite, and out-of-range values independently', () => {
    const result = readPermalink('?tiling=missing&zoom=Infinity&tileSize=&panX=1e100&iterations=2.5&hexOrientation=flat&hexOrientation=pointy&colorScheme=sunset');
    expect(result.invalid).toEqual(expect.arrayContaining(['tiling', 'zoom', 'tileSize', 'panX', 'iterations', 'hexOrientation']));
    expect(result.invalid).toHaveLength(6);
    expect(result.state.currentTiling).toBe(INITIAL_STATE.currentTiling);
    expect(result.state.zoomLevel).toBe(INITIAL_STATE.zoomLevel);
    expect(result.state.patternParams.hexOrientation).toBe('pointy');
    expect(result.state.colorScheme).toBe('sunset');
  });

  it('accepts defaults and the full zoom range used by the canvas', () => {
    expect(readPermalink('').state).toEqual(INITIAL_STATE);
    expect(readPermalink('?zoom=5').state.zoomLevel).toBe(5);
  });
});
