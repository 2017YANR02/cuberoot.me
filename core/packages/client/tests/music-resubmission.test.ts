// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import MusicManagePage from '@/app/[lang]/music/manage/page';

const api = vi.hoisted(() => ({
  listMyMusicTracks: vi.fn(), putMusicTrackCover: vi.fn(), updateMyMusicTrack: vi.fn(),
}));
vi.mock('@/lib/music-api', () => api);
vi.mock('@/lib/music-player', () => ({ loadMusicLibrary: vi.fn() }));
vi.mock('@/lib/auth-store', () => ({ useIsAdmin: () => false }));
vi.mock('@/hooks/useMembership', () => ({ useMembership: () => ({ isMember: true, loading: false }) }));
vi.mock('@/hooks/useRequireMembership', () => ({ useRequireMembership: () => vi.fn() }));
vi.mock('@/components/StartupStatus', () => ({ ClientLoadStatus: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: ({ en }: { en: string }) => en }));
vi.mock('nuqs', () => ({ useQueryState: () => ['track', vi.fn()], parseAsString: {} }));

const track = { id: 'track', title: 'Sample', artist: 'Artist', status: 'rejected', reviewNote: 'Fix image' };
const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.resetAllMocks();
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it('keeps a returned draft editable on cover failure and resubmits after retry', async () => {
  api.listMyMusicTracks.mockResolvedValue([track]);
  api.putMusicTrackCover.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(track);
  api.updateMyMusicTrack.mockResolvedValue({ ...track, status: 'pending', reviewNote: null });
  await act(async () => root.render(createElement(MusicManagePage)));
  expect(host.textContent).toContain('Save and resubmit');
  const fields = host.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.music-editor-control');
  expect(fields).toHaveLength(5);
  for (const field of fields) expect(field.readOnly).toBe(false);
  const file = new File(['mock'], 'new.png', { type: 'image/png' });
  const input = host.querySelector<HTMLInputElement>('input[type=file]')!;
  Object.defineProperty(input, 'files', { value: [file] });
  await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
  const submit = () => act(async () => { host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
  await submit();
  expect(api.putMusicTrackCover).toHaveBeenCalledWith('track', file);
  expect(api.updateMyMusicTrack).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Fix image');
  expect(host.textContent).toContain('new.png');
  await submit();
  expect(api.updateMyMusicTrack).toHaveBeenCalledOnce();
  expect(host.textContent).toContain('Pending review');
  expect(host.textContent).not.toContain('Fix image');
  expect(host.textContent).toContain('Changes saved');
});

it('keeps published tracks read-only for members', async () => {
  api.listMyMusicTracks.mockResolvedValue([{ ...track, status: 'published' }]);
  await act(async () => root.render(createElement(MusicManagePage)));
  expect(host.querySelector('input[type=file], button[type=submit]')).toBeNull();
  expect(host.querySelector<HTMLInputElement>('.music-editor-control')?.readOnly).toBe(true);
});
