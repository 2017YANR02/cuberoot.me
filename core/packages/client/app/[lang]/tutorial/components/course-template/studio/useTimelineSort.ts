import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react';

type Gesture = { pointer: number; from: number; x: number; scroll: number; moved: boolean };
type Preview = { from: number; boundary: number; delta: number };

export function useTimelineSort(track: RefObject<HTMLDivElement | null>, scroll: RefObject<HTMLDivElement | null>,
  edges: number[], reset: boolean, commit: (from: number, boundary: number) => void) {
  const gesture = useRef<Gesture | null>(null);
  const frame = useRef(0);
  const [preview, setPreview] = useState<Preview>();
  const swallow = useRef(false);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const left = (index: number) => edges[index] ?? 0;
  function update(clientX: number) {
    const current = gesture.current;
    const pane = scroll.current;
    if (!current || !pane || !track.current) return;
    const delta = clientX - current.x + pane.scrollLeft - current.scroll;
    if (!current.moved && Math.abs(delta) < 4) return;
    current.moved = true;
    const x = clientX - track.current.getBoundingClientRect().left;
    let boundary = reset ? -1 : 0;
    while (boundary < edges.length - 1 && x >= (left(boundary) + left(boundary + 1)) / 2) boundary++;
    const result = { from: current.from, boundary, delta };
    setPreview(result);
    return result;
  }
  function cancel() {
    cancelAnimationFrame(frame.current);
    gesture.current = null;
    setPreview(undefined);
  }
  const sorting = !!preview;
  useEffect(() => {
    if (!sorting) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { swallow.current = true; cancel(); }
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [sorting]);

  function shift(i: number) {
    if (!preview) return 0;
    const { from, boundary, delta } = preview;
    const width = left(from + 1) - left(from);
    if (i === from) return Math.max(-left(from), Math.min(edges.at(-1)! - left(from + 1), delta));
    if (i > from && i < boundary) return -width;
    if (i < from && i >= boundary) return width;
    return 0;
  }
  function bind(index: number) {
    if (index === -1 && !reset) return {};
    return {
      'data-sortable': true,
      'data-dragging': preview?.from === index || undefined,
      style: preview ? { transform: `translateX(${shift(index)}px)` } : undefined,
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (event.button || !event.isPrimary || !scroll.current || !edges.length) return;
        swallow.current = false;
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = { pointer: event.pointerId, from: index, x: event.clientX, scroll: scroll.current.scrollLeft, moved: false };
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        if (gesture.current?.pointer !== event.pointerId) return;
        const { clientX } = event;
        cancelAnimationFrame(frame.current);
        const tick = () => {
          const pane = scroll.current;
          if (!pane || !update(clientX)) return;
          const { left, right } = pane.getBoundingClientRect();
          const previous = pane.scrollLeft;
          pane.scrollLeft += clientX < left + 28 ? -12 : clientX > right - 28 ? 12 : 0;
          if (pane.scrollLeft !== previous) frame.current = requestAnimationFrame(tick);
        };
        tick();
      },
      onPointerUp(event: PointerEvent<HTMLButtonElement>) {
        if (gesture.current?.pointer !== event.pointerId) return;
        const drop = update(event.clientX);
        cancel();
        if (!drop) return;
        swallow.current = true;
        // Reordering can replace the button under the pointer before click.
        const stop = (click: globalThis.MouseEvent) => {
          if (click.detail && track.current?.contains(click.target as Node)) {
            click.preventDefault(); click.stopPropagation();
          }
        };
        window.addEventListener('click', stop, true);
        window.setTimeout(() => window.removeEventListener('click', stop, true), 0);
        if (drop.boundary !== index && drop.boundary !== index + 1) commit(index, drop.boundary);
      },
      onClickCapture(event: MouseEvent) {
        if (event.detail && swallow.current) {
          event.stopPropagation();
          swallow.current = false;
        }
      },
      onLostPointerCapture(event: PointerEvent) {
        if (gesture.current?.pointer === event.pointerId) cancel();
      },
    };
  }
  const marker = preview && left(preview.boundary) - (preview.boundary > preview.from
    ? left(preview.from + 1) - left(preview.from) : 0);
  return { bind, marker, shift };
}
