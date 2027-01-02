import { once } from 'node:events';
import { createReadStream, readFileSync, realpathSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';

const assets = resolve(import.meta.dirname, '../../public/vendor/video-recon');

// Chromium can load nested workers outside Playwright's route interception.
// Expose only the worker build manifest and its model on an ephemeral loopback
// port. The input file always stays in the browser file picker.
export async function withReviewAssets<T>(bundle: string, run: (origin: string) => Promise<T>): Promise<T> {
  const files = new Map<string, string>();
  const runtime: string[] = JSON.parse(readFileSync(join(assets, 'workers/assets.json'), 'utf8'));
  const { bbox } = JSON.parse(readFileSync(join(assets, 'models/detector.json'), 'utf8'));
  for (const name of [...runtime, 'models/' + bbox.file]) {
    const file = realpathSync(join(assets, name));
    if (!file.startsWith(assets + '/')) throw Error('Invalid review asset');
    files.set('/vendor/video-recon/' + name, file);
  }
  const server = createServer((req, res) => {
    const file = files.get(req.url ?? '');
    if (req.method !== 'GET' || req.headers.host !== host || (!file && req.url !== '/' && req.url !== '/review.js')) {
      res.writeHead(404).end();
      return;
    }
    res.setHeader('Content-Security-Policy',
      "default-src 'none'; connect-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; media-src blob:");
    if (!file) {
      if (req.url === '/') res.writeHead(200, { 'Content-Type': 'text/html' })
        .end('<input type="file"><script src="/review.js"></script>');
      else res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(bundle);
      return;
    }
    res.setHeader('Content-Type', file.endsWith('js') ? 'text/javascript' :
      file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream');
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw Error('Missing local review address');
  const host = '127.0.0.1:' + address.port;
  try {
    return await run('http://' + host);
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
