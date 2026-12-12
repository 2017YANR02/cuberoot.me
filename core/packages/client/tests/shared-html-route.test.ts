// @vitest-environment node
import { randomUUID } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { GET } from '../app/api/shared-html/[site]/[id]/route';

it('only serves CubeRoot publications and rejects other sites before fetching', async () => {
  const id = randomUUID();
  const visit = (site: string) => GET(new Request('https://cuberoot.me/api/shared-html/' + site + '/' + id),
    { params: Promise.resolve({ site, id }) });
  const upstream = vi.fn().mockResolvedValue(new Response('<p>OK</p>', {
    headers: { 'content-type': 'text/html', 'x-workspace-publication': 'html-v1' },
  }));
  vi.stubGlobal('fetch', upstream);
  vi.stubEnv('SHARE_LOCAL_CUBE_API', undefined);
  try {
    expect((await visit('mira')).status).toBe(404);
    expect(upstream).not.toHaveBeenCalled();
    expect(await (await visit('cuberoot')).text()).toBe('<p>OK</p>');
    expect(upstream.mock.calls[0][0].href).toBe('https://api.cuberoot.me/v1/shared-html/' + id);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
