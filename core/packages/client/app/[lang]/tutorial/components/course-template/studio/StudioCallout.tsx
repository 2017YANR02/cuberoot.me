import { useRef, useState, type PointerEvent, type RefObject } from 'react';
import { GripVertical } from '@app-foundation/icons/lucide';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import TutorialCubeCallout from '../../TutorialCubeCallout';
import { calloutTipOffset } from '../../tutorial-callout-position';
import type { CalloutPosition, CalloutTail, Text } from '../lesson';
import { bilingual as t } from './studio-model';
import { InlineCopy, StudioIconButton } from './StudioProperties';

const arrows: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};

type DragOrigin = { canvas: DOMRect; tail: CalloutTail; x: number; y: number };

function dragOrigin(handle: HTMLButtonElement): DragOrigin | undefined {
  const bubble = handle.closest<HTMLElement>('.chat-bubble');
  const canvas = handle.closest('.sim-stage')?.getBoundingClientRect();
  const tail = bubble?.dataset.tail;
  if (!bubble || !canvas?.width || !canvas.height || (tail !== 'left' && tail !== 'right' && tail !== 'top' && tail !== 'bottom')) return;
  const bounds = bubble.getBoundingClientRect();
  const tip = calloutTipOffset(tail, bounds.width, bounds.height);
  return {
    canvas, tail,
    x: (bounds.left + tip.x - canvas.left) / canvas.width,
    y: (bounds.top + tip.y - canvas.top) / canvas.height,
  };
}

function offset(origin: DragOrigin, dx: number, dy: number): CalloutPosition {
  return { tail: origin.tail, x: Math.max(0, Math.min(1, origin.x + dx / origin.canvas.width)),
    y: Math.max(0, Math.min(1, origin.y + dy / origin.canvas.height)) };
}

export default function StudioCallout({ message, position, targetStickers, player, paneRef, language, onMessage, onPosition }: {
  message: Text; position?: CalloutPosition; targetStickers: readonly string[]; language: 'zh' | 'en';
  player: RefObject<AlgPlayerHandle | null>; paneRef: RefObject<HTMLDivElement | null>;
  onMessage: (message: Text) => void; onPosition: (position: CalloutPosition) => void;
}) {
  const [pending, setPending] = useState<CalloutPosition>();
  const drag = useRef<{ id: number; x: number; y: number; origin: DragOrigin } | null>(null);

  function handleMove(event: PointerEvent<HTMLButtonElement>, commit = false) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    if (!commit) {
      setPending(dx || dy ? offset(active.origin, dx, dy) : undefined);
      return;
    }
    drag.current = null;
    setPending(undefined);
    if (dx || dy) onPosition(offset(active.origin, dx, dy));
  }

  return <TutorialCubeCallout className="studio-bubble" player={player} paneRef={paneRef} targetStickers={targetStickers}
    fixedPosition={pending ?? position} followRotation={false} preferBelowForLowerTarget keepInsideCanvas
    onPointerDown={event => event.stopPropagation()}>
    <StudioIconButton className="studio-bubble-grip" label={t('拖动气泡（也可用方向键）', 'Drag callout or use arrow keys')}
      onPointerDown={event => {
        if (event.button !== 0 || drag.current) return;
        const origin = dragOrigin(event.currentTarget);
        if (!origin) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, origin };
      }} onPointerMove={handleMove} onPointerUp={event => handleMove(event, true)}
      onLostPointerCapture={() => { drag.current = null; setPending(undefined); }}
      onKeyDown={event => {
        const direction = arrows[event.key];
        const origin = dragOrigin(event.currentTarget);
        if (!direction || !origin) return;
        event.preventDefault();
        event.stopPropagation();
        const step = event.shiftKey ? 24 : 6;
        onPosition(offset(origin, direction[0] * step, direction[1] * step));
      }}>
      <GripVertical size={16} aria-hidden="true" />
    </StudioIconButton>
    <InlineCopy label={t('镜头气泡', 'Scene bubble')} value={message} language={language} onChange={onMessage} />
  </TutorialCubeCallout>;
}
