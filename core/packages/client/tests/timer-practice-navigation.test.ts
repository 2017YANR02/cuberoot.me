import { describe, expect, it } from 'vitest';
import {
  SCRAMBLE_222_TYPE_CATALOG,
  TIMER_333_SCRAMBLE_TYPES,
  TIMER_333_TRAINING_GROUPS,
  timerBattleTrainingQuery, timerTrainingResources, TIMER_EVENT_PICKER_ITEMS,
  timerSupportsStageSolver,
  timerPracticeContents as sharedPracticeContents,
} from '@cuberoot/shared/timer';
import {
  TRAINING_DIRECTORY, resolveTrainingTarget, trainingEventForTarget,
} from '@/lib/timer-training-catalog';
import {
  battlePracticeHref, timerPracticeContents, selectedTimerPracticeContent,
} from '@/lib/timer-practice-navigation';
import { allowsRandomPracticePool, decodeTimerPracticeSearch, encodeTimerPracticeSearch } from '@/lib/timer-practice-url';
import { timerTrainingExitHref } from '@/lib/timer-training-location';

describe('timer practice content navigation', () => {
  it('enters solo timer, formula and dedicated practice from battles without retaining room or player state', () => {
    const entries = timerPracticeContents('333');
    for (const entry of entries.slice(1)) {
      const href = battlePracticeHref('/zh/timer', entry, '333');
      expect(href, entry.id).toBeTruthy();
      const url = new URL(href!, 'https://example.test');
      const state = decodeTimerPracticeSearch(url.searchParams);
      expect(url.pathname).toBe('/zh/timer');
      expect(allowsRandomPracticePool(state), entry.id).toBe(true);
      expect(timerTrainingExitHref(url.pathname, url.searchParams)).not.toMatch(/[?&](?:room|players)=/);
    }
    expect(battlePracticeHref('/en/timer', entries.find(item => item.timer?.event === 'cross')!, '333'))
      .toBe('/en/timer?content=cross&source=random');
    const pair = entries.find(item => item.set === 'f2l')!;
    const pairUrl = new URL(battlePracticeHref('/zh/timer', pair, '333')!, 'https://example.test');
    expect(pairUrl.searchParams.has('training')).toBe(false);
    expect(decodeTimerPracticeSearch(pairUrl.searchParams).get('train.randomPair')).toBe('1');
  });

  it('only offers the general solver on full solves and Cross among the 3x3 training events', () => {
    for (const { event } of TIMER_333_SCRAMBLE_TYPES) {
      expect(timerSupportsStageSolver(event), event).toBe(event === '333' || event === 'cross');
    }
  });

  it('runs PLL chains as a normal timer subtype without a separate training surface', () => {
    const entries = timerPracticeContents('333');
    const entry = entries.find(item => item.timer?.event === 'pll-chain');
    expect(entry).toBeDefined();
    expect(entry?.path).toBeUndefined();
    expect(entry?.runPath).toBeUndefined();
    expect(entry?.group?.id).toBe('cfop');
    expect(selectedTimerPracticeContent(entries, 'pll-chain', null, null)).toBe(entry);
    expect(resolveTrainingTarget('/timer/pll-chain')).toBeNull();
    expect(sharedPracticeContents('333').some(item => item.timer?.event === 'pll-chain')).toBe(false);
  });
  it('keeps full F2L timing separate from single-pair case selection and practice', () => {
    for (const entries of [timerPracticeContents('333'), sharedPracticeContents('f2l')]) {
      const stage = selectedTimerPracticeContent(entries, 'f2l', null, null);
      expect(stage).toMatchObject({ id: 'timer:f2l', title: { zh: '四组 F2L' }, group: { id: 'cfop' } });
      expect(stage?.selectPath).toBeUndefined();
      expect(stage?.runPath).toBeUndefined();
      const pair = entries.find(entry => entry.set === 'f2l');
      expect(pair).toMatchObject({ title: { zh: '单组 F2L' }, group: { id: 'cfop' },
        randomPairPath: '/alg/3x3/f2l/run?mode=train&randomPair=1',
        selectPath: '/alg/3x3/f2l/select', runPath: '/alg/3x3/f2l/run' });
      expect(pair?.timer).toBeUndefined();
      for (const path of ['/alg/3x3/f2l/select', '/alg/333/f2l/run']) {
        expect(selectedTimerPracticeContent(entries, 'f2l', null, resolveTrainingTarget(path))).toBe(pair);
      }
      // Battle practice navigation for single-pair F2L must enter random 41-case F2L directly, not case select or recap.
      expect(Object.fromEntries(timerBattleTrainingQuery(pair!, '333')!.entries())).toEqual({
        event: '333',
        training: '/alg/3x3/f2l/run',
        'train.mode': 'train',
        'train.randomPair': '1',
      });
      const oll = entries.find(entry => entry.set === 'oll')!;
      expect(Object.fromEntries(timerBattleTrainingQuery(oll, '333')!.entries())).toEqual({
        event: '333',
        training: '/alg/3x3/oll/select',
        'train.mode': 'recap',
      });
    }
  });

  it.each([
    ['222', ['cll', 'eg1', 'eg2']],
    ['333', ['f2l', 'zbls', 'ollcp', 'cmll']],
    ['sq1', ['pbl']],
  ] as const)('keeps recognition on the selected puzzle for %s', (event, sets) => {
    for (const set of sets) {
      const path = '/recognize/' + set;
      for (const entries of [timerPracticeContents(event), sharedPracticeContents(event)]) {
        expect(entries.find(entry => entry.set === set)?.recognizePath, set).toBe(path);
      }
      const query = encodeTimerPracticeSearch(new URLSearchParams({ training: path }));
      expect(query.get('event') ?? '333', set).toBe(event);
      expect(decodeTimerPracticeSearch(query).get('training'), set).toBe(path);
    }
  });

  it('joins random timing, selected cases and recognition under each formula content once', () => {
    const entries = timerPracticeContents('333');
    expect(entries[0]).toMatchObject({ id: 'solve', timer: { event: '333' } });
    expect(entries.filter(entry => entry.set === 'oll')).toHaveLength(1);
    const oll = entries.find(entry => entry.set === 'oll');
    expect(oll).toMatchObject({
      id: '/alg/3x3/oll/select', timer: { event: 'oll' },
      selectPath: '/alg/3x3/oll/select', runPath: '/alg/3x3/oll/run', recognizePath: '/recognize/oll',
    });
    expect(entries.some(entry => entry.path === '/recognize/oll')).toBe(false);
    expect(entries.find(entry => entry.set === '1lll')).toMatchObject({
      recognizePath: '/recognize/1lll',
    });
    expect(entries.find(entry => entry.timer?.event === 'll')).toMatchObject({
      group: { id: 'cfop' }, title: { zh: '顶层（OP）' },
    });
    for (const type of TIMER_333_SCRAMBLE_TYPES) {
      expect(entries.filter(entry => entry.timer?.event === type.event), type.event).toHaveLength(1);
    }
    for (const group of TIMER_333_TRAINING_GROUPS) {
      for (const event of group.events) {
        expect(entries.find(entry => entry.timer?.event === event)?.group, event)
          .toEqual({ id: group.id, title: group.label });
      }
    }
    expect(entries[0].group).toBeUndefined();
    const groups = [...new Set(entries.map(entry => entry.group?.id).filter(Boolean))];
    expect(groups).toEqual(['cfop', 'zb', 'roux', 'advanced-f2l', 'advanced-ll']);
    expect(entries.slice(1, 5).map(e => e.title.zh)).toEqual(['十字', '拓展十字', '单组 F2L', '四组 F2L']);
    expect(entries.at(-1)?.set).toBe('mix');
    for (const set of ['sbls', 'eo4a', 'lse-eolr', '2-look-cmll']) {
      expect(entries.find(entry => entry.set === set)?.group?.id).toBe('roux');
    }
    expect(entries.some(entry => entry.set === 'oh-cmll')).toBe(false);
    expect(selectedTimerPracticeContent(entries, '333', null, resolveTrainingTarget('/alg/333/oh-cmll/run'))?.set).toBe('oh-cmll');
    for (const path of ['/alg/333/oll/select', '/alg/3x3/oll/run', '/alg/333/oll/one', '/recognize/oll', '/recognize/oll/guide']) {
      expect(selectedTimerPracticeContent(entries, '333', 'full', resolveTrainingTarget(path)), path).toBe(oll);
    }
  });

  it('keeps every 2x2 subtype and the existing EG event identities while pairing TCLL names', () => {
    const entries = timerPracticeContents('222');
    expect(entries.find(entry => entry.set === 'tcll-plus')).toMatchObject({ timer: { event: '222', type222: 'tcllp' } });
    expect(entries.find(entry => entry.set === 'tcll-minus')).toMatchObject({ timer: { event: '222', type222: 'tclln' } });
    for (const type of SCRAMBLE_222_TYPE_CATALOG) {
      const selected = selectedTimerPracticeContent(entries, '222', type.id, null);
      const separateEvent = type.id === 'eg1' || type.id === 'eg2';
      expect(selected?.timer, type.id).toEqual({ event: separateEvent ? type.id : '222', type222: separateEvent ? 'full' : type.id });
      if (separateEvent) {
        expect(selectedTimerPracticeContent(entries, type.id, 'tcllp', null)).toBe(selected);
        expect(timerPracticeContents(type.id)[0].timer).toEqual({ event: '222', type222: 'full' });
      }
    }
  });

  it.each(['333oh', '333fm', '333ni', '333bld', '333mbld', '444bld', 'sq1', 'mega', 'clock'])('preserves %s as its full-solve event', event => {
    const entries = timerPracticeContents(event);
    expect(entries[0].timer).toEqual({ event });
    expect(selectedTimerPracticeContent(entries, event, 'tcllp', null)).toBe(entries[0]);
  });

  it('keeps every directory destination reachable without putting reference pages in the picker', () => {
    const resources = timerTrainingResources().flatMap(group => group.items.map(item => item.path));
    const paths = new Set<string>();
    for (const { id } of TIMER_EVENT_PICKER_ITEMS) {
      const entries = timerPracticeContents(id);
      expect(new Set(entries.map(entry => entry.id)).size, id).toBe(entries.length);
      const formulas = entries.filter(entry => entry.puzzle && entry.set).map(entry => entry.runPath);
      expect(new Set(formulas).size, id).toBe(formulas.length);
      for (const entry of entries) {
        if (entry.path) expect(['legacy', 'progress', 'progress-cases', 'time-attack', 'predict', 'notation',
          'color-positions', 'color-relations']).not.toContain(resolveTrainingTarget(entry.path)?.kind);
        for (const path of [entry.path, entry.selectPath, entry.runPath, entry.recognizePath]) if (path) paths.add(path);
      }
    }
    expect(timerPracticeContents('clock').map(entry => entry.id)).toEqual(['solve']);
    expect(resources).toEqual(expect.arrayContaining(['/alg/3bld/lookup', '/alg/sq1/import', '/alg/progress', '/cross_trainer']));
    for (const group of TRAINING_DIRECTORY) for (const item of group.items) {
      const target = resolveTrainingTarget(item.path)!;
      const event = trainingEventForTarget(target) ?? '333';
      const selected = selectedTimerPracticeContent(timerPracticeContents(event), event, 'full', target);
      expect(selected, item.path).toBeDefined();
      expect([selected?.path, selected?.selectPath, selected?.runPath, selected?.recognizePath], item.path).toContain(item.path);
      expect(paths.has(item.path), item.path).toBe(!resources.includes(item.path));
      if (target.kind === 'alg-select' && target.params.set !== 'oh-cmll') {
        expect(paths.has(item.path), item.path).toBe(true);
      }
    }
  });

  it('opens distinct stage presets and restores the right selection after changing modes', () => {
    const entries = timerPracticeContents('333');
    for (const path of ['/alg/roux?m=fb', '/alg/roux?m=ss', '/alg/3x3/cross?stage=xcross']) {
      const entry = entries.find(e => e.path === path)!;
      const search = timerBattleTrainingQuery(entry, '333')!;
      const target = resolveTrainingTarget(search.get('training')!)!;
      expect(selectedTimerPracticeContent(entries, '333', null, target, null, search)).toBe(entry);
      expect(selectedTimerPracticeContent(entries, '333', null, target)?.path).toBe(path.split('?')[0]);
    }
  });

  it('matches virtual LSLL and SQ1 supporting deep links without adding duplicate tools', () => {
    const entries = timerPracticeContents('333');
    const lsll = entries.find(entry => entry.set === 'lsll');
    expect(entries.filter(e => e.timer?.event === 'cfzb' || e.set === 'lsll')).toEqual([lsll]);
    expect(selectedTimerPracticeContent(entries, 'cfzb', null, null)).toBe(lsll);
    expect(lsll).toMatchObject({ timer: { event: 'cfzb' }, id: '/alg/3x3/lsll/run', selectPath: '/alg/lsll', runPath: '/alg/3x3/lsll/run' });
    for (const path of ['/alg/lsll', '/alg/lsll/ap', '/alg/lsll/case?k=123', '/alg/lsll/route?round=2', '/alg/3x3/lsll/run']) {
      expect(selectedTimerPracticeContent(entries, '333', null, resolveTrainingTarget(path)), path).toBe(lsll);
    }
    const sq1 = timerPracticeContents('sq1');
    expect(selectedTimerPracticeContent(sq1, 'sq1', null, resolveTrainingTarget('/sq1/cs/name'))?.path).toBe('/sq1/cs/name/train');
    expect(selectedTimerPracticeContent(entries, '333', null, resolveTrainingTarget('/alg/333/cross'))?.path).toBe('/alg/3x3/cross');
  });
});
