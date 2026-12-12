// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { loadLibrarySource } from '@/lib/alg-library-cache';
import { caseAlgRows } from '@/app/[lang]/sim/SimAlgOptions';
import AlgsPanel from '@/app/[lang]/sim/AlgsPanel';

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: (copy: { en: string }) => copy.en }));
vi.mock('@/lib/alg_case_alignment', async original => ({ ...await original<typeof import('@/lib/alg_case_alignment')>(), alignAlgFile: async (file: unknown) => file }));
vi.mock('@/lib/alg-library-cache', async original => ({ ...await original<typeof import('@/lib/alg-library-cache')>(), loadLibrarySource: vi.fn(async () => ({
  puzzle: '3x3', set: 'f2l',
  cases: [
    { name: 'First', oriNames: ['Back Left', 'Front Right'], sticker: { kind: 'f2l' }, setup: 'U', algs: [[{ alg: "L' U' L" }], [{ alg: "R U R'" }]] },
    { name: 'Second', sticker: { kind: 'f2l' }, setup: 'D', algs: [[{ alg: "F R F'", algHtml: "<s>F</s> R F'" }, { alg: "R' D F2" }], [{ alg: "F2 U'", setup: 'U F2' }]] },
  ],
})) }));

it('filters by case or formula while preserving the original selected case', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onSelect = vi.fn();
  const search = async (value: string) => {
    const input = host.querySelector('input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
  try {
    await act(async () => root.render(createElement(AlgsPanel, { activePuzzle: 3, onSelect })));
    expect(host.querySelector('.sim-algs-alg s')?.textContent).toBe('F');
    const first = host.querySelector<HTMLButtonElement>('.sim-algs-item')!;
    expect(first.querySelector('.sim-algs-alg')?.textContent).toBe("R U R'");
    await act(async () => first.click());
    expect(onSelect).toHaveBeenLastCalledWith('U', "R U R'", 'First', undefined, "f2l/First/1/alg:R U R'");
    await search("L' U' L");
    expect(host.querySelectorAll('.sim-algs-item')).toHaveLength(0);
    await search('second');
    const reads = vi.mocked(loadLibrarySource).mock.calls.length;
    await act(async () => root.render(createElement(AlgsPanel, { activePuzzle: 3, onSelect, open: false })));
    await act(async () => root.render(createElement(AlgsPanel, { activePuzzle: 3, onSelect, open: true })));
    expect(vi.mocked(loadLibrarySource).mock.calls.length).toBe(reads + 1);
    expect(host.querySelector('input')?.value).toBe('second');
    expect(host.querySelectorAll('.sim-algs-item')).toHaveLength(3);
    await act(async () => host.querySelector<HTMLButtonElement>('.sim-algs-item')!.click());
    expect(onSelect).toHaveBeenCalledWith('D', "F R F'", 'Second', "<s>F</s> R F'", expect.stringContaining("f2l/Second/0/alg:F R F'"));
    await search("R U R'");
    expect(host.querySelector('.sim-algs-name')?.textContent).toContain('First');
    await search('F2');
    const matches = Array.from(host.querySelectorAll<HTMLButtonElement>('.sim-algs-item'));
    expect(matches.map(row => row.querySelector('.sim-algs-alg')?.textContent)).toEqual(["R' D F2", "F2 U'"]);
    await act(async () => matches[1].click());
    expect(onSelect).toHaveBeenLastCalledWith('U F2', "F2 U'", 'Second', undefined, "f2l/Second/1/alg:F2 U'");
    expect(matches[1].classList.contains('active')).toBe(true);
    expect(matches[0].classList.contains('active')).toBe(false);
    const file = await loadLibrarySource('3x3', 'f2l');
    const changed = structuredClone(file);
    changed.cases[1].algs[0].unshift({ alg: "L U L'", algHtml: "<u>L</u> U L'" });
    vi.mocked(loadLibrarySource).mockResolvedValueOnce(changed);
    await act(async () => root.render(createElement(AlgsPanel, { activePuzzle: 3, onSelect, open: false })));
    await act(async () => root.render(createElement(AlgsPanel, { activePuzzle: 3, onSelect, open: true })));
    await search('');
    const updated = host.querySelectorAll<HTMLButtonElement>('.sim-algs-item')[1];
    expect(updated.querySelector('.sim-algs-alg')?.textContent).toBe("L U L'");
    expect(updated.querySelector('u')?.textContent).toBe('L');
    await act(async () => updated.click());
    expect(onSelect).toHaveBeenLastCalledWith('D', "L U L'", 'Second', "<u>L</u> U L'", expect.any(String));
    await search('missing');
    expect(host.textContent).toContain('No matching algorithms');
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});

it.each(['f2l', 'adv-f2l'])('uses the named FR slot in %s and keeps each alternative attached to its library entry', async set => {
  const file = await loadLibrarySource('3x3', set);
  const c = file.cases[0];
  const fr = c.oriNames!.indexOf('Front Right');
  const alternatives = caseAlgRows('3x3', set, c);
  expect(alternatives.map(row => row.orientation)).toEqual([fr, 0]);
  const picker = caseAlgRows('3x3', set, c, true);
  expect(picker).toHaveLength(1);
  expect(picker[0].entry).toBe(c.algs[fr][0]);
  expect(picker[0].ref).toBe(alternatives[0].ref);
});
