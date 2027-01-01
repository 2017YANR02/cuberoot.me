// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import ReconDetailClient from '@/app/[lang]/recon/[id]/ReconDetailClient';
import { exportReconImages } from '@/lib/export-recon-image';
import { toBlob } from 'html-to-image';
import { listRecons, listRelatedRecons } from '@/lib/recon-api';
import type { ReconSolve } from '@cuberoot/shared/types';

const fixture = vi.hoisted(() => ({
  source: "\nx' z' // insp\n  U' r' R2 U' R2' D' R2 // W psxcross (OB) cancel into\n\nU R' U'D' // xxcross (RG)\n",
  scramble: "R U R'",
  user: null as null | { uid: number; wcaId: string },
  isAdmin: false,
  related: {} as Partial<ReconSolve>,
  error: null as string | null,
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/zh/recon/2795', useParams: () => ({ id: '2795', lang: 'zh' }), useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/app/[lang]/recon/[id]/useReconDetailData', () => ({ useReconDetailData: () => ({
  solve: { id: 2795, event: '3x3', solution: fixture.source, scramble: fixture.scramble, rawTime: 2.51, addedById: 'u7', ...fixture.related },
  loading: false, error: fixture.error,
}) }));
vi.mock('@/lib/auth-store', async original => ({
  ...await original<typeof import('@/lib/auth-store')>(),
  useAuthUser: () => fixture.user,
  useIsAdmin: () => fixture.isAdmin,
}));
vi.mock('@/lib/recon-video-run-api', () => ({ videoRunHistory: vi.fn(async () => []) }));
vi.mock('@/lib/recon-api', async original => ({
  ...await original<typeof import('@/lib/recon-api')>(),
  listComments: vi.fn(async () => []), listRecons: vi.fn(async () => []), listRelatedRecons: vi.fn(async () => []), getSameScramble: vi.fn(async () => []),
}));
vi.mock('@/components/recon/ReconPlayerCanvas', () => ({ default: ({ displayText }: { displayText: string }) => createElement('div', { 'data-player-solution': displayText }) }));
vi.mock('@/components/ScrambleStatistics', () => ({ default: ({ emptyContent }: { emptyContent?: ReactNode }) => emptyContent }));
vi.mock('@/components/ReconNotationBlock', () => ({ ReconNotationBlock: ({ displayText, onToggleCross }: {
  displayText: string; onToggleCross: () => void;
}) => createElement('div', null, createElement('button', { 'data-normalize': true, onClick: onToggleCross }, 'normalize'), displayText) }));
vi.mock('html-to-image', () => ({ toBlob: vi.fn(async () => new Blob(['image'])), getFontEmbedCSS: vi.fn(async () => '') }));

let host: HTMLDivElement;
let root: Root;
const writeText = vi.fn(async () => {});
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  fixture.related = {};
  vi.mocked(listRelatedRecons).mockClear();
  fixture.user = null; fixture.isAdmin = false; fixture.error = null; fixture.scramble = "R U R'";
  writeText.mockClear();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: Promise.resolve() } });
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = () => act(async () => root.render(createElement(NuqsTestingAdapter, { children: createElement(ReconDetailClient) })));
const choose = (index: number) => act(async () => (host.querySelectorAll('.detail-notation-toolbar [role="radio"]')[index] as HTMLButtonElement).click());

it('lets a guest read and copy exact source, independently of normalized display', async () => {
  await render();
  expect(host.querySelector('a[href$="/recon/submit/2795"]')).not.toBeNull();
  expect(host.querySelector('.detail-source-text')).toBeNull();
  await act(async () => (host.querySelector('[data-normalize]') as HTMLButtonElement).click());
  const normalized = host.querySelector('[data-player-solution]')?.getAttribute('data-player-solution');
  expect(normalized).not.toBe(fixture.source);
  await choose(1);
  expect(host.querySelector('.detail-source-text')?.textContent).toBe("R U R'\n" + fixture.source);
  expect(host.querySelector('.detail-scramble-solution')?.hasAttribute('hidden')).toBe(true);
  expect(host.querySelector('[data-player-solution]')?.getAttribute('data-player-solution')).toBe(fixture.source);
  await act(async () => host.querySelector<HTMLButtonElement>('.recon-more-trigger')!.click());
  await act(async () => host.querySelector<HTMLButtonElement>('.recon-more-copy button')!.click());
  expect(writeText).toHaveBeenCalledWith("R U R'\n" + fixture.source);
  await choose(0);
  expect(host.querySelector('.detail-source-text')).toBeNull();
  expect(host.querySelector('.detail-scramble-solution')?.hasAttribute('hidden')).toBe(false);
  expect(host.querySelector('[data-player-solution]')?.getAttribute('data-player-solution')).toBe(normalized);
});

it.each([[7, false], [8, false], [8, true]] as const)('keeps the edit entry available to every viewer (%s, %s)', async (uid, isAdmin) => {
  fixture.user = { uid, wcaId: '' }; fixture.isAdmin = isAdmin;
  await render();
  expect(host.querySelector('a[href$="/recon/submit/2795"]')).not.toBeNull();
  expect([...host.querySelectorAll('.detail-notation-toolbar [role="radio"]')].map(tab => tab.textContent)).toEqual(['Recon', 'Raw']);
  expect(host.querySelector('a[href*="hints=true"]')).toBeNull();
  const share = host.querySelector('.recon-more-share button');
  expect(share?.closest('[inert]')).toBeTruthy();
  await act(async () => host.querySelector<HTMLButtonElement>('.recon-more-trigger')!.click());
  expect(share?.closest('[inert]')).toBeNull();
  await choose(1);
  expect(host.querySelector('[data-player-solution]')?.getAttribute('data-player-solution')).toBe(fixture.source);
  await choose(0);
  expect(host.querySelector('[data-player-solution]')).not.toBeNull();
});

it('does not expose source through the existing private-recon error gate', async () => {
  fixture.error = 'This reconstruction is private';
  await render();
  expect(host.querySelectorAll('.detail-notation-toolbar [role="radio"]')).toHaveLength(0);
  expect(host.textContent).not.toContain(fixture.source);
});

it('exports the formatted notation while the source view is active', async () => {
  await render(); await choose(1);
  const notation = host.querySelector<HTMLElement>('.detail-scramble-solution')!;
  const scrambleLine = document.createElement('div');
  scrambleLine.className = 'detail-scramble-line';
  const copyButton = document.createElement('button');
  copyButton.className = 'recon-case-line-text recon-scramble-copy';
  copyButton.textContent = fixture.scramble;
  scrambleLine.append(copyButton);
  notation.prepend(scrambleLine);
  vi.mocked(toBlob).mockImplementationOnce(async snapshot => {
    expect(snapshot.hidden).toBe(false);
    expect(snapshot.querySelector('.detail-source-text')).toBeNull();
    expect(snapshot.querySelector('.detail-scramble-line .recon-case-line-text')?.textContent).toContain(fixture.scramble);
    expect(snapshot.querySelector('.recon-scramble-copy')).toBeNull();
    expect(snapshot.textContent).toContain('psxcross');
    return new Blob(['image']);
  });
  await exportReconImages(notation, ['black-outline']);
  expect(notation.hidden).toBe(true);
  expect(host.querySelector('.detail-source-text')?.textContent).toBe("R U R'\n" + fixture.source);
});

it('does not add an empty scramble block when no scramble is saved', async () => {
  fixture.scramble = '';
  await render(); await choose(1);
  expect(host.querySelector('.detail-source-text')?.textContent).toBe(fixture.source);
  await act(async () => host.querySelector<HTMLButtonElement>('.recon-more-trigger')!.click());
  await act(async () => host.querySelector<HTMLButtonElement>('.recon-more-copy button')!.click());
  expect(writeText).toHaveBeenCalledWith(fixture.source);
});


it('shares one scoped query across round and practice tables and ignores a late result from the previous viewer', async () => {
  fixture.related = { person: 'Example', official: 'practice', comp: 'Home', round: '1', solveNum: 1 };
  const sibling: ReconSolve = { ...fixture.related, id: 2797, event: '3x3', official: 'practice', solveNum: 2, rawTime: 3 };
  let finish!: (rows: ReconSolve[]) => void;
  vi.mocked(listRelatedRecons).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce([{ ...sibling, id: 2798, visibility: 'private' }]);
  await render();
  expect(listRelatedRecons).toHaveBeenCalledTimes(1);
  expect(listRelatedRecons).toHaveBeenCalledWith(expect.objectContaining({ person: 'Example', event: '3x3' }));
  fixture.user = { uid: 7, wcaId: '' };
  await render();
  await act(async () => finish([sibling]));
  expect(host.querySelector('a[href*="/recon/2798"]')).not.toBeNull();
  expect(host.querySelector('a[href*="/recon/2797"]')).toBeNull();
  expect(listRecons).not.toHaveBeenCalled();
});
