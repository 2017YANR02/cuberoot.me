import { MOBILE_PDF_EXPORT } from '@cuberoot/shared/mobile-embed';
import type { InstalledAppHost } from './platform';

function downloadBackup(text: string, filename: string, mime: string): void {
  const blobUrl = URL.createObjectURL(new Blob([text], { type: mime }));
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export async function shareOrDownloadBackup(host: InstalledAppHost, text: string, fileSpec = {
  filename: `cuberoot-timer-${new Date().toISOString().slice(0, 10)}.json`, mime: 'application/json',
}): Promise<void> {
  const { filename, mime } = fileSpec;
  if (host.exportFile) return host.exportFile(text, filename, mime);
  if (host.isInstalled()) throw new Error('Native file export unavailable');
  const file = new File([text], filename, { type: mime });
  const shareData: ShareData = { files: [file], title: 'CubeRoot timer backup' };
  if (navigator.share && navigator.canShare?.(shareData)) {
    await navigator.share(shareData);
    return;
  }
  downloadBackup(text, filename, mime);
}


// Called only after the shell verifies origin, source window and active surface.
export function receivePdfExport(event: MessageEvent, save: InstalledAppHost['exportPdf']) {
  if (!save || event.data?.type !== MOBILE_PDF_EXPORT) return false;
  const port = event.ports[0];
  if (!port) return true;
  const { pdf, filename } = event.data;
  if (!(pdf instanceof Blob) || pdf.type !== 'application/pdf' || pdf.size > 32 * 1024 * 1024 ||
      typeof filename !== 'string' || !/^[^/\\\x00-\x1f]{1,200}\.pdf$/i.test(filename)) {
    port.postMessage('error');
    port.close();
    return true;
  }
  port.postMessage('accepted');
  void save(pdf, filename).then(() => port.postMessage('saved'),
    error => port.postMessage(error?.name === 'AbortError' ? 'cancelled' : 'error')).finally(() => port.close());
  return true;
}
