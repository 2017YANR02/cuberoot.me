// @vitest-environment jsdom
import { act, createElement, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { TimerVideoReview } from '@/app/[lang]/timer/_components/TimerVideoReview';

const renderWorkspace = vi.hoisted(() => vi.fn((props: { timerSource: { switchSourceAction: ReactElement } }) => props.timerSource.switchSourceAction));
vi.mock('next/dynamic', () => ({ default: () => renderWorkspace }));
vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));

it.each([
  ['Use current scramble', 'R U'],
  ['Without scramble', ''],
])('imports with %s and releases a late camera grant after closing', async (choice, expected) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const stop = vi.fn();
  let grant!: (stream: MediaStream) => void;
  const getUserMedia = vi.fn(() => new Promise<MediaStream>(resolve => { grant = resolve; }));
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(TimerVideoReview, { scramble: 'R U' })));
    expect([...host.querySelectorAll('.timer-video-source-action')].map(button => button.textContent)).toEqual(['Record', 'Choose video']);
    expect(getUserMedia).not.toHaveBeenCalled();
    const file = new File(['local clip'], 'solve.mp4', { type: 'video/mp4' });
    const picker = host.querySelector('input')!;
    const choose = (label: string) => [...host.querySelectorAll('button')].find(button => button.textContent === label)!.click();
    const showPicker = vi.spyOn(picker, 'click');
    expect(host.querySelector('[role=switch]')?.getAttribute('aria-checked')).toBe('false');
    if (choice === 'Use current scramble') await act(async () => choose('Use current scramble'));
    await act(async () => choose('Choose video'));
    expect(showPicker).toHaveBeenCalledOnce();
    Object.defineProperty(picker, 'files', { value: [file] });
    await act(async () => { picker.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Video reconstruction');
    await act(async () => root.render(createElement(TimerVideoReview, { scramble: 'F' })));
    expect(renderWorkspace.mock.lastCall?.[0]).toMatchObject({
      mode: 'detector', timerSource: { file, scramble: expected, availableScramble: 'R U' },
    });
    expect(getUserMedia).not.toHaveBeenCalled();
    await act(async () => host.querySelector('button')!.click());
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Record');
    expect(getUserMedia).toHaveBeenCalledOnce();
  } finally {
    act(() => root.unmount());
    host.remove();
    grant?.({ getTracks: () => [{ stop }] } as unknown as MediaStream);
    await Promise.resolve();
    vi.unstubAllGlobals();
  }
  await vi.waitFor(() => expect(stop).toHaveBeenCalledOnce());
});

it.each([
  ['Record', 'R U', true],
  ['Record without scramble', '', false],
])('%s passes the selected scramble to the shared recorder', async (_label, expected, followsTimer) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn(() => Promise.reject(new Error('Unavailable'))) } });
  const rootElement = document.createElement('div');
  const root = createRoot(rootElement);
  const onTimedCapture = vi.fn();
  try {
    await act(async () => root.render(createElement(TimerVideoReview, { scramble: 'R U', onTimedCapture })));
    const sync = [...rootElement.querySelectorAll('button')].find(button => button.textContent === 'Sync with timer');
    expect(sync).toBeDefined();
    await act(async () => sync!.click());
    expect(onTimedCapture).toHaveBeenCalledExactlyOnceWith();
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
    if (followsTimer) await act(async () => rootElement.querySelector<HTMLButtonElement>('[role=switch]')!.click());
    await act(async () => rootElement.querySelector<HTMLButtonElement>('.timer-video-source-action')!.click());
    await act(async () => root.render(createElement(TimerVideoReview, { scramble: 'F', onTimedCapture })));
    expect(renderWorkspace.mock.lastCall?.[0]).toMatchObject({
      mode: 'record', timerSource: { scramble: expected, onTimedCapture: followsTimer ? onTimedCapture : undefined },
    });
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
