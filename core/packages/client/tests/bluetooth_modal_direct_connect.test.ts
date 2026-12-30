// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startConnectionTrace } from '@/lib/bluetooth/connection-log';
import BluetoothModal from '@/components/BluetoothModal';
import { BluetoothConnectError, type BluetoothCubeHandle } from '@/app/[lang]/timer/_lib/bluetooth';

const disconnectedCube = {
  status: {
    connected: false,
    brand: 'unknown',
    battery: null,
    deviceName: '',
    hasGyro: false,
  },
  advertisementDiagnostic: null,
  lastMove: null,
  solved: false,
  facelets: null,
} as BluetoothCubeHandle;

const originalUserAgent = navigator.userAgent;
const sharedDeviceCss = readFileSync(
  new URL(import.meta.resolve('@cuberoot/shared/timer/smart-cube-device-modal.css')),
  'utf8',
);

const modal = () => document.body.querySelector<HTMLElement>('.timer-smart-cube-device__modal')!;

describe('BluetoothModal direct connection attempt', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Object.defineProperty(navigator, 'bluetooth', {
      configurable: true,
      value: {},
    });
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: originalUserAgent,
    });
    window.__wxjs_environment = undefined;
    window.wx = undefined;
    window.jWeixin = undefined;
    vi.restoreAllMocks();
  });

  it('resets software state and forwards the reset to a capable device', async () => {
    const resetDeviceState = vi.fn(async () => {});
    const resetState = vi.fn();
    const connected = { ...disconnectedCube, status: { ...disconnectedCube.status, connected: true, brand: 'gan-v4' }, resetDeviceState, resetState } as BluetoothCubeHandle;
    const props = {
      isZh: false, cube: connected, onClose: vi.fn(), onConnect: vi.fn(async () => {}),
      connections: [
        { id: 'first', name: 'GAN A', battery: 100, status: 'connected', statusLabel: 'Connected' },
        { id: 'second', name: 'GAN B', battery: 90, status: 'connected', statusLabel: 'Connected' },
      ],
      selectedConnectionId: 'first',
    };
    await act(async () => root.render(createElement(BluetoothModal, props)));
    const find = (text: string) => Array.from(modal().querySelectorAll('button')).find(button => button.textContent?.includes(text))!;
    expect(find('Reset').disabled).toBe(false);
    await act(async () => find('Reset').click());
    expect(resetDeviceState).toHaveBeenCalledOnce();
    expect(resetState).not.toHaveBeenCalled();
    expect(modal().querySelector('.bt-cube-option[aria-pressed="true"] .bt-cube-selected.lucide-badge-check')).not.toBeNull();
    expect(modal().querySelector('.bt-cube-option[aria-pressed="false"] .bt-cube-selected.lucide-badge-check')).toBeNull();
    expect(modal().querySelector('.sr-only[role="status"]')?.textContent).toBe('State reset');
    expect(modal().querySelector('.timer-smart-cube-device__feedback')).toBeNull();
    expect(modal().textContent).not.toContain('calibrate');

    await act(async () => root.render(createElement(BluetoothModal, { ...props, selectedConnectionId: 'second' })));
    expect(modal().querySelector('.bt-cube-option .lucide-badge-check')).toBeNull();
    await act(async () => root.render(createElement(BluetoothModal, { ...props, allowDeviceCalibration: false })));
    expect(find('Reset')).toBeUndefined();

  });

  it('offers the native bridge on iOS WeChat instead of sending the user to Bluefy', async () => {
    Object.defineProperty(navigator, 'bluetooth', {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (iPhone) MicroMessenger/8.0',
    });

    await act(async () => {
      root.render(createElement(BluetoothModal, {
        isZh: false,
        cube: disconnectedCube,
        onClose: vi.fn(),
        onConnect: vi.fn(() => Promise.resolve()),
      }));
    });

    expect(modal().textContent).toContain('Connect');
    expect(modal().textContent).not.toContain('Bluefy');
  });

  it('shows the detected Android browser and a useful fallback when it lacks Bluetooth', async () => {
    Object.defineProperty(navigator, 'bluetooth', {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/121.0 Mobile Safari/537.36 SamsungBrowser/25.0',
    });

    await act(async () => {
      root.render(createElement(BluetoothModal, {
        isZh: false,
        cube: disconnectedCube,
        onClose: vi.fn(),
        onConnect: vi.fn(() => Promise.resolve()),
      }));
    });

    expect(modal().textContent).toContain('Detected: Android, Samsung Internet');
    expect(modal().textContent).toContain('This Android browser has no Web Bluetooth');
    expect(modal().querySelector('.bt-connect-btn')).toBeNull();
    expect(modal().textContent).not.toContain('Install Bluefy');
  });

  it('shows an OpenHarmony-specific fallback for ArkWeb without the API', async () => {
    Object.defineProperty(navigator, 'bluetooth', {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Phone;OpenHarmony 6.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36 ArkWeb/6.0.0.42 Mobile',
    });

    await act(async () => {
      root.render(createElement(BluetoothModal, {
        isZh: false,
        cube: disconnectedCube,
        onClose: vi.fn(),
        onConnect: vi.fn(() => Promise.resolve()),
      }));
    });

    expect(modal().textContent).toContain('Detected: HarmonyOS / OpenHarmony, ArkWeb');
    expect(modal().textContent).toContain('This HarmonyOS browser cannot connect to the cube');
    expect(modal().querySelector('.bt-connect-btn')).toBeNull();
  });

  it('shows progress and owns errors from a connection started by the icon click', async () => {
    let rejectAttempt!: (reason: unknown) => void;
    const connectAttempt = new Promise<void>((_resolve, reject) => {
      rejectAttempt = reject;
    });

    await act(async () => {
      root.render(createElement(BluetoothModal, {
        isZh: false,
        cube: disconnectedCube,
        onClose: vi.fn(),
        onConnect: vi.fn(() => Promise.resolve()),
        connectAttempt,
      }));
    });

    expect(modal().textContent).toContain('Connecting…');
    expect(modal().textContent).not.toContain('GAN356');
    expect(modal().querySelector('.bt-connected-summary')).not.toBeNull();
    const reset = Array.from(modal().querySelectorAll('button')).find(button => button.textContent?.includes('Reset'))!;
    expect(reset.disabled).toBe(true);
    expect(modal().querySelector('.bt-connect-btn')).toBeNull();

    await act(async () => {
      rejectAttempt(new BluetoothConnectError('gatt', new Error('GATT Server is disconnected')));
      await connectAttempt.catch(() => {});
    });

    const failure = modal().querySelector('[role="alert"]')?.textContent ?? '';
    expect(failure).toContain('Connection failed');
    expect(failure).toContain('Bluetooth connection failed');
    expect(failure).not.toContain('GATT Server is disconnected');
    expect(failure).not.toContain('This device model is not currently supported');
    expect(failure).toContain('Only smart 3x3 cubes are supported');
    for (const model of ['GAN356 i Carry', 'GAN Mini ui FreePlay', 'GAN12 ui FreePlay', 'V10 AI / V11 AI', 'Super WeiLong V2', 'QYSC', 'Tornado V4', 'GoCube / GoCube Edge', 'Rubik’s Connected', 'GiiKER i3']) {
      expect(failure).toContain(model);
    }
    expect(modal().querySelectorAll('[role="alert"] ul')).toHaveLength(4);
    expect(modal().textContent).toContain('Retry connection');
  });

  it('returns cleanly to idle without showing an error when the user cancels device selection', async () => {
    let rejectAttempt!: (reason: unknown) => void;
    const connectAttempt = new Promise<void>((_resolve, reject) => {
      rejectAttempt = reject;
    });

    await act(async () => {
      root.render(createElement(BluetoothModal, {
        isZh: true,
        cube: disconnectedCube,
        onClose: vi.fn(),
        onConnect: vi.fn(() => Promise.resolve()),
        connectAttempt,
      }));
    });

    await act(async () => {
      rejectAttempt(new BluetoothConnectError('picker', 'Smart cube selection cancelled'));
      await connectAttempt.catch(() => {});
    });

    expect(modal().querySelector('[role="alert"]')).toBeNull();
    expect(modal().textContent).not.toContain('Smart cube selection cancelled');
  });

  it('localizes the native privacy error cleanly for both English and Chinese users', async () => {
    const privacyError = '小程序尚未在隐私协议中声明蓝牙用途，请联系开发者';
    await act(async () => {
      root.render(createElement(BluetoothModal, {
        isZh: false,
        cube: disconnectedCube,
        onClose: vi.fn(),
        onConnect: vi.fn(async () => { throw new Error(privacyError); }),
      }));
    });
    const connect = modal().querySelector<HTMLButtonElement>('.bt-connect-btn')!;
    await act(async () => connect.click());
    const enFailure = modal().querySelector('[role="alert"]')?.textContent ?? '';
    expect(enFailure).toContain('Bluetooth usage is not yet declared in the mini program privacy settings.');
    expect(enFailure).not.toContain(privacyError);

    await act(async () => {
      root.render(createElement(BluetoothModal, {
        isZh: true,
        cube: disconnectedCube,
        onClose: vi.fn(),
        onConnect: vi.fn(async () => { throw new Error(privacyError); }),
      }));
    });
    await act(async () => modal().querySelector<HTMLButtonElement>('.bt-connect-btn')!.click());
    const zhFailure = modal().querySelector('[role="alert"]')?.textContent ?? '';
    expect(zhFailure).toContain(privacyError);
  });

  it('keeps the essential connected-cube facts and recovery actions', async () => {
    const resetGyro = vi.fn();
    const connectedCube = {
      ...disconnectedCube,
      status: {
        connected: true,
        brand: 'gan-v4',
        battery: 72,
        deviceName: 'GAN16ui_ (C2:AF)',
        hasGyro: true,
      },
      solved: true,
      lastMove: "R'",
      advertisementDiagnostic: {
        phase: 'connected',
        eventNumber: 3,
        elapsedMs: 1260,
        complete: true,
        totalElapsedMs: 4320,
        advertisementMs: 1260,
        gattMs: 2480,
        discoveryMs: 380,
        handshakeMs: 200,
      },
      resetState: vi.fn(),
      disconnect: vi.fn(),
    } as BluetoothCubeHandle;

    await act(async () => {
      root.render(createElement(BluetoothModal, {
        isZh: false,
        cube: connectedCube,
        onResetGyro: resetGyro,
        onClose: vi.fn(),
        onConnect: vi.fn(() => Promise.resolve()),
      }));
    });

    const content = modal().textContent ?? '';
    expect(modal().querySelector('.timer-smart-cube-device__state')?.getAttribute('aria-label')).toBe('Connected');
    expect(content).toContain('GAN16ui_ (C2:AF)');
    expect(content).not.toContain('gan-v4');
    expect(modal().querySelector('.timer-smart-cube-device__battery')?.getAttribute('aria-label')).toBe('Battery 72%');
    expect(content).not.toContain('solved');
    expect(content).not.toContain('Last move');
    expect(content).not.toContain("R'");
    expect(content).not.toContain('Connection diagnostic');
    expect(content).not.toContain('Out of sync?');
    expect(content).toContain('Reset');
    expect(content).toContain('Disconnect');
    const stateResetButton = Array.from(modal().querySelectorAll('button')).find(button => button.textContent?.includes('Reset'))!;
    expect(stateResetButton.querySelector('svg')).toBeNull();
    await act(async () => stateResetButton.click());
    expect(resetGyro).toHaveBeenCalledOnce();
    expect(connectedCube.resetState).toHaveBeenCalledOnce();
    expect(modal().querySelector('button[aria-label="Close"]')).not.toBeNull();
  });

  it('keeps the combined reset and disconnect actions on one wrapping row', async () => {
    window.matchMedia = ((query: string) => ({
      matches: query === '(max-width: 480px)',
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
    const connectedCube = {
      ...disconnectedCube,
      status: {
        connected: true,
        brand: 'gan-v4',
        battery: 72,
        deviceName: 'GAN16ui',
        hasGyro: true,
      },
      resetState: vi.fn(),
      disconnect: vi.fn(),
    } as BluetoothCubeHandle;

    await act(async () => root.render(createElement(BluetoothModal, {
      isZh: false,
      cube: connectedCube,
      onResetGyro: vi.fn(),
      onClose: vi.fn(),
      onConnect: vi.fn(async () => {}),
    })));

    const actions = modal().querySelector<HTMLElement>('.bt-connected-actions')!;
    const buttons = [...actions.querySelectorAll<HTMLButtonElement>('button')];
    expect(buttons.map(button => button.textContent?.trim())).toEqual([
      'Reset',
      'Disconnect',
    ]);
    expect(actions.style.flexDirection).toBe('');
    const mobileActionRule = sharedDeviceCss.match(
      /@media\s*\(max-width:\s*640px\)[\s\S]*?\.timer-smart-cube-device__action\s*\{([^}]*)\}/,
    )?.[1] ?? '';
    expect(mobileActionRule).toContain('flex: 1 1 auto;');
    expect(mobileActionRule).toContain('min-width: max-content;');
    expect(mobileActionRule).toContain('padding: 7px 12px;');
    expect(mobileActionRule).toContain('white-space: nowrap;');
  });

  it('copies full identifiers and the error from the current attempt', async () => {
    const writeText = vi.fn(async (_text: string) => {});
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      const trace = startConnectionTrace();
      trace('device', { name: 'GAN16ui_1234', deviceId: 'the-full-browser-device-id' });
      trace('mac.result', { mac: 'AA:BB:CC:DD:12:34' });
      await act(async () => root.render(createElement(BluetoothModal, {
        isZh: false, cube: disconnectedCube, onClose: vi.fn(), onConnect: vi.fn(async () => {}),
      })));
      trace('failed', {}, new BluetoothConnectError('discover', new DOMException('Timeout', 'TimeoutError')));
      const copy = Array.from(modal().querySelectorAll('button')).find(button => button.textContent === 'Copy connection log')!;
      await act(async () => copy.click());
      const entries = writeText.mock.calls[0][0].split('\n').slice(-3).map(line => JSON.parse(line));
      expect(entries[0]).toMatchObject({ name: 'GAN16ui_1234', deviceId: 'the-full-browser-device-id' });
      expect(entries[1]).toMatchObject({ mac: 'AA:BB:CC:DD:12:34', attempt: entries[0].attempt });
      expect(entries[2]).toMatchObject({ stage: 'discover', error: expect.stringContaining('TimeoutError'), attempt: entries[0].attempt });
    } finally {
      if (original) Object.defineProperty(navigator, 'clipboard', original);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('keeps an idle status dialog compact and offers reconnection without a model list', async () => {
    const onConnect = vi.fn(async () => {});
    await act(async () => root.render(createElement(BluetoothModal, {
      isZh: false, cube: disconnectedCube, onClose: vi.fn(), onConnect,
    })));
    expect(modal().textContent).not.toContain('GAN356');
    expect(modal().querySelector('[role="status"]')?.textContent).toBe('Not connected');
    expect(onConnect).not.toHaveBeenCalled();
    await act(async () => modal().querySelector<HTMLButtonElement>('.bt-connect-btn')!.click());
    expect(onConnect).toHaveBeenCalledOnce();
  });

  it('allows manual device selection after disconnecting in the remembered-device dialog', async () => {
    const onClose = vi.fn();
    const onConnect = vi.fn(async () => {});
    const props = { isZh: false, closeOnDisconnect: false, onClose, onConnect };
    const disconnect = vi.fn(() => root.render(createElement(BluetoothModal, { ...props, cube: disconnectedCube })));
    const cube = { ...disconnectedCube, status: { ...disconnectedCube.status, connected: true }, disconnect };
    await act(async () => root.render(createElement(BluetoothModal, { ...props, cube })));
    const button = [...modal().querySelectorAll('button')].find(button => button.textContent?.includes('Disconnect'))!;
    await act(async () => button.click());
    expect(disconnect).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => modal().querySelector<HTMLButtonElement>('.bt-connect-btn')!.click());
    expect(onConnect).toHaveBeenCalledOnce();
  });

  it('keeps the skip action available while reconnecting and offers the fallback device list', async () => {
    const skip = vi.fn();
    const connect = vi.fn(async (_deviceId?: string) => {});
    const props = { isZh: false, cube: disconnectedCube, onClose: vi.fn(), onConnect: vi.fn(async () => {}) };
    let finishReconnect!: () => void;
    const connectAttempt = new Promise<void>(resolve => { finishReconnect = resolve; });
    await act(async () => root.render(createElement(BluetoothModal, {
      ...props, connectAttempt, onSkipRememberedReconnect: skip,
    })));
    expect(modal().textContent).toContain('Reconnecting to your last smart cube. Keep it awake.');
    const skipButton = modal().querySelector<HTMLButtonElement>('.bt-reconnect-skip')!;
    expect(skipButton.disabled).toBe(false);
    await act(async () => skipButton.click());
    expect(skip).toHaveBeenCalledOnce();
    await act(async () => {
      finishReconnect();
      root.render(createElement(BluetoothModal, {
        ...props, fallbackPicker: { devices: [{ id: 'other', name: 'GoCube' }], connect },
      }));
    });
    const list = modal().querySelector<HTMLElement>('.timer-smart-cube-device__picker')!;
    expect(list.textContent).toContain('Find new devices');
    await act(async () => list.querySelector<HTMLButtonElement>('[aria-label="Connect GoCube"]')!.click());
    expect(connect).toHaveBeenLastCalledWith('other');
    await act(async () => list.querySelector<HTMLButtonElement>('.timer-smart-cube-device__scan')!.click());
    expect(connect).toHaveBeenLastCalledWith();
  });

  it.each(['scan', 'reconnect'] as const)('shows browser connection progress in the fallback list after %s', async source => {
    let finish!: () => void;
    const pending = new Promise<void>(resolve => { finish = resolve; });
    await act(async () => root.render(createElement(BluetoothModal, {
      isZh: false, cube: disconnectedCube, onClose: vi.fn(), onConnect: vi.fn(),
      connectAttempt: source === 'reconnect' ? pending : undefined,
      fallbackPicker: { devices: [], connect: () => pending },
    })));
    const picker = modal().querySelector<HTMLElement>('.timer-smart-cube-device__picker')!;
    const scan = picker.querySelector<HTMLButtonElement>('.timer-smart-cube-device__scan')!;
    const empty = 'No other smart cubes have been authorized';
    if (source === 'scan') await act(async () => scan.click());
    expect(scan.disabled).toBe(true);
    expect(picker.querySelector('[role="status"]')?.textContent).toContain('Connecting');
    expect(picker.textContent).not.toContain(empty);
    await act(async () => finish());
    expect(scan.disabled).toBe(false);
    expect(picker.querySelector('[role="status"]')?.textContent).toBe(empty);
  });

  it('adds the next-cube action inside the connected panel and keeps the first cube on failure', async () => {
    const disconnect = vi.fn();
    const onConnectNext = vi.fn(async () => { throw new Error('The second cube could not connect'); });
    await act(async () => root.render(createElement(BluetoothModal, {
      isZh: false,
      cube: { ...disconnectedCube, status: { ...disconnectedCube.status, connected: true, deviceName: 'GAN16ui' }, disconnect },
      onClose: vi.fn(), onConnect: vi.fn(async () => {}), onConnectNext,
    })));
    const add = modal().querySelector<HTMLButtonElement>('.bt-cube-add')!;
    expect(add.textContent).toBe('Connect next');
    await act(async () => add.click());
    expect(onConnectNext).toHaveBeenCalledOnce();
    expect(modal().querySelector('[role="alert"]')?.textContent).toBe('Could not connect to the smart cube. Wake it, keep it nearby, and try again.');
    expect(modal().textContent).toContain('GAN16ui');
    expect(disconnect).not.toHaveBeenCalled();
  });

  it('switches to the MAC instructions and focuses the input when MY32 requests its address', async () => {
    const props = { isZh: false, cube: disconnectedCube, onClose: vi.fn(), onConnect: vi.fn(async () => {}) };
    await act(async () => root.render(createElement(BluetoothModal, props)));
    await act(async () => root.render(createElement(BluetoothModal, {
      ...props, allowDeviceCalibration: false, macPrompt: { deviceName: 'WCU_MY32_A1B2', isWrongKey: true },
    })));
    expect(modal().textContent).toContain('WCU_MY32_A1B2');
    expect(modal().textContent).toContain('chrome://bluetooth-internals/#devices');
    expect(modal().textContent).toContain('edge://bluetooth-internals/#devices');
    expect(modal().textContent).toContain('Name column');
    expect(modal().textContent).toContain('Address');
    expect(modal().textContent).toContain('That MAC looked wrong');
    expect(modal().textContent).toContain('chrome://bluetooth-internals/#devices');
    expect(modal().textContent).toContain('edge://bluetooth-internals/#devices');
    expect(modal().textContent).not.toContain('Cube Station');
    expect(modal().querySelector('.bt-connect-btn')).toBeNull();
    expect(document.activeElement).toBe(modal().querySelector('[data-mac-input]'));
  });
});
