import { MOBILE_PRACTICE_SHEET } from '@cuberoot/shared/mobile-embed';
import type { TrainerSheetOptions } from '@cuberoot/timer-ui/practice/StandardTrainer';
import type { InstalledAppHost } from './platform';

// Keep the web PDF engine, fonts and puzzle renderers out of all five bundles.
// Only the chosen sheet is passed to the site, never a session or the solve log.
export async function exportPracticeSheet(
  page: string, options: TrainerSheetOptions, theme: 'light' | 'dark', url: string,
  save: InstalledAppHost['exportBlob'], signal: AbortSignal, progress: (percent: number) => void,
) {
  signal.throwIfAborted();
  const frame = document.createElement('iframe');
  const origin = new URL(page).origin;
  frame.name = MOBILE_PRACTICE_SHEET;
  frame.hidden = true;
  frame.src = page;
  const channel = new MessageChannel();
  const pdf = await new Promise<Blob>((resolve, reject) => {
    const fail = () => finish(null);
    let timeout = window.setTimeout(fail, 30_000);
    function finish(blob: Blob | null) {
      window.clearTimeout(timeout);
      window.removeEventListener('message', ready);
      signal.removeEventListener('abort', fail);
      channel.port1.close();
      frame.remove();
      if (blob) resolve(blob);
      else reject(signal.reason ?? new Error('Practice PDF unavailable'));
    }
    function ready(event: MessageEvent) {
      if (event.source !== frame.contentWindow || event.origin !== origin
        || event.data?.type !== MOBILE_PRACTICE_SHEET) return;
      window.removeEventListener('message', ready);
      window.clearTimeout(timeout);
      timeout = window.setTimeout(fail, 180_000);
      channel.port1.onmessage = ({ data }) => {
        if (typeof data === 'number') return progress(data);
        finish(data instanceof Blob && data.type === 'application/pdf' && data.size > 0 ? data : null);
      };
      try {
        frame.contentWindow!.postMessage({ type: MOBILE_PRACTICE_SHEET, options, theme, url }, origin, [channel.port2]);
      } catch { fail(); }
    }
    frame.onerror = fail;
    signal.addEventListener('abort', fail, { once: true });
    window.addEventListener('message', ready);
    document.body.append(frame);
  });
  signal.throwIfAborted();
  const filename = options.filename + '.pdf';
  if (save) return save(pdf, filename);
  // Windows WebView2 handles browser downloads.
  const link = document.createElement('a');
  link.download = filename;
  link.href = URL.createObjectURL(pdf);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
}
