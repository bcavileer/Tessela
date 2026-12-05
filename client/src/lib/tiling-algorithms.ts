import { Point, Tile, TilingType, ColorScheme, PatternParameters } from '@/types/tiling';
import { getTiling } from './tilings';
import { Bounds, bbox, boundsIntersect, centroid } from './tilings/geometry';

/**
 * Canvas renderer. Tile generation lives in pure generators (see
 * `lib/tilings/`); this class computes the visible world-space bounds from
 * the view transform, asks the generator for tiles, and draws them.
 *
 * The renderer can draw into a buffer larger than the viewport: `padX/padY`
 * add rendered margin on each side (used for pan double-buffering).
 *
 * World→screen transform (screen-space point s for world point w):
 *   s = R(rotation) · zoom · (w + pan − c) + c          with c = view center
 * so panning moves the pattern in world units and zooming/rotating pivot
 * around the canvas center.
 */
export class TilingRenderer {
  private ctx: CanvasRenderingContext2D;
  private viewWidth: number;
  private viewHeight: number;
  private padX: number;
  private padY: number;

  constructor(
    ctx: CanvasRenderingContext2D,
    viewWidth: number,
    viewHeight: number,
    padX = 0,
    padY = 0
  ) {
    this.ctx = ctx;
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.padX = padX;
    this.padY = padY;
  }

  public renderTiling(
    type: TilingType,
    options: {
      zoomLevel: number;
      panX: number;
      panY: number;
      colorScheme: ColorScheme;
      showGridLines: boolean;
      tileSize: number;
      rotation: number;
      tileSpacing?: number;
      patternParams?: PatternParameters;
    }
  ): { tileCount: number; renderTime: number } {
    const startTime = performance.now();
    const { zoomLevel: zoom, panX, panY, rotation } = options;
    const theta = (rotation * Math.PI) / 180;
    const cx = this.viewWidth / 2;
    const cy = this.viewHeight / 2;
    const bufW = this.viewWidth + 2 * this.padX;
    const bufH = this.viewHeight + 2 * this.padY;

    // Clear the full buffer.
    this.ctx.fillStyle = '#f9fafb';
    this.ctx.fillRect(0, 0, bufW, bufH);

    // World-space bounds = inverse transform of the buffer rectangle.
    const bounds = this.computeWorldBounds(zoom, panX, panY, theta);

    const entry = getTiling(type);
    const tiles = entry.generate(bounds, options.tileSize, options.patternParams ?? {});

    this.ctx.save();
    this.ctx.translate(this.padX + cx, this.padY + cy);
    this.ctx.rotate(theta);
    this.ctx.scale(zoom, zoom);
    this.ctx.translate(panX - cx, panY - cy);

    const spacing = Math.max(0, Math.min(0.9, options.tileSpacing ?? 0));
    let drawn = 0;
    for (const tile of tiles) {
      if (!boundsIntersect(bbox(tile.vertices), bounds)) continue;
      const vertices = spacing > 0 ? shrinkTile(tile.vertices, spacing) : tile.vertices;
      this.ctx.beginPath();
      this.ctx.moveTo(vertices[0].x, vertices[0].y);
      for (let i = 1; i < vertices.length; i++) {
        this.ctx.lineTo(vertices[i].x, vertices[i].y);
      }
      this.ctx.closePath();
      this.ctx.fillStyle = getTileColor(options.colorScheme, tile);
      this.ctx.fill();
      if (options.showGridLines) {
        this.ctx.strokeStyle = '#6b7280';
        this.ctx.lineWidth = 0.75 / zoom;
        this.ctx.stroke();
      }
      drawn++;
    }

    this.ctx.restore();

    const renderTime = performance.now() - startTime;
    return { tileCount: drawn, renderTime };
  }

  private computeWorldBounds(
    zoom: number,
    panX: number,
    panY: number,
    theta: number
  ): Bounds {
    const cx = this.viewWidth / 2;
    const cy = this.viewHeight / 2;
    const corners: Point[] = [
      { x: -this.padX, y: -this.padY },
      { x: this.viewWidth + this.padX, y: -this.padY },
      { x: this.viewWidth + this.padX, y: this.viewHeight + this.padY },
      { x: -this.padX, y: this.viewHeight + this.padY },
    ];
    const cos = Math.cos(-theta);
    const sin = Math.sin(-theta);
    const world = corners.map((s) => {
      // Invert: w = R(-θ)·((s − c)/zoom) + c − pan
      const dx = (s.x - cx) / zoom;
      const dy = (s.y - cy) / zoom;
      return {
        x: dx * cos - dy * sin + cx - panX,
        y: dx * sin + dy * cos + cy - panY,
      };
    });
    const box = bbox(world);
    // Small margin so edge tiles are complete.
    const margin = 2;
    return {
      minX: box.minX - margin,
      minY: box.minY - margin,
      maxX: box.maxX + margin,
      maxY: box.maxY + margin,
    };
  }
}

/** Shrink tile vertices toward the centroid (universal "grout" spacing). */
function shrinkTile(vertices: Point[], spacing: number): Point[] {
  const c = centroid(vertices);
  const f = 1 - spacing;
  return vertices.map((v) => ({
    x: c.x + (v.x - c.x) * f,
    y: c.y + (v.y - c.y) * f,
  }));
}

/**
 * Stable position hash so a tile keeps its color as the viewport moves.
 * Quantizes the tile center; identical tiles across re-generations produce
 * identical hashes.
 */
function positionHash(p: Point): number {
  const qx = Math.round(p.x * 2);
  const qy = Math.round(p.y * 2);
  let h = (Math.imul(qx, 73856093) ^ Math.imul(qy, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

export function getTileColor(colorScheme: ColorScheme, tile: Tile): string {
  // Shape-class index when the generator provides one (e.g. thick vs thin
  // Penrose rhombi); otherwise a stable position-based hash.
  const index = tile.colorIndex !== undefined
    ? tile.colorIndex
    : positionHash(tile.center);
  switch (colorScheme) {
    case 'rainbow': {
      const hue = (index * 137.508) % 360; // golden angle
      return `hsl(${hue}, 70%, 85%)`;
    }
    case 'monochrome': {
      const lightness = 50 + (index % 5) * 10;
      return `hsl(0, 0%, ${lightness}%)`;
    }
    case 'pastel': {
      const pastelColors = ['#FFB3BA', '#BAFFC9', '#BAE1FF', '#FFFFBA', '#FFDFBA'];
      return pastelColors[index % pastelColors.length];
    }
    case 'ocean': {
      const oceanColors = ['#0077BE', '#00A8CC', '#7BC8F6', '#4F94CD', '#5F9EA0'];
      return oceanColors[index % oceanColors.length];
    }
    case 'sunset': {
      const sunsetColors = ['#FF6B35', '#F7931E', '#FFD23F', '#FE7F2D', '#FCCA46'];
      return sunsetColors[index % sunsetColors.length];
    }
    case 'forest': {
      const forestColors = ['#228B22', '#32CD32', '#90EE90', '#98FB98', '#00FF7F'];
      return forestColors[index % forestColors.length];
    }
    case 'neon': {
      const neonColors = ['#FF0080', '#00FFFF', '#FFFF00', '#FF8000', '#8000FF'];
      return neonColors[index % neonColors.length];
    }
    case 'earth': {
      const earthColors = ['#8B4513', '#D2691E', '#CD853F', '#DEB887', '#F4A460'];
      return earthColors[index % earthColors.length];
    }
    case 'gradient': {
      const gradientHue = 240 - (index % 20) * 12; // blue to red
      return `hsl(${gradientHue}, 70%, 75%)`;
    }
    default: {
      // Default: light blue shades varying slightly by shape class/position.
      const defaultShades = ['#E3F2FD', '#D0E8FA', '#BBDEFB', '#DBEDFC'];
      return defaultShades[index % defaultShades.length];
    }
  }
}
