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
vi.mock('@/lib/bluetooth', () => ({ canReconnectRememberedCube: () => true, mayUseMiniProgramBridge: () => false }));
const panel = vi.hoisted(() => vi.fn());
vi.mock('@/components/BluetoothModal', () => ({
  default: (props: { onClose(): void; macPrompt?: { deviceName: string } }) => {
    panel(props);
    return createElement('button', { onClick: props.onClose }, props.macPrompt?.deviceName ?? 'Device');
  },
}));

it('uses the timer reconnect flow and opens connected device details without disconnecting', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const toolbar = document.createElement('div');
  document.body.append(host, toolbar);
  const root = createRoot(host);
  const cube = { status: { connected: false }, preconnectGrantedDevice: vi.fn(async () => true), disconnect: vi.fn() };
  const pool = {
    first: cube, cancelConnect: vi.fn(), connectNext: vi.fn(),
    get connectedHandles() {
      return cube.status.connected ? [{ id: 'cube-1', cube, deviceName: 'QY-QYSC-S-0BE5' }] : [];
    },
  };
  const state = { cube, pool, activeId: 'cube-1', cancelMac: vi.fn(), reason: 'off', practiceMode: 'manual' } as unknown as TrainerCubeState;
  function Harness({ supported = true }: { supported?: boolean }) {
    const [open, onOpenChange] = useState(false);
    return createElement(WebTimerDevices, { children: createElement(SmartCubeRow, { supported, externalTimerActive: false, state, isZh: false, open, onOpenChange, devicePortal: toolbar, settingsPortal: null }) });
  }
  try {
    // The browser bridge can become available or disappear after mount.
    await act(async () => root.render(createElement(Harness, { supported: false })));
    await act(async () => root.render(createElement(Harness, { supported: true })));
    await act(async () => root.render(createElement(Harness, { supported: false })));
    await act(async () => root.render(createElement(Harness, { supported: true })));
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
    expect(panel).toHaveBeenLastCalledWith(expect.objectContaining({
      selectedConnectionId: 'cube-1', onConnectNext: pool.connectNext,
      connections: [expect.objectContaining({ name: 'QY-QYSC-S-0BE5', status: 'connected' })],
    }));
    expect(cube.preconnectGrantedDevice).toHaveBeenCalledOnce();
    expect(cube.disconnect).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    expect(toolbar.childElementCount).toBe(0);
    host.remove(); toolbar.remove(); vi.unstubAllGlobals();
  }
});
