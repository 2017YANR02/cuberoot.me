// Keep the playhead with this tab's editor. A physical turn can be committed
// before its debounced URL write, so the draft and step must travel together.
const storageKey = 'sim.ftoPlayback';

interface FtoPlayback {
  setup: string;
  alg: string;
  step: number;
}

function entryKey(): string | undefined {
  return (window as Window & { navigation?: { currentEntry?: { key: string } } })
    .navigation?.currentEntry?.key;
}

export function saveFtoPlayback(draft: FtoPlayback, mode: string) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({
      ...draft, mode, href: location.href, entry: entryKey(), documentTime: performance.timeOrigin,
    }));
  } catch { /* The simulator also works when browser storage is unavailable. */ }
}

export function readFtoPlayback(setup: string, alg: string, mode: string): FtoPlayback | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if (!saved || saved.mode !== mode || typeof saved.setup !== 'string' || typeof saved.alg !== 'string'
      || !Number.isSafeInteger(saved.step) || saved.step < 0 || typeof saved.href !== 'string') return null;
    const entry = entryKey();
    if (entry ? saved.entry !== entry : saved.documentTime !== performance.timeOrigin
      && (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type !== 'reload') return null;
    // Accept the exact pre-flush URL, or the same editor after its URL write landed.
    if (saved.href !== location.href && (new URL(saved.href).pathname !== location.pathname
      || saved.setup !== setup || saved.alg !== alg)) return null;
    return { setup: saved.setup, alg: saved.alg, step: saved.step };
  } catch { return null; }
}
