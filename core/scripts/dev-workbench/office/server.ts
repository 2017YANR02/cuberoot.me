import { randomUUID } from 'node:crypto';
import { constants, realpathSync } from 'node:fs';
import { lstat, open, readFile, realpath } from 'node:fs/promises';
import { createServer, type IncomingMessage } from 'node:http';
import { basename, join, resolve } from 'node:path';
import { build } from 'esbuild';
import sharp from 'sharp';
import { companyFiles, companyPrefix } from './company-files.ts';
import { openOffice } from './dispatch.ts';
import { openChannel } from './radio.ts';
import { exportRecording } from './radio-archive.ts';
import type { RadioAction } from './radio-model.ts';
import { workspaces } from './ledger.ts';
import { projectPath } from './activity-format.ts';
import type { OfficeAction, Preview } from './contract.ts';

const checkout = realpathSync(resolve(import.meta.dirname, '../../../..'));
const core = join(checkout, 'core');
const maxSize = 32 * 1024 * 1024;
const errors = new Set([
  'missing',
  'invalid',
  'badge_conflict',
  'discussion_relay',
  'discussion_empty',
  'chat_paused',
  'off_duty',
  'nudge_pending',
  'duplicate',
  'duplicate_name',
  'dependency',
  'private_input',
  'storage',
  'in_workflow',
  'revision',
  'workflow_name',
  'workflow_delegate',
  'codex_auth',
  'codex_limit',
  'codex_failed',
  'codex_busy',
  'codex_access',
  'codex_queue_missing',
  'codex_protocol',
  'codex_timeout',
  'codex_unavailable',
  'codex_uncertain',
]);

async function readBody<T = OfficeAction>(req: IncomingMessage): Promise<T> {
  const parts: Buffer[] = [];
  let n = 0;
  for await (const part of req) {
    n += part.length;
    if (n > 256 * 1024) throw Error('invalid');
    parts.push(part);
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString('utf8'));
  } catch {
    throw Error('invalid');
  }
}

// Files must be explicitly associated with this turn by the activity adapter.
// Never accept a filename or URL in the HTTP request.
async function artifact(root: string, item: Preview) {
  if (!/\.(png|jpe?g|webp)$/i.test(item.path) || projectPath(root, item.path) !== item.path) return;
  const file = resolve(root, item.path);
  if ((await realpath(file)) !== file) return;
  const info = await lstat(file);
  if (!info.isFile() || info.nlink !== 1 || info.size < 12 || info.size > maxSize) return;
  return { file, info };
}
async function verify(root: string, item: Preview) {
  const file = await artifact(root, item).catch(() => undefined);
  if (file) item.version = Math.trunc(file.info.mtimeMs);
  return !!file;
}
async function thumbnail(root: string, item: Preview, small = false) {
  const entry = await artifact(root, item);
  if (!entry) throw Error('missing');
  const { file, info } = entry;
  const stream = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await stream.stat();
    if (stat.ino !== info.ino || stat.dev !== info.dev || stat.size !== info.size || stat.nlink !== 1)
      throw Error('missing');
    const bytes = Buffer.alloc(stat.size);
    const { bytesRead } = await stream.read(bytes, 0, bytes.length, 0);
    const sig = bytes.subarray(0, 12).toString('hex');
    if (bytesRead !== bytes.length || !/^(89504e470d0a1a0a|ffd8ff|52494646.{8}57454250)/.test(sig))
      throw Error('missing');
    const source = sharp(bytes, { limitInputPixels: 48_000_000 }).rotate();
    return (
      small
        ? source.resize(208, 72, { fit: 'cover' })
        : source.resize(1800, 1350, { fit: 'inside', withoutEnlargement: true })
    )
      .webp({ quality: small ? 76 : 87 })
      .toBuffer();
  } finally {
    await stream.close();
  }
}

export async function bundleOfficeUI() {
  const { outputFiles } = await build({
    entryPoints: [join(import.meta.dirname, 'page.tsx')],
    bundle: true,
    platform: 'browser',
    format: 'esm',
    splitting: true,
    loader: { '.png': 'dataurl', '.svg': 'text' },
    alias: { '@/i18n/tr': join(import.meta.dirname, 'local.ts') },
    define: { 'process.env.NEXT_PUBLIC_SPACE_BLENDER': JSON.stringify('1') },
    write: false,
    outdir: 'office',
    target: 'es2022',
    jsx: 'automatic',
    minify: true,
    nodePaths: [join(core, 'packages/client/node_modules')],
    legalComments: 'inline',
  });
  return new Map(outputFiles.map((o) => ['/' + basename(o.path), o.contents]));
}

export async function createOfficeServer() {
  const files = await bundleOfficeUI();
  const company = companyFiles(core);
  const icon = await readFile(join(import.meta.dirname, 'icon.svg'));
  const foley = await readFile(join(import.meta.dirname, 'office-foley.wav'));
  const standaloneKey = randomUUID();
  // Keep permissions on the session, not the shared project scheduler.
  const embeddedKeys = new Map<string, string>();
  const offices = new Map<string, ReturnType<typeof openOffice>>();
  const channels = new Map<string, ReturnType<typeof openChannel>>();
  let available: ReturnType<typeof workspaces> | undefined;
  let changing = 0;
  let closed = false;
  const server = createServer({ maxHeaderSize: 16384, requestTimeout: 15000 }, async (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort;
    const origin = 'http://' + host;
    res.setHeader('Cache-Control', 'no-store');
    // WebKit sends Origin: null for same-site JSON POSTs under no-referrer.
    // Keep the exact Origin check and omit referrers on all external links.
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    );
    function json(status: number, value: unknown) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(value));
    }
    try {
      if (
        closed ||
        req.headers.host !== host ||
        req.socket.remoteAddress !== '127.0.0.1' ||
        (req.headers.origin && req.headers.origin !== origin)
      )
        return json(403, { error: 'forbidden' });
      const route = req.url ?? '/';
      if (req.method === 'GET' && route === '/') {
        // The Codex project can live outside the Dev app's code checkout. Map
        // only an unambiguous existing project name, never a supplied path.
        const project = req.headers['x-office-project'];
        let initial = 'local';
        let key: string = standaloneKey;
        if (project !== undefined) {
          const matches = (available ??= workspaces(checkout)).filter((p) => p.name === project);
          if (matches.length !== 1) return json(404, { error: 'missing' });
          initial = matches[0].id;
          key = embeddedKeys.get(initial) ?? randomUUID();
          embeddedKeys.set(initial, key);
          res.setHeader('X-Office-Project', matches[0].name);
        }
        const english =
          /^en\b/i.test(req.headers['accept-language'] ?? '') && !/zh/i.test(req.headers['accept-language'] ?? '');
        const html =
          '<!DOCTYPE html><html lang="' +
          (english ? 'en' : 'zh-Hans') +
          '"><head><meta charset="utf-8"><meta name="color-scheme" content="light dark">' +
          '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow">' +
          '<meta name="office-project" content="' +
          initial +
          '"><meta name="office-session" content="' +
          key +
          '"><title>' +
          (english ? 'AI Office' : 'AI 办公室') +
          ' — CubeRoot Dev</title>' +
          '<link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/page.css"><script type="module" src="/page.js"></script>' +
          '</head><body><main id="office"></main></body></html>';
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
        return;
      }
      if (req.method === 'GET' && route === '/icon.svg') {
        res.writeHead(200, { 'Content-Type': 'image/svg+xml' }).end(icon);
        return;
      }
      if (req.method === 'GET' && route === '/office-foley.wav') {
        res.writeHead(200, { 'Content-Type': 'audio/wav' }).end(foley);
        return;
      }
      const asset = files.get(route);
      if (req.method === 'GET' && asset) {
        res
          .writeHead(200, {
            'Content-Type': route.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8',
          })
          .end(asset);
        return;
      }
      if (
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') ||
        (req.method === 'POST' && (req.headers.origin !== origin || req.headers['content-type'] !== 'application/json'))
      ) {
        return json(403, { error: 'forbidden' });
      }
      if (req.method === 'GET' && route.startsWith(companyPrefix)) {
        try {
          await company(route, res);
        } catch {
          if (!res.headersSent) json(404, { error: 'missing' });
        }
        return;
      }
      const match =
        /^\/api\/([\w-]+)\/(state|threads|act|radio(?:\/[a-f0-9-]{36}(?:\/\d{1,10})?)?|(?:desk|history)\/[a-f0-9-]{36}|(?:image|screen)\/[a-f0-9-]{36}\/\d{1,16})$/.exec(
          route
        );
      if (!match) return json(404, { error: 'missing' });
      const [, project, request] = match;
      const session = req.headers['x-office-session'];
      const standalone = session === standaloneKey;
      if (!standalone && (!session || session !== embeddedKeys.get(project))) return json(403, { error: 'forbidden' });
      const roots = (available ??= workspaces(checkout));
      const workspace = roots.find((p) => p.id === project);
      if (!workspace || realpathSync(workspace.root) !== workspace.root) return json(404, { error: 'missing' });
      let office = offices.get(project);
      if (!office) {
        office = openOffice(
          workspace,
          join(checkout, '.local-data/agent-office'),
          roots.map(({ id, name }) => ({ id, name }))
        );
        offices.set(project, office);
      }
      if (request === 'radio' || request.startsWith('radio/')) {
        let channel = channels.get(project);
        if (!channel) {
          channel = openChannel(
            join(checkout, '.local-data/agent-office'),
            workspace.root,
            workspace.root === checkout,
            office.isPaused
          );
          channels.set(project, channel);
        }
        if (req.method === 'POST' && request === 'radio') {
          changing++;
          try {
            const action = await readBody<RadioAction>(req);
            if (action?.type === 'changes') return json(200, channel.changes(action.id));
            if (action?.type === 'export') {
              const records = channel.recorded(action.id, action.playlist);
              return json(200, { path: await exportRecording(join(checkout, '.local-data/agent-office'), records) });
            }
            return json(200, channel.act(action));
          } finally {
            changing--;
          }
        }
        if (req.method !== 'GET') return json(405, { error: 'invalid' });
        const [, id, revision] = request.split('/');
        if (!revision) return json(200, channel.snapshot(id));
        const controller = new AbortController();
        res.once('close', () => controller.abort());
        const snapshot = await channel.after(id, Number(revision), controller.signal);
        if (!res.destroyed) json(200, snapshot);
        return;
      }
      if (req.method === 'POST' && request === 'act') {
        changing++;
        try {
          await office.act(await readBody(req));
          return json(200, { ok: true });
        } finally {
          changing--;
        }
      }
      if (req.method !== 'GET') return json(405, { error: 'invalid' });
      if (request === 'state') {
        const data = office.snapshot();
        data.channel = channels.get(project)?.active;
        await Promise.all(
          data.members.map(async (m) => {
            if (m.screen && !(await verify(workspace.root, m.screen))) delete m.screen;
          })
        );
        return json(200, standalone ? data : { ...data, projects: [data.project] });
      }
      if (request === 'threads') return json(200, office.desktopThreads());
      const [kind, id, stamp] = request.split('/');
      if (kind === 'history') return json(200, office.history(id));
      const detail = office.detail(id);
      if (!detail) return json(404, { error: 'missing' });
      if (kind === 'desk') {
        await Promise.all(detail.previews.map((item) => verify(workspace.root, item)));
        detail.previews = detail.previews.filter((img) => img.version !== undefined);
        return json(200, detail);
      }
      const item = detail.previews.find((p) => p.ordinal === Number(stamp));
      if (!item) return json(404, { error: 'missing' });
      const image = await thumbnail(workspace.root, item, kind === 'screen').catch(() => null);
      if (!image) return json(404, { error: 'missing' });
      res.writeHead(200, { 'Content-Type': 'image/webp' }).end(image);
    } catch (err) {
      const code = err instanceof Error && errors.has(err.message) ? err.message : 'unavailable';
      if (!res.headersSent) json(code === 'unavailable' ? 503 : 400, { error: code });
      else res.end();
    }
  });
  return {
    server,
    busy: () =>
      changing > 0 || [...offices.values()].some((o) => o.busy()) || [...channels.values()].some((c) => c.active),
    close() {
      closed = true;
      for (const channel of channels.values()) channel.close();
      channels.clear();
      for (const o of offices.values()) o.close();
      offices.clear();
    },
  };
}
