'use client';

import dynamic from 'next/dynamic';
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createTimerDeviceRegistry, TIMER_DEVICE_REGISTRATIONS } from '@cuberoot/shared/timer/device-contract';
import { TimerDeviceCenter, TIMER_DEVICE_CENTER_LABELS, type TimerDeviceCenterProps } from '@cuberoot/timer-ui';
import { tr } from '@/i18n/tr';
import { mayUseMiniProgramBridge, type BluetoothCubeHandle, type ConnectPickOptions } from '../_lib/bluetooth';
import { useBluetoothTimer, type ExternalTimerEvent } from '../_lib/bluetooth/timer';
import { classifyUnifiedBluetoothDevice, requestUnifiedBluetoothDevice } from '../_lib/bluetooth/unified_picker';
import { useStackmat } from '../_lib/stackmat';
import { TrainingCubeScope } from './useTrainingCubes';
import type { useSmartCubeConnection } from '@/lib/bluetooth/useSmartCubeConnection';

const BluetoothTimerModal = dynamic(() => import('../_components/BluetoothTimerModal'), { ssr: false });
const StackmatModal = dynamic(() => import('../_components/StackmatModal'), { ssr: false });
const registry = createTimerDeviceRegistry({
  adapterIds: ['smart-cube', 'smart-timer', 'stackmat'],
  registrations: TIMER_DEVICE_REGISTRATIONS,
});

export type ExternalTimerInput = 'bluetooth' | 'stackmat';
interface Input {
  onStart(kind: ExternalTimerInput, elapsedMs: number): void;
  onStop(kind: ExternalTimerInput, ms: number, inspectionMs?: number): void;
  onCancel(kind: ExternalTimerInput): void;
  onConnectionLost?(): void;
}

function useDeviceSession() {
  const bluetoothButtonRef = useRef<HTMLButtonElement>(null);
  const input = useRef<Input | null>(null);
  const [bluetoothTimerOpen, setBluetoothTimerOpen] = useState(false);
  const [bluetoothTimerConnectAttempt, setBluetoothTimerConnectAttempt] = useState<Promise<void> | null>(null);
  const [stackmatOpen, setStackmatOpen] = useState(false);
  const [stackmatConnectAttempt, setStackmatConnectAttempt] = useState<Promise<void> | null>(null);
  const stackmatConnectingRef = useRef(false);
  const [macPrompt, setMacPrompt] = useState<{ deviceName: string; suggestedMac?: string } | null>(null);
  const macResolver = useRef<((mac: string | null) => void) | null>(null);
  const resolveMac = useCallback((mac: string | null) => {
    macResolver.current?.(mac);
    macResolver.current = null;
    setMacPrompt(null);
  }, []);
  useLayoutEffect(() => () => { macResolver.current?.(null); }, []);

  const dispatch = (kind: ExternalTimerInput, event: ExternalTimerEvent) => {
    switch (event.state) {
      case 'IDLE': case 'GAN_RESET': case 'DISCONNECT':
        input.current?.onCancel(kind);
        break;
      case 'RUNNING':
        // QiYi can already be counting when the first frame arrives.
        input.current?.onStart(kind, kind === 'bluetooth' ? event.solveTime ?? 0 : 0);
        break;
      case 'STOPPED':
        input.current?.onStop(kind, event.solveTime ?? NaN, event.inspectTime);
        break;
    }
  };
  const stackmat = useStackmat({ onEvent: event => dispatch('stackmat', event) });
  const bluetoothTimer = useBluetoothTimer({
    onEvent: event => dispatch('bluetooth', event),
    onConnectionLost: () => input.current?.onConnectionLost?.(),
    onNeedMac: (deviceName, suggestedMac) => new Promise(resolve => {
      macResolver.current?.(null);
      macResolver.current = resolve;
      setMacPrompt({ deviceName, suggestedMac });
      setBluetoothTimerOpen(true);
    }),
  });

  // Permission requests must start inside the menu click, before the dialog mounts.
  const connectExternalBluetooth = useCallback(() => {
    setBluetoothTimerOpen(true);
    if (bluetoothTimer.status.connected) return;
    const attempt = bluetoothTimer.connect();
    setBluetoothTimerConnectAttempt(attempt);
    void attempt.catch(() => undefined);
  }, [bluetoothTimer.connect, bluetoothTimer.status.connected]);

  const connectStackmat = useCallback(() => {
    setStackmatOpen(true);
    if (stackmat.status.listening || stackmatConnectingRef.current) return;
    stackmatConnectingRef.current = true;
    const attempt = stackmat.start();
    setStackmatConnectAttempt(attempt);
    void attempt.finally(() => { stackmatConnectingRef.current = false; }).catch(() => undefined);
  }, [stackmat.start, stackmat.status.listening]);

  const connectDevice = useRef(bluetoothTimer.connectDevice);
  connectDevice.current = bluetoothTimer.connectDevice;
  const connectPickedTimer = useCallback((device: BluetoothDevice) => {
    setBluetoothTimerOpen(true);
    const attempt = connectDevice.current(device);
    setBluetoothTimerConnectAttempt(attempt);
    return attempt;
  }, []);

  const open = bluetoothTimerOpen || stackmatOpen;
  const dialogs = open ? <>
    {stackmatOpen && <StackmatModal stackmat={stackmat} connectAttempt={stackmatConnectAttempt}
      onClose={() => { setStackmatOpen(false); setStackmatConnectAttempt(null); }} />}
    {bluetoothTimerOpen && <BluetoothTimerModal anchorRef={bluetoothButtonRef} timer={bluetoothTimer} connectAttempt={bluetoothTimerConnectAttempt}
      macPrompt={macPrompt} onSubmitMac={resolveMac} onCancelMac={() => resolveMac(null)}
      onClose={() => {
        resolveMac(null);
        setBluetoothTimerOpen(false);
        setBluetoothTimerConnectAttempt(null);
      }} />}
  </> : null;
  // A closed panel's audio meter must not rerender the whole training stage.
  const bluetooth = bluetoothTimer.status.connected;
  const listening = stackmat.status.listening;
  return useMemo(() => ({
    input, dialogs, bluetoothButtonRef, connectStackmat, connectExternalBluetooth, connectPickedTimer,
    open, bluetooth, stackmat: listening,
  }), [dialogs, connectStackmat, connectExternalBluetooth, connectPickedTimer, open, bluetooth, listening]);
}

const Devices = createContext<ReturnType<typeof useDeviceSession> | null>(null);

function DeviceSession({ children }: { children: ReactNode }) {
  const session = useDeviceSession();
  return <Devices.Provider value={session}><TrainingCubeScope>{children}</TrainingCubeScope></Devices.Provider>;
}

/** TimerShell keeps the connection across practice routes. Standalone lessons get a local session. */
export function WebTimerDevices({ children }: { children: ReactNode }) {
  const parent = useContext(Devices);
  return parent ? children : <DeviceSession>{children}</DeviceSession>;
}

export function useBluetoothButtonRef() {
  return useContext(Devices)!.bluetoothButtonRef;
}

export function useTimerDeviceInput(handlers: Input) {
  const session = useContext(Devices)!;
  const { input, bluetooth, stackmat } = session;
  useLayoutEffect(() => {
    input.current = handlers;
    return () => { if (input.current === handlers) input.current = null; };
  }, [input, handlers]);
  return { ...session, active: bluetooth || stackmat };
}

export function WebTimerDeviceCenter({ cube, cubeOnly = false, onCube, extraItems = [], ...props }: {
  cube?: BluetoothCubeHandle;
  cubeOnly?: boolean;
  onCube(): void;
  extraItems?: TimerDeviceCenterProps['items'];
} & Pick<TimerDeviceCenterProps, 'className' | 'children' | 'triggerRef' | 'onMenuOpenChange'>) {
  const { bluetooth, stackmat, connectExternalBluetooth, connectStackmat } = useContext(Devices)!;
  const actions = {
    'smart-cube': { active: !!cube?.status.connected, detail: cube?.status.deviceName ?? tr(TIMER_DEVICE_CENTER_LABELS.connected), onSelect: onCube },
    'smart-timer': { active: bluetooth, detail: tr(TIMER_DEVICE_CENTER_LABELS.connected), onSelect: connectExternalBluetooth },
    stackmat: { active: stackmat, detail: tr(TIMER_DEVICE_CENTER_LABELS.listening), onSelect: connectStackmat },
  };
  return <TimerDeviceCenter {...props} hideTooltip
    ariaLabel={tr(TIMER_DEVICE_CENTER_LABELS.title)}
    menuLabel={tr(TIMER_DEVICE_CENTER_LABELS.menu)}
    triggerLabel={tr(TIMER_DEVICE_CENTER_LABELS.trigger)}
    items={[...registry.list().filter(device => device.kind === 'smart-cube' ? !!cube : !cubeOnly).map(({ id, kind }) => {
      const { active, detail, onSelect } = actions[kind];
      return { id, kind, active, detail: active ? detail : undefined, label: tr(TIMER_DEVICE_CENTER_LABELS[kind]), onSelect };
    }), ...extraItems]} />;
}

export function useWebCubePicker(cube: BluetoothCubeHandle, connection: ReturnType<typeof useSmartCubeConnection>,
  closeCube: () => void, validate?: (device: BluetoothDevice) => void) {
  const { connectPickedTimer } = useContext(Devices)!;
  return (pick?: ConnectPickOptions, cubeOnly = false) => connection.runConnection(async (isCurrent, onDeviceConnected) => {
    if (cubeOnly || pick?.acceptAllDevices || mayUseMiniProgramBridge()) {
      await cube.connect({ ...pick, onDeviceConnected });
      return;
    }
    const device = await requestUnifiedBluetoothDevice();
    if (!device || !isCurrent() || (cube.status.connected && cube.status.deviceId === device.id)) return;
    validate?.(device);
    const kind = await classifyUnifiedBluetoothDevice(device);
    if (!isCurrent()) {
      if (device.gatt?.connected) device.gatt.disconnect();
      return;
    }
    if (kind === 'smart-timer') {
      closeCube();
      await connectPickedTimer(device);
    } else {
      await cube.connectDevice(device, onDeviceConnected);
    }
  });
}
