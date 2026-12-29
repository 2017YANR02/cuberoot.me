import { expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { listenForTimerFiles } from './timer-file';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
vi.mock('@tauri-apps/api/event', () => ({ listen: vi.fn() }));

it('delivers cold and subsequent opens once, with no synthetic failure for an empty queue', async () => {
  const take = vi.mocked(invoke);
  take.mockResolvedValueOnce(Uint8Array.of(8, 9).buffer)
    .mockResolvedValueOnce(new ArrayBuffer(0))
    .mockResolvedValueOnce(Uint8Array.of(1).buffer)
    .mockRejectedValueOnce(new Error('Unreadable'));
  const receive = vi.fn();
  await listenForTimerFiles(receive);
  const notify = vi.mocked(listen).mock.calls[0]![1] as () => Promise<void>;
  expect(listen).toHaveBeenCalledBefore(take);
  await Promise.all([notify(), notify(), notify()]);
  expect(receive.mock.calls.map(([file]) => file?.size ?? null)).toEqual([2, 1, null]);
  expect([...new Uint8Array(await receive.mock.calls[0]![0].arrayBuffer())]).toEqual([8, 9]);
});
