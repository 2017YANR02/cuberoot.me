/** A worker can fail before sending its first protocol message. All failure
 * paths must leave the same UI and flush timers as a manual stop. */
export function startSearchWorker<T>(
  active: { current: Worker | null },
  create: () => Worker,
  input: unknown,
  onMessage: (message: T) => void,
  onFailure: () => void,
): boolean {
  try {
    const worker = create();
    active.current = worker;
    const fail = () => {
      if (active.current === worker) onFailure();
    };
    worker.onerror = fail;
    worker.onmessageerror = fail;
    worker.onmessage = (event: MessageEvent<T>) => {
      if (active.current === worker) onMessage(event.data);
    };
    worker.postMessage(input);
    return true;
  } catch {
    onFailure();
    return false;
  }
}
