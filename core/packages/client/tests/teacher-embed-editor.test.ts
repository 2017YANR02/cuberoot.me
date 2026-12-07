// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { teacherWidgetSource } from '@cuberoot/shared/platform';
import { TeacherEmbedEditor, type EmbedBlock } from '@/components/teacher-directory/TeacherEmbedEditor';
import { TeacherWidgetContent } from '@/components/teacher-directory/TeacherWidgetContent';
import { isPlainTeacherEditorEnter, type EmbedAutomaticTitles, type TeacherEmbedDraft } from '@/lib/teacher-embed-input';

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
    return createElement('form', {
      onSubmit: submit,
      onKeyDownCapture: (event: React.KeyboardEvent) => {
        if (event.target instanceof HTMLInputElement && isPlainTeacherEditorEnter(event)) event.preventDefault();
      },
    }, createElement(TeacherEmbedEditor, { block, language: 'zh', automaticTitles, drafts, cities: [], images: [], onChange: setBlock }),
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
  expect(host.querySelector('.teacher-embed-status')).toBeNull();
  expect(pressEnter(input).defaultPrevented).toBe(true);
  const status = host.querySelector<HTMLDivElement>('.teacher-embed-status')!;
  expect(status.querySelector('strong')?.textContent).toBe('网页书签');
  expect(status.tabIndex).toBe(-1);
  expect(document.activeElement).not.toBe(status);
  expect(document.activeElement).not.toBe(status.querySelector('button'));
  act(() => vi.advanceTimersToNextFrame());
  expect(document.activeElement).toBe(status);
  expect(submit).not.toHaveBeenCalled();
});

it('applies pasted links immediately and keeps caption Enter local', () => {
  const submit = mountEditor();
  const input = host.querySelector('input')!;
  const paste = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'https://cuberoot.me' } });
  act(() => input.dispatchEvent(paste));
  expect(host.querySelector('.teacher-embed-status strong')?.textContent).toBe('网页书签');
  const title = host.querySelector<HTMLInputElement>('.teacher-embed-caption input')!;
  title.focus();
  expect(pressEnter(title).defaultPrevented).toBe(true);
  expect(document.activeElement).not.toBe(title);
  expect(submit).not.toHaveBeenCalled();
});

it('shows a custom provider cover before the automatic cover and falls back on image failure', () => {
  const source = teacherWidgetSource('https://youtu.be/dQw4w9WgXcQ')!;
  act(() => root.render(createElement(TeacherWidgetContent, { source, title: 'Video', captionTitle: true, customCover: '/cover.webp' })));
  const image = host.querySelector('img')!;
  expect(image.getAttribute('src')).toBe('/cover.webp');
  act(() => image.dispatchEvent(new Event('error')));
  expect(host.querySelector('img')?.getAttribute('src')).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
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
  ['https://github.com/torvalds', '', 'torvalds', false, 'octocat', 'GitHub / torvalds'],
  ['https://cuberoot.me', '', 'https://cuberoot.me', false, 'https://cuberoot.me/projects', '网页书签'],
  ['31.2304, 121.4737', '', '31.2304, 121.4737', true, '39.9042, 116.4074', '地图'],
  ['31.2304, 121.4737', '上海', '上海', false, '39.9042, 116.4074', '地图 / 上海'],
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
    expect(host.querySelector('.teacher-embed-status strong')?.textContent).toBe(heading);
    expect(drafts.size).toBe(0);
  });

it('restores an unconfirmed first-stage draft and clears it after accepting', () => {
  const drafts = new Map<string, TeacherEmbedDraft>();
  mountEditor(blank, drafts);
  clickButton('GitHub');
  typeInto(host.querySelector('input')!, 'octocat');
  clickButton('GitHub');
  expect(host.querySelector('input')?.value).toBe('octocat');
  act(() => root.render(null));
  mountEditor(blank, drafts);
  expect(host.querySelector('button[aria-pressed="true"]')?.textContent).toBe('GitHub');
  const input = host.querySelector('input')!;
  expect(input.value).toBe('octocat');
  pressEnter(input);
  expect(host.querySelector('.teacher-embed-status strong')?.textContent).toBe('GitHub / octocat');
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
  expect(host.querySelector('.teacher-embed-status strong')?.textContent).toBe('地图 / 上海');
  expect(drafts.size).toBe(0);
});

it('ignores a draft belonging to a source that has since changed', () => {
  const drafts = new Map<string, TeacherEmbedDraft>([[blank.id, {
    source: 'https://github.com/torvalds', mode: 'github', replacing: true, input: 'octocat', mapLink: '',
  }]]);
  mountEditor({ ...blank, source: 'https://cuberoot.me' }, drafts);
  expect(host.querySelector('.teacher-embed-status strong')?.textContent).toBe('网页书签');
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
  expect(host.querySelector('.teacher-embed-status strong')?.textContent).toBe('GitHub / octocat');
});
