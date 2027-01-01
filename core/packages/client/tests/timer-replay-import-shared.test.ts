// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { TimerReplayImportModal, TimerImportSettings } from '@cuberoot/timer-ui';
import { encodeReplayPayload } from '@cuberoot/shared/timer/replay-encode';
import { createTimerReplayShare, readTimerReplay } from '@cuberoot/shared/timer/replay-client';
import { createTimerDatabase, type Solve } from '@cuberoot/shared/timer';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
afterEach(async () => { await act(async () => root?.unmount()); document.body.innerHTML = ''; vi.restoreAllMocks(); });
const solve: Solve = { id: 'source', event: '333', timeMs: 1000, penalty: 'ok', scramble: 'R', ts: 1, moves: [{m: "R'", ts: 20}] };
const transport = { apiUrl: (path: string) => 'https://api.test' + path, fetcher: vi.fn<typeof fetch>() };
it('keeps the note on the local solve and out of the replay upload', async () => {
  const local = { ...solve, comment: 'local note' };
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ id: 'abcdefgh' }));
  await createTimerReplayShare(local, 'test', { ...transport, fetcher });
  expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({ solve });
  expect(local.comment).toBe('local note');
});
it('opens tokens without network and only fetches a short-link locator from the configured API', async () => {
  expect((await readTimerReplay(encodeReplayPayload(solve), [], transport))?.moves).toEqual([{ m: "R'", ts: 0 }]);
  expect(transport.fetcher).not.toHaveBeenCalled();
  transport.fetcher.mockResolvedValue(new Response(JSON.stringify({ solve })));
  expect(await readTimerReplay('https://untrusted.test/timer?share=abcdefgh', [], transport)).toEqual(solve);
  expect(transport.fetcher.mock.calls[0][0]).toBe('https://api.test/v1/timer/replay-shares/abcdefgh');
  transport.fetcher.mockResolvedValue(new Response(JSON.stringify({ solve: { event: '333' } })));
  expect(await readTimerReplay('?share=abcdefgh', [], transport)).toBeNull();
});
it('ignores a replay response after the user closes the dialog', async () => {
  let resolve!: (value: Solve) => void;
  const load = vi.fn(() => new Promise<Solve>(done => { resolve = done; }));
  const onOpen = vi.fn(); const onClose = vi.fn();
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => root!.render(createElement(TimerReplayImportModal, { language:'en', load, onOpen, onClose })));
  const input = document.querySelector('input')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,'token');
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await act(async () => document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!.click());
  await act(async () => resolve(solve));
  expect(onClose).toHaveBeenCalledTimes(1); expect(onOpen).not.toHaveBeenCalled();
});
it('does not import a file that finishes reading after its settings panel unmounts', async () => {
  let resolve!: (value: ArrayBuffer) => void;
  const importBackup = vi.fn(); const importSessions = vi.fn();
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => root!.render(createElement(TimerImportSettings,{language:'en',importBackup,importSessions,onViewGroup:vi.fn()})));
  const input = container.querySelector('input')!;
  Object.defineProperty(input,'files',{value:[{size:10,arrayBuffer:()=>new Promise<ArrayBuffer>(done=>{resolve=done;})}]});
  await act(async () => input.dispatchEvent(new Event('change',{bubbles:true})));
  await act(async () => root!.unmount()); root=undefined;
  await act(async () => resolve(new TextEncoder().encode('{}').buffer));
  expect(importBackup).not.toHaveBeenCalled(); expect(importSessions).not.toHaveBeenCalled();
});

it('loads only the requested guide from the website in installed clients', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root!.render(createElement(TimerImportSettings, {
    language: 'en', importBackup: vi.fn(), importSessions: vi.fn(), onViewGroup: vi.fn(),
  })));
  expect(container.querySelector('video')).toBeNull();
  const buttons = container.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]');
  const files = ['cstimer-v2.mp4', 'dctimer-android-v1.mp4', 'dctimer-ios-v1.mp4'];
  expect(buttons).toHaveLength(files.length);
  for (const [index, file] of files.entries()) {
    const dialog = container.querySelectorAll('dialog')[index]!;
    dialog.showModal = () => { dialog.open = true; };
    await act(async () => buttons[index]!.click());
    expect(container.querySelectorAll('video')).toHaveLength(1);
    expect(dialog.querySelector('video')?.src).toBe(`https://cuberoot.me/videos/timer-import/${file}`);
    await act(async () => { dialog.dispatchEvent(new Event('close')); });
    expect(container.querySelector('video')).toBeNull();
  }
});

it('lets Android users reselect an empty database without attempting backup restore', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  const importBackup = vi.fn();
  const importSessions = vi.fn();
  await act(async () => root!.render(createElement(TimerImportSettings, {
    language: 'zh', importBackup, importSessions, onViewGroup: vi.fn(),
  })));
  const input = container.querySelector('input')!;
  const file = { name: 'database.db', size: 0, arrayBuffer: async () => new ArrayBuffer(0) };
  Object.defineProperty(input, 'files', { value: [file] });
  await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
  expect(container.querySelector('[role="status"]')?.textContent).toContain('0 字节');
  expect(container.querySelector('[role="status"]')?.textContent).toContain('手机名称');
  expect(container.querySelector<HTMLButtonElement>('[data-setting-id="settings.data.import-file"]')!.disabled).toBe(false);
  expect(importBackup).not.toHaveBeenCalled();
  expect(importSessions).not.toHaveBeenCalled();
});

it('skips spare empty groups, opens the committed ID and drops the success screen after undo', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  const original = createTimerDatabase(1, 'old', 'zh');
  const committed = { ...original, sessions: [...original.sessions, { id: 'fresh', name: '1', event: '333' as const, createdTs: 2 }],
    dataBySession: { ...original.dataBySession, fresh: { '333': [solve] } } };
  const onViewGroup = vi.fn();
  const importSessions = vi.fn(async () => committed);
  const render = (database: typeof original) => root!.render(createElement(TimerImportSettings, {
    language: 'zh', database, importBackup: vi.fn(), importSessions, onViewGroup,
  }));
  await act(async () => render(original));
  const input = container.querySelector('input[type=file]')!;
  const file = JSON.stringify({ session1: [[[0,1343], 'R', '', new Date(2026, 0, 2, 0, 3).getTime() / 1000]], session2: [],
    properties: { sessionData: JSON.stringify({ 1: { name: 1, opt: {} }, 2: { name: 2, opt: {} } }) } });
  Object.defineProperty(input, 'files', { value: [{ size: file.length, arrayBuffer: async () => new TextEncoder().encode(file).buffer }] });
  await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
  expect(container.querySelectorAll('.cstimer-import-row')).toHaveLength(1);
  expect(container.querySelector('.migration-next small')?.textContent).toBe('2026-01-02');
  await act(async () => container.querySelector<HTMLButtonElement>('[data-setting-id="settings.data.import-complete"]')!.click());
  expect(importSessions).toHaveBeenCalledWith([expect.objectContaining({name:'1', event:'333'})], expect.any(Function));
  await act(async () => render(committed));
  await act(async () => Array.from(container.querySelectorAll('button')).find(b => b.textContent === '查看成绩')!.click());
  expect(onViewGroup).toHaveBeenCalledWith('fresh', '333');
  await act(async () => render(original));
  expect(container.textContent).not.toContain('迁移完成');
  expect(container.textContent).toContain('选择文件');
});
