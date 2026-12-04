import { abilityAccessCtrl, common, type Permissions } from '@kit.AbilityKit';
import BuildProfile from 'BuildProfile';
import { webview } from '@kit.ArkWeb';
import { connection } from '@kit.NetworkKit';

import { DeepLinkInbox } from '../bridge/DeepLinkInbox';
import { HarmonyBridge } from '../bridge/HarmonyBridge';
import { RawfileResponder } from '../web/RawfileResponder';

function isLiveProduct(productName: string): boolean {
  return BuildProfile.DEBUG && productName === 'live';
}

const LIVE = isLiveProduct(BuildProfile.PRODUCT_NAME);
const LOCAL_ORIGIN = LIVE ? 'http://127.0.0.1:1420' : 'https://localhost';
const LOCAL_PREFIX = LIVE ? LOCAL_ORIGIN + '/' : LOCAL_ORIGIN + '/app/';
const LOCAL_ENTRY = LOCAL_PREFIX + 'index.html';

interface UrlPermission {
  scheme: string;
  host: string;
  port: string;
  path: string;
}

interface JavaScriptProxyPermission {
  urlPermissionList: UrlPermission[];
}

interface JsBridgePermission {
  javascriptProxyPermission: JavaScriptProxyPermission;
}

@Entry
@Component
struct Index {
  private readonly controller: webview.WebviewController = new webview.WebviewController();
  private readonly bridge: HarmonyBridge = new HarmonyBridge();
  private netConnection: connection.NetConnection | undefined = undefined;
  private rawfiles: RawfileResponder | undefined = undefined;
  private webReady: boolean = false;
  private mediaEpoch: number = 0;
  private readonly bridgePermission: JsBridgePermission = {
    javascriptProxyPermission: {
      urlPermissionList: [{
        scheme: LIVE ? 'http' : 'https',
        host: LIVE ? '127.0.0.1' : 'localhost',
        port: LIVE ? '1420' : '',
        path: LIVE ? '/' : '/app/'
      }]
    }
  };

  aboutToAppear(): void {
    const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
    this.rawfiles = new RawfileResponder(context);
    this.bridge.bind(context, () => this.hasInternet(), (name: string, detail: Object) => this.dispatch(name, detail));
    DeepLinkInbox.shared().setListener((url: string) => {
      if (url.startsWith('me.cuberoot.app://notification/')) this.dispatch('cuberoot:notification-open', true);
      else this.dispatch('cuberoot:launch-url', true);
    });
    this.startNetworkListener();
  }

  aboutToDisappear(): void {
    this.mediaEpoch++;
    DeepLinkInbox.shared().setListener(undefined);
    try {
      this.netConnection?.unregister(() => undefined);
    } catch (_) {
    }
    this.netConnection = undefined;
    void this.bridge.release();
  }

  onBackPress(): boolean {
    if (!this.bridge.backHandlerReady) return false;
    this.dispatch('cuberoot:back', true);
    return true;
  }

  private hasInternet(): boolean {
    try {
      const handle = connection.getDefaultNetSync();
      if (!handle || handle.netId < 100) return false;
      const capabilities = connection.getNetCapabilitiesSync(handle).networkCap;
      if (!capabilities) return false;
      return capabilities.includes(connection.NetCap.NET_CAPABILITY_VALIDATED);
    } catch (_) {
      return false;
    }
  }

  private startNetworkListener(): void {
    const netConnection = connection.createNetConnection();
    this.netConnection = netConnection;
    netConnection.on('netAvailable', () => this.emitNetwork());
    netConnection.on('netUnavailable', () => this.emitNetwork());
    netConnection.on('netCapabilitiesChange', () => this.emitNetwork());
    netConnection.on('netConnectionPropertiesChange', () => this.emitNetwork());
    netConnection.on('netLost', () => this.emitNetwork());
    netConnection.register(() => this.emitNetwork());
  }

  private emitNetwork(): void {
    this.dispatch('cuberoot:network', this.hasInternet());
  }

  private dispatch(name: string, detail: Object): void {
    if (!this.webReady) return;
    const script = `window.dispatchEvent(new CustomEvent(${JSON.stringify(name)},` +
      `{detail:${JSON.stringify(detail)}}));`;
    this.controller.runJavaScript(script).catch(() => undefined);
  }

  private async requestMedia(request: PermissionRequest): Promise<void> {
    const epoch = this.mediaEpoch;
    const resources = request.getAccessibleResource();
    if (![LOCAL_ORIGIN, 'https://cuberoot.me'].includes(request.getOrigin()) || resources.length === 0 ||
      resources.some((resource: string) => resource !== 'TYPE_VIDEO_CAPTURE' && resource !== 'TYPE_AUDIO_CAPTURE')) {
      request.deny();
      return;
    }
    const permissions: Permissions[] = resources.map((resource: string): Permissions =>
      resource === 'TYPE_VIDEO_CAPTURE' ? 'ohos.permission.CAMERA' : 'ohos.permission.MICROPHONE');
    try {
      const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
      const result = await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(context, permissions);
      if (epoch !== this.mediaEpoch || !this.controller.getUrl().startsWith(LOCAL_PREFIX) ||
        result.authResults.length !== permissions.length ||
        result.authResults.some((status: number) => status !== abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED)) {
        request.deny();
        return;
      }
      request.grant(resources);
    } catch (_) {
      request.deny();
    }
  }

  build() {
    Column() {
      Web({ src: LOCAL_ENTRY, controller: this.controller })
        .width('100%')
        .height('100%')
        .javaScriptAccess(true)
        .onPermissionRequest((event) => { if (event) void this.requestMedia(event.request); })
        .domStorageAccess(true)
        .fileAccess(false)
        .imageAccess(true)
        .onlineImageAccess(true)
        .javaScriptProxy({
          object: this.bridge,
          name: 'cubeRootHarmony',
          // Return each native Promise to ArkWeb so callers can await its result.
          methodList: [
            'secureGet',
            'secureSet',
            'secureRemove',
            'takeLaunchUrls',
            'takeNotificationOpen',
            'pushStart',
            'pushStatus',
            'pushStop',
            'openExternal',
            'checkStoreUpdate',
            'exportFile',
            'exitApp',
            'getNetworkStatus',
            'setBackHandlerReady',
            'setKeepScreenOn',
            'bleInitialize',
            'bleRequestDevice',
            'bleStartScan',
            'bleStopScan',
            'bleConnect',
            'bleDisconnect',
            'bleGetMtu',
            'bleGetServices',
            'bleRead',
            'bleWrite',
            'bleSubscribe',
            'bleUnsubscribe'
          ],
          controller: this.controller,
          permission: JSON.stringify(this.bridgePermission)
        })
        .onLoadIntercept((event) => {
          if (!event.data.isMainFrame()) return false;
          const url = event.data.getRequestUrl();
          if (url.startsWith(LOCAL_PREFIX)) return false;
          void this.bridge.openExternal(url);
          return true;
        })
        .onInterceptRequest((event) => {
          if (!event || !this.rawfiles) return null;
          return this.rawfiles.intercept(event.request.getRequestUrl());
        })
        .onPageEnd(() => {
          this.webReady = true;
          this.dispatch('cuberoot:launch-url', true);
          this.emitNetwork();
        })
    }
    .width('100%')
    .height('100%')
  }
}
