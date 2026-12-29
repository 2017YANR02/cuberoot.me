import type { AlgPuzzle } from '../alg_catalog';
import { pocketTrainingPreset, pocketTrainingSets, SCRAMBLE_222_TYPE_CATALOG, isScramble222Type, type Scramble222Type } from './scramble-222';
import { TIMER_OP_TITLE, TIMER_333_SCRAMBLE_TYPES, TIMER_333_PRACTICE_GROUPS, timerEventIdFromSelector, timerFullPracticeContent } from './event-catalog';
import { eventInfo, type EventId } from './types';
import { recognitionPuzzle } from './training-set-metadata';
import { resolveAlgPuzzle } from './training-events';
import {
  TRAINING_DIRECTORY, resolveTrainingTarget, trainingDirectoryForEvent, trainingEventForTarget, trainingPuzzleForEvent,
  type TrainingDirectoryGroup, type TrainingTarget, type TrainingTitle,
} from './training-catalog';

export interface TimerPracticeContent {
  id: string;
  title: TrainingTitle;
  group?: { id: string; title: TrainingTitle };
  /** Existing timer provider/session identity; choosing a content must not rename it. */
  timer?: { event: EventId; type222?: Scramble222Type };
  randomPairPath?: string;
  /** Random and selected sources share the same formula trainer and history. */
  fullPoolPath?: string;
  selectPath?: string;
  runPath?: string;
  recognizePath?: string;
  /** Dedicated tools retain the directory URL, including its query defaults. */
  path?: string;
  puzzle?: AlgPuzzle;
  set?: string;
}

export function timerBattleTrainingQuery(content: TimerPracticeContent, event: EventId): URLSearchParams | null {
  const href = content.randomPairPath ?? content.selectPath ?? content.runPath ?? content.path ?? content.recognizePath;
  if (!href) return null;
  const [training, query] = href.split('?');
  const params = new URLSearchParams({ event, training });
  for (const [key, value] of new URLSearchParams(query)) params.set(`train.${key}`, value);
  if (!content.randomPairPath && (content.selectPath || content.runPath)) params.set('train.mode', 'recap');
  return params;
}

const FORMULA_DIRECTORY = TRAINING_DIRECTORY.filter(group => group.id.startsWith('alg:'));

/** Only naming differences between the existing timer and formula registries. */
function formulaSetForTimer(event: EventId, type222?: Scramble222Type): string {
  if (event === 'cfzb') return 'lsll';
  if (type222 === 'tcllp') return 'tcll-plus';
  if (type222 === 'tclln') return 'tcll-minus';
  return type222 ?? event;
}

/**
 * One content may offer random timing, selected cases, and recognition. The
 * catalog owns membership and labels; this projection only joins those routes.
 */
function practiceCatalog(event: string, capabilities: { pllChain?: boolean }) {
  const timerEvent = timerEventIdFromSelector(event) ?? '333';
  const puzzle = trainingPuzzleForEvent(timerEvent);
  const directory = trainingDirectoryForEvent(timerEvent);
  const visiblePaths = new Set(directory.flatMap(group => group.items.map(item => item.path)));
  const formulas: TimerPracticeContent[] = FORMULA_DIRECTORY.flatMap(group => group.items.flatMap(item => {
    if (!visiblePaths.has(item.path)) return [];
    const target = resolveTrainingTarget(item.path);
    const algPuzzle = target && resolveAlgPuzzle(target.params.puzzle ?? '');
    if (!target || !algPuzzle || !target.params.set) return [];
    const runPath = target.kind === 'alg-run' ? item.path : item.path.replace(/\/select$/, '/run');
    const standard = !['lsll', 'mix'].includes(target.params.set)
      && !(algPuzzle === '3x3' && target.params.set === 'f2l');
    return [{
      id: item.path,
      title: item.title,
      puzzle: algPuzzle,
      set: target.params.set,
      ...(target.kind === 'alg-select' ? { selectPath: item.path } : {}),
      runPath,
      ...(standard ? { fullPoolPath: runPath + '?mode=train&pool=all' } : {}),
    }];
  }));

  const tools: TimerPracticeContent[] = [];
  for (const group of directory) {
    if (group.id.startsWith('alg:')) continue;
    for (const item of group.items) {
      const target = resolveTrainingTarget(item.path);
      // Virtual LSLL uses its existing custom selector, not the PG set selector.
      const lsll = target?.kind === 'lsll'
        ? formulas.find(content => content.puzzle === '3x3' && content.set === 'lsll') : undefined;
      if (lsll) {
        lsll.selectPath = item.path;
        continue;
      }
      const recognized = target?.kind === 'recognize'
        ? formulas.find(content => content.puzzle === recognitionPuzzle(target.params.algSetId) && content.set === target.params.algSetId) : undefined;
      if (recognized) {
        recognized.recognizePath = item.path;
        continue;
      }
      tools.push({ id: item.path, path: item.path, title: item.title, group: { id: group.id, title: group.title } });
    }
  }

  const randomOnly: TimerPracticeContent[] = [];
  const addTimer = (
    id: string, title: TrainingTitle, algPuzzle: AlgPuzzle, set: string,
    timer: NonNullable<TimerPracticeContent['timer']>,
  ) => {
    const formula = formulas.find(content => content.puzzle === algPuzzle && content.set === set);
    // F2L shares a slug, but the timer covers four slots and the trainer covers one pair.
    if (formula && timer.event === 'f2l') {
      formula.title = { zh: '单组 F2L', en: 'Single F2L pair' };
      if (formula.runPath) formula.randomPairPath = formula.runPath + '?mode=train&randomPair=1';
      formulas.splice(formulas.indexOf(formula), 0, { id, title: { zh: '四组 F2L', en: 'All four F2L pairs' }, timer });
    } else if (formula) {
      formula.timer = timer;
    } else {
      const sets = algPuzzle === '2x2' && pocketTrainingSets(timer.type222);
      if (!sets) { randomOnly.push({ id, title, timer }); return; }
      const runPath = '/alg/2x2/mix/run?sets=' + sets;
      randomOnly.push({ id, title, timer, puzzle: algPuzzle, set: 'mix',
        selectPath: '/alg/2x2/mix/select?sets=' + sets, runPath, fullPoolPath: runPath + '&mode=train&pool=all' });
    }
  };
  if (puzzle === '333') {
    for (const type of TIMER_333_SCRAMBLE_TYPES) {
      if (type.event === '333') continue;
      // Only expose chains in hosts wired to the operation-completion callback.
      if (type.event === 'pll-chain' && !capabilities.pllChain) continue;
      const info = eventInfo(type.event);
      addTimer(`timer:${type.event}`, type.event === 'll' ? TIMER_OP_TITLE : { zh: info.nameZh, en: info.nameEn }, '3x3',
        formulaSetForTimer(type.event), { event: type.event });
    }
  } else if (puzzle === '222') {
    for (const type of SCRAMBLE_222_TYPE_CATALOG) {
      if (type.id === 'full') continue;
      const separateEvent = type.id === 'eg1' || type.id === 'eg2';
      addTimer(`timer:222:${type.id}`, type.label, '2x2', formulaSetForTimer('222', type.id), {
        event: separateEvent ? type.id : '222', type222: separateEvent ? 'full' : type.id,
      });
    }
  }

  return { puzzle, full: timerFullPracticeContent(timerEvent), entries: [...formulas, ...randomOnly, ...tools] };
}

const POCKET_GROUPS = [
  { id: 'ortega', label: { zh: 'Ortega', en: 'Ortega' }, items: ['ortega-oll', 'ortega-pbl'] },
  { id: 'eg', label: { zh: 'EG', en: 'EG' }, items: ['eg', 'cll', 'eg1', 'eg2', 'leg1'] },
  { id: 'tcll', label: { zh: 'TCLL', en: 'TCLL' }, items: ['tcll', 'tcllp', 'tclln', 'teg2-plus'] },
  { id: 'ls', label: { zh: 'LS', en: 'LS' }, items: ['ls', ...pocketTrainingSets('ls')!.split(',')] },
] as const;

// Opt in by training identity. A new reference page or library set cannot add a menu item.
const OTHER_SETS: Partial<Record<AlgPuzzle, readonly string[]>> = {
  '4x4': ['oll-parity', 'pll-parity'],
  '5x5': ['l2e', 'l2c'],
  '6x6': ['l2e', 'l2c'],
  sq1: ['cs', 'csp', 'co', 'eo', 'cp', 'ep', 'obl', 'pbl', 'parity'],
  megaminx: ['full-pll', 'eo', 'co', 'ep', 'cp'],
  pyraminx: ['l3e', 'l4e'],
  skewb: ['sarahs-advanced'],
  fto: ['l2c', 'lbt', '1lp', 'pf', 'tl', 'lt', 'tcp', '1l3t'],
};

const DRILL_GROUPS = [
  { id: 'bld-codes', title: { zh: '编码与记忆', en: 'Lettering and memory' },
    paths: ['edge', 'corner', 'edge-float', 'corner-float', 'memo'].map(tool => '/alg/3bld/' + tool) },
  { id: 'bld-execution', title: { zh: '盲拧执行', en: 'Blindfold execution' },
    paths: ['2e2e', '2c2c', 'parity', 'flip', 'twist', 'ltct'].map(tool => '/alg/3bld/' + tool) },
  { id: 'sq1-drills', title: { zh: '专项训练', en: 'Drills' },
    paths: ['/sq1/cs/name/train', '/alg/sq1/algorithm-trainer', '/alg/sq1/train', '/alg/sq1/parity-game'] },
];

const STAGE_LINKS = {
  xcross: { path: '/alg/3x3/cross?stage=xcross', title: { zh: '拓展十字', en: 'Extended Cross' } },
  fb: { path: '/alg/roux?m=fb', title: { zh: '左桥', en: 'First block' } },
  ss: { path: '/alg/roux?m=ss', title: { zh: '右桥方块', en: 'Second block square' } },
} as const;

/** The picker is a curated view. Entries keep their original IDs, providers and history. */
export function timerPracticeContents(event: string, capabilities: { pllChain?: boolean } = {}): readonly TimerPracticeContent[] {
  const { puzzle, full, entries } = practiceCatalog(event, capabilities);
  const result: TimerPracticeContent[] = [full];
  const byKey = new Map<string, TimerPracticeContent>();
  for (const entry of entries) {
    const timerKey = entry.timer?.event === '222' ? entry.timer.type222 : entry.timer?.event;
    const key = entry.path ?? timerKey ?? (entry.set === 'f2l' ? 'single-f2l' : entry.set);
    if (key) byKey.set(key, entry);
  }
  const append = (key: string, group?: TimerPracticeContent['group']) => {
    const entry = byKey.get(key);
    if (entry) result.push({ ...entry, group });
  };
  if (puzzle === '333' || puzzle === '222') {
    if (puzzle === '333') {
      for (const [key, { path, title }] of Object.entries(STAGE_LINKS)) {
        byKey.set(key, { id: path, path, title });
      }
    } else {
      append('3gen');
      append('nobar');
    }
    for (const { id, label, items } of puzzle === '333' ? TIMER_333_PRACTICE_GROUPS : POCKET_GROUPS) {
      for (const key of items) append(key, { id, title: label });
    }
    append('mix');
  } else {
    const algPuzzle = entries.find(entry => entry.puzzle)?.puzzle;
    const sets = algPuzzle && OTHER_SETS[algPuzzle];
    if (sets) {
      for (const set of sets) append(set);
      if (sets.length > 1) append('mix');
    }
    append('/alg/3bld/timer');
    append('/alg/skewb-trainer');
    for (const { id, title, paths } of DRILL_GROUPS) {
      for (const path of paths) append(path, { id, title });
    }
  }
  return result;
}

/** Keep all off-menu tools, source sets and their saved sessions reachable from Settings. */
export function timerTrainingResources(): TrainingDirectoryGroup[] {
  const visible = new Set<string>();
  const events = new Set<string>();
  for (const group of TRAINING_DIRECTORY) for (const item of group.items) {
    const target = resolveTrainingTarget(item.path);
    const event = target && trainingEventForTarget(target);
    if (event) events.add(event);
  }
  for (const event of events) for (const entry of timerPracticeContents(event)) {
    for (const path of [entry.path, entry.selectPath, entry.runPath, entry.recognizePath]) {
      if (path) visible.add(path);
    }
  }
  return TRAINING_DIRECTORY.map(group => ({
    ...group, items: group.items.filter(item => !visible.has(item.path)),
  })).filter(group => group.items.length)
    .sort((a, b) => Number(b.id === 'learning') - Number(a.id === 'learning'));
}

function matchesTarget(path: string | undefined, target: TrainingTarget): boolean {
  const route = path ? resolveTrainingTarget(path) : null;
  return !!route && (route.path === target.path || (
    route.kind === target.kind
    && Object.keys(route.params).length === Object.keys(target.params).length
    && Object.entries(route.params).every(([key, value]) => target.params[key] === value)
  ));
}

/** Select/run/case/guide deep links select their content, independent of the current activity. */
export function selectedTimerPracticeContent(
  entries: readonly TimerPracticeContent[], event: string, type222: string | null | undefined,
  target: TrainingTarget | null, sets?: string | null, query?: URLSearchParams,
): TimerPracticeContent | undefined {
  if (target) {
    const puzzle = resolveAlgPuzzle(target.params.puzzle ?? '');
    if (puzzle === '2x2' && target.params.set === 'mix') {
      const preset = pocketTrainingPreset(sets);
      // The general mix and the named presets share a route, never infer one from menu order.
      return entries.find(content => content.set === 'mix' && content.timer?.type222 === preset);
    }
    if (puzzle && target.params.set) {
      const sameSet = (content: TimerPracticeContent) => content.puzzle === puzzle && content.set === target.params.set;
      const entry = entries.find(sameSet) ?? practiceCatalog(event, {}).entries.find(sameSet);
      if (entry?.set === 'zbls' && query?.get('train.scope') === 'vhls') {
        return { ...entry, title: { zh: 'VHLS', en: 'VHLS' } };
      }
      return entry;
    }
    if (target.kind === 'recognize' || target.kind === 'recognize-guide') {
      const formula = entries.find(content => content.recognizePath
        && resolveTrainingTarget(content.recognizePath)?.params.algSetId === target.params.algSetId);
      if (formula) return formula;
    }
    if (target.kind === 'lsll' || target.kind === 'lsll-group' || target.kind === 'lsll-case' || target.kind === 'lsll-route') {
      return entries.find(content => content.puzzle === '3x3' && content.set === 'lsll');
    }
    if (target.kind === 'sq1-shape-guide') {
      return entries.find(content => content.path && resolveTrainingTarget(content.path)?.params.algSetId === 'sq1-shape');
    }
    if (target.kind === 'roux' || target.kind === 'cross') {
      const mode = query?.get('train.m');
      if (target.kind === 'roux' && (mode === 'fb' || mode === 'ss')) {
        return entries.find(entry => entry.path === STAGE_LINKS[mode].path);
      }
      if (target.kind === 'cross' && /^x{1,3}cross$/.test(query?.get('train.stage') ?? '')) {
        return entries.find(entry => entry.path === STAGE_LINKS.xcross.path);
      }
    } else {
      const active = entries.find(content => [content.path, content.selectPath, content.runPath, content.recognizePath]
        .some(path => matchesTarget(path, target)));
      if (active) return active;
    }
    // Older links and supplementary resources still own their original activity.
    return practiceCatalog(event, {}).entries.find(content => matchesTarget(content.path, target));
  }

  const timerEvent = timerEventIdFromSelector(event);
  const selectedType = isScramble222Type(type222) ? type222 : 'full';
  // Existing persisted 222+EG subtype URLs still highlight the same EG content.
  const selectedEvent = timerEvent === '222' && (selectedType === 'eg1' || selectedType === 'eg2')
    ? selectedType : timerEvent;
  return entries.find(content => content.timer?.event === selectedEvent
    && (selectedEvent !== '222' || content.timer.type222 === selectedType));
}
