/**
 * Launch the unmodified Humanoit editor with a private CubeRoot preview.
 * From the CubeRoot checkout with the local editor and asset packs installed:
 * node core/packages/client/scripts/humanoit-studio.mts .local-data/humanoit
 * Put a Humanoit T-pose "Rigged model" export at <directory>/cuberoot.glb.
 * Open http://127.0.0.1:3000/zh/sim?puzzle=3&humanoit=studio in development.
 */
import { createReadStream } from 'node:fs';
import { lstat, readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const bridge = await readFile(new URL('./humanoit-bridge.js', import.meta.url), 'utf8');
const base = resolve(process.argv[2]);
const editor = join(base, 'editor');
process.env.HUMANOIT_EPIC_ROOT = join(base, 'packages');
process.env.HUMANOIT_PACKAGES_ROOT = join(base, 'private');
process.env.FORMA_NEDO_HOME = join(base, 'cloth');
// Keep the editor's fixed ~/Humanoit/PrivateAssets/Speech location private
// to this process, as well as projects, optional tools and speech weights.
process.env.HOME = join(base, 'home');
process.chdir(editor);
const require = createRequire(join(editor, 'package.json'));
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href);
const server = await createServer({
  mode: 'backend',
  server: { host: '127.0.0.1', port: 5848, strictPort: true, fs: {allow: [editor]}, cors: false },
  plugins: [{
    name: 'cuberoot-studio-preview',
    transformIndexHtml() {
      return [{tag:'script', attrs:{type:'module'}, children: bridge, injectTo:'body'}];
    },
    configureServer(vite: {middlewares: {use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void}}) {
      vite.middlewares.use(async (req, res, next) => {
        if (req.url === '/cuberoot-bridge' && req.method === 'GET') {
          res.writeHead(200, {'Content-Type':'text/html', 'Cache-Control':'no-store',
            'Content-Security-Policy':'frame-ancestors http://127.0.0.1:3000 http://localhost:3000'});
          res.end(`<!doctype html><script>
            const origin = 'http://' + location.hostname + ':3000';
            const channel = new BroadcastChannel(location.hash.slice(1));
            channel.onmessage = ({data}) => {
              if (data?.type !== 'cuberoot:rigged-model' || !(data.bytes instanceof ArrayBuffer)) return;
              parent.postMessage(data, origin, [data.bytes]);
            };
            addEventListener('message', e => {
              if (e.source === parent && e.origin === origin && ['received', 'rejected'].includes(e.data))
                channel.postMessage(e.data);
            });
          </script>`);
          return;
        }
        if (req.url !== '/cuberoot.glb') return next();
        const origin = req.headers.origin ?? '';
        if (req.method !== 'GET' || req.headers.host !== '127.0.0.1:5848' ||
            !/^http:\/\/(127\.0\.0\.1|localhost):3000$/.test(origin)) {
          res.writeHead(403).end();
          return;
        }
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Cache-Control', 'private, no-store');
        const path = join(base, 'cuberoot.glb');
        const file = await lstat(path).catch(() => null);
        if (!file?.isFile()) return res.writeHead(404).end();
        res.writeHead(200, {'Content-Type': 'model/gltf-binary', 'Content-Length': file.size});
        createReadStream(path).on('error', () => res.destroy()).pipe(res);
      });
    },
  }],
});
await server.listen();
server.printUrls();
