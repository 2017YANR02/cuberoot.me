const todayKey = (owner: string, day: string) => `cuberoot-platform-today:v1:${owner}:${day}`;

const pendingCheckins = new Map<string, Promise<void>>();
const completedCheckins = new Set<string>();

export function checkInOnce(owner: string, day: string, submit: () => Promise<unknown>): Promise<void> {
  const key = todayKey(owner, day);
  if (completedCheckins.has(key)) return Promise.resolve();
  const pending = pendingCheckins.get(key);
  if (pending) return pending;
  const request = Promise.resolve().then(submit).then(() => { completedCheckins.add(key); })
    .finally(() => pendingCheckins.delete(key));
  pendingCheckins.set(key, request);
  return request;
}
