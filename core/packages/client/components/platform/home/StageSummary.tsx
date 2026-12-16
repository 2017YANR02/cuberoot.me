import { useState } from 'react';
import { ArrowRight, Check, RotateCcw, Trophy } from '@app-foundation/icons/lucide';
import { stageProgress, type AssessmentStage, assessmentLimits } from '@cuberoot/shared/timer/stage-assessment';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { VisualCube } from '@/components/VisualCube';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import { learningStage, learningStages } from '@/lib/platform-learning-path';
import {
  asAssessmentStage, assessmentScore, practiceMilestone, practiceMilestoneName, practiceMilestones,
  type AssessmentEvent, type PracticeStage,
} from '@/lib/platform-stage-assessment';
import type { useHomeStage } from './useHomeStage';

const tutorials = new Map([
  ['222', '/tutorial/2x2-lbl'], ['333', '/tutorial/lbl'], ['444', '/tutorial/4x4-beginner'],
  ['fto', '/tutorial/fto-beginner'], ['ivy', '/tutorial?puzzle=ivy'],
]);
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
  // Keep six nearby milestones in view. The menu contains the full range.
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
        <span>{!item.seconds ? t('入门', 'First') : item.seconds >= 120 && item.seconds % 60 === 0
          ? t(`${item.seconds / 60}分`, `${item.seconds / 60}m`) : item.seconds + 's'}</span>
      </button>
    </li>)}
  </ol>;
}

function StagePicker({ stage, steps, saving, onSelect }: StageSelection & { stage?: string }) {
  const t = useT();
  const label = t('手动选择阶段', 'Choose stage');
  const name = steps.find(item => item.id === stage)?.name;
  const value = name && t(name.zh, name.en);
  return <CompactSelect<string> label={value || label} ariaLabel={label} valueText={value}
    value={stage} onChange={onSelect} disabled={saving} unstyledTrigger showArrow keyboardListNavigation
    triggerClassName={stage ? 'study-stage-choice' : 'study-stage-choose'} align={stage ? 'end' : 'start'}
    items={steps.map(item => ({ value: item.id, label: t(item.name.zh, item.name.en) }))} />;
}

export function StageSummary({ eventId, test, result, local, onPracticeSelect, loading, promoted, preview, onSelect, assessmentHref, onBeginner, onboarding, canSolve }: {
  eventId: string; test?: AssessmentEvent;
  local?: PracticeStage; onPracticeSelect(seconds: number): boolean;
  result?: ReturnType<typeof useHomeStage>; loading: boolean; promoted?: AssessmentStage; preview?: AssessmentStage;
  onSelect(stage: AssessmentStage): void; assessmentHref: string; onBeginner(): void; onboarding: boolean; canSolve?: boolean;
}) {
  const t = useT();
  const event = eventDisplayName(eventId, useLang() === 'zh');
  const count = test?.count ?? 0;
  const tutorial = !canSolve && tutorials.get(eventId);
  const [failed, setFailed] = useState(false);
  const measured = result?.assessment ?? local?.measurement;
  const score = result?.assessment?.ao5Ms ?? (local?.measurement ? assessmentScore(local.measurement.solves, count) : null);
  const source = result?.source ?? (local?.manual != null ? 'manual' : measured ? 'assessed' : 'untested');
  const manual = source === 'manual' || source === 'legacy';
  const saving = !!result?.saving;
  const steps = result ? threeSteps : timeSteps;
  const stage = result?.stage ?? String(local?.manual ?? practiceMilestone(score));
  function selectStage(id: string) {
    if (result) {
      const next = asAssessmentStage(id);
      if (next) onSelect(next);
    } else if (test) {
      setFailed(!onPracticeSelect(Number(id)));
    }
  }
  const picker: StageSelection = { steps, saving, onSelect: selectStage };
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
  const cubeSize = /^([2-7])\1\1$/.test(eventId) ? Number(eventId[0]) : undefined;
  const needsLoad = loading || Boolean(test && !result && !local);
  const intro = source === 'untested';
  return <section className="study-stage" aria-labelledby="study-stage-title" aria-busy={needsLoad || saving}>
    <div className={intro ? 'sr-only' : 'study-stage-header'}>
      <h2 id="study-stage-title">{t('我的阶段', 'My stage')}</h2>
      {!intro && <AppLink className="study-stage-retest" href={assessmentHref}>
        <RotateCcw size={15} aria-hidden />{measured ? t('重新测试', 'Retest') : t('测试成绩', 'Take the test')}
      </AppLink>}
    </div>
    {needsLoad ? <div className="study-stage-skeleton"><SkeletonBlock /><SkeletonBlock /><SkeletonBlock /></div>
      : intro ? <div className="study-intro">
        {onboarding && <div className="study-puzzle" aria-hidden>
          {cubeSize ? <VisualCube view="iso" size={204} puzzleSize={cubeSize} setup="R U R' U' F2 U" local alt="" />
            : <EventIcon event={eventId} />}
        </div>}
        <h3>{!test ? t(`学习${event}`, `Learn ${event}`) : t(`测 ${count} 把，找到你的起点`, `Do ${count} solves to find your starting point`)}</h3>
        <p>{!test ? t('此项目暂不支持计时测评，可以按技术选择课程。', 'Timed tests are unavailable for this puzzle. Choose skills to find relevant courses.')
          : count === 5
            ? t('去掉最快和最慢一把，取中间 3 把平均（Ao5）。', 'Drop the fastest and slowest solves and average the other three (Ao5).')
            : t('完成 3 把，取最快的有效成绩（Bo3）。', 'The fastest valid solve counts (best of 3).')}</p>
        <div className="study-intro-actions">
          {test && <AppLink className={onboarding ? 'platform-button platform-button-primary' : 'platform-button'} href={assessmentHref}>{t('测试成绩', 'Take the test')}<ArrowRight aria-hidden /></AppLink>}
          {test && <StagePicker {...picker} />}
          {test && (tutorial
            ? <AppLink className="platform-home-secondary" href={tutorial} onClick={onBeginner}>{t('还不会复原？从入门开始', "Can't solve yet? Start here")}</AppLink>
            : <AppLink className="platform-home-secondary" href="/platform/courses">{t('浏览全部课程', 'Browse all courses')}</AppLink>)}
          {!test && <AppLink className="platform-button platform-button-primary" href="/platform/skills">
            {t('设置我的技术', 'Set up my skills')}<ArrowRight aria-hidden />
          </AppLink>}
        </div>
        {preview && <StageLadder preview={preview} {...picker} animate={false} />}
      </div> : <div className="study-stage-details">
        <div className="study-stage-metrics">
          {measured && <div className="study-stage-score">
            <strong>{formatAo5(score)}{score !== null && <span>{t('秒', 's')}</span>}</strong>
            <small className="platform-inline-facts"><span>{count === 3 ? 'Bo3' : 'Ao5'}</span><time dateTime={measured.measuredAt}>{measuredDate}</time></small>
          </div>}
          <div className="study-stage-selection">
            <StagePicker stage={stage} {...picker} />
            <small role="status">{saving ? t('正在保存…', 'Saving…') : manual ? t('手动选择', 'Selected manually')
              : measured ? t('测试定档', 'Based on test') : t('根据最近计时估算', 'Based on recent solves')}</small>
          </div>
        </div>
        <div className="study-stage-path">
          <StageLadder stage={stage} progress={progress} preview={preview} {...picker} animate={promoted === stage} />
          <p>{!result ? target : manual || !measured ? t(selected.description.zh, selected.description.en) : <>
            {stage === 'sub10' && <Trophy size={15} aria-hidden />}{gap}
          </>}</p>
        </div>
        {promoted === stage && <p role="status">{t(`已达到「${selected.name.zh}」`, `You've reached ${selected.name.en}`)}</p>}
      </div>}
    {(failed || result?.saveFailed) && <p className="study-stage-error" role="alert">
      {t('未能保存，原阶段已保留。请重新选择。', 'Could not save your selection. Your stage is unchanged. Please try again.')}
    </p>}
  </section>;
}
