// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { CuberModal } from '@/app/[lang]/wca/comp/[slug]/CompDetailPage';

vi.mock('@/components/LangToggle', () => ({ default: () => null }));

it('filters actual rounds by event in either language or by formatted score without inventing a partial AoXR', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const round = (i: string) => ({ i, e: '333bf', f: '3', co: 0, tl: 0, n: 1, s: 1, rn: 1, tt: 3, name: i });
  const result = (r: string, b: number) => ({ i: 1, n: 1, c: 1, e: '333bf', r, f: '3', b, a: b, v: [b, b, b, 0, 0], sr: '', ar: '' });
  try {
    await act(async () => root.render(createElement(CuberModal, {
      number: 1, isZh: false, pbMap: {}, onClose: vi.fn(), onSelectRound: vi.fn(),
      data: {
        slug: 'Test2026', compId: 1, name: 'Test', type: 'wca', fetchedAt: 0,
        events: [{ i: '333bf', name: 'BLD', rs: [round('1'), round('f')] }],
        users: { '1': { number: 1, name: 'Test', wcaid: '2020TEST01', region: 'CN' } },
        resultsByRound: { '333bf:1': [result('1', 900)], '333bf:f': [result('f', 800)] },
      },
    })));
    const input = host.querySelector('input')!;
    const search = async (value: string) => {
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      return host.querySelectorAll('.comp-modal-row-clickable').length;
    };
    expect(await search('8.00')).toBe(1);
    expect(host.textContent).not.toContain('Ao2R');
    expect(await search('8x00')).toBe(0);
    expect(await search('三盲')).toBe(2);
    expect(await search('BLINDFOLDED')).toBe(2);
    expect(await search('  ')).toBe(2);
    expect(host.textContent).toContain('Ao2R');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
