import { build } from 'esbuild';
import { randomUUID } from 'node:crypto';
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { radioActive, type RadioRoom } from './radio-model.ts';
import { checked } from './radio-tools.ts';

// Produce a portable, read-only copy. No live session key, remote resources,
// workspace metadata or model operations belong in an exported replay.
async function player() {
  const { outputFiles } = await build({
    entryPoints: [join(import.meta.dirname, 'RadioArchive.tsx')],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    jsx: 'automatic',
    minify: true,
    alias: { '@/i18n/tr': join(import.meta.dirname, 'local.ts') },
    nodePaths: [resolve(import.meta.dirname, '../../../packages/client/node_modules')],
    loader: { '.png': 'dataurl', '.svg': 'dataurl' },
    define: { localStorage: 'archivePrefs', 'process.env.NODE_ENV': '"production"' },
    write: false,
    outdir: 'replay',
    legalComments: 'inline',
  });
  return {
    css: outputFiles.find((o) => o.path.endsWith('.css'))!.text,
    js: outputFiles.find((o) => o.path.endsWith('.js'))!.text,
  };
}
let bundle: ReturnType<typeof player> | undefined;
export async function recording(rooms: RadioRoom[]) {
  checked(rooms.length && rooms.every((r) => !radioActive(r.status) && r.endedAt));
  const { js, css } = await (bundle ??= player().catch((err) => {
    bundle = undefined;
    throw err;
  }));
  // JSON is inert and cannot terminate its script element.
  const payload = JSON.stringify(rooms).replaceAll('<', '\\u003c');
  const language = rooms[0].language;
  const csp =
    "default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; connect-src 'none'";
  return (
    '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="office-session" content=""><meta name="color-scheme" content="light dark"><meta http-equiv="Content-Security-Policy" content="' +
    csp +
    '"><title>AI Office</title><style>' +
    css +
    '</style></head><body><main id="office"></main><script type="application/json" id="recording">' +
    payload +
    '</script><script>const archivePrefs={getItem(k){return k==="office.lang"?' +
    JSON.stringify(language) +
    ':null},setItem(){},removeItem(){}};' +
    js.replace(/<\/script/gi, '<\\/script') +
    '</script></body></html>'
  );
}
export async function exportRecording(directory: string, rooms: RadioRoom[]) {
  const html = await recording(rooms);
  const folder = join(directory, 'replays');
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  checked(realpathSync(folder) === folder, 'storage');
  const path = join(
    folder,
    'office-' + new Date(rooms[0].startedAt).toISOString().slice(0, 10) + '-' + randomUUID().slice(0, 8) + '.html'
  );
  writeFileSync(path, html, { flag: 'wx', mode: 0o600 });
  return path;
}
