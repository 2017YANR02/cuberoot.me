import { CalloutText, toggleMark } from '../CalloutText';
import { useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { Tooltip } from '@/components/Tooltip';
import TutorialCubeCallout from '../../TutorialCubeCallout';
import { tr } from '@/i18n/tr';
import type { CalloutCopy, CalloutMark, CalloutPosition, CalloutTail } from '../lesson';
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

// Changing the preferred side must leave the actual apex in place.
export function positionWithTail(pane: HTMLElement | null, tail?: CalloutTail, fallback?: CalloutPosition): CalloutPosition {
  const bubble = pane?.querySelector<HTMLElement>('.studio-bubble[data-selected]');
  const origin = bubble && dragOrigin(bubble);
  const tip = fallback?.tail ? fallback : origin ? offset(origin, 0, 0) : fallback;
  return { x: tip?.x ?? .5, y: tip?.y ?? .2, tail: tail ?? tip?.tail ?? 'bottom' };
}

function offset(origin: DragOrigin, dx: number, dy: number): CalloutPosition {
  return { tail: origin.tail, x: Math.max(0, Math.min(1, origin.x + dx / origin.canvas.width)),
    y: Math.max(0, Math.min(1, origin.y + dy / origin.canvas.height)) };
}

export default function StudioCallout({ message, editOnCreate, tone, position, followSticker, marks, onMarks, onHover, onMore, picking, onPick, targetStickers, player, paneRef, language, selected, onSelect, onMessage, onPosition }: {
  editOnCreate: boolean;
  tone?: CalloutCopy['tone']; followSticker?: string; marks?: CalloutMark[];
  onMarks: (marks: CalloutMark[]) => void;
  onHover: (sticker?: string) => void;
  onMore: () => void;
  picking: boolean;
  onPick: () => void;
  message: string; position?: CalloutPosition; targetStickers: readonly string[]; language: 'zh' | 'en'; selected: boolean;
  player: RefObject<AlgPlayerHandle | null>; paneRef: RefObject<HTMLDivElement | null>;
  onSelect: () => void; onMessage: (message: string, editGroup: symbol) => void; onPosition: (position?: CalloutPosition, sticker?: string) => void;
}) {
  const [snapped, setSnapped] = useState<string>();
  const [range, setRange] = useState<{ start: number; end: number }>();
  const [pending, setPending] = useState<CalloutPosition>();
  const [editGroup, setEditGroup] = useState<symbol | undefined>(() => editOnCreate ? Symbol() : undefined);
  const selectPlaceholder = useRef(editOnCreate);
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
      const focusText = () => {
        input.focus({ preventScroll: true });
        input.setSelectionRange(selectPlaceholder.current ? 0 : input.value.length, input.value.length);
        selectPlaceholder.current = false;
      };
      // A new callout is invisible until its parent measures and places it.
      if (selectPlaceholder.current) {
        const frame = requestAnimationFrame(focusText);
        return () => cancelAnimationFrame(frame);
      }
      focusText();
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      textButton.current?.focus({ preventScroll: true });
    }
  }, [editGroup]);

  function clearDrag() {
    setSnapped(undefined); onHover();
    drag.current = null;
    setPending(undefined);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    event.stopPropagation();
    if (event.button !== 0 || drag.current || event.target === editor.current
      || (event.target as HTMLElement).closest('.studio-copy-tools')) return;
    const origin = dragOrigin(event.currentTarget);
    if (!origin) return;
    event.preventDefault();
    suppressClick.current = false;
    // Preserve the text button as the click target when the pointer never turns into a drag.
    const target = (event.target as HTMLElement).closest('button') ?? event.currentTarget;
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
    const point = offset(active.origin, dx, dy);
    const hit = active.moved && !event.shiftKey ? nearest(active.origin.canvas, point) : undefined;
    if (!commit) {
      if (active.moved) {
        setPending(point); setSnapped(hit); onHover(hit);
      }
      return;
    }
    clearDrag();
    if (active.moved) {
      onSelect();
      if (hit) onPosition(undefined, hit);
      else if (dx || dy) onPosition(point);
    }
  }

  function nearest(canvas: DOMRect, point: CalloutPosition) {
    const near = { x: canvas.left + point.x * canvas.width, y: canvas.top + point.y * canvas.height };
    return player.current?.getStickerAnchor?.([], { near })?.sticker;
  }
  const bound = pending ? snapped : followSticker;
  const styles = [
    ['bold', t('加粗', 'Bold')], ['formula', t('公式', 'Algorithm')],
    ['accent', t('橙色', 'Orange')], ['blue', t('蓝色', 'Blue')], ['green', t('绿色', 'Green')],
  ] as const;
  function switchAnchor() {
    if (picking) { onPick(); return; }
    const handle = textButton.current ?? editor.current;
    const origin = handle && dragOrigin(handle);
    if (!origin) return;
    const point = offset(origin, 0, 0);
    if (bound) onPosition(point);
    else {
      const hit = nearest(origin.canvas, point);
      if (hit) onPosition(undefined, hit);
      else if (targetStickers.length === 1) onPosition(undefined, targetStickers[0]);
      else onPick();
    }
  }

  return <TutorialCubeCallout className="studio-bubble" data-tone={tone} data-dragging={pending ? true : undefined}
    player={player} paneRef={paneRef} targetStickers={targetStickers}
    data-selected={selected || undefined} followSticker={bound} fixedPosition={bound ? undefined : pending ?? position} followRotation={false} preferBelowForLowerTarget keepInsideCanvas
    onPointerDown={startDrag} onPointerMove={handleMove} onPointerUp={event => handleMove(event, true)}
    onPointerCancel={clearDrag} onLostPointerCapture={clearDrag}>
    {(selected || pending) && <Tooltip disabled={!!pending}
      content={tr(t('拖动尖角吸附色块，按住 Shift 自由定位', 'Drag to snap to a sticker. Hold Shift for a fixed tip.'))}>
      {tip => <span {...tip} className="studio-tip-handle" />}
    </Tooltip>}
    {pending && <span className="studio-copy-tools studio-drag-tip">
      {tr(t('按住 Shift 自由定位', 'Hold Shift to position freely'))}
    </span>}
    {selected && !pending && <div className="studio-copy-tools" data-site-surface="popover"
      onPointerDown={event => { event.stopPropagation(); event.preventDefault(); }}>
      {editGroup && range ? styles.map(([kind, name]) => <Tooltip key={kind} content={tr(name)}>{tip =>
        <button {...tip} type="button" aria-label={tr(name)} className={'studio-copy-tool tutorial-copy-' + kind}
        onClick={() => {
          const input = editor.current;
          if (!input || input.selectionStart >= input.selectionEnd) return;
          onMarks(toggleMark(marks ?? [], { start: input.selectionStart, end: input.selectionEnd, kind }));
          setEditGroup(undefined); setRange(undefined);
        }}>{kind === 'bold' ? 'B' : kind === 'formula' ? tr(name) : 'A'}</button>}</Tooltip>)
        : <Tooltip content={tr(picking ? t('取消选择', 'Cancel picking') : bound
          ? t('点击固定在当前位置', 'Click to pin here') : t('点击跟随色块', 'Click to follow a sticker'))}>{tip =>
          <button {...tip} className="studio-copy-tool" type="button" onClick={switchAnchor} aria-pressed={picking}>
            {tr(picking ? t('请点选色块', 'Pick a sticker') : bound
              ? t('跟随色块', 'Following sticker') : t('固定位置', 'Fixed position'))}</button>
        }</Tooltip>}
      <button className="studio-copy-tool" type="button" onClick={onMore} aria-label={tr(t('更多气泡设置', 'More callout settings'))}>…</button>
    </div>}
    {editGroup ? <div className="studio-bubble-editor" lang={lang}>
      <span aria-hidden="true">{message || label}{'\u200b'}</span>
      <textarea ref={editor} className="studio-bubble-text studio-bubble-input" aria-label={label}
        placeholder={label} rows={1} value={message} onChange={event => {
          if (event.currentTarget.selectionStart === event.currentTarget.selectionEnd) setRange(undefined);
          onMessage(event.target.value, editGroup);
        }}
        onSelect={event => {
          const input = event.currentTarget;
          setRange(input.selectionEnd > input.selectionStart ? { start: input.selectionStart, end: input.selectionEnd } : undefined);
        }}
        onBlur={() => { setEditGroup(undefined); setRange(undefined); }} onKeyDown={event => {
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
      <CalloutText value={message || label} marks={marks} />
    </button>}
  </TutorialCubeCallout>;
}
