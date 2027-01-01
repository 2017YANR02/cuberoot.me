/** Browser host for a single review worker. Only the selected camera frames
 * and this invocation's own outputs live here. Never persist source data. */
import Hash from 'next/dist/compiled/hash.js/sha256/256.js';
import patterns from './catalog.txt';

const files = new Map();
const heads = new Map();
const threads = new Set();
let preview;
export const catalog = '/job/catalog.txt';
export const executable = '/job/sparse-tracker.wasm';
export function assert(value, message = 'Invalid four-layer observation') {
  if (!value) throw new Error(message);
}
assert.equal = (a, b, why) => assert(Object.is(a, b), why);
assert.notEqual = (a, b, why) => assert(!Object.is(a, b), why);
assert.match = (a, re, why) => assert(re.test(a), why);
assert.deepEqual = (a, b, why) => {
  if (Object.is(a, b)) return;
  assert(a && b && a.constructor === b.constructor, why);
  if (ArrayBuffer.isView(a) || Array.isArray(a)) {
    assert(a.length === b.length, why);
    for (let i = 0; i < a.length; i++) assert.deepEqual(a[i], b[i], why);
  } else {
    assert(typeof a === 'object' && Object.keys(a).length === Object.keys(b).length, why);
    for (const key of Object.keys(a)) assert.deepEqual(a[key], b[key], why);
  }
};
export const signature = (bytes, encoding = 'base64') => encoding === 'hex'
  ? Array.from(bytes, v => v.toString(16).padStart(2, '0')).join('')
  : btoa(String.fromCharCode(...bytes));
export const sha = data => new Hash().update(data).digest('hex');

// Only absolute, generated job paths reach the Rust reader.
const join = (...parts) => new URL(parts.join('/'), 'https://job.invalid/').pathname;
export const path = {
  join, resolve: join, basename: file => file.slice(file.lastIndexOf('/') + 1),
  dirname: file => file.slice(0, file.lastIndexOf('/')),
};
export const fs = {
  mkdirSync(dir) { assert(dir.startsWith('/job/')); },
  mkdtempSync(prefix) {
    assert(prefix.startsWith('/job/'));
    return prefix + crypto.randomUUID();
  },
  rmSync(file, { recursive } = {}) {
    files.delete(file);
    if (recursive)
      for (const f of files.keys()) if (f.startsWith(file + '/')) files.delete(f);
  },
  copyFileSync(from, to) { files.set(to, fs.readFileSync(from)); },
  existsSync(file) { return files.has(file); },
  writeFileSync(file, data) { files.set(file, data); },
  readFileSync(file) {
    assert(files.has(file), 'Missing observation ' + file);
    return files.get(file);
  },
};
export const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data));
export const read = file => JSON.parse(fs.readFileSync(file));
export const opening = (root, name) => heads.get(path.join(root, name));
export function saveView(root, name, frames, binary, info) {
  const base = path.join(root, name);
  heads.set(base, frames.slice(0, 126));
  files.set(base + '.bin', binary);
  write(base + '.json', info);
}
export async function prepare(onPreview) {
  assert(!files.size, 'Review worker already in use');
  preview = onPreview;
  const response = await fetch(new URL('sparse-tracker.wasm', import.meta.url));
  if (!response.ok) throw Error('Missing four-layer WASM');
  files.set(executable, new Uint8Array(await response.arrayBuffer()));
  files.set(catalog, patterns);
}
export function dispose() {
  preview = undefined;
  for (const thread of threads) thread.terminate();
  threads.clear();
  files.clear();
  heads.clear();
}

// Each Rust invocation owns its static options and search history. Only pass
// the selected view's immutable pages and the small files named on argv.
export async function run(program, args, { env } = {}) {
  const reverse = program === '/job/sparse-reverse.wasm';
  assert(program === executable || reverse);
  const inputs = [...new Set([...args, env?.GUIDE])].filter(item => files.has(item)).map(file => [file, files.get(file)]);
  const worker = new Worker(new URL('sparse-side.mjs', import.meta.url), { type: 'module' });
  threads.add(worker);
  try {
    const result = await new Promise((resolve, reject) => {
      worker.onerror = worker.onmessageerror = () => reject(Error('Four-layer reader stopped'));
      worker.onmessage = ({ data }) => {
        if (!data.preview) return resolve(data);
        // Show a continuous pass rather than interleaving concurrent tracks.
        if (threads.values().next().value === worker)
          preview?.(args[2], args[7] === 'reverse', data.preview);
      };
      worker.postMessage({ binary: files.get(program), reverse, env, inputs, args });
    });
    if (result.code !== 0) throw Object.assign(Error('Four-layer reader failed'), { stderr: result.stderr });
    for (const [name, data] of result.outputs) files.set(name, data);
    return { stdout: result.stdout, stderr: result.stderr };
  } finally {
    worker.terminate();
    threads.delete(worker);
  }
}
