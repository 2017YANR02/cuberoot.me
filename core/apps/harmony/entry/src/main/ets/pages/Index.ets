import { util } from '@kit.ArkTS';
import { picker } from '@kit.CoreFileKit';
import { abilityAccessCtrl, common, type Permissions } from '@kit.AbilityKit';
import BuildProfile from 'BuildProfile';
import { webview } from '@kit.ArkWeb';
import { connection } from '@kit.NetworkKit';
import { display, window as appWindow } from '@kit.ArkUI';

import { DeepLinkInbox } from '../bridge/DeepLinkInbox';
import { CodeInputRequest, HarmonyBridge } from '../bridge/HarmonyBridge';
import { DirectDownloads } from '../web/DirectDownloads';
import { RawfileResponder, readAppRawfileText } from '../web/RawfileResponder';

function isLiveProduct(productName: string): boolean {
  return BuildProfile.DEBUG && productName === 'live';
}

const LIVE = isLiveProduct(BuildProfile.PRODUCT_NAME);
const LOCAL_ORIGIN = LIVE ? 'http://127.0.0.1:1420' : 'https://localhost';
const LOCAL_PREFIX = LIVE ? LOCAL_ORIGIN + '/' : LOCAL_ORIGIN + '/app/';
const LOCAL_ENTRY = LOCAL_PREFIX + 'index.html';

const MAX_RENDER_RESTARTS = 3;
const RENDER_RESTART_WINDOW_MS = 30000;
const MAX_MULTI_SELECT = 9;

// Best-effort map from <input accept> to the system document picker's suffix filters.
function pickerFilters(accept: string[]): string[] {
  const filters: string[] = [];
  const add = (filter: string): void => {
    if (!filters.includes(filter)) filters.push(filter);
  };
  for (const raw of accept) {
    const type = raw.trim().toLowerCase();
    if (type === 'image/*') add('Images|.jpg,.jpeg,.png,.gif,.webp,.heic,.bmp');
    else if (type === 'video/*') add('Videos|.mp4,.mov,.m4v,.webm,.3gp');
    else if (type === 'audio/*') add('Audio|.mp3,.m4a,.wav,.aac,.flac');
    else if (type === 'application/pdf') add('.pdf');
    else if (type === 'application/json') add('.json');
    else if (type === 'text/plain') add('.txt');
    else if (type === 'text/csv') add('.csv');
    else if (/^\.[a-z0-9]{1,8}$/.test(type)) add(type);
  }
  return filters.length > 0 && filters.length <= 8 ? filters : [];
}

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
  private downloads: DirectDownloads | undefined = undefined;
  private rawfiles: RawfileResponder | undefined = undefined;
  private webReady: boolean = false;
  private fullscreenHandler: FullScreenExitHandler | undefined = undefined;
  @State fullscreen: boolean = false;
  private renderExits: number[] = [];
  @State shellColor: ResourceColor = $r('app.color.start_window_background');
  @State private codeInput: CodeInputRequest | undefined = undefined;
  @State mutedPreview: boolean = false;
  @State documentStartScripts: Array<ScriptItem> = [];
  @State scriptsReady: boolean = false;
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
  private async loadDocumentStartScripts(context: common.UIAbilityContext): Promise<void> {
    const scripts: Array<ScriptItem> = [];
    try {
      const raw = context.resourceManager.getRawFileContentSync('webgl-viewport.js');
      const script = util.TextDecoder.create('utf-8').decodeToString(raw);
      if (script) scripts.push({ script, scriptRules: [LOCAL_ORIGIN, 'https://cuberoot.me'] });
    } catch (_) {
      // Live builds can omit bundled scripts.
    }
    try {
      const script = await readAppRawfileText(context, 'embedded-layout.js');
      if (script.length > 0) scripts.push({ script, scriptRules: ['https://cuberoot.me'] });
    } catch (_) {
      // Missing in live builds that load the app from a dev server.
    }
    try {
      const preview = context.resourceManager.getRawFileContentSync('preview-audio.js');
      scripts.push({ script: util.TextDecoder.create('utf-8').decodeToString(preview),
        scriptRules: ['https://cuberoot.me'] });
    } catch (_) {
      // Live builds can omit bundled scripts.
    }
    this.documentStartScripts = scripts;
    this.scriptsReady = true;
  }

  private enableCookies(): void {
    try {
      webview.WebCookieManager.putAcceptCookieEnabled(true);
      webview.WebCookieManager.putAcceptThirdPartyCookieEnabled(true);
    } catch (_) {}
  }

  private setFullscreen(handler?: FullScreenExitHandler): void {
    this.fullscreenHandler = handler;
    const active = handler !== undefined;
    if (this.fullscreen === active) return;
    this.fullscreen = active;
    const main = this.mainWindow;
    if (!main) return;
    try { main.setWindowLayoutFullScreen(active).catch(() => undefined); } catch (_) {}
    try { main.setWindowSystemBarEnable(active ? [] : ['status', 'navigation']).catch(() => undefined); } catch (_) {}
  }

  private restartRenderer(): void {
    this.setFullscreen();
    this.mutedPreview = false;
    this.codeInput = undefined;
    this.downloads?.cancel();
    const now = Date.now();
    this.renderExits = this.renderExits.filter((time: number): boolean => now - time < RENDER_RESTART_WINDOW_MS);
    if (this.renderExits.length >= MAX_RENDER_RESTARTS) return;
    this.renderExits.push(now);
    this.webReady = false;
    try { this.controller.loadUrl(LOCAL_ENTRY); } catch (_) {}
  }

  aboutToAppear(): void {
    const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
    // Keep Web inside ArkUI's safe area on the first frame and throughout fold transitions.
    // A delayed avoidAreaChange can otherwise put fixed web controls under system icons.
    try {
      const main = context.windowStage.getMainWindowSync();
      this.mainWindow = main;
      main.setWindowLayoutFullScreen(false).catch(() => undefined);
      main.setWindowSystemBarProperties({
        statusBarColor: '#00000000',
        navigationBarColor: '#00000000',
      }).catch(() => undefined);
      main.on('windowSizeChange', this.updateFold);
      if (display.isFoldable()) {
        main.setPreferredOrientation(appWindow.Orientation.AUTO_ROTATION_RESTRICTED).catch(() => undefined);
      }
    } catch (_) {}
    // Some clamshell devices report isFoldable() as false even with an inner crease.
    try { display.on('change', this.updateFold); } catch (_) {}
    try { display.on('foldStatusChange', this.updateFold); } catch (_) {}
    try { display.on('foldDisplayModeChange', this.updateFold); } catch (_) {}
    this.downloads = new DirectDownloads(context, () => {
      this.getUIContext().getPromptAction().showToast({ message: $r('app.string.download_failed') });
    });
    this.rawfiles = new RawfileResponder(context);
    this.bridge.bind(context, () => this.hasInternet(), (name: string, detail: Object) => this.dispatch(name, detail),
      this.controller, (background: string) => { this.shellColor = background; },
      (active: boolean) => { this.mutedPreview = active; },
      (request: CodeInputRequest) => {
        if (request.bounds) this.codeInput = request;
        else if (request.id === this.codeInput?.id) this.codeInput = undefined;
      });
    void this.loadDocumentStartScripts(context);
    DeepLinkInbox.shared().setListener((url: string) => {
      if (url.startsWith('me.cuberoot.app://notification/')) this.dispatch('cuberoot:notification-open', true);
      else if (url === 'timer-file') this.dispatch('cuberoot:timer-file', true);
      else this.dispatch('cuberoot:launch-url', true);
    });
    this.startNetworkListener();
  }

  aboutToDisappear(): void {
    this.setFullscreen();
    this.mutedPreview = false;
    this.codeInput = undefined;
    this.downloads?.cancel();
    this.webReady = false;
    try { this.mainWindow?.off('windowSizeChange', this.updateFold); } catch (_) {}
    this.mainWindow = undefined;
    try { display.off('change', this.updateFold); } catch (_) {}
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
    const handler = this.fullscreenHandler;
    if (handler) {
      try { handler.exitFullScreen(); } catch (_) { this.setFullscreen(); }
      return true;
    }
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
    // Chromium reports the origin with a trailing slash on some engine versions.
    const origin = request.getOrigin().replace(/\/+$/, '');
    if (![LOCAL_ORIGIN, 'https://cuberoot.me'].includes(origin) || resources.length === 0 ||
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

  // Keep each edit local to the current sign-in field. Never broadcast or persist the code.
  private codeListener(id: number): (value: string) => void {
    return (value: string) => {
      if (this.codeInput?.id !== id || !/^[0-9]{0,6}$/.test(value)) return;
      const script = `document.querySelector('input[data-cr-otp="${id}"]')?.dispatchEvent(` +
        `new CustomEvent('cuberoot:otp-input',{detail:'${value}'}))`;
      this.controller.runJavaScript(script).catch(() => undefined);
    };
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      if (this.scriptsReady) {
        Web({ src: LOCAL_ENTRY, controller: this.controller })
          .id('cubeRootWeb')
          .onAreaChange(this.updateFold)
          .onControllerAttached(() => {
            this.enableCookies();
            this.downloads?.attach(this.controller);
          })
          .width('100%')
          .height('100%')
          .backgroundColor(this.shellColor)
          .darkMode(WebDarkMode.Auto)
          // ArkWeb applies the session type at playback start. Leave normal audio at system defaults.
          .mediaOptions(this.mutedPreview ? { audioSessionType: AudioSessionType.AMBIENT } : { audioExclusive: true })
          .javaScriptAccess(true)
          .javaScriptOnDocumentStart(this.documentStartScripts)
          .multiWindowAccess(true)
          .onWindowNew((event: OnWindowNewEvent) => {
            // target=_blank and window.open leave the app; never host a second web view.
            const target = event.targetUrl;
            if (event.isUserTrigger && !event.isAlert && target && !target.startsWith(LOCAL_PREFIX)) {
              void this.bridge.openExternal(target);
            }
            event.handler.setWebController(null);
          })
          .onFullScreenEnter((event: FullScreenEnterEvent) => this.setFullscreen(event.handler))
          .onFullScreenExit(() => this.setFullscreen())
          .onRenderExited(() => this.restartRenderer())
          .onPermissionRequest((event) => { if (event) void this.requestMedia(event.request); })
          .domStorageAccess(true)
          .onShowFileSelector((event: OnShowFileSelectorEvent) => {
            const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
            const options = new picker.DocumentSelectOptions();
            const multiple = event.fileSelector.getMode() === FileSelectorMode.FileOpenMultipleMode;
            options.maxSelectNumber = multiple ? MAX_MULTI_SELECT : 1;
            const filters = pickerFilters(event.fileSelector.getAcceptType());
            if (filters.length > 0) options.fileSuffixFilters = filters;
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
              'readTimerFileChunk',
              'pushStart',
              'pushStatus',
              'pushStop',
              'wechatLogin',
              'openExternal',
              'checkStoreUpdate',
              'writeClipboardText',
              'exportFile',
              'exitApp',
              'printDocument',
              'exportPdfChunk',
              'getNetworkStatus',
              'setBackHandlerReady',
              'setMutedPreview',
              'setKeepScreenOn',
              'syncCodeInput',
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
          .onPageBegin(() => { this.codeInput = undefined; })
          .onPageEnd(() => {
            this.webReady = true;
            this.updateFold();
            this.dispatch('cuberoot:launch-url', true);
            // A tap can arrive after the host's initial inbox read but before webReady.
            this.dispatch('cuberoot:notification-open', true);
            this.dispatch('cuberoot:timer-file', true);
            this.emitNetwork();
          })
      }
      if (this.codeInput?.bounds) {
        TextInput()
          .id('cubeRootCode')
          .type(InputType.ONE_TIME_CODE)
          .maxLength(6)
          .inputFilter('[0-9]')
          .enableAutoFill(true)
          .accessibilityText(this.codeInput.bounds.label)
          .backgroundColor(Color.Transparent)
          .fontColor(Color.Transparent)
          .caretColor(Color.Transparent)
          .width(this.getUIContext().px2vp(this.codeInput.bounds.width))
          .height(this.getUIContext().px2vp(this.codeInput.bounds.height))
          .offset({
            x: this.getUIContext().px2vp(this.codeInput.bounds.x),
            y: this.getUIContext().px2vp(this.codeInput.bounds.y)
          })
          .onAppear(() => { this.getUIContext().getFocusController().requestFocus('cubeRootCode'); })
          .onChange(this.codeListener(this.codeInput.id))
      }
    }
    .width('100%')
    .height('100%')
    .backgroundColor(this.shellColor)
    // Leave a small gap above scrolling images and fixed toolbars.
    .padding({ top: this.fullscreen ? 0 : 6 })
  }
}
