import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  APP_BOOT_EARLY_SCRIPT,
  MIN_SUPPORTED_CHROMIUM_MAJOR,
  MIN_SUPPORTED_SAFARI_MAJOR,
  MIN_SUPPORTED_SAFARI_MINOR,
} from '@/lib/app_boot_early';

const CLIENT = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('abort helpers before hydration', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('provides findLast when an embedded browser lacks it', async () => {
    const native = Object.getOwnPropertyDescriptor(Array.prototype, 'findLast')!;
    try {
      Reflect.deleteProperty(Array.prototype, 'findLast');
      await import('../instrumentation-client');
      expect([1, 2, 3].findLast(value => value < 3)).toBe(2);
      expect([1].findLast(value => value > 4)).toBeUndefined();
      expect(Object.keys([])).not.toContain('findLast');
    } finally {
      Object.defineProperty(Array.prototype, 'findLast', native);
    }
  });

  it('preserves native implementations', async () => {
    const native = { any: vi.fn(), timeout: vi.fn() };
    vi.stubGlobal('AbortSignal', Object.freeze(native));
    await import('../instrumentation-client');
    expect(AbortSignal.any).toBe(native.any);
    expect(AbortSignal.timeout).toBe(native.timeout);
  });

  it('preserves the first cancellation and detaches other listeners', async () => {
    vi.stubGlobal('AbortSignal', {});
    await import('../instrumentation-client');
    const a = new AbortController();
    const b = new AbortController();
    const remove = vi.spyOn(b.signal, 'removeEventListener');
    const combined = AbortSignal.any([a.signal, b.signal, b.signal]);
    expect(combined.aborted).toBe(false);
    a.abort('route changed');
    expect(remove).toHaveBeenCalledTimes(1);
    b.abort('later');
    expect(combined.reason).toBe('route changed');
    expect(AbortSignal.any([b.signal, a.signal]).reason).toBe('later');
    expect(AbortSignal.any([]).aborted).toBe(false);
  });

  it('keeps the timeout reason distinct from user cancellation', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('AbortSignal', {});
    await import('../instrumentation-client');
    const signal = AbortSignal.any([new AbortController().signal, AbortSignal.timeout(5000)]);
    vi.advanceTimersByTime(4999);
    expect(signal.aborted).toBe(false);
    vi.advanceTimersByTime(1);
    expect(signal.reason).toMatchObject({ name: 'TimeoutError' });
  });
});

describe('browser support policy', () => {
  it('keeps the Next 16 baseline instead of targeting an obsolete embedded simulator', () => {
    const pkg = JSON.parse(readFileSync(join(CLIENT, 'package.json'), 'utf8')) as {
      browserslist?: string[];
      dependencies?: { next?: string };
    };

    expect(pkg.dependencies?.next).toMatch(/^16\./);
    expect(pkg.browserslist).toEqual([
      'chrome 111',
      'edge 111',
      'firefox 111',
      'safari 16.4',
    ]);
    expect(MIN_SUPPORTED_CHROMIUM_MAJOR).toBe(111);
    expect([MIN_SUPPORTED_SAFARI_MAJOR, MIN_SUPPORTED_SAFARI_MINOR]).toEqual([16, 4]);
  });

  it('keeps the pre-hydration fallback parseable by obsolete engines', () => {
    expect(APP_BOOT_EARLY_SCRIPT).not.toMatch(/=>|\bconst\b|\blet\b|\?\./);
    expect(APP_BOOT_EARLY_SCRIPT).not.toContain('(?<' + '=');
    expect(APP_BOOT_EARLY_SCRIPT).not.toContain('(?<' + '!');
  });
});
