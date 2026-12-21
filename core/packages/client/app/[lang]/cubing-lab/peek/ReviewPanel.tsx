import { useEffect, useRef, type ReactNode } from 'react';
import s from './Peek.module.css';

export default function ReviewPanel({ exit, children }: { exit: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.repeat || event.defaultPrevented || event.isComposing) return;
      // WebKit leaves focus on the body when clicking buttons. Keep Escape
      // available there, without dismissing a review behind other controls.
      if (!(event.target instanceof Node) || (event.target !== document.body && !panel.current?.contains(event.target))) return;
      if (document.querySelector(':is(dialog[open], [aria-modal="true"]:not([hidden]), [role="dialog"]:popover-open, [role="menu"]:popover-open)')) return;
      event.preventDefault();
      exit();
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [exit]);
  return <div ref={panel} className={s.quiz}>{children}</div>;
}
