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

const exportTypes = new Map(Object.entries({
  pdf: 'application/pdf', txt: 'text/plain', csv: 'text/csv', json: 'application/json',
  ics: 'text/calendar', zip: 'application/zip', gz: 'application/gzip',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
  doc: 'application/msword', xls: 'application/vnd.ms-excel', ppt: 'application/vnd.ms-powerpoint',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}));

// Called only after the shell verifies origin, source window and active surface.
// Keep the older assistant's PDF message restricted to PDFs.
export function receiveEmbeddedExport(event: MessageEvent, save: InstalledAppHost['exportBlob'], onError?: () => void) {
  const legacy = event.data?.type === MOBILE_PDF_EXPORT;
  if (!save || (!legacy && event.data?.type !== 'cuberoot:mobile:file-export')) return false;
  const port = event.ports[0];
  if (!port) {
    onError?.();
    return true;
  }
  const { filename } = event.data;
  const blob = legacy ? event.data.pdf : event.data.blob;
  const extension = typeof filename === 'string' && /^[^/\\:\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]{1,200}\.([a-z]+)$/i.exec(filename);
  const mime = extension && exportTypes.get(extension[1].toLowerCase());
  if (!mime || !(blob instanceof Blob) || !blob.size || blob.size > 32 * 1024 * 1024 ||
      (legacy && (mime !== 'application/pdf' || blob.type !== mime))) {
    port.postMessage('error');
    port.close();
    onError?.();
    return true;
  }
  // Document generators often produce untyped Blob objects. The picker needs
  // the canonical MIME type to avoid changing the requested extension.
  port.postMessage('accepted');
  void save(blob.type === mime ? blob : blob.slice(0, blob.size, mime), filename).then(
    () => port.postMessage('saved'),
    error => {
      const cancelled = error?.name === 'AbortError';
      port.postMessage(cancelled ? 'cancelled' : 'error');
      if (!cancelled) onError?.();
    },
  ).finally(() => port.close());
  return true;
}
