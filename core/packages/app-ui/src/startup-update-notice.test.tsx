// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { StartupUpdateNotice } from './StartupUpdateNotice';
import type { InstalledAppHost } from './platform';

it('waits until timing finishes, opens the verified store and hides the notice', async () => {
  const url = 'https://apps.apple.com/cn/app/id6816632957';
  const host = {
    checkStoreUpdate: vi.fn().mockResolvedValue({ versionName: '1.0.5', url }),
    openExternal: vi.fn().mockResolvedValue(undefined),
  } as unknown as InstalledAppHost;
  const element = document.createElement('div');
  const root = createRoot(element);
  const render = (suppressed: boolean) => act(async () => root.render(
    <StartupUpdateNotice host={host} language="zh" suppressed={suppressed} bottomInset={0} />,
  ));
  await render(true);
  expect(element.textContent).toBe('');
  await render(false);
  expect(element.textContent).toContain('1.0.5');
  const open = Array.from(element.querySelectorAll('button')).find(button => button.textContent === '去更新');
  await act(async () => open!.click());
  expect(host.openExternal).toHaveBeenCalledWith(url);
  expect(element.textContent).toBe('');
  expect(host.checkStoreUpdate).toHaveBeenCalledTimes(1);
  await act(async () => root.unmount());
});

it('a Play device without an eligible update stays quiet and never requests a direct download', async () => {
  const host = {
    getAndroidUpdateInfo: async () => ({ channel: 'play', versionCode: 1, versionName: '1.0.0' }),
    checkStoreUpdate: vi.fn().mockResolvedValue(null),
  } as unknown as InstalledAppHost;
  const element = document.createElement('div');
  const root = createRoot(element);
  await act(async () => root.render(<StartupUpdateNotice host={host} language="en" suppressed={false} bottomInset={0} />));
  expect(host.checkStoreUpdate).toHaveBeenCalledOnce();
  expect(element.textContent).toBe('');
  await act(async () => root.unmount());
});

it('defers the same store build across launches while showing a newly eligible build', async () => {
  localStorage.clear();
  const latest = { versionName: '', versionCode: 42, url: 'https://play.google.com/store/apps/details?id=me.cuberoot.app' };
  const host = { checkStoreUpdate: vi.fn(async () => latest) } as unknown as InstalledAppHost;
  const element = document.createElement('div');
  async function launch() {
    const root = createRoot(element);
    await act(async () => root.render(<StartupUpdateNotice host={host} language="zh" suppressed={false} bottomInset={0} />));
    return root;
  }
  const first = await launch();
  const later = Array.from(element.querySelectorAll('button')).find(button => button.textContent === '稍后');
  await act(async () => later!.click());
  await act(async () => first.unmount());
  const second = await launch();
  expect(element.textContent).toBe('');
  await act(async () => second.unmount());
  latest.versionCode++;
  const third = await launch();
  expect(element.textContent).toContain('去更新');
  await act(async () => third.unmount());
  localStorage.clear();
});
