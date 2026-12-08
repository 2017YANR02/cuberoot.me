export async function vaultDeviceStore<T>(databaseName: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore('devices'); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction('devices', mode);
      const request = action(transaction.objectStore('devices'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

const unlockDatabase = 'cuberoot-vault-unlock';

interface RememberedKey {
  salt: string;
  key: CryptoKey;
}

export async function readRememberedVaultKey(userId: number, salt: string) {
  const record = await vaultDeviceStore<RememberedKey | undefined>(unlockDatabase, 'readonly', store => store.get(userId));
  if (record?.salt === salt && record.key instanceof CryptoKey && !record.key.extractable
    && record.key.type === 'private' && record.key.algorithm.name === 'RSA-OAEP') return record.key;
  return null;
}

export const rememberVaultKey = (userId: number, salt: string, key: CryptoKey) =>
  vaultDeviceStore(unlockDatabase, 'readwrite', store => store.put({ salt, key }, userId));

export const forgetVaultKey = (userId: number) =>
  vaultDeviceStore(unlockDatabase, 'readwrite', store => store.delete(userId));
