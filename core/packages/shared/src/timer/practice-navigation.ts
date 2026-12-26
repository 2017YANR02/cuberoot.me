import type { AlgPuzzle } from '../alg_catalog';
import { pocketTrainingPreset, pocketTrainingSets, SCRAMBLE_222_TYPE_CATALOG, isScramble222Type, type Scramble222Type } from './scramble-222';
import { TIMER_333_SCRAMBLE_TYPES, TIMER_333_TRAINING_GROUPS, timerEventIdFromSelector, timerFullPracticeContent } from './event-catalog';
import { eventInfo, type EventId } from './types';
import { resolveAlgPuzzle } from './training-events';
import {
  TRAINING_DIRECTORY, resolveTrainingTarget, trainingDirectoryForEvent, trainingPuzzleForEvent,
  type TrainingTarget, type TrainingTitle,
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
  if (event === 'll') return '1lll';
  if (event === 'cfzb') return 'lsll';
  if (type222 === 'tcllp') return 'tcll-plus';
  if (type222 === 'tclln') return 'tcll-minus';
  return type222 ?? event;
}

/**
 * One content may offer random timing, selected cases, and recognition. The
 * catalog owns membership and labels; this projection only joins those routes.
 */
export function timerPracticeContents(event: string, capabilities: { pllChain?: boolean } = {}): readonly TimerPracticeContent[] {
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
        ? formulas.find(content => content.puzzle === '3x3' && content.set === target.params.algSetId) : undefined;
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
      addTimer(`timer:${type.event}`, { zh: info.nameZh, en: info.nameEn }, '3x3',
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

  // Reuse the app's training categories after joining timer and formula entries.
  // Grouping must not replace their route, provider or session identity.
  if (puzzle === '333') {
    for (const entry of [...formulas, ...randomOnly]) {
      const groupEvent = entry.puzzle === '3x3' && entry.set === 'f2l' ? 'f2l' : entry.timer?.event;
      const group = TIMER_333_TRAINING_GROUPS.find(group =>
        (group.events as readonly string[]).includes(groupEvent ?? ''));
      entry.group = group
        ? { id: group.id, title: group.label }
        : { id: 'other-formulas', title: { zh: '其他公式', en: 'Other algorithms' } };
    }
  }

  // Keep the canonical method groups ahead of the catch-all formula group.
  const groupOrder: readonly string[] = [...TIMER_333_TRAINING_GROUPS.map(group => group.id), 'other-formulas'];
  formulas.sort((a, b) => groupOrder.indexOf(a.group?.id ?? '') - groupOrder.indexOf(b.group?.id ?? ''));

  return [timerFullPracticeContent(timerEvent), ...formulas, ...randomOnly, ...tools];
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
  target: TrainingTarget | null, sets?: string | null,
): TimerPracticeContent | undefined {
  if (target) {
    const puzzle = resolveAlgPuzzle(target.params.puzzle ?? '');
    if (puzzle === '2x2' && target.params.set === 'mix') {
      const preset = pocketTrainingPreset(sets);
      if (preset) return entries.find(content => content.timer?.type222 === preset);
    }
    if (puzzle && target.params.set) {
      return entries.find(content => content.puzzle === puzzle && content.set === target.params.set);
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
    return entries.find(content => [content.path, content.selectPath, content.runPath, content.recognizePath]
      .some(path => matchesTarget(path, target)));
  }

  const timerEvent = timerEventIdFromSelector(event);
  const selectedType = isScramble222Type(type222) ? type222 : 'full';
  // Existing persisted 222+EG subtype URLs still highlight the same EG content.
  const selectedEvent = timerEvent === '222' && (selectedType === 'eg1' || selectedType === 'eg2')
    ? selectedType : timerEvent;
  return entries.find(content => content.timer?.event === selectedEvent
    && (selectedEvent !== '222' || content.timer.type222 === selectedType));
}
