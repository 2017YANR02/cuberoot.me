import { memo, useLayoutEffect, useRef, useState } from 'react';
import { Check, LockKeyhole } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import { colorSide, label, gripLabel } from './labels';
import type { Plan, Locks } from './search';

export const Candidates = memo(function Candidates({ plans, selected, locks, index, choose }: {
  plans: Plan[]; selected: number; locks: Locks; index: number; choose(rank: number, index?: number): void;
}) {
  const t = useT();
  const [highlight, toggle] = useState(true);
  const first = plans[0];
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = list.current?.children[selected] as HTMLElement | undefined;
    if (!row || !list.current) return;
    const top = row.getBoundingClientRect().top - list.current.getBoundingClientRect().top;
    if (top < 0 || top + row.offsetHeight > list.current.clientHeight) list.current.scrollTop += top;
  }, [plans, selected]);
  return <>
    <div className="ft-compare">
      <BoolToggle value={highlight} onChange={toggle} label={t('突出与首选的差异', 'Highlight differences')}/>
      <span title={t('相对首选，按换握、转腕和手指恢复估算，不代表实测用时', 'Relative to the top pick. Estimated from regrips, wrist rotation and finger recovery.')}>
        {t(`${plans.length} 套 · 估算代价 ↓`, `${plans.length} plan${plans.length === 1 ? '' : 's'} · Est. cost ↓`)}
      </span>
    </div>
    <div className="ft-results" ref={list}>
      {plans.map((plan, n) => {
        const selectedPlan = selected === n;
        const changes = plan.steps.filter((s, i) => s.code !== first.steps[i].code).length;
        const { start: { L, R } } = plan;
        const title = t(`方案 ${n + 1}`, `Plan ${n + 1}`);
        return <article key={n} data-chosen={selectedPlan || undefined}>
          <button className="ft-rank" aria-pressed={selectedPlan} aria-label={title} onClick={() => choose(n)}>
            <b>{n + 1}</b>
            <strong>{n === 0 ? t('首选', 'Top pick') : t(`${changes} 步不同`, `${changes} different`)}</strong>
            <span>{t(`${plan.changes} 次换握`, `${plan.changes} regrip${plan.changes === 1 ? '' : 's'}`)} · {t(`${plan.pauses} 次停顿`, `${plan.pauses} pause${plan.pauses === 1 ? '' : 's'}`)}</span>
            {selectedPlan && <Check size={15}/>}
            <output>{!n ? t('基准', 'Base') : plan.score === first.score ? t('持平', 'Tie')
              : '+' + ((plan.score / first.score - 1) * 100).toFixed(1) + '%'}</output>
          </button>
          <div className="ft-steps">
            {plan.steps.map((step, i) => {
              const different = n > 0 && first.steps[i].code !== step.code;
              const name = label(step, t);
              const move = step.take.move;
              return <button key={i} data-side={colorSide(step)} title={move + ' · ' + name}
                aria-label={title + ' · ' + (i + 1) + ' · ' + move + ' · ' + name}
                data-dim={highlight && n > 0 && !different && !selectedPlan || undefined}
                data-diff={highlight && different || undefined} aria-current={selectedPlan && i === index ? 'step' : undefined}
                onClick={() => choose(n, i)}>
                <b>{move}{locks[i] && <LockKeyhole size={10}/>}</b><span>{label(step, t, true)}</span>
              </button>;
            })}
          </div>
          <button className="ft-start" onClick={() => choose(n)}>
            <span data-side="L">{t('左', 'L')}</span> {gripLabel(L, t)}
            <span data-side="R">{t('右', 'R')}</span> {gripLabel(R, t)}
          </button>
        </article>;
      })}
    </div>
  </>;
});
