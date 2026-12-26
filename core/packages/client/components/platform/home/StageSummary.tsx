import { useLayoutEffect, useRef, useState } from 'react';
import { Check, SlidersHorizontal, Timer, Trophy } from '@app-foundation/icons/lucide';
import { stageProgress, type AssessmentStage, assessmentLimits } from '@cuberoot/shared/timer/stage-assessment';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import SettingsDialog from '@/components/SettingsDialog';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import { learningStage, learningStages } from '@/lib/platform-learning-path';
import {
  asAssessmentStage, assessmentScore, practiceMilestone, practiceMilestoneName, practiceMilestones,
  type AssessmentEvent, type PracticeStage,
} from '@/lib/platform-stage-assessment';
import { EstimateOptions, EstimateSummary, PracticeSuggestion, TestOptions } from './StageOptions';
import type { useStageEstimate } from './useStageEstimate';
import type { useHomeStage } from './useHomeStage';

const threeSteps = learningStages.map(({ id, name }, index) => ({
  id, name, seconds: index ? assessmentLimits[index] / 1000 : 0,
}));
const timeSteps = practiceMilestones.map(seconds => ({
  id: String(seconds), name: practiceMilestoneName(seconds), seconds,
}));
type Step = typeof timeSteps[number];
export const formatAo5 = (ms: number | null) => ms === null ? 'DNF' : (ms / 1000).toFixed(2);

export function useStageGap(stage: AssessmentStage, ms: number | null) {
  const t = useT();
  const gap = stageProgress(stage, ms);
  if (!gap) return t('已到最高阶段，保持稳定', 'Top stage reached. Keep it consistent.');
  const next = learningStage(gap.next).name;
  const seconds = formatAo5(gap.limit);
  if (gap.gap === null) return t(`下一阶段「${next.zh}」≤${seconds}`, `Next: ${next.en} ≤${seconds}`);
  const difference = formatAo5(gap.gap);
  return t(`距「${next.zh}」还差 ${difference} 秒`, `${difference}s to ${next.en}`);
}

type StageSelection = { steps: Step[]; saving: boolean; onSelect(id: string): void };

function StageLadder({ stage, steps, progress = 0, preview, onSelect, saving, animate }: StageSelection & {
  stage?: string; preview?: AssessmentStage; progress?: number; animate: boolean;
}) {
  const t = useT();
  // Keep six nearby milestones in view. The dialog contains the full range.
  const index = steps.findIndex(item => item.id === stage);
  const start = Math.max(0, Math.min(index - 2, steps.length - 6));
  const current = index - start;
  return <ol className="study-ladder" aria-label={t('选择学习阶段', 'Choose learning stage')} data-promoted={animate || undefined}>
    {steps.slice(start, start + 6).map((item, index) => <li key={item.id} data-reached={index <= current || undefined}>
      {index > 0 && <span className="study-ladder-line" aria-hidden><span style={{ width: `${index <= current ? 100 : index === current + 1 ? 100 * progress : 0}%` }} /></span>}
      <button type="button" className="study-ladder-step" aria-label={t(item.name.zh, item.name.en)}
        aria-current={index === current ? 'step' : undefined} aria-pressed={item.id === preview || undefined}
        disabled={saving || (index === current && !preview)} onClick={() => onSelect(item.id)}>
        <span className="study-ladder-dot" aria-hidden>{index === current && <Check size={12} strokeWidth={3} />}</span>
        <span>{!item.seconds ? t('入门', item.name.en) : item.seconds >= 120 && item.seconds % 60 === 0
          ? t(`${item.seconds / 60}分`, `${item.seconds / 60}m`) : item.seconds + 's'}</span>
      </button>
    </li>)}
  </ol>;
}

export function StageSummary({ eventId, test, result, local, onPracticeSelect, loading, promoted, preview, onSelect, assessmentHref, estimates, draft, onDraft }: {
  eventId: string; test?: AssessmentEvent;
  local?: PracticeStage; onPracticeSelect(seconds: number): boolean;
  result?: ReturnType<typeof useHomeStage>; loading: boolean; promoted?: AssessmentStage; preview?: AssessmentStage;
  onSelect(stage: AssessmentStage): Promise<boolean>; assessmentHref: string; estimates: ReturnType<typeof useStageEstimate>; draft?: string; onDraft(id?: string): void;
}) {
  const t = useT();
  const event = eventDisplayName(eventId, useLang() === 'zh');
  const count = test?.count ?? 0;
  const [dialog, setDialog] = useState<'level' | 'test'>();
  const [failed, setFailed] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const previewTop = useRef<number | null>(null);
  function changePreview(id?: string) {
    if (id === draft) return;
    previewTop.current = panel.current?.getBoundingClientRect().top ?? null;
    onDraft(id);
  }
  useLayoutEffect(() => {
    // The new recommendations above the controls can contain a different number of rows.
    // Compensate only for movement the browser didn't already anchor during this choice.
    const top = previewTop.current;
    previewTop.current = null;
    if (top === null || !panel.current) return;
    const bounds = panel.current.getBoundingClientRect();
    const delta = bounds.top - top;
    if (top >= 0 && top < window.innerHeight && delta !== 0
        && (window.scrollY > 0 || bounds.bottom > window.innerHeight)) {
      window.scrollBy({ top: delta, behavior: 'instant' });
    }
    if (!draft && document.activeElement === document.body) opener.current?.focus({ preventScroll: true });
  }, [draft]);
  const measured = result?.assessment ?? local?.measurement;
  const score = result?.assessment?.ao5Ms ?? (local?.measurement ? assessmentScore(local.measurement.solves, count) : null);
  const source = result?.source ?? (local?.manual != null ? 'manual' : measured ? 'assessed' : 'untested');
  const manual = source === 'manual' || source === 'legacy';
  const saving = !!result?.saving;
  const steps = result ? threeSteps : timeSteps;
  const stage = result?.stage ?? String(local?.manual ?? practiceMilestone(score));
  const proposed = steps.find(item => item.id === draft);
  const saveFailed = !!proposed && failed && !saving;
  const picker: StageSelection = {
    steps, saving: saving || !!preview,
    onSelect: id => { setFailed(false); changePreview(id); },
  };
  async function confirmStage() {
    if (!proposed || saving) return;
    const next = asAssessmentStage(proposed.id);
    const saved = result ? !!next && await onSelect(next) : !!test && onPracticeSelect(proposed.seconds);
    setFailed(!saved);
    if (saved) {
      estimates.change(undefined);
      changePreview();
    }
  }
  const selected = learningStage(result?.stage ?? 'first-solve');
  const gap = useStageGap(selected.id, score);
  const index = steps.findIndex(item => item.id === stage);
  const next = steps[index + 1];
  const seconds = steps[index].seconds;
  const progress = manual ? 0 : result ? stageProgress(result.stage, score)?.progress
    : next && seconds && score != null ? (seconds - score / 1000) / (seconds - next.seconds) : 0;
  const target = next && !manual && score != null
    ? t(`距 ${next.seconds} 秒还差 ${formatAo5(score - next.seconds * 1000)} 秒`, `${formatAo5(score - next.seconds * 1000)}s to ${next.seconds}s`)
    : next ? t(`下一目标 ${next.seconds} 秒`, `Next goal: ${next.seconds}s`) : t('已到最高阶段，保持稳定', 'Top stage reached. Keep it consistent.');
  const measuredDate = measured ? toLocalIsoDate(new Date(measured.measuredAt)) : '';
  const needsLoad = loading || Boolean(test && !result && !local);
  const intro = source === 'untested' || !!estimates.estimate;
  const levelName = proposed?.name ?? (!intro ? steps[index].name : undefined);
  const levelLabel = t('设置水平', 'Set level');
  const testLabel = t(`${event}测评`, `${event} assessment`);
  const details = (close?: () => void) => !intro && (
    <div className="study-stage-details">
      <div className="study-stage-metrics">
        {measured && <div className="study-stage-score">
          <strong>{formatAo5(score)}{score !== null && <span>{t('秒', 's')}</span>}</strong>
          <small className="platform-inline-facts"><span>{count === 3 ? 'Bo3' : 'Ao5'}</span><time dateTime={measured.measuredAt}>{measuredDate}</time></small>
        </div>}
        <div className="study-stage-selection">
          <strong className="study-stage-choice">{t(steps[index].name.zh, steps[index].name.en)}</strong>
          <small role="status">{saving ? t('正在保存…', 'Saving…') : manual ? t('手动选择', 'Selected manually')
            : measured ? t('测试定档', 'Based on test') : t('根据最近计时估算', 'Based on recent solves')}</small>
        </div>
      </div>
      <div className="study-stage-path">
        <StageLadder stage={stage} progress={progress} preview={preview} {...picker} onSelect={id => { picker.onSelect(id); close?.(); }} animate={promoted === stage} />
        <p>{!result ? target : manual || !measured ? t(selected.description.zh, selected.description.en) : <>
          {stage === 'sub10' && <Trophy size={15} aria-hidden />}{gap}
        </>}</p>
      </div>
      {promoted === stage && <p role="status">{t(`已达到「${selected.name.zh}」`, `You've reached ${selected.name.en}`)}</p>}
    </div>
  );
  if (needsLoad) return <div className="study-stage" aria-busy="true"><SkeletonBlock /></div>;
  if (!test) return null;
  if (preview) return <section className="study-preview-stage" aria-label={t('阶段预览', 'Stage preview')}>
    {details() || <StageLadder preview={preview} {...picker} animate={false} />}
  </section>;
  return <div className="study-stage" ref={panel}>
    <div className="study-stage-actions">
      <button type="button" className="study-stage-test" aria-haspopup="dialog"
        onClick={event => { opener.current = event.currentTarget; setDialog('test'); }}>
        <Timer size={17} aria-hidden />{t('水平测评', 'Assessment')}
      </button>
      <button type="button" className="study-stage-edit" aria-haspopup="dialog" disabled={saving}
        onClick={event => { opener.current = event.currentTarget; setDialog('level'); }}>
        <SlidersHorizontal size={16} aria-hidden />{levelLabel}
      </button>
    </div>
    {estimates.completed > 0 && <AppLink className="platform-home-secondary" href={assessmentHref} prefetch={false}>
      {t(`继续测评（${estimates.completed}/${count}）`, `Resume test (${estimates.completed}/${count})`)}
    </AppLink>}
    {dialog === 'test' && <SettingsDialog label={testLabel} heading panelClassName="study-level-dialog" onClose={() => setDialog(undefined)}>
      {close => <>
        {details(close)}
        {!draft && <EstimateSummary estimates={estimates} />}
        <div className="study-test-help">
          <TestOptions href={assessmentHref} count={count} completed={estimates.completed} />
          <p>{count === 5
            ? t('测 5 把去掉最快和最慢，取中间 3 把的平均用时（Ao5）。每把 1 分钟，至少要 5 分钟，另需打乱时间。可以暂停续测。',
              'The average of five (Ao5) excludes the fastest and slowest solves. At a minute per solve, allow at least 5 minutes plus scrambling. Pause and resume anytime.')
            : t('测 3 把取最快的有效成绩。每把 1 分钟，至少要 3 分钟，另需打乱时间。可以暂停续测。',
              'The fastest valid solve out of three counts. Allow three minutes at a minute per solve, plus scrambling. Pause and resume anytime.')}</p>
          <p>{t('快测 1 把只作粗估，不计入完整测评。', 'A single solve gives a rough estimate and does not count toward a full test.')}</p>
          <p>{t('测评只用于推荐课程，不计入课时作业。手动调整阶段后，实测成绩保留。',
            'Tests inform course recommendations and do not count toward homework. Changing your stage keeps your measured result.')}</p>
        </div>
        {!saving && !draft && <PracticeSuggestion estimates={estimates} test={test} currentTarget={seconds} />}
      </>}
    </SettingsDialog>}
    {dialog === 'level' && <SettingsDialog label={levelLabel} heading panelClassName="study-level-dialog" onClose={() => setDialog(undefined)}>
      {close => <>
        <EstimateOptions selected={!draft ? estimates.estimate : undefined} choose={value => {
          onDraft();
          estimates.change(value);
          close();
        }} />
        <div className="study-level-stages">
          <h3>{t('手动选择阶段', 'Choose a stage')}</h3>
          <p>{t('先预览推荐，保存后生效。实测成绩会保留。', 'Preview the courses before saving. Your measured time stays on record.')}</p>
          <div className="study-level-grid" data-compact={steps.length > 6 || undefined}>
            {steps.map(item => <button key={item.id} type="button" className="btn-secondary"
              aria-pressed={item.id === (draft ?? (intro ? undefined : stage))} disabled={picker.saving}
              onClick={() => { picker.onSelect(item.id); close(); }}>{t(item.name.zh, item.name.en)}</button>)}
          </div>
        </div>
      </>}
    </SettingsDialog>}
    <div className="study-stage-value">
      <small role={saveFailed ? 'alert' : 'status'} aria-atomic="true">
        {levelName ? t(levelName.zh, levelName.en) : estimates.estimate && t('暂定推荐', 'Estimated level')}
        {proposed && <span>{saveFailed ? t('未保存', 'Not saved') : t('预览', 'Preview')}</span>}
      </small>
      {proposed && <>
        <button className="study-stage-confirm" type="button" disabled={saving} onClick={confirmStage}
          aria-label={saveFailed ? t('重试保存阶段', 'Retry saving level') : t('保存阶段', 'Save level')}>
          <span>{saveFailed ? t('重试', 'Retry') : t('保存', 'Save')}</span>
        </button>
        <button className="study-stage-cancel" type="button" disabled={saving} onClick={() => changePreview()}>
          {t('取消', 'Cancel')}
        </button>
      </>}
    </div>
  </div>;
}
