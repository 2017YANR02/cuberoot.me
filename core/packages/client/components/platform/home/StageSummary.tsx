import { useState } from 'react';
import { ArrowRight, ChevronDown, RotateCcw } from '@app-foundation/icons/lucide';
import { stageProgress, type AssessmentStage, type StageAssessment } from '@cuberoot/shared/timer/stage-assessment';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { learningStage, learningStages } from '@/lib/platform-learning-path';
import type { resolveStageSource } from '@/lib/platform-stage-assessment';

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

function StageLadder({ stage, assessment, preview, onPreview, animate }: {
  stage: AssessmentStage; assessment?: StageAssessment; preview?: AssessmentStage; onPreview(stage: AssessmentStage): void; animate: boolean;
}) {
  const t = useT();
  const current = learningStages.findIndex(item => item.id === stage);
  const progress = stageProgress(stage, assessment?.ao5Ms ?? null);
  return <ol className="study-ladder" role="list" data-promoted={animate || undefined}>
    {learningStages.map((item, index) => <li key={item.id} data-reached={index <= current || undefined}>
      {index > 0 && <span className="study-ladder-line" aria-hidden><span style={{ width: `${index <= current ? 100 : index === current + 1 ? 100 * (progress?.progress ?? 0) : 0}%` }} /></span>}
      <button type="button" className="study-ladder-step" aria-label={t(item.name.zh, item.name.en)} aria-current={index === current ? 'step' : undefined}
        disabled={index === current} aria-pressed={item.id === preview || undefined} onClick={() => onPreview(item.id)}>
        <span className="study-ladder-target">{index === current + 1 && progress ? `≤${formatAo5(progress.limit)}` : ''}</span>
        <span className="study-ladder-dot" />
        <span>{index === 0 ? t('入门', 'First') : shortNames[index - 1]}</span>
      </button>
    </li>)}
  </ol>;
}

export function HomeAssessmentSlots({ scores = [], active }: { scores?: string[]; active?: boolean }) {
  return <ol className="study-assessment-slots" aria-hidden>
    {Array.from({ length: 5 }, (_, index) => <li key={index} data-current={active && scores.length === index || undefined}>{scores[index] || <span />}</li>)}
  </ol>;
}

export function StageSummary({ result, loading, promoted, preview, onPreview, assessmentHref, onBeginner, onboarding }: {
  result: ReturnType<typeof resolveStageSource>; loading: boolean; promoted?: AssessmentStage; preview?: AssessmentStage;
  onPreview(stage: AssessmentStage): void; assessmentHref: string; onBeginner(): void; onboarding: boolean;
}) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);
  const { stage, source } = result;
  const measured = source === 'assessed' ? result.assessment : undefined;
  const name = learningStage(stage).name;
  const gap = useStageGap(stage, measured?.ao5Ms ?? null);
  const measuredDate = measured ? toLocalIsoDate(new Date(measured.measuredAt)) : '';
  const compactGap = measured && stageProgress(stage, measured.ao5Ms)?.gap;
  const gapText = typeof compactGap === 'number' ? t(`差 ${formatAo5(compactGap)}`, `−${formatAo5(compactGap)}s`) : '';
  return <section className="study-stage" aria-labelledby="study-stage-title" aria-busy={loading || undefined}>
    <h2 id="study-stage-title" className={source === 'untested' ? 'sr-only' : undefined}>{t('我的阶段', 'My stage')}</h2>
    {loading ? <div className="study-stage-skeleton"><SkeletonBlock /><SkeletonBlock /><SkeletonBlock /></div>
      : source === 'untested' ? <div className="study-intro">
        <h3>{t('测 5 把，找到你的起点', 'Do 5 solves to find your starting point')}</h3>
        <p>{t('按 WCA 规则去掉最快和最慢一把，取中间 3 把平均（Ao5）。', 'Your best and worst solves are dropped, and the middle three are averaged (Ao5), as in WCA.')}</p>
        <div className="study-intro-actions">
          <AppLink className={onboarding ? 'platform-button platform-button-primary' : 'platform-button'} href={assessmentHref}>{t('去计时器测 5 把', 'Start 5 timed solves')}<ArrowRight aria-hidden /></AppLink>
          <AppLink className="platform-home-secondary" href="/tutorial/lbl" onClick={onBeginner}>{t('还不会复原？从入门开始', "Can't solve yet? Start here")}</AppLink>
        </div>
        {preview && <StageLadder stage={stage} preview={preview} onPreview={onPreview} animate={false} />}
      </div> : <>
        {measured && <div className="study-stage-compact">
          <button className="study-disclosure" aria-controls="study-stage-details" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {t(name.zh, name.en)} · {formatAo5(measured.ao5Ms)}{gapText && ` · ${gapText}`} <ChevronDown size={16} aria-hidden />
          </button>
          <AppLink className="study-retest-icon" href={assessmentHref} aria-label={t('重新测试', 'Retest')}><RotateCcw size={19} aria-hidden /></AppLink>
        </div>}
        <div id="study-stage-details" className="study-stage-details" data-collapsible={Boolean(measured)} data-expanded={expanded}>
          <div className="study-stage-score">
            <h3>{t(name.zh, name.en)}</h3>
            {measured ? <><strong>{formatAo5(measured.ao5Ms)}</strong><p>Ao5 · {t(`测于 ${measuredDate}`, `Measured ${measuredDate}`)}</p></>
              : <p>{source === 'legacy' ? t('参考 · 这是你之前选择的阶段', 'Reference · You chose this stage earlier') : t('参考 · 根据你最近的计时估算', 'Estimate · based on your recent solves')}</p>}
          </div>
          <div className="study-stage-path">
            <StageLadder stage={stage} assessment={measured} preview={preview} onPreview={onPreview} animate={promoted === stage} />
            {measured && <p>{gap}</p>}
            <AppLink className="platform-button" href={assessmentHref}>
              {measured ? t('重新测试', 'Retest') : t('测 5 把确认', 'Confirm with 5 solves')}
            </AppLink>
          </div>
        </div>
        {promoted === stage && <p role="status">{t(`已达到「${name.zh}」`, `You've reached ${name.en}`)}</p>}
      </>}
  </section>;
}
