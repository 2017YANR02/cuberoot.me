import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import type { AlgFile } from '@cuberoot/shared/alg';
import { applyMoves, applyScramble, solved } from '@cuberoot/shared/timer/reconstruct/state';
import { expandAllInnerSlices, invertMoveString, toMoveStringStrict } from '@cuberoot/shared/alg-notation';
import { parseScramble } from '@cuberoot/puzzle-solvers/cube-moves';
import { cubePhotoFixture } from '@cuberoot/shared/testing/cube-photo';
import { recognizeFour, standardColorFrames, type StickerEvidence } from '@cuberoot/shared/cube-photo/recognize';
import { findPhotoAlg, photoAlgSets, photoAlgGoal } from '@cuberoot/shared/cube-photo/lookup';
import { analyzeCubePhoto, locateCubePhotoAuto } from '@cuberoot/shared/cube-photo/analyze';
import type { CubeCorners } from '@cuberoot/shared/cube-photo/geometry';
import { parseAlgorithm } from '@cuberoot/visualcube';
import catalogs from './fixtures/cube-photo-4x4-algs.json';

const files = catalogs as Record<'oll-parity' | 'pll-parity', AlgFile>;
const expanded = (alg: string) => expandAllInnerSlices(toMoveStringStrict(alg)).replace(/\b2([RL])(2'?|')?(?=\s|$)/g,
  (_, face: string, suffix = '') => face + 'w' + suffix + ' ' + invertMoveString(face + suffix));
const text = (state: ReturnType<typeof solved>) => (['U','R','F','D','L','B'] as const).map(f => state[f].join('')).join('');
const opp = expanded(files['pll-parity'].cases[0].algs.flat()[0].alg);
const makeState = (set: 'oll-parity' | 'pll-parity', alg: string) => applyScramble(4,
  (set === 'oll-parity' ? opp + ' ' : '') + invertMoveString(expanded(alg)));

describe('four-layer photo lookup', () => {
  for (const set of ['oll-parity', 'pll-parity'] as const) for (const c of files[set].cases) {
    it('recovers and verifies ' + set + '/' + c.name, async () => {
      const state = makeState(set, c.algs.flat()[0].alg);
      const facelet = text(state);
      expect(photoAlgSets(facelet)).toContain(set);
      const fixture = cubePhotoFixture(false, .1, facelet, 4);
      const { data, info } = await sharp(Buffer.from(fixture.svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const image = { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
      const recognition = recognizeFour(image, fixture.corners as CubeCorners);
      expect(recognition.status).toBe('ok');
      expect(recognition.candidates[0].facelet).toBe(facelet);
      const match = findPhotoAlg(facelet, set, files[set]);
      expect(match).not.toBeNull();
      expect(photoAlgGoal(set, applyMoves(state, 4, parseScramble(expanded(match!.alg))))).toBe(true);
    });
  }
  it('validates model evidence with paired wings, solved centers and user corrections', async () => {
    const file = files['pll-parity'];
    const state = makeState('pll-parity', file.cases[0].algs.flat()[0].alg);
    const facelet = text(state);
    const corners = cubePhotoFixture(false, .1, facelet, 4).corners as CubeCorners;
    const frame = standardColorFrames().find(f => f.U === 'yellow' && f.F === 'blue')!;
    const visible = facelet.slice(0, 16) + facelet.slice(32, 36) + facelet.slice(16, 20);
    const model: StickerEvidence = { visible: [...visible].map(f => frame[f as keyof typeof frame]), front: frame.F, right: frame.R };
    model.visible[5] = undefined;
    model.visible[6] = 'red';
    const pixels = { width: 640, height: 540, data: new Uint8ClampedArray(640 * 540 * 4) };
    expect(recognizeFour(pixels, corners, {}, undefined, model).status).toBe('invalid');
    const enhanced = await analyzeCubePhoto({ puzzleSize: 4, pixels, corners, corrections: { 6: frame.U },
      model: { ...model, puzzleSize: 4 }, sets: ['pll-parity'] }, async () => file);
    expect(enhanced.recognition.candidates[0].facelet).toBe(facelet);
    expect(enhanced.recognition.samples[6].corrected).toBe(true);
    expect(enhanced.recognition.samples[5].inferred).toBe(true);
    const match = enhanced.results[0].match!;
    expect(photoAlgGoal('pll-parity', applyMoves(state, 4, parseScramble(expanded(match.alg))))).toBe(true);

    model.visible[6] = frame.U;
    model.visible[1] = 'blue';
    model.visible[2] = 'red';
    expect(recognizeFour(pixels, corners, {}, undefined, model).status).toBe('invalid');
    // A single color vote on an otherwise blown-out pair is insufficient.
    pixels.data.fill(245);
    model.visible[2] = undefined;
    const glare = recognizeFour(pixels, corners, {}, undefined, model);
    expect(glare.samples.slice(1, 3).every(s => !s.reliable)).toBe(true);
    const confirmed = recognizeFour(pixels, corners, { 2: 'white' }, undefined, model);
    expect(confirmed.samples[2]).toMatchObject({ corrected: true, color: 'white' });
    expect(confirmed.samples[1].reliable).toBe(false);
  });

  it('automatically detects four layers when three layers were selected', async () => {
    const fixture = cubePhotoFixture(false, .1, text(makeState('pll-parity', files['pll-parity'].cases[0].algs.flat()[0].alg)), 4);
    const { data, info } = await sharp(Buffer.from(fixture.svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const result = locateCubePhotoAuto({ width: info.width, height: info.height, data: new Uint8ClampedArray(data) }, 3);
    expect(result.puzzleSize).toBe(4);
  });
  it('does not treat a normal solved cube as a PPLL case', () => {
    expect(photoAlgSets(text(solved(4)))).toEqual([]);
  });
  it('draws the M case with all-inner slices, including inverse and half turns', () => {
    expect(parseAlgorithm('m')).toEqual(parseAlgorithm("R L' x'"));
    expect(parseAlgorithm("m'")).toEqual(parseAlgorithm("x L R'"));
    for (const alg of ["m", "m'", 'm2', "e s' m2"]) {
      expect(parseAlgorithm(alg)).toEqual(parseAlgorithm(expandAllInnerSlices(alg)));
      expect(parseAlgorithm(alg).length).toBeGreaterThan(0);
    }
  });
});
