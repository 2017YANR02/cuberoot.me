import { describe, expect, it } from 'vitest';
import { installedWebEntryUrl, publicRecoveryUrl } from './web-surface-url';

describe('installed website language entry', () => {
  it.each([
    ['https://cuberoot.me/', 'en', 'https://cuberoot.me/en'],
    ['https://cuberoot.me/account', 'en', 'https://cuberoot.me/en/account'],
    ['https://cuberoot.me/zh/account', 'zh', 'https://cuberoot.me/zh/account'],
    ['https://cuberoot.me/zh/account', 'en', 'https://cuberoot.me/en/account'],
    ['https://cuberoot.me/en', 'zh', 'https://cuberoot.me/zh'],
  ] as const)('enters %s with explicit %s without relying on language cookies', (href, language, expected) => {
    expect(installedWebEntryUrl(href, language)).toBe(expected);
  });

  it('preserves tool deep-link state and anchors while the host owns entry language', () => {
    const url = new URL(installedWebEntryUrl(
      'https://cuberoot.me/timer?event=pll&training=%2Falg%2F3x3%2Fpll%2Frun&train.mode=memo&case=A&case=B&lang=zh#results',
      'en',
    ));
    expect(url.pathname).toBe('/en/timer');
    expect(url.searchParams.get('event')).toBe('pll');
    expect(url.searchParams.get('training')).toBe('/alg/3x3/pll/run');
    expect(url.searchParams.get('train.mode')).toBe('memo');
    expect(url.searchParams.getAll('case')).toEqual(['A', 'B']);
    expect(url.searchParams.has('lang')).toBe(false);
    expect(url.hash).toBe('#results');
    expect(installedWebEntryUrl(url.href, 'en')).toBe(url.href);
  });
});

describe('external recovery after an unreachable public entry', () => {
  it.each([
    '/zh',
    '/en/',
    '/zh/wca/comp',
    '/en/wca/comp/Example2026',
    '/zh/wca/comp/Dongguan-Decade_2026?view=result',
    '/zh/wca/comp/DongguanDecade2026?view=result&event=333&round=4',
    '/en/wca/comp/Example2026?view=podium',
    '/en/wca/comp/Example2026?view=info',
    '/en/wca/comp/Example2026?view=schedule',
    '/en/wca/comp/Example2026?view=psych&event=333oh',
  ])('keeps the public path %s', path => {
    expect(publicRecoveryUrl('https://cuberoot.me' + path)).toBe('https://next.cuberoot.me' + path);
  });

  it.each([
    'https://cuberoot.me/zh/account',
    'https://cuberoot.me/en?route=private',
    'https://cuberoot.me/en#private',
    'https://dev.cuberoot.me/zh',
    'https://cuberoot.me/zh/wca/comp/Example2026/registrations',
    'https://cuberoot.me/zh/wca/comp?view=result',
    'https://cuberoot.me/zh/wca/comp/Example2026?view=admin',
    'https://cuberoot.me/zh/wca/comp/Example2026?view=result&token=secret',
    'https://cuberoot.me/zh/wca/comp/Example2026?view=result&event=bad',
    'https://cuberoot.me/zh/wca/comp/Example2026?view=result&round=0',
    'https://cuberoot.me/zh/wca/comp/Example2026?view=result&view=podium',
    'https://cuberoot.me/zh/wca/comp/Example2026?view=result#private',
  ])('never moves private or non-production navigation %s', href => {
    expect(publicRecoveryUrl(href)).toBe(href);
  });
});
