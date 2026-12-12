import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ort from 'onnxruntime-node';
import sharp from 'sharp';
import { createFrameDetector, defaultPoseModel, type ModelManifest, type RunModel } from '@cuberoot/shared/cube-photo/model';

const route = '/v1/alg/photo/detect';
const origins = new Set([
  'https://cuberoot.me', 'https://www.cuberoot.me', 'https://next.cuberoot.me',
  'http://localhost:3000', 'http://127.0.0.1:3000',
]);
const hashes: Record<string, string> = {
  'detector.json': 'c6721115f84459ce9f13f40ac2a0618e6b54c13713044cf1ebae57c2e9db4918',
  'cube-bbox-640.eb8735b0c9b90b6e.onnx': 'eb8735b0c9b90b6eb2c8612681ad005bbdcc003b0f8c2a2f35d632e7eef17382',
  'cube-pose-256.1a86b6967d443136.onnx': '1a86b6967d44313662a8d4dc784fd638634f0949c724dc9fdc4830cff06d91aa',
};

type Detector = ReturnType<typeof createFrameDetector>;
type Pixels = Parameters<Detector['probe']>[0];

export async function loadDetector(dir: string) {
  async function verified(file: string) {
    if (!Object.hasOwn(hashes, file)) throw Error('Unknown model');
    const bytes = await readFile(join(dir, file));
    if (createHash('sha256').update(bytes).digest('hex') !== hashes[file]) throw Error('Model integrity check failed');
    return bytes;
  }
  const manifest: ModelManifest = JSON.parse((await verified('detector.json')).toString());
  const pose = defaultPoseModel(manifest);
  const sessions = new Map<string, ort.InferenceSession>();
  const close = () => Promise.allSettled([...sessions.values()].map(s => s.release()));
  try {
    for (const model of [manifest.bbox, pose]) {
      const bytes = await verified(model.file);
      sessions.set(model.file, await ort.InferenceSession.create(bytes, {
        executionProviders: ['cpu'], graphOptimizationLevel: 'all',
        intraOpNumThreads: 1, interOpNumThreads: 1, executionMode: 'sequential',
        enableCpuMemArena: false, enableMemPattern: false,
      }));
    }
    const run: RunModel = async (model, chw, dims) => {
      const input = new ort.Tensor('float32', chw, dims);
      let outputs: ort.InferenceSession.ReturnType | undefined;
      try {
        outputs = await sessions.get(model.file)!.run({ [model.inputName]: input });
        const output = outputs[model.outputName];
        if (!(output.data instanceof Float32Array)) throw Error('Bad detector result');
        return { data: output.data.slice(), dims: [...output.dims] };
      } finally {
        input.dispose();
        if (outputs) for (const tensor of Object.values(outputs)) tensor.dispose();
      }
    };
    // An empty photo would skip the sticker session. Execute both explicitly
    // before declaring readiness, without using any customer data.
    for (const model of [manifest.bbox, pose]) {
      const { size } = model;
      await run(model, new Float32Array(3 * size * size), [1, 3, size, size]);
    }
    return { ...createFrameDetector(manifest, run), close };
  } catch (error) {
    await close();
    throw error;
  }
}

const maxBytes = 512 * 1024;
const maxSide = 640;
sharp.cache(false);
sharp.concurrency(1);

function signature(bytes: Buffer) {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'webp';
}

async function decode(bytes: Buffer, mime: string): Promise<Pixels | undefined> {
  // Allow only raster signatures before dispatching to libvips. Never pass a
  // user filename, source URL or SVG to a decoder.
  const format = signature(bytes);
  if (!format || mime !== 'image/' + format) return;
  try {
    const image = sharp(bytes, { failOn: 'warning', limitInputPixels: maxSide * maxSide });
    const meta = await image.metadata();
    if (meta.format !== format || (meta.pages ?? 1) !== 1 || meta.width > maxSide || meta.height > maxSide
        || meta.width < 16 || meta.height < 16) return;
    const { data, info } = await image.toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (info.channels !== 4 || info.width !== meta.width || info.height !== meta.height) return;
    return { width: info.width, height: info.height,
      data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) };
  } catch { return; }
}

function respond(res: ServerResponse, code: number, body: unknown) {
  if (res.destroyed || res.writableEnded) return;
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function busy(res: ServerResponse) {
  res.setHeader('Retry-After', '2');
  respond(res, 503, { error: 'busy' });
}

function inRange(n: number, max: number) {
  return Number.isFinite(n) && n >= 0 && n <= max;
}

export function photoServer(detector: Detector) {
  let pendingBodies = 0;
  let running = false;
  async function handle(req: IncomingMessage, res: ServerResponse) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'GET' && req.url === '/healthz') return respond(res, 200, { ready: true });
    if (req.url !== route) return respond(res, 404, { error: 'not_found' });
    const origin = req.headers.origin;
    res.setHeader('Vary', 'Origin');
    if (origin !== undefined) {
      if (!origins.has(origin)) return respond(res, 403, { error: 'origin' });
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Expose-Headers', 'Retry-After');
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '600' });
      res.end();
      return;
    }
    if (req.method !== 'POST') return respond(res, 405, { error: 'method' });
    const mime = req.headers['content-type']?.split(';')[0].trim().toLowerCase();
    if (!mime || !['image/png', 'image/webp', 'image/jpeg'].includes(mime) || req.headers['content-encoding']) {
      return respond(res, 415, { error: 'unsupported_media' });
    }
    if (Number(req.headers['content-length']) > maxBytes) return respond(res, 413, { error: 'too_large' });
    if (running || pendingBodies >= 4) return busy(res);
    const chunks: Buffer[] = [];
    let length = 0;
    pendingBodies++;
    try {
      for await (const chunk of req) {
        length += chunk.length;
        if (length > maxBytes) return respond(res, 413, { error: 'too_large' });
        chunks.push(chunk);
      }
    } finally { pendingBodies--; }
    if (res.destroyed) return;
    if (running) return busy(res);
    running = true;
    // A disconnected HTTP request cannot cancel an in-flight native call.
    // Never free the slot until that call actually returns. Let systemd
    // replace a wedged worker instead of accumulating jobs or image buffers.
    const timeout = setTimeout(() => respond(res, 504, { error: 'timeout' }), 8000);
    const watchdog = setTimeout(() => process.exit(1), 20000);
    try {
      const image = await decode(Buffer.concat(chunks, length), mime);
      if (!image) return respond(res, 400, { error: 'invalid_image' });
      if (res.destroyed || res.writableEnded) return;
      const { box, stickers } = await detector.probe(image);
      const { width, height } = image;
      if (!box || !inRange(box[0], width) || !inRange(box[1], height) || !inRange(box[2], width)
          || !inRange(box[3], height) || box[0] >= box[2] || box[1] >= box[3]) {
        return respond(res, 200, { box: null, stickers: [] });
      }
      const points = stickers.filter(p => inRange(p.x, width) && inRange(p.y, height) && inRange(p.score, 1))
        .slice(0, 128).map(({ x, y, color, score }) => ({ x, y, color, score }));
      respond(res, 200, { box, stickers: points });
    } finally {
      clearTimeout(timeout);
      clearTimeout(watchdog);
      running = false;
    }
  }
  const server = createServer({ requestTimeout: 10000, headersTimeout: 5000, connectionsCheckingInterval: 1000,
    keepAliveTimeout: 2000 }, (req, res) => {
    void handle(req, res).catch(() => respond(res, 503, { error: 'unavailable' }));
  });
  server.maxConnections = 16;
  return server;
}

if (process.argv[1] && await realpath(process.argv[1]).catch(() => '') === fileURLToPath(import.meta.url)) {
  const detector = await loadDetector(resolve('models'));
  if (process.env.PHOTO_LOCK_MEMORY === '1') {
    // Fail closed: an unsuccessful lock must trigger deployment rollback.
    createRequire(import.meta.url)('./lock-memory.node');
  }
  const server = photoServer(detector);
  server.listen(3076, '127.0.0.1', () => console.log('Cube photo detector ready'));
  process.once('SIGTERM', () => server.close(() => process.exit(0)));
}
