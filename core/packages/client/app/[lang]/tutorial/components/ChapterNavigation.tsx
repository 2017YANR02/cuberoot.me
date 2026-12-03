'use client';

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type MouseEvent } from 'react';
import './chapter-navigation.css';

export function keepMouseNavigationUnfocused(event: MouseEvent<HTMLButtonElement>) {
  if (event.button !== 0) return;
  event.preventDefault();
  const { activeElement } = event.currentTarget.ownerDocument;
  if (activeElement instanceof HTMLElement) activeElement.blur();
}

export default function ChapterNavigation({ items, selected, label, onSelect, onMouseDown }: {
  items: readonly { id: string; title: ReactNode; completed?: boolean }[];
  selected: number;
  label: string;
  onSelect: (index: number) => void;
  onMouseDown?: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const navRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const centerChapter = () => {
      const button = nav.querySelector<HTMLElement>('[aria-current="step"]');
      if (!button) return;
      const navRect = nav.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();
      nav.scrollTo({
        left: nav.scrollLeft + buttonRect.left - navRect.left - (nav.clientWidth - buttonRect.width) / 2,
        behavior: 'instant',
      });
    };
    centerChapter();
    const resize = new ResizeObserver(centerChapter);
    resize.observe(nav);
    return () => resize.disconnect();
  }, [selected]);
  return <nav className="tutorial-chapters" ref={navRef} aria-label={label}>
    <div className="tutorial-chapter-track" style={{ '--chapter': selected, '--chapter-count': items.length } as CSSProperties}>
      {selected >= 0 && <span className="tutorial-chapter-indicator" aria-hidden="true" />}
      {items.map((item, index) => <button key={item.id} className="tutorial-chapter-button" type="button"
        aria-current={selected === index ? 'step' : undefined} onMouseDown={onMouseDown} onClick={() => onSelect(index)}>
        <span className="tutorial-chapter-line" data-completed={item.completed || undefined} /><span>{item.title}</span>
      </button>)}
    </div>
  </nav>;
}
