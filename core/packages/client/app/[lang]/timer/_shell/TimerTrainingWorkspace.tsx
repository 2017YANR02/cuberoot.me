'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useTimerSearchParams as useSearchParams } from '@/lib/timer-practice-url-adapter';
import { useQueryState } from 'nuqs';
import { timerTrainingResources } from '@cuberoot/shared/timer/practice-navigation';
import { TIMER_MORE_ACTION_COPY } from '@cuberoot/shared/timer/more-actions';
import { PAGE_META } from '@cuberoot/shared/page-catalog';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { tr } from '@/i18n/tr';
import AppLink from '@/components/AppLink';
import { parseTrainingAssignmentDestination } from '@/lib/training-evidence';
import { TIMER_OVERLAY_IDS, type TimerOverlayId, type TimerOverlayOpenChangeDetails } from '@cuberoot/timer-ui';
import { TrainerToolbar } from '@cuberoot/timer-ui/practice/TrainerStage';
import { TrainerSettingsScope } from '@cuberoot/timer-ui/practice/SettingsDialog';
import PageBackLink from '@/components/PageBackLink';
import { TIMER_TRAINING_HELP } from '@/lib/timer-training-help';
import { resolveTrainingTarget } from '@/lib/timer-training-catalog';
import { timerTrainingHref } from '@/lib/timer-training-location';
import { TrainingHostProvider } from '@/lib/training-host';
import TimerTrainingContent from './TimerTrainingContent';
import TimerTrainingMenu from './TimerTrainingMenu';
// Own the common trainer styles at the workspace boundary so switching lazy
// select/run surfaces cannot render the trainer before its layout is available.
// Legacy /alg URLs redirect here before their standalone surfaces can render.
import '@/app/[lang]/alg/_trainer/trainer.css';
import '@/app/[lang]/alg/_trainer/memory.css';
import '@/app/[lang]/alg/alg.css';

function TrainingResources({ mapHref }: { mapHref: (path: string) => string }) {
  const groups = useMemo(timerTrainingResources, []);
  return <div className="timer-training-resources">
    <h1>{tr(TIMER_MORE_ACTION_COPY['more.resources'])}</h1>
    {groups.map(group => <section key={group.id}>
      <h2>{tr(group.title)}</h2>
      <nav aria-label={tr(group.title)}>
        {group.items.map(item => <AppLink key={item.path} href={mapHref(item.path)} prefetch={false}>
          {tr(item.title)}
        </AppLink>)}
      </nav>
    </section>)}
    <section>
      <h2>{tr(TIMER_TRAINING_HELP.title)}</h2>
      {TIMER_TRAINING_HELP.paragraphs.map((paragraph, index) => <p key={index}>{tr(paragraph)}</p>)}
    </section>
  </div>;
}

/** The timer owns navigation; each training surface retains its existing engine. */
export default function TimerTrainingWorkspace() {
  const [training] = useQueryState('training');
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const homework = parseTrainingAssignmentDestination(search);
  const target = useMemo(() => training && training !== 'home' ? resolveTrainingTarget(training) : null, [training]);
  // The hosted route changes in the query string without remounting /timer.
  const title = target ? PAGE_META[target.path.slice(1)]?.title ?? target.title : { zh: '训练', en: 'Training' };
  useDocumentTitle(title.zh, title.en);
  const [quickSlot, setQuickSlot] = useState<HTMLDivElement | null>(null);
  const [settingsPortal, setSettingsPortal] = useState<HTMLDivElement | null>(null);
  const [contextPortal, setContextPortal] = useState<HTMLDivElement | null>(null);
  const [solutionPortal, setSolutionPortal] = useState<HTMLSpanElement | null>(null);
  const [devicePortal, setDevicePortal] = useState<HTMLDivElement | null>(null);
  const mapHref = useCallback((href: string) => timerTrainingHref(href, {
    timerPathname: pathname,
    currentSearch: search,
    currentTrainingPath: target?.path,
    acceptsPath: path => !!resolveTrainingTarget(path),
  }), [pathname, search, target?.path]);

  const [toolbarMenu, setToolbarMenu] = useState<TimerOverlayId | null>(null);
  const menuGeneration = useRef(0);
  const changeToolbarMenu = useCallback((open: boolean, { id }: TimerOverlayOpenChangeDetails) => {
    if (open) {
      menuGeneration.current++;
      setToolbarMenu(id);
      return;
    }
    // Outside presses close the picker during document capture. Keep the stage
    // locked for the rest of that press, including its native gesture handlers.
    const generation = menuGeneration.current;
    setTimeout(() => {
      if (menuGeneration.current === generation) setToolbarMenu(current => current === id ? null : current);
    }, 0);
  }, []);
  const inputBlocked = toolbarMenu !== null;
  const host = useMemo(() => target ? {
    inputBlocked,
    path: target.path,
    params: target.params,
    mapHref,
    settingsPortal,
    contextPortal,
    solutionPortal,
    devicePortal,
  } : null, [inputBlocked, target, mapHref, settingsPortal, contextPortal, solutionPortal, devicePortal]);

  const content = target && (
    <div className="timer-training-workspace__content" key={target.path}>
      <TimerTrainingContent target={target} />
    </div>
  );
  return (
    <main className="timer-training-workspace" data-timer-training>
      <TrainerToolbar home={<PageBackLink fallback="/" className="tb-btn shell-topbar-home" data-no-timer />}
        run={target?.kind === 'alg-run' ? {
          more: {
            open: toolbarMenu === TIMER_OVERLAY_IDS.practiceMore,
            onOpenChange: open => changeToolbarMenu(open, { id: TIMER_OVERLAY_IDS.practiceMore, reason: 'trigger' }),
          },
          solutionRef: setSolutionPortal, deviceRef: setDevicePortal,
          contextRef: setContextPortal, settingsRef: setSettingsPortal,
        } : undefined}>
        <TimerTrainingMenu quickSlot={quickSlot} onOpenChange={changeToolbarMenu} />
      </TrainerToolbar>
      {homework?.assignmentId && target?.kind.startsWith('alg-') && <div className="timer-training-homework" data-no-timer>
        <span>{target.kind === 'alg-run'
          ? tr({ zh: '计时完成后，成绩会自动交给老师。', en: 'Timed results go to your teacher automatically.' })
          : tr({ zh: '选好公式，进入训练并完成一次计时。', en: 'Choose an algorithm and time a solve in practice.' })}</span>
        <AppLink className="btn-secondary" href={`/training/${encodeURIComponent(homework.organizationSlug)}?assignment=${encodeURIComponent(homework.assignmentId)}`} prefetch={false}>
          {tr({ zh: '作业进度', en: 'Homework progress' })}
        </AppLink>
      </div>}
      {host && target ? (
        <TrainingHostProvider value={host}>
          {target.kind === 'alg-run'
            ? <TrainerSettingsScope key={target.params.puzzle}>{content}</TrainerSettingsScope>
            : content}
        </TrainingHostProvider>
      ) : training === 'home' ? <TrainingResources mapHref={mapHref} /> : (
        <div className="timer-training-workspace__intro">
          <h1>{tr(title)}</h1>
          <p>{tr({ zh: '未找到这项训练，请重新选择。', en: 'Training not found. Please choose another.' })}</p>
          {TIMER_TRAINING_HELP.paragraphs.map((paragraph, index) => <p key={index}>{tr(paragraph)}</p>)}
        </div>
      )}
      <div className="timer-training-quick" ref={setQuickSlot} data-no-timer />
    </main>
  );
}
