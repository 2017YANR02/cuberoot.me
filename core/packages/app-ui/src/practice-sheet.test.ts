// @vitest-environment jsdom
import { Blob as NodeBlob } from 'node:buffer';
import { afterEach, expect, it, vi } from 'vitest';
import { MOBILE_PRACTICE_SHEET } from '@cuberoot/shared/mobile-embed';
import { exportPracticeSheet } from './practice-sheet';

afterEach(() => { vi.unstubAllGlobals(); });
const page = 'https://cuberoot.me/zh';
const options: Parameters<typeof exportPracticeSheet>[1] = {
  puzzle: '3x3', set: 'pll', cases: [], title: 'PLL', filename: 'pll-trainer',
  mode: 'recap', probMode: 'uniform', recapOrder: 'seq', scrambleKind: 'inv',
  scrambleOpts: {}, showThumb: true, pureScramble: false,
};

it('only sends the sheet to its trusted frame and exports the PDF through the native picker', async () => {
  const save = vi.fn();
  // MessageChannel comes from Node and structured-clones its own Blob class.
  vi.stubGlobal('Blob', NodeBlob);
  const progress = vi.fn();
  const result = exportPracticeSheet(page, options, 'dark', page, save, new AbortController().signal, progress);
  const frame = document.querySelector('iframe')!;
  const source = frame.contentWindow!;
  const post = vi.spyOn(source, 'postMessage').mockImplementation(() => {});
  const ready = (origin: string, sender: Window) => window.dispatchEvent(
    new MessageEvent('message', { origin, source: sender, data: { type: MOBILE_PRACTICE_SHEET } }));
  ready('https://example.com', source);
  ready('https://cuberoot.me', window);
  expect(post).not.toHaveBeenCalled();
  ready('https://cuberoot.me', source);
  const [request, origin, channels] = post.mock.calls[0] as unknown as [unknown, string, MessagePort[]];
  expect(origin).toBe('https://cuberoot.me');
  expect(request).toMatchObject({ options, theme: 'dark' });
  const pdf = new Blob(['%PDF-'], { type: 'application/pdf' });
  channels[0].postMessage(100);
  channels[0].postMessage(pdf);
  await result;
  expect(progress).toHaveBeenCalledWith(100);
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ type: 'application/pdf' }), 'pll-trainer.pdf');
  expect(frame.isConnected).toBe(false);
});

it('removes the rendering frame on cancellation before the network responds', async () => {
  const controller = new AbortController();
  const save = vi.fn();
  const result = exportPracticeSheet(page, options, 'light', page, save, controller.signal, vi.fn());
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: 'AbortError' });
  expect(document.querySelector('iframe')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});
