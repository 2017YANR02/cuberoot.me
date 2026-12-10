// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { teacherWidgetSource } from '@cuberoot/shared/platform';
import { TeacherEmbedEditor, type EmbedBlock } from '@/components/teacher-directory/TeacherEmbedEditor';
import { TeacherWidgetContent } from '@/components/teacher-directory/TeacherWidgetContent';
import { teacherEmbedPrefill, isPlainTeacherEditorEnter, type EmbedAutomaticTitles, type TeacherEmbedDraft } from '@/lib/teacher-embed-input';

vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/lib/recon-video-cover', () => ({ loadVideoTitle: async () => null }));
vi.mock('@/lib/recon-api', () => ({ resolveShortUrl: async () => ({ url: '' }) }));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

const blank: EmbedBlock = { kind: 'embed', id: 'embed', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' };
function mountEditor(initial = blank, drafts = new Map<string, TeacherEmbedDraft>()) {
  const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
  const automaticTitles = new Map<string, EmbedAutomaticTitles>();
  function Harness() {
    const [block, setBlock] = useState(initial);
    const [revision, setRevision] = useState(0);
    const source = teacherWidgetSource(block.source ?? '');
    const display = source && createElement('output', { className: 'rendered-source' }, source.src);
    return createElement('form', {
      onSubmit: submit,
      onKeyDownCapture: (event: React.KeyboardEvent) => {
        if (event.target instanceof HTMLInputElement && isPlainTeacherEditorEnter(event)) event.preventDefault();
      },
    }, createElement(TeacherEmbedEditor, { key: revision, block, language: 'zh', automaticTitles, drafts, cities: [], onChange: setBlock, children: display }),
    source && createElement('button', { type: 'button', onClick: () => {
      const saved = block.source!;
      drafts.set(block.id, { source: saved, replacing: true, ...teacherEmbedPrefill(source, saved, block.titleZh) });
      setRevision(value => value + 1);
    } }, '更换'),
    createElement('button', { type: 'submit' }, '保存资料'));
  }
  act(() => root.render(createElement(Harness)));
  return submit;
}

function typeInto(input: HTMLInputElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function pressEnter(input: HTMLInputElement) {
  const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
  act(() => input.dispatchEvent(event));
  return event;
}

it('keeps a valid typed link in the focused input until confirmed', async () => {
  vi.useFakeTimers();
  const submit = mountEditor();
  const input = host.querySelector('input')!;
  typeInto(input, 'cuberoot.me');
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(document.activeElement).toBe(input);
  expect(host.querySelector('.teacher-embed-confirm')?.textContent).toContain('使用此内容');
  expect(host.querySelector('.rendered-source')).toBeNull();
  expect(pressEnter(input).defaultPrevented).toBe(true);
  expect(host.querySelector('.rendered-source')?.textContent).toBe('https://cuberoot.me/');
  expect(host.querySelector('.teacher-embed-editor')).toBeNull();
  expect(submit).not.toHaveBeenCalled();
});

it('applies pasted links without submitting the form', () => {
  const submit = mountEditor();
  expect(pasteText(host.querySelector('input')!, 'https://cuberoot.me').defaultPrevented).toBe(true);
  expect(host.querySelector('.rendered-source')?.textContent).toBe('https://cuberoot.me/');
  expect(submit).not.toHaveBeenCalled();
});

it('renders a WeChat account and copies its value', async () => {
  const writeText = vi.fn(async () => {});
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  try {
    const source = teacherWidgetSource('wechat:cube_teacher')!;
    act(() => root.render(createElement(TeacherWidgetContent, { source, title: '', captionTitle: false })));
    expect(host.querySelector('.teacher-smart-contact')?.textContent).toContain('cube_teacher');
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="复制微信"]')!.click());
    expect(writeText).toHaveBeenCalledWith('cube_teacher');
  } finally {
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
});

it('shows a custom provider cover before the automatic cover and falls back on image failure', () => {
  const source = teacherWidgetSource('https://youtu.be/dQw4w9WgXcQ')!;
  act(() => root.render(createElement(TeacherWidgetContent, { source, title: 'Video', captionTitle: true, customCover: '/cover.webp' })));
  const image = host.querySelector('img')!;
  expect(image.getAttribute('src')).toBe('/cover.webp');
  const link = host.querySelector('.bento-provider')!;
  expect(link.hasAttribute('data-artwork')).toBe(false);
  act(() => image.dispatchEvent(new Event('load')));
  expect(link.hasAttribute('data-artwork')).toBe(true);
  act(() => image.dispatchEvent(new Event('error')));
  expect(link.hasAttribute('data-artwork')).toBe(false);
  expect(host.querySelector('img')?.getAttribute('src')).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
});

it('keeps the provider link and label when Spotify artwork is blocked', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request blocked'));
  try {
    const source = teacherWidgetSource('https://open.spotify.com/track/example')!;
    await act(async () => root.render(createElement(TeacherWidgetContent, { source, title: 'Spotify', captionTitle: false })));
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/oembed?'), expect.anything());
    const link = host.querySelector('.bento-provider');
    expect(link?.getAttribute('href')).toBe(source.href);
    expect(link?.hasAttribute('data-artwork')).toBe(false);
    expect(link?.querySelector('.bento-provider-name')?.textContent).toBe('Spotify');
    expect(link?.querySelector('.bento-provider-name svg')).not.toBeNull();
  } finally {
    fetch.mockRestore();
  }
});

function clickButton(label: string) {
  const button = [...host.querySelectorAll('button')].find(node => node.textContent?.trim() === label)!;
  expect(button).toBeDefined();
  act(() => button.click());
}

function pasteText(input: HTMLInputElement, text: string) {
  const paste = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(paste, 'clipboardData', { value: { getData: () => text } });
  act(() => input.dispatchEvent(paste));
  return paste;
}

it.each([
  ['https://github.com/torvalds', '', 'torvalds', false, 'octocat', 'https://ghchart.rshah.org/torvalds'],
  ['https://cuberoot.me', '', 'https://cuberoot.me', false, 'https://cuberoot.me/projects', 'https://cuberoot.me/'],
  ['31.2304, 121.4737', '', '31.2304, 121.4737', true, '39.9042, 116.4074', '31.2304,121.4737'],
  ['31.2304, 121.4737', '上海', '上海', false, '39.9042, 116.4074', '31.2304,121.4737'],
])('prefills and selects %s, leaving confirmation hidden until the content changes',
  (source, titleZh, value, advanced, changed, heading) => {
    const drafts = new Map<string, TeacherEmbedDraft>();
    mountEditor({ ...blank, source, titleZh }, drafts);
    clickButton('更换');
    const input = host.querySelector<HTMLInputElement>(advanced ? 'details input' : '.teacher-embed-input input')!;
    expect(input.value).toBe(value);
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, value.length]);
    expect(host.querySelector('.teacher-embed-confirm')).toBeNull();
    if (advanced) expect(host.querySelector('details')?.open).toBe(true);
    typeInto(input, changed);
    expect(host.querySelector('.teacher-embed-confirm')).not.toBeNull();
    typeInto(input, value);
    expect(host.querySelector('.teacher-embed-confirm')).toBeNull();
    pressEnter(input);
    expect(host.querySelector('.rendered-source')?.textContent).toContain(heading);
    expect(drafts.size).toBe(0);
  });

it('restores an unconfirmed first-stage draft and clears it after accepting', () => {
  const drafts = new Map<string, TeacherEmbedDraft>();
  mountEditor(blank, drafts);
  clickButton('链接');
  typeInto(host.querySelector('input')!, 'https://github.com/octocat');
  clickButton('链接');
  expect(host.querySelector('input')?.value).toBe('https://github.com/octocat');
  act(() => root.render(null));
  mountEditor(blank, drafts);
  expect(host.querySelector('button[aria-pressed="true"]')?.textContent).toBe('链接');
  const input = host.querySelector('input')!;
  expect(input.value).toBe('https://github.com/octocat');
  pressEnter(input);
  expect(host.querySelector('.rendered-source')?.textContent).toBe('https://ghchart.rshah.org/octocat');
  expect(drafts.size).toBe(0);
});

it('restores replacement details and clears draft state upon cancel', async () => {
  const drafts = new Map<string, TeacherEmbedDraft>();
  const initial = { ...blank, source: '31.2304, 121.4737', titleZh: '上海' };
  mountEditor(initial, drafts);
  clickButton('更换');
  const details = host.querySelector('details')!;
  await act(async () => {
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
  });
  typeInto(details.querySelector('input')!, '39.9042, 116.4074');
  act(() => root.render(null));
  mountEditor(initial, drafts);
  expect(host.querySelector('details')?.open).toBe(true);
  expect(host.querySelector<HTMLInputElement>('details input')?.value).toBe('39.9042, 116.4074');
  clickButton('取消更换');
  expect(host.querySelector('.rendered-source')?.textContent).toContain('31.2304,121.4737');
  expect(drafts.size).toBe(0);
});

it('ignores a draft belonging to a source that has since changed', () => {
  const drafts = new Map<string, TeacherEmbedDraft>([[blank.id, {
    source: 'https://github.com/torvalds', mode: 'github', replacing: true, input: 'octocat', mapLink: '',
  }]]);
  mountEditor({ ...blank, source: 'https://cuberoot.me' }, drafts);
  expect(host.querySelector('.rendered-source')?.textContent).toBe('https://cuberoot.me/');
  expect(drafts.size).toBe(0);
});

it('leaves partial pastes to the browser but applies a full replacement immediately', () => {
  mountEditor({ ...blank, source: 'https://github.com/torvalds' });
  clickButton('更换');
  const input = host.querySelector('input')!;
  input.setSelectionRange(3, 3);
  expect(pasteText(input, 'cat').defaultPrevented).toBe(false);
  expect(host.querySelector('.teacher-embed-status')).toBeNull();
  input.select();
  expect(pasteText(input, 'octocat').defaultPrevented).toBe(true);
  expect(host.querySelector('.rendered-source')?.textContent).toBe('https://ghchart.rshah.org/octocat');
});

it('syncs a previously saved city title when picking a different local city', () => {
  mountEditor({ ...blank, source: '30.2741, 120.1551', titleZh: '杭州' });
  clickButton('更换');
  typeInto(host.querySelector<HTMLInputElement>('.teacher-embed-input input')!, '上海');
  clickButton('上海');
  expect(host.querySelector('.rendered-source')?.textContent).toContain('31.2304,121.4737');
});

it('falls back to the GitHub link when the contribution image stalls', async () => {
  vi.useFakeTimers();
  const source = teacherWidgetSource('https://github.com/octocat')!;
  act(() => root.render(createElement(TeacherWidgetContent, { source, title: 'Contributions', captionTitle: false })));
  expect(host.querySelector('img')).not.toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(6500));
  expect(host.querySelector('img')).toBeNull();
  expect(host.querySelector('a')?.textContent).toContain('GitHub / octocat');
});

it('keeps an exact local city first while offering online places', async () => {
  vi.useFakeTimers();
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
    features: [{ properties: { name: '西湖', city: '杭州' }, geometry: { coordinates: [120.14, 30.25] } }],
  })));
  try {
    mountEditor({ ...blank, source: '31.2304, 121.4737', titleZh: '上海' });
    clickButton('更换');
    typeInto(host.querySelector<HTMLInputElement>('.teacher-embed-input input')!, '杭州');
    await act(() => vi.advanceTimersByTimeAsync(350));
    const results = [...host.querySelectorAll('.teacher-embed-places button')].map(button => button.textContent);
    expect(results).toEqual(['杭州', '西湖杭州']);
  } finally {
    fetchMock.mockRestore();
  }
});
