import type { PhotoPixels } from '@cuberoot/shared/cube-photo/detect';
import type { fitPose } from '@cuberoot/shared/cube-photo/pose';
import { COLOR_ORDER } from '@cuberoot/shared/cube-photo/recognize';
import { apiUrl } from '../api-base';

export type CloudDetection = Parameters<typeof fitPose>[0];
export class CloudBusy extends Error {}
export class CloudTimeout extends Error {}
const colors = new Set<string>(COLOR_ORDER);
const formats = new Set(['image/webp', 'image/jpeg', 'image/png']);

/** Only re-encode the analysis pixels. Never accept a file, preview URL or EXIF data. */
async function thumbnail({ width, height, data }: PhotoPixels, signal: AbortSignal): Promise<Blob> {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1
    || Math.max(width, height) > 640 || data.length !== width * height * 4) throw new Error('invalid-photo-pixels');
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas-unavailable');
    const image = context.createImageData(width, height);
    image.data.set(data);
    context.putImageData(image, 0, 0);
    // Browsers without a WebP encoder may return PNG. Fall back to JPEG
    // when that PNG would exceed the upload budget, keeping coordinates 1:1.
    for (const type of ['image/webp', 'image/jpeg']) {
      signal.throwIfAborted();
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, .9));
      if (blob && formats.has(blob.type) && blob.size > 0 && blob.size <= 512 * 1024) return blob;
    }
    throw new Error('photo-encoding-failed');
  } finally { canvas.width = canvas.height = 0; }
}

function inside(value: number, max: number) {
  return Number.isFinite(value) && value >= 0 && value <= max;
}

/** Only upload the re-encoded thumbnail when local recognition has failed. */
export async function detectPhotoCloud(pixels: PhotoPixels, signal: AbortSignal): Promise<CloudDetection> {
  signal.throwIfAborted();
  const body = await thumbnail(pixels, signal);
  signal.throwIfAborted();
  const response = await fetch(apiUrl('/v1/alg/photo/detect'), {
    method: 'POST', body, headers: { 'Content-Type': body.type }, signal,
    credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer',
  });
  if (response.status === 429 || response.status === 503) throw new CloudBusy();
  if (response.status === 504) throw new CloudTimeout();
  if (response.status !== 200) throw new Error('photo-detection-failed');
  const { box, stickers } = await response.json() as CloudDetection;
  const { width, height } = pixels;
  if (box !== null && (!Array.isArray(box) || box.length !== 4
    || !inside(box[0], width) || !inside(box[1], height) || !inside(box[2], width) || !inside(box[3], height)
    || box[2] <= box[0] || box[3] <= box[1])) throw new Error('invalid-photo-box');
  if (!Array.isArray(stickers) || stickers.length > 128 || stickers.some(s =>
    !s || !inside(s.x, width) || !inside(s.y, height) || !inside(s.score, 1) || !colors.has(s.color))) {
    throw new Error('invalid-photo-stickers');
  }
  return { box, stickers };
}
