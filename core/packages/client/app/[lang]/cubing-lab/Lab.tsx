'use client';

import { lazy, Suspense, type ReactNode } from 'react';
import { ArrowUpRight, ChevronRight, HeartPulse } from '@app-foundation/icons/lucide';
import { PAGE_META } from '@cuberoot/shared/page-catalog';
import AppLink from '@/components/AppLink';
import BackHome from '@/components/BackHome';
import PageBackLink from '@/components/PageBackLink';
import { trFor, useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { useHasPractice } from './practiceStore';
import styles from './lab.module.css';

const tools = ['echo', 'peek', 'duel', 'repair', 'compare'] as const;
type Tool = (typeof tools)[number];
const root = 'cubing-lab';
const route = (tool?: Tool) => tool ? root + '/' + tool : root;

export function RescueLink({ scramble }: { scramble: string }) {
  const translate = trFor(useLang());
  const t = useT();
  return <AppLink className={styles.rescue} href={`/cubing-lab/repair?scramble=${encodeURIComponent(scramble)}`}
    target="_blank" rel="noopener noreferrer" aria-label={t('打乱急救，在新标签页打开', 'Open Scramble Rescue in a new tab')}>
    <HeartPulse size={15} aria-hidden />{translate(PAGE_META[route('repair')].title)}<ArrowUpRight size={14} aria-hidden />
  </AppLink>;
}

export function Lab({ tool, children }: { tool?: Tool; children: ReactNode }) {
  const translate = trFor(useLang());
  const meta = PAGE_META[route(tool)];
  return <main className={styles.lab} data-tool={tool} onKeyDown={event => {
    // A held Enter can otherwise undo several solves, submit more than one
    // DNF or advance physical steps while the same button keeps focus.
    if (event.key === 'Enter' && event.repeat && event.target instanceof Element
      && event.target.closest('button, input')) event.preventDefault();
  }}>
    <header className={styles.heading}>
      <div className="page-back-heading">
        {tool ? <PageBackLink fallback="/cubing-lab" /> : <BackHome />}
        <h1>{translate(meta.title)}</h1>
      </div>
      {tool && <AppLink className={styles.parent} href="/cubing-lab">{translate(PAGE_META[root].title)}</AppLink>}
      {tool && meta.description && <p>{translate(meta.description)}</p>}
    </header>
    {children}
  </main>;
}

// Each small diagram previews the interaction, including the swapped order in the final pair.
function Sample({ tool }: { tool: Tool }) {
  if (tool === 'echo') return <span className={styles.wave}>
    {[8, 19, 30, 11, 8, 23, 12, 6, 17, 31, 13, 8, 14, 24, 10, 7, 15, 27, 16].map((v, i) =>
      <i key={i} style={{ height: v, opacity: i >= 8 && i <= 12 ? 0.24 : 1 }} />)}
  </span>;
  if (tool === 'peek') return <span className={styles.peek}>
    {['', '?', '', '?', '', '?'].map((text, i) => <i key={i}>{text}</i>)}
  </span>;
  if (tool === 'duel') return <span className={styles.tracks}><i /><i /></span>;
  if (tool === 'repair') return <span className={styles.steps}>R <del>U</del> <strong>U'</strong></span>;
  return <span className={styles.pairs}><i>A</i><i>B</i><i>B</i><i>A</i></span>;
}

const progress = {
  echo: lazy(() => import('./echo/progress')),
  peek: lazy(() => import('./peek/progress')),
  compare: lazy(() => import('./compare/progress')),
};

function Resume({ tool, description }: { tool: keyof typeof progress; description: string }) {
  const present = useHasPractice(tool === 'compare' ? 'match' : tool);
  if (!present) return description;
  const Status = progress[tool];
  return <Suspense fallback={description}><Status fallback={description} /></Suspense>;
}

export function Directory() {
  const translate = trFor(useLang());
  const t = useT();
  return <nav className={styles.directory} aria-label={t('选择练习', 'Pick a drill')}>
    {tools.map(tool => {
      const meta = PAGE_META[route(tool)];
      const description = meta.description && translate(meta.description);
      return <AppLink key={tool} href={'/' + route(tool)} className={styles.entry}>
        <span className={styles.sample} aria-hidden><Sample tool={tool} /></span>
        <span className={styles.copy}><strong>{translate(meta.title)}</strong>
          {description && <span>{tool === 'duel' || tool === 'repair'
            ? description : <Resume tool={tool} description={description} />}</span>}</span>
        <ChevronRight size={19} aria-hidden />
      </AppLink>;
    })}
  </nav>;
}
