'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';

export function TeacherTileFace({ children, title, editing, selecting, expanded, hasMore, compact, open }: {
  children: ReactNode; title: string; editing: boolean; selecting: boolean; expanded: boolean; hasMore?: boolean; compact?: boolean; open: () => void;
}) {
  const t = useT();
  const face = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = face.current;
    if (!el || !editing || typeof CSS === 'undefined' || CSS.supports('field-sizing', 'content')) return;
    const fit = () => {
      for (const input of el.querySelectorAll('textarea')) {
        input.style.height = 'auto';
        input.style.height = (input.scrollHeight + input.offsetHeight - input.clientHeight) + 'px';
      }
    };
    fit();
    el.addEventListener('input', fit);
    window.addEventListener('resize', fit);
    return () => { el.removeEventListener('input', fit); window.removeEventListener('resize', fit); };
  }, [children, editing, expanded]);
  const [overflow, setOverflow] = useState(false);
  useLayoutEffect(() => {
    const el = face.current;
    const embedCaption = !selecting && el?.querySelector('.teacher-card[data-embed-type] .teacher-card-copy');
    if (!el || expanded || (!editing && !embedCaption && !compact)) {
      setOverflow(false);
      return;
    }
    const measure = () => setOverflow(el.clientHeight > 0 && (Boolean(el.querySelector('[data-inline-constrained]')) || el.scrollHeight > el.clientHeight + 1
      || Array.from(el.querySelectorAll<HTMLElement>('[data-card-excerpt]')).some(node => node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1)));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    for (const excerpt of el.querySelectorAll('[data-card-excerpt]')) observer.observe(excerpt);
    el.addEventListener('load', measure, true);
    return () => { observer.disconnect(); el.removeEventListener('load', measure, true); };
  }, [children, editing, expanded, selecting, compact]);
  const more = !expanded && (hasMore || overflow && !selecting);
  return <>
    <div ref={face} className="teacher-bento-face" data-excerpt={more && editing || undefined}
      inert={selecting || undefined}>
      {children}
    </div>
    {more && <button className="bento-read-more" type="button" data-editor={editing || undefined} onClick={open}
      aria-label={editing ? t(`展开编辑：${title}`, `Expand editor: ${title}`) : t(`查看完整内容：${title}`, `View full block: ${title}`)}>
      <span><span className="bento-read-more-label">{editing ? t('展开编辑', 'Expand editor') : t('查看完整内容', 'View full block')}</span><ArrowUpRight size={14} aria-hidden /></span>
    </button>}
  </>;
}
