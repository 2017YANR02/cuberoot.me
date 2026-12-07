'use client';

import { isAssistantSourceHref, type AssistantSource } from '@cuberoot/shared/site-assistant';
import { tr } from '@/i18n/tr';
import AppLink from './AppLink';
import MoreToggle from './MoreToggle';

function SourceLink({ source }: { source: AssistantSource }) {
  return source.href.startsWith('/')
    ? <AppLink href={source.href} prefetch={false}>{source.title}</AppLink>
    : <a href={source.href} target="_blank" rel="noopener noreferrer">{source.title}</a>;
}

export function AssistantAnswerEvidence({ sources }: { sources: AssistantSource[] }) {
  const groups = new Map<string, { basis: string; date?: string; sources: AssistantSource[] }>();
  for (const source of sources) {
    const stats = source.statistics;
    if (!source.read || !stats?.basis || !isAssistantSourceHref(source.href)) continue;
    const key = JSON.stringify([stats.basis, stats.dataDate]);
    const group = groups.get(key) ?? { basis: stats.basis, date: stats.dataDate, sources: [] };
    if (!group.sources.some(item => item.href === source.href)) group.sources.push(source);
    groups.set(key, group);
  }
  if (!groups.size) return null;
  const scopeLabel = tr({ zh: '统计口径', en: 'Scope' });
  const sourceLabel = tr({ zh: '来源', en: 'Source' });
  return <aside className="assistant-answer-evidence" aria-label={scopeLabel}>
    {Array.from(groups, ([key, group]) => <div key={key}>
      <p><strong>{scopeLabel}</strong> {group.basis}</p>
      {group.date && <p>{tr({ zh: '数据更新于', en: 'Data updated' })} {group.date}</p>}
      {group.sources.length === 1
        ? <p>{sourceLabel} <SourceLink source={group.sources[0]}/></p>
        : <details><MoreToggle as="summary">{sourceLabel} ({group.sources.length})</MoreToggle>
          <ul>{group.sources.map(source => <li key={source.href}><SourceLink source={source}/></li>)}</ul>
        </details>}
    </div>)}
  </aside>;
}
