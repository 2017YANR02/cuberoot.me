import { systemShare } from '@kit.ShareKit';
import { Want } from '@kit.AbilityKit';

const NOTIFICATION_PREFIX = 'me.cuberoot.app://notification/open?';
const CALLBACK_URL = 'me.cuberoot.app://auth/callback';

export type DeepLinkListener = (url: string) => void;

export class DeepLinkInbox {
  private static singleton: DeepLinkInbox = new DeepLinkInbox();
  private listener: DeepLinkListener | undefined = undefined;
  private urls: string[] = [];
  private timerUri: string | undefined = undefined;
  private fileRevision: number = 0;
  private notificationUrl: string | null = null;

  static shared(): DeepLinkInbox {
    return DeepLinkInbox.singleton;
  }

  acceptWant(want: Want): void {
    const url = want.uri;
    if (want.action === 'ohos.want.action.sendData' ||
      (want.action === 'ohos.want.action.viewData' && url?.startsWith('file://'))) {
      this.receiveTimerFile(want, ++this.fileRevision);
      return;
    }
    if (url && url.length <= 2048 && url.startsWith(NOTIFICATION_PREFIX)) {
      this.notificationUrl = url;
      this.listener?.(url);
      return;
    }
    if (!url || (url !== CALLBACK_URL && !url.startsWith(`${CALLBACK_URL}?`))) return;
    this.urls.push(url);
    this.listener?.(url);
  }

  private async receiveTimerFile(want: Want, revision: number): Promise<void> {
    let uri = want.uri;
    if (want.action === 'ohos.want.action.sendData') {
      try {
        const records = (await systemShare.getSharedData(want)).getRecords();
        uri = records.length === 1 ? records[0].uri : undefined;
      } catch (_) { uri = undefined; }
    }
    if (revision !== this.fileRevision) return;
    // Only open a granted external file. Never expose a sandbox path or URI to ArkWeb.
    this.timerUri = '';
    if (uri && uri.length <= 8192 && /^file:\/\/[a-z0-9_.-]+\//i.test(uri) &&
      !/^file:\/\/me\.cuberoot\.app(\.dev)?\//i.test(uri)) {
      try {
        const path = decodeURIComponent(uri);
        if (!/[\\?#\x00]/.test(path) && !path.split('/').includes('..') &&
          /\.(txt|json|db|sqlite3?)$/i.test(path)) this.timerUri = uri;
      } catch (_) {}
    }
    // Notify the local page only that data is pending.
    this.listener?.('timer-file');
  }

  takeTimerUri(): string | undefined {
    const uri = this.timerUri;
    this.timerUri = undefined;
    return uri;
  }

  takeNotification(): string | null {
    const url = this.notificationUrl;
    this.notificationUrl = null;
    return url;
  }

  takeAll(): string[] {
    const result = this.urls;
    this.urls = [];
    return result;
  }

  setListener(listener: DeepLinkListener | undefined): void {
    this.listener = listener;
  }
}
