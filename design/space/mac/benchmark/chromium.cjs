// The Chromium leg reads the identical offline asset set over loopback.
const fs = require('node:fs'),
  p = require('node:path'),
  http = require('node:http');
const req = require('node:module').createRequire(p.resolve('core/packages/client/package.json'));
const ticket = require('node:crypto').randomUUID();
const { chromium } = req('@playwright/test');
const files = p.resolve(process.argv[3]),
  out = p.resolve(process.argv[2]);
fs.mkdirSync(out, { recursive: true });
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
  '.json': 'application/json',
};
const srv = http.createServer((r, b) => {
  if (
    r.method !== 'GET' ||
    r.headers['x-review'] !== ticket ||
    r.headers.host !== '127.0.0.1:' + srv.address().port
  ) {
    b.writeHead(404).end();
    return;
  }
  let f;
  try {
    f = decodeURI(r.url.split('?')[0]);
  } catch {
    b.writeHead(400).end();
    return;
  }
  if (f === '/zh/space') f = '/index.html';
  f = p.resolve(files, '.' + f);
  if (!f.startsWith(files + '/') || !fs.statSync(f, { throwIfNoEntry: false })?.isFile()) {
    b.writeHead(404).end();
    return;
  }
  b.writeHead(200, {
    'Content-Length': fs.statSync(f).size,
    'Content-Type': types[p.extname(f)] || 'application/octet-stream',
    'cache-control': 'no-store',
    Connection: 'close',
  });
  const s = fs.createReadStream(f);
  s.on('error', () => b.destroy());
  s.pipe(b);
  b.on('close', () => s.destroy());
});
(async () => {
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--use-angle=metal',
        '--ignore-gpu-blocklist',
        '--enable-gpu',
        '--enable-precise-memory-info',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
      ],
    });
    const page = await browser.newPage({
      viewport: { width: +(process.env.WIDTH || 1440), height: +(process.env.HEIGHT || 900) },
      deviceScaleFactor: 2,
      locale: 'zh-CN',
      extraHTTPHeaders: { 'X-Review': ticket },
      colorScheme: 'dark',
      serviceWorkers: 'block',
    });
    const origin = 'http://127.0.0.1:' + srv.address().port;
    await page.route(
      (u) => ['http:', 'https:'].includes(u.protocol) && u.origin !== origin,
      (r) => r.abort(),
    );
    await page.exposeFunction('logToDisk', (s) => {
      if (s.startsWith('data:')) fs.writeFileSync(p.join(out, 'measure.json'), s.slice(5));
      else console.log(s.slice(0, 400));
    });
    await page.addInitScript(() => {
      window.webkit = {
        messageHandlers: {
          review: {
            postMessage: (s) => {
              window.logToDisk(s);
              if (s === 'done') window.__done = true;
            },
          },
        },
      };
    });
    await page.addInitScript({ path: p.join(__dirname, 'route.js') });
    await page.goto(origin + '/zh/space?shanghai=northBund', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__done === true, null, { timeout: 120000 });
    await page.screenshot({ path: p.join(out, 'end.jpg'), quality: 96 });
  } finally {
    await browser?.close();
    srv.close();
  }
})();
