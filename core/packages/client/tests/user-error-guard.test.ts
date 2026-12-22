import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  formatBluetoothError,
  formatMicrophoneError,
  formatUserError,
  isBluetoothSelectionCancelled,
} from '@cuberoot/shared/user-error';
import { authErrorText } from '@cuberoot/app-ui/account-forms';

const clientRoot = process.cwd();

describe('user-facing error localization guard (Shift Left)', () => {
  it('routes Website Bluetooth, BLE picker, PlatformState, and social auth errors through localized formatters', () => {
    const bluetoothModal = readFileSync(resolve(clientRoot, 'components/BluetoothModal.tsx'), 'utf8');
    expect(bluetoothModal).toContain('formatBluetoothError');
    expect(bluetoothModal).toContain('isBluetoothSelectionCancelled');
    expect(bluetoothModal).not.toContain('describeError(');

    const localBlePicker = readFileSync(resolve(clientRoot, 'components/LocalBleDevicePicker.tsx'), 'utf8');
    expect(localBlePicker).toContain('formatBluetoothError');
    expect(localBlePicker).toContain('isBluetoothSelectionCancelled');

    const platformState = readFileSync(resolve(clientRoot, 'components/platform/PlatformState.tsx'), 'utf8');
    expect(platformState).toContain('userErrorMessage');

    const socialCallback = readFileSync(resolve(clientRoot, 'app/auth/social/callback/page.tsx'), 'utf8');
    expect(socialCallback).toContain('authErrorText');
  });

  it('guarantees unknown raw English or technical errors never leak into Chinese UI', () => {
    const rawErrors: unknown[] = [
      new Error('Smart cube selection cancelled'),
      new TypeError('Failed to fetch'),
      new Error('Load failed'),
      new Error('API error 502'),
      new Error('HTTP 500'),
      new Error('GATT Server is disconnected'),
      new Error('SDK timeout'),
      new Error('Unexpected token < in JSON at position 0'),
      new Error('Some internal English error'),
    ];
    for (const err of rawErrors) {
      const msg = formatUserError(err, 'zh');
      expect(msg).toMatch(/[\u4e00-\u9fff]/);
      expect(msg).not.toMatch(/Smart cube|Failed to fetch|Load failed|API error|HTTP 500|GATT|SDK timeout|Unexpected token|internal English/i);

      const bt = formatBluetoothError(err, 'zh', 'smart-cube');
      expect(bt).toMatch(/[\u4e00-\u9fff]/);
      expect(bt).not.toMatch(/Smart cube|GATT|API error|HTTP 500|internal English/i);

      const mic = formatMicrophoneError(err, 'zh');
      expect(mic).toMatch(/[\u4e00-\u9fff]/);
      expect(mic).not.toMatch(/Smart cube|Failed to fetch|internal English/i);

      const auth = authErrorText(err instanceof Error ? err.message : String(err), (zh) => zh);
      expect(auth).toMatch(/[\u4e00-\u9fff]/);
      expect(auth).not.toMatch(/Smart cube|Failed to fetch|API error|internal English/i);
    }
    expect(isBluetoothSelectionCancelled(new Error('Smart cube selection cancelled'))).toBe(true);
  });
});
