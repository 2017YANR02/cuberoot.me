import { isRecoveredMove } from './smart-cube/recovered-move';
import MoreToggle from '@cuberoot/timer-ui/MoreToggle';
import { StartupUpdateNotice } from './StartupUpdateNotice';
import { BrowserBleBridgeSettings } from './BrowserBleBridgeSettings';
import { isTimerCustomCube, hasTrainingSolution, timerSupportsStageSolver } from '@cuberoot/shared/timer';
import { isBluetoothSelectionCancelled } from '@cuberoot/shared/user-error';
import { AppearanceBackground } from './AppearanceBackground';
import { applyAppearancePreferences } from './appearance-apply';
import { persistAppearancePreferences, readAppearancePreferences } from './appearance-storage';
import { runViewTransition } from './view-transition';
import { forwardWaterGesture, waterGesture, waterGestureEvent } from './scenes/water-gesture';
import { resolveAppearanceScheme, type AppearancePreferences } from '@cuberoot/shared/appearance';
import { competitionPushLink, cubingAnnouncementLink } from '@cuberoot/shared/notification-push';
import { NotificationOpenQueue, resolveInboxHomework } from './notification-navigation';
import { ivyScrambleToRlub } from '@cuberoot/puzzle-solvers/ivy';
import { saveTimerSessionScramble, timerSessionScramble, type TimerSessionScramble } from '@cuberoot/shared/timer';
import { TimerResultsSessionBar } from '@cuberoot/timer-ui';
import { AutoRecapDismissGesture } from '@cuberoot/shared/timer/reconstruct/recap';
import { buildSmartCubeReconSubmitPath } from '@cuberoot/timer-ui/reconstruct/review-snapshot';
import { useTimerLiveShare, useTimerSessionHistory, TimerLiveShareSettings, TimerLiveShareStatus } from '@cuberoot/timer-ui/live-share';
import { captureTimerLiveAttempt, timerLiveCompletedAttempt, timerLiveSolveDetail, type TimerLiveCompletion } from '@cuberoot/shared/timer/live-share';
import { applyOrientation } from '@cuberoot/shared/smart-cube/orientation';
import { TimerTrainingSolution, timerTrainingSummaries, useTimerPracticeChoices } from '@cuberoot/timer-ui';
import { createPortal } from 'react-dom';
import { useTimerWcaCompetitionFilters, TimerPracticeContentPicker, TimerPracticeMethodPicker, TimerResultsBody, TimerResultsTabs, TimerSoloLayoutEditor } from '@cuberoot/timer-ui';
import { type QuickCrossChange, practiceDestination, trainingEventForTarget, type PracticeDestination, timerBattleTrainingQuery, timerPracticeContents, selectedTimerPracticeContent, type TimerPracticeContent } from '@cuberoot/shared/timer';
import { TimerBattleRoundReplays } from '@cuberoot/timer-ui/battle-round-replays';
import { SiteCorners } from "@2017yanr02/continuous-corners/react";
import { shareOrDownloadBackup } from './file-export';
import { TimerSoloControls, TimerSoloPage, timerSoloModalState, useTimerSoloCompactLayout } from '@cuberoot/timer-ui/TimerSoloPage';
import { encodeGyroTrack, GyroRecorder } from '@cuberoot/shared/smart-cube/gyro-track';
import { capturedCubeSampler } from '@cuberoot/timer-ui/video/captured-cube-replay';
import { identity as reviewIdentity, videoRenderRotation, multiply as composeReviewRotation } from '@cuberoot/timer-ui/video/cube-replay-motion';
import { ReviewCubeCapture } from '@cuberoot/timer-ui/video/review-cube';
import { InstalledWcaScrambleSource } from './InstalledWcaScrambleSource';
import { InstalledBleHost, installedBleRequestPort } from './installed-ble-host';
import { pickInstalledBleDevice, type InstalledBlePicker } from './installed-ble-picker';
import { createRandomScrambleClient } from '@cuberoot/timer-ui/random-scramble';
import { createTimerBackupClient } from '@cuberoot/shared/timer/backup-client';
import { TimerRankBadge } from '@cuberoot/timer-ui/rank-badge';
import { timerRankHost, getWcaPerson } from './data/timer-rank';
import { resetTimerSyncSeed, timerSeedTicket, mergeTimerSeedProgress } from '@cuberoot/shared/timer/sync-seed';
import type { TimerSeedRequest } from '@cuberoot/shared/timer/seeded/generate';
import { nextSeededScramble } from './data/sync-seed';
import { useTimerSync, mergeTimerEntries, TimerTrainerSubsetModal, TimerSyncSeedSettings, TimerRankSettings, TimerBackupSettings, TimerImportSettings, timerUndoCopy, TimerReanalyzeSettings, TimerReplayImportModal } from '@cuberoot/timer-ui';
import { readTimerReplay, createTimerReplayShare } from '@cuberoot/shared/timer/replay-client';
import { timerStatsPanelLabels } from '@cuberoot/timer-ui';
import type { TimerHistoryWorkspaceHandle } from '@cuberoot/timer-ui/history-workspace';
import { createInstalledBattleScrambleProvider } from './data/local-battle-scramble';
import { buildLocalBattleCsv } from '@cuberoot/shared/timer';
import { TimerBattleSourceSettings } from '@cuberoot/timer-ui';
import { indexNetRecordedReplays, NetRecordingOutbox, uploadNetRecordedAttempt } from '@cuberoot/shared/timer';
import { createNetOutboxStorage, TimerNetOutboxNotice } from '@cuberoot/timer-ui';
import { BluetoothTimerModal, StackmatModal } from '@cuberoot/timer-ui/external';
import { installedLivePresentation } from './installed-live-presentation';
import { useExternalDevices } from './hooks/use-external-devices';
import { installedContentUnavailable, isInstalledCommunityHref } from '@cuberoot/shared/installed-content';
import { useInstalledCommunityAvailability } from './hooks/use-installed-community-availability';
import { decodeAppleMembershipRequest } from '@cuberoot/shared/apple-membership';
import { decodeGoogleMembershipRequest } from '@cuberoot/shared/google-membership';
import { TimerPreScrambleSettings, TimerColorNeutralSetting, createTimerSound, useTimerSoundFeedback } from '@cuberoot/timer-ui';
import { normalizeTimerSoundSettings, resetTimerStoreSettings } from '@cuberoot/shared/timer';
import { TimerResetSettings } from '@cuberoot/timer-ui';
import { TimerExportSettings, type TimerExportFormat } from '@cuberoot/timer-ui';
import { exportTimerCstimerJson, exportTimerSolvesCsv, exportSpeedstacks } from '@cuberoot/shared/timer';
import { TimerSoundSettings, TimerMetronomeSettings } from '@cuberoot/timer-ui';
import { createMetronome } from '@cuberoot/timer-ui/metronome';
import { timerMetronomeActive } from '@cuberoot/shared/timer/metronome-settings';
import { applyOrientationPrefix, preScrambleFor, timerSmartCubeTrainingOrientation, timerSmartCubeAttemptScramble } from '@cuberoot/shared/timer';
import { timerHidesRunningUi } from '@cuberoot/shared/timer';
import { startWatchTimerSync } from './watch-timer-sync';
import type { TimerRecoveryAction } from '@cuberoot/timer-ui/timer-storage';
import type { TimerSettingsUpdate } from './data/timer-repository';
import { TimerKeymapSettings, useTimerRound, TimerGoalSettings, TimerRoundSettings, TimerGoalProgress, TimerRoundPanel, useTimerTargetFeedback } from '@cuberoot/timer-ui';
import { normalizeTimerTrainingSettings, timerSupportsTrainingTiming } from '@cuberoot/shared/timer';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { LiveSmartCubeAnchor, type LiveSmartCubeAnchorSnapshot } from '@cuberoot/shared/smart-cube/anchor';
import {
  createTimerDeviceRegistry,
  TIMER_DEVICE_REGISTRATIONS,
} from '@cuberoot/shared/timer/device-contract';
import { SmartCubeAttemptProducer } from '@cuberoot/shared/timer/smart-cube-attempt';
import { useLiveSmartCubeAttempt, TimerAttemptMoveMetrics, TimerLiveSolutionPanel, TimerTrainingTimingStatus } from '@cuberoot/timer-ui';
import { sensorBasisForBrand, mirrorForBrand, type Quat } from '@cuberoot/shared/smart-cube/orientation';
import LiveCubeState, { trainingCubeMask } from '@cuberoot/timer-ui/LiveCubeState';
import { importedFeedback, localReplay } from './replay-feedback';
import { encodeReplayUrl } from '@cuberoot/shared/timer/replay-encode';
import { shouldAutoRecap } from '@cuberoot/shared/timer/reconstruct/recap';
import { Spinner } from '@cuberoot/timer-ui/Spinner';
import { isWcaIdFormat, ownerKey } from '@cuberoot/shared/account';
import type { SmartCubeGuidanceState } from '@cuberoot/shared/smart-cube/scramble-guidance';
import { TrainingPreview } from './smart-cube/TrainingPreview';
import { useCubePool } from './smart-cube/use-cube-pool';
import { ConnectNextCube, MultiCubeTrainingController, TrainingCubeSelector, trainingCubeStatusLabel,
  type MultiCubeTrainingSnapshot, type TrainingCubeStatus } from '@cuberoot/timer-ui/training-cubes';
import type { InstalledAppSmartCubeOptions, InstalledSmartCubeMoveMetadata } from './platform';
import type { SmartCubeSoloTimerContext, SmartCubeSoloTimerControllerOptions } from '@cuberoot/shared/smart-cube/solo-timer';
import { SmartCubeSoloTimerController } from '@cuberoot/shared/smart-cube/solo-timer';
import {
  decodeMobileEmbedAuthClear,
  decodeMobileEmbedAccountManage,
  decodeMobileEmbedAppearance,
  decodeMobileEmbedAuthRequest,
  decodeMobileEmbedExternal,
  decodeMobileEmbedHaptic,
  decodeMobileEmbedNavigation,
  decodeMobileEmbedPullRefresh,
  decodeMobileEmbedSelectTab,
  decodeMobileEmbedOpenSettings,
  mobileEmbedAppearanceMessage,
  decodeMobileEmbedWebSessionResult,
  MOBILE_EMBED_APPLE_STORE_FRAME_NAMES,
  MOBILE_EMBED_FRAME_NAMES,
  MOBILE_EMBED_NO_GENERATIVE_AI_FRAME_NAMES,
  mobileEmbedAuthClearMessage,
  mobileEmbedAccountManageMessage,
  mobileEmbedAccountManageResultMessage,
  mobileEmbedBackMessage,
  mobileEmbedInitMessage,
  mobileEmbedScrollTopMessage,
  mobileEmbedWebSessionMessage,
  type MobileEmbedSurface,
  type MobileEmbedChrome,
} from '@cuberoot/shared/mobile-embed';
import { MOBILE_AUTH_PROVIDERS } from '@cuberoot/shared/auth/web-session';
import { PROVIDER_NAMES } from './auth/native-authorization';
import { authErrorText } from './auth/account-errors';
import { openInstalledAccountManagement } from './auth/account-management';
import { sessionAvatarUrl } from '@cuberoot/shared/account-avatar';
import { useSignOutConfirmation } from './auth/useSignOutConfirmation';
import { AccountBack, type AccountPage } from './auth/account-back';
import { decodeWebMembershipRequest } from '@cuberoot/shared/mobile-embed';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { formatScrambleForEvent } from '@cuberoot/shared/sq1-notation';
import {
  MAX_TIMER_BACKUP_BYTES,
  DEFAULT_TIMER_WCA_SOURCE_SETTINGS,
  DEFAULT_TIMER_TIMING_SETTINGS,
  DEFAULT_TIMER_BY_STEPS_SETTINGS,
  DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS,
  SCRAMBLE_222_TYPE_CATALOG,
  SCRAMBLE_222_TYPES,
  SCRAMBLE_222_UI_LABELS,
  TIMER_BY_STEPS_UI_LABELS,
  STEP_METRICS,
  TIMER_EVENT_PICKER_GROUPS,
  TIMER_MANUAL_SCRAMBLE_EMPTY_COPY,
  TIMER_SCRAMBLE_CLICK_TITLE_COPY,
  TIMER_SETTING_ACTION_CATEGORY,
  TIMER_SETTING_CATEGORY_CONTRACTS,
  WCA_SCRAMBLE_222_TYPES,
  CloudOptimalScrambleHttpError,
  activeTimerSolves,
  advanceTimerSourceRevision,
  awaitOptimal333,
  canUseRandomOptimal333,
  createTimerSourceRevision,
  fetchTimerWcaScrambleMarks,
  formatMs,
  formatTimerTimingDisplay,
  generateTimerDrillScramble,
  isCnEligible,
  generateTimerScramble,
  histBack,
  histForward,
  histPush,
  isBldEvent,
  normalizeTimerByStepsSettings,
  normalizeTimerRandomDifficultySettings,
  normalizeTimerWcaSourceSettings,
  parseManualScrambleQueue,
  peekOptimal333Result,
  prefetchOptimal333,
  postTimerWcaScrambleMark,
  releaseOptimal333,
  requestCloudOptimalScramble,
  resolveTimerWcaSourceCore,
  resolveKeymap,
  retryOptimal333,
  shouldUseRandomOptimal333,
  timerSessionSummary,
  takeManualScramble,
  timerEventIdFromSelector,
  timerEventPickerName,
  timerEventSupportsDrill,
  timerManualSourceIdentity,
  timerPrintScrambleSource,
  timerManualEntryCopy,
  timerHistoryMoveTargets,
  timerClearCurrentEventConfirmation,
  timerCanStartAttempt,
  timerEventUsesStopwatch,
  timerCanUseGestureWheel,
  timerCanSwitchScramble,
  timerShouldStopFromExternalPointer,
  timerGestureActionAt,
  timerGestureActionStates,
  timerKeyDownDecision,
  timerKeyUpDecision,
  stepPuzzleOf,
  stageLabel,
  timerByStepsIdentity,
  timerByStepsFilter,
  canTrainerDifficulty,
  trainerSig,
  trainerSpecOf,
  timerScrambleAllowsEmptySlot,
  timerScrambleClickEffect,
  timerScrambleStatus,
  timerWcaRoundShortLabel,
  timerWcaCompetitionScrambleSlotIdentity,
  timerWcaScrambleMarkKeyFromSlot,
  timerWcaScrambleMarkKeyIdentity,
  timerWcaScrambleProgressLabels,
  timerWcaScrambleEventId,
  timerWcaScrambleSourceLine,
  timerWcaScrambleEmptyReason,
  timerWcaDifficultyFilter,
  timerWcaSupportsOptimal,
  updateTimerWcaScrambleMarkIfExists,
  timerSettingFieldContract,
  variantLabel,
  TIMER_WCA_SCRAMBLE_SOURCE_COPY,
  DEFAULT_TIMER_SCRAMBLE_SOURCE,
  TIMER_WCA_MIN_DATE,
  timerSupportsRealWcaScrambles,
  timerSupportsStageSplits,
  timerSupportsSmartCubeAutoTiming,
  timerSmartCubeStartsAttemptOnTurn,
  TimerAttemptSplitRecorder,
  timerTracksTrainerCase,
  type EventId,
  type Penalty,
  type Solve,
  type SolveResult,
  type Scramble222Mode,
  type Scramble222Type,
  type ScrambleHistory,
  type TimerGestureActionId,
  type TimerDrillTarget,
  type TimerPhase,
  type TimerStoreData,
  type TimerStoreSettings,
  type TimerSettingCategoryId,
  type TimerAttemptSplitState,
  type TimerByStepsSettings,
  type TimerRandomDifficultyResult,
  type TimerRandomDifficultySettings,
  type TimerHostSharedScrambleProviderId,
  type TimerManualEntryValue,
  type TimerNon222StepPuzzle,
  type Optimal333Source,
  type TimerWcaDifficultyCoverage,
  type TimerWcaSourceSettings,
  type TimerWcaScrambleMarkKey,
  type TimerWcaScrambleMarksResponse,
} from '@cuberoot/shared/timer';
import { STACKMAT_PAD_HOLD_MS, normalizeStackmatDisplaySettings, usesStackmatPads } from '@cuberoot/shared/timer/stackmat-display';
import { TimerDisplayModeSetting, TimerReadout } from '@cuberoot/timer-ui/timer-readout';
import {
  DateRangeInput,
  Flag,
  GestureWheel,
  ManualScrambleQueueEditor,
  focusManualScrambleEditor,
  TimerDeviceCenter,
  TIMER_DEVICE_CENTER_LABELS,
  TimerSmartCubeDeviceModal,
  TimerInfoToast,
  TimerAttemptSplitSettings,
  TimerAttemptSplitStatus,
  TimerSolveDetailModal,
  TimerCubePreview,
  timerCubePreviewAspect,
  TimerDrillPicker,
  TimerManualInput,
  TimerManualEntryModal,
  TimerPillToggle,
  TimerPlayersSelect,
  TimerPuzzlePicker,
  TimerPrintController,
  CompactSelect,
  TimerScramble222Config,
  TimerScrambleStrip,
  TimerWcaScrambleProgress,
  TimerByStepsConfig,
  TimerScrambleSourceSelect,
  timerSessionSwitcherLabels,
  TimerStatRail,
  TimerBooleanSettingRow,
  TimerWorkspace,
  useTimerWideLayout,
  singlePane,
  useHostViewportLayout,
  TimerSoloAppearanceSections,
  TimerSoloResultSettings,
  TimerTimingSettingsSections,
  TimerWcaSourceConfig,
  TimerWcaDifficultyConfig,
  TimerQuickPractice,
  TimerRandomDifficultyConfig,
  TimerRandomDifficultyCaseBar,
  TIMER_OVERLAY_IDS,
  shouldIgnoreTimerTarget,
  timerKeyboardTargetContext,
  useGestureWheel,
  type TimerRollingStatsPickerLabels,
  type TimerOverlayId,
  type TimerOverlayOpenChangeDetails,
  type TimerPrintControllerHandle,
  type TimerPlayersValue,
  type TimerPuzzlePickerGroup,
  type TimerScramble222Labels,
  type TimerSessionSwitcherHost,
  type TimerByStepsLabels,
  type TimerWcaSourceDataAdapter,
  type TimerWcaSourceLabels,
  type TimerWcaDifficultyLabels,
  TimerSmartCubeSettingsFields,
  TimerConfirmContext,
  NativeTimerMenuContext, TimerMenuHighlights,
  TimerHapticContext,
  useTimerConfirmController,
  useAutoReady,
} from '@cuberoot/timer-ui';
import {
  ChevronRight,
  Video,
  UserRound,
  WifiOff,
  X,
} from 'lucide-react';
import { lazy, startTransition, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ChangeEvent, type ReactNode, type MouseEvent as ReactMouseEvent } from 'react';

import {
  COPY,
  dateRangeInputLabels,
  preferredLanguage,
  type SupportedLanguage,
} from './copy';
import {
  CorruptTimerStoreError,
  IndexedDbTimerStoreDriver,
  TimerRepository,
  TimerSessionRepositoryError,
} from './data/timer-repository';
import {
  createMobileWcaPool,
  realSpecToWcaSource,
  wcaRowToReal,
  isAllTimeRealScrambleDateSource,
  normalizeRealScrambleSourceSpec,
  realScrambleSourceKey,
  type RealScramble,
  type RealScrambleSourceSpec,
} from './data/real-scramble-pool';
import {
  autoMarkSavedWcaSolve,
  wcaAutoMarkLiveSession,
  wcaAutoMarkOwnerKey,
} from './data/wca-auto-mark';
import {
  LatestSnapshotGate,
  type SnapshotRevision,
} from './data/latest-snapshot-gate';
import { nextMobileCube222SpecialScramble } from './data/cube222-special-pool';
import { nextMobileCube222ByStepsScramble } from './data/cube222-steps-pool';
import { nextMobileNon222ByStepsScramble } from './data/non222-steps-pool';
import {
  awaitMobileRandomDifficulty,
  peekMobileRandomDifficulty,
  prefetchMobileRandomDifficulty,
  releaseMobileRandomDifficulty,
  retryMobileRandomDifficulty,
} from './data/random-difficulty-pool';
import { mobileBackAction } from './mobile-back';
import { MobileVisibleScrambleRequestGate } from './data/visible-scramble-request-gate';
import { MobileSmallPuzzleHints } from './MobileSmallPuzzleHints';
import {
  createMobileScrambleHistoryEntry,
  mobileScrambleAttemptSnapshot,
  manualSolveForEntry,
  planMobileScrambleHistoryDisplay,
  replaceMobileScrambleHistoryEntry,
  type MobileScrambleAttemptSnapshot,
  type MobileScrambleHistoryEntry,
  type MobileScrambleSource as ScrambleSource,
} from './mobile-scramble-history';
import { mobileTimerMoreMenuItems } from './mobile-more-actions';
import { NativeTimerManualEntry } from './NativeTimerManualEntry';
import {
  displayMobileWcaCompetitionName,
  loadMobileWcaCompetitionScrambles,
  loadMobileWcaCompetitions,
  loadMobileWcaNames,
  mobileTimerWcaDifficultyAdapter,
  mobileApiUrl,
} from './data/wca-source-adapter';
import { useTimerController } from './hooks/use-timer-controller';
import { useGuardedTimerMenu } from './hooks/use-guarded-timer-menu';
import { LiveTimerDigits, LiveTimerTargetTime } from './TimerLiveReadout';
import type { BattleSmartCubeHandlers } from './BattleModes';
import type { PracticeExternalInputHandlers } from './InstalledPractice';
import {
  mobileShellViewportLayout,
  observeVisibleViewportHeight,
  visibleViewportHeight,
} from './mobile-viewport';
import type { InstalledAppHost } from './platform';
import { receiveEmbeddedExport } from './file-export';
import { NavigationSearchOverlay } from './NavigationSearchOverlay';
import { COMPETITION_CENTER, competitionEntryId, resolveCompetitionEntryPath, useCompetitionEntry } from './data/competition-entry';
import { createWebSessionGuard, scheduleWebPreload, startWebSurfaceHandshake } from './web-surface-handshake';
import { installedWebEntryUrl, publicRecoveryUrl } from './web-surface-url';
import { useDraggablePrimaryNavigation, usePrimaryNavigation, useTimerNavigationAvoidance } from './use-primary-navigation';
import { NavigationDragLens } from './NavigationDragLens';
import { PrimaryNavigationOptics } from './PrimaryNavigationOptics';
import { readSystemAppearance, syncThemeColorMeta } from './system-appearance';
import {
  solveMobileRandomDifficultyCase,
  solveMobileSmartCubeFixup,
  solveMobileSmartCubeAnchor,
} from './smart-cube/fixup';

function NavigationAccountIcon({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed
    ? <img className="account-navigation-avatar" src={src} alt="" onError={() => setFailed(true)} />
    : <UserRound aria-hidden="true" size={20} />;
}

// Keep the user's filters and scroll position across tab switches, without
// building a hidden history table when the stats button opens the panel.
function HistoryTab({ active, children }: { active: boolean; children: ReactNode }) {
  const [visited, setVisited] = useState(active);
  if (active && !visited) setVisited(true);
  return <div hidden={!active}>{(active || visited) && children}</div>;
}

const SITE_ORIGIN = 'https://cuberoot.me';

// Ship the same images as the site. The glass renderer needs a local, canvas-readable
// backdrop. Keep the thumbnails separate from startup JS and the full-size images.
function installedBackgroundAsset(name: string): string {
  return new URL(`../../client/public/assets/home-backgrounds/v1/${name}.webp?no-inline`, import.meta.url).href;
}

const InstalledPractice = lazy(() => import('./InstalledPractice'));
const loadInstalledTimerVideoReview = () => import('./InstalledTimerVideoReview').then(m => ({ default: m.InstalledTimerVideoReview }));
const InstalledTimerVideoReview = lazy(loadInstalledTimerVideoReview);
const AppAppearanceSettings = lazy(() => import('./AppAppearanceSettings').then(m => ({ default: m.AppAppearanceSettings })));
const loadAccountHome = () => import('./auth/AccountHome').then(m => ({ default: m.AccountHome }));
const AccountHome = lazy(loadAccountHome);
const TimerHistoryWorkspace = lazy(() => import('@cuberoot/timer-ui/history-workspace').then(m => ({ default: m.TimerHistoryWorkspace })));
const TimerStatisticsWorkspace = lazy(() => import('@cuberoot/timer-ui/statistics-workspace').then(m => ({ default: m.TimerStatisticsWorkspace })));
const TimerStatsModal = lazy(() => import('@cuberoot/timer-ui/workspace').then(m => ({ default: m.TimerStatsModal })));
const TimerSettingsPanel = lazy(() => import('@cuberoot/timer-ui/settings-panel').then(m => ({ default: m.TimerSettingsPanel })));
const LocalBattleMode = lazy(() => import('./InstalledLocalBattleMode').then(m => ({ default: m.InstalledLocalBattleMode })));
const NetBattleMode = lazy(() => import('./BattleModes').then(m => ({ default: m.NetBattleMode })));
const ReconstructModal = lazy(() => import('@cuberoot/timer-ui/reconstruct-modal'));
const ReconstructActions = lazy(() => import('@cuberoot/timer-ui/reconstruct-actions'));
const ReconstructReport = lazy(() => import('@cuberoot/timer-ui/reconstruct-report'));
const InstalledReconLineDiagrams = lazy(() => import('./InstalledReconLineDiagrams'));
const StageSolverDialog = lazy(() => import('./StageSolverDialog'));
const SolveRecap = lazy(() => import('@cuberoot/timer-ui/solve-recap'));
const MOBILE_EMBED_SURFACES = ['tools', 'chat', 'account', 'competition'] as const;
const PUBLIC_WEB_SURFACES = ['tools', 'chat', 'competition'] as const;
type WebSurface = typeof MOBILE_EMBED_SURFACES[number];
type PublicWebSurface = typeof PUBLIC_WEB_SURFACES[number];
function otherPublicTabs(tab: PublicWebSurface): PublicWebSurface[] {
  return PUBLIC_WEB_SURFACES.filter(surface => surface !== tab);
}
// Chat and competitions share the public-page bridge, including on older sites.
// Identify each document by its WindowProxy, never by a claimed tab alone.
function bridgeSurface(surface: WebSurface): MobileEmbedSurface {
  return surface === 'account' ? 'account' : 'tools';
}

function isEmbeddedHomeRoute(surface: WebSurface, pathname: string) {
  const path = pathname.replace(/^\/(?:en|zh)(?=\/|$)/, '').replace(/\/$/, '') || '/';
  return path === (surface === 'tools' ? '/' : surface === 'chat' ? '/chat' : '/account');
}
const MOBILE_EMBED_INIT_RETRY_MS = 400;
const MOBILE_EMBED_INIT_RETRIES = 25;
const MOBILE_EMBED_WEB_SESSION_ACK_TIMEOUT_MS = 15_000;
const ACCOUNT_CACHED_ROUTE_TIMEOUT_MS = 1_200;
const repository = new TimerRepository(new IndexedDbTimerStoreDriver());
const netRecordingOutbox = new NetRecordingOutbox(({ context, solve }) => repository.saveNetSolve(context.sessionId, solve), createNetOutboxStorage());

type AccountDetailPage = Extract<AccountPage, 'profile' | 'security' | 'membership' | 'notifications' | 'competition-announcements'>;
type AccountDocument = { frame: Window; id: string; contentReady: boolean; page?: AccountDetailPage };
type ParkedAccountFrame = { page: AccountDetailPage; revision: number; src: string; override: string | null };

function isNotificationsAccountPage(page: AccountPage) {
  return page === 'notifications' || page === 'competition-announcements';
}

function isAccountDetailsPage(page: AccountPage): page is AccountDetailPage {
  return page === 'security' || page === 'membership' || page === 'profile' || isNotificationsAccountPage(page);
}

// Legacy installs showed transparent as solid. Only an explicit scene opts in.
function installedAppearance(value: AppearancePreferences): AppearancePreferences {
  if (value.homeScene) return value;
  return {
    ...value,
    homeScene: 'tide',
    lightBackground: value.lightBackground === 'transparent' ? 'none' : value.lightBackground,
    darkBackground: value.darkBackground === 'transparent' ? 'none' : value.darkBackground,
  };
}

type AppView = 'timer' | 'tools' | 'chat' | 'account' | 'competition' | 'history' | 'settings' | 'appearance';
type PrimaryView = Extract<AppView, 'timer' | 'tools' | 'chat' | 'account' | 'competition'>;
type ConnectionState = 'checking' | 'offline' | 'online';
type WebSurfaceStatus = 'loading' | 'ready' | 'error';
type PublicPage = false | 'preloaded' | 'visited';

function siteUrl(language: SupportedLanguage): string {
  return language === 'zh' ? `${SITE_ORIGIN}/zh` : `${SITE_ORIGIN}/`;
}

function siteRouteUrl(language: SupportedLanguage, route: string): string {
  const path = route.startsWith('/') ? route : `/${route}`;
  return language === 'zh' ? `${SITE_ORIGIN}/zh${path}` : `${SITE_ORIGIN}${path}`;
}

function privacyUrl(language: SupportedLanguage): string {
  return language === 'zh' ? `${SITE_ORIGIN}/zh/privacy` : `${SITE_ORIGIN}/privacy`;
}

function accountUrl(language: SupportedLanguage, view?: 'delete' | 'signin'): string {
  const path = language === 'zh' ? `${SITE_ORIGIN}/zh/account` : `${SITE_ORIGIN}/account`;
  return view ? `${path}?view=${view}` : path;
}

let pendingTimerFile: File | null | undefined;
export function receiveTimerFile(file: File | null) {
  pendingTimerFile = file;
  window.dispatchEvent(new Event('timer-file'));
}

export function App({ host, loadingMark }: { host: InstalledAppHost; loadingMark?: ReactNode }) {
  const accountWebOrigin = host.accountPreviewOrigin ?? SITE_ORIGIN;
  const webSurfaceOrigin = useCallback((surface: WebSurface) => (
    surface === 'account' ? accountWebOrigin : SITE_ORIGIN
  ), [accountWebOrigin]);
  const communityRestricted = Boolean(host.communityRestricted || host.generativeAiDisabled);
  const communityAvailability = useInstalledCommunityAvailability(communityRestricted, SITE_ORIGIN);
  const communityAvailable = communityAvailability === true;
  const communityAvailableRef = useRef(communityAvailable);
  communityAvailableRef.current = communityAvailable;
  const [toolsBlePicker, setToolsBlePicker] = useState<InstalledBlePicker | null>(null);
  const toolsBlePickerRef = useRef(toolsBlePicker);
  toolsBlePickerRef.current = toolsBlePicker;
  const toolsBleRef = useRef<{ owner: InstalledBleHost; port: MessagePort } | null>(null);
  const toolsBleDrainRef = useRef<Promise<void>>(Promise.resolve());
  const toolsBleEpochRef = useRef(0);
  const revokeToolsBle = useCallback(() => {
    toolsBleEpochRef.current++;
    const current = toolsBleRef.current;
    toolsBleRef.current = null;
    if (current) {
      const draining = current.owner.dispose();
      current.port.close();
      toolsBleDrainRef.current = Promise.all([toolsBleDrainRef.current, draining]).then(() => {});
    }
    return toolsBleDrainRef.current;
  }, []);
  const timerDeviceRegistry = useMemo(() => createTimerDeviceRegistry({
    adapterIds: ['smart-cube', ...(host.createBleTransport ? ['smart-timer'] : []), ...(host.createStackmatSource ? ['stackmat'] : [])],
    registrations: TIMER_DEVICE_REGISTRATIONS,
  }), [host]);
  const [store, setStore] = useState<TimerStoreData | null>(null);
  const [appearance, setAppearance] = useState<AppearancePreferences | null>(null);
  const appearanceRef = useRef(appearance);
  const accountInlineSettingsRef = useRef(false);
  const [accountFrameLocale, setAccountFrameLocale] = useState<SupportedLanguage | null>(null);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  const storeRef = useRef(store);
  storeRef.current = store;
  const timerSound = useMemo(() => createTimerSound(() => ({
    ...normalizeTimerSoundSettings(storeRef.current?.settings),
    inspectionBeepAt: storeRef.current?.settings.inspectionBeepAt ?? [],
  })), []);
  const metronome = useMemo(() => createMetronome(), []);
  useEffect(() => metronome.attach(), [metronome]);
  useEffect(() => { metronome.setMetronome({ bpm: store?.settings.metronomeBpm ?? 120 }); }, [metronome, store?.settings.metronomeBpm]);
  const onTimerSoundTransition = useTimerSoundFeedback(timerSound);
  useEffect(() => {
    const warm = () => {
      const settings = storeRef.current?.settings;
      if (settings?.soundsEnabled || settings?.inspectionBeepAt.length) timerSound.warmupSound();
      if (settings?.metronomeOn) metronome.warmup();
    };
    window.addEventListener('pointerdown', warm, true);
    window.addEventListener('keydown', warm, true);
    return () => {
      window.removeEventListener('pointerdown', warm, true);
      window.removeEventListener('keydown', warm, true);
      timerSound.dispose();
    };
  }, [timerSound, metronome]);
  const [readout, setReadout] = useState<(TimerLiveCompletion & { pending?: boolean }) | null>(null);
  const [recapSolveId, setRecapSolveId] = useState<string | null>(null);
  const recapAttemptRevisionRef = useRef(0);
  const storeLoaded = store !== null;
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [slowLaunch, setSlowLaunch] = useState(false);
  const shellReady = storeLoaded || !!loadError || slowLaunch || loadAttempt > 0;
  const [pageView, setView] = useState<AppView>('timer');
  const [practice, setPractice] = useState<PracticeDestination | null>(null);
  const practiceBack = useRef<(() => void) | null>(null);
  const practiceRunning = useRef(false);
  const openSoloPractice = useRef<(params: URLSearchParams) => void>(() => undefined);
  const practiceTurn = useRef<((move: string, facelets: string, at: number) => void) | null>(null);
  const practiceExternalInputRef = useRef<PracticeExternalInputHandlers | null>(null);
  const practiceActive = useRef(false);
  practiceActive.current = !!practice;
  const [onlineExercise, setOnlineExercise] = useState(false);
  const onlineExerciseRef = useRef(false);
  onlineExerciseRef.current = onlineExercise;
  // Online drills reuse the authenticated website transport. The timer owns their tab and return stack.
  const view = pageView === 'timer' && onlineExercise ? 'tools' : pageView;
  const [accountPage, setAccountPage] = useState<AccountPage>('home');
  const accountChoiceBackRef = useRef<(() => void) | null>(null);
  const accountPageRef = useRef<AccountPage>('home');
  const [accountFramePage, setAccountFramePage] = useState<AccountDetailPage>('profile');
  const [inboxEntry, setInboxEntry] = useState('/notifications');
  const [parkedAccountFrame, setParkedAccountFrame] = useState<ParkedAccountFrame | null>(null);
  const accountDetails = isAccountDetailsPage(accountPage);
  const [accountDetailsReady, setAccountDetailsReady] = useState(false);
  const appearanceReturnRef = useRef<Exclude<AppView, 'appearance'>>('account');
  const selectedView = pageView === 'appearance' ? appearanceReturnRef.current : pageView;
  const shellRef = useRef<HTMLElement>(null);
  const accountScreen = view === 'account' ? accountPage
    : view === 'appearance' && selectedView === 'account' ? 'appearance' : null;
  const previousAccountScreen = useRef(accountScreen);
  useLayoutEffect(() => {
    const previous = previousAccountScreen.current;
    previousAccountScreen.current = accountScreen;
    if (!previous || !accountScreen || previous === accountScreen
      || typeof window.Element.prototype.animate !== 'function'
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const returning = accountScreen === 'home' || (previous === 'recover-password' && accountScreen === 'sign-in')
      || previous === 'appearance';
    // Animate the settings header separately so its fixed position stays anchored to the host viewport.
    const selector = accountScreen === 'appearance' ? '.app-appearance-settings > *'
      : isAccountDetailsPage(accountScreen) ? '.web-surface--account:not([hidden])' : '.installed-account-content';
    const animations = Array.from(shellRef.current?.querySelectorAll(selector) ?? [], element => element.animate(
      [{ opacity: 0.55, transform: `translateX(${returning ? -12 : 16}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 190, easing: 'cubic-bezier(0.2, 0.7, 0.25, 1)' },
    ));
    return () => animations.forEach(animation => animation.cancel());
  }, [accountScreen]);
  const activePrimaryTab: PrimaryView = selectedView === 'tools' || selectedView === 'chat' || selectedView === 'account' || selectedView === 'competition' ? selectedView : 'timer';
  const [settingsCategory, setSettingsCategory] = useState<TimerSettingCategoryId>('timer');
  const [timerMode, setTimerMode] = useState<TimerPlayersValue>(1);
  const [netInvite, setNetInvite] = useState<{ code?: string; revision: number } | null>(null);
  useEffect(() => {
    if (view !== 'timer' || timerMode !== 'net') setNetInvite(null);
  }, [view, timerMode]);
  useEffect(() => {
    if (communityAvailability === false && timerMode === 'net') {
      setTimerMode(1);
      setBattleModeActive(false);
    }
  }, [communityAvailability, timerMode]);
  const wideLayout = useTimerWideLayout({ useHostContent: true });
  const hostViewport = useHostViewportLayout();
  const tripleFold = Boolean(hostViewport?.secondHinge);
  const [portraitSolverOpen, setPortraitSolverOpen] = useState(false);
  const [foldSolverPreferred, setFoldSolverPreferred] = useState(() => {
    try { return (localStorage.getItem('timer.fold.solverOpen') ?? localStorage.getItem('timer.solverHints.panelOpen')) !== '0'; }
    catch { return true; }
  });
  const [foldResultsDismissed, setFoldResultsDismissed] = useState(false);
  const selectFoldSolver = (open: boolean, nextView: 'timer' | 'history' = 'timer') => {
    // A third pane makes the history and solver controls independent.
    if (!tripleFold || nextView === 'history') {
      setFoldResultsDismissed(false);
      setView(nextView);
    }
    if (tripleFold && nextView === 'history') return;
    setFoldSolverPreferred(open);
    try { localStorage.setItem('timer.fold.solverOpen', open ? '1' : '0'); } catch { /* Keep the choice for this visit. */ }
  };
  const wideLayoutRef = useRef(wideLayout);
  const bluetoothButtonRef = useRef<HTMLButtonElement>(null);
  wideLayoutRef.current = wideLayout;
  const compactSoloLayout = useTimerSoloCompactLayout();
  const dockHistory = wideLayout && view === 'history' && timerMode === 1;
  const timerVisible = storeLoaded && !practice && (view === 'timer' || view === 'settings' || dockHistory);
  const foldPaneVisible = Boolean(hostViewport?.hinge) && timerMode === 1 && timerVisible;
  const timerVisibleRef = useRef(timerVisible);
  timerVisibleRef.current = timerVisible;
  const [battleModeActive, setBattleModeActive] = useState(false);
  const battleOverlayCloseRef = useRef<(() => void) | null>(null);
  const battleReplayCloseRef = useRef<(() => void) | null>(null);
  const onBattleReplayCloseChange = useCallback((close: (() => void) | null) => {
    battleReplayCloseRef.current = close;
  }, []);
  const onBattleOverlayCloseChange = useCallback((close: (() => void) | null) => {
    battleOverlayCloseRef.current = close;
  }, []);
  const [openedWebViews, setOpenedWebViews] = useState<{
    tools: PublicPage; chat: PublicPage; competition: PublicPage; account: boolean; preloadSuspended: boolean;
  }>({ tools: false, chat: false, account: false, competition: false, preloadSuspended: false });
  const [toolsEntryRoute, setToolsEntryRoute] = useState<string | null>(null);
  const [competitionEntryRoute, setCompetitionEntryRoute] = useState<string | null>(null);
  const competitionEntryRouteRef = useRef(competitionEntryRoute);
  competitionEntryRouteRef.current = competitionEntryRoute;
  const toolsEntryRouteRef = useRef(toolsEntryRoute);
  toolsEntryRouteRef.current = toolsEntryRoute;
  // Set once the Tools frame left its entry page, so only a real return to home drops the entry.
  const toolsEntrySeenRef = useRef(false);
  const toolsEntryAdoptRef = useRef<string | null>(null);
  // Entry URL still set as the frame's src after the entry route was dropped.
  const toolsAdoptedSrcRef = useRef<string | null>(null);
  const [webSurfaceStatus, setWebSurfaceStatus] = useState<Record<WebSurface, WebSurfaceStatus>>({
    account: 'loading',
    tools: 'loading',
    chat: 'loading',
    competition: 'loading',
  });
  const [webSurfaceRevision, setWebSurfaceRevision] = useState<Record<WebSurface, number>>({
    account: 0,
    tools: 0,
    chat: 0,
    competition: 0,
  });
  const [webSurfaceReloadUrl, setWebSurfaceReloadUrl] = useState<Record<WebSurface, string | null>>({
    account: null,
    tools: null,
    chat: null,
    competition: null,
  });
  const [viewportHeight, setViewportHeight] = useState(visibleViewportHeight);
  const sideNavigation = Boolean(hostViewport?.bar && Math.min(hostViewport.bar.height, viewportHeight - hostViewport.bar.y) >= 256);
  const [primaryNavBottomInset, setPrimaryNavBottomInset] = useState(0);
  const primaryNavRef = useRef<HTMLElement>(null);
  const toolsSearchRef = useRef<HTMLButtonElement>(null);
  const [toolsSearchReady, setToolsSearchReady] = useState(false);
  const nativeSearchActive = useRef(false);
  const [nativeSearchQuery, setNativeSearchQuery] = useState<string | null>(null);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [searchOverlayMounted, setSearchOverlayMounted] = useState(false);
  useEffect(() => {
    if (searchOverlayOpen) setSearchOverlayMounted(true);
  }, [searchOverlayOpen]);
  const [toolsSearchOpen, setToolsSearchOpen] = useState(false);
  const searchOverlayOpenRef = useRef(searchOverlayOpen);
  searchOverlayOpenRef.current = searchOverlayOpen;
  const toolsSearchOpenRef = useRef(toolsSearchOpen);
  toolsSearchOpenRef.current = toolsSearchOpen;
  const [dockedKeyboardTop, setDockedKeyboardTop] = useState<number | null>(null);
  const [searchViewportTop, setSearchViewportTop] = useState(0);
  const floatingNavigation = Boolean(host.floatingNavigation || host.primaryNavigation);
  const labeledCapsule = host.floatingNavigation === 'labeled';
  const showNavigationLabels = labeledCapsule || (wideLayout && !floatingNavigation && !sideNavigation);
  const [webChrome, setWebChrome] = useState({ tools: false, chat: false, account: false, competition: false });
  const [nativeTopBars, setNativeTopBars] = useState({ tools: false, chat: false, account: false, competition: false });
  const nativeTopBar = hostViewport?.hinge ? undefined : hostViewport?.topBar;
  const embeddedTopBar = floatingNavigation && nativeTopBar && hostViewport && nativeTopBar.width >= 400
    && hostViewport.content.width <= 767
    ? {
      offset: nativeTopBar.y,
      depth: Math.max(0, hostViewport.content.y - nativeTopBar.y),
      left: Math.max(0, nativeTopBar.x - hostViewport.content.x),
      right: Math.max(0, hostViewport.content.x + hostViewport.content.width - nativeTopBar.x - nativeTopBar.width),
    }
    : undefined;
  const embeddedChromeRef = useRef<MobileEmbedChrome | undefined>(undefined);
  const [connection, setConnection] = useState<ConnectionState>('checking');
  const networkRef = useRef<ConnectionState>('checking');
  const [offlineSourceSession, setOfflineSourceSession] = useState<string | null>(null);
  const [wcaDifficultyCoverage, setWcaDifficultyCoverage] = useState<TimerWcaDifficultyCoverage>('idle');
  const [wcaSourceSlot, setWcaSourceSlot] = useState<HTMLDivElement | null>(null);
  const [wcaTopControlsSlot, setWcaTopControlsSlot] = useState<HTMLSpanElement | null>(null);
  const [wcaMergeSlot, setWcaMergeSlot] = useState<HTMLDivElement | null>(null);
  const [wcaDifficultyToggleSlot, setWcaDifficultyToggleSlot] = useState<HTMLSpanElement | null>(null);
  const [mobileWcaPool] = useState(createMobileWcaPool);
  const activeRealWaiterRef = useRef<{ cancel(): void } | null>(null);
  const [, refreshRealProgress] = useState(0);
  const wcaMarksCacheRef = useRef(new Map<string, TimerWcaScrambleMarksResponse>());
  const wcaMarksRequestsRef = useRef(new Map<string, Promise<TimerWcaScrambleMarksResponse>>());
  const [, refreshWcaMarks] = useState(0);
  const manualScrambleInput = useRef<HTMLTextAreaElement>(null);
  const [scrambleSource, changeScrambleSource] = useState<ScrambleSource>(DEFAULT_TIMER_SCRAMBLE_SOURCE);
  const setScrambleSource = useCallback((source: ScrambleSource) => {
    setOfflineSourceSession(null);
    changeScrambleSource(source);
  }, []);
  const [scrambleHistory, setScrambleHistory] = useState<ScrambleHistory<MobileScrambleHistoryEntry>>({
    list: [],
    idx: -1,
  });
  const scrambleHistoryRef = useRef(scrambleHistory);
  const scrambleRequestRef = useRef(0);
  const [ordinaryRandom] = useState(createRandomScrambleClient);
  useEffect(() => () => ordinaryRandom.reset(), [ordinaryRandom]);
  const randomScrambleGateRef = useRef(new MobileVisibleScrambleRequestGate());
  const [toast, setToast] = useState('');
  const [pendingSolves, setPendingSolves] = useState<Array<{
    ownerAtSaveStart: string;
    sessionId: string;
    solve: Solve;
  }>>([]);
  const retryingPendingSolveRef = useRef(false);
  const [retryingPendingSolve, setRetryingPendingSolve] = useState(false);
  const [undoToast, setUndoToast] = useState<{ message: string; undo(): void } | null>(null);
  const [historyDetail, setHistoryDetail] = useState<{
    autoFocusComment: boolean;
    autoRecap: boolean;
    closeRequested?: boolean;
    context: string;
    solveId: string;
  } | null>(null);
  const autoRecapDismissGestureRef = useRef(new AutoRecapDismissGesture());
  const historyDetailRef = useRef(historyDetail);
  historyDetailRef.current = historyDetail;
  const closeDeviceOverlayRef = useRef<() => void>(() => {});
  const [openOverlay, setOpenOverlay] = useState<TimerOverlayId | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const fullscreenRef = useRef(fullscreen);
  const [manualEntryOpen, setManualEntryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState('');
  const historyWorkspaceRef = useRef<TimerHistoryWorkspaceHandle>(null);
  const [historyTab, setHistoryTab] = useState<'history' | 'stats'>('history');
  const [statsOpen, setStatsOpen] = useState(false);
  const [replayImportOpen, setReplayImportOpen] = useState(false);
  const [replaySolve, setReplaySolve] = useState<Solve | null>(null);
  const replayBlocking = replayImportOpen || replaySolve !== null;
  const replayBlockingRef = useRef(false); replayBlockingRef.current = replayBlocking;
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const historyModalOpenRef = useRef(false); historyModalOpenRef.current = historyModalOpen;
  const statsOpenRef = useRef(false); statsOpenRef.current = statsOpen;
  const [timerContextMutationBusy, setTimerContextMutationBusy] = useState(false);
  const [undoAction, setUndoAction] = useState<TimerRecoveryAction | null>(null);
  const webFrameRefs = useRef<Record<WebSurface, HTMLIFrameElement | null>>({
    account: null,
    tools: null,
    chat: null,
    competition: null,
  });
  const webLastHrefRef = useRef<Record<WebSurface, string>>({
    account: accountWebOrigin,
    tools: SITE_ORIGIN,
    chat: SITE_ORIGIN,
    competition: '',
  });
  const windowsWebView = host.nativePlatform === 'windows';
  const needsColdEntryRecovery = useCallback((surface: WebSurface) => (
    windowsWebView || (host.nativePlatform === 'android' && surface === 'chat')
  ), [host.nativePlatform, windowsWebView]);
  const retriedEntries = useRef(new Set<WebSurface>());
  const webHandshakeRetryRef = useRef<Record<WebSurface, (() => void) | null>>({
    account: null,
    tools: null,
    chat: null,
    competition: null,
  });
  const webSurfaceLoadedRef = useRef<Record<WebSurface, boolean>>({
    account: false,
    tools: false,
    chat: false,
    competition: false,
  });
  const previousConnectionRef = useRef<ConnectionState>('checking');
  const webDepthRef = useRef<Record<WebSurface, number>>({ account: 0, tools: 0, chat: 0, competition: 0 });
  // Each embedded frame owns its own depth. Use opaque visit IDs for native previews.
  const previewVisits = useRef<Record<WebSurface, Map<number, { href: string; key: string }>>>({
    tools: new Map(), chat: new Map(), account: new Map(), competition: new Map(),
  });
  const nextPreviewVisit = useRef(0);
  const toolsHomeNavigation = useRef(false);
  const [webPreview, setWebPreview] = useState<Record<WebSurface, { page: string; parent: string | null } | null>>({
    tools: null, chat: null, account: null, competition: null,
  });
  // The site's in-document back stack starts over after a full frame refresh.
  const desktopPublicHistory = useRef<Record<'tools' | 'competition', string[]>>({ tools: [], competition: [] });
  const webBridgeReadyRef = useRef<Record<WebSurface, boolean>>({
    account: false,
    tools: false,
    chat: false,
    competition: false,
  });
  const accountManagementRequestRef = useRef<AbortController | null>(null);
  const [linkWaiting, setLinkWaiting] = useState(false);
  const cancelAccountLink = useCallback(() => accountManagementRequestRef.current?.abort(), []);
  const accountDocumentRef = useRef<AccountDocument | null>(null);
  const parkedAccountSessionRef = useRef<{ document: AccountDocument; token: string; href: string; inlineSettings: boolean } | null>(null);
  const restoredAccountUrlRef = useRef<string | null>(null);
  const accountCachedRouteRef = useRef<{ page: 'profile' | 'security'; timeout: number } | null>(null);
  const accountSyncInFlightRef = useRef<{
    requestId: string; token: string; ticket: string | null; sent: boolean;
    entryDocument: string | null; confirmed: boolean; keepsDocument: boolean;
  } | null>(null);
  const accountSyncTimeoutRef = useRef<number | null>(null);
  const accountHandoffRetriedRef = useRef(false);
  const accountSyncedTokenRef = useRef<string | null>(null);
  const viewRef = useRef(view);
  const previousTimerWorkViewRef = useRef(view);
  const timerModeRef = useRef<TimerPlayersValue>(timerMode);
  const battleSmartCubeHandlersRef = useRef<BattleSmartCubeHandlers | null>(null);
  const battleModeActiveRef = useRef(battleModeActive);
  const timingRunningRef = useRef(false);
  const timingEnabledRef = useRef(true);
  const timerPhaseRef = useRef<TimerPhase>('idle');
  const cancelTimerArmRef = useRef<() => boolean>(() => false);
  const timerContextMutationBusyRef = useRef(false);
  const [solverBlocking, setSolverBlocking] = useState(false);
  const solverBlockingRef = useRef(false); solverBlockingRef.current = solverBlocking;
  const [layoutEditing, setLayoutEditing] = useState(false);
  const layoutEditingRef = useRef(false);
  const finishLayoutEditing = useCallback(() => { layoutEditingRef.current = false; setLayoutEditing(false); }, []);
  useEffect(() => { if (view !== 'timer' || timerMode !== 1) finishLayoutEditing(); }, [view, timerMode, finishLayoutEditing]);
  const timerPanelBlocking = layoutEditing || solverBlocking || statsOpen || historyModalOpen || replayBlocking;
  const { menu: timerMenu, open: nativeMenuOpen, pending: nativeMenuPending } = useGuardedTimerMenu(
    host.nativeTimerEventMenu,
    () => timerPhaseRef.current === 'running' || practiceRunning.current || battleModeActiveRef.current,
  );
  const [difficultyOpen, setDifficultyOpen] = useState(false);
  const anchoredPickerOpen = openOverlay === TIMER_OVERLAY_IDS.quickPractice
    || openOverlay === TIMER_OVERLAY_IDS.practiceContent
    || openOverlay === TIMER_OVERLAY_IDS.practiceMethod
    || openOverlay === TIMER_OVERLAY_IDS.puzzlePicker
    || openOverlay === TIMER_OVERLAY_IDS.scrambleSource
    || openOverlay === TIMER_OVERLAY_IDS.smartCubeDevice
    || openOverlay === TIMER_OVERLAY_IDS.smartTimerDevice;
  const commandMenu = host.nativePlatform === 'macos' ? timerMenu : undefined;
  const [reviewSource, setReviewSource] = useState<'record' | 'file'>('record');
  const videoReviewOpen = openOverlay === TIMER_OVERLAY_IDS.videoReview;
  const [localReviewDialogVisible, setLocalReviewDialogVisible] = useState(false);
  const videoReviewCoversNavigation = videoReviewOpen && (!host.videoReviewProcessing || localReviewDialogVisible);
  // The review covers the timer instead of changing its navigation clearance.
  const timerCoversNavigation = timerPanelBlocking || (openOverlay !== null && !anchoredPickerOpen && !videoReviewOpen);
  const openOverlayRef = useRef<TimerOverlayId | null>(openOverlay);
  const [linkedSolver, setLinkedSolver] = useState<URLSearchParams | null>(null);
  useEffect(() => {
    if (openOverlay !== TIMER_OVERLAY_IDS.stageSolver) setLinkedSolver(null);
  }, [openOverlay]);
  const [solverOpenRequest, setSolverOpenRequest] = useState(0);
  const changeSolverSheet = useCallback((open: boolean) => {
    if (open) {
      if ((openOverlayRef.current !== null && openOverlayRef.current !== TIMER_OVERLAY_IDS.stageSolver)
        || timerContextMutationBusyRef.current) return;
      openOverlayRef.current = TIMER_OVERLAY_IDS.stageSolver;
      setOpenOverlay(TIMER_OVERLAY_IDS.stageSolver);
    } else if (openOverlayRef.current === TIMER_OVERLAY_IDS.stageSolver) {
      openOverlayRef.current = null;
      setOpenOverlay(null);
    }
  }, []);
  useEffect(() => { if (foldPaneVisible && !linkedSolver) changeSolverSheet(false); }, [foldPaneVisible, linkedSolver, changeSolverSheet]);
  const toolDismissRef = useRef<(() => boolean) | null>(null);
  const registerToolDismiss = useCallback((dismiss: (() => boolean) | null) => { toolDismissRef.current = dismiss; }, []);
  const solverDismissRef = useRef<(() => boolean) | null>(null);
  const registerSolverDismiss = useCallback((dismiss: (() => boolean) | null) => { solverDismissRef.current = dismiss; }, []);
  const wcaMarksOverlayIdentityRef = useRef<string | null>(null);
  const manualEntryOpenRef = useRef(manualEntryOpen);
  const printControllerRef = useRef<TimerPrintControllerHandle>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const gestureActionsRef = useRef<Partial<Record<TimerGestureActionId, () => void>>>({});
  const keymapRef = useRef(resolveKeymap(undefined));
  const fallbackLanguage = preferredLanguage();
  const language = appearance?.locale ?? store?.settings.language ?? fallbackLanguage;
  const copy = COPY[language];
  const undoCopy = undoAction && timerUndoCopy(undoAction, language);
  const triggerHaptic = useCallback((kind: 'selection' | 'impact' | 'warning') => {
    host.triggerHaptic?.(kind);
  }, [host]);
  const confirmController = useTimerConfirmController(language, triggerHaptic);
  const confirmControllerRef = useRef(confirmController);
  confirmControllerRef.current = confirmController;
  const effectiveDark = appearance ? resolveAppearanceScheme(appearance, systemDark) === 'dark' : systemDark;
  const syncNativeSystemAppearance = useCallback((dark: boolean) => {
    const resolved = readSystemAppearance(dark);
    syncThemeColorMeta(resolved.background);
    host.syncSystemAppearance?.(resolved);
  }, [host]);
  const rootMatchesAppearance = useCallback((pref: AppearancePreferences | null): boolean => {
    if (!pref || typeof document === 'undefined') return true;
    const root = document.documentElement;
    if (pref.palette) {
      if (root.dataset.palette !== pref.palette) return false;
    } else {
      if (root.dataset.palette) return false;
      const expectedTheme = pref.theme === 'light' || pref.theme === 'dark' ? pref.theme : undefined;
      if (root.dataset.theme !== expectedTheme) return false;
    }
    return (pref.contrast === 'soft') === (root.dataset.contrast === 'soft');
  }, []);
  useEffect(() => {
    let cancelled = false;
    const sync = () => {
      if (cancelled) return;
      if (!rootMatchesAppearance(appearanceRef.current)) return;
      syncNativeSystemAppearance(effectiveDark);
    };
    const frame = requestAnimationFrame(sync);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [effectiveDark, appearance?.palette, appearance?.accent, appearance?.contrast, appearance?.theme, rootMatchesAppearance, syncNativeSystemAppearance]);
  const toolsWebUrl = installedWebEntryUrl(toolsEntryRoute
    ? siteRouteUrl(language, toolsEntryRoute)
    : siteUrl(language), language);
  const toolsWebUrlRef = useRef(toolsWebUrl);
  toolsWebUrlRef.current = toolsWebUrl;
  const toolsHomeWebUrl = installedWebEntryUrl(siteUrl(language), language);
  const toolsHomeWebUrlRef = useRef(toolsHomeWebUrl);
  toolsHomeWebUrlRef.current = toolsHomeWebUrl;
  const chatWebUrl = installedWebEntryUrl(siteRouteUrl(language, '/chat'), language);
  const accountEntryLocale = accountFrameLocale ?? language;
  const accountEntryUrl = useCallback((page: AccountDetailPage) => {
    const route = page === 'competition-announcements' ? '/notifications?settings=competition'
      : page === 'notifications' ? inboxEntry : page === 'membership' ? '/membership' : null;
    const entry = route ?? (page === 'security' ? '/account?view=signin' : '/account');
    return installedWebEntryUrl(new URL(entry, accountWebOrigin).href, accountEntryLocale);
  }, [accountEntryLocale, accountWebOrigin, inboxEntry]);
  const accountWebUrl = accountEntryUrl(accountFramePage);
  const auth = host.useAuth(language);
  const competitionWcaId = auth.session?.user.wcaId?.trim().toUpperCase() ?? '';
  const competitionOwner = String(auth.session?.user.uid ?? 'guest') + '/' + competitionWcaId;
  const competitionScope = `${competitionOwner}/${language}`;
  const competitionFrameKey = `${competitionScope}/${webSurfaceRevision.competition}`;
  const competitionEntry = useCompetitionEntry(
    view === 'competition' && !competitionEntryRoute,
    connection === 'online',
    competitionOwner,
    competitionWcaId,
    webSurfaceRevision.competition,
    openedWebViews.competition && !auth.loading && !competitionEntryRoute,
  );
  const [competitionAnchor, setCompetitionAnchor] = useState<{ key: string; path: string } | null>(null);
  const anchoredCompetitionPath = competitionAnchor?.key === competitionFrameKey
    ? competitionAnchor.path
    : null;
  const resolvedCompetitionPath = competitionEntryRoute || resolveCompetitionEntryPath({
    currentPath: anchoredCompetitionPath,
    nextPath: windowsWebView && competitionEntry === null ? COMPETITION_CENTER : competitionEntry,
    visited: openedWebViews.competition === 'visited',
    active: view === 'competition',
  });
  useLayoutEffect(() => {
    if (!resolvedCompetitionPath || competitionEntryRoute) return;
    if (competitionAnchor?.key === competitionFrameKey && competitionAnchor.path === resolvedCompetitionPath) return;
    setCompetitionAnchor({ key: competitionFrameKey, path: resolvedCompetitionPath });
  }, [competitionAnchor, competitionEntryRoute, competitionFrameKey, resolvedCompetitionPath]);
  const competitionDocumentKey = competitionEntryId(resolvedCompetitionPath || COMPETITION_CENTER) ?? '';
  const competitionWebUrl = installedWebEntryUrl(
    siteRouteUrl(language, resolvedCompetitionPath || COMPETITION_CENTER),
    language,
  );
  const accountAvatar = useMemo(() => sessionAvatarUrl(auth.session?.user, SITE_ORIGIN, false), [auth.session?.user]);
  const activeAuthSession = wcaAutoMarkLiveSession(auth.session, auth.busy);
  const authSessionRef = useRef(auth.session);
  authSessionRef.current = activeAuthSession;
  useEffect(() => () => cancelAccountLink(), [activeAuthSession?.token, cancelAccountLink]);
  const logoutEverywhereRef = useRef(auth.logout);
  const setBattleSmartCubeHandlers = useCallback((handlers: BattleSmartCubeHandlers | null) => {
    battleSmartCubeHandlersRef.current = handlers;
  }, []);
  const activeEvent = store?.settings.event ?? '333';
  const [trainerSubsetOpen, setTrainerSubsetOpen] = useState<'oll' | 'pll' | null>(null);
  const trainerSubsetOpenRef = useRef(trainerSubsetOpen);
  trainerSubsetOpenRef.current = trainerSubsetOpen;
  useEffect(() => {
    if (view !== 'settings' || settingsCategory !== 'training') setTrainerSubsetOpen(null);
  }, [view, settingsCategory]);
  const [drillTarget, setDrillTarget] = useState<TimerDrillTarget | null>(null);
  const effectiveDrillTarget = timerEventSupportsDrill(activeEvent) ? drillTarget : null;
  const drillTargetRef = useRef<TimerDrillTarget | null>(effectiveDrillTarget);
  drillTargetRef.current = effectiveDrillTarget;
  useEffect(() => {
    if (!timerEventSupportsDrill(activeEvent) && drillTarget) setDrillTarget(null);
  }, [activeEvent, drillTarget]);
  const multiStageActive = (store?.settings.multiStage ?? false)
    && timerSupportsStageSplits(activeEvent);
  const bldMemoActive = (store?.settings.bldMemo ?? true) && isBldEvent(activeEvent);
  const timingEnabled = store?.settings.timingEnabled ?? true;
  timingEnabledRef.current = timingEnabled;
  const [deviceMenuOpen, setDeviceMenuOpen] = useState(false);
  const timerDialogOpen = deviceMenuOpen || confirmController.open || difficultyOpen || searchOverlayOpen || trainerSubsetOpen !== null;
  const timerOverlayBlocking = timerPanelBlocking || openOverlay !== null || nativeMenuOpen || timerDialogOpen;
  const timerDialogRef = useRef(timerDialogOpen);
  timerDialogRef.current = timerDialogOpen;
  // BLE listeners outlive the render that registered them. Read the current
  // blockers, including the interval before UIKit presents or React re-renders.
  const hardwareBlocked = useCallback(() => nativeMenuPending.current || timerDialogRef.current
    || searchOverlayOpenRef.current || manualEntryOpenRef.current || openOverlayRef.current !== null
    || statsOpenRef.current || historyModalOpenRef.current || replayBlockingRef.current
    || solverBlockingRef.current || layoutEditingRef.current || timerContextMutationBusyRef.current
    || viewRef.current === 'settings' || !timingEnabledRef.current || !!storeRef.current?.settings.manualInput || !timerEventUsesStopwatch(storeRef.current?.settings.event), []);
  const hideRunningTime = store?.settings.hideTime ?? false;
  const displaySettings = useMemo(() => normalizeStackmatDisplaySettings(store?.settings), [store?.settings]);
  const padMode = usesStackmatPads(displaySettings);
  const runningPrecision = store?.settings.runningPrecision ?? 3;
  const resultPrecision = store?.settings.precision ?? 3;
  const manualScrambles = store?.settings.manualScrambles ?? '';
  const ivyMode = useMemo(() => store?.database.sessions.find(
    session => session.id === store.database.activeSessionId,
  )?.scrambleSettings?.ivyMode ?? 'rldb', [store?.database.sessions, store?.database.activeSessionId]);
  const scramble222Mode = store?.settings.scramble222Mode ?? 'optimal';
  const scramble222Type = store?.settings.scramble222Type ?? 'full';
  const [pendingMenuEvent, setPendingMenuEvent] = useState<EventId | null>(null);
  const pendingMenuEventRef = useRef<EventId | null>(null);
  const menuEvent = pendingMenuEvent ?? activeEvent;
  const practiceContents = useMemo(() => timerPracticeContents(menuEvent), [menuEvent]);
  const practiceEvent = practice?.target && trainingEventForTarget(practice.target) || menuEvent;
  const practiceEntries = useMemo(() => timerPracticeContents(practiceEvent), [practiceEvent]);
  const practiceContent = selectedTimerPracticeContent(practiceContents, menuEvent, scramble222Type, null);
  const byStepsSettings: TimerByStepsSettings = {
    genByStepsOn: store?.settings.genByStepsOn ?? DEFAULT_TIMER_BY_STEPS_SETTINGS.genByStepsOn,
    genStepsMetric: store?.settings.genStepsMetric ?? DEFAULT_TIMER_BY_STEPS_SETTINGS.genStepsMetric,
    genSteps: store?.settings.genSteps ?? [...DEFAULT_TIMER_BY_STEPS_SETTINGS.genSteps],
  };
  const randomDifficultySettings = normalizeTimerRandomDifficultySettings(
    store?.settings ?? DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS,
  );
  const randomDifficultySpec = !store?.settings.syncSeed && timerMode === 1 && scrambleSource === 'random'
    ? trainerSpecOf(activeEvent, randomDifficultySettings)
    : null;
  const randomDifficultySignature = randomDifficultySpec
    ? trainerSig(activeEvent, randomDifficultySettings)
    : '';
  const randomDifficultySpecRef = useRef(randomDifficultySpec);
  randomDifficultySpecRef.current = randomDifficultySpec;
  // Unmapped retained-Real events (Ivy/Gear) use their local random provider.
  // Keep their by-steps identity in React dependencies too: the WCA source key
  // is intentionally just `unmapped|event`, so it cannot trigger regeneration.
  const byStepsSourceSignature = store?.settings.syncSeed ? '' : timerByStepsIdentity(
    activeEvent,
    scrambleSource === 'wca' && timerSupportsRealWcaScrambles(activeEvent)
      ? 'wca'
      : 'random',
    byStepsSettings,
    scramble222Mode,
  );
  const wcaSourceSettings: TimerWcaSourceSettings = store?.settings
    ?? DEFAULT_TIMER_WCA_SOURCE_SETTINGS;
  const randomOptimalOwner = activeAuthSession
    ? ownerKey(activeAuthSession.user.uid, activeAuthSession.user.wcaId)
    : '';
  const randomOptimalAvailable = canUseRandomOptimal333(
    activeEvent,
    scrambleSource,
    Boolean(activeAuthSession),
    store?.settings.syncSeed ?? null,
  );
  const randomOptimalRequested = timerMode === 1 && shouldUseRandomOptimal333(
    wcaSourceSettings.wcaUseOptimal,
    activeEvent,
    scrambleSource,
    Boolean(activeAuthSession),
    store?.settings.syncSeed ?? null,
  );
  const randomOptimalAuthPending = !store?.settings.syncSeed && timerMode === 1
    && wcaSourceSettings.wcaUseOptimal
    && activeEvent === '333'
    && scrambleSource === 'random'
    && (auth.loading || auth.busy);
  const randomOptimalKey = randomOptimalRequested
    ? `${randomOptimalOwner}|${effectiveDrillTarget
      ? `drill:${effectiveDrillTarget.type}:${effectiveDrillTarget.id}|cn:${store?.settings.cnMode ?? 'none'}`
      : randomDifficultySignature
        ? `difficulty:${randomDifficultySignature}`
        : 'normal'}`
    : '';
  const randomOptimalSource = useMemo<Optimal333Source | null>(() => {
    if (!randomOptimalRequested || !randomOptimalKey) return null;
    const target = effectiveDrillTarget;
    return {
      key: randomOptimalKey,
      generateBase: async (signal) => {
        if (target) {
          const generated = generateTimerDrillScramble(target, Math.random, storeRef.current?.settings.cnMode);
          if (generated) return generated.scramble;
          throw new Error('could not generate optimal drill base state');
        }
        const difficulty = randomDifficultySpecRef.current;
        if (difficulty) {
          prefetchMobileRandomDifficulty(difficulty);
          const status = await awaitMobileRandomDifficulty(difficulty);
          if (signal.aborted) throw new Error('optimal 3x3 generation aborted');
          if (status === 'ready') {
            const generated = peekMobileRandomDifficulty(difficulty);
            if (generated) {
              return { kind: 'ready', scramble: generated.scramble, context: generated } as const;
            }
          }
          if (status === 'empty' || status === 'rare' || status === 'error') {
            return { kind: 'unavailable', reason: status } as const;
          }
          throw new Error('random difficulty base state became idle');
        }
        const generated = await ordinaryRandom.generate({ event: activeEvent }, signal);
        if (signal.aborted) throw new Error('optimal 3x3 generation aborted');
        if (!generated.ok || generated.kind === 'manual') {
          throw new Error('could not generate optimal 3x3 base state');
        }
        return generated.scramble;
      },
      optimize: async (base, signal) => {
        const token = authSessionRef.current?.token;
        if (!token) throw new Error('optimal 3x3 requires authentication');
        try {
          return (await requestCloudOptimalScramble(base, {
            url: mobileApiUrl('/v1/scramble/optimal-solve'),
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            signal,
          })).scramble;
        } catch (error) {
          if (error instanceof CloudOptimalScrambleHttpError
            && error.status === 401
            && !signal.aborted
            && authSessionRef.current?.token === token) {
            void logoutEverywhereRef.current();
          }
          throw error;
        }
      },
    };
  }, [
    activeEvent,
    ordinaryRandom,
    effectiveDrillTarget,
    randomDifficultySignature,
    randomOptimalKey,
    randomOptimalRequested,
  ]);
  const randomOptimalSourceRef = useRef(randomOptimalSource);
  randomOptimalSourceRef.current = randomOptimalSource;
  useEffect(() => {
    if (!timerVisible || !randomOptimalSource) {
      releaseOptimal333();
      return;
    }
    prefetchOptimal333(randomOptimalSource);
    return () => releaseOptimal333();
  }, [randomOptimalKey, randomOptimalSource, timerVisible]);
  useEffect(() => {
    if (!timerVisible) {
      releaseMobileRandomDifficulty();
      return;
    }
    const spec = randomDifficultySpecRef.current;
    if (spec) prefetchMobileRandomDifficulty(spec);
    else releaseMobileRandomDifficulty();
  }, [randomDifficultySignature, timerVisible]);
  const optimalAvailable = scrambleSource === 'wca'
    ? timerWcaSupportsOptimal(timerWcaScrambleEventId(activeEvent))
    : randomOptimalAvailable;
  const activeRealSourceSpec: RealScrambleSourceSpec = {
    event: activeEvent,
    scramble222Mode,
    scramble222Type,
    ...byStepsSettings,
    ...wcaSourceSettings,
  };
  const activeRealSourceKey = realScrambleSourceKey(activeRealSourceSpec);
  const wcaSourceSignature = `${activeRealSourceKey}|unindexed:${
    wcaDifficultyCoverage === 'unindexed' ? 1 : 0
  }`;
  const solves = store ? activeTimerSolves(store, activeEvent) : [];
  const trainingSettings = store?.settings ?? normalizeTimerTrainingSettings();
  const targetMs = trainingSettings.targetMsByEvent[activeEvent] ?? null;
  const practiceChoices = useTimerPracticeChoices(store?.database.activeSessionId ?? '', activeEvent, targetMs);
  const statisticsSessions = useMemo(() => store && store.database.sessions.length > 1
    ? () => store.database.sessions.map(session => ({ session, byEvent: store.database.dataBySession[session.id] ?? {} }))
    : [], [store?.database]);
  const trainingRound = useTimerRound(solves, trainingSettings.round, `${store?.database.activeSessionId ?? ''}|${activeEvent}`);
  const sessionHistory = useTimerSessionHistory(store?.database.dataBySession[store.database.activeSessionId]);
  const netHistoryReplays = useMemo(() => timerMode === 'net' && store?.database
    ? indexNetRecordedReplays(Object.values(store.database.dataBySession)) : undefined, [timerMode, store?.database]);
  useEffect(() => { if (view !== 'history') setStatsOpen(false); }, [view]);
  const historyContext = `${store?.database.activeSessionId ?? ''}|${activeEvent}`;
  const historyDetailSolve = historyDetail?.context === historyContext
    ? solves.find((solve) => solve.id === historyDetail.solveId) ?? null
    : null;
  // Imported PLL chains record moves without a single scramble or a CFOP solve.
  const showDetailPreview = historyDetailSolve?.event !== 'pll-chain';
  const showDetailReport = showDetailPreview && Boolean(historyDetailSolve?.moves?.length);
  const historyDetailIndex = historyDetailSolve
    ? solves.findIndex((solve) => solve.id === historyDetailSolve.id)
    : -1;
  const [detailReview, setDetailReview] = useState<{
    id: string;
    snapshot: import('@cuberoot/shared/recon-ground-truth').ReconSnapshot | null;
  } | null>(null);
  const receiveDetailReview = useCallback((snapshot: import('@cuberoot/shared/recon-ground-truth').ReconSnapshot | null) => {
    if (historyDetailSolve) setDetailReview({ id: historyDetailSolve.id, snapshot });
  }, [historyDetailSolve?.id]);
  const activePrintSessionName = useMemo(() => store?.database.sessions.find(
    (session) => session.id === store.database.activeSessionId,
  )?.name, [store]);
  const solvesRef = useRef(solves);
  solvesRef.current = solves;
  const stats = useMemo(() => timerSessionSummary(solves, activeEvent), [activeEvent, solves]);
  const trainingStatistics = useMemo(() => timerTrainingSummaries(solves, activeEvent, trainingSettings.trainingStartMode),
    [solves, activeEvent, trainingSettings.trainingStartMode]);
  const historyMoveTargets = useMemo(() => store
    ? timerHistoryMoveTargets(store.database.sessions, store.database.activeSessionId)
    : [], [store]);
  const eventPickerGroups = useMemo<readonly TimerPuzzlePickerGroup[]>(() => (
    TIMER_EVENT_PICKER_GROUPS.map((group) => ({
      id: group.id,
      label: [group.nameEn, group.nameZh][Number(language === 'zh')],
      items: group.items.map((item) => ({
        id: item.id,
        label: [item.nameEn, item.nameZh][Number(language === 'zh')],
        iconClass: item.iconClass,
        textLabel: item.textLabel,
      })),
    }))
  ), [language]);
  const scramble222Labels = useMemo<TimerScramble222Labels>(() => ({
    modeAriaLabel: SCRAMBLE_222_UI_LABELS.modeAriaLabel[language],
    modeLabel: SCRAMBLE_222_UI_LABELS.modeLabel[language],
    optimal: SCRAMBLE_222_UI_LABELS.optimal[language],
    type: SCRAMBLE_222_UI_LABELS.type[language],
    typeAriaLabel: SCRAMBLE_222_UI_LABELS.typeAriaLabel[language],
    typeOptions: Object.fromEntries(
      SCRAMBLE_222_TYPE_CATALOG.map((item) => [item.id, item.label[language]]),
    ) as Record<Scramble222Type, string>,
    wca11Move: SCRAMBLE_222_UI_LABELS.wca11Move[language],
  }), [language]);
  const byStepsLabels = useMemo<TimerByStepsLabels>(() => ({
    on: { zh: '开启', en: 'On' }[language],
    off: { zh: '关闭', en: 'Off' }[language],
    bySteps: TIMER_BY_STEPS_UI_LABELS.bySteps[language],
    byStepsAriaLabel: TIMER_BY_STEPS_UI_LABELS.byStepsAriaLabel[language],
    metricAriaLabel: TIMER_BY_STEPS_UI_LABELS.metricAriaLabel[language],
    metricOptions: Object.fromEntries(
      Object.values(STEP_METRICS).flatMap((metrics) => (
        metrics.map((metric) => [metric.key, metric[language]] as const)
      )),
    ),
    stepRangeAriaLabel: TIMER_BY_STEPS_UI_LABELS.stepRangeAriaLabel[language],
  }), [language]);
  const wcaSourceLabels = useMemo<TimerWcaSourceLabels>(() => ({
    all: copy.all,
    clearCompetition: copy.clearCompetition,
    comp: copy.competition,
    competitionListFailed: copy.competitionListFailed,
    competitionListLoading: copy.competitionListLoading,
    competitionSearch: copy.searchCompetition,
    competitionScramblesFailed: copy.competitionScramblesFailed,
    competitionScramblesLoading: copy.competitionScramblesLoading,
    date: copy.date,
    dateRange: copy.dateRange,
    group: copy.group,
    groupOption: (group) => copy.groupOption(group),
    noEventScrambles: copy.noEventScrambles,
    noMatchingCompetitions: copy.noMatchingCompetitions,
    retry: copy.retry,
    round: copy.round,
    sourceMode: copy.realScrambleRange,
  }), [copy]);
  const wcaDifficultyLabels = useMemo<TimerWcaDifficultyLabels>(() => ({
    colorSubsetAriaLabel: copy.colorSubset,
    difficulty: copy.difficulty,
    difficultyAriaLabel: copy.difficultyFilter,
    merge: copy.merge,
    mergeAriaLabel: copy.mergeAriaLabel,
    mergeHelp: copy.mergeHelp,
    methodAriaLabel: copy.method,
    methodLabel: (key) => variantLabel(key, language === 'zh'),
    rangeAriaLabel: copy.stepRange,
    scrambleLengthRangeAriaLabel: copy.scrambleLengthRange,
    stageAriaLabel: copy.stage,
    stageLabel: (key) => stageLabel(key, language === 'zh'),
    unindexedCompetition: copy.unindexedCompetition,
  }), [copy, language]);
  const wcaProgressLabels = useMemo(
    () => timerWcaScrambleProgressLabels(language),
    [language],
  );
  const manualEntryLabels = useMemo(() => timerManualEntryCopy(language), [language]);
  const dateRangeLabels = useMemo(() => dateRangeInputLabels(language), [language]);
  const sessionLabels = useMemo(() => timerSessionSwitcherLabels(language), [language]);
  const rollingPickerLabels = useMemo<TimerRollingStatsPickerLabels>(() => ({
    changeColumn: copy.statsChangeColumn,
    clear: copy.clear,
    customPlaceholder: copy.statsCustomPlaceholder,
    customSize: copy.statsCustomSize,
    replace: copy.replace,
  }), [copy]);
  const wcaSourceAdapter = useMemo<TimerWcaSourceDataAdapter>(() => ({
    loadCompetitions: () => loadMobileWcaCompetitions(language),
    loadCompetitionScrambles: (competitionId, signal) => (
      loadMobileWcaCompetitionScrambles(competitionId, fetch, signal)
    ),
  }), [language]);
  const activeEventRef = useRef(activeEvent);
  const ivyModeRef = useRef(ivyMode);
  ivyModeRef.current = ivyMode;
  const scramble222ModeRef = useRef<Scramble222Mode>(scramble222Mode);
  const scramble222TypeRef = useRef<Scramble222Type>(scramble222Type);
  const byStepsSettingsRef = useRef<TimerByStepsSettings>(byStepsSettings);
  const randomDifficultySettingsRef = useRef<TimerRandomDifficultySettings>(
    randomDifficultySettings,
  );
  const scrambleSourceRef = useRef(scrambleSource);
  const manualScramblesRef = useRef(manualScrambles);
  const [manualSourceInitialRevision] = useState(() => createTimerSourceRevision(
    globalThis.crypto.randomUUID(),
    manualScrambles,
  ));
  const manualSourceRevisionRef = useRef(manualSourceInitialRevision);
  const battleSourceSettings = normalizeTimerWcaSourceSettings({
    wcaScrambleMode: wcaSourceSettings.wcaScrambleMode, wcaComp: wcaSourceSettings.wcaComp,
    wcaCompName: wcaSourceSettings.wcaCompName, wcaRound: wcaSourceSettings.wcaRound,
    wcaGroup: wcaSourceSettings.wcaGroup, wcaDateFrom: wcaSourceSettings.wcaDateFrom,
    wcaDateTo: wcaSourceSettings.wcaDateTo, wcaUseOptimal: wcaSourceSettings.wcaUseOptimal,
  });
  const battleSourceKey = JSON.stringify([scrambleSource === 'wca', battleSourceSettings]);
  const battleScrambleProvider = useMemo(() => createInstalledBattleScrambleProvider(
    scrambleSource === 'wca' ? 'wca' : 'random', battleSourceSettings,
  // Only the source specification changes the provider, not unrelated settings or renders.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [battleSourceKey]);
  const wcaSourceSettingsRef = useRef<TimerWcaSourceSettings>(wcaSourceSettings);
  const manualCursorRef = useRef(0);
  const manualQueueKey = useRef<string | null>(null);
  const storeSnapshotGateRef = useRef(new LatestSnapshotGate<TimerStoreData>());
  activeEventRef.current = activeEvent;
  scramble222ModeRef.current = scramble222Mode;
  scramble222TypeRef.current = scramble222Type;
  byStepsSettingsRef.current = byStepsSettings;
  randomDifficultySettingsRef.current = randomDifficultySettings;
  scrambleSourceRef.current = scrambleSource;
  manualScramblesRef.current = manualScrambles;
  wcaSourceSettingsRef.current = wcaSourceSettings;
  // Native and keyboard handlers must keep targeting the visible screen
  // while a transition waits for a lazily loaded timer mode.
  useLayoutEffect(() => {
    viewRef.current = view;
    timerModeRef.current = timerMode;
  }, [view, timerMode]);
  battleModeActiveRef.current = battleModeActive;
  openOverlayRef.current = openOverlay;
  manualEntryOpenRef.current = manualEntryOpen;
  fullscreenRef.current = fullscreen;

  const beginTimerContextMutation = useCallback((): boolean => {
    if (timerContextMutationBusyRef.current) return false;
    timerContextMutationBusyRef.current = true;
    setTimerContextMutationBusy(true);
    return true;
  }, []);

  const endTimerContextMutation = useCallback(() => {
    timerContextMutationBusyRef.current = false;
    setTimerContextMutationBusy(false);
  }, []);

  const applyStoreSnapshot = useCallback((data: TimerStoreData) => {
    if (storeRef.current?.database.activeSessionId !== data.database.activeSessionId) {
      setOfflineSourceSession(null);
      const saved = data.database.sessions.find(item => item.id === data.database.activeSessionId)?.scrambleSettings;
      if (saved) {
        scrambleSourceRef.current = saved.scrambleSource;
        setScrambleSource(saved.scrambleSource);
      }
      manualCursorRef.current = 0;
    }
    keymapRef.current = resolveKeymap(data.settings.keymap);
    activeEventRef.current = data.settings.event;
    scramble222ModeRef.current = data.settings.scramble222Mode;
    scramble222TypeRef.current = data.settings.scramble222Type;
    byStepsSettingsRef.current = {
      genByStepsOn: data.settings.genByStepsOn,
      genStepsMetric: data.settings.genStepsMetric,
      genSteps: data.settings.genSteps,
    };
    randomDifficultySettingsRef.current = normalizeTimerRandomDifficultySettings(data.settings);
    manualSourceRevisionRef.current = advanceTimerSourceRevision(
      manualSourceRevisionRef.current,
      data.settings.manualScrambles,
    );
    manualScramblesRef.current = data.settings.manualScrambles;
    wcaSourceSettingsRef.current = data.settings;
    storeRef.current = data;
    setStore(data);
    // Migrate old timer preferences once; subsequent timer snapshots cannot
    // overwrite the App-level appearance (including after imports/sign-in).
    if (!appearanceRef.current) {
      const next = installedAppearance(readAppearancePreferences({ theme: data.settings.theme, locale: data.settings.language }));
      // Persist the migration before a timer backup can change its legacy fields.
      // A restricted storage context must still be able to open the timer.
      try { persistAppearancePreferences(next); } catch { /* This visit keeps the recovered preferences. */ }
      appearanceRef.current = next;
      setAppearance(next);
      applyAppearancePreferences(next);
    }
  }, []);

  const realSpecFor = useCallback((event: EventId): RealScrambleSourceSpec => ({
    event,
    scramble222Mode: scramble222ModeRef.current,
    scramble222Type: scramble222TypeRef.current,
    ...byStepsSettingsRef.current,
    ...wcaSourceSettingsRef.current,
  }), []);

  const scrambleIdentityFor = useCallback((source: ScrambleSource, event: EventId): string => {
    const seed = storeRef.current?.settings;
    const notation = event === 'ivy' ? ivyModeRef.current : undefined;
    if (seed?.syncSeed && event !== 'custom' && source !== 'manual' && (source !== 'wca' || !timerSupportsRealWcaScrambles(event))) {
      return JSON.stringify(['seed', source, event, seed.syncSeed, seed.syncSeedRevision, seed.cnMode,
        scramble222ModeRef.current, scramble222TypeRef.current, seed.ollSubset, seed.pllSubset, timerEventSupportsDrill(event) ? drillTargetRef.current : null, ...(notation ? [notation] : [])]);
    }
    const withGenerationOptions = (identity: string) => {
      if (notation) identity += '|ivy:' + notation;
      if (event === 'oll' || event === 'pll') identity += JSON.stringify(storeRef.current?.settings[event === 'oll' ? 'ollSubset' : 'pllSubset']);
      const target = source !== 'manual' && timerEventSupportsDrill(event)
        ? drillTargetRef.current
        : null;
      const difficultyIdentity = timerModeRef.current === 1 && source === 'random' && !target
        ? trainerSig(event, randomDifficultySettingsRef.current)
        : '';
      if (target || (isCnEligible(event) && !difficultyIdentity)) identity += `|cn:${seed?.cnMode ?? 'none'}`;
      const drillIdentity = target
        ? `${identity}|drill:${target.type}:${target.id}`
        : difficultyIdentity
          ? `${identity}|difficulty:${difficultyIdentity}`
          : identity;
      if (source === 'random' && event === '333' && randomOptimalAuthPending) {
        return `${drillIdentity}|optimal:auth-pending`;
      }
      return source === 'random' && event === '333' && randomOptimalRequested
        ? `${drillIdentity}|optimal:${randomOptimalKey}`
        : drillIdentity;
    };
    if (source === 'wca') return withGenerationOptions(`wca|${realScrambleSourceKey(realSpecFor(event))}`);
    if (source === 'manual') {
      return timerManualSourceIdentity(event, manualSourceRevisionRef.current);
    }
    if (event === '222') {
      return withGenerationOptions(`random|222|${scramble222ModeRef.current}|${scramble222TypeRef.current}|${
        scramble222TypeRef.current === 'full'
          ? timerByStepsIdentity('222', 'random', byStepsSettingsRef.current, scramble222ModeRef.current)
          : ''
      }`);
    }
    const hasHigherPriorityGenerator = timerEventSupportsDrill(event) && drillTargetRef.current
      ? true
      : timerModeRef.current === 1
        && trainerSig(event, randomDifficultySettingsRef.current).length > 0;
    return withGenerationOptions(`random|${event}|${hasHigherPriorityGenerator
      ? ''
      : timerByStepsIdentity(event, 'random', byStepsSettingsRef.current)}`);
  }, [randomOptimalAuthPending, randomOptimalKey, randomOptimalRequested, realSpecFor]);

  type CubeTicket = SmartCubeSoloTimerContext & { entry: MobileScrambleHistoryEntry };
  const trainingRef = useRef<MultiCubeTrainingController<CubeTicket, InstalledSmartCubeMoveMetadata> | null>(null);
  const [training, setTraining] = useState<MultiCubeTrainingSnapshot<CubeTicket> | null>(null);
  const [scramblers, setScramblers] = useState(1);
  const [soloGuidance, setSmartCubeGuidance] = useState<SmartCubeGuidanceState>({
    correctionActive: false, hint: null, match: null,
  });
  const preparing = training?.cubes.find(cube => cube.id === training.scrambleId);
  const smartCubeGuidance = training ? preparing?.guidance ?? { correctionActive: false, hint: null, match: null } : soloGuidance;
  const writeScrambleHistory = useCallback((next: ScrambleHistory<MobileScrambleHistoryEntry>) => {
    scrambleHistoryRef.current = next;
    setScrambleHistory(next);
  }, []);

  const applyScrambleHistory = useCallback((next: ScrambleHistory<MobileScrambleHistoryEntry>) => {
    // A displayed-slot change is an attempt boundary. Match Web by cancelling
    // every pre-run phase before a later pointer/key release can start another
    // history entry.
    if (!trainingRef.current) cancelTimerArmRef.current();
    writeScrambleHistory(next);
  }, [writeScrambleHistory]);

  const replaceScrambleHistoryEntry = useCallback((
    id: number,
    sourceIdentity: string,
    patch: Partial<Pick<
      MobileScrambleHistoryEntry,
      'seedRequest' | 'availability' | 'caseId' | 'currentReal' | 'failure' | 'scramble' | 'sourceSnapshot' | 'trainerMeta'
    >>,
  ): boolean => {
    const current = scrambleHistoryRef.current;
    const next = replaceMobileScrambleHistoryEntry(current, id, sourceIdentity, patch);
    if (next === current) return false;
    writeScrambleHistory(next);
    return true;
  }, [writeScrambleHistory]);

  const currentScrambleEntry = scrambleHistory.list[scrambleHistory.idx] ?? null;
  const scramble = currentScrambleEntry?.scramble ?? '';
  const currentReal = currentScrambleEntry?.currentReal ?? null;
  // Printing still includes the source when the on-screen flag is hidden.
  const hiddenSourceId = store?.settings.soloLayout.hideCompetitionInfo && scrambleSource === 'wca'
    ? currentReal?.competitionId : undefined;
  useEffect(() => {
    if (hiddenSourceId && language === 'zh') void loadMobileWcaNames();
  }, [hiddenSourceId, language]);
  const scrambleAvailability = currentScrambleEntry?.availability ?? 'loading';
  const currentWcaMarkKey = useMemo<TimerWcaScrambleMarkKey | null>(() => (
    currentReal && scrambleSource === 'wca'
      ? timerWcaScrambleMarkKeyFromSlot(currentReal)
      : null
  ), [currentReal, scrambleSource]);
  const currentWcaMarkIdentity = useMemo(() => currentWcaMarkKey
    ? timerWcaScrambleMarkKeyIdentity(currentWcaMarkKey)
    : null, [currentWcaMarkKey]);
  const currentWcaMarks = currentWcaMarkIdentity
    ? wcaMarksCacheRef.current.get(currentWcaMarkIdentity)
    : undefined;
  const currentWcaOwnerKey = auth.session
    ? ownerKey(auth.session.user.uid, auth.session.user.wcaId)
    : '';
  const currentWcaMarked = Boolean(currentWcaOwnerKey && currentWcaMarks?.marks.some(
    (mark) => mark.wcaId === currentWcaOwnerKey,
  ));
  const currentRealProgress = currentReal
    && scrambleSource === 'wca'
    && currentScrambleEntry?.sourceIdentity === `wca|${activeRealSourceKey}`
    && isAllTimeRealScrambleDateSource(activeRealSourceSpec)
    ? mobileWcaPool.wcaPoolProgress(realSpecToWcaSource(activeRealSourceSpec))
    : null;

  const loadWcaMarks = useCallback(async (
    key: TimerWcaScrambleMarkKey,
    refresh = false,
  ): Promise<TimerWcaScrambleMarksResponse> => {
    const identity = timerWcaScrambleMarkKeyIdentity(key);
    if (!refresh) {
      const cached = wcaMarksCacheRef.current.get(identity);
      if (cached) return cached;
    }
    const pending = wcaMarksRequestsRef.current.get(identity);
    if (pending) {
      const result = await pending;
      if (!refresh) return result;
    }
    const request = fetchTimerWcaScrambleMarks(key, {
      apiBase: mobileApiUrl(''),
      fetcher: (input, init) => fetch(input, init),
    });
    wcaMarksRequestsRef.current.set(identity, request);
    try {
      const result = await request;
      wcaMarksCacheRef.current.set(identity, result);
      refreshWcaMarks((revision) => revision + 1);
      return result;
    } finally {
      if (wcaMarksRequestsRef.current.get(identity) === request) {
        wcaMarksRequestsRef.current.delete(identity);
      }
    }
  }, []);

  useEffect(() => {
    if (!currentWcaMarkKey || !currentWcaMarkIdentity) return;
    const timerId = window.setTimeout(() => {
      void loadWcaMarks(currentWcaMarkKey).catch(() => undefined);
    }, 400);
    return () => window.clearTimeout(timerId);
  }, [currentWcaMarkIdentity, currentWcaMarkKey, loadWcaMarks]);

  const generateRandomScramble = useCallback((
    entry: MobileScrambleHistoryEntry,
    requestId: number,
  ) => {
    const controller = randomScrambleGateRef.current.begin();
    const { event, source: expectedSource } = entry;
    // The shared generators always produce RLDB. Convert once, before history,
    // so the seed sequence stays identical to the web implementation.
    const formatGenerated = event === 'ivy' && ivyModeRef.current === 'rlub'
      ? ivyScrambleToRlub : (text: string) => text;
    const ticket = timerSeedTicket(storeRef.current?.settings ?? {});
    if (ticket && event !== 'custom') {
      const request: TimerSeedRequest = entry.seedRequest ?? {
        ticket, event, cnMode: storeRef.current?.settings.cnMode,
        trainerCaseIds: event === 'oll' ? storeRef.current?.settings.ollSubset : event === 'pll' ? storeRef.current?.settings.pllSubset : undefined,
        scramble222Mode: scramble222ModeRef.current, scramble222Type: scramble222TypeRef.current,
        drill: timerEventSupportsDrill(event) ? drillTargetRef.current : null,
      };
      replaceScrambleHistoryEntry(entry.id, entry.sourceIdentity, { seedRequest: request });
      const current = () => !controller.signal.aborted && requestId === scrambleRequestRef.current
        && activeEventRef.current === event && scrambleSourceRef.current === expectedSource
        && scrambleIdentityFor(expectedSource, event) === entry.sourceIdentity
        && scrambleHistoryRef.current.list[scrambleHistoryRef.current.idx]?.id === entry.id;
      void nextSeededScramble(request, controller.signal).then(async result => {
        if (!current()) return;
        const scramble = formatGenerated(result.scramble);
        if (!beginTimerContextMutation()) throw new Error('Timer busy');
        const revision = storeSnapshotGateRef.current.beginMutation();
        try {
          const data = await repository.commitSeed(request.ticket, current);
          if (!storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot)) {
            const latest = storeRef.current;
            if (latest) applyStoreSnapshot({ ...latest, settings: mergeTimerSeedProgress(latest.settings, data.settings) });
          }
          if (current()) replaceScrambleHistoryEntry(entry.id, entry.sourceIdentity, {
            availability: 'ready', failure: null, currentReal: null,
            scramble, caseId: result.caseId,
          });
        } finally { endTimerContextMutation(); }
      }).catch(() => {
        if (current()) replaceScrambleHistoryEntry(entry.id, entry.sourceIdentity, {
          availability: 'error', failure: { kind: 'generation', code: 'generation-failed', retryable: true },
        });
      }).finally(() => randomScrambleGateRef.current.finish(controller));
      return;
    }
    const requested222Mode = scramble222ModeRef.current;
    const requested222Type = scramble222TypeRef.current;
    const requestedBySteps = normalizeTimerByStepsSettings(
      event,
      'random',
      byStepsSettingsRef.current,
    );
    const requestedIdentity = entry.sourceIdentity;
    const use222BySteps = event === '222'
      && requested222Type === 'full'
      && requestedBySteps.genByStepsOn;
    const stepPuzzle = stepPuzzleOf(event);
    const non222ByStepsEvent: TimerNon222StepPuzzle | null = requestedBySteps.genByStepsOn
      && stepPuzzle
      && stepPuzzle !== '222'
      ? stepPuzzle
      : null;
    const request = {
      event,
      scramble222Mode: requested222Mode,
      scramble222Type: requested222Type,
      trainerCaseIds: event === 'oll' ? storeRef.current?.settings.ollSubset : event === 'pll' ? storeRef.current?.settings.pllSubset : undefined,
      cnMode: use222BySteps || non222ByStepsEvent ? 'none' : storeRef.current?.settings.cnMode,
    } as const;
    const specialistDependencies = (event === '222' && (requested222Type !== 'full' || use222BySteps))
      || non222ByStepsEvent !== null

      ? {
          generateCubingScramble: non222ByStepsEvent
            ? (_cubingEventId: string, requestedEvent: EventId): Promise<string> => {
                if (requestedEvent !== non222ByStepsEvent) {
                  return Promise.reject(new Error('invalid by-steps cubing request'));
                }
                return nextMobileNon222ByStepsScramble(
                  non222ByStepsEvent,
                  requestedBySteps,
                  controller.signal,
                );
              }
            : undefined,
          generateSharedScramble: (
            provider: TimerHostSharedScrambleProviderId,
            requestedEvent: EventId,
          ): Promise<string> => {
            if (provider === 'small-puzzle-random-state' && non222ByStepsEvent) {
              if (requestedEvent !== non222ByStepsEvent) {
                return Promise.reject(new Error('invalid by-steps small-puzzle request'));
              }
              return nextMobileNon222ByStepsScramble(
                non222ByStepsEvent,
                requestedBySteps,
                controller.signal,
              );
            }
            if (provider !== 'wca-pocket' || requestedEvent !== '222') {
              return Promise.reject(new Error('invalid 2x2 specialist provider request'));
            }
            return requested222Type === 'full'
              ? nextMobileCube222ByStepsScramble(requestedBySteps, requested222Mode, controller.signal)
              : nextMobileCube222SpecialScramble(requested222Type, controller.signal);
          },
        }
      : undefined;
    const pending = specialistDependencies
      ? generateTimerScramble(request, specialistDependencies)
      : ordinaryRandom.next(request, controller.signal);
    void pending.then((result) => {
      if (controller.signal.aborted
        || requestId !== scrambleRequestRef.current
        || activeEventRef.current !== event
        || scrambleSourceRef.current !== expectedSource
        || scrambleIdentityFor(expectedSource, event) !== requestedIdentity) return;
      if (!result.ok) {
        replaceScrambleHistoryEntry(entry.id, requestedIdentity, {
          availability: result.code === 'unsupported-event' ? 'unsupported' : 'error',
          failure: { kind: 'generation', code: result.code, retryable: result.retryable },
        });
        return;
      }
      if (result.kind === 'manual') {
        // Custom has an intentionally empty user-supplied slot on Web for
        // both Random and retained-WCA. It is ready, not unsupported.
        replaceScrambleHistoryEntry(entry.id, requestedIdentity, {
          availability: 'ready',
          caseId: null,
          currentReal: null,
          failure: null,
          scramble: '',
        });
        return;
      }
      replaceScrambleHistoryEntry(entry.id, requestedIdentity, {
        availability: 'ready',
        caseId: timerTracksTrainerCase(event) ? result.metadata?.caseId ?? null : null,
        currentReal: null,
        failure: null,
        scramble: formatGenerated(result.scramble),
      });
    }).catch(() => {
      if (!controller.signal.aborted
        && requestId === scrambleRequestRef.current
        && activeEventRef.current === event
        && scrambleSourceRef.current === expectedSource
        && scrambleIdentityFor(expectedSource, event) === requestedIdentity) {
        replaceScrambleHistoryEntry(entry.id, requestedIdentity, {
          availability: 'error',
          failure: { kind: 'generation', code: 'generation-failed', retryable: true },
        });
      }
    }).finally(() => {
      randomScrambleGateRef.current.finish(controller);
    });
  }, [ordinaryRandom, replaceScrambleHistoryEntry, scrambleIdentityFor, applyStoreSnapshot, beginTimerContextMutation, endTimerContextMutation]);

  const fillScrambleHistoryEntry = useCallback((entry: MobileScrambleHistoryEntry) => {
    activeRealWaiterRef.current?.cancel();
    const liveEntry = scrambleHistoryRef.current.list.find((candidate) => (
      candidate.id === entry.id && candidate.sourceIdentity === entry.sourceIdentity
    ));
    if (!liveEntry || (entry.availability !== 'loading' && liveEntry.availability === 'loading')) return;
    const { event, source, sourceIdentity } = liveEntry;
    const retryingOptimal = liveEntry.failure?.kind === 'optimal';
    const retryingTrainer = liveEntry.failure?.kind === 'trainer';
    if (sourceIdentity !== scrambleIdentityFor(source, event)) return;
    randomScrambleGateRef.current.cancel();
    const requestId = ++scrambleRequestRef.current;
    replaceScrambleHistoryEntry(liveEntry.id, sourceIdentity, {
      availability: 'loading',
      failure: null,
    });

    if (source === 'manual') {
      const taken = takeManualScramble(
        parseManualScrambleQueue(manualScramblesRef.current),
        manualCursorRef.current,
      );
      manualCursorRef.current = taken.nextCursor;
      replaceScrambleHistoryEntry(liveEntry.id, sourceIdentity, {
        availability: 'ready',
        caseId: null,
        currentReal: null,
        failure: null,
        scramble: taken.scramble,
      });
      return;
    }
    if (storeRef.current?.settings.syncSeed && (source === 'random' || !timerSupportsRealWcaScrambles(event))) {
      generateRandomScramble(liveEntry, requestId);
      return;
    }
    if (source === 'random' && offlineSourceSession === storeRef.current?.database.activeSessionId) {
      generateRandomScramble(liveEntry, requestId);
      return;
    }
    if (source === 'random' && event === '333' && randomOptimalAuthPending) return;
    const optimalSource = source === 'random' && event === '333'
      ? randomOptimalSourceRef.current
      : null;
    if (optimalSource) {
      const target = drillTargetRef.current;
      const difficulty = randomDifficultySpecRef.current;
      if (retryingTrainer && difficulty) {
        retryMobileRandomDifficulty(difficulty);
        retryOptimal333(optimalSource);
      }
      if (retryingOptimal) retryOptimal333(optimalSource);
      void awaitOptimal333(optimalSource).then((status) => {
        if (requestId !== scrambleRequestRef.current
          || activeEventRef.current !== event
          || scrambleSourceRef.current !== source
          || scrambleIdentityFor(source, event) !== sourceIdentity) return;
        if (status === 'base-empty' || status === 'base-rare' || status === 'base-error') {
          const reason = status === 'base-empty'
            ? 'empty'
            : status === 'base-rare' ? 'rare' : 'error';
          replaceScrambleHistoryEntry(liveEntry.id, sourceIdentity, {
            availability: reason === 'error' ? 'error' : 'empty',
            failure: { kind: 'trainer', reason },
          });
          return;
        }
        if (status !== 'ready') {
          if (status === 'idle') return;
          replaceScrambleHistoryEntry(liveEntry.id, sourceIdentity, {
            availability: 'error',
            failure: { kind: 'optimal' },
          });
          return;
        }
        const optimal = peekOptimal333Result(optimalSource);
        if (!optimal) {
          replaceScrambleHistoryEntry(liveEntry.id, sourceIdentity, {
            availability: 'error',
            failure: { kind: 'optimal' },
          });
          return;
        }
        const trainerResult = optimal.context as TimerRandomDifficultyResult | undefined;
        replaceScrambleHistoryEntry(liveEntry.id, sourceIdentity, {
          availability: 'ready',
          caseId: target && event === target.type ? target.id : null,
          currentReal: null,
          failure: null,
          scramble: optimal.scramble,
          trainerMeta: trainerResult ? {
            spec: trainerResult.spec,
            depth: trainerResult.depth,
            state: trainerResult.state,
          } : null,
          sourceSnapshot: {
            kind: 'random',
            identity: target
              ? `random|333|optimal|drill:${target.type}:${target.id}`
              : trainerResult
                ? `random|333|optimal|difficulty:${trainerSig(
                    event,
                    randomDifficultySettingsRef.current,
                  )}`
                : 'random|333|optimal',
          },
        });
      });
      return;
    }
    const target = timerEventSupportsDrill(event) ? drillTargetRef.current : null;
    if (target) {
      const generated = generateTimerDrillScramble(target, Math.random, storeRef.current?.settings.cnMode);
      replaceScrambleHistoryEntry(liveEntry.id, sourceIdentity, generated ? {
        availability: 'ready',
        caseId: event === target.type ? generated.targetCase : null,
        currentReal: null,
        failure: null,
        scramble: generated.scramble,
        sourceSnapshot: {
          kind: 'random',
          identity: `drill|${event}|${target.type}:${target.id}`,
        },
      } : {
        availability: 'error',
        failure: { kind: 'generation', code: 'generation-failed', retryable: false },
      });
      return;
    }
    if (source === 'random') {
      const difficulty = timerModeRef.current === 1
        ? trainerSpecOf(event, randomDifficultySettingsRef.current)
        : null;
      if (difficulty) {
        if (retryingTrainer) retryMobileRandomDifficulty(difficulty);
        prefetchMobileRandomDifficulty(difficulty);
        void awaitMobileRandomDifficulty(difficulty).then((status) => {
          if (requestId !== scrambleRequestRef.current
            || activeEventRef.current !== event
            || scrambleSourceRef.current !== source
            || scrambleIdentityFor(source, event) !== sourceIdentity) return;
          if (status !== 'ready') {
            if (status === 'idle' || status === 'working') return;
            replaceScrambleHistoryEntry(liveEntry.id, sourceIdentity, {
              availability: status === 'error' ? 'error' : 'empty',
              failure: {
                kind: 'trainer',
                reason: status === 'error' ? 'error' : status,
              },
            });
            return;
          }
          const generated = peekMobileRandomDifficulty(difficulty);
          if (!generated) return;
          replaceScrambleHistoryEntry(liveEntry.id, sourceIdentity, {
            availability: 'ready',
            caseId: null,
            currentReal: null,
            failure: null,
            scramble: generated.scramble,
            trainerMeta: {
              spec: generated.spec,
              depth: generated.depth,
              state: generated.state,
            },
            sourceSnapshot: {
              kind: 'random',
              identity: `random|${event}|difficulty:${trainerSig(
                event,
                randomDifficultySettingsRef.current,
              )}`,
            },
          });
        });
        return;
      }
      generateRandomScramble(liveEntry, requestId);
      return;
    }

    // A restored event may reach generation before source normalization runs.
    // Unsupported real sources use the event's own provider during that handoff.
    if (!timerSupportsRealWcaScrambles(event)) {
      generateRandomScramble(liveEntry, requestId);
      return;
    }

    const realSpec = normalizeRealScrambleSourceSpec(realSpecFor(event));
    const sourceKey = realScrambleSourceKey(realSpec);
    const requestedIdentity = sourceIdentity;
    const poolSpec = realSpecToWcaSource(realSpec);
    const activate = (next: RealScramble) => {
      refreshRealProgress((revision) => revision + 1);
      replaceScrambleHistoryEntry(liveEntry.id, requestedIdentity, {
        availability: 'ready',
        caseId: null,
        currentReal: next,
        failure: null,
        scramble: next.scramble,
        sourceSnapshot: {
          kind: 'wca',
          identity: timerWcaCompetitionScrambleSlotIdentity(next),
        },
      });
    };
    const next = mobileWcaPool.peekWcaRow(poolSpec);
    if (next) { activate(wcaRowToReal(next)); return; }
    // An offline session can use locally cached rows, but must not wait on the network.
    if (navigator.onLine === false || networkRef.current === 'offline') {
      setOfflineSourceSession(storeRef.current?.database.activeSessionId ?? null);
      changeScrambleSource('random');
      return;
    }
    const retry = mobileWcaPool.startNext(poolSpec);
    activeRealWaiterRef.current?.cancel();
    activeRealWaiterRef.current = retry;
    void retry.result.then((outcome) => {
      if (requestId !== scrambleRequestRef.current
        || activeEventRef.current !== event
        || scrambleSourceRef.current !== 'wca'
        || realScrambleSourceKey(realSpecFor(activeEventRef.current)) !== sourceKey) return;
      if (outcome.kind === 'cancelled') return;
      if (outcome.kind === 'confirmed-empty') {
        replaceScrambleHistoryEntry(liveEntry.id, requestedIdentity, {
          availability: 'empty',
          failure: { kind: 'real-empty' },
        });
        return;
      }
      if (outcome.kind === 'exhausted') {
        replaceScrambleHistoryEntry(liveEntry.id, requestedIdentity, {
          availability: 'error',
          failure: { kind: 'real-exhausted' },
        });
        return;
      }
      activate(wcaRowToReal(outcome.value));
    }).catch(() => {
      if (requestId === scrambleRequestRef.current
        && activeEventRef.current === event
        && scrambleSourceRef.current === 'wca'
        && realScrambleSourceKey(realSpecFor(activeEventRef.current)) === sourceKey) {
        replaceScrambleHistoryEntry(liveEntry.id, requestedIdentity, {
          availability: 'error',
          failure: { kind: 'real-exhausted' },
        });
      }
    });
  }, [
    offlineSourceSession,
    generateRandomScramble,
    realSpecFor,
    replaceScrambleHistoryEntry,
    randomOptimalAuthPending,
    scrambleIdentityFor,
  ]);

  const nextScramble = useCallback((
    source: ScrambleSource,
    event: EventId,
    historyMode: 'push' | 'reset' = 'push',
  ) => {
    const sourceIdentity = scrambleIdentityFor(source, event);
    const entry = createMobileScrambleHistoryEntry(event, source, sourceIdentity);
    applyScrambleHistory(historyMode === 'reset'
      ? { list: [entry], idx: 0 }
      : histPush(scrambleHistoryRef.current, entry));
    fillScrambleHistoryEntry(entry);
  }, [applyScrambleHistory, fillScrambleHistoryEntry, scrambleIdentityFor]);

  const activeScrambleIdentity = scrambleIdentityFor(scrambleSource, activeEvent);

  useEffect(() => {
    if (!storeLoaded) return;
    // A settings refresh must not consume the next line of an unchanged queue.
    const key = scrambleSource === 'manual' ? JSON.stringify([store?.database.activeSessionId, activeEvent, manualScrambles]) : null;
    if (key && manualQueueKey.current === key && scrambleHistoryRef.current.list.length) return;
    if (key !== manualQueueKey.current) manualCursorRef.current = 0;
    manualQueueKey.current = key;
    ordinaryRandom.reset();
    activeRealWaiterRef.current?.cancel();
    mobileWcaPool.cancelSource();
    nextScramble(scrambleSource, activeEvent, 'reset');
  }, [
    activeEvent,
    activeScrambleIdentity,
    store?.database.activeSessionId,
    ordinaryRandom,
    byStepsSourceSignature,
    manualScrambles,
    nextScramble,
    realSpecFor,
    scramble222Mode,
    scramble222Type,
    scrambleSource,
    storeLoaded,
    wcaSourceSignature,
  ]);

  useEffect(() => {
    // Battle training invalidates the solo slot. Returning to the same
    // event and source does not trigger the source-change effect above.
    if (timerMode === 1 && !practice && storeLoaded && !timerContextMutationBusy
      && !scrambleHistoryRef.current.list.length) nextScramble(scrambleSource, activeEvent, 'reset');
  }, [timerMode, practice, storeLoaded, timerContextMutationBusy, nextScramble, scrambleSource, activeEvent]);

  useEffect(() => {
    const previousView = previousTimerWorkViewRef.current;
    previousTimerWorkViewRef.current = view;
    if (previousView === 'timer' || view !== 'timer') return;
    const entry = scrambleHistoryRef.current.list[scrambleHistoryRef.current.idx];
    if (entry?.availability === 'loading') fillScrambleHistoryEntry(entry);
  }, [fillScrambleHistoryEntry, view]);

  useEffect(() => () => {
    randomScrambleGateRef.current.cancel();
    activeRealWaiterRef.current?.cancel();
    mobileWcaPool.cancelSource();
  }, []);

  const canSwitchScramble = useCallback(() => {
    return !timerContextMutationBusyRef.current
      && timerCanSwitchScramble(timerPhaseRef.current);
  }, []);

  const displayScrambleHistory = useCallback((
    next: ScrambleHistory<MobileScrambleHistoryEntry>,
  ) => {
    const plan = planMobileScrambleHistoryDisplay(next);
    applyScrambleHistory(plan.history);
    // Only the visible slot owns an async generator. Fast navigation cancels
    // the old request; revisiting its still-loading slot must therefore restart
    // that exact immutable entry instead of leaving it loading forever.
    if (plan.refillEntry) fillScrambleHistoryEntry(plan.refillEntry);
  }, [applyScrambleHistory, fillScrambleHistoryEntry]);

  const previousDisplayedScramble = useCallback(() => {
    if (!canSwitchScramble()) return;
    const previous = histBack(scrambleHistoryRef.current);
    if (previous) {
      triggerHaptic('selection');
      displayScrambleHistory(previous);
    }
  }, [canSwitchScramble, displayScrambleHistory, triggerHaptic]);

  const advanceDisplayedScramble = useCallback(() => {
    const forward = histForward(scrambleHistoryRef.current);
    if (forward) {
      displayScrambleHistory(forward);
      return;
    }
    nextScramble(scrambleSourceRef.current, activeEventRef.current);
  }, [displayScrambleHistory, nextScramble]);

  const nextDisplayedScramble = useCallback(() => {
    if (canSwitchScramble()) {
      triggerHaptic('selection');
      advanceDisplayedScramble();
    }
  }, [advanceDisplayedScramble, canSwitchScramble, triggerHaptic]);

  const announce = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((current) => current === message ? '' : current), 3000);
  }, []);

  const recoverLatestStoreSnapshot = useCallback((revision: SnapshotRevision) => (
    storeSnapshotGateRef.current.reloadIfLatest(
      revision,
      () => repository.load(),
      applyStoreSnapshot,
    )
  ), [applyStoreSnapshot]);

  const commitSessionMutation = useCallback(async (
    operation: () => Promise<TimerStoreData>,
  ): Promise<void> => {
    const revision = storeSnapshotGateRef.current.beginMutation();
    try {
      const data = await operation();
      storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
    } catch (error) {
      await recoverLatestStoreSnapshot(revision).catch(() => undefined);
      throw error;
    }
  }, [applyStoreSnapshot, recoverLatestStoreSnapshot]);

  const profileSessionId = store?.database.activeSessionId;
  const offlineWcaFallback = offlineSourceSession !== null && offlineSourceSession === profileSessionId && scrambleSource === 'random';
  // Source selection is optimistic. Keep the open manager current while its
  // queued write completes without recomputing every row on timer ticks.
  const sessionChoices = useMemo(() => store
    ? saveTimerSessionScramble(store.database, store.database.activeSessionId, activeEvent,
      timerSessionScramble(store.settings, scrambleSource)).sessions
    : [], [store, activeEvent, scrambleSource]);
  useEffect(() => {
    if (!profileSessionId || offlineSourceSession === profileSessionId) return;
    void repository.updateSessionSource(profileSessionId, scrambleSource).catch(() => announce(copy.actionFailed));
  }, [profileSessionId, scrambleSource, offlineSourceSession, announce, copy.actionFailed]);

  const sessionHost = useMemo<TimerSessionSwitcherHost>(() => ({
    activate: (sessionId) => commitSessionMutation(() => repository.activateSession(sessionId)),
    create: (name, sessionEvent) => commitSessionMutation(
      () => repository.createSession(name, sessionEvent),
    ),
    rename: (sessionId, name) => commitSessionMutation(
      () => repository.renameSession(sessionId, name),
    ),
    clear: (sessionId) => commitSessionMutation(() => repository.clearSession(sessionId)),
    delete: (sessionId) => commitSessionMutation(() => repository.deleteSession(sessionId)),
  }), [commitSessionMutation]);

  const handleTimerOverlayOpenChange = useCallback((
    open: boolean,
    details: TimerOverlayOpenChangeDetails,
  ) => {
    setOpenOverlay((current) => {
      const next = open ? details.id : current === details.id ? null : current;
      openOverlayRef.current = next;
      return next;
    });
  }, []);

  const closeHistorySolveDetail = useCallback((expected?: typeof historyDetail) => {
    if (expected && historyDetailRef.current !== expected) return;
    autoRecapDismissGestureRef.current.reset();
    const active = document.activeElement;
    if (active instanceof HTMLTextAreaElement
      && active.dataset.historyActionId === 'solve.detail.comment') active.blur();
    if (historyDetailRef.current?.autoRecap) setRecapSolveId(null);
    historyDetailRef.current = null;
    setHistoryDetail(null);
    setOpenOverlay((current) => {
      const next = current === TIMER_OVERLAY_IDS.solveDetail ? null : current;
      openOverlayRef.current = next;
      return next;
    });
  }, []);

  const openHistorySolveDetail = useCallback((solve: Solve, autoFocusComment = false, autoRecap = false) => {
    autoRecapDismissGestureRef.current.reset();
    const detail = { autoFocusComment, autoRecap, context: historyContext, solveId: solve.id };
    historyDetailRef.current = detail;
    setHistoryDetail(detail);
    openOverlayRef.current = TIMER_OVERLAY_IDS.solveDetail;
    setOpenOverlay(TIMER_OVERLAY_IDS.solveDetail);
  }, [historyContext]);

  useEffect(() => {
    const wcaMarksIdentityChanged = wcaMarksOverlayIdentityRef.current
      !== currentWcaMarkIdentity;
    wcaMarksOverlayIdentityRef.current = currentWcaMarkIdentity;
    if (openOverlay === null) return;
    const available = openOverlay === TIMER_OVERLAY_IDS.solveDetail
      ? (view === 'timer' || view === 'history') && historyDetailSolve !== null
      : openOverlay === TIMER_OVERLAY_IDS.sessionSwitcher
      || openOverlay === TIMER_OVERLAY_IDS.historyQuickMenu
      || openOverlay === TIMER_OVERLAY_IDS.historyCompare
      ? view === 'history'
      : timerVisible && (
        (openOverlay !== TIMER_OVERLAY_IDS.stageSolver || linkedSolver !== null || timerSupportsStageSolver(activeEvent))
        && (openOverlay !== TIMER_OVERLAY_IDS.drillPicker
          || timerEventSupportsDrill(activeEvent))
        && (openOverlay !== TIMER_OVERLAY_IDS.wcaCompetition
          || (scrambleSource === 'wca' && timerSupportsRealWcaScrambles(activeEvent)))
        && (openOverlay !== TIMER_OVERLAY_IDS.wcaScrambleMarks || (
          currentWcaMarkIdentity !== null
          && (currentWcaMarks?.count ?? 0) > 0
          && !wcaMarksIdentityChanged
        ))
      );
    if (!available) {
      if (openOverlay === TIMER_OVERLAY_IDS.solveDetail) setHistoryDetail(null);
      openOverlayRef.current = null;
      setOpenOverlay(null);
    }
  }, [
    activeEvent,
    currentWcaMarkIdentity,
    currentWcaMarks?.count,
    historyDetailSolve,
    linkedSolver,
    openOverlay,
    scrambleSource,
    timerVisible,
    view,
  ]);

  const clearWebSurfaceHandshake = useCallback((surface: WebSurface) => {
    webHandshakeRetryRef.current[surface]?.();
    webHandshakeRetryRef.current[surface] = null;
  }, []);

  const toolsUid = auth.loading || auth.busy || auth.accountReadError
    || (auth.session && view !== 'tools' && view !== 'chat' && view !== 'competition')
    ? undefined : auth.session?.user.uid ?? null;
  const toolsHandoff = useRef<{ id: string; frame: Window; uid: number } | null>(null);
  const [webSessionGuard] = useState(() => createWebSessionGuard(MOBILE_EMBED_WEB_SESSION_ACK_TIMEOUT_MS));
  const [toolsAuthStatus, setToolsAuthStatus] = useState<{ requestId: string; status: 'loading' | 'error' } | null>(null);
  const toolsTimerInspectionSec = store?.settings.inspectionSec;
  const backdropWater = appearance?.homeScene === 'tide'
    && (effectiveDark ? appearance.darkBackground : appearance.lightBackground) === 'transparent';
  const postWebSurfaceInit = useCallback((surface: WebSurface) => {
    webFrameRefs.current[surface]?.contentWindow?.postMessage(
      { ...mobileEmbedInitMessage(bridgeSurface(surface), {
        authProviders: MOBILE_AUTH_PROVIDERS,
        toolsUid: surface !== 'account' && (toolsUid === null || view === surface) ? toolsUid : undefined,
        accountManagement: true,
        providerLinking: true,
        hostBackdrop: true,
        // Older websites use this flag to hide the Account Settings tab.
        shellNavigation: surface !== 'account',
        practiceNavigation: surface !== 'account',
        competitionNavigation: surface !== 'competition',
        inlineAccountSettings: surface === 'account' ? true : undefined,
        accountDetailNavigation: surface === 'account' ? true : undefined,
        appearance: surface !== 'account' || host.accountPreviewOrigin || accountInlineSettingsRef.current
          ? appearanceRef.current ?? undefined : undefined,
        appleMembership: Boolean(host.appleMembership),
        googleMembership: Boolean(host.googleMembership),
        webMembership: Boolean(host.webMembership),
        bluetooth: surface !== 'account' && Boolean(host.createBleTransport),
        timerInspectionSec: surface !== 'account' ? toolsTimerInspectionSec : undefined,
        chrome: embeddedChromeRef.current,
      }), waterGesture: bridgeSurface(surface) === 'tools' ? { ...waterGesture, enabled: backdropWater } : undefined }, webSurfaceOrigin(surface),
    );
  }, [host.accountPreviewOrigin, host.appleMembership, host.googleMembership, host.webMembership, host.createBleTransport, toolsTimerInspectionSec, toolsUid, backdropWater, view, webSurfaceOrigin]);

  // A background competition lookup can change its URL mid-handoff in Tools.
  // Broadcast updated capabilities without cancelling an unrelated request.
  const publicEntry = view === 'competition' ? competitionFrameKey : view === 'chat' ? chatWebUrl : view === 'tools' ? toolsWebUrl : null;
  const publicRevision = view === 'tools' || view === 'chat' || view === 'competition' ? webSurfaceRevision[view] : null;
  const resetPublicHandoff = useCallback(() => {
    webSessionGuard.reset();
    toolsHandoff.current = null;
    setToolsAuthStatus(null);
  }, [webSessionGuard]);

  // A retained document can repeat its request ID after reconnecting. Discard
  // only the old exchange so a late response cannot reach the new visit.
  useLayoutEffect(resetPublicHandoff, [resetPublicHandoff, connection, view, toolsUid, publicEntry, publicRevision]);

  useEffect(() => {
    postWebSurfaceInit('tools');
    postWebSurfaceInit('chat');
    postWebSurfaceInit('competition');
  }, [postWebSurfaceInit, webSurfaceRevision.tools, webSurfaceRevision.chat, webSurfaceRevision.competition, toolsWebUrl, chatWebUrl, competitionFrameKey, competitionWebUrl]);

  const markWebSurfaceLoaded = useCallback((surface: WebSurface) => {
    webSurfaceLoadedRef.current[surface] = true;
    setWebSurfaceStatus((current) => (
      current[surface] === 'ready' ? current : { ...current, [surface]: 'ready' }
    ));
  }, []);

  const finishWebSurfaceHandshake = useCallback((surface: WebSurface) => {
    clearWebSurfaceHandshake(surface);
    retriedEntries.current.delete(surface);
    webBridgeReadyRef.current[surface] = true;
    if (appearanceRef.current && (surface !== 'account' || accountInlineSettingsRef.current)) webFrameRefs.current[surface]?.contentWindow?.postMessage(
      mobileEmbedAppearanceMessage(bridgeSurface(surface), appearanceRef.current), webSurfaceOrigin(surface),
    );
    webSurfaceLoadedRef.current[surface] = true;
    setWebSurfaceStatus((current) => (
      current[surface] === 'ready' || (surface === 'account' && current.account === 'error')
        ? current : { ...current, [surface]: 'ready' }
    ));
  }, [clearWebSurfaceHandshake, webSurfaceOrigin]);

  const clearAccountSyncTimeout = useCallback(() => {
    if (accountSyncTimeoutRef.current !== null) window.clearTimeout(accountSyncTimeoutRef.current);
    accountSyncTimeoutRef.current = null;
  }, []);

  const clearAccountCachedRoute = useCallback(() => {
    if (!accountCachedRouteRef.current) return;
    window.clearTimeout(accountCachedRouteRef.current.timeout);
    accountCachedRouteRef.current = null;
  }, []);

  const loadAccountDetails = useCallback((page: AccountDetailPage) => {
    accountSyncedTokenRef.current = null;
    accountHandoffRetriedRef.current = false;
    retriedEntries.current.delete('account');
    setAccountFramePage(page);
    webBridgeReadyRef.current.account = false;
    webSurfaceLoadedRef.current.account = false;
    setWebSurfaceStatus(current => ({ ...current, account: 'loading' }));
    setWebSurfaceReloadUrl(current => ({ ...current, account: null }));
    setWebSurfaceRevision(current => ({ ...current, account: current.account + 1 }));
    setAccountDetailsReady(false);
    setOpenedWebViews(current => ({ ...current, account: true }));
  }, []);

  const openAccountLink = useCallback(async (request: Parameters<typeof openInstalledAccountManagement>[0]) => {
    const session = authSessionRef.current;
    if (!session || session.user.uid !== request.expectedUid || accountManagementRequestRef.current) {
      throw new Error('account management unavailable');
    }
    const controller = new AbortController();
    accountManagementRequestRef.current = controller;
    const t = (zh: string, en: string) => ({ zh, en })[accountEntryLocale];
    const name = t(...PROVIDER_NAMES[request.provider]);
    const current = () => !controller.signal.aborted && session.token === authSessionRef.current?.token;
    // Acknowledge acceptance immediately. Native sheets and browser consent can outlive the iframe timeout.
    void openInstalledAccountManagement(request, accountUrl(accountEntryLocale), {
      currentSession: () => authSessionRef.current,
      openExternal: href => host.openExternal(href),
      language: accountEntryLocale, nativeAuth: host.nativeAuth, signal: controller.signal, appScheme: auth.appScheme,
      listenForLinkReturn: auth.listenForLinkReturn,
      waiting: () => setLinkWaiting(true),
      confirm: label => {
        const source = label ? name + ' (' + label + ')' : name;
        const target = session.user.name + ' (ID ' + session.user.uid + ')';
        return confirmControllerRef.current.confirm({
          message: t(`将 ${source} 绑定到 ${target}？`, `Link ${source} to ${target}?`),
          confirmLabel: t('确认绑定', 'Confirm link'),
        });
      },
    }).then(async linked => {
      if (!linked || !current()) return;
      setLinkWaiting(false);
      announce(t(`${name} 已绑定`, `${name} linked`));
      setParkedAccountFrame(null);
      parkedAccountSessionRef.current = null;
      if (accountPageRef.current === 'security') loadAccountDetails('security');
      await auth.refreshAccountSession().catch(() => undefined);
    }).catch(error => {
      if (!current()) return;
      const reason = error instanceof Error ? error.message : '';
      announce(/already linked|data_conflict/.test(reason) ? authErrorText(reason, t)
        : t('绑定未完成，请检查账号状态后重试。', 'Linking did not finish. Check your account and try again.'));
    }).finally(() => {
      if (accountManagementRequestRef.current === controller) {
        accountManagementRequestRef.current = null;
        setLinkWaiting(false);
      }
    });
  }, [accountEntryLocale, announce, auth.appScheme, auth.listenForLinkReturn, auth.refreshAccountSession, host, loadAccountDetails]);

  const navigateAccount = useCallback((page: AccountPage, notificationRoute?: string) => {
    const previousPage = accountPageRef.current;
    if (page === previousPage && !notificationRoute) return;
    if (page === 'notifications') setInboxEntry(notificationRoute ?? '/notifications');
    if (accountCachedRouteRef.current) {
      if (accountCachedRouteRef.current.page === page) return;
      clearAccountCachedRoute();
      accountSyncedTokenRef.current = null;
    }
    if (page === 'home' && (previousPage === 'profile' || previousPage === 'security')
      && authSessionRef.current) void auth.refreshAccountSession().catch(() => undefined);
    webDepthRef.current.account = 0;
    clearAccountSyncTimeout();
    accountSyncInFlightRef.current = null;

    let document = accountDocumentRef.current;
    const token = authSessionRef.current?.token;
    let reusable = previousPage === 'home' && connection === 'online'
      && accountDetailsReady && webSurfaceStatus.account === 'ready' && !!token
      && accountSyncedTokenRef.current === token && !!document?.page
      && document.frame === webFrameRefs.current.account?.contentWindow
      && accountEntryUrl(document.page) === webLastHrefRef.current.account;

    if (previousPage === 'home' && isNotificationsAccountPage(page) && page === accountFramePage && !notificationRoute
      && connection === 'online' && accountDetailsReady && webSurfaceStatus.account === 'ready' && !!token
      && accountSyncedTokenRef.current === token && Boolean(webFrameRefs.current.account?.contentWindow)
      && accountEntryUrl(page) === webLastHrefRef.current.account) {
      accountPageRef.current = page;
      setAccountPage(page);
      return;
    }

    if (isAccountDetailsPage(page) && !isNotificationsAccountPage(page) && !isNotificationsAccountPage(accountFramePage) && (page === 'membership') !== (accountFramePage === 'membership')) {
      const parked = parkedAccountSessionRef.current;
      const savedFrame = parkedAccountFrame;
      if (reusable && document && token) {
        setParkedAccountFrame({
          page: accountFramePage, revision: webSurfaceRevision.account,
          src: webSurfaceReloadUrl.account ?? accountWebUrl, override: webSurfaceReloadUrl.account,
        });
        parkedAccountSessionRef.current = {
          document, token, href: webLastHrefRef.current.account, inlineSettings: accountInlineSettingsRef.current,
        };
      } else {
        setParkedAccountFrame(null);
        parkedAccountSessionRef.current = null;
      }

      reusable = !!parked && !!savedFrame && parked.token === token && !!parked.document.page
        && connection === 'online' && accountEntryUrl(parked.document.page) === parked.href;
      if (reusable && parked && savedFrame) {
        document = parked.document;
        accountDocumentRef.current = document;
        accountSyncedTokenRef.current = parked.token;
        accountInlineSettingsRef.current = parked.inlineSettings;
        webLastHrefRef.current.account = parked.href;
        webBridgeReadyRef.current.account = true;
        webSurfaceLoadedRef.current.account = true;
        restoredAccountUrlRef.current = accountEntryUrl(savedFrame.page);
        setAccountFramePage(savedFrame.page);
        setWebSurfaceRevision(current => ({ ...current, account: savedFrame.revision }));
        setWebSurfaceReloadUrl(current => ({ ...current, account: savedFrame.override }));
        setWebSurfaceStatus(current => ({ ...current, account: 'ready' }));
        setAccountDetailsReady(true);
      }
    }

    if (reusable && document && isAccountDetailsPage(page) && !isNotificationsAccountPage(page) && !isNotificationsAccountPage(accountFramePage)) {
      if (document.page === page) {
        accountPageRef.current = page;
        setAccountPage(page);
      } else if (page !== 'membership') {
        // Leave Me visible until the retained document has rendered the requested view.
        const timeout = window.setTimeout(() => {
          accountCachedRouteRef.current = null;
          accountSyncedTokenRef.current = null;
          if (viewRef.current !== 'account' || accountPageRef.current !== 'home') return;
          accountPageRef.current = page;
          setAccountPage(page);
          loadAccountDetails(page);
        }, ACCOUNT_CACHED_ROUTE_TIMEOUT_MS);
        accountCachedRouteRef.current = { page, timeout };
        document.frame.postMessage({
          type: 'cuberoot:mobile:embedded-account-switch', surface: 'account', documentId: document.id, page,
        }, accountWebOrigin);
      }
      return;
    }

    accountPageRef.current = page;
    setAccountPage(page);
    // Keep the trusted account frame available for explicit web-session cleanup on sign-out.
    if (isAccountDetailsPage(page)) loadAccountDetails(page);
  }, [accountDetailsReady, accountEntryUrl, accountFramePage, accountWebOrigin, accountWebUrl, auth.refreshAccountSession,
    clearAccountCachedRoute, clearAccountSyncTimeout, connection, loadAccountDetails, parkedAccountFrame,
    webSurfaceReloadUrl.account, webSurfaceRevision.account, webSurfaceStatus.account]);

  useEffect(() => {
    if (accountDetails && !auth.loading && !auth.session) navigateAccount('home');
  }, [accountDetails, auth.loading, auth.session, navigateAccount]);

  const backFromAccount = useCallback(() => {
    const page = accountPageRef.current;
    if (page === 'home') return;
    if (isAccountDetailsPage(page) && webDepthRef.current.account > 0) {
      webFrameRefs.current.account?.contentWindow?.postMessage(mobileEmbedBackMessage('account'), accountWebOrigin);
    } else if (page === 'sign-in' && accountChoiceBackRef.current) {
      accountChoiceBackRef.current();
    } else {
      navigateAccount(page === 'recover-password' ? 'sign-in' : 'home');
    }
  }, [accountWebOrigin, navigateAccount]);

  const retryWebSurface = useCallback((surface: WebSurface, automatic = false) => {
    if (!automatic) retriedEntries.current.delete(surface);
    clearWebSurfaceHandshake(surface);
    webBridgeReadyRef.current[surface] = false;
    webSurfaceLoadedRef.current[surface] = false;
    if (surface === 'account') {
      accountHandoffRetriedRef.current = automatic;
      clearAccountSyncTimeout();
      accountSyncInFlightRef.current = null;
      accountSyncedTokenRef.current = null;
      setAccountDetailsReady(false);
    }
    const fallbackUrl = surface === 'competition' ? competitionWebUrl : surface === 'chat' ? chatWebUrl : surface === 'tools' ? toolsWebUrl : accountWebUrl;
    let nextUrl = webLastHrefRef.current[surface] || fallbackUrl;
    try {
      if (new URL(nextUrl).origin !== webSurfaceOrigin(surface)) nextUrl = fallbackUrl;
    } catch {
      nextUrl = fallbackUrl;
    }
    setWebSurfaceStatus((current) => ({ ...current, [surface]: 'loading' }));
    setWebSurfaceReloadUrl((current) => ({ ...current, [surface]: nextUrl }));
    setWebSurfaceRevision((current) => ({ ...current, [surface]: current[surface] + 1 }));
  }, [accountWebUrl, chatWebUrl, clearAccountSyncTimeout, clearWebSurfaceHandshake, toolsWebUrl, competitionWebUrl, webSurfaceOrigin]);

  // Retry a transient homepage load once, including failures during background preload.
  const toolsHomeRetryUsed = useRef(false);
  const recoverToolsHome = useCallback(() => {
    if (toolsHomeRetryUsed.current || !isEmbeddedHomeRoute('tools',
      new URL(webLastHrefRef.current.tools || toolsWebUrl, SITE_ORIGIN).pathname)) return false;
    toolsHomeRetryUsed.current = true;
    retryWebSurface('tools');
    return true;
  }, [retryWebSurface, toolsWebUrl]);

  // Only replace an unconfirmed entry. Never replay an in-page action or an account handoff.
  const retryInitialEntry = useCallback((surface: WebSurface) => {
    if (!needsColdEntryRecovery(surface)) return surface === 'tools' && recoverToolsHome();
    if (retriedEntries.current.has(surface) || webSurfaceLoadedRef.current[surface]
      || webBridgeReadyRef.current[surface] || (surface === 'account' && accountHandoffRetriedRef.current)) return false;
    retriedEntries.current.add(surface);
    retryWebSurface(surface, true);
    return true;
  }, [needsColdEntryRecovery, recoverToolsHome, retryWebSurface]);

  const beginWebSurfaceHandshake = useCallback((surface: WebSurface, entryLoaded = false) => {
    clearWebSurfaceHandshake(surface);
    if (connection !== 'online') return;
    const coldEntry = needsColdEntryRecovery(surface);
    webHandshakeRetryRef.current[surface] = startWebSurfaceHandshake(
      () => postWebSurfaceInit(surface),
      MOBILE_EMBED_INIT_RETRY_MS,
      coldEntry ? 30_000 / MOBILE_EMBED_INIT_RETRY_MS : MOBILE_EMBED_INIT_RETRIES,
      () => {
        if (webBridgeReadyRef.current[surface] || webSurfaceLoadedRef.current[surface]
          || (surface === 'account' && !isAccountDetailsPage(accountPageRef.current))) return;
        if (retryInitialEntry(surface)) return;
        setWebSurfaceStatus((current) => current[surface] === 'loading'
          ? { ...current, [surface]: 'error' } : current);
      },
      // A slow Android chat or WebView2 entry can succeed even when the independent policy probe fails.
      !coldEntry && entryLoaded && surface !== 'account' ? {
        origin: SITE_ORIGIN,
        onUnavailable: () => {
          if (webBridgeReadyRef.current[surface]) return;
          // A delayed genuine navigation acknowledgment can still recover the view.
          clearWebSurfaceHandshake(surface);
          setWebSurfaceStatus(current => current[surface] === 'loading'
            ? { ...current, [surface]: 'error' } : current);
        },
      } : undefined,
    );
  }, [clearWebSurfaceHandshake, connection, postWebSurfaceInit, retryInitialEntry, needsColdEntryRecovery]);

  const recoverAccountHandoff = useCallback(() => {
    if (accountHandoffRetriedRef.current || !authSessionRef.current) return false;
    retryWebSurface('account', true);
    return true;
  }, [retryWebSurface]);

  // Give the local timer the first paint, then stage tools before competitions.
  const preloadAllowed = !host.deferToolsUntilOpened && storeLoaded && connection === 'online'
    && !openedWebViews.preloadSuspended;
  const preloadWebSurface = useCallback((surface: PublicWebSurface, delay: number) => (
    scheduleWebPreload(delay,
      () => timerPhaseRef.current === 'idle' || timerPhaseRef.current === 'stopped',
      () => setOpenedWebViews(current => current[surface] || current.preloadSuspended
        ? current : { ...current, [surface]: 'preloaded' }),
    )
  ), []);
  useEffect(() => {
    if (preloadAllowed && !openedWebViews.tools) return preloadWebSurface('tools', host.toolsPreloadDelayMs ?? 0);
  }, [preloadAllowed, openedWebViews.tools, host.toolsPreloadDelayMs, preloadWebSurface]);
  useEffect(() => {
    if (!windowsWebView || !preloadAllowed || auth.loading || host.generativeAiDisabled
      || !openedWebViews.tools || openedWebViews.chat) return;
    return preloadWebSurface('chat', 650);
  }, [windowsWebView, preloadAllowed, auth.loading, host.generativeAiDisabled, openedWebViews.tools,
    openedWebViews.chat, preloadWebSurface]);
  useEffect(() => {
    if (!windowsWebView || !preloadAllowed) return;
    // Warm bundled code without opening private pages or starting a camera.
    return scheduleWebPreload(2100,
      () => timerPhaseRef.current === 'idle' || timerPhaseRef.current === 'stopped',
      () => {
        setSearchOverlayMounted(true);
        void Promise.allSettled([loadAccountHome(), loadInstalledTimerVideoReview()]);
      });
  }, [windowsWebView, preloadAllowed]);
  useEffect(() => {
    if (!preloadAllowed || auth.loading || !openedWebViews.tools || openedWebViews.competition) return;
    const base = host.toolsPreloadDelayMs || 650;
    return preloadWebSurface('competition', webSurfaceStatus.tools === 'ready' ? Math.min(350, base) : base + 900);
  }, [preloadAllowed, auth.loading, openedWebViews.tools, openedWebViews.competition, host.toolsPreloadDelayMs,
    webSurfaceStatus.tools, preloadWebSurface]);

  useEffect(() => {
    for (const surface of MOBILE_EMBED_SURFACES) {
      if (connection === 'online'
        && openedWebViews[surface]
        && webSurfaceStatus[surface] === 'loading'
        && !webHandshakeRetryRef.current[surface]
        && webFrameRefs.current[surface]) {
        beginWebSurfaceHandshake(surface);
      } else if (connection !== 'online') {
        clearWebSurfaceHandshake(surface);
        webBridgeReadyRef.current[surface] = false;
        retriedEntries.current.delete(surface);
        if (surface === 'account') {
          clearAccountSyncTimeout();
          accountSyncInFlightRef.current = null;
        }
        if (openedWebViews[surface] && !webSurfaceLoadedRef.current[surface]) {
          setWebSurfaceStatus((current) => current[surface] === 'loading'
            ? current
            : { ...current, [surface]: 'loading' });
        }
      }
    }
  }, [
    beginWebSurfaceHandshake,
    clearAccountSyncTimeout,
    clearWebSurfaceHandshake,
    connection,
    openedWebViews.account,
    openedWebViews.tools,
    openedWebViews.chat,
    openedWebViews.competition,
    webSurfaceRevision.account,
    webSurfaceRevision.tools,
    webSurfaceRevision.chat,
    webSurfaceStatus.account,
    webSurfaceStatus.tools,
    webSurfaceStatus.chat,
    webSurfaceStatus.competition,
    webSurfaceRevision.competition,
    resolvedCompetitionPath,
    auth.loading,
  ]);

  useEffect(() => {
    const previous = previousConnectionRef.current;
    previousConnectionRef.current = connection;
    if (previous === 'online' || connection !== 'online') return;
    for (const surface of MOBILE_EMBED_SURFACES) {
      if (!openedWebViews[surface]) continue;
      if (webSurfaceLoadedRef.current[surface]) {
        setWebSurfaceStatus((current) => current[surface] === 'ready'
          ? current
          : { ...current, [surface]: 'ready' });
        beginWebSurfaceHandshake(surface);
        continue;
      }
      setWebSurfaceReloadUrl((current) => current[surface] === undefined ? current : { ...current, [surface]: undefined });
      setWebSurfaceStatus((current) => ({ ...current, [surface]: 'loading' }));
      setWebSurfaceRevision((current) => ({ ...current, [surface]: current[surface] + 1 }));
    }
  }, [
    beginWebSurfaceHandshake,
    connection,
    openedWebViews.account,
    openedWebViews.tools,
    openedWebViews.chat,
    openedWebViews.competition,
  ]);

  useEffect(() => () => {
    for (const surface of MOBILE_EMBED_SURFACES) clearWebSurfaceHandshake(surface);
    clearAccountSyncTimeout();
    clearAccountCachedRoute();
  }, [clearAccountCachedRoute, clearAccountSyncTimeout, clearWebSurfaceHandshake]);

  useLayoutEffect(() => {
    clearWebSurfaceHandshake('competition');
    retriedEntries.current.delete('competition');
    webLastHrefRef.current.competition = '';
    webDepthRef.current.competition = 0;
    desktopPublicHistory.current.competition = [];
    webBridgeReadyRef.current.competition = false;
    webSurfaceLoadedRef.current.competition = false;
    previewVisits.current.competition.clear();
    setWebPreview(current => current.competition ? { ...current, competition: null } : current);
    setWebSurfaceReloadUrl(current => current.competition ? { ...current, competition: null } : current);
    setWebSurfaceStatus(current => current.competition === 'loading' ? current : { ...current, competition: 'loading' });
  }, [competitionScope, clearWebSurfaceHandshake]);

  useLayoutEffect(() => {
    desktopPublicHistory.current.competition = [];
    setWebSurfaceReloadUrl(current => current.competition ? { ...current, competition: null } : current);
  }, [competitionDocumentKey]);

  useLayoutEffect(() => {
    clearWebSurfaceHandshake('competition');
    webBridgeReadyRef.current.competition = false;
    webSurfaceLoadedRef.current.competition = false;
  }, [competitionFrameKey, clearWebSurfaceHandshake]);

  useLayoutEffect(() => {
    // The frame already shows Tools home. Only the stale entry route was dropped, so keep it mounted.
    if (toolsEntryAdoptRef.current === toolsWebUrl) {
      toolsEntryAdoptRef.current = null;
      return;
    }
    toolsEntryAdoptRef.current = null;
    toolsAdoptedSrcRef.current = null;
    clearWebSurfaceHandshake('tools');
    retriedEntries.current.delete('tools');
    toolsHomeRetryUsed.current = false;
    webLastHrefRef.current.tools = toolsWebUrl;
    desktopPublicHistory.current.tools = [];
    webBridgeReadyRef.current.tools = false;
    webSurfaceLoadedRef.current.tools = false;
    setWebSurfaceStatus((current) => current.tools === 'loading'
      ? current
      : { ...current, tools: 'loading' });
    setWebSurfaceReloadUrl((current) => current.tools === null
      ? current
      : { ...current, tools: null });
  }, [clearWebSurfaceHandshake, toolsWebUrl]);

  useLayoutEffect(() => {
    clearWebSurfaceHandshake('chat');
    retriedEntries.current.delete('chat');
    webLastHrefRef.current.chat = chatWebUrl;
    webDepthRef.current.chat = 0;
    webBridgeReadyRef.current.chat = false;
    webSurfaceLoadedRef.current.chat = false;
    previewVisits.current.chat.clear();
    setWebPreview(current => current.chat ? { ...current, chat: null } : current);
    setWebSurfaceStatus((current) => current.chat === 'loading'
      ? current
      : { ...current, chat: 'loading' });
    setWebSurfaceReloadUrl((current) => current.chat === null
      ? current
      : { ...current, chat: null });
  }, [clearWebSurfaceHandshake, chatWebUrl]);

  useEffect(() => {
    if (restoredAccountUrlRef.current === accountWebUrl) {
      restoredAccountUrlRef.current = null;
      return;
    }
    clearAccountSyncTimeout();
    webBridgeReadyRef.current.account = false;
    accountInlineSettingsRef.current = false;
    accountSyncInFlightRef.current = null;
    webLastHrefRef.current.account = accountWebUrl;
    webSurfaceLoadedRef.current.account = false;
    setWebSurfaceStatus((current) => current.account === 'loading'
      ? current
      : { ...current, account: 'loading' });
    setWebSurfaceReloadUrl((current) => current.account === null
      ? current
      : { ...current, account: null });
  }, [accountWebUrl, clearAccountSyncTimeout]);

  const syncAccountWebSession = useCallback(async () => {
    const token = auth.session?.token;
    const frame = webFrameRefs.current.account?.contentWindow;
    if (connection !== 'online' || !isAccountDetailsPage(accountPageRef.current)
      || !token || !frame || accountSyncedTokenRef.current === token) return;
    let pending = accountSyncInFlightRef.current;
    if (pending?.token !== token) {
      clearAccountSyncTimeout();
      pending = {
        requestId: crypto.randomUUID(), token, ticket: null, sent: false,
        entryDocument: null, confirmed: false, keepsDocument: false,
      };
      accountSyncInFlightRef.current = pending;
      try {
        const envelope = await auth.issueWebSessionTicket();
        if (accountSyncInFlightRef.current !== pending) return;
        pending.ticket = envelope.ticket;
      } catch {
        if (accountSyncInFlightRef.current !== pending) return;
        setWebSurfaceStatus(current => ({ ...current, account: 'error' }));
        announce(copy.authError);
        return;
      }
    }
    if (!pending.ticket || pending.sent || !webBridgeReadyRef.current.account
      || webFrameRefs.current.account?.contentWindow !== frame) return;
    pending.sent = true;
    const accountDocument = accountDocumentRef.current;
    pending.entryDocument = accountDocument?.frame === frame ? accountDocument.id : null;
    const requestId = pending.requestId;
    accountSyncTimeoutRef.current = window.setTimeout(() => {
      if (accountSyncInFlightRef.current?.requestId !== requestId) return;
      accountSyncTimeoutRef.current = null;
      if (viewRef.current === 'account' && accountPageRef.current === 'notifications'
        && inboxEntry.startsWith('/notifications?open=') && authSessionRef.current?.token === token
        && recoverAccountHandoff()) return;
      setWebSurfaceStatus(current => ({ ...current, account: 'error' }));
      announce(copy.authError);
    }, MOBILE_EMBED_WEB_SESSION_ACK_TIMEOUT_MS);
    frame.postMessage(mobileEmbedWebSessionMessage(pending.ticket, requestId), accountWebOrigin);
  }, [accountWebOrigin, announce, auth.issueWebSessionTicket, auth.session?.token, clearAccountSyncTimeout, connection, copy.authError,
    inboxEntry, recoverAccountHandoff]);

  useEffect(() => {
    if (toolsAuthStatus?.status !== 'loading') return;
    const timeout = window.setTimeout(() => setToolsAuthStatus(current =>
      current === toolsAuthStatus ? { ...current, status: 'error' } : current), MOBILE_EMBED_WEB_SESSION_ACK_TIMEOUT_MS);
    return () => window.clearTimeout(timeout);
  }, [toolsAuthStatus]);

  const revealAccountWebSession = useCallback(() => {
    const pending = accountSyncInFlightRef.current;
    if (!pending?.confirmed) return;
    const accountDocument = accountDocumentRef.current;
    if (pending.entryDocument && (!accountDocument?.contentReady
      || (!pending.keepsDocument && accountDocument.id === pending.entryDocument))) return;
    clearAccountSyncTimeout();
    accountSyncInFlightRef.current = null;
    accountSyncedTokenRef.current = pending.token;
    setAccountDetailsReady(true);
    setWebSurfaceStatus(current => current.account === 'ready' ? current : { ...current, account: 'ready' });
  }, [clearAccountSyncTimeout]);

  const logoutEverywhere = useCallback(async () => {
    setParkedAccountFrame(null);
    parkedAccountSessionRef.current = null;
    clearAccountCachedRoute();
    clearAccountSyncTimeout();
    accountSyncInFlightRef.current = null;
    accountSyncedTokenRef.current = null;
    // Cancel any durable-save completion immediately; the auth hook clears its
    // rendered session only after the native logout request finishes.
    authSessionRef.current = null;
    webFrameRefs.current.account?.contentWindow?.postMessage(
      mobileEmbedAuthClearMessage(),
      accountWebOrigin,
    );
    webFrameRefs.current.tools?.contentWindow?.postMessage(mobileEmbedAuthClearMessage(undefined, 'tools'), SITE_ORIGIN);
    webFrameRefs.current.chat?.contentWindow?.postMessage(mobileEmbedAuthClearMessage(undefined, 'tools'), SITE_ORIGIN);
    webFrameRefs.current.competition?.contentWindow?.postMessage(mobileEmbedAuthClearMessage(undefined, 'tools'), SITE_ORIGIN);
    await auth.logout();
    navigateAccount('home');
  }, [accountWebOrigin, auth.logout, clearAccountCachedRoute, clearAccountSyncTimeout, navigateAccount]);
  logoutEverywhereRef.current = logoutEverywhere;
  const { requestSignOut, signOutDialog } = useSignOutConfirmation(
    (zh, en) => ({ zh, en })[language], currentWcaOwnerKey, logoutEverywhere,
  );

  const returnToolsToHomeRef = useRef<() => void>(() => undefined);

  const returnCompetitionToHome = useCallback(() => {
    setCompetitionEntryRoute(null);
    webDepthRef.current.competition = 0;
    clearWebSurfaceHandshake('competition');
    webBridgeReadyRef.current.competition = false;
    webSurfaceLoadedRef.current.competition = false;
    webLastHrefRef.current.competition = '';
    setWebSurfaceStatus(current => ({ ...current, competition: 'loading' }));
    setWebSurfaceReloadUrl(current => ({ ...current, competition: null }));
    setWebSurfaceRevision(current => ({ ...current, competition: current.competition + 1 }));
  }, [clearWebSurfaceHandshake]);
  const returnCompetitionToHomeRef = useRef(returnCompetitionToHome);
  returnCompetitionToHomeRef.current = returnCompetitionToHome;
  // Account switches and sign-out must not keep another owner's push entry.
  useEffect(() => {
    setCompetitionEntryRoute(null);
  }, [competitionOwner]);

  const navigationBlocked = useCallback(() => practiceRunning.current || timingRunningRef.current
    || timerPhaseRef.current === 'running' || battleModeActiveRef.current || timerContextMutationBusyRef.current, []);
  const selectPrimaryView = useCallback((next: PrimaryView) => {
    if (navigationBlocked()) {
      announce(copy.finishAttemptFirst);
      return false;
    }
    if (next === 'timer' && onlineExerciseRef.current && viewRef.current === 'tools') {
      setOnlineExercise(false);
      returnToolsToHomeRef.current();
    }
    if (next === 'tools' && onlineExerciseRef.current) {
      setOnlineExercise(false);
      if (viewRef.current !== 'tools') returnToolsToHomeRef.current();
    }
    if (next === 'tools' || next === 'chat' || next === 'competition') {
      if (viewRef.current !== next && connection === 'online' && webSurfaceStatus[next] === 'error') {
        retryWebSurface(next);
      }
      setOpenedWebViews(current => {
        if (current[next] === 'visited') return current;
        if (!current[next]) webDepthRef.current[next] = 0;
        return { ...current, [next]: 'visited' };
      });
    }
    if (viewRef.current === next) {
      const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (next === 'account') {
        if (accountPageRef.current !== 'home') {
          triggerHaptic('selection');
          navigateAccount('home');
        } else {
          const scroller = shellRef.current?.querySelector<HTMLElement>('.view-container');
          scroller?.scrollTo?.({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        }
      } else if (next === 'tools') {
        let onToolsHome = false;
        try {
          onToolsHome = isEmbeddedHomeRoute('tools', new URL(webLastHrefRef.current.tools || '/', SITE_ORIGIN).pathname);
        } catch {
          onToolsHome = false;
        }
        if (webDepthRef.current.tools > 0 || !onToolsHome) {
          triggerHaptic('selection');
          returnToolsToHomeRef.current();
        } else {
          webFrameRefs.current.tools?.contentWindow?.postMessage(mobileEmbedScrollTopMessage('tools'), SITE_ORIGIN);
        }
      } else if (next === 'chat') {
        let onChatHome = false;
        try {
          onChatHome = isEmbeddedHomeRoute('chat', new URL(webLastHrefRef.current.chat || '/chat', SITE_ORIGIN).pathname);
        } catch {
          onChatHome = false;
        }
        if (webDepthRef.current.chat > 0 || !onChatHome) {
          triggerHaptic('selection');
          if (webDepthRef.current.chat === 1 && webBridgeReadyRef.current.chat) {
            webFrameRefs.current.chat?.contentWindow?.postMessage(mobileEmbedBackMessage('tools'), SITE_ORIGIN);
          } else {
            webDepthRef.current.chat = 0;
            clearWebSurfaceHandshake('chat');
            webBridgeReadyRef.current.chat = false;
            webSurfaceLoadedRef.current.chat = false;
            setWebSurfaceStatus(current => ({ ...current, chat: 'loading' }));
            setWebSurfaceReloadUrl(current => ({ ...current, chat: null }));
            setWebSurfaceRevision(current => ({ ...current, chat: current.chat + 1 }));
          }
        }
      } else if (next === 'competition') {
        if (competitionEntryRouteRef.current !== null) {
          triggerHaptic('selection');
          returnCompetitionToHome();
        } else if (webDepthRef.current.competition > 0) {
          triggerHaptic('selection');
          if (webDepthRef.current.competition === 1 && webBridgeReadyRef.current.competition) {
            webFrameRefs.current.competition?.contentWindow?.postMessage(mobileEmbedBackMessage('tools'), SITE_ORIGIN);
          } else {
            webDepthRef.current.competition = 0;
            desktopPublicHistory.current.competition = [];
            clearWebSurfaceHandshake('competition');
            webBridgeReadyRef.current.competition = false;
            webSurfaceLoadedRef.current.competition = false;
            setWebSurfaceStatus(current => ({ ...current, competition: 'loading' }));
            setWebSurfaceReloadUrl(current => ({ ...current, competition: null }));
            setWebSurfaceRevision(current => ({ ...current, competition: current.competition + 1 }));
          }
        } else {
          webFrameRefs.current.competition?.contentWindow?.postMessage(mobileEmbedScrollTopMessage('tools'), SITE_ORIGIN);
        }
      }
      setView(next);
      return true;
    }
    triggerHaptic('selection');
    setView(next);
    return true;
  }, [announce, clearWebSurfaceHandshake, connection, copy.finishAttemptFirst, navigationBlocked, navigateAccount, retryWebSurface, returnCompetitionToHome, triggerHaptic,
    webSurfaceStatus.tools, webSurfaceStatus.chat, webSurfaceStatus.competition]);

  const openAppAppearance = useCallback(() => {
    if (timingRunningRef.current || battleModeActiveRef.current || timerContextMutationBusyRef.current) {
      announce(copy.finishAttemptFirst);
      return;
    }
    if (!appearanceRef.current) {
      const next = installedAppearance(readAppearancePreferences({ locale: preferredLanguage() }));
      appearanceRef.current = next;
      setAppearance(next);
    }
    if (viewRef.current !== 'appearance') appearanceReturnRef.current = viewRef.current;
    cancelTimerArmRef.current();
    triggerHaptic('selection');
    setView('appearance');
  }, [announce, copy.finishAttemptFirst, triggerHaptic]);

  const closeAppAppearance = useCallback(() => setView(appearanceReturnRef.current), []);
  useEffect(() => {
    if (view !== 'appearance') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (event.target instanceof HTMLSelectElement) return;
      event.preventDefault();
      closeAppAppearance();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, closeAppAppearance]);

  const openWebsiteRoute = useCallback((route: string, exercise = false) => {
    const destination = new URL(route, SITE_ORIGIN);
    if (destination.origin !== SITE_ORIGIN || installedContentUnavailable(destination.href, host.generativeAiDisabled)
      || (!communityAvailableRef.current && isInstalledCommunityHref(destination.href))) {
      announce(copy.actionFailed);
      return;
    }
    const normalizedPath = destination.pathname.replace(/^\/(en|zh)(?=\/|$)/, '').replace(/\/$/, '');
    if (normalizedPath === '/timer' && !destination.search && !destination.hash) {
      selectPrimaryView('timer');
      return;
    }
    if (normalizedPath === COMPETITION_CENTER && !destination.search && !destination.hash) {
      selectPrimaryView('competition');
      return;
    }
    if (normalizedPath === '/chat' && !destination.search && !destination.hash) {
      selectPrimaryView('chat');
      return;
    }
    if (exercise) {
      cancelTimerArmRef.current();
      setTimerMode(1);
      setOpenedWebViews(current => ({ ...current, tools: 'visited' }));
      setView('timer');
    } else if (!selectPrimaryView('tools')) return;
    setOnlineExercise(exercise);
    const path = destination.pathname.replace(/^\/(en|zh)(?=\/|$)/, '') || '/';
    const entry = path + destination.search + destination.hash;
    const href = installedWebEntryUrl(siteRouteUrl(language, entry), language);
    toolsEntrySeenRef.current = false;
    toolsEntryAdoptRef.current = null;
    const staleSrc = toolsAdoptedSrcRef.current;
    toolsAdoptedSrcRef.current = null;
    setToolsEntryRoute(entry);
    if ((href === toolsWebUrl && webLastHrefRef.current.tools !== href) || href === staleSrc) {
      webDepthRef.current.tools = 0;
      setWebSurfaceReloadUrl(current => ({ ...current, tools: null }));
      setWebSurfaceRevision(current => ({ ...current, tools: current.tools + 1 }));
    }
  }, [announce, copy.actionFailed, host.generativeAiDisabled, language, selectPrimaryView, toolsWebUrl]);

  const openToolsRoute = useCallback((route: string) => {
    const url = new URL(route, SITE_ORIGIN);
    const next = url.origin === SITE_ORIGIN && practiceDestination(url);
    if (!next || next.mode === 'reference') { openWebsiteRoute(next ? next.route : route); return; }
    if (next.mode === 'online') {
      if (practiceRunning.current || timingRunningRef.current || battleModeActiveRef.current || timerContextMutationBusyRef.current) {
        announce(copy.finishAttemptFirst);
        return;
      }
      if (!next.params.has('train.workspace') && next.target?.kind !== 'progress' && next.target?.kind !== 'progress-cases') setPractice(null);
      openWebsiteRoute(next.route, true);
      return;
    }
    if (next.mode === 'net' && !communityAvailableRef.current) {
      announce(copy.actionFailed);
      return;
    }
    if (!selectPrimaryView('timer')) return;
    setOnlineExercise(false);
    if (!storeRef.current) return;
    cancelTimerArmRef.current();
    if (next.mode === 'solver') {
      // Review the linked scramble without changing the current event or scramble queue.
      setPractice(null);
      setTimerMode(1);
      setLinkedSolver(next.params);
      openOverlayRef.current = TIMER_OVERLAY_IDS.stageSolver;
      setOpenOverlay(TIMER_OVERLAY_IDS.stageSolver);
      return;
    }
    setOpenOverlay(null);
    if (next.mode === 'battle') {
      setPractice(null);
      setTimerMode(Number(next.params.get('players')) as 2 | 3 | 4);
      return;
    }
    if (next.mode === 'net') {
      setPractice(null);
      setNetInvite(previous => ({ code: next.params.get('room') ?? undefined, revision: (previous?.revision ?? 0) + 1 }));
      setTimerMode('net');
      return;
    }
    setTimerMode(1);
    if (next.mode === 'solo') {
      setPractice(null);
      openSoloPractice.current(next.params);
    } else setPractice(next);
  }, [selectPrimaryView, openWebsiteRoute, announce, copy.finishAttemptFirst, copy.actionFailed]);

  // Hosts may also provide the room parameters on the local shell URL at launch.
  const openingSearch = useRef(window.location.search);
  useEffect(() => {
    if (!store || communityAvailability === null || !openingSearch.current) return;
    const url = new URL('/timer' + openingSearch.current, SITE_ORIGIN);
    openingSearch.current = '';
    if (practiceDestination(url)?.mode === 'net') openToolsRoute(url.href);
  }, [store, communityAvailability, openToolsRoute]);

  const remoteReturnRef = useRef(0);
  useEffect(() => {
    const remote = host.uuRemote;
    if (!remote) return;
    const onReturn = () => {
      const returned = remote.getSnapshot().returned;
      if (returned <= remoteReturnRef.current) return;
      remoteReturnRef.current = returned;
      selectPrimaryView('account');
    };
    onReturn();
    return remote.subscribe(onReturn);
  }, [host.uuRemote, selectPrimaryView]);

  const markSavedWcaSolve = useCallback((
    solve: Omit<Solve, 'id' | 'ts'>,
    ownerAtSaveStart: string,
  ) => {
    const enabled = storeRef.current?.settings.autoMarkWcaScramble ?? true;
    void autoMarkSavedWcaSolve(solve, ownerAtSaveStart, authSessionRef.current, enabled, {
      loadMarks: loadWcaMarks,
      postMark: (key, mark, token) => postTimerWcaScrambleMark(key, mark, {
        apiBase: mobileApiUrl(''),
        fetcher: (input, init) => fetch(input, init),
        token,
      }),
      updateMark: (key, mark, token) => updateTimerWcaScrambleMarkIfExists(key, mark, {
        apiBase: mobileApiUrl(''),
        fetcher: (input, init) => fetch(input, init),
        token,
      }),
    }).catch(() => undefined);
  }, [loadWcaMarks]);

  useEffect(() => {
    return observeVisibleViewportHeight(setViewportHeight);
  }, []);

  useEffect(() => {
    let active = true;
    const listener = host.addDockedKeyboardListener?.(top => {
      if (!active) return;
      setDockedKeyboardTop(top);
      if (top === null) {
        setToolsSearchOpen(false);
        if (!nativeSearchActive.current) setSearchOverlayOpen(false);
      }
    });
    return () => {
      active = false;
      void listener?.then(handle => handle.remove()).catch(() => {});
    };
  }, [host]);

  useLayoutEffect(() => {
    const frame = primaryNavRef.current?.getBoundingClientRect();
    const height = frame?.height ?? 0;
    const inset = floatingNavigation && frame && height > 0 ? viewportHeight - frame.top : height;
    setPrimaryNavBottomInset(sideNavigation || (wideLayout && !floatingNavigation) ? 0 : inset);
  }, [floatingNavigation, fullscreen, shellReady, viewportHeight, wideLayout, sideNavigation]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const accountFrame = webFrameRefs.current.account;
      const publicTab: PublicWebSurface = PUBLIC_WEB_SURFACES.find(surface =>
        event.source && event.source === webFrameRefs.current[surface]?.contentWindow) ?? 'tools';
      const toolsFrame = webFrameRefs.current[publicTab]?.contentWindow;
      const localSurface = (wire: MobileEmbedSurface): WebSurface => wire === 'tools' ? publicTab : wire;
      const accountSource = event.origin === accountWebOrigin && Boolean(accountFrame?.contentWindow && event.source === accountFrame.contentWindow);
      const parkedAccountSource = event.origin === accountWebOrigin && parkedAccountSessionRef.current?.document.frame === event.source;
      const toolsSource = event.origin === SITE_ORIGIN && Boolean(toolsFrame && event.source === toolsFrame);
      if (!accountSource && !parkedAccountSource && !toolsSource) return;
      if (event.data?.type === waterGestureEvent) {
        const frame = webFrameRefs.current[publicTab];
        if (toolsSource && viewRef.current === publicTab && frame) {
          forwardWaterGesture(frame, event.data);
        }
        return;
      }
      if ((toolsSource && viewRef.current === publicTab) || (accountSource && viewRef.current === 'account')) {
        if (receiveEmbeddedExport(event, host.exportBlob, () => announce(copy.actionFailed))) return;
      }
      if (event.data?.type === 'cuberoot:mobile:request-init') {
        if (toolsSource && event.data.surface === 'tools') postWebSurfaceInit(publicTab);
        else if (accountSource && event.data.surface === 'account') postWebSurfaceInit('account');
        return;
      }
      const authClear = decodeMobileEmbedAuthClear(event.data);
      const explicitAuthClear = authClear?.reason === 'user-action';
      if (authClear?.surface === 'tools' && toolsSource && viewRef.current === publicTab && explicitAuthClear) {
        if (authSessionRef.current) void logoutEverywhereRef.current();
        return;
      }
      if (authClear && authClear.surface !== 'account') return;
      if (authClear && parkedAccountSource) {
        parkedAccountSessionRef.current = null;
        setParkedAccountFrame(null);
        return;
      }
      if (accountSource && event.data?.type === 'cuberoot:mobile:embedded-account-content-ready') {
        const accountDocument = accountDocumentRef.current;
        if (!accountDocument || accountDocument.frame !== event.source || accountDocument.id !== event.data.documentId) return;
        const page = event.data.page;
        if ((accountPageRef.current === 'membership' || page === 'membership')
          && (accountPageRef.current !== 'membership' || page !== 'membership'
            || event.data.href !== accountEntryUrl('membership'))) return;
        accountDocument.contentReady = true;
        if (page === 'membership') accountDocument.page = page;
        if (page === 'profile' || page === 'security') {
          const expectedUrl = accountEntryUrl(page);
          if (event.data.href === expectedUrl) {
            accountDocument.page = page;
            webLastHrefRef.current.account = expectedUrl;
            if (accountCachedRouteRef.current?.page === page && accountSyncedTokenRef.current
              && accountSyncedTokenRef.current === authSessionRef.current?.token
              && viewRef.current === 'account' && accountPageRef.current === 'home') {
              clearAccountCachedRoute();
              accountPageRef.current = page;
              setAccountPage(page);
            }
          }
        }
        revealAccountWebSession();
        return;
      }
      if (accountSource && !isAccountDetailsPage(accountPageRef.current) && !explicitAuthClear) {
        if (authClear) accountSyncedTokenRef.current = null;
        return;
      }
      if (accountSource && event.data?.type === 'cuberoot:mobile:embedded-account-restore-missing') {
        const pending = accountSyncInFlightRef.current;
        const document = accountDocumentRef.current;
        // After a legacy reload the website can stay on its hidden login shell
        // without emitting a session failure. Only recover that replacement document.
        if (pending?.confirmed && !pending.keepsDocument && pending.entryDocument
          && document?.frame === event.source && document?.id === event.data.documentId
          && document.id !== pending.entryDocument && !document.contentReady) recoverAccountHandoff();
        return;
      }
      if (event.data?.type === 'cuberoot:mobile:search-overlay-close' && event.source === webFrameRefs.current.tools?.contentWindow) {
        setToolsSearchOpen(false);
        return;
      }
      if (event.data?.type === 'cuberoot:mobile:embedded-search-blur') {
        if (event.source === webFrameRefs.current.tools?.contentWindow) setDockedKeyboardTop(null);
        return;
      }
      if (event.data?.type === 'cuberoot:mobile:embedded-top-ready') {
        const surface = event.data.surface === 'tools' ? publicTab : event.data.surface === 'account' ? 'account' : null;
        const accountDocumentId: unknown = event.data.accountDocumentId;
        if (accountSource && surface === 'account' && accountFrame?.contentWindow
          && typeof accountDocumentId === 'string' && accountDocumentId.length === 36) {
          const frame = accountFrame.contentWindow;
          if (accountDocumentRef.current?.frame !== frame || accountDocumentRef.current.id !== accountDocumentId) {
            accountDocumentRef.current = { frame, id: accountDocumentId, contentReady: false };
          }
        }
        if (floatingNavigation && surface) {
          const frame = webFrameRefs.current[surface]?.contentWindow;
          const top = event.data.top === true;
          if (frame && event.source === frame) {
            setNativeTopBars(current => current[surface] === top ? current : { ...current, [surface]: top });
            if (surface === 'tools') setToolsSearchReady(event.data.search === true);
          }
        }
        return;
      }
      if (event.data?.type === 'cuberoot:mobile:practice') {
        if (!toolsSource || viewRef.current !== publicTab || typeof event.data.href !== 'string') return;
        let url: URL;
        try { url = new URL(event.data.href); } catch { return; }
        if (url.origin === SITE_ORIGIN && practiceDestination(url)) openToolsRoute(url.href);
        return;
      }
      const selectTab = decodeMobileEmbedSelectTab(event.data);
      const openSettings = decodeMobileEmbedOpenSettings(event.data);
      const shellAction = selectTab ?? openSettings;
      if (shellAction) {
        const frame = webFrameRefs.current[localSurface(shellAction.surface)];
        if (!frame || event.source !== frame.contentWindow || viewRef.current !== localSurface(shellAction.surface)) return;
        if (selectTab) {
          const selected = selectPrimaryView(selectTab.tab);
          if (selected && selectTab.tab === 'account' && selectTab.surface === 'tools'
            && !auth.loading && !auth.busy && !auth.accountReadError && !auth.session) navigateAccount('sign-in');
        } else openAppAppearance();
        return;
      }
      const purchase = decodeAppleMembershipRequest(event.data) ?? decodeGoogleMembershipRequest(event.data) ?? decodeWebMembershipRequest(event.data);
      if (purchase) {
        const frame = webFrameRefs.current[localSurface(purchase.surface)];
        if (!frame || event.source !== frame.contentWindow) return;
        const session = authSessionRef.current;
        const reply = (result: object) => frame.contentWindow?.postMessage({ ...result,
          type: `${purchase.type}-result`, requestId: purchase.requestId }, webSurfaceOrigin(purchase.surface));
        if (!session || session.user.uid !== purchase.expectedUid) {
          reply({ status: 'error' }); return;
        }
        const operation = purchase.type === 'cuberoot:mobile:apple-membership'
          ? host.appleMembership?.(purchase, session)
          : purchase.type === 'cuberoot:mobile:google-membership'
            ? host.googleMembership?.(purchase, session) : host.webMembership?.(purchase, session);
        if (!operation) { reply({ status: 'error' }); return; }
        void operation.then(reply).catch(() => reply({ status: 'error' }));
        return;
      }
      const management = decodeMobileEmbedAccountManage(event.data);
      if (accountSource && management) {
        const reply = (ok: boolean) => accountFrame?.contentWindow?.postMessage(
          mobileEmbedAccountManageResultMessage(ok, management.requestId), accountWebOrigin,
        );
        void openAccountLink(management).then(() => reply(true)).catch(() => reply(false));
        return;
      }

      const authRequest = decodeMobileEmbedAuthRequest(event.data);
      if (accountSource && authRequest) {
        if (authRequest.provider) void auth.login(authRequest.provider);
        else navigateAccount(authSessionRef.current ? 'home' : 'sign-in');
        return;
      }

      if (accountSource && authClear) {
        if (!explicitAuthClear) {
          // Older websites can clear the marker before acknowledging the ticket.
          // Ignore pre-handoff restore failures and restart a sent handoff once.
          if ((accountSyncInFlightRef.current?.sent || accountSyncedTokenRef.current) && !recoverAccountHandoff()) {
            clearAccountSyncTimeout();
            setWebSurfaceStatus(current => ({ ...current, account: 'error' }));
          }
          return;
        }
        setParkedAccountFrame(null);
        parkedAccountSessionRef.current = null;
        clearAccountCachedRoute();
        clearAccountSyncTimeout();
        accountSyncInFlightRef.current = null;
        accountSyncedTokenRef.current = null;
        if (authSessionRef.current) {
          authSessionRef.current = null;
          void auth.logout();
        }
        navigateAccount('home');
        return;
      }

      const webSessionResult = decodeMobileEmbedWebSessionResult(event.data);
      if (webSessionResult?.surface === 'tools') {
        const pending = toolsHandoff.current;
        if (pending && event.source === toolsFrame && pending.frame === toolsFrame
          && pending.uid === authSessionRef.current?.user.uid && pending.id === webSessionResult.requestId) {
          if (webSessionResult.ok) webSessionGuard.acknowledge(pending.frame, pending.uid);
          setToolsAuthStatus(webSessionResult.ok ? null : { requestId: pending.id, status: 'error' });
        }
        return;
      }
      if (accountSource && webSessionResult) {
        const pending = accountSyncInFlightRef.current;
        if (!pending?.sent || pending.requestId !== webSessionResult.requestId) return;
        if (webSessionResult.ok) {
          pending.confirmed = true;
          pending.keepsDocument = webSessionResult.keepsDocument === true;
          revealAccountWebSession();
        } else if (!recoverAccountHandoff()) {
          clearAccountSyncTimeout();
          setWebSurfaceStatus((current) => ({ ...current, account: 'error' }));
          announce(copy.authError);
        }
        return;
      }

      const hapticRequest = decodeMobileEmbedHaptic(event.data);
      if (hapticRequest) {
        const frame = webFrameRefs.current[localSurface(hapticRequest.surface)];
        if (frame && event.source === frame.contentWindow && viewRef.current === localSurface(hapticRequest.surface)) {
          triggerHaptic(hapticRequest.kind);
        }
        return;
      }
      const pullRefresh = decodeMobileEmbedPullRefresh(event.data);
      if (pullRefresh) {
        const targetSurface = localSurface(pullRefresh.surface);
        const frame = webFrameRefs.current[targetSurface];
        if (!frame || event.source !== frame.contentWindow || viewRef.current !== targetSurface) return;
        if (connection !== 'online') {
          announce(copy.offline);
          // Let the page drop its spinner instead of waiting for a reload that cannot happen.
          (event.source as Window).postMessage({ type: 'cuberoot:mobile:pull-refresh-done', surface: pullRefresh.surface },
            webSurfaceOrigin(targetSurface));
          return;
        }
        if (targetSurface === 'competition' && webDepthRef.current.competition === 0) {
          clearWebSurfaceHandshake('competition');
          webBridgeReadyRef.current.competition = false;
          webSurfaceLoadedRef.current.competition = false;
          setWebSurfaceStatus(current => ({ ...current, competition: 'loading' }));
          setWebSurfaceReloadUrl(current => ({ ...current, competition: null }));
          setWebSurfaceRevision(current => ({ ...current, competition: current.competition + 1 }));
        } else {
          retryWebSurface(targetSurface);
        }
        return;
      }
      const external = decodeMobileEmbedExternal(event.data);
      if (external) {
        const frame = webFrameRefs.current[localSurface(external.surface)];
        if (!frame || event.source !== frame.contentWindow || viewRef.current !== localSurface(external.surface)) return;
        if (installedContentUnavailable(external.href, host.generativeAiDisabled)
          || (!communityAvailableRef.current && isInstalledCommunityHref(external.href))) { announce(copy.actionFailed); return; }
        // Library buttons using window.open or target="_blank" also belong to Timer.
        if (external.surface === 'tools') {
          const url = new URL(external.href);
          if (url.origin === SITE_ORIGIN && practiceDestination(url)) {
            openToolsRoute(url.href);
            return;
          }
        }
        void host.openExternal(external.href).catch(() => announce(copy.actionFailed));
        return;
      }

      const message = decodeMobileEmbedNavigation(event.data);
      if (!message) return;
      const navigation = { ...message, surface: localSurface(message.surface) };
      const frame = webFrameRefs.current[navigation.surface];
      if (!frame || event.source !== frame.contentWindow) return;
      let destination: URL;
      try {
        destination = new URL(navigation.href);
        if (destination.origin !== webSurfaceOrigin(navigation.surface)) return;
      } catch {
        return;
      }
      const request = navigation.sessionRequest;
      if (request === null && toolsSource && toolsHandoff.current?.frame === toolsFrame) {
        toolsHandoff.current = null;
        setToolsAuthStatus(null);
      }
      if (request && connection === 'online' && viewRef.current === publicTab && toolsFrame && event.source === toolsFrame && request.uid === authSessionRef.current?.user.uid
        && request.requestId !== toolsHandoff.current?.id) {
        const pending = { id: request.requestId, frame: toolsFrame, uid: request.uid };
        const decision = webSessionGuard.request(toolsFrame, pending.uid);
        if (decision === 'deny') {
          toolsHandoff.current = null;
          setToolsAuthStatus({ requestId: pending.id, status: 'error' });
        } else {
          // Older sites in a cookie-restricted WebView can invalidate a
          // sibling during restore. Drop speculative work only. A visited tab
          // owns its navigation stack, unsaved input and scroll position.
          for (const sibling of otherPublicTabs(publicTab)) {
            if (decision === 'recover' && openedWebViews[sibling] === 'preloaded' && webFrameRefs.current[sibling]) {
              clearWebSurfaceHandshake(sibling);
              webBridgeReadyRef.current[sibling] = false;
              webSurfaceLoadedRef.current[sibling] = false;
              setWebSurfaceStatus(current => ({ ...current, [sibling]: 'loading' }));
              setOpenedWebViews(current => current[sibling] === 'preloaded'
                ? { ...current, preloadSuspended: true, [sibling]: false } : current);
            }
          }
          toolsHandoff.current = pending;
          setToolsAuthStatus({ requestId: pending.id, status: 'loading' });
          const current = () => toolsHandoff.current === pending && authSessionRef.current?.user.uid === pending.uid
            && viewRef.current === publicTab && webFrameRefs.current[publicTab]?.contentWindow === toolsFrame;
          void auth.issueWebSessionTicket().then(({ ticket }) => {
            if (current()) toolsFrame.postMessage(mobileEmbedWebSessionMessage(ticket, pending.id, 'tools'), SITE_ORIGIN);
          }).catch(() => { if (current()) setToolsAuthStatus({ requestId: pending.id, status: 'error' }); });
        }
      }
      const previousHref = webLastHrefRef.current[navigation.surface];
      if (navigation.surface !== 'account' && viewRef.current === navigation.surface && previousHref !== navigation.href) {
        const next = practiceDestination(destination);
        // Web consumes the one-use coach token via replaceState. Keep that same
        // document active so its selected group and optional replay survive.
        const coachSessionActive = navigation.surface === 'tools' && onlineExerciseRef.current
          && (!next || next.mode === 'solo') && /\/timer\/?$/.test(destination.pathname)
          && new URL(toolsEntryRouteRef.current ?? '/', SITE_ORIGIN).searchParams.has('coachSession');
        if (navigation.surface === 'tools') {
          setOnlineExercise(coachSessionActive || next?.mode === 'online');
          if (coachSessionActive || next?.mode === 'online') setView('timer');
          else if (onlineExerciseRef.current) setView('tools');
        } else if (next?.mode === 'online') openToolsRoute(destination.href);
        // Router pushes and older sites can bypass the link click bridge.
        const currentRoute = destination.pathname.replace(/^\/(zh|en)(?=\/|$)/, '') + destination.search + destination.hash;
        if (next && !coachSessionActive && next.mode !== 'online'
          && (next.mode !== 'reference' || next.route !== currentRoute)) {
          openToolsRoute(destination.href);
          if (next.mode !== 'reference') {
            if (navigation.depth > 0) frame.contentWindow?.postMessage(mobileEmbedBackMessage('tools'), SITE_ORIGIN);
            else if (navigation.surface === 'tools') returnToolsToHomeRef.current();
            else if (navigation.surface === 'competition') returnCompetitionToHomeRef.current();
            else retryWebSurface('chat');
          }
        }
      }
      webLastHrefRef.current[navigation.surface] = navigation.href;
      if (navigation.surface === 'tools' && toolsEntryRouteRef.current !== null) {
        if (!isEmbeddedHomeRoute('tools', destination.pathname)) toolsEntrySeenRef.current = true;
        else if (toolsEntrySeenRef.current && navigation.depth === 0) {
          // The frame is back on home through history. Drop the entry without remounting it.
          toolsEntrySeenRef.current = false;
          toolsEntryAdoptRef.current = toolsHomeWebUrlRef.current;
          const mountedUrl = toolsWebUrlRef.current;
          toolsAdoptedSrcRef.current = mountedUrl;
          setWebSurfaceReloadUrl(current => current.tools ? current : { ...current, tools: mountedUrl });
          setToolsEntryRoute(null);
        }
      }
      if (navigation.surface === 'tools') toolsHomeNavigation.current = navigation.toolsHomeNavigation === true;
      if (host.listenDesktopNavigation && (navigation.surface === 'tools' || navigation.surface === 'competition')) {
        const history = desktopPublicHistory.current[navigation.surface];
        const index = history.lastIndexOf(navigation.href);
        if (index === -1) history.push(navigation.href);
        else history.length = index + 1;
      }
      if (navigation.surface === 'tools' && !isEmbeddedHomeRoute('tools', destination.pathname)) {
        setToolsSearchReady(false);
        setToolsSearchOpen(false);
      }
      // Reapply the bundled layout on client-side navigation, including direct
      // child-to-child transitions in website builds with the older bridge.
      if (floatingNavigation && previousHref !== navigation.href) {
        postWebSurfaceInit(navigation.surface);
      }
      const previousDepth = webDepthRef.current[navigation.surface];
      webDepthRef.current[navigation.surface] = navigation.depth;
      if (host.setBackPreview) {
        const { surface, depth, href } = navigation;
        const visits = previewVisits.current[surface];
        const visit = visits.get(depth);
        if (visit?.href !== href || previousHref !== href || previousDepth !== depth) {
          for (const index of visits.keys()) if (index > depth || index < depth - 12) visits.delete(index);
          const home = surface === 'tools' && isEmbeddedHomeRoute('tools', destination.pathname);
          const key = home && depth === 0 ? 'tools/home'
            : visit?.href === href ? visit.key : `web/${++nextPreviewVisit.current}`;
          visits.set(depth, { href, key });
          const parent = depth > 0 ? visits.get(depth - 1)?.key ?? null
            : surface === 'account' ? 'account/home' : home || surface === 'competition' || surface === 'chat' ? null : 'tools/home';
          setWebPreview(current => ({ ...current, [surface]: { page: key, parent } }));
        }
      }
      const usesChrome = navigation.usesChrome === true;
      setWebChrome(current => current[navigation.surface] === usesChrome
        ? current : { ...current, [navigation.surface]: usesChrome });
      if (navigation.surface === 'account') accountInlineSettingsRef.current = navigation.inlineAccountSettings === true;
      finishWebSurfaceHandshake(navigation.surface);
      if (navigation.surface === 'account') {
        void syncAccountWebSession();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [
    announce,
    webSessionGuard,
    openToolsRoute,
    connection,
    openedWebViews.tools,
    openedWebViews.chat,
    openedWebViews.competition,
    clearWebSurfaceHandshake,
    openAccountLink,
    accountEntryUrl,
    accountWebOrigin,
    auth.login,
    auth.loading,
    auth.busy,
    auth.accountReadError,
    auth.session,
    auth.logout,
    auth.issueWebSessionTicket,
    clearAccountCachedRoute,
    clearAccountSyncTimeout,
    copy.actionFailed,
    copy.authError,
    copy.offline,
    finishWebSurfaceHandshake,
    floatingNavigation,
    navigateAccount,
    postWebSurfaceInit,
    recoverAccountHandoff,
    revealAccountWebSession,
    selectPrimaryView,
    openAppAppearance,
    retryWebSurface,
    triggerHaptic,
    host,
    syncAccountWebSession,
    webSurfaceOrigin,
  ]);

  useEffect(() => {
    // Browser.open resolves before the login callback. Report later callback failures too.
    if (auth.busy) return;
    if (auth.error) {
      // A native sign-in failure does not invalidate the loaded account page.
      // Keep its form available for retry while reporting the failed handoff.
      announce(copy.authError);
    }
  }, [announce, auth.busy, auth.error, copy.authError]);

  useEffect(() => {
    if (!auth.session) {
      parkedAccountSessionRef.current = null;
      setParkedAccountFrame(null);
      clearAccountSyncTimeout();
      accountSyncInFlightRef.current = null;
      accountSyncedTokenRef.current = null;
      return;
    }
    void syncAccountWebSession();
  }, [accountDetails, auth.session?.token, clearAccountSyncTimeout, syncAccountWebSession, webSurfaceRevision.account]);

  const returnToolsToHome = useCallback(() => {
    const frame = webFrameRefs.current.tools?.contentWindow;
    if (frame && webBridgeReadyRef.current.tools && toolsHomeNavigation.current) {
      desktopPublicHistory.current.tools = [];
      frame.postMessage(mobileEmbedBackMessage('tools', language), SITE_ORIGIN);
      return;
    }
    // Older website builds only understand a single-step back.
    setToolsEntryRoute(null);
    setWebSurfaceReloadUrl(previous => ({ ...previous, tools: installedWebEntryUrl(siteUrl(language), language) }));
    setWebSurfaceRevision(previous => ({ ...previous, tools: previous.tools + 1 }));
  }, [language]);
  returnToolsToHomeRef.current = returnToolsToHome;

  const accountPreview = isAccountDetailsPage(accountPage) && webPreview.account
    ? webPreview.account
    : { page: `account/${accountPage}`, parent: accountPage === 'home' ? null
      : accountPage === 'recover-password' ? 'account/sign-in' : 'account/home' };
  const toolsPreview = webPreview.tools ?? { page: 'tools/home', parent: null };
  const fullscreenSolo = fullscreen && !practice && timerMode === 1;
  const timerPage = practice ? 'timer/practice' : fullscreenSolo ? 'timer/fullscreen' : timerMode === 1 ? 'timer' : `timer/${timerMode}`;
  const baseView = view === 'appearance' ? appearanceReturnRef.current : view;
  const basePreview = baseView === 'account' ? accountPreview : baseView === 'tools' ? toolsPreview
    : baseView === 'chat' ? webPreview.chat ?? { page: 'chat', parent: null }
    : baseView === 'competition' ? webPreview.competition ?? { page: 'competition', parent: null }
    : baseView === 'timer' ? { page: timerPage, parent: practice || fullscreenSolo ? 'timer' : timerMode === 1 || battleModeActive ? null : 'timer' }
    : { page: baseView, parent: timerPage };
  const modal = openOverlay ?? (trainerSubsetOpen || (statsOpen && 'stats') || (replayBlocking && 'replay')
    || (manualEntryOpen && 'manual') || (historyModalOpen && 'history-dialog') || (layoutEditing && 'layout')
    || ((searchOverlayOpen || toolsSearchOpen) && 'search'));
  const previewPage = view === 'appearance' ? 'appearance' : modal ? `${basePreview.page}/${modal}` : basePreview.page;
  const previewParent = view === 'appearance' || modal ? basePreview.page : basePreview.parent;
  const systemPreviewParent = !modal && (((view === 'tools' || view === 'chat' || view === 'competition') && webDepthRef.current[view] === 0)
    || (view === 'account' && accountPage === 'home')) ? 'timer' : previewParent;
  const previewScope = String(auth.session?.user.uid ?? 'guest') + '/' + language;
  const cacheable = !(view === 'account' && (accountPage === 'sign-in' || accountPage === 'recover-password'));
  const previewReady = store !== null;
  useLayoutEffect(() => {
    if (previewReady) host.setBackPreview?.({ page: previewPage, parent: previewParent, systemParent: systemPreviewParent, scope: previewScope, cacheable });
  }, [host, previewPage, previewParent, systemPreviewParent, previewScope, cacheable, previewReady]);

  useEffect(() => {
    if (!host.isInstalled() || !host.addBackButtonListener) return;
    let active = true;
    let removeListener: (() => Promise<void>) | undefined;
    void host.addBackButtonListener((source) => {
      if (!active) return;
      if (confirmControllerRef.current.dismiss()) return;
      if (bluetoothButtonRef.current?.getAttribute('aria-expanded') === 'true') {
        bluetoothButtonRef.current.click();
        return;
      }
      if (toolsBlePickerRef.current) { toolsBlePickerRef.current.cancel(); return; }
      // Back closes search first; never leave to Timer or exit the app from it.
      if (searchOverlayOpenRef.current || toolsSearchOpenRef.current) {
        setSearchOverlayOpen(false);
        setToolsSearchOpen(false);
        return;
      }
      const current = viewRef.current;
      if (current === 'account' && accountPageRef.current !== 'home' && webDepthRef.current.account === 0) {
        backFromAccount();
        return;
      }
      if (current === 'appearance') { setView(appearanceReturnRef.current); return; }
      if (layoutEditingRef.current) { finishLayoutEditing(); return; }
      if (trainerSubsetOpenRef.current) { trainerSubsetOpenRef.current = null; setTrainerSubsetOpen(null); return; }
      if (replayBlockingRef.current) { setReplayImportOpen(false); setReplaySolve(null); return; }
      if (statsOpenRef.current) { setStatsOpen(false); return; }
      if (current === 'history' && openOverlayRef.current === null && historyWorkspaceRef.current?.dismiss()) return;
      if (current === 'timer' && timerModeRef.current !== 1 && openOverlayRef.current === null) {
        if (battleReplayCloseRef.current) {
          battleReplayCloseRef.current();
          return;
        }
        if (battleOverlayCloseRef.current) {
          battleOverlayCloseRef.current();
          return;
        }
        if (battleModeActiveRef.current) {
          announce(copy.finishAttemptFirst);
          return;
        }
        timerModeRef.current = 1;
        setTimerMode(1);
        return;
      }
      if (current === 'timer' && practiceActive.current) {
        if (!practiceRunning.current) practiceBack.current?.();
        return;
      }
      if (current === 'tools' && onlineExerciseRef.current && !webDepthRef.current.tools) {
        setOnlineExercise(false);
        returnToolsToHomeRef.current();
        setView('timer');
        return;
      }
      const action = mobileBackAction({
        source,
        fullscreen: fullscreenRef.current,
        historyCompareMode: false,
        manualEntryOpen: manualEntryOpenRef.current,
        mutationBusy: timerContextMutationBusyRef.current,
        overlayOpen: openOverlayRef.current !== null || solverBlockingRef.current,
        phase: timerPhaseRef.current,
        view: current,
        webDepth: current === 'tools' || current === 'chat' || current === 'competition' || current === 'account'
          ? (webBridgeReadyRef.current[current] ? webDepthRef.current[current] : 0)
          : 0,
      });
      if (action === 'close-overlay') {
        if (toolDismissRef.current?.()) return;
        if ((openOverlayRef.current === TIMER_OVERLAY_IDS.stageSolver || solverBlockingRef.current) && solverDismissRef.current?.()) return;
        if (openOverlayRef.current === TIMER_OVERLAY_IDS.smartCubeDevice
          || openOverlayRef.current === TIMER_OVERLAY_IDS.smartTimerDevice
          || openOverlayRef.current === TIMER_OVERLAY_IDS.stackmatDevice) closeDeviceOverlayRef.current();
        if (openOverlayRef.current === TIMER_OVERLAY_IDS.solveDetail) {
          closeHistorySolveDetail();
          return;
        }
        openOverlayRef.current = null;
        setOpenOverlay(null);
        return;
      }
      if (action === 'close-history-compare') {
        historyWorkspaceRef.current?.dismiss();
        return;
      }
      if (action === 'close-manual-entry') {
        setManualEntryOpen(false);
        return;
      }
      if (action === 'exit-fullscreen') {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
        setFullscreen(false);
        return;
      }
      if (action === 'cancel-arm') {
        cancelTimerArmRef.current();
        return;
      }
      if (action === 'block-busy') {
        announce(copy.finishAttemptFirst);
        return;
      }
      if (action === 'close-subview') {
        // Android Back from a Tools or Competition deep link returns to that tab's home before leaving to Timer.
        if (source === undefined && current === 'tools' && !webDepthRef.current.tools
          && !isEmbeddedHomeRoute('tools', new URL(webLastHrefRef.current.tools || '/', SITE_ORIGIN).pathname)) {
          returnToolsToHome();
          return;
        }
        if (source === undefined && current === 'competition' && !webDepthRef.current.competition
          && competitionEntryRouteRef.current !== null) {
          returnCompetitionToHomeRef.current();
          return;
        }
        setView('timer');
        return;
      }
      if (action === 'embedded-back' && (current === 'tools' || current === 'chat' || current === 'competition' || current === 'account')) {
        webFrameRefs.current[current]?.contentWindow?.postMessage(
          mobileEmbedBackMessage(bridgeSurface(current)),
          webSurfaceOrigin(current),
        );
        return;
      }
      if (action === 'stay') {
        // Direct links can be the first document in Tools, with no iframe history.
        if (current === 'tools' && !isEmbeddedHomeRoute('tools', new URL(webLastHrefRef.current.tools || '/', SITE_ORIGIN).pathname)) {
          returnToolsToHome();
        } else if (current === 'competition' && competitionEntryRouteRef.current !== null) {
          returnCompetitionToHomeRef.current();
        }
        return;
      }
      void host.exitApp?.();
    }, () => {
      const current = viewRef.current;
      const dialogs = document.querySelectorAll<HTMLElement>('dialog[open], [role="dialog"]');
      const dialog = Array.from(dialogs).reverse().find(element => element.getClientRects().length > 0);
      if (dialog) return dialog;
      const shell = shellRef.current;
      if (!shell) return null;
      if (searchOverlayOpenRef.current) return document.querySelector('.navigation-search-overlay:not([hidden])');
      if (toolsSearchOpenRef.current) return shell.querySelector('.web-surface:not([hidden])');
      if (current === 'competition' || current === 'chat') {
        return webDepthRef.current[current] ? shell.querySelector('.web-surface:not([hidden])') : null;
      }
      if (current === 'tools') {
        const path = new URL(webLastHrefRef.current.tools || '/', SITE_ORIGIN).pathname;
        if (!webDepthRef.current.tools && isEmbeddedHomeRoute('tools', path)) return null;
        return shell.querySelector('.web-surface:not([hidden])');
      }
      if (current === 'account') {
        if (accountPageRef.current === 'home') return null;
        return shell.querySelector('.installed-account, .web-surface--account:not([hidden])');
      }
      if (current === 'appearance') return shell.querySelector('.app-appearance-settings');
      if (current === 'history') return shell.querySelector('.history-view');
      if (current === 'timer' && practiceActive.current) return shell.querySelector('.installed-practice');
      if (current === 'timer' && (fullscreenRef.current || timerModeRef.current !== 1) && !battleModeActiveRef.current) {
        return shell.querySelector('.view-container');
      }
      return null;
    }).then((handle) => {
      if (!active) {
        void handle.remove();
        return;
      }
      removeListener = handle.remove;
    }).catch(() => undefined);
    return () => {
      active = false;
      void removeListener?.();
    };
  }, [announce, closeHistorySolveDetail, copy.finishAttemptFirst, host, backFromAccount, returnToolsToHome, webSurfaceOrigin]);

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    onFullscreenChange();
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!storeLoaded || !host.netBattle) return;
    const { client, sessions } = host.netBattle;
    netRecordingOutbox.setUploader(record => uploadNetRecordedAttempt(record, client, sessions));
    void netRecordingOutbox.retry();
  }, [host.netBattle, storeLoaded]);

  useEffect(() => {
    if (!host.watchTimer || !storeLoaded) return;
    return startWatchTimerSync(host.watchTimer, repository, async (operation) => {
      const revision = storeSnapshotGateRef.current.beginMutation();
      try {
        const data = await operation();
        storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
      } catch (error) {
        await storeSnapshotGateRef.current.reloadIfLatest(revision, () => repository.load(), applyStoreSnapshot);
        throw error;
      }
    });
  }, [host, applyStoreSnapshot, storeLoaded]);

  // A slow native read must not block unrelated tabs. Never race a pending
  // transaction with a second repository or substitute an empty database.
  useEffect(() => {
    if (storeLoaded) return;
    let active = true;
    let retry: number | undefined;
    const reveal = window.setTimeout(() => setSlowLaunch(true), 2000);
    const open = async (attempt: number) => {
      if (!active || storeRef.current) return;
      try {
        const data = await repository.open();
        if (active && !storeRef.current) applyStoreSnapshot(data);
      } catch (error) {
        if (!active || storeRef.current) return;
        const invalid = error instanceof CorruptTimerStoreError;
        if (!invalid && attempt < 2) {
          retry = window.setTimeout(() => void open(attempt + 1), attempt === 0 ? 250 : 750);
          return;
        }
        window.clearTimeout(reveal);
        setLoadError(error instanceof Error ? error : new Error('Timer storage unavailable'));
        if (!invalid && loadAttempt === 0 && viewRef.current === 'timer' && !shellRef.current) {
          // Account home is bundled and works even when the device is offline.
          setView('account');
          announce(COPY[preferredLanguage()].timerUnavailable);
        }
      }
    };
    // StrictMode disposes its probe before the first native request.
    queueMicrotask(() => void open(0));
    return () => {
      active = false;
      window.clearTimeout(reveal);
      window.clearTimeout(retry);
    };
  }, [announce, applyStoreSnapshot, loadAttempt, storeLoaded]);

  const retryTimerLoad = useCallback(() => {
    setToast(current => current === COPY[preferredLanguage()].timerUnavailable ? '' : current);
    setLoadError(null);
    setLoadAttempt(current => current + 1);
  }, []);
  useEffect(() => {
    if (storeLoaded || !loadError || loadError instanceof CorruptTimerStoreError) return;
    const resume = () => {
      if (document.visibilityState === 'visible') retryTimerLoad();
    };
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, [loadError, retryTimerLoad, storeLoaded]);

  useEffect(() => {
    if (!storeLoaded) return;
    let active = true;
    void repository.importRecoveryAction().then(available => {
      if (active) setUndoAction(available);
    }).catch(() => { /* An unavailable undo snapshot must not block startup. */ });
    return () => { active = false; };
  }, [storeLoaded]);

  useEffect(() => {
    let active = true;
    let removeListener: (() => Promise<void>) | undefined;
    const updateNetwork = (connected: boolean) => {
      if (!active) return;
      networkRef.current = connected ? 'online' : 'offline';
      setConnection(networkRef.current);
    };
    void host.getNetworkStatus().then(updateNetwork, () => updateNetwork(navigator.onLine));
    void host.addNetworkListener(updateNetwork).then((handle) => {
      if (active) removeListener = handle.remove;
      else void handle.remove();
    });
    return () => {
      active = false;
      void removeListener?.();
    };
  }, [host]);

  const slotMatchesActiveSource = currentScrambleEntry !== null
    && currentScrambleEntry.event === activeEvent
    && currentScrambleEntry.source === scrambleSource
    && currentScrambleEntry.sourceIdentity === activeScrambleIdentity;
  const emptyScrambleAllowed = timerScrambleAllowsEmptySlot(
    activeEvent,
    scrambleSource,
  );
  const manualEntryEnabled = !timerEventUsesStopwatch(activeEvent) || !!store?.settings.manualInput;
  const attemptCanStart = timerCanStartAttempt({
    availability: scrambleAvailability === 'ready'
      ? 'ready'
      : scrambleAvailability === 'loading' ? 'loading' : 'unavailable',
    emptyScrambleAllowed,
    scramble,
    sourceMatches: slotMatchesActiveSource,
  });
  const attemptCanStartRef = useRef(attemptCanStart);
  attemptCanStartRef.current = !layoutEditing && attemptCanStart;
  const attemptRef = useRef<MobileScrambleAttemptSnapshot | null>(null);
  const smartCubeAttemptProducerRef = useRef(new SmartCubeAttemptProducer());
  const smartCubeMoveSubscribersRef = useRef(new Set<(move: string, timestamp: number) => void>());
  useEffect(() => {
    const gesture = autoRecapDismissGestureRef.current;
    if (!historyDetail?.autoRecap || historyDetail.context !== historyContext
      || openOverlay !== TIMER_OVERLAY_IDS.solveDetail) {
      gesture.reset();
      return;
    }
    // Resizing does not remount the detail or fire onEntered again.
    if (wideLayout) return;
    const subscribers = smartCubeMoveSubscribersRef.current;
    const onMove = (move: string) => {
      const current = historyDetailRef.current;
      if (!current?.autoRecap || current.context !== historyContext
        || current.solveId !== historyDetail.solveId || current.closeRequested
        || openOverlayRef.current !== TIMER_OVERLAY_IDS.solveDetail) return;
      if (!gesture.observe(move)) return;
      const next = { ...current, closeRequested: true };
      historyDetailRef.current = next;
      setHistoryDetail(next);
    };
    subscribers.add(onMove);
    return () => { subscribers.delete(onMove); };
  }, [wideLayout, historyDetail?.autoRecap, historyDetail?.context, historyDetail?.solveId, historyContext, openOverlay]);

  const smartCubeQuatRef = useRef<Quat | null>(null);
  const smartCubeLastFaceletsRef = useRef<string | null>(null);
  const smartCubeReferenceRef = useRef<Quat | null>(null);
  const [smartCubeCalibration, setSmartCubeCalibration] = useState(0);
  const calibrationReferenceRef = useRef<Quat | null>(null);
  const resetSmartCubeOrientation = () => {
    calibrationReferenceRef.current = smartCubeQuatRef.current ? { ...smartCubeQuatRef.current } : null;
    if (timerPhaseRef.current !== 'running' && smartCubeQuatRef.current) {
      smartCubeReferenceRef.current = { ...smartCubeQuatRef.current };
    }
    setSmartCubeCalibration(value => value + 1);
  };
  const [smartCubeRenderedView, setSmartCubeRenderedView] = useState('net');
  const connectedSmartCubeRef = useRef<Solve['device']>(undefined);
  const reviewCube = useMemo(() => {
    const device = connectedSmartCubeRef.current;
    return openOverlay === TIMER_OVERLAY_IDS.videoReview && device && (activeEvent === '333' || activeEvent === '333oh')
      ? new ReviewCubeCapture(device, activeEvent, smartCubeReferenceRef.current ?? undefined) : undefined;
  }, [openOverlay, activeEvent]);
  const smartCubeAttemptDeviceRef = useRef<Solve['device']>(undefined);
  const externalActiveRef = useRef(false);
  const externalAttemptRef = useRef<{ kind: 'smart-timer' | 'stackmat'; sessionId: string } | null>(null);
  const trainingTimingMode = () => !externalActiveRef.current && externalAttemptRef.current === null
    && timerSupportsTrainingTiming(activeEventRef.current) && connectedSmartCubeRef.current
    ? storeRef.current?.settings.trainingStartMode ?? 'first-turn' : undefined;
  const [attemptSplitState, setAttemptSplitState] = useState<TimerAttemptSplitState>({ stages: {} });
  const [attemptSplitRecorder] = useState(() => new TimerAttemptSplitRecorder(setAttemptSplitState));
  const attemptStartedAtRef = useRef(0);
  const { solve: liveSolve, publish: publishLiveSolve, clear: clearLiveSolve } = useLiveSmartCubeAttempt(
    smartCubeAttemptProducerRef.current, () => timerPhaseRef.current === 'running' && attemptRef.current
      ? { startedAt: attemptStartedAtRef.current, event: attemptRef.current.event, scramble: attemptRef.current.scramble }
      : null, store?.settings.liveSolutionAnalysis ?? true);
  const [liveStageTarget, setLiveStageTarget] = useState<HTMLDivElement | null>(null);
  const externalOperationRef = useRef(0);
  const [externalConnectAttempt, setExternalConnectAttempt] = useState<{kind: 'smart-timer' | 'stackmat'; promise: Promise<void>} | null>(null);
  const completeSolve = useCallback((result: SolveResult) => {
    clearLiveSolve();
    const splitResult = attemptSplitRecorder.finish(result.timeMs);
    const displayedEntry = currentScrambleEntry;
    const attempt = attemptRef.current
      ?? (displayedEntry ? mobileScrambleAttemptSnapshot(displayedEntry) : null);
    attemptRef.current = null;
    const sessionId = externalAttemptRef.current?.sessionId ?? storeRef.current?.database.activeSessionId;
    if (!attempt || !sessionId) {
      smartCubeAttemptProducerRef.current.reset();
      announce(copy.actionFailed);
      return;
    }
    const { bld, stages } = splitResult;
    const multiAttempt = Boolean(trainingRef.current);
    if (!multiAttempt) advanceDisplayedScramble();
    const revision = storeSnapshotGateRef.current.beginMutation();
    const solve = repository.prepareSolve({
      ...(attempt.caseId ? { caseId: attempt.caseId } : {}),
      event: attempt.event,
      inspectionMs: result.inspectionMs || undefined,
      ...(result.trainingStartMode ? { trainingStartMode: result.trainingStartMode } : {}),
      ...(bld ? { bld } : {}),
      ...(stages ? { stages } : {}),
      penalty: result.autoPenalty,
      scramble: attempt.scramble,
      scrambleSource: attempt.scrambleSource,
      timeMs: result.timeMs,
    });
    Object.assign(solve, smartCubeAttemptProducerRef.current.finishSolveFields(solve));
    setReadout({ context: sessionId, solve, pending: true });
    const ownerAtSaveStart = wcaAutoMarkOwnerKey(authSessionRef.current);
    const recapRevision = recapAttemptRevisionRef.current;
    void repository.savePreparedSolve(solve, sessionId).then((data) => {
      storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
      markSavedWcaSolve(solve, ownerAtSaveStart);
      if (!multiAttempt && recapRevision === recapAttemptRevisionRef.current
        && storeRef.current?.database.activeSessionId === sessionId
        && activeEventRef.current === solve.event && viewRef.current === 'timer'
        && storeRef.current?.settings.autoOpenSolution && solve.device && solve.moves?.length) {
        setSolverOpenRequest(value => value + 1);
      }
      if (!multiAttempt && recapRevision === recapAttemptRevisionRef.current
        && storeRef.current?.database.activeSessionId === sessionId
        && activeEventRef.current === solve.event && viewRef.current === 'timer'
        && shouldAutoRecap(solve, storeRef.current?.settings ?? {})) {
        const saved = data.database.dataBySession[sessionId]?.[solve.event]?.find(item => item.id === solve.id);
        if (saved) {
          // Match Web: narrow screens open full detail over the timer; wide
          // screens keep the completed reconstruction in the workspace rail.
          setRecapSolveId(saved.id);
          if (!wideLayoutRef.current) openHistorySolveDetail(saved, false, true);
        }
      }
    }).catch(() => {
      setPendingSolves((current) => current.some((pending) => pending.solve === solve)
        ? current
        : [...current, { ownerAtSaveStart, sessionId, solve }]);
      void recoverLatestStoreSnapshot(revision).catch(() => undefined);
    });
  }, [
    advanceDisplayedScramble,
    announce,
    applyStoreSnapshot,
    attemptSplitRecorder,
    currentScrambleEntry,
    clearLiveSolve,
    markSavedWcaSolve,
    openHistorySolveDetail,
    recoverLatestStoreSnapshot,
  ]);

  const retryPendingSolve = useCallback(() => {
    const pending = pendingSolves[0];
    if (!pending || retryingPendingSolveRef.current) return;
    retryingPendingSolveRef.current = true;
    setRetryingPendingSolve(true);
    const revision = storeSnapshotGateRef.current.beginMutation();
    void repository.savePreparedSolve(pending.solve, pending.sessionId).then((data) => {
      setPendingSolves((current) => current.filter((candidate) => candidate !== pending));
      storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
      markSavedWcaSolve(pending.solve, pending.ownerAtSaveStart);
    }).catch((error: unknown) => {
      void recoverLatestStoreSnapshot(revision).catch(() => undefined);
      announce(error instanceof TimerSessionRepositoryError && error.failure === 'unknown-session'
        ? copy.saveSessionMissing
        : copy.saveRetryFailed);
    }).finally(() => {
      retryingPendingSolveRef.current = false;
      setRetryingPendingSolve(false);
    });
  }, [announce, applyStoreSnapshot, copy.saveRetryFailed, copy.saveSessionMissing, markSavedWcaSolve, pendingSolves, recoverLatestStoreSnapshot]);

  const timer = useTimerController({
    inputBlocked: () => externalActiveRef.current || nativeMenuPending.current,
    smartCubeActive: () => Boolean(smartCubeAttemptDeviceRef.current
      || (connectedSmartCubeRef.current && timerSmartCubeStartsAttemptOnTurn(activeEventRef.current))),
    trainingStartMode: trainingTimingMode,
    canManualArmTraining: () => smartCubeGuidance.match === true,
    onTransition: transition => {
      timerPhaseRef.current = transition.state.phase;
      if (transition.effects.includes('reset')) setReadout(null);
      onTimerSoundTransition(transition);
    },
    canStart: training ? Boolean(training.activeId) : attemptCanStart && timerEventUsesStopwatch(activeEvent),
    enabled: view !== 'settings' && timerVisible
      && timerMode === 1
      && timingEnabled
      && !manualEntryOpen
      && !timerOverlayBlocking
      && !timerContextMutationBusy,
    holdMs: padMode ? STACKMAT_PAD_HOLD_MS : (store?.settings.holdMs ?? DEFAULT_TIMER_TIMING_SETTINGS.holdMs),
    inspectionSec: store?.settings.inspectionSec ?? 0,
    onComplete: completeSolve,
    onStart: (startedAtMs, cubeStart) => {
      recapAttemptRevisionRef.current++;
      setReadout(null);
      setRecapSolveId(null);
      const entry = trainingRef.current ? trainingRef.current.active()?.context?.entry
        : scrambleHistoryRef.current.list[scrambleHistoryRef.current.idx];
      if (!entry
        || entry.availability !== 'ready'
        || entry.event !== activeEventRef.current
        || (entry.source !== scrambleSourceRef.current
          && !(trainingRef.current && offlineWcaFallback && entry.source === 'wca'))
        || entry.sourceIdentity !== scrambleIdentityFor(entry.source, entry.event)) return;
      attemptRef.current = mobileScrambleAttemptSnapshot(entry);
      if (connectedSmartCubeRef.current) {
        attemptRef.current = {
          ...attemptRef.current,
          scramble: timerSmartCubeAttemptScramble(entry.event, entry.scramble, storeRef.current?.settings.preScrT),
        };
      }
      attemptStartedAtRef.current = startedAtMs;
      clearLiveSolve();
      smartCubeAttemptDeviceRef.current = connectedSmartCubeRef.current;
      attemptSplitRecorder.begin({
        bldMemo: (storeRef.current?.settings.bldMemo ?? true) && isBldEvent(entry.event),
        multiStage: (storeRef.current?.settings.multiStage ?? false)
          && timerSupportsStageSplits(entry.event),
      });
      const reference = smartCubeReferenceRef.current;
      const initial = smartCubeQuatRef.current;
      smartCubeAttemptProducerRef.current.begin(startedAtMs, connectedSmartCubeRef.current,
        storeRef.current?.settings.recordGyro && reference && initial
          ? { reference, initial, orientation: timerSmartCubeTrainingOrientation(activeEvent, storeRef.current?.settings.preScrT) }
          : undefined, cubeStart);
      if (storeRef.current?.settings.recordGyro && smartCubeQuatRef.current) {
        smartCubeAttemptProducerRef.current.recordGyro(smartCubeQuatRef.current, 0);
      }
      timerPhaseRef.current = 'running';
    },
  });
  // A solve started without room for the rail stays focused when the iPad rotates.
  const idleSolverWide = useRef(wideLayout);
  useLayoutEffect(() => {
    if (timer.machine.phase !== 'running') idleSolverWide.current = wideLayout;
  }, [timer.machine.phase, wideLayout]);
  timingRunningRef.current = timer.machine.phase === 'running';
  const [notificationOpens] = useState(() => new NotificationOpenQueue());
  const [notificationRevision, refreshNotificationOpen] = useState(0);
  useEffect(() => {
    if (!host.addNotificationOpenListener) return;
    let active = true;
    const listener = host.addNotificationOpenListener(value => {
      if (!active) return;
      notificationOpens.offer(value);
      refreshNotificationOpen(n => n + 1);
    });
    void listener.catch(() => { /* Notification transport cannot block the app. */ });
    return () => { active = false; void listener.then(h => h.remove()).catch(() => undefined); };
  }, [host, notificationOpens]);
  useEffect(() => {
    const token = auth.session?.token;
    const route = notificationOpens.take(auth.session?.user.uid,
      !auth.loading && !auth.busy && !auth.accountReadError && store !== null,
      !['idle', 'stopped'].includes(timer.machine.phase) || battleModeActive || practiceRunning.current || timerContextMutationBusyRef.current,
      token && connection !== 'offline' ? {
        resolve: id => resolveInboxHomework(id, token),
        refresh: () => refreshNotificationOpen(n => n + 1),
      } : undefined);
    if (!route) return;
    setSearchOverlayOpen(false);
    setToolsSearchOpen(false);
    if (cubingAnnouncementLink(route)) {
      void host.openExternal(route).catch(() => announce(copy.actionFailed));
      return;
    }
    if (route.startsWith('/notifications?open=')) {
      // A notification is an explicit destination, not a second tap on Me
      // (which would reset the account stack to its home screen).
      setView('account');
      navigateAccount('notifications', route);
      return;
    }
    if (competitionPushLink(route)) {
      cancelTimerArmRef.current();
      setOpenOverlay(null);
      setCompetitionEntryRoute(route);
      clearWebSurfaceHandshake('competition');
      webBridgeReadyRef.current.competition = false;
      webSurfaceLoadedRef.current.competition = false;
      webDepthRef.current.competition = 0;
      webLastHrefRef.current.competition = '';
      setWebSurfaceStatus(current => ({ ...current, competition: 'loading' }));
      setWebSurfaceReloadUrl(current => ({ ...current, competition: null }));
      setWebSurfaceRevision(current => ({ ...current, competition: current.competition + 1 }));
      setOpenedWebViews(current => current.competition === 'visited' ? current : { ...current, competition: 'visited' });
      setView('competition');
      return;
    }
    // Reuse Tools' real website surface and its back/auth bridge, including when
    // another Tools page was already open or a retry URL was retained.
    clearWebSurfaceHandshake('tools');
    webBridgeReadyRef.current.tools = false;
    webSurfaceLoadedRef.current.tools = false;
    webDepthRef.current.tools = 0;
    webLastHrefRef.current.tools = '';
    setWebSurfaceStatus(current => ({ ...current, tools: 'loading' }));
    setWebSurfaceReloadUrl(current => ({ ...current, tools: null }));
    setWebSurfaceRevision(current => ({ ...current, tools: current.tools + 1 }));
    openToolsRoute(route);
  }, [notificationOpens, notificationRevision, connection, auth.session?.token, auth.loading, auth.busy, auth.accountReadError, auth.session?.user.uid, store,
    timer.machine.phase, battleModeActive, timerContextMutationBusy, clearWebSurfaceHandshake, openToolsRoute, navigateAccount]);
  useEffect(() => {
    if (timer.machine.phase !== 'running') smartCubeAttemptDeviceRef.current = undefined;
  }, [timer.machine.phase]);
  timerPhaseRef.current = timer.machine.phase;
  cancelTimerArmRef.current = timer.cancelArm;
  const timerRef = useRef(timer);
  timerRef.current = timer;
  const external = useExternalDevices(host, language, (kind, event) => {
    // Choosing manual scrambles focuses the inline queue automatically. It can
    // coexist with cube-guided training, but cannot start an external timer.
    if (event.state === 'RUNNING' && (hardwareBlocked()
      || (manualScrambleInput.current !== null && document.activeElement === manualScrambleInput.current))) return;
    if (practiceActive.current) {
      const targetKind = kind === 'smart-timer' ? 'bluetooth' : 'stackmat';
      const handlers = practiceExternalInputRef.current;
      if (!handlers) return;
      if (event.state === 'DISCONNECT') {
        if (targetKind === 'bluetooth') handlers.onConnectionLost();
        else handlers.onCancel('stackmat');
      } else if (event.state === 'IDLE' || event.state === 'GAN_RESET') {
        handlers.onCancel(targetKind);
      } else if (event.state === 'RUNNING') {
        handlers.onStart(targetKind, event.solveTime ?? 0);
      } else if (event.state === 'STOPPED'
        && typeof event.solveTime === 'number'
        && Number.isFinite(event.solveTime)
        && event.solveTime >= 0) {
        handlers.onStop(targetKind, event.solveTime);
      }
      return;
    }
    const attempt = externalAttemptRef.current;
    if (event.state === 'DISCONNECT' || event.state === 'IDLE' || event.state === 'GAN_RESET') {
      if (attempt?.kind === kind) {
        externalAttemptRef.current = null;
        attemptRef.current = null;
        timer.reset();
        smartCubeSoloController.setRunning(false);
      }
      return;
    }
    if (event.state === 'RUNNING') {
      if (attempt || timerPhaseRef.current === 'running' || timerMode !== 1 || !timerVisible || view === 'settings'
        || !attemptCanStartRef.current) return;
      const sessionId = storeRef.current?.database.activeSessionId;
      const entry = scrambleHistoryRef.current.list[scrambleHistoryRef.current.idx];
      if (!sessionId || !entry) return;
      if (['ready', 'inspecting', 'holding'].includes(timerPhaseRef.current)) timer.cancelArm();
      externalAttemptRef.current = { kind, sessionId };
      if (timer.startExternal(event.solveTime ?? 0)) {
        smartCubeSoloController.setRunning(true);
      } else externalAttemptRef.current = null;
    }
    if (event.state === 'STOPPED' && attempt?.kind === kind && timerPhaseRef.current === 'running'
      && typeof event.solveTime === 'number' && Number.isFinite(event.solveTime) && event.solveTime >= 0) {
      timer.stopExternal(event.solveTime, event.inspectTime);
      smartCubeSoloController.setRunning(false);
      externalAttemptRef.current = null;
    }
  });
  const externalActive = external.timer.status.connected || external.stackmat.status.listening;
  externalActiveRef.current = externalActive;
  useEffect(() => {
    if (externalActive && ['ready', 'inspecting', 'holding'].includes(timerPhaseRef.current)) timer.cancelArm();
  }, [externalActive, timer.cancelArm, timer.machine.phase]);
  const externalModalOpen = openOverlay === TIMER_OVERLAY_IDS.smartTimerDevice || openOverlay === TIMER_OVERLAY_IDS.stackmatDevice;
  const previousExternalModalRef = useRef(false);
  useEffect(() => {
    if (previousExternalModalRef.current && !externalModalOpen) {
      externalOperationRef.current++;
      external.resolveMac(null);
      if (!external.timer.status.connected) external.timer.disconnect();
      if (!external.stackmat.status.listening) external.stackmat.stop();
    }
    previousExternalModalRef.current = externalModalOpen;
  }, [externalModalOpen, external]);
  host.useTimerEffects(timerMode === 1
    ? timer.machine.phase
    : battleModeActive ? 'running' : 'idle');

  useEffect(() => {
    const onDocumentPointerDown = (event: PointerEvent) => {
      if (padMode) return;
      if (shouldIgnoreTimerTarget(event.target)) return;
      const target = event.target as Node | null;
      const insideTimingSurface = Boolean(
        surfaceRef.current && target && surfaceRef.current.contains(target),
      );
      if (timerShouldStopFromExternalPointer(
        timerPhaseRef.current,
        insideTimingSurface,
      )) timer.pressDown();
    };
    document.addEventListener('pointerdown', onDocumentPointerDown);
    return () => document.removeEventListener('pointerdown', onDocumentPointerDown);
  }, [padMode, timer.pressDown]);

  const trainingMask = useMemo(() => trainingCubeMask(activeEvent), [activeEvent]);
  const trainingOrientation = timerSmartCubeTrainingOrientation(activeEvent, store?.settings.preScrT);
  const previousTrainingOrientationRef = useRef(trainingOrientation);
  useLayoutEffect(() => { if (!trainingRef.current) smartCubeReferenceRef.current = null; }, [scramble, trainingOrientation]);
  useLayoutEffect(() => {
    if (previousTrainingOrientationRef.current !== trainingOrientation) {
      previousTrainingOrientationRef.current = trainingOrientation;
      timer.cancelArm();
    }
  }, [trainingOrientation, timer.cancelArm]);
  const smartCubeTarget = useMemo(() => (
    timerSupportsSmartCubeAutoTiming(activeEvent) && scramble.length > 0
      ? smartCubeTargetFacelets(scramble, trainingOrientation)
      : null
  ), [activeEvent, scramble, trainingOrientation]);
  const [smartCubeAnchor, setSmartCubeAnchor] = useState<LiveSmartCubeAnchorSnapshot>({ moves: [], algAnchored: false });
  const [smartCubeAnchorController] = useState(() => new LiveSmartCubeAnchor({
    solve: solveMobileSmartCubeAnchor,
    onChange: setSmartCubeAnchor,
  }));
  const [illegalTurns, setIllegalTurns] = useState(0);
  useEffect(() => { setIllegalTurns(0); }, [timer.machine.inspectionStartedAtMs]);
  const cubeTimerOptions = useMemo<SmartCubeSoloTimerControllerOptions<InstalledSmartCubeMoveMetadata>>(() => ({
    armFromCube: (timestamp, clock) => {
      const armed = timerRef.current.armFromCube(timestamp, clock);
      if (armed) timerPhaseRef.current = trainingTimingMode()
        ? trainingTimingMode() === 'first-turn' ? 'ready' : 'inspecting'
        : (storeRef.current?.settings.inspectionSec ?? 0) > 0 ? 'inspecting' : 'ready';
      return armed;
    },
    autoReadyOnScramble: () => trainingRef.current ? true : trainingTimingMode() ? trainingTimingMode() !== 'manual'
      : storeRef.current?.settings.bluetoothAutoReady === 'scrambled',
    isInputBlocked: hardwareBlocked,
    canStartAttempt: () => !hardwareBlocked() && (trainingRef.current ? Boolean(trainingRef.current.active()?.context) && !layoutEditingRef.current : attemptCanStartRef.current),
    isExternalTimerActive: () => externalActiveRef.current || externalAttemptRef.current !== null,
    getPhase: () => timerPhaseRef.current,
    correctionLimit: () => storeRef.current?.settings.smartCubeCorrectionLimit,
    isTimingEnabled: () => timingEnabledRef.current,
    onGuidanceChange: setSmartCubeGuidance,
    onMove: ({ move, timestamp }) => {
      for (const subscriber of smartCubeMoveSubscribersRef.current) subscriber(move, timestamp);
    },
    recordMove: ({ move, timestamp, clock }) => {
      if (!smartCubeAttemptProducerRef.current.recordMove(move, timestamp, clock)) return;
      publishLiveSolve();
      const attempt = attemptRef.current;
      if (!attempt) return;
      attemptSplitRecorder.observeMoves({
        event: attempt.event,
        moves: smartCubeAttemptProducerRef.current.snapshotMoves(),
        scramble: attempt.scramble,
        timeMs: Math.max(0, timestamp - attemptStartedAtRef.current),
      });
    },
    solve: solveMobileSmartCubeFixup,
    startFromCube: (timestamp, clock) => timerRef.current.startFromCube(timestamp, clock),
    stopFromCube: (timestamp, clock) => {
      const stopped = timerRef.current.stopFromCube(timestamp, clock);
      if (stopped) timerPhaseRef.current = 'stopped';
      return stopped;
    },
  }), [attemptSplitRecorder]);
  const smartCubeSoloController = useMemo(() => new SmartCubeSoloTimerController(cubeTimerOptions), [cubeTimerOptions]);
  const nextCubeScramble = useRef(nextScramble);
  nextCubeScramble.current = nextScramble;
  const poses = useRef(new Map<string, { current: Quat | null }>());
  function poseFor(id: string) {
    let pose = poses.current.get(id);
    if (!pose) { pose = { current: null }; poses.current.set(id, pose); }
    return pose;
  }
  const owner = useRef('cube-1');
  const cubeDevices = useRef(new Map<string, Solve['device']>());
  const anchors = useRef(new Map<string, LiveSmartCubeAnchor>());
  const [calibrations, setCalibrations] = useState<Record<string, number>>({});
  const addingRef = useRef(false);
  const [multi] = useState(() => new MultiCubeTrainingController<CubeTicket, InstalledSmartCubeMoveMetadata>({
    timer: cubeTimerOptions,
    onChange: setTraining,
    onActive(id) {
      // A BLE notification can contain both the handoff and the next turn.
      // Update the recorder's device before React publishes the new active slot.
      owner.current = id;
      connectedSmartCubeRef.current = cubeDevices.current.get(id);
      smartCubeQuatRef.current = poseFor(id).current;
      smartCubeReferenceRef.current = smartCubeQuatRef.current;
      calibrationReferenceRef.current = null;
      setSmartCubeCalibration(n => n + 1);
    },
    onNeedScramble() { nextCubeScramble.current(scrambleSourceRef.current, activeEventRef.current); },
    onDisplay({ entry }) {
      const history = scrambleHistoryRef.current;
      const idx = history.list.findIndex(item => item.id === entry.id);
      writeScrambleHistory(idx < 0 ? histPush(history, entry) : { list: history.list, idx });
    },
    onCancelArm() { timerRef.current.cancelArm(); timerPhaseRef.current = 'idle'; },
  }));
  useEffect(() => () => multi.reset(false), [multi]);
  const dismissSmartCubePanel = useCallback(() => {
    if (openOverlayRef.current !== TIMER_OVERLAY_IDS.smartCubeDevice) return;
    openOverlayRef.current = null;
    setOpenOverlay(current => current === TIMER_OVERLAY_IDS.smartCubeDevice ? null : current);
  }, []);
  const pool = useCubePool(host, (id): InstalledAppSmartCubeOptions => ({
    language,
    onConnectionEvent: (event) => {
      if (event.kind === 'disconnected') {
        poseFor(id).current = null;
        if (id === owner.current) smartCubeQuatRef.current = null;
      }
      if (id !== owner.current) return;
      if (timerModeRef.current !== 1 && (event.kind === 'disconnected' || event.kind === 'error')) {
        battleSmartCubeHandlersRef.current?.onConnectionLost?.();
      }
      if (event.kind === 'disconnected') { reviewCube?.disconnect(); announce(copy.smartCubeDisconnected); }
      else if (event.kind === 'error') announce(copy.smartCubeError);
    },
    onGyro: (quaternion, timestamp) => {
      poseFor(id).current = quaternion;
      if (id !== owner.current) return;
      smartCubeQuatRef.current = quaternion;
      if (storeRef.current?.settings.recordGyro) reviewCube?.pose(quaternion, timestamp);
      if (timerModeRef.current !== 1) battleSmartCubeHandlersRef.current?.onGyro?.(quaternion, timestamp);
      if (timerModeRef.current === 1 && timerPhaseRef.current === 'running'
        && storeRef.current?.settings.recordGyro) {
        smartCubeAttemptProducerRef.current.recordGyro(quaternion, timestamp - attemptStartedAtRef.current);
      }
    },
    onMove: (move, timestamp, facelets, metadata, clock) => {
      const futureHistory = metadata?.futureHistory === true;
      // A first live turn can arrive before the connected phase renders. Keep the BLE session alive.
      if (!futureHistory && !metadata?.delayed && !addingRef.current) dismissSmartCubePanel();
      anchors.current.get(id)?.move(move, timestamp);
      if (practiceActive.current) {
        if (id === owner.current && !futureHistory && !metadata?.delayed && facelets) practiceTurn.current?.(move, facelets, performance.timeOrigin + timestamp);
        return;
      }
      if (trainingRef.current && !reviewCube) {
        trainingRef.current.move(id, { facelets, metadata, move, timestamp, clock });
        return;
      }
      if (id !== owner.current) return;
      smartCubeAnchorController.move(move, timestamp);
      if (timerModeRef.current !== 1) {
        battleSmartCubeHandlersRef.current?.onMove(move, timestamp, facelets, clock, isRecoveredMove(metadata));
        return;
      }
      if (reviewCube) { reviewCube.move(move, timestamp, facelets, clock); return; }
      const outcome = smartCubeSoloController.move({ facelets, metadata, move, timestamp, clock });
      // A legitimate first-turn start is not an inspection violation.
      if (!outcome.started && !outcome.recorded && !isRecoveredMove(metadata)
        && timerRef.current.machine.inspectionStartedAtMs !== null && !trainingTimingMode()
        && timerSupportsSmartCubeAutoTiming(activeEventRef.current)
        && /[UDFBLRMESudfblr]/.test(move)) {
        setIllegalTurns(count => count + 1);
      }
      if (outcome.guidancePenultimate && storeRef.current?.settings.autoCalibrateGyro && smartCubeQuatRef.current) {
        resetSmartCubeOrientation();
      }
      if (outcome.guidanceCompleted && !smartCubeReferenceRef.current && smartCubeQuatRef.current) {
        smartCubeReferenceRef.current = { ...smartCubeQuatRef.current };
      }
    },
    onSolved: (timestamp, clock) => {
      if (practiceActive.current) return;
      if (trainingRef.current && !reviewCube) { trainingRef.current.solved(id, timestamp, clock); return; }
      if (id !== owner.current) return;
      if (timerModeRef.current !== 1) {
        battleSmartCubeHandlersRef.current?.onSolved(timestamp, clock);
        return;
      }
      if (!reviewCube) smartCubeSoloController.solved(timestamp, clock);
    },
  }));
  const eligible = timerMode === 1 && (activeEvent === '333' || timerSupportsTrainingTiming(activeEvent))
    && !store?.settings.manualInput;
  addingRef.current = Boolean(pool.adding);
  const panelCube = pool.panel.cube;
  const primary = pool.connected[0] ?? pool.slots[0];
  const activeSlot = pool.slots.find(slot => slot.id === training?.activeId) ?? primary;
  const smartCube = activeSlot.cube;
  if (!trainingRef.current && owner.current !== activeSlot.id) {
    owner.current = activeSlot.id;
    smartCubeQuatRef.current = poseFor(activeSlot.id).current;
    smartCubeReferenceRef.current = null;
    calibrationReferenceRef.current = null;
  }
  // Running out of cached WCA rows changes only the next draw. Keep the
  // session's existing cube assignments until the user changes the source.
  const trainingSource = offlineWcaFallback
    ? scrambleIdentityFor('wca', activeEvent) : activeScrambleIdentity;
  const trainingKey = JSON.stringify([activeEvent, trainingSource, trainingOrientation,
    store?.settings.cnMode, store?.settings.trainingStartMode, store?.database.activeSessionId]);
  const lastTrainingKey = useRef(trainingKey);
  const ticket = useMemo(() => currentScrambleEntry && slotMatchesActiveSource && attemptCanStart ? {
    entry: currentScrambleEntry, event: currentScrambleEntry.event, id: currentScrambleEntry.id,
    scramble, targetFacelets: smartCubeTarget, orientation: trainingOrientation, cnMode: store?.settings.cnMode,
  } : null, [currentScrambleEntry, slotMatchesActiveSource, attemptCanStart, scramble, smartCubeTarget, trainingOrientation, store?.settings.cnMode]);
  useLayoutEffect(() => {
    // Extra sessions publish in child layout effects. Read their live handles,
    // not the preceding render's facelets, when validating a ready ticket.
    if (!trainingRef.current && pool.registry.current.size < 2) return;
    const slots = [...pool.registry.current];
    const connected = slots.filter(([, cube]) => cube.phase === 'connected');
    const running = timer.machine.phase === 'running';
    if (trainingRef.current && !running && (!eligible || !connected.length || trainingKey !== lastTrainingKey.current)) {
      multi.reset(false);
      trainingRef.current = null;
      setTraining(null);
      timer.cancelArm();
    }
    if (!running) lastTrainingKey.current = trainingKey;
    if (!eligible) return;
    const starting = !trainingRef.current && connected.length > 1 && !running;
    const restoreReady = starting && ['inspecting', 'ready', 'holding'].includes(timer.machine.phase);
    if (starting) {
      smartCubeSoloController.setConnected(false);
      timer.cancelArm();
      timerPhaseRef.current = 'idle';
      trainingRef.current = multi;
      setRecapSolveId(null);
    }
    if (!trainingRef.current) return;
    cubeDevices.current.clear();
    for (const [id, cube] of connected) {
      cubeDevices.current.set(id, { model: cube.model ?? 'gan-v4', name: cube.deviceName });
    }
    for (const cube of multi.snapshot().cubes) {
      if (!pool.registry.current.has(cube.id)) multi.connect(cube.id, false);
    }
    for (const [id, cube] of slots) multi.connect(id, cube.phase === 'connected');
    const count = Math.max(1, Math.min(scramblers, connected.length - 1));
    if (count !== scramblers) setScramblers(count);
    multi.setScramblerCount(count);
    if (ticket && scrambleHistoryRef.current === scrambleHistory) multi.setContext(ticket);
    for (const [id, cube] of connected) if (cube.facelets) multi.syncFacelets(id, cube.facelets);
    if (restoreReady) multi.restoreReady(primary.id);
    if (!running && multi.active()?.stage === 'running') multi.finishActive();
    if (running && multi.active()?.stage === 'active') multi.startExternal();
    if (!running && !timerOverlayBlocking && timerVisible && view !== 'settings') multi.resume();
  }, [pool.revision, pool.registry, pool.first.phase, pool.first.facelets, pool.first.model, pool.first.deviceName,
    primary.id, timer.machine.phase, timer.cancelArm, timerOverlayBlocking, timerVisible, view, eligible, trainingKey,
    smartCubeSoloController, multi, scramblers, ticket, scrambleHistory, timingEnabled]);
  connectedSmartCubeRef.current = smartCube.phase === 'connected' && smartCube.deviceName
    ? { model: smartCube.model ?? 'gan-v4', name: smartCube.deviceName }
    : undefined;
  useEffect(() => {
    if (smartCube.phase !== 'connected') return;
    void import('@cuberoot/timer-ui/reconstruct/library-cache')
      .then(({ reconstructionLibraries }) => reconstructionLibraries.warm())
      .then(() => import('@cuberoot/timer-ui/reconstruct-analysis'))
      .then(({ reconstructionAnalyzer }) => reconstructionAnalyzer.warmup()).catch(() => {});
  }, [smartCube.phase]);
  if (smartCube.facelets) smartCubeLastFaceletsRef.current = smartCube.facelets;
  useAutoReady({
    enabled: !training && view !== 'settings' && timerVisible && timerMode === 1 && smartCube.phase === 'connected' && timingEnabled
      && !externalActive
      && timerSmartCubeStartsAttemptOnTurn(activeEvent) && !trainingTimingMode()
      && attemptCanStart
      && !manualEntryOpen && !timerOverlayBlocking
      && (timer.machine.phase === 'idle' || timer.machine.phase === 'inspecting' || timer.machine.phase === 'stopped')
      && !timerContextMutationBusy
      && (store?.settings.bluetoothAutoReady === 'still' || store?.settings.bluetoothAutoReady === 'double-flick'),
    mode: store?.settings.bluetoothAutoReady === 'double-flick' ? 'double-flick' : 'still',
    onReady: () => { if (!externalActiveRef.current && !hardwareBlocked()) timer.armFromCube(); },
    onMoveSubscriber: (callback) => {
      smartCubeMoveSubscribersRef.current.add(callback);
      return () => { smartCubeMoveSubscribersRef.current.delete(callback); };
    },
  });
  useLayoutEffect(() => {
    smartCubeAnchorController.setConnection(smartCube.phase === 'connected' ? smartCube.deviceName : null);
    smartCubeAnchorController.observeFacelets(smartCube.facelets);
  }, [smartCube.phase, smartCube.deviceName, smartCube.facelets, smartCubeAnchorController]);
  useEffect(() => () => smartCubeAnchorController.setConnection(null), [smartCubeAnchorController]);
  const smartCubeScrambleMatch = timerMode === 1
    && timer.machine.phase !== 'running'
    && smartCube.phase === 'connected'
    && smartCubeTarget
    ? smartCubeGuidance.match
    : null;

  useLayoutEffect(() => {
    smartCubeSoloController.setContext(timerMode === 1 && currentScrambleEntry
      ? {
          event: currentScrambleEntry.event,
          id: currentScrambleEntry.id,
          scramble,
          targetFacelets: smartCubeTarget,
          orientation: trainingOrientation,
          cnMode: store?.settings.cnMode,
        }
      : null);
  }, [currentScrambleEntry, scramble, smartCubeSoloController, smartCubeTarget, timerMode, trainingOrientation, store?.settings.cnMode]);

  useLayoutEffect(() => {
    const connected = smartCube.phase === 'connected';
    smartCubeSoloController.setConnected(connected && !trainingRef.current);
    if (!connected) {
      timer.cancelArm();
      smartCubeQuatRef.current = null;
      smartCubeReferenceRef.current = null;
      calibrationReferenceRef.current = null;
    }
    return () => smartCubeSoloController.setConnected(false);
  }, [smartCube.phase, smartCubeSoloController, timer.cancelArm, !!training]);

  useLayoutEffect(() => {
    smartCubeSoloController.setRunning(!trainingRef.current && timer.machine.phase === 'running');
  }, [smartCubeSoloController, timer.machine.phase]);

  useLayoutEffect(() => {
    if (!trainingRef.current && smartCube.facelets) smartCubeSoloController.syncFacelets(smartCube.facelets);
  }, [
    currentScrambleEntry?.id,
    scramble,
    smartCube.facelets,
    smartCube.phase,
    smartCubeSoloController,
    smartCubeTarget,
    timer.machine.phase,
    timerMode,
  ]);

  const closeSmartCubeDevice = useCallback(() => {
    externalOperationRef.current++;
    if (panelCube.phase === 'requesting' || panelCube.phase === 'connecting') void panelCube.disconnect();
    void panelCube.stopScan?.();
    if (pool.adding && panelCube.phase !== 'connected') pool.remove(pool.adding);
    dismissSmartCubePanel();
  }, [panelCube, dismissSmartCubePanel, pool]);

  const connectSmartCube = useCallback(async (deviceId?: string) => {
    const token = ++externalOperationRef.current;
    try {
      await revokeToolsBle();
      if (token !== externalOperationRef.current) return;
      const name = await panelCube.connect(deviceId);
      if (token !== externalOperationRef.current) return;
      announce(copy.smartCubeConnected(name));
    } catch (error) {
      if (isBluetoothSelectionCancelled(error)) {
        if (pool.adding && token === externalOperationRef.current) pool.remove(pool.adding);
      } else announce(copy.smartCubeError);
      throw error;
    }
  }, [announce, copy, panelCube, pool, revokeToolsBle]);

  useEffect(() => {
    // A public frame may remain mounted in the background. Its native lease must not.
    return () => { void revokeToolsBle(); };
  }, [view, revokeToolsBle]);

  const prepareToolsBleRef = useRef(async () => {});
  prepareToolsBleRef.current = async () => {
    externalOperationRef.current++;
    await pool.disconnectAll();
    poses.current.clear();
    await external.timer.disconnect();
    external.stackmat.stop();
  };
  useEffect(() => {
    const onOpen = (event: MessageEvent) => {
      const surface = PUBLIC_WEB_SURFACES.find(tab => webFrameRefs.current[tab]?.contentWindow === event.source);
      if (!surface) return;
      const port = installedBleRequestPort(event, webFrameRefs.current[surface]?.contentWindow, SITE_ORIGIN);
      const active = () => viewRef.current === surface && webFrameRefs.current[surface]?.contentWindow === event.source;
      if (!port) return;
      const reject = () => { port.postMessage({ event: 'closed' }); port.close(); };
      if (!active() || !host.createBleTransport) { reject(); return; }
      const drain = revokeToolsBle();
      const epoch = toolsBleEpochRef.current;
      let abandoned = false;
      const queue: unknown[] = [];
      port.onmessage = event => {
        if (event.data?.dispose) abandoned = true;
        else if (queue.length < 32) queue.push(event.data);
      };
      const preparation = drain.then(async () => {
        if (!abandoned && epoch === toolsBleEpochRef.current && active()) await prepareToolsBleRef.current();
      });
      toolsBleDrainRef.current = preparation.catch(() => {});
      void (async () => {
        await preparation;
        if (abandoned || epoch !== toolsBleEpochRef.current || !active()) { reject(); return; }
        const owner = new InstalledBleHost(host.createBleTransport!(), message => port.postMessage(message),
          (transport, options, signal) => pickInstalledBleDevice(transport, options, signal, setToolsBlePicker));
        toolsBleRef.current = { owner, port };
        port.onmessage = event => {
          if (toolsBleRef.current?.owner !== owner) return;
          if (event.data?.dispose) { void revokeToolsBle(); return; }
          if (!active()) { void revokeToolsBle(); return; }
          owner.receive(event.data);
        };
        queue.forEach(value => owner.receive(value));
      })().catch(reject);
    };
    window.addEventListener('message', onOpen);
    return () => { window.removeEventListener('message', onOpen); void revokeToolsBle(); };
  }, [host, revokeToolsBle]);

  closeDeviceOverlayRef.current = () => {
    externalOperationRef.current++;
    external.resolveMac(null);
    if (!external.timer.status.connected) void external.timer.disconnect();
    if (!external.stackmat.status.listening) external.stackmat.stop();
    if (panelCube.phase === 'requesting' || panelCube.phase === 'connecting') void panelCube.disconnect();
    void panelCube.stopScan?.();
    if (pool.adding && panelCube.phase !== 'connected') pool.remove(pool.adding);
  };

  const dismissSynchronizedDevice = useCallback(() => {
    const trigger = bluetoothButtonRef.current;
    if (trigger?.getAttribute('aria-expanded') === 'true') trigger.click();
    if (openOverlayRef.current !== TIMER_OVERLAY_IDS.smartCubeDevice) return;
    closeDeviceOverlayRef.current();
    openOverlayRef.current = null;
    setOpenOverlay(current => current === TIMER_OVERLAY_IDS.smartCubeDevice ? null : current);
  }, []);
  const scanSmartCubes = useCallback(async () => {
    const token = ++externalOperationRef.current;
    try {
      await revokeToolsBle();
      if (token !== externalOperationRef.current || MOBILE_EMBED_SURFACES.some(surface => viewRef.current === surface)) return;
      await panelCube.scanDevices?.();
    } catch (error) {
      if (!isBluetoothSelectionCancelled(error)) announce(copy.smartCubeError);
      throw error;
    }
  }, [announce, copy.smartCubeError, panelCube, revokeToolsBle]);

  const disconnectSmartCube = useCallback(async () => {
    if (timerModeRef.current !== 1) battleSmartCubeHandlersRef.current?.onConnectionLost?.();
    await panelCube.disconnect();
    poses.current.delete(pool.panel.id);
    pool.remove(pool.panel.id);
    announce(copy.smartCubeDisconnected);
  }, [announce, copy.smartCubeDisconnected, panelCube, pool]);

  const resetSmartCubeState = useCallback(async () => {
    if (panelCube.resetDeviceState) await panelCube.resetDeviceState();
    else panelCube.resetState?.();
  }, [panelCube]);

  const openSmartCubeDevice = useCallback(() => {
    openOverlayRef.current = TIMER_OVERLAY_IDS.smartCubeDevice;
    setOpenOverlay(TIMER_OVERLAY_IDS.smartCubeDevice);
    if (panelCube.phase === 'idle' || panelCube.phase === 'error') {
      if (panelCube.scanDevices) void scanSmartCubes().catch(() => undefined);
      else void connectSmartCube().catch(() => undefined);
    }
  }, [connectSmartCube, scanSmartCubes, panelCube]);
  const startedPicker = useRef<string | null>(null);
  useEffect(() => {
    if (!pool.adding) { startedPicker.current = null; return; }
    if (!eligible || openOverlay !== TIMER_OVERLAY_IDS.smartCubeDevice) {
      pool.remove(pool.adding);
      return;
    }
    if (pool.adding !== pool.panel.id || startedPicker.current === pool.adding) return;
    startedPicker.current = pool.adding;
    void (panelCube.scanDevices ? scanSmartCubes() : connectSmartCube()).catch(() => undefined);
  }, [pool, eligible, openOverlay, panelCube, scanSmartCubes, connectSmartCube]);

  useEffect(() => {
    metronome.setMetronomeHold('timer', timerMode === 1
      && timerMetronomeActive(timer.machine.phase, !!store?.settings.metronomeOn));
  }, [metronome, store?.settings.metronomeOn, timer.machine.phase, timerMode]);

  // Target overshoot transitions at most once per solve instead of re-rendering the root shell at 60/120 Hz.
  const [targetOvershot, setTargetOvershot] = useState(false);
  useEffect(() => {
    if (timer.machine.phase !== 'running' || targetMs === null) {
      setTargetOvershot(false);
      return;
    }
    const startedAt = timer.machine.startedAtMs ?? performance.now();
    const remaining = targetMs - (performance.now() - startedAt);
    if (remaining <= 0) {
      setTargetOvershot(true);
      return;
    }
    setTargetOvershot(false);
    const handle = window.setTimeout(() => setTargetOvershot(true), Math.ceil(remaining) + 1);
    return () => window.clearTimeout(handle);
  }, [timer.machine.phase, timer.machine.startedAtMs, targetMs]);
  // Manual entries may follow a timed solve, even with exactly the same time.
  // Keep the pending stop visible until its first committed snapshot arrives.
  const readoutSession = store?.database.activeSessionId;
  const completion = useMemo(() => {
    if (!readout || readout.context !== readoutSession || readout.solve.event !== activeEvent) return null;
    const newest = solves.at(-1);
    const current = newest?.id === readout.solve.id ? newest : solves.find(item => item.id === readout.solve.id);
    if (current) return { context: readout.context, solve: current };
    return readout.pending ? readout : null;
  }, [activeEvent, readout, readoutSession, solves]);
  const lastPenalty = completion?.solve.penalty ?? null;
  useLayoutEffect(() => {
    if (!readout) return;
    if (completion) {
      if (readout.pending && completion !== readout) setReadout(completion);
    } else if (timer.machine.phase === 'stopped') {
      timer.reset();
    }
  }, [completion, readout, timer.machine.phase, timer.reset]);
  const feedbackDisplayMs = timer.machine.phase === 'running'
    ? (targetOvershot && targetMs !== null ? targetMs + 1 : 0)
    : timer.machine.lastMs ?? 0;
  const targetFeedbackClass = useTimerTargetFeedback(timer.machine.phase, feedbackDisplayMs, targetMs);
  const formatCurrentTimerText = () => {
    const now = performance.now();
    return formatTimerTimingDisplay({
      displayMs: timer.getElapsedMs(now),
      hideTime: hideRunningTime,
      inspectionDisplayMs: timer.machine.phase === 'inspecting'
        ? Math.max(0, now - (timer.machine.inspectionStartedAtMs ?? now))
        : 0,
      inspectionLimitSec: timer.machine.inspectionSec ?? 0,
      trainingObservation: Boolean(timer.machine.trainingStartMode),
      lastPenalty,
      phase: timer.machine.phase,
      precision: resultPrecision,
      runningPrecision,
      timingEnabled,
    });
  };
  let timerInstruction: string = timingEnabled ? copy.holdToArm : copy.nextScramble;
  const liveContentId = useMemo(() => menuEvent === activeEvent ? practiceContent?.id
    : selectedTimerPracticeContent(timerPracticeContents(activeEvent), activeEvent, scramble222Type, null)?.id,
  [menuEvent, activeEvent, practiceContent?.id, scramble222Type]);
  const liveShareApiUrl = mobileApiUrl;
  const liveShare = useTimerLiveShare({ apiUrl: liveShareApiUrl, websocketUrl: liveShareApiUrl('/v1/timer/live-shares/socket').replace(/^http/, 'ws') }, {
    snapshot: () => {
      const machine = timer.machine, now = performance.now();
      return {
        state: { context: store?.database.activeSessionId ?? '', sessionName: activePrintSessionName ?? '', event: activeEvent, scramble,
          ...installedLivePresentation(liveContentId, scrambleSource, store?.settings,
            smartCube.phase === 'connected' ? smartCubeGuidance : null, smartCubeScrambleMatch),
          phase: machine.phase, elapsedMs: machine.phase === 'running' ? Math.max(0, now - (machine.startedAtMs ?? now)) : machine.lastMs ?? 0,
          inspectionMs: machine.inspectionStartedAtMs === null ? 0 : Math.max(0, now - machine.inspectionStartedAtMs),
          inspectionSec: machine.inspectionSec ?? store?.settings.inspectionSec ?? 0, sampledAt: Date.now(), lastPenalty,
          trainingObservation: Boolean(machine.trainingStartMode), timingEnabled, hideTime: hideRunningTime, precision: resultPrecision, runningPrecision },
        cube: { connected: smartCube.phase === 'connected', facelets: smartCube.facelets || null, moves: smartCubeAnchor.moves, algAnchored: smartCubeAnchor.algAnchored,
          quaternion: smartCube.phase === 'connected' && store?.settings.gyroEnabled && smartCubeQuatRef.current
            ? applyOrientation(smartCubeQuatRef.current, calibrationReferenceRef.current,
              { basis: sensorBasisForBrand(smartCube.model), mirror: mirrorForBrand(smartCube.model) }) : null },
        attempt: machine.phase === 'stopped' ? timerLiveCompletedAttempt(completion, store?.database.activeSessionId ?? '', activeEvent) : captureTimerLiveAttempt(smartCubeAttemptProducerRef.current, machine.phase === 'running' && attemptRef.current ? {
          startedAt: attemptStartedAtRef.current, event: attemptRef.current.event, scramble: attemptRef.current.scramble,
          trainingStartMode: machine.trainingStartMode } : null), history: sessionHistory.live(),
      };
    },
    detail: (id, context) => {
      if (context !== store?.database.activeSessionId) return null;
      const solve = sessionHistory.solves().find(s => s.id === id);
      return solve ? timerLiveSolveDetail(solve) : null;
    },
  }, communityAvailable && !!store && timerMode === 1 && (timerVisible || view === 'history'));
  const regionRevokedLiveShare = useRef<string | null>(null);
  useEffect(() => {
    if (communityAvailability !== false) {
      regionRevokedLiveShare.current = null;
      return;
    }
    if (liveShare.busy || !liveShare.session || regionRevokedLiveShare.current === liveShare.session.id) return;
    regionRevokedLiveShare.current = liveShare.session.id;
    void liveShare.stop();
  }, [communityAvailability, liveShare.busy, liveShare.session, liveShare.stop]);
  if (timer.machine.phase === 'running') timerInstruction = copy.tapToStop;
  if (timer.machine.phase === 'holding') timerInstruction = copy.keepHolding;
  if (timer.machine.phase === 'ready') timerInstruction = copy.releaseToStart;
  if (timingEnabled && timer.machine.phase === 'inspecting') {
    timerInstruction = copy.holdToArm;
  }
  const timerColorClass = timer.machine.phase === 'stopped'
    && (lastPenalty === 'DNF' || lastPenalty === 'DNS')
    ? 'dnf'
    : timer.machine.phase;
  // Web keeps source/config controls available through hold/ready/inspection
  // and fades them only once timing is actually running.
  const sourceControlsEnabled = timer.machine.phase !== 'running'
    && !timerContextMutationBusy;
  const [incomingFile, setIncomingFile] = useState<File | null>();
  const openMigration = useCallback(() => {
    cancelTimerArmRef.current();
    setSettingsCategory('data');
    setView('settings');
  }, []);
  useEffect(() => {
    const take = () => {
      if (pendingTimerFile === undefined || !store || !sourceControlsEnabled || timerMode !== 1 ||
        !['idle','stopped'].includes(timer.machine.phase)) return;
      setIncomingFile(pendingTimerFile);
      pendingTimerFile = undefined;
      openMigration();
    };
    take();
    window.addEventListener('timer-file',take);
    return () => window.removeEventListener('timer-file',take);
  }, [openMigration, store, sourceControlsEnabled, timerMode, timer.machine.phase]);
  const wcaCompetitionFilters = useTimerWcaCompetitionFilters({ today: toLocalIsoDate(), language, disabled: !sourceControlsEnabled });
  const scrambleReady = attemptCanStart;
  const mappedRealSource = scrambleSource === 'wca'
    && timerSupportsRealWcaScrambles(activeEvent);
  const resolvedWcaSource = resolveTimerWcaSourceCore(wcaSourceSettings);
  const appByStepsFilter = (activeEvent !== '222' || scramble222Type === 'full')
    ? timerByStepsFilter(activeEvent, mappedRealSource ? 'wca' : 'random', byStepsSettings)
    : null;
  const appWcaDifficultyFilter = mappedRealSource
    ? timerWcaDifficultyFilter(timerWcaScrambleEventId(activeEvent), wcaSourceSettings, {
        competitionUnindexed: wcaDifficultyCoverage === 'unindexed',
        suppress: activeEvent === '222' && scramble222Type !== 'full',
      })
    : null;
  const scrambleStatus = (() => {
    if (scrambleAvailability === 'loading') {
      return timerScrambleStatus(randomOptimalRequested || randomOptimalAuthPending
        ? 'loading-optimal'
        : mappedRealSource ? 'loading-real' : 'loading-generated');
    }
    if (scrambleAvailability === 'unsupported') return timerScrambleStatus('unsupported');
    if (scrambleAvailability === 'empty') {
      if (currentScrambleEntry?.failure?.kind === 'trainer') {
        return timerScrambleStatus(currentScrambleEntry.failure.reason === 'rare'
          ? 'rare-trainer'
          : 'empty-trainer');
      }
      return timerScrambleStatus(timerWcaScrambleEmptyReason({
        competitionUnindexed: wcaDifficultyCoverage === 'unindexed',
        hasByStepsFilter: appByStepsFilter !== null,
        hasDifficultyFilter: appWcaDifficultyFilter !== null,
        hasTypeFilter: activeEvent === '222' && scramble222Type !== 'full',
        mode: resolvedWcaSource.mode,
      }));
    }
    if (scrambleAvailability !== 'error') return null;
    const descriptor = timerScrambleStatus(
      currentScrambleEntry?.failure?.kind === 'optimal'
        ? 'error-optimal'
        : currentScrambleEntry?.failure?.kind === 'trainer'
          ? 'error-generated'
        : mappedRealSource
        ? 'error-real'
        : appByStepsFilter
          ? 'error-steps'
          : 'error-generated',
    );
    const retryable = currentScrambleEntry?.failure?.kind === 'generation'
      ? currentScrambleEntry.failure.retryable
      : descriptor.retryable;
    return { ...descriptor, retryable };
  })();
  const scrambleClipboard = layoutEditing ? undefined : {
    phase: timer.machine.phase,
    localize: (text: { en: string; zh: string }) => text[language], writeText: host.writeClipboardText,
  };
  const scrambleText = scrambleSource === 'manual' && scramble.length === 0
    ? ''
    : activeEvent === 'custom' && scramble.length === 0
      ? '—'
      : smartCube.phase === 'connected' && timerSupportsSmartCubeAutoTiming(activeEvent)
        ? normalizeWcaScramble(scramble) ?? scramble
        : scramble;

  const invalidateCurrentScramble = useCallback(() => {
    randomScrambleGateRef.current.cancel();
    scrambleRequestRef.current += 1;
    attemptRef.current = null;
    timer.cancelArm();
    applyScrambleHistory({ list: [], idx: -1 });
  }, [applyScrambleHistory, timer.cancelArm]);

  useEffect(() => {
    if (!sourceControlsEnabled || scrambleSource !== 'wca'
      || timerSupportsRealWcaScrambles(activeEvent)) return;
    invalidateCurrentScramble();
    setScrambleSource('random');
  }, [activeEvent, sourceControlsEnabled, scrambleSource, invalidateCurrentScramble]);

  const updateSettings = useCallback((changes: TimerSettingsUpdate) => {
    if (!storeRef.current) return;
    const revision = storeSnapshotGateRef.current.beginMutation();
    void repository.updateSettings(changes).then((data) => {
      storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
    }).catch(() => {
      void recoverLatestStoreSnapshot(revision).catch(() => undefined);
      announce(copy.actionFailed);
    });
  }, [announce, applyStoreSnapshot, copy.actionFailed, recoverLatestStoreSnapshot]);

  const updateAppAppearance = useCallback((changes: Partial<AppearancePreferences>, fromAccount = false) => {
    const previous = appearanceRef.current;
    if (!previous) return;
    const next = installedAppearance({ ...previous, ...changes });
    try {
      persistAppearancePreferences(next);
      appearanceRef.current = next;
      const animate = previous.theme !== next.theme || previous.palette !== next.palette
        || (previous.accent !== next.accent && !next.accent?.startsWith('#')) || previous.contrast !== next.contrast;
      runViewTransition(() => {
        if (appearanceRef.current === next) {
          applyAppearancePreferences(next);
          syncNativeSystemAppearance(resolveAppearanceScheme(next, systemDark) === 'dark');
        }
      }, animate, 'appearance');
      if (next.locale !== previous.locale) {
        setAccountFrameLocale(current => fromAccount ? current ?? previous.locale : null);
      }
      setAppearance(next);
      for (const surface of MOBILE_EMBED_SURFACES) {
        if (webBridgeReadyRef.current[surface] && (surface !== 'account' || accountInlineSettingsRef.current)) {
          webFrameRefs.current[surface]?.contentWindow?.postMessage(mobileEmbedAppearanceMessage(bridgeSurface(surface), next), webSurfaceOrigin(surface));
        }
      }
      if (storeRef.current?.settings.theme !== next.theme || storeRef.current?.settings.language !== next.locale) {
        updateSettings({ theme: next.theme, language: next.locale });
      }
    } catch { announce(copy.actionFailed); }
  }, [announce, copy.actionFailed, syncNativeSystemAppearance, systemDark, updateSettings, webSurfaceOrigin]);

  useEffect(() => {
    const receiveAccountAppearance = (event: MessageEvent) => {
      const accountWindow = webFrameRefs.current.account?.contentWindow;
      if (event.origin !== accountWebOrigin || !accountWindow || event.source !== accountWindow
        || !accountInlineSettingsRef.current || viewRef.current !== 'account' || !isAccountDetailsPage(accountPageRef.current)) return;
      const change = decodeMobileEmbedAppearance(event.data);
      if (change?.surface !== 'account' || JSON.stringify(change.preferences) === JSON.stringify(appearanceRef.current)) return;
      updateAppAppearance(change.preferences, true);
    };
    window.addEventListener('message', receiveAccountAppearance);
    return () => window.removeEventListener('message', receiveAccountAppearance);
  }, [accountWebOrigin, updateAppAppearance]);

  const updateWcaSourceSettings = useCallback((
    patch: Partial<TimerWcaSourceSettings>,
  ) => {
    if (!sourceControlsEnabled) {
      announce(copy.finishAttemptFirst);
      return;
    }
    const current = wcaSourceSettingsRef.current;
    const next = normalizeTimerWcaSourceSettings({ ...current, ...patch });
    const event = activeEventRef.current;
    const currentSpec = normalizeRealScrambleSourceSpec({
      event,
      scramble222Mode: scramble222ModeRef.current,
      scramble222Type: scramble222TypeRef.current,
      ...current,
    });
    const nextSpec = normalizeRealScrambleSourceSpec({
      event,
      scramble222Mode: scramble222ModeRef.current,
      scramble222Type: scramble222TypeRef.current,
      ...next,
    });
    const currentSourceKey = realScrambleSourceKey(currentSpec);
    const identityChanged = currentSourceKey !== realScrambleSourceKey(nextSpec);
    const revision = storeSnapshotGateRef.current.beginMutation();
    wcaSourceSettingsRef.current = next;
    if (identityChanged) {
      activeRealWaiterRef.current?.cancel();
      mobileWcaPool.cancelSource(realSpecToWcaSource(currentSpec));
      invalidateCurrentScramble();
    }
    setStore((value) => value ? {
      ...value,
      settings: { ...value.settings, ...next },
    } : value);
    void repository.updateSettings(next).then((data) => {
      storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
    }).catch(() => {
      void recoverLatestStoreSnapshot(revision).catch(() => undefined);
      announce(copy.actionFailed);
    });
  }, [announce, applyStoreSnapshot, copy.actionFailed, copy.finishAttemptFirst, invalidateCurrentScramble, recoverLatestStoreSnapshot, sourceControlsEnabled]);

  const updateIvyMode = async (mode: NonNullable<TimerSessionScramble['ivyMode']>) => {
    if (!profileSessionId || !sourceControlsEnabled || activeEventRef.current !== 'ivy'
      || mode === ivyMode || !beginTimerContextMutation()) return;
    timer.cancelArm();
    try {
      await commitSessionMutation(() => repository.updateSessionSource(profileSessionId, scrambleSource, mode));
    } catch {
      announce(copy.actionFailed);
    } finally {
      endTimerContextMutation();
    }
  };

  const updateScramble222Mode = useCallback((mode: Scramble222Mode) => {
    if (!sourceControlsEnabled) {
      announce(copy.finishAttemptFirst);
      return;
    }
    if (mode === scramble222ModeRef.current) return;
    scramble222ModeRef.current = mode;
    invalidateCurrentScramble();
    setStore((current) => current ? {
      ...current,
      settings: { ...current.settings, scramble222Mode: mode },
    } : current);
    updateSettings({ scramble222Mode: mode });
  }, [announce, copy.finishAttemptFirst, invalidateCurrentScramble, sourceControlsEnabled, updateSettings]);

  const updateScramble222Type = useCallback((type: Scramble222Type) => {
    if (!sourceControlsEnabled && pendingMenuEventRef.current === null) {
      announce(copy.finishAttemptFirst);
      return;
    }
    if (type === scramble222TypeRef.current) return;
    scramble222TypeRef.current = type;
    invalidateCurrentScramble();
    setStore((current) => current ? {
      ...current,
      settings: { ...current.settings, scramble222Type: type },
    } : current);
    updateSettings({ scramble222Type: type });
  }, [announce, copy.finishAttemptFirst, invalidateCurrentScramble, sourceControlsEnabled, updateSettings]);

  const updateByStepsSettings = useCallback((patch: Partial<TimerByStepsSettings>) => {
    if (!sourceControlsEnabled) {
      announce(copy.finishAttemptFirst);
      return;
    }
    const event = activeEventRef.current;
    const source = scrambleSourceRef.current === 'wca' && timerSupportsRealWcaScrambles(event)
      ? 'wca'
      : 'random';
    const next = normalizeTimerByStepsSettings(event, source, {
      ...byStepsSettingsRef.current,
      ...patch,
    });
    const previous = byStepsSettingsRef.current;
    if (previous.genByStepsOn === next.genByStepsOn
      && previous.genStepsMetric === next.genStepsMetric
      && previous.genSteps.join('.') === next.genSteps.join('.')) return;
    byStepsSettingsRef.current = next;
    invalidateCurrentScramble();
    setStore((current) => current ? {
      ...current,
      settings: { ...current.settings, ...next },
    } : current);
    updateSettings(next);
  }, [announce, copy.finishAttemptFirst, invalidateCurrentScramble, sourceControlsEnabled, updateSettings]);

  const updateRandomDifficultySettings = useCallback((
    patch: Partial<TimerRandomDifficultySettings>,
  ) => {
    if (!sourceControlsEnabled) {
      announce(copy.finishAttemptFirst);
      return;
    }
    const previous = randomDifficultySettingsRef.current;
    const next = normalizeTimerRandomDifficultySettings({ ...previous, ...patch });
    if (previous.genDiffOn === next.genDiffOn
      && previous.genDiffVariant === next.genDiffVariant
      && previous.genDiffStage === next.genDiffStage
      && previous.genDiffColors === next.genDiffColors
      && previous.genDiffSlot === next.genDiffSlot
      && previous.genDiffEoAxis === next.genDiffEoAxis
      && previous.genDiffSteps.join('.') === next.genDiffSteps.join('.')) return;
    randomDifficultySettingsRef.current = next;
    invalidateCurrentScramble();
    setStore((current) => current ? {
      ...current,
      settings: { ...current.settings, ...next },
    } : current);
    updateSettings(next);
  }, [announce, copy.finishAttemptFirst, invalidateCurrentScramble, sourceControlsEnabled, updateSettings]);

  const updateManualScrambles = useCallback((value: string, selectManualSource = false) => {
    if (!sourceControlsEnabled || (selectManualSource && !canSwitchScramble())) {
      announce(copy.finishAttemptFirst);
      return;
    }
    const sourceChanged = selectManualSource && scrambleSourceRef.current !== 'manual';
    if (sourceChanged) {
      scrambleSourceRef.current = 'manual';
      setScrambleSource('manual');
    }
    if (manualScramblesRef.current === value) {
      if (sourceChanged) invalidateCurrentScramble();
      return;
    }
    const revision = storeSnapshotGateRef.current.beginMutation();
    manualSourceRevisionRef.current = advanceTimerSourceRevision(
      manualSourceRevisionRef.current,
      value,
    );
    manualScramblesRef.current = value;
    invalidateCurrentScramble();
    setStore((current) => current ? {
      ...current,
      settings: { ...current.settings, manualScrambles: value },
    } : current);
    void repository.updateSettings({ manualScrambles: value }).then((data) => {
      storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
    }).catch(() => {
      void recoverLatestStoreSnapshot(revision).catch(() => undefined);
      announce(copy.actionFailed);
    });
  }, [announce, applyStoreSnapshot, canSwitchScramble, copy.actionFailed, copy.finishAttemptFirst, invalidateCurrentScramble, recoverLatestStoreSnapshot, sourceControlsEnabled]);

  const eventRequest = useRef<SnapshotRevision | null>(null);
  const selectTimerEvent = useCallback((id: string, quick?: QuickCrossChange) => {
    const nextEvent = timerEventIdFromSelector(id);
    if (!nextEvent || (!quick && nextEvent === (pendingMenuEventRef.current ?? activeEvent))) return;
    if (timer.machine.phase === 'running') {
      announce(copy.finishAttemptFirst);
      return;
    }
    if (pendingMenuEventRef.current === null && !beginTimerContextMutation()) return;
    pendingMenuEventRef.current = nextEvent;
    setPendingMenuEvent(nextEvent);
    timer.cancelArm();
    const revision = storeSnapshotGateRef.current.beginMutation();
    eventRequest.current = revision;
    const selection = quick ? repository.selectEvent(nextEvent, quick) : repository.selectEvent(nextEvent);
    void selection.then((data) => {
      const committed = storeSnapshotGateRef.current.commitIfLatest(revision, data, (latest) => {
        invalidateCurrentScramble();
        timer.reset();
        applyStoreSnapshot(latest);
        if (quick) {
          setScrambleSource(quick.source);
          setPractice(null);
          setTimerMode(1);
        }
      });
      if (committed && !timerSupportsSmartCubeAutoTiming(nextEvent) && smartCube.phase === 'connected') {
        void pool.disconnectAll();
      }
    }).catch(async () => {
      await recoverLatestStoreSnapshot(revision).catch(() => undefined);
      if (eventRequest.current === revision) announce(copy.actionFailed);
    }).finally(() => {
      if (eventRequest.current !== revision) return;
      pendingMenuEventRef.current = null;
      setPendingMenuEvent(null);
      endTimerContextMutation();
    });
  }, [activeEvent, announce, applyStoreSnapshot, beginTimerContextMutation, copy.actionFailed, copy.finishAttemptFirst, endTimerContextMutation, invalidateCurrentScramble, recoverLatestStoreSnapshot, smartCube, timer]);

  const startQuickCross = (quick: QuickCrossChange) => selectTimerEvent('333', quick);

  openSoloPractice.current = params => {
    const event = timerEventIdFromSelector(params.get('event') ?? '');
    if (!event) return;
    const source = params.get('source');
    const entry = selectedTimerPracticeContent(timerPracticeContents(event), event, params.get('scramble222'), null);
    if (entry?.timer?.type222) updateScramble222Type(entry.timer.type222);
    invalidateCurrentScramble();
    if (source === 'manual') setScrambleSource('manual');
    else if (source === 'wca' || source === 'real') setScrambleSource('wca');
    else if (source === 'random' || (entry && entry.id !== 'solve')) setScrambleSource('random');
    selectTimerEvent(entry?.timer?.event ?? event);
  };

  // A formula entry can also have a legacy timer event. Prefer the same
  // workspace as the solo picker, even when the battle puzzle differs.
  const practiceRoute = (entry: TimerPracticeContent) => entry.set === 'lsll'
    ? '/timer?content=lsll&source=random' : entry.fullPoolPath ?? entry.randomPairPath;

  const openBattlePractice = (entry: TimerPracticeContent, event: EventId) => {
    if (!sourceControlsEnabled) return;
    invalidateCurrentScramble();
    const route = practiceRoute(entry);
    if (route) { openToolsRoute(route); return; }
    if (!entry.timer) {
      const params = timerBattleTrainingQuery(entry, event);
      if (params) openToolsRoute(`/timer?${params}`);
      return;
    }
    setScrambleSource('random');
    if (entry.timer.type222) updateScramble222Type(entry.timer.type222);
    selectTimerEvent(entry.timer.event);
    timerModeRef.current = 1;
    setTimerMode(1);
  };

  const combinedPractice = !!(practiceContent?.runPath || practiceContent?.recognizePath);
  const changeSoloSource = (source: ScrambleSource) => {
    if (!sourceControlsEnabled) {
      announce(copy.finishAttemptFirst);
      return;
    }
    if (source === 'manual') {
      focusManualScrambleEditor(manualScrambleInput, () => {
        if (scrambleSourceRef.current === source) return;
        invalidateCurrentScramble();
        setScrambleSource(source);
      }, host.focusManualScrambleInput);
      return;
    }
    if (source === scrambleSourceRef.current) return;
    invalidateCurrentScramble();
    setScrambleSource(source);
  };

  const openPractice = (entry: TimerPracticeContent, method: 'train' | 'memo' | 'recognize', select = false) => {
    if (!sourceControlsEnabled) return;
    if (entry.set === 'lsll' && (select || method === 'memo')) {
      openToolsRoute('/timer?content=lsll&source=cases&view=select' + (method === 'memo' ? '&method=recall' : ''));
      return;
    }
    const path = method === 'recognize' ? entry.recognizePath
      : select ? entry.selectPath ?? entry.runPath : entry.runPath ?? entry.path;
    if (!path) return;
    const url = new URL(path, SITE_ORIGIN);
    if (!entry.runPath && !entry.selectPath && !entry.recognizePath) { openToolsRoute(path); return; }
    if (method !== 'recognize') url.searchParams.set('mode', method === 'memo' ? 'memo' : 'recap');
    openToolsRoute(url.href);
  };
  const choosePracticeContent = (id: string, activeMethod: 'train' | 'memo' | 'recognize' = 'train') => {
    if (!sourceControlsEnabled) return;
    const entry = (practice ? practiceEntries : practiceContents).find(item => item.id === id);
    if (!entry || (!practice && entry.id === practiceContent?.id)) return;
    if (entry.id === 'solve' && entry.timer) {
      invalidateCurrentScramble();
      setPractice(null);
      if (entry.timer.type222) updateScramble222Type(entry.timer.type222);
      selectTimerEvent(entry.timer.event);
      return;
    }
    if (activeMethod === 'recognize' && entry.recognizePath) { openPractice(entry, 'recognize'); return; }
    if (activeMethod === 'memo' && entry.runPath) { openPractice(entry, 'memo'); return; }
    const route = practiceRoute(entry);
    if (route) { openToolsRoute(route); return; }
    if (!entry.timer) { openPractice(entry, 'train', !!entry.selectPath); return; }
    invalidateCurrentScramble();
    setPractice(null);
    if (entry.id !== 'solve') setScrambleSource('random');
    if (entry.timer.type222) updateScramble222Type(entry.timer.type222);
    selectTimerEvent(entry.timer.event);
  };

  const updateSolve = useCallback((solve: Solve, changes: Partial<Pick<Solve, 'penalty' | 'comment' | 'bld' | 'reconOk'>>) => {
    if (changes.penalty === '+2' && !timerEventUsesStopwatch(solve.event)) return;
    if (changes.penalty && changes.penalty !== solve.penalty) {
      triggerHaptic(changes.penalty === 'DNF' || changes.penalty === 'DNS' ? 'warning' : 'selection');
    }
    const revision = storeSnapshotGateRef.current.beginMutation();
    void repository.updateSolve(solve.event, solve.id, changes)
      .then((data) => {
        storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
      })
      .catch(() => {
        void recoverLatestStoreSnapshot(revision).catch(() => undefined);
        announce(copy.actionFailed);
      });
  }, [announce, applyStoreSnapshot, copy.actionFailed, recoverLatestStoreSnapshot, triggerHaptic]);

  const useReconstructionScramble = useCallback((text: string) => {
    if (!timerCanSwitchScramble(timerPhaseRef.current) || timerContextMutationBusy) {
      announce(copy.finishAttemptFirst);
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    timer.cancelArm();
    const source = scrambleSourceRef.current;
    const event = activeEventRef.current;
    const entry = createMobileScrambleHistoryEntry(event, source, scrambleIdentityFor(source, event));
    applyScrambleHistory(histPush(scrambleHistoryRef.current, {
      ...entry,
      availability: 'ready',
      scramble: trimmed,
      sourceSnapshot: { kind: 'manual', identity: `replay:${entry.id}` },
    }));
    closeHistorySolveDetail();
    setRecapSolveId(null);
    setReplaySolve(null);
    setView('timer');
  }, [announce, applyScrambleHistory, closeHistorySolveDetail, copy.finishAttemptFirst, scrambleIdentityFor, timer.cancelArm, timerContextMutationBusy]);

  const rankWcaId = activeAuthSession?.user.wcaId?.trim().toUpperCase() ?? '';
  const [rankPersonCountry, setRankPersonCountry] = useState<{ id: string; country: string } | null>(null);
  useEffect(() => {
    let live = true;
    if (rankWcaId) void getWcaPerson(rankWcaId).then(person => { if (live) setRankPersonCountry({ id: rankWcaId, country: person?.country_iso2 ?? '' }); });
    return () => { live = false; };
  }, [rankWcaId]);
  const rankAccountCountry = (rankPersonCountry?.id === rankWcaId ? rankPersonCountry.country : '') || '';
  const rankCountry = rankAccountCountry || store?.settings.rankCountry || '';
  const rankMs = timer.machine.lastMs;
  const rankVisible = store?.settings.timingEnabled && (timer.machine.phase === 'stopped' || (timer.machine.phase === 'holding' && timer.machine.inspectionStartedAtMs === null));
  const rankCentis = rankVisible && rankMs !== null && lastPenalty !== 'DNF' && lastPenalty !== 'DNS' ? Math.round((rankMs + (lastPenalty === '+2' ? 2000 : 0)) / 10) : null;
  const backupTokenRef = useRef(activeAuthSession?.token); backupTokenRef.current = activeAuthSession?.token;
  const backupClient = createTimerBackupClient({ apiUrl: mobileApiUrl, fetcher: fetch,
    headers: () => ({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + activeAuthSession?.token }),
  });
  useTimerSync({
    uid: store ? activeAuthSession?.user.uid : undefined,
    exchange: backupClient.sync,
    read: async () => (await repository.load()).database,
    merge: async (entries,valid) => {
      if (timingRunningRef.current || timerContextMutationBusyRef.current) throw new Error('Timer busy');
      await commitSessionMutation(() => repository.mergeEntries(db => mergeTimerEntries(db,entries),valid));
    },
  });
  const canCommitSettingsData = () => viewRef.current === 'settings' && timerCanSwitchScramble(timerPhaseRef.current);
  const restoreDatabaseBackup = async (load: () => Promise<TimerStoreData>) => {
    if (!canCommitSettingsData() || !beginTimerContextMutation()) throw new Error('Timer busy');
    timer.cancelArm();
    const revision = storeSnapshotGateRef.current.beginMutation();
    try {
      const data = await load();
      commitImportedStore(revision, data);
      setUndoAction(await repository.importRecoveryAction());
    } finally { endTimerContextMutation(); }
  };

  function renderToolsLink(path: string, content: ReactNode, attrs: { className?: string; 'aria-label'?: string }) {
    return <a href={siteRouteUrl(language, path)} {...attrs} onClick={event => {
      event.preventDefault();
      openToolsRoute(path);
    }}>{content}</a>;
  }

  const reconstructionHost = {
    localize: <T,>(text: { en: T; zh: T }) => text[language],
    LineDiagramProvider: InstalledReconLineDiagrams,
    renderCaseLink: (path: string, label: ReactNode, className: string) => renderToolsLink(path, label, { className }),
    writeClipboardText: host.writeClipboardText,
    replayUrl: communityAvailable ? async (solve: Solve) => {
      if (!communityAvailableRef.current) return null;
      const base = SITE_ORIGIN + (language === 'zh' ? '/zh' : '') + '/timer';
      const id = await createTimerReplayShare(solve, activeAuthSession?.token, { apiUrl: mobileApiUrl, fetcher: fetch });
      if (!communityAvailableRef.current) return null;
      return id ? base + '?share=' + id : encodeReplayUrl(solve, base);
    } : undefined,
    onSubmitRecon: communityAvailable ? (solve: Solve, snapshot: import('@cuberoot/shared/recon-ground-truth').ReconSnapshot | null) => {
      const path = buildSmartCubeReconSubmitPath(solve, snapshot, {
        user: activeAuthSession?.user ? { name: activeAuthSession.user.name, wcaId: activeAuthSession.user.wcaId } : null,
      });
      if (path) openToolsRoute(path);
    } : undefined,
    cubeSettings: store?.settings,
    recordGyro: store?.settings.recordGyro ?? true,
    onEnableGyro: () => updateSettings({ recordGyro: true }),
  };
  const hasStageSolver = timerSupportsStageSolver(activeEvent);
  const foldSolverOpen = hasStageSolver && foldSolverPreferred && (tripleFold || view !== 'history');
  const recapSolve = useMemo(() => {
    // Solves in a session are chronological. Manual times have no moves to replay.
    if (foldPaneVisible) {
      for (let i = solves.length - 1; i >= 0; i--) if (solves[i].moves?.length) return solves[i];
      return null;
    }
    return solves.find(solve => solve.id === recapSolveId) ?? null;
  }, [solves, recapSolveId, foldPaneVisible]);
  const liveSolutionPanel = timer.machine.phase === 'running' && liveSolve ? (
    <TimerLiveSolutionPanel language={language}>
      <Suspense fallback={null}><ReconstructReport key={liveSolve.id} solve={liveSolve}
        host={reconstructionHost} isZh={language === 'zh'} live
        liveGyroSamples={liveSolve.liveGyroSamples} liveStageTarget={liveStageTarget} /></Suspense>
    </TimerLiveSolutionPanel>
  ) : null;
  const loading = <Spinner label={{ en: 'Loading', zh: '加载中' }[language]} />;
  const solveRecap = recapSolve && (
    <Suspense fallback={loading}>
      <SolveRecap
        key={recapSolve.id}
        history={solves}
        host={reconstructionHost}
        isZh={language === 'zh'}
        onDismiss={() => { setRecapSolveId(null); if (foldPaneVisible) setView('history'); }}
        onFull={() => { setView('history'); openHistorySolveDetail(recapSolve); }}
        onReconFeedback={(reconOk) => updateSolve(recapSolve, { reconOk })}
        onUseScramble={useReconstructionScramble}
        solve={recapSolve}
      />
    </Suspense>
  );

  const visibleRecap = foldPaneVisible && (foldSolverOpen || view === 'history') ? null : liveSolutionPanel ?? solveRecap;
  const showFoldResults = foldPaneVisible && (!foldSolverOpen || tripleFold) && !visibleRecap && (view === 'history' || !foldResultsDismissed);
  const showHistoryPanel = foldPaneVisible ? showFoldResults : view === 'history' && !liveSolutionPanel;
  const previousCompactHistoryRef = useRef(false);
  useLayoutEffect(() => {
    const compactHistory = showHistoryPanel && !wideLayout && !foldPaneVisible;
    const wasOpen = previousCompactHistoryRef.current;
    previousCompactHistoryRef.current = compactHistory;
    if (!compactHistory || wasOpen
      || typeof window.Element.prototype.animate !== 'function'
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const panel = shellRef.current?.querySelector('.history-view');
    if (!panel) return;
    const animation = panel.animate(
      [{ transform: 'translateX(18px)' }, { transform: 'none' }],
      { duration: 190, easing: 'cubic-bezier(0.2, 0.7, 0.25, 1)' },
    );
    return () => animation.cancel();
  }, [showHistoryPanel, wideLayout, foldPaneVisible]);
  function closeResultsPanel() {
    historyWorkspaceRef.current?.dismiss();
    if (foldPaneVisible) {
      if (tripleFold) setView('timer');
      else selectFoldSolver(hasStageSolver);
      setFoldResultsDismissed(true);
    } else {
      setView('timer');
    }
  }

  const moveSolveToSession = useCallback(async (solve: Solve, targetSessionId: string): Promise<boolean> => {
    try {
      await commitSessionMutation(() => repository.moveSolveToSession(solve.id, targetSessionId));
      return true;
    } catch {
      announce(copy.actionFailed);
      return false;
    }
  }, [announce, commitSessionMutation, copy.actionFailed]);

  const addManualSolve = useCallback(async (value: TimerManualEntryValue) => {
    const revision = storeSnapshotGateRef.current.beginMutation();
    try {
      const solve = manualSolveForEntry(value, currentScrambleEntry);
      const inline = (storeRef.current?.settings.manualInput || !timerEventUsesStopwatch(value.event)) && value.scramble === scramble;
      const ownerAtSaveStart = wcaAutoMarkOwnerKey(authSessionRef.current);
      const data = await repository.addSolve(solve);
      markSavedWcaSolve(solve, ownerAtSaveStart);
      const current = storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
      setManualEntryOpen(false);
      if (current && inline) advanceDisplayedScramble();
      return true;
    } catch {
      void recoverLatestStoreSnapshot(revision).catch(() => undefined);
      announce(copy.actionFailed);
      return false;
    }
  }, [advanceDisplayedScramble, announce, applyStoreSnapshot, copy.actionFailed, currentScrambleEntry, markSavedWcaSolve, recoverLatestStoreSnapshot, scramble]);

  const deleteSolveNow = useCallback(async (solve: Solve): Promise<boolean> => {
    const revision = storeSnapshotGateRef.current.beginMutation();
    try {
      const data = await repository.deleteSolve(solve.event, solve.id);
      return storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
    } catch {
      await recoverLatestStoreSnapshot(revision).catch(() => undefined);
      announce(copy.actionFailed);
      return false;
    }
  }, [announce, applyStoreSnapshot, copy.actionFailed, recoverLatestStoreSnapshot]);

  const quickDeleteSolve = useCallback((solve: Solve, lastOnly = false) => {
    const sessionId = store?.database.activeSessionId;
    if (!sessionId) return;
    const wasDisplayed = timerPhaseRef.current === 'stopped' && completion?.solve.id === solve.id;
    const attempt = recapAttemptRevisionRef.current;
    void deleteSolveNow(solve).then((committed) => {
      if (!committed) return;
      setUndoToast({
        message: lastOnly ? copy.deletedLastSolve : copy.deletedSolve,
        undo: () => {
          setUndoToast(null);
          const revision = storeSnapshotGateRef.current.beginMutation();
          void repository.restoreSolve(sessionId, solve).then((data) => {
            if (!storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot)) return;
            const restored = activeTimerSolves(data, solve.event).find(item => item.id === solve.id);
            if (wasDisplayed && restored && attempt === recapAttemptRevisionRef.current
              && data.database.activeSessionId === sessionId && data.settings.event === solve.event
              && timer.restoreLastTime(restored.timeMs)) setReadout({ context: sessionId, solve: restored });
          }).catch(() => {
            void recoverLatestStoreSnapshot(revision).catch(() => undefined);
            announce(copy.actionFailed);
          });
        },
      });
    });
  }, [announce, applyStoreSnapshot, copy.actionFailed, copy.deletedLastSolve, copy.deletedSolve, deleteSolveNow, recoverLatestStoreSnapshot,
    completion, store?.database.activeSessionId, timer.restoreLastTime]);

  const changeLastPenalty = useCallback((penalty: Penalty) => {
    const last = solvesRef.current[solvesRef.current.length - 1];
    if (!last) return;
    updateSolve(last, { penalty });
  }, [updateSolve]);

  const commentLastSolve = useCallback(() => {
    const last = solvesRef.current[solvesRef.current.length - 1];
    if (!last) return;
    historyWorkspaceRef.current?.clearFilters();
    setView('history');
    openHistorySolveDetail(last, true);
  }, [openHistorySolveDetail]);

  const deleteLastSolve = useCallback(() => {
    const last = solvesRef.current.at(-1);
    if (last) quickDeleteSolve(last, true);
  }, [quickDeleteSolve]);

  const exportData = useCallback(() => {
    void repository.exportJson()
      .then(text => shareOrDownloadBackup(host, text))
      .then(() => announce(copy.exportSuccess))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        announce(copy.actionFailed);
      });
  }, [announce, copy.actionFailed, copy.exportSuccess, host]);

  const exportFormat = useCallback((format: TimerExportFormat) => {
    if (format === 'cuberoot') { exportData(); return; }
    void repository.load().then(async (data) => {
      const byEvent = data.database.dataBySession[data.database.activeSessionId] ?? {};
      const date = new Date().toISOString().slice(0, 10);
      let text: string; let count: number; let extension: string; let mime: string;
      if (format === 'cstimer') {
        const result = exportTimerCstimerJson(byEvent);
        text = result.json; count = result.solveCount; extension = 'json'; mime = 'application/json';
      } else if (format === 'csv') {
        const result = exportTimerSolvesCsv(byEvent);
        text = result.csv; count = result.solveCount; extension = 'csv'; mime = 'text/csv;charset=utf-8';
      } else {
        const entries = byEvent[data.settings.event] ?? [];
        text = exportSpeedstacks(entries); count = entries.length; extension = 'txt'; mime = 'text/plain;charset=utf-8';
      }
      if (count === 0) {
        announce({ zh: '当前没有可导出的成绩。', en: 'No solves to export.' }[language]);
        return;
      }
      await shareOrDownloadBackup(host, text, { filename: `cuberoot-${format}-${date}.${extension}`, mime });
      announce(copy.exportSuccess);
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      announce(copy.actionFailed);
    });
  }, [announce, copy.actionFailed, copy.exportSuccess, exportData, host, language]);

  const commitImportedStore = useCallback((
    revision: SnapshotRevision,
    data: TimerStoreData,
  ): boolean => storeSnapshotGateRef.current.commitIfLatest(revision, data, (latest) => {
    trainingRound.reset();
    // Import/undo/reset can replace every source-affecting setting. Make the swap one
    // synchronous attempt boundary before any old hold/keyup can reach it.
    const previousIdentity = scrambleIdentityFor(
      scrambleSourceRef.current,
      activeEventRef.current,
    );
    applyStoreSnapshot(latest);
    const nextIdentity = scrambleIdentityFor(
      scrambleSourceRef.current,
      activeEventRef.current,
    );
    if (previousIdentity !== nextIdentity) invalidateCurrentScramble();
  }), [applyStoreSnapshot, invalidateCurrentScramble, scrambleIdentityFor, trainingRound.reset]);

  const resetSettingsToDefaults = useCallback(() => {
    if (!sourceControlsEnabled || !beginTimerContextMutation()) return;
    timer.cancelArm();
    const revision = storeSnapshotGateRef.current.beginMutation();
    void repository.updateSettings(resetTimerStoreSettings).then((data) => {
      if (!commitImportedStore(revision, data)) return;
      if (scrambleSourceRef.current !== 'wca') {
        scrambleSourceRef.current = 'wca';
        setScrambleSource('wca');
        invalidateCurrentScramble();
      }
    }).catch(async () => {
      await recoverLatestStoreSnapshot(revision).catch(() => undefined);
      announce(copy.actionFailed);
    }).finally(endTimerContextMutation);
  }, [announce, beginTimerContextMutation, commitImportedStore, copy.actionFailed, endTimerContextMutation, invalidateCurrentScramble, recoverLatestStoreSnapshot, sourceControlsEnabled, timer.cancelArm]);

  const importData = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_TIMER_BACKUP_BYTES) {
      announce(copy.importTooLarge);
      return;
    }
    let revision: SnapshotRevision | null = null;
    let ownsContextMutation = false;
    void (async () => {
      const text = await file.text();
      const preview = await repository.previewImport(text);
      if (storeRef.current) return;
      if (!await confirmControllerRef.current.confirm({
        message: copy.recoveryConfirm(preview.incoming.solveCount),
        destructive: true,
        confirmLabel: { zh: '恢复', en: 'Restore' }[language],
      })) return;
      if (storeRef.current) return;
      if (timer.machine.phase === 'running') {
        announce(copy.finishAttemptFirst);
        return;
      }
      if (!beginTimerContextMutation()) return;
      ownsContextMutation = true;
      timer.cancelArm();
      revision = storeSnapshotGateRef.current.beginMutation();
      const data = await repository.importJson(text);
      commitImportedStore(revision, data);
      setLoadError(null);
      announce(COPY[data.settings.language].importSuccess);
    })().catch(async () => {
      if (revision) await recoverLatestStoreSnapshot(revision).catch(() => undefined);
      announce(copy.actionFailed);
    }).finally(() => {
      if (ownsContextMutation) endTimerContextMutation();
    });
  }, [announce, beginTimerContextMutation, commitImportedStore, copy.actionFailed, copy.finishAttemptFirst, copy.recoveryConfirm, copy.importTooLarge, endTimerContextMutation, language, recoverLatestStoreSnapshot, timer.cancelArm, timer.machine.phase]);

  const undoImport = useCallback(() => {
    if (!undoCopy) return;
    void (async () => {
      if (!await confirmControllerRef.current.confirm({
        message: undoCopy.message,
        destructive: true,
        confirmLabel: undoCopy.label,
      })) return;
      if (timer.machine.phase === 'running') {
        announce(copy.finishAttemptFirst);
        return;
      }
      if (!beginTimerContextMutation()) return;
      timer.cancelArm();
      const revision = storeSnapshotGateRef.current.beginMutation();
      try {
        const data = await repository.restoreImportRecovery();
        commitImportedStore(revision, data);
        setUndoAction(null);
        announce(COPY[data.settings.language].undoImportSuccess);
      } catch {
        await recoverLatestStoreSnapshot(revision).catch(() => undefined);
        announce(copy.actionFailed);
      } finally {
        endTimerContextMutation();
      }
    })();
  }, [announce, beginTimerContextMutation, commitImportedStore, copy.actionFailed, copy.finishAttemptFirst, undoCopy, endTimerContextMutation, language, recoverLatestStoreSnapshot, timer.cancelArm, timer.machine.phase]);

  const openExternal = useCallback((event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (!host.isInstalled()) return;
    event.preventDefault();
    void host.openExternal(event.currentTarget.href).catch(() => announce(copy.actionFailed));
  }, [announce, copy.actionFailed, host]);

  const toggleMoreLanguage = useCallback(() => {
    let next: SupportedLanguage = 'zh';
    if (language === 'zh') next = 'en';
    if (appearanceRef.current) updateAppAppearance({ ...appearanceRef.current, locale: next });
  }, [language, updateAppAppearance]);

  const toggleTimerFullscreen = useCallback(() => {
    if (fullscreenRef.current) {
      setFullscreen(false);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      return;
    }
    // The layout works independently of operating-system fullscreen permission.
    setFullscreen(true);
    try {
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    } catch { /* Older WebViews may reject the call synchronously. */ }
  }, []);

  const abortCubeAttempt = useCallback(() => {
    if (externalAttemptRef.current || externalActiveRef.current) return;
    if (timer.abortRun()) smartCubeSoloController.setRunning(false);
  }, [smartCubeSoloController, timer.abortRun]);

  const openManualEntry = useCallback(() => {
    timer.cancelArm();
    setManualEntryOpen(true);
  }, [timer.cancelArm]);

  const clearCurrentEvent = useCallback(() => {
    if (!store || solves.length === 0) return;
    const eventName = timerEventPickerName(activeEvent, language);
    const confirmation = timerClearCurrentEventConfirmation(eventName, solves.length)[language];
    void (async () => {
      if (!await confirmControllerRef.current.confirm({
        message: confirmation,
        destructive: true,
        confirmLabel: { zh: '清空', en: 'Clear' }[language],
      })) return;
      if (!beginTimerContextMutation()) return;
      timer.cancelArm();
      const sessionId = store.database.activeSessionId;
      try {
        await commitSessionMutation(() => repository.clearSessionEvent(sessionId, activeEvent));
      } catch {
        announce(copy.actionFailed);
      } finally {
        endTimerContextMutation();
      }
    })();
  }, [
    activeEvent,
    announce,
    beginTimerContextMutation,
    commitSessionMutation,
    copy.actionFailed,
    endTimerContextMutation,
    language,
    solves.length,
    store,
    timer.cancelArm,
  ]);

  const moreItems = useMemo(() => mobileTimerMoreMenuItems({
    compactViewport: compactSoloLayout,
    drillActive: effectiveDrillTarget !== null,
    event: activeEvent,
    fullscreen,
    solveCount: solves.length,
  }, language, {
    'more.marks': () => openToolsRoute('/timer/marks'),
    'more.stats-mobile': () => { setView('history'); setHistoryTab('stats'); },
    'more.language-mobile': toggleMoreLanguage,
    'more.resources': () => openToolsRoute('/timer?training=home'),
    'more.drill': () => {
      openOverlayRef.current = TIMER_OVERLAY_IDS.drillPicker;
      setOpenOverlay(TIMER_OVERLAY_IDS.drillPicker);
    },
    'more.bld-helper': () => setOpenOverlay(TIMER_OVERLAY_IDS.bldTool),
    'more.fullscreen': toggleTimerFullscreen,
    'more.manual-entry': openManualEntry,
    'more.replay': () => setReplayImportOpen(true),
    'more.solver': () => setOpenOverlay(TIMER_OVERLAY_IDS.solverTool),
    'more.bulk': () => setOpenOverlay(TIMER_OVERLAY_IDS.bulkTool),
    'more.print': () => printControllerRef.current?.print(),
    'more.clear-event': clearCurrentEvent,
  }), [
    compactSoloLayout,
    activeEvent,
    clearCurrentEvent,
    effectiveDrillTarget,
    fullscreen,
    language,
    openManualEntry,
    openToolsRoute,
    solves.length,
    toggleMoreLanguage,
    toggleTimerFullscreen,
  ]);

  const spaceHeld = useRef(false);
  // A lost keyup or pointerup must not leave a background hold armed.
  // cancelPress preserves an inspection in progress and never stops a run.
  useEffect(() => {
    const cancel = () => { spaceHeld.current = false; timer.cancelPress(); };
    const hidden = () => { if (document.hidden) cancel(); };
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [timer.cancelPress]);

  useEffect(() => {
    const modalState = () => timerSoloModalState(
      layoutEditingRef.current || viewRef.current === 'settings'
      || !timerVisibleRef.current
      || (openOverlayRef.current !== null && openOverlayRef.current !== TIMER_OVERLAY_IDS.stageSolver)
      || solverBlockingRef.current || statsOpenRef.current || historyModalOpenRef.current || replayBlockingRef.current
      || manualEntryOpenRef.current || timerDialogRef.current || nativeMenuPending.current || searchOverlayOpenRef.current,
      openOverlayRef.current === TIMER_OVERLAY_IDS.stageSolver
    );
    const execute = (
      decision: ReturnType<typeof timerKeyDownDecision>,
      event: KeyboardEvent,
    ) => {
      if (decision.preventDefault) event.preventDefault();
      if (decision.blurActiveElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      const command = decision.command;
      const currentSolves = solvesRef.current;
      const last = currentSolves[currentSolves.length - 1];
      const togglePenalty = (penalty: Penalty) => {
        if (!last) return;
        changeLastPenalty(last.penalty === penalty ? 'ok' : penalty);
      };

      switch (command.id) {
        case 'none':
          return;
        case 'press-down':
          if (padMode) return;
          if (event.code === 'Space') spaceHeld.current = timer.pressDown();
          else timer.pressDown();
          return;
        case 'cancel-press':
          if (!padMode) timer.cancelPress();
          return;
        case 'press-up':
          if (padMode) return;
          timer.pressUp();
          return;
        case 'reset':
          if (externalAttemptRef.current || externalActiveRef.current) return;
          if (timerPhaseRef.current === 'running' && smartCubeAttemptDeviceRef.current) {
            abortCubeAttempt();
            return;
          }
          attemptRef.current = null;
          smartCubeAttemptProducerRef.current.reset();
          recapAttemptRevisionRef.current++;
          clearLiveSolve();
          timer.reset();
          return;
        case 'mark-stage':
          attemptSplitRecorder.markStage(command.stage, timer.getElapsedMs());
          return;
        case 'mark-bld-memo':
          attemptSplitRecorder.markMemo(timer.getElapsedMs());
          return;
        case 'delete-last':
          deleteLastSolve();
          return;
        case 'toggle-plus2':
          togglePenalty('+2');
          return;
        case 'toggle-dnf':
          togglePenalty('DNF');
          return;
        case 'toggle-dns':
          togglePenalty('DNS');
          return;
        case 'next-scramble':
          nextDisplayedScramble();
          return;
        case 'prev-scramble':
          previousDisplayedScramble();
          return;
        case 'toggle-fullscreen':
          void toggleTimerFullscreen();
          return;
        case 'open-solve': {
          const solve = currentSolves[currentSolves.length - command.offsetFromLast];
          if (!solve) return;
          historyWorkspaceRef.current?.clearFilters();
          setView('history');
          openHistorySolveDetail(solve);
        }
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (padMode && event.code !== 'Escape') return;
      execute(timerKeyDownDecision({
        event: activeEventRef.current,
        bldMemoActive,
        input: event,
        keymap: keymapRef.current,
        modal: modalState(),
        multiStageActive,
        phase: timerPhaseRef.current,
        solveCount: solvesRef.current.length,
        target: timerKeyboardTargetContext(event.target),
        timingEnabled: timingEnabledRef.current,
      }), event);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const wasHeld = spaceHeld.current;
      if (event.code === 'Space') spaceHeld.current = false;
      execute(timerKeyUpDecision({
        spaceHeld: wasHeld,
        event: activeEventRef.current,
        input: event,
        modalOpen: modalState() !== 'none',
        target: timerKeyboardTargetContext(event.target),
        timingEnabled: timingEnabledRef.current,
      }), event);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    abortCubeAttempt,
    clearLiveSolve,
    attemptSplitRecorder,
    bldMemoActive,
    changeLastPenalty,
    deleteLastSolve,
    multiStageActive,
    nextDisplayedScramble,
    openHistorySolveDetail,
    padMode,
    previousDisplayedScramble,
    timer.pressDown,
    timer.pressUp,
    timer.reset,
    toggleTimerFullscreen,
  ]);

  gestureActionsRef.current = {
    'next-scramble': nextDisplayedScramble,
    'penalty-ok': () => changeLastPenalty('ok'),
    'toggle-plus2': () => {
      const last = solvesRef.current[solvesRef.current.length - 1];
      changeLastPenalty(last?.penalty === '+2' ? 'ok' : '+2');
    },
    'toggle-dnf': () => {
      const last = solvesRef.current[solvesRef.current.length - 1];
      changeLastPenalty(last?.penalty === 'DNF' ? 'ok' : 'DNF');
    },
    'prev-scramble': previousDisplayedScramble,
    'comment-last': commentLastSolve,
    'delete-last': deleteLastSolve,
  };

  const { wheelRef: gestureWheelRef } = useGestureWheel({
    manualInput: manualEntryEnabled,
    active: storeLoaded
      && view !== 'settings'
      && timerVisible
      && !timerOverlayBlocking
      && !manualEntryOpen,
    surfaceRef,
    canGesture: () => !padMode && timerCanUseGestureWheel(timerPhaseRef.current),
    enabledFor: () => timerGestureActionStates({
      event: activeEvent,
      hasLastSolve: solvesRef.current.length > 0,
      hasPreviousScramble: scrambleHistoryRef.current.idx > 0,
    }).map((action) => action.enabled && action.id !== 'copy-scramble'),
    fireAction: (direction) => {
      const action = timerGestureActionAt(direction);
      if (action) gestureActionsRef.current[action.id]?.();
    },
    onPressDown: () => {
      if (!padMode && timingEnabled) timer.pressDown();
    },
    onPressCancel: () => { timer.cancelPress(); },
    onPressUp: () => {
      if (padMode) return;
      if (timingEnabled) timer.pressUp();
      else nextDisplayedScramble();
    },
    onArmCancel: () => { timer.cancelArm(); },
    ignoreTarget: shouldIgnoreTimerTarget,
  });

  const hideRunningChrome = timerMode === 1 && store && timerHidesRunningUi(timer.machine.phase, store.settings);
  const signingIn = view === 'account' && (accountPage === 'sign-in' || accountPage === 'recover-password');
  const canShowNavigation = Boolean(shellReady && !fullscreen && !hideRunningChrome && (!floatingNavigation
    || (view !== 'settings' && !signingIn && !timerCoversNavigation && !manualEntryOpen && !toolsBlePicker)));
  const hasInlineToolsSearch = Boolean(floatingNavigation && (toolsSearchReady || webChrome.tools) && canShowNavigation && view === 'tools'
    && connection === 'online' && webSurfaceStatus.tools === 'ready'
    && isEmbeddedHomeRoute('tools', new URL(webLastHrefRef.current.tools || toolsWebUrl, SITE_ORIGIN).pathname));
  useEffect(() => {
    const subscribe = host.primaryNavigation?.addSearchInputListener;
    if (!subscribe) return;
    let active = true;
    const subscription = subscribe(query => {
      if (!active) return;
      nativeSearchActive.current = query !== null;
      setNativeSearchQuery(query);
      setSearchOverlayOpen(query !== null);
    });
    return () => {
      active = false;
      nativeSearchActive.current = false;
      void subscription.then(handle => handle.remove()).catch(() => {});
    };
  }, [host.primaryNavigation]);
  const inlineSearchExpanded = hasInlineToolsSearch && toolsSearchOpen;
  const toolsSearchExpanded = inlineSearchExpanded || (searchOverlayOpen && canShowNavigation);
  // Desktop shortcuts open search without a navigation button to return to.
  const desktopSearchOrigin = useRef<{ target: HTMLElement | null; view: typeof view } | null>(null);
  useLayoutEffect(() => {
    if (toolsSearchExpanded || !desktopSearchOrigin.current) return;
    const origin = desktopSearchOrigin.current;
    desktopSearchOrigin.current = null;
    if (origin.view !== view) return;
    const target = origin.target;
    if (target?.isConnected && target !== document.body && !target.closest('[hidden],[inert],:disabled')) {
      target.focus({ preventScroll: true });
    } else {
      document.querySelector<HTMLElement>('.primary-nav [aria-current="page"]')?.focus({ preventScroll: true });
    }
  }, [toolsSearchExpanded, view]);
  const activateSiteSearch = (toggle: boolean) => {
    if (navigationBlocked()) {
      announce(copy.finishAttemptFirst);
      return;
    }
    if (!canShowNavigation || videoReviewOpen) return;
    if (!toggle && !toolsSearchExpanded && host.listenDesktopNavigation) {
      desktopSearchOrigin.current = {
        target: document.activeElement instanceof HTMLElement ? document.activeElement : null,
        view,
      };
    }
    if (toolsSearchExpanded && toggle) {
      setToolsSearchOpen(false);
      setSearchOverlayOpen(false);
    } else if (hasInlineToolsSearch && !searchOverlayOpen) {
      setToolsSearchOpen(true);
      if (inlineSearchExpanded) webFrameRefs.current.tools?.contentWindow?.postMessage({ type: 'cuberoot:desktop:focus-search' }, SITE_ORIGIN);
    } else {
      searchOverlayOpenRef.current = true;
      setSearchOverlayOpen(true);
    }
  };
  const searchKeyboardVisible = toolsSearchExpanded && dockedKeyboardTop !== null;
  // iOS tracks its docked keyboard natively. Elsewhere a lowered keyboard keeps
  // the results open so they can be read; Back or the Search button closes them.
  const [accountInputViewport, setAccountInputViewport] = useState<number | null>(null);
  useEffect(() => {
    if (!signingIn || host.addDockedKeyboardListener) return;
    const focused = () => {
      if (document.activeElement?.matches('.installed-account-signin input')) {
        setAccountInputViewport(previous => previous ?? visibleViewportHeight());
      }
    };
    const blurred = (event: FocusEvent) => {
      if (!(event.relatedTarget instanceof Element && event.relatedTarget.matches('.installed-account-signin input'))) {
        setAccountInputViewport(null);
      }
    };
    focused();
    document.addEventListener('focusin', focused);
    document.addEventListener('focusout', blurred);
    return () => {
      document.removeEventListener('focusin', focused);
      document.removeEventListener('focusout', blurred);
      setAccountInputViewport(null);
    };
  }, [signingIn, host]);
  // Native search owns its keyboard even when the underlying page is the sign-in form.
  const accountKeyboardVisible = signingIn && nativeSearchQuery === null && (dockedKeyboardTop !== null
    || (accountInputViewport !== null && accountInputViewport - viewportHeight > 80));
  const [chatBaseViewport, setChatBaseViewport] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    if (view !== 'chat' || host.addDockedKeyboardListener) {
      setChatBaseViewport(null);
      return;
    }
    const width = window.innerWidth;
    setChatBaseViewport(current => (!current || Math.abs(current.width - width) > 24 || viewportHeight > current.height)
      ? { width, height: viewportHeight } : current);
  }, [view, viewportHeight, host.addDockedKeyboardListener]);
  const chatKeyboardVisible = view === 'chat' && (dockedKeyboardTop !== null
    || (chatBaseViewport !== null && Math.abs(chatBaseViewport.width - window.innerWidth) <= 24
      && chatBaseViewport.height - viewportHeight > 120));
  const navigationInLayout = canShowNavigation && (!toolsSearchExpanded || nativeSearchQuery !== null) && !accountKeyboardVisible && !chatKeyboardVisible;
  const navigationInteractive = navigationInLayout && !videoReviewOpen;
  useLayoutEffect(() => {
    if (!toolsSearchExpanded || !host.addDockedKeyboardListener) {
      setSearchViewportTop(0);
      return;
    }
    const viewport = window.visualViewport;
    // WebKit can pan its visible viewport to reveal the focused iframe field.
    let contracted = false;
    const update = () => {
      setSearchViewportTop(Math.max(0, viewport?.pageTop ?? window.scrollY));
      if (!viewport || viewport.scale !== 1) return;
      const occlusion = window.innerHeight - viewport.height;
      if (occlusion > 80) contracted = true;
      else if (contracted && occlusion < 8) {
        contracted = false;
        setDockedKeyboardTop(null);
      }
    };
    viewport?.addEventListener('scroll', update);
    viewport?.addEventListener('resize', update);
    window.addEventListener('scroll', update);
    update();
    return () => {
      viewport?.removeEventListener('scroll', update);
      viewport?.removeEventListener('resize', update);
      window.removeEventListener('scroll', update);
    };
  }, [host, toolsSearchExpanded]);
  useEffect(() => {
    setSearchOverlayOpen(false);
    setToolsSearchOpen(false);
  }, [view, canShowNavigation]);
  searchOverlayOpenRef.current = searchOverlayOpen && canShowNavigation;
  const primaryDestination = activePrimaryTab;
  const keepNavigationCentered = host.floatingNavigation === 'draggable';
  const navHorizontalOffset = useTimerNavigationAvoidance(primaryNavRef,
    floatingNavigation && !sideNavigation && navigationInLayout && view === 'timer' && timerMode === 1, keepNavigationCentered);
  const nativeNavigation = usePrimaryNavigation(host.primaryNavigation, primaryNavRef, {
    visible: navigationInLayout,
    presentation: videoReviewCoversNavigation ? 'covered' : videoReviewOpen ? 'inactive' : undefined,
    accountAvatar,
    selected: primaryDestination,
    vertical: sideNavigation,
    horizontalOffset: navHorizontalOffset,
    disabled: timerContextMutationBusy,
    running: timer.machine.phase === 'running',
    language,
    viewport: hostViewport,
    viewportHeight,
    viewportTop: searchViewportTop,
    searchRef: toolsSearchRef,
    showSearch: false,
    searchExpanded: toolsSearchExpanded,
    dark: appearance ? resolveAppearanceScheme(appearance, systemDark) === 'dark' : systemDark,
  }, id => {
    if (!navigationInteractive) return;
    // Older UIKit hosts echo programmatic tab changes while the target is loading.
    // Treating this as a second tap would immediately discard the requested route.
    // Protect the destination regardless of the push kind. Account documents
    // also need a confirmed session before a native reselect can pop them.
    if (id === primaryDestination && view === id && id !== 'timer' && connection !== 'offline') {
      const pending = id === 'account'
        ? isAccountDetailsPage(accountPage) && (!accountDetailsReady || accountSyncedTokenRef.current !== auth.session?.token)
        : webSurfaceStatus[id] === 'loading';
      if (pending && webSurfaceStatus[id] !== 'error') return;
    }
    if (id === 'search') activateSiteSearch(true);
    else selectPrimaryView(id);
  });
  const glassNavigation = (keepNavigationCentered || labeledCapsule) && !nativeNavigation;
  const draggableNavigation = glassNavigation && !sideNavigation;
  const navigationDragHandlers = useDraggablePrimaryNavigation(
    draggableNavigation && navigationInteractive,
    selectPrimaryView,
    () => triggerHaptic('selection'),
  );

  const desktopCommand = useRef<(command: string) => void>(() => {});
  useLayoutEffect(() => {
    desktopCommand.current = command => {
      if (command === 'chat' && host.generativeAiDisabled) return;
      if (command === 'timer' || command === 'tools' || command === 'chat' || command === 'account' || command === 'competition') {
        if (navigationInteractive) selectPrimaryView(command);
        return;
      }
      if (command === 'search') {
        activateSiteSearch(false);
        return;
      }
      if (command === 'escape' && toolsSearchExpanded) {
        setToolsSearchOpen(false);
        setSearchOverlayOpen(false);
        toolsSearchRef.current?.focus();
        return;
      }
      if (view === 'account') {
        if (command === 'back') backFromAccount();
        if (command === 'refresh' && accountDetails) {
          if (webSurfaceStatus.account === 'ready' && accountWebOrigin === SITE_ORIGIN) {
            webFrameRefs.current.account?.contentWindow?.postMessage({ type: 'cuberoot:desktop:reload-tool' }, accountWebOrigin);
          } else retryWebSurface('account');
        }
        return;
      }
      if (view === 'chat') {
        if (command === 'refresh') {
          if (webSurfaceStatus.chat === 'ready') {
            webFrameRefs.current.chat?.contentWindow?.postMessage({ type: 'cuberoot:desktop:refresh-chat' }, SITE_ORIGIN);
          } else if (webSurfaceStatus.chat === 'error') retryWebSurface(view);
        }
        if (command === 'back' && webDepthRef.current[view] > 0) {
          webFrameRefs.current[view]?.contentWindow?.postMessage(mobileEmbedBackMessage('tools'), SITE_ORIGIN);
        }
        return;
      }
      if (view !== 'tools' && view !== 'competition') return;
      if (command === 'refresh') {
        resetPublicHandoff();
        if (webSurfaceStatus[view] === 'ready') {
          webFrameRefs.current[view]?.contentWindow?.postMessage({ type: 'cuberoot:desktop:reload-tool' }, SITE_ORIGIN);
        } else retryWebSurface(view);
      } else if (command === 'back') {
        if (webDepthRef.current[view] > 0) {
          webFrameRefs.current[view]?.contentWindow?.postMessage(mobileEmbedBackMessage('tools'), SITE_ORIGIN);
        } else if (desktopPublicHistory.current[view].length > 1) {
          const history = desktopPublicHistory.current[view];
          history.pop();
          const previous = history[history.length - 1]!;
          setWebSurfaceReloadUrl(current => ({ ...current, [view]: previous }));
          setWebSurfaceRevision(current => ({ ...current, [view]: current[view] + 1 }));
        } else if (view === 'tools' && (toolsEntryRoute || !isEmbeddedHomeRoute('tools', new URL(webLastHrefRef.current.tools || toolsWebUrl, SITE_ORIGIN).pathname))) {
          returnToolsToHome();
        } else if (view === 'competition' && webLastHrefRef.current.competition && webLastHrefRef.current.competition !== competitionWebUrl) {
          desktopPublicHistory.current.competition = [];
          webDepthRef.current.competition = 0;
          setWebSurfaceReloadUrl(current => ({ ...current, competition: null }));
          setWebSurfaceRevision(current => ({ ...current, competition: current.competition + 1 }));
        }
      }
    };
  });
  useEffect(() => {
    if (!host.listenDesktopNavigation) return;
    let active = true;
    const subscription = host.listenDesktopNavigation(language, command => {
      if (active) desktopCommand.current(command);
    }).catch(() => undefined);
    const onMessage = (event: MessageEvent) => {
      const tab = MOBILE_EMBED_SURFACES.find(surface => surface === viewRef.current);
      if (!tab || (tab === 'account' && !isAccountDetailsPage(accountPageRef.current))
        || event.origin !== webSurfaceOrigin(tab)
        || event.source !== webFrameRefs.current[tab]?.contentWindow) return;
      if (event.data?.type === 'cuberoot:desktop:tools-input' && ['back', 'escape'].includes(event.data.command)) {
        desktopCommand.current(event.data.command);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) desktopCommand.current('escape');
    };
    const onMouse = (event: MouseEvent) => {
      if (event.button === 3 && MOBILE_EMBED_SURFACES.some(surface => surface === viewRef.current)) {
        event.preventDefault();
        desktopCommand.current('back');
      }
    };
    window.addEventListener('message', onMessage);
    window.addEventListener('keydown', onKey);
    window.addEventListener('mouseup', onMouse);
    return () => {
      active = false;
      void subscription.then(handle => handle?.remove());
      window.removeEventListener('message', onMessage);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mouseup', onMouse);
    };
  }, [host, language, webSurfaceOrigin]);

  const embeddedBottom = navigationInLayout && !sideNavigation
    ? Math.max(0, primaryNavBottomInset - (hostViewport
      ? Math.max(0, viewportHeight - hostViewport.content.y - hostViewport.content.height) : 0)) + 8
    : 0;
  const frameInsetByHost = Boolean(hostViewport);
  useLayoutEffect(() => {
    if (!floatingNavigation) return;
    embeddedChromeRef.current = {
      insetByHost: frameInsetByHost ? true : undefined,
      toolsSearch: { expanded: inlineSearchExpanded, keyboard: searchKeyboardVisible || undefined },
      top: embeddedTopBar?.left !== undefined && embeddedTopBar.right !== undefined
        ? {
          left: embeddedTopBar.left,
          right: embeddedTopBar.right,
          offset: embeddedTopBar.offset,
          depth: embeddedTopBar.depth,
        } : undefined,
      bottom: embeddedBottom,
    };
    for (const surface of MOBILE_EMBED_SURFACES) {
      if (webBridgeReadyRef.current[surface] || (surface !== 'account' && webSurfaceLoadedRef.current[surface])) {
        postWebSurfaceInit(surface);
      }
    }
  }, [floatingNavigation, frameInsetByHost, embeddedTopBar?.offset, embeddedTopBar?.depth, embeddedTopBar?.left, embeddedTopBar?.right, embeddedBottom, inlineSearchExpanded, searchKeyboardVisible, postWebSurfaceInit]);

  if (!shellReady) {
    return <main className="loading-screen">{loadingMark ?? <strong>{copy.title}</strong>}</main>;
  }

  const invalidTimerData = loadError instanceof CorruptTimerStoreError;

  const scrambleClickEffect = timerScrambleClickEffect(
    store?.settings.scrambleClickAction ?? 'start',
    scramble.length > 0,
    scrambleReady,
    scrambleStatus?.retryable === true && currentScrambleEntry !== undefined,
    manualEntryEnabled,
  );
  const connectExternalTimer = async () => {
    const token = ++externalOperationRef.current;
    await revokeToolsBle();
    if (token !== externalOperationRef.current) return;
    external.stackmat.stop();
    await external.timer.connect();
  };
  const startStackmat = async (deviceId?: string) => {
    const token = ++externalOperationRef.current;
    await revokeToolsBle();
    if (token !== externalOperationRef.current) return;
    await external.timer.disconnect();
    if (token !== externalOperationRef.current) return;
    await external.stackmat.start(deviceId);
  };
  const closeExternalDevice = () => {
    externalOperationRef.current++;
    setExternalConnectAttempt(null);
    setOpenOverlay(null);
  };
  const cubeRows = pool.connected.map(({ id, cube }) => {
    const stage = training?.cubes.find(item => item.id === id)?.stage;
    const ownsTimer = training ? training.activeId === id : activeSlot.id === id;
    const status: TrainingCubeStatus = ownsTimer && timer.machine.phase === 'running' ? 'running'
      : ownsTimer && timer.machine.phase === 'inspecting' ? 'inspecting'
      : ownsTimer && ['ready', 'holding'].includes(timer.machine.phase) ? 'active'
      : stage ?? (eligible ? 'idle' : 'connected');
    return { id, name: cube.deviceName, battery: cube.status?.battery ?? null, status,
      statusLabel: trainingCubeStatusLabel(status)[language] };
  });
  const showCubeList = panelCube.phase === 'connected' && (eligible || pool.connected.length > 1);
  const canCalibrate = pool.panel.id !== activeSlot.id || ['idle', 'stopped'].includes(timer.machine.phase);
  const cubeLabel = (id: string | null) => {
    const index = cubeRows.findIndex(row => row.id === id);
    return index < 0 ? '' : (index + 1) + ' ' + cubeRows[index].name;
  };
  const renderSmartCubeDevice = (holderControl?: ReactNode, title?: string) => openOverlay === TIMER_OVERLAY_IDS.smartCubeDevice && (
    <TimerSmartCubeDeviceModal
      key={pool.panel.id}
      anchorRef={bluetoothButtonRef}
      className={showCubeList ? 'bluetooth-modal bt-training-modal' : undefined}
      closeOnDisconnect={pool.connected.length < 2}
      deviceSelector={showCubeList ? resetSucceeded => <TrainingCubeSelector
        language={language} connections={cubeRows} selectedConnectionId={pool.panel.id}
        resetSucceeded={resetSucceeded} onSelectConnection={pool.select}
        scramblers={training ? { count: scramblers, onChange: setScramblers } : undefined}
      /> : undefined}
      actionsStart={showCubeList && eligible && !pool.adding && timer.machine.phase !== 'running'
        ? <ConnectNextCube language={language} onClick={pool.add} /> : undefined}
      title={title}
      availableDevices={panelCube.availableDevices}
      macPrompt={panelCube.macPrompt ?? undefined}
      capabilities={{
        ...timerDeviceRegistry.get('smart-cube')?.capabilities,
        gyro: canCalibrate && Boolean(panelCube.quaternion),
        reset: canCalibrate,
        scan: Boolean(panelCube.scanDevices),
      }}
      connectionFailure={panelCube.phase === 'error'
        ? <p className="timer-smart-cube-device__failure">{panelCube.error || copy.smartCubeError}</p>
        : undefined}
      footer={holderControl}
      language={language}
      onClose={closeSmartCubeDevice}
      onConnect={connectSmartCube}
      onDisconnect={disconnectSmartCube}
      onResetGyro={panelCube.quaternion ? () => {
        if (pool.panel.id === owner.current) resetSmartCubeOrientation();
        setCalibrations(previous => ({ ...previous, [pool.panel.id]: (previous[pool.panel.id] ?? 0) + 1 }));
      } : undefined}
      onResetState={panelCube.resetState ? resetSmartCubeState : undefined}
      onScan={panelCube.scanDevices ? scanSmartCubes : undefined}
      scanning={panelCube.scanning}
      snapshot={{
        battery: panelCube.status?.battery,
        deviceName: panelCube.deviceName,
        hasGyro: Boolean(panelCube.quaternion),
        lastMove: panelCube.lastMove,
        phase: panelCube.phase,
        protocol: panelCube.status?.protocol ?? panelCube.model,
        solved: panelCube.solved,
      }}
    />
  );
  const smartCubeDeviceCenter = (
    <TimerDeviceCenter onMenuOpenChange={setDeviceMenuOpen} nativeMenu={timerMenu}
      triggerRef={bluetoothButtonRef}
      ariaLabel={TIMER_DEVICE_CENTER_LABELS.title[language]}
      items={timerDeviceRegistry.list()
        .filter(device => timerMode === 1 || device.kind === 'smart-cube')
        .map((device) => device.kind !== 'smart-cube' ? ({
          id: device.id, kind: device.kind,
          active: device.kind === 'smart-timer' ? external.timer.status.connected : external.stackmat.status.listening,
          label: TIMER_DEVICE_CENTER_LABELS[device.kind][language],
          detail: device.kind === 'smart-timer'
            ? (external.timer.status.connected ? TIMER_DEVICE_CENTER_LABELS.connected[language] : undefined)
            : (external.stackmat.status.listening ? TIMER_DEVICE_CENTER_LABELS.listening[language] : undefined),
          onSelect: () => {
            const kind = device.kind as 'smart-timer' | 'stackmat';
            setOpenOverlay(kind === 'smart-timer' ? TIMER_OVERLAY_IDS.smartTimerDevice : TIMER_OVERLAY_IDS.stackmatDevice);
            const active = kind === 'smart-timer' ? external.timer.status.connected : external.stackmat.status.listening;
            if (!active) {
              const promise = kind === 'smart-timer' ? connectExternalTimer() : startStackmat();
              setExternalConnectAttempt({kind, promise});
              void promise.catch(() => {}); // The shared modal owns the error message.
            }
          },
        }) : ({
          active: smartCube.phase === 'connected',
          detail: smartCube.phase === 'connected'
            ? smartCube.deviceName || TIMER_DEVICE_CENTER_LABELS.connected[language]
            : smartCube.phase === 'requesting' || smartCube.phase === 'connecting'
              ? copy.connectingBluetooth
              : undefined,
          id: device.id,
          kind: device.kind,
          label: TIMER_DEVICE_CENTER_LABELS['smart-cube'][language],
          onSelect: openSmartCubeDevice,
        }))}
      menuLabel={TIMER_DEVICE_CENTER_LABELS.menu[language]}
      triggerLabel={TIMER_DEVICE_CENTER_LABELS.trigger[language]}
    />
  );
  const contentRect = hostViewport?.hinge && !foldPaneVisible
    ? singlePane(hostViewport.content, hostViewport.hinge, undefined, hostViewport.secondHinge)
    : hostViewport?.content;
  const frameUsesTopBar = view === 'account' || ((view === 'tools' || view === 'chat' || view === 'competition') && (webChrome[view] || nativeTopBars[view]));
  const webTop = embeddedTopBar && frameUsesTopBar ? nativeTopBar?.y : undefined;
  const hinge = hostViewport?.hinge;
  const solverAtTop = hasStageSolver && timerVisible && timerMode === 1 && (hinge
    ? hinge.width > hinge.height && foldSolverOpen
    : hostViewport?.flatFoldPortrait && portraitSolverOpen);
  const solverBar = solverAtTop ? hostViewport?.topBar : undefined;
  // The system draws its status capsule over the scrolling surface. Only the first row is inset.
  const shellTop = webTop !== undefined ? 0 : solverBar?.y ?? contentRect?.y ?? 0;
  const trackSearchViewport = toolsSearchExpanded && (searchKeyboardVisible || searchViewportTop > 0);
  const shellBottom = searchKeyboardVisible ? dockedKeyboardTop : viewportHeight;
  const shellHeight = contentRect ? Math.max(1, Math.min(contentRect.y + contentRect.height, shellBottom) - shellTop) : Math.max(1, shellBottom);
  const shellViewport = mobileShellViewportLayout(shellHeight);
  const solverHintPanel = linkedSolver && openOverlay === TIMER_OVERLAY_IDS.stageSolver ? <Suspense fallback={null}>
    <StageSolverDialog key={linkedSolver.toString()} linked={linkedSolver} scramble={linkedSolver.get('scramble')!.trim()}
      renderLink={(path, label, content) => renderToolsLink(path, content, { 'aria-label': label })}
      language={language} sheetOpen onSheetOpenChange={changeSolverSheet}
      onDismissChange={registerSolverDismiss} onBlockingChange={setSolverBlocking} />
  </Suspense> : hasTrainingSolution(activeEvent)
    ? <TimerTrainingSolution key={JSON.stringify([activeEvent, scramble, store?.settings.cnMode])}
        event={activeEvent} scramble={scramble} mode={store?.settings.cnMode ?? 'none'} language={language}
        onBlockingChange={setSolverBlocking} onDismissChange={registerSolverDismiss} />
    : hasStageSolver ? <Suspense fallback={null}>
    <StageSolverDialog commandMenu={commandMenu} renderLink={(path, label, content) => renderToolsLink(path, content, { 'aria-label': label })}
      official={scrambleSource === 'wca' ? currentReal : null} suppressRail={timer.machine.phase === 'running' && !idleSolverWide.current && !foldPaneVisible} dockSelection={foldPaneVisible ? {
        open: foldSolverOpen,
        select: selectFoldSolver,
        showStatistics: () => {
          setHistoryTab('stats');
          selectFoldSolver(false, 'history');
        },
      } : hostViewport?.flatFoldPortrait ? { open: portraitSolverOpen, select: setPortraitSolverOpen } : undefined} scramble={scramble} language={language}
      sheetOpen={openOverlay === TIMER_OVERLAY_IDS.stageSolver} onSheetOpenChange={changeSolverSheet}
      onDismissChange={registerSolverDismiss} onBlockingChange={setSolverBlocking} autoOpenOnSolve={solverOpenRequest}
      onScrambleChange={sourceControlsEnabled && timerCanSwitchScramble(timer.machine.phase) ? value => updateManualScrambles(value, true) : undefined}
      autoCollapseOnReady={timer.machine.phase === 'ready' && smartCube.phase === 'connected'}
      onPrevScramble={previousDisplayedScramble} onNextScramble={nextDisplayedScramble} />
  </Suspense> : null;

  return (
    <TimerMenuHighlights.Provider value={baseView === 'timer' || baseView === 'history' || baseView === 'settings'}>
    <NativeTimerMenuContext.Provider value={timerMenu}>
    <TimerHapticContext.Provider value={triggerHaptic}>
    <TimerConfirmContext.Provider value={confirmController.confirm}>
    {pool.links}
    <main
      ref={shellRef}
      className={`app-shell app-shell--${dockHistory || view === 'settings' ? 'timer' : view}${shellViewport.classNameSuffix}${fullscreen ? ' app-shell--timer-fullscreen' : ''}${timer.machine.phase === 'running' ? ' is-solving' : ''}`}
      data-timer-hide-ui={hideRunningChrome ? '' : undefined}
      data-wide={wideLayout ? 'true' : undefined}
      data-side-navigation={sideNavigation ? '' : undefined}
      data-labeled-capsule={labeledCapsule ? '' : undefined}
      data-floating-navigation={floatingNavigation ? '' : undefined}
      data-navigation-covered={!navigationInLayout || videoReviewCoversNavigation ? '' : undefined}
      data-navigation-layout={navigationInLayout ? '' : undefined}
      data-surface-top-bar={webTop !== undefined ? '' : undefined}
      data-layout-editing={layoutEditing ? '' : undefined}
      style={{ ...shellViewport.style,
        ...(contentRect ? { position: 'fixed', left: contentRect.x, top: shellTop, width: contentRect.width, paddingTop: 0 } : {}),
        ...(hostViewport?.flatFoldPortrait && solverAtTop ? {
          '--timer-flat-fold-center': `${hostViewport.bounds.y + hostViewport.bounds.height / 2 - shellTop}px`,
        } : {}),
        ...(webTop !== undefined && embeddedTopBar && contentRect ? {
          '--surface-bar-left': `${embeddedTopBar.left}px`,
          '--surface-bar-right': `${embeddedTopBar.right}px`,
          '--surface-bar-offset': `${webTop}px`,
          '--surface-bar-depth': `${contentRect.y - webTop}px`,
        } : {}),
        ...(trackSearchViewport ? {
          position: 'absolute',
          top: shellTop + searchViewportTop,
          left: contentRect?.x ?? 0,
          width: contentRect?.width ?? '100%',
        } : {}),
        '--solo-scramble-gap': `${store?.settings.soloLayout.scrambleGap ?? 16}px`,
        '--solo-source-gap': `${store?.settings.soloLayout.sourceGap ?? 16}px`,
        '--solo-timer-gap': `${store?.settings.soloLayout.timerGap ?? 20}px`,
        '--solo-cube-gap': `${store?.settings.soloLayout.cubeGap ?? 8}px`,
        '--solo-source-scale': store?.settings.soloLayout.sourceScale ?? 1,
        '--solo-cube-scale': store?.settings.soloLayout.cubeScale ?? 1,
      } as CSSProperties}
    >
      {signOutDialog}
      {confirmController.dialog}
      {appearance && <AppearanceBackground homeScene={appearance.homeScene}
        choice={resolveAppearanceScheme(appearance, systemDark) === 'dark' ? appearance.darkBackground : appearance.lightBackground}
        scheme={resolveAppearanceScheme(appearance, systemDark)} backgroundAsset={installedBackgroundAsset} />}
      <SiteCorners exclude=".maplibregl-map, [data-floating-navigation] > .primary-nav, .tools-search-toggle" containers=".cg-card, .rc-card, .recon-card, .sortable-card, .timer-workspace-panel" />
      {view === 'timer' && timerMode === 1 && timer.machine.phase === 'running' && !externalActive && smartCubeAttemptDeviceRef.current && (
        <button type="button" className="smart-cube-abort" data-no-timer aria-label={copy.stopSmartCube}
          onClick={abortCubeAttempt}>
          <X size={24} aria-hidden="true" />
        </button>
      )}
      <TimerPrintController
        currentResult={formatCurrentTimerText}
        currentScramble={formatScrambleForEvent(activeEvent, scramble)}
        currentScrambleSource={() => timerPrintScrambleSource(
          scrambleSource,
          language,
          currentReal && scrambleSource === 'wca'
            ? `${displayMobileWcaCompetitionName(
              currentReal.competitionId,
              currentReal.competitionName,
              language,
            )} ${timerWcaScrambleSourceLine(
              currentReal.roundTypeId,
              currentReal.groupId,
              currentReal.scrambleNumber,
              currentReal.isExtra,
            )}`
            : undefined,
        )}
        event={activeEvent}
        language={language}
        onError={() => announce(copy.actionFailed)}
        ref={printControllerRef}
        sessionName={activePrintSessionName}
        solves={solves}
        transport={host.print}
      />




      {videoReviewOpen && <Suspense fallback={null}><InstalledTimerVideoReview initialSource={reviewSource} retryInitialLoad={windowsWebView} shareTransport={communityAvailable ? { token: () => activeAuthSession?.token,
        apiUrl: mobileApiUrl, fetcher: fetch, copy: text => host.writeClipboardText(text), origin: SITE_ORIGIN } : undefined} onDialogVisibilityChange={setLocalReviewDialogVisible}
        cubeComparison={reviewCube && { capture: reviewCube, solveOpening: solveMobileSmartCubeAnchor, render: solve =>
          <Suspense fallback={null}><ReconstructReport key={solve.id} solve={solve} isZh={language === 'zh'} host={reconstructionHost} hideDate hideActions /></Suspense> }}
        onSave={activeAuthSession && store ? async (review, id, start) => {
          if (authSessionRef.current?.user.uid !== activeAuthSession.user.uid) return;
          const notation = review.notation;
          const scramble = review.rawScramble;
          if (!notation?.analysis.solved || !review.rawMoves?.length || scramble === undefined) return;
          const { solveStartMs = 0, timeMs } = notation.observation;
          const moves = review.rawMoves.map(({ m, ts }) => ({ m, ts: Math.max(0, ts - solveStartMs) }));
          const track = new GyroRecorder();
          const replay = review.cubeReplay;
          if (replay) {
            const sample = capturedCubeSampler(replay);
            const view = replay.views[notation.analysis.cameraOpeningRotation ?? ''] ?? reviewIdentity;
            const first = Math.round(start * 1000) + solveStartMs;
            const last = first + timeMs;
            const ticks = [first, ...replay.rows.filter(row => row.frame > first && row.frame < last).map(row => row.frame), last];
            for (const tick of ticks) {
              const pose = sample(tick);
              if (!pose) continue;
              const [x, y, z, w] = videoRenderRotation(composeReviewRotation(view, pose.rotation));
              track.push({ w, x, y, z }, tick - first);
            }
          }
          const gyro = encodeGyroTrack(track.take(), 'scramble');
          await commitSessionMutation(() => repository.saveVideoSolve(store.database.activeSessionId, {
            id, ts: Date.now(), event: activeEvent === '333oh' ? '333oh' : '333', penalty: 'ok',
            timeMs, scramble, moves,
            videoReconstruction: 'solved', videoNotation: {method: notation.analysis.method, grip: notation.analysis.result.openingRotation,
              result: notation.analysis.result}, ...(gyro && { gyro }),
          }));
        } : undefined}
        language={language} appearance={appearance} processing={host.videoReviewProcessing} scramble={activeEvent === '333' || activeEvent === '333oh' ? scramble : ''} origin={host.videoReviewOrigin ?? SITE_ORIGIN}
        onClose={() => setOpenOverlay(null)} onDismissChange={registerToolDismiss} /></Suspense>}
      <TimerWorkspace className="view-container" soloLayout={store?.settings.soloLayout} active={timerMode === 1 && timerVisible}
        portraitSolver={Boolean(hostViewport?.flatFoldPortrait && portraitSolverOpen && hasStageSolver && timerVisible && timerMode === 1)}
        data-solver-top-bar={solverBar ? '' : undefined}
        data-fold-solver={foldPaneVisible && foldSolverOpen ? '' : undefined}
        data-live-reconstruction={liveSolutionPanel ? '' : undefined}
        panelOpen={foldPaneVisible ? showFoldResults : dockHistory && !liveSolutionPanel} recap={visibleRecap}>
        {view === 'appearance' && appearance && <Suspense fallback={null}><AppAppearanceSettings value={appearance}
          effectiveTheme={resolveAppearanceScheme(appearance, systemDark)} backgroundAsset={installedBackgroundAsset}
          onChange={updateAppAppearance} onClose={closeAppAppearance} onOpenWater={() => openToolsRoute('/water')}
          footer={(
            <div className="settings-meta">
              <a className="site-link" href={siteRouteUrl(language, '/terms')} onClick={event => {
                event.preventDefault();
                openToolsRoute('/terms');
              }}>
                {{ zh: '用户协议', en: 'User agreement' }[language]}
              </a>
              <a className="site-link" href={privacyUrl(language)} onClick={event => {
                event.preventDefault();
                openToolsRoute('/privacy');
              }}>
                {copy.privacy}
              </a>
              <a className="site-link" href="mailto:yrmfxc@gmail.com" onClick={openExternal}>{copy.support}</a>
              {host.icpFilingNumber && (
                <a className="site-link" href="https://beian.miit.gov.cn/" onClick={openExternal} rel="noreferrer" target="_blank">
                  {copy.icpFiling} {host.icpFilingNumber}<span aria-hidden="true">↗</span>
                </a>
              )}
              <span>{copy.version} {host.version}</span>
            </div>
          )} /></Suspense>}
        {!store && (view === 'timer' || view === 'settings' || view === 'history') && (
          <section className="recovery-screen" data-no-timer aria-busy={!loadError}>
            {!loadError ? loading : <>
              <h1>{invalidTimerData ? copy.corruptTitle : copy.timerUnavailable}</h1>
              <p role="status">{invalidTimerData ? copy.corruptDetail : copy.timerReadFailed}</p>
              <div className="timer-recovery-actions">
                <button className="primary-action" type="button" disabled={timerContextMutationBusy} onClick={retryTimerLoad}>{copy.retry}</button>
                {invalidTimerData && <label className="secondary-action">
                  {copy.importData}
                  <input accept="application/json,.json" className="sr-only" onChange={importData} type="file" />
                </label>}
              </div>
            </>}
          </section>
        )}
        {store && practice && <Suspense fallback={view === 'timer' ? <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}>{loading}</div> : null}>
          <InstalledPractice key={practice.route + '/' + (auth.session?.user.uid ?? 'guest')}
            turn={practiceTurn} gyro={{ quatRef: smartCubeQuatRef, sensorBasis: sensorBasisForBrand(smartCube.model),
              mirror: mirrorForBrand(smartCube.model), calibrateToken: smartCubeCalibration }}
            onDifficulty={startQuickCross} destination={practice} language={language} active={view === 'timer'} settings={store!.settings}
            owner={String(auth.session?.user.uid ?? 'guest')} token={auth.session?.token}
            facelets={smartCube.phase === 'connected' ? smartCube.facelets : null} orientation={store!.settings.preScrT}
            entries={practiceEntries} entry={selectedTimerPracticeContent(practiceEntries, practiceEvent, null, practice.target, practice.params.get('train.sets'), practice.params)}
            nativeMenu={timerMenu} back={practiceBack} running={practiceRunning}
            device={smartCubeDeviceCenter}
            externalTimer={{
              bluetooth: external.timer.status.connected,
              stackmat: external.stackmat.status.listening,
              handlersRef: practiceExternalInputRef,
            }}
            updateSettings={updateSettings} blocked={timerOverlayBlocking}
            exportBlob={host.exportBlob} sheetPage={siteUrl(language)}
            project={control => <TimerPuzzlePicker {...control} nativeEventMenu={timerMenu} showArrow={false}
              combineScrambleTypes dataNoTimer customOrderLanguage={language} groups={eventPickerGroups}
              puzzleLabel={copy.puzzle} scrambleTypeLabel={copy.scrambleType} selectedEvent={practiceEvent}
              onSelect={id => {
                if (practiceRunning.current) return;
                setPractice(null);
                if (id === '222') updateScramble222Type('full');
                selectTimerEvent(id);
              }} />}
            startTimer={(target, source) => {
              if (!sourceControlsEnabled || practiceRunning.current) return;
              const start = () => {
                invalidateCurrentScramble();
                setPractice(null);
                setScrambleSource(source);
                if (target.type222) updateScramble222Type(target.type222);
                selectTimerEvent(target.event);
              };
              if (source === 'manual') focusManualScrambleEditor(manualScrambleInput, start, host.focusManualScrambleInput);
              else start();
            }}
            exit={() => setPractice(null)} tools={openToolsRoute}
            choose={(entry, method) => choosePracticeContent(entry.id, method)} />
        </Suspense>}
        {timerVisible && timerMode === 1 && (
          <TimerSoloPage keepPreviewInline={!!training}
            fullscreenExit={{ label: { zh: '退出全屏', en: 'Exit fullscreen' }[language], onExit: toggleTimerFullscreen }}
            tools={{
          tool: openOverlay === TIMER_OVERLAY_IDS.bulkTool ? 'bulk' : openOverlay === TIMER_OVERLAY_IDS.bldTool ? 'bld-helper' : openOverlay === TIMER_OVERLAY_IDS.solverTool ? 'solver' : null,
          event: activeEvent,
          scramble: scramble,
          language: language,
          randomOptions: { cnMode: store!.settings.cnMode, scramble222Mode },
          transport: { copy: text => host.writeClipboardText(text), download: (text, filename) => shareOrDownloadBackup(host, text, { filename, mime: 'text/plain' }) },
          onClose: () => setOpenOverlay(null),
          onDismissChange: registerToolDismiss
        }} title={copy.timer}
        topbar={{
          availableTopBar: solverAtTop ? undefined : nativeTopBar,
          controls: (
                <>
                  {communityAvailable && <TimerLiveShareStatus controller={liveShare} language={language} />}
                  {!training && <button type="button" className="timer-solo-control" data-no-timer aria-haspopup="dialog"
                    aria-label={{ zh: '视频复盘', en: 'Video review' }[language]}
                    disabled={!sourceControlsEnabled}
                    onClick={async event => {
                      if (commandMenu) {
                        const source = await commandMenu(event.currentTarget, { groups: [{ label: '', items: [
                          { id: 'record', label: { zh: '录制', en: 'Record' }[language] },
                          { id: 'file', label: { zh: '选视频', en: 'Choose video' }[language] },
                        ] }] });
                        if (source !== 'record' && source !== 'file') return;
                        setReviewSource(source);
                      }
                      if (connectedSmartCubeRef.current && (timer.machine.phase === 'ready' || timer.machine.phase === 'inspecting')) timer.cancelArm();
                      setOpenOverlay(TIMER_OVERLAY_IDS.videoReview);
                    }}>
                    <Video size={18} aria-hidden="true" />
                  </button>}
                  {smartCubeDeviceCenter}
                  <TimerSoloControls
                    project={<TimerPuzzlePicker
                        nativeEventMenu={timerMenu}
                        showArrow={false}
                        combineScrambleTypes
                        dataNoTimer
                        disabled={timer.machine.phase === 'running' || (timerContextMutationBusy && pendingMenuEvent === null)}
                        customOrderLanguage={language}
                        groups={eventPickerGroups}
                        onOpenChange={handleTimerOverlayOpenChange}
                        onSelect={id => {
                          if (id === '222') updateScramble222Type('full');
                          selectTimerEvent(id);
                        }}
                        open={openOverlay === TIMER_OVERLAY_IDS.puzzlePicker}
                        puzzleLabel={copy.puzzle}
                        scrambleTypeLabel={copy.scrambleType}
                        selectedEvent={menuEvent}
                      />}
                    content={<TimerPracticeContentPicker nativeMenu={timerMenu} entries={practiceContents} selectedId={practiceContent?.id}
                        label={practiceContent?.title[language] ?? (language === 'zh' ? '请选择' : 'Choose content')}
                        disabled={!sourceControlsEnabled} language={language} onSelect={choosePracticeContent}
                        open={openOverlay === TIMER_OVERLAY_IDS.practiceContent} onOpenChange={handleTimerOverlayOpenChange} />}
                    method={practiceContent && combinedPractice && <TimerPracticeMethodPicker nativeMenu={timerMenu}
                        value="train" content={practiceContent} source={scrambleSource}
                        recall={!!practiceContent.runPath} recognize={!!practiceContent.recognizePath}
                        realAvailable={timerSupportsRealWcaScrambles(activeEvent)}
                        disabled={!sourceControlsEnabled} language={language}
                        open={openOverlay === TIMER_OVERLAY_IDS.practiceMethod}
                        onOpenChange={open => handleTimerOverlayOpenChange(open, { id: TIMER_OVERLAY_IDS.practiceMethod, reason: 'trigger' })}
                        onChange={(method, source) => {
                          if (source === 'rounds') return openToolsRoute('/timer?content=lsll&source=cases&view=select&round=1' + (method === 'memo' ? '&method=recall' : ''));
                          if (source === 'cases' || method !== 'train') return openPractice(practiceContent, method, method === 'train');
                          if (source === 'random' && practiceContent.set === 'lsll') return openToolsRoute('/timer?content=lsll&source=random');
                          if (source) changeSoloSource(source);
                        }} />}
                    source={(!combinedPractice || scrambleSource === 'wca') && <TimerScrambleSourceSelect nativeMenu={timerMenu}
                        showArrow={false}
                        language={language}
                        className="shell-scramble-source-select"
                        disabled={!sourceControlsEnabled}
                        labels={{
                          ariaLabel: copy.scrambleSource,
                          real: copy.real,
                          realOption: copy.realOption,
                          random: copy.random,
                          randomOption: copy.randomOption,
                          manual: copy.manual,
                          manualOption: copy.manualOption,
                        }}
                        onChange={changeSoloSource}
                        onOpenChange={handleTimerOverlayOpenChange}
                        open={openOverlay === TIMER_OVERLAY_IDS.scrambleSource}
                        popupClassName="shell-scramble-source-popup"
                        realAvailable={timerSupportsRealWcaScrambles(activeEvent)}
                        nativeDetails={!!host.nativeCompetitionPicker}
                        realMenuContent={<div ref={setWcaSourceSlot} hidden={!!host.nativeCompetitionPicker} />}
                        realValue="wca"
                        triggerClassName="shell-players-select"
                        value={scrambleSource}
                      />}
                    afterSource={<span
                        className="shell-topbar-diff"
                        data-no-timer
                        ref={setWcaDifficultyToggleSlot}
                      />}
                    settings={{
                      label: copy.settings,
                      disabled: timer.machine.phase === 'running' || timerContextMutationBusy,
                      onOpen: async anchor => {
                        if (!commandMenu) { setSettingsCategory('timer'); setView('settings'); return; }
                        const actions = moreItems.filter(item => item.visible && item.onSelect);
                        const items = TIMER_SETTING_CATEGORY_CONTRACTS.map(({ id, label }) => {
                          const commands = actions.filter(action => TIMER_SETTING_ACTION_CATEGORY[action.id] === id);
                          return { id, label: label[language], children: commands.length ? [
                            { id, label: label[language] + '…' },
                            ...commands.map(action => ({ id: action.id, label: action.label, disabled: action.disabled, checked: action.active })),
                          ] : undefined };
                        });
                        const id = await commandMenu(anchor, { groups: [{ label: '', items }] });
                        const category = items.find(item => item.id === id);
                        if (category) { setSettingsCategory(category.id); setView('settings'); }
                        else actions.find(item => item.id === id && !item.disabled)?.onSelect?.();
                      },
                    }}
                  />
                </>
              )}}
        stage={{
          className: "mobile-timer-stage timer-view",
          quickPractice: <TimerQuickPractice language={language} disabled={!sourceControlsEnabled}
            settings={store!.settings} source={activeEvent === '333' ? scrambleSource : undefined} onDifficulty={startQuickCross}
            open={openOverlay === TIMER_OVERLAY_IDS.quickPractice} onOpenChange={handleTimerOverlayOpenChange}
            onSelect={openToolsRoute} />,
          rankings: store!.settings.rankScopes.length > 0 && rankVisible && solves.length > 0
            ? <TimerRankBadge eventId={activeEvent} centis={rankCentis} type="single" country={rankCountry} isZh={language === 'zh'} scopes={store!.settings.rankScopes} wcaId={rankWcaId} host={timerRankHost} />
            : undefined,
          fullscreen: fullscreen,
          source: <>
                {scrambleSource === 'wca' && timerSupportsRealWcaScrambles(activeEvent) && (
                  <fieldset
                    className="mobile-scramble-source-config mobile-wca-source-config"
                    disabled={!sourceControlsEnabled}
                  >
                    {wcaSourceSlot && createPortal(<TimerWcaSourceConfig
                      popupContainer={wcaSourceSlot}
                      nativePicker={host.nativeCompetitionPicker}
                      dismissPicker={() => setOpenOverlay(current => current === TIMER_OVERLAY_IDS.scrambleSource ? null : current)}
                      competitionFilters={wcaCompetitionFilters}
                      adapter={wcaSourceAdapter}
                      competitionDisplayName={(competitionId, canonicalName) => (
                        displayMobileWcaCompetitionName(competitionId, canonicalName, language)
                      )}
                      disabled={!sourceControlsEnabled}
                      labels={wcaSourceLabels}
                      maxDate={toLocalIsoDate()}
                      minDate={TIMER_WCA_MIN_DATE}
                      onChange={updateWcaSourceSettings}
                      renderCountry={(country) => <Flag iso2={country} />}
                      renderDateRange={(props) => (
                        <DateRangeInput
                          ariaLabel={props.ariaLabel}
                          className="mobile-wca-date-range"
                          disabled={props.disabled}
                          from={props.from}
                          labels={dateRangeLabels}
                          max={props.max}
                          min={props.min}
                          onChange={props.onChange}
                          size="compact"
                          to={props.to}
                        />
                      )}
                      roundLabel={timerWcaRoundShortLabel}
                      settings={wcaSourceSettings}
                      trailingControls={(
                        <span className="mobile-wca-shared-controls" ref={setWcaTopControlsSlot} />
                      )}
                      wcaEventId={timerWcaScrambleEventId(activeEvent)}
                    />, wcaSourceSlot)}
                    <TimerWcaDifficultyConfig nativeDifficulty={host.nativeDifficulty}
                      onOpenChange={setDifficultyOpen}
                      adapter={mobileTimerWcaDifficultyAdapter}
                      disabled={!sourceControlsEnabled}
                      language={language}
                      labels={wcaDifficultyLabels}
                      onChange={updateWcaSourceSettings}
                      onCoverageChange={setWcaDifficultyCoverage}
                      settings={wcaSourceSettings}
                      mergeSlot={wcaMergeSlot}
                      topControlsSlot={wcaTopControlsSlot}
                      toggleSlot={wcaDifficultyToggleSlot}
                      wcaEventId={timerWcaScrambleEventId(activeEvent)}
                    />
                  </fieldset>
                )}
                {scrambleSource === 'random' && canTrainerDifficulty(activeEvent) && (
                  <fieldset
                    className="mobile-scramble-source-config mobile-random-difficulty-config"
                    disabled={!sourceControlsEnabled}
                  >
                    <TimerRandomDifficultyConfig nativeDifficulty={host.nativeDifficulty}
                      onOpenChange={setDifficultyOpen}
                      disabled={!sourceControlsEnabled}
                      language={language}
                      onChange={updateRandomDifficultySettings}
                      settings={randomDifficultySettings}
                      toggleSlot={wcaDifficultyToggleSlot}
                    />
                  </fieldset>
                )}
                {activeEvent === '222' && scrambleSource !== 'manual' && scramble222Type !== 'full' && (
                  <fieldset
                    className="mobile-scramble-source-config mobile-scramble-222-config"
                    disabled={!sourceControlsEnabled}
                  >
                    <TimerScramble222Config
                      active222
                      disabled={!sourceControlsEnabled}
                      labels={scramble222Labels}
                      mode={scramble222Mode}
                      onModeChange={updateScramble222Mode}
                      onTypeChange={updateScramble222Type}
                      showLabel={false}
                      showModeWithSpecialType={scrambleSource === 'wca'}
                      showSpecialTypes
                      type={scramble222Type}
                      typeOptions={scrambleSource === 'random'
                        ? SCRAMBLE_222_TYPES
                        : WCA_SCRAMBLE_222_TYPES}
                    />
                  </fieldset>
                )}
                {scrambleSource !== 'manual'
                  && stepPuzzleOf(activeEvent)
                  && (activeEvent !== '222' || scramble222Type === 'full') && (
                  <fieldset
                    className="mobile-scramble-source-config mobile-scramble-222-config"
                    disabled={!sourceControlsEnabled}
                  >
                    <TimerByStepsConfig
                      disabled={!sourceControlsEnabled}
                      event={activeEvent}
                      extraTopRow={activeEvent === 'ivy' ? (
                        <CompactSelect<NonNullable<TimerSessionScramble['ivyMode']>>
                          ariaLabel={{ zh: '枫叶打乱类型', en: 'Ivy scramble type' }[language]}
                          className="timer-222-mode-select"
                          dataNoTimer
                          disabled={!sourceControlsEnabled}
                          items={[{ value: 'rldb', label: 'R L D B' }, { value: 'rlub', label: 'R L U B' }]}
                          label={ivyMode === 'rlub' ? 'R L U B' : 'R L D B'}
                          mobileSheet
                          onChange={updateIvyMode}
                          showArrow
                          value={ivyMode}
                        />
                      ) : activeEvent === '222' ? (
                        <TimerScramble222Config
                          active222
                          disabled={!sourceControlsEnabled}
                          labels={scramble222Labels}
                          mode={scramble222Mode}
                          onModeChange={updateScramble222Mode}
                          onTypeChange={updateScramble222Type}
                          showLabel={false}
                          showModeWithSpecialType={scrambleSource === 'wca'}
                          showSpecialTypes
                          type={scramble222Type}
                          typeOptions={scrambleSource === 'random'
                            ? SCRAMBLE_222_TYPES
                            : WCA_SCRAMBLE_222_TYPES}
                        />
                      ) : undefined}
                      labels={byStepsLabels}
                      onChange={updateByStepsSettings}
                      settings={byStepsSettings}
                      source={scrambleSource === 'wca' && timerSupportsRealWcaScrambles(activeEvent)
                        ? 'wca'
                        : 'random'}
                    />
                  </fieldset>
                )}
                {scrambleSource === 'manual' && (
                  <fieldset
                    className="mobile-scramble-source-config"
                    disabled={!sourceControlsEnabled}
                  >
                    <ManualScrambleQueueEditor
                      inputRef={manualScrambleInput}
                      ariaLabel={copy.manualScrambles}
                      placeholder={TIMER_MANUAL_SCRAMBLE_EMPTY_COPY[language]}
                      onChange={updateManualScrambles}
                      value={manualScrambles}
                    />
                  </fieldset>
                )}
                  </>,
          statistics: <TimerStatRail
                  disabled={timer.machine.phase === 'running' || timerContextMutationBusy}
                  language={language}
                  summary={stats}
                  trainingSummaries={trainingStatistics}
                  ariaExpanded={showHistoryPanel}
                  panelActions={{
                    statsOpen: showHistoryPanel && historyTab === 'stats',
                    openStats: () => {
                      historyWorkspaceRef.current?.dismiss();
                      setHistoryTab('stats');
                      if (foldPaneVisible) selectFoldSolver(false, 'history');
                      else setView('history');
                    },
                    openTimes: () => {
                      setHistoryTab('history');
                      if (foldPaneVisible) selectFoldSolver(false, 'history');
                      else setView('history');
                    },
                    close: closeResultsPanel,
                  }}
                />}}
        solver={solverHintPanel}
        narrowRecap={!wideLayout ? liveSolutionPanel : undefined}
        timing={{
className: isTimerCustomCube(activeEvent) ? `timing-surface--high-order ${targetFeedbackClass ?? ''}` : targetFeedbackClass,
ariaLabel: copy.timer,
colorClass: `${timerColorClass} tf-${store!.settings.timerFont}`,
fontScale: store!.settings.timerFontScale,
cornerAspect: smartCube.phase === 'connected' || smartCubeAttemptDeviceRef.current ? undefined : timerCubePreviewAspect(activeEvent, scramble),
cornerSlot: training && pool.connected.length > 0 ? (
                  <div className="training-cube-previews" data-no-timer>
                    {pool.connected.map(({ id, cube }, index) => <figure className="training-cube-preview" key={id}>
                      <div className="timer-live-cube">
                        <TrainingPreview id={id} anchors={anchors.current} deviceName={cube.deviceName}
                          facelets={cube.facelets} language={language} displayOrientation={trainingOrientation} trainingMask={trainingMask}
                          mode={store!.settings.liveCubeView} finish={store!.settings.liveCubeFinish} turnSound={store!.settings.liveCubeTurnSound}
                          useGyro={store!.settings.gyroEnabled} quatRef={poseFor(id)}
                          calibrateToken={calibrations[id] ?? 0}
                          sensorBasis={sensorBasisForBrand(cube.model)} mirror={mirrorForBrand(cube.model)} />
                      </div>
                      <figcaption className="training-cube-caption">
                        <span className="training-cube-identity"><span className="bt-cube-number">{index + 1}</span>
                          <span className="training-cube-name">{cube.deviceName}</span></span>
                        <span className="training-cube-status" data-status={cubeRows[index].status}>{cubeRows[index].statusLabel}</span>
                      </figcaption>
                    </figure>)}
                  </div>
                ) : smartCube.phase === 'connected' || smartCubeAttemptDeviceRef.current ? (
                  <div className="timer-live-cube">
                    <LiveCubeState deviceName={smartCube.deviceName}
                      algAnchored={smartCubeAnchor.algAnchored}
                      displayOrientation={trainingOrientation}
                      trainingMask={trainingMask}
                      calibrateToken={smartCubeCalibration}
                      calibrationReference={calibrationReferenceRef.current}
                      facelets={smartCube.facelets || (smartCubeAttemptDeviceRef.current ? smartCubeLastFaceletsRef.current : null)}
                      language={language}
                      mode={store!.settings.liveCubeView} finish={store!.settings.liveCubeFinish} turnSound={store!.settings.liveCubeTurnSound}
                      moves={[...smartCubeAnchor.moves]}
                      liveSource={smartCubeAnchorController}
                      onViewChange={setSmartCubeRenderedView}
                      useGyro={store!.settings.gyroEnabled}
                      sensorBasis={sensorBasisForBrand(smartCube.model ?? smartCubeAttemptDeviceRef.current?.model)}
                      mirror={mirrorForBrand(smartCube.model ?? smartCubeAttemptDeviceRef.current?.model)}
                      quatRef={store!.settings.gyroEnabled ? smartCubeQuatRef : undefined}
                    />
                  </div>
                ) : store!.settings.showCubePreview && !store!.settings.soloLayout.hideCubePreview && scrambleReady && scramble.length > 0 ? (
                  <TimerCubePreview
                    ariaLabel={copy.cubeState}
                    event={activeEvent}
                    fill
                    scramble={applyOrientationPrefix(scramble, preScrambleFor(activeEvent, store!.settings.preScr, store!.settings.preScrT))}
                    visualization={store!.settings.prefer3D ? '3D' : '2D'}
                  />
                ) : undefined,
digits: manualEntryEnabled ? <TimerManualInput
                  key={JSON.stringify([store!.database.activeSessionId, activeEvent])}
                  entryId={currentScrambleEntry?.id}
                  active={timerVisible && view !== 'settings' && !timerOverlayBlocking && !manualEntryOpen && !layoutEditing}
                  event={activeEvent}
                  currentScramble={scramble}
                  labels={manualEntryLabels}
                  disabled={layoutEditing || !scrambleReady}
                  onOpen={openManualEntry}
                  onSubmit={addManualSolve}
                /> : <LiveTimerDigits
                  hideTime={hideRunningTime}
                  lastPenalty={lastPenalty}
                  machine={timer.machine}
                  precision={resultPrecision}
                  runningPrecision={runningPrecision}
                  timingEnabled={timingEnabled}
                  settings={displaySettings}
                  language={language}
                  padHost={{
                    down: () => timer.pressDown(),
                    up: () => timer.pressUp(),
                    cancel: () => timer.cancelPress(),
                    running: () => timerPhaseRef.current === 'running',
                    indicator: timer.machine.phase === 'ready' ? 'ready' : timer.machine.phase === 'holding' ? 'holding' : 'idle',
                    enabled: view !== 'settings' && timerVisible && timerMode === 1 && timingEnabled && attemptCanStart
                      && !manualEntryOpen && !timerOverlayBlocking && !timerContextMutationBusy && !layoutEditing
                      && !externalActive && !training
                      && (smartCube.phase !== 'connected' || !timerSmartCubeStartsAttemptOnTurn(activeEvent) || trainingTimingMode() === 'manual')
                      && !smartCubeAttemptDeviceRef.current,
                  }}
                />,
                interactive: !padMode && scrambleReady && !manualEntryEnabled,
onContextMenu: (event) => event.preventDefault(),
phase: timer.machine.phase,
// The manual editor shows the queue, while the strip carries live cube guidance.
scrambleSlot: (training || scrambleSource !== 'manual' || fullscreen || smartCubeGuidance.hint || smartCubeScrambleMatch !== null) && (
                  <>
                  {training && <div className="training-scramble-status" data-no-timer>
                    {!training.slots.length && <span>{({ zh: '打乱', en: 'Scramble' })[language]}: {training.scrambleId
                      ? cubeLabel(training.scrambleId) : ({ zh: '全部已就绪', en: 'All prepared' })[language]}</span>}
                    {!training.slots.length && training.queue.map(id => <span key={id}>
                      {({ zh: '待练', en: 'Queued' })[language]}: {cubeLabel(id)}
                    </span>)}
                    <span>{({ zh: '计时', en: 'Timing' })[language]}: {training.activeId ? cubeLabel(training.activeId)
                      : ({ zh: '等待打乱完成', en: 'Waiting for scramble' })[language]}</span>
                  </div>}
                  {training && training.slots.length > 1 ? <div className="training-scramblers" data-no-timer>
                    {training.slots.map((id, index) => {
                      const slot = training.cubes.find(item => item.id === id);
                      if (!slot || !id) return null;
                      const position = training.queue.indexOf(id);
                      const name = index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
                      return <section key={id}>
                        <div className="training-scramble-status">
                          <strong>{({ zh: `陪练 ${name}`, en: `Scrambler ${name}` })[language]}</strong>
                          <span>{cubeLabel(id)}</span>
                          {position >= 0 && <strong className="training-cube-status" data-status="queued">
                            {(position === 0 ? { zh: '下一颗', en: 'Up next' } : { zh: '已就绪', en: 'Ready' })[language]}
                          </strong>}
                        </div>
                        <TimerScrambleStrip clipboard={scrambleClipboard} compact={store!.settings.compactScramble} font={store!.settings.scrambleFont}
                          fontScale={store!.settings.scrambleFontScale} copiedLabel={copy.copied}
                          correctionActive={slot.guidance.correctionActive} hint={slot.guidance.hint} match={slot.guidance.match}
                          scramble={slot.context?.scramble ?? ''} fallback={trainingCubeStatusLabel('idle')[language]} fallbackKind="empty"
                          verificationLabels={{ copiedCorrection: copy.scrambleCorrectionCopied, correction: copy.scrambleCorrection,
                            correctionTitle: copy.scrambleCorrectionTitle, mismatch: copy.scrambleMismatch, ready: copy.scrambleReady }} />
                      </section>;
                    })}
                  </div> : (!training || training.scrambleId) && <TimerScrambleStrip clipboard={scrambleClipboard} compact={store!.settings.compactScramble}
                    font={store!.settings.scrambleFont}
                    fontScale={store!.settings.scrambleFontScale}
                    copiedLabel={copy.copied}
                    correctionActive={smartCubeGuidance.correctionActive}
                    fallback={scrambleText}
                    fallbackKind="empty"
                    match={smartCubeScrambleMatch}
                    hint={smartCubeGuidance.hint}
                    nonOptimal={currentReal?.nonOptimal ? {
                      label: TIMER_WCA_SCRAMBLE_SOURCE_COPY.nonOptimalLabel[language],
                      title: TIMER_WCA_SCRAMBLE_SOURCE_COPY.nonOptimalTitle[language],
                    } : undefined}
                    title={TIMER_SCRAMBLE_CLICK_TITLE_COPY[scrambleClickEffect][language]}
                    timingEnabled={scrambleClickEffect === 'start'}
                    mouseTiming={scrambleClickEffect === 'start'}
                    onActivate={scrambleClickEffect === 'next' ? nextDisplayedScramble
                      : scrambleClickEffect === 'copy' ? () => {
                        if (!canSwitchScramble()) return;
                        void host.writeClipboardText(scrambleText).then(() => announce(copy.copied))
                          .catch(() => announce(copy.actionFailed));
                      } : undefined}
                    scramble={scrambleReady && scramble.length > 0 ? scrambleText : ''}
                    status={scrambleStatus
                      ? scrambleStatus.retryable && currentScrambleEntry
                        ? {
                            kind: scrambleStatus.kind,
                            message: scrambleStatus.message[language],
                            onRetry: () => {
                              if (canSwitchScramble()) fillScrambleHistoryEntry(currentScrambleEntry);
                            },
                            retryLabel: TIMER_SCRAMBLE_CLICK_TITLE_COPY.retry[language],
                          }
                        : {
                            kind: scrambleStatus.kind,
                            message: scrambleStatus.message[language],
                          }
                      : undefined}
                    verificationLabels={{
                      copiedCorrection: copy.scrambleCorrectionCopied,
                      correction: copy.scrambleCorrection,
                      correctionTitle: copy.scrambleCorrectionTitle,
                      mismatch: copy.scrambleMismatch,
                      ready: copy.scrambleReady,
                    }}
                  >
                    {currentScrambleEntry?.trainerMeta && (
                      <TimerRandomDifficultyCaseBar
                        disabled={!sourceControlsEnabled}
                        depth={currentScrambleEntry.trainerMeta.depth}
                        language={language}
                        occurrenceKey={currentScrambleEntry.id}
                        solve={(signal) => solveMobileRandomDifficultyCase(
                          currentScrambleEntry.trainerMeta!.spec,
                          {
                            cp: [...currentScrambleEntry.trainerMeta!.state.cp],
                            co: [...currentScrambleEntry.trainerMeta!.state.co],
                            ep: [...currentScrambleEntry.trainerMeta!.state.ep],
                            eo: [...currentScrambleEntry.trainerMeta!.state.eo],
                          },
                          language === 'zh',
                          signal,
                        )}
                        spec={currentScrambleEntry.trainerMeta.spec}
                      />
                    )}
                    {currentReal && scrambleSource === 'wca' && !store!.settings.soloLayout.hideCompetitionInfo && (
                      <InstalledWcaScrambleSource
                        competitionId={currentReal.competitionId}
                        competitionName={currentReal.competitionName}
                        language={language}
                        eventLabel={timerEventPickerName(activeEvent, language)}
                        eventId={currentReal.eventId}
                        groupId={currentReal.groupId}
                        href={siteRouteUrl(
                          language,
                          `/scramble/gen?comp=${encodeURIComponent(currentReal.competitionId)}`,
                        )}
                        isExtra={currentReal.isExtra}
                        onNavigate={() => openToolsRoute(
                          `/scramble/gen?comp=${encodeURIComponent(currentReal.competitionId)}`,
                        )}
                        roundTypeId={currentReal.roundTypeId}
                        scrambleNumber={currentReal.scrambleNumber}
                        title={TIMER_WCA_SCRAMBLE_SOURCE_COPY.viewCompetition[language]}
                      >
                        <TimerWcaScrambleProgress
                          key={currentWcaMarkIdentity ?? 'wca-source-progress'}
                          allMarksHref={siteRouteUrl(language, '/timer/marks')}
                          labels={wcaProgressLabels}
                          language={language}
                          marked={currentWcaMarked}
                          marks={currentWcaMarks?.marks.map((mark) => ({
                            country: mark.country || undefined,
                            dateLabel: new Date(mark.createdAt * 1_000).toISOString().slice(0, 10),
                            name: mark.name,
                            personHref: isWcaIdFormat(mark.wcaId)
                              ? siteRouteUrl(
                                language,
                                `/wca/persons/${encodeURIComponent(mark.wcaId)}`,
                              )
                              : undefined,
                            timeLabel: activeEvent === '333fm' || mark.timeCs == null ? undefined : formatMs(mark.timeCs * 10),
                            wcaId: mark.wcaId,
                          }))}
                          onNavigateAllMarks={() => openToolsRoute('/timer/marks')}
                          onNavigatePerson={(mark) => {
                            if (isWcaIdFormat(mark.wcaId)) openToolsRoute(
                              `/wca/persons/${encodeURIComponent(mark.wcaId)}`,
                            );
                          }}
                          onOpenChange={handleTimerOverlayOpenChange}
                          open={openOverlay === TIMER_OVERLAY_IDS.wcaScrambleMarks
                            && wcaMarksOverlayIdentityRef.current === currentWcaMarkIdentity}
                          progress={currentRealProgress ?? undefined}
                          viewportBottomInset={primaryNavBottomInset}
                        />
                      </InstalledWcaScrambleSource>
                    )}
                  </TimerScrambleStrip>}
                  </>
                ),
surfaceRef: surfaceRef,
cubeFooter: timer.machine.phase === 'running' && liveSolve && <div ref={setLiveStageTarget} className="timer-live-stage" data-no-timer />,
children: <>
                <TimerTrainingTimingStatus mode={trainingTimingMode()} phase={timer.machine.phase}
                  matched={smartCubeGuidance.match === true} language={language} />
                {timer.machine.phase === 'inspecting' && illegalTurns > 0 && (
                  <div className="inspection-illegal-warn" role="alert">
                    {({ zh: `观察期间违规转面 ${illegalTurns} 次，WCA 4d 应判 DNF`,
                      en: `Illegal face turns during inspection: ${illegalTurns} (WCA 4d, DNF)` })[language]}
                  </div>
                )}
                <span aria-live="polite" className="sr-only">{timerInstruction}</span>
                {timer.machine.phase === 'running' && <LiveTimerTargetTime machine={timer.machine} targetMs={targetMs} localize={value => value[language]} />}
                {timer.machine.phase === 'running' && (
                  <TimerAttemptMoveMetrics producer={smartCubeAttemptProducerRef.current} localize={value => value[language]} />
                )}
                {timer.machine.phase === 'running' && (multiStageActive || bldMemoActive) && (
                  <TimerAttemptSplitStatus
                    bldMemoActive={bldMemoActive}
                    localize={(value) => value[language]}
                    multiStageActive={multiStageActive}
                    onMarkMemo={() => attemptSplitRecorder.markMemo(timer.getElapsedMs())}
                    onMarkStage={(stage) => attemptSplitRecorder.markStage(stage, timer.getElapsedMs())}
                    precision={resultPrecision}
                    state={attemptSplitState}
                  />
                )}
              </>
}}
        afterTiming={<>
              <div className="surface-chrome">
                {Boolean(trainingSettings.dailySolveGoal) && <TimerGoalProgress solves={sessionHistory.solves()} goal={trainingSettings.dailySolveGoal} localize={value => value[language]} />}
                <TimerRoundPanel solves={trainingRound.solves} config={trainingSettings.round} targetMs={targetMs} event={activeEvent} precision={resultPrecision} onReset={trainingRound.start} localize={value => value[language]} />
              </div>


              {openOverlay === TIMER_OVERLAY_IDS.drillPicker && (
                <TimerDrillPicker
                  activeCase={effectiveDrillTarget}
                  initialType={activeEvent === 'pll' ? 'pll' : 'oll'}
                  language={language}
                  onClose={() => {
                    openOverlayRef.current = null;
                    setOpenOverlay(null);
                  }}
                  onExit={() => setDrillTarget(null)}
                  onPick={(target) => setDrillTarget(target)}
                />
              )}

              <MobileSmallPuzzleHints
                event={activeEvent}
                language={language}
                phase={timer.machine.phase}
                scramble={scramble}
              />
            </>}

      />

        )}

        <Suspense fallback={loading}>
        {store && view === 'timer' && typeof timerMode === 'number' && timerMode >= 2 && (
          <LocalBattleMode
            sound={timerSound}
            autoReady={store!.settings.bluetoothAutoReady}
            correctionLimit={store!.settings.smartCubeCorrectionLimit}
            createExtraCubeTransport={host.multipleSmartCubes ? host.createBleTransport : undefined}
            liveCubeSettings={store!.settings}
            onOpenPrimaryCube={anchor => {
              bluetoothButtonRef.current = anchor;
              openSmartCubeDevice();
            }}
            onPrepareAdditionalCube={async () => {
              await revokeToolsBle();
              await external.timer.disconnect();
              external.stackmat.stop();
            }}
            onlineAvailable={communityAvailable}
            scrambleProvider={battleScrambleProvider}
            source={scrambleSource === 'wca' ? 'wca' : 'random'}
            onSourceChange={setScrambleSource}
            displaySettings={store!.settings}
            recordGyro={store!.settings.recordGyro}
            onPracticeSelect={openBattlePractice}
            roundDetails={(round, rounds) => <TimerBattleRoundReplays round={round} rounds={rounds}
              language={language} host={reconstructionHost} onReplayCloseChange={onBattleReplayCloseChange} />}
            onExportRounds={rounds => shareOrDownloadBackup(host, buildLocalBattleCsv(rounds, [], timerMode as number), {
              filename: `local-battle_${new Date().toISOString().slice(0, 10)}.csv`, mime: 'text/csv;charset=utf-8',
            })}
            sourceSettings={event => <TimerBattleSourceSettings language={language}
              value={scrambleSource === 'wca' ? 'wca' : 'random'} onChange={setScrambleSource}>
              <TimerWcaSourceConfig adapter={{
                ...wcaSourceAdapter,
                loadCompetitions: async () => {
                  const today = toLocalIsoDate();
                  const wcaEvent = timerWcaScrambleEventId(event);
                  return (await wcaSourceAdapter.loadCompetitions()).filter(competition =>
                    competition.endDate < today && !!wcaEvent && competition.eventIds?.includes(wcaEvent));
                },
              }} labels={wcaSourceLabels}
                competitionFilters={battleSourceSettings.wcaScrambleMode === 'comp' ? wcaCompetitionFilters : undefined}
                competitionDisplayName={(id, name) => displayMobileWcaCompetitionName(id, name, language)}
                settings={battleSourceSettings} onChange={patch => updateSettings(patch)}
                minDate={TIMER_WCA_MIN_DATE} maxDate={toLocalIsoDate()} wcaEventId={timerWcaScrambleEventId(event)}
                roundLabel={timerWcaRoundShortLabel} renderCountry={country => <Flag iso2={country} />}
                renderDateRange={props => <DateRangeInput {...props} labels={dateRangeLabels} size="compact" />} />
            </TimerBattleSourceSettings>}
            renderSource={row => {
              if (!row.wca) return null;
              const { ci, cn, e, g, r, n, x } = row.wca;
              const event = timerEventIdFromSelector(e);
              const path = `/scramble/gen?comp=${encodeURIComponent(ci)}`;
              return <InstalledWcaScrambleSource eventLabel={event ? timerEventPickerName(event, language) : e} title={copy.competition}
                competitionId={ci} competitionName={cn} language={language}
                eventId={e} groupId={g} roundTypeId={r} scrambleNumber={n}
                isExtra={x === 1} href={siteRouteUrl(language, path)} onNavigate={() => openToolsRoute(path)} />;
            }}
            renderLiveCube={facelets => <div className="timer-live-cube" data-no-timer>
              <LiveCubeState deviceName={smartCube.deviceName} facelets={facelets} algAnchored={smartCubeAnchor.algAnchored} moves={smartCubeAnchor.moves}
                liveSource={smartCubeAnchorController} calibrateToken={smartCubeCalibration}
                calibrationReference={calibrationReferenceRef.current} language={language}
                mode={store!.settings.liveCubeView} finish={store!.settings.liveCubeFinish} turnSound={store!.settings.liveCubeTurnSound} useGyro={store!.settings.gyroEnabled}
                quatRef={smartCubeQuatRef} sensorBasis={sensorBasisForBrand(smartCube.model)}
                mirror={mirrorForBrand(smartCube.model)} />
            </div>}
            onSettingsChange={updateSettings}
            onOverlayCloseChange={onBattleOverlayCloseChange}
            copy={copy}
            nativeEventMenu={timerMenu}
            eventGroups={eventPickerGroups}
            hideTime={hideRunningTime}
            holdMs={store!.settings.holdMs}
            inspectionSec={store!.settings.inspectionSec}
            language={language}
            deviceControls={smartCubeDeviceCenter}
            renderSmartCubeDevice={renderSmartCubeDevice}
            inputBlocked={timerOverlayBlocking}
            onActivityChange={setBattleModeActive}
            onModeChange={(mode) => {
              if (mode === 'net' && !communityAvailableRef.current) return;
              timerModeRef.current = mode;
              setTimerMode(mode);
            }}
            onSmartCubeHandlersChange={setBattleSmartCubeHandlers}
            playerCount={timerMode as 2 | 3 | 4}
            typographySettings={store!.settings}
            scramblePreviewSettings={store!.settings}
            precision={resultPrecision}
            runningPrecision={runningPrecision}
            smartCube={smartCube}
          />
        )}

        {store && view === 'timer' && timerMode === 'net' && communityAvailable && (
          <NetBattleMode key={netInvite?.revision ?? 0}
            initialInviteCode={netInvite?.code} onPracticeSelect={openBattlePractice}
            onSynchronizedStart={dismissSynchronizedDevice}
            calibrationToken={smartCubeCalibration}
            calibrationReference={calibrationReferenceRef.current}
            displaySettings={displaySettings}
            sound={timerSound}
            timingSettings={{
              value: store!.settings, onChange: updateSettings,
              fixedHoldMs: padMode ? STACKMAT_PAD_HOLD_MS : undefined,
              voiceAvailable: timerSound.isVoiceAvailable(), onWarmup: timerSound.warmupSound,
              onPreview: () => timerSound.play('start'),
            }}
            historyReplays={netHistoryReplays}
            renderAttemptReplay={(solve, onClose) => <Suspense fallback={null}>
              <ReconstructModal solve={solve} host={reconstructionHost} isZh={language === 'zh'} onClose={onClose} />
            </Suspense>}
            smartCubeSettings={store!.settings}
            sessionId={store!.database.activeSessionId}
            recordGyro={store!.settings.recordGyro}
            recordingOutbox={netRecordingOutbox}
            onRecordSolve={async ({ context, solve }) => {
              const revision = storeSnapshotGateRef.current.beginMutation();
              await netRecordingOutbox.enqueue({ context, solve }, true);
              const data = await repository.load();
              storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot);
            }}
            renderRecordedSolve={({ solve }) => solve.moves?.length ? (
              <Suspense fallback={loading}>
                <ReconstructReport solve={solve} history={solves} host={reconstructionHost} isZh={language === 'zh'} />
              </Suspense>
            ) : null}
            onOverlayCloseChange={onBattleOverlayCloseChange}
            accountIdentity={auth.session ? {
              name: auth.session.user.name || `#${auth.session.user.uid}`,
              wcaId: auth.session.user.wcaId || undefined,
            } : undefined}
            capability={host.netBattle}
            copy={copy}
            nativeEventMenu={timerMenu}
            eventGroups={eventPickerGroups}
            hideTime={hideRunningTime}
            holdMs={store!.settings.holdMs}
            inspectionSec={store!.settings.inspectionSec}
            language={language}
            deviceControls={smartCubeDeviceCenter}
            inputBlocked={timerOverlayBlocking}
            onActivityChange={setBattleModeActive}
            onModeChange={(mode) => {
              timerModeRef.current = mode;
              setTimerMode(mode);
            }}
            onSmartCubeHandlersChange={setBattleSmartCubeHandlers}
            precision={resultPrecision}
            runningPrecision={runningPrecision}
            typographySettings={store!.settings}
            scramblePreviewSettings={store!.settings}
            smartCube={smartCube}
            writeClipboardText={host.writeClipboardText}
          />
        )}
        </Suspense>

        {view === 'account' && !isAccountDetailsPage(accountPage) && (
          <div style={{ '--account-nav-clearance': `${embeddedBottom}px` } as CSSProperties}>
            <Suspense fallback={null}>
            <AccountHome auth={auth} language={language} page={accountPage} onNavigate={navigateAccount}
              choiceBack={accountChoiceBackRef}
              linkWaiting={linkWaiting} cancelLink={cancelAccountLink}
              onLinkWca={uid => openAccountLink(mobileEmbedAccountManageMessage(uid, 'account-home-wca', 'wca'))}
              onAssistant={host.generativeAiDisabled ? undefined : () => openToolsRoute('/chat')}
              onSettings={openAppAppearance} onLogout={requestSignOut}
              nativePlatform={host.nativePlatform} nativeAuth={host.nativeAuth}
              openPolicy={(policy) => void host.openExternal(siteRouteUrl(language, `/${policy}`)).catch(() => announce(copy.actionFailed))} />
            </Suspense>
          </div>
        )}

        {MOBILE_EMBED_SURFACES.map((surface) => {
          if (!openedWebViews[surface]) return null;
          const inactive = view !== surface || (surface === 'account' && !accountDetails);
          const resolving = surface === 'competition' && !competitionEntryRoute && (auth.loading || !resolvedCompetitionPath);
          const status = resolving ? competitionEntry === null ? 'error' : 'loading'
            : (surface !== 'account' && view === surface && toolsAuthStatus?.status) || webSurfaceStatus[surface];
          const title = surface === 'competition' ? copy.competitions : surface === 'chat' ? copy.chat : surface === 'tools' ? copy.tools : copy.my;
          const canonicalUrl = surface === 'competition' ? competitionWebUrl : surface === 'chat' ? chatWebUrl : surface === 'tools' ? toolsWebUrl : accountWebUrl;
          const frameUrl = webSurfaceReloadUrl[surface] ?? canonicalUrl;
          // The website handles floating pet taps. Native navigation keeps its own search.
          const restrictAssistant = host.generativeAiDisabled && !(surface === 'tools' && host.toolsPetChat);
          const frameNames = restrictAssistant
            ? MOBILE_EMBED_NO_GENERATIVE_AI_FRAME_NAMES
            : communityRestricted ? MOBILE_EMBED_APPLE_STORE_FRAME_NAMES : MOBILE_EMBED_FRAME_NAMES;
          const hasLoadedContent = status === 'ready' && (surface !== 'account'
            || (accountDetailsReady && accountSyncedTokenRef.current === auth.session?.token));
          const showOfflineBanner = connection === 'offline' && hasLoadedContent;
          const showState = (connection !== 'online' && !hasLoadedContent) || status !== 'ready'
            || (surface === 'account' && (!accountDetailsReady || accountSyncedTokenRef.current !== auth.session?.token));
          const loading = connection !== 'offline' && status !== 'error';
          const stateLabel = connection === 'offline'
            ? copy.offline
            : status === 'error' ? (surface === 'account' ? copy.accountPageUnavailable : surface === 'competition' ? copy.competitionUnavailable : surface === 'chat' ? copy.chatPageUnavailable : copy.toolsPageUnavailable) : copy.checking;
          return (
            <section
              aria-label={title}
              className={`web-surface${surface === 'account' ? ' web-surface--account' : ''}`}
              hidden={inactive}
              inert={inactive}
              data-warm-page={windowsWebView && openedWebViews[surface] === 'preloaded' ? '' : undefined}
              data-visited={openedWebViews[surface] === 'visited' ? '' : undefined}
              key={surface}
            >
              {surface === 'account' && (
                <header className="installed-account-detail-header">
                  <AccountBack language={language} onBack={() => navigateAccount('home')} />
                  <strong>{accountPage === 'security'
                    ? ({ zh: '账号与安全', en: 'Account & security' })[language]
                    : accountPage === 'notifications' ? ({ zh: '消息', en: 'Notifications' })[language]
                    : accountPage === 'competition-announcements' ? copy.competitionAnnouncements
                    : accountPage === 'membership' ? ({ zh: 'Pro 中心', en: 'Pro' })[language]
                      : ({ zh: '我的空间', en: 'My space' })[language]}</strong>
                  {linkWaiting && accountPage === 'security' && <button type="button" className="auth-textbtn" onClick={cancelAccountLink}>
                    {{ zh: '取消绑定请求', en: 'Cancel request' }[language]}
                  </button>}
                </header>
              )}
              {showOfflineBanner && view === surface && (
                <div className="web-surface-offline-banner" role="status" aria-live="polite">
                  <WifiOff size={14} aria-hidden="true" />
                  <span>{copy.offlineLoadedBanner}</span>
                </div>
              )}
              {showState && view === surface && (
                <div className={`web-surface-state${loading ? ' web-surface-state--loading' : ''}`} role={status === 'error' ? 'alert' : 'status'}>
                  {loading ? (
                    <>
                      <div className="installed-page-skeleton" aria-hidden="true" />
                      <span className="sr-only">{surface === 'tools' ? copy.loadingTools : copy.checking}</span>
                    </>
                  ) : <p>{stateLabel}</p>}
                  {status === 'error' && connection === 'online' && (
                    <div className="action-row">
                      <button
                        className="primary-action"
                        onClick={() => retryWebSurface(surface)}
                        type="button"
                      >{copy.retry}</button>
                      <button
                        className="secondary-action"
                        onClick={() => void host.openExternal(surface === 'account' ? frameUrl : publicRecoveryUrl(frameUrl))
                          .catch(() => announce(copy.actionFailed))}
                        type="button"
                      >{copy.openFullSite}</button>
                    </div>
                  )}
                </div>
              )}
              {!resolving && [
                { key: surface === 'competition'
                    ? `competition-${competitionFrameKey}`
                    : `${surface}-${surface === 'account' && accountFramePage === 'membership' ? 'pro-' : ''}${webSurfaceRevision[surface]}`,
                  src: frameUrl, parked: false },
                ...(surface === 'account' && parkedAccountFrame ? [
                  { key: `account-${parkedAccountFrame.page === 'membership' ? 'pro-' : ''}${parkedAccountFrame.revision}`,
                    src: parkedAccountFrame.src, parked: true },
                ] : []),
              ].sort((left, right) => Number(left.key.startsWith('account-pro-')) - Number(right.key.startsWith('account-pro-')))
                .map(({ key, src, parked }) => (
                <iframe
                allow={(surface === 'tools' || surface === 'chat')
                  ? `clipboard-write; fullscreen; camera; microphone${host.listenDesktopNavigation ? '; focus-without-user-activation https://cuberoot.me' : ''}`
                  : 'clipboard-write; fullscreen'}
                aria-hidden={parked || showState}
                data-warming={windowsWebView && !parked && showState && loading ? '' : undefined}
                hidden={parked}
                inert={parked || (showState && (windowsWebView || surface === 'account' || !!toolsAuthStatus || communityRestricted))}
                key={key}
                name={frameNames[bridgeSurface(surface)]}
                onLoad={() => {
                  if (parked) {
                    parkedAccountSessionRef.current = null;
                    setParkedAccountFrame(null);
                    return;
                  }
                  if (surface === 'account') {
                    if (connection !== 'online' || !isAccountDetailsPage(accountPageRef.current)) return;
                    // Frames can acknowledge init before all their resources finish loading.
                    // Prompt the bridge again without discarding a prepared or sent ticket.
                    if (webBridgeReadyRef.current.account || webHandshakeRetryRef.current.account) {
                      postWebSurfaceInit('account');
                    } else {
                      beginWebSurfaceHandshake('account');
                    }
                    return;
                  }
                  if (viewRef.current === surface) void revokeToolsBle();
                  if (surface === 'tools') {
                    setToolsSearchReady(false);
                    setToolsSearchOpen(false);
                  }
                  webBridgeReadyRef.current[surface] = false;
                  setNativeTopBars(current => current[surface] ? { ...current, [surface]: false } : current);
                  setWebChrome(current => current[surface] ? { ...current, [surface]: false } : current);
                  if (connection === 'offline') {
                    webSurfaceLoadedRef.current[surface] = false;
                    // Replace the WebView's raw network-error page with the native offline screen.
                    setWebSurfaceStatus(current => current[surface] === 'loading'
                      ? current : { ...current, [surface]: 'loading' });
                    return;
                  }
                  // A new entry must prove it is the website. After a trusted
                  // entry, individual legacy tool documents can lack a bridge.
                  const initialEntry = !webSurfaceLoadedRef.current[surface];
                  if (initialEntry || communityRestricted) {
                    webSurfaceLoadedRef.current[surface] = false;
                    setWebSurfaceStatus(current => current[surface] === 'loading'
                      ? current : { ...current, [surface]: 'loading' });
                  } else {
                    markWebSurfaceLoaded(surface);
                  }
                  if (needsColdEntryRecovery(surface) && initialEntry && webHandshakeRetryRef.current[surface]) {
                    postWebSurfaceInit(surface);
                  } else {
                    beginWebSurfaceHandshake(surface, initialEntry);
                  }
                }}
                onError={() => {
                  if (parked || connection !== 'online') return;
                  clearWebSurfaceHandshake(surface);
                  if (retryInitialEntry(surface)) return;
                  webBridgeReadyRef.current[surface] = false;
                  webSurfaceLoadedRef.current[surface] = false;
                  setWebSurfaceStatus((current) => ({ ...current, [surface]: 'error' }));
                }}
                ref={(frame) => {
                  if (!parked) webFrameRefs.current[surface] = frame;
                }}
                referrerPolicy="strict-origin-when-cross-origin"
                src={src}
                tabIndex={parked || showState ? -1 : undefined}
                title={title}
              />
              ))}
            </section>
          );
        })}

        {store && showHistoryPanel && (
          <section className="history-view timer-workspace-panel" aria-label={copy.history} data-no-timer>
            <TimerResultsTabs value={historyTab === 'history' ? 'times' : 'stats'} language={language}
              onChange={tab => { historyWorkspaceRef.current?.dismiss(); setHistoryTab(tab === 'times' ? 'history' : 'stats'); }}
              onClose={closeResultsPanel} />
            <TimerResultsBody value={historyTab === 'history' ? 'times' : 'stats'} context={historyContext}
              query={historyQuery} toolbar={(
                <TimerResultsSessionBar
                  onSelectSolves={solves.length ? () => historyWorkspaceRef.current?.selectSolves() : undefined}
                  language={language} query={historyQuery} onQueryChange={setHistoryQuery}
                  activeSessionId={store!.database.activeSessionId}
                  sessionData={store!.database.dataBySession}
                  precision={store!.settings.precision}
                  event={activeEvent}
                  host={sessionHost}
                  labels={sessionLabels}
                  onOpenChange={handleTimerOverlayOpenChange}
                  onOperationError={() => announce(copy.actionFailed)}
                  open={openOverlay === TIMER_OVERLAY_IDS.sessionSwitcher}
                  sessions={sessionChoices}
                  viewportBottomInset={primaryNavBottomInset}
                />
              )}>
            {historyTab !== 'history' && <Suspense fallback={null}><TimerStatisticsWorkspace compact view={historyTab} language={language} event={activeEvent} solves={solves}
              labels={timerStatsPanelLabels(language)} rollingColumns={store!.settings.statsRollingColumns}
              onRollingColumnsChange={statsRollingColumns => updateSettings({statsRollingColumns})}
              targetMs={targetMs} practiceChoices={practiceChoices} sessionData={statisticsSessions}
              activeSessionId={store!.database.activeSessionId} onOpenFull={() => setStatsOpen(true)} viewportBottomInset={primaryNavBottomInset} /></Suspense>}
            <HistoryTab active={historyTab === 'history'}>
            <Suspense fallback={null}>
            <TimerHistoryWorkspace onMigrate={openMigration} desktopCommands={Boolean(host.listenDesktopNavigation)} minimal searchQuery={historyQuery} onSearchQueryChange={setHistoryQuery} onBlockingChange={setHistoryModalOpen} quickMenuOpen={openOverlay === TIMER_OVERLAY_IDS.historyQuickMenu} onQuickMenuOpenChange={handleTimerOverlayOpenChange} ref={historyWorkspaceRef} historyContextKey={historyContext} solves={solves} isZh={language === 'zh'}
              dateRangeLabels={dateRangeLabels} rollingPickerLabels={rollingPickerLabels}
              rollingStatColumns={store!.settings.statsRollingColumns}
              onRollingColumnsChange={statsRollingColumns => updateSettings({statsRollingColumns})}
              viewportBottomInset={primaryNavBottomInset}
              onRowClick={solve => openHistorySolveDetail(solve)}
              onQuickComment={solve => openHistorySolveDetail(solve, true)}
              onQuickPenalty={(id, penalty) => { const solve = solves.find(item => item.id === id); if (solve) updateSolve(solve, {penalty}); }}
              onQuickDelete={id => { const solve = solves.find(item => item.id === id); if (solve) quickDeleteSolve(solve); }}
              onCopyText={text => host.writeClipboardText(text)}
              onBulkDelete={async ids => {
                try { await commitSessionMutation(() => repository.deleteSolves(store!.database.activeSessionId, activeEvent, ids)); return true; }
                catch { announce(copy.actionFailed); return false; }
              }}
            />
            </Suspense>
            </HistoryTab>
            {statsOpen && <Suspense fallback={null}><TimerStatsModal key={historyContext} event={activeEvent} solves={solves} isZh={language === 'zh'} onClose={() => setStatsOpen(false)} onCopyText={text => host.writeClipboardText(text)} /></Suspense>}
            </TimerResultsBody>
          </section>
        )}
            {openOverlay === TIMER_OVERLAY_IDS.solveDetail
              && historyDetailSolve
              && historyDetailIndex >= 0 && (
              <TimerSolveDetailModal
                autoFocusComment={historyDetail?.autoFocusComment}
                closeRequested={historyDetail?.closeRequested}
                onEntered={historyDetail?.autoRecap ? () => autoRecapDismissGestureRef.current.markDisplayed() : undefined}
                fullHeaderActions={showDetailReport ? (
                  <Suspense fallback={null}>
                    <ReconstructActions host={reconstructionHost} solve={historyDetailSolve}
                      snapshot={detailReview?.id === historyDetailSolve.id ? detailReview.snapshot : null}
                      placement="detail" onUseScramble={useReconstructionScramble} />
                  </Suspense>
                ) : undefined}
                writeClipboardText={host.writeClipboardText}
                index={historyDetailIndex}
                key={historyDetailSolve.id}
                localize={(text) => text[language]}
                moveTargets={historyMoveTargets}
                onChangeComment={(comment) => updateSolve(historyDetailSolve, { comment })}
                onChangePenalty={(penalty) => updateSolve(historyDetailSolve, { penalty })}
                onClose={() => closeHistorySolveDetail()}
                onDelete={() => {
                  void deleteSolveNow(historyDetailSolve).then((committed) => {
                    if (committed) closeHistorySolveDetail(historyDetail);
                  });
                }}
                onMoveToSession={(targetSessionId) => {
                  void moveSolveToSession(historyDetailSolve, targetSessionId).then((moved) => {
                    if (moved) closeHistorySolveDetail(historyDetail);
                  });
                }}
                onUseScramble={useReconstructionScramble}
                preview={showDetailPreview ? (
                  <TimerCubePreview
                    ariaLabel={copy.cubeState}
                    event={historyDetailSolve.event}
                    scramble={historyDetailSolve.scramble}
                  />
                ) : undefined}
                solve={historyDetailSolve}
                report={showDetailReport ? (
                  <Suspense fallback={loading}>
                    <ReconstructReport
                      hideDate
                      history={solves}
                      host={reconstructionHost}
                      isZh={language === 'zh'}
                      onReconFeedback={(reconOk) => updateSolve(historyDetailSolve, { reconOk })}
                      onReviewSnapshot={receiveDetailReview}
                      hideActions
                      solve={historyDetailSolve}
                    />
                  </Suspense>
                ) : undefined}
              />
            )}

        {store && view === 'settings' && (
          <Suspense fallback={null}>
          <TimerSettingsPanel language={language} activeCategory={settingsCategory}
            onCategoryChange={setSettingsCategory} onClose={() => setView('timer')}
            resetControl={<TimerResetSettings disabled={!sourceControlsEnabled} onReset={resetSettingsToDefaults} localize={value => value[language]} />}
            layoutAction={timerMode === 1 ? {
              disabled: (timer.machine.phase !== 'idle' && timer.machine.phase !== 'stopped') || timerContextMutationBusy,
              onSelect: () => { layoutEditingRef.current = true; setLayoutEditing(true); },
            } : undefined}
            actions={moreItems}
            playersControl={
              <TimerPlayersSelect
                ariaLabel={{ en: 'Players', zh: '人数' }[language]}
                disabled={timer.machine.phase !== 'idle'
                  && timer.machine.phase !== 'stopped'}
                onlineLabel={copy.online}
                onlineAvailable={communityAvailable}
                onChange={(mode) => {
                  if (mode === 'net' && !communityAvailableRef.current) return;
                  // Leave the settings panel interactive until the battle UI is ready.
                  startTransition(() => {
                    setTimerMode(mode);
                    setView('timer');
                  });
                }}
                playerLabel={copy.players}
                value={1}
              />
            }
            categories={[
              'timer', 'smart-cube', 'scramble', 'training', 'appearance', 'sound', 'data', 'advanced',
            ]}>
            {settingsCategory === 'appearance' && (
            <TimerSoloAppearanceSections language={language} value={store!.settings} onChange={updateSettings}
              renderReadout={text => <TimerReadout text={text} settings={displaySettings} language={language} />}
              displayMode={<TimerDisplayModeSetting language={language} settings={displaySettings} onChange={updateSettings} />}
              renderBooleanControl={({ disabled, label, onChange, value }) => (
                <TimerPillToggle ariaLabel={label} disabled={disabled} onChange={onChange} value={value} />
              )}
              rankings={<TimerRankSettings language={language} scopes={store!.settings.rankScopes} country={store!.settings.rankCountry} accountCountry={rankAccountCountry} onScopes={rankScopes => updateSettings({ rankScopes })} onCountry={rankCountry => updateSettings({ rankCountry })} login={!activeAuthSession ? () => { if (selectPrimaryView('account')) navigateAccount('sign-in'); } : undefined} />}
            />
            )}
            <TimerTimingSettingsSections active={settingsCategory === 'timer'}
              fixedHoldMs={padMode ? STACKMAT_PAD_HOLD_MS : undefined}
              liveShare={communityAvailable && <TimerLiveShareSettings controller={liveShare} language={language} copy={text => host.writeClipboardText(text)}
                watchBase={`${SITE_ORIGIN}${language === 'zh' ? '/zh' : ''}/timer/watch`} />}
              localize={(value) => value[language]}
              onChange={updateSettings}
              renderBooleanControl={({ disabled, label, onChange, value }) => (
                <TimerPillToggle
                  ariaLabel={label}
                  disabled={disabled}
                  onChange={onChange}
                  value={value}
                />
              )}
              value={store!.settings}
            />

            {settingsCategory === 'timer' && <TimerSoloResultSettings language={language}
              columns={store!.settings.statsRollingColumns} onColumnsChange={statsRollingColumns => updateSettings({ statsRollingColumns })} />}
            {settingsCategory === 'smart-cube' && <>
              <TimerSmartCubeSettingsFields
                localize={(value) => value[language]}
                onChange={updateSettings}
                orientationControl={<TimerPreScrambleSettings only="training" value={store!.settings} onChange={updateSettings} localize={value => value[language]} />}
                renderBooleanControl={({ disabled, label, onChange, value }) => (
                  <TimerPillToggle ariaLabel={label} disabled={disabled} onChange={onChange} value={value} />
                )}
                value={store!.settings}
              />
              <div className="timer-settings-actions">
                <a className="timer-settings-action" href={siteRouteUrl(language, '/timer/accuracy')} onClick={event => {
                  event.preventDefault();
                  openToolsRoute('/timer/accuracy');
                }}>
                  <span>{copy.timingAccuracyBenchmarks}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </a>
              </div>
              {host.browserBleBridge && (
                <BrowserBleBridgeSettings bridge={host.browserBleBridge} language={language} />
              )}
            </>}
            {settingsCategory === 'scramble' && (
              <section className="settings-section">
                <h2>{TIMER_SETTING_CATEGORY_CONTRACTS.find((category) => (
                  category.id === 'scramble'
                ))?.label[language]}</h2>
                {activeEvent !== '222' && (
                  <TimerBooleanSettingRow
                    disabled={!optimalAvailable}
                    field={timerSettingFieldContract('settings.scramble.optimal')}
                    hint={scrambleSource === 'random'
                      && activeEvent === '333'
                      && !activeAuthSession
                      && !auth.loading
                      && !auth.busy
                      ? copy.optimalSignInHint
                      : scrambleSource === 'random'
                        && activeEvent === '333'
                        && Boolean(activeAuthSession)
                        && Boolean(store!.settings.syncSeed)
                        ? copy.optimalSyncSeedHint
                        : !optimalAvailable ? copy.optimalUnavailableHint : undefined}
                    label={copy.optimalScramble}
                    onChange={(wcaUseOptimal) => updateWcaSourceSettings({ wcaUseOptimal })}
                    renderBooleanControl={({ disabled, label, onChange, value }) => (
                      <TimerPillToggle
                        ariaLabel={label}
                        disabled={disabled}
                        onChange={onChange}
                        value={value}
                      />
                    )}
                    value={optimalAvailable && wcaSourceSettings.wcaUseOptimal}
                  />
                )}
                {scrambleSource === 'wca' && (
                  <TimerBooleanSettingRow
                    field={timerSettingFieldContract('settings.scramble.auto-mark-wca')}
                    hint={copy.autoMarkWcaHint}
                    label={timerSettingFieldContract(
                      'settings.scramble.auto-mark-wca'
                    ).copy[language]}
                    onChange={(autoMarkWcaScramble) => updateSettings({ autoMarkWcaScramble })}
                    renderBooleanControl={({ disabled, label, onChange, value }) => (
                      <TimerPillToggle
                        ariaLabel={label}
                        disabled={disabled}
                        onChange={onChange}
                        value={value}
                      />
                    )}
                    value={store!.settings.autoMarkWcaScramble}
                  />
                )}
                <div ref={setWcaMergeSlot} />
                <TimerPreScrambleSettings only="normal" value={store!.settings} onChange={updateSettings} localize={value => value[language]} />
                <TimerColorNeutralSetting event={activeEvent} value={store!.settings.cnMode} onChange={cnMode => updateSettings({ cnMode })} localize={value => value[language]} />
              </section>
            )}

            {settingsCategory === 'training' && (
              <section className="settings-section">
                <h2>{TIMER_SETTING_CATEGORY_CONTRACTS.find((category) => (
                  category.id === 'training'
                ))?.label[language]}</h2>
                <TimerAttemptSplitSettings
                  bldVisible={isBldEvent(activeEvent)}
                  localize={(value) => value[language]}
                  onChange={updateSettings}
                  renderBooleanControl={({ label, onChange, value }) => (
                    <TimerPillToggle
                      ariaLabel={label}
                      onChange={onChange}
                      value={value}
                    />
                  )}
                  stageVisible={timerSupportsStageSplits(activeEvent)}
                  value={store!.settings}
                />
                <TimerGoalSettings value={store!.settings} event={activeEvent} onChange={updateSettings} localize={value => value[language]} trainingTiming />
              </section>
            )}

            {settingsCategory === 'training' && <TimerRoundSettings value={store!.settings} onChange={patch => updateSettings(current => ({ round: { ...current.round, ...patch } }))} localize={value => value[language]} />}

            {settingsCategory === 'sound' && <TimerSoundSettings value={store!.settings} onChange={updateSettings} localize={value => value[language]} voiceAvailable={timerSound.isVoiceAvailable()} onWarmup={timerSound.warmupSound} onPreview={() => timerSound.play('start')} />}
            {settingsCategory === 'sound' && <TimerMetronomeSettings value={store!.settings} bpm={store!.settings.metronomeBpm} onChange={updateSettings} onBpmChange={metronomeBpm => updateSettings({ metronomeBpm })} onTap={metronome.tapTempo} onWarmup={timerSound.warmupSound} onPreviewBeep={timerSound.playInspectionBeep} localize={value => value[language]} />}
            {settingsCategory === 'training' && (activeEvent === 'oll' || activeEvent === 'pll') && <button type="button" className="hint-btn" disabled={!sourceControlsEnabled} onClick={() => setTrainerSubsetOpen(activeEvent)}>{{ en: 'Pick training subset', zh: '选择训练子集' }[language]}</button>}
            {trainerSubsetOpen && <TimerTrainerSubsetModal kind={trainerSubsetOpen} language={language} value={store!.settings[trainerSubsetOpen === 'oll' ? 'ollSubset' : 'pllSubset']} onClose={() => setTrainerSubsetOpen(null)} onSave={value => updateSettings(trainerSubsetOpen === 'oll' ? { ollSubset: value } : { pllSubset: value })} />}
            {settingsCategory === 'advanced' && <details className="settings-disclosure">
              <MoreToggle as="summary">{{ zh: '同步种子（生成相同打乱）', en: 'Sync seed (matching scrambles)' }[language]}</MoreToggle>
              <TimerSyncSeedSettings value={store!.settings} language={language} disabled={!sourceControlsEnabled} onReset={seed => updateSettings(current => resetTimerSyncSeed(current, seed))} />
            </details>}
            {settingsCategory === 'advanced' && <TimerKeymapSettings value={store!.settings.keymap} onChange={update => updateSettings(current => ({ keymap: update(current.keymap) }))} localize={value => value[language]} />}
            <div className="settings-section" hidden={settingsCategory !== 'data'}>
              {settingsCategory === 'data' && <>
              <TimerImportSettings language={language} database={store!.database} incoming={incomingFile}
                onIncomingRead={() => setIncomingFile(undefined)} disabled={!sourceControlsEnabled} importSessions={async (sessions, canCommit) => {
                const saved = repository.importSessions(sessions, () => canCommit() && canCommitSettingsData());
                await commitSessionMutation(() => saved);
                setUndoAction('import');
                return (await saved).database;
              }} onViewGroup={async id => {
                if (!canCommitSettingsData()) throw new Error('Timer busy');
                await commitSessionMutation(() => repository.activateSession(id, { followGroupEvent: true }));
                setHistoryQuery('');
                setHistoryTab('history');
                setView('history');
              }} importBackup={async (text, canCommit) => {
                const preview = await repository.previewImport(text);
                if (!await confirmControllerRef.current.confirm({
                  message: copy.importConfirm(preview.incoming.solveCount, preview.current.solveCount),
                  destructive: true,
                  confirmLabel: { zh: '恢复', en: 'Restore' }[language],
                })) return false;
                if (!beginTimerContextMutation()) throw new Error('Timer busy');
                timer.cancelArm();
                const revision = storeSnapshotGateRef.current.beginMutation();
                try {
                  const data = await repository.importJson(text, () => canCommit() && canCommitSettingsData());
                  commitImportedStore(revision, data);
                  setUndoAction(await repository.importRecoveryAction());
                  return true;
                } finally { endTimerContextMutation(); }
              }} />
              {undoCopy && <button className="hint-btn" disabled={!sourceControlsEnabled} onClick={undoImport} type="button">{undoCopy.label}</button>}
              <TimerBackupSettings language={language} every={store!.settings.autoBackupEvery} onEveryChange={autoBackupEvery => updateSettings({ autoBackupEvery })}
                disabled={!sourceControlsEnabled} uid={activeAuthSession?.user.uid} owner={activeAuthSession?.token ?? null} login={() => { if (selectPrimaryView('account')) navigateAccount('sign-in'); }}
                local={{ create: () => repository.createBackup(), list: () => repository.listBackups(), restore: (key, canCommit) => restoreDatabaseBackup(() => repository.restoreBackup(key, () => canCommit() && canCommitSettingsData())) }}
                cloud={{ meta: () => backupClient.meta(), upload: async () => {
                  const token = activeAuthSession?.token;
                  const data = await repository.load();
                  if (!token || token !== backupTokenRef.current) throw new Error('Account changed');
                  return backupClient.upload(JSON.stringify(data.database));
                }, restore: async canCommit => {
                  const token = activeAuthSession?.token;
                  const data = await backupClient.download();
                  if (!token || token !== backupTokenRef.current) throw new Error('Account changed');
                  if (!data) return false;
                  await restoreDatabaseBackup(() => repository.importJson(data.blob, () => canCommit() && canCommitSettingsData() && token === backupTokenRef.current));
                  return true;
                } }} />
              </>}
              {/* Keep the pending write and its result across category changes. */}
              <TimerReanalyzeSettings active={settingsCategory === 'data'} language={language} disabled={!sourceControlsEnabled} run={async () => {
                const revision = storeSnapshotGateRef.current.beginMutation();
                const result = await repository.reanalyze(store!.database.activeSessionId);
                storeSnapshotGateRef.current.commitIfLatest(revision, result.data, applyStoreSnapshot);
                return result;
              }} />
              {settingsCategory === 'data' && <TimerExportSettings onExport={exportFormat} localize={value => value[language]} />}
            </div>
          </TimerSettingsPanel>
          </Suspense>
        )}
        {layoutEditing && store && <TimerSoloLayoutEditor surfaceRef={surfaceRef}
          contentKey={`${scramble}:${store.settings.showCubePreview}:${smartCube.phase}`}
          getSettings={() => storeRef.current!.settings} updateSettings={updateSettings}
          language={language} onDone={finishLayoutEditing}
          hideableRegions={smartCube.phase === 'connected' || smartCubeAttemptDeviceRef.current ? ['sourceGap'] : ['sourceGap', 'cubeGap']} />}
      </TimerWorkspace>

      {replayImportOpen && <TimerReplayImportModal language={language} onClose={() => setReplayImportOpen(false)}
        load={(input, signal) => readTimerReplay(input, sessionHistory.solves(), { apiUrl: mobileApiUrl, fetcher: fetch }, signal)}
        onOpen={solve => {
          const local = localReplay(solve, sessionHistory.solves());
          const reconOk = local ? local.reconOk : importedFeedback(auth.session?.user.uid, store!.database.activeSessionId, solve);
          setReplaySolve({ ...solve, reconOk });
        }} />}
      {store && replaySolve && <Suspense fallback={null}><ReconstructModal solve={replaySolve} history={store!.database.dataBySession[store!.database.activeSessionId]?.[replaySolve.event] ?? []}
        host={reconstructionHost} isZh={language === 'zh'}
        onUseScramble={replaySolve.event === activeEvent && timerMode === 1 && timerCanSwitchScramble(timer.machine.phase)
          && !timerContextMutationBusy ? useReconstructionScramble : undefined}
        onReconFeedback={reconOk => {
          const local = localReplay(replaySolve, sessionHistory.solves());
          if (local) updateSolve(local, { reconOk });
          else {
            try { importedFeedback(auth.session?.user.uid, store.database.activeSessionId, replaySolve, { reconOk }); }
            catch { announce(copy.actionFailed); return; }
          }
          setReplaySolve(current => current === replaySolve ? { ...current, reconOk } : current);
        }} onClose={() => setReplaySolve(null)} /></Suspense>}
      {toolsBlePicker && <TimerSmartCubeDeviceModal
        language={language}
        availableDevices={toolsBlePicker.devices}
        snapshot={{ phase: 'idle' }}
        onScan={toolsBlePicker.scan}
        onConnect={toolsBlePicker.select}
        onClose={toolsBlePicker.cancel}
      />}
      {(timerMode === 1 || timerMode === 'net') && renderSmartCubeDevice()}

      {openOverlay === TIMER_OVERLAY_IDS.smartTimerDevice && <BluetoothTimerModal
        anchorRef={bluetoothButtonRef} localize={value => value[language]}
        devices={external.devices} onSelectDevice={external.selectDevice}
        timer={{...external.timer, connect: connectExternalTimer}} macPrompt={external.macPrompt}
        connectAttempt={externalConnectAttempt?.kind === 'smart-timer' ? externalConnectAttempt.promise : null}
        onSubmitMac={external.resolveMac} onCancelMac={() => external.timer.disconnect()}
        onClose={closeExternalDevice}
      />}
      {openOverlay === TIMER_OVERLAY_IDS.stackmatDevice && <StackmatModal
        localize={value => value[language]} compact={!wideLayout}
        stackmat={{...external.stackmat, start: startStackmat}} onClose={closeExternalDevice}
        connectAttempt={externalConnectAttempt?.kind === 'stackmat' ? externalConnectAttempt.promise : null}
      />}

      <nav {...navigationDragHandlers} data-timer-hide-while-running className="primary-nav" aria-label={copy.title} ref={primaryNavRef}
        data-site-surface={floatingNavigation && !glassNavigation ? 'popover' : undefined}
        data-glass-shell={glassNavigation ? '' : undefined}
        data-drag-lens={draggableNavigation ? '' : undefined}
        data-selected={floatingNavigation ? primaryDestination : undefined}
        data-native-navigation={nativeNavigation ? '' : undefined}
        aria-hidden={nativeNavigation || !navigationInteractive || undefined} inert={nativeNavigation || !navigationInteractive}
        style={sideNavigation && hostViewport?.bar ? { left: hostViewport.bar.x,
          width: hostViewport.bar.width, ...(floatingNavigation
            ? { top: Math.min(hostViewport.bar.y + hostViewport.bar.height, viewportHeight) - 240 }
            : { top: hostViewport.bar.y, height: Math.min(hostViewport.bar.height, Math.max(0, viewportHeight - hostViewport.bar.y)) }) }
          : { '--app-nav-offset-x': `${navHorizontalOffset}px` } as CSSProperties}>
        {glassNavigation && <>
          <PrimaryNavigationOptics siteWide />
          <span className="primary-nav-surface af-glass-surface" data-af-glass-optics="lens" data-af-glass-role="popover" aria-hidden="true" />
        </>}
        {draggableNavigation && <NavigationDragLens />}
        <button
          data-destination="timer"
          aria-label={copy.timer}
          aria-current={primaryDestination === 'timer' ? 'page' : undefined}
          data-no-timer
          disabled={timerContextMutationBusy}
          onClick={() => selectPrimaryView('timer')}
          type="button"
        >
          <span className="timer-navigation-icon" aria-hidden="true" />
          {showNavigationLabels && <span>{copy.timer}</span>}
        </button>
        <button
          data-destination="tools"
          aria-label={copy.tools}
          aria-current={primaryDestination === 'tools' ? 'page' : undefined}
          data-no-timer
          disabled={timer.machine.phase === 'running' || timerContextMutationBusy}
          onClick={() => selectPrimaryView('tools')}
          type="button"
        >
          <span className="tools-navigation-icon" aria-hidden="true" />
          {showNavigationLabels && <span>{copy.tools}</span>}
        </button>
        <button
          data-destination="chat"
          aria-label={copy.chat}
          aria-current={primaryDestination === 'chat' ? 'page' : undefined}
          data-no-timer
          disabled={timer.machine.phase === 'running' || timerContextMutationBusy}
          onClick={() => selectPrimaryView('chat')}
          type="button"
        >
          <span className="chat-navigation-icon" aria-hidden="true" />
          {showNavigationLabels && <span>{copy.chat}</span>}
        </button>
        <button
          data-destination="competition"
          aria-label={copy.competitions}
          aria-current={primaryDestination === 'competition' ? 'page' : undefined}
          data-no-timer
          disabled={timer.machine.phase === 'running' || timerContextMutationBusy}
          onClick={() => selectPrimaryView('competition')}
          type="button"
        >
          <span className="competition-navigation-icon" aria-hidden="true" />
          {showNavigationLabels && <span>{copy.competitions}</span>}
        </button>
        <button
          data-destination="account"
          aria-label={copy.my}
          aria-current={primaryDestination === 'account' ? 'page' : undefined}
          data-no-timer
          disabled={timer.machine.phase === 'running' || timerContextMutationBusy}
          onClick={() => selectPrimaryView('account')}
          type="button"
        >
          <NavigationAccountIcon key={accountAvatar} src={accountAvatar} />
          {showNavigationLabels && <span>{copy.my}</span>}
        </button>
      </nav>

      {(searchOverlayMounted || searchOverlayOpen) && <NavigationSearchOverlay retryInitialLoad={windowsWebView}
        open={searchOverlayOpen && canShowNavigation}
        exportBlob={host.exportBlob} onExportError={() => announce(copy.actionFailed)}
        url={installedWebEntryUrl(siteUrl(language), language)} restricted={Boolean(host.generativeAiDisabled)} communityRestricted={communityRestricted}
        appearance={appearance ?? undefined} label={copy.siteSearch} loading={copy.checking}
        error={connection === 'offline' ? copy.offline : copy.actionFailed} retry={copy.retry}
        findLabel={copy.findOnPage} onFindOnPage={host.primaryNavigation?.findOnPage}
        onFindError={() => announce(copy.actionFailed)}
        nativeQuery={nativeSearchQuery} clearance={nativeSearchQuery !== null ? Math.max(64, embeddedBottom) : embeddedBottom} keyboard={searchKeyboardVisible}
        onDismiss={() => { setSearchOverlayOpen(false); toolsSearchRef.current?.focus(); }}
        onNavigate={openToolsRoute} onExternal={href => {
          if (installedContentUnavailable(href, host.generativeAiDisabled)
            || (!communityAvailableRef.current && isInstalledCommunityHref(href))) { announce(copy.actionFailed); return; }
          void host.openExternal(href).catch(() => announce(copy.actionFailed));
        }} />}

      {manualEntryOpen && (host.manualEntrySheet ? (
        <NativeTimerManualEntry
          host={host.manualEntrySheet}
          dark={effectiveDark}
          currentScramble={scramble}
          event={activeEvent}
          labels={manualEntryLabels}
          saveError={copy.actionFailed}
          onClose={() => setManualEntryOpen(false)}
          onSubmit={addManualSolve}
        />
      ) : (
        <TimerManualEntryModal
          currentScramble={scramble}
          event={activeEvent}
          labels={manualEntryLabels}
          onClose={() => setManualEntryOpen(false)}
          onSubmit={addManualSolve}
        />
      ))}

      <StartupUpdateNotice host={host} language={language} bottomInset={primaryNavBottomInset}
        suppressed={pendingSolves.length > 0 || Boolean(undoToast) || !['idle', 'stopped'].includes(timer.machine.phase)} />
      <GestureWheel ref={gestureWheelRef} isZh={language === 'zh'} />

      {pendingSolves.length > 0 ? (
        <TimerInfoToast
          durationMs={null}
          actionBusy={retryingPendingSolve}
          actionDisabled={retryingPendingSolve}
          message={copy.saveFailed(pendingSolves.length)}
          onDismiss={() => undefined}
          onUndo={retryPendingSolve}
          undoLabel={copy.retry}
          viewportBottomInset={primaryNavBottomInset}
        />
      ) : undoToast && (
        <TimerInfoToast
          message={undoToast.message}
          onDismiss={() => setUndoToast(null)}
          onUndo={undoToast.undo}
          undoLabel={copy.undo}
          viewportBottomInset={primaryNavBottomInset}
        />
      )}

      <p aria-live="polite" className="toast">{toast}</p>
    {store && <TimerNetOutboxNotice outbox={netRecordingOutbox} language={language} viewportBottomInset={primaryNavBottomInset} suppressed={pendingSolves.length > 0 || Boolean(undoToast)}
      onSaved={() => {
        const revision = storeSnapshotGateRef.current.beginMutation();
        void repository.load().then(data => storeSnapshotGateRef.current.commitIfLatest(revision, data, applyStoreSnapshot)).catch(() => announce(copy.actionFailed));
      }} />}
    </main>
    </TimerConfirmContext.Provider>
    </TimerHapticContext.Provider>
    </NativeTimerMenuContext.Provider>
    </TimerMenuHighlights.Provider>
  );
}
