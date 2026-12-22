'use client';

import { TimerSmartCubeDeviceModal } from '@cuberoot/timer-ui';
import type { TimerSmartCubeAvailableDevice } from '@cuberoot/timer-ui';
import { formatBluetoothError, isBluetoothSelectionCancelled } from '@cuberoot/shared/user-error';
import { tr } from '@/i18n/tr';

export interface LocalBleDevicePickerProps {
  devices: readonly TimerSmartCubeAvailableDevice[];
  scanning: boolean;
  showAll: boolean;
  error: string | null;
  onSelect(deviceId: string): void;
  onRescan(): void;
  onToggleShowAll(): void;
  onCancel(): void;
}

export default function LocalBleDevicePicker({
  devices,
  scanning,
  showAll,
  error,
  onSelect,
  onRescan,
  onToggleShowAll,
  onCancel,
}: LocalBleDevicePickerProps) {
  const language = tr<'en' | 'zh'>({ en: 'en', zh: 'zh' });
  const visibleError = error && !isBluetoothSelectionCancelled(error)
    ? formatBluetoothError(error, language, 'bluetooth')
    : null;

  return (
    <TimerSmartCubeDeviceModal
      availableDevices={devices}
      capabilities={{
        connect: true,
        scan: true,
        disconnect: false,
        reset: false,
        gyro: false,
      }}
      className="timer-modal bluetooth-modal"
      connectionFailure={visibleError ? (
        <div className="modal-section bt-warn" role="alert">
          <p>{visibleError}</p>
        </div>
      ) : undefined}
      devicePickerLabels={{
        scan: tr({ zh: '重新扫描', en: 'Scan again' }),
        empty: showAll
          ? tr({ zh: '附近暂未发现蓝牙设备，请唤醒魔方后重试', en: 'No nearby Bluetooth devices found. Wake your cube and retry.' })
          : tr({ zh: '暂未发现智能魔方，请转动唤醒魔方，或展开全部蓝牙设备', en: 'No smart cube found yet. Turn your cube to wake it, or show all devices.' }),
      }}
      footer={(
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 12 }}>
          <button
            className="timer-smart-cube-device__scan"
            onClick={onToggleShowAll}
            type="button"
          >
            {showAll
              ? tr({ zh: '仅显示魔方与计时器', en: 'Cubes & timers only' })
              : tr({ zh: '显示全部蓝牙设备', en: 'Show all Bluetooth devices' })}
          </button>
          <button
            className="timer-smart-cube-device__action modal-action-btn"
            onClick={onCancel}
            type="button"
          >
            {tr({ zh: '取消', en: 'Cancel' })}
          </button>
        </div>
      )}
      intro={(
        <p className="bt-tip" style={{ margin: '0 0 10px' }}>
          {tr({
            zh: '当前通过本机蓝牙桥接扫描设备，点击下方魔方即可连接。',
            en: 'Scanning via the local Bluetooth bridge. Select your cube below to connect.',
          })}
        </p>
      )}
      language={language}
      onClose={onCancel}
      onConnect={(deviceId) => {
        if (deviceId) onSelect(deviceId);
      }}
      onScan={onRescan}
      scanning={scanning}
      snapshot={{
        battery: null,
        deviceName: null,
        hasGyro: false,
        lastMove: null,
        phase: visibleError ? 'error' : 'idle',
        protocol: null,
        solved: null,
      }}
      title={tr({ zh: '选择蓝牙设备', en: 'Select Bluetooth device' })}
    />
  );
}
