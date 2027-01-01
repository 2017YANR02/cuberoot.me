import { readFile, realpath } from 'node:fs/promises';
import { resolve } from 'node:path';

export const dynamic = 'force-dynamic';

// Only explicitly exported local replays can be opened. No movie-library
// access, user paths, uploads or process execution through this endpoint.
export async function GET(request: Request, { params }: { params: Promise<{ bundle: string; asset: string }> }) {
  const missing = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  if (process.env.NODE_ENV !== 'development') return missing();
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i;
  if (!local.test(request.headers.get('host') ?? '') ||
    !local.test(request.headers.get('x-forwarded-host') ?? new URL(request.url).host) ||
    request.headers.get('sec-fetch-site') !== 'same-origin') return missing();
  const { bundle, asset } = await params;
  if (!/^[a-f0-9]{24}$/.test(bundle) || !['review.json', 'source.mp4', 'progress.json'].includes(asset)) return missing();
  const file = resolve(process.cwd(), '../../../.local-data/video-recon/previews', bundle, asset);
  try {
    if (await realpath(file) !== file) return missing();
    return new Response(new Uint8Array(await readFile(file)), { headers: {
      'Cache-Control': 'private, no-store',
      'Content-Type': asset === 'source.mp4' ? 'video/mp4' : 'application/json',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
    } });
  } catch (error) {
    // Older, immutable replays do not have a live progress file.
    if (asset === 'progress.json' && (error as NodeJS.ErrnoException).code === 'ENOENT')
      return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
    return missing();
  }
}
