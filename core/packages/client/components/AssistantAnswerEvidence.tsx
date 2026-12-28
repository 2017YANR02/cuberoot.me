'use client';

import { isAssistantSourceHref, type AssistantSource } from '@cuberoot/shared/site-assistant';
import { tr } from '@/i18n/tr';
import { AssistantDestination } from './AssistantDestinations';
import MoreToggle from './MoreToggle';

// The log's scroll-padding already accounts for the floating composer.
// Measure after the native details transition, including reduced-motion mode.
async function revealScope(panel: HTMLDetailsElement) {
  const log=panel.closest('.site-assistant-messages');
  if (!panel.open || !log) return;
  const before=log.scrollTop;
  // Chrome exposes the ::details-content transition on the subtree.
  const transitions=panel.getAnimations?.({subtree:true}).filter(animation=>
    animation.effect?.getComputedTiming().endTime!==Infinity) ?? [];
  await Promise.allSettled(transitions.map(animation=>animation.finished));
  if (!panel.isConnected || !panel.open || log.scrollTop!==before) return;
  const evidence=panel.closest('aside');
  evidence?.scrollIntoView?.({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
}

export function AssistantAnswerEvidence({ sources, linkedSources }: { sources: AssistantSource[]; linkedSources?: Set<string> }) {
  const groups = new Map<string,Set<string>>();
  const remaining: AssistantSource[]=[];
  const seen = new Set(linkedSources);
  for (const source of sources) {
    const stats=source.statistics;
    if (!source.read || !stats?.basis || !isAssistantSourceHref(source.href)) continue;
    const date=stats.dataDate ?? '';
    const bases=groups.get(date) ?? new Set<string>();
    bases.add(stats.basis);
    groups.set(date,bases);
    if (!seen.has(source.href)) remaining.push(source);
    seen.add(source.href);
  }
  if (!groups.size) return null;
  const commonDate=groups.size===1 ? groups.keys().next().value : undefined;
  const scope=tr({zh:'统计口径', en:'Scope'});
  const updated=tr({zh:'数据更新于',en:'Data updated'});
  return <aside className="assistant-answer-evidence" aria-label={scope}>
    <div className="assistant-scope">
      <details onToggle={event=>void revealScope(event.currentTarget)}>
        <MoreToggle as="summary">{remaining.length>1
          ? tr({zh:`来源（${remaining.length}）`,en:`Sources (${remaining.length})`}) : scope}</MoreToggle>
        {remaining.length>1 && <ul>{remaining.map(source=><li key={source.href}>
          <AssistantDestination item={source} kind="source" layout="row"/>
        </li>)}</ul>}
        {Array.from(groups,([date,bases])=><div key={date}>
          {groups.size>1 && date && <p>{updated} {date}</p>}
          {!date && <p>{tr({zh:'来源未标注数据更新日期。',en:'No dataset date was provided.'})}</p>}
          {Array.from(bases,basis=><p key={basis}>{remaining.length>1 && <strong>{scope} </strong>}{basis}</p>)}
        </div>)}
      </details>
      {commonDate && <span>{updated} {commonDate}</span>}
    </div>
    {remaining.length===1 && <p>{tr({zh:'来源',en:'Source'})} <AssistantDestination item={remaining[0]} kind="source" layout="citation"/></p>}
  </aside>;
}
