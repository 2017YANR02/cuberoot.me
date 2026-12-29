// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { captionAss, initialCaptionStyle, prepareCaptions } from '@/lib/video-tools/recon-captions';
import { VideoSolveAnalysis, type VerifiedVideoDraft } from '@/app/[lang]/video-recon/VideoSolveAnalysis';

vi.mock('@cuberoot/shared/recon-completion', () => ({
  checkReconCompletion: async () => ({ status: 'solved' }),
}));
vi.mock('@/lib/video-recon/solve-analysis', async original => {
  const api = await original<typeof import('@/lib/video-recon/solve-analysis')>();
  return {
    ...api,
    observeVideoSolve: (...args: Parameters<typeof api.observeVideoSolve>) => ({
      ...api.observeVideoSolve(...args), opening: { timestamp: 0, pose: { rotation: [0, 0, 0, 1] } },
    }),
    analyzeVideoSolve: async (source: { scramble: string }, grip = '') => {
      if (source.scramble === 'U R') {
        const lines = ["R'", "U'"].map((token, i) => ({
          moves: [token], label: i ? 'PLL' : 'cross', moveRanges: [{ ts: i * 500, endTs: i * 500 + 250 }],
        }));
        return { solved: true, result: { text: "R' // cross\nU' // PLL", seconds: 1, scramble: 'U R', inspection: '', lines } };
      }
      const result = { text: "R' // cross", seconds: 1, scramble: 'R', inspection: '', lines: [] };
      return { solved: true, result, cameraOpeningRotation: grip,
        crossNotation: { preferred: 0, variants: [result, { ...result, text: "R' // alternate" }], lineIndex: 0 } };
    },
    videoNotationTimeline: () => [{ offset: 2, timestampMs: 320 }],
  };
});
vi.mock('@/components/ReconNotationBlock', () => ({
  ReconNotationBlock: ({ openingOrientation, crossControl }: { openingOrientation?(): ReactNode; crossControl: ReactNode }) =>
    createElement('div', null, openingOrientation?.(), crossControl),
}));
vi.mock('@cuberoot/timer-ui/video/notation-controls', () => ({
  ReviewOpeningControl: ({ onRotate }: { onRotate(): void }) => createElement('button', { id: 'grip', onClick: onRotate }),
  ReviewCrossControl: ({ onChange }: { onChange(mode: string): void }) => createElement('button', { id: 'cross', onClick: () => onChange('rewrite') }),
}));
vi.mock('@/components/recon/ReconNotationToolbar', () => ({
  ReconNotationToolbar: ({ onEdit }: { onEdit(): void }) => createElement('button', { id: 'edit', onClick: onEdit }),
}));
let editText = "   R' // checked";
vi.mock('@/components/AlgorithmInputRow', () => ({
  AlgorithmInputRow: ({ alg }: { alg: { onChange(text: string): void } }) =>
    createElement('button', { id: 'type', onClick: () => alg.onChange(editText) }),
}));

it('sends only committed notation revisions with a stable movie ID and matching timeline', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const notify = vi.fn();
  const file = new File([], 'take.mp4');
  const props = { scramble: 'R', steps: [{ frame_index: 1, state_moves: ["R'"], geometry_option_index: null }],
    measured: [], fps: 30, start: 0, end: 1, onSeek: vi.fn(), onReviewComplete: notify };
  const render = (position: number) => act(async () => root.render(createElement(VideoSolveAnalysis, {
    ...props, shareMovie: { file, frames: [], origin: 0 }, position,
  })));
  const click = (query: string) => act(async () => host.querySelector<HTMLButtonElement>(query)!.click());
  try {
    await render(0);
    await render(0.1);
    expect(notify).toHaveBeenCalledTimes(1);
    await click('#grip');
    expect(notify.mock.calls[1][0].notation.analysis.cameraOpeningRotation).toBe('y');
    await click('#cross');
    expect(notify.mock.calls[2][0].text).toBe("R' // alternate");
    await click('#edit');
    await click('#type');
    expect(notify).toHaveBeenCalledTimes(3);
    await click('.video-recon-actions .btn-primary');
    await render(0.5);
    expect(notify).toHaveBeenCalledTimes(4);
    expect(notify.mock.calls[3][0]).toMatchObject({ text: "R' // checked", timeline: [{ offset: 2, timestampMs: 320 }] });
    expect(new Set(notify.mock.calls.map(call => call[1])).size).toBe(1);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it.each(['333bf', '333fm'] as const)('exports %s execution without stage labels before and after editing', async reviewEvent => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onReady = vi.fn<(draft?: VerifiedVideoDraft) => void>();
  const onPreview = vi.fn<(draft?: VerifiedVideoDraft) => void>();
  const click = (query: string) => act(async () => host.querySelector<HTMLButtonElement>(query)!.click());
  const check = (draft: VerifiedVideoDraft | undefined) => {
    expect(draft?.solution).not.toMatch(/cross|PLL/);
    const cues = draft!.cues!;
    expect(cues.flatMap(c => c.text.split(' '))).toEqual(["R'", "U'"]);
    expect(cues.every(c => c.start >= 2 && c.end > c.start && c.end <= 3)).toBe(true);
    expect(cues.flatMap(c => c.marks?.map(m => m?.start))).toEqual([2, 2.5]);
    const ass = captionAss(prepareCaptions(cues), { ...initialCaptionStyle, comments: true }, 'Test', 640, 480);
    expect(ass).toContain('Dialogue: 1');
    expect(ass).not.toMatch(/NaN|cross|PLL/);
  };
  try {
    await act(async () => root.render(createElement(VideoSolveAnalysis, {
      reviewEvent, scramble: 'U R', steps: [], measured: [], fps: 30, start: 2, end: 3, position: 2, onSeek: vi.fn(),
      creation: { file: new File([], 'test.mp4'), pause: vi.fn() }, draftTarget: { scramble: 'U R', onReady, onPreview },
    })));
    check(onReady.mock.lastCall?.[0]);
    editText = "R'    U'";
    await click('#edit');
    await click('#type');
    check(onPreview.mock.lastCall?.[0]);
    await click('.video-recon-actions .btn-primary');
    expect(onReady.mock.lastCall?.[0]?.solution).toBe(editText);
    check(onReady.mock.lastCall?.[0]);
  } finally {
    editText = "   R' // checked";
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
