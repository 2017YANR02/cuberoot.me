'use client';
import { TIMER_SCRAMBLE_SOURCE_COPY } from '@cuberoot/shared/timer/wca-source-config';
import '@/components/training-settings.css';
import { useDouyinToolSurface } from '@/lib/douyin-content';
import { DOUYIN_BASIC_TIMER_EVENTS } from '@cuberoot/shared/douyin-content';

import { createPortal } from 'react-dom';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { afterTimerToolbarPaint, TimerSoloControls } from '@cuberoot/timer-ui/TimerSoloPage';
import { TIMER_OVERLAY_IDS, type TimerOverlayControlProps, TimerQuickPractice, TimerPracticeMethodPicker, TimerPracticeContentPicker, TimerPuzzlePicker } from '@cuberoot/timer-ui';
import { TIMER_EVENT_PICKER_GROUPS, timerEventIdFromSelector, type QuickCrossChange, type EventId } from '@cuberoot/shared/timer';
import { useTimerSearchParams as useSearchParams } from '@/lib/timer-practice-url-adapter';
import { parseAsString, useQueryStates } from 'nuqs';
import { CompactSelect } from '@/components/CompactSelect';
import { useTrainerSplitScreen } from '@/hooks/useTrainerSplitScreen';
import { tr } from '@/i18n/tr';
import { TRAINING_DIRECTORY, resolveTrainingTarget, trainingEventForTarget, trainingPuzzleForEvent } from '@/lib/timer-training-catalog';
import { timerPracticeContents, selectedTimerPracticeContent, type TimerPracticeContent } from '@/lib/timer-practice-navigation';
import { use222Type } from '@/lib/scramble-222-mode';
import { TimerState, trainerPool, mixSessionId, useTrainerStore } from '@/lib/trainer-store';
import { primaryCaseName } from '@cuberoot/shared/recon/alg-case-display';
import { findCaseByKey } from '@/lib/trainer-case-key';
import { parseMixSets } from '@/lib/alg-mix';
import { allowsRandomPracticePool, decodeTimerPracticeSearch } from '@/lib/timer-practice-url';
import { lastLsll, rememberLsll } from '@cuberoot/timer-ui/practice/lsll/resume';
import { virtualTrainingSessionId } from '@/lib/training-set-metadata';
import { useSettings, updateSettings } from '../_lib/settings';
import { saveSessionScramble, selectSessionForEvent } from '../_lib/storage/db';

type PracticeMethod = 'train' | 'memo' | 'recognize';

/** One content identity, with existing timer/trainer engines as its practice methods. */
export default function TimerTrainingMenu({ quickSlot, onOpenChange, assessment = false, assignedContent, currentEvent, disabled = false, showProject = false, onTimerEventChange, sourceControl, onAdvancedSettings, beforeSettings }: {
  quickSlot?: HTMLDivElement | null;
  onOpenChange?: TimerOverlayControlProps['onOpenChange'];
  assessment?: boolean;
  assignedContent?: string;
  currentEvent?: string;
  disabled?: boolean;
  showProject?: boolean;
  onTimerEventChange?: (event: EventId, quick?: QuickCrossChange) => void;
  sourceControl?: (onSelectCases?: () => void) => ReactNode;
  onAdvancedSettings?: () => void;
  beforeSettings?: ReactNode;
}) {
  const douyin = useDouyinToolSurface();
  const search = useSearchParams().toString();
  const queryParsers = useMemo(() => {
    const keys = new Set(['training', 'event', 'source', 'scramble222', 'train.scope', 'train.eo', 'train.resume', 'train.mode', 'train.randomPair', 'train.pool', 'train.sets', 'train.draw', 'train.split', 'train.room', 'train.multi', 'train.m', 'train.stage']);
    for (const key of new URLSearchParams(search).keys()) if (key.startsWith('train.')) keys.add(key);
    for (const group of TRAINING_DIRECTORY) for (const item of group.items) {
      for (const key of new URLSearchParams(item.path.split('?')[1]).keys()) keys.add(`train.${key}`);
    }
    return Object.fromEntries([...keys].map(key => [key, parseAsString]));
  }, [search]);
  const [navigation, setNavigation] = useQueryStates(queryParsers, { history: 'push' });

  // nuqs publishes choices immediately, before the browser flushes its history queue.
  const [pending, setPending] = useState<{ values: Record<string, string | null>; commit(): void } | null>(null);
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries({ ...navigation, ...pending?.values })) {
    if (value === null) params.delete(key);
    else params.set(key, value);
  }
  const training = params.get('training');
  const target = training && training !== 'home' ? resolveTrainingTarget(training) : null;
  const timerEvent = timerEventIdFromSelector(params.get('event')?.split(',')[0] || '333') ?? '333';
  const selectedEvent = timerEventIdFromSelector(pending?.values.event ?? currentEvent ?? timerEvent) ?? timerEvent;
  const trainingEvent = target ? trainingEventForTarget(target) : null;
  const event = trainingEvent && trainingEvent !== trainingPuzzleForEvent(selectedEvent)
    ? timerEventIdFromSelector(trainingEvent) ?? selectedEvent : selectedEvent;
  const contents = useMemo(() => timerPracticeContents(event), [event]);
  const [savedType222, setType222] = use222Type();
  const type222 = assessment ? 'full' : params.get('scramble222') ?? savedType222;
  const content = training === 'home' ? undefined : selectedTimerPracticeContent(contents, event, type222, target, params.get('train.sets'), params);
  const settings = useSettings();
  const storePuzzle = useTrainerStore(s => s.puzzle);
  const storeSet = useTrainerStore(s => s.set);
  const storeMode = useTrainerStore(s => s.mode);
  const storeTimerState = useTrainerStore(s => s.timerState);
  const selectedCount = useTrainerStore(s => s.randomPairKeys?.length ?? trainerPool(s.selected, s.scope).length);
  const room = useTrainerStore(s => s.room);
  const roomBusy = useTrainerStore(s => s.roomBusy);
  const roomError = useTrainerStore(s => s.roomError);
  const doubleZbll = useTrainerStore(s => s.doubleZbll);
  const sessionId = content?.puzzle && content.set ? (content.set === 'mix'
    ? mixSessionId(parseMixSets(content.puzzle, params.get('train.sets')))
    : virtualTrainingSessionId(content.puzzle, content.set,
      params.get('train.scope')?.trim().toLowerCase() || null, params.get('train.drill') === '1')) : null;
  const lsll = content?.set === 'lsll';
  useEffect(() => {
    if (lsll && !training && !pending) rememberLsll();
  }, [lsll, training, pending]);
  const resumeLsll = params.get('train.resume') === '1' && lsll;
  useEffect(() => {
    if (!resumeLsll) return;
    const saved = decodeTimerPracticeSearch(lastLsll().split('?')[1]);
    const next: Record<string, string | null> = { 'train.resume': null, 'train.mode': null, training: null };
    for (const [key, value] of saved) next[key] = value;
    if (!next.training) {
      updateSettings({ scrambleSource: 'random' });
      selectSessionForEvent('cfzb', settings.autoSessionForEvent);
    }
    void setNavigation(next, { history: 'replace' });
  }, [resumeLsll, setNavigation, settings.autoSessionForEvent]);
  const lsllPicker = target?.kind === 'lsll' || target?.kind === 'lsll-group';
  const randomLsll = lsll && (!training || params.get('train.scope') === 'random');
  const rounds = lsll && !!training && params.get('train.drill') !== '1' && (params.get('train.scope')?.startsWith('zbls') ?? !lsllPicker);
  const isTrainer = lsllPicker || target?.kind === 'alg-run' || target?.kind === 'alg-select';
  const isRun = target?.kind === 'alg-run';
  const ownsSession = !!training && !!content?.puzzle && storePuzzle === content.puzzle && storeSet === sessionId;
  const linkedCaseId = params.get('train.cases');
  const linkedCaseName = useTrainerStore(s => {
    if (!isRun || !ownsSession || !linkedCaseId || s.scope?.length !== 1 || !s.selected.includes(s.scope[0])) return null;
    const item = findCaseByKey(s.cases, s.scope[0]);
    if (!item || String(item.id) !== linkedCaseId) return null;
    return storeSet==='zbll' ? primaryCaseName('3x3',storeSet,item) : item.name;
  });
  const running = ownsSession && isRun && storeTimerState !== TimerState.NOT_RUNNING;
  const { eligible: splitActive } = useTrainerSplitScreen({
    requested: params.get('train.split') === '1', sessionReady: ownsSession && isRun,
    doubleZbll, room: !!room, caseCount: selectedCount,
  });
  const roomLocked = isRun && (!!(ownsSession && room) || !!(params.get('train.room') && !(ownsSession && roomError)));
  const navigationDisabled = disabled || running || !!(ownsSession && isRun && roomBusy);
  const fixedPracticeMethod = roomLocked || splitActive || (ownsSession && doubleZbll);
  // Split/double practice can return to selection just like the trainer's own back link.
  const sourceLocked = navigationDisabled || roomLocked;
  useEffect(() => {
    if (!pending) return;
    if (disabled || running) { setPending(null); return; }
    return afterTimerToolbarPaint(() => {
      try { pending.commit(); } finally { setPending(null); }
    });
  }, [pending, disabled, running]);
  const actualMode = pending?.values['train.mode'] ?? (ownsSession && target?.kind === 'alg-run' ? storeMode : params.get('train.mode'));
  const method: PracticeMethod = target?.kind === 'recognize' || target?.kind === 'recognize-guide' ? 'recognize'
    : training && actualMode === 'memo' ? 'memo' : 'train';

  const navigate = (href: string | null, nextEvent: EventId, sameContent: boolean, options: Record<string, string | null> = {}, quick?: QuickCrossChange) => {
    const next: Record<string, string | null> = sameContent && href ? {} : Object.fromEntries(
      Object.keys(queryParsers).filter(key => key.startsWith('train.')).map(key => [key, null]),
    );
    next.event = nextEvent;
    next.training = href?.split('?')[0] ?? null;
    next.source = null;
    next.scramble222 = null;
    if (href) for (const [key, value] of new URLSearchParams(href.split('?')[1])) next[`train.${key}`] = value;
    Object.assign(next, options);
    const originHref = window.location.href;
    setPending({ values: next, commit: () => {
      if (window.location.href !== originHref) return;
      if (!href) {
        if (onTimerEventChange) onTimerEventChange(nextEvent, quick);
        else if (training) {
          const { database, activeSessionId } = selectSessionForEvent(nextEvent, settings.autoSessionForEvent);
          if (quick) {
            // Solo restores the destination session before reading the new source.
            const saved = database.sessions.find(item => item.id === activeSessionId)?.scrambleSettings;
            const patch = { ...quick.settings, scrambleSource: quick.source };
            if (saved) saveSessionScramble(activeSessionId, nextEvent, { ...saved, ...patch });
            else updateSettings(patch);
          }
        }
      }
      void setNavigation(next);
    } });
  };

  const settingsControl = onAdvancedSettings && {
    label: tr({ zh: '设置', en: 'Settings' }),
    onOpen: onAdvancedSettings,
  };

  if (douyin) return <TimerSoloControls
    project={<TimerPuzzlePicker onOpenChange={onOpenChange} showArrow={false} disabled={disabled} dataNoTimer
      puzzleLabel={tr({ zh: '项目', en: 'Puzzle' })} selectedEvent={event}
      groups={TIMER_EVENT_PICKER_GROUPS.map(group => ({
        id: group.id, label: tr({ zh: group.nameZh, en: group.nameEn }),
        items: group.items.filter(item => DOUYIN_BASIC_TIMER_EVENTS.includes(item.id)).map(item => ({
          id: item.id, label: tr({ zh: item.nameZh, en: item.nameEn }), iconClass: item.iconClass,
        })),
      })).filter(group => group.items.length > 0)}
      onSelect={id => { const next = timerEventIdFromSelector(id); if (next && DOUYIN_BASIC_TIMER_EVENTS.includes(next)) navigate(null, next, false); }}
    />}
    afterSource={beforeSettings}
    settings={settingsControl}
  />;

  const allowPool = allowsRandomPracticePool(params);
  const startTimer = (entry: TimerPracticeContent, sameContent = true, source?: 'random' | 'manual') => {
    if (entry.set === 'lsll' && source === 'random' && entry.runPath) {
      return navigate(entry.runPath, trainingPuzzleForEvent(event) === '333' && event !== 'cfzb' ? event : '333', false,
        { 'train.mode': 'train', 'train.scope': 'random' });
    }
    if (allowPool && entry.fullPoolPath && source === 'random') return navigate(entry.fullPoolPath, event, false);
    if (!entry.timer) return;
    if (entry.timer.type222) setType222(entry.timer.type222);
    updateSettings({ ...(source ? { scrambleSource: source } : entry.id !== 'solve' ? { scrambleSource: 'random' as const } : {}) });
    navigate(null, entry.timer.event, sameContent, {
      source: source ?? (entry.id !== 'solve' ? 'random' : null),
      scramble222: entry.timer.type222 ?? null,
    });
  };

  const startTraining = (entry: TimerPracticeContent, nextMethod: PracticeMethod, sameContent: boolean, select = false) => {
    const href = nextMethod === 'recognize' ? entry.recognizePath
      : select ? entry.selectPath ?? entry.runPath : entry.runPath ?? entry.path;
    if (!href) return;
    // Coverage and random draws are trainer preferences, separate from timing.
    const drawMode = sameContent && (actualMode === 'train' || (actualMode === 'memo' && params.get('train.draw') === 'train')) ? 'train' : 'recap';
    const keepSource = sameContent && !select && nextMethod !== 'recognize';
    const fromAll = keepSource && params.get('train.pool') === 'all';
    const fromPair = keepSource && params.get('train.randomPair') === '1';
    const nextMode = nextMethod === 'memo' ? 'memo' : fromAll || fromPair ? 'train' : drawMode;
    // The selected project (for example OH) belongs to the URL. The formula
    // set already identifies its engine; a scramble subtype is not a project.
    navigate(href, event, sameContent, {
      // These belong to the run surface, not its selector, guide or recognition task.
      'train.randomPair': fromPair ? '1' : null, 'train.pool': fromAll ? 'all' : null, 'train.split': null, 'train.room': null, 'train.multi': null,
      ...(nextMethod === 'recognize' ? {} : {
        'train.mode': nextMode,
        // Recall has its own queue; remember the action drill's draw preference.
        'train.draw': nextMethod === 'memo' ? drawMode : null,
      }),
    });
  };

  const vhls = content?.set === 'zbls' && params.get('train.scope') === 'vhls';
  const chooseContent = (id: string) => {
    const entry = contents.find(item => item.id === id);
    if (!entry) return;
    if (!vhls && entry.id === content?.id && (!training || isTrainer || target?.kind === 'recognize')) return;
    if (entry.id === 'solve') return startTimer(entry, false);
    if (method === 'recognize' && entry.recognizePath) return startTraining(entry, 'recognize', false);
    if (entry.set === 'lsll') {
      if (method === 'memo') return startTraining(entry, 'memo', false, true);
      return startTimer(entry, false, 'random');
    }
    if (method === 'memo' && entry.runPath) return startTraining(entry, 'memo', false);
    if (allowPool && entry.fullPoolPath) return navigate(entry.fullPoolPath, event, false);
    if (entry.randomPairPath) return navigate(entry.randomPairPath, event, false);
    if (entry.timer && onTimerEventChange) return startTimer(entry, false);
    if (entry.runPath) return startTraining(entry, 'train', false, true);
    if (entry.timer) return startTimer(entry, false);
    navigate(entry.path ?? entry.recognizePath ?? null, event, false);
  };
  const chooseMethod = (nextMethod: PracticeMethod) => {
    if (!content || (nextMethod === method && (!training || isTrainer || target?.kind === 'recognize'))) return;
    if (lsllPicker && training) {
      const draw = actualMode === 'train' || params.get('train.draw') === 'train' ? 'train' : 'recap';
      return navigate(training, event, true, { 'train.mode': nextMethod === 'memo' ? 'memo' : draw, 'train.draw': nextMethod === 'memo' ? draw : null });
    }
    if (randomLsll && nextMethod === 'memo') return startTraining(content, nextMethod, false, true);
    if (nextMethod === 'recognize' || nextMethod === 'memo') return startTraining(content, nextMethod, true, target?.kind === 'alg-select');
    if (!training && content.timer) {
      startTimer(content);
    } else if (content.runPath) {
      const needsSelection = (target?.kind === 'recognize' || target?.kind === 'recognize-guide')
        && (!ownsSession || selectedCount === 0);
      startTraining(content, nextMethod, true, target?.kind === 'alg-select' || needsSelection);
    } else startTimer(content);
  };
  const hasPractice = !!(content?.runPath || content?.timer);
  const contentLabel = content ? tr(content.title) : tr(target?.title ?? { zh: '请选择', en: 'Choose content' });
  const casesLabel = method === 'memo' && ownsSession && selectedCount === 0
    ? params.get('train.scope') ? tr({ zh: '当前分组', en: 'Current group' }) : tr({ zh: '全部情况', en: 'All cases' })
    : linkedCaseName ? tr({ zh: `仅 ${linkedCaseName}`, en: `Only ${linkedCaseName}` }) : tr({ zh: '选定', en: 'Selected' });
  const fullPool = isRun && (vhls || (!!content?.randomPairPath && params.get('train.randomPair') === '1')
    || (!!content?.fullPoolPath && params.get('train.pool') === 'all'));
  const sourceItems = [
    ...(content?.timer || content?.randomPairPath || (allowPool && content?.fullPoolPath) ? [{ value: 'random', label: tr(TIMER_SCRAMBLE_SOURCE_COPY.randomOption) }] : []),
    ...(content?.selectPath ? [{ value: 'cases', label: tr({ zh: '选定情况', en: 'Selected cases' }) }] : []),
    ...(content?.timer ? [{ value: 'manual', label: tr(TIMER_SCRAMBLE_SOURCE_COPY.manualOption) }] : []),
  ];

  const reportSource = (open: boolean) => onOpenChange?.(open, { id: TIMER_OVERLAY_IDS.scrambleSource, reason: 'trigger' });
  const practiceSource = hasPractice && method !== 'recognize' && !(method === 'memo' && target?.kind === 'alg-select') && (
    lsll && content?.selectPath ? <CompactSelect onOpenChange={reportSource} align="center" variant="plain" showArrow={false} dataNoTimer
      ariaLabel={tr(TIMER_SCRAMBLE_SOURCE_COPY.title)} disabled={sourceLocked}
      label={randomLsll ? tr({zh:'随机', en:'Random'}) : rounds ? tr({zh:'分轮', en:'Rounds'}) : tr({zh:'选定', en:'Selected'})}
      value={randomLsll ? 'random' : rounds ? 'rounds' : 'cases'}
      items={[{ value:'random', label:tr({zh:'随机训练', en:'Random practice'}) },
        { value:'cases', label:tr({zh:'选定情况', en:'Selected cases'}) },
        { value:'rounds', label:tr({zh:'分轮训练', en:'Rounds'}) }]}
      onChange={source => {
        if (source === 'random') return startTimer(content, true, 'random');
        const scope = source === 'rounds' ? rounds && params.get('train.scope') || 'zbls'
          : rounds || randomLsll ? null : params.get('train.scope');
        navigate(content.selectPath!, event, false, { 'train.mode': method === 'memo' ? 'memo' : 'recap',
          'train.draw': null, 'train.scope': scope });
      }} /> : method === 'memo' && content?.selectPath ? <button type="button" className="timer-practice-settings__action"
      disabled={sourceLocked} aria-label={tr({ zh: '选择情况', en: 'Choose cases' })}
      onClick={() => startTraining(content, method, true, true)}>
      {tr({ zh: '选定', en: 'Cases' })}
    </button> : <>
      {!training && sourceControl ? sourceControl(content?.selectPath
        ? () => startTraining(content, method, true, true) : undefined)
        : <CompactSelect onOpenChange={reportSource} align="center" variant="plain" showArrow={false} dataNoTimer
          disabled={sourceLocked || sourceItems.length === 0}
          ariaLabel={tr(TIMER_SCRAMBLE_SOURCE_COPY.title)}
          label={training && !fullPool ? casesLabel : !fullPool && settings.scrambleSource === 'manual'
            ? tr(TIMER_SCRAMBLE_SOURCE_COPY.manual) : tr({ zh: '随机', en: 'Random' })}
          value={fullPool ? 'random' : training ? 'cases' : settings.scrambleSource === 'manual' ? 'manual' : 'random'}
          items={sourceItems}
          onChange={source => {
            if (!content) return;
            if (source === 'random' && content.randomPairPath) navigate(content.randomPairPath, event, false);
            else if (source === 'cases') startTraining(content, method, !fullPool, true);
            else startTimer(content, true, source === 'manual' ? 'manual' : 'random');
          }} />}
    </>
  );

  return <>
    {quickSlot && !assessment && createPortal(<TimerQuickPractice language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'}
      settings={settings} source={!training && event === '333' ? settings.scrambleSource : undefined}
      onDifficulty={quick => navigate(null, '333', false, { source: quick.source }, quick)}
      disabled={sourceLocked} onOpenChange={onOpenChange} onSelect={path => {
        const next = decodeTimerPracticeSearch(path.split('?')[1]);
        const nextEvent = timerEventIdFromSelector(next.get('event') ?? '');
        if (!nextEvent) return;
        if (!next.has('training')) updateSettings({ scrambleSource: 'random' });
        navigate(next.get('training'), nextEvent, false, Object.fromEntries(next));
      }} />, quickSlot)}
    <TimerSoloControls
      project={(showProject || training) && <TimerPuzzlePicker onOpenChange={onOpenChange}
          showArrow={false}
          customOrderLanguage={tr({ zh: 'zh', en: 'en' }) as 'zh' | 'en'}
          readOnly={assessment} disabled={navigationDisabled} puzzleLabel={tr({ zh: '项目', en: 'Puzzle' })}
          selectedEvent={event} groups={TIMER_EVENT_PICKER_GROUPS.map(group => ({
            id: group.id, label: tr({ zh: group.nameZh, en: group.nameEn }),
            items: group.items.map(item => ({ id: item.id, label: tr({ zh: item.nameZh, en: item.nameEn }), iconClass: item.iconClass, textLabel: item.textLabel })),
          }))}
          scrambleTypeLabel={tr({ zh: '内容', en: 'Content' })} combineScrambleTypes dataNoTimer
          onSelect={id => {
            const next = timerEventIdFromSelector(id);
            if (!next) return;
            if (next === '222') setType222('full');
            navigate(null, next, false);
          }}
        />}
      content={<TimerPracticeContentPicker onOpenChange={onOpenChange} readOnly={assessment} entries={contents} selectedId={content?.id} label={assignedContent ?? contentLabel}
        disabled={navigationDisabled} language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'} onSelect={chooseContent} />}
      method={hasPractice && !fixedPracticeMethod && (content?.runPath || content?.recognizePath) && <TimerPracticeMethodPicker
        onOpenChange={open => onOpenChange?.(open, { id: TIMER_OVERLAY_IDS.practiceMethod, reason: 'trigger' })}
        value={method} recall={!!content.runPath} recognize={!!content.recognizePath} disabled={navigationDisabled}
        language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'} onChange={chooseMethod} />}
      source={practiceSource}
      afterSource={beforeSettings}
      settings={settingsControl}
    />
  </>;
}
