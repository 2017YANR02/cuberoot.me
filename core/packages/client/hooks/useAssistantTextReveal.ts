'use client';
import { useEffect, useRef } from 'react';

/** Show the real streamed prefix immediately. Notify after a paint, with no simulated typing queue. */
export function useAssistantTextReveal(text: string, animate: boolean, id?: string, onComplete?: (id: string, text: string) => void, complete = true) {
  // Do not cancel the first paint on every new streaming token. Capture the
  // prefix at the first frame, then acknowledge the exact final answer separately.
  const latest = useRef(text);
  useEffect(() => { latest.current = text; }, [text]);
  const paintKey = complete ? text : !!text.trim();
  useEffect(() => {
    if (!id || !onComplete || paintKey === false) return;
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      const painted = latest.current;
      second = window.requestAnimationFrame(() => onComplete(id, painted));
    });
    return () => { window.cancelAnimationFrame(first); window.cancelAnimationFrame(second); };
  }, [paintKey, animate, id, onComplete, complete]);
  return text;
}
