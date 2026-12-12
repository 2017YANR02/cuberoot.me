import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== 'development') return new Response(null, { status: 404 });

  try {
    const filename = new URL(request.url).searchParams.get('run') === 'openai' ? 'grh-openai.json' : 'grh-compact.json';
    const snapshot = await readFile(path.resolve(process.cwd(), '../../../.local-data', filename), 'utf8');
    return new Response(snapshot, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
