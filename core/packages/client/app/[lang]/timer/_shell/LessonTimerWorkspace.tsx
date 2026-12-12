'use client';

import { useMemo, type ComponentProps, type ReactNode } from 'react';
import { ArrowLeft } from '@app-foundation/icons/lucide';
import { platformDrills, type PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { TIMER_EVENT_PICKER_GROUPS, formatMs, type EventId } from '@cuberoot/shared/timer';
import {
  TimerCubePreview, timerCubePreviewAspect, TimerPracticeContentPicker, TimerPuzzlePicker,
  TimerScramblePreviewSettings, TimerSettingsPanel, TimerTypographySettings, TimerWorkspace,
} from '@cuberoot/timer-ui';
import { TimerSoloControls, TimerSoloPage } from '@cuberoot/timer-ui/TimerSoloPage';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { platformTaskGoal } from '@/lib/platform-timer-task';
import TimerReadout from '../_components/TimerReadout';
import { updateSettings, useSettings } from '../_lib/settings';
import type { LessonContinuityLive } from './LessonContinuity';
import type { useGuidedTimer } from './GuidedTimer';
import '@/components/wca-source.css';

type Guided = ReturnType<typeof useGuidedTimer>;
interface WorkspaceProps {
  task: PlatformTimerAssignment;
  event: EventId;
  input: Guided['input'];
  surfaceRef: ComponentProps<typeof TimerSoloPage>['timing']['surfaceRef'];
  phase: Guided['timer']['phase'];
  digits: string;
  enabled: boolean;
  scramble?: string;
  scrambleSlot?: ReactNode;
  live?: LessonContinuityLive;
  feedback?: ReactNode;
  actions?: ReactNode;
  saving: boolean;
  onExit(): void;
  settingsOpen: boolean;
  onSettings(open: boolean): void;
}

/** Share the Solo canvas and appearance store. The lesson owns only its assigned
 * event, the active attempt and its completion rules, never a practice session. */
export function LessonTimerWorkspace({ task, event, input, surfaceRef, phase, digits, enabled, scramble, scrambleSlot,
  live, feedback, actions, saving, onExit, settingsOpen, onSettings }: WorkspaceProps) {
  const t = useT();
  const language = useLang();
  const settings = useSettings();
  const rule = task.timerTask;
  const slow = rule.drill === 'slow';
  const drill = platformDrills(rule.eventId).find(d => d.id === (rule.drill ?? 'full'))!;
  const groups = useMemo(() => TIMER_EVENT_PICKER_GROUPS.map(group => ({
    id: group.id, label: t(group.nameZh, group.nameEn),
    items: group.items.map(item => ({ id: item.id, label: t(item.nameZh, item.nameEn),
      iconClass: item.iconClass, textLabel: item.textLabel })),
  })), [t]);
  const reading = live ? formatMs(live.elapsedMs, 3) : digits;
  const currentPhase = live?.run.startedAt != null && live.run.status === 'active' ? 'running' : phase;
  const running = currentPhase === 'running';
  const previewHidden = settings.soloLayout.hideCubePreview;
  const preview = live?.cornerSlot ?? (scramble && settings.showCubePreview && !previewHidden
    ? <TimerCubePreview event={event} scramble={scramble} fill visualization={settings.prefer3D ? '3D' : '2D'} />
    : undefined);
  const goal = platformTaskGoal(rule, language === 'zh', !!live?.inputSelector);
  const title = t(task.titleZh || task.titleEn, task.titleEn || task.titleZh);
  const resizeLabel = t('拖动调整侧栏宽度', 'Drag to resize panel');
  const { onLostPointerCapture, ...pointer } = input;
  const blocked = saving || running || currentPhase === 'inspecting' || currentPhase === 'holding' || currentPhase === 'ready';
  const noChange = () => {};
  return <TimerWorkspace className={`timer-shell lesson-timer${running && !slow ? ' is-solving' : ''}`}
    soloLayout={settings.soloLayout} resizeLabel={resizeLabel} onLostPointerCapture={onLostPointerCapture}
    data-solving={running && !slow ? 'true' : undefined} data-continuity={slow || undefined}>
    <TimerSoloPage title={title} resizeLabel={resizeLabel}
      topbar={{
        brand: <button type="button" className="tb-btn shell-topbar-home" data-no-timer disabled={saving}
          aria-label={t('退出作业', 'Exit task')} onClick={onExit}><ArrowLeft size={20} aria-hidden /></button>,
        controls: <TimerSoloControls
          project={<TimerPuzzlePicker readOnly selectedEvent={event} puzzleLabel={t('项目', 'Puzzle')}
            groups={groups} onSelect={noChange} />}
          content={!live?.inputSelector && <TimerPracticeContentPicker readOnly language={language} entries={[{ id: drill.id, title: drill }]}
            selectedId={drill.id} label={t(drill.zh, drill.en)} onSelect={noChange} />}
          method={live?.inputSelector}
          settings={{ label: t('设置', 'Settings'), disabled: blocked, onOpen: () => onSettings(true) }} />,
      }}
      stage={{
        className: 'shell-main',
        source: <div className="lesson-timer-goal">
          <strong>{goal}</strong>
          {!feedback && drill.id !== 'full' && !slow && <span>{t(drill.hintZh, drill.hintEn)}</span>}
        </div>,
        statistics: <div className="lesson-timer-progress" role="status">
          <strong>{t(`已达标 ${task.qualifiedCount} / ${rule.targetCount} 把`, `${task.qualifiedCount} of ${rule.targetCount} qualified`)}</strong>
          <progress value={task.qualifiedCount} max={rule.targetCount} aria-label={t('作业进度', 'Task progress')} />
          <span>{t(`共计时 ${task.attemptCount} 把`, `Attempts · ${task.attemptCount}`)}</span>
        </div>,
        devices: <span className="lesson-timer-title" title={title}>{title}</span>,
      }}
      timing={{
        ...pointer, surfaceRef, phase: currentPhase, interactive: enabled,
        ariaLabel: t('计时区', 'Timer'), fontScale: settings.timerFontScale,
        colorClass: `${currentPhase === 'inspecting' ? 'inspection' : currentPhase} tf-${settings.timerFont}`,
        digits: <TimerReadout text={reading} />, scrambleSlot: live?.scrambleSlot ?? scrambleSlot,
        cornerSlot: preview, cornerAspect: preview ? timerCubePreviewAspect(event, scramble) : undefined,
        children: feedback ?? (enabled && phase === 'idle' &&
          <small className="lesson-timer-help">{t('长按计时区或空格键，松开后开始', 'Hold the timer or Space, then release to start')}</small>),
      }}
      afterTiming={live?.controls ?? actions} />
    {settingsOpen && <TimerSettingsPanel categories={['appearance']} language={language} activeCategory="appearance"
      onCategoryChange={noChange} onClose={() => onSettings(false)}>
      <section className="settings-section">
        <TimerTypographySettings language={language} value={settings} onChange={updateSettings} />
        <TimerScramblePreviewSettings localize={copy => copy[language]}
          value={{ ...settings, showCubePreview: slow || (settings.showCubePreview && !previewHidden) }}
          onChange={patch => updateSettings(patch.showCubePreview && previewHidden
            ? { ...patch, soloLayout: { ...settings.soloLayout, hideCubePreview: false } } : patch)}
          renderBooleanControl={({ settingId, ...props }) => <BoolToggle key={settingId} {...props}
            disabled={props.disabled || (slow && settingId === 'settings.appearance.scramble-image')} />} />
      </section>
    </TimerSettingsPanel>}
  </TimerWorkspace>;
}
