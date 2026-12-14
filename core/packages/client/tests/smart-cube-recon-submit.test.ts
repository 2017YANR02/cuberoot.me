import { describe, expect, it } from 'vitest';
import type { Solve } from '@cuberoot/shared/timer';
import type { ReconSnapshot } from '@cuberoot/shared/recon-ground-truth';
import {
  buildSmartCubeReconSubmitPath,
  canSubmitSmartCubeRecon,
  formatSmartCubeReconSolution,
} from '@cuberoot/timer-ui/reconstruct/review-snapshot';
import { decodeUrlAlg } from '@/lib/cubedb-url';

const baseSolve: Solve = {
  id: 'solve-1',
  event: '333',
  timeMs: 8420,
  penalty: 'ok',
  scramble: "R U R' U' F2 L D",
  ts: Date.UTC(2026, 11, 14, 8, 0, 0),
  moves: [
    { m: "D'", ts: 120 },
    { m: "L'", ts: 260 },
    { m: 'F2', ts: 400 },
    { m: 'U', ts: 540 },
    { m: 'R', ts: 680 },
    { m: "U'", ts: 820 },
    { m: "R'", ts: 960 },
  ],
  device: { model: 'GAN12 ui', name: 'GAN12 ui' },
};

describe('smart cube one-click recon submission', () => {
  it('allows full-solve smart cube events and rejects training drills or manual solves', () => {
    expect(canSubmitSmartCubeRecon(baseSolve)).toBe(true);
    expect(canSubmitSmartCubeRecon({ ...baseSolve, event: '333oh' })).toBe(true);
    expect(canSubmitSmartCubeRecon({ ...baseSolve, event: 'pll' })).toBe(false);
    expect(canSubmitSmartCubeRecon({ ...baseSolve, moves: [] })).toBe(false);
    expect(canSubmitSmartCubeRecon({ ...baseSolve, scramble: '   ' })).toBe(false);
  });

  it('formats segmented snapshot lines with inspection and builds a prefilled submit path', () => {
    const snapshot: ReconSnapshot = {
      inspection: 'x2 y',
      lines: [
        { key: 'cross', kind: 'stage', fromIdx: 0, toIdx: 2, moves: ["D'", "L'", 'F2'], label: 'cross' },
        { key: 'pll', kind: 'stage', fromIdx: 3, toIdx: 6, moves: ['U', 'R', "U'", "R'"], label: 'PLL' },
      ],
    };

    const solution = formatSmartCubeReconSolution(baseSolve, snapshot);
    expect(solution).toBe("x2 y // inspection\nD' L' F2 // cross\nU R U' R' // PLL");

    const path = buildSmartCubeReconSubmitPath(baseSolve, snapshot, {
      user: { name: 'Alice', wcaId: '2020ALIC01' },
    });
    expect(path).not.toBeNull();
    const url = new URL(path!, 'https://cuberoot.me');
    expect(url.pathname).toBe('/recon/submit');
    expect(url.searchParams.get('event')).toBe('3x3');
    expect(url.searchParams.get('official')).toBe('practice');
    expect(url.searchParams.get('rawTime')).toBe('8.42');
    expect(url.searchParams.get('value')).toBe('8.42');
    expect(url.searchParams.get('cube')).toBe('GAN12 ui');
    expect(url.searchParams.get('person')).toBe('Alice');
    expect(url.searchParams.get('personId')).toBe('2020ALIC01');
    expect(decodeUrlAlg(url.searchParams.get('scramble')!)).toBe("R U R' U' F2 L D");
    expect(decodeUrlAlg(url.searchParams.get('alg')!)).toBe(solution);
  });

  it('encodes +2 and DNF penalties cleanly and falls back when snapshot is null', () => {
    const plus2 = buildSmartCubeReconSubmitPath({ ...baseSolve, penalty: '+2' }, null);
    const plus2Url = new URL(plus2!, 'https://cuberoot.me');
    expect(plus2Url.searchParams.get('rawTime')).toBe('8.42');
    expect(plus2Url.searchParams.get('value')).toBe('10.42');
    expect(decodeUrlAlg(plus2Url.searchParams.get('alg')!).length).toBeGreaterThan(0);

    const dnf = buildSmartCubeReconSubmitPath({ ...baseSolve, penalty: 'DNF' }, null);
    const dnfUrl = new URL(dnf!, 'https://cuberoot.me');
    expect(dnfUrl.searchParams.get('rawTime')).toBe('8.42');
    expect(dnfUrl.searchParams.get('value')).toBe('DNF');
  });
});
