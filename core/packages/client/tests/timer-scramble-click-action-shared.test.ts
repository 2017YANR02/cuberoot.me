// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { timerScrambleClickEffect } from '@cuberoot/shared/timer';
import { TimerScrambleClickActionSetting, TimerScrambleStrip, shouldIgnoreTimerTarget } from '@cuberoot/timer-ui';

describe('shared scramble click action setting', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
  });

  it('renders the canonical bilingual options and emits the selected action', () => {
    const onChange = vi.fn();
    act(() => root.render(createElement(TimerScrambleClickActionSetting, {
      localize: (copy) => copy.en,
      onChange,
      value: 'copy',
    })));

    const row = host.querySelector('[data-setting-id="settings.appearance.scramble-click-action"]');
    const trigger = host.querySelector<HTMLButtonElement>('.compact-select-trigger')!;
    expect(row?.textContent).toContain('Scramble click action');
    expect(trigger.getAttribute('aria-label')).toBe('Scramble click action');
    expect(trigger.textContent).toBe('Copy to clipboard');

    act(() => trigger.click());
    const options = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(options.map((option) => option.textContent)).toEqual([
      'Start timing',
      'Nothing',
      'Next scramble',
      'Copy to clipboard',
    ]);
    act(() => options[2].click());
    expect(onChange).toHaveBeenCalledWith('next');

    act(() => root.render(createElement(TimerScrambleClickActionSetting, {
      localize: (copy) => copy.zh,
      onChange,
      value: 'none',
    })));
    expect(row?.textContent).toContain('点击打乱条');
    act(() => host.querySelector<HTMLButtonElement>('.compact-select-trigger')!.click());
    expect([...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].map((option) => option.textContent)).toEqual([
      '开始计时', '无操作', '换下一个', '复制到剪贴板',
    ]);
  });

  it('keeps Web runtime on the shared enablement rule and prioritizes retry', () => {
    const solo = readFileSync('app/[lang]/timer/_shell/SoloView.tsx', 'utf8');
    expect(timerScrambleClickEffect('next', false, false, true)).toBe('retry');
    expect(solo).toContain('timerScrambleClickEffect(');
    expect(solo).toMatch(/timerScrambleClickEffect\([\s\S]*?attemptCanStart,[\s\S]*?scrambleStatus\?\.retryable === true/);
    expect(solo).not.toContain("onActivate={scrambleClickEffect === 'retry'");
    expect(solo).not.toContain('className="scramble-empty-retry"');
  });

  it('uses the selected action in Web and exposes it through shared display settings', () => {
    const solo = readFileSync('app/[lang]/timer/_shell/SoloView.tsx', 'utf8');
    const display = readFileSync('../timer-ui/src/TimerDisplaySettings.tsx', 'utf8');
    expect(solo).toContain('settings.scrambleClickAction,');
    // Editing the layout must suppress both starting the timer and other strip actions.
    expect(solo).toContain("timingEnabled={!multiEnabled && !layoutEditing && settings.scrambleSource !== 'manual' && scrambleClickEffect === 'start'}");
    expect(solo).toContain("onActivate={layoutEditing ? undefined : settings.scrambleSource === 'manual' ? () => { if (canSwitchScramble()) focusManualScrambleEditor(manualScrambleInput, () => setManualEditing(true)); } : scrambleClickEffect === 'next'");
    expect(display).toContain('<TimerScrambleClickActionSetting');
  });

  it('omits clipboard copying for installed clients while retaining explicit next-scramble selection', () => {
    const onChange = vi.fn();
    act(() => root.render(createElement(TimerScrambleClickActionSetting, {
      allowCopy: false, localize: (copy) => copy.en, onChange, value: 'none',
    })));
    const trigger = host.querySelector<HTMLButtonElement>('.compact-select-trigger')!;
    expect(trigger.textContent).toBe('Nothing');
    act(() => trigger.click());
    const options = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(options.map((option) => option.textContent)).toEqual(['Start timing', 'Nothing', 'Next scramble']);
    act(() => options[2].click());
    expect(onChange).toHaveBeenCalledWith('next');
  });

  it('does not expose an empty copy slot as a fake button', () => {
    const activate = vi.fn();
    const effect = timerScrambleClickEffect('copy', false, true, false);
    act(() => root.render(createElement(TimerScrambleStrip, {
      copiedLabel: 'Copied',
      fallback: '—',
      onActivate: effect === 'copy' ? activate : undefined,
      scramble: '',
      verificationLabels: {
        copiedCorrection: 'Copied the scramble',
        correction: 'Back to scramble',
        correctionTitle: 'Correction path',
        mismatch: 'Does not match',
        ready: 'Scrambled',
      },
    })));

    const strip = host.querySelector<HTMLElement>('.scramble-strip');
    expect(effect).toBe('none');
    expect(strip?.getAttribute('role')).toBeNull();
    expect(strip?.hasAttribute('tabindex')).toBe(false);
    act(() => strip?.click());
    expect(activate).not.toHaveBeenCalled();
  });

  it.each(['start', 'none', 'copy', 'next'] as const)('isolates %s actions from pointer timing and global keyboard controls', (action) => {
    const activate = vi.fn();
    const globalKey = vi.fn();
    const interactive = action === 'copy' || action === 'next';
    act(() => root.render(createElement(TimerScrambleStrip, {
      scramble: 'R U', copiedLabel: 'Copied', timingEnabled: action === 'start',
      onActivate: interactive ? activate : undefined,
      verificationLabels: { copiedCorrection: 'Copied' },
      children: createElement('a', { href: '#competition' }, 'Competition'),
    })));
    const moves = host.querySelector('.scramble-moves')!;
    const text = host.querySelector('.scramble-text')!;
    expect(shouldIgnoreTimerTarget(moves)).toBe(action !== 'start');
    expect(shouldIgnoreTimerTarget(host.querySelector('a'))).toBe(true);
    if (interactive) {
      window.addEventListener('keydown', globalKey);
      window.addEventListener('keyup', globalKey);
      try {
        act(() => {
          text.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
          text.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
        });
        expect(text).toBeInstanceOf(HTMLButtonElement);
        expect(globalKey).not.toHaveBeenCalled();
        // jsdom does not synthesize the native button click for Space.
        act(() => (text as HTMLButtonElement).click());
        expect(activate).toHaveBeenCalledOnce();
      } finally {
        window.removeEventListener('keydown', globalKey);
        window.removeEventListener('keyup', globalKey);
      }
    }
  });
});
