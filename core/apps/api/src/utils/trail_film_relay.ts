import { randomBytes } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';
import type { WSEvents, WSContext } from 'hono/ws';

// One API process owns the outbound Mini connection. No stable credentials in URLs,
// no reverse proxy to arbitrary local paths, and no media persisted on the API host.
export const miniStorage = () => process.env.TRAIL_FILM_STORAGE === 'mini';
const blockBytes = 256 * 1024;
let ticket: { token: string; until: number } | undefined;
let peer: WSContext | undefined;
let lastSeen = 0;
let capacity = false;
let sequence = 0;
let streams = 0;
type Reply = (bytes?: Uint8Array) => void;
const pending = new Map<number, Reply>();

export function relayTicket() {
  ticket = { token: randomBytes(32).toString('hex'), until: Date.now() + 30_000 };
  return ticket.token;
}

export const authorizeRelay: MiddlewareHandler = async (c, next) => {
  const protocols = c.req.header('sec-websocket-protocol')?.split(',').map(s => s.trim());
  if (!miniStorage() || !ticket || ticket.until <= Date.now() || c.req.header('upgrade')?.toLowerCase() !== 'websocket'
    || protocols?.length !== 2 || protocols[0] !== 'trail-v1' || protocols[1] !== ticket.token) return c.notFound();
  ticket = undefined;
  await next();
};

export const relayOnline = () => peer?.readyState === 1 && Date.now() - lastSeen < 35_000;
export const relayHasRoom = () => relayOnline() && capacity;

function disconnect() {
  const old = peer;
  peer = undefined;
  lastSeen = 0;
  capacity = false;
  for (const finish of pending.values()) finish();
  old?.close();
}

export function relayEvents(): WSEvents {
  return {
    onOpen(_, ws) {
      disconnect();
      peer = ws;
    },
    onMessage({ data }, ws) {
      if (ws !== peer) return;
      if (data === 'ready' || data === 'full') {
        lastSeen = Date.now();
        capacity = data === 'ready';
        ws.send('ack');
      } else if (data instanceof ArrayBuffer && data.byteLength >= 4 && data.byteLength <= blockBytes + 4) {
        pending.get(new DataView(data).getUint32(0))?.(new Uint8Array(data, 4));
      } else disconnect();
    },
    onClose(_, ws) { if (ws === peer) disconnect(); },
    onError(_, ws) { if (ws === peer) disconnect(); },
  };
}

// Only a zero-length reply means absent. Timeouts or congestion must not invalidate a cached film.
function request(op: 'read' | 'stat' | 'retain', mediaId: string, size: number, offset = 0, length = 0) {
  const ws = peer;
  if (!ws || !relayOnline() || pending.size >= 32) return Promise.resolve(undefined);
  const id = sequence = (sequence + 1) >>> 0;
  return new Promise<Uint8Array | undefined>(resolve => {
    const finish: Reply = bytes => {
      clearTimeout(timer);
      pending.delete(id);
      resolve(bytes);
    };
    const timer = setTimeout(() => finish(), 6000);
    pending.set(id, finish);
    try { ws.send(JSON.stringify({ op, id, mediaId, size, offset, length })); }
    catch { finish(); }
  });
}

export class RelayUnavailable extends Error {}

export async function relayStored(mediaId: string, size: number, retain: boolean) {
  const bytes = await request(retain ? 'retain' : 'stat', mediaId, size);
  if (!bytes) throw new RelayUnavailable();
  return bytes.length === 1 && bytes[0] === 1;
}

// Bounded read-ahead hides round-trip time. A slow or cancelled download stops pulling.
export function relayStream(mediaId: string, size: number, start: number, end: number) {
  if (streams >= 2 || !relayOnline()) return null;
  streams++;
  let released = false;
  const release = () => { if (!released) { released = true; streams--; } };
  const queue: Array<{ length: number; reply: ReturnType<typeof request> }> = [];
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (start <= end && queue.length < 6) {
        const length = Math.min(blockBytes, end - start + 1);
        queue.push({ length, reply: request('read', mediaId, size, start, length) });
        start += length;
      }
      const { length, reply } = queue.shift()!;
      const bytes = await reply;
      if (released) return;
      if (bytes?.length !== length) {
        release();
        controller.error(new RelayUnavailable());
        return;
      }
      controller.enqueue(bytes);
      if (!queue.length && start > end) {
        release();
        controller.close();
      }
    },
    cancel: release,
  });
}
