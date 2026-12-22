import {
  formatBluetoothError,
  formatMicrophoneError,
  formatUserError,
  isBluetoothSelectionCancelled,
  isUserCancelledError,
  type BluetoothErrorKind,
  type UserErrorCopy,
} from '@cuberoot/shared/user-error';
import { tr } from '@/i18n/tr';

function currentLanguage(): 'en' | 'zh' {
  return tr<'en' | 'zh'>({ zh: 'zh', en: 'en' });
}

/**
 * Convert any caught error into clean, localized user-facing copy for website UI.
 * Never exposes raw English or technical exception strings in Chinese UI.
 */
export function userErrorMessage(err: unknown, fallback?: UserErrorCopy): string {
  return formatUserError(err, currentLanguage(), fallback);
}

export function bluetoothErrorMessage(err: unknown, kind: BluetoothErrorKind = 'smart-cube'): string {
  return formatBluetoothError(err, currentLanguage(), kind);
}

export function microphoneErrorMessage(err: unknown): string {
  return formatMicrophoneError(err, currentLanguage());
}

export { isBluetoothSelectionCancelled, isUserCancelledError };
