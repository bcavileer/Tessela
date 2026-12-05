import { initWasm, Resvg } from '@resvg/resvg-wasm';
import resvgWasm from '@resvg/resvg-wasm/index_bg.wasm';
import encodeJpeg, { init as initJpeg } from '@jsquash/jpeg/encode.js';
import jpegWasm from '@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm';
import { readPermalink } from '../client/src/lib/permalink';
import { renderTilingSvg } from '../client/src/lib/tiling-svg';

interface Env {
  RATE_LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const parameters = new Set([
  'format', 'width', 'height', 'tiling', 'zoom', 'panX', 'panY',
  'colorScheme', 'showGridLines', 'tileSize', 'rotation', 'tileSpacing',
  'truncationLevel', 'triangleType', 'hexOrientation', 'penroseType',
  'iterations', 'snubChirality',
]);
let initialized: Promise<void> | undefined;

function initialize(): Promise<void> {
  if (!initialized) {
    initialized = Promise.all([initWasm(resvgWasm), initJpeg(jpegWasm)]).then(() => undefined);
  }
  return initialized;
}

function error(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== '/wallpaper') return error('Not found', 404);
    if (request.method !== 'GET') return error('Only GET is supported', 405);

    const ip = request.headers.get('CF-Connecting-IP');
    if (!ip) return error('Client address is unavailable', 400);
    if (!(await env.RATE_LIMITER.limit({ key: ip })).success) return error('Rate limit exceeded', 429);

    for (const [key] of url.searchParams) {
      if (!parameters.has(key) || url.searchParams.getAll(key).length !== 1) {
        return error(`Unknown or repeated parameter: ${key}`, 400);
      }
    }

    const format = url.searchParams.get('format') ?? 'png';
    const width = Number(url.searchParams.get('width') ?? '1920');
    const height = Number(url.searchParams.get('height') ?? '1080');
    if (!['svg', 'png', 'jpeg'].includes(format)) return error('format must be svg, png, or jpeg', 400);
    if (!Number.isInteger(width) || !Number.isInteger(height) ||
        width < 1 || height < 1 || width > 3840 || height > 3840 || width * height > 3840 * 2160) {
      return error('Invalid dimensions; maximum area is 3840 × 2160', 400);
    }
    const { state, invalid } = readPermalink(url.search);
    if (invalid.length) return error(`Invalid parameters: ${invalid.join(', ')}`, 400);
    const angle = state.rotation * Math.PI / 180;
    const worldWidth = (Math.abs(width * Math.cos(angle)) + Math.abs(height * Math.sin(angle))) / state.zoomLevel;
    const worldHeight = (Math.abs(width * Math.sin(angle)) + Math.abs(height * Math.cos(angle))) / state.zoomLevel;
    if (worldWidth * worldHeight / (state.tileSize ** 2) > 50000 ||
        Math.abs(state.panX) > 10000 || Math.abs(state.panY) > 10000) {
      return error('Settings exceed the rendering budget', 400);
    }

    const cache = await caches.open('tessela-wallpaper');
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
      const svg = renderTilingSvg(state.currentTiling, state, width, height);
      let body: BodyInit;
      let contentType: string;
      if (format === 'svg') {
        body = svg;
        contentType = 'image/svg+xml';
      } else {
        await initialize();
        const renderer = new Resvg(svg);
        const image = renderer.render();
        try {
          if (format === 'png') {
            body = image.asPng();
            contentType = 'image/png';
          } else {
            const pixels = new Uint8ClampedArray(image.pixels);
            body = await encodeJpeg({ data: pixels, width, height }, { quality: 90 });
            contentType = 'image/jpeg';
          }
        } finally {
          image.free();
          renderer.free();
        }
      }
      const response = new Response(body, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        },
      });
      ctx.waitUntil(cache.put(request, response.clone()));
      return response;
    } catch (cause) {
      console.error('Wallpaper rendering failed', cause);
      return error('Wallpaper rendering failed', 500);
    }
  },
};
