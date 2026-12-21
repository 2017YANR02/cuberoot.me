// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RecordPushController, type RecordPushPort } from '../inbox-push';
import { guestCompetitionChange } from '../guest-competition-settings';
import { GuestCompetitionPreferences } from './GuestCompetitionPreferences';

const stored = new Map<string, string>();
const authorize = vi.fn(async () => true);
const request = vi.fn<RecordPushPort['request']>();
const status = async () => ({ configured: true, enabled: true, clientId: 'test' });
const start = vi.fn(status);
const controller = () => new RecordPushController({
  storage: {
    getItem: async key => stored.get(key) ?? null,
    setItem: async (key, value) => { stored.set(key, value); },
    removeItem: async key => { stored.delete(key); },
  },
  authorize, status, start, request, stop: async () => {},
  appId: async () => 'test', identity: () => ({ installationId: 'test', secret: 'fake' }),
});
let container: HTMLDivElement;
let root: Root;
const toggle = () => container.querySelector<HTMLButtonElement>('[role="switch"]')!;
const show = () => act(async () => root.render(<GuestCompetitionPreferences language="en" />));

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })));
  container = document.createElement('div');
  root = createRoot(container);
  stored.clear();
  request.mockResolvedValue({ enabled: true });
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('keeps unreadable preferences distinct from first launch and lets the user retry', async () => {
  const denied = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });
  const push = controller();
  await push.prepareLaunch();
  await push.sync(null);
  expect(authorize).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();
  await show();
  expect(container.querySelector('[role="alert"]')).not.toBeNull();
  denied.mockRestore();
  await act(async () => container.querySelector('button')!.click());
  expect(toggle().getAttribute('aria-checked')).toBe('true');
});

it('honors an unsaved opt-out across remounts and syncs, then retries the same choice', async () => {
  const push = controller();
  await push.sync(null);
  await show();
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  const changed = vi.fn();
  window.addEventListener(guestCompetitionChange, changed, { once: true });
  await act(async () => toggle().click());
  expect(changed).toHaveBeenCalledOnce();
  await push.sync(null);
  expect(request.mock.lastCall?.[0]).toBe('DELETE');
  await act(async () => root.render(null));
  await show();
  expect(toggle().getAttribute('aria-checked')).toBe('false');
  expect(container.querySelector('[role="alert"]')).not.toBeNull();
  full.mockRestore();
  await act(async () => Array.from(container.querySelectorAll('button')).find(b => b.textContent === 'Retry')!.click());
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(JSON.parse(localStorage.getItem('guest-competition-preferences')!).enabled).toBe(false);
});

it('does not start the SDK or bind a guest after an opt-out during configuration', async () => {
  let resolve!: (result: { enabled: boolean }) => void;
  request.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const push = controller();
  await show();
  const first = push.sync(null);
  await vi.waitFor(() => expect(request).toHaveBeenCalledOnce());
  await act(async () => toggle().click());
  const second = push.sync(null);
  resolve({ enabled: true });
  await Promise.all([first, second]);
  expect(start).not.toHaveBeenCalled();
  expect(request.mock.calls.map(([method]) => method)).toEqual(['GET']);
});
