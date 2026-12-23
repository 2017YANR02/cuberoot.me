import { matchesVideoFile } from './splits-file';

type PickerWindow = Window & {
  showDirectoryPicker?: (options: { mode: 'readwrite'; startIn?: FileSystemFileHandle }) => Promise<FileSystemDirectoryHandle>;
  showOpenFilePicker?: (options: {
    types: { accept: Record<string, string[]> }[];
  }) => Promise<FileSystemFileHandle[]>;
};

// A File from a plain input has no parent information. Keep the actual handle
// with each File for as long as that import is alive, never a guessed path.
const originals = new WeakMap<File, FileSystemFileHandle>();

async function sourceFile(handle: FileSystemFileHandle) {
  const file = await handle.getFile();
  originals.set(file, handle);
  return file;
}

export function droppedVideo(data: DataTransfer): Promise<File | undefined> {
  const file = data.files[0];
  const item = Array.from(data.items).find(item => item.kind === 'file') as
    (DataTransferItem & { getAsFileSystemHandle?: () => Promise<FileSystemHandle | null> }) | undefined;
  // Obtain the handle during the drop event, before the first await.
  if (!item?.getAsFileSystemHandle) return Promise.resolve(file);
  return item.getAsFileSystemHandle().then(handle =>
    handle?.kind === 'file' ? sourceFile(handle as FileSystemFileHandle) : file
  ).catch(() => file);
}

export async function pickVideo(fallback: () => void) {
  const browser = window as PickerWindow;
  if (!browser.showOpenFilePicker || !canPickVideoFolder()) return fallback();
  try {
    const [handle] = await browser.showOpenFilePicker({
      types: [{ accept: { 'video/*': ['.mov', '.mp4', '.webm', '.m4v', '.mkv', '.avi'] } }],
    });
    return await sourceFile(handle);
  } catch (error) {
    if ((error as DOMException).name !== 'AbortError') fallback();
  }
}

export function canPickVideoFolder() {
  return typeof window !== 'undefined' && typeof (window as PickerWindow).showDirectoryPicker === 'function';
}

export function pickVideoFolder(file: File) {
  return (window as PickerWindow).showDirectoryPicker!({ mode: 'readwrite', startIn: originals.get(file) });
}

export function hasVideoHandle(file: File) {
  return originals.has(file);
}

export async function locateVideo(root: FileSystemDirectoryHandle, file: File, restore?: () => Promise<boolean>) {
  const source = originals.get(file);
  let dir = root;
  if (source) {
    const path = await root.resolve(source);
    if (!path?.length || path.at(-1) !== file.name) return null;
    // Ask only after resolve identifies this specific previously selected root.
    if (restore && !await restore()) throw new DOMException('Access declined', 'AbortError');
    for (const part of path.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
  } else if (restore) {
    return null;
  }
  const handle = await findOriginal(dir, file);
  return handle ? { dir, handle } : null;
}

export async function findOriginal(dir: FileSystemDirectoryHandle, file: File) {
  try {
    const handle = await dir.getFileHandle(file.name);
    const source = originals.get(file);
    if (source && !await source.isSameEntry(handle)) return null;
    if (await matchesVideoFile(file, await handle.getFile())) return handle;
  } catch { /* Missing, disconnected or no longer authorized. */ }
  return null;
}

// Serialize name selection and writing across tabs on this origin.
export async function saveCut(dir: FileSystemDirectoryHandle, original: File, base: string, result: File, signal: AbortSignal) {
  async function write() {
    if (!await findOriginal(dir, original)) throw new DOMException('Video mismatch', 'NotFoundError');
    for (let i = 1; ; i++) {
      signal.throwIfAborted();
      const name = i === 1 ? base + '.mp4' : base + ' (' + i + ').mp4';
      try {
        await dir.getFileHandle(name);
        continue;
      } catch (error) {
        if (!(error instanceof DOMException)) throw error;
        if (error.name === 'TypeMismatchError') continue;
        if (error.name !== 'NotFoundError') throw error;
      }
      const handle = await dir.getFileHandle(name, { create: true });
      if ((await handle.getFile()).size !== 0) continue;
      const writable = await handle.createWritable();
      await result.stream().pipeTo(writable, { signal });
      if ((await handle.getFile()).size !== result.size) throw new Error('Incomplete write');
      return name;
    }
  }
  return navigator.locks ? navigator.locks.request('frame-count-cut', { signal }, write) : write();
}
