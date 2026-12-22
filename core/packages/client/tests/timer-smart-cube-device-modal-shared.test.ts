// @vitest-environment jsdom

import { TimerSmartCubeDeviceModal } from '@cuberoot/timer-ui';
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const connectedSnapshot = {
  battery: 72,
  deviceName: 'GAN16ui',
  hasGyro: true,
  lastMove: "R'",
  phase: 'connected' as const,
  protocol: 'gan-v4',
  solved: false,
};

describe('shared smart-cube device modal', () => {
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
    vi.restoreAllMocks();
  });

  it('shares live facts and routes reset, calibration, and disconnect actions', async () => {
    const onClose = vi.fn();
    const onDisconnect = vi.fn(async () => {});
    const onResetGyro = vi.fn();
    const onResetState = vi.fn(async () => {});

    await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, {
      language: 'en',
      onClose,
      onDisconnect,
      onResetGyro,
      onResetState,
      snapshot: connectedSnapshot,
    })));

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.textContent).toContain('GAN16ui');
    expect(dialog.textContent).not.toContain('Connected, unsolved');
    expect(dialog.querySelector('.timer-smart-cube-device__battery')?.getAttribute('aria-label')).toBe('Battery 72%');
    expect(dialog.textContent).not.toContain('Last move');
    expect(dialog.textContent).not.toContain("R'");
    expect(dialog.textContent).not.toContain('gan-v4');

    const button = (label: string) => [...dialog.querySelectorAll<HTMLButtonElement>('button')]
      .find((candidate) => candidate.textContent?.includes(label))!;
    await act(async () => button('Reset').click());
    expect(onResetState).toHaveBeenCalledOnce();
    expect(dialog.querySelector('.timer-smart-cube-device__state .lucide-badge-check')).not.toBeNull();
    expect(dialog.querySelector('.sr-only[role="status"]')?.textContent).toBe('State reset');
    expect(dialog.querySelector('.timer-smart-cube-device__feedback')).toBeNull();
    expect(button('Reset').querySelector('svg')).toBeNull();
    expect(dialog.textContent).not.toContain('Reset gyroscope');
    expect(onResetGyro).toHaveBeenCalledOnce();

    await act(async () => button('Disconnect').click());
    expect(onDisconnect).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('anchors idle and connected panels to the Bluetooth trigger without a backdrop or focus trap', async () => {
    const anchor = document.createElement('button');
    host.before(anchor);
    const anchorRef = { current: anchor };
    const onClose = vi.fn();
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue({
      left: 24, right: 56, top: 20, bottom: 52, width: 32, height: 32,
      x: 24, y: 20, toJSON: () => ({}),
    });
    try {
      for (const phase of ['idle', 'connected'] as const) {
        await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, {
          anchorRef, language: 'en', onClose, onConnect: vi.fn(),
          snapshot: { ...connectedSnapshot, phase, deviceName: 'GAN16ui (C2:AF)' },
        })));
        const panel = document.querySelector<HTMLElement>('[role="dialog"]')!;
        expect(panel.classList.contains('timer-smart-cube-device__popover')).toBe(true);
        expect(panel.style.top).toBe('58px');
        expect(panel.hasAttribute('aria-modal')).toBe(false);
        expect(document.querySelector('.timer-smart-cube-device__overlay')).toBeNull();
        expect(panel.textContent).toContain('GAN16ui (C2:AF)');
        anchor.focus();
        expect(document.activeElement).toBe(anchor);
      }
      await act(async () => document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })));
      expect(onClose).toHaveBeenCalledOnce();
    } finally {
      anchor.remove();
    }
  });

  it.each(['WCU_MY32_ (A1:B2)', 'WCU_MY32_A1B2'])('preserves the MoYu identity suffix in %s', async (deviceName) => {
    await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, {
      language: 'en', onClose: vi.fn(),
      snapshot: { ...connectedSnapshot, deviceName, protocol: 'moyu32' },
    })));
    expect(document.querySelector('.timer-smart-cube-device__name')?.textContent).toBe(deviceName);
  });

  it('transitions from a busy connection indicator to a visible connected status', async () => {
    const props = { language: 'en' as const, onClose: vi.fn() };
    await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, {
      ...props, snapshot: { ...connectedSnapshot, phase: 'connecting' },
    })));
    const pending = document.querySelector('.timer-smart-cube-device__state')!;
    expect(pending.textContent).toBe('Connecting…');
    expect(pending.classList.contains('is-connecting')).toBe(true);
    expect(pending.querySelector('svg')).not.toBeNull();
    await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, { ...props, snapshot: connectedSnapshot })));
    const connected = document.querySelector('.timer-smart-cube-device__state')!;
    expect(connected).not.toBe(pending);
    expect(connected.getAttribute('aria-label')).toBe('Connected');
    expect(connected.classList.contains('is-ok')).toBe(true);
    expect(connected.getAttribute('role')).toBe('status');
  });

  it('renders a selectable scan list without exposing device addresses', async () => {
    const onConnect = vi.fn(async (_deviceId?: string) => {});
    const onScan = vi.fn(async () => {});
    await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, {
      availableDevices: [
        { id: 'CF:30:16:00:A1:B2', name: 'WCU_MY32_A1B2', rssi: -44 },
        { id: 'CC:A3:00:00:A1:B2', name: 'XMD-TornadoV4-i-1-A1B2', rssi: -69 },
      ],
      language: 'en',
      onClose: vi.fn(),
      onConnect,
      onScan,
      scanning: false,
      snapshot: { deviceName: '', phase: 'idle' },
    })));

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.textContent).toContain('Available devices');
    expect(dialog.textContent).toContain('WCU_MY32_A1B2');
    expect(dialog.textContent).toContain('XMD-TornadoV4-i-1-A1B2');
    expect(dialog.textContent).toContain('Good signal');
    expect(dialog.textContent).toContain('Fair signal');
    expect(dialog.textContent).not.toContain('CF:30:16:00:A1:B2');

    await act(async () => dialog.querySelector<HTMLButtonElement>('[aria-label="Connect WCU_MY32_A1B2"]')!.click());
    expect(onConnect).toHaveBeenCalledWith('CF:30:16:00:A1:B2');
    await act(async () => [...dialog.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.includes('Scan again'))!.click());
    expect(onScan).toHaveBeenCalledOnce();
  });

  it('does not render actions disabled by the host capability contract', async () => {
    const onResetState = vi.fn(async () => {});
    const onResetGyro = vi.fn();
    const onDisconnect = vi.fn(async () => {});

    await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, {
      capabilities: { disconnect: true },
      language: 'en',
      onClose: vi.fn(),
      onDisconnect,
      onResetGyro,
      onResetState,
      snapshot: connectedSnapshot,
    })));

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.textContent).toContain('Disconnect');
    expect(dialog.textContent).not.toContain('Reset');
    expect(dialog.textContent).not.toContain('Reset gyroscope');
  });

  it('keeps rejected actions contained and protects busy or drag-out dismissal', async () => {
    let finishReset!: () => void;
    const onClose = vi.fn();
    const onResetState = vi.fn(() => new Promise<void>((resolve) => { finishReset = resolve; }));
    const onDisconnect = vi.fn(async () => { throw new Error('native disconnect failed'); });

    await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, {
      language: 'en',
      onClose,
      onDisconnect,
      onResetState,
      snapshot: connectedSnapshot,
    })));

    const overlay = document.body.querySelector<HTMLElement>('.timer-smart-cube-device__overlay')!;
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
    const button = (label: string) => [...dialog.querySelectorAll<HTMLButtonElement>('button')]
      .find((candidate) => candidate.textContent?.includes(label))!;

    await act(async () => button('Reset').click());
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(onClose).not.toHaveBeenCalled();

    dialog.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
    expect(onClose).not.toHaveBeenCalled();

    await act(async () => finishReset());
    await act(async () => button('Disconnect').click());
    expect(onDisconnect).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();

    overlay.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('validates the shared MAC form and normalizes a submitted address', async () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, {
      language: 'en', onClose: vi.fn(), snapshot: { phase: 'connecting', deviceName: 'WCU_MY32_5C3A' },
      macPrompt: { deviceName: 'WCU_MY32_5C3A', onSubmit, onCancel },
    })));
    const form = document.body.querySelector('form')!;
    await act(async () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.body.querySelector('[role="alert"]')?.textContent).toContain('six');
    const input = form.querySelector('input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'ab-cd-ef-01-23-45');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(onSubmit).toHaveBeenCalledWith('AB:CD:EF:01:23:45');
    await act(async () => [...form.querySelectorAll('button')].find((button) => button.textContent === 'Cancel')!.click());
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('keeps the multi-cube selector stable during recovery and leaves it open after disconnect', async () => {
    let finishReset!: () => void;
    const onClose = vi.fn();
    const onDisconnect = vi.fn(async () => {});
    await act(async () => root.render(createElement(TimerSmartCubeDeviceModal, {
      language: 'en', snapshot: connectedSnapshot, onClose, onDisconnect, closeOnDisconnect: false,
      onResetState: () => new Promise<void>(resolve => { finishReset = resolve; }),
      deviceSelector: createElement('button', { type: 'button', 'data-select-cube': true }, 'Cube 2'),
      actionsStart: createElement('button', { type: 'button', 'data-add-cube': true }, 'Connect next'),
    })));
    const dialog = document.querySelector('[role="dialog"]')!;
    const button = (label: string) => [...dialog.querySelectorAll<HTMLButtonElement>('button')]
      .find(candidate => candidate.textContent === label)!;
    expect(dialog.querySelector('.timer-smart-cube-device__summary')).toBeNull();
    expect(dialog.querySelector('.timer-smart-cube-device__battery')).toBeNull();
    await act(async () => button('Reset').click());
    expect(button('Cube 2').matches(':disabled')).toBe(true);
    expect(button('Connect next').matches(':disabled')).toBe(true);
    await act(async () => finishReset());
    expect(button('Cube 2').matches(':disabled')).toBe(false);
    await act(async () => button('Disconnect').click());
    expect(onDisconnect).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the Web adapter on the shared status and recovery surface', () => {
    const source = readFileSync('components/BluetoothModal.tsx', 'utf8');
    expect(source).toContain("import { TimerSmartCubeDeviceModal } from '@cuberoot/timer-ui';");
    expect(source).toContain('<TimerSmartCubeDeviceModal');
    expect(source).toContain('<TrainingCubeSelector');
    expect(source).toContain('<ConnectNextCube');
    expect(source).toContain('instructions: macBody');
    expect(source).not.toContain('data-mac-input');
    expect(source).not.toContain('useModalBackdrop');
    expect(source).not.toContain('<div className="modal-section bt-connected-summary">');
  });
});
