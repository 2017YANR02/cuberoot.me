import { expect, it } from 'vitest';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import { puzzle } from '@/lib/video-recon/multi/minx-camera';
import { spans } from '@/lib/video-recon/multi/minx-evidence';
import { alignCenters, writeTurns } from '@/lib/video-recon/multi/minx-notation';
import { sequence } from '@/lib/video-recon/multi/minx-sequence';
import { seed } from '@/lib/video-recon/multi/minx-track';

it('tracks Megaminx fifths from sticker observations and writes playable inverse doubles', () => {
  const pose = camera({ x: 64, y: 64, scale: 22, yaw: .3, roll: 0, pitch: .4, perspective: .03 });
  // Track backwards from a solved anchor. Two adjacent fifths are a single
  // double turn; a later inverse action must remain a separate step.
  const frames = Array.from({ length: 12 }, (_, i) => ({
    time: i / 30, width: 128, height: 128, ink: new Uint8Array(128 * 128), light: new Uint8Array(128 * 128),
  }));
  const nodes = frames.map((_, i) => seed(puzzle.solved, pose, frames.length - i - 1));
  const read = nodes.map((_, i) => {
    const state = playTurns(puzzle, puzzle.parse(i < 3 ? '' : i < 5 ? 'U' : i < 9 ? 'U2' : "U2 R'"));
    const votes = new Float32Array(state.length * 12);
    state.forEach((value, j) => { votes[12 * j + value] = 1; });
    return { total: state.length, possible: state.length, dominant: Uint8Array.from(state), support: new Float32Array(state.length).fill(1), votes };
  });
  const { nodes: chain, probes } = sequence(nodes, read, { beam: 32, cost: 1, look: .25 });
  const evidence = spans(chain, read);
  expect(evidence.moves.map(m => m.turn.token)).toEqual(['U', 'U', "R'"]);
  const result = writeTurns({ chain, probes, read, evidence, flanks: false }, frames)!;
  expect(result.moves.map(m => m.token)).toEqual(['R', "U2'"]);
  expect(playTurns(puzzle, puzzle.parse(result.setup + " R U2'"))).toEqual(puzzle.solved);
});

it('restores the centre frame after Megaminx competition wide notation', () => {
  const sequence = puzzle.parse("R++ D-- U R-- D++ U'");
  const setup = playTurns(puzzle, sequence);
  const aligned = alignCenters(setup)!;
  expect(aligned.state.slice(0, 12)).toEqual(puzzle.solved.slice(0, 12));
  expect(playTurns(puzzle, puzzle.parse(aligned.grip), setup)).toEqual(aligned.state);
});
