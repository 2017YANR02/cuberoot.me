import { util } from '@kit.ArkTS';
import { picker, fileIo } from '@kit.CoreFileKit';
import { abilityAccessCtrl, common, type Permissions } from '@kit.AbilityKit';
import { window } from '@kit.ArkUI';

import { DeepLinkInbox } from './DeepLinkInbox';
import { HarmonyBle, type BleEventSink, type SelectedBleDevice } from './HarmonyBle';
import { SecureAuthStore } from './SecureAuthStore';

function success(): string {
  return '{"ok":true}';
}

function successValue(value: Object | null): string {
  return `{"ok":true,"value":${JSON.stringify(value)}}`;
}

function failure(): string {
  return '{"ok":false}';
}

function isExternalUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://');
}

interface ScanEvent { id: string; devices: SelectedBleDevice[]; }

export class HarmonyBridge {
  private eventSink: BleEventSink | undefined = undefined;
  backHandlerReady: boolean = false;
  private context: common.UIAbilityContext | undefined = undefined;
  private getNetworkStatusValue: (() => boolean) | undefined = undefined;
  private readonly bluetooth: HarmonyBle = new HarmonyBle();
  private readonly storage: SecureAuthStore = new SecureAuthStore();

  bind(context: common.UIAbilityContext, getNetworkStatus: () => boolean, eventSink: BleEventSink): void {
    this.context = context;
    this.getNetworkStatusValue = getNetworkStatus;
    this.eventSink = eventSink;
    this.bluetooth.setEventSink(eventSink);
  }

  async release(): Promise<void> {
    this.eventSink = undefined;
    await this.bluetooth.release();
    await this.setKeepScreenOn('false');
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

  async exportFile(text: string, filename: string): Promise<string> {
    if (!this.context || !filename || filename === '.' || filename === '..' || filename.includes('/') || filename.includes('\\')) return failure();
    try {
      const options = new picker.DocumentSaveOptions();
      options.newFileNames = [filename];
      const uris = await new picker.DocumentViewPicker(this.context).save(options);
      if (uris.length === 0) return successValue(false);
      const file = await fileIo.open(uris[0], fileIo.OpenMode.READ_WRITE | fileIo.OpenMode.TRUNC);
      try {
        const bytes = new util.TextEncoder().encodeInto(text);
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

  async openExternal(url: string): Promise<string> {
    if (!this.context || !isExternalUrl(url)) return failure();
    try {
      await this.context.openLink(url, { appLinkingOnly: false });
      return success();
    } catch (_) {
      return failure();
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

  async setKeepScreenOn(enabled: string): Promise<string> {
    if (!this.context || (enabled !== 'true' && enabled !== 'false')) return failure();
    try {
      const mainWindow = await window.getLastWindow(this.context);
      await mainWindow.setWindowKeepScreenOn(enabled === 'true');
      return success();
    } catch (_) {
      return failure();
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
    const allowed: string[] = ['GAN', 'Gan', 'gan', 'QY-Timer', 'QY-Adapter', 'MG', 'AiCube', 'Gi', 'WCU_MY3', 'QY-QYSC', 'XMD-TornadoV4-i', 'Mi Smart Magic Cube', 'Hi-', 'GoCube', 'Rubik', 'MHC', 'MoYu', 'MY-'];
    if (prefixes.some((prefix: string): boolean => !allowed.includes(prefix))) throw new Error('Unsupported device prefix');
    return prefixes;
  }

  async bleStartScan(id: string, names: string, serviceFilter: string): Promise<string> {
    try {
      const prefixes = this.decodePrefixes(names);
      const decoded = JSON.parse(serviceFilter) as Object;
      if (!Array.isArray(decoded)) return failure();
      const services = decoded as string[];
      if (!id || (!prefixes.length && !services.length)) return failure();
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

  async bleRequestDevice(namePrefix: string): Promise<string> {
    try {
      const prefixes = this.decodePrefixes(namePrefix);
      if (!prefixes.length) return failure();
      return successValue(await this.bluetooth.requestDevice(prefixes));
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
