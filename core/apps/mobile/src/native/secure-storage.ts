import { SecureStorage, KeychainAccess } from '@aparajita/capacitor-secure-storage';

export interface MobileSecureStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

let secureStorageReady: Promise<void> | null = null;

const mobilePrefix = 'cuberoot_mobile_';
const legacyPrefix = 'capacitor-storage_';
const mobileKeys = new Set(['session', 'pending_auth', 'record_push_device', 'net_battle_session', 'uu_remote_v1']);

async function initializeSecureStorage(): Promise<void> {
  // Capacitor lazy-loads the JS plugin. Concurrent first calls can configure
  // different instances, leaving the surviving one on the default prefix.
  await SecureStorage.setKeyPrefix(legacyPrefix);
  await SecureStorage.setSynchronize(false);
  await SecureStorage.setDefaultKeychainAccess(KeychainAccess.whenUnlockedThisDeviceOnly);
  const legacyKeys = (await SecureStorage.keys(false)).filter(key => mobileKeys.has(key));
  if (legacyKeys.length) {
    await SecureStorage.setKeyPrefix('');
    for (const key of legacyKeys) {
      const oldKey = legacyPrefix + key;
      const newKey = mobilePrefix + key;
      const oldValue = await SecureStorage.getItem(oldKey);
      if (oldValue === null) continue;
      if (await SecureStorage.getItem(newKey) === null) {
        await SecureStorage.setItem(newKey, oldValue);
        if (await SecureStorage.getItem(newKey) !== oldValue) throw new Error('Secure storage migration failed');
      }
      await SecureStorage.removeItem(oldKey);
    }
  }
  await SecureStorage.setKeyPrefix(mobilePrefix);
}

function prepareSecureStorage(): Promise<void> {
  if (!secureStorageReady) {
    secureStorageReady = initializeSecureStorage().catch((error: unknown) => {
      secureStorageReady = null;
      throw error;
    });
  }
  return secureStorageReady;
}

/** Shared Android/iOS secret store; auth and online battle use one native adapter. */
export const nativeMobileSecureStorage: MobileSecureStorage = {
  async getItem(key) {
    await prepareSecureStorage();
    // set() JSON-encodes even strings; getItem() would expose that outer encoding.
    // Keep the existing format so pending logins and sessions from older builds survive.
    const value = await SecureStorage.get(key, false, false);
    if (value === null || typeof value === 'string') return value;
    throw new Error('Invalid mobile secure-storage value');
  },
  async setItem(key, value) {
    await prepareSecureStorage();
    await SecureStorage.set(key, value, false, false, KeychainAccess.whenUnlockedThisDeviceOnly);
  },
  async removeItem(key) {
    await prepareSecureStorage();
    await SecureStorage.removeItem(key);
  },
};
