import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronRight, LockKeyhole, LockKeyholeOpen, RotateCcw } from '@app-foundation/icons/lucide';
import { useFingerT as useT } from './finger-locale';
import { gripNames, grips } from '../grips/catalog';
import { optionsFor, type Locks, type Move, type Step } from './search';
import { describe, face, gripLabel, label, regripCode, strokeCode } from './labels';
import { editGrip, type Regrips } from './regrips';

export type MenuAnchor = { index: number; x: number; y: number; trigger: HTMLElement };
export type Editor = {
  moves: Move[];
  locks: Locks;
  edits: Regrips;
  update(locks: Locks, edits: Regrips, index: number, side?: 'L' | 'R'): void;
};
type Page = 'trick' | 'insert' | 'L' | 'R' | 'boundary';
type Props = Editor & { anchor: MenuAnchor; step: Step; close(): void; yubi: boolean };

export function StepMenu({ anchor, step, close, moves, locks, edits, update, yubi }: Props) {
  const t = useT();
  const i = anchor.index;
  const options = optionsFor({ ...moves[i], grips: step.entry }, step.entry);
  const edit = edits[i];
  const hand = (side: 'L' | 'R') => side === 'R' ? t('右手', 'Right hand') : t('左手', 'Left hand');
  const lock = !!locks[i];
  function choose(code?: string) {
    const next = { ...locks };
    if (code) next[i] = code;
    else delete next[i];
    update(next, edits, i);
    close();
  }
  function change(next: Regrips, side?: 'L' | 'R') {
    update(locks, next, i, side);
    close();
  }
  return <StepFlyout anchor={anchor} close={close}>{({ page, branch, sub }) => <>
    <div>
      {branch('trick', t('更换指法', 'Change finger trick'))}
      {branch('insert', t('在此步前插入换手', 'Insert regrip before move'))}
      {step.changes.map(side => <button data-finger-control data-ft-button key={side} onClick={() => change(editGrip(edits, i, side, 'hold'))}>
        {t('移除换手', 'Remove regrip')} {hand(side)} → {face[step.entry[side]]}
      </button>)}
      {edit && <button data-finger-control data-ft-button onClick={() => {
        const next = { ...edits };
        delete next[i];
        change(next);
      }}>{t('恢复本步自动规划', 'Reset grip edits')}<RotateCcw size={14}/></button>}
      <button data-finger-control data-ft-button onClick={() => choose(lock ? undefined : step.code)}>
        {lock ? t('解锁指法', 'Unpin finger trick') : t('锁定指法', 'Pin finger trick')}
        {lock ? <LockKeyholeOpen size={14}/> : <LockKeyhole size={14}/>}
      </button>
    </div>
    {page === 'trick' && <div>
      {options.map(option => <button data-finger-control data-ft-button key={option.code} onClick={() => choose(option.code)}
        aria-pressed={step.code === option.code} title={label(option, t)}>
        <b>{yubi ? strokeCode(option) : label(option, t, true)}</b>
        {describe(option, t)}{option.code === step.code && <Check size={15}/>}
      </button>)}
    </div>}
    {(page === 'insert' || sub) && <div className="ft-menu-hands">
      {(['R', 'L'] as const).map(side => <div key={side}>{branch(side, hand(side))}</div>)}
    </div>}
    {sub && <div>
      {gripNames.map(grip => <button data-finger-control data-ft-button key={grip} disabled={step.before[sub] === grip}
        aria-pressed={step.entry[sub] === grip} onClick={() => change(editGrip(edits, i, sub, grip), sub)}>
        <b>{yubi ? regripCode(sub) : grips[grip][2]}</b>
        {face[step.before[sub]]} → {face[grip]}　{gripLabel(grip, t)}
        {step.entry[sub] === grip && <Check size={14}/>}
      </button>)}
    </div>}
  </>}</StepFlyout>;
}

type MenuContent = { page?: Page; sub?: 'L' | 'R'; branch(page: Page, text: string): ReactNode };
export function StepFlyout({ anchor, close, children }: {
  anchor: MenuAnchor; close(): void; children(context: MenuContent): ReactNode;
}) {
  const t = useT();
  const { x, y, trigger } = anchor;
  const root = useRef<HTMLDivElement>(null);
  const backTo = useRef<Page | undefined>(undefined);
  const [page, setPage] = useState<Page>();
  const [keyboard, setKeyboard] = useState(true);
  const sub = page === 'R' || page === 'L' ? page : undefined;
  function open(p?: Page, focus = true) {
    setPage(p);
    setKeyboard(focus);
  }
  useLayoutEffect(() => {
    const node = root.current!;
    const fit = () => {
      // Reserve the flyout space so the hovered row stays under the pointer.
      const desktop = window.innerWidth > 640;
      const flip = desktop && x > window.innerWidth / 2;
      node.dataset.flip = String(flip);
      const width = desktop ? Math.max(600, node.offsetWidth) : node.offsetWidth;
      const left = flip ? Math.max(width + 8, Math.min(x + node.firstElementChild!.clientWidth, window.innerWidth - 8)) - node.offsetWidth
        : Math.min(x, window.innerWidth - width - 8);
      node.style.left = Math.max(8, left) + 'px';
      // Keep the first column under the pointer even if a long destination
      // list opens on hover. Only the new column needs to scroll.
      const height = desktop ? Math.max(270, node.firstElementChild!.scrollHeight + 10) : node.offsetHeight;
      const top = Math.max(8, Math.min(y, window.innerHeight - height - 8));
      node.style.top = top + 'px';
      node.style.setProperty('--ft-menu-room', Math.max(80, window.innerHeight - top - 18) + 'px');
    };
    fit();
    if (keyboard) {
      const first = (backTo.current && node.querySelector<HTMLButtonElement>('[data-branch="' + backTo.current + '"]'))
        || node.lastElementChild?.querySelector<HTMLButtonElement>('button:enabled');
      backTo.current = undefined;
      first?.focus({ preventScroll: true });
      if (node.scrollHeight > node.clientHeight) first?.scrollIntoView({ block: 'nearest' });
    }
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [x, y, page, keyboard]);
  useEffect(() => {
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      close();
      trigger.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [close, trigger]);

  function branch(p: Page, text: string) {
    return <button data-finger-control data-ft-button data-branch={p} aria-expanded={page === p || p === 'insert' && !!sub}
      onPointerEnter={e => { if (e.pointerType === 'mouse' && window.innerWidth > 640) open(p, false); }}
      onClick={() => open(p)}>{text}<ChevronRight size={15}/></button>;
  }
  return <div className="ft-step-menu" role="dialog" data-site-surface="popover" data-af-glass-optics="frosted"
    ref={root} aria-label={t('编辑指法', 'Edit finger trick')} onContextMenu={e => e.preventDefault()}
    onKeyDown={event => {
      const { key } = event;
      if (key === 'Escape') { close(); trigger.focus({ preventScroll: true }); }
      else if (key === 'ArrowLeft' && page) {
        backTo.current = page;
        open(sub ? 'insert' : undefined);
      }
      else if (key === 'ArrowRight') (event.target as HTMLElement).closest<HTMLButtonElement>('button[aria-expanded]')?.click();
      else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
        const group = (event.target as Element).closest('.ft-step-menu > div') ?? event.currentTarget;
        const buttons = [...group.querySelectorAll<HTMLButtonElement>('button:enabled')];
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = key === 'Home' ? 0 : key === 'End' ? buttons.length - 1
          : (index + (key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next]?.focus();
      } else return;
      event.preventDefault();
      event.stopPropagation();
    }}>
    {children({ page, sub, branch })}
  </div>;
}
