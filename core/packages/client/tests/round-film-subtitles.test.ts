// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';
import { handoffReconstruction, takeReconstruction } from '@/lib/video-tools/round/recon-handoff';
import { Subtitles } from '@/app/[lang]/frame-count/film/Subtitles';
import { newClip, type Project } from '@/lib/video-tools/round/project';

vi.mock('@/hooks/useT', () => {
  const translate = (_zh: string, en: string) => en;
  return { useT: () => translate };
});
vi.mock('@/lib/recon-api', () => ({
  listRecons: async () => [{ id: 1, official: 'wca', event: '3x3', compWcaId: 'Test2026', round: 'f', solveNum: 1 }],
  getRecon: async () => ({
    solution: 'R // PLL (1.0)', personId: '2026TEST01', compWcaId: 'Test2026', solveNum: 1, pickupTime: .25, optimalScramble: "R'",
  }),
}));

test('reloading unchanged notation applies the new pickup offset and imports the optimal scramble', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const project: Project = { format: 'Single', competition: '', event: '333', person: '', iso2: '', round: '', rank: '', note: '', mute: false,
    solver: { id: '2026TEST01', name: 'Tester', country_iso2: 'CN' },
    result: { competition: 'Test2026', round: 'f', attempts: [300] },
    clips: [{ ...newClip({ file: new File([], '1.mp4'), duration: 8, timeline: null }), score: '3.00', stop: 5,
      captions: [{ text: 'R // PLL (1.0)', start: 2, end: 3, marks: [{ start: 2.1 }] }] }] };
  const apply = vi.fn();
  const click = (label: string) => act(async () => {
    Array.from(host.querySelectorAll('button')).find(b => b.textContent === label)!.click();
  });
  try {
    await act(async () => root.render(createElement(Subtitles, { project, index: 0, apply, analyze: vi.fn() })));
    await click('Apply captions');
    expect(apply).not.toHaveBeenCalled();
    await click('Load reconstruction');
    expect(host.querySelector('input')!.value).toBe("R'");
    await click('Apply captions');
    expect(apply).toHaveBeenCalledWith([{ text: 'R // PLL (1.0)', start: 2.25, end: 3.25 }]);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

test('a film receives only the matching public reconstruction once across document navigation', () => {
  const solve = { id: 42, event: '4x4', official: 'wca', solution: 'Rw', optimalScramble: "Rw'", wcaScramble: 'U' } as const;
  handoffReconstruction(solve);
  expect(takeReconstruction(42)).toMatchObject({ scramble: "Rw'", solution: 'Rw' });
  expect(takeReconstruction(42)).toBeUndefined();
  handoffReconstruction(solve);
  expect(takeReconstruction(43)).toBeUndefined();
  for (const visibility of ['private', 'unlisted'] as const) {
    handoffReconstruction({ ...solve, visibility });
    expect(takeReconstruction(42)).toBeUndefined();
  }
});
