// No account data is broadcast. Listeners re-read their own authorized view.
// A document also receives messages sent by its other channel instances.
let localId: string | undefined;
export function isScheduleChange(data: unknown) {
  return !!data && typeof data === 'object' && 'changedBy' in data &&
    typeof data.changedBy === 'string' && data.changedBy !== localId;
}

export function scheduleChannel(slug: string) {
  try {
    if (typeof window !== 'undefined' && window.BroadcastChannel) {
      return new window.BroadcastChannel('cuberoot:school-schedule:' + slug);
    }
  } catch { /* Focus refresh remains available when storage is restricted. */ }
}

export function announceScheduleChange(path: string) {
  const slug = /^\/v1\/teaching\/organizations\/([^/]+)\/(?:me\/students\/[^/]+\/)?sessions(?:\/|$)/.exec(path)?.[1];
  if (!slug) return;
  const channel = scheduleChannel(slug);
  try { channel?.postMessage({ changedBy: localId ??= crypto.randomUUID() }); } catch { /* A successful save is still successful. */ }
  finally { channel?.close(); }
}
