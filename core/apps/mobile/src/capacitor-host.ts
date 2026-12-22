import { focusManualScrambleInput, initializeTimerMenuAnchors, nativeDifficulty, presentTimerMenu } from './native-timer-menu';
import { nativeVideoReview } from './native-video-review';
import { installBackGestureMotion } from './back-gesture-motion';
import { primaryNavigation } from './primary-navigation';
import { timerManualEntry } from './timer-manual-entry';
import { addDockedKeyboardListener } from './viewport-layout';
import { addNotificationOpenListener } from './native/notification-open';
import { syncMobileSystemAppearance } from './native/system-appearance';
import { createMobileNativeAuth } from './native/native-auth';
import { playUiHaptic } from './native/timer-effects';
import { watchTimerPort } from './watch-timer';
import { uuRemote } from './uu-remote';
import { exportNativeFile, exportNativePdf } from './native-export';
import { openNativeExternal } from './native-external';
import { createStackmatMicSource } from '@cuberoot/timer-ui/external';
import { NativeBleTransport } from './bluetooth/native-ble-transport';
import { checkIosStoreUpdate, handleAppleMembership } from './apple-membership';
import { handleGoogleMembership } from './google-membership';
import { checkGooglePlayUpdate, usesAppGalleryUpdates, usesDirectPayments, usesGooglePayments } from './distribution';
import { handleWebMembership } from './web-membership';
import { App as NativeApp } from '@capacitor/app';
import { Clipboard } from '@capacitor/clipboard';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Network } from '@capacitor/network';
import type { InstalledAppHost } from '@cuberoot/app-ui';

import packageInfo from '../package.json';
import { useMobileAuth } from './hooks/use-mobile-auth';
import { useNativeTimerEffects } from './hooks/use-native-timer-effects';
import { useSmartCube } from './hooks/use-smart-cube';
import { printTimerDocument } from './native-print';
import {
  mobileNetBattleClient,
  mobileNetBattleSessionStore,
} from './net-battle/mobile-net-battle';

const platform = Capacitor.getPlatform();
const isIos = platform === 'ios';
if (isIos) document.documentElement.setAttribute('data-ios-controls', '');
const backPreview = Capacitor.isPluginAvailable('BackPreview')
  ? registerPlugin<{ update(state: Parameters<NonNullable<InstalledAppHost['setBackPreview']>>[0] & { left?: number; right?: number; bottom?: number }): Promise<void> }>('BackPreview')
  : undefined;
const hasTimerMenu = isIos && Capacitor.isPluginAvailable('TimerMenu');
if (hasTimerMenu) void initializeTimerMenuAnchors();
const localWebsiteOrigin = import.meta.env.DEV && location.origin === 'http://127.0.0.1:1420'
  ? 'http://127.0.0.1:3000' : undefined;

const androidUpdateInfo: NonNullable<InstalledAppHost['getAndroidUpdateInfo']> = async () => {
  const info = await NativeApp.getInfo();
  const versionCode = Number(info.build);
  if (info.id !== 'me.cuberoot.app' || !Number.isSafeInteger(versionCode) || versionCode < 1) {
    throw new Error('Official Android build information unavailable');
  }
  return { versionName: info.version, versionCode, channel: usesDirectPayments() ? 'direct' : 'play' };
};

export const capacitorHost: InstalledAppHost = {
  nativePlatform: isIos ? 'ios' : platform === 'android' ? 'android' : undefined,
  nativeAuth: createMobileNativeAuth(),
  get deferToolsUntilOpened() { return platform === 'android' && usesAppGalleryUpdates(); },
  toolsPreloadDelayMs: platform === 'android' ? 650 : undefined,
  syncSystemAppearance: syncMobileSystemAppearance,
  triggerHaptic: playUiHaptic,
  nativeDifficulty: isIos && Capacitor.isPluginAvailable('TimerDifficulty') ? nativeDifficulty : undefined,
  focusManualScrambleInput: hasTimerMenu ? focusManualScrambleInput : undefined,
  nativeTimerEventMenu: hasTimerMenu ? presentTimerMenu : undefined,
  videoReviewProcessing: isIos || platform === 'android' ? nativeVideoReview : undefined,
  accountPreviewOrigin: localWebsiteOrigin,
  videoReviewOrigin: import.meta.env.DEV && location.hostname === '127.0.0.1' ? 'http://127.0.0.1:3000' : undefined,
  uuRemote,
  addNotificationOpenListener,
  watchTimer: isIos ? watchTimerPort : undefined,
  floatingNavigation: platform === 'android' ? 'draggable' : Capacitor.isNativePlatform(),
  primaryNavigation: isIos ? primaryNavigation : undefined,
  addDockedKeyboardListener: isIos ? addDockedKeyboardListener : undefined,
  manualEntrySheet: isIos && Capacitor.isPluginAvailable('TimerManualEntry') ? timerManualEntry : undefined,
  createBleTransport: () => new NativeBleTransport(),
  multipleSmartCubes: isIos || platform === 'android',
  createStackmatSource: createStackmatMicSource,
  appleMembership: isIos ? handleAppleMembership : undefined,
  get googleMembership() { return usesGooglePayments() ? handleGoogleMembership : undefined; },
  get webMembership() { return usesDirectPayments() ? handleWebMembership : undefined; },
  setBackPreview: backPreview ? state => {
    if (isIos) { void backPreview.update(state).catch(() => undefined); return; }
    // The Android navigation bar is drawn inside the WebView. Keep that strip live.
    const nav = document.querySelector<HTMLElement>('.app-shell > .primary-nav');
    const rect = nav?.getBoundingClientRect();
    const clip: { left?: number; right?: number; bottom?: number } = {};
    if (rect?.width && rect.height) {
      if (rect.height <= rect.width) clip.bottom = rect.top / innerHeight;
      else if (rect.left > innerWidth / 2) clip.right = rect.left / innerWidth;
      else clip.left = rect.right / innerWidth;
    }
    void backPreview.update({ ...state, parent: state.systemParent, ...clip }).catch(() => undefined);
  } : undefined,
  async addBackButtonListener(listener, gestureSurface) {
    if (backPreview && !isIos) return NativeApp.addListener('backButton', () => listener());
    if (backPreview) {
      const back = () => listener('edge');
      window.addEventListener('cuberoot:edge-back', back);
      return { remove: async () => window.removeEventListener('cuberoot:edge-back', back) };
    }
    const motion = installBackGestureMotion(gestureSurface);
    const back = () => motion.commit(() => listener(isIos ? 'edge' : undefined));
    if (isIos) {
      window.addEventListener('cuberoot:edge-back', back);
      return { remove: async () => {
        motion.remove();
        window.removeEventListener('cuberoot:edge-back', back);
      } };
    }
    try {
      const subscription = await NativeApp.addListener('backButton', back);
      return { remove: async () => {
        motion.remove();
        await subscription.remove();
      } };
    } catch (error) {
      motion.remove();
      throw error;
    }
  },
  addNetworkListener: (listener) => Network.addListener(
    'networkStatusChange',
    ({ connected }) => listener(connected),
  ),
  exitApp: () => NativeApp.exitApp(),
  async getNetworkStatus() {
    return (await Network.getStatus()).connected;
  },
  isInstalled: () => Capacitor.isNativePlatform(),
  netBattle: {
    client: mobileNetBattleClient,
    sessions: mobileNetBattleSessionStore,
  },
  openExternal: openNativeExternal,
  print: printTimerDocument,
  exportFile: exportNativeFile,
  exportPdf: platform === 'android' ? exportNativePdf : undefined,
  writeClipboardText: (text) => Clipboard.write({ string: text }),
  useAuth: useMobileAuth,
  useSmartCube,
  useTimerEffects: useNativeTimerEffects,
  version: packageInfo.version,
  icpFilingNumber: isIos ? '沪ICP备2025130431号-2A' : undefined,
  generativeAiDisabled: isIos,
  toolsPetChat: isIos && (window as Window & { cubeRootSimulatorChat?: boolean }).cubeRootSimulatorChat === true,
  get checkStoreUpdate() {
    return isIos ? checkIosStoreUpdate : platform === 'android' && !usesAppGalleryUpdates() ? checkGooglePlayUpdate : undefined;
  },
  get getAndroidUpdateInfo() {
    return platform === 'android' && !usesAppGalleryUpdates() ? androidUpdateInfo : undefined;
  },
};
