// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { TimerBackupSettings, TimerConfirmContext } from '@cuberoot/timer-ui';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.innerHTML = ''; });
it('uses the upload receipt without another read and confirms before replacing it', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const cloud = {
    meta: vi.fn().mockResolvedValueOnce({ exists: false }).mockRejectedValue(new Error('offline')),
    upload: vi.fn(async () => ({ solveCount: 12, updatedAt: 1000, byteSize: 256 })),
    restore: vi.fn(),
  };
  await act(async () => root.render(createElement(TimerBackupSettings, {
    language: 'en', every: 10, onEveryChange: vi.fn(), owner: 'account-a', login: vi.fn(), cloud,
    local: { create: vi.fn(), list: async () => [], restore: vi.fn() },
  })));
  const upload = container.querySelector<HTMLButtonElement>('[data-setting-id="settings.data.cloud-upload"]')!;
  expect(upload.textContent).toBe('Back up to cloud');
  await act(async () => upload.click());
  expect(cloud.meta).toHaveBeenCalledTimes(1);
  expect(container.textContent).toContain('Backup uploaded.');
  expect(container.textContent).toContain('Cloud: 12 solves');
  expect(upload.textContent).toBe('Replace cloud backup');
  await act(async () => upload.click());
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(cloud.upload).toHaveBeenCalledTimes(1);
  await act(async () => root.unmount());
});

it('invalidates an in-flight cloud restore when the settings panel closes', async () => {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); vi.spyOn(window,'confirm').mockReturnValue(true);
  let finish!: () => void; let committed = false;
  const cloud = { meta: async () => ({exists:true}), upload: vi.fn(), restore: async (canCommit: () => boolean) => {
    await new Promise<void>(resolve => { finish = resolve; });
    if (canCommit()) committed = true;
    return true;
  } };
  await act(async () => root.render(createElement(TimerBackupSettings, {language:'en',every:10,onEveryChange:vi.fn(),owner:'account-a',login:vi.fn(),cloud,local:{create:vi.fn(),list:async()=>[],restore:vi.fn()}})));
  await act(async () => container.querySelector<HTMLButtonElement>('[data-setting-id="settings.data.cloud-restore"]')!.click());
  await act(async () => root.unmount());
  await act(async () => finish());
  expect(committed).toBe(false);
});

for (const source of ['local', 'cloud'] as const) {
  it.each(['switch owner', 'unmount', 'cancel', 'accept'])(`${source} backup confirmation blocks repeat requests and respects %s`, async action => {
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    let answer!: (value: boolean) => void;
    const confirm = vi.fn(() => new Promise<boolean>(resolve => { answer = resolve; }));
    const cloud = { meta: async () => ({ exists: true }), upload: vi.fn(), restore: vi.fn(async () => true) };
    const local = {
      create: vi.fn(), list: async () => [{ key: 'latest', size: 1024, ts: 1000 }],
      restore: vi.fn(async () => {}),
    };
    const render = (owner: string) => root.render(createElement(TimerConfirmContext.Provider, { value: confirm },
      createElement(TimerBackupSettings, { language: 'en', every: 10, onEveryChange: vi.fn(), owner, cloud, local, login: vi.fn() }),
    ));
    const button = (id: string) => container.querySelector<HTMLButtonElement>(`[data-setting-id="settings.data.${id}"]`)!;
    await act(async () => render('account-a'));
    if (source === 'local') await act(async () => button('local-backup-list').click());
    const restore = button(source === 'local' ? 'local-backup-restore' : 'cloud-restore');
    await act(async () => { restore.click(); restore.click(); });
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(restore.disabled).toBe(true);
    expect(button('cloud-upload').disabled).toBe(true);
    if (action === 'switch owner') await act(async () => render('account-b'));
    if (action === 'unmount') await act(async () => root.unmount());
    await act(async () => answer(action !== 'cancel'));
    expect(local.restore).toHaveBeenCalledTimes(source === 'local' && action === 'accept' ? 1 : 0);
    expect(cloud.restore).toHaveBeenCalledTimes(source === 'cloud' && action === 'accept' ? 1 : 0);
    if (action !== 'unmount') {
      expect(button('cloud-upload').disabled).toBe(false);
      await act(async () => root.unmount());
    }
  });
}
