import { common } from '@kit.AbilityKit';
import { webview } from '@kit.ArkWeb';
import { util } from '@kit.ArkTS';
import { fileIo, picker } from '@kit.CoreFileKit';

// Generated blobs continue to use embedded-downloads.js. Keep HTTP attachments
// in ArkWeb so cookies, redirects and POST bodies survive without a second fetch.
const MAX_BYTES = 32 * 1024 * 1024;

function allowedFile(item: webview.WebDownloadItem): boolean {
  const name = item.getSuggestedFileName();
  return /^https:\/\/(?:(?:api|static)\.)?cuberoot\.me\//i.test(item.getUrl()) &&
    !/[\\/:\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(name) &&
    /\.(pdf|txt|csv|json|ics|zip|gz|png|jpg|jpeg|webp|gif|doc|xls|ppt|docx|xlsx|pptx)$/i.test(name) &&
    !/^text\/html/i.test(item.getMimeType()) && item.getTotalBytes() <= MAX_BYTES;
}

export class DirectDownloads {
  private readonly delegate = new webview.WebDownloadDelegate();
  private current: webview.WebDownloadItem | undefined = undefined;
  private path: string = '';

  constructor(context: common.UIAbilityContext, notifyFailure: () => void) {
    this.delegate.onBeforeDownload((item: webview.WebDownloadItem) => {
      if (this.current || !allowedFile(item)) {
        try { item.cancel(); } catch (_) {}
        notifyFailure();
        return;
      }
      this.current = item;
      try {
        this.path = context.cacheDir + '/' + util.generateRandomUUID();
        item.start(this.path);
      } catch (_) {
        this.cancel();
        notifyFailure();
      }
    });
    this.delegate.onDownloadUpdated((item: webview.WebDownloadItem) => {
      if (this.current?.getGuid() === item.getGuid() && item.getReceivedBytes() > MAX_BYTES) {
        this.cancel();
        notifyFailure();
      }
    });
    this.delegate.onDownloadFailed((item: webview.WebDownloadItem) => {
      if (this.current?.getGuid() !== item.getGuid()) return;
      this.clear();
      notifyFailure();
    });
    this.delegate.onDownloadFinish((item: webview.WebDownloadItem) => {
      if (this.current?.getGuid() !== item.getGuid()) return;
      void this.save(context, item).catch(notifyFailure).finally(() => {
        if (this.current?.getGuid() === item.getGuid()) this.clear();
      });
    });
  }

  attach(controller: webview.WebviewController): void {
    try { controller.setDownloadDelegate(this.delegate); } catch (_) { /* Keep blob export available. */ }
  }

  cancel(): void {
    const item = this.current;
    this.current = undefined;
    try { item?.cancel(); } catch (_) {}
    this.clear();
  }

  private clear(): void {
    const path = this.path;
    this.current = undefined;
    this.path = '';
    if (path) fileIo.unlink(path).catch(() => undefined);
  }

  private async save(context: common.UIAbilityContext, item: webview.WebDownloadItem): Promise<void> {
    if (item.getReceivedBytes() > MAX_BYTES || !allowedFile(item)) throw new Error('Invalid download');
    const options = new picker.DocumentSaveOptions();
    options.newFileNames = [item.getSuggestedFileName()];
    const uris = await new picker.DocumentViewPicker(context).save(options);
    if (!uris.length || this.current?.getGuid() !== item.getGuid()) return;
    const path = this.path;
    try {
      const file = await fileIo.open(uris[0], fileIo.OpenMode.READ_WRITE | fileIo.OpenMode.TRUNC);
      try { await fileIo.copyFile(path, file.fd); }
      finally { await fileIo.close(file); }
    } catch (_) { throw new Error('Could not save download'); }
  }
}
