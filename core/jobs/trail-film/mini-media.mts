import { createHash, randomUUID } from 'node:crypto';
import { constants, createReadStream } from 'node:fs';
import { chmod, copyFile, lstat, mkdir, open, readdir, statfs, unlink, utimes } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export const TRAIL_HEADERS = { 'User-Agent': 'CubeRoot/1.0 (trail-film)' } as const;
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const maxMovie = 320 * 1024 ** 2;
const quota = 6 * 1024 ** 3;
const lifetime = 7 * 86400_000;
const bytesPerSecond = 4 * 1024 ** 2;
const block = 256 * 1024;
type Request = { id: number; op: string; mediaId: string; size: number; offset: number; length: number };

// Reserve a full-size movie before claiming so no unexpired file must be evicted.
export function mediaFits(used: number, free: number) {
  return used + maxMovie <= quota && free >= 16 * 1024 ** 3;
}

export async function miniMedia(dir: string) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  if (!(await lstat(dir)).isDirectory()) throw new Error('Private media directory required');
  await chmod(dir, 0o700);
  const path = (id: string) => join(dir, id + '.mp4');
  let used = 0;
  async function sweep() {
    let total = 0;
    for (const name of await readdir(dir)) {
      if (!name.endsWith('.mp4') || !uuid.test(name.slice(0, -4))) continue;
      const file = join(dir, name);
      const info = await lstat(file);
      if (!info.isFile()) continue;
      if (Date.now() - info.mtimeMs >= lifetime) await unlink(file);
      else total += info.size;
    }
    used = total;
  }
  await sweep();
  async function capacity() {
    const disk = await statfs(dir);
    return mediaFits(used, disk.bavail * disk.bsize);
  }

  // The encoder has already verified duration and profile. Verify the private copy
  // against its SHA-256 before making this random media id known to the API.
  async function save(file: string, expected: string, signal: AbortSignal) {
    const info = await lstat(file);
    const { size } = info;
    if (!info.isFile() || size < 32 || size > maxMovie || !await capacity()) throw new Error('Film storage full');
    signal.throwIfAborted();
    const mediaId = randomUUID(), target = path(mediaId);
    await copyFile(file, target, constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL);
    try {
      await chmod(target, 0o600);
      const hash = createHash('sha256');
      let bytes = 0;
      for await (const chunk of createReadStream(target, { highWaterMark: block, signal })) {
        if (!bytes && chunk.toString('ascii', 4, 8) !== 'ftyp') throw new Error('Invalid MP4');
        hash.update(chunk);
        bytes += chunk.length;
      }
      if (bytes !== size || hash.digest('hex') !== expected) throw new Error('Film checksum mismatch');
      await utimes(target, new Date(), new Date());
      used += size;
      return { mediaId, size };
    } catch (error) {
      await unlink(target);
      throw error;
    }
  }

  async function read({ op, mediaId, size, offset, length }: Request) {
    if (typeof mediaId !== 'string' || !uuid.test(mediaId) || !Number.isSafeInteger(size) || size < 32 || size > maxMovie) return;
    const file = await open(path(mediaId), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const info = await file.stat();
      if (!info.isFile() || info.size !== size || Date.now() - info.mtimeMs >= lifetime) return;
      if (op === 'retain') await file.utimes(new Date(), new Date());
      if (op === 'stat' || op === 'retain') return Buffer.from([1]);
      if (op !== 'read' || !Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(length)
        || length < 1 || length > block || offset + length > size) return;
      const bytes = Buffer.alloc(length);
      if ((await file.read(bytes, 0, length, offset)).bytesRead === length) return bytes;
    } finally { await file.close(); }
  }

  return { sweep, capacity, save, read };
}
export type Media = Awaited<ReturnType<typeof miniMedia>>;

// The Mini never accepts inbound connections. One serial output queue shares the
// same bandwidth budget between all playback and download requests.
export async function connectMedia(origin: string, ticket: string, media: Media, paused: () => boolean) {
  if (!/^[a-f0-9]{64}$/.test(ticket)) throw new Error('Invalid relay grant');
  const ws = new WebSocket(origin.replace(/^http/, 'ws') + '/v1/trail-films/relay', {
    protocols: ['trail-v1', ticket], headers: TRAIL_HEADERS,
  });
  let acknowledged = false, lastAck = Date.now(), nextSend = 0, depth = 0;
  let chain = Promise.resolve();
  const status = async () => {
    if (Date.now() - lastAck > 35_000) return ws.close();
    const ready = !paused() && await media.capacity().catch(() => false);
    if (ws.readyState === WebSocket.OPEN) ws.send(ready ? 'ready' : 'full');
  };
  const pulse = setInterval(status, 10_000);
  const close = () => { clearInterval(pulse); ws.close(); };
  const connected = () => acknowledged && ws.readyState === WebSocket.OPEN && Date.now() - lastAck <= 35_000;
  async function respond(input: Request) {
    if (!connected()) return;
    const bytes = await media.read(input).catch(error => {
      if (error?.code !== 'ENOENT') throw error;
      return undefined;
    });
    const packet = Buffer.alloc(4 + (bytes?.length ?? 0));
    packet.writeUInt32BE(input.id);
    bytes?.copy(packet, 4);
    while (connected() && ws.bufferedAmount > 1024 ** 2) await delay(40);
    if (nextSend > performance.now()) await delay(Math.ceil(nextSend - performance.now()));
    if (!connected()) return;
    ws.send(packet);
    nextSend = performance.now() + packet.length * 1000 / bytesPerSecond;
  }
  return new Promise<{ connected: () => boolean; close: () => void; status: () => Promise<void> }>((resolve, reject) => {
    const timer = setTimeout(close, 12_000);
    ws.onopen = () => { void status(); };
    ws.onerror = close;
    ws.onclose = () => {
      clearTimeout(timer);
      clearInterval(pulse);
      reject(new Error('Media relay disconnected'));
    };
    ws.onmessage = ({ data }) => {
      if (data === 'ack') {
        clearTimeout(timer);
        lastAck = Date.now();
        acknowledged = true;
        resolve({ connected, close, status });
        return;
      }
      if (typeof data !== 'string' || data.length > 512 || !connected() || depth >= 32) return close();
      let input: Request;
      try { input = JSON.parse(data); } catch { return close(); }
      if (!Number.isInteger(input?.id) || input.id < 0 || input.id > 0xffffffff) return close();
      depth++;
      chain = chain.then(() => respond(input)).catch(close).finally(() => { depth--; });
    };
  });
}
