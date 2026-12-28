// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ForumVideoPlayer } from '@/components/forum/ForumVideoPlayer';
import { sessionFetch } from '@/lib/session-fetch';

vi.mock('@/lib/admin-api', () => ({ authHeaders: () => ({ Authorization: 'Bearer viewer' }) }));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: vi.fn() }));

it('loads pending media only on demand, sends credentials via headers and releases the preview', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const revoke = vi.fn();
  class PreviewURL extends URL {
    static createObjectURL = () => 'blob:preview';
    static revokeObjectURL = revoke;
  }
  vi.stubGlobal('URL', PreviewURL);
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    vi.mocked(sessionFetch).mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response('clip'));
    const video = { id: 1, token: 'clip', durationMs: 1000, mime: 'video/mp4', sizeBytes: 4 };
    await act(async () => root.render(createElement(ForumVideoPlayer, { video, pending: true })));
    expect(sessionFetch).not.toHaveBeenCalled();
    expect(host.querySelector('video')).toBeNull();
    await act(async () => host.querySelector('button')!.click());
    expect(sessionFetch).toHaveBeenCalledWith(expect.stringMatching(/\/forum\/video\/clip\?crMedia=1$/),
      expect.objectContaining({ headers: { Authorization: 'Bearer viewer' } }));
    expect(host.querySelector('video')).toBeNull();
    await act(async () => host.querySelector('button')!.click());
    expect(host.querySelector('video')?.src).toBe('blob:preview');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
  expect(revoke).toHaveBeenCalledWith('blob:preview');
});
