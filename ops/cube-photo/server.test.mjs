import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import sharp from 'sharp';
import { loadDetector, photoServer } from './dist/server.mjs';

const origin = 'https://www.cuberoot.me';
const route = '/v1/alg/photo/detect';
const webp = await sharp({ create: { width: 64, height: 48, channels: 3, background: '#369' } }).webp().toBuffer();
const post = (body = webp, type = 'image/webp') => ({
  method: 'POST', headers: { origin, 'Content-Type': type }, body,
});
const found = { box: [1, 2, 62, 46], stickers: [{ x: 30, y: 12, score: .96, color: 'red' }] };

async function serve(t, probe) {
  const server = photoServer({ probe });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  const url = 'http://127.0.0.1:' + server.address().port;
  return (options, path = route) => fetch(url + path, options);
}

test('only returns detector coordinates and colors for a small raster', async t => {
  const request = await serve(t, async image => {
    assert.equal(image.width, 64);
    assert.equal(image.data.length, 64 * 48 * 4);
    return { ...found, landmarks: 5, data: image.data };
  });
  const preflight = await request({ method: 'OPTIONS', headers: { origin, 'Access-Control-Request-Method': 'POST' } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
  assert.equal(preflight.headers.get('access-control-allow-credentials'), null);
  const response = await request(post());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), found);
  assert.deepEqual(await (await request({}, '/healthz')).json(), { ready: true });
});

test('rejects foreign pages, non-raster, mismatched, malformed and large input before inference', async t => {
  let calls = 0;
  const request = await serve(t, async () => { calls++; return found; });
  assert.equal((await request({ method: 'OPTIONS', headers: { origin: 'https://other.invalid' } })).status, 403);
  assert.equal((await request(post(webp, 'image/svg+xml'))).status, 415);
  assert.equal((await request(post(webp, 'image/jpeg'))).status, 400);
  assert.equal((await request(post(Buffer.from('<svg/>'), 'image/png'))).status, 400);
  assert.equal((await request(post(webp.subarray(0, 16)))).status, 400);
  assert.equal((await request(post(Buffer.alloc(512 * 1024 + 1)))).status, 413);
  const wide = await sharp(webp).resize(641, 32, { fit: 'fill' }).png().toBuffer();
  assert.equal((await request(post(wide, 'image/png'))).status, 400);
  assert.equal(calls, 0);
});

test('a cancelled request holds the native slot until inference ends', async t => {
  const start = Promise.withResolvers(), finish = Promise.withResolvers();
  let calls = 0;
  const request = await serve(t, async () => { calls++; start.resolve(); await finish.promise; return found; });
  const controller = new AbortController();
  const first = request({ ...post(), signal: controller.signal });
  await start.promise;
  controller.abort();
  await assert.rejects(first, { name: 'AbortError' });
  const second = await request(post());
  assert.equal(second.status, 503);
  assert.equal(second.headers.get('retry-after'), '2');
  assert.equal(calls, 1);
  finish.resolve();
  assert.equal((await request(post())).status, 200);
});

test('an inference error does not leak details or consume the next slot', async t => {
  let fail = true;
  const request = await serve(t, async () => {
    if (fail) throw Error('private data');
    return { box: null, stickers: [], landmarks: 0 };
  });
  const res = await request(post());
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { error: 'unavailable' });
  fail = false;
  assert.deepEqual(await (await request(post())).json(), { box: null, stickers: [] });
});

test('CPU runtime opens the pinned models and accepts a frame', { skip: !process.env.PHOTO_MODELS }, async () => {
  const detector = await loadDetector(process.env.PHOTO_MODELS);
  try {
    const result = await detector.probe({ width: 640, height: 480, data: new Uint8ClampedArray(640 * 480 * 4) });
    assert.deepEqual(result.stickers, []);
  } finally { await detector.close(); }
});
