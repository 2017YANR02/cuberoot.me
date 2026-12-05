import { initializeTimerMenuAnchors, nativeDifficulty, presentTimerMenu } from './native-timer-menu';
import { nativeVideoReview } from './native-video-review';
import { primaryNavigation } from './primary-navigation';
import { timerManualEntry } from './timer-manual-entry';
import { addDockedKeyboardListener } from './viewport-layout';
import { addNotificationOpenListener } from './native/notification-open';
import { watchTimerPort } from './watch-timer';
import { uuRemote } from './uu-remote';
import { exportNativeFile } from './native-export';
import { openNativeExternal } from './native-external';
import { createStackmatMicSource } from '@cuberoot/timer-ui/external';
import { NativeBleTransport } from './bluetooth/native-ble-transport';
import { checkIosStoreUpdate, handleAppleMembership } from './apple-membership';
import { handleGoogleMembership } from './google-membership';
import { checkGooglePlayUpdate, usesDirectPayments, usesGooglePayments } from './distribution';
import { handleWebMembership } from './web-membership';
import { App as NativeApp } from '@capacitor/app';
import { Clipboard } from '@capacitor/clipboard';
import { Capacitor } from '@capacitor/core';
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
const hasTimerMenu = isIos && Capacitor.isPluginAvailable('TimerMenu');
if (hasTimerMenu) void initializeTimerMenuAnchors();


export const capacitorHost: InstalledAppHost = {
  nativeDifficulty: isIos && Capacitor.isPluginAvailable('TimerDifficulty') ? nativeDifficulty : undefined,
  nativeTimerEventMenu: hasTimerMenu ? presentTimerMenu : undefined,
  videoReviewProcessing: isIos || platform === 'android' ? nativeVideoReview : undefined,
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
  async addBackButtonListener(listener) {
    if (!isIos) return NativeApp.addListener('backButton', () => listener());
    const back = () => listener('edge');
    window.addEventListener('cuberoot:edge-back', back);
    return { remove: async () => window.removeEventListener('cuberoot:edge-back', back) };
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
  writeClipboardText: (text) => Clipboard.write({ string: text }),
  useAuth: useMobileAuth,
  useSmartCube,
  useTimerEffects: useNativeTimerEffects,
  version: packageInfo.version,
  icpFilingNumber: isIos ? '沪ICP备2025130431号-2A' : undefined,
  generativeAiDisabled: isIos,
  checkStoreUpdate: isIos ? checkIosStoreUpdate : platform === 'android' ? checkGooglePlayUpdate : undefined,
  getAndroidUpdateInfo: platform === 'android' ? async () => {
    const info = await NativeApp.getInfo();
    const versionCode = Number(info.build);
    if (info.id !== 'me.cuberoot.app' || !Number.isSafeInteger(versionCode) || versionCode < 1) {
      throw new Error('Official Android build information unavailable');
    }
    return { versionName: info.version, versionCode, channel: usesDirectPayments() ? 'direct' : 'play' };
  } : undefined,
};
