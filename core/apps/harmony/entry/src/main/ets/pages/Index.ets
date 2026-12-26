import { picker } from '@kit.CoreFileKit';
import { abilityAccessCtrl, common, type Permissions } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';
import BuildProfile from 'BuildProfile';
import { webview } from '@kit.ArkWeb';
import { connection } from '@kit.NetworkKit';
import { display, window as appWindow } from '@kit.ArkUI';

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

interface FoldFrame {
  width: number;
  height: number;
  expanded: boolean;
  hinge?: FoldRect;
  secondHinge?: FoldRect;
}

interface FoldRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

@Entry
@Component
struct Index {
  private readonly controller: webview.WebviewController = new webview.WebviewController();
  private readonly bridge: HarmonyBridge = new HarmonyBridge();
  private netConnection: connection.NetConnection | undefined = undefined;
  private rawfiles: RawfileResponder | undefined = undefined;
  private documentStartScripts: Array<ScriptItem> = [];
  private webReady: boolean = false;
  private readonly updateFold = (): void => {
    if (!this.webReady) return;
    const frame: FoldFrame = { width: 0, height: 0, expanded: false };
    try {
      const web = this.getUIContext().getComponentUtils().getRectangleById('cubeRootWeb');
      frame.width = web.size.width;
      frame.height = web.size.height;
      const state = display.getFoldStatus();
      frame.expanded = state !== display.FoldStatus.FOLD_STATUS_FOLDED && state !== display.FoldStatus.FOLD_STATUS_UNKNOWN;
      const first = state === display.FoldStatus.FOLD_STATUS_HALF_FOLDED || state === display.FoldStatus.FOLD_STATUS_HALF_FOLDED_WITH_SECOND_EXPANDED;
      const second = state === display.FoldStatus.FOLD_STATUS_EXPANDED_WITH_SECOND_HALF_FOLDED || state === display.FoldStatus.FOLD_STATUS_FOLDED_WITH_SECOND_HALF_FOLDED;
      const both = state === display.FoldStatus.FOLD_STATUS_HALF_FOLDED_WITH_SECOND_HALF_FOLDED;
      if (first || second || both) {
        const screen = display.getDefaultDisplaySync();
        let rects: display.Rect[] = [];
        try { rects = screen.getLiveCreaseRegion().creaseRects; } catch (_) {}
        if (rects.length === 0) {
          // Some system images expose the crease in the panel's unrotated coordinates.
          rects = display.getCurrentFoldCreaseRegion().creaseRects;
          // The three-panel device reports both strips along the short axis of
          // the portrait panel, even in landscape. Preserve physical hinge order.
          const crease = rects[0];
          if (rects.length === 2 && crease.width > crease.height) {
            const vertical = screen.rotation === 0 || screen.rotation === 2;
            const reverse = screen.rotation === 0 || screen.rotation === 1;
            const extent = vertical ? screen.width : screen.height;
            rects = rects.map((r: display.Rect): display.Rect => {
              const start = reverse ? extent - r.top - r.height : r.top;
              if (vertical) return { left: start, top: r.left, width: r.height, height: r.width };
              return { left: r.left, top: start, width: r.width, height: r.height };
            });
          } else if (crease && rects.length === 1) {
            const span = Math.max(crease.width, crease.height);
            const alongHeight = Math.abs(span - screen.height) < Math.abs(span - screen.width);
            const longSide = Math.max(screen.width, screen.height);
            if (span > longSide) {
              // Some clamshell images return the static strip of a larger panel.
              // Reserve the centered fold and the reported strip in either rotation.
              const thickness = Math.min(crease.width, crease.height);
              const offset = crease.width > crease.height ? crease.top : crease.left;
              const centered = Math.floor((longSide - thickness) / 2);
              const start = offset > 0 && offset + thickness < longSide
                ? Math.min(centered, offset, longSide - offset - thickness) : centered;
              const size = longSide - 2 * start;
              if (screen.height > screen.width) {
                rects = [{ left: 0, top: start, width: screen.width, height: size }];
              } else {
                rects = [{ left: start, top: 0, width: size, height: screen.height }];
              }
            } else if (alongHeight !== (crease.height > crease.width)) {
              rects = [{ left: crease.top, top: crease.left, width: crease.height, height: crease.width }];
            }
          }
        }
        const relative = (r: display.Rect): FoldRect => {
          return { x: r.left - web.screenOffset.x, y: r.top - web.screenOffset.y, width: r.width, height: r.height };
        };
        const active = rects[second && rects.length > 1 ? 1 : 0];
        if (active) frame.hinge = relative(active);
        if (both && rects.length > 1) frame.secondHinge = relative(rects[1]);
      }
    } catch (_) {
      // A display switch can temporarily invalidate the previous crease.
    }
    this.dispatch('cuberoot:fold-frame', frame);
  };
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

  private mainWindow: appWindow.Window | undefined = undefined;
  private readonly updateSafeArea = (): void => {
    if (!this.webReady || !this.mainWindow) return;
    try {
      const system = this.mainWindow.getWindowAvoidArea(appWindow.AvoidAreaType.TYPE_SYSTEM);
      const nav = this.mainWindow.getWindowAvoidArea(appWindow.AvoidAreaType.TYPE_NAVIGATION_INDICATOR);
      const top = Math.round(px2vp(system.topRect.height));
      const bottom = Math.round(px2vp(Math.max(system.bottomRect.height, nav.bottomRect.height)));
      const left = Math.round(px2vp(system.leftRect.width));
      const right = Math.round(px2vp(system.rightRect.width));
      const script =
        `(() => { const s = document.documentElement.style;` +
        `s.setProperty('--safe-area-inset-top', '${top}px');` +
        `s.setProperty('--safe-area-inset-bottom', '${bottom}px');` +
        `s.setProperty('--safe-area-inset-left', '${left}px');` +
        `s.setProperty('--safe-area-inset-right', '${right}px'); })();`;
      this.controller.runJavaScript(script).catch(() => undefined);
    } catch (_) {}
  };

  private loadDocumentStartScripts(context: common.UIAbilityContext): Array<ScriptItem> {
    const scripts: Array<ScriptItem> = [];
    const decoder = util.TextDecoder.create('utf-8');
    try {
      const raw = context.resourceManager.getRawFileContentSync('webgl-viewport.js');
      const script = decoder.decodeToString(raw);
      if (script) scripts.push({ script, scriptRules: [LOCAL_ORIGIN, 'https://cuberoot.me'] });
    } catch (_) {
      // Keep the embedded layout available even if the graphics adapter is missing.
    }
    try {
      const raw = context.resourceManager.getRawFileContentSync('app/embedded-layout.js');
      const script = decoder.decodeToString(raw);
      if (script) scripts.push({ script, scriptRules: ['https://cuberoot.me'] });
    } catch (_) {
      // The local timer can still use the graphics adapter.
    }
    return scripts;
  }

  aboutToAppear(): void {
    const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
    this.documentStartScripts = this.loadDocumentStartScripts(context);
    // Enable edge-to-edge immersion and feed exact system avoid areas into CSS.
    try {
      const main = context.windowStage.getMainWindowSync();
      this.mainWindow = main;
      main.setWindowLayoutFullScreen(true).catch(() => undefined);
      main.setWindowSystemBarProperties({
        statusBarColor: '#00000000',
        navigationBarColor: '#00000000',
      }).catch(() => undefined);
      main.on('avoidAreaChange', this.updateSafeArea);
      if (display.isFoldable()) {
        main.setPreferredOrientation(appWindow.Orientation.AUTO_ROTATION_RESTRICTED).catch(() => undefined);
      }
    } catch (_) {}
    // Some clamshell devices report isFoldable() as false even with an inner crease.
    try { display.on('foldStatusChange', this.updateFold); } catch (_) {}
    try { display.on('foldDisplayModeChange', this.updateFold); } catch (_) {}
    this.rawfiles = new RawfileResponder(context);
    this.bridge.bind(context, () => this.hasInternet(), (name: string, detail: Object) => this.dispatch(name, detail));
    DeepLinkInbox.shared().setListener((url: string) => {
      if (url.startsWith('me.cuberoot.app://notification/')) this.dispatch('cuberoot:notification-open', true);
      else this.dispatch('cuberoot:launch-url', true);
    });
    this.startNetworkListener();
  }

  aboutToDisappear(): void {
    this.webReady = false;
    try { this.mainWindow?.off('avoidAreaChange', this.updateSafeArea); } catch (_) {}
    this.mainWindow = undefined;
    try { display.off('foldStatusChange', this.updateFold); } catch (_) {}
    try { display.off('foldDisplayModeChange', this.updateFold); } catch (_) {}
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
        .id('cubeRootWeb')
        .onAreaChange(this.updateFold)
        .width('100%')
        .height('100%')
        .javaScriptAccess(true)
        .javaScriptOnDocumentStart(this.documentStartScripts)
        .onPermissionRequest((event) => { if (event) void this.requestMedia(event.request); })
        .domStorageAccess(true)
        .onShowFileSelector((event: OnShowFileSelectorEvent) => {
          const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
          const options = new picker.DocumentSelectOptions();
          options.maxSelectNumber = 1;
          new picker.DocumentViewPicker(context).select(options)
            .then((uris: string[]) => event.result.handleFileList(uris))
            .catch(() => event.result.handleFileList([]));
          return true;
        })
        .fileAccess(false)
        .imageAccess(true)
        .onlineImageAccess(true)
        .javaScriptProxy({
          object: this.bridge,
          name: 'cubeRootHarmony',
          // Return each native Promise to ArkWeb so callers can await its result.
          methodList: [
            'timerRecords',
            'secureGet',
            'secureSet',
            'secureRemove',
            'takeLaunchUrls',
            'takeNotificationOpen',
            'pushStart',
            'pushStatus',
            'pushStop',
            'wechatLogin',
            'openExternal',
            'checkStoreUpdate',
            'exportFile',
            'exportPdfChunk',
            'exitApp',
            'getNetworkStatus',
            'setBackHandlerReady',
            'setKeepScreenOn',
            'syncSystemAppearance',
            'triggerHaptic',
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
          this.updateSafeArea();
          this.updateFold();
          this.dispatch('cuberoot:launch-url', true);
          this.emitNetwork();
        })
    }
    .width('100%')
    .height('100%')
  }
}
