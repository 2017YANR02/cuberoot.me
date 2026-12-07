import { deepStrictEqual } from 'node:assert';
import { describe, expect, it } from 'vitest';
import { invertCornerMoves, reduceCornerMoves, type CornerMove } from '@cuberoot/puzzle-render-core/engine/cornerNotation';
import { applyDinoScramble, dinoMovesToString, parseDinoMoves } from '@cuberoot/puzzle-render-core/engine/dino/dinoState';
import { applyRediScramble, rediMovesToString, parseRediMoves } from '@cuberoot/puzzle-render-core/engine/redi/rediState';
import { applyRexScramble, rexMovesToString, parseRexMoves } from '@cuberoot/puzzle-render-core/engine/rex/rexState';

const turns: CornerMove[] = Array.from({ length: 8 }, (_, corner) =>
  ([1, -1] as const).map(dir => ({ corner, dir }))).flat();

describe.each([
  { name: 'Dino', parse: parseDinoMoves, format: dinoMovesToString, state: applyDinoScramble },
  { name: 'Redi', parse: parseRediMoves, format: rediMovesToString, state: applyRediScramble },
  { name: 'Rex', parse: parseRexMoves, format: rexMovesToString, state: applyRexScramble },
])('$name corner notation', ({ parse, format, state }) => {
  it('preserves the state and exact canonical tokens for all sequences through three turns', () => {
    const solved = state([]);
    let frontier: CornerMove[][] = [[]];
    for (let length = 0; length <= 3; length++) {
      for (const moves of frontier) {
        const reduced = reduceCornerMoves(parse(format(moves)));
        deepStrictEqual(state(reduced), state(moves));
        deepStrictEqual(state([...moves, ...invertCornerMoves(moves)]), solved);
        // Independent oracle for up to three turns: sum each run modulo three.
        const expected: CornerMove[] = [];
        for (let from = 0; from < moves.length;) {
          const corner = moves[from].corner;
          let sum = 0;
          do { sum += moves[from++].dir; } while (from < moves.length && moves[from].corner === corner);
          const mod = ((sum % 3) + 3) % 3;
          if (mod) expected.push({ corner, dir: mod === 1 ? 1 : -1 });
        }
        deepStrictEqual(format(reduced), format(expected));
        deepStrictEqual(invertCornerMoves(moves), moves.map(({corner, dir}) => ({corner, dir: -dir})).reverse());
      }
      if (length < 3) frontier = frontier.flatMap(prefix => turns.map(move => [...prefix, move]));
    }
  });

  it('folds across cancelled pairs and accepts whitespace and unknown editor tokens', () => {
    const [a, b] = [turns[0], turns[2]];
    const cancel = format([a, b, ...invertCornerMoves([b]), a]);
    const text = ('  ' + cancel + '  invalid!\n').repeat(100);
    expect(format(reduceCornerMoves(parse(text)))).toBe(format(invertCornerMoves([a])));
    expect(reduceCornerMoves(parse('   invalid!  '))).toEqual([]);
  });
});
