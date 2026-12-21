// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { WebTimerDevices } from '@/app/[lang]/timer/_shared/WebTimerDevices';
import SmartCubeRow from '@/app/[lang]/alg/_trainer/SmartCubeRow';
import type { TrainerCubeState } from '@/app/[lang]/alg/_trainer/useTrainerCube';

vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));
vi.mock('@/lib/bluetooth/mac-account', () => ({
  readLastCubeDeviceId: () => 'last', rememberCubeSelection: () => vi.fn(),
}));
vi.mock('@/lib/bluetooth', () => ({ canReconnectRememberedCube: () => true }));
vi.mock('@/components/BluetoothModal', () => ({
  default: ({ onClose, macPrompt }: { onClose(): void; macPrompt?: { deviceName: string } }) =>
    createElement('button', { onClick: onClose }, macPrompt?.deviceName ?? 'Device'),
}));

it('uses the timer reconnect flow and opens connected device details without disconnecting', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const toolbar = document.createElement('div');
  document.body.append(host, toolbar);
  const root = createRoot(host);
  const cube = { status: { connected: false }, preconnectGrantedDevice: vi.fn(async () => true), disconnect: vi.fn() };
  const state = { cube, cancelMac: vi.fn(), reason: 'off', practiceMode: 'manual' } as unknown as TrainerCubeState;
  function Harness() {
    const [open, onOpenChange] = useState(false);
    return createElement(WebTimerDevices, { children: createElement(SmartCubeRow, { supported: true, externalTimerActive: false, state, isZh: false, open, onOpenChange, devicePortal: toolbar, settingsPortal: null }) });
  }
  try {
    await act(async () => root.render(createElement(Harness)));
    await act(async () => toolbar.querySelector('button')!.click());
    expect(document.querySelectorAll('[role="menuitem"]')).toHaveLength(3);
    await act(async () => document.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click());
    expect(cube.preconnectGrantedDevice).toHaveBeenCalledWith('last');
    expect(host.textContent).toBe('Device');
    state.macPrompt = { deviceName: 'GAN' };
    await act(async () => root.render(createElement(Harness)));
    expect(host.textContent).toBe('GAN');
    state.macPrompt = null;
    cube.status.connected = true;
    await act(async () => host.querySelector('button')!.click());
    await act(async () => toolbar.querySelector('button')!.click());
    expect(document.querySelectorAll('[role="menuitem"]')).toHaveLength(3);
    await act(async () => document.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click());
    expect(host.textContent).toBe('Device');
    expect(cube.preconnectGrantedDevice).toHaveBeenCalledOnce();
    expect(cube.disconnect).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    expect(toolbar.childElementCount).toBe(0);
    host.remove(); toolbar.remove(); vi.unstubAllGlobals();
  }
});
