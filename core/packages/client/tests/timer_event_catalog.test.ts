import { describe, expect, it } from 'vitest';
import {
  EVENTS,
  decodeTimerSolve,
  exportTimerCstimerJson,
  exportTimerSolvesCsv,
  generateTimerScramble,
  TIMER_EVENT_PICKER_GROUPS,
  TIMER_333_SCRAMBLE_TYPES,
  timerPuzzleSelection,
  TIMER_EVENT_PICKER_ITEMS,
  TIMER_WCA_SCRAMBLE_EVENT_MAP,
  eventInfo,
  fromWcaSpelling,
  timerEventIdFromSelector,
  timerEventNxnSize,
  timerEventPickerItem,
  timerEventPickerName,
  timerEventSelectorId,
  timerSupportsLocalBattleSmartCube,
  timerSupportsNetBattleSmartCube,
  timerSmartCubeStartsAttemptOnTurn,
  timerSupportsSmartCubeAutoTiming,
  timerSupportsRealWcaScrambles,
  timerWcaScrambleEventId,
  toWcaSpelling,
  type EventId,
} from '@cuberoot/shared/timer';
import { generateSeededTimerScramble } from '@cuberoot/shared/timer/seeded/generate';
import { parseCstimerExport } from '@cuberoot/shared/timer/import-cstimer';
import { nxnSizeForEvent } from '@/app/[lang]/timer/_lib/cube/colors';
import { cstimerEvent } from '@/lib/cstimer-scramble';
import { NATIVE_PUZZLES, NATIVE_PUZZLE_IDS } from '@cuberoot/puzzle-solvers/native-puzzles';

const EXPECTED_WCA: EventId[] = [
  '333', '222', '444', '555', '666', '777', '333bld', '333fm', '333oh',
  'mega', 'pyra', 'clock', 'skewb', 'sq1', '444bld', '555bld', '333mbld',
  'magic', 'mmagic',
];

const EXPECTED_OTHER: EventId[] = [
  '333ni', '333mr', 'sphere', '666bld', '777bld', 'r3', 'r4', 'r5',
  'cross', 'f2l', 'll', 'oll', 'pll', 'pll-chain', 'coll', 'cmll', 'zbll', 'cll', 'ell', 'eocp', '2gll', 'ollcp', 'zzll', 'zbls', 'cfzb', 'lse', 'l10p', 'eg1', 'eg2',
  'custom', 'fto', 'baby_fto', 'kilominx', 'gear', 'ivy', 'redi', 'mpyram', 'pyraminx_duo',
  'superz', 'dogic', 'octahedron4', 'dinoskewb', 'cube3dino',
  'lattice', 'hyperx', 'latticex', 'masterbrilic', 'masterftov2',
  'quadx', 'dinoocta', 'fto5', 'fto6', 'eto', 'radiocrystal',
  'cube3skewb', 'heliskewb', 'comboctahedron', 'circoradiolarian', 'icosababyface',
  'cube2heli', 'cube3heli', 'radiojewel', 'radioweb', 'radiojam', 'catscradle', 'radiocanon', 'radiolarian3', 'radiostar', 'radiogem', 'radiofathom',
];

const EXPECTED_REAL_WCA_EVENTS = {
  '222': '222',
  '333': '333',
  '444': '444',
  '555': '555',
  '666': '666',
  '777': '777',
  '333oh': '333oh',
  '333fm': '333fm',
  '333mr': '333',
  '333ni': '333',
  '333bld': '333bf',
  '333mbld': '333mbf',
  '444bld': '444bf',
  '555bld': '555bf',
  pyra: 'pyram',
  skewb: 'skewb',
  sq1: 'sq1',
  mega: 'minx',
  clock: 'clock',
} as const satisfies Partial<Record<EventId, string>>;

describe('shared timer event picker catalog', () => {
  it('separates 3x3 scramble types without changing legacy generator and solve ids', () => {
    expect(TIMER_333_SCRAMBLE_TYPES.map(type => type.id)).toEqual([
      'wca', 'cross', 'f2l', 'll', 'oll', 'pll', 'pll-chain', 'coll', 'cmll', 'zbll', 'cll', 'ell', 'eocp', '2gll', 'ollcp', 'zzll', 'zbls', 'cfzb', 'lse', 'l10p',
    ]);
    for (const type of TIMER_333_SCRAMBLE_TYPES) {
      expect(timerPuzzleSelection(type.event)).toEqual({ puzzle: '333', scrambleType: type.id });
    }
    for (const { id } of EVENTS) {
      if (TIMER_333_SCRAMBLE_TYPES.some(type => type.event === id)) continue;
      expect(timerPuzzleSelection(id)).toEqual({ puzzle: id, scrambleType: null });
    }
  });
  it('is a complete, duplicate-free event partition in the website order', () => {
    expect(TIMER_EVENT_PICKER_GROUPS.map((group) => group.id)).toEqual(['wca', 'other']);
    expect(TIMER_EVENT_PICKER_GROUPS[0].items.map((item) => item.id)).toEqual(EXPECTED_WCA);
    expect(TIMER_EVENT_PICKER_GROUPS[1].items.map((item) => item.id)).toEqual(EXPECTED_OTHER);

    const pickerIds = TIMER_EVENT_PICKER_ITEMS.map((item) => item.id);
    const eventIds = EVENTS.map((event) => event.id);
    expect(pickerIds).toHaveLength(89);
    expect(new Set(pickerIds).size).toBe(pickerIds.length);
    expect(new Set(pickerIds)).toEqual(new Set(eventIds));
  });

  it('keeps internal EventIds while round-tripping every selector spelling', () => {
    for (const item of TIMER_EVENT_PICKER_ITEMS) {
      const selectorId = timerEventSelectorId(item.id);
      expect(selectorId).toBe(toWcaSpelling(item.id));
      expect(timerEventIdFromSelector(selectorId), item.id).toBe(item.id);
      expect(fromWcaSpelling(selectorId), item.id).toBe(item.id);
    }

    expect(TIMER_EVENT_PICKER_ITEMS.map((item) => item.id)).not.toContain('333bf');
    expect(TIMER_EVENT_PICKER_ITEMS.map((item) => item.id)).not.toContain('333mbf');
    expect(TIMER_EVENT_PICKER_ITEMS.map((item) => item.id)).not.toContain('minx');
    expect(TIMER_EVENT_PICKER_ITEMS.map((item) => item.id)).not.toContain('pyram');
    expect(timerEventIdFromSelector('not-an-event')).toBeNull();
  });

  it('rejects unknown runtime ids instead of presenting them as 3x3', () => {
    const unknown = 'not-an-event' as EventId;
    expect(() => eventInfo(unknown)).toThrow('Unknown timer event: not-an-event');
    expect(() => timerEventPickerItem(unknown)).toThrow('Unknown timer event: not-an-event');
    expect(() => timerEventPickerName(unknown, 'en')).toThrow('Unknown timer event: not-an-event');
  });

  it('takes every bilingual item label from the canonical EVENTS table', () => {
    expect(TIMER_EVENT_PICKER_GROUPS.map((group) => [group.nameEn, group.nameZh])).toEqual([
      ['WCA events', 'WCA 项目'],
      ['Other puzzles', '其他项目'],
    ]);

    for (const item of TIMER_EVENT_PICKER_ITEMS) {
      const info = eventInfo(item.id);
      expect(item.nameEn, item.id).toBe(info.nameEn);
      expect(item.nameZh, item.id).toBe(info.nameZh);
      expect(timerEventPickerName(item.id, 'en'), item.id).toBe(info.nameEn);
      expect(timerEventPickerName(item.id, 'zh'), item.id).toBe(info.nameZh);
      expect(timerEventPickerItem(item.id), item.id).toBe(item);
    }
  });

  it('derives WCA icon keys through the shared spelling bridge', () => {
    for (const id of EXPECTED_WCA) {
      expect(timerEventPickerItem(id).iconClass, id).toBe(`event-${toWcaSpelling(id)}`);
    }

    expect(timerEventPickerItem('333ni').iconClass).toBe(`event-${toWcaSpelling('333bld')}`);
    for (const id of ['fto', 'kilominx', 'gear', 'ivy', 'redi', 'mpyram'] as const) {
      expect(timerEventPickerItem(id).iconClass, id).toBe(eventInfo(id).icon);
    }
  });

  it('uses the same structural artwork for physical puzzles and keeps training badges', () => {
    expect(cstimerEvent('gear')?.iconClass).toBe('puzzle-gear');
    expect(timerEventPickerItem('gear').iconClass).toBe('puzzle-gear');
    expect(timerEventPickerItem('fto').iconClass).toBe('unofficial-fto');
    expect(timerEventPickerItem('mpyram').iconClass).toBe('puzzle-masterpyraminx');
    expect(timerEventPickerItem('333mr').iconClass).toBe('unofficial-333_mirror_blocks');
    expect(timerEventPickerItem('333mr').textLabel).toBeUndefined();
    expect(timerEventPickerItem('pyraminx_duo')).toMatchObject({
      nameEn: 'Pyraminx Duo', nameZh: '二重奏', iconClass: 'unofficial-pyraminx_duo',
    });
    expect(timerEventPickerItem('sphere')).toMatchObject({
      nameEn: 'Sphere Cube', nameZh: '球形', iconClass: 'puzzle-sphere',
    });
    for (const id of NATIVE_PUZZLE_IDS) {
      expect(timerEventPickerItem(id)).toMatchObject({
        nameEn: NATIVE_PUZZLES[id].en,
        nameZh: NATIVE_PUZZLES[id].zh,
        iconClass: `puzzle-${id}`,
      });
    }
    for (const item of TIMER_EVENT_PICKER_ITEMS) {
      if (item.iconClass) expect(item.textLabel, item.id).toBeUndefined();
    }
    for (const id of ['oll', 'pll', 'zbll', 'cross', 'custom'] as const) {
      expect(timerEventPickerItem(id).iconClass).toBeUndefined();
      expect(timerEventPickerItem(id).textLabel).toBeTruthy();
    }
  });

  it('publishes preview and smart-cube capabilities without a Mobile-only map', () => {
    const expectedNxnSizes: Partial<Record<EventId, number>> = {
      '222': 2,
      '333': 3,
      '333oh': 3,
      '333bld': 3,
      '333ni': 3,
      '333fm': 3,
      '333mr': 3,
      sphere: 3,
      '444': 4,
      '444bld': 4,
      '555': 5,
      '555bld': 5,
      '666': 6,
      '666bld': 6,
      '777': 7,
      '777bld': 7,
      cross: 3,
      f2l: 3,
      ll: 3,
      oll: 3,
      pll: 3,
      'pll-chain': 3,
      coll: 3,
      cmll: 3,
      zbll: 3,
      'cll': 3,
      'ell': 3,
      'eocp': 3,
      '2gll': 3,
      'ollcp': 3,
      'zzll': 3,
      'zbls': 3,
      'cfzb': 3,
      'lse': 3,
      'l10p': 3,
      eg1: 2,
      eg2: 2,
    };

    for (const { id } of EVENTS) {
      expect(timerEventNxnSize(id), id).toBe(expectedNxnSizes[id] ?? null);
      expect(nxnSizeForEvent(id), `Web adapter: ${id}`).toBe(timerEventNxnSize(id));
      expect(timerSupportsSmartCubeAutoTiming(id), id).toBe(
        (expectedNxnSizes[id] ?? null) === 3 && id !== '333fm',
      );
      expect(timerSmartCubeStartsAttemptOnTurn(id), `turn-start: ${id}`).toBe(
        (expectedNxnSizes[id] ?? null) === 3
          && id !== '333fm'
          && !['333bld', '333mbld', '333ni'].includes(id),
      );
      expect(timerSupportsLocalBattleSmartCube(id), `local: ${id}`).toBe(id === '333' || id === '333oh');
      expect(timerSupportsNetBattleSmartCube(id), `net: ${id}`).toBe(id === '333' || id === '333oh');
    }
  });

  it('publishes the exact 19-event real-WCA matrix with no implicit 333 fallback', () => {
    expect(TIMER_WCA_SCRAMBLE_EVENT_MAP).toEqual(EXPECTED_REAL_WCA_EVENTS);
    expect(Object.keys(TIMER_WCA_SCRAMBLE_EVENT_MAP)).toHaveLength(19);

    for (const { id } of EVENTS) {
      const expected = EXPECTED_REAL_WCA_EVENTS[id as keyof typeof EXPECTED_REAL_WCA_EVENTS] ?? null;
      expect(timerWcaScrambleEventId(id), id).toBe(expected);
      expect(timerSupportsRealWcaScrambles(id), id).toBe(expected !== null);
    }

    expect(timerWcaScrambleEventId('222')).toBe('222');
    expect(timerWcaScrambleEventId('333mr')).toBe('333');
    expect(timerWcaScrambleEventId('333ni')).toBe('333');
    expect(timerWcaScrambleEventId('custom')).toBeNull();
    expect(timerWcaScrambleEventId('magic')).toBeNull();
  });
});

describe('custom orders in the solo timer', () => {
  it('keeps WCA shortcuts distinct and rejects invalid order IDs', () => {
    for (const id of ['nxn7', 'nxn08', 'nxn8.5', 'nxn301', 'nxnInfinity']) expect(timerEventIdFromSelector(id)).toBeNull();
    expect(timerEventIdFromSelector('nxn300')).toBe('nxn300');
    expect(timerEventNxnSize('nxn8')).toBe(8);
    expect(timerEventPickerName('nxn8', 'zh')).toBe('8阶');
    expect(timerSupportsRealWcaScrambles('nxn8')).toBe(false);
  });

  it('uses the selected order for random moves, seeds and history exchange', async () => {
    const event = 'nxn10';
    const result = await generateTimerScramble({ event }, { random: () => .99 });
    if (!result.ok) throw new Error(result.code);
    expect(result.scramble.split(' ')).toHaveLength(160);
    expect(result.scramble).toContain('5Bw');
    const request = { event, ticket: { seed: 'order', index: 1, revision: 0 } } as const;
    const seeded = generateSeededTimerScramble(request);
    expect(seeded.scramble.split(' ')).toHaveLength(160);
    expect(generateSeededTimerScramble(request)).toEqual(seeded);
    const solve = { id: 'order', event, timeMs: 5000, ts: 1000, penalty: 'ok', scramble: result.scramble } as const;
    expect(decodeTimerSolve(solve, event)?.event).toBe(event);
    expect(exportTimerSolvesCsv({ [event]: [solve] }).solveCount).toBe(1);
    const exported = exportTimerCstimerJson({ [event]: [solve] });
    expect(parseCstimerExport(exported.json)[0].solves[0].event).toBe(event);
  });
});
