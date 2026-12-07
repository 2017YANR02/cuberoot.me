import { useEffect, useRef, type RefObject } from 'react';
import type { AssistantTurn } from '@/components/SiteAssistantDialog';
import { turnSearchKey, type AssistantMessageLocation } from '@/lib/assistant-message-search';

export function useAssistantSearchJump(
  target: AssistantMessageLocation | undefined, turns: AssistantTurn[],
  messages: RefObject<HTMLDivElement | null>, follow: RefObject<boolean>,
) {
  const lastJump = useRef<AssistantMessageLocation | undefined>(undefined);
  // Old local turns can share a timestamp. Prefer the exact row from the results.
  const hinted = target && turns[target.index];
  const index = !target ? -1 : hinted && turnSearchKey(hinted, target.index) === target.key
    ? target.index : turns.findIndex((turn, i) => turnSearchKey(turn, i) === target.key);

  useEffect(() => {
    const log = messages.current;
    if (!log || !target || index < 0 || lastJump.current === target) return;
    follow.current = false;
    let highlighted: HTMLElement | undefined;
    let addedTabIndex = false;
    let timer: number;
    const clearHighlight = () => {
      if (!highlighted) return;
      delete highlighted.dataset.searchHighlight;
      if (addedTabIndex) highlighted.removeAttribute('tabindex');
    };
    const jump = () => {
      const turn = log.querySelectorAll<HTMLElement>('.site-assistant-turn')[index];
      const message = turn?.querySelector<HTMLElement>(`[data-assistant-message="${target.role}"]`)
        ?? (target.role === 'user' ? turn?.querySelector<HTMLElement>('.site-assistant-edit textarea') : null);
      if (!message) return;
      observer.disconnect();
      const phrase = target.match.toLowerCase();
      highlighted = Array.from(message.querySelectorAll<HTMLElement>('p,li,td,th,pre,h1,h2,h3,h4,h5,h6'))
        .find(el => el.textContent?.replace(/\s+/g, ' ').toLowerCase().includes(phrase)) ?? message;
      for (let details = highlighted.closest('details'); details; details = details.parentElement?.closest('details') ?? null) details.open = true;
      highlighted.dataset.searchHighlight = 'true';
      addedTabIndex = !highlighted.hasAttribute('tabindex') && highlighted.tagName !== 'TEXTAREA';
      if (addedTabIndex) highlighted.tabIndex = -1;
      highlighted.focus({ preventScroll: true });
      follow.current = false;
      const sectionNav = message.closest('.assistant-answer-block')?.querySelector<HTMLElement>('.assistant-section-nav');
      const top = log.getBoundingClientRect().top + log.clientTop
        + parseFloat(getComputedStyle(log).paddingTop) + (sectionNav?.offsetHeight ?? 0);
      log.scrollBy({ top: highlighted.getBoundingClientRect().top - top, behavior: 'instant' });
      lastJump.current = target;
      timer = window.setTimeout(clearHighlight, 1800);
    };
    const observer = new MutationObserver(jump);
    const frame = requestAnimationFrame(() => {
      observer.observe(log, { childList: true, subtree: true });
      jump();
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.clearTimeout(timer);
      clearHighlight();
    };
  }, [target, index, messages, follow]);
}
