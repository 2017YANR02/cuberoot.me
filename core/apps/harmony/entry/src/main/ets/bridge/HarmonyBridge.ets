import { relationalStore } from '@kit.ArkData';
import zlib from '@ohos.zlib';
import { util } from '@kit.ArkTS';
import { picker, fileIo } from '@kit.CoreFileKit';
import { abilityAccessCtrl, common, type Permissions } from '@kit.AbilityKit';
import { notificationManager } from '@kit.NotificationKit';
import { updateManager } from '@kit.AppGalleryKit';
import { pushService } from '@kit.PushKit';
import { vibrator } from '@kit.SensorServiceKit';
import { window } from '@kit.ArkUI';
import { webview } from '@kit.ArkWeb';
import { pasteboard, print } from '@kit.BasicServicesKit';

import { WechatLogin } from './WechatLogin';
import { DeepLinkInbox } from './DeepLinkInbox';
import { HarmonyBle, type BleEventSink, type SelectedBleDevice } from './HarmonyBle';
import { SecureAuthStore } from './SecureAuthStore';

interface TimerFileChunk { data: string; size: number; }
interface TimerPatch { expected: string; revision: string; put: string[][]; remove: string[]; }
interface CodeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}
export interface CodeInputRequest { id: number; bounds?: CodeBounds; }

interface SystemAppearance { dark?: boolean; background?: string; }

// Each executeSql crosses into ArkData. Bound both the parameter count and the
// size of batches containing split backup records. Only placeholders enter SQL.
const TIMER_BATCH_ROWS = 128;
const TIMER_BATCH_CHARS = 256000;

// ArkWeb copies the whole return string through the JavaScript proxy. Leave
// small reads alone and compress large snapshots before crossing the bridge.
async function readTimerSnapshot(db: relationalStore.RdbStore): Promise<string> {
  // Encode one pair at a time. An aggregate over all rows can exceed the
  // native cursor's per-row size limit, especially with a restored backup.
  const result = await db.querySql('SELECT json_array(k,v) FROM timer');
  const rows: string[] = [];
  try {
    while (result.goToNextRow()) rows.push(result.getString(0));
    if (rows.length !== result.rowCount) throw new Error('Incomplete timer snapshot');
  } finally { result.close(); }
  const json = '[' + rows.join(',') + ']';
  if (json.length >= TIMER_BATCH_CHARS) {
    const bytes = new util.TextEncoder().encodeInto(json);
    const buffer = bytes.buffer as ArrayBuffer;
    const data = bytes.byteLength === buffer.byteLength
      ? buffer : buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const zip = await zlib.createZip();
    const output = new ArrayBuffer(await zip.compressBound(bytes.byteLength));
    const info = await zip.compress2(output, data, zlib.CompressLevel.COMPRESS_LEVEL_BEST_SPEED);
    if (info.status === zlib.ReturnStatus.OK && info.destLen * 4 / 3 < json.length) {
      return successValue(new util.Base64Helper().encodeToStringSync(new Uint8Array(output, 0, info.destLen)));
    }
  }
  return '{"ok":true,"value":' + json + '}';
}

async function applyTimerPatch(db: relationalStore.RdbStore, change: TimerPatch): Promise<void> {
  for (let i = 0; i < change.remove.length; i += TIMER_BATCH_ROWS) {
    const keys = change.remove.slice(i, i + TIMER_BATCH_ROWS);
    const placeholders = keys.map(() => '?').join(',');
    await db.executeSql(`DELETE FROM timer WHERE k IN (${placeholders})`, keys);
  }
  change.put.push(['revision', change.revision]);
  for (let i = 0; i < change.put.length;) {
    const placeholders: string[] = [];
    const values: string[] = [];
    let chars = 0;
    while (i < change.put.length && placeholders.length < TIMER_BATCH_ROWS && chars < TIMER_BATCH_CHARS) {
      const row = change.put[i++];
      if (row.length !== 2) throw new Error('Invalid timer row');
      placeholders.push('(?,?)');
      values.push(row[0], row[1]);
      chars += row[0].length + row[1].length;
    }
    await db.executeSql(`INSERT OR REPLACE INTO timer(k,v) VALUES ${placeholders.join(',')}`, values);
  }
}

function success(): string {
  return '{"ok":true}';
}

function successValue(value: Object | null): string {
  return `{"ok":true,"value":${JSON.stringify(value)}}`;
}

function failure(): string {
  return '{"ok":false}';
}

const APP_GALLERY_DETAIL = 'store://appgallery.huawei.com/app/detail?id=me.cuberoot.app';
const RAILWAY_SEARCH_URL = 'https://kyfw.12306.cn/otn/leftTicket/init';
const RAILWAY_APP_FRAGMENT = '#open-railway-app';

async function openWebLink(context: common.UIAbilityContext, url: string): Promise<void> {
  const hash = url.indexOf('#');
  const base = hash < 0 ? url : url.slice(0, hash);
  const endpoint = base.split('?')[0];
  const railway = endpoint === RAILWAY_SEARCH_URL && hash >= 0 && url.slice(hash) === RAILWAY_APP_FRAGMENT;
  const target = railway ? base : url;
  if (railway || endpoint === 'https://uri.amap.com/search' || endpoint === 'https://api.map.baidu.com/geocoder'
    || endpoint === 'https://api.map.baidu.com/place/search' || endpoint === 'https://hotels.ctrip.com/hotels/list'
    || endpoint === 'https://travelnews.qunar.com/hotel' || /^https:\/\/travelnews\.qunar\.com\/hotel\/city\/[a-z0-9_]+$/.test(endpoint)
    || endpoint === 'https://i.meituan.com/awp/h5/hotel/search/search.html'
    || endpoint === 'https://www.google.com/maps/search/') {
    // Let the system verify the installed app. Never launch a scheme supplied by a page.
    try {
      await context.openLink(target, { appLinkingOnly: true });
      return;
    } catch (_) {
      // No verified handler. Keep the original search parameters for the browser.
    }
  }
  await context.openLink(target, { appLinkingOnly: false });
}

interface HarmonyStoreUpdate {
  versionName: string;
  url: string;
}

function isExternalUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:');
}

// Only a bare mailto: target. Whitespace and control characters could smuggle headers or a second URL.
function isMailtoUrl(url: string): boolean {
  return url.length <= 2048 && /^mailto:[^\s\x00-\x1f\x7f]+$/i.test(url);
}

const PRINT_WAIT_MS = 300000;

function printJobName(title: string): string {
  const cleaned = (typeof title === 'string' ? title : '').replace(/[\\\/:*?"<>|]/g, ' ').trim().slice(0, 80);
  const base = cleaned.length > 0 ? cleaned : 'CubeRoot';
  return base.toLowerCase().endsWith('.pdf') ? base : base + '.pdf';
}

interface HarmonyPushStatus {
  enabled: boolean;
  clientId: string | null;
}

interface ScanEvent { id: string; devices: SelectedBleDevice[]; }

export class HarmonyBridge {
  private eventSink: BleEventSink | undefined = undefined;
  backHandlerReady: boolean = false;
  private context: common.UIAbilityContext | undefined = undefined;
  private getNetworkStatusValue: (() => boolean) | undefined = undefined;
  private pushToken: string | null = null;
  private pushGeneration: number = 0;
  private pushIssued: boolean | undefined = undefined;
  private readonly bluetooth: HarmonyBle = new HarmonyBle();
  private readonly storage: SecureAuthStore = new SecureAuthStore();
  private controller: webview.WebviewController | undefined = undefined;
  private previewSink: ((active: boolean) => void) | undefined = undefined;
  private codeInputSink?: (request: CodeInputRequest) => void;
  private appearanceSink: ((background: string) => void) | undefined = undefined;
  private timerDb: Promise<relationalStore.RdbStore> | undefined = undefined;
  private timerTail: Promise<void> = Promise.resolve();

  bind(context: common.UIAbilityContext, getNetworkStatus: () => boolean, eventSink: BleEventSink,
    controller?: webview.WebviewController, appearanceSink?: (background: string) => void,
    previewSink?: (active: boolean) => void, codeInputSink?: (request: CodeInputRequest) => void): void {
    this.codeInputSink = codeInputSink;
    this.previewSink = previewSink;
    this.context = context;
    this.controller = controller;
    this.appearanceSink = appearanceSink;
    this.timerDb = undefined;
    this.getNetworkStatusValue = getNetworkStatus;
    this.eventSink = eventSink;
    this.bluetooth.setEventSink(eventSink);
  }

  async release(): Promise<void> {
    this.eventSink = undefined;
    this.codeInputSink = undefined;
    this.previewSink = undefined;
    this.appearanceSink = undefined;
    this.controller = undefined;
    await this.closeIncoming();
    await this.bluetooth.release();
    await this.setKeepScreenOn('false');
  }

  // Open the store and create the table once. A failed open is retried by the next call.
  private openTimerDb(context: common.UIAbilityContext): Promise<relationalStore.RdbStore> {
    if (this.timerDb) return this.timerDb;
    const opening = this.createTimerDb(context);
    this.timerDb = opening;
    opening.catch(() => {
      if (this.timerDb === opening) this.timerDb = undefined;
    });
    return opening;
  }

  private async createTimerDb(context: common.UIAbilityContext): Promise<relationalStore.RdbStore> {
    const config: relationalStore.StoreConfig = { name: 'timer.db', securityLevel: relationalStore.SecurityLevel.S1 };
    const db = await relationalStore.getRdbStore(context, config);
    await db.executeSql('CREATE TABLE IF NOT EXISTS timer(k TEXT PRIMARY KEY,v TEXT NOT NULL)');
    return db;
  }

  // Reads, patches and their transactions must never interleave on the shared store.
  timerRecords(patch: string): Promise<string> {
    const operation = this.timerTail.then(() => this.timerRecordsOnce(patch));
    this.timerTail = operation.then(() => undefined, () => undefined);
    return operation;
  }

  private async timerRecordsOnce(patch: string): Promise<string> {
    if (!this.context) return failure();
    try {
      const db = await this.openTimerDb(this.context);
      if (patch === 'read:deflate') return await readTimerSnapshot(db);
      if (!patch) {
        const result = await db.querySql('SELECT k,v FROM timer');
        const rows: string[][] = [];
        try {
          while (result.goToNextRow()) rows.push([result.getString(0), result.getString(1)]);
          if (rows.length !== result.rowCount) throw new Error('Incomplete timer snapshot');
        }
        finally { result.close(); }
        return successValue(rows);
      }
      const change = JSON.parse(patch) as TimerPatch;
      db.beginTransaction();
      try {
        const current = await db.querySql("SELECT v FROM timer WHERE k='revision'");
        const rev = current.goToNextRow() ? current.getString(0) : '';
        current.close();
        if (rev !== change.expected) throw new Error('Conflict');
        await applyTimerPatch(db, change);
        db.commit();
        return success();
      } catch (_) { db.rollBack(); return failure(); }
    } catch (_) { return failure(); }
  }

  async secureGet(key: string): Promise<string> {
    try {
      return successValue(await this.storage.getItem(key));
    } catch (_) {
      return failure();
    }
  }

  async secureSet(key: string, value: string): Promise<string> {
    try {
      await this.storage.setItem(key, value);
      return success();
    } catch (_) {
      return failure();
    }
  }

  async secureRemove(key: string): Promise<string> {
    try {
      await this.storage.removeItem(key);
      return success();
    } catch (_) {
      return failure();
    }
  }

  async takeLaunchUrls(): Promise<string> {
    return successValue(DeepLinkInbox.shared().takeAll());
  }

  async takeNotificationOpen(): Promise<string> {
    return successValue(DeepLinkInbox.shared().takeNotification());
  }

  async pushStatus(): Promise<string> {
    try {
      const enabled = await notificationManager.isNotificationEnabled();
      if (!enabled) this.pushToken = null;
      return successValue({ enabled, clientId: this.pushToken } as HarmonyPushStatus);
    } catch (_) { return failure(); }
  }

  async pushStart(): Promise<string> {
    if (!this.context) return failure();
    const generation = this.pushGeneration;
    try {
      if (!await notificationManager.isNotificationEnabled()) {
        try { await notificationManager.requestEnableNotification(this.context); }
        catch (_) { return await this.pushStatus(); }
      }
      if (generation !== this.pushGeneration || !await notificationManager.isNotificationEnabled()) return await this.pushStatus();
      const token = await pushService.getToken();
      if (generation !== this.pushGeneration) {
        await pushService.deleteToken();
        return await this.pushStatus();
      }
      // Retain only a marker so logout after a cold launch can retire the
      // native registration and clear banners even before the next server sync.
      this.pushIssued = true;
      await this.storage.setItem('huawei_push_issued', '1');
      if (generation === this.pushGeneration) this.pushToken = token;
      return await this.pushStatus();
    } catch (_) { return failure(); }
  }

  async pushStop(): Promise<string> {
    this.pushGeneration++;
    this.pushToken = null;
    try {
      if (this.pushIssued === undefined) {
        this.pushIssued = (await this.storage.getItem('huawei_push_issued')) === '1';
      }
      if (this.pushIssued) {
        try { await notificationManager.cancelAll(); }
        finally { await pushService.deleteToken(); }
        await this.storage.removeItem('huawei_push_issued');
        this.pushIssued = false;
      }
      return success();
    } catch (_) { return failure(); }
  }

  private incoming: fileIo.File | undefined = undefined;
  private incomingSize: number = 0;
  private incomingOffset: number = 0;

  private async closeIncoming(): Promise<void> {
    const file = this.incoming;
    this.incoming = undefined;
    if (file) {
      try { await fileIo.close(file); } catch (_) {}
    }
  }

  // Only consume the single OS-supplied file. The page cannot choose a URI.
  async readTimerFileChunk(offset: number): Promise<string> {
    try {
      if (offset === 0) {
        await this.closeIncoming();
        const uri = DeepLinkInbox.shared().takeTimerUri();
        if (uri === undefined) return successValue(null);
        if (!uri || !this.context) return failure();
        this.incoming = await fileIo.open(uri, fileIo.OpenMode.READ_ONLY);
        const stat = await fileIo.stat(this.incoming.fd);
        if (!stat.isFile() || stat.size <= 0 || stat.size > 128 * 1024 * 1024) {
          throw new Error('Invalid backup file');
        }
        this.incomingSize = stat.size;
        this.incomingOffset = 0;
      }
      const file = this.incoming;
      if (!file || offset !== this.incomingOffset) throw new Error('Invalid backup offset');
      const buffer = new ArrayBuffer(Math.min(48 * 1024, this.incomingSize - offset));
      const count = await fileIo.read(file.fd, buffer);
      if (count <= 0) throw new Error('Truncated backup');
      const chunk: TimerFileChunk = {
        data: new util.Base64Helper().encodeToStringSync(new Uint8Array(buffer, 0, count)),
        size: this.incomingSize
      };
      this.incomingOffset += count;
      if (this.incomingOffset === this.incomingSize) await this.closeIncoming();
      return successValue(chunk);
    } catch (_) {
      await this.closeIncoming();
      return failure();
    }
  }

  private fileBuffer?: Uint8Array;
  private fileOffset: number = 0;

  // Preserve the installed IPC name while sharing the binary transport.
  async exportPdfChunk(data: string, offset: number, size: number, filename: string): Promise<string> {
    const previous = this.fileBuffer;
    this.fileBuffer = undefined;
    if (!Number.isInteger(size) || size < 0 || size > 32 * 1024 * 1024 ||
      !/\.(pdf|txt|csv|json|ics|zip|gz|png|jpg|jpeg|webp|gif|doc|xls|ppt|docx|xlsx|pptx)$/i.test(filename) || typeof data !== 'string' || data.length > 65536 ||
      !Number.isInteger(offset) || offset < 0) return failure();
    if (size === 0) {
      if (offset !== 0 || data !== '' || filename.toLowerCase().endsWith('.pdf')) return failure();
      return this.saveBytes(new Uint8Array(0), filename);
    }
    if (!data) return failure();
    try {
      const chunk = new util.Base64Helper().decodeSync(data);
      const bytes = offset === 0 ? new Uint8Array(size) : previous;
      if (!bytes || bytes.length !== size || (offset !== 0 && offset !== this.fileOffset) ||
        !chunk.length || offset + chunk.length > size) return failure();
      bytes.set(chunk, offset);
      this.fileOffset = offset + chunk.length;
      if (this.fileOffset < size) {
        this.fileBuffer = bytes;
        return successValue(true);
      }
      if (filename.toLowerCase().endsWith('.pdf') &&
        String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]) !== '%PDF-') return failure();
      return this.saveBytes(bytes, filename);
    } catch (_) { return failure(); }
  }

  async writeClipboardText(text: string): Promise<string> {
    if (typeof text !== 'string') return failure();
    try {
      const data = pasteboard.createData(pasteboard.MIMETYPE_TEXT_PLAIN, text);
      await pasteboard.getSystemPasteboard().setData(data);
      return success();
    } catch (_) { return failure(); }
  }

  async exportFile(text: string, filename: string): Promise<string> {
    return this.saveBytes(new util.TextEncoder().encodeInto(text), filename);
  }

  private async saveBytes(bytes: Uint8Array, filename: string): Promise<string> {
    if (!this.context || !filename || filename === '.' || filename === '..' || filename.includes('/') || filename.includes('\\')) return failure();
    try {
      const options = new picker.DocumentSaveOptions();
      options.newFileNames = [filename];
      const uris = await new picker.DocumentViewPicker(this.context).save(options);
      if (uris.length === 0) return successValue(false);
      const file = await fileIo.open(uris[0], fileIo.OpenMode.READ_WRITE | fileIo.OpenMode.TRUNC);
      try {
        let written = 0;
        while (written < bytes.length) {
          const count = await fileIo.write(file.fd, bytes.slice(written).buffer);
          if (count <= 0) throw new Error('File write did not advance');
          written += count;
        }
      }
      finally { await fileIo.close(file); }
      return successValue(true);
    } catch (_) { return failure(); }
  }

  async checkStoreUpdate(): Promise<string> {
    if (!this.context) return failure();
    try {
      const update = await updateManager.checkAppUpdate(this.context);
      if (update.updateAvailable !== updateManager.UpdateAvailableCode.LATER_VERSION_EXIST) return successValue(null);
      return successValue({ versionName: '', url: APP_GALLERY_DETAIL } as HarmonyStoreUpdate);
    } catch (_) { return failure(); }
  }

  async wechatLogin(appId: string, state: string): Promise<string> {
    if (!this.context) return failure();
    const result = await WechatLogin.start(this.context, appId, state);
    return result ? successValue(result) : failure();
  }

  async openExternal(url: string): Promise<string> {
    if (!this.context) return failure();
    try {
      if (url === APP_GALLERY_DETAIL) {
        await this.context.startAbility({ action: 'ohos.want.action.appdetail', uri: APP_GALLERY_DETAIL });
      } else {
        if (isMailtoUrl(url)) {
          try {
            await this.context.openLink(url, { appLinkingOnly: false });
          } catch (_) {
            await this.context.startAbility({ action: 'ohos.want.action.sendToData', uri: url });
          }
        } else {
          if (!isExternalUrl(url)) return failure();
          await openWebLink(this.context, url);
        }
      }
      return success();
    } catch (_) {
      return failure();
    }
  }

  // Resolves when the system print UI is done, so the shared snapshot stays mounted until then.
  async printDocument(title: string): Promise<string> {
    const controller = this.controller;
    const context = this.context;
    if (!controller || !context) return failure();
    try {
      const jobName = printJobName(title);
      const adapter = controller.createWebPrintDocumentAdapter(jobName);
      const attributes: print.PrintAttributes = {};
      const task = await print.print(jobName, adapter, attributes, context);
      const ok = await new Promise<boolean>((resolve) => {
        let done = false;
        const onSucceed = (): void => finish(true);
        const onCancel = (): void => finish(true);
        const onFail = (): void => finish(false);
        const cleanup = (): void => {
          try { task.off('succeed', onSucceed); } catch (_) {}
          try { task.off('cancel', onCancel); } catch (_) {}
          try { task.off('fail', onFail); } catch (_) {}
        };
        const finish = (result: boolean): void => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          cleanup();
          resolve(result);
        };
        const timer = setTimeout(() => finish(true), PRINT_WAIT_MS);
        try {
          task.on('succeed', onSucceed);
          task.on('cancel', onCancel);
          task.on('fail', onFail);
        } catch (_) {
          finish(true);
        }
      });
      return ok ? success() : failure();
    } catch (_) {
      return failure();
    }
  }

  private async mainWindow(): Promise<window.Window> {
    const context = this.context;
    if (!context) throw new Error('Bridge unavailable');
    try {
      return context.windowStage.getMainWindowSync();
    } catch (_) {
      return await window.getLastWindow(context);
    }
  }

  async exitApp(): Promise<string> {
    if (!this.context) return failure();
    try {
      await this.context.terminateSelf();
      return success();
    } catch (_) {
      return failure();
    }
  }

  async getNetworkStatus(): Promise<string> {
    return successValue(this.getNetworkStatusValue?.() ?? false);
  }

  async setBackHandlerReady(ready: string): Promise<string> {
    if (ready !== 'true' && ready !== 'false') return failure();
    this.backHandlerReady = ready === 'true';
    return success();
  }

  async setMutedPreview(active: string): Promise<string> {
    if (!this.previewSink || (active !== 'true' && active !== 'false')) return failure();
    this.previewSink(active === 'true');
    return success();
  }

  async setKeepScreenOn(enabled: string): Promise<string> {
    if (!this.context || (enabled !== 'true' && enabled !== 'false')) return failure();
    try {
      const mainWindow = await this.mainWindow();
      await mainWindow.setWindowKeepScreenOn(enabled === 'true');
      return success();
    } catch (_) {
      return failure();
    }
  }

  async syncCodeInput(payload: string): Promise<string> {
    try {
      const request = JSON.parse(payload) as CodeInputRequest;
      if (!this.codeInputSink || !Number.isSafeInteger(request.id) || request.id < 1) return failure();
      const box = request.bounds;
      if (box && (!Number.isFinite(box.x) || !Number.isFinite(box.y) || !Number.isFinite(box.width) ||
        !Number.isFinite(box.height) || box.width <= 0 || box.height <= 0 || typeof box.label !== 'string')) {
        return failure();
      }
      this.codeInputSink(request);
      return success();
    } catch (_) {
      return failure();
    }
  }

  async syncSystemAppearance(payload: string): Promise<string> {
    if (!this.context) return failure();
    try {
      const parsed = JSON.parse(payload) as SystemAppearance;
      const dark = parsed.dark === true;
      const bg = typeof parsed.background === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.background)
        ? parsed.background : (dark ? '#000000' : '#fafafa');
      const mainWindow = await this.mainWindow();
      this.appearanceSink?.(bg);
      try { mainWindow.setWindowBackgroundColor(bg); } catch (_) {}
      await mainWindow.setWindowSystemBarProperties({
        statusBarColor: '#00000000',
        navigationBarColor: '#00000000',
        statusBarContentColor: dark ? '#FFFFFFFF' : '#FF000000',
        navigationBarContentColor: dark ? '#FFFFFFFF' : '#FF000000',
      });
      return success();
    } catch (_) {
      return failure();
    }
  }

  async triggerHaptic(kind: string): Promise<string> {
    const effectId = kind === 'warning' ? 'haptic.effect.hard'
      : kind === 'impact' ? 'haptic.effect.sharp' : 'haptic.effect.soft';
    const fallbackMs = kind === 'warning' ? 28 : kind === 'impact' ? 16 : 10;
    try {
      await vibrator.startVibration({ type: 'preset', effectId, count: 1 }, { usage: 'touch' });
      return success();
    } catch (_) {
      try {
        await vibrator.startVibration({ type: 'time', duration: fallbackMs }, { usage: 'touch' });
        return success();
      } catch (__) {
        return failure();
      }
    }
  }

  async bleInitialize(): Promise<string> {
    if (!this.context) return failure();
    try {
      const permission: Permissions = 'ohos.permission.ACCESS_BLUETOOTH';
      const result = await abilityAccessCtrl.createAtManager()
        .requestPermissionsFromUser(this.context, [permission]);
      if (result.authResults[0] !== abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED) return failure();
      await this.bluetooth.initialize();
      return success();
    } catch (_) {
      return failure();
    }
  }

  private decodePrefixes(json: string): string[] {
    const decoded = JSON.parse(json) as Object;
    if (!Array.isArray(decoded)) throw new Error('Invalid scan filters');
    const prefixes = decoded as string[];
    const allowed: string[] = [
      'GAN', 'MG', 'AiCube', 'Gi', 'WCU_MY3', 'QY-QYSC',
      'XMD-TornadoV4-i', 'Mi Smart Magic Cube', 'Hi-', 'GoCube', 'Rubik', 'MHC',
      'MoYu', 'MY-', 'GANST', 'GANTIMER', 'GANSMARTTIMER', 'GANSMART-TIMER',
      'GANSMART TIMER', 'GANSMART_TIMER', 'GAN-ST', 'GAN-TIMER', 'GAN-SMARTTIMER', 'GAN-SMART-TIMER',
      'GAN-SMART TIMER', 'GAN-SMART_TIMER', 'GAN ST', 'GAN TIMER', 'GAN SMARTTIMER', 'GAN SMART-TIMER',
      'GAN SMART TIMER', 'GAN SMART_TIMER', 'GAN_ST', 'GAN_TIMER', 'GAN_SMARTTIMER', 'GAN_SMART-TIMER',
      'GAN_SMART TIMER', 'GAN_SMART_TIMER', 'QY-Timer', 'QY-Adapter',
    ];
    if (prefixes.some((prefix: string): boolean => !allowed.includes(prefix))) throw new Error('Unsupported device prefix');
    return prefixes;
  }

  private decodeScanServices(json: string, prefixes: string[]): string[] {
    const decoded = JSON.parse(json) as Object;
    if (!Array.isArray(decoded)) throw new Error('Invalid service filter');
    const services = decoded as string[];
    if (!prefixes.length && !services.length) throw new Error('Missing scan filter');
    return services;
  }

  async bleStartScan(id: string, names: string, serviceFilter: string): Promise<string> {
    try {
      const prefixes = this.decodePrefixes(names);
      const services = this.decodeScanServices(serviceFilter, prefixes);
      if (!id) return failure();
      this.bluetooth.startScan(id, prefixes, services, (devices: SelectedBleDevice[]): void => {
        const event: ScanEvent = { id, devices };
        this.eventSink?.('cuberoot:ble-scan', event);
      });
      return success();
    } catch (_) { return failure(); }
  }

  async bleStopScan(id: string): Promise<string> {
    try { this.bluetooth.stopScan(id); return success(); } catch (_) { return failure(); }
  }

  async bleRequestDevice(names: string, serviceFilter: string, excludedIds: string): Promise<string> {
    try {
      const prefixes = this.decodePrefixes(names);
      const services = this.decodeScanServices(serviceFilter, prefixes);
      const decoded = JSON.parse(excludedIds) as Object;
      if (!Array.isArray(decoded)) return failure();
      const excluded = decoded as string[];
      if (excluded.some((id: string): boolean => typeof id !== 'string')) return failure();
      return successValue(await this.bluetooth.requestDevice(prefixes, services, excluded));
    } catch (_) {
      return failure();
    }
  }

  async bleConnect(deviceId: string, connectionId: string): Promise<string> {
    try {
      await this.bluetooth.connect(deviceId, connectionId);
      return success();
    } catch (_) {
      return failure();
    }
  }

  async bleDisconnect(deviceId: string, connectionId: string): Promise<string> {
    try {
      await this.bluetooth.disconnect(deviceId, connectionId);
      return success();
    } catch (_) {
      return failure();
    }
  }

  async bleGetServices(deviceId: string): Promise<string> {
    try { return successValue(this.bluetooth.getServices(deviceId)); }
    catch (_) { return failure(); }
  }

  async bleGetMtu(deviceId: string): Promise<string> {
    try {
      return successValue(this.bluetooth.getMtu(deviceId));
    } catch (_) {
      return failure();
    }
  }

  async bleRead(deviceId: string, service: string, characteristic: string): Promise<string> {
    try {
      return successValue(await this.bluetooth.read(deviceId, service, characteristic));
    } catch (_) {
      return failure();
    }
  }

  async bleWrite(deviceId: string, service: string, characteristic: string, value: string): Promise<string> {
    try {
      const parsedValue = JSON.parse(value) as Object;
      if (!Array.isArray(parsedValue)) return failure();
      const parsed = parsedValue as number[];
      for (let index = 0; index < parsed.length; index++) {
        const byte: number = parsed[index];
        if (!Number.isInteger(byte) || byte < 0 || byte > 255) return failure();
      }
      await this.bluetooth.write(deviceId, service, characteristic, parsed);
      return success();
    } catch (_) {
      return failure();
    }
  }

  async bleSubscribe(deviceId: string, service: string, characteristic: string): Promise<string> {
    try {
      await this.bluetooth.setNotification(deviceId, service, characteristic, true);
      return success();
    } catch (_) {
      return failure();
    }
  }

  async bleUnsubscribe(deviceId: string, service: string, characteristic: string): Promise<string> {
    try {
      await this.bluetooth.setNotification(deviceId, service, characteristic, false);
      return success();
    } catch (_) {
      return failure();
    }
  }
}
