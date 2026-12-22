import { describe, expect, it } from 'vitest';
import {
  formatBluetoothError,
  formatMicrophoneError,
  formatUserError,
  isBluetoothSelectionCancelled,
  isTechnicalErrorText,
  isUserCancelledError,
} from '@cuberoot/shared/user-error';

describe('shared user-facing error translation', () => {
  it('recognizes Bluetooth picker cancellations across native plugins and Web Bluetooth', () => {
    expect(isBluetoothSelectionCancelled(new Error('Smart cube selection cancelled'))).toBe(true);
    expect(isBluetoothSelectionCancelled(new Error('User cancelled the requestDevice() chooser.'))).toBe(true);
    expect(isBluetoothSelectionCancelled(new DOMException('Cancelled', 'NotFoundError'))).toBe(true);
    expect(isBluetoothSelectionCancelled(new DOMException('Aborted', 'AbortError'))).toBe(true);
    expect(isBluetoothSelectionCancelled('用户取消选择')).toBe(true);
    expect(isBluetoothSelectionCancelled(new Error('GATT Server is disconnected'))).toBe(false);
    expect(isUserCancelledError(new DOMException('Aborted', 'AbortError'))).toBe(true);
  });

  it('never leaks raw English or technical Bluetooth errors into Chinese UI', () => {
    const samples: unknown[] = [
      new Error('Smart cube selection cancelled'),
      new Error('GATT Server is disconnected. Cannot perform GATT operations.'),
      new DOMException('Timeout', 'TimeoutError'),
      new DOMException('Permission denied', 'SecurityError'),
      new Error('Bluetooth adapter not available'),
      new Error('Unrecognised smart cube: FooCube'),
      new Error('Unknown native error code 133'),
      2,
      { stage: 'adapter-asleep', raw: 2 },
    ];
    for (const sample of samples) {
      const zh = formatBluetoothError(sample, 'zh', 'smart-cube');
      expect(zh).toMatch(/[\u4e00-\u9fff]/);
      expect(zh).not.toMatch(/Smart cube selection cancelled|GATT|TimeoutError|SecurityError|Unrecognised|code 133/i);
      const en = formatBluetoothError(sample, 'en', 'smart-cube');
      expect(en).not.toMatch(/GATT|TimeoutError|SecurityError|code 133|^2$/i);
    }
  });

  it('maps smart-timer and microphone errors cleanly without appending raw exception text', () => {
    expect(formatBluetoothError(new Error('NetworkError: GATT disconnected'), 'zh', 'smart-timer')).toContain('计时器');
    expect(formatBluetoothError(new Error('Weird plugin failure xyz'), 'zh', 'smart-timer')).not.toContain('Weird');
    expect(formatMicrophoneError(new DOMException('denied', 'NotAllowedError'), 'zh')).toContain('麦克风权限');
    expect(formatMicrophoneError(new Error('AudioContext failed to resume'), 'zh')).not.toContain('AudioContext');
    expect(formatMicrophoneError(new Error('AudioContext failed to resume'), 'en')).not.toContain('AudioContext');
  });

  it('sanitizes generic network, HTTP, and runtime errors while preserving intentional user messages', () => {
    expect(formatUserError(new TypeError('Failed to fetch'), 'zh')).toContain('网络连接失败');
    expect(formatUserError(new Error('Load failed'), 'zh')).toContain('网络连接失败');
    expect(formatUserError(new Error('HTTP 503'), 'zh')).toContain('服务暂时不可用');
    expect(formatUserError(new Error('HTTP 401'), 'zh')).toContain('登录状态已失效');
    expect(formatUserError(new Error('HTTP 429'), 'zh')).toContain('操作过于频繁');
    expect(formatUserError(new Error('Raw English backend error'), 'zh', { zh: '保存失败，请重试。', en: 'Save failed.' }))
      .toBe('保存失败，请重试。');
    expect(formatUserError(new Error('手机号格式不正确'), 'zh', { zh: '保存失败。', en: 'Save failed.' }))
      .toBe('手机号格式不正确');
    expect(formatUserError(new Error('手机号格式不正确'), 'en', { zh: '保存失败。', en: 'Save failed.' }))
      .toBe('Save failed.');
    expect(isTechnicalErrorText('TypeError: Cannot read properties of undefined')).toBe(true);
    expect(isTechnicalErrorText('invalid_token')).toBe(true);
  });
});
