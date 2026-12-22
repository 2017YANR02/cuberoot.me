// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useAssistantProvider } from '@/hooks/useAssistantProvider';
import { sessionFetch } from '@/lib/session-fetch';

vi.mock('@/lib/session-fetch', () => ({ sessionFetch: vi.fn() }));
const fetcher = vi.mocked(sessionFetch);
let host: HTMLDivElement, root: Root, state: ReturnType<typeof useAssistantProvider>;
function View({ active }: { active: boolean }) { state = useAssistantProvider(active); return createElement('span', null, state.provider); }
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  fetcher.mockReset();
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

it('keeps discovery separate from chat and removes OpenAI when eligibility changes', async () => {
  fetcher.mockResolvedValueOnce(Response.json({ providers: ['bailian', 'openai'] }));
  await act(async () => root.render(createElement(View, { active: true })));
  expect(fetcher.mock.calls[0][0]).toMatch(/\/site-assistant\/providers$/);
  expect(fetcher.mock.calls[0][1]).toMatchObject({ cache: 'no-store' });
  expect(state!.provider).toBe('openai'); expect(state!.openaiAvailable).toBe(true);
  await act(async () => state!.setProvider('bailian'));
  fetcher.mockResolvedValueOnce(Response.json({ providers: ['bailian', 'openai'] }));
  await act(async () => window.dispatchEvent(new Event('focus')));
  expect(state!.provider).toBe('bailian');
  await act(async () => state!.setProvider('openai'));
  expect(host.textContent).toBe('openai');
  fetcher.mockResolvedValueOnce(Response.json({ providers: ['bailian'] }));
  await act(async () => window.dispatchEvent(new Event('focus')));
  expect(host.textContent).toBe('bailian'); expect(state!.openaiAvailable).toBe(false);
});
it('sends a confirmed Bailian selection without blocking on a focus refresh', async () => {
  fetcher.mockResolvedValueOnce(Response.json({providers:['bailian','openai']}));
  await act(async () => root.render(createElement(View, { active: true })));
  await act(async () => state.setProvider('bailian'));
  let resolve!: (response: Response) => void;
  fetcher.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  await act(async () => window.dispatchEvent(new Event('focus')));
  const sent = vi.fn();
  const sending = state.providerForSend().then(sent);
  await Promise.resolve();
  expect(sent).toHaveBeenCalledWith('bailian');
  await act(async () => resolve(Response.json({providers:['bailian']})));
  await sending;
});
it('does not query while inactive and fails closed on discovery errors', async () => {
  await act(async () => root.render(createElement(View, { active: false })));
  expect(fetcher).not.toHaveBeenCalled();
  fetcher.mockRejectedValueOnce(new Error('network unavailable'));
  await act(async () => root.render(createElement(View, { active: true })));
  expect(state!.provider).toBe('bailian'); expect(state!.openaiAvailable).toBe(false);
});
it('uses the regional default for a first send while discovery is pending', async () => {
  let resolve!: (response: Response) => void;
  fetcher.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  await act(async () => root.render(createElement(View, { active: true })));
  const provider = state.providerForSend();
  await act(async () => resolve(Response.json({ providers: ['openai', 'bailian', 'deepseek'] })));
  expect(await provider).toBe('openai');
  await act(async () => state.setProvider('deepseek'));
  expect(await state.providerForSend()).toBe('deepseek');
});

it('cancels metadata work on close and ignores a late response', async () => {
  let resolve!: (response: Response) => void;
  fetcher.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  await act(async () => root.render(createElement(View, { active: true })));
  const signal = fetcher.mock.calls[0][1]?.signal;
  await act(async () => root.render(createElement(View, { active: false })));
  expect(signal?.aborted).toBe(true);
  await act(async () => resolve(Response.json({ providers: ['openai'] })));
  expect(state!.openaiAvailable).toBe(false);
});

it('ignores stale eligibility across a network change and selects the configured domestic model', async () => {
  let resolveOld!: (response: Response) => void;
  fetcher.mockResolvedValueOnce(Response.json({providers:['openai','deepseek']}));
  await act(async () => root.render(createElement(View, {active:true})));
  fetcher.mockImplementationOnce(() => new Promise(done => {resolveOld = done;}));
  await act(async () => window.dispatchEvent(new Event('focus')));
  expect(state.openaiAvailable).toBe(false);
  const sending = state.providerForSend();
  fetcher.mockResolvedValueOnce(Response.json({providers:['deepseek']}));
  await act(async () => window.dispatchEvent(new Event('online')));
  await act(async () => resolveOld(Response.json({providers:['openai']})));
  expect(await sending).toBe('deepseek');
  expect(state.providers).toEqual(['deepseek']);
});

it('drops previously confirmed overseas providers when refresh fails',async()=>{
  fetcher.mockResolvedValueOnce(Response.json({providers:['openai','deepseek']}));
  await act(async()=>root.render(createElement(View,{active:true})));
  fetcher.mockRejectedValueOnce(new Error('unavailable'));
  await act(async()=>window.dispatchEvent(new Event('online')));
  expect(state.providers).toEqual([]);
  expect(await state.providerForSend()).toBe('bailian');
});
