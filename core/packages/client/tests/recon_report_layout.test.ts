// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { expect, it } from 'vitest';
import type { Solve } from '@cuberoot/shared/timer';
import type { ReconTextResult } from '@cuberoot/shared/timer/reconstruct/recon-text';
import { initialReportUI, reportComposition, reportRawMoves } from '@cuberoot/timer-ui/reconstruct/report-content';
import { reportMoveHighlight, reportNotation } from '@cuberoot/timer-ui/reconstruct/report-notation';
import { playbackMoveDurationTicks } from '@cuberoot/timer-ui/reconstruct/report-player';
import { playbackFrame } from '@cuberoot/timer-ui/reconstruct/playback-track';

const en = <T>(copy: { en: T; zh: T }) => copy.en;
const solve: Solve = {
  id: 'sample', event: '333', timeMs: 1000, ts: 0, penalty: 'ok', scramble: "R2' U",
  moves: [{ m: 'R', ts: 0 }, { m: "R'", ts: 100 }, { m: 'U', ts: 200 }],
};
const reconstruction: ReconTextResult = {
  scramble: solve.scramble, inspection: 'z2', text: 'z2 // insp\nR // cross',
  turns: 1, stm: 1, seconds: 1, tps: 1, rotations: [], blindPairs: 0,
  lines: [{ kind: 'cross', key: 'cross', moves: ['R'], label: 'cross',
    fromIdx: 0, toIdx: 0, recognitionMs: null, executionMs: null, stepMs: null }],
};

function report(recon: ReconTextResult | null) {
  return reportComposition({ solve, recon, analysis: null, hasAnalysis: false, scoreable: true, hasCfopTraining: true,
    state: initialReportUI(), tr: en, hasTable: true, hasMeta: false, autoMemoMs: null, hasBldMemo: false });
}

it('shows playback before analysis, followed by references and the raw move stream', () => {
  const sections = report(reconstruction).children!;
  expect(sections.slice(-3).map(section => section.id)).toEqual(['playback', 'analysis', 'detail-actions']);
  expect(sections.at(-1)!.children!.map(node => [node.id, node.kind])).toEqual([
    ['references', 'dialog'], ['raw', 'dialog'],
  ]);
  expect(sections.find(section => section.id === 'playback')?.kind).toBe('slot');
});

it('shows the original scramble once and preserves it in both copy actions', () => {
  expect(report(reconstruction).children!.some(section => section.id === 'scramble')).toBe(false);
  const { node, clipboard } = reportNotation(reconstruction, 'cfop', initialReportUI(), en);
  const rows = node!.children!.flatMap(group => group.children ?? []).filter(row => row.notation);
  expect(rows.map(row => row.notation!.line)).toEqual(['R2 U', 'z2 // inspection', 'R // cross']);
  const moves = rows[0].children!.flatMap(child => child.children ?? []);
  expect(moves).toMatchObject([{ text: 'R2 U', action: { type: 'copy-line', copyText: 'R2 U' } }]);
  expect(clipboard.trim().split('\n').slice(1)).toEqual(['R2 U', '', 'z2 // insp', 'R // cross']);
});

it.each([null, { ...reconstruction, lines: [] }])('shows a fallback scramble without solution lines', recon => {
  const scrambles = report(recon).children!.filter(section => section.id === 'scramble');
  expect(scrambles).toHaveLength(1);
  expect(scrambles[0].children!.map(node => node.text)).toContain(solve.scramble);
});

it('marks just the wasted moves in the move stream', () => {
  const rows = reportRawMoves(solve, new Set([0, 1]), en).children!;
  expect(rows.filter(node => node.className?.split(' ').includes('wasted')).map(node => node.id))
    .toEqual(['0', '1']);
});

it('follows elapsed time after a dropped frame and fits each move to its real interval', () => {
  const moves = [
    { m: 'R', ts: 100, endTs: 100, rawAfter: 1 },
    { m: 'U', ts: 300, endTs: 400, rawAfter: 2 },
  ];
  expect(playbackFrame(moves, 600, 250)).toMatchObject({ index: 1, timeMs: 250 });
  expect(playbackFrame(moves, 600, 650)).toMatchObject({ index: 2, timeMs: 600, playing: false });
  expect(playbackMoveDurationTicks(moves, 1, 600, 1)).toBe(12);
  expect(playbackMoveDurationTicks(moves, 1, 600, 2)).toBe(6);
  expect(playbackMoveDurationTicks(moves, 2, 600, 1)).toBe(6);
});

it('tracks the displayed move across reordered gestures and merged encoder turns', () => {
  const line = { ...reconstruction.lines[0], moves: ['B', 'F', 'U2'], toIdx: 3, moveRanges: [
    { token: 'B', startIdx: 1, endIdx: 1, ts: 78, endTs: 78 },
    { token: 'F', startIdx: 0, endIdx: 0, ts: 0, endTs: 0 },
    { token: 'U2', startIdx: 2, endIdx: 3, ts: 120, endTs: 220 },
  ] };
  const tokens = ['(B', 'F)', 'U2'];
  const mark = (cursor: number, index?: number) => reportMoveHighlight(line, tokens, undefined, cursor,
    index === undefined ? undefined : { line, index });
  expect(mark(0)).toBeUndefined();
  expect(mark(2, 0)).toEqual([1, 2]);
  expect(mark(2, 1)).toEqual([3, 4]);
  expect(mark(1)).toEqual([3, 4]);
  expect(mark(3)).toEqual([6, 8]);
  expect(mark(4)).toEqual([6, 8]);
});
