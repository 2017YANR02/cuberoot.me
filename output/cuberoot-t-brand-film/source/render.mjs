// Render the film frame by frame in headless Chrome (GPU), then encode with FFmpeg.
//   node render.mjs                 → full film (frames + score + MP4)
//   node render.mjs --stills 0.5,2  → only PNG stills at the given seconds (review)
import { createServer } from 'node:http';
import { readFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join, extname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { W, H, FPS, DURATION } from './timeline.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');
const outDir = resolve(here, '..');
const require = createRequire(join(repo, 'core/packages/client/package.json'));
const { chromium } = require('@playwright/test');
const frames = join(repo, '.tmp/cache/cuberoot-t-film-frames');
const stillsDir = join(repo, '.tmp/png/cuberoot-t-film');
const args = process.argv.slice(2);
const stills = args.includes('--stills') ? args[args.indexOf('--stills') + 1].split(',').map(Number) : null;

// Only the film and its browser dependencies are served on the preview port.
const filmAssets = new Set([
  ...['film.html', 'film.js', 'timeline.mjs', 'score.wav'].map(name => '/output/cuberoot-t-brand-film/source/' + name),
  '/core/packages/client/public/fonts/inter-latin-500-normal.woff2',
  '/core/packages/client/public/icons/CubeRoot-lockup.svg',
]);
const threeModule = /^\/core\/packages\/client\/node_modules\/three\/(?:build|examples\/jsm)\/(?:[\w-]+\/)*[\w.-]+\.js$/;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  let path;
  try { path = new URL(req.url, 'http://localhost').pathname; }
  catch { res.writeHead(400).end(); return; }
  if (!filmAssets.has(path) && !threeModule.test(path)) { res.writeHead(404).end(); return; }
  const file = join(repo, path);
  let body;
  try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }).end(body);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/output/cuberoot-t-brand-film/source/film.html?render`;

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
try {
  await page.goto(url);
  await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
  await page.evaluate(() => window.ready);
  const stage = page.locator('#stage');
  if (stills) {
    await mkdir(stillsDir, { recursive: true });
    for (const t of stills) {
      await page.evaluate(t => window.renderAt(t), t);
      await stage.screenshot({ path: join(stillsDir, `t${t.toFixed(3)}.png`) });
      console.log('still', t);
    }
  } else {
    await rm(frames, { recursive: true, force: true }); await mkdir(frames, { recursive: true });
    const total = Math.round(DURATION * FPS), t0 = Date.now();
    for (let f = 0; f < total; f++) {
      await page.evaluate(t => window.renderAt(t), f / FPS);
      await stage.screenshot({ path: join(frames, `f${String(f).padStart(4, '0')}.png`) });
      if (f % 24 === 0) console.log(`frame ${f}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }
} finally { await browser.close(); server.close(); }

if (!stills) {
  const wav = join(here, 'score.wav');
  let r = spawnSync('node', [join(here, 'music.mjs'), wav], { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
  const mp4 = join(outDir, '魔方根-T-品牌宣传片-15s-1080p.mp4');
  r = spawnSync('ffmpeg', ['-y', '-framerate', String(FPS), '-i', join(frames, 'f%04d.png'), '-i', wav,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-tune', 'grain',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-t', String(DURATION), '-movflags', '+faststart', mp4], { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
  spawnSync('ffmpeg', ['-y', '-i', join(frames, 'f0335.png'), join(outDir, '封面.png')], { stdio: 'ignore' });
  console.log('done →', mp4);
}
