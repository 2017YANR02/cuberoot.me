// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrowserBleBridgeSettings } from './BrowserBleBridgeSettings';
import type { BrowserBleBridgeHost } from './platform';

let cleanup: (() => void) | null = null;
afterEach(() => {
  cleanup?.();
  cleanup = null;
});

async function renderSettings(bridge: BrowserBleBridgeHost, language: 'zh' | 'en' = 'zh') {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<BrowserBleBridgeSettings bridge={bridge} language={language} />);
  });
  await act(async () => {
    await Promise.resolve();
  });
  cleanup = () => {
    act(() => { root.unmount(); });
    container.remove();
  };
  return container;
}

describe('BrowserBleBridgeSettings', () => {
  it('loads trust status and toggles Safari certificate trust on and off', async () => {
    let trusted = false;
    const bridge: BrowserBleBridgeHost = {
      getStatus: vi.fn(async () => ({ running: true, httpPort: 17654, tlsPort: 17655, safariTrusted: trusted })),
      trustSafariCert: vi.fn(async () => { trusted = true; return true; }),
      revokeSafariCert: vi.fn(async () => { trusted = false; return false; }),
    };

    const container = await renderSettings(bridge, 'zh');
    const toggle = container.querySelector<HTMLButtonElement>('button[role="switch"]')!;
    expect(toggle).toBeTruthy();
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(toggle.disabled).toBe(false);

    await act(async () => { toggle.click(); });
    expect(bridge.trustSafariCert).toHaveBeenCalledTimes(1);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(container.querySelector('[role="status"]')?.textContent).toContain('已信任');

    await act(async () => { toggle.click(); });
    expect(bridge.revokeSafariCert).toHaveBeenCalledTimes(1);
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(container.querySelector('[role="status"]')?.textContent).toContain('已取消');
  });

  it('recovers cleanly when macOS Keychain authorization is cancelled', async () => {
    const bridge: BrowserBleBridgeHost = {
      getStatus: vi.fn(async () => ({ running: true, httpPort: 17654, tlsPort: 17655, safariTrusted: false })),
      trustSafariCert: vi.fn(async () => { throw new Error('cancelled'); }),
      revokeSafariCert: vi.fn(async () => false),
    };

    const container = await renderSettings(bridge, 'en');
    const toggle = container.querySelector<HTMLButtonElement>('button[role="switch"]')!;
    await act(async () => { toggle.click(); });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('cancelled');
  });
});
