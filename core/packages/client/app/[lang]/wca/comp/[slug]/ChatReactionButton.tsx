import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePopoverDismiss } from '@cuberoot/timer-ui/popover-dismiss';
import { usePopoverPosition } from '@cuberoot/timer-ui/popover-position';
import { useT } from '@/hooks/useT';
import { authHeaders } from '@/lib/admin-api';
import { resolveAccountAvatar } from '@/lib/account-avatar';
import { displayCuberName } from '@/lib/cuber-name-display';
import type { ReactionCount } from './chat-state';

type Person = { name: string | null; avatarUrl?: string | null; avatarPreset?: string | null; mine: boolean };
type People = { people: Person[]; next: string | null };

interface Props {
  row: ReactionCount;
  messageId: string;
  url: string;
  preview: boolean;
  isZh: boolean;
  disabled: boolean;
  active: boolean;
  onReact: () => void;
  children: ReactNode;
}

export function ChatReactionButton({ row, messageId, url, preview, isZh, disabled, active, onReact, children }: Props) {
  const t = useT();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const [shown, setShown] = useState(false);
  const [page, setPage] = useState<People>();
  const [after, setAfter] = useState('');
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const open = shown && active && !disabled;
  const cancel = () => clearTimeout(timer.current);
  function close() {
    cancel();
    setShown(false);
    setPage(undefined);
    setError(false);
    setAfter('');
  }
  function leave() {
    cancel();
    timer.current = setTimeout(close, 160);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (!active || disabled) close(); }, [active, disabled]);
  usePopoverDismiss(open, close, panel, trigger);
  const style = usePopoverPosition({ open, triggerRef: trigger, panelRef: panel, align: 'center', side: 'top',
    contentKey: error ? 'error' : page?.people.length ?? 'loading' });

  useEffect(() => {
    if (!open) return;
    const scroll = (event: Event) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) close();
    };
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('blur', close);
    return () => {
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('blur', close);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load(): Promise<People> {
      if (process.env.NODE_ENV === 'development' && preview) {
        const demo = await import('./chat-preview');
        return { people: demo.previewReactors(messageId, row.reaction), next: null };
      }
      const params = new URLSearchParams({ reaction: row.reaction });
      const broadcast = messageId.startsWith('[');
      if (broadcast) params.set('target', messageId);
      if (after) params.set('after', after);
      const res = await fetch(url + '/' + (broadcast ? 'broadcast' : messageId) + '/reaction?' + params, {
        signal, cache: 'no-store', headers: authHeaders(false),
      });
      if (!res.ok) throw new Error();
      return res.json();
    }
    setError(false);
    load().then(result => {
      if (!signal.aborted) setPage(previous => after && previous
        ? { ...result, people: [...previous.people, ...result.people] } : result);
    }).catch(() => { if (!signal.aborted) setError(true); });
    return () => controller.abort();
  }, [open, messageId, url, row.reaction, after, retry, preview]);

  return <>
    <button className="comp-chat-reaction" ref={trigger} type="button" aria-pressed={row.mine} aria-controls={open ? id : undefined}
      aria-expanded={open} disabled={disabled}
      onPointerEnter={e => {
        if (e.pointerType !== 'mouse') return;
        cancel();
        timer.current = setTimeout(() => setShown(true), 230);
      }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') leave(); }}
      onPointerDown={e => {
        cancel();
        suppressClick.current = false;
        if (!e.isPrimary || e.pointerType === 'mouse') return;
        touch.current = { x: e.clientX, y: e.clientY };
        timer.current = setTimeout(() => {
          suppressClick.current = true;
          setShown(true);
        }, 450);
      }}
      onPointerMove={e => {
        const start = touch.current;
        if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) < 9) return;
        touch.current = null;
        suppressClick.current = true;
        close();
      }}
      onPointerUp={() => { touch.current = null; cancel(); }}
      onPointerCancel={() => { touch.current = null; cancel(); }}
      onContextMenu={e => e.preventDefault()}
      onFocus={e => { if (!touch.current && e.currentTarget.matches(':focus-visible')) setShown(true); }}
      onBlur={e => { if (!panel.current?.contains(e.relatedTarget)) close(); }}
      onKeyDown={e => {
        if (open && e.key === 'Escape') { e.stopPropagation(); close(); }
        if (open && e.key === 'ArrowDown') { e.preventDefault(); panel.current?.focus({ preventScroll: true }); }
      }}
      onClick={e => {
        if (suppressClick.current && e.detail !== 0) { e.preventDefault(); return; }
        close();
        onReact();
      }}>
      <span>{row.reaction}</span>{row.count}{children}
    </button>
    {open && createPortal(<div ref={panel} id={id} className="comp-chat-reactors" style={style}
      data-site-surface="popover" data-af-glass-optics="frosted" role="group" tabIndex={-1}
      aria-label={t(`用 ${row.reaction} 回应的人`, `Reacted with ${row.reaction}`)}
      onPointerEnter={cancel} onPointerLeave={e => { if (e.pointerType === 'mouse') leave(); }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== trigger.current) close(); }}
      onKeyDown={e => {
        if (e.key === 'Escape') { e.stopPropagation(); trigger.current?.focus({ preventScroll: true }); close(); }
      }}>
      <div>
        {page?.people.map((person, index) => <div key={index} className="comp-chat-reactor">
          <img src={resolveAccountAvatar(person.avatarUrl, person.avatarPreset).src} alt="" width={24} height={24} />
          <span>{person.mine ? t('我', 'Me') : displayCuberName(person.name || t('未命名用户', 'Unnamed user'), isZh)}</span>
        </div>)}
        {error ? <button className="comp-chat-reactors-action" type="button" onClick={() => setRetry(n => n + 1)}>{t('点击重试', 'Retry')}</button>
          : !page || page.next === after ? <small>{t('加载中…', 'Loading…')}</small>
          : page.next ? <button className="comp-chat-reactors-action" type="button" onClick={() => setAfter(page.next!)}>{t('更多', 'More')}</button>
          : !page.people.length && <small>{t('暂无回应', 'No reactions')}</small>}
      </div>
    </div>, document.body)}
  </>;
}
