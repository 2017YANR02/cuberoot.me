// Local only. Requires Chrome, ffmpeg and the simulator hand assets. No media is uploaded.
// TAKE contains clip (serialized synchronized manual 222/333/444 Clip, source.file.name),
// tableKey and optional readyAt/pickup/release/impact seconds, grips (zero-based move indices
// for left home resets) and accents ([start seconds, duration seconds, direction]).
// An optional header { year, competition, event, round } replaces the short-name
// label and signature. Put CubeRoot-mark.svg and the official CubeRoot-en.svg
// next to TAKE in assets/. The existing flag and name must fit the first header.left pixels (default 302).
// BASE supplies the matching live footage, captions and mix. Preview renders JPEGs only.
// node render.mjs TAKE.json BASE.mp4 OUT.mp4 [preview frame numbers...]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, statSync, mkdirSync, mkdtempSync, existsSync } from 'node:fs';
import { join, resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { instrument } from './scene.mjs';

const here = dirname(fileURLToPath(import.meta.url)),
  client = resolve(here, '../..');
const root = resolve(client, '../../..'),
  assets = join(client, 'public');
const [config, base, out, ...preview] = process.argv.slice(2);
if (!out) throw Error('Expected TAKE.json BASE.mp4 OUT.mp4 [frame numbers...]');
if (!preview.length && existsSync(out)) throw Error('Output already exists');
const take = JSON.parse(readFileSync(config, 'utf8'));
const left = take.header?.left ?? 302;
if (!Number.isInteger(left) || left < 0 || left > 700 || left % 2) throw Error('Invalid header offset');
const [video] = JSON.parse(
  execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_streams', '-of', 'json', base]),
).streams;
// Render native 60 fps motion. A 30 fps recording keeps its original frame cadence.
const fps = 60;
const count = Number(video.nb_frames) * (video.avg_frame_rate === '30/1' ? 2 : 1);
if (
  video.width !== 1080 ||
  video.height !== 1920 ||
  !['30/1', '60/1'].includes(video.avg_frame_rate) ||
  !Number.isInteger(count) ||
  count < 1
)
  throw Error('Expected a 1080x1920 30/60 fps single-solve film');
const frames = preview.length ? preview.map(Number) : Array.from({ length: count }, (_, i) => i);
if (frames.some((i) => !Number.isInteger(i) || i < 0 || i >= count)) throw Error('Invalid preview frame');
const temp = join(root, '.tmp/scratch');
mkdirSync(temp, { recursive: true });
const dir = mkdtempSync(join(temp, 'round-hands-'));
console.log(dir);
const bundle = await build({
  absWorkingDir: client,
  entryPoints: [join(here, 'frame.js')],
  tsconfig: 'tsconfig.json',
  define: { 'process.env': '{}', 'process.env.NODE_ENV': '"production"' },
  bundle: true,
  platform: 'browser',
  format: 'esm',
  outfile: 'offline.js',
  write: false,
  loader: { '.svg': 'dataurl', '.wasm': 'file' },
  plugins: [
    {
      name: 'offline-film',
      setup(build) {
        build.onLoad({ filter: /video-tools\/round\/scene\.ts$/ }, ({ path }) => ({
          contents: instrument(readFileSync(path, 'utf8')),
          loader: 'ts',
        }));
      },
    },
  ],
});
const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
});
try {
  const page = await browser.newPage();
  const origin = 'http://127.0.0.1:3000';
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== origin && u.origin !== 'https://static.cuberoot.me') return r.abort();
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html', body: '<body></body>' });
    const f = resolve(assets, '.' + decodeURIComponent(u.pathname));
    if (f.startsWith(assets + sep) && statSync(f, { throwIfNoEntry: false })?.isFile())
      return r.fulfill({ path: f });
    return r.fulfill({ status: 404, body: 'missing' });
  });
  page.on('pageerror', (e) => console.error(e.stack));
  await page.goto(origin);
  await page.addScriptTag({
    type: 'module',
    content: bundle.outputFiles.find((f) => f.path.endsWith('offline.js')).text,
  });
  await page.evaluate((data) => window.prepare(data), take);
  if (take.header) {
    const svg = (file) =>
      'data:image/svg+xml;base64,' +
      readFileSync(join(dirname(config), 'assets', file + '.svg')).toString('base64');
    const strip = await page.evaluate(
      async ({ header, mark, type, left }) => {
        const load = async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          return img;
        };
        const canvas = document.createElement('canvas');
        canvas.width = 1080 - left;
        canvas.height = 114;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fafafa';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const { year, competition, event, round } = header;
        if (!/^\d{4}$/.test(String(year)) || !competition) throw Error('Expected competition name and year');
        const title = [
          competition.includes(String(year)) ? competition : year + ' ' + competition,
          event,
          round,
        ]
          .filter(Boolean)
          .join('  ');
        const available = canvas.width - 348;
        let size = 33;
        ctx.fillStyle = '#5f5f5f';
        ctx.textBaseline = 'middle';
        do {
          ctx.font = '500 ' + size-- + 'px system-ui';
        } while (ctx.measureText(title).width > available && size >= 24);
        if (ctx.measureText(title).width > available)
          throw Error('Title is too long for the single-line strip');
        ctx.fillText(title, 15, 58);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(await load(mark), canvas.width - 314, 35, 78, (78 * 392.99) / 686.92);
        ctx.drawImage(await load(type), canvas.width - 223, 45, 183, (183 * 107) / 873);
        return canvas.toDataURL();
      },
      { header: take.header, left, mark: svg('CubeRoot-mark'), type: svg('CubeRoot-en') },
    );
    writeFileSync(join(dir, 'strip.png'), Buffer.from(strip.split(',')[1], 'base64'));
  }
  for (const i of frames) {
    const jpeg = await page.evaluate((seconds) => window.getFrame(seconds), i / fps);
    writeFileSync(join(dir, i + '.jpg'), Buffer.from(jpeg.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
}
if (!preview.length) {
  const top = take.header
    ? `[0:v]fps=60,crop=1080:932:0:0[upper];[upper][2:v]overlay=${left}:0[top];`
    : '[0:v]fps=60,crop=1080:932:0:0[top];';
  const filter =
    top +
    '[1:v]scale=1080:988:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p[bottom];[top][bottom]vstack=inputs=2:shortest=1[out]';
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-n',
      '-i',
      base,
      '-framerate',
      String(fps),
      '-i',
      join(dir, '%d.jpg'),
      ...(take.header ? ['-i', join(dir, 'strip.png')] : []),
      '-filter_complex',
      filter,
      '-map',
      '[out]',
      '-map',
      '0:a:0',
      '-c:v',
      'libx264',
      '-crf',
      '15.5',
      '-preset',
      'fast',
      '-threads',
      '6',
      '-pix_fmt',
      'yuv420p',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-colorspace',
      'bt709',
      '-c:a',
      'copy',
      '-movflags',
      '+faststart',
      out,
    ],
    { stdio: 'inherit' },
  );
}
