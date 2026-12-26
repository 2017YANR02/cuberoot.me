// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import type { ReviewResult } from '@cuberoot/timer-ui/video/review';
import type { VideoSolveAnalysisProps } from '@/app/[lang]/video-recon/VideoSolveAnalysis';

type CapturedProps = {
  onReviewComplete?: (review: ReviewResult, id: string, start: number) => void;
  shareHost?: VideoSolveAnalysisProps['shareHost'];
};

const captured = vi.hoisted(() => ({}) as { props?: CapturedProps });
vi.mock('@/app/[lang]/timer/_components/TimerVideoReview', () => ({
  TimerVideoReview: (props: CapturedProps) => {
    captured.props = props;
    return null;
  },
}));

import EmbeddedVideoReview from '@/app/[lang]/timer/_components/EmbeddedVideoReview';

it('bridges onReviewComplete and shareHost calls over postMessage to parent host', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const parentPost = vi.fn();
  const fakeParent = { postMessage: parentPost } as unknown as Window;
  const originalParent = window.parent;
  Object.defineProperty(window, 'parent', { value: fakeParent, configurable: true });
  window.location.hash = '#scramble=R+U&shareHost=1';

  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(createElement(EmbeddedVideoReview)));

    // Parent sends viewport message so EmbeddedVideoReview learns parent origin
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        source: fakeParent,
        origin: 'tauri://localhost',
        data: { type: 'cuberoot:video-review:viewport', height: 900, available: 820 },
      }));
    });

    // Save bridge posts review result to parent
    const review: ReviewResult = {
      text: 'R U',
      scramble: "U' R'",
      timeline: [{ offset: 1, timestampMs: 100 }],
      openingMs: 0,
    };
    captured.props?.onReviewComplete?.(review, 'video-clip-1', 0.25);
    expect(parentPost).toHaveBeenCalledWith(
      { type: 'cuberoot:video-review:save', id: 'video-clip-1', start: 0.25, review },
      'tauri://localhost',
    );

    // Share bridge delegates reserve, upload, and copy to parent
    const shareHost = captured.props?.shareHost;
    expect(shareHost).toBeDefined();

    const reservePromise = shareHost!.transport.fetcher('/v1/timer/video-shares', {
      method: 'POST',
      body: JSON.stringify({ start: 0, end: 3 }),
    });
    const reserveCall = parentPost.mock.calls.find(call => call[0]?.type === 'cuberoot:video-review:share-reserve');
    expect(reserveCall).toBeDefined();
    const reserveId = reserveCall![0].requestId as string;
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        source: fakeParent,
        origin: 'tauri://localhost',
        data: { type: 'cuberoot:video-review:share-response', requestId: reserveId, status: 201, id: 'v_abcdef123456' },
      }));
    });
    const reserveRes = await reservePromise;
    expect(reserveRes.status).toBe(201);
    expect(await reserveRes.json()).toEqual({ id: 'v_abcdef123456' });

    const file = new File(['mp4'], 'solve.mp4', { type: 'video/mp4' });
    const uploadPromise = shareHost!.upload('/v1/timer/video-shares/v_abcdef123456/movie', 'host-bridge', file);
    const uploadCall = parentPost.mock.calls.find(call => call[0]?.type === 'cuberoot:video-review:share-upload');
    expect(uploadCall?.[0]).toMatchObject({ id: 'v_abcdef123456', file });
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        source: fakeParent,
        origin: 'tauri://localhost',
        data: { type: 'cuberoot:video-review:share-response', requestId: uploadCall![0].requestId, status: 204 },
      }));
    });
    expect(await uploadPromise).toBe(204);

    const copyPromise = shareHost!.transport.copy!('https://cuberoot.me/timer?video=v_abcdef123456');
    const copyCall = parentPost.mock.calls.find(call => call[0]?.type === 'cuberoot:video-review:share-copy');
    expect(copyCall?.[0]).toMatchObject({ text: 'https://cuberoot.me/timer?video=v_abcdef123456' });
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        source: fakeParent,
        origin: 'tauri://localhost',
        data: { type: 'cuberoot:video-review:share-response', requestId: copyCall![0].requestId, ok: true },
      }));
    });
    await expect(copyPromise).resolves.toBeUndefined();
  } finally {
    await act(async () => root.unmount());
    container.remove();
    Object.defineProperty(window, 'parent', { value: originalParent, configurable: true });
    window.location.hash = '';
    vi.unstubAllGlobals();
  }
});
