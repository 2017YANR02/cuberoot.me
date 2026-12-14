import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Context } from 'hono';
import { DRIVE_STORAGE_ROOT, driveStoredPath } from '../utils/drive_storage.js';
import { storedVideoResponse } from '../utils/video_upload.js';
import { PlatformApiError, notFound } from './errors.js';

const TOKEN_TTL_SECONDS = 5 * 60;
const localDevelopment = process.env.NODE_ENV === 'development' && process.env.CUBEROOT_LOCAL_DB === '1'
  && process.env.DB_HOST === '127.0.0.1' && process.env.DB_PORT === '5433';
const localSigningSecret = localDevelopment ? randomBytes(32).toString('hex') : undefined;

function configuredSigningSecret(): string | undefined {
  const value = process.env.PLATFORM_MEDIA_SIGNING_SECRET?.trim();
  return value && Buffer.byteLength(value, 'utf8') >= 32 ? value : localSigningSecret;
}

function signingSecret(): Buffer {
  const value = configuredSigningSecret();
  if (!value) {
    throw new PlatformApiError('SERVICE_UNAVAILABLE', 503, 'Platform media signing is not configured');
  }
  return Buffer.from(value, 'utf8');
}

// Preview links bind the author as well as the revision. Removing a teaching
// assignment invalidates even links issued shortly before revocation.
export function lessonPreviewBinding(kind: 'media' | 'cover', lessonId: string, revision: number, instructorId: string | null) {
  return `lesson-preview-${kind}:${lessonId}:${revision}:${instructorId ?? 'admin'}`;
}

export function platformLessonCoverToken(lessonId: string, revision: number, coverId: string, previewInstructor?: string): string | undefined {
  if (!configuredSigningSecret()) return undefined;
  const binding = previewInstructor ? lessonPreviewBinding('cover', lessonId, revision, previewInstructor) : `lesson-cover:${lessonId}:${revision}`;
  return createPlatformMediaToken({ mediaId: coverId, binding }).token;
}

function signature(message: string): string {
  return createHmac('sha256', signingSecret()).update(message, 'utf8').digest('base64url');
}

export function createPlatformMediaToken(input: {
  mediaId: string;
  binding: string;
  nowSeconds?: number;
  ttlSeconds?: number;
}): { token: string; expiresAt: string } {
  const expires = Math.floor(input.nowSeconds ?? Date.now() / 1000) + (input.ttlSeconds ?? TOKEN_TTL_SECONDS);
  const message = `${input.mediaId}.${input.binding}.${expires}`;
  return {
    token: `${expires}.${signature(message)}`,
    expiresAt: new Date(expires * 1000).toISOString(),
  };
}

export function verifyPlatformMediaToken(input: {
  token: string;
  mediaId: string;
  binding: string;
  nowSeconds?: number;
  ttlSeconds?: number;
}): boolean {
  const match = /^(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(input.token);
  if (!match) return false;
  const expires = Number(match[1]);
  const now = Math.floor(input.nowSeconds ?? Date.now() / 1000);
  if (!Number.isSafeInteger(expires) || expires < now || expires > now + (input.ttlSeconds ?? TOKEN_TTL_SECONDS)) return false;
  const expected = Buffer.from(signature(`${input.mediaId}.${input.binding}.${expires}`), 'base64url');
  const received = Buffer.from(match[2], 'base64url');
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function platformMediaPath(storageKey: string): string {
  if (!storageKey || storageKey.includes('\0')) notFound('Media');
  if (storageKey.startsWith('drive:')) {
    try {
      return driveStoredPath(storageKey.slice('drive:'.length));
    } catch {
      notFound('Media');
    }
  }
  const root = path.resolve(process.env.PLATFORM_MEDIA_DIR || (localDevelopment
    ? path.join(DRIVE_STORAGE_ROOT, '..', 'platform-media')
    : path.join(process.cwd(), '.platform-media')));
  const resolved = path.resolve(root, storageKey);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) notFound('Media');
  return resolved;
}

export async function checkedPlatformMediaFile(asset: {
  storageKey: string;
  sizeBytes: number | string;
}): Promise<{ filePath: string; size: number }> {
  const filePath = platformMediaPath(asset.storageKey);
  const stat = await fs.stat(filePath).catch(() => null);
  const size = Number(asset.sizeBytes);
  if (!stat?.isFile()) notFound('Media');
  if (!Number.isSafeInteger(size) || size <= 0 || stat.size !== size) {
    throw new PlatformApiError('PRIVATE_DATA_UNREADABLE', 500, 'Media storage metadata does not match the stored file');
  }
  return { filePath, size };
}

export async function servePlatformMedia(c: Context, asset: {
  storageKey: string;
  mimeType: string;
  sizeBytes: number | string;
}, cacheControl: string): Promise<Response> {
  const { filePath, size } = await checkedPlatformMediaFile(asset);
  const response = storedVideoResponse({
    filePath,
    mime: asset.mimeType,
    size,
    rangeHeader: c.req.header('range'),
    headOnly: c.req.method === 'HEAD',
  });
  response.headers.set('Cache-Control', cacheControl);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  return response;
}
