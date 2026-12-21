// Time of first client execution, before React hydration.
if (typeof window !== 'undefined') window.__timerBootTelemetry?.mark?.('client');

// A dependency uses findLast even on older embedded engines.
if (typeof Array.prototype.findLast !== 'function') {
  Object.defineProperty(Array.prototype, 'findLast', {
    configurable: true, writable: true,
    value<T>(this: T[], predicate: (value: T, index: number, array: T[]) => unknown, thisArg?: unknown) {
      if (this == null || typeof predicate !== 'function') throw new TypeError('Invalid findLast call');
      for (let index = this.length - 1; index >= 0; index--) {
        const value = this[index]!;
        if (predicate.call(thisArg, value, index, this)) return value;
      }
      return undefined;
    },
  });
}

// Next runs this before hydration. Some supported browser engines have
// AbortController but lack the static helpers used by client requests.
if (typeof AbortSignal !== 'undefined' && typeof AbortController !== 'undefined') {
  if (typeof AbortSignal.timeout !== 'function') {
    Object.defineProperty(AbortSignal, 'timeout', {
      configurable: true, writable: true,
      value(ms: number) {
        if (!Number.isFinite(ms) || ms < 0 || ms > Number.MAX_SAFE_INTEGER) throw new TypeError('Invalid timeout');
        const controller = new AbortController();
        // A single delay beyond the signed 32-bit limit would fire immediately.
        const schedule = (remaining: number) => {
          const delay = Math.min(remaining, 0x7fffffff);
          setTimeout(() => {
            if (remaining > delay) schedule(remaining - delay);
            else controller.abort(new DOMException('The operation timed out.', 'TimeoutError'));
          }, delay);
        };
        schedule(ms);
        return controller.signal;
      },
    });
  }

  if (typeof AbortSignal.any !== 'function') {
    Object.defineProperty(AbortSignal, 'any', {
      configurable: true, writable: true,
      value(signals: Iterable<AbortSignal>) {
        const controller = new AbortController();
        const sources = new Set(signals);
        for (const source of sources) {
          if (source.aborted) {
            controller.abort(source.reason);
            return controller.signal;
          }
        }
        const onAbort = (event: Event) => {
          const source = event.currentTarget as AbortSignal;
          if (!source.aborted) return;
          for (const signal of sources) signal.removeEventListener('abort', onAbort);
          controller.abort(source.reason);
        };
        for (const source of sources) source.addEventListener('abort', onAbort);
        return controller.signal;
      },
    });
  }
}

export {};
