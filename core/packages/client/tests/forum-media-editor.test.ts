// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ForumMarkdownEditor } from '@/app/[lang]/forum/_components/ForumMarkdownEditor';
import { uploadForumVideo, type ForumVideoDraft } from '@/lib/forum-api';
import { uploadImageBlob } from '@/lib/image-upload';

vi.mock('@/lib/image-upload', () => ({ uploadImageBlob: vi.fn() }));
vi.mock('@/lib/forum-api', () => ({ uploadForumVideo: vi.fn() }));
vi.mock('@/lib/article-markdown', () => ({ renderArticleMarkdown: (text: string) => text }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/components/forum/ForumVideoPlayer', () => ({ ForumVideoPlayer: () => null }));
vi.mock('@/components/Spinner/Spinner', () => ({ Spinner: () => null }));
vi.mock('next/dynamic', () => ({ default: () => ({ value, onCreateEditor }: {
  value: string; onCreateEditor: (view: unknown) => void;
}) => {
  let doc = value;
  onCreateEditor({
    state: { selection: { main: { from: value.length, to: value.length } }, sliceDoc: () => '', get doc() { return doc; } },
    dispatch: ({ changes }: { changes: { insert: string } }) => { doc += changes.insert; },
    focus: () => {},
  });
  return null;
} }));

it.each([
  ['marked', undefined, '检测到'],
  ['marked', 'unreadable', '检测到'],
  ['unreadable', 'marked', '检测到'],
  ['none', 'unreadable', '未能完整检查'],
  ['unreadable', 'none', '未能完整检查'],
] as const)('merges image checks (%s local, %s server) and removes the notice with the attachment', async (local, aiCheck, expected) => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const busy = vi.fn();
  let change!: (value: string) => void;
  const Editor = () => {
    const [value, setValue] = useState('');
    change = setValue;
    return createElement(ForumMarkdownEditor, { value, onChange: setValue, onUploadStateChange: busy });
  };
  const data = new TextEncoder().encode('AIGC\0{"Label":"2"}');
  const bytes = Uint8Array.of(137,80,78,71,13,10,26,10, 0,0,0,data.length, 116,69,88,116, ...data, 0,0,0,0);
  const file = new File([bytes], 'sample.png', { type: 'image/png' });
  file.arrayBuffer = async () => {
    if (local === 'unreadable') throw new Error('read failed');
    return local === 'marked' ? bytes.buffer : new ArrayBuffer(0);
  };
  vi.mocked(uploadImageBlob).mockResolvedValue({ id: 1, url: '/img/1', aiCheck });
  try {
    await act(async () => root.render(createElement(Editor)));
    const input = host.querySelector('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [file] });
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
    expect(busy).toHaveBeenCalledWith(true);
    // The notice is committed before the passive upload-state effect runs.
    await vi.waitFor(() => {
      expect(host.querySelector('[role=status]')?.textContent).toContain(expected);
      expect(busy).toHaveBeenLastCalledWith(false);
    });
    await act(async () => change('![example](</img/1> "title")'));
    expect(host.querySelector('[role=status]')?.textContent).toContain(expected);
    await act(async () => change('[link](/img/1)'));
    expect(host.querySelector('[role=status]')).toBeNull();
    await act(async () => change('![example](/img/1)'));
    expect(host.querySelector('[role=status]')?.textContent).toContain(expected);
    await act(async () => change(''));
    expect(host.querySelector('[role=status]')).toBeNull();
  } finally {
    await act(async () => root.unmount());
  }
});

it('shows a server video marker when the local check cannot read the attachment', async () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const Editor = () => {
    const [video, setVideo] = useState<ForumVideoDraft | null>(null);
    return createElement(ForumMarkdownEditor, { value: '', onChange: vi.fn(), video, onVideoChange: setVideo });
  };
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:video-test'; }
    static revokeObjectURL() {}
  });
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'duration', 'get').mockReturnValue(2);
  vi.spyOn(HTMLMediaElement.prototype, 'src', 'set').mockImplementation(function (this: HTMLMediaElement) {
    queueMicrotask(() => this.dispatchEvent(new Event('loadedmetadata')));
  });
  vi.mocked(uploadForumVideo).mockResolvedValue({
    id: 2, token: 'sample', mime: 'video/mp4', sizeBytes: 1, durationMs: 2000, aiCheck: 'marked',
  });
  try {
    await act(async () => root.render(createElement(Editor)));
    const input = host.querySelector('input[accept^="video"]')!;
    const file = new File(['x'], 'sample.mp4', { type: 'video/mp4' });
    Object.defineProperty(input, 'files', { value: [file] });
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
    await vi.waitFor(() => expect(host.querySelector('[role=status]')?.textContent).toContain('检测到'));
    expect(host.textContent).not.toContain('未能完整检查');
  } finally {
    await act(async () => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
