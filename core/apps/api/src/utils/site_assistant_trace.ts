// Durations belong to one request and one monotonic clock. A tool can be
// waiting on several parallel reads while a model call is also in flight.
export type AssistantPhase = 'auth'|'quota'|'model'|'review'|'data'|'page'|'tool'|'total'|'provider'|'interpret'|'assemble'|'dispatch'|'source'|'restore'|'persist';

export function assistantTrace(start: number, clock = () => performance.now()) {
  type Meter = { active: number; since: number; elapsed: number; count: number };
  const meters = new Map<AssistantPhase|'busy', Meter>();
  const elapsed = (m: Meter, now: number) => m.elapsed + (m.active ? Math.max(0, now - m.since) : 0);
  function enter(key: AssistantPhase|'busy', now: number) {
    const meter = meters.get(key) ?? { active: 0, since: now, elapsed: 0, count: 0 };
    meters.set(key, meter);
    if (meter.active === 0) meter.since = now;
    meter.active++;
    meter.count++;
    return meter;
  }
  function leave(meter: Meter, now: number) {
    meter.active--;
    if (meter.active === 0) meter.elapsed += Math.max(0, now - meter.since);
  }
  function begin(phase: AssistantPhase) {
    const now = clock();
    const meter = enter(phase, now);
    const busy = phase !== 'total' && phase !== 'dispatch' ? enter('busy', now) : undefined;
    let ended = false;
    return () => {
      if (ended) return;
      ended = true;
      const end = clock();
      leave(meter, end);
      if (busy) leave(busy, end);
    };
  }
  return {
    begin,
    async measure<T>(phase: AssistantPhase, work: () => Promise<T>) {
      const end=begin(phase);
      try { return await work(); } finally { end(); }
    },
    snapshot() {
      const now = clock();
      const phases: Partial<Record<AssistantPhase, {ms:number; calls:number; inFlight:number}>> = {};
      for (const [key,m] of meters) {
        if (key !== 'busy') phases[key] = {ms:Math.round(elapsed(m,now)), calls:m.count, inFlight:m.active};
      }
      const busy = meters.get('busy');
      const measuredMs = busy ? Math.round(elapsed(busy,now)) : 0;
      return {version:1, phases, measuredMs, unattributedMs:Math.max(0,Math.round(now-start)-measuredMs)};
    },
  };
}
