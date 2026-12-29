/** A single timer tick source shared by the digits, target and split controls. */
export function createRunningClock() {
  let elapsed = 0;
  const listeners = new Set<() => void>();
  return {
    read: () => elapsed,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    update(ms: number) {
      elapsed = ms;
      for (const listener of listeners) listener();
    },
  };
}

export type RunningClock = ReturnType<typeof createRunningClock>;
