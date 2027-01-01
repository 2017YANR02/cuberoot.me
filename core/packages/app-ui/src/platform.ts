import type { GanCubeStatus } from './smart-cube/gan-cube';
import type { MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import type { WebMembershipRequest, WebMembershipResult } from '@cuberoot/shared/mobile-embed';
import type { LegacyCubeStatus } from './smart-cube/legacy-cube';
import type { BleTransport } from './smart-cube/transport';
import type { StackmatMicSource } from '@cuberoot/shared/timer/external/stackmat-state';
import type { AppleMembershipRequest, AppleMembershipResult } from '@cuberoot/shared/apple-membership';
import type { GoogleMembershipRequest, GoogleMembershipResult } from '@cuberoot/shared/google-membership';
import type {
  MobileAuthProvider,
  WebSession,
  WebSessionTicketEnvelope,
} from '@cuberoot/shared/auth/web-session';
import type {
  NetBattleClient,
  NetBattleSession,
  TimerDeviceAvailableDevice,
  TimerDeviceConnectionEvent,
  TimerDeviceConnectionPhase,
  TimerPhase,
} from '@cuberoot/shared/timer';

import type { SupportedLanguage } from './copy';
import type { GyroQuaternion, GyroVelocity } from '@cuberoot/shared/smart-cube/gan-crypto';
import type { GanV4CubeStatus } from './smart-cube/gan-v4-cube';
import type { Moyu32CubeStatus } from './smart-cube/moyu32-cube';
import type { QiyiCubeStatus } from './smart-cube/qiyi-cube';

export interface AvailableAppUpdate {
  versionName: string;
  url: string;
  versionCode?: number;
}

export interface BrowserBleBridgeStatus {
  running: boolean;
  httpPort: number | null;
  tlsPort: number | null;
  safariTrusted: boolean;
}

export interface BrowserBleBridgeHost {
  getStatus(): Promise<BrowserBleBridgeStatus>;
  trustSafariCert(): Promise<boolean>;
  revokeSafariCert(): Promise<boolean>;
}

export interface InstalledAppAuth {
  busy: boolean;
  error: boolean;
  accountReadError: boolean;
  appScheme?(): Promise<string>;
  listenForLinkReturn?(listener: (receipt: string) => void): () => void;
  issueWebSessionTicket(): Promise<WebSessionTicketEnvelope>;
  installCredentialSession(session: WebSession, isCurrent: () => boolean): Promise<boolean>;
  loading: boolean;
  login(provider?: MobileAuthProvider | null): Promise<void>;
  logout(): Promise<void>;
  retryAccountRead(): Promise<void>;
  refreshAccountSession(): Promise<void>;
  session: WebSession | null;
}

export interface InstalledSmartCubeMoveMetadata {
  futureHistory?: boolean;
  delayed?: boolean;
  estimatedTime?: boolean;
}

export interface InstalledAppSmartCubeOptions {
  language: SupportedLanguage;
  onConnectionEvent?(event: TimerDeviceConnectionEvent): void;
  onMove(
    move: string,
    timestamp: number,
    facelets: string,
    metadata?: InstalledSmartCubeMoveMetadata,
    clock?: MoveClockSample,
  ): void;
  onSolved?(timestamp: number, clock?: MoveClockSample): void;
  onGyro?(quaternion: GyroQuaternion, timestamp: number, velocity?: GyroVelocity): void;
}

/** @deprecated Use TimerDeviceAvailableDevice from @cuberoot/shared/timer. */
export type InstalledAppSmartCubeDevice = TimerDeviceAvailableDevice;

export interface InstalledAppSmartCube {
  error?: string | null;
  macPrompt?: { deviceName: string; onSubmit(mac: string): void; onCancel(): void } | null;
  availableDevices?: readonly TimerDeviceAvailableDevice[];
  connect(deviceId?: string): Promise<string>;
  deviceName: string;
  model?: string | null;
  disconnect(): Promise<void>;
  facelets: string;
  lastMove: string;
  phase: TimerDeviceConnectionPhase;
  /** Optional for older host/test adapters; the shared smart-cube adapter supplies these. */
  quaternion?: GyroQuaternion | null;
  status?: GanCubeStatus | GanV4CubeStatus | Moyu32CubeStatus | QiyiCubeStatus | LegacyCubeStatus | null;
  solved?: boolean;
  scanning?: boolean;
  scanDevices?(): Promise<void>;
  stopScan?(): Promise<void>;
  resetState?(): void;
  resetDeviceState?(): Promise<void>;
  requestState?(): Promise<void>;
}

export interface InstalledAppListener {
  remove(): Promise<void>;
}

export interface InstalledAppNetBattleSessionStore {
  clear(): Promise<void>;
  load(): Promise<NetBattleSession | null>;
  save(session: NetBattleSession): Promise<void>;
}

/** Host-only transport and protected capability persistence for online rooms. */
export interface InstalledAppNetBattle {
  client: NetBattleClient;
  sessions: InstalledAppNetBattleSessionStore;
}

type PrimaryNavigationId = 'timer' | 'tools' | 'chat' | 'account' | 'competition';
type PrimaryNavigationFrame = { x: number; y: number; width: number; height: number };

interface PrimaryNavigationState {
  accountAvatar?: string;
  presentation?: 'inactive' | 'covered';
  frame: PrimaryNavigationFrame;
  search?: { frame: PrimaryNavigationFrame; label: string; expanded: boolean };
  items: { id: PrimaryNavigationId; label: string; disabled: boolean }[];
  selected: PrimaryNavigationId;
  vertical: boolean;
  constrainedPane?: boolean;
  dark: boolean;
}

export interface SystemAppearanceState {
  dark: boolean;
  background: string;
  popover: string;
  foreground: string;
  muted: string;
  mutedForeground: string;
  primary: string;
  primaryForeground: string;
  accent: string;
  border: string;
}

export type InstalledNativePlatform = 'ios' | 'macos' | 'android' | 'windows' | 'harmony';

export interface InstalledNativeAuth {
  /** Bounds are relative to the visible WebView in physical pixels. Omit them to detach. */
  syncCodeInput?(options: { id: number; bounds?: {
    x: number; y: number; width: number; height: number; channel: 'phone' | 'email'; label: string;
  } }): Promise<void>;
  socialPlatform?: 'ios' | 'android' | 'huawei' | 'harmony';
  signInWithSocial?(options: { provider: 'wechat' | 'douyin'; appId: string; state: string }):
    Promise<{ code: string; state: string } | { cancelled: true }>;
  signInWithApple?(nonce: string): Promise<{ identityToken: string; authorizationCode: string } | { cancelled: true }>;
  signInWithGoogle?(options: { serverClientId: string; nonce: string }): Promise<{ idToken: string } | { cancelled: true }>;
}

export interface InstalledAppHost {
  nativePlatform?: InstalledNativePlatform;
  nativeAuth?: InstalledNativeAuth;
  deferToolsUntilOpened?: boolean;
  toolsPreloadDelayMs?: number;
  syncSystemAppearance?(state: SystemAppearanceState): void;
  triggerHaptic?(kind: 'selection' | 'impact' | 'warning'): void;
  nativeCompetitionPicker?: import('@cuberoot/timer-ui').TimerWcaSourceConfigProps['nativePicker'];
  nativeDifficulty?: import('@cuberoot/timer-ui').DifficultyHost;
  focusManualScrambleInput?(): Promise<void>;
  nativeTimerEventMenu?: import('@cuberoot/timer-ui').NativeTimerMenu;
  /** Local website used by the simulator live-reload host. */
  videoReviewProcessing?: import('@cuberoot/timer-ui/video/review').NativeReviewProcessing;
  videoReviewOrigin?: string;
  /** Loopback website origin supplied by the Mobile live preview host. */
  accountPreviewOrigin?: string;
  addNotificationOpenListener?(listener: (value: import('@cuberoot/shared/notification-push').NotificationOpen) => void): Promise<InstalledAppListener>;
  uuRemote?: import('./uu-remote').UURemoteClient;
  watchTimer?: import('./watch-timer').WatchTimerPort;
  listenDesktopNavigation?(language: SupportedLanguage, listener: (command: 'timer' | 'tools' | 'chat' | 'account' | 'competition' | 'back' | 'refresh' | 'search') => void): Promise<InstalledAppListener>;
  addDockedKeyboardListener?(listener: (top: number | null) => void): Promise<InstalledAppListener>;
  manualEntrySheet?: import('./NativeTimerManualEntry').ManualEntrySheetHost;
  floatingNavigation?: boolean | 'labeled' | 'draggable';
  primaryNavigation?: {
    render(state: PrimaryNavigationState | null): Promise<boolean>;
    findOnPage?(query: string): Promise<void>;
    addSearchInputListener?(listener: (query: string | null) => void): Promise<InstalledAppListener>;
    addSelectListener(listener: (id: PrimaryNavigationId | 'search') => void): Promise<InstalledAppListener>;
  };
  createBleTransport?(): BleTransport;
  /** Optional macOS direct desktop bridge for Safari HTTPS/WSS Bluetooth support. */
  browserBleBridge?: BrowserBleBridgeHost;
  multipleSmartCubes?: boolean;
  createStackmatSource?(): StackmatMicSource;
  appleMembership?(request: AppleMembershipRequest, session: WebSession): Promise<Omit<AppleMembershipResult, 'type' | 'requestId'>>;
  googleMembership?(request: GoogleMembershipRequest, session: WebSession): Promise<Omit<GoogleMembershipResult, 'type' | 'requestId'>>;
  webMembership?(request: WebMembershipRequest, session: WebSession): Promise<Omit<WebMembershipResult, 'type' | 'requestId'>>;
  setBackPreview?(state: { page: string; parent: string | null; systemParent: string | null; scope: string; cacheable: boolean }): void;
  addBackButtonListener?(listener: (source?: 'edge') => void, gestureSurface: () => HTMLElement | null): Promise<InstalledAppListener>;
  addNetworkListener(listener: (connected: boolean) => void): Promise<InstalledAppListener>;
  exitApp?(): Promise<void>;
  getNetworkStatus(): Promise<boolean>;
  isInstalled(): boolean;
  netBattle?: InstalledAppNetBattle;
  openExternal(url: string): Promise<void>;
  print(title: string): Promise<void>;
  exportBlob?(blob: Blob, filename: string): Promise<void>;
  exportFile?(text: string, filename: string, mime: string): Promise<void>;
  writeClipboardText(text: string): Promise<void>;
  useAuth(language: SupportedLanguage): InstalledAppAuth;
  useSmartCube(options: InstalledAppSmartCubeOptions): InstalledAppSmartCube;
  useTimerEffects(phase: TimerPhase): void;
  version: string;
  icpFilingNumber?: string;
  generativeAiDisabled?: boolean;
  toolsPetChat?: boolean;
  /** Native version/channel; absent on hosts without an Android update channel. */
  getAndroidUpdateInfo?(): Promise<{ versionName: string; versionCode: number; channel: 'direct' | 'play' }>;
  /** Only the Windows host exposes Windows downloads; version comes from the running binary. */
  getWindowsUpdateInfo?(): Promise<{ versionName: string }>;
  /** An update available to this installation in its own store and region. */
  checkStoreUpdate?(): Promise<AvailableAppUpdate | null>;
}
