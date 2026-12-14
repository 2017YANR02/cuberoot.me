import { describe, expect, it } from 'vitest';
import { ivyApplyStandard, ivyDisplayState } from '@cuberoot/puzzle-solvers/ivy';
import { IVY_63_EXAMPLES, IVY_ALTERNATIVES, IVY_CENTER_CYCLES, IVY_PAIR_FINISHES } from '@/app/[lang]/tutorial/_ivy63-data';
import { ivyFinishIndex, readIvyFinish } from '@/app/[lang]/tutorial/_ivy63-recognition';

// BV1QDTv66ERq. Source colors in URFBLD order, then front, right and
// bottom sticker triples at inspection. B turns leave both visible centers
// unchanged, so the bottom stickers help distinguish hidden openings.
const observations = [
  ['OBWYGR', 'OBW', 'YGB', 'RRR', 'BG WG WB YB YO WO WB'],
  ['YOGBRW', 'YRG', 'BGO', 'WYR', 'RG BG BG BR YR YO GO'],
  ['GWROYB', 'GBB', 'GYR', 'WWO', 'BY BY YO RO RW OW OG RG RW'],
  ['WOBGRY', 'RGB', 'OYO', 'YOR', 'GY GW GW OW OG BG BO'],
  ['RBYWGO', 'RGY', 'RRB', 'OWG', 'GR GR WR WB RB RY GY GB YB'],
];

describe('Ivy 63 replays', () => {
  it('matches the five readings and the opening tradeoffs', () => {
    const rows = ivyFinishIndex();
    expect(IVY_63_EXAMPLES.map(item => item.reading)).toEqual(['FBURL', 'LBRBF', 'FRULB', 'LRFBU', 'FRFLU']);
    expect(IVY_63_EXAMPLES.map(item => rows.get(item.reading)?.depth)).toEqual([6, 4, 6, 4, 7]);
    for (const item of IVY_63_EXAMPLES) {
      expect(rows.get(item.reading)?.solutions).toContain(item.finish.join(' '));
    }
    expect(rows.get('FRULB')?.solutions).toContain("R L' R' L R L'");
    const direct = readIvyFinish(IVY_63_EXAMPLES[1].setup + " B'");
    expect(direct).toBe('FBBLF');
    expect(rows.get(direct)?.depth).toBe(8);
    for (const [i, alternative] of [[0, IVY_ALTERNATIVES.keepFront1], [1, IVY_ALTERNATIVES.direct2], [3, IVY_ALTERNATIVES.keepFront4]] as const) {
      expect(ivyDisplayState(IVY_63_EXAMPLES[i].setup + ' ' + alternative)).toEqual(ivyDisplayState(''));
    }
  });

  it('distinguishes the quiz lookalike and recognizes the second quiz after D', () => {
    const drill = ivyDisplayState("L' R");
    const second = ivyDisplayState(IVY_63_EXAMPLES[1].setup + " L B'");
    for (const state of [second, drill]) {
      expect(state.centers[4]).toBe(0);
      expect([state.petals[1][0], state.centers[0], state.petals[0][0]]).toEqual([2, 1, 1]);
    }
    expect(readIvyFinish("L' R")).toBe('LBRLB');
    expect(ivyFinishIndex().get('LBRLB')?.solutions).toEqual(["R' L"]);
    expect(readIvyFinish("R' L R L' D' D")).toBe('UUBFR');
  });

  it('picks the matching top corner first in every two- and four-turn case with both corners twisted', () => {
    const table = new Set<string>();
    for (const { corners, bySide } of IVY_PAIR_FINISHES) {
      bySide.forEach((pairs, side) => {
        pairs.forEach(({ reading, setup, alg }, i) => {
          const { centers, petals } = ivyDisplayState(setup);
          expect(reading.slice(0, 2)).toBe(corners);
          expect(petals[1 - side][0]).toBe(centers[0]);
          expect(alg[0]).toBe(side === 0 ? 'L' : 'R');
          expect(alg.split(' ')).toHaveLength(2 + i * 2);
          expect(ivyFinishIndex().get(reading)?.solutions).toContain(alg);
          table.add(reading);
        });
      });
    }
    const matches = [...ivyFinishIndex()].filter(([key, row]) =>
      !key.slice(0, 2).includes('U') && (row.depth === 2 || row.depth === 4));
    expect(table.size).toBe(16);
    expect(table).toEqual(new Set(matches.map(([key]) => key)));
  });

  it.each(observations.map((row, i) => ({ i, row })))('matches the source colors at index $i', ({ i, row }) => {
    const [colors, front, right, bottom, path] = row;
    const { setup, alg, finish } = IVY_63_EXAMPLES[i];
    const moves = alg.split(' ');
    const states = Array.from({ length: moves.length + 1 }, (_, n) =>
      ivyDisplayState([setup, ...moves.slice(0, n)].join(' ')));
    const triple = (state: typeof states[number], face: number, a: number, b: number) =>
      colors[state.petals[a][face]] + colors[state.centers[face]] + colors[state.petals[b][face]];
    expect(triple(states[0], 2, 1, 2)).toBe(front);
    expect(triple(states[0], 1, 0, 2)).toBe(right);
    expect(triple(states[0], 5, 2, 3)).toBe(bottom);
    expect(states.map(({ centers }) => colors[centers[2]] + colors[centers[1]]).join(' ')).toBe(path);
    for (const state of states.slice(-1 - finish.join(' ').split(' ').length)) {
      expect(triple(state, 5, 2, 3)).toBe(colors[5].repeat(3));
    }
    expect(states.at(-1)).toEqual(ivyDisplayState(''));
  });

  it('gives the same four-turn finish for solves 1 and 3', () => {
    const checkpoint = (i: number) => {
      const { setup, opening, finish } = IVY_63_EXAMPLES[i];
      return ivyDisplayState([setup, opening, finish[0]].join(' '));
    };
    expect(checkpoint(0)).toEqual(checkpoint(2));
    expect(checkpoint(0).centers).toEqual([3, 1, 2, 4, 0, 5]);
  });

  it('routes the indicated centers both ways and covers all 60 finishes in at most two cycles', () => {
    const faces = 'URFBLD';
    const turns = [''];
    for (const { cycle, alg, inverse } of IVY_CENTER_CYCLES) {
      const [a, b, c] = [...cycle].map(face => faces.indexOf(face));
      const centers = [0, 1, 2, 3, 4, 5];
      [centers[b], centers[c], centers[a]] = [a, b, c];
      expect(ivyApplyStandard(alg)).toEqual({ centers, corners: [0, 0, 0, 0] });
      expect(ivyApplyStandard(alg + ' ' + inverse)).toEqual(ivyApplyStandard(''));
      turns.push(alg, inverse);
    }
    const outcomes = turns.flatMap(a => turns.map(b => ivyApplyStandard(a + ' ' + b).centers.join('')));
    expect(new Set(outcomes).size).toBe(60);
  });
});

// Independent model in face letters. Keep both hidden centers through the
// traversal so the five-character projection itself is under test.
function turn(state: string, move: string): string {
  if (move.endsWith("'")) return turn(turn(state, move[0]), move[0]);
  const [left, right, u, f, r, b, l] = state;
  if (move === 'L') return ['UFLU'['UFL'.indexOf(left) + 1], right, l, u, r, b, f].join('');
  if (move === 'R') return [left, 'UBRU'['UBR'.indexOf(right) + 1], r, f, b, u, l].join('');
  throw new Error(move);
}

it('identifies all 540 fixed-base states uniquely and lists only shortest solutions', () => {
  const solved = 'UUUFRBL';
  const distances = new Map([[solved, 0]]);
  for (const [state, depth] of distances) {
    for (const move of ['R', "R'", 'L', "L'"]) {
      const next = turn(state, move);
      if (!distances.has(next)) distances.set(next, depth + 1);
    }
  }
  const index = ivyFinishIndex();
  expect(distances.size).toBe(540);
  expect(index.size).toBe(540);
  expect(Math.max(...distances.values())).toBe(10);
  for (const [state, depth] of distances) {
    const row = index.get(state.slice(0, 5))!;
    expect(row.depth).toBe(depth);
    expect(row.setup.split(' ').filter(Boolean).reduce(turn, solved)).toBe(state);
    expect(row.solutions.length).toBeGreaterThan(0);
    for (const solution of row.solutions) {
      const moves = solution.split(' ').filter(Boolean);
      expect(moves).toHaveLength(depth);
      expect(moves.reduce(turn, state)).toBe(solved);
    }
  }
});
