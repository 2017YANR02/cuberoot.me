import { expect, it } from 'vitest';
import { orientFourReplay } from '@/lib/video-recon/multi/four-grip';
import { fourStageText } from '@/lib/video-recon/multi/four-stages';
import type { MultiResult } from '@/lib/video-recon/multi/types';

function take(scramble: string, sequence: string, yaw: number): MultiResult {
  const moves = sequence.split(' ').map((token, i) => ({
    token, start: .1 + i * .3, end: .3 + i * .3, uncertain: false,
  }));
  return {
    event: '444', puzzle: '444', status: 'matched', moves, scramble, frames: 31, elapsedMs: 0, coverage: 1,
    diagnostics: {
      version: 'four-local-v1', width: 160, height: 160, candidates: 1, anchor: 30, finishScore: 1,
      intervals: moves.filter(m => !/^[xyz]/.test(m.token)).map(m => ({
        from: Math.round(m.start * 30), to: Math.round(m.end * 30), peak: Math.round(m.end * 30),
      })),
      track: Array.from({ length: 31 }, (_, i) => ({
        time: i / 30, pose: [80, 80, 32, yaw, .55, 0, .02], fit: 1, motion: 0,
      })),
    },
  };
}

it('derives inspection from the camera and preserves real back turns at the opposite angle', () => {
  const input = take("B'", 'B', Math.PI);
  const replay = orientFourReplay(input);
  expect(replay.initialGrip).toBe('y2');
  expect(replay.moves.map(m => m.token)).toEqual(['F']);
  expect(replay.diagnostics?.playerView?.sourceMoves).toEqual(input.moves);
  expect(replay.diagnostics?.intervals[0].token).toBe('F');
  expect(orientFourReplay(replay)).toBe(replay);
  expect(orientFourReplay(take("B'", 'B', 0)).moves[0].token).toBe('B');
});

it('keeps separately timed quarters across an internal basis change and leaves reference moves alone', () => {
  const input = take('D2', "D z' R", 0);
  input.moves[1].inferredTiming = true;
  const replay = orientFourReplay(input);
  expect(replay.diagnostics?.playerView?.combined).toEqual([]);
  expect(replay.moves.filter(m => !/^[xyz]/.test(m.token))).toHaveLength(2);
  const reference = { ...input, referenceOnly: true as const };
  expect(orientFourReplay(reference)).toBe(reference);
  const failed = { ...input, scramble: 'R' };
  expect(orientFourReplay(failed)).toBe(failed);
});

it('retains width, direction and signed half turns when grouping the back layers', () => {
  const notation = fourStageText(take('', "Bw2' 3Bw' B", 0));
  const words = notation.split('\n').flatMap(row => row.split('//')[0].trim().split(/\s+/));
  expect(words).toEqual(["Bw2'", "3Bw'", 'B']);
});
