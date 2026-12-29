import { compressImage } from '@/lib/image-compression';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';

export const PHOTO_LIMIT = 24;

export type ShanghaiPhoto = {
  createdAt: number;
  preview: Blob;
  cameraId?: ShanghaiView;
};

// Keep binary previews out of localStorage, editable room data and share URLs.
// Stores only a public preset key when the camera actually reached a landmark.
const STORE = 'photos';

function photoStore(mode: IDBTransactionMode, run: (store: IDBObjectStore) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('cuberoot.space.shanghai', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'createdAt' });
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('photo_storage_blocked'));
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction(STORE, mode);
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        run(tx.objectStore(STORE));
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  });
}

export async function saveShanghaiPhoto(image: Blob, createdAt: number, cameraId?: ShanghaiView) {
  const preview = await compressImage(image, { maxEdge: 960, quality: .86 });
  await photoStore('readwrite', store => {
    store.put({ createdAt, preview, cameraId } satisfies ShanghaiPhoto);
    const keys = store.getAllKeys();
    keys.onsuccess = () => {
      for (const key of keys.result.slice(0, -PHOTO_LIMIT)) store.delete(key);
    };
  });
}

export async function listShanghaiPhotos() {
  const photos: ShanghaiPhoto[] = [];
  await photoStore('readonly', store => {
    const request = store.openCursor(null, 'prev');
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      const { createdAt, preview, cameraId } = cursor.value as ShanghaiPhoto;
      if (Number.isSafeInteger(createdAt) && createdAt > 0 && createdAt <= 8.64e15 &&
          preview instanceof Blob && (preview.type === 'image/webp' || preview.type === 'image/jpeg')) {
        photos.push({ createdAt, preview,
          cameraId: cameraId && Object.hasOwn(SHANGHAI_VIEWS, cameraId) ? cameraId : undefined });
      }
      if (photos.length < PHOTO_LIMIT) cursor.continue();
    };
  });
  return photos;
}

export function deleteShanghaiPhoto(createdAt: number) {
  return photoStore('readwrite', store => { store.delete(createdAt); });
}
