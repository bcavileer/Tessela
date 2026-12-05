import { AnimationSpeed, ColorScheme, PatternParameters, TilingState, TilingType } from '@/types/tiling';
import { TILING_REGISTRY } from '@/lib/tilings';
import { DEFAULT_MOTION, DEFAULT_PALETTE, isCustomPalette, isMotionSettings, normalizeMotionSettings } from '@/lib/creative';

export const INITIAL_STATE: TilingState = {
  currentTiling: 'hexagonal',
  zoomLevel: 1,
  panX: 0,
  panY: 0,
  colorScheme: 'default',
  customPalette: DEFAULT_PALETTE,
  motion: DEFAULT_MOTION,
  showGridLines: true,
  animationSpeed: 'normal',
  tileSize: 40,
  rotation: 0,
  tileSpacing: 0,
  patternParams: {
    truncationLevel: 1,
    triangleType: 'equilateral',
    hexOrientation: 'pointy',
    penroseType: 'P3',
    iterations: 4,
    snubChirality: 'right',
  },
};

export const COLOR_SCHEMES: ColorScheme[] = ['default', 'rainbow', 'monochrome', 'pastel', 'ocean', 'sunset', 'forest', 'neon', 'earth', 'gradient'];
const allColorSchemes: ColorScheme[] = [...COLOR_SCHEMES, 'custom'];
const speeds: AnimationSpeed[] = ['slow', 'normal', 'fast', 'instant'];
const tilings: TilingType[] = TILING_REGISTRY.map((entry) => entry.id);

export function readPermalink(search: string): { state: TilingState; invalid: string[] } {
  const params = new URLSearchParams(search);
  const invalid: string[] = [];

  function value(key: string): string | null {
    const values = params.getAll(key);
    if (values.length > 1) {
      invalid.push(key);
      return null;
    }
    return values[0] ?? null;
  }

  function choice<T extends string>(key: string, choices: readonly T[], fallback: T): T {
    const raw = value(key);
    if (raw === null) return fallback;
    const selected = choices.find((item) => item === raw);
    if (selected !== undefined) return selected;
    invalid.push(key);
    return fallback;
  }

  function number(key: string, fallback: number, min: number, max: number, integer = false): number {
    const raw = value(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(parsed) && parsed >= min && parsed <= max && (!integer || Number.isInteger(parsed))) return parsed;
    invalid.push(key);
    return fallback;
  }

  function structured<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T {
    const raw = value(key);
    if (raw === null) return fallback;
    if (raw.length <= 512) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (isValid(parsed)) return parsed;
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
      }
    }
    invalid.push(key);
    return fallback;
  }

  const defaults = INITIAL_STATE.patternParams;
  const patternParams: PatternParameters = {
    truncationLevel: number('truncationLevel', defaults.truncationLevel!, 0, 1),
    triangleType: choice('triangleType', ['equilateral', 'isosceles', 'scalene'] as const, defaults.triangleType!),
    hexOrientation: choice('hexOrientation', ['pointy', 'flat'] as const, defaults.hexOrientation!),
    penroseType: choice('penroseType', ['P1', 'P2', 'P3'] as const, defaults.penroseType!),
    iterations: number('iterations', defaults.iterations!, 1, 7, true),
    snubChirality: choice('snubChirality', ['left', 'right'] as const, defaults.snubChirality!),
  };
  const gridLines = choice('showGridLines', ['true', 'false'], 'true') === 'true';
  return {
    state: {
      ...INITIAL_STATE,
      currentTiling: choice('tiling', tilings, INITIAL_STATE.currentTiling),
      zoomLevel: number('zoom', INITIAL_STATE.zoomLevel, 0.1, 5),
      panX: number('panX', INITIAL_STATE.panX, -1e9, 1e9),
      panY: number('panY', INITIAL_STATE.panY, -1e9, 1e9),
      colorScheme: choice('colorScheme', allColorSchemes, INITIAL_STATE.colorScheme),
      customPalette: structured('customPalette', INITIAL_STATE.customPalette, isCustomPalette),
      motion: normalizeMotionSettings(structured('motion', INITIAL_STATE.motion, isMotionSettings)),
      showGridLines: gridLines,
      animationSpeed: choice('animationSpeed', speeds, INITIAL_STATE.animationSpeed),
      tileSize: number('tileSize', INITIAL_STATE.tileSize, 10, 100),
      rotation: number('rotation', INITIAL_STATE.rotation, 0, 360),
      tileSpacing: number('tileSpacing', INITIAL_STATE.tileSpacing, 0, 0.4),
      patternParams,
    },
    invalid,
  };
}

export function writePermalink(url: URL, state: TilingState): URL {
  const result = new URL(url);
  const values = {
    tiling: state.currentTiling,
    zoom: state.zoomLevel,
    panX: state.panX,
    panY: state.panY,
    colorScheme: state.colorScheme,
    showGridLines: state.showGridLines,
    animationSpeed: state.animationSpeed,
    tileSize: state.tileSize,
    rotation: state.rotation,
    tileSpacing: state.tileSpacing,
    ...state.patternParams,
  };
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) result.searchParams.set(key, String(value));
  }
  for (const [key, value, fallback] of [
    ['customPalette', state.customPalette, DEFAULT_PALETTE],
    ['motion', state.motion, DEFAULT_MOTION],
  ] as const) {
    if (JSON.stringify(value) === JSON.stringify(fallback)) result.searchParams.delete(key);
    else result.searchParams.set(key, JSON.stringify(value));
  }
  return result;
}
