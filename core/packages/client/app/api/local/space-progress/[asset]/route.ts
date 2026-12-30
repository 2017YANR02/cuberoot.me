import { readFile, realpath } from 'node:fs/promises';
import { resolve } from 'node:path';

export const dynamic = 'force-dynamic';

// Project review only. The game never fetches this report or carries its screenshots.
const files = new Map([
  ['index.html', 'text/html'],
  ['board.css', 'text/css'],
  ['board.js', 'text/javascript'],
  ['ledger.js', 'text/javascript'],
  ['sites.js', 'text/javascript'],
]);

export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const missing = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  if (process.env.NODE_ENV !== 'development') return missing();
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i;
  if (!local.test(request.headers.get('host') ?? '') ||
    !local.test(request.headers.get('x-forwarded-host') ?? new URL(request.url).host)) return missing();
  const { asset } = await params;
  const image = /^(?:area|check)-[a-z0-9-]{1,52}\.jpg$/i.test(asset);
  const type = files.get(asset);
  if (!image && !type) return missing();
  const root = resolve(process.cwd(), '../../..');
  const file = resolve(root, image ? '.local-data/space/progress/images' : 'design/space/progress', asset);
  try {
    let content;
    if (asset === 'sites.js') {
      const { atlasSiteIndex } = await import('@/app/[lang]/space/atlas/regions');
      content = 'globalThis.atlasSites=' + JSON.stringify(atlasSiteIndex()) + ';';
    } else {
      if (await realpath(file) !== file) return missing();
      content = new Uint8Array(await readFile(file));
    }
    return new Response(content, { headers: {
      'Cache-Control': 'private, no-store',
      'Content-Type': image ? 'image/jpeg' : type + '; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      'Cross-Origin-Resource-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    } });
  } catch {
    return missing();
  }
}
