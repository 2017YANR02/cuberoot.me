import { describe, expect, it, vi } from 'vitest';
import { FrameSelector } from '@/lib/video-recon/engine/frame-stream';
import { alignKnownOpening } from '@/lib/video-recon/engine/known-opening';
import { openingResample } from '@/lib/video-recon/engine/opening-resample';
import { SEARCH_MEMORY_ERROR } from '@/lib/video-recon/pose-fitter/runtime/search-memory.mjs';
import type { MoveSearchResult } from '@/lib/video-recon/engine/move-search-types';

describe('one high-rate opening retry', () => {
  const source = { videoEvent: '333', sourceFps: 100, solveStart: 2, solveEnd: 8, initialScramble: '', openingHoldSeconds: 0 };
  const first = { status: 'running', frames_received: 180,
    opening_diagnostic: { rejections: [{ reason: 'opening_support', at_ms: 2220 }] } } as MoveSearchResult;
  const weakView = vi.fn(() => [{ index: 8, reason: 'uncertain' as const, timestamp: 2.27 }]);

  it('keeps original PTS, the opening frame and a 30 Hz cap at both phases', () => {
    const pts = Array.from({ length: 100 }, (_, i) => 2 + i / 100);
    const sample = (phase = 0) => {
      const selector = new FrameSelector(100, 30, 2, 0, phase);
      return pts.filter(t => selector.accept(t)).map(t => Math.round(t * 1000));
    };
    expect(sample()).toHaveLength(30);
    expect(sample(0.01)).toHaveLength(30);
    expect(sample().slice(0, 4)).toEqual([2000, 2040, 2070, 2100]);
    expect(sample(0.01).slice(0, 4)).toEqual([2000, 2050, 2080, 2110]);
  });

  it('needs both an early problem and a recoverable first failure, with time remaining', () => {
    expect(openingResample(source, 2300, first, '', weakView)).toMatchObject({ first_frames: 180, offset_ms: 10 });
    const known = { ...source, initialScramble: 'U R2' };
    expect(openingResample(known, 2300, first, '', weakView)).toBeUndefined();
    expect(openingResample(known, 2300, first, SEARCH_MEMORY_ERROR, weakView)?.reason).toBe('memory_limit');
    expect(openingResample(source, 2300, first, '', () => [])).toBeUndefined();
    expect(openingResample(source, 23000, first, '', weakView)).toBeUndefined();
    for (const ignored of [{ videoEvent: '333bf' }, { videoEvent: '333mbf' }, { sourceFps: 50 }, { solveStart: 0 }]) {
      expect(openingResample({ ...source, ...ignored }, 2300, first, '', weakView)).toBeUndefined();
    }
  });

  it('rejects a plausible reverse solution for a different start and rejects a wrong sequence for the right start', async () => {
    const candidate = { status: 'solved', inferred_scramble: 'R U', steps: [
      { frame_index: 400, state_moves: ["U'"] }, { frame_index: 530, state_moves: ["R'"] },
    ] } as MoveSearchResult;
    expect(await alignKnownOpening('R U', candidate)).toBeDefined();
    expect(await alignKnownOpening('R U F', candidate)).toBeUndefined();
    expect(await alignKnownOpening('R U', candidate, 500)).toBeUndefined();
  });
});
