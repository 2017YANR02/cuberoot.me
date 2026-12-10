// Development serves locally converted MANO/SMPL-X assets from public/sim/hands/
// when present, and falls back to the published assets on static.cuberoot.me.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_HANDS_DIR = path.resolve(HERE, '..', '..', '..', '..', 'public', 'sim', 'hands');
const PUBLISHED_HANDS_ORIGIN = 'https://static.cuberoot.me';

const ALLOWED_ASSETS = new Set([
  'mano/left.mano.json',
  'mano/right.mano.json',
  'smplx/onepiece.smplx.json',
  'smplx/fullbody.smplx.json',
]);

type Context = { params: Promise<{ slug: string[] }> };

export async function GET(request: Request, { params }: Context) {
  if (process.env.NODE_ENV !== 'development') return new Response(null, { status: 404 });
  const { slug } = await params;
  const relative = slug.join('/');
  if (!ALLOWED_ASSETS.has(relative)) return new Response(null, { status: 404 });

  const file = path.join(PUBLIC_HANDS_DIR, relative);
  const info = await stat(file).catch(() => null);
  if (info?.isFile()) {
    const body = request.method === 'HEAD' || info.size === 0 ? null
      : Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>;
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': String(info.size),
        'Cache-Control': 'no-store',
      },
    });
  }

  const search = new URL(request.url).search;
  return new Response(null, {
    status: 307,
    headers: {
      Location: `${PUBLISHED_HANDS_ORIGIN}/sim/hands/${relative}${search}`,
      'Cache-Control': 'no-store',
    },
  });
}

export const HEAD = GET;
