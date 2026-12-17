import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, open, readdir, stat, statfs, unlink } from 'node:fs/promises';
import path from 'node:path';
import { sql } from '../db/connection.js';
import { miniStorage, relayStored } from './trail_film_relay.js';
import { DRIVE_STORAGE_ROOT } from './drive_storage.js';
import { readVideoDurationMs, sniffVideo } from './video_upload.js';

export const filmChunkBytes = 512 * 1024;
export const MAX_VIDEO_BYTES = 320 * 1024 * 1024;
const storage = () => path.join(DRIVE_STORAGE_ROOT, 'trail-films');
export const moviePath = (mediaId: string) => path.join(storage(), mediaId + '.mp4');
export const partialPath = (lease: string) => path.join(storage(), lease + '.part');

export function sameSecret(input: string, expected: string) {
  return input.length === expected.length && /^[a-f0-9]+$/.test(input)
    && timingSafeEqual(Buffer.from(input), Buffer.from(expected));
}

// media_id is a random, server-only key. A job identifier by itself never authorizes playback.
export function mediaProof(mediaId: string, job: string, expires: number) {
  return createHmac('sha256', mediaId).update(`film:${job}:${expires}`).digest('hex');
}

export async function storedMovie(mediaId: string | null, size: number | null, retain = false) {
  if (!mediaId || !size) return false;
  if (miniStorage()) return relayStored(mediaId, size, retain);
  const info = await stat(moviePath(mediaId)).catch(() => null);
  return info?.isFile() && info.size === size;
}

export async function diskAvailable() {
  await mkdir(storage(), { recursive: true, mode: 0o700 });
  const disk = await statfs(storage());
  return disk.bavail * disk.bsize > 8 * 1024 ** 3;
}

// Called under the job row lock. A repeated complete chunk is harmless. Never accept a hole.
export async function appendMovie(lease: string, offset: number, bytes: Uint8Array) {
  const file = partialPath(lease);
  const end = offset + bytes.length;
  if (!Number.isSafeInteger(offset) || offset < 0 || !bytes.length || end > MAX_VIDEO_BYTES) return false;
  const current = await stat(file).catch(() => null);
  if ((current?.size ?? 0) !== offset) return current?.size === end;
  const handle = await open(file, offset === 0 ? 'wx' : 'r+', 0o600);
  try {
    let n = 0;
    while (n < bytes.length) {
      const result = await handle.write(bytes, n, bytes.length - n, offset + n);
      if (result.bytesWritten === 0) throw new Error('Empty film write');
      n += result.bytesWritten;
    }
  } catch (e) {
    await handle.truncate(offset);
    throw e;
  } finally { await handle.close(); }
  return true;
}

export async function verifyMovie(lease: string, size: number, sha: string) {
  const file = partialPath(lease);
  if (!Number.isSafeInteger(size) || size < 32 || size > MAX_VIDEO_BYTES
      || (await stat(file).catch(() => null))?.size !== size) return false;
  const hash = createHash('sha256');
  let first = true;
  for await (const chunk of createReadStream(file)) {
    if (first && sniffVideo(chunk) !== 'video/mp4') return false;
    first = false;
    hash.update(chunk);
  }
  if (hash.digest('hex') !== sha) return false;
  const duration = await readVideoDurationMs(file, 'video/mp4');
  return duration != null && duration > 0 && duration <= 120_000;
}

let sweepAfter = 0;
// Bound retention even after an account is deleted or a process dies before committing a file.
export async function sweepMovies() {
  if (Date.now() < sweepAfter) return;
  sweepAfter = Date.now() + 15 * 60_000;
  await sql`DELETE FROM trail_films WHERE state IN ('ready','failed')
    AND greatest(checked_at, requested_at) < now() - interval '7 days'`;
  if (miniStorage()) return;
  const active = await sql`SELECT media_id, lease FROM trail_films WHERE media_id IS NOT NULL OR lease IS NOT NULL`;
  const keep = new Set(active.flatMap(row => [row.media_id, row.lease]));
  const names = await readdir(storage()).catch(() => []);
  for (const name of names) {
    const match = /^([0-9a-f-]{36})\.(mp4|part)$/.exec(name);
    if (!match || keep.has(match[1])) continue;
    const file = path.join(storage(), name);
    const info = await stat(file).catch(() => null);
    if (info && info.mtimeMs < Date.now() - 3600_000) await unlink(file).catch(() => undefined);
  }
}
