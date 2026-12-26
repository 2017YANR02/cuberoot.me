import { useState } from 'react';
import { parseTimerEntry } from '@cuberoot/shared/timer/manual-entry';
import AppLink from '@/components/AppLink';
import { Timer } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { estimateTarget, type StageEstimate } from '@/lib/platform-stage-estimate';
import type { AssessmentEvent } from '@/lib/platform-stage-assessment';
import type { useStageEstimate } from './useStageEstimate';

type Estimates = ReturnType<typeof useStageEstimate>;
const seconds = (ms: number) => Number((ms / 1000).toFixed(3));

export function TestOptions({ href, count, completed }: { href: string; count: number; completed: number }) {
  const t = useT();
  return <div className="study-test-options">
    <AppLink className="btn-primary" href={href} prefetch={false}>
      <Timer size={18} aria-hidden />
      {completed ? t(`继续测评（${completed}/${count}）`, `Resume test (${completed}/${count})`) : t(`测 ${count} 把`, `Time ${count} solves`)}
    </AppLink>
    <AppLink className="btn-secondary" href={href + '&quick=1'} prefetch={false}>{t('快测 1 把', 'Time one solve')}</AppLink>
  </div>;
}

export function EstimateOptions({ selected, choose }: { selected?: StageEstimate; choose(value: StageEstimate): void }) {
  const t = useT();
  const [input, setInput] = useState(selected?.kind === 'time' ? String(seconds(selected.ms)) : '');
  const [invalid, setInvalid] = useState(false);
  const options = [
    ['beginner', t('不会复原', "I can't solve yet")],
    ['inconsistent', t('能复原但不稳定', 'My times vary')],
    ['unsure', t('不确定', 'Not sure')],
  ] as const;
  return <div className="study-estimate-options">
    <form onSubmit={event => {
      event.preventDefault();
      const value = parseTimerEntry(input.replace(',', '.'));
      if (!value || value.penalty !== 'ok' || value.ms > 86400000) return setInvalid(true);
      choose({ kind: 'time', ms: value.ms });
    }}>
      <label>{t('平时用时', 'Typical solve time')}
        <input className="study-estimate-time" placeholder={t('秒或分:秒', 'Seconds or m:ss')} value={input} aria-invalid={invalid}
          aria-describedby={invalid ? 'study-time-error' : undefined}
          onChange={event => { setInput(event.target.value); setInvalid(false); }} />
      </label>
      <button type="submit" className="btn-primary">{t('看推荐', 'Show courses')}</button>
      {invalid && <p role="alert" id="study-time-error">{t('请输入有效用时，例如 75 或 1:15。', 'Enter a valid time, such as 75 or 1:15.')}</p>}
    </form>
    <div className="study-estimate-choices" role="group" aria-label={t('按大致水平推荐', 'Recommend by approximate level')}>
      {options.map(([kind, label]) => <button key={kind} type="button" className="btn-secondary"
        aria-pressed={selected?.kind === kind} onClick={() => choose({ kind })}>{label}</button>)}
    </div>
  </div>;
}

export function EstimateSummary({ estimates }: { estimates: Estimates }) {
  const t = useT();
  const { estimate, target } = estimates;
  if (!estimate) return null;
  const value = 'ms' in estimate ? seconds(estimate.ms) : undefined;
  const goal = value != null && target != null && value > target;
  const reason = estimate.kind === 'beginner' ? t('你还不会复原，先从第一课学起。', 'Start with the basics to learn your first solve.')
    : estimate.kind === 'unsure' ? t('你还不确定水平，先看看入门课。', 'Try a beginner course while you find your level.')
    : estimate.kind === 'inconsistent' ? t('你已经能复原，但用时有波动。先练熟步骤，减少停顿。', 'Your solve times vary. Practise the steps to reduce pauses.')
    : estimate.kind === 'recent' ? t(`最近 ${estimate.count} 把有效计时的中位数为 ${value} 秒。`, `The median of your last ${estimate.count} valid solves was ${value}s. `)
    : estimate.kind === 'single' ? t(`快测 1 把用时 ${value} 秒。`, `Your single solve took ${value}s. `)
    : t(`你填写的用时约为 ${value} 秒。`, `You entered about ${value}s. `);
  return <div className="study-estimate-summary">
    <div role="status">
      <strong>{!target ? t('暂定推荐', 'Suggested starting point') : goal
        ? t(`暂定推荐　向 ${target} 秒努力`, `Suggested goal: ${target}s`)
        : t(`暂定推荐　${target} 秒阶段`, `Suggested level: ${target}s`)}</strong>
      <p>{reason}{estimate.kind === 'single' || estimate.kind === 'time'
        ? t('单次用时只作粗估，不是 Ao5，也不代表稳定水平。', 'A single time is a rough estimate. It is neither an Ao5 nor a measure of consistency.') : null}</p>
      <small>{estimates.temporary ? t('本机无法保存，仅本页生效。', 'Storage is unavailable. This applies only to this page.')
        : t('仅用于本机推荐，可随时修改。', 'Saved on this device. Change it anytime.')}</small>
    </div>
    <button type="button" className="platform-text-button" onClick={estimates.undo}>
      {estimate.kind === 'recent' ? t('撤销更新', 'Undo update') : t('取消暂定', 'Clear estimate')}
    </button>
  </div>;
}

export function PracticeSuggestion({ estimates, test, currentTarget }: { estimates: Estimates; test: AssessmentEvent; currentTarget?: number }) {
  const t = useT();
  const { suggestion } = estimates;
  if (!suggestion) return null;
  const target = estimateTarget(test.event, suggestion.medianMs);
  if (target === (estimates.estimate ? estimates.target : currentTarget)) return null;
  const time = seconds(suggestion.medianMs);
  return <div className="study-proposal">
    <span>{t(`最近 ${suggestion.count} 把有效计时的中位数为 ${time} 秒。按 ${target} 秒的目标更新推荐？`,
      `The median of your last ${suggestion.count} valid solves was ${time}s. Use the ${target}s level for course recommendations?`)}</span>
    <button type="button" className="btn-primary" onClick={estimates.accept}>{t('更新推荐', 'Update recommendations')}</button>
    <button type="button" className="platform-home-secondary" onClick={estimates.dismiss}>{t('暂不调整', 'Keep current level')}</button>
  </div>;
}
