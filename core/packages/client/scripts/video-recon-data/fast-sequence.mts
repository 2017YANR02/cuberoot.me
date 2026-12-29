import {
  applySq1Move, isSlashValid, moveToString, parseSq1Scramble, solvedSq1, type Sq1Move,
} from '@cuberoot/puzzle-render-core/engine/sq1/sq1State';
import { compile } from './motion.mts';
import { seeded } from './fast-raster.mts';

const outer = ['R', 'L', 'U', 'D', 'F', 'B'];

/** Insert a visible turn and recovery at the midpoint. The input scramble,
 * opening and ending states of this control pair are exactly the same. */
export function withUndo(id: string, seed: number, scramble: string, solution?: string) {
  const path = compile(id, seed, scramble, solution).steps.map(s => s.token);
  const at = Math.floor(path.length / 2);
  if (id === 'sq1') {
    path.splice(at, 0, '(3,0)', '(-3,0)');
  } else {
    const neighbors = path.slice(Math.max(0, at - 1), at + 1)
      .map(token => token.replace(/[^a-z]/gi, '').toUpperCase());
    const face = ['U', 'R', 'L', 'B'].find(f => !neighbors.includes(f))!;
    path.splice(at, 0, face, face + "'");
  }
  return path.join(' ');
}

function sq1(random: () => number, count: number): string[] {
  let state = solvedSq1();
  const tokens: string[] = [];
  while (tokens.length < count) {
    // Enumerate legal cuts from the actual shape instead of assuming every
    // 30-degree turn can be followed by a slash.
    const options: Sq1Move[] = [];
    for (let top = -5; top <= 6; top++) for (let bot = -5; bot <= 6; bot++) {
      if ((!top && !bot) || (!tokens.length && (!top || !bot))) continue;
      const token = { kind: 'turn' as const, top, bot };
      if (isSlashValid(applySq1Move(state, token))) options.push(token);
    }
    const turn = options[Math.floor(random() * options.length)];
    state = applySq1Move(state, turn);
    tokens.push(moveToString(turn));
    if (tokens.length < count) {
      state = applySq1Move(state, { kind: 'slice' });
      tokens.push('/');
    }
  }
  return tokens;
}

function legalFromSquare(tokens: string[]) {
  let state = solvedSq1();
  for (const turn of parseSq1Scramble(tokens.join(' '))) {
    if (turn.kind === 'slice' && !isSlashValid(state)) return false;
    state = applySq1Move(state, turn);
  }
  return true;
}

function sequence(id: string, random: () => number, count: number) {
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
  if (id === 'sq1') return sq1(random, count);
  const order = Number(id[0]);
  const families: Record<string, string[]> = {
    pyram: ['U', 'R', 'L', 'B'], skewb: ['U', 'R', 'L', 'B'],
    fto: ['U', 'R', 'L', 'F', 'D', 'B', 'BL', 'BR'],
    minx: ['U', 'F', 'R', 'L', 'BL', 'BR', 'BF'],
  };
  let last = '';
  const turns: string[] = [];
  for (let k = 0; k < count; k++) {
    let face = pick((families[id] ?? outer).filter(f => f !== last));
    if (order >= 4) {
      if (k % 6 === 0) face = (order >= 6 ? '3' : '') + face + 'w';
      if (k % 6 === 2) face = '2' + face;
    }
    if (id === 'pyram' && k % 6 === 3) face = face.toLowerCase();
    last = face.replace(/[0-9w]/g, '').toUpperCase();
    const amount = Number.isInteger(order) && random() < .20 ? '2' : random() < .5 ? "'" : '';
    turns.push(face + amount);
  }
  return turns;
}

/** Make seeded clips with a verified but non-literal inverse scramble. Scheduling
 * and the camera use separate random streams so they can vary independently. */
export function randomTake(id: string, seed: number, count: number) {
  const random = seeded(seed ^ 0x737c4132);
  let forward = sequence(id, random, count);
  // Every path below is passed to compile() again, which independently checks
  // that the equivalent setup followed by the exact rendered turns solves.
  let setup = compile(id, seed, forward.join(' ')).steps.map(s => s.token);
  if (id === 'sq1') {
    // An inverse is legal from its own endpoint, not necessarily from a
    // square. Orient the pair so the setup can physically start at solved.
    const reverse = legalFromSquare(setup);
    if (!reverse) [setup, forward] = [forward, setup];
    const index = reverse ? setup.length - 1 : 0;
    const turn = parseSq1Scramble(setup[index])[0];
    if (turn.kind !== 'turn') throw new Error('Expected a compound Square-1 turn');
    setup.splice(index, 1, '(' + turn.top + ',0)', '(0,' + turn.bot + ')');
  } else if (Number(id[0])) {
    // A turn commutes with its opposite, including widths up to N/2.
    const index = Math.floor(random() * setup.length);
    const token = setup[index];
    const opposite = outer[outer.indexOf(token.match(/[RLUDFB]/)![0]) ^ 1];
    setup.splice(index, 1, opposite, token, opposite + "'");
  } else {
    const index = Math.floor(random() * setup.length);
    const token = setup[index];
    const inverse = token.endsWith("'") ? token.slice(0, -1) : token + "'";
    setup.splice(index, 1, ...Array<string>(id === 'minx' ? 4 : 2).fill(inverse));
  }
  return [setup.join(' '), forward.join(' ')];
}
