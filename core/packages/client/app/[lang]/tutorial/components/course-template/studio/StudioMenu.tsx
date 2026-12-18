import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from '@app-foundation/icons/lucide';
import { usePanelClamp } from '@/hooks/usePanelClamp';

export default function StudioMenu({ label, iconOnly, children }: {
  label: string; iconOnly?: boolean; children: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  usePanelClamp(open, panel, trigger);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !trigger.current?.parentElement?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [open]);

  return <div className="studio-menu" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) setOpen(true);
      const target = event.target as HTMLButtonElement;
      const dir = event.key === 'ArrowDown' ? 1 : -1;
      requestAnimationFrame(() => {
        const choices = Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
        if (!choices.length) return;
        const index = target === trigger.current ? (dir > 0 ? 0 : choices.length - 1)
          : (choices.indexOf(target) + dir + choices.length) % choices.length;
        choices[index].focus();
      });
    }
  }}>
    <button type="button" className="studio-button studio-menu-trigger" ref={trigger} aria-label={label} aria-expanded={open}
      aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
      {!iconOnly && label}<ChevronDown size={15} />
    </button>
    {open && <div id={id} ref={panel} className="studio-menu-panel" role="group" aria-label={label}
      data-site-surface="popover" onClick={event => {
        if ((event.target as Element).closest('button')) setOpen(false);
      }}>
      {children}
    </div>}
  </div>;
}
