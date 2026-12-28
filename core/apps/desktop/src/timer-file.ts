import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

/** Subscribe before taking the cold-start document. Notifications never carry file paths. */
export async function listenForTimerFiles(receive: (file: File | null) => void) {
  let queue = Promise.resolve();
  const take = () => {
    queue = queue.then(async () => {
      try {
        const bytes = await invoke<ArrayBuffer>('pending_timer_file');
        if (bytes.byteLength) receive(new File([bytes], 'timer'));
      } catch {
        receive(null);
      }
    });
    return queue;
  };
  const unlisten = await listen('desktop-timer-file', take, { target: 'main' });
  void take();
  return unlisten;
}
