import { pyraVMasks, pyraVComplete, turnPyraV } from '@cuberoot/puzzle-solvers/pyra';
import { parseScramble } from '@cuberoot/puzzle-solvers/cube-moves';
import { normalizeWcaScramble } from './normalize_wca_scramble';
import { platformDrills, platformTraceSupported, platformContinuityTurnValid } from './platform';
import { simplifyAlg } from './recon/cube3';
import { CUBE_ORIENTATIONS, orientedFaceColors } from './timer/cube-orientation';
import { isF2l } from './timer/reconstruct/cfop-detect';
import { METHODS } from './timer/reconstruct/methods';
import { applyMoves, applyScramble, isSolvedFaces, toFaceletString, type CubeFaces } from './timer/reconstruct/state';
import { orientationTables, stepSolved, stepSolvedInFrame, type CubeStep } from './timer/reconstruct/steps';
import { timerSmartCubeTrainingComplete, timerSmartCubeTrainingStep } from './timer/smart-cube-training';
import { generateTimerTrainerScramble, TIMER_DRILL_AUFS } from './timer/trainer-scramble';

type Random = () => number;
const faces = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
const colorSchemes = CUBE_ORIENTATIONS.map(({ value }) => orientedFaceColors(value));
const eoLine = METHODS.zz.stages.find(stage => stage.key === 'eoline')!;
const frameTurns = new Map(CUBE_ORIENTATIONS.map(({ value }) => [value, parseScramble(value)]));

// Read a 2×2 layer as the four corners of the 3×3 D layer, in each of the six grips.
const firstLayers = orientationTables().slice(0, 6).map(perm =>
  [[27, 29, 33, 35], [15, 17], [24, 26], [42, 44], [51, 53]].map(group =>
    group.map(i => Math.floor(perm[i] / 9) * 4 + [0, 2, 6, 8].indexOf(perm[i] % 9))));

function centersSolved(cube: CubeFaces, n: number) {
  const scheme = colorSchemes.find(colors => faces.every(face => cube[face][n + 1] === colors[face]));
  return !!scheme && faces.every(face => {
    for (let r = 1; r < n - 1; r++) for (let c = 1; c < n - 1; c++) {
      if (cube[face][r * n + c] !== scheme[face]) return false;
    }
    return true;
  });
}

// Every physical edge appears on two faces. Check both strips, never only the visible side.
function edgesPaired(cube: CubeFaces, n: number) {
  return faces.every(face => {
    const a = cube[face];
    for (let i = 2; i < n - 1; i++) {
      if (a[i] !== a[1] || a[n * (n - 1) + i] !== a[n * (n - 1) + 1]
        || a[i * n] !== a[n] || a[i * n + n - 1] !== a[2 * n - 1]) return false;
    }
    return true;
  });
}

export type PlatformDrillPosition = CubeFaces | string[];

export function platformDrillStart(eventId: string, scramble: string): PlatformDrillPosition {
  return eventId === 'pyram' ? scramble.split(' ').reduce(turnPyraV, pyraVMasks()) : applyScramble(Number(eventId[0]), scramble);
}

export function platformDrillTurn(eventId: string, state: PlatformDrillPosition, token: string): PlatformDrillPosition | null {
  if (Array.isArray(state)) return eventId === 'pyram' && /^[URLB]'?$/.test(token) ? turnPyraV(state, token) : null;
  const n = Number(eventId[0]);
  return platformContinuityTurnValid(n, token) ? applyMoves(state, n, parseScramble(token)) : null;
}

// The trace stays in the verified scramble frame. A goal can be reached in
// any grip, but all of its prerequisites must hold in that SAME grip.
function finishMask(drill: string): CubeStep | undefined {
  switch (drill) {
    case 'fb': case 'sb': case 'eoll': return drill;
    case 'ocll': return 'oll'; // Keep the previously oriented edges.
    case 'pll': case 'll': case 'zzll': case 'zbll': case 'ell': case 'lse': return 'solved';
    case 'cross': case 'f2l': case 'oll': case 'coll': case 'cmll': case 'cll': case 'ollcp': case 'zbls': {
      const step = timerSmartCubeTrainingStep(drill);
      return step && step !== 'eocp' ? step : undefined;
    }
    default: return undefined;
  }
}

export function platformDrillCompleteInFrame(drill: string, cube: CubeFaces, orientation = ''): boolean {
  const turns = frameTurns.get(orientation);
  if (!turns) return false;
  const f = turns.length ? applyMoves(cube, 3, turns) : cube;
  const s = toFaceletString(f);
  const mask = finishMask(drill);
  if (mask) return stepSolvedInFrame(mask, s);
  if (drill === 'eocp') return timerSmartCubeTrainingComplete('eocp', s, '');
  // Roux allows rolling a block relative to the M-slice. ZZ must keep the
  // block aligned with the line in this frame, including the side centres.
  if (drill === 'zzleft') {
    if (!stepSolvedInFrame('fb', s) || f.D[3] !== f.D[4] || f.F[6] !== f.F[4] || f.B[8] !== f.B[4]) return false;
  } else if (drill === 'zzright') {
    if (!isF2l(f)) return false;
  } else if (drill !== 'eoline') return false;
  return eoLine.done(f, s);
}

export function platformDrillComplete(eventId: string, drill = 'full', cube: PlatformDrillPosition): boolean {
  if (Array.isArray(cube)) return eventId === 'pyram' && drill === 'v' && pyraVComplete(cube);
  const n = Number(eventId[0]);
  if (!platformTraceSupported(eventId) || !faces.every(face => cube[face].length === n * n)
    || !platformDrills(eventId).some(item => item.id === drill)) return false;
  if (drill === 'full' || drill === 'slow') return isSolvedFaces(cube);
  if (n === 2) {
    if (drill === 'face') return faces.some(face => cube[face].every(c => c === cube[face][0]));
    if (drill === 'layer') {
      const s = toFaceletString(cube);
      return firstLayers.some(layer => layer.every(group => group.every(i => s[i] === s[group[0]])));
    }
    return isSolvedFaces(cube);
  }
  if (n > 3) {
    if (drill === 'centers') return centersSolved(cube, n);
    if (drill === 'edges' || drill === 'last-two-edges') return centersSolved(cube, n) && edgesPaired(cube, n);
    return isSolvedFaces(cube);
  }
  const s = toFaceletString(cube);
  const mask = finishMask(drill);
  // The existing mask engine uses six faces for axial goals and all 24
  // orientations for Roux. Only ZZ and EOCP need a framed cubie check.
  if (mask) return stepSolved(mask, s);
  if (drill === 'eocp' && !stepSolved('eoll', s)) return false;
  if (drill === 'zzleft' && !stepSolved('fb', s)) return false;
  if (drill === 'zzright' && !stepSolved('f2l', s)) return false;
  return CUBE_ORIENTATIONS.some(({ value }) => platformDrillCompleteInFrame(drill, cube, value));
}

const prerequisite: Partial<Record<string, CubeStep>> = {
  f2l: 'cross', oll: 'f2l', pll: 'oll', ll: 'f2l', coll: 'eoll', zbll: 'eoll',
  eoll: 'f2l', ocll: 'eoll', ollcp: 'f2l', eocp: 'f2l', cll: 'f2l', ell: 'cll', zbls: 'cross',
  sb: 'fb', cmll: 'sb', lse: 'cmll',
};

// The instructions describe the starting position in the displayed grip.
// Completion and the one-turn exclusion below are always colour neutral.
function threePrerequisite(drill: string, cube: CubeFaces) {
  const start = prerequisite[drill];
  if (start && !stepSolvedInFrame(start, toFaceletString(cube))) return false;
  if (drill === 'zzleft') return platformDrillCompleteInFrame('eoline', cube);
  if (drill === 'zzright') return platformDrillCompleteInFrame('zzleft', cube);
  if (drill === 'zzll') return platformDrillCompleteInFrame('zzright', cube);
  if (drill === 'zbls') return !platformDrillCompleteInFrame('f2l', cube);
  if (drill === 'eocp') return !platformDrillCompleteInFrame('eoll', cube);
  return true;
}

function twoPrerequisite(drill: string, cube: CubeFaces) {
  if (drill === 'layer') return !platformDrillComplete('222', 'face', cube);
  if (!['cll', 'eg', 'eg1', 'eg2'].includes(drill)) return true;
  const bars = [cube.F, cube.R, cube.B, cube.L].filter(side => side[2] === side[3]).length;
  return cube.D.every(sticker => sticker === cube.D[0]) && (drill === 'eg'
    || (drill === 'cll' && bars === 4) || (drill === 'eg1' && bars === 1) || (drill === 'eg2' && bars === 0));
}

const pyraTurns = ['U', 'R', 'L', 'B'].flatMap(face => [face, face + "'"]);
const firstTurns = new Map([2, 3, 4, 5, 6, 7].map(n => {
  const bases: string[] = [...faces];
  if (n === 3) bases.push('M', 'E', 'S');
  if (n >= 4) bases.push(...faces.map(face => face + 'w'));
  if (n >= 6) bases.push(...faces.map(face => '3' + face + 'w'));
  return [n, bases.flatMap(base => ['', "'", '2'].map(suffix => parseScramble(base + suffix)))];
}));

/** Shared by the timer's local providers, issued scrambles and the API generator. */
export function platformDrillCanStart(eventId: string, drill: string, scramble: string): boolean {
  if (!platformTraceSupported(eventId, drill) || !platformDrills(eventId).some(item => item.id === drill)) return false;
  const n = Number(eventId[0]);
  const moves = scramble.trim().split(/\s+/);
  if (!moves.every(token => eventId === 'pyram' ? pyraTurns.includes(token) : platformContinuityTurnValid(n, token))) return false;
  const state = platformDrillStart(eventId, moves.join(' '));
  const complete = (position: PlatformDrillPosition) => platformDrillComplete(eventId, drill, position);
  if (complete(state)) return false;
  if (Array.isArray(state)) return !pyraTurns.some(move => complete(turnPyraV(state, move)));
  if (n === 2 && !twoPrerequisite(drill, state)) return false;
  if (n === 3 && !threePrerequisite(drill, state)) return false;
  if (n >= 4 && drill !== 'centers' && drill !== 'full' && drill !== 'slow') {
    if (!centersSolved(state, n)) return false;
    if (drill !== 'edges' && drill !== 'last-two-edges' && !edgesPaired(state, n)) return false;
  }
  // The first turn starts the clock. An immediate finish has no measured time.
  return !firstTurns.get(n)!.some(turn => complete(applyMoves(state, n, turn)));
}

function pick<T>(items: readonly T[], random: Random): T {
  return items[Math.floor(random() * items.length)];
}

// Preserve the original per-learner sequence for existing slow-turn assignments.
function randomTurns(n: number, random: Random) {
  const axes = n === 2 ? ['U', 'R', 'F'] : ['UD', 'RL', 'FB'];
  const length = [0, 0, 11, 20, 45, 60, 80, 100][n];
  const turns: string[] = [];
  let axis = -1;
  for (let i = 0; i < length; i++) {
    axis = axis < 0 ? Math.floor(random() * 3) : (axis + 1 + Math.floor(random() * 2)) % 3;
    const face = axes[axis][Math.floor(random() * axes[axis].length)];
    const layers = 1 + Math.floor(random() * Math.floor(n / 2));
    turns.push((layers === 3 ? '3' : '') + face + (layers > 1 ? 'w' : '') + pick(['', "'", '2'], random));
  }
  return turns.join(' ');
}

function lastTwoEdges(size: number, random: Random) {
  // Offset a slice, flip FR, then restore the slice. Only FL and FR are unpaired.
  const depth = size >= 6 && random() < 0.5 ? '3' : '';
  const slice = depth + pick(['Uw', 'Dw'], random);
  const outer = () => [pick(['R', "R'", 'R2'], random), pick(TIMER_DRILL_AUFS, random), pick(['F', "F'", 'F2'], random)];
  return [...outer(), slice + "'", "R U R' F R' F' R", slice, ...outer()].filter(Boolean).join(' ');
}

// Pure UF flip / UF-UB swap. Write inner turns as wide + inverse outer.
const flip = "Rw2 R2 B2 U2 Lw L' U2 Rw' R U2 Rw R' U2 F2 Rw R' F2 Lw' L B2 Rw2 R2";
const swap = 'U2 Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2';

function candidate(n: number, drill: string, random: Random): string {
  const auf = () => pick(TIMER_DRILL_AUFS, random);
  const power = () => pick(['', "'", '2'], random);
  const trainer = (event: Parameters<typeof generateTimerTrainerScramble>[0], caseIds?: string[]) =>
    generateTimerTrainerScramble(event, { random, caseIds }).scramble;
  switch (drill) {
    case 'last-two-edges': return lastTwoEdges(n, random);
    case 'edges': return Array.from({ length: 5 }, () => lastTwoEdges(n, random)).join(' ');
    case 'reduced': return randomTurns(3, random);
    case 'oll-parity': case 'pll-parity': {
      const i = Math.floor(random() * 4);
      const alg = drill === 'oll-parity' ? flip : swap;
      return [TIMER_DRILL_AUFS[i], n === 6 ? alg.replace(/([RLU]w)/g, '3$1') : alg, TIMER_DRILL_AUFS[(4 - i) % 4]]
        .filter(Boolean).join(' ');
    }
    case 'cll': case 'eg': case 'eg1': case 'eg2': {
      if (n === 3) return trainer('ll');
      // The two swaps leave the D face uniform. An independent LL algorithm
      // randomizes the top corners without changing the first-face family.
      const family = drill === 'eg' ? pick(['cll', 'eg1', 'eg2'], random) : drill;
      const bottom = family === 'eg1' ? "R2 U' B2 U2 R2 U' R2" : family === 'eg2' ? 'R2 F2 R2' : '';
      return [bottom, trainer('zbll'), auf()].filter(Boolean).join(' ');
    }
    case 'oll': case 'pll': case 'll': case 'coll': case 'cmll': case 'zbll': return trainer(drill);
    case 'zzll': case 'ocll': return trainer('zbll');
    case 'eoll': case 'eocp': case 'ollcp': return trainer('ll');
    case 'ell': return trainer('pll', ['Ua', 'Ub', 'Z', 'H']);
    case 'lse': {
      // M and U preserve both blocks and corner permutation modulo AUF.
      const middle = ['M', "M'", 'M2'];
      const turns = Array.from({ length: 6 }, () => [pick(middle, random), 'U' + power()]).flat();
      return normalizeWcaScramble(turns.join(' '))!;
    }
    case 'sb': case 'zzright': case 'zzleft': {
      // R/U preserves FB. L/R/U preserves EOLine, including both solved line edges.
      return Array.from({ length: 8 }, () =>
        (drill === 'zzleft' ? pick(['L', 'R'], random) : 'R') + power() + ' U' + power()).join(' ');
    }
    case 'f2l': case 'zbls': {
      // Eject a pair per slot. Each trigger preserves the cross and the other slots.
      const slots = drill === 'zbls' ? ['F', "F'", 'B', "B'"] : ['R', "R'", 'L', "L'"];
      return Array.from({ length: drill === 'zbls' ? 1 : 4 }, () => {
        const side = slots.splice(Math.floor(random() * slots.length), 1)[0];
        return [side, 'U' + power(), side.length === 1 ? side + "'" : side[0], auf()].filter(Boolean).join(' ');
      }).join(' ');
    }
    default: return randomTurns(n, random);
  }
}

/** Bounded practice generator. Neither HTTP endpoint needs random-state solver tables. */
export function platformDrillScramble(eventId: string, drill = 'full', random: Random): string {
  if (!platformTraceSupported(eventId, drill) || !platformDrills(eventId).some(item => item.id === drill)) {
    throw new Error(`Unsupported lesson drill: ${eventId}/${drill}`);
  }
  const n = Number(eventId[0]);
  for (let draw = 0; draw < 64; draw++) {
    if (eventId === 'pyram') {
      const turns: string[] = [];
      for (let i = 0; i < 10; i++) turns.push(pick(pyraTurns.filter(t => t[0] !== turns.at(-1)?.[0]), random));
      const scramble = turns.join(' ');
      if (platformDrillCanStart(eventId, drill, scramble)) return scramble;
      continue;
    }
    const raw = candidate(n, drill, random);
    const scramble = drill === 'full' || drill === 'slow' ? raw : simplifyAlg(raw);
    if (platformDrillCanStart(eventId, drill, scramble)) return scramble;
  }
  throw new Error(`Cannot find an unfinished ${eventId}/${drill} case`);
}
