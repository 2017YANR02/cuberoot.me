import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { PHOTO_ALG_SETS, POCKET_PHOTO_ALG_SETS, POCKET_EXTENDED_PHOTO_ALG_SETS, FOUR_PHOTO_ALG_SETS, type PhotoAlgSet } from '@cuberoot/shared/cube-photo/lookup';
import { getIp } from '../utils/analytics_helpers.js';
import { checkRateLimit, RateLimitError } from '../utils/rate_limit.js';
import { rasterImageMime } from '../utils/raster_image.js';
import { analyzeCubePhotoImage } from '../utils/site_assistant_cube_photo.js';
import { assistantFailureCode } from '../utils/site_assistant_diagnostics.js';
import { readAlgSet } from './alg_sets.js';

export const algPhotoRoutes = new Hono();
const supported = new Set<string>([...PHOTO_ALG_SETS, ...POCKET_PHOTO_ALG_SETS, ...FOUR_PHOTO_ALG_SETS]);
const extended = new Set<PhotoAlgSet>(POCKET_EXTENDED_PHOTO_ALG_SETS);
const ordinary = new Set<PhotoAlgSet>(POCKET_PHOTO_ALG_SETS.filter(set => !extended.has(set)));
const isSet = (value: string): value is PhotoAlgSet => supported.has(value);

algPhotoRoutes.post('/alg/photo', async (c, next) => {
  c.header('Cache-Control', 'no-store');
  try {
    checkRateLimit(getIp(c), { bucket: 'alg-photo', max: 10 });
  } catch (error) {
    if (!(error instanceof RateLimitError)) throw error;
    c.header('Retry-After', String(error.retryAfterSeconds));
    return c.json({ error: 'rate_limited' }, 429);
  }
  await next();
}, bodyLimit({
  maxSize: 1024 * 1024,
  onError: c => c.json({ error: 'image_too_large' }, 413),
}), async c => {
  const mediaType = c.req.header('Content-Type')?.split(';')[0].trim().toLowerCase();
  if (mediaType !== 'image/jpeg' && mediaType !== 'image/png' && mediaType !== 'image/webp') {
    return c.json({ error: 'unsupported_media_type' }, 415);
  }
  const sets = c.req.queries('sets')?.flatMap(value => value.split(','));
  if (sets && (sets.length > supported.size || !sets.every(isSet))) return c.json({ error: 'invalid_sets' }, 400);

  // A single image must be interpreted under one bottom-face assumption.
  if (sets?.some(set => extended.has(set)) && sets.some(set => ordinary.has(set))) {
    return c.json({ error: 'incompatible_sets' }, 400);
  }

  const bytes = Buffer.from(await c.req.arrayBuffer());
  if (rasterImageMime(bytes) !== mediaType) return c.json({ error: 'invalid_image' }, 400);
  try {
    const result = await analyzeCubePhotoImage({ mediaType, data: bytes.toString('base64') }, sets, async (puzzle, slug) => {
      const file = await readAlgSet(puzzle, slug);
      if (!file) throw new Error('catalog_unavailable');
      return { ...file, source: file.source ?? '', scrapedAt: file.scrapedAt instanceof Date ? file.scrapedAt.toISOString() : file.scrapedAt ?? '' };
    }, c.req.raw.signal);
    return c.json(result);
  } catch (error) {
    const code = assistantFailureCode(error);
    if (code === 'invalid_image') return c.json({ error: code }, 400);
    if (code === 'timeout') return c.json({ error: code }, 504);
    return c.json({ error: code }, 503);
  }
});
