// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { set222Mode } from '@/lib/scramble-222-mode';
import { set333Mode } from '@/lib/scramble-333-mode';
import { set555Mode } from '@/lib/scramble-555-mode';
import QuickMode from '@/app/[lang]/scramble/gen/QuickMode';

const engines = vi.hoisted(() => ({ wca: vi.fn(), exotic: vi.fn(), pdf: vi.fn() }));
vi.mock('@/app/[lang]/scramble/gen/_tnoodle-pdf', () => ({ generateTnoodlePdf: engines.pdf }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/hooks/useIvyMode', () => ({ useIvyMode: () => ['default'] }));
vi.mock('@/lib/scramble-redi-mode', () => ({ useRediMode: () => ['default'] }));
vi.mock('@/lib/cubing-scramble', () => ({ TNOODLE_WCA_EVENTS: ['333', '222', '555'], TWIZZLE_NONWCA_EVENTS: [], TWIZZLE_NONWCA_APPEND: [], tnoodleRandomScramble: engines.wca }));
vi.mock('@/lib/cstimer-scramble', () => ({ CSTIMER_EVENTS: [{ id: 'gear' }], CSTIMER_EVENT_IDS: new Set(['gear']), CSTIMER_NONWCA_APPEND: [], isCstimerEvent: (id: string) => id === 'gear', cstimerScramble: engines.exotic }));
vi.mock('@/lib/native-scramble', () => ({ NATIVE_SCRAMBLE_EVENTS: [], NATIVE_SCRAMBLE_EVENT_IDS: [], NATIVE_SCRAMBLE_APPEND: [], isNativeScrambleEvent: () => false, nativeScramblePracticeHint: () => null }));
vi.mock('@/lib/shape-mod-scramble', () => ({ SHAPE_MOD_EVENTS: [], SHAPE_MOD_EVENT_IDS: [], SHAPE_MOD_APPEND: [], isShapeModEvent: () => false }));
vi.mock('@/lib/wca-events', () => ({ eventDisplayName: (id: string) => id }));
vi.mock('@/components/PuzzlePicker/PuzzlePicker', () => ({ default: (props: { onToggle?: (id: string) => void }) => props.onToggle ? createElement('button', { onClick: () => props.onToggle?.('gear'), 'data-add-gear': true }, 'gear') : null }));
vi.mock('@/components/EventIcon', () => ({ EventIcon: () => null }));
vi.mock('@/components/ScramblePreview2D', () => ({ ScramblePreview2D: () => null, eventHasScramblePreview: () => false }));
vi.mock('@/components/ScrambleImageDownload', () => ({ default: () => null }));
vi.mock('@/app/[lang]/scramble/gen/_event-picker', () => ({ scrambleEventPickerGroups: () => [] }));
vi.mock('@/app/[lang]/scramble/gen/EventScrambleOptions', () => ({ default: () => null }));
vi.mock('@/app/[lang]/scramble/gen/CopyAllScramblesButton', () => ({ default: () => null, scrambleClipboardText: (s: string) => s }));
vi.mock('@/app/[lang]/scramble/gen/ScrambleLines', () => ({ default: (props: unknown) => createElement('pre', null, JSON.stringify(props)) }));

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  localStorage.clear();
  engines.wca.mockReset().mockResolvedValue('R U');
  engines.exotic.mockReset().mockRejectedValue(new Error('broken exotic'));
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); });

it('keeps successful WCA output when an exotic fails during full regeneration', async () => {
  await act(async () => root.render(createElement(QuickMode, {
    t: (_zh: string, en: string) => en, subMode: 'batch', showPreview: false,
    onTogglePreview() {}, sq1Compact: false, onSq1CompactChange() {},
  })));
  await act(async () => host.querySelector<HTMLButtonElement>('[data-add-gear]')!.click());
  await act(async () => host.querySelector<HTMLButtonElement>('button[title="Regenerate"]')!.click());
  expect(host.querySelector('[role="alert"]')?.textContent).toContain('gear');
  expect(host.textContent).toContain('R U');
  expect(host.querySelector<HTMLButtonElement>('button[title="Regenerate"]')!.disabled).toBe(false);
  // A failed event is retriable; a previous rejection does not leave loading stuck.
  engines.exotic.mockResolvedValue('U R');
  await act(async () => host.querySelector<HTMLButtonElement>('button[title="Regenerate"]')!.click());
  expect(host.querySelector('[role="alert"]')).toBeNull();
});

it('shows a completed project while another is pending and ignores the removed project\'s late result', async () => {
  let finish!: (value: string) => void;
  engines.exotic.mockImplementation(() => new Promise<string>((resolve) => { finish = resolve; }));
  await act(async () => root.render(createElement(QuickMode, {
    t: (_zh: string, en: string) => en, subMode: 'batch', showPreview: false,
    onTogglePreview() {}, sq1Compact: false, onSq1CompactChange() {},
  })));
  await act(async () => host.querySelector<HTMLButtonElement>('[data-add-gear]')!.click());
  expect(host.textContent).toContain('R U');
  await act(async () => host.querySelector<HTMLButtonElement>('[data-add-gear]')!.click());
  expect(host.querySelector<HTMLButtonElement>('button[title="Regenerate"]')!.disabled).toBe(false);
  await act(async () => finish('late gear result'));
  expect(host.textContent).not.toContain('late gear result');
  expect(host.textContent).toContain('R U');
});

it.each([
  [2, () => set222Mode('wca')],
  [3, () => set333Mode('m2p')],
  [5, () => set555Mode('rs')],
] as const)('refreshes %ix batch output on a mode change and rejects stale work', async (size, change) => {
  await act(async () => root.render(createElement(QuickMode, {
    preset: { size, count: 1 }, t: (_zh: string, en: string) => en, subMode: 'batch', showPreview: false,
    onTogglePreview() {}, sq1Compact: false, onSq1CompactChange() {},
  })));
  expect(host.textContent).toContain('R U');
  let resolve!: (value: string) => void;
  engines.wca.mockImplementationOnce(() => new Promise<string>(done => { resolve = done; }));
  await act(async () => change());
  expect(host.textContent).not.toContain('R U');
  expect(engines.wca).toHaveBeenCalledTimes(2);
  engines.wca.mockResolvedValue('U F');
  await act(async () => host.querySelector<HTMLButtonElement>('[data-add-gear]')!.click());
  await act(async () => resolve('old result'));
  expect(host.textContent).toContain('U F');
  expect(host.textContent).not.toContain('old result');
});

it.each([
  { lang: 0, label: '下载 PDF', message: 'PDF 生成失败' },
  { lang: 1, label: 'Download PDF', message: 'Could not generate the PDF' },
])('reports $label errors inline and retries with a PDF filename', async ({ lang, label, message }) => {
  const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
  engines.pdf.mockRejectedValueOnce(new Error('internal details')).mockResolvedValueOnce(new Blob());
  await act(async () => root.render(createElement(QuickMode, {
    t: (...texts: string[]) => texts[lang], subMode: 'batch', showPreview: false,
    onTogglePreview() {}, sq1Compact: false, onSq1CompactChange() {},
  })));
  const download = host.querySelector<HTMLButtonElement>(`button[title="${label}"]`)!;
  const click = async () => { download.click(); await vi.dynamicImportSettled(); };
  await act(click);
  expect(alert).not.toHaveBeenCalled();
  expect(host.querySelector('[role="alert"]')?.textContent).toContain(message);
  expect(host.textContent).not.toContain('internal details');
  expect(download.disabled).toBe(false);

  let filename = '';
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function(this: HTMLAnchorElement) { filename = this.download; });
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:mock'; }
    static revokeObjectURL() {}
  });
  vi.useFakeTimers();
  try {
    await act(async () => { download.click(); });
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(filename).toMatch(/\.pdf$/);
    vi.advanceTimersByTime(5000);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
