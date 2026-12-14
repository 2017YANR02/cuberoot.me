import { afterEach, expect, it, vi } from 'vitest';
import { parseScramble } from '@cuberoot/puzzle-solvers/cube-moves';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { platformContinuityTurnValid, platformDrills } from '@cuberoot/shared/platform';
import { CUBE_ORIENTATIONS, orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { platformDrillComplete, platformDrillCanStart, platformDrillCompleteInFrame, platformDrillStart, platformDrillTurn, platformDrillScramble } from '@cuberoot/shared/platform-drill-state';
import { rngFor } from '@cuberoot/shared/timer/seeded/seeded_rng';
import { applyMoves, applyScramble, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';
import { generateLessonDrill } from '@/app/[lang]/timer/_shell/lessonDrillScramble';

const { generate, special } = vi.hoisted(() => ({ generate: vi.fn(), special: vi.fn() }));
vi.mock('@cuberoot/timer-ui/random-scramble', () => ({ createRandomScrambleClient: () => ({ generate }) }));
vi.mock('@cuberoot/timer-ui/scramble/cube222-special', () => ({ nextCube222SpecialScramble: special }));
const signal = new AbortController().signal;
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it('uses the 2x2 specialist for CLL, never the 3x3 CLL provider', async () => {
  special.mockResolvedValueOnce("R U R' U R U2 R'");
  await generateLessonDrill('222', 'cll', signal);
  expect(special).toHaveBeenCalledWith('cll', signal);
  expect(generate).not.toHaveBeenCalled();
});

it('rejects a completed cross and invalid F2L starts in the displayed grip', async () => {
  const cross = platformDrillScramble('333', 'cross', rngFor('manual', 1));
  const f2l = platformDrillScramble('333oh', 'f2l', rngFor('manual', 2));
  // D has a complete white cross. D R has one after R' even though D is still misaligned.
  for (const scramble of ['D', 'D R', cross, cross, 'U', f2l]) generate.mockResolvedValueOnce({ ok: true, scramble });
  expect(await generateLessonDrill('333', 'cross', signal)).toBe(cross);
  expect(await generateLessonDrill('333oh', 'f2l', signal)).toBe(f2l);
  expect(generate).toHaveBeenCalledTimes(6);
  expect(generate).toHaveBeenLastCalledWith({ event: 'f2l', cnMode: 'none' }, signal);
});

it('never substitutes a full scramble for unsupported, cancelled or failed tasks', async () => {
  await expect(generateLessonDrill('555', 'oll-parity', signal)).rejects.toThrow();
  await expect(generateLessonDrill('444', 'edges', AbortSignal.abort())).rejects.toThrow();
  generate.mockResolvedValueOnce({ ok: false });
  const fallback = await generateLessonDrill('333', 'oll', signal);
  expect(platformDrillCanStart('333', 'oll', fallback)).toBe(true);
  expect(platformDrillCompleteInFrame('f2l', applyScramble(3, fallback))).toBe(true);
  expect(generate).toHaveBeenCalledTimes(1);
});

// Count physical edges, including pairs whose colors happen to match on one side only.
function checkReduction(n: number, scramble: string) {
  const cube = applyScramble(n, scramble);
  const inner = Array.from({ length: n - 2 }, (_, i) => i + 1);
  for (const [face, stickers] of Object.entries(cube)) {
    for (const row of inner) for (const col of inner) expect(stickers[row * n + col]).toBe(face);
  }
  const paired = (face: keyof CubeFaces, offset: number, step: number) =>
    inner.every(i => cube[face][offset + step * i] === cube[face][offset + step]);
  const top = (face: keyof CubeFaces) => paired(face, 0, 1);
  const bottom = (face: keyof CubeFaces) => paired(face, n * (n - 1), 1);
  const left = (face: keyof CubeFaces) => paired(face, 0, n);
  const right = (face: keyof CubeFaces) => paired(face, n - 1, n);
  return [
    top('U') && top('B'), bottom('U') && top('F'), left('U') && top('L'), right('U') && top('R'),
    top('D') && bottom('F'), bottom('D') && bottom('B'), left('D') && bottom('L'), right('D') && bottom('R'),
    left('F') && right('L'), right('F') && left('R'), left('B') && right('R'), right('B') && left('L'),
  ].filter(Boolean).length;
}

it.each([4, 5, 6, 7])('preserves solved centers and the correct paired edges on order %i', async n => {
  const event = String(n).repeat(3);
  const rng = vi.spyOn(Math, 'random');
  for (const depth of [0.1, 0.9]) for (const face of [0.1, 0.9]) {
    rng.mockReturnValueOnce(depth).mockReturnValue(face);
    expect(checkReduction(n, await generateLessonDrill(event, 'last-two-edges', signal))).toBe(10);
  }
  generate.mockResolvedValueOnce({ ok: true, scramble: "R F' U2 L D2 B" });
  expect(checkReduction(n, await generateLessonDrill(event, 'reduced', signal))).toBe(12);
  expect(generate).toHaveBeenLastCalledWith({ event: '333', cnMode: 'none' }, signal);
});

it('normalizes csTimer wide moves while keeping centers solved and edges unfinished', async () => {
  const postMessage = vi.fn();
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('onmessage', null);
  vi.stubGlobal('postMessage', postMessage);
  await import('@/app/[lang]/timer/_shell/lessonDrillScramble.worker');
  vi.spyOn(Math, 'random').mockReturnValue(0.625);
  for (const n of [5, 6, 7]) {
    self.onmessage!(new MessageEvent('message', { data: { id: n, event: String(n).repeat(3) } }));
    const result = postMessage.mock.lastCall![0];
    expect(result).toMatchObject({ id: n, ok: true });
    expect(result.value).toMatch(/^(?:3?[URFDLB]w?[2']?\s*)+$/);
    expect(checkReduction(n, result.value)).not.toBe(12);
  }
});

it('leaves exactly one flipped edge or two exchanged edges in every 4x4 grip', async () => {
  const rng = vi.spyOn(Math, 'random');
  for (const drill of ['oll-parity', 'pll-parity']) for (const value of [0, 0.25, 0.5, 0.75]) {
    rng.mockReturnValue(value);
    const scramble = await generateLessonDrill('444', drill, signal);
    expect(checkReduction(4, scramble)).toBe(12);
    const cube = applyScramble(4, scramble);
    const changed = Object.entries(cube).flatMap(([face, stickers]) =>
      stickers.flatMap((sticker: string, i: number) => sticker === face ? [] : [i]));
    expect(changed).toHaveLength(4);
    expect(cube.U.filter(color => color !== 'U')).toHaveLength(drill === 'oll-parity' ? 2 : 0);
  }
});

it('checks the issued scramble before using it and preserves a valid one through input changes', async () => {
  const issued = platformDrillScramble('333', 'cross', rngFor('issued', 0));
  expect(await generateLessonDrill('333', 'cross', signal, issued)).toBe(issued);
  expect(generate).not.toHaveBeenCalled();
  generate.mockResolvedValueOnce({ ok: true, scramble: issued });
  expect(await generateLessonDrill('333', 'cross', signal, 'D R')).toBe(issued);
  expect(generate).toHaveBeenCalledTimes(1);
});

it('uses a measurable V on the Pyraminx with all twelve orientations checked', async () => {
  const issued = platformDrillScramble('pyram', 'v', rngFor('issued', 0));
  for (const scramble of [issued, await generateLessonDrill('pyram', 'v', signal)]) {
    const state = platformDrillStart('pyram', scramble);
    expect(platformDrillComplete('pyram', 'v', state)).toBe(false);
    for (const token of ['R', 'L', 'B', 'U'].flatMap(face => [face, face + "'"])) {
      expect(platformDrillComplete('pyram', 'v', platformDrillTurn('pyram', state, token)!)).toBe(false);
    }
  }
});

const assignments = ['222', '333', '333oh', '444', '555', '666', '777']
  .flatMap(event => platformDrills(event).map(({ id }) => ({ event, drill: id })));

it.each(assignments)('$event/$drill has a reproducible, traceable start and measurable finish', ({ event, drill }) => {
  const n = Number(event[0]);
  const draw = () => platformDrillScramble(event, drill, rngFor('lesson', 3));
  const scramble = draw();
  expect(scramble).toBe(draw());
  expect(scramble.split(' ').every(token => platformContinuityTurnValid(n, token))).toBe(true);
  const complete = (cube: CubeFaces) => platformDrillComplete(event, drill, cube);
  let cube = applyScramble(n, scramble);
  expect(complete(cube)).toBe(false);
  const firstTurns = ['R', 'L', 'U', 'D', 'F', 'B'];
  if (n === 3) firstTurns.push('M', 'E', 'S');
  if (n >= 4) firstTurns.push(...['Rw', 'Lw', 'Uw', 'Dw', 'Fw', 'Bw']);
  if (n >= 6) firstTurns.push(...['3Rw', '3Lw', '3Uw', '3Dw', '3Fw', '3Bw']);
  for (const turn of firstTurns.flatMap(face => [face, face + "'", face + '2'])) {
    expect(complete(applyMoves(cube, n, parseScramble(turn))), turn).toBe(false);
  }
  let turns = 0;
  for (const token of invertAlg(scramble).split(' ')) {
    turns++;
    cube = applyMoves(cube, n, parseScramble(token));
    if (complete(cube)) break;
  }
  expect(complete(cube)).toBe(true);
  expect(turns).toBeGreaterThan(1);
});

it.each([
  ['f2l', 'cross'], ['oll', 'f2l'], ['pll', 'oll'], ['ll', 'f2l'], ['coll', 'eoll'], ['zbll', 'eoll'],
  ['sb', 'fb'], ['cmll', 'sb'], ['lse', 'cmll'], ['zzleft', 'eoline'], ['zzright', 'zzleft'], ['zzll', 'zzright'],
  ['eoll', 'f2l'], ['ocll', 'eoll'], ['cll', 'f2l'], ['ell', 'cll'], ['ollcp', 'f2l'], ['eocp', 'f2l'], ['zbls', 'cross'],
])('%s starts after %s in the displayed frame', (step, before) => {
  const cube = applyScramble(3, platformDrillScramble('333', step, rngFor('lesson', 5)));
  expect(platformDrillCompleteInFrame(before, cube)).toBe(true);
});

it('does not combine different grips to satisfy one target', () => {
  const done = (step: string, alg: string) => platformDrillCompleteInFrame(step, applyScramble(3, alg));
  expect(done('cross', 'D')).toBe(false);
  expect(done('cross', "R U R'")).toBe(true);
  expect(done('f2l', "R U R'")).toBe(false);
  expect(done('f2l', "F R U R' U' F'")).toBe(true);
  expect(done('oll', "F R U R' U' F'")).toBe(false);
  expect(done('oll', 'U')).toBe(true);
  expect(done('pll', 'U')).toBe(false);
  expect(done('fb', 'R U')).toBe(true);
  expect(done('fb', "L U L'")).toBe(false);
  expect(done('sb', 'R U')).toBe(false);
  expect(done('sb', "R U R' U R U2 R'")).toBe(true);
  expect(done('cmll', "R U R' U R U2 R'")).toBe(false);
  expect(done('cmll', 'U')).toBe(true);
  expect(done('lse', 'U')).toBe(false);
  expect(done('eoline', "F R U R' U' F'")).toBe(false);
  expect(done('eoline', 'L U R')).toBe(true);
  expect(done('zzleft', 'L U R')).toBe(false);
  expect(done('zzleft', 'R U')).toBe(true);
  expect(done('zzright', 'R U')).toBe(false);
  expect(done('zzright', "R L'")).toBe(false);
  expect(done('zzright', "R U R' U R U2 R'")).toBe(true);
  expect(done('zzll', "R U R' U R U2 R'")).toBe(false);
});

it.each([
  ['cross', 'f2l'], ['f2l', 'oll'], ['oll', 'pll'], ['coll', 'ell'], ['fb', 'sb'], ['sb', 'cmll'],
  ['cmll', 'lse'], ['eoline', 'zzleft'], ['zzleft', 'zzright'], ['zzright', 'zzll'], ['zbls', 'zbll'],
])('%s is recognized in every grip on an unfinished cube', (drill, next) => {
  const setup = platformDrillScramble('333', next, rngFor('grip', 1));
  for (const { value } of CUBE_ORIENTATIONS) {
    const colors = orientedFaceColors(value);
    const moves = setup.replace(/[URFDLB]/g, f => colors[f as keyof CubeFaces]);
    const cube = applyScramble(3, moves);
    expect(platformDrillComplete('333', 'full', cube)).toBe(false);
    expect(platformDrillCompleteInFrame(drill, cube, value), value).toBe(true);
    expect(platformDrillComplete('333', drill, cube), value).toBe(true);
    expect(platformDrillComplete('333oh', drill, cube), value).toBe(true);
  }
});

it('requires side alignment, even for the non-standard cross bases', () => {
  const setup = platformDrillScramble('333', 'f2l', rngFor('grip', 1));
  for (const { value } of CUBE_ORIENTATIONS) {
    const colors = orientedFaceColors(value);
    const alg = setup.replace(/[URFDLB]/g, f => colors[f as keyof CubeFaces]);
    const misaligned = applyScramble(3, alg + ' ' + colors.D);
    expect(platformDrillComplete('333', 'cross', misaligned), value).toBe(false);
    expect(platformDrillCanStart('333', 'cross', alg)).toBe(false);
    expect(platformDrillCanStart('333', 'cross', alg + ' ' + colors.D)).toBe(false);
    expect(platformDrillComplete('333', 'cross', applyMoves(misaligned, 3, parseScramble(colors.D + "'")))).toBe(true);
  }
});

it('distinguishes a face, layer, and the three 2×2 first-face families', () => {
  for (const [step, bars] of [['cll', 4], ['eg1', 1], ['eg2', 0]] as const) {
    const scramble = platformDrillScramble('222', step, rngFor('lesson', 9));
    const cube = applyScramble(2, scramble);
    expect(new Set(cube.D).size).toBe(1);
    expect([cube.F, cube.L, cube.B, cube.R].filter(side => side[2] === side[3])).toHaveLength(bars);
    expect(platformDrillComplete('222', 'face', cube)).toBe(true);
    for (const rotation of ['', 'x', 'x2', "x'", 'z', "z'"]) {
      expect(platformDrillComplete('222', 'layer', applyScramble(2, scramble + ' ' + rotation))).toBe(step === 'cll');
    }
  }
});

it.each([4, 5, 6, 7])('checks physical edge pairs and center color scheme on order %i', n => {
  const event = String(n).repeat(3);
  const draw = (step: string) => platformDrillScramble(event, step, rngFor('lesson', 8));
  const edges = draw('edges');
  expect(checkReduction(n, edges)).toBeLessThan(12);
  expect(platformDrillComplete(event, 'centers', applyScramble(n, edges))).toBe(true);
  expect(checkReduction(n, draw('last-two-edges'))).toBe(10);
  expect(checkReduction(n, draw('reduced'))).toBe(12);
  const rotated = applyScramble(n, "R U F' x y");
  expect(platformDrillComplete(event, 'edges', rotated)).toBe(true);
  [rotated.F, rotated.R] = [rotated.R, rotated.F];
  expect(platformDrillComplete(event, 'centers', rotated)).toBe(false);
  if (n % 2 === 0) for (const step of ['oll-parity', 'pll-parity']) {
    const scramble = draw(step);
    expect(checkReduction(n, scramble)).toBe(12);
    const cube = applyScramble(n, scramble);
    const changed = Object.entries(cube).reduce((sum, [face, stickers]) =>
      sum + stickers.filter((sticker: string) => sticker !== face).length, 0);
    expect(changed).toBe(2 * (n - 2));
    expect(cube.U.filter(color => color !== 'U')).toHaveLength(step === 'oll-parity' ? n - 2 : 0);
  }
});
