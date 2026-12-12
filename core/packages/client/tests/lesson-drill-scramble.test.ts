import { afterEach, expect, it, vi } from 'vitest';
import { applyScramble, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';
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
  for (const scramble of ['U', 'R', 'R', 'U', "R U R'"]) generate.mockResolvedValueOnce({ ok: true, scramble });
  expect(await generateLessonDrill('333', 'cross', signal)).toBe('R');
  expect(await generateLessonDrill('333oh', 'f2l', signal)).toBe("R U R'");
  expect(generate).toHaveBeenLastCalledWith({ event: 'f2l', cnMode: 'none' }, signal);
});

it('never substitutes a full scramble for unsupported, cancelled or failed tasks', async () => {
  await expect(generateLessonDrill('555', 'oll-parity', signal)).rejects.toThrow();
  await expect(generateLessonDrill('444', 'edges', AbortSignal.abort())).rejects.toThrow();
  generate.mockResolvedValueOnce({ ok: false });
  await expect(generateLessonDrill('333', 'oll', signal)).rejects.toThrow();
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
