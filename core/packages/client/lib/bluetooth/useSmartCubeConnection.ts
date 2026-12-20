import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { TIMER_DEVICE_CENTER_LABELS } from '@cuberoot/shared/timer/device-contract';
import { tr } from '@/i18n/tr';
import { canReconnectRememberedCube, listOtherGrantedSmartCubes, type BluetoothCubeHandle, type ConnectPickOptions } from './index';
import { readLastCubeDeviceId, rememberCubeSelection } from './mac-account';

type Reconnect = { phase: 'connecting'; deviceId: string } | { phase: 'picker'; devices: readonly BluetoothDevice[] };
type Connect = (isCurrent: () => boolean, remember: (id: string) => void) => Promise<void>;

export function useSmartCubeConnection(cube: BluetoothCubeHandle, cancelMac: () => void, rememberDevice = true) {
  const [connectAttempt, setConnectAttempt] = useState<Promise<void> | null>(null);
  const [reconnect, setReconnect] = useState<Reconnect | null>(null);
  const [connecting, setConnecting] = useState(false);
  const request = useRef(0);
  const pending = useRef(false);
  useLayoutEffect(() => () => {
    request.current++;
    pending.current = false;
  }, []);

  const runConnection = useCallback(async (connect: Connect) => {
    if (pending.current) return;
    pending.current = true;
    setConnecting(true);
    const id = ++request.current;
    const isCurrent = () => id === request.current;
    const remember = rememberDevice ? rememberCubeSelection() : undefined;
    try {
      await connect(isCurrent, deviceId => { if (isCurrent()) remember?.(deviceId); });
    } finally {
      if (isCurrent()) {
        pending.current = false;
        setConnecting(false);
      }
    }
  }, [rememberDevice]);

  const connectCube = useCallback((pick?: ConnectPickOptions, device?: BluetoothDevice) => runConnection(async (isCurrent, remember) => {
    const onConnected = (id: string) => {
      if (!isCurrent()) return;
      remember(id);
      setReconnect(null);
    };
    if (device) await cube.connectDevice(device, onConnected);
    else await cube.connect(rememberDevice ? { ...pick, onDeviceConnected: onConnected } : pick);
  }), [cube, rememberDevice, runConnection]);

  const observeAttempt = useCallback((attempt: Promise<void>) => {
    setConnectAttempt(attempt);
    // The device modal handles and displays the original rejection.
    void attempt.catch(() => {});
  }, []);

  const start = useCallback(() => {
    if (cube.status.connected || pending.current) return;
    const lastDeviceId = rememberDevice ? readLastCubeDeviceId() : undefined;
    if (!lastDeviceId || !canReconnectRememberedCube(lastDeviceId)) {
      observeAttempt(connectCube());
      return;
    }
    setReconnect({ phase: 'connecting', deviceId: lastDeviceId });
    observeAttempt(runConnection(async isCurrent => {
      const connected = await cube.preconnectGrantedDevice(lastDeviceId).catch(() => false);
      if (!isCurrent()) return;
      if (connected) {
        setReconnect(null);
        return;
      }
      cancelMac();
      const devices = await listOtherGrantedSmartCubes(lastDeviceId);
      if (!isCurrent()) return;
      setReconnect({ phase: 'picker', devices });
      if (!devices.length && navigator.userActivation?.isActive !== false) {
        pending.current = false;
        await connectCube();
      }
    }));
  }, [cancelMac, connectCube, cube, observeAttempt, rememberDevice, runConnection]);

  const cancelPending = useCallback((keepConnected = false) => {
    request.current++;
    cancelMac();
    if (pending.current && !(keepConnected && cube.status.connected)) cube.disconnect();
    pending.current = false;
    setConnecting(false);
  }, [cancelMac, cube]);

  const stop = useCallback((keepConnected = false) => {
    cancelPending(keepConnected);
    setReconnect(null);
    setConnectAttempt(null);
  }, [cancelPending]);

  const skipRememberedReconnect = () => {
    if (reconnect?.phase !== 'connecting') return;
    cancelPending();
    const picker = { phase: 'picker' as const, devices: [] };
    setReconnect(picker);
    // Start the browser chooser within the click's user activation.
    observeAttempt(connectCube());
    void listOtherGrantedSmartCubes(reconnect.deviceId).then(devices => {
      setReconnect(current => current === picker ? { ...picker, devices } : current);
    });
  };

  return {
    connectCube, connecting, runConnection, start, stop,
    modalProps: {
      connectAttempt,
      onSkipRememberedReconnect: reconnect?.phase === 'connecting' ? skipRememberedReconnect : undefined,
      fallbackPicker: reconnect?.phase === 'picker' ? {
        devices: reconnect.devices.map(device => ({ id: device.id, name: device.name?.trim() || tr(TIMER_DEVICE_CENTER_LABELS['smart-cube']) })),
        connect: (deviceId?: string) => connectCube(undefined, reconnect.devices.find(device => device.id === deviceId)),
      } : undefined,
    },
  };
}
