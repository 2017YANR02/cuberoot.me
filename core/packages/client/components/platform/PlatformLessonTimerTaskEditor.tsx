'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus } from '@app-foundation/icons/lucide';
import { PLATFORM_MAX_LESSON_TASKS, PLATFORM_TIMER_EVENTS, platformDrills, platformTraceSupported } from '@cuberoot/shared/platform';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import BoolToggle from '@/components/BoolToggle';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import WcaEventSelector from '@/components/WcaEventSelector';
import { useT } from '@/hooks/useT';
import { PlatformTaskGoal } from './PlatformLessonTask';
import { lessonTaskRateEnabled, lessonTimerTaskValue, type LessonTimerTaskDraft } from './PlatformFormValues';

const allEvents = new Set<string>(PLATFORM_TIMER_EVENTS);
const menuAvoid = {
  scope: '.platform-lesson-task-fields',
  selector: 'label.platform-task-field, .pp-trigger, .compact-select-trigger, [role="switch"]',
};
const defaultTask = { eventId: '333', targetCount: '5', maxSeconds: '20' };

export function PlatformLessonTimerTaskEditor({ tasks, disabled, onChange }: {
  tasks: LessonTimerTaskDraft[];
  disabled: boolean;
  onChange: (next: LessonTimerTaskDraft[]) => void;
}) {
  const t = useT();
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
            <span className="platform-task-number">{t(`作业 ${index + 1}`, `Task ${index + 1}`)}</span>
            {task ? <PlatformTaskGoal task={task} /> :
              <span className="platform-form-error">{t('请检查作业设置', 'Check assignment settings')}</span>}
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

export function TaskFields({ value, disabled, onChange, events = allEvents, inputClassName = '', compact = false }: {
  compact?: boolean;
  inputClassName?: string;
  events?: Set<string>;
  value: LessonTimerTaskDraft;
  disabled: boolean;
  onChange: (next: LessonTimerTaskDraft) => void;
}) {
  const t = useT();
  const isZh = t('zh', 'en') === 'zh';
  const task = lessonTimerTaskValue(value);
  const drills = platformDrills(value.eventId);
  const steps = drills.filter(item => item.id !== 'full' && item.id !== 'slow');
  const drill = drills.find(item => item.id === (value.drill ?? 'full'));
  const byStep = !!drill && steps.includes(drill);
  const methods = [...new Set(steps.flatMap(item => item.method ? [item.method] : []))];
  const choices = steps.filter(item => item.method === drill?.method);
  const supportsTrace = platformTraceSupported(value.eventId, drill?.id);
  const limited = value.maxSeconds !== null;
  const rate = lessonTaskRateEnabled(value);
  const gap = value.maxGapSeconds !== undefined;
  const emptyRate = rate && !value.minTps && !value.maxTps;
  const scopeLabel = t('练习范围', 'Practice scope');
  const methodLabel = t('解法分类', 'Method');
  const stepLabel = t('练习步骤', 'Practice step');
  const count = Number(value.targetCount);
  const invalidCount = !Number.isInteger(count) || count < 1 || count > 1000;
  const invalidSeconds = (text: string, max: number) => {
    const seconds = Number(text);
    return seconds < 0.01 || seconds > max || Math.round(seconds * 100) / 100 !== seconds;
  };
  const invalidTime = value.maxSeconds !== null && invalidSeconds(value.maxSeconds, 86400);
  const invalidGap = value.maxGapSeconds !== undefined && invalidSeconds(value.maxGapSeconds, 60);
  const invalidTps = (text?: string) => !!text &&
    (Number(text) < 0.1 || Number(text) > 30 || !Number.isInteger(Number(text) * 10));
  // A temporarily empty input is invalid on its own. Do not treat it as a
  // numeric zero and mark the other end of the range or pause limit invalid.
  const validCeiling = !!value.maxTps && !invalidTps(value.maxTps);
  const maxTps = Number(value.maxTps);
  const reversed = validCeiling && !!value.minTps && !invalidTps(value.minTps) && Number(value.minTps) > maxTps;
  const incompatible = validCeiling && value.maxGapSeconds !== undefined && !invalidGap
    && Math.round(Number(value.maxGapSeconds) * 1000) * maxTps < 1000;
  function validationError() {
    if (!events.has(value.eventId)) return t('请选择计时项目。', 'Choose an event.');
    if (!drill) return t('请选择该项目支持的练习。', 'Choose a drill available for this event.');
    if (invalidCount) return t('把数须为 1 到 1000 的整数。', 'Enter a whole number of solves from 1 to 1,000.');
    if (invalidTime) return t('单把限时须为 0.01 到 86400 秒，最多两位小数。', 'Enter 0.01 to 86,400 seconds with up to two decimal places.');
    if (invalidGap) return t('转动间隔须为 0.01 到 60 秒，最多两位小数。', 'Enter a gap from 0.01 to 60 seconds with up to two decimal places.');
    if (emptyRate) return t('请填写平均转速下限或上限。', 'Enter a minimum or maximum average TPS.');
    if (invalidTps(value.minTps) || invalidTps(value.maxTps)) return t('平均转速须为 0.1 到 30 TPS，最多一位小数。', 'Enter 0.1 to 30 TPS with up to one decimal place.');
    if (reversed) return t('平均转速下限不能高于上限。', 'Minimum average TPS cannot exceed the maximum.');
    if (incompatible) {
      const minGap = Math.ceil(100 / maxTps) / 100;
      return t(`转速上限为 ${maxTps} TPS 时，最长转动间隔至少要设为 ${minGap} 秒。`,
        `For a limit of ${maxTps} TPS, allow at least ${minGap} seconds between turns.`);
    }
    return t('请检查作业设置。', 'Check the assignment settings.');
  }

  function changeDrill(eventId: string, id?: string) {
    const next = { ...value, eventId, drill: id };
    // Keep compatible goals as the instructor explores different methods.
    if (!platformTraceSupported(eventId, id)) {
      delete next.minTps;
      delete next.maxTps;
      delete next.maxGapSeconds;
    }
    onChange(next);
  }

  function numberField(field: 'targetCount' | 'maxSeconds' | 'minTps' | 'maxTps' | 'maxGapSeconds',
    label: string, invalid: boolean) {
    const count = field === 'targetCount';
    const tps = field === 'minTps' || field === 'maxTps';
    const increment = count ? 1 : tps ? 0.1 : 0.01;
    return <label className="platform-task-field">
      <span>{label}</span>
      <input className={`platform-field-control ${inputClassName}`.trim()} type="number" data-field={field}
        inputMode={count ? 'numeric' : 'decimal'} min={increment} step={increment}
        max={count ? 1000 : tps ? 30 : field === 'maxSeconds' ? 86400 : 60}
        required={count || (!compact && !tps)} value={value[field] ?? ''} aria-invalid={invalid}
        placeholder={compact && !count ? t('不限', 'Any') : undefined}
        onChange={event => {
          const text = event.currentTarget.value;
          if (compact && !count && !text) {
            const next = { ...value };
            if (field === 'maxSeconds') next.maxSeconds = null;
            else delete next[field];
            onChange(next);
          } else onChange({ ...value, [field]: text });
        }} />
    </label>;
  }

  return <div className="platform-lesson-task-fields">
    <section className="platform-task-basics">
      {!compact && <h3>{t('基础设置', 'Basics')}</h3>}
      <div className="platform-task-main">
        <div className="platform-task-field">
          <span>{t('计时项目', 'Event')}</span>
          <WcaEventSelector showTriggerLabel avoid={menuAvoid} availableEvents={events} onlyAvailable isZh={isZh}
            selectedEvent={value.eventId} onSelect={eventId => {
              if (eventId !== value.eventId) changeDrill(eventId);
            }} />
        </div>
        {steps.length > 0 && <div className="platform-task-field">
          <span>{scopeLabel}</span>
          <LiquidGlassChips ariaLabel={scopeLabel} value={byStep ? 'step' : 'full'}
            items={[
              { value: 'full', label: t('整把复原', 'Full solve'), disabled },
              { value: 'step', label: t('分步练习', 'Single step'), disabled },
            ] as const}
            onChange={scope => {
              if ((scope === 'step') !== byStep) changeDrill(value.eventId, scope === 'step' ? steps[0].id : undefined);
            }} />
        </div>}
        {numberField('targetCount', t('目标把数', 'Qualifying solves'), invalidCount)}
      </div>
      {byStep && <>
        <div className="platform-task-steps">
          {methods.length > 1 && <div className="platform-task-field">
            <span>{methodLabel}</span>
            <LiquidGlassChips ariaLabel={methodLabel} value={drill.method}
              items={methods.map(method => ({
                value: method, label: method === 'Roux' ? t('桥式', 'Roux') : method, disabled,
              }))}
              onChange={method => {
                if (method !== drill.method) changeDrill(value.eventId, steps.find(item => item.method === method)!.id);
              }} />
          </div>}
          <div className="platform-task-field">
            <span>{stepLabel}</span>
            <CompactSelect disabled={disabled} showArrow keyboardListNavigation avoid={menuAvoid}
              ariaLabel={stepLabel} label={t(drill.zh, drill.en)} valueText={t(drill.zh, drill.en)} value={drill.id}
              items={choices.map(item => ({ value: item.id, label: t(item.zh, item.en) }))}
              onChange={id => changeDrill(value.eventId, id)} />
          </div>
        </div>
        <small>{t(drill.hintZh, drill.hintEn)}</small>
      </>}
    </section>

    {compact ? <div className="practice-limits">
      {numberField('maxSeconds', t('每把限时（秒）', 'Max time (s)'), invalidTime)}
      {supportsTrace && <>
        {numberField('minTps', t('最低 TPS', 'Min TPS'), invalidTps(value.minTps) || reversed)}
        {numberField('maxTps', t('最高 TPS', 'Max TPS'), invalidTps(value.maxTps) || reversed || incompatible)}
        {numberField('maxGapSeconds', t('最长停顿（秒）', 'Max gap (s)'), invalidGap || incompatible)}
      </>}
      {!task && <p className="platform-form-error" role="alert">{validationError()}</p>}
    </div> : <section className="platform-task-conditions">
      <h3>{t('单把达标条件', 'Requirements per solve')}</h3>
      <BoolToggle disabled={disabled} label={t('限制单把用时', 'Limit solve time')} value={limited}
        onChange={on => onChange({ ...value, maxSeconds: on ? defaultTask.maxSeconds : null })} />
      {limited && numberField('maxSeconds', t('每把不超过（秒）', 'Maximum time (seconds)'), invalidTime)}
      {supportsTrace && <>
        <BoolToggle disabled={disabled} label={t('要求平均转速（TPS）', 'Set average TPS')} value={rate}
          onChange={on => onChange({ ...value, minTps: on ? '3' : undefined, maxTps: undefined })} />
        {rate && <div className="platform-task-tps">
          {numberField('minTps', t('最低达到（TPS，选填）', 'Minimum TPS (optional)'),
            emptyRate || invalidTps(value.minTps) || reversed)}
          {numberField('maxTps', t('最高不超过（TPS，选填，控速慢拧用）', 'Maximum TPS (optional, for slow turns)'),
            emptyRate || invalidTps(value.maxTps) || reversed || incompatible)}
        </div>}
        <BoolToggle disabled={disabled} label={t('限制单步最长停顿（连贯性）', 'Limit pauses between turns')} value={gap}
          onChange={on => onChange({ ...value, maxGapSeconds: on ? '1' : undefined })} />
        {gap && numberField('maxGapSeconds', t('最长转动间隔（秒）', 'Maximum pause (seconds)'), invalidGap || incompatible)}
      </>}
      {!task ? <p className="platform-form-error" role="alert">{validationError()}</p>
        : <small>{limited || rate || gap
          ? t('每把须同时满足已开启的条件。未达标不计入把数，已有进度保留。',
            'Each solve must meet all enabled requirements. Misses don’t count or reset progress.')
          : t('不限时间与转速，完成目标状态即计 1 把达标。',
            'No time or speed limits. Reaching the target counts as one qualifying solve.')}</small>}
    </section>}
  </div>;
}
