import { invoke } from '@tauri-apps/api/core';

export const desktopSecureStorage = {
  getItem: (key: string) => invoke<string | null>('secure_get', { key }),
  setItem: (key: string, value: string) => invoke<void>('secure_set', { key, value }),
  removeItem: (key: string) => invoke<void>('secure_remove', { key }),
};
