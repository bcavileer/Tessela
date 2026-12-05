import { TilingType } from '@/types/tiling';
import { generateScene, renderRotation, RenderOptions } from './tiling-algorithms';

export function renderTilingSvg(
  type: TilingType,
  options: RenderOptions,
  width: number,
  height: number,
  viewWidth = width,
  viewHeight = height,
  padding = 0
): string {
  const scene = generateScene(type, options, viewWidth, viewHeight, viewWidth * padding, viewHeight * padding);
  const cx = viewWidth / 2;
  const cy = viewHeight / 2;
  const stroke = options.showGridLines
    ? ` stroke="#6b7280" stroke-width="${0.75 / options.zoomLevel}" stroke-linejoin="miter" stroke-miterlimit="10"`
    : '';
  const polygons = scene.map(({ vertices, color }) =>
    `<polygon points="${vertices.map(({ x, y }) => `${x},${y}`).join(' ')}" fill="${color}"${stroke}/>`
  ).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${viewWidth} ${viewHeight}"><rect width="100%" height="100%" fill="#f9fafb"/><g transform="translate(${cx} ${cy}) rotate(${renderRotation(options)}) scale(${options.zoomLevel}) translate(${options.panX - cx} ${options.panY - cy})">${polygons}</g></svg>`;
}
