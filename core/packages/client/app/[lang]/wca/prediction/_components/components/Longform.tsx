/** Markdown-lite chapters for the English 3×3 forecast. Load only when approaching the text. */
import { memo, useEffect, useState, type ReactNode } from 'react';
import LazyVisible from '@/components/LazyVisible';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { tr } from '@/i18n/tr';

const chapters = {
  history_detail: () => import('../data/longform/history_detail').then(m => m.HISTORY_DETAIL_EN),
  math_detail: () => import('../data/longform/math_detail').then(m => m.MATH_DETAIL_EN),
  cfop_detail: () => import('../data/longform/cfop_detail').then(m => m.CFOP_DETAIL_EN),
  biomech_training: () => import('../data/longform/biomech_training').then(m => m.BIOMECH_TRAINING_EN),
  stats_forecast: () => import('../data/longform/stats_forecast').then(m => m.STATS_FORECAST_EN),
  algorithms_catalog: () => import('../data/longform/algorithms_catalog').then(m => m.ALGORITHMS_CATALOG_EN),
  fmc_events: () => import('../data/longform/fmc_events').then(m => m.FMC_EVENTS_EN),
  engineering: () => import('../data/longform/engineering').then(m => m.ENGINEERING_EN),
  solver_software: () => import('../data/longform/solver_software').then(m => m.SOLVER_SOFTWARE_EN),
  competitions_detail: () => import('../data/longform/competitions_detail').then(m => m.COMPETITIONS_DETAIL_EN),
  ai_ml: () => import('../data/longform/ai_ml').then(m => m.AI_ML_EN),
  psychology: () => import('../data/longform/psychology').then(m => m.PSYCHOLOGY_EN),
  related_puzzles: () => import('../data/longform/related_puzzles').then(m => m.RELATED_PUZZLES_EN),
  history_extended: () => import('../data/longform/history_extended').then(m => m.HISTORY_EXTENDED_EN),
} as const;

type Chapter = keyof typeof chapters;
// Every current chapter exceeds 32,000 characters and reached the old
// placeholder height cap. Reserve that space without downloading the text.
const CHAPTER_HEIGHT = 8000;

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;
  while (i < s.length) {
    // **bold**
    if (s[i] === '*' && s[i + 1] === '*') {
      const end = s.indexOf('**', i + 2);
      if (end !== -1) {
        out.push(<strong key={key++}>{s.slice(i + 2, end)}</strong>);
        i = end + 2;
        continue;
      }
    }
    // *italic*
    if (s[i] === '*' && s[i + 1] !== '*') {
      const end = s.indexOf('*', i + 1);
      if (end !== -1) {
        out.push(<em key={key++}>{s.slice(i + 1, end)}</em>);
        i = end + 1;
        continue;
      }
    }
    // `code`
    if (s[i] === '`') {
      const end = s.indexOf('`', i + 1);
      if (end !== -1) {
        out.push(<code key={key++}>{s.slice(i + 1, end)}</code>);
        i = end + 1;
        continue;
      }
    }
    let next = s.length;
    // An unmatched marker (for example the star in IDA*) is literal text.
    // Always consume it before looking for the next span.
    for (const m of ['*', '`']) {
      const idx = s.indexOf(m, i + 1);
      if (idx !== -1 && idx < next) next = idx;
    }
    out.push(s.slice(i, next));
    i = next;
  }
  return out;
}

function renderText(text: string): ReactNode {
  const blocks = text.trim().split(/\n\n+/);
  const out: ReactNode[] = [];
  let listBuf: string[] = [];
  const flushList = () => {
    if (listBuf.length) {
      const items = [...listBuf];
      out.push(
        <ul className="pred-longform-list" key={`l${out.length}`}>
          {items.map((li, i) => <li key={i}>{inline(li)}</li>)}
        </ul>
      );
      listBuf = [];
    }
  };
  for (const blk of blocks) {
    const trimmed = blk.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('## ')) {
      flushList();
      out.push(<h3 key={`h${out.length}`}>{inline(trimmed.slice(3))}</h3>);
      continue;
    }
    if (trimmed.startsWith('### ')) {
      flushList();
      out.push(<h4 key={`h4${out.length}`}>{inline(trimmed.slice(4))}</h4>);
      continue;
    }
    if (trimmed.startsWith('- ')) {
      const items = trimmed.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2));
      listBuf.push(...items);
      continue;
    }
    flushList();
    out.push(<p key={`p${out.length}`}>{inline(trimmed)}</p>);
  }
  flushList();
  return <div className="pred-longform">{out}</div>;
}

const ChapterText = memo(function ChapterText({ chapter }: { chapter: Chapter }) {
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    void chapters[chapter]().then(
      content => { if (active) setText(content); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [chapter]);

  if (failed) {
    return (
      <div role="alert">
        <p>{tr({ zh: '本章加载失败。', en: 'This chapter could not be loaded.' })}</p>
        <button type="button" className="btn-secondary" onClick={() => window.location.reload()}>
          {tr({ zh: '刷新页面', en: 'Reload page' })}
        </button>
      </div>
    );
  }
  if (text === null) {
    return <div className="pred-longform-placeholder" style={{ minHeight: CHAPTER_HEIGHT }}><LoadingIndicator /></div>;
  }
  return renderText(text);
});

export function Longform({ chapter }: { chapter: Chapter }) {
  return (
    <LazyVisible className="pred-longform-placeholder" rootMargin="800px" minHeight={CHAPTER_HEIGHT} unwrapWhenVisible>
      <ChapterText key={chapter} chapter={chapter} />
    </LazyVisible>
  );
}
