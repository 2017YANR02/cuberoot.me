import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import ChatBubble from '@/components/ChatBubble';

const EDGE = 8;
const GAP = 12;

type BubbleAnchor =
  | { clientX: number; clientY: number; player?: never; targetStickers?: never }
  | { clientX?: never; clientY?: never; player: RefObject<AlgPlayerHandle | null>; targetStickers: readonly string[] };

export default function CornerAnswerBubble({ clientX, clientY, player, targetStickers, message }: BubbleAnchor & { message: string }) {
  const bubble = useRef<HTMLDivElement>(null);
  const [tail, setTail] = useState<'top' | 'bottom' | 'none'>('bottom');

  useLayoutEffect(() => {
    const note = bubble.current;
    const layer = note?.parentElement;
    if (!note || !layer) return;

    const position = () => {
      const bounds = layer.getBoundingClientRect();
      const anchor = targetStickers && player?.current?.getStickerAnchor?.(targetStickers);
      const x = (anchor?.x ?? clientX ?? bounds.left + bounds.width / 2) - bounds.left;
      const y = (anchor?.y ?? clientY ?? bounds.top) - bounds.top;
      const width = note.offsetWidth;
      const height = note.offsetHeight;
      const above = y - height - GAP >= EDGE || y >= bounds.height / 2;
      const top = above ? y - height - GAP : y + GAP;
      note.style.left = `${Math.max(EDGE, Math.min(x - width / 2, bounds.width - width - EDGE))}px`;
      note.style.top = `${Math.max(EDGE, Math.min(top, bounds.height - height - EDGE))}px`;
      setTail(player && !anchor ? 'none' : above ? 'bottom' : 'top');
    };

    position();
    const resize = new ResizeObserver(position);
    resize.observe(layer);
    resize.observe(note);
    const unsubscribe = player?.current?.subscribeRenderedView?.(position);
    return () => {
      resize.disconnect();
      unsubscribe?.();
    };
  }, [clientX, clientY, player, targetStickers]);

  return <ChatBubble ref={bubble} tail={tail} className="course-answer-bubble" data-course-answer-bubble
    style={player ? { width: 'max-content' } : undefined}>
    {message}
  </ChatBubble>;
}
