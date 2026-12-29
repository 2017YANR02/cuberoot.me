import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { parseSq1Tokens } from '@cuberoot/shared/sq1-notation';
import { applyAnimFrame } from '@cuberoot/puzzle-render-core/engine/pieceAnim';
import Sq1Cube from '@cuberoot/puzzle-render-core/engine/sq1/Sq1Cube';
import { applySq1Move, isSlashValid, solvedSq1 } from '@cuberoot/puzzle-render-core/engine/sq1/sq1State';
import { applyTurn, EMPTY, playTurns } from '@/lib/video-recon/multi/geometry';
import { sq1Geometry } from '@/lib/video-recon/multi/sq1-geometry';
import { isSq1SolvedPose, sq1GripAfter, sq1ReplayPoint } from '@/lib/video-recon/multi/sq1-grip';
import { rotate } from '@/lib/video-recon/multi/projection';

// Independent reference: integrate only the outermost triangles of the
// simulator's extruded sticker. The triangular caps are not box-centered.
function capCenter(mesh: Mesh) {
  const geometry = mesh.geometry;
  geometry.computeBoundingBox();
  const z = geometry.boundingBox!.max.z;
  const pos = geometry.getAttribute('position');
  const point = (i: number) => new Vector3().fromBufferAttribute(pos, geometry.index?.getX(i) ?? i);
  const center = new Vector3();
  let area = 0;
  for (let i = 0; i < (geometry.index?.count ?? pos.count); i += 3) {
    const a = point(i), b = point(i + 1), c = point(i + 2);
    if (a.z !== z || b.z !== z || c.z !== z) continue;
    const weight = b.clone().sub(a).cross(c.clone().sub(a)).length();
    center.addScaledVector(a.add(b).add(c), weight / 3);
    area += weight;
  }
  return center.divideScalar(area);
}

describe('Square-1 video geometry', () => {
  const puzzle = sq1Geometry();
  const turns = new Map(puzzle.turns.map(turn => [turn.token, turn]));

  it('tracks all 46 physical caps through paired sweeps and left and right cuts in all four grips', () => {
    const cube = new Sq1Cube();
    try {
      const scale = 3 / new Box3().setFromObject(cube).getSize(new Vector3()).y;
      const stickers: { position: () => Vector3; index: number }[] = [];
      cube.traverse(mesh => {
        if (!(mesh instanceof Mesh) || mesh.userData.simRole !== 'sticker') return;
        const center = capCenter(mesh);
        const position = () => center.clone().applyMatrix4(mesh.matrixWorld).multiplyScalar(scale);
        const p = position();
        const index = puzzle.slots.findIndex(s => new Vector3(...s.center).distanceTo(p) < 1e-5);
        expect(puzzle.palette[puzzle.solved[index]]).toBe(mesh.material.color.getHexString());
        stickers.push({ position, index });
      });
      expect(new Set(stickers.map(s => s.index)).size).toBe(46);
      expect(puzzle.solved.filter(c => c !== EMPTY)).toHaveLength(46);
      let state = puzzle.solved, grip = 0;
      const input = '(-3,-3) / (6,-3) / (0,-3) / (0,4) / (-1,6) / y2 / y2 '
        + 'x2 / (3,-2) (-3,2) / x2 z2 / (-6,4) (6,-4) / x2 y2 z2 x2 z2 y2';
      for (const token of puzzle.parse(input)) {
        const turn = turns.get(token)!;
        const anim = cube.beginMove(parseSq1Tokens(token)[0]);
        applyAnimFrame(anim, .4);
        cube.updateMatrixWorld(true);
        const arcErrors = stickers.map(({ position, index }) => {
          const spin = turn.spins.find(s => s.slots.includes(index));
          const p = sq1ReplayPoint(puzzle.slots[index].center, grip, turn, spin, .4);
          return position().distanceTo(new Vector3(...p));
        });
        expect(Math.max(...arcErrors), token).toBeLessThan(1e-5);
        cube.finishMove(anim, parseSq1Tokens(token)[0]);
        cube.updateMatrixWorld(true);
        state = applyTurn(state, turn);
        grip = sq1GripAfter([token], grip);
        expect(grip).toBe(cube.state.grip ?? 0);
        expect(isSq1SolvedPose(puzzle, state)).toBe(cube.complete);
        const errors = stickers.map(s => {
          s.index = turn.to[s.index];
          const p = sq1ReplayPoint(puzzle.slots[s.index].center, grip, undefined, undefined, 0);
          return s.position().distanceTo(new Vector3(...p));
        });
        expect(Math.max(...errors), token).toBeLessThan(1e-5);
      }
    } finally {
      cube.dispose();
    }
  });

  it('closes the fixed chart under rigid flips even when a corner blocks the slice', () => {
    const poses = ['', 'x2', 'y2', 'z2'];
    const bridged = playTurns(puzzle, puzzle.parse('(-1,0)'));
    for (const token of poses.slice(1)) {
      const turn = turns.get(token)!;
      expect(turn.rotation).toBe(true);
      if (token !== 'y2') expect(turn.setupOnly).toBe(true);
      const spin = turn.spins[0];
      for (const i of spin.slots) {
        const p = rotate(puzzle.slots[i].center, spin.axis, spin.radians);
        expect(new Vector3(...p).distanceTo(new Vector3(...puzzle.slots[turn.to[i]].center))).toBeLessThan(1e-5);
      }
      for (const before of poses) {
        const seq = puzzle.parse(before + ' ' + token);
        const moved = playTurns(puzzle, seq, bridged);
        expect(moved).toEqual(playTurns(puzzle, puzzle.parse(poses[sq1GripAfter(seq)]), bridged));
        expect(turns.get('/')!.legal!(moved)).toBe(false);
        expect(isSq1SolvedPose(puzzle, moved)).toBe(false);
      }
    }
    for (const pose of poses) {
      // An odd number of left and right cuts flips both middle slabs.
      const end = playTurns(puzzle, puzzle.parse('/ ' + pose + ' /'));
      expect(isSq1SolvedPose(puzzle, end)).toBe(true);
      expect(isSq1SolvedPose(puzzle, applyTurn(end, turns.get('/')!))).toBe(false);
    }
  });

  it('checks both cut boundaries on each layer, including corners wrapping past 11', () => {
    const slash = turns.get('/')!;
    for (const text of ['', '(1,0) / (0,3) /', '(-3,-3) / (6,-3) / (0,-3) /']) {
      const reference = parseSq1Tokens(text).reduce(applySq1Move, solvedSq1());
      const state = playTurns(puzzle, puzzle.parse(text));
      for (const turn of puzzle.turns) {
        if (turn === slash) continue;
        const moved = applyTurn(state, turn);
        const expected = applySq1Move(reference, parseSq1Tokens(turn.token)[0]);
        expect(slash.legal!(moved), text + ' ' + turn.token).toBe(isSlashValid(expected));
        const inverse = turns.get(turn.inverse)!;
        expect(turn.to.every((j, i) => inverse.to[j] === i)).toBe(true);
      }
      expect(applyTurn(applyTurn(state, slash), slash)).toEqual(state);
    }
    expect(() => playTurns(puzzle, puzzle.parse('(-1,0) /'))).toThrow(/Blocked/);
  });

  it('preserves compact pairs, signed half turns and comments, rejecting unsupported input', () => {
    expect(puzzle.parse('1 / -4-4 / (0, -6) // comment')).toEqual(['(1,0)', '/', '(-4,-4)', '/', '(0,-6)']);
    expect(puzzle.parse('(0,0) /')).toEqual(['/']);
    expect(puzzle.parse("X2' y2 Z2")).toEqual(['x2', 'y2', 'z2']);
    for (const bad of ['(7,0)', '(0,-7)', '(1,0', '(1/0)', '1,,0', 'R', 'x', 'z3']) {
      expect(() => puzzle.parse(bad)).toThrow();
    }
  });
});
