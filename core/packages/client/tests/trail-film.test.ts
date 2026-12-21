// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import TrailFilmCard from '@/components/account/TrailFilmCard';

const request = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/hooks/useRequireMembership', () => ({ useRequireMembership: () => () => false }));
vi.mock('@/lib/admin-api', () => ({ authHeaders: () => ({}) }));
vi.mock('@/lib/api-base', () => ({ apiUrl: (path: string) => path }));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: request }));
vi.mock('@/components/AppLink', () => ({ default: ({ href }: { href: string }) => createElement('a', { href }) }));

let root: Root;
let host: HTMLDivElement;
async function mount(searchParams = '?film=1', commerceRestricted = false) {
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    searchParams, hasMemory: true,
    children: createElement(TrailFilmCard, { wcaId: '1982THAI01', linkHref: '/account?view=signin', commerceRestricted }),
  })));
}
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  request.mockReset();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
});
const reply = (data: object) => request.mockResolvedValueOnce(Response.json(data));
const click = (selector: string) => act(async () => host.querySelector<HTMLElement>(selector)!.click());

it('defers all requests until opened and only guides an unlinked user to account settings', async () => {
  reply({ state: 'link' });
  await mount('');
  expect(request).not.toHaveBeenCalled();
  await click('.trail-film-entry');
  expect(host.querySelector('dialog a')?.getAttribute('href')).toBe('/account?view=signin');
  expect(host.querySelector('video')?.getAttribute('src')).toBe('/videos/trail/sample-v1.mp4');
  expect(host.querySelector('.trail-film-status button')).toBeNull();
});
it.each([true, false])('honors commerce restrictions (%s) while showing a sample', async restricted => {
  reply({ state: 'subscribe' });
  await mount('?film=1', restricted);
  expect(host.textContent?.includes('订阅 Pro')).toBe(!restricted);
  expect(host.textContent).not.toContain('生成我的影片');
});
it('keeps sample playback interactive while queued and independent of lesson preferences', async () => {
  const preferences = JSON.stringify({ rate: 2, muted: true });
  localStorage.setItem('platform.lesson.playback', preferences);
  try {
    reply({ state: 'queued', ahead: 0 });
    await mount();
    const video = host.querySelector('video')!;
    const play = vi.spyOn(video, 'play').mockImplementation(async () => { video.dispatchEvent(new Event('play')); });
    expect(video.playbackRate).toBe(1);
    expect(video.muted).toBe(false);
    await click('button[aria-label="播放视频"]');
    expect(play).toHaveBeenCalledOnce();
    expect(host.querySelector('button[aria-label="暂停"]')).not.toBeNull();
    await click('button[aria-label="静音"]');
    expect(video.muted).toBe(true);
    expect(localStorage.getItem('platform.lesson.playback')).toBe(preferences);
  } finally {
    localStorage.removeItem('platform.lesson.playback');
  }
});
it('submits no subject, follows queue progress, and stops polling when dismissed', async () => {
  vi.useFakeTimers();
  reply({ state: 'idle' });
  reply({ state: 'queued', ahead: 3 });
  reply({ state: 'rendering', progress: 37 });
  reply({ state: 'ready', playback: '/v1/trail-films/1/video?proof=test', expires: Date.now() + 300_000 });
  await mount();
  const sample = host.querySelector('video');
  expect(sample?.getAttribute('aria-label')).toBe('样片');
  expect(host.querySelector('.trail-film-status :is(input, select, textarea)')).toBeNull();
  await click('.trail-film-action');
  expect(request.mock.calls[1][0]).toBe('/v1/trail-films');
  expect(request.mock.calls[1][1].method).toBe('POST');
  expect(request.mock.calls[1][1].body).toBeUndefined();
  expect(host.textContent).toContain('前方还有 3 人');
  await act(async () => vi.advanceTimersByTimeAsync(5100));
  expect(host.querySelector('progress')?.value).toBe(37);
  expect(host.querySelector('video')).toBe(sample);
  await act(async () => vi.advanceTimersByTimeAsync(5100));
  expect(host.querySelector('video')).not.toBe(sample);
  expect(host.querySelector('video')?.getAttribute('aria-label')).toBe('我的影片');
  expect(host.querySelector('video')?.getAttribute('src')).toContain('?proof=test');
  expect(host.querySelector('a[download]')?.getAttribute('href')).toContain('&download=1');
  await click('dialog header button');
  expect(host.querySelector('dialog')).toBeNull();
  await act(async () => vi.advanceTimersByTimeAsync(310_000));
  expect(request).toHaveBeenCalledTimes(4);
});
