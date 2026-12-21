import { persistItem } from '@/lib/safe-storage';

// One editor instance owns only the copy it restored or last wrote. Never
// overwrite a different tab's edits when an upload or a submit resolves.
export function editorDeviceDraft(key: string) {
  function read() {
    try { return localStorage.getItem(key); } catch { return undefined; }
  }
  let initial = read();
  let last = initial;
  function write(next: string | null) {
    const current = read();
    if (current === undefined || current !== (last ?? null)) return false;
    if (next !== null) {
      if (!persistItem(key, next)) return false;
    } else {
      try { localStorage.removeItem(key); } catch { return false; }
    }
    last = next;
    return true;
  }
  return {
    initial,
    save: (value: string) => write(value),
    discard: () => { if (last !== initial) write(initial ?? null); },
    complete: () => { if (write(null)) initial = null; },
  };
}
