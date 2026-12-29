import { afterEach, describe, expect, it, vi } from 'vitest';
import { navigateIsolatedToolDocument } from '@/lib/entry-navigation';

describe('COOP/COEP navigation', () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each([
    ['/zh/scramble/symmetry', '/zh/scramble/solver?event=333&state=URFDLB', true],
    ['/en/scramble/solver', '/en/analyzer', true],
    ['/scramble/solver?event=222', '?event=333', true],
    ['/zh/scramble/solver?event=333', '?event=skewb', true],
    ['/scramble/solver', '?event=333&tool=distribution', false],
    ['/scramble/solver?event=clock', '/scramble/solver?event=222', false],
    ['/scramble/solver', '/frame-count', true],
    ['/frame-count', '/wca', true],
    ['/', '/zh/frame-count?mode=record', true],
    ['/frame-count?mode=cut', '?mode=record', false],
    ['/scramble/solver', 'https://other.example/frame-count', false],
  ] as const)('%s to %s', (from, to, hard) => {
    const current = new URL(from, 'https://example.test');
    const assign = vi.fn(), replace = vi.fn();
    vi.stubGlobal('window', { location: { href: current.href, origin: current.origin, assign, replace } });
    expect(navigateIsolatedToolDocument(to)).toBe(hard);
    expect(navigateIsolatedToolDocument(to, true)).toBe(hard);
    for (const navigate of [assign, replace]) {
      expect(navigate.mock.calls).toEqual(hard ? [[new URL(to, current).href]] : []);
    }
  });
});
