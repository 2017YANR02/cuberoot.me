// GAN V2/V3 may omit the first reply. Recheck inside the serialized write
// queue too, since a notification or disconnect can beat a queued retry.
export function scheduleGanBatteryRetry(
  state: { battery: number | null },
  request: (pending: () => boolean) => Promise<void>,
): () => void {
  let active = true;
  const pending = () => active && state.battery === null;
  const timer = setTimeout(() => {
    if (pending()) void request(pending);
  }, 1000);
  return () => {
    active = false;
    clearTimeout(timer);
  };
}
