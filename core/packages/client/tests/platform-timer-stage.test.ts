// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { readTimerEvidence, readTimerStage } from '@/lib/platform-timer-stage';
import { evidenceFromTimerBackup, stageFromTimerBackup } from '@/lib/platform-timer-snapshot';
import { sessionFetch } from '@/lib/session-fetch';
import { DEFAULTS } from '@/app/[lang]/timer/_lib/settings';
import { assessmentSettings, fixedAssessmentSetting } from '@/app/[lang]/timer/_shell/assessmentSettings';
import { usesStackmatPads } from '@/components/stackmat-catalog';

vi.mock('@/lib/session-fetch', () => ({sessionFetch: vi.fn()}));
vi.mock('@/lib/admin-api', () => ({authHeaders: () => ({})}));
let owner = '42';
vi.mock('@/lib/auth-store', () => ({getOwnerKey: () => owner}));
const signal = new AbortController().signal;
function snapshot(times: number[], penalty = 'ok', event = '333') {
  const solves = times.map((timeMs, ts) => ({id: 't' + ts, event, timeMs, ts: ts + 1, penalty, scramble: 'R U'}));
  return JSON.stringify({version: 2, byEvent: {[event]: solves}});
}
afterEach(() => { localStorage.clear(); vi.resetAllMocks(); owner = '42'; });

it('uses recent valid solves, includes penalties and ignores other events', () => {
  expect(stageFromTimerBackup(snapshot([...Array(20).fill(70000), ...Array(11).fill(30000), 5000]))).toBe('sub30');
  expect(stageFromTimerBackup(snapshot(Array(5).fill(14500), '+2'))).toBe('sub20');
  expect(stageFromTimerBackup(snapshot(Array(5).fill(10000), 'DNF'))).toBeNull();
  expect(stageFromTimerBackup(snapshot(Array(5).fill(10000), 'ok', 'pll'))).toBeNull();
  expect(stageFromTimerBackup(snapshot(Array(4).fill(10000)))).toBeNull();
});
it('merges sessions by time, skipping invalid results and preserving ties at the cutoff', () => {
  const sessions = ['a', 'b'].map(id => ({ id, name: id, createdTs: 1 }));
  const a = JSON.parse(snapshot([...Array(12).fill(15000), ...Array(20).fill(80000)])).byEvent;
  for (const solve of a['333']) solve.ts = 2;
  const b = JSON.parse(snapshot([...Array(80).fill(80000), ...Array(10).fill(20000)])).byEvent;
  for (const solve of b['333']) solve.ts = 1;
  const data = { version: 3, activeSessionId: 'b', sessions, dataBySession: { a, b } };
  expect(stageFromTimerBackup(JSON.stringify(data))).toBe('sub15');
  for (const solve of b['333'].slice(-10)) solve.ts = 3;
  b['333'].push({ ...b['333'][0], id: 'latest', ts: 4, penalty: 'DNF' });
  expect(stageFromTimerBackup(JSON.stringify(data))).toBe('sub20');
  expect(evidenceFromTimerBackup(JSON.stringify(data))).toEqual({ medianMs: 20000, count: 12, latestAt: 3 });
});

it('bases calibration only on valid times for the requested puzzle, including penalties', async () => {
  const data = JSON.parse(snapshot([10000, 11000, 12000, 13000, 14000, 15000], '+2', '222'));
  data.byEvent['333'] = JSON.parse(snapshot(Array(8).fill(35000))).byEvent['333'];
  localStorage.setItem('cuberoot-timer.v2', JSON.stringify(data));
  expect(await readTimerEvidence('guest', signal, '222')).toEqual({ medianMs: 14500, count: 6, latestAt: 6 });
  expect(await readTimerEvidence('guest', signal)).toEqual({ medianMs: 35000, count: 8, latestAt: 8 });
  expect(await readTimerEvidence('guest', signal, '444')).toBeNull();
  expect(sessionFetch).not.toHaveBeenCalled();
});

it('uses a local timer database without contacting the cloud', async () => {
  localStorage.setItem('cuberoot-timer.v2', snapshot(Array(6).fill(20000)));
  expect(await readTimerStage('42', signal)).toBe('sub20');
  expect(sessionFetch).not.toHaveBeenCalled();
});
it('falls back to an account snapshot only for signed-in users', async () => {
  localStorage.setItem('cuberoot-timer.v3', 'bad json');
  expect(await readTimerStage('guest', signal)).toBeNull();
  expect(sessionFetch).not.toHaveBeenCalled();
  const meta = {exists: true, updatedAt: 10, solveCount: 5, byteSize: 600};
  vi.mocked(sessionFetch).mockResolvedValueOnce(Response.json(meta))
    .mockResolvedValueOnce(Response.json({...meta, blob: snapshot(Array(5).fill(15000))}));
  expect(await readTimerStage('42', signal)).toBe('sub15');
});

it('scopes cached evidence to both the puzzle and account and drops late results', async () => {
  const meta = { exists: true, updatedAt: 20, solveCount: 5, byteSize: 600 };
  function mockSnapshot(ms: number, event: string) {
    vi.mocked(sessionFetch).mockResolvedValueOnce(Response.json(meta))
      .mockResolvedValueOnce(Response.json({ ...meta, blob: snapshot(Array(5).fill(ms), 'ok', event) }));
  }
  mockSnapshot(25000, '333');
  expect((await readTimerEvidence(owner, signal))?.medianMs).toBe(25000);
  vi.mocked(sessionFetch).mockResolvedValueOnce(Response.json(meta));
  expect((await readTimerEvidence(owner, signal))?.medianMs).toBe(25000);
  mockSnapshot(12000, '222');
  expect((await readTimerEvidence(owner, signal, '222'))?.medianMs).toBe(12000);
  owner = '43';
  mockSnapshot(50000, '222');
  expect((await readTimerEvidence(owner, signal, '222'))?.medianMs).toBe(50000);
  vi.mocked(sessionFetch).mockImplementationOnce(async () => {
    owner = '44';
    return Response.json(meta);
  });
  expect(await readTimerEvidence(owner, signal, '222')).toBeNull();
  expect(sessionFetch).toHaveBeenCalledTimes(8);
});

it('enables ordinary input and disables solution aids for tests without changing practice settings', () => {
  const practice = Object.freeze({
    ...DEFAULTS, timerDisplayMode: 'stackmat-g5', stackmatInputMode: '4-pad',
    timingEnabled: false, hideTime: true, showCubePreview: true, autoOpenSolution: true,
    liveSolutionAnalysis: true, scrambleSource: 'manual', manualScrambles: 'R U', holdMs: 300, inspectionSec: 15,
  } as const);
  const test = assessmentSettings(practice);
  expect(usesStackmatPads(practice)).toBe(true);
  expect(usesStackmatPads(test)).toBe(false);
  expect(test).toMatchObject({ timingEnabled: true, hideTime: false, showCubePreview: true,
    autoOpenSolution: false, liveSolutionAnalysis: false, scrambleSource: 'random', holdMs: 300, inspectionSec: 15 });
  expect(fixedAssessmentSetting('showCubePreview')).toBe(false);
  expect(fixedAssessmentSetting('autoOpenSolution')).toBe(true);
  expect(fixedAssessmentSetting('inspectionSec')).toBe(false);
  expect(practice).toMatchObject({ timingEnabled: false, showCubePreview: true, scrambleSource: 'manual' });
});

it('inherits Solo scramble preview visibility, visualization and layout without enabling solution hints', () => {
  expect(assessmentSettings(DEFAULTS).showCubePreview).toBe(true);
  for (const showCubePreview of [true, false]) {
    for (const prefer3D of [true, false]) {
      const soloLayout = { ...DEFAULTS.soloLayout, hideCubePreview: !showCubePreview };
      const view = assessmentSettings({ ...DEFAULTS, showCubePreview, prefer3D, soloLayout, autoOpenSolution: true });
      expect(view).toMatchObject({ showCubePreview, prefer3D, soloLayout, autoOpenSolution: false });
    }
  }
});
