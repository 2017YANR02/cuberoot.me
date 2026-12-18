import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { StageTimelineItem } from './studio-stage-timeline';

export type MoveRange = { first: number; last: number };

export function useMoveSelection(track: RefObject<HTMLDivElement | null>, scroller: RefObject<HTMLDivElement | null>,
  edges: number[], items: readonly StageTimelineItem[], select: (range: MoveRange) => void) {
  const anchor = useRef<{ from: number; x: number; pointer: number } | null>(null);
  const frame = useRef(0);
  const ignoreClick = useRef(false);
  const [preview, setPreview] = useState<MoveRange>();
  function cancel() {
    anchor.current = null;
    cancelAnimationFrame(frame.current);
    setPreview(undefined);
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function rangeAt(x: number) {
    const start = anchor.current;
    if (!start || !track.current || !edges.length) return;
    const offset = x - track.current.getBoundingClientRect().left;
    const cell = edges.findIndex(edge => edge >= offset);
    let to = cell < 0 ? items.length - 1 : Math.max(0, cell - 1);
    while (to !== start.from && items[to]?.kind !== 'move') to += Math.sign(start.from - to);
    return { first: Math.min(start.from, to), last: Math.max(start.from, to) };
  }
  function bind(index: number) {
    return {
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (event.button || !event.isPrimary) return;
        ignoreClick.current = false;
        anchor.current = { pointer: event.pointerId, from: index, x: event.clientX };
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        if (event.pointerId !== anchor.current?.pointer || Math.abs(event.clientX - anchor.current.x) < 4) return;
        cancelAnimationFrame(frame.current);
        const x = event.clientX;
        function update() {
          const pane = scroller.current;
          if (!pane || !anchor.current) return;
          setPreview(rangeAt(x));
          const rect = pane.getBoundingClientRect();
          const previous = pane.scrollLeft;
          pane.scrollLeft += x < rect.left + 20 ? -10 : x > rect.right - 20 ? 10 : 0;
          if (previous !== pane.scrollLeft) frame.current = requestAnimationFrame(update);
        }
        update();
      },
      onPointerUp(event: PointerEvent<HTMLButtonElement>) {
        if (event.pointerId !== anchor.current?.pointer) return;
        const range = rangeAt(event.clientX);
        if (range && (range.first !== range.last || Math.abs(event.clientX - anchor.current.x) >= 4)) {
          select(range);
          ignoreClick.current = true;
        }
        cancel();
      },
      onClickCapture(event: React.MouseEvent) {
        if (event.detail && ignoreClick.current) { ignoreClick.current = false; event.stopPropagation(); }
      },
      onLostPointerCapture: cancel,
      onKeyDown(event: React.KeyboardEvent) {
        if (event.key === 'Escape') cancel();
      },
    };
  }
  return { bind, preview };
}
