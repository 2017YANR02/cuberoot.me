'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus } from '@app-foundation/icons/lucide';
import { PLATFORM_MAX_LESSON_TASKS, PLATFORM_TIMER_EVENTS, platformDrills } from '@cuberoot/shared/platform';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import WcaEventSelector from '@/components/WcaEventSelector';
import { useT } from '@/hooks/useT';
import { platformTaskGoal } from '@/lib/platform-timer-task';
import { lessonTimerTaskValue, type LessonTimerTaskDraft } from './PlatformFormValues';

const events = new Set<string>(PLATFORM_TIMER_EVENTS);
const defaultTask = { eventId: '333', targetCount: '5', maxSeconds: '20' };

export function PlatformLessonTimerTaskEditor({ tasks, disabled, onChange }: {
  tasks: LessonTimerTaskDraft[];
  disabled: boolean;
  onChange: (next: LessonTimerTaskDraft[]) => void;
}) {
  const t = useT();
  const isZh = t('zh', 'en') === 'zh';
  const [open, setOpen] = useState(() => Math.max(0, tasks.findIndex(task => !lessonTimerTaskValue(task))));
  const active = useRef<HTMLButtonElement>(null);
  const adding = useRef(false);
  const full = tasks.length >= PLATFORM_MAX_LESSON_TASKS;

  useEffect(() => {
    if (!adding.current) return;
    adding.current = false;
    active.current?.focus();
    active.current?.scrollIntoView?.({ block: 'nearest' });
  }, [tasks.length]);

  function add() {
    adding.current = true;
    setOpen(tasks.length);
    onChange([...tasks, { ...defaultTask, editorKey: crypto.randomUUID() }]);
  }

  function remove(index: number) {
    setOpen(open === index ? -1 : open > index ? open - 1 : open);
    onChange(tasks.filter((_, row) => row !== index));
  }

  return <fieldset className="platform-form-wide platform-lesson-task-editor" disabled={disabled}>
    <div className="platform-lesson-task-heading">
      <strong>{t('计时作业', 'Timed assignments')}</strong>
      <button type="button" className="platform-text-button platform-lesson-task-add" disabled={disabled || full} onClick={add}>
        <Plus size={16} aria-hidden />{t('添加作业', 'Add assignment')}
      </button>
    </div>
    {full && <small>{t(`每节课最多布置 ${PLATFORM_MAX_LESSON_TASKS} 项作业。`, `Up to ${PLATFORM_MAX_LESSON_TASKS} assignments per lesson.`)}</small>}
    {tasks.map((draft, index) => {
      const task = lessonTimerTaskValue(draft);
      const expanded = open === index;
      return <div key={draft.taskKey ?? draft.editorKey ?? index}>
        <div className="platform-lesson-task-heading">
          <MoreToggle ref={expanded ? active : undefined} expanded={expanded} onToggle={() => setOpen(expanded ? -1 : index)}>
            <span>{index + 1}. {task ? platformTaskGoal(task, isZh) :
              <span className="platform-form-error">{t('请检查作业设置', 'Check assignment settings')}</span>}</span>
          </MoreToggle>
          <button type="button" className="platform-text-button" aria-label={t(`移除作业 ${index + 1}`, `Remove assignment ${index + 1}`)}
            onClick={() => remove(index)}>{t('移除', 'Remove')}</button>
        </div>
        <MoreTogglePanel expanded={expanded}>
          <TaskFields value={draft} disabled={disabled}
            onChange={next => onChange(tasks.map((value, row) => row === index ? next : value))} />
        </MoreTogglePanel>
      </div>;
    })}
  </fieldset>;
}

function TaskFields({ value, disabled, onChange }: {
  value: LessonTimerTaskDraft;
  disabled: boolean;
  onChange: (next: LessonTimerTaskDraft) => void;
}) {
  const t = useT();
  const isZh = t('zh', 'en') === 'zh';
  const lastLimit = useRef(defaultTask.maxSeconds);
  const task = lessonTimerTaskValue(value);
  const drills = platformDrills(value.eventId);
  const drill = drills.find(item => item.id === (value.drill ?? 'full'));
  const drillName = drill ? t(drill.zh, drill.en) : t('选择练习', 'Choose a drill');
  const slow = drill?.id === 'slow';
  const limited = !slow && value.maxSeconds != null;
  const count = Number(value.targetCount);
  const invalidCount = !Number.isInteger(count) || count < 1 || count > 1000;
  const gap = Number(value.maxGapSeconds);
  const invalidGap = gap < 0.2 || gap > 5 || Math.round(gap * 100) / 100 !== gap;
  const tps = Number(value.maxTps);
  const invalidTps = tps < 1 || tps > 8 || !Number.isInteger(tps * 10);
  const incompatible = slow && !invalidGap && !invalidTps && Math.round(gap * 1000) * tps <= 1000;

  function validationError() {
    if (!events.has(value.eventId)) return t('请选择计时项目。', 'Choose an event.');
    if (!drill) return t('请选择该项目支持的练习。', 'Choose a drill available for this event.');
    if (invalidCount) return t('把数须为 1 到 1000 的整数。', 'Enter a whole number of solves from 1 to 1,000.');
    if (!slow) return t('单把限时须为 0.01 到 86400 秒，最多两位小数。', 'Enter 0.01 to 86,400 seconds with up to two decimal places.');
    if (invalidGap) return t('转动间隔须为 0.2 到 5 秒，最多两位小数。', 'Enter a gap from 0.2 to 5 seconds with up to two decimal places.');
    if (invalidTps) return t('平均转速上限须为 1 到 8 TPS，最多一位小数。', 'Enter 1 to 8 TPS with up to one decimal place.');
    const minGap = (Math.floor(100 / tps) + 1) / 100;
    return t(`转速上限为 ${tps} TPS 时，最长转动间隔至少要设为 ${minGap} 秒。`,
      `For a limit of ${tps} TPS, allow at least ${minGap} seconds between turns.`);
  }

  function changeDrill(eventId: string, id: string) {
    if (value.eventId === eventId && drill?.id === id) return;
    const base = { editorKey: value.editorKey, taskKey: value.taskKey, eventId, targetCount: value.targetCount };
    if (id === 'slow') {
      onChange({ ...base, drill: id, maxSeconds: null, maxGapSeconds: '1', maxTps: '2' });
    } else {
      onChange({ ...base, ...(id === 'full' ? {} : { drill: id }),
        maxSeconds: slow ? defaultTask.maxSeconds : value.maxSeconds });
    }
  }

  return <div className="platform-lesson-task-fields">
    <div className="platform-lesson-task-options">
      <div className="platform-lesson-task-event">
        <span>{t('计时项目', 'Event')}</span>
        <WcaEventSelector showTriggerLabel availableEvents={events} onlyAvailable isZh={isZh}
          selectedEvent={value.eventId} onSelect={eventId => {
            if (eventId !== value.eventId) changeDrill(eventId, 'full');
          }} />
      </div>
      {(drills.length > 1 || !drill) && <CompactSelect disabled={disabled} showArrow keyboardListNavigation
        ariaLabel={t('练习类型', 'Drill')} label={drillName} valueText={drillName} value={drill?.id}
        items={drills.map(item => ({ value: item.id, label: t(item.zh, item.en) }))}
        onChange={id => changeDrill(value.eventId, id)} />}
      {!slow && <LiquidGlassChips ariaLabel={t('达标条件', 'Completion rule')}
        items={[
          { value: 'count', label: t('只计把数', 'Count only'), disabled },
          { value: 'limit', label: t('单把限时', 'Time limit'), disabled },
        ] as const}
        value={limited ? 'limit' : 'count'}
        onChange={mode => {
          if (value.maxSeconds !== null) lastLimit.current = value.maxSeconds;
          onChange({ ...value, maxSeconds: mode === 'limit' ? lastLimit.current : null });
        }} />}
    </div>
    {drill && drill.id !== 'full' && <small>{t(drill.hintZh, drill.hintEn)}</small>}
    <div className="platform-lesson-task-settings">
      <label>{t('目标把数', 'Solves')}
        <input className="platform-field-control" type="number" inputMode="numeric" min={1} max={1000} step={1}
          required value={value.targetCount} aria-invalid={invalidCount}
          onChange={event => onChange({ ...value, targetCount: event.currentTarget.value })} />
      </label>
      {limited && <label>{t('每把不超过（秒）', 'Limit per solve (s)')}
        <input className="platform-field-control" type="number" inputMode="decimal" min={0.01} max={86400} step={0.01}
          required value={value.maxSeconds ?? ''} aria-invalid={!!drill && !invalidCount && !task}
          onChange={event => onChange({ ...value, maxSeconds: event.currentTarget.value })} />
      </label>}
      {slow && <>
        <label>{t('最长转动间隔（秒）', 'Max gap between turns (s)')}
          <input className="platform-field-control" type="number" inputMode="decimal" min={0.2} max={5} step={0.01}
            required value={value.maxGapSeconds ?? ''} aria-invalid={invalidGap || incompatible}
            onChange={event => onChange({ ...value, maxGapSeconds: event.currentTarget.value })} />
        </label>
        <label>{t('平均转速上限（TPS）', 'Max average TPS')}
          <input className="platform-field-control" type="number" inputMode="decimal" min={1} max={8} step={0.1}
            required value={value.maxTps ?? ''} aria-invalid={invalidTps || incompatible}
            onChange={event => onChange({ ...value, maxTps: event.currentTarget.value })} />
        </label>
      </>}
    </div>
    {!task ? <p className="platform-form-error" role="alert">{validationError()}</p>
      : limited && <small>{t('超时不计，已达标的把数保留。', 'Slower solves do not count. Previous qualifying solves still count.')}</small>}
  </div>;
}
