'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';

export type Scheme = 'light' | 'dark';
import { wallpaperDefaults as defaults, type WallpaperAdjustments as Adjustments } from '@cuberoot/shared/appearance';
export { defaults, type Adjustments };
export { wallpaperCenter as center, wallpaperFrame as frame, moveWallpaper } from '@cuberoot/shared/appearance';
export type Photo = { id: string; width: number; height: number; thumbnail: string } & Record<Scheme, Adjustments>;
export type Draft = Photo & { blob: Blob; fresh?: boolean };
type StoredImage = Blob | { bytes: ArrayBuffer; type: string };
export const photoTypes = 'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif';
const event = 'cuberoot:wallpaper-change';
const revision = 'wallpaper.v1.revision';
const key = (scheme: Scheme) => 'wallpaper.v1.' + scheme;
function subscribe(refresh: () => void, libraryOnly = false) {
  // Switching the selection (including both schemes) does not change the
  // photo library. Only the newly selected image needs to be loaded.
  const changed = (e: StorageEvent) => {
    if (!e.key || (libraryOnly ? e.key === revision : e.key.startsWith('wallpaper.v1.'))) refresh();
  };
  const name = libraryOnly ? revision : event;
  window.addEventListener(name, refresh);
  window.addEventListener('storage', changed);
  return () => { window.removeEventListener(name, refresh); window.removeEventListener('storage', changed); };
}
// Only the existing automatic fallback travels with account settings.
export function useWallpaperId(scheme: Scheme, choice: string) {
  return useSyncExternalStore(subscribe, () => {
    try { return choice === 'auto' ? localStorage.getItem(key(scheme)) : null; } catch { return null; }
  }, () => null);
}
export function selectPhoto(scheme: Scheme, id: string) {
  localStorage.setItem(key(scheme), id);
  window.dispatchEvent(new Event(event));
}

async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('cuberoot-wallpapers', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('photos', { keyPath: 'id' });
      request.result.createObjectStore('images');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function transact<T>(write: boolean, run: (photos: IDBObjectStore, images: IDBObjectStore) => () => T) {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['photos', 'images'], write ? 'readwrite' : 'readonly');
      const result = run(tx.objectStore('photos'), tx.objectStore('images'));
      tx.oncomplete = () => resolve(result());
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
export async function updatePhoto(photo: Draft, remove = false) {
  const { blob, fresh, ...meta } = photo;
  // Some WebKit stores cannot persist Blob references. Prepare the bytes
  // before starting the transaction, and never rewrite them for crop edits.
  const image: StoredImage | undefined = fresh && !remove
    ? { bytes: await blob.arrayBuffer(), type: blob.type } : undefined;
  await transact(true, (photos, images) => {
    if (remove) { images.delete(meta.id); photos.delete(meta.id); return () => undefined; }
    if (image) {
      images.add(image, meta.id);
      photos.add(meta);
    } else {
      // A different window may have deleted the photo while it was open.
      const existing = images.getKey(meta.id);
      existing.onsuccess = () => {
        if (existing.result === undefined) images.transaction.abort();
        else photos.put(meta);
      };
    }
    return () => undefined;
  });
  if (remove) for (const scheme of ['light', 'dark'] as const) {
    if (localStorage.getItem(key(scheme)) === photo.id) localStorage.removeItem(key(scheme));
  }
  localStorage.setItem(revision, String(Date.now()));
  window.dispatchEvent(new Event(revision));
  window.dispatchEvent(new Event(event));
}
export async function loadPhoto(id: string): Promise<Draft> {
  const { meta, image } = await transact(false, (photos, images) => {
    const image = images.get(id);
    const meta = photos.get(id);
    return () => ({ meta: meta.result, image: image.result as StoredImage | undefined });
  });
  if (!meta || !image) throw Error();
  const blob = image instanceof Blob ? image : new Blob([image.bytes], { type: image.type });
  return { ...meta, blob };
}
export function usePhotos(enabled = true) {
  const [photos, set] = useState<Photo[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let revision = 0;
    function read() {
      const current = ++revision;
      transact(false, photos => { const all = photos.getAll(); return () => all.result; }).then(items => {
        if (current === revision) set(items.reverse());
      }).catch(() => set([]));
    }
    read();
    const stop = subscribe(read, true);
    return () => { revision++; stop(); };
  }, [enabled]);
  return photos;
}
export function usePhoto(id: string | null) {
  const [photo, set] = useState<Draft>();
  useEffect(() => {
    if (!id) { set(undefined); return; }
    let current = true;
    const refresh = () => loadPhoto(id).then(value => { if (current) set(value); })
      .catch(() => { if (current) set(undefined); });
    void refresh();
    const stop = subscribe(refresh, true);
    return () => { current = false; stop(); };
  }, [id]);
  return photo?.id === id ? photo : undefined;
}

export async function importPhoto(file: File): Promise<Draft> {
  if (!photoTypes.split(',').includes(file.type.toLowerCase()) && !/\.(heic|heif)$/i.test(file.name)) throw Error();
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    const canvas = document.createElement('canvas');
    const draw = (limit: number) => {
      const ratio = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    };
    draw(3840);
    const { width, height } = canvas;
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(value => value ? resolve(value) : reject(Error()), 'image/webp', .92));
    draw(320);
    return { id: String(Date.now()), width, height, thumbnail: canvas.toDataURL('image/webp', .8),
      light: defaults, dark: defaults, blob, fresh: true };
  } finally { URL.revokeObjectURL(image.src); }
}
