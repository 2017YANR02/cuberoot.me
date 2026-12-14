import { ArrowRight, Check, RotateCcw, Trophy } from '@app-foundation/icons/lucide';
import { stageProgress, type AssessmentStage, type StageAssessment } from '@cuberoot/shared/timer/stage-assessment';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import { learningStage, learningStages } from '@/lib/platform-learning-path';
import type { useHomeStage } from './useHomeStage';

const shortNames = ['60', '30', '20', '15', '10'];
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

type StageSelection = { saving: boolean; onSelect(stage: AssessmentStage): void };

function StageLadder({ stage, assessment, preview, onSelect, saving, animate }: StageSelection & {
  stage: AssessmentStage; preview?: AssessmentStage; assessment?: StageAssessment; animate: boolean;
}) {
  const t = useT();
  const current = learningStages.findIndex(item => item.id === stage);
  const progress = stageProgress(stage, assessment?.ao5Ms ?? null);
  return <ol className="study-ladder" aria-label={t('选择学习阶段', 'Choose learning stage')} data-promoted={animate || undefined}>
    {learningStages.map((item, index) => <li key={item.id} data-reached={index <= current || undefined}>
      {index > 0 && <span className="study-ladder-line" aria-hidden><span style={{ width: `${index <= current ? 100 : index === current + 1 ? 100 * (progress?.progress ?? 0) : 0}%` }} /></span>}
      <button type="button" className="study-ladder-step" aria-label={t(item.name.zh, item.name.en)}
        aria-current={index === current ? 'step' : undefined} aria-pressed={item.id === preview || undefined}
        disabled={saving || (index === current && !preview)} onClick={() => onSelect(item.id)}>
        <span className="study-ladder-dot" aria-hidden>{index === current && <Check size={12} strokeWidth={3} />}</span>
        <span>{index === 0 ? t('入门', 'First') : shortNames[index - 1] + 's'}</span>
      </button>
    </li>)}
  </ol>;
}

function StagePicker({ stage, saving, onSelect }: StageSelection & { stage?: AssessmentStage }) {
  const t = useT();
  const label = t('手动选择阶段', 'Choose stage');
  const name = stage && learningStage(stage).name;
  const value = name && t(name.zh, name.en);
  return <CompactSelect<AssessmentStage> label={value || label} ariaLabel={label} valueText={value}
    value={stage} onChange={onSelect} disabled={saving} unstyledTrigger showArrow keyboardListNavigation
    triggerClassName={stage ? 'study-stage-choice' : 'study-stage-choose'} align={stage ? 'end' : 'start'}
    items={learningStages.map(item => ({ value: item.id, label: t(item.name.zh, item.name.en) }))} />;
}

export function StageSummary({ eventId, count, coursesHref, result, loading, promoted, preview, onSelect, assessmentHref, onBeginner, onboarding }: {
  eventId: string; count: number; coursesHref: string;
  result?: ReturnType<typeof useHomeStage>; loading: boolean; promoted?: AssessmentStage; preview?: AssessmentStage;
  onSelect(stage: AssessmentStage): void; assessmentHref: string; onBeginner(): void; onboarding: boolean;
}) {
  const t = useT();
  const event = eventDisplayName(eventId, useLang() === 'zh');
  const stage = result?.stage ?? 'first-solve';
  const source = result?.source ?? 'untested';
  const measured = result?.assessment;
  const manual = source === 'manual' || source === 'legacy';
  const saving = !!result?.saving;
  const picker = { saving, onSelect };
  const selected = learningStage(stage);
  const name = selected.name;
  const gap = useStageGap(stage, measured?.ao5Ms ?? null);
  const measuredDate = measured ? toLocalIsoDate(new Date(measured.measuredAt)) : '';
  const intro = source === 'untested';
  return <section className="study-stage" aria-labelledby="study-stage-title" aria-busy={loading || saving}>
    <div className={intro ? 'sr-only' : 'study-stage-header'}>
      <h2 id="study-stage-title">{t('我的阶段', 'My stage')}</h2>
      {!intro && <AppLink className="study-stage-retest" href={assessmentHref}>
        <RotateCcw size={15} aria-hidden />{measured ? t('重新测试', 'Retest') : t('测试成绩', 'Take the test')}
      </AppLink>}
    </div>
    {loading ? <div className="study-stage-skeleton"><SkeletonBlock /><SkeletonBlock /><SkeletonBlock /></div>
      : intro ? <div className="study-intro">
        <h3>{t(`测 ${count} 把，找到你的起点`, `Do ${count} solves to find your starting point`)}</h3>
        <p>{result
          ? t('按 WCA 规则去掉最快和最慢一把，取中间 3 把平均（Ao5）。', 'Your best and worst solves are dropped, and the middle three are averaged (Ao5), as in WCA.')
          : count === 5
            ? t(`连续完成 5 把${event}，去掉最快和最慢一把，取中间 3 把平均（Ao5）。`, `Time 5 ${event} solves. Drop the fastest and slowest and average the other three (Ao5).`)
            : t(`完成 ${count} 把${event}，记录其中最快的有效成绩。`, `Time ${count} ${event} attempts and record your fastest successful solve.`)}</p>
        <div className="study-intro-actions">
          <AppLink className={onboarding ? 'platform-button platform-button-primary' : 'platform-button'} href={assessmentHref}>{t('测试成绩', 'Take the test')}<ArrowRight aria-hidden /></AppLink>
          {result && <StagePicker {...picker} />}
          {result
            ? <AppLink className="platform-home-secondary" href="/tutorial/lbl" onClick={onBeginner}>{t('还不会复原？从入门开始', "Can't solve yet? Start here")}</AppLink>
            : <AppLink className="platform-home-secondary" href={coursesHref}>
              {t(`浏览${event}课程`, `Browse ${event} courses`)}<ArrowRight size={15} aria-hidden />
            </AppLink>}
        </div>
        {preview && <StageLadder stage={stage} preview={preview} {...picker} animate={false} />}
      </div> : <div className="study-stage-details">
        <div className="study-stage-metrics">
          {measured && <div className="study-stage-score">
            <strong>{formatAo5(measured.ao5Ms)}{measured.ao5Ms !== null && <span>{t('秒', 's')}</span>}</strong>
            <small className="platform-inline-facts"><span>Ao5</span><time dateTime={measured.measuredAt}>{measuredDate}</time></small>
          </div>}
          <div className="study-stage-selection">
            <StagePicker stage={stage} {...picker} />
            <small role="status">{saving ? t('正在保存…', 'Saving…') : manual ? t('手动选择', 'Selected manually')
              : measured ? t('测试定档', 'Based on test') : t('根据最近计时估算', 'Based on recent solves')}</small>
          </div>
        </div>
        <div className="study-stage-path">
          <StageLadder stage={stage} assessment={manual ? undefined : measured} preview={preview} {...picker} animate={promoted === stage} />
          <p>{manual || !measured ? t(selected.description.zh, selected.description.en) : <>
            {stage === 'sub10' && <Trophy size={15} aria-hidden />}{gap}
          </>}</p>
        </div>
        {promoted === stage && <p role="status">{t(`已达到「${name.zh}」`, `You've reached ${name.en}`)}</p>}
      </div>}
    {result?.saveFailed && <p className="study-stage-error" role="alert">
      {t('未能保存，原阶段已保留。请重新选择。', 'Could not save your selection. Your stage is unchanged. Please try again.')}
    </p>}
  </section>;
}
