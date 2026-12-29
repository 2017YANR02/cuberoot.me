// Run on entry and foregrounding, without keeping a timer alive in background tabs.
export function pollWhileVisible(update: (urgent: boolean) => void, interval: number) {
  let timer: number | undefined;
  const stop = () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', sync);
  };
  const sync = () => {
    window.clearInterval(timer);
    if (document.visibilityState !== 'visible') return;
    if (interval > 0) timer = window.setInterval(() => update(false), interval);
    else stop(); // A static result only needs its initial read.
    update(true);
  };
  document.addEventListener('visibilitychange', sync);
  sync();
  return stop;
}
