// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ReviewFailure } from '@/app/[lang]/video-recon/ReviewFailure';
import type { MoveSearchResult } from '@/lib/video-recon/engine/move-search-types';

const download = vi.hoisted(() => vi.fn());
vi.mock('@/lib/scramble-dist/download', () => ({ downloadBlob: download }));

it('keeps partial moves visible, seeks to the failed interval, stops at its end and exports a redacted report', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const searchResult: MoveSearchResult = {
    status: 'exhausted', frames_received: 30, frames_prepared: 30, frames_searchable: 30, blocked: 0, pending: 0,
    stats: { evaluated_states: 2, furthest_frames: 1, branch_stage: 1 }, solved_frame_index: null, steps: [], ended: true,
    partial_review: { from_ms: 400, to_ms: 900, candidates: 2, steps: [{ ms: 510, moves: ["R'"] }] },
  };
  const view = { searchResult, searchError: '', sourceFps: 30, solveStart: 0, solveEnd: 1, initialScramble: 'R' };
  const movie = document.createElement('video');
  movie.play = vi.fn(async () => {});
  movie.pause = vi.fn();
  const render = (position: number, playing: boolean) => act(async () => root.render(createElement(ReviewFailure, {
    view, position, playing, playback: { movie: { current: movie }, origin: 0.1 },
  })));
  const click = (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
  try {
    await render(0, false);
    expect(host.querySelector('details')?.open).toBe(false);
    expect(host.querySelector('.review-partial-moves')?.textContent).toContain("R'");
    await click('.review-partial-moves button');
    expect(movie.currentTime).toBeCloseTo(0.41);
    await click('.review-partial .timer-video-source-action');
    expect(movie.currentTime).toBeCloseTo(0.3);
    expect(movie.play).toHaveBeenCalledOnce();
    vi.mocked(movie.pause).mockClear();
    await render(0.7, true);
    expect(movie.pause).not.toHaveBeenCalled();
    await render(0.81, true);
    expect(movie.pause).toHaveBeenCalledOnce();
    await click('details .timer-video-source-action');
    expect(download).toHaveBeenCalledOnce();
    const summary = await new Promise<string>(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(download.mock.calls[0][1]);
    });
    expect(JSON.parse(summary)).toMatchObject({ status: 'exhausted', prepared: 30 });
    expect(summary).not.toContain('partial');
    expect(summary).not.toContain('initialScramble');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
