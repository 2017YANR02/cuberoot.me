import { useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import TutorialCubeCallout from '../../TutorialCubeCallout';
import { calloutTipOffset } from '../../tutorial-callout-position';
import { tr } from '@/i18n/tr';
import type { CalloutPosition, CalloutTail } from '../lesson';
import { bilingual as t } from './studio-model';

const arrows: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};

type DragOrigin = { canvas: DOMRect; tail: CalloutTail; x: number; y: number };

function dragOrigin(handle: HTMLElement): DragOrigin | undefined {
  const bubble = handle.closest<HTMLElement>('.chat-bubble');
  const canvas = handle.closest('.sim-stage')?.getBoundingClientRect();
  const tail = bubble?.dataset.tail;
  if (!bubble || !canvas?.width || !canvas.height || (tail !== 'left' && tail !== 'right' && tail !== 'top' && tail !== 'bottom')) return;
  // Use the rendered arrow, which can slide along the edge when text wraps.
  const arrow = bubble.querySelector('svg path')?.getBoundingClientRect();
  if (!arrow) return;
  const x = tail === 'left' ? arrow.left : tail === 'right' ? arrow.right : arrow.left + arrow.width / 2;
  const y = tail === 'top' ? arrow.top : tail === 'bottom' ? arrow.bottom : arrow.top + arrow.height / 2;
  return {
    canvas, tail,
    x: (x - canvas.left) / canvas.width,
    y: (y - canvas.top) / canvas.height,
  };
}

// Positions store the tip, so recompute it from the current box when switching sides.
export function positionWithTail(pane: HTMLElement | null, tail: CalloutTail, fallback?: CalloutPosition): CalloutPosition {
  const bubble = pane?.querySelector<HTMLElement>('.studio-bubble');
  const canvas = bubble?.closest('.sim-stage')?.getBoundingClientRect();
  if (!bubble || !canvas?.width || !canvas.height) return { x: fallback?.x ?? .5, y: fallback?.y ?? .2, tail };
  const bounds = bubble.getBoundingClientRect();
  const tip = calloutTipOffset(tail, bounds.width, bounds.height);
  return offset({ canvas, tail, x: (bounds.left + tip.x - canvas.left) / canvas.width,
    y: (bounds.top + tip.y - canvas.top) / canvas.height }, 0, 0);
}

function offset(origin: DragOrigin, dx: number, dy: number): CalloutPosition {
  return { tail: origin.tail, x: Math.max(0, Math.min(1, origin.x + dx / origin.canvas.width)),
    y: Math.max(0, Math.min(1, origin.y + dy / origin.canvas.height)) };
}

export default function StudioCallout({ message, position, targetStickers, player, paneRef, language, selected, onSelect, onMessage, onPosition }: {
  message: string; position?: CalloutPosition; targetStickers: readonly string[]; language: 'zh' | 'en'; selected: boolean;
  player: RefObject<AlgPlayerHandle | null>; paneRef: RefObject<HTMLDivElement | null>;
  onSelect: () => void; onMessage: (message: string, editGroup: symbol) => void; onPosition: (position: CalloutPosition) => void;
}) {
  const [pending, setPending] = useState<CalloutPosition>();
  const [editGroup, setEditGroup] = useState<symbol>();
  const editor = useRef<HTMLTextAreaElement>(null);
  const textButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const drag = useRef<{ id: number; x: number; y: number; origin: DragOrigin; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const label = tr(t('气泡文字', 'Callout text'));
  const lang = language === 'zh' ? 'zh-Hans' : 'en';

  useLayoutEffect(() => {
    const input = editor.current;
    if (editGroup && input) {
      input.focus({ preventScroll: true });
      input.setSelectionRange(input.value.length, input.value.length);
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      textButton.current?.focus({ preventScroll: true });
    }
  }, [editGroup]);

  function clearDrag() {
    drag.current = null;
    setPending(undefined);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    event.stopPropagation();
    if (event.button !== 0 || drag.current || event.target === editor.current) return;
    const origin = dragOrigin(event.currentTarget);
    if (!origin) return;
    suppressClick.current = false;
    // Preserve the text button as the click target when the pointer never turns into a drag.
    const target = event.target instanceof HTMLButtonElement ? event.target : event.currentTarget;
    target.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, origin, moved: false };
  }

  function handleMove(event: PointerEvent<HTMLDivElement>, commit = false) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    event.stopPropagation();
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    active.moved ||= Math.hypot(dx, dy) >= 4;
    if (active.moved) suppressClick.current = true;
    if (!commit) {
      if (active.moved) setPending(offset(active.origin, dx, dy));
      return;
    }
    clearDrag();
    if (active.moved) {
      onSelect();
      if (dx || dy) onPosition(offset(active.origin, dx, dy));
    }
  }

  return <TutorialCubeCallout className="studio-bubble" data-dragging={pending ? true : undefined}
    player={player} paneRef={paneRef} targetStickers={targetStickers}
    fixedPosition={pending ?? position} followRotation={false} preferBelowForLowerTarget keepInsideCanvas
    onPointerDown={startDrag} onPointerMove={handleMove} onPointerUp={event => handleMove(event, true)}
    onPointerCancel={clearDrag} onLostPointerCapture={clearDrag}>
    {editGroup ? <div className="studio-bubble-editor" lang={lang}>
      <span aria-hidden="true">{message || label}{'\u200b'}</span>
      <textarea ref={editor} className="studio-bubble-text studio-bubble-input" aria-label={label}
        placeholder={label} rows={1} value={message} onChange={event => onMessage(event.target.value, editGroup)}
        onBlur={() => setEditGroup(undefined)} onKeyDown={event => {
          if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          restoreFocus.current = true;
          setEditGroup(undefined);
        }} />
    </div> : <button ref={textButton} type="button" className="studio-bubble-text" aria-pressed={selected} lang={lang}
      onClick={event => {
        event.stopPropagation();
        if (event.detail && suppressClick.current) return;
        onSelect();
        setEditGroup(Symbol());
      }}
      onKeyDown={event => {
        const direction = arrows[event.key];
        const origin = dragOrigin(event.currentTarget);
        if (!direction || !origin) return;
        event.preventDefault();
        event.stopPropagation();
        const step = event.shiftKey ? 24 : 6;
        onPosition(offset(origin, direction[0] * step, direction[1] * step));
      }}>
      {message || label}
    </button>}
  </TutorialCubeCallout>;
}
