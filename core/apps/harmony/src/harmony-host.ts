import {
  InstalledAuthClient,
  createNativeScreenWakeLock,
  useInstalledTimerEffects,
  useInstalledAuth,
  useInstalledSmartCube,
  type InstalledAppHost,
  type InstalledAuthPort,
  type TimerHapticCue,
} from '@cuberoot/app-ui';
import { createInstalledInboxPush, useInboxPushAuth } from '@cuberoot/app-ui/inbox-push';
import { parseNotificationOpenUrl } from '@cuberoot/shared/notification-push';
import type { TimerPhase } from '@cuberoot/shared/timer';
import { browserClipboardTransport, browserPrintTransport } from '@cuberoot/timer-ui';
import { createStackmatMicSource } from '@cuberoot/timer-ui/external';

import packageInfo from '../package.json';
import {
  addBackEventListener,
  addNetworkEventListener,
} from './harmony-events';
import { HarmonyBleTransport } from './harmony-ble-transport';
import { bridgeCall, harmonySecureStorage, nativeBridge } from './harmony-native';
import {
  harmonyNetBattleClient,
  harmonyNetBattleSessionStore,
} from './harmony-net-battle';

const harmonyAuth = new InstalledAuthClient({
  storage: harmonySecureStorage,
  fetcher: fetch,
  now: () => Date.now(),
  randomBytes: (length) => crypto.getRandomValues(new Uint8Array(length)),
  async digestSha256(value) {
    const copy = new Uint8Array(value.byteLength);
    copy.set(value);
    return new Uint8Array(await crypto.subtle.digest('SHA-256', copy));
  },
  getAppId: async () => 'me.cuberoot.app',
  openBrowser: (url) => bridgeCall<void>(nativeBridge().openExternal(url)),
  closeBrowser: async () => undefined,
});

const harmonyAuthPort: InstalledAuthPort = {
  client: harmonyAuth,
  getLaunchUrls: () => bridgeCall<string[]>(nativeBridge().takeLaunchUrls()),
  async listen(listener) {
    const drain = async () => {
      const urls = await harmonyAuthPort.getLaunchUrls();
      urls.forEach(listener);
    };
    const signal = () => { void drain().catch(() => undefined); };
    window.addEventListener('cuberoot:launch-url', signal);
    return { remove: async () => {
      window.removeEventListener('cuberoot:launch-url', signal);
    } };
  },
};

async function harmonyPushStatus(operation: Promise<string>) {
  const status = await bridgeCall<{ enabled: boolean; clientId: string | null }>(operation);
  return { ...status, configured: true, provider: 'huawei' as const, environment: 'production' as const };
}

const inboxPush = createInstalledInboxPush({
  storage: harmonySecureStorage,
  appId: async () => 'me.cuberoot.app',
  start: () => harmonyPushStatus(nativeBridge().pushStart()),
  status: () => harmonyPushStatus(nativeBridge().pushStatus()),
  stop: () => bridgeCall<void>(nativeBridge().pushStop()),
});

// Several effects can register a back listener at once. Only the 0 to 1 and 1 to 0
// transitions change native state, and calls run strictly in order. Each call sends
// the count as it is when it runs, so a stale "false" can never follow a newer "true".
let backListenerCount = 0;
let backReadySent: boolean | undefined;
let backReadyTail: Promise<void> = Promise.resolve();
function syncBackHandlerReady(): Promise<void> {
  const operation = backReadyTail.then(async () => {
    const ready = backListenerCount > 0;
    if (ready === backReadySent) return;
    await bridgeCall<void>(nativeBridge().setBackHandlerReady(String(ready)));
    backReadySent = ready;
  });
  backReadyTail = operation.catch(() => undefined);
  return operation;
}

const requestHarmonyScreenWakeLock = createNativeScreenWakeLock(
  (enabled) => bridgeCall<void>(nativeBridge().setKeepScreenOn(String(enabled))),
);
function playHarmonyUiHaptic(kind: 'selection' | 'impact' | 'warning'): void {
  const bridge = window.cubeRootHarmony;
  if (!bridge?.triggerHaptic) return;
  void bridgeCall<void>(bridge.triggerHaptic(kind)).catch(() => undefined);
}
async function playHarmonyTimerHaptic(cue: TimerHapticCue): Promise<void> {
  playHarmonyUiHaptic(cue === 'ready' ? 'impact' : 'selection');
}
function useHarmonyTimerEffects(phase: TimerPhase): void {
  useInstalledTimerEffects(phase, playHarmonyTimerHaptic, requestHarmonyScreenWakeLock);
}

export const harmonyHost: InstalledAppHost = {
  nativePlatform: 'harmony',
  nativeAuth: {
    socialPlatform: 'harmony',
    async signInWithSocial({ provider, appId, state }) {
      if (provider !== 'wechat' || !nativeBridge().wechatLogin) throw new Error('UNAVAILABLE');
      return bridgeCall<{ code: string; state: string } | { cancelled: true }>(
        nativeBridge().wechatLogin(appId, state),
      ).catch(() => { throw new Error('UNAVAILABLE'); });
    },
  },
  floatingNavigation: 'draggable',
  syncSystemAppearance(state) {
    const bridge = window.cubeRootHarmony;
    if (!bridge?.syncSystemAppearance) return;
    void bridgeCall<void>(bridge.syncSystemAppearance(JSON.stringify({
      dark: state.dark,
      background: state.background,
    }))).catch(() => undefined);
  },
  triggerHaptic: playHarmonyUiHaptic,
  createBleTransport: () => new HarmonyBleTransport(),
  multipleSmartCubes: true,
  createStackmatSource: createStackmatMicSource,
  async addBackButtonListener(listener) {
    const remove = addBackEventListener(listener);
    backListenerCount++;
    try {
      await syncBackHandlerReady();
    } catch (error) {
      backListenerCount--;
      remove();
      throw error;
    }
    let removed = false;
    return {
      async remove() {
        if (removed) return;
        removed = true;
        remove();
        backListenerCount--;
        await syncBackHandlerReady();
      },
    };
  },
  async addNotificationOpenListener(listener) {
    const drain = async () => {
      const raw = await bridgeCall<string | null>(nativeBridge().takeNotificationOpen());
      const opened = raw && parseNotificationOpenUrl(raw);
      if (opened) listener(opened);
    };
    const receive = () => { void drain().catch(() => undefined); };
    window.addEventListener('cuberoot:notification-open', receive);
    receive();
    return { remove: async () => { window.removeEventListener('cuberoot:notification-open', receive); } };
  },
  async addNetworkListener(listener) {
    const remove = addNetworkEventListener(listener);
    return { remove: async () => remove() };
  },
  exitApp: () => bridgeCall<void>(nativeBridge().exitApp()),
  getNetworkStatus: () => bridgeCall<boolean>(nativeBridge().getNetworkStatus()),
  isInstalled: () => true,
  netBattle: {
    client: harmonyNetBattleClient,
    sessions: harmonyNetBattleSessionStore,
  },
  checkStoreUpdate: () => bridgeCall<{ versionName: string; url: string } | null>(nativeBridge().checkStoreUpdate()),
  openExternal: (url) => bridgeCall<void>(nativeBridge().openExternal(url)),
  // Do not attach webMembership until HarmonyOS checkout has its own platform channel
  // and AppGallery compliance decision (webMembership currently tags orders android-direct).
  async print(title) {
    const bridge = window.cubeRootHarmony;
    // Older native shells lack the ArkWeb print adapter.
    if (!bridge?.printDocument) return browserPrintTransport(title);
    await bridgeCall<void>(bridge.printDocument(title));
  },
  async exportBlob(blob, filename) {
    if (blobExportActive) throw new Error('File export in progress');
    blobExportActive = true;
    try {
      const bridge = nativeBridge();
      // Keep each encoded argument below ArkWeb's IPC limit.
      const step = 48 * 1024;
      for (let offset = 0; offset < blob.size; offset += step) {
        const bytes = new Uint8Array(await blob.slice(offset, offset + step).arrayBuffer());
        const encoded = btoa(String.fromCharCode(...bytes));
        const saved = await bridgeCall<boolean>(bridge.exportPdfChunk(encoded, offset, blob.size, filename));
        if (!saved) throw new DOMException('Export cancelled', 'AbortError');
      }
    } finally {
      blobExportActive = false;
    }
  },
  async exportFile(text, filename) {
    if (!await bridgeCall<boolean>(nativeBridge().exportFile(text, filename))) throw new DOMException('Export cancelled', 'AbortError');
  },
  writeClipboardText: browserClipboardTransport,
  useAuth: (language) => useInboxPushAuth(useInstalledAuth(language, harmonyAuthPort), inboxPush),
  useSmartCube: (options) => useInstalledSmartCube(() => new HarmonyBleTransport(), options),
  useTimerEffects: useHarmonyTimerEffects,
  version: packageInfo.version,
};

let blobExportActive = false;
