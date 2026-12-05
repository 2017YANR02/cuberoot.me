// @vitest-environment jsdom
import { act, createElement, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import ChatBubble, { type ChatBubbleTail } from '@/components/ChatBubble';

it('keeps the native bubble surface and updates only its decorative tail', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const ref = createRef<HTMLDivElement>();
  try {
    for (const tail of ['left', 'right', 'top', 'bottom', 'none'] satisfies ChatBubbleTail[]) {
      await act(async () => root.render(createElement(ChatBubble, { ref, tail, children: 'A message' })));
      expect(ref.current).toBe(host.firstElementChild);
      expect(ref.current?.dataset.tail).toBe(tail);
      expect(ref.current?.textContent).toBe('A message');
      expect(host.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(tail === 'none' ? 0 : 1);
    }
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
