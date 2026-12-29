import type { Project, Source } from '@/lib/video-tools/round/project';

type Stored = Omit<Project, 'clips'> & {
  clips: (Omit<Project['clips'][number], 'source'> & { file: File })[];
};

async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('cuberoot-round-films', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('films');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('films', mode);
      const request = action(tx.objectStore('films'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

// Explicit local saves only. Keep one File per recording, never serialize
// timeline methods, decoder buffers or temporary blob URLs.
export function saveFilm(project: Project, key: string) {
  const data: Stored = { ...project, clips: project.clips.map(({ source, ...clip }) => ({ ...clip, file: source.file })) };
  return transaction('readwrite', store => store.put(data, key));
}
export async function openFilm(key: string, inspect: (file: File) => Promise<Source>): Promise<Project> {
  const data = await transaction<Stored>('readonly', store => store.get(key));
  const sources = new Map<File, Promise<Source>>();
  const clips = await Promise.all(data.clips.map(async ({ file, ...clip }) => {
    if (!sources.has(file)) sources.set(file, inspect(file));
    return { ...clip, source: await sources.get(file)! };
  }));
  return { ...data, clips };
}
export const savedFilms = () => transaction('readonly', store => store.getAllKeys()).then(keys => keys.map(String).reverse());
export const deleteFilm = (key: string) => transaction('readwrite', store => store.delete(key));
