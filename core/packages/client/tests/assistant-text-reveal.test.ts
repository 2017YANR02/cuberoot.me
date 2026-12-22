// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useAssistantTextReveal } from '@/hooks/useAssistantTextReveal';

it('records the first painted prefix during continuous updates and the exact final answer', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const frames = new Map<number,FrameRequestCallback>();
  let id = 0;
  vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback) => { frames.set(++id,cb);return id; });
  vi.stubGlobal('cancelAnimationFrame',(n:number) => frames.delete(n));
  const paint = () => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(cb => cb(performance.now()));
  };
  const seen = vi.fn();
  const root = createRoot(document.createElement('div'));
  function View({text,complete}:{text:string;complete:boolean}) {
    return useAssistantTextReveal(text,true,'turn',seen,complete);
  }
  const render = (text:string,complete=false) => act(()=>root.render(createElement(View,{text,complete})));
  try {
    await render('a');
    paint();
    await render('ab');
    paint();
    expect(seen.mock.calls).toEqual([['turn','a']]);
    await render('abc',true);
    paint();
    paint();
    expect(seen.mock.calls).toEqual([['turn','a'],['turn','abc']]);
  } finally {
    await act(()=>root.unmount());
    vi.unstubAllGlobals();
  }
});
