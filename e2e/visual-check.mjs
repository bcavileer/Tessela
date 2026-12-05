#!/usr/bin/env node
/**
 * Visual smoke test: boots the dev server, loads the app in headless
 * Chromium, and verifies every tiling pattern renders (non-blank canvas)
 * plus key interactions: pattern parameter changes re-render, far panning
 * never blanks the canvas, and deep zoom-out still fills the viewport.
 *
 * Usage: npm run test:e2e   (screenshots land in e2e/screenshots/)
 */
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, 'screenshots');
fs.mkdirSync(OUT, { recursive: true });

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}/`;

const PATTERNS = [
  'Square Tiling',
  'Triangular Tiling',
  'Hexagonal Tiling',
  'Truncated Square',
  'Trihexagonal',
  'Truncated Hexagonal',
  'Snub Square',
  'Penrose Tiling',
  'Ammann-Beenker',
];

let failures = 0;
function check(ok, label) {
  console.log(`${ok ? '  ✓' : '  ✗ FAIL'} ${label}`);
  if (!ok) failures++;
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

/** Sample canvas pixels and measure how much is non-background. */
async function canvasStats(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let colored = 0;
    let total = 0;
    const colors = new Set();
    for (let i = 0; i < data.length; i += 4 * 97) {
      total++;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      colors.add((r << 16) | (g << 8) | b);
      // Background is #f9fafb / white-ish.
      if (!(r > 240 && g > 240 && b > 240)) colored++;
    }
    return { coloredFraction: colored / total, distinctColors: colors.size };
  });
}

async function selectPattern(page, name) {
  await page.getByRole('button', { name: new RegExp(`^${name}`, 'i') }).first().click();
  await page.waitForTimeout(900);
}

async function main() {
  console.log('Starting dev server...');
  const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], {
    cwd: path.join(__dirname, '..'),
    stdio: 'ignore',
    detached: true, // own process group so we can kill the whole tree
  });

  try {
    if (!(await waitForServer(BASE_URL))) {
      throw new Error('dev server did not start');
    }

    const browser = await chromium.launch();
    const page = await browser.newPage({
      viewport: { width: 1400, height: 900 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    console.log('Shareable links:');
    await selectPattern(page, 'Square Tiling');
    await page.waitForFunction(() => new URLSearchParams(location.search).get('tiling') === 'square');
    check(true, 'changing a control updates the address bar');
    await page.goto(`${BASE_URL}?tiling=hexagonal&hexOrientation=flat&zoom=1.5&panX=42&panY=-17&colorScheme=sunset&other=keep`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const originalCanvas = await page.locator('canvas').evaluate((canvas) => canvas.toDataURL());
    await page.getByRole('button', { name: 'Copy Link' }).click();
    await page.screenshot({ path: path.join(OUT, 'share-link.png') });
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    check(new URL(copied).searchParams.get('other') === 'keep', 'copy preserves unrelated parameters');
    await page.goto(copied, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const restoredCanvas = await page.locator('canvas').evaluate((canvas) => canvas.toDataURL());
    check(originalCanvas === restoredCanvas, 'copied link restores the same canvas at the same viewport size');
    await page.evaluate(() => {
      history.pushState(null, '', '?tiling=square');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.getByRole('heading', { name: 'Square Tiling' }).waitFor();
    await page.goBack();
    await page.getByRole('heading', { name: 'Hexagonal Tiling' }).waitFor();
    check(true, 'same-document browser back restores previous link');
    await page.goto(`${BASE_URL}?tiling=square&zoom=bad`, { waitUntil: 'networkidle' });
    check(await page.getByText('Some link settings were invalid', { exact: true }).isVisible(), 'invalid values produce a warning');
    check(await page.getByRole('heading', { name: 'Square Tiling' }).isVisible(), 'valid settings still apply');
    await page.goBack({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    check(await page.getByRole('heading', { name: 'Hexagonal Tiling' }).isVisible(), 'browser back restores previous link');
    await page.waitForFunction(async () =>
      navigator.serviceWorker.controller && await caches.match(location.href, { ignoreSearch: true })
    );
    await page.context().setOffline(true);
    try {
      await page.goto(`${BASE_URL}?tiling=triangular&offline=uncached`, { waitUntil: 'load' });
      check(await page.getByRole('heading', { name: 'Triangular Tiling' }).isVisible(), 'a new link opens offline after the app is cached');
    } finally {
      await page.context().setOffline(false);
    }

    console.log('Rendering all patterns:');
    for (const name of PATTERNS) {
      await selectPattern(page, name);
      const stats = await canvasStats(page);
      const slug = name.toLowerCase().replace(/\s+/g, '-');
      await page.screenshot({ path: path.join(OUT, `${slug}.png`) });
      check(
        stats && stats.coloredFraction > 0.5,
        `${name} renders (${Math.round((stats?.coloredFraction ?? 0) * 100)}% coverage)`
      );
    }

    console.log('Pattern parameter changes re-render:');
    await selectPattern(page, 'Hexagonal Tiling');
    const before = await page.screenshot();
    const combo = page.getByRole('combobox').first();
    await combo.click();
    await page.waitForTimeout(300);
    await page.getByRole('option', { name: /flat/i }).first().click();
    await page.waitForTimeout(1200);
    const after = await page.screenshot({ path: path.join(OUT, 'hex-flat.png') });
    check(!before.equals(after), 'hex orientation change updates the canvas');

    console.log('Far panning never blanks the canvas:');
    const canvas = page.locator('canvas').first();
    const box = await canvas.boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    for (let i = 0; i < 10; i++) {
      await page.mouse.move(cx + 300, cy);
      await page.mouse.down();
      await page.mouse.move(cx - 300, cy + 100, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(800);
    const panStats = await canvasStats(page);
    await page.screenshot({ path: path.join(OUT, 'pan-far.png') });
    check(
      panStats.coloredFraction > 0.5,
      `canvas still filled after far pan (${Math.round(panStats.coloredFraction * 100)}%)`
    );

    console.log('Deep zoom-out still fills the viewport:');
    const zoomSlider = page.getByRole('slider').nth(0);
    await zoomSlider.focus();
    for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(1500);
    const zoomStats = await canvasStats(page);
    await page.screenshot({ path: path.join(OUT, 'zoom-out.png') });
    check(
      zoomStats.coloredFraction > 0.5,
      `viewport filled at minimum zoom (${Math.round(zoomStats.coloredFraction * 100)}%)`
    );

    check(pageErrors.length === 0, `no page errors (${pageErrors.length})${pageErrors[0] ? ': ' + pageErrors[0] : ''}`);

    await browser.close();
  } finally {
    // Kill the entire process group (npx spawns vite as a child).
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      server.kill();
    }
  }

  console.log(failures === 0 ? '\nAll visual checks passed.' : `\n${failures} check(s) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
