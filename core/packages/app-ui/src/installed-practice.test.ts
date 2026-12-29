import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TRAINING_DIRECTORY, trainingEventForTarget, resolveTrainingTarget } from '@cuberoot/shared/timer/training-catalog';
import { TIMER_EVENT_PICKER_ITEMS } from '@cuberoot/shared/timer/event-catalog';
import { timerPracticeContents, selectedTimerPracticeContent } from '@cuberoot/shared/timer/practice-navigation';
import { practiceDestination } from '@cuberoot/shared/timer/practice-destination';
import { encodeTimerPracticeSearch } from '@cuberoot/shared/practice/timer-practice-url';
import { caseKeysFromIds, casesInGroup } from '@cuberoot/shared/practice/trainer-case-key';
import type { AlgCase } from '@cuberoot/shared/alg';

const route = (path: string) => practiceDestination(new URL(path, 'https://cuberoot.me'));
const cases = ['2 Adj / 0', '2 Adj / 2', '2 Opp / 0'].map((subgroup, i) => ({
  id: i + 1, name: String(i + 1), subgroup,
})) as AlgCase[];

describe('Installed practice navigation', () => {
  it('routes the lobby and only complete net battle invitations, including codes starting with zero', () => {
    for (const prefix of ['', '/zh', '/en']) {
      const invite = route(prefix + '/timer?players=net&room=0123');
      expect(invite?.mode).toBe('net');
      expect(invite?.params.get('room')).toBe('0123');
    }
    expect(route('/timer?embed=1&players=net&room=0123&lang=zh')?.mode).toBe('net');
    for (const query of ['players=net&room=0001&room=0002', 'room=1234', 'players=net&room=123', 'players=net&room=abc1', 'players=net&room=12345']) {
      expect(route('/timer?' + query)).toBeNull();
    }
  });

  it('keeps assistant battle links and statistics in Timer, and coach intents on the embedded origin', () => {
    for (const prefix of ['', '/zh', '/en']) {
      for (const count of [2, 3, 4]) {
        const local = route(prefix + '/timer?players=' + count);
        expect(local?.mode).toBe('battle');
        expect(local?.params.get('players')).toBe(String(count));
      }
      expect(route(prefix + '/timer?players=net')?.mode).toBe('net');
      const solver = route(prefix + '/timer?hints=true&scramble=R+U&stage=333&optimal=U%27+R%27&statisticsScramble=R&compId=Test');
      expect(solver?.mode).toBe('solver');
      expect(solver?.params.get('optimal')).toBe("U' R'");
      const coach = '/timer?event=333&coachSession=example&source=random';
      expect(route(prefix + coach)).toMatchObject({ mode: 'online', route: coach });
    }
    for (const query of ['players=5', 'players=net&room=', 'players=2&room=1234', 'players=3&players=2',
      'hints=true&scramble=+', 'hints=true&scramble=R&players=net', 'coachSession=a&room=1234']) {
      expect(route('/timer?' + query)).toBeNull();
    }
  });

  it('keeps every formula, combination and recognition route in the installed timer', () => {
    for (const group of TRAINING_DIRECTORY) for (const item of group.items) {
      const target = resolveTrainingTarget(item.path)!;
      const event = trainingEventForTarget(target) ?? '333';
      const entries = timerPracticeContents(event);
      const entry = selectedTimerPracticeContent(entries, event, null, target);
      expect(entry, item.path).toBeDefined();
      if (target.kind === 'lsll') {
        expect(route(item.path)).toBeNull();
        expect(route('/timer?content=lsll&source=cases&view=select')?.mode).toBe('local');
      } else if (['alg-run', 'alg-select', 'recognize'].includes(target.kind)) {
        expect(route(item.path)?.mode, item.path).toBe('local');
      }
    }
    for (const event of TIMER_EVENT_PICKER_ITEMS) for (const entry of timerPracticeContents(event.id)) {
      if (entry.fullPoolPath) {
        const random = route(entry.fullPoolPath)!;
        expect(random.mode).toBe('local');
        const decoded = route('/timer?' + encodeTimerPracticeSearch(random.params))!;
        expect(decoded.params.get('train.pool')).toBe('all');
        expect(selectedTimerPracticeContent(timerPracticeContents(event.id), event.id, null,
          decoded.target, decoded.params.get('train.sets'))?.id).toBe(entry.id);
      }
      for (const path of [entry.selectPath, entry.runPath, entry.recognizePath]) {
        if (!path) continue;
        if (path === '/alg/lsll') expect(route(path)).toBeNull();
        else expect(route(path)?.mode, path).toBe('local');
        const encoded = encodeTimerPracticeSearch(new URLSearchParams({ training: path, 'train.mode': 'memo' }));
        const dest = route('/zh/timer?' + encoded);
        expect(dest?.mode, path).toBe('local');
        if (entry.set && path === entry.runPath) {
          expect(dest?.target?.params.set).toBe(entry.set);
          expect(dest?.params.get('train.mode')).toBe('memo');
        }
      }
    }
  });
  it('keeps one-look browsing separate from the shared LSLL trainer', () => {
    expect(route('/alg/lsll/ap')).toBeNull();
    for (const content of ['cfzb','lsll']) {
      const random = route('/timer?content=' + content + '&source=random');
      expect(random?.mode).toBe('local');
      expect(random?.params.get('train.scope')).toBe('random');
      expect(random?.target?.kind).toBe('alg-run');
    }
    const selected = route('/timer?content=lsll&source=cases&method=recall&train.pair=pair-1-all-1');
    expect(selected?.mode).toBe('local');
    expect(selected?.params.get('train.scope')).toBe('pair-1-all-1');
  });
  it('opens random single-pair F2L in the local trainer and preserves its pool on reload', () => {
    const pair = timerPracticeContents('333').find(entry => entry.set === 'f2l')!;
    const dest = route(pair.randomPairPath!)!;
    expect(dest.mode).toBe('local');
    const restored = route('/timer?' + encodeTimerPracticeSearch(dest.params))!;
    expect(restored.target?.params.set).toBe('f2l');
    expect(restored.params.get('train.mode')).toBe('train');
    expect(restored.params.get('train.randomPair')).toBe('1');
    expect(route(pair.selectPath!)?.params.has('train.randomPair')).toBe(false);
  });

  it('keeps explicit IDs and disambiguates nested groups without widening stale links', () => {
    for (const path of ['/alg/333/lse-eolr/run?cases=1,3', '/zh/timer?content=lse-eolr&source=cases&train.cases=1,3']) {
      expect(caseKeysFromIds(cases, route(path)!.params.get('train.cases'))).toEqual(['2 Adj / 0|1', '2 Opp / 0|3']);
    }
    expect(casesInGroup(cases, '2 adj/0')).toEqual([cases[0]]);
    expect(casesInGroup(cases, '2 opp')).toEqual([cases[2]]);
    expect(caseKeysFromIds(cases, '999')).toEqual([]);
  });
  it('uses the shared runtime for advanced settings, old links and rooms', () => {
    for (const option of ['workspace=timed', 'workspace=untimed', 'multi=1', 'split=1', 'room=0123']) {
      const next = route('/alg/3x3/zbll/run?mode=train&cases=1,3&' + option)!;
      expect(next.mode).toBe('local');
      expect(next.params.get('train.mode')).toBe('train');
      expect(next.params.get('train.cases')).toBe('1,3');
    }
    expect(route('/timer?content=pll&source=cases&trainingRoom=0427')?.mode).toBe('local');
  });
  it('separates reading, drill and room links without bouncing retired URLs', () => {
    for (const path of ['/alg', '/alg/3x3/pll', '/alg/3x3/pll/aa', '/recognize/pll/guide',
      '/alg/3bld/lookup', '/sq1/cs/name', '/alg/unknown/pll/run', '/tutorial']) expect(route(path), path).toBeNull();
    expect(route('/timer?content=pll&method=recognition&view=guide')?.route).toBe('/recognize/pll/guide');
    expect(route('/timer?training=/alg/lsll/case&train.k=abc')?.mode).toBe('reference');
    for (const path of ['/alg/roux', '/alg/3bld/edge', '/alg/sq1/train', '/notation?train=true',
      '/alg/333/pll/run?drill=1']) expect(route(path)?.mode, path).toBe('online');
  });

  it('exits cleanly from random single-pair F2L, preserves active practice method, and wires device inputs', () => {
    const practice = readFileSync(new URL('./InstalledPractice.tsx', import.meta.url), 'utf8');
    const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');

    expect(route('/timer?content=oll&source=random')?.params.get('train.pool')).toBe('all');
    expect(practice).toContain("query.get('randomPair') === '1' || query.get('pool') === 'all'");
    expect(practice).toContain("if (!picking && !randomLsll && !randomPair && mode === 'train' && select) route(select, mode);");
    expect(practice).toContain('props.choose(next, mode)');
    expect(practice).toContain('useTimerDeviceInput={useInstalledTimerDeviceInput}');
    expect(practice).not.toContain('active: false');
    expect(practice).toContain('createSmartCubeGuidanceController');
    expect(practice).toContain('hintSmartCubeScramble(');
    expect(practice).not.toContain('scrambleHint: null');

    expect(app).toContain("if (activeMethod === 'recognize' && entry.recognizePath) { openPractice(entry, 'recognize'); return; }");
    expect(app).toContain("if (activeMethod === 'memo' && entry.runPath) { openPractice(entry, 'memo'); return; }");
    expect(app).toContain('choose={(entry, method) => choosePracticeContent(entry.id, method)}');
    expect(app).toContain('handlersRef: practiceExternalInputRef');
  });
});
