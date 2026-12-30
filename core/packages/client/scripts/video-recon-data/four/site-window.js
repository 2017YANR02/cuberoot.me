// Installed only in the local development window launched by site.mts.
// All bytes pass over the browser's private process pipe. No upload URL.
(() => {
  if (
    window !== top ||
    location.origin !== 'http://127.0.0.1:3000' ||
    !/^\/(zh|en)\/frame-count\/?$/.test(location.pathname)
  )
    return;
  const active = new Map();
  window.fourReviewProgress = (id, row) => active.get(id)?.progress(row);
  window.fourReviewSlice = async (id, offset, size) => {
    const current = active.get(id);
    if (!current) throw Error('Review cancelled');
    const part = current.file.slice(offset, offset + size);
    const reader = new FileReader();
    return new Promise((resolve, reject) => {
      reader.onerror = () => reject(reader.error);
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(part);
    });
  };
  window.cubeRootLocalFour = async ({ file, start, end, scramble }, progress, signal) => {
    const id = crypto.randomUUID();
    const t0 = performance.now();
    const abort = () => {
      active.delete(id);
      void window.fourReviewNative({ id, cancel: true }).catch(() => {});
    };
    signal.throwIfAborted();
    signal.addEventListener('abort', abort, { once: true });
    active.set(id, { file, progress });
    try {
      const result = await window.fourReviewNative({ id, size: file.size, start, end, scramble });
      signal.throwIfAborted();
      return { ...result, elapsedMs: Math.round(performance.now() - t0) };
    } finally {
      signal.removeEventListener('abort', abort);
      active.delete(id);
    }
  };
})();
