'use client';
import { fullscreenElement, observeFullscreen, togglePageFullscreen } from '@/lib/page-fullscreen';
import { hasTrainingSolution, timerSupportsStageSolver, timerManualEntryCopy } from '@cuberoot/shared/timer';
import { useTimerLiveShare, useTimerSessionHistory, TimerLiveShareSettings, TimerLiveShareStatus } from '@cuberoot/timer-ui/live-share';
import { useInstalledCommunityDisabled } from '@/lib/installed-content';
import { captureTimerLiveAttempt, timerLiveCompletedAttempt, timerLiveSolveDetail, type TimerLiveCompletion } from '@cuberoot/shared/timer/live-share';
import { applyOrientation } from '@cuberoot/shared/smart-cube/orientation';
import { apiUrl as liveApiUrl, websocketApiUrl } from '@/lib/api-base';
import { browserClipboardTransport, createTimerSound } from '@cuberoot/timer-ui';
import { useWcaMarkOnCommit, markTimeCs, visibleMarkTime } from './useWcaMarkOnCommit';
import { timerSessionScramble } from '@cuberoot/shared/timer/persistence';
import { useAutomaticTimerSession } from './useAutomaticTimerSession';
import type { SoloSession } from './SoloSession';
import { assessmentInspectionSec } from './assessmentInspection';
import { assessmentSettings } from './assessmentSettings';
import PageBackLink from '@/components/PageBackLink';
import { usesStackmatPads } from '@/components/stackmat-catalog';
import { SoloDigits, SoloTarget } from '../_components/TimerReadout';
import { createRunningClock } from '../_shared/runningClock';
import { PllChainProgress } from '../_components/PllChainProgress';
import { usePllChain } from '../_shared/usePllChain';
import { pllChainBeforeMove, resolvePllChainOrigin } from '@/lib/pll-chain';
import { trackFeatureUse } from '@/lib/analytics-signal';
import { TimerManualInput, TimerResultsBody, TimerResultsTabs } from '@cuberoot/timer-ui';
import { useLiveSmartCubeAttempt, TimerLiveMoveMetrics, TimerLiveSolutionPanel, TimerTrainingTimingStatus } from '@cuberoot/timer-ui';

import { TimerTrainingSolution, timerTrainingSummaries, useTimerPracticeChoices } from '@cuberoot/timer-ui';
import { useDouyinToolSurface } from '@/lib/douyin-content';
import { TimerSoloPage, timerSoloModalState, useTimerSoloCompactLayout } from '@cuberoot/timer-ui/TimerSoloPage';
import SoloLayoutEditor from '../_components/SoloLayoutEditor';
import { Tooltip } from '@/components/Tooltip';
import { useIvyMode } from '@/hooks/useIvyMode';
import { ivyScrambleForMode } from '@/lib/scramble-ivy-mode';
import { get222Mode } from '@/lib/scramble-222-mode';
import { browserTimerToolTransport, type TimerTool } from '@cuberoot/timer-ui/TimerTools';
import { timerSeedTicket } from '@cuberoot/shared/timer/sync-seed';
import { TIMER_SCRAMBLE_SOURCE_COPY } from '@cuberoot/shared/timer/wca-source-config';
import type { TimerSeedRequest } from '@cuberoot/shared/timer/seeded/generate';
import { nextSeededScramble } from '../_lib/scramble/sync-seed';
import { commitTimerSeed } from '../_lib/settings';
import { readTimerReplay } from '@cuberoot/shared/timer/replay-client';
import { apiUrl as replayApiUrl } from '@/lib/api-base';

import { timerStatsPanelLabels } from '@cuberoot/timer-ui';
import { loadAllSessionData, deleteSessionSolves, updateInactiveTimerSolve } from '../_lib/storage/db';
import { cameraTimerSolvePatch, useCameraTimerCapture } from '../_shared/useCameraTimerCapture';
import { VideoReconAnalysisProgress, videoFileFrameProgress } from '../../video-recon/VideoReconProgress';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';
import { WebTimerDevices, WebTimerDeviceCenter, useTimerDeviceInput, useWebCubePicker, type ExternalTimerInput } from '../_shared/WebTimerDevices';
import { timerHidesRunningUi, upsertNetRecordedSolve, timerSupportsTrainingTiming, type SolveResult } from '@cuberoot/shared/timer';
import { useTimerRound, useTimerTargetFeedback } from '@cuberoot/timer-ui';

import { TimerWorkspace, useTimerConfirm, useTimerConfirmOpen, useTimerWideLayout } from '@cuberoot/timer-ui';

/**
 * SoloView — the redesigned Solo timer (Phase 1 shell).
 *
 * This is the LOGIC OWNER for the solo timer. It carries every hook / state /
 * handler / modal that previously lived in TimerPage.tsx (useTimer, useSettings,
 * scramble gen + warmup333, byEvent storage, bluetooth, stackmat, multistage,
 * bldMemo, all power modals, fullscreen, ?replay deep-link, import/export) —
 * NOTHING was removed. Only the *visual layout* (the JSX return) was rebuilt
 * into the new shell: topbar + TimingSurface + a docked side panel (desktop) /
 * bottom sheet (phone), with a distraction-free fade while running, pointer
 * input, and swipe shortcuts.
 *
 * The engine itself (_shared/useTimer + _lib/scramble + _lib/storage) is untouched.
 */

import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent as ReactMouseEvent } from 'react';
import dynamic from 'next/dynamic';
import { isMiniProgramWebView } from '@/lib/miniprogram-bridge';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'next/navigation';
import { useQueryState, parseAsBoolean, parseAsString, createParser } from 'nuqs';
import { AlertTriangle, ListOrdered, Video } from '@app-foundation/icons/lucide';
import { petReact } from '@/lib/deskpet';
import {
  parseTrainingAssignmentDestination,
  startTrainingEvidenceOutbox,
  submitTrainingEvidence,
} from '@/lib/training-evidence';
import type { MoreMenuItem } from '../_components/MoreMenu';
import { syncLangToUrl } from '@/i18n/i18n-client';

import { EVENT_TO_CSTIMER } from '../_battle/engine/constants';
import { cstimerWorkerScramble } from '../_lib/scramble/cstimer_worker';
import { createRandomScrambleClient } from '@cuberoot/timer-ui/random-scramble';
import type { TimerScrambleRequest } from '@cuberoot/shared/timer';
import { ReviewCubeCapture } from '@cuberoot/timer-ui/video/review-cube';
import type { LiveSmartCubeAnchor } from '@cuberoot/shared/smart-cube/anchor';
import { useLiveCubeAnchor } from '../_shared/useLiveCubeAnchor';
import { trainingCubeMask } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import TrainingCubePreview from '../_components/TrainingCubePreview';
import type { TrainingCubeStatus } from '../_lib/training-cube-status';
import {
  peekWcaRow,
  startWcaScrambleRetry,
  cancelWcaSource,
  prefetchWca,
  hasWcaSource,
  isWcaCompUnindexed,
  probeCompCoverage,
  getCompCoverage,
  wcaEventId,
  wcaMetaFor,
  wcaMetaForSlot,
  wcaPoolProgress,
  type WcaDispensedScramble,
  type WcaSourceSpec,
} from '../_lib/scramble/wca_pool';
import { nextCube222ByStepsScramble } from '@cuberoot/timer-ui/scramble/cube222-steps';
import { preScrambleFor } from '../_lib/scramble/pre_scramble';
import { timerSmartCubeTrainingOrientation, timerSmartCubeAttemptScramble } from '@cuberoot/shared/timer';
import { applyOrientationPrefix } from '@/lib/cube-orientation';
import { use222Mode, use222Type } from '@/lib/scramble-222-mode';
import TimerTrainingMenu from './TimerTrainingMenu';
import {
  isCube222StateType,
  isScramble222Type,
  resolveTimerWcaSourceCore,
  stepPuzzleOf,
  timerWcaDifficultyFilter,
  timerWcaDifficultyIdentity,
  timerWcaOptimalRequested,
  timerWcaSourceIdentity,
  timerEventPickerName,
  TIMER_WCA_SCRAMBLE_SOURCE_COPY,
  TIMER_MORE_ACTION_COPY,
  TIMER_SCRAMBLE_CLICK_TITLE_COPY,
  TIMER_GESTURE_ACTION_CONTRACTS,
  timerClearCurrentEventConfirmation,
  timerCanHandleAttemptPress,
  timerCanStartAttempt,
  timerEventUsesStopwatch,
  timerEventSupportsDrill,
  timerSupportsStageSplits,
  timerSupportsSmartCubeAutoTiming,
  timerSmartCubeStartsAttemptOnTurn,
  timerCanUseGestureWheel,
  timerGestureActionAt,
  timerGestureActionStates,
  formatTimerTimingDisplay,
  timerPracticeContents,
  selectedTimerPracticeContent,
  generateTimerDrillScramble,
  timerShouldStopFromExternalPointer,
  timerPrintScrambleSource,
  timerScrambleAllowsEmptySlot,
  generateTimerScramble,
  timerScrambleCapability,
  timerSupportsRealWcaScrambles,
  timerScrambleClickEffect,
  timerScrambleStatus,
  timerTracksTrainerCase,
  timerWcaScrambleEmptyReason,
  timerWcaScrambleMarkWriteMode,
  usesStepsIndex,
  visibleTimerMoreActions,
  type TimerGestureActionId,
  type TimerDrillTarget,
  type TimerScrambleSourceSnapshot,
  type TimerNon222StepPuzzle,
  type TimerAttemptSplitState,
  type TimerRandomDifficultyResult,
  TimerAttemptSplitRecorder,
} from '@cuberoot/shared/timer';
import type { SmartCubeGuidanceState } from '@cuberoot/shared/smart-cube/scramble-guidance';
import { SmartCubeSoloTimerController, type SmartCubeSoloTimerContext, type SmartCubeSoloTimerControllerOptions } from '@cuberoot/shared/smart-cube/solo-timer';
import { MultiCubeTrainingController, type MultiCubeTrainingSnapshot } from '../_lib/multi-cube-training';
import { FIRST_TRAINING_CUBE, trainingCubePanelProps, useTrainingCubes } from '../_shared/useTrainingCubes';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import type { Cube222SpecialType } from '@cuberoot/puzzle-solvers/cube222';
import { genByStepsSig, wcaStepFilter } from '../_lib/scramble/gen-by-steps';
import {
  nextWebNon222ByStepsScramble,
  takeWebNon222ByStepsScramble,
} from '../_lib/scramble/non222-steps-pool';
import { trainerSpecOf, trainerSig } from '../_lib/scramble/trainer-source';
import {
  awaitTrainer,
  peekTrainerResult,
  prefetchTrainer,
  releaseTrainer,
  retryTrainer,
  solveTrainerCase,
  type TrainerMeta,
} from '../_lib/scramble/trainer_pool';
import {
  awaitOptimal333,
  peekOptimal333Result,
  prefetchOptimal333,
  releaseOptimal333,
  retryOptimal333,
  shouldUseRandomOptimal333,
  type Optimal333Source,
} from '../_lib/scramble/optimal333_pool';
import TrainerCaseBar from '../_components/TrainerCaseBar';
import { formatScrambleForEvent } from '@cuberoot/shared/sq1-notation';
import { useFlagData } from '@/hooks/useFlagData';
import { compFlagIso2 } from '@/lib/country-flags';
import { localizeCompName } from '@/lib/comp-localize';
import { compSourceLine } from '@/lib/comp-schedule';
import { useTimerSync, mergeTimerEntries } from '@cuberoot/timer-ui';
import { exchangeTimerEntries } from '../_lib/storage/cloud';
import { setActiveSession, currentTimerDatabase, flushTimerWrites, mergeSyncedTimerData } from '../_lib/storage/db';
import { useIsAdmin, useAuthUser, getAuthUser } from '@/lib/auth-store';
import HomeworkProgressLink from './HomeworkProgressLink';
import { cloudOptimalScramble } from '@/lib/cloud-optimal-scramble';
import { ownerKey as computeOwnerKey } from '@cuberoot/shared/account';
import {
  addMark,
  fetchMarks,
  markKey,
  markPersonHref,
  updateMarkIfExists,
  type ScrambleMark,
} from '../_lib/marks';
import { getLastPickedCase, type TrainerKind } from '../_lib/scramble/training';
import { makeManualSolve } from '../_lib/manual-entry';
import { useTimer, type TimerPhase } from '../_shared/useTimer';
import { inspectionPenalty } from '../_shared/inspection';
import { bestSingle, bestAverageOfN, bestMbldSolve, compareMbld, timerSessionSummary } from '../_lib/stats';
import type { EventId, Penalty, Solve } from '../_lib/types';
import { eventInfo, isBldEvent, isTimerCustomCube, isTimerEventId } from '../_lib/types';
import {
  deleteTimerHistorySolve,
  bindSessionUndo,
  restoreTimerHistorySolve,
  timerHistoryMoveTargets,
  updateTimerHistorySolve,
} from '../_lib/history';
import {
  parseManualScrambleQueue,
  takeManualScramble,
  SmartCubeAttemptProducer,
} from '@cuberoot/shared/timer';
import { AutoRecapDismissGesture, shouldAutoRecap } from '../_lib/reconstruct/recap';
import { reconstructionAnalyzer } from '@cuberoot/timer-ui/reconstruct-analysis';
import { reconTestScrambleSource, showReconTestEntry } from '@/lib/recon-test-source';
import { parseTimerPracticeScramble, TIMER_PRACTICE_SCRAMBLE_PARAM } from '@/lib/timer-practice-navigation';
import type { ReconTestSource } from '../_components/ReconTestPicker';
import {
  nextCube222SpecialScramble,
  prefetchCube222SpecialScramble,
  takeCube222SpecialScramble,
} from '../_lib/scramble/cube222-special-pool';
import {
  loadAll, saveAll, makeSolve, subscribeNetSolveSaved,
  getSessionSnapshot, getActiveSessionId, moveSolveToSession,
  getSelectedSessionEvent, selectSessionForEvent, saveSessionScramble,
} from '../_lib/storage/db';
import { useSettings, getSettings, updateSettings } from '../_lib/settings';
import { warmupSound } from '../_lib/sound';
import { setMetronomeHold } from '@/lib/metronome';
import { timerMetronomeActive } from '@cuberoot/shared/timer/metronome-settings';
import { mayUseMiniProgramBridge, type ConnectPickOptions, type CubeMoveMetadata } from '../_lib/bluetooth';
import { syncAccountMacs } from '@/lib/bluetooth/mac-account';
import { useSmartCubeConnection } from '@/lib/bluetooth/useSmartCubeConnection';
import type { TimerPresenceReport } from '../_lib/presence';
import { mirrorForBrand, readDevQuatSource, sensorBasisForBrand, type Quat } from '../_lib/bluetooth/orientation';
import {
  fromFaceletString,
  toFaceletString,
} from '../_lib/cube/state';
import { solve333 } from '@/lib/kociemba/random_state';
import { fixupScramble } from '../_lib/bluetooth/scramble_fixup';
import { installFakeCube } from '../_lib/bluetooth/fake_cube';
import {
  resolveKeymap,
  timerCanSwitchScramble,
  timerKeyDownDecision,
  timerKeyboardTargetContext,
  timerKeyUpDecision,
  type TimerKeyboardModalState,
} from '../_lib/keymap';
import { useAutoReady } from '../_lib/bluetooth/auto_ready';
import type { TimerHistoryWorkspaceHandle } from '@cuberoot/timer-ui/history-workspace';
import HistoryPanel from '../_components/HistoryPanel';
import { decodeReplayParam, solveFromReplay } from '../_lib/share/decode';

import { fetchServerReplayShare } from '../_lib/share/server';
import GoalProgress from '../_components/GoalProgress';
import RoundPanel from '../_components/RoundPanel';

import SolverHints from '../_components/SolverHints';
import ScrambleStatistics from '@/components/ScrambleStatistics';
import SolverHintPanel, { HINTS_PARAM } from '../_components/SolverHintPanel';
import ScrambleSourceBar from '../_components/ScrambleSourceBar';
import { OLL_CASES } from '../_lib/scramble/algs/oll_cases';
import { PLL_CASES } from '../_lib/scramble/algs/pll_cases';
import { CubePreview } from '../_lib/cube';
import LiveCubeState from '../_components/LiveCubeState';
import {
  GestureWheel,
  TimerInfoToast,
  TimerAttemptSplitStatus,
  TimerPrintController,
  TimerScrambleStrip,
  ManualScrambleQueueEditor,
  focusManualScrambleEditor,
  TimerWcaScrambleProgress,
  TimerWcaScrambleSource,
  TimerScrambleSourceSelect,
  TimerStatRail,
  timerCubePreviewAspect,
  browserPrintTransport,
  useGestureWheel,
  type TimerPrintControllerHandle,
  type TimerOverlayId,
  type TimerOverlayOpenChangeDetails,
} from '@cuberoot/timer-ui';
import SolveRecapPlaceholder from '@cuberoot/timer-ui/solve-recap-placeholder';
import '@cuberoot/timer-ui/solve-recap.css';
import { histBack, histForward, histPush } from '@cuberoot/shared/timer';
import { shouldIgnoreTimerTarget } from '@/lib/timer-ignore-target';
import { persistItem } from '@/lib/safe-storage';
import { onIdle } from '@/lib/on-idle';
import RankBadge from './RankBadge';
import SessionSwitcher from './SessionSwitcher';
import { useRankCountry } from '@/app/[lang]/timer/_shared/use-rank-country';

import '../timer.css';
import '../_components/charts/charts.css';
import '../_components/charts/practice_heatmap.css';

// 弹层一律 next/dynamic。每一个的渲染都写成 `{xxxOpen && <Modal/>}`,首屏一个都不挂;
// 静态 import 会把这些弹层连同各自的 CSS 一起焊进计时器首屏那个 chunk,而绝大多数
// 用户一次也不会打开它们。ssr:false —— 本文件已经在一个 ssr:false 的动态边界里(page.tsx
// 只在客户端拉 TimerShell),弹层再声明一次只是显式表态,不新增行为。
const SolveModal = dynamic(() => import('../_components/SolveModal'), { ssr: false });
// Optional workspaces must not hold the ordinary keyboard timer behind their
// video SDK, charts or configuration UI. Their existing render gates own loading.
const loadSettingsPanel = () => import('../_components/SettingsPanel');
const loadStatsModal = () => import('../_components/StatsModal');
const loadStatistics = () => import('@cuberoot/timer-ui/statistics-workspace').then(m => m.TimerStatisticsWorkspace);
const SettingsPanel = dynamic(loadSettingsPanel, { ssr: false });

// Share the exact lazy loaders with the controls. Next can emit different files
// for a standalone import and a next/dynamic entry of the same component.
export function preloadTimerDataTools() {
  return Promise.all([
    loadSettingsPanel(), loadStatsModal(), loadStatistics(),
    import('@cuberoot/shared/timer/import-dctimer'),
    import('sql.js/dist/sql-asm-memory-growth.js'),
  ]);
}
const TimerReplayImportModal = dynamic(() => import('@cuberoot/timer-ui').then(m => m.TimerReplayImportModal), { ssr: false });
// Keep the existing timer visible until the statistics chunk is ready. A fresh
// Suspense fallback inside the panel otherwise leaves it empty on first open.
const TimerStatisticsWorkspace = dynamic(loadStatistics);
const ReconstructModal = dynamic(() => import('../_components/ReconstructModal'), { ssr: false });
const BluetoothModal = dynamic(() => import('@/components/BluetoothModal'), { ssr: false });
const TrainerSubsetModal = dynamic(() => import('../_components/TrainerSubsetModal'), { ssr: false });
const StatsModal = dynamic(loadStatsModal, { ssr: false });
const ManualEntryModal = dynamic(() => import('../_components/ManualEntryModal'), { ssr: false });
const DrillModal = dynamic(() => import('../_components/DrillModal'), { ssr: false });
/** 停表后就地摊开的复盘(见 SolveRecap 头注)。和上面那些弹层一样留在自己的 chunk
 *  里,但它不是「用户可能会打开的东西」而是「拧完就会出现的东西」—— 所以魔方一连上
 *  就 onIdle 预取(见 recapPrefetch),真停表那下已经在注册表里。 */
const SolveRecap = dynamic(() => import('../_components/SolveRecap'), {
  ssr: false,
  loading: SolveRecapPlaceholder,
});
const subscribeNone = () => () => {};
const noCameraReplay = () => undefined;
function CameraReconstructionProgress({ workspace, solveId, simulated }: { workspace?: VideoWorkspace; solveId: string; simulated?: boolean }) {
  const value = useSyncExternalStore(workspace?.subscribe ?? subscribeNone,
    () => workspace?.getTimerFrameProgress(solveId), noCameraReplay);
  const capturingTail = useSyncExternalStore(workspace?.subscribe ?? subscribeNone,
    () => workspace?.isCapturingTimerTail(solveId) ?? false, () => false);
  return <>
    <VideoReconAnalysisProgress value={value} />
    {capturingTail && !simulated && <p role="status">{tr({ zh: '请将还原后的魔方斜对镜头，露出相邻两面。', en: 'Angle the solved cube toward the camera so two adjacent faces are visible.' })}</p>}
  </>;
}
function SimulationFileProgress({ workspace }: { workspace: VideoWorkspace }) {
  const progress = useSyncExternalStore(workspace.subscribe, () => {
    const view = workspace.getSnapshot();
    return view.recordingReview === 'running' ? videoFileFrameProgress(view) : undefined;
  }, noCameraReplay);
  return <>
    <p>{tr({ zh: '实时复盘未完成，补读原视频…', en: 'Live reconstruction incomplete. Reading the original video…' })}</p>
    <VideoReconAnalysisProgress value={progress} />
  </>;
}
const CameraSourceReplay = dynamic(() => import('../_components/CameraSourceReplay'), { ssr: false });
const TimerVideoReviewDialog = dynamic(() => import('../_components/TimerVideoReview'), { ssr: false });
const CameraTimerWorkspace = dynamic(() => import('../../video-recon/VideoReconClient').then(module => module.VideoReconWorkspace), { ssr: false });
const LiveReconstructReport = dynamic(() => import('../_components/ReconstructReport'), { ssr: false });
/** Administrator-only fake-cube panel, loaded on demand. */
const DevFakeCubePanel = dynamic(() => import('../_components/DevFakeCubePanel'), { ssr: false });
const PllChainOrderDialog = dynamic(() => import('../_components/PllChainOrderDialog'), { ssr: false });
const ReconTestPicker = dynamic(() => import('../_components/ReconTestPicker'), { ssr: false });
import './shell.css';
import { tr } from '@/i18n/tr';

/** Rolling window for the live TPS readout, in moves. Short enough to react to
 *  a pause or a lockup, long enough not to swing wildly on a single fast pair. */
const TPS_WINDOW_MOVES = 12;

interface TimerScrambleHistoryEntry {
  seedRequest?: TimerSeedRequest;
  randomRequest?: TimerScrambleRequest;
  id: number;
  scramble: string;
  /** Stable occurrence provenance; separate official slots may share text. */
  wca: WcaDispensedScramble | null;
  /** Exact case captured with this displayed slot; never inferred from a later draw. */
  caseId: string | null;
  /** Explicit non-WCA provenance prevents text collisions from becoming public marks. */
  scrambleSource: TimerScrambleSourceSnapshot | null;
  /** Generated state follows this exact history occurrence, never scramble text. */
  trainerMeta: TrainerMeta | null;
}

interface TrainingCubeContext extends SmartCubeSoloTimerContext {
  entry: TimerScrambleHistoryEntry;
}

let nextTimerScrambleHistoryEntryId = 1;

function timerScrambleHistoryEntry(
  scramble: string,
  wca: WcaDispensedScramble | null = null,
  caseId: string | null = null,
  scrambleSource: TimerScrambleSourceSnapshot | null = null,
  trainerMeta: TrainerMeta | null = null,
): TimerScrambleHistoryEntry {
  return { id: nextTimerScrambleHistoryEntryId++, scramble, wca, caseId, scrambleSource, trainerMeta };
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia(query).matches,
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

// 三档各答一个问题,名字就是答案:**成绩**是这些把本身(会话 + 那张单子),**统计**
// 是从它们算出来的数(当前/最佳、σ、阈值占比、完整统计),**图表**是画出来的。
// 原来成绩那一档从当前/最佳一路铺到阈值占比再到历史,要滚很久才够到自己刚拧的那把。
type PanelTab = 'times' | 'stats';

interface SoloViewProps {
  assessment?: SoloSession;
  /** The players select node, injected by the shell into settings. */
  playersControl?: React.ReactNode;
  presenceControl?: React.ReactNode;
  onPresenceChange?: (report: TimerPresenceReport) => void;
}

function submitTimerTrainingEvidence(
  destination: ReturnType<typeof parseTrainingAssignmentDestination>,
  solve: Solve,
): void {
  if (!destination || !Number.isFinite(solve.ts) || !Number.isFinite(solve.timeMs)) return;
  const success = solve.penalty !== 'DNF' && solve.penalty !== 'DNS';
  const durationMs = Math.min(86_400_000, Math.max(0, Math.round(solve.timeMs)));
  const resultMs = success
    ? Math.min(86_400_000, durationMs + (solve.penalty === '+2' ? 2_000 : 0))
    : null;
  submitTrainingEvidence(destination, {
    schemaVersion: 1,
    source: 'timer',
    sourceEventId: `timer:${solve.id}`,
    occurredAt: new Date(solve.ts).toISOString(),
    activity: 'solve',
    durationMs,
    metrics: { success, resultMs },
    payloadVersion: 1,
    payload: {
      event: solve.event,
      penalty: solve.penalty,
      ...(solve.caseId ? { caseId: solve.caseId } : {}),
    },
  });
}

export default function SoloView(props: SoloViewProps) {
  return <WebTimerDevices><SoloTimer {...props} /></WebTimerDevices>;
}

function SoloTimer({ playersControl, presenceControl, onPresenceChange, assessment }: SoloViewProps) {
  const communityDisabled = useInstalledCommunityDisabled();
  const { i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const timerLanguage = (['en', 'zh'] as const)[Number(isZh)];
  const languagePrefix = ['', '/zh'][Number(isZh)];
  const printControllerRef = useRef<TimerPrintControllerHandle>(null);
  const preferences = useSettings();
  const lesson = assessment?.lesson;
  const competition = assessment?.competition;
  const testing = assessment !== undefined;
  const guided = testing;
  const settings = useMemo(() => guided ? assessmentSettings(preferences) : preferences, [guided, preferences]);
  const padMode = usesStackmatPads(settings);
  const assessmentRef = useRef(assessment);
  assessmentRef.current = assessment;
  const guidedInspection = useCallback(() => assessmentRef.current?.competition ? 15 : assessmentInspectionSec(), []);
  const timingOn = useCallback(() => guided || getSettings().timingEnabled, [guided]);
  const douyin = useDouyinToolSurface();
  const authUser = useAuthUser();
  const isAdmin = useIsAdmin();
  const fakeCubeEnabled = !testing && isAdmin && settings.showAdminFakeCube;
  const { country: rankCountry } = useRankCountry();

  const isMobile = useTimerSoloCompactLayout();
  const isDesktop = useTimerWideLayout();
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const trainingDestinationRef = useRef<ReturnType<typeof parseTrainingAssignmentDestination>>(null);
  const [trainingOrg] = useQueryState('trainingOrg', parseAsString);
  const [trainingAssignment] = useQueryState('trainingAssignment', parseAsString);
  useEffect(() => {
    if (douyin || testing) return;
    trainingDestinationRef.current = parseTrainingAssignmentDestination(new URLSearchParams({ trainingOrg: trainingOrg ?? '', trainingAssignment: trainingAssignment ?? '' }).toString());
    return startTrainingEvidenceOutbox(trainingDestinationRef.current);
  }, [douyin, testing, trainingOrg, trainingAssignment]);

  // 解法提示的全屏浮层由 SolverHintPanel 经同一个 URL param 开合(手机点 pill、桌面把头部的
  // 形态开关拨到「全屏」都进这一个);这里只读,用来把它算进 anyModalOpen(浮层盖住整屏时,
  // 空格/Escape 不该穿到后面的计时器)。
  const [hintsSheetParam] = useQueryState(HINTS_PARAM, parseAsBoolean.withDefault(false));
  const hintsSheetOpen = !guided && hintsSheetParam;

  // ── Side panel (desktop rail / 非桌面整屏) ──────────────────────
  const [panelTab, setPanelTab] = useState<PanelTab | null>(null);
  const resultsRailRef = useRef<HTMLElement>(null);
  const [retainedPanelTab, setRetainedPanelTab] = useState<PanelTab | null>(null);
  const visiblePanelTab = panelTab ?? (isDesktop && !prefersReducedMotion ? retainedPanelTab : null);
  useEffect(() => {
    if (panelTab) {
      setRetainedPanelTab(panelTab);
      return;
    }
    const transitions = resultsRailRef.current?.getAnimations() ?? [];
    if (!transitions.length) {
      setRetainedPanelTab(null);
      return;
    }
    let cancelled = false;
    void Promise.allSettled(transitions.map(animation => animation.finished)).then(() => {
      if (!cancelled) setRetainedPanelTab(null);
    });
    return () => { cancelled = true; };
  }, [panelTab, isDesktop, prefersReducedMotion]);
  const [solverOpenRequest, setSolverOpenRequest] = useState(0);
  const [solverBlocking, setSolverBlocking] = useState(false);
  const [historyOverlayOpen, setHistoryOverlayOpen] = useState(false);
  const [devFakeCubeOpen, setDevFakeCubeOpen] = useState(false);
  const [layoutEditing, setLayoutEditing] = useState(false);
  const layoutEditingRef = useRef(false);
  const finishLayoutEditing = useCallback(() => {
    layoutEditingRef.current = false;
    setLayoutEditing(false);
  }, []);
  const [sessionSwitcherOpen, setSessionSwitcherOpen] = useState(false);
  const closeResultsPanel = useCallback(() => setPanelTab(null), []);
  const openResultsTab = useCallback((tab: PanelTab) => {
    if (tab === 'stats') startTransition(() => setPanelTab(tab));
    else setPanelTab(tab);
  }, []);
  useEffect(() => {
    if (panelTab !== 'times') setSessionSwitcherOpen(false);
  }, [panelTab]);

  // ── State: per-event solve lists ────────────────────────────────
  const [byEvent, setByEvent] = useState<Record<string, Solve[]>>(() => {
    if (testing || typeof window === 'undefined') return {};
    return loadAll();
  });
  // A reload already reflects a durable mutation. Compare the actual snapshot
  // so a new solve batched into the same render cannot be skipped by mistake.
  const storedSession = useRef(byEvent);
  const refreshSession = useCallback(() => {
    storedSession.current = loadAll();
    setByEvent(storedSession.current);
  }, []);
  useEffect(() => testing ? undefined : subscribeNetSolveSaved((sessionId, solve) => {
    if (getActiveSessionId() !== sessionId) return;
    setByEvent(current => ({ ...current, [solve.event]: upsertNetRecordedSolve(current[solve.event] ?? [], solve) }));
  }), [testing]);
  // Flush any batched result to its own session before a route change selects the next one.
  useLayoutEffect(() => {
    if (testing || byEvent === storedSession.current) return;
    saveAll(byEvent);
    storedSession.current = byEvent;
  }, [byEvent, testing]);

  // Re-load the active session's solves after a session switch / clear / delete.
  // db.setActiveSession() has already persisted the new active id, so loadAll()
  // now returns that session's byEvent. Suppress the resulting save effect.
  const reloadActiveSession = useCallback(() => {
    refreshSession();
    setInfoToastState(current => current?.undo ? null : current);
  }, [refreshSession]);

  // 项目进 URL(?event=,nuqs,clearOnDefault:false 强制写默认值也显式展示,不再只落
  // localStorage)。history:'replace' 不污染后退(换项目很频繁,不该像换人数那样入栈)。
  const entryParams = useSearchParams();
  const [entrySessionEvent, clearEntrySessionEvent] = useState(() => {
    // The practice URL adapter synthesizes 333 for an omitted event. Only
    // restore on an unassigned entry, never over an explicit practice link.
    if (guided || douyin || ['event', 'content', 'scramble', 'coachSession'].some(key => entryParams.has(key))) return null;
    const { sessions, activeSessionId } = getSessionSnapshot();
    const active = sessions.find(item => item.id === activeSessionId);
    return active?.event ?? null;
  });
  const appliedSession = useRef<string | null>(null);
  const [queryEvent, setEvent] = useQueryState(
    'event',
    createParser<EventId>({ parse: id => isTimerEventId(id) ? id : null, serialize: id => id })
      .withDefault('333')
      .withOptions({ history: 'replace', clearOnDefault: false }),
  );
  const event: EventId = competition?.event ?? lesson?.event ?? assessment?.assessmentRound?.event ?? entrySessionEvent ?? queryEvent;
  const manualEntryOnly = !timerEventUsesStopwatch(event);
  const manualEntryEnabled = settings.manualInput || manualEntryOnly;
  const isPllChain = event === 'pll-chain';
  const pllChain = usePllChain(isPllChain);
  const pllChainRef = useRef(pllChain); pllChainRef.current = pllChain;
  const pllChainOriginRef = useRef<string | undefined>(undefined);
  const startingFromCubeMoveRef = useRef(false);
  // A physical 3×3 can project its corners onto an assigned 2×2 drill.
  const smartEvent = lesson?.sensor && event === '222' ? '333' : event;
  const supportsSmartCube = lesson ? !!lesson.sensor : timerSupportsSmartCubeAutoTiming(event);
  const [sourceParam, setSourceParam] = useQueryState('source');
  useEffect(() => { if (!guided) persistItem('cuberoot-timer.event', event); }, [event, guided]);

  // Session actions reload byEvent. Ordinary toolbar renders can reuse the same metadata.
  const sessionSnapshot = useMemo(() => getSessionSnapshot(), [byEvent]);
  const activeSessionId = sessionSnapshot.activeSessionId;
  useAutomaticTimerSession(event, !guided && settings.autoSessionForEvent, reloadActiveSession);
  const selectEvent = useCallback((nextEvent: EventId) => {
    if (nextEvent === event) return;
    if (!guided && !settings.autoSessionForEvent) selectSessionForEvent(nextEvent, false);
    void setEvent(nextEvent);
  }, [event, guided, setEvent, settings.autoSessionForEvent]);

  const handleSessionsChanged = reloadActiveSession;

  const practiceSolves = useMemo(() => byEvent[event] ?? [], [byEvent, event]);
  const solves = assessment?.solves ?? practiceSolves;
  const activePrintSessionName = sessionSnapshot.sessions.find(session => session.id === activeSessionId)?.name;
  const statisticsSessions = useMemo(() => !assessment && sessionSnapshot.sessions.length > 1
    ? () => loadAllSessionData().map(item => item.session.id === activeSessionId ? { ...item, byEvent } : item)
    : [], [assessment, sessionSnapshot, activeSessionId, byEvent]);

  const [ordinaryRandom] = useState(createRandomScrambleClient);
  useEffect(() => () => ordinaryRandom.reset(), [ordinaryRandom]);

  // ── Drill mode ──────────────────────────────────────────────────
  const [drillTarget, setDrillTarget] = useState<TimerDrillTarget | null>(null);
  const [drillModalOpen, setDrillModalOpen] = useState(false);
  const drillAllowed = !douyin && timerEventSupportsDrill(event);
  useEffect(() => {
    if (!drillAllowed && drillTarget) setDrillTarget(null);
  }, [drillAllowed, drillTarget]);

  // ── Scramble (with back/forward history) ────────────────────────
  // A bounded ring of recently shown scrambles so ←/→ can revisit the
  // previous scramble or advance to the next. nextScramble() at the tip
  // generates a fresh one; in the middle it steps forward through history.
  // Changing event / drill target / kociemba-ready resets history to a single
  // fresh scramble (matches the old memo's regenerate-on-context-change).
  // The WCA source the pool should draw from, derived from settings. Kept in a
  // ref so the (stable-identity) scramble callbacks read the live value; the
  // `sig` string is the *meaningful* identity (excludes compName, which changes
  // per keystroke while typing in the comp picker) used as the reset trigger.
  // 「按步数」WCA 过滤(2×2 / 金字塔):把真实打乱按度量步数筛到 [lo,hi]。与随机来源共用同一组设置。
  const wcaStep = wcaStepFilter(event, settings);
  const wcaStepSig = wcaStep ? `${wcaStep.metric}:${wcaStep.lo}.${wcaStep.hi}` : '';
  // comp + 难度:该场若还没进难度库(离线管道对新赛滞后),难度过滤旁路(出正常整场打乱,不产生空结果),
  // 同时 WcaSourceConfig 会把「难度」开关灰锁。用户的 wcaDifficultyOn 偏好保留(切回已入库比赛/日期即恢复)。
  const [wcaCompUnindexed, setWcaCompUnindexed] = useState(false);
  useEffect(() => {
    const w = wcaEventId(event);
    // 「整体」/「打乱」不查阶段步数索引 → 该场有没有回填与它们无关,不旁路(见 usesStepsIndex)。
    const requestedDifficulty = timerWcaDifficultyFilter(w, settings);
    if (settings.scrambleSource !== 'wca' || settings.wcaScrambleMode !== 'comp'
        || !settings.wcaComp || !w || !requestedDifficulty
        || !usesStepsIndex(requestedDifficulty.variant)) { setWcaCompUnindexed(false); return; }
    const cached = getCompCoverage(settings.wcaComp, w);
    if (cached !== null) { setWcaCompUnindexed(cached === false); return; }
    let cancelled = false;
    void probeCompCoverage(settings.wcaComp, settings.wcaCompName, w).then((r) => {
      if (!cancelled) setWcaCompUnindexed(r === false);
    });
    return () => { cancelled = true; };
  }, [settings.scrambleSource, settings.wcaScrambleMode, settings.wcaComp, settings.wcaCompName, settings.wcaDifficultyOn, settings.wcaDiffVariant, event]);
  // 比赛模式但没选比赛 → 回退成「日期全时段随机真题」:仍出真实 WCA 打乱(随机抽),不落本地
  // 随机生成。走 date 池(fillDate,空 from/to = 全时段),经预热后秒出。否则 specKey 对空 comp
  // 返回 null,会静默变成本地生成打乱(见 wca_pool.specKey / fillDate)。
  // 2x2 口径(WCA 11 步 ↔ 最优/Q|H):与 /scramble/gen 同一个全站设置(Scramble222ModePicker)。
  // 真题:optimal → 服务端 God's-number 最优等态(复用 optimal_scramble);随机状态 → 见 scramble222。
  const [mode222, setMode222] = use222Mode();
  const [ivyMode, setIvyMode] = useIvyMode();
  const [savedType222, setType222] = use222Type();
  const [type222Param, setType222Param] = useQueryState('scramble222');
  const type222 = isScramble222Type(type222Param) ? type222Param : savedType222;
  useLayoutEffect(() => {
    if (!guided && event === '222' && isScramble222Type(type222Param)) setType222(type222Param);
  }, [guided, event, type222Param, setType222]);
  const appliedSourceParam = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (guided || douyin || settings !== getSettings() || getActiveSessionId() !== activeSessionId) return;
    const first = appliedSession.current === null;
    const switching = appliedSession.current !== activeSessionId;
    const routeChanged = appliedSourceParam.current !== sourceParam;
    appliedSession.current = activeSessionId;
    appliedSourceParam.current = sourceParam;
    const saved = sessionSnapshot.sessions.find(item => item.id === activeSessionId)?.scrambleSettings;
    if (first && entrySessionEvent) {
      if (event !== queryEvent) void setEvent(event);
      clearEntrySessionEvent(null);
    }
    if (switching && saved) {
      const { scramble222Mode, scramble222Type, ivyMode: savedIvyMode, ...patch } = saved;
      // Explicit entry links take precedence over the last session. Subsequent
      // switches replace the route and all source fields together.
      const next = first ? event : getSelectedSessionEvent(activeSessionId, event, settings.autoEventForSession);
      if (!first && next !== queryEvent) void setEvent(next);
      if (first && sourceParam !== null) {
        patch.scrambleSource = sourceParam === 'manual' ? 'manual' : sourceParam === 'wca' ? 'wca' : 'random';
      }
      const param = patch.scrambleSource === 'wca' ? null : patch.scrambleSource;
      if (param !== sourceParam) void setSourceParam(param);
      if (!first || !isScramble222Type(type222Param)) {
        setType222(scramble222Type);
        const subtype = next === '222' ? scramble222Type : null;
        if (type222Param !== subtype) void setType222Param(subtype);
      }
      if (savedIvyMode) setIvyMode(savedIvyMode);
      setMode222(scramble222Mode);
      updateSettings(patch);
      return;
    }
    if (switching && !first) {
      const next = getSelectedSessionEvent(activeSessionId, event, settings.autoEventForSession);
      if (next !== event) {
        void setEvent(next);
        return;
      }
    }
    if (first || routeChanged) {
      const source = sourceParam === null && navigator.onLine === false ? 'random'
        : sourceParam === 'manual' ? 'manual' : sourceParam === null || sourceParam === 'wca' ? 'wca' : 'random';
      if (settings.scrambleSource !== source) {
        updateSettings({ scrambleSource: source });
        return;
      }
    }
    const profile = timerSessionScramble({
      ...settings, scramble222Mode: mode222,
      scramble222Type: event === '222' ? type222 : saved?.scramble222Type ?? savedType222,
    }, settings.scrambleSource);
    if (event === 'ivy') profile.ivyMode = ivyMode;
    saveSessionScramble(activeSessionId, event, profile);
  }, [activeSessionId, guided, douyin, event, entrySessionEvent, queryEvent, settings, mode222, type222, savedType222, type222Param, sourceParam,
    ivyMode, setIvyMode, setEvent, setMode222, setType222, setSourceParam, setType222Param, sessionSnapshot]);
  const wca222Type = event === '222' && settings.scrambleSource === 'wca'
    && isCube222StateType(type222) ? type222 : undefined;
  const wca222TypeSig = wca222Type ?? '';
  // 随机来源的专项状态由 @cuberoot/puzzle-solvers 的同一状态模型生成；Web 只加 Worker 调度层。
  // WCA 来源继续在既有真题池里用同一个状态谓词筛选，两条路径不会维护两份类型判定。
  const special222Type = useMemo<Cube222SpecialType | null>(
    () => {
      if (guided || event !== '222' || settings.scrambleSource !== 'random' || settings.syncSeed) return null;
      return type222 === '3gen' || isCube222StateType(type222) ? type222 : null;
    },
    [guided, event, settings.scrambleSource, settings.syncSeed, type222],
  );
  const special222TypeRef = useRef(special222Type);
  special222TypeRef.current = special222Type;
  const special222Sig = special222Type ?? '';
  const mappedWcaEvent = wcaEventId(event);
  const optimalOverride = event === '222' ? mode222 === 'optimal' : undefined;
  const wcaDifficulty = timerWcaDifficultyFilter(mappedWcaEvent, settings, {
    competitionUnindexed: wcaCompUnindexed,
    suppress: !!wca222Type,
  });
  const wcaDifficultySig = timerWcaDifficultyIdentity(mappedWcaEvent, settings, {
    competitionUnindexed: wcaCompUnindexed,
    suppress: !!wca222Type,
  });
  const wcaOptimalOn = timerWcaOptimalRequested(mappedWcaEvent, settings, {
    competitionUnindexed: wcaCompUnindexed,
    optimalOverride,
    suppressDifficulty: !!wca222Type,
  });
  const wcaSpec = useMemo<WcaSourceSpec>(() => {
    const source = resolveTimerWcaSourceCore(settings);
    return {
      event,
      mode: source.mode,
      comp: source.comp,
      compName: source.compName,
      round: source.round,
      group: source.group,
      from: source.from,
      to: source.to,
      optimal: wcaOptimalOn,
      // 难度过滤:未入库的比赛旁路(见 wcaCompUnindexed)。空比赛回退成「全时段随机真题」时仍生效——
      // 难度控件此时照常显示可操作(WcaSourceConfig 只看开关不看有无选中比赛),丢弃会静默出不符条件的
      // 打乱(如选了 0 步十字却拿到普通打乱);date 池服务端 /random 对空 from/to 走飞镖采样带环绕补齐,
      // 稀有档(0 步十字)也能出题。
      diff: wcaDifficulty ?? undefined,
      // 二阶专项与「按步数」互斥:隐藏的旧步数偏好不能继续叠加过滤。
      stepFilter: wca222Type ? undefined : wcaStep ?? undefined,
      typeFilter: wca222Type,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event, settings.wcaScrambleMode, settings.wcaComp, settings.wcaCompName, settings.wcaRound, settings.wcaGroup, settings.wcaDateFrom, settings.wcaDateTo, wcaOptimalOn, wcaDifficultySig, wcaStepSig, wca222TypeSig]);
  const wcaSpecRef = useRef(wcaSpec);
  wcaSpecRef.current = wcaSpec;
  const sharedWcaSourceSig = timerWcaSourceIdentity(event, mappedWcaEvent, settings, {
    competitionUnindexed: wcaCompUnindexed,
    optimalOverride,
    suppressDifficulty: !!wca222Type,
  });
  const wcaSourceSig = settings.scrambleSource === 'wca'
    ? `${sharedWcaSourceSig ?? 'unmapped'}|${wcaStepSig}|${wca222TypeSig}`
    : 'random';
  // 按步数生成签名:随机来源一律生效；非 WCA 项目即便全局来源仍记着「真题」也只能本地生成，
  // 因此同样要让难度变化重置打乱队列。WCA 项目的真题来源由 wcaStepSig 负责。
  const genStepsSig = !guided && !settings.syncSeed && !special222Type && (settings.scrambleSource === 'random'
    || (settings.scrambleSource === 'wca' && !wcaEventId(event)))
    ? genByStepsSig(event, settings, mode222)
    : '';
  const stepPuzzle = stepPuzzleOf(event);
  const non222ByStepsEvent: TimerNon222StepPuzzle | null = genStepsSig
    && stepPuzzle
    && stepPuzzle !== '222'
    ? stepPuzzle
    : null;
  // 随机来源的「难度」(3×3 族):按所选阶段的最优步数直接生成状态(lib/cross-trainer)。
  // 与真题难度筛互斥 —— 那边筛真题,这边生成,二者只按当前来源取其一。
  const trainerSpec = !guided && !settings.syncSeed && settings.scrambleSource === 'random' ? trainerSpecOf(event, settings) : null;
  const trainerSpecRef = useRef(trainerSpec);
  trainerSpecRef.current = trainerSpec;
  const trainerSigVal = !guided && !settings.syncSeed && settings.scrambleSource === 'random' ? trainerSig(event, settings) : '';

  // 云端大表只服务三阶随机状态。同步种子要求严格按消费顺序推进，后台预生成会破坏该契约，
  // 因而设置行会同步置灰。难度/专项状态仍先照原规则生成，再求同一状态的最短打乱。
  const randomOptimalRequested = !guided && shouldUseRandomOptimal333(
    settings.wcaUseOptimal,
    event,
    settings.scrambleSource,
    !!authUser,
    settings.syncSeed,
  );
  const randomOptimalOwner = authUser ? computeOwnerKey(authUser.uid, authUser.wcaId) : '';
  const randomOptimalKey = randomOptimalRequested
    ? `${randomOptimalOwner}|${drillTarget && drillAllowed
      ? `drill:${drillTarget.type}:${drillTarget.id}|cn:${settings.cnMode}`
      : trainerSigVal ? `difficulty:${trainerSigVal}` : 'normal'}`
    : '';
  const randomOptimalSource: Optimal333Source | null = randomOptimalRequested
    ? {
        key: randomOptimalKey,
        generateBase: async (signal) => {
          if (drillTarget && drillAllowed) {
            const drill = generateTimerDrillScramble(drillTarget, Math.random, getSettings().cnMode);
            if (drill) return drill.scramble;
          }
          const spec = trainerSpecRef.current;
          if (spec) {
            prefetchTrainer(spec);
            const status = await awaitTrainer(spec);
            if (status === 'ready') {
              const generated = peekTrainerResult(spec);
              if (generated) {
                return { kind: 'ready', scramble: generated.scramble, context: generated } as const;
              }
            }
            if (status === 'empty' || status === 'rare' || status === 'error') {
              return { kind: 'unavailable' as const, reason: status };
            }
            throw new Error('trainer state became idle');
          }
          const generated = await ordinaryRandom.generate({ event }, signal);
          if (!generated.ok || generated.kind === 'manual') throw new Error('could not generate optimal base state');
          return generated.scramble;
        },
        optimize: async (base, signal) => (await cloudOptimalScramble(base, undefined, signal)).scramble,
      }
    : null;
  const randomOptimalSourceRef = useRef(randomOptimalSource);
  randomOptimalSourceRef.current = randomOptimalSource;

  // 手动输入队列:每行一条打乱(去空行);source==='manual' 时按游标顺序取用(走完循环回队首),
  // ←/→ 仍走 scrambleHist 历史。队列内容变了即重置打乱历史(经 genScramble 身份变化)+ 游标。
  const manualScrambleInput = useRef<HTMLTextAreaElement>(null);
  const [manualEditing, setManualEditing] = useState(false);
  useEffect(() => setManualEditing(settings.scrambleSource === 'manual'), [settings.scrambleSource]);
  const manualQueue = useMemo(
    () => parseManualScrambleQueue(settings.manualScrambles),
    [settings.manualScrambles],
  );
  const manualQueueRef = useRef(manualQueue);
  manualQueueRef.current = manualQueue;
  const manualSig = settings.scrambleSource === 'manual' ? manualQueue.join('\n') : '';
  const manualCursorRef = useRef(0);
  // 队列内容变化 → 游标归零(下次生成从队首开始)。声明在打乱历史重置 effect 之前,
  // 同一次提交里先跑,保证重置历史时 genScramble() 取到的是 queue[0]。
  useEffect(() => { manualCursorRef.current = 0; }, [manualSig, activeSessionId]);

  const phaseRef = useRef<TimerPhase>('idle');
  const multiTrainingRef = useRef<MultiCubeTrainingController<TrainingCubeContext, CubeMoveMetadata> | null>(null);
  const multiEnabledRef = useRef(false);
  const multiResetPendingRef = useRef(false);
  const [multiEnabled, setMultiEnabled] = useState(false);
  const [scramblerCount, setScramblerCount] = useState(1);
  const [multiSnapshot, setMultiSnapshot] = useState<MultiCubeTrainingSnapshot<TrainingCubeContext>>({ activeId: null, activeFrom: null, scrambleId: null, slots: [], queue: [], cubes: [] });
  const activeCubeIdRef = useRef(FIRST_TRAINING_CUBE);
  const cubeGyrosRef = useRef(new Map<string, { quat: Quat | null; scramble: Quat | null; calibration: Quat | null; ticketId?: string | number }>());
  const [bluetoothPanelCubeId, setBluetoothPanelCubeId] = useState(FIRST_TRAINING_CUBE);

  const seedOptionsSignature = JSON.stringify([settings.syncSeed, settings.syncSeedRevision, settings.cnMode, mode222, type222, ivyMode, settings.ollSubset, settings.pllSubset]);
  const assignedScramble = competition?.scramble ?? lesson?.scramble;
  const assignedRound = competition?.attempt ?? lesson?.round;
  const genScramble = useCallback((): TimerScrambleHistoryEntry => {
    if (assignedScramble) return timerScrambleHistoryEntry(assignedScramble);
    if (guided) return { ...timerScrambleHistoryEntry(''), randomRequest: { event, cnMode: 'none' } };
    if (event === 'pll-chain') return timerScrambleHistoryEntry('');
    // Manual queue: walk the user-typed lines in order, wrapping at the end.
    // Empty queue → '' placeholder (the strip shows a "paste scrambles" hint).
    if (settings.scrambleSource === 'manual') {
      const taken = takeManualScramble(manualQueueRef.current, manualCursorRef.current);
      manualCursorRef.current = taken.nextCursor;
      return timerScrambleHistoryEntry(taken.scramble);
    }
    const ticket = timerSeedTicket(getSettings());
    if (ticket && event !== 'custom' && !(settings.scrambleSource === 'wca' && hasWcaSource(wcaSpecRef.current))) {
      return { ...timerScrambleHistoryEntry(''), seedRequest: {
        ticket, event, cnMode: getSettings().cnMode, scramble222Mode: mode222, scramble222Type: type222,
        trainerCaseIds: event === 'oll' ? getSettings().ollSubset : event === 'pll' ? getSettings().pllSubset : undefined,
        drill: drillAllowed ? drillTarget : null,
      } };
    }
    // Buffered async path: a ready optimal scramble is instant; '' is filled by
    // the effect below while the pool keeps the next three states warm.
    if (randomOptimalRequested) {
      const source = randomOptimalSourceRef.current;
      const result = source ? peekOptimal333Result(source) : null;
      const trainerResult = result?.context as TimerRandomDifficultyResult | undefined;
      return timerScrambleHistoryEntry(
        result?.scramble ?? '',
        null,
        null,
        null,
        trainerResult ? {
          depth: trainerResult.depth,
          spec: trainerResult.spec,
          state: trainerResult.state,
        } : null,
      );
    }
    if (drillTarget && drillAllowed) {
      const ds = generateTimerDrillScramble(drillTarget, Math.random, getSettings().cnMode);
      if (ds) return timerScrambleHistoryEntry(
        ds.scramble,
        null,
        event === drillTarget.type ? ds.targetCase : null,
        { kind: 'random', identity: `drill|${event}|${drillTarget.type}:${drillTarget.id}` },
      );
    }
    // WCA real-scramble mode: take from the pool synchronously when available;
    // '' is a loading placeholder filled async by the effect below.
    if (settings.scrambleSource === 'wca' && hasWcaSource(wcaSpecRef.current)) {
      const row = peekWcaRow(wcaSpecRef.current);
      return timerScrambleHistoryEntry(row?.scramble ?? '', row);
    }
    // Local generation: serve from the background buffer (instant), except in
    // deterministic seeded-sync mode where consumption order must stay exact.
    const s = getSettings();
    // 二阶专项类型复用 runtime-neutral provider 与 Web Worker 队列。目标条件由共享状态谓词保证,
    // 因此它优先于普通难度 / 按步数链；空串只表示 worker 尚未返回,由下方 effect 补位。
    const special = special222TypeRef.current;
    if (special) return timerScrambleHistoryEntry(takeCube222SpecialScramble(special));
    // 「按难度生成」(3×3 族):状态在 worker 里按阶段最优步数采样,再在同一 Worker 转成打乱 ——
    // 同样是异步的,队列干了就先出 '',由下面的 effect 补上(期间转圈)。
    if (trainerSpecRef.current) {
      const result = peekTrainerResult(trainerSpecRef.current);
      return timerScrambleHistoryEntry(
        result?.scramble ?? '',
        null,
        null,
        null,
        result ? { depth: result.depth, spec: result.spec, state: result.state } : null,
      );
    }
    // 「按步数生成」(2×2 / 金字塔 / 斜转 / 枫叶 / 齿轮):从完整状态空间均匀采样、
    // 按所选度量最优步数生成(非案例库)。必须先于 non-WCA worker 分支,否则后两项会绕过难度。
    // 度量+区间进 pool key,改设置即换 buffer;拒绝采样 + IDA* 在 Worker 生成,不阻塞计时。
    if (non222ByStepsEvent) {
      const next = takeWebNon222ByStepsScramble(non222ByStepsEvent, s);
      return timerScrambleHistoryEntry(event === 'ivy' ? ivyScrambleForMode(next, ivyMode) : next);
    }
    if (event === '222' && genStepsSig) return timerScrambleHistoryEntry('');
    // Only the async shared client generates ordinary random slots. Never run
    // a synchronous solver during render or a timer input handler.
    return { ...timerScrambleHistoryEntry(''), randomRequest: {
      event, cnMode: s.cnMode, scramble222Mode: mode222, scramble222Type: 'full',
      trainerCaseIds: event === 'oll' ? s.ollSubset : event === 'pll' ? s.pllSubset : undefined,
    } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionId, assignedScramble, assignedRound, guided, seedOptionsSignature, drillTarget, drillAllowed, event, settings.scrambleSource, wcaSourceSig, special222Sig, genStepsSig, trainerSigVal, manualSig, mode222, randomOptimalRequested, randomOptimalKey, non222ByStepsEvent]);

  const [practiceScrambleParam, setPracticeScrambleParam] = useQueryState(
    TIMER_PRACTICE_SCRAMBLE_PARAM, parseAsString.withOptions({ history: 'replace' }),
  );
  const [openingPracticeEntry] = useState(() => {
    if (assessment) return assessment.initialScramble ? timerScrambleHistoryEntry(assessment.initialScramble) : null;
    const practiceScramble = parseTimerPracticeScramble(practiceScrambleParam);
    return event === '333' && sourceParam === null && practiceScramble
      ? timerScrambleHistoryEntry(practiceScramble) : null;
  });
  const [scrambleHist, setScrambleHist] = useState<{ list: TimerScrambleHistoryEntry[]; idx: number }>(
    () => ({ list: [openingPracticeEntry ?? genScramble()], idx: 0 }),
  );
  useEffect(() => {
    if (practiceScrambleParam !== null) void setPracticeScrambleParam(null);
  }, [practiceScrambleParam, setPracticeScrambleParam]);
  // The displayed history belongs to the generator identity that produced its
  // current context. A source/event/config render happens before the reset
  // effect below; fail closed during that render instead of allowing the old
  // non-empty scramble to start under the new settings.
  const scrambleGeneratorAtHistoryResetRef = useRef(genScramble);
  const scrambleSourceCurrentRef = useRef(true);
  scrambleSourceCurrentRef.current = scrambleGeneratorAtHistoryResetRef.current === genScramble;
  // Write-through ref so the nav callbacks read the latest history without a
  // stale closure and without re-creating themselves each push.
  const scrambleHistRef = useRef(scrambleHist);
  const cancelArmForScrambleChangeRef = useRef<() => void>(() => {});
  const applyScrambleHist = useCallback((next: { list: TimerScrambleHistoryEntry[]; idx: number }) => {
    // A source/config/history change creates a different attempt. Cancel every
    // pre-run phase first so a later key/pointer release cannot start the new
    // scramble using the old hold or inspection state.
    if (!multiEnabledRef.current) cancelArmForScrambleChangeRef.current();
    scrambleHistRef.current = next;
    setScrambleHist(next);
  }, []);
  const currentScrambleEntry = scrambleHist.list[scrambleHist.idx] ?? timerScrambleHistoryEntry('');
  const currentScrambleEntryId = currentScrambleEntry.id;
  const scramble = currentScrambleEntry.scramble;
  useEffect(() => {
    if (scramble) assessmentRef.current?.onScramble?.(scramble);
  }, [scramble]);
  const isCurrentEmptyScrambleEntry = useCallback((expectedId: number) => {
    const current = scrambleHistRef.current;
    const entry = current.list[current.idx];
    return entry?.id === expectedId && entry.scramble === '';
  }, []);
  const fillCurrentEmptyScrambleEntry = useCallback((
    expectedId: number,
    value: string,
    wca: WcaDispensedScramble | null = null,
    trainerMeta: TrainerMeta | null = null,
    caseId: string | null = null,
  ) => {
    const current = scrambleHistRef.current;
    const entry = current.list[current.idx];
    if (entry?.id !== expectedId || entry.scramble !== '') return false;
    const list = [...current.list];
    list[current.idx] = { ...entry, scramble: event === 'ivy' ? ivyScrambleForMode(value, ivyMode) : value, trainerMeta, wca, caseId };
    applyScrambleHist({ list, idx: current.idx });
    return true;
  }, [applyScrambleHist, event, ivyMode]);
  const randomRequest = currentScrambleEntry.randomRequest;
  const [ordinaryFailedId, setOrdinaryFailedId] = useState<number | null>(null);
  const [ordinaryRetry, setOrdinaryRetry] = useState(0);
  const ordinaryFailed = ordinaryFailedId === currentScrambleEntryId;
  const ordinaryLoading = Boolean(randomRequest && event !== 'custom' && !scramble && !ordinaryFailed);
  useEffect(() => {
    if (!randomRequest || scramble) return;
    const controller = new AbortController();
    const entryId = currentScrambleEntryId;
    setOrdinaryFailedId(null);
    // The normal cubing worker imports additional chunks outside the timer's
    // service worker scope. Offline, use the self-contained bundled worker.
    const capability = timerScrambleCapability(randomRequest.event);
    const offline = navigator.onLine === false && capability?.kind === 'cubing'
      ? EVENT_TO_CSTIMER[capability.cubingEventId] : undefined;
    const attempt = offline
      ? generateTimerScramble(randomRequest, { generateCubingScramble: () => cstimerWorkerScramble(...offline) })
      : ordinaryRandom.next(randomRequest, controller.signal);
    void attempt.then(result => {
      if (controller.signal.aborted || !isCurrentEmptyScrambleEntry(entryId)
        || scrambleGeneratorAtHistoryResetRef.current !== genScramble) return;
      if (!result.ok) { setOrdinaryFailedId(entryId); return; }
      fillCurrentEmptyScrambleEntry(entryId, result.scramble, null, null,
        result.kind === 'generated' ? result.metadata?.caseId ?? null : null);
    });
    return () => controller.abort();
  }, [randomRequest, scramble, currentScrambleEntryId, ordinaryRetry,
    ordinaryRandom, genScramble, isCurrentEmptyScrambleEntry, fillCurrentEmptyScrambleEntry]);
  // Leaving random for a manual/official/specialist source releases its buffer.
  useEffect(() => { if (!randomRequest) ordinaryRandom.reset(); }, [randomRequest, ordinaryRandom]);
  const seedRequest = currentScrambleEntry.seedRequest;
  const [seedFailedId, setSeedFailedId] = useState<number | null>(null);
  const [seedRetry, setSeedRetry] = useState(0);
  const seedFailed = seedFailedId === currentScrambleEntryId;
  const seedLoading = Boolean(seedRequest && !scramble && !seedFailed);
  useEffect(() => {
    if (!seedRequest || scramble) return;
    const controller = new AbortController();
    const entryId = currentScrambleEntryId;
    setSeedFailedId(null);
    void nextSeededScramble(seedRequest, controller.signal).then(result => {
      if (controller.signal.aborted || !isCurrentEmptyScrambleEntry(entryId)
        || scrambleGeneratorAtHistoryResetRef.current !== genScramble) return;
      commitTimerSeed(seedRequest.ticket);
      fillCurrentEmptyScrambleEntry(entryId, result.scramble, null, null, result.caseId);
    }).catch(() => {
      if (!controller.signal.aborted && isCurrentEmptyScrambleEntry(entryId)) setSeedFailedId(entryId);
    });
    return () => controller.abort();
  }, [seedRequest, currentScrambleEntryId, scramble, seedRetry, genScramble, isCurrentEmptyScrambleEntry, fillCurrentEmptyScrambleEntry]);
  // 「预打乱朝向」只进打乱图,不改打乱正文(同 csTimer:正文保持官方口径,图按你手持的朝向画)。
  const previewScramble = applyOrientationPrefix(
    scramble,
    preScrambleFor(event, settings.preScr, settings.preScrT),
  );

  const [randomOptimalLoading, setRandomOptimalLoading] = useState(false);
  const [randomOptimalFailed, setRandomOptimalFailed] = useState(false);
  const [randomOptimalRetry, setRandomOptimalRetry] = useState(0);
  const [trainerLoading, setTrainerLoading] = useState(false);
  const [trainerMiss, setTrainerMiss] = useState<'empty' | 'rare' | 'error' | null>(null);
  const [trainerRetry, setTrainerRetry] = useState(0);

  // Own the pool lifecycle separately from the current slot: changing history
  // must not abort the background fill, but leaving this exact generation
  // context must immediately cancel its in-flight cloud solve and drop stale rows.
  useEffect(() => {
    const source = randomOptimalSourceRef.current;
    if (!randomOptimalRequested || !source) {
      releaseOptimal333();
      return;
    }
    prefetchOptimal333(source);
    return () => releaseOptimal333();
  }, [randomOptimalRequested, randomOptimalKey]);

  // A dry optimal buffer uses the same empty-history-slot contract as WCA and
  // worker sources. Fill only the still-current empty slot so navigation or a
  // settings change can never overwrite a newer scramble.
  useEffect(() => {
    const source = randomOptimalSourceRef.current;
    if (!randomOptimalRequested || !source || scramble !== '') {
      setRandomOptimalLoading(false);
      setRandomOptimalFailed(false);
      return;
    }
    const entryId = currentScrambleEntryId;
    let cancelled = false;
    setRandomOptimalLoading(true);
    setRandomOptimalFailed(false);
    setTrainerMiss(null);
    void awaitOptimal333(source).then((status) => {
      if (cancelled || !isCurrentEmptyScrambleEntry(entryId)) return;
      if (status === 'error') {
        setRandomOptimalLoading(false);
        setRandomOptimalFailed(true);
        return;
      }
      if (status === 'base-empty' || status === 'base-rare' || status === 'base-error') {
        setRandomOptimalLoading(false);
        setTrainerMiss(status === 'base-empty'
          ? 'empty'
          : status === 'base-rare' ? 'rare' : 'error');
        return;
      }
      if (status !== 'ready') return;
      const optimal = peekOptimal333Result(source);
      if (!optimal) {
        setRandomOptimalLoading(false);
        setRandomOptimalFailed(true);
        return;
      }
      const trainerResult = optimal.context as TimerRandomDifficultyResult | undefined;
      if (fillCurrentEmptyScrambleEntry(
        entryId,
        optimal.scramble,
        null,
        trainerResult ? {
          depth: trainerResult.depth,
          spec: trainerResult.spec,
          state: trainerResult.state,
        } : null,
      )) setRandomOptimalLoading(false);
    });
    return () => { cancelled = true; };
  }, [
    currentScrambleEntryId,
    fillCurrentEmptyScrambleEntry,
    isCurrentEmptyScrambleEntry,
    randomOptimalKey,
    randomOptimalRequested,
    randomOptimalRetry,
    scramble,
  ]);

  // WCA mode: an empty slot means the pool was momentarily dry — fetch a real
  // scramble and fill it in, showing a loading state until it lands. We never
  // substitute a locally generated scramble here: in WCA mode a generated one has
  // no competition source and wouldn't match the chosen difficulty (the exact
  // confusing symptom users hit). If the source is *confirmed* empty (difficulty
  // with no matches / comp lacking the event), show a notice instead.
  useEffect(() => {
    const source = wcaSpecRef.current;
    return () => cancelWcaSource(source);
  }, [wcaSourceSig, settings.scrambleSource]);
  const [scrambleLoading, setScrambleLoading] = useState(false);
  const [wcaSourceEmpty, setWcaSourceEmpty] = useState(false);
  const [wcaSourceFailed, setWcaSourceFailed] = useState(false);
  const [wcaRetry, setWcaRetry] = useState(0);
  useEffect(() => {
    if (scramble !== '' || settings.scrambleSource !== 'wca' || !hasWcaSource(wcaSpecRef.current)) {
      setScrambleLoading(false);
      setWcaSourceEmpty(false);
      setWcaSourceFailed(false);
      return;
    }
    const entryId = currentScrambleEntryId;
    setScrambleLoading(true);
    setWcaSourceEmpty(false);
    setWcaSourceFailed(false);
    // Fetch a real scramble; retry transient failures (cold start / slow query /
    // network) with backoff while staying in the loading state — only a *confirmed*
    // empty source (404) shows the notice, and we never substitute a generated one.
    const sourceSpec = wcaSpecRef.current;
    const retryRun = startWcaScrambleRetry(sourceSpec);
    void retryRun.result.then((outcome) => {
      if (outcome.kind === 'cancelled' || !isCurrentEmptyScrambleEntry(entryId)) return;
      setScrambleLoading(false);
      if (outcome.kind === 'ready') {
        fillCurrentEmptyScrambleEntry(entryId, outcome.value.scramble, outcome.value);
      } else if (outcome.kind === 'confirmed-empty') {
        // 确认无真题(端点 404)→ 显式提示,不伪造生成打乱。
        setWcaSourceEmpty(true);
      } else if (outcome.kind === 'exhausted') {
        setWcaSourceFailed(true);
      }
    });
    return () => retryRun.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentScrambleEntryId,
    fillCurrentEmptyScrambleEntry,
    isCurrentEmptyScrambleEntry,
    scramble,
    settings.scrambleSource,
    wcaRetry,
    wcaSourceSig,
  ]);

  // Exact move-count generation is Worker-only. The history slot owns
  // only the current semantic identity; an A→B→A switch cancels the stale A
  // waiter while the shared per-identity queue may still satisfy the new A.
  const [byStepsLoading, setByStepsLoading] = useState(false);
  const [byStepsFailed, setByStepsFailed] = useState(false);
  const [byStepsRetry, setByStepsRetry] = useState(0);
  useEffect(() => {
    const requestEvent = non222ByStepsEvent ?? (event === '222' && genStepsSig ? '222' : null);
    if (!requestEvent || scramble !== '') {
      setByStepsLoading(false);
      setByStepsFailed(false);
      return;
    }
    const requestSignature = genStepsSig;
    const requestSettings = getSettings();
    if (genByStepsSig(event, requestSettings, mode222) !== requestSignature) return;
    const entryId = currentScrambleEntryId;
    const controller = new AbortController();
    let cancelled = false;
    setByStepsLoading(true);
    setByStepsFailed(false);
    const pending = requestEvent === '222'
      ? nextCube222ByStepsScramble(requestSettings, mode222, controller.signal)
      : nextWebNon222ByStepsScramble(requestEvent, requestSettings, controller.signal);
    void pending.then((generated) => {
      if (cancelled || !isCurrentEmptyScrambleEntry(entryId)) return;
      setByStepsLoading(false);
      if (!generated) {
        setByStepsFailed(true);
        return;
      }
      if (genByStepsSig(event, getSettings(), mode222) !== requestSignature) return;
      fillCurrentEmptyScrambleEntry(entryId, generated);
    }).catch(() => {
      if (!cancelled && isCurrentEmptyScrambleEntry(entryId)) {
        setByStepsLoading(false);
        setByStepsFailed(true);
      }
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    byStepsRetry,
    currentScrambleEntryId,
    event,
    fillCurrentEmptyScrambleEntry,
    genStepsSig,
    isCurrentEmptyScrambleEntry,
    mode222,
    non222ByStepsEvent,
    scramble,
  ]);

  // 后台 worker 打乱(共享二阶专项 provider / csTimer 的 FTO、二阶五魔等):
  // 与 WCA 真题一样是异步的 ——
  // 队列干了就先出 '',这里补上；共享二阶队列按语义 type 隔离,csTimer 队列按 key + length
  // 隔离,专项之间不会串题。
  // 期间显示转圈(而不是掉进 '—' 或退化成三阶打乱)。队列已有货时只做后台预取,不动当前打乱。
  // 手动输入模式例外:那里的 '' 表示「队列是空的,去粘贴打乱」(strip 有对应提示),
  // 不是「还在生成」—— 塞一条生成打乱进去会把提示吞掉。
  const [cstimerLoading, setCstimerLoading] = useState(false);
  const [cstimerFailed, setCstimerFailed] = useState(false);
  const [cstimerRetry, setCstimerRetry] = useState(0);
  useEffect(() => {
    // 枫叶/齿轮启用精确难度后由完整图生成，不再启动 csTimer Worker 补位；尤其 0 步的
    // 恒等打乱也不能被当成「Worker 尚未返回」。
    const special = special222TypeRef.current;
    if (settings.syncSeed || !special || settings.scrambleSource === 'manual' || genStepsSig) {
      setCstimerLoading(false);
      setCstimerFailed(false);
      return;
    }
    prefetchCube222SpecialScramble(special);
    if (scramble !== '') { setCstimerLoading(false); setCstimerFailed(false); return; }
    const entryId = currentScrambleEntryId;
    let cancelled = false;
    const waiter = new AbortController();
    setCstimerLoading(true);
    setCstimerFailed(false);
    const pending = nextCube222SpecialScramble(special, waiter.signal);
    void pending.then((real) => {
      if (cancelled || !isCurrentEmptyScrambleEntry(entryId)) return;
      setCstimerLoading(false);
      if (!real) { setCstimerFailed(true); return; }
      fillCurrentEmptyScrambleEntry(entryId, real);
    }).catch(() => {
      if (!cancelled && isCurrentEmptyScrambleEntry(entryId)) {
        setCstimerLoading(false);
        setCstimerFailed(true);
      }
    });
    return () => {
      cancelled = true;
      waiter.abort();
    };
  }, [
    cstimerRetry,
    currentScrambleEntryId,
    event,
    fillCurrentEmptyScrambleEntry,
    genStepsSig,
    isCurrentEmptyScrambleEntry,
    scramble,
    settings.scrambleSource,
    special222Sig,
    type222,
  ]);

  // 「按难度生成」:状态采样在 worker(冷启建表 0.3~10s),打乱文本由 min2phase 现算 —— 首条要等,
  // 之后队列已预热。'' = 还在生成(转圈)。**取不到分两种**:worker 证明了这个窗口没有任何状态
  // (empty)才说「生成不出来」;只是没在预算内找到(rare)说的是「太稀有」并且可以再试 ——
  // 冷启建表被算成「不存在」正是之前那条假提示的来源。绝不塞一条别的难度的打乱冒充。
  // 「再试一次」靠 trainerRetry 重跑下面那个 effect —— 重试不改 spec,不进依赖就不会重新 await。
  useEffect(() => {
    const spec = trainerSpecRef.current;
    // 难度关了 / 不适用:放掉缓冲,否则上一个 spec 的 awaitTrainer 永远不会落地。
    if (!spec) { releaseTrainer(); setTrainerLoading(false); setTrainerMiss(null); return; }
    // 最优打乱的 generateBase 已独占同一个 trainer pool；不能再让第二个
    // consumer 抢走未优化的题并写进当前槽。
    if (randomOptimalRequested) { setTrainerLoading(false); setTrainerMiss(null); return; }
    prefetchTrainer(spec);
    if (scramble !== '') { setTrainerLoading(false); setTrainerMiss(null); return; }
    const entryId = currentScrambleEntryId;
    let cancelled = false;
    setTrainerLoading(true);
    setTrainerMiss(null);
    void awaitTrainer(spec).then((status) => {
      if (cancelled || !isCurrentEmptyScrambleEntry(entryId)) return;
      setTrainerLoading(false);
      if (status === 'empty' || status === 'rare' || status === 'error') {
        setTrainerMiss(status);
        return;
      }
      if (status !== 'ready') return;
      const result = peekTrainerResult(spec);
      if (!result) return;
      fillCurrentEmptyScrambleEntry(entryId, result.scramble, null, {
        depth: result.depth,
        spec: result.spec,
        state: result.state,
      });
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentScrambleEntryId,
    fillCurrentEmptyScrambleEntry,
    isCurrentEmptyScrambleEntry,
    randomOptimalRequested,
    scramble,
    trainerRetry,
    trainerSigVal,
  ]);

  const attemptCanStart = isPllChain ? pllChain.ready : timerCanStartAttempt({
    availability: assessment?.blocked || ordinaryLoading || seedLoading || randomOptimalLoading || scrambleLoading || cstimerLoading
      || trainerLoading || byStepsLoading
      ? 'loading'
      : ordinaryFailed || seedFailed || randomOptimalFailed || byStepsFailed || cstimerFailed || trainerMiss !== null
        || wcaSourceEmpty || wcaSourceFailed
        ? 'unavailable'
        : 'ready',
    emptyScrambleAllowed: timerScrambleAllowsEmptySlot(event, settings.scrambleSource),
    scramble,
    sourceMatches: scrambleGeneratorAtHistoryResetRef.current === genScramble,
  });
  const anyModalOpenRef = useRef(false);
  const attemptCanStartRef = useRef(attemptCanStart);
  attemptCanStartRef.current = attemptCanStart;

  // Warm the WCA pool ahead of demand (on source change / when mode turns on).
  useEffect(() => {
    if (settings.scrambleSource === 'wca') prefetchWca(wcaSpecRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.scrambleSource, wcaSourceSig]);
  // WCA mode: source of the current real scramble (comp / event / round / group),
  // shown under the strip the same way the landing page's RecentScrambles does.
  // Flag + comp name need the lazily-loaded comp index; bump flagVer when it lands.
  const flagVer = useFlagData(settings.scrambleSource === 'wca' && 'competitions');
  const wcaSource = settings.scrambleSource === 'wca'
    && currentScrambleEntry.scrambleSource === null
    && !scrambleLoading
    ? wcaMetaFor(currentScrambleEntry.wca ?? scramble)
    : null;
  // 稀有筛选(如 8 步双色十字,全库仅 2 条)下真题总数是确切已知的(见 wca_pool 的封闭集)——
  // 从第一条起就显示「已练 n/N」,让用户一眼知道池子有多小;练满 N 条后转成「已全部练过」,
  // 明确告知之后是重复出题,免得以为出题坏了。常见档总数未知 → 返回 null,整块不渲染。
  // 随 scramble 变化重算即可(每出一条都会重渲染),不需要额外的订阅/状态。
  const poolRun = settings.scrambleSource === 'wca'
    && currentScrambleEntry.scrambleSource === null
    && !scrambleLoading
    ? wcaPoolProgress(wcaSpec)
    : null;
  // 开了「最优打乱」但这条是回退的原打乱(该难度档无最优等态)→ 在打乱右侧标「非最优」。
  const wcaNonOptimal = wcaOptimalOn && !!wcaSource?.nonOptimal;
  const wcaSrcDisplay = useMemo(() => {
    if (!wcaSource) return null;
    return {
      ci: wcaSource.ci,
      iso2: compFlagIso2(wcaSource.ci),
      name: localizeCompName(wcaSource.ci, wcaSource.cn, isZh),
      event: wcaSource.e,
      meta: compSourceLine(wcaSource.r, wcaSource.g, wcaSource.n, isZh, !!wcaSource.x),
    };
    // flagVer: re-derive flag + localized name once the comp index loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wcaSource, isZh, flagVer]);

  // ── 打卡:当前真实打乱的公开标记(谁做过这条打乱,纯展示)──────────
  // 标记由「做完自动打卡」负责(下方 effect);这里只读 + 弹层看名单。
  // 列表按 markKey 缓存(同会话内重看同一条不重拉)。
  const [marksCache, setMarksCache] = useState<Record<string, { count: number; marks: ScrambleMark[] }>>({});
  const curMarkKey = wcaSource ? markKey(wcaSource) : null;
  const curMarks = curMarkKey ? marksCache[curMarkKey] : undefined;
  // 所有权键(与服务端一致):非 WCA 账号的标记也能正确认出「已标记」,避免重复标记。
  const myKey = authUser ? computeOwnerKey(authUser.uid, authUser.wcaId) : '';
  const myMark = !!(myKey && curMarks?.marks.some((m) => m.wcaId === myKey));

  useEffect(() => {
    if (!wcaSource || !curMarkKey) return;
    if (marksCache[curMarkKey]) return;
    const key = curMarkKey, src = wcaSource;
    // 轻微防抖:快速连点「换打乱」时不为路过的打乱发请求。
    const t = window.setTimeout(() => {
      fetchMarks(src)
        .then((d) => setMarksCache((cur) => ({ ...cur, [key]: d })))
        .catch(() => { /* 读失败静默,chip 显示「标记」兜底 */ });
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curMarkKey]);

  // 做完一把真实打乱(非 DNF、已登录)后自动打卡 + 同步成绩。
  //   开关开(默认):无论标没标记都 upsert —— 省去每把手动点「标记已做」。
  //   开关关:只把成绩回填到「已经标记过」的打乱,不自动新建公开记录。
  const publishMark = useCallback((s: Solve) => {
    if (testing || !authUser) return;
    const meta = s.scrambleSource
      ? s.scrambleSource.kind === 'wca'
        ? wcaMetaForSlot(s.scrambleSource.identity)
        : null
      : wcaMetaFor(s.scramble);
    if (!meta) return;
    const key = markKey(meta);
    const ownerAtCompletion = myKey;
    void (async () => {
      const writeMode = timerWcaScrambleMarkWriteMode({
        penalty: s.penalty,
        signedIn: true,
        enabled: settings.autoMarkWcaScramble,
      });
      if (!writeMode) return;

      // The write helpers read the current JWT, so verify that it still belongs
      // to the solve's captured owner before either upsert or update-only.
      const currentUser = getAuthUser();
      if (!currentUser || computeOwnerKey(currentUser.uid, currentUser.wcaId) !== ownerAtCompletion) {
        return;
      }
      const timeCs = markTimeCs(s);
      const updated = writeMode === 'upsert'
        ? (await addMark(meta, timeCs, authUser.country || ''), true)
        : await updateMarkIfExists(meta, timeCs, authUser.country || '');
      if (!updated) return;
      const refreshed = await fetchMarks(meta);
      setMarksCache((cur) => ({ ...cur, [key]: refreshed }));
    })().catch(() => { /* 网络失败静默,下次成绩变更再试 */ });
  }, [authUser, myKey, settings.autoMarkWcaScramble, testing]);
  const markOnCommit = useWcaMarkOnCommit(solves, myKey, publishMark);
  const appendPracticeSolve = useCallback((solve: Solve) => {
    markOnCommit(solve.id);
    setByEvent(prev => ({ ...prev, [solve.event]: [...(prev[solve.event] ?? []), solve] }));
  }, [markOnCommit]);

  const nextScramble = useCallback(() => {
    if (assessmentRef.current?.lesson || assessmentRef.current?.competition) return;
    if (multiEnabledRef.current && !multiTrainingRef.current?.snapshot().scrambleId) return;
    const cur = scrambleHistRef.current;
    applyScrambleHist((multiEnabledRef.current ? null : histForward(cur)) ?? histPush(cur, genScramble()));
  }, [genScramble, applyScrambleHist]);

  /** Load a past solve's scramble. Pushed onto the history rather than
   *  replacing the current one, so the arrows still walk back to where the
   *  user was. */
  const useScramble = useCallback((text: string) => {
    const t = (text ?? '').trim();
    if (!t) return;
    applyScrambleHist(histPush(scrambleHistRef.current, timerScrambleHistoryEntry(t)));
  }, [applyScrambleHist]);

  const useReconTestScramble = useCallback((source: ReconTestSource) => {
    if (multiEnabledRef.current || !bluetoothCubeRef.current?.status.connected
      || (phaseRef.current !== 'idle' && phaseRef.current !== 'stopped')) return false;
    applyScrambleHist(histPush(scrambleHistRef.current,
      timerScrambleHistoryEntry(source.scramble.trim(), null, null, reconTestScrambleSource(source.id, source.sourceHash))));
    return true;
  }, [applyScrambleHist]);

  const prevScramble = useCallback(() => {
    if (assessmentRef.current?.lesson || assessmentRef.current?.competition) return;
    if (multiEnabledRef.current) return;
    const back = histBack(scrambleHistRef.current);
    if (back) applyScrambleHist(back);
  }, [applyScrambleHist]);

  // Reset history when the generation context changes. Skip the very first
  // mount run — the lazy initializer already produced the opening scramble.
  const scrambleResetRef = useRef(true);
  useEffect(() => {
    if (scrambleResetRef.current) { scrambleResetRef.current = false; return; }
    // Seeded generation owns a separate worker; main-thread solver readiness
    // must not discard a displayed ticket and consume another index on reload.
    if (getSettings().syncSeed && scrambleGeneratorAtHistoryResetRef.current === genScramble) return;
    scrambleGeneratorAtHistoryResetRef.current = genScramble;
    const history = scrambleHistRef.current;
    // Generator settings and pools can settle after opening the link. Keep the
    // imported attempt current until the user moves on or changes event/source.
    if (!competition && openingPracticeEntry && event === '333' && sourceParam === null
      && history.list[history.idx]?.id === openingPracticeEntry.id) return;
    applyScrambleHist({ list: [genScramble()], idx: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genScramble]);

  // ── Solve recording ─────────────────────────────────────────────
  const [practicePenalty, setLastPenalty] = useState<Penalty | null>(null);
  const lastPenalty = testing ? solves.at(-1)?.penalty ?? null : practicePenalty;
  // Generic undo/info toast for swipe-delete etc.
  type InfoToastPayload = { msg: string; undo?: () => void };
  const infoToastSequenceRef = useRef(0);
  const [infoToast, setInfoToastState] = useState<(InfoToastPayload & { sequence: number }) | null>(null);
  const setInfoToast = useCallback((next: InfoToastPayload | null) => {
    setInfoToastState(next ? { ...next, sequence: ++infoToastSequenceRef.current } : null);
  }, []);
  const byEventRef = useRef(byEvent);
  useEffect(() => { byEventRef.current = byEvent; }, [byEvent]);
  const scrambleAtStartRef = useRef<string>(scramble);
  const wcaAtStartRef = useRef<WcaDispensedScramble | null>(currentScrambleEntry.wca);
  const scrambleSourceAtStartRef = useRef<TimerScrambleSourceSnapshot | null>(
    currentScrambleEntry.scrambleSource,
  );
  const eventAtStartRef = useRef<EventId>(event);
  const caseIdAtStartRef = useRef<string | null>(null);
  const smartCubeAttemptProducerRef = useRef(new SmartCubeAttemptProducer());
  const abortingSmartCubeRef = useRef(false);
  const { solve: liveSolve, publish: publishLiveSolve, clear: clearLiveSolve } = useLiveSmartCubeAttempt(
    smartCubeAttemptProducerRef.current, () => phaseSnapshotRef.current === 'running'
      ? { startedAt: attemptStartedAtRef.current, event: eventAtStartRef.current, scramble: scrambleAtStartRef.current }
      : null, settings.liveSolutionAnalysis && !isPllChain);
  const [liveStageTarget, setLiveStageTarget] = useState<HTMLDivElement | null>(null);
  const autoRecapDismissGestureRef = useRef(new AutoRecapDismissGesture());
  const autoRecapInputBlockedRef = useRef(false);
  /** The smart cube connected when the attempt STARTED. Snapshotted with the
   *  other at-start refs so a mid-solve disconnect can't erase who solved it. */

  const multiStageActive = settings.multiStage && timerSupportsStageSplits(event);
  const bldMemoActive = settings.bldMemo && isBldEvent(event);
  const [attemptSplitState, setAttemptSplitState] = useState<TimerAttemptSplitState>({ stages: {} });
  const [attemptSplitRecorder] = useState(() => new TimerAttemptSplitRecorder(setAttemptSplitState));
  const attemptStartedAtRef = useRef(0);
  const liveCompletionRef = useRef<TimerLiveCompletion | null>(null);
  const [runningClock] = useState(createRunningClock);

  const [videoReview, setVideoReview] = useQueryState('video', parseAsBoolean.withDefault(false));
  const [reviewScramble] = useQueryState('scramble', parseAsString);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraMounted, setCameraMounted] = useState(false);
  const bluetoothCubeRef = useRef<typeof bluetoothCube | null>(null);
  const cameraSupportedEvent = event === '333' || event === '333oh';
  const timedCameraAllowed = !testing && isAdmin && !douyin && !multiEnabled && cameraSupportedEvent;
  const [simulationFile, setSimulationFile] = useState<File>();
  const simulationFileInput = useRef<HTMLInputElement>(null);
  const simulationAttempt = useRef(false);
  const syncedCameraAttempt = useRef(false);
  const [simulationResult, setSimulationResult] = useState<{ solve: Solve; fileRecovery?: boolean; liveMessage?: string }>();
  const { attach: attachCamera, connect: connectCamera, simulate: simulateCamera, cancelConnect: cancelCameraConnect, start: startCameraCapture, stop: stopCameraCapture, cancel: cancelCameraCapture, waiting: cameraWaiting, workspace: cameraWorkspace, recovery: cameraRecovery, latestMovie, capturing: cameraCapturing, isPending: isCameraPending } =
    useCameraTimerCapture(result => {
      const { id, event, simulated, fileRecovery, liveMessage } = result;
      const patch = cameraTimerSolvePatch(result);
      if (simulated) {
        setSimulationResult(current => current?.solve.id === id
          ? { solve: { ...current.solve, ...patch }, fileRecovery, liveMessage } : current);
        return;
      }
      updateInactiveTimerSolve(event, id, patch);
      setByEvent(current => {
        const solves = current[event];
        return solves?.some(item => item.id === id)
          ? { ...current, [event]: solves.map(item => item.id === id ? { ...item, ...patch } : item) }
          : current;
      });
    }, timerLanguage);
  const closeCamera = useCallback(() => {
    cancelCameraCapture();
    cancelCameraConnect();
    setCameraOpen(false);
    setSimulationFile(undefined);
  }, [cancelCameraCapture, cancelCameraConnect]);

  const recordSolve = useCallback((res: SolveResult) => {
    const ev = eventAtStartRef.current;
    const { bld, stages } = attemptSplitRecorder.finish(res.timeMs);
    const solve = makeSolve({
      timeMs: res.timeMs,
      scramble: scrambleAtStartRef.current,
      event: ev,
      penalty: res.autoPenalty,
    });
    if (wcaAtStartRef.current?.slot) {
      solve.scrambleSource = { kind: 'wca', identity: wcaAtStartRef.current.slot };
    } else if (scrambleSourceAtStartRef.current) {
      solve.scrambleSource = scrambleSourceAtStartRef.current;
    }
    if (stages) solve.stages = stages;
    if (bld) solve.bld = bld;
    if (caseIdAtStartRef.current) solve.caseId = caseIdAtStartRef.current;
    if (res.trainingStartMode) solve.trainingStartMode = res.trainingStartMode;
    Object.assign(solve, smartCubeAttemptProducerRef.current.finishSolveFields(solve));
    const cameraId = stopCameraCapture(ev, res.timeMs);
    if (cameraId) {
      solve.id = cameraId;
      solve.videoReconstruction = 'pending';
    } else if (syncedCameraAttempt.current) {
      solve.videoReconstruction = 'failed';
    }
    if (simulationAttempt.current) {
      solve.videoReconstruction ??= 'failed';
      setSimulationResult({ solve });
      setRecapId(solve.id);
      setPanelTab(null);
      if (!isDesktop) setModalSolve({ s: solve, idx: 0, autoRecap: true, simulated: true });
      return;
    }
    const test = assessmentRef.current;
    if (test) {
      if (test.blocked) return;
      if (test.competition) {
        if (ev === test.competition.event) test.onSolve({ ...solve, inspectionMs: Math.round(res.inspectionMs) });
        return;
      }
      if (test.lesson) {
        const run = test.lesson.sensor?.snapshot();
        if (run?.status === 'solved') test.lesson.onFinish(run.trace);
        else if (!cubeStartedRef.current && !abortingSmartCubeRef.current) test.onSolve(solve);
        return;
      }
      const count = test.assessmentRound?.count ?? 5;
      if (test.solves.length >= count || ev !== (test.assessmentRound?.event ?? '333')) return;
      test.onSolve(solve);
      if (test.solves.length + 1 < count) nextScramble();
      return;
    }
    if (ev === 'pll-chain') pllChainRef.current.finish(solve);
    reconstructionAnalyzer.handoff(`live-${attemptStartedAtRef.current}`, solve.id);
    // Inspection actually used (0 when inspection was off / never entered).
    if (res.inspectionMs > 0) solve.inspectionMs = Math.round(res.inspectionMs);
    liveCompletionRef.current = { context: getActiveSessionId(), solve };

    // 破纪录(单次/Ao5/Ao12)时桌宠开心一下;不再弹横幅,纪录改在统计面板用 PR 标体现。
    {
      const before = byEventRef.current[ev] ?? [];
      const after = [...before, solve];
      const isNew = (b: number | null, a: number | null): boolean =>
        a !== null && Number.isFinite(a) && (b === null || !Number.isFinite(b) || a < b);
      // MBLD ranks by points first and only then by time (WCA 9f12c), so
      // "smaller number is better" is simply the wrong comparison for it —
      // a slower 11/13 beats a faster 5/6. Averages aren't shown for MBLD.
      const newSingle = ev === '333mbld'
        ? (() => {
            const b = bestMbldSolve(before);
            const a = bestMbldSolve(after);
            return a !== null && (b === null || compareMbld(a, b) < 0);
          })()
        : isNew(bestSingle(before, ev), bestSingle(after, ev));
      if (newSingle
        || (ev !== '333mbld' && (isNew(bestAverageOfN(before, 12), bestAverageOfN(after, 12))
          || isNew(bestAverageOfN(before, 5), bestAverageOfN(after, 5))))) {
        petReact('happy');
      }
    }

    const solveIndex = (byEventRef.current[ev] ?? []).length;
    appendPracticeSolve(solve);
    trackFeatureUse('timer_solve');
    submitTimerTrainingEvidence(trainingDestinationRef.current, solve);
    // 桌面在右栏展开复盘；窄屏直接进入整屏详情。两者共用 shouldAutoRecap，
    // 没有动作流或关闭开关时都不主动打断下一把流程。
    const showRecap = ev !== 'pll-chain' && !multiEnabledRef.current && !abortingSmartCubeRef.current &&
      (shouldAutoRecap(solve, { autoRecap: settings.autoRecap }) || !!cameraId && settings.autoRecap);
    autoRecapDismissGestureRef.current.reset();
    autoRecapInputBlockedRef.current = false;
    setRecapId(showRecap ? solve.id : null);
    if (showRecap && !isDesktop) {
      autoRecapInputBlockedRef.current = true;
      setModalSolve({ s: solve, idx: solveIndex, autoRecap: true });
    }
    const showSolution = !cameraId && ev !== 'pll-chain' && !multiEnabledRef.current && !abortingSmartCubeRef.current && settings.autoOpenSolution && Boolean(solve.device && solve.moves?.length);
    if (showRecap || showSolution) setPanelTab(null);
    if (showSolution) setSolverOpenRequest((value) => value + 1);
    if (res.autoPenalty === 'DNF') petReact('error');
    if (!multiEnabledRef.current) nextScramble();
  }, [appendPracticeSolve, attemptSplitRecorder, isDesktop, nextScramble, settings.autoOpenSolution, settings.precision, settings.autoRecap, stopCameraCapture]);

  const externalTimerActiveRef = useRef(false);
  const externalTimerOwnerRef = useRef<ExternalTimerInput | null>(null);
  const trainingTimingMode = () => !externalTimerActiveRef.current && externalTimerOwnerRef.current === null
    && (isPllChain || timerSupportsTrainingTiming(event))
    && bluetoothCubeRef.current?.status.connected ? isPllChain ? 'first-turn' as const : getSettings().trainingStartMode : undefined;
  const trainingTimingModeRef = useRef(trainingTimingMode);
  trainingTimingModeRef.current = trainingTimingMode;
  const competitionVoice = competition?.voice;
  const roundSound = useMemo(() => competitionVoice === undefined ? undefined : createTimerSound(() => {
    const prefs = getSettings();
    return {
      ...prefs,
      soundsEnabled: competitionVoice || prefs.soundsEnabled,
      voiceInspection: !competitionVoice ? 'none' : prefs.voiceInspection !== 'none'
        ? prefs.voiceInspection : timerLanguage === 'zh' ? 'zh-female' : 'en-female',
    };
  }), [competitionVoice, timerLanguage]);
  useEffect(() => () => roundSound?.dispose(), [roundSound]);
  const timer = useTimer(recordSolve, (startedAtMs, cubeStart) => {
    const history = scrambleHistRef.current;
    const entry = multiEnabledRef.current ? multiTrainingRef.current?.active()?.context?.entry
      : history.list[history.idx];
    if (entry) {
      scrambleAtStartRef.current = supportsSmartCube && bluetoothCubeRef.current?.status.connected
        ? timerSmartCubeAttemptScramble(event, entry.scramble, getSettings().preScrT)
        : entry.scramble;
      wcaAtStartRef.current = entry.wca;
      scrambleSourceAtStartRef.current = entry.scrambleSource;
      caseIdAtStartRef.current = entry.caseId
        ?? (!multiEnabledRef.current && timerTracksTrainerCase(event) ? getLastPickedCase(event as TrainerKind) : null);
    }
    eventAtStartRef.current = event;
    simulationAttempt.current = !!simulationFile;
    syncedCameraAttempt.current = cameraOpen && timedCameraAllowed;
    if (syncedCameraAttempt.current) {
      if (simulationFile && getSettings().scrambleSource !== 'manual') scrambleAtStartRef.current = '';
      startCameraCapture(scrambleAtStartRef.current, startedAtMs, simulationFile);
    }
    attemptStartedAtRef.current = startedAtMs;
    liveCompletionRef.current = null;
    attemptSplitRecorder.begin({
      bldMemo: settings.bldMemo && isBldEvent(eventAtStartRef.current),
      multiStage: settings.multiStage && timerSupportsStageSplits(eventAtStartRef.current),
    });
    const btCube = bluetoothCubeRef.current;
    const bt = btCube?.status;
    if (isPllChain) {
      const liveFaces = !startingFromCubeMoveRef.current && bt?.connected ? btCube?.getFaces() : null;
      const currentFacelets = liveFaces ? toFaceletString(liveFaces) : btCube?.facelets;
      pllChainRef.current.begin(
        !!bt?.connected,
        resolvePllChainOrigin({
          connected: !!bt?.connected,
          startedByCubeMove: startingFromCubeMoveRef.current,
          beforeMoveFacelets: pllChainOriginRef.current,
          currentFacelets,
        }),
      );
    }
    gyroStartRef.current = startedAtMs;
    // begin resets both streams; later start handlers must preserve this recording.
    smartCubeAttemptProducerRef.current.begin(startedAtMs, bt?.connected
      ? { model: bt.brand, name: bt.deviceName }
      : undefined, settings.recordGyro && bt?.connected && scrambleGyroRef.current && gyroQuatRef.current
      ? { reference: scrambleGyroRef.current, initial: gyroQuatRef.current,
        orientation: timerSmartCubeTrainingOrientation(event, getSettings().preScrT) }
      : undefined, cubeStart);
    clearLiveSolve();
  }, () => ({
    trainingStartMode: trainingTimingModeRef.current(),
    ...(guided && { inspectionSec: guidedInspection(), holdMs: settings.holdMs }),
  }), roundSound, runningClock.update);
  useEffect(() => {
    if (timer.phase === 'idle') cancelCameraCapture();
  }, [timer.phase, cancelCameraCapture]);
  useEffect(() => {
    if (cameraOpen && !timedCameraAllowed) {
      if (simulationFile && timer.snapshot().phase === 'running') timer.reset();
      closeCamera();
    }
  }, [cameraOpen, simulationFile, timedCameraAllowed, closeCamera, timer.reset, timer.snapshot]);
  cancelArmForScrambleChangeRef.current = timer.cancelArm;

  // Set when the smart cube started this attempt. That path has already done
  // the bookkeeping below — at the true start instant, with the turn that
  // started the clock already in the shared move recorder — so redoing it here would throw
  // away the solve's first move.
  const cubeStartedRef = useRef(false);
  useEffect(() => {
    if (timer.phase !== 'running' && !multiEnabledRef.current) {
      cubeStartedRef.current = false;
      scrambleAtStartRef.current = scramble;
      wcaAtStartRef.current = currentScrambleEntry.wca;
      scrambleSourceAtStartRef.current = currentScrambleEntry.scrambleSource;
      eventAtStartRef.current = event;
      caseIdAtStartRef.current = currentScrambleEntry.caseId
        ?? (timerTracksTrainerCase(event) ? getLastPickedCase(event as TrainerKind) : null);
    }
  }, [
    timer.phase,
    scramble,
    event,
    currentScrambleEntry.caseId,
    currentScrambleEntry.scrambleSource,
    currentScrambleEntry.wca,
  ]);

  // ── Bluetooth smart cube ────────────────────────────────────────
  useTimerSync({
    uid: testing ? undefined : authUser?.uid,
    exchange: exchangeTimerEntries,
    read: async () => { await flushTimerWrites(); return currentTimerDatabase(); },
    merge: async (entries,valid) => {
      if (await mergeSyncedTimerData(db => mergeTimerEntries(db,entries),valid)) reloadActiveSession();
    },
  });
  // A stopped result belongs to the event that produced it. The history
  // already switches by event, so reset the readout on menu and URL changes.
  const previousEvent = useRef(event);
  useLayoutEffect(() => {
    if (previousEvent.current === event) return;
    previousEvent.current = event;
    if (guided || timer.snapshot().phase === 'running') return;
    timer.reset();
    liveCompletionRef.current = null;
    setLastPenalty(null);
  }, [event, guided, timer.reset, timer.snapshot]);
  const phaseSnapshotRef = useRef(timer.phase);
  useLayoutEffect(() => {
    phaseSnapshotRef.current = timer.phase;
    // Manual entries may follow the timed solve. Reconcile against its ID,
    // never the last row or the elapsed time (both can be ambiguous).
    if (testing) return;
    const completed = liveCompletionRef.current;
    if (!completed || timer.phase === 'idle') {
      liveCompletionRef.current = null;
      setLastPenalty(null);
      return;
    }
    const newest = solves.at(-1);
    const current = completed.context === activeSessionId && completed.solve.event === event
      ? newest?.id === completed.solve.id ? newest : solves.find(row => row.id === completed.solve.id)
      : undefined;
    if (current) {
      liveCompletionRef.current = { context: activeSessionId, solve: current };
      setLastPenalty(current.penalty);
    } else if (timer.phase === 'stopped') {
      liveCompletionRef.current = null;
      setLastPenalty(null);
      timer.reset();
      phaseSnapshotRef.current = 'idle';
    }
  }, [activeSessionId, event, solves, testing, timer.phase, timer.reset]);
  useLayoutEffect(() => {
    if (assignedRound === undefined) return;
    timer.reset();
    phaseSnapshotRef.current = 'idle';
    cubeStartedRef.current = false;
  }, [assignedRound, timer.reset]);
  useLayoutEffect(() => {
    assessmentRef.current?.competition?.onActiveChange(timer.phase !== 'idle' && timer.phase !== 'stopped');
    assessmentRef.current?.lesson?.onActiveChange(timer.phase !== 'idle' && timer.phase !== 'stopped');
  }, [timer.phase]);
  // A BLE reconnect must not take over a hold, inspection or solve that
  // started on the ordinary timing surface while the cube was offline.
  const ordinaryLessonActive = !!lesson && !cubeStartedRef.current && timer.phase !== 'idle' && timer.phase !== 'stopped';
  const smartCubeInputBlocked = useCallback(() => Boolean(
    assessmentRef.current?.lesson?.smartCubeOnly || multiEnabledRef.current || (supportsSmartCube && !ordinaryLessonActive
      && bluetoothCubeRef.current?.status.connected
      && (lesson || timerSmartCubeStartsAttemptOnTurn(event) || phaseSnapshotRef.current === 'running'))
      || cubeStartedRef.current
  ), [supportsSmartCube, ordinaryLessonActive, event, lesson]);
  const onPressDown = useCallback((withWarmup = false): boolean => {
    if (manualEntryOnly || assessmentRef.current?.lesson?.smartCubeOnly) return false;
    if (assessmentRef.current?.competition && assessmentRef.current.blocked) return false;
    if (externalTimerActiveRef.current || layoutEditingRef.current) return false;
    if (simulationFile && phaseSnapshotRef.current !== 'running' &&
      (!timedCameraAllowed || cameraWaiting || !cameraWorkspace?.getSnapshot().timerReady)) return false;
    if (isPllChain && bluetoothCubeRef.current?.status.connected) {
      if (!attemptCanStartRef.current || !timingOn()
        || !['idle', 'stopped'].includes(phaseSnapshotRef.current)) return false;
      if (withWarmup) warmupSound();
      const armed = timer.armFromCube();
      if (armed) phaseSnapshotRef.current = 'ready';
      return armed;
    }
    if (trainingTimingModeRef.current() === 'manual') {
      const guidance = multiEnabledRef.current ? multiTrainingRef.current?.active()?.guidance : smartCubeSoloController.getGuidanceSnapshot();
      if (!timingOn() || (!multiEnabledRef.current && !attemptCanStartRef.current)
        || guidance?.match !== true) return false;
      if (withWarmup) warmupSound();
      const armed = timer.armFromCube();
      if (armed) phaseSnapshotRef.current = 'inspecting';
      return armed;
    }
    if (!timerCanHandleAttemptPress(
      phaseSnapshotRef.current,
      attemptCanStartRef.current,
      smartCubeInputBlocked(),
    )) return false;
    if (withWarmup) warmupSound();
    timer.onPressDown();
    return true;
  }, [manualEntryOnly, isPllChain, timingOn, smartCubeInputBlocked, timer.onPressDown, timer.armFromCube, simulationFile, timedCameraAllowed, cameraWaiting, cameraWorkspace]);
  const onPressUp = useCallback((): boolean => {
    if (externalTimerActiveRef.current || layoutEditingRef.current || smartCubeInputBlocked()) return false;
    if (!multiEnabledRef.current && !attemptCanStartRef.current && phaseSnapshotRef.current !== 'running') {
      timer.cancelArm();
      return false;
    }
    timer.onPressUp();
    return true;
  }, [smartCubeInputBlocked, timer.cancelArm, timer.onPressUp]);
  const bluetoothSubscribersRef = useRef<Set<(m: string, ts: number, metadata?: CubeMoveMetadata) => void>>(new Set());

  const [macPrompt, setMacPrompt] = useState<{ deviceName: string; isWrongKey?: boolean } | null>(null);
  const macResolverRef = useRef<((m: string | null) => void) | null>(null);
  const requestMac = useCallback((deviceName: string, isWrongKey?: boolean) => new Promise<string | null>((resolve) => {
    macResolverRef.current = resolve;
    setMacPrompt({ deviceName, isWrongKey });
  }), []);
  const resolveMac = useCallback((mac: string | null) => {
    macResolverRef.current?.(mac);
    macResolverRef.current = null;
    setMacPrompt(null);
  }, []);

  // ── Orientation (gyroscope) ─────────────────────────────────────
  // The sample rate is 20-50 Hz and the only consumer is the 3D view's frame
  // loop, so the value lives in a ref: putting it in state would re-render this
  // entire shell at gyro cadence for a number nothing here reads.
  const gyroQuatRef = useRef<Quat | null>(null);
  const scrambleGyroRef = useRef<Quat | null>(null);
  const reviewCube = useMemo(() => {
    const device = bluetoothCubeRef.current?.status;
    return videoReview && device?.connected && (event === '333' || event === '333oh')
      ? new ReviewCubeCapture({ model: device.brand, name: device.deviceName }, event, scrambleGyroRef.current ?? undefined) : undefined;
  }, [videoReview, event]);
  const [calibrateNonce, setCalibrateNonce] = useState(0);
  const [cubeCalibrateTokens, setCubeCalibrateTokens] = useState<Record<string, number>>({});
  const calibrationReferenceRef = useRef<Quat | null>(null);
  const resetSmartCubeOrientation = (cubeId = activeCubeIdRef.current) => {
    const active = cubeId === activeCubeIdRef.current;
    const gyro = cubeGyrosRef.current.get(cubeId);
    const sample = gyro?.quat ?? (active ? gyroQuatRef.current : null);
    const reference = sample ? { ...sample } : null;
    if (gyro) {
      gyro.calibration = reference;
      if (!active || phaseSnapshotRef.current !== 'running') gyro.scramble = reference;
    }
    // Each renderer needs its own calibration signal, including when the
    // selected cube is stationary or another cube owns the timer.
    setCubeCalibrateTokens(previous => ({ ...previous, [cubeId]: (previous[cubeId] ?? 0) + 1 }));
    if (active) {
      calibrationReferenceRef.current = reference;
      if (phaseSnapshotRef.current !== 'running' && reference) scrambleGyroRef.current = reference;
      setCalibrateNonce(n => n + 1);
    }
  };
  // 姿态流录制。样本时刻用 performance.now() 而不是动作 recorder 的起点 ——
  // 「魔方起表」那条路用的是**设备时钟**,而陀螺仪回调根本不带时间戳,两个
  // 时钟相减出来的是垃圾。这里自己记一个本地起点。
  const gyroStartRef = useRef(0);
  const timerHandleRef = useRef(timer);
  timerHandleRef.current = timer;
  const liveAnchorRef = useRef<LiveSmartCubeAnchor | null>(null);
  const previewAnchorsRef = useRef(new Map<string, LiveSmartCubeAnchor>());
  const registerPreviewAnchor = useCallback((id: string, source: LiveSmartCubeAnchor | null) => {
    if (source) previewAnchorsRef.current.set(id, source);
    else previewAnchorsRef.current.delete(id);
  }, []);
  const trainingMask = useMemo(() => trainingCubeMask(event), [event]);
  const trainingOrientation = timerSmartCubeTrainingOrientation(event, settings.preScrT);
  const previousTrainingOrientationRef = useRef(trainingOrientation);
  useLayoutEffect(() => { if (!multiEnabledRef.current) scrambleGyroRef.current = null; }, [scramble, trainingOrientation]);
  useLayoutEffect(() => {
    if (previousTrainingOrientationRef.current !== trainingOrientation) {
      previousTrainingOrientationRef.current = trainingOrientation;
      timer.cancelArm();
    }
  }, [trainingOrientation, timer.cancelArm]);
  const scrambleTarget = useMemo(() => (
    supportsSmartCube && scramble.trim()
      ? smartCubeTargetFacelets(scramble, trainingOrientation)
      : null
  ), [supportsSmartCube, scramble, trainingOrientation]);
  const [scrambleGuidance, setScrambleGuidance] = useState<SmartCubeGuidanceState>({
    correctionActive: false,
    hint: null,
    match: null,
  });
  const smartCubeTimerOptions = useMemo<SmartCubeSoloTimerControllerOptions<CubeMoveMetadata>>(() => ({
    armFromCube: (timestamp, clock) => {
      warmupSound();
      const armed = timerHandleRef.current.armFromCube(timestamp, clock);
      if (armed) {
        const mode = trainingTimingModeRef.current();
        phaseSnapshotRef.current = mode ? mode === 'first-turn' ? 'ready' : 'inspecting'
          : (assessmentRef.current ? guidedInspection() : getSettings().inspectionSec) > 0 ? 'inspecting' : 'ready';
        if (!scrambleGyroRef.current && gyroQuatRef.current) scrambleGyroRef.current = { ...gyroQuatRef.current };
      }
      return armed;
    },
    autoReadyOnScramble: () => trainingTimingModeRef.current() ? trainingTimingModeRef.current() !== 'manual'
      : multiEnabledRef.current || getSettings().bluetoothAutoReady === 'scrambled',
    canStartAttempt: () => !layoutEditingRef.current && (multiEnabledRef.current
      ? !multiResetPendingRef.current && scrambleSourceCurrentRef.current
        && Boolean(multiTrainingRef.current?.active()?.context?.scramble) : attemptCanStartRef.current),
    isInputBlocked: () => autoRecapInputBlockedRef.current
      || (phaseSnapshotRef.current !== 'running' && (anyModalOpenRef.current || manualEntryOnly || (!assessmentRef.current && getSettings().manualInput))),
    isExternalTimerActive: () => externalTimerActiveRef.current || externalTimerOwnerRef.current !== null,
    getPhase: () => phaseSnapshotRef.current,
    correctionLimit: () => getSettings().smartCubeCorrectionLimit,
    // Assigned drills use the same guidance, but only their verified
    // first turn can start Solo's clock.
    isTimingEnabled: () => !assessmentRef.current?.lesson && timingOn(),
    onGuidanceChange: setScrambleGuidance,
    onMove: ({ metadata, move, timestamp }) => {
      for (const subscriber of bluetoothSubscribersRef.current) {
        try { subscriber(move, timestamp, metadata); } catch (err) { console.error('[bt-broadcast]', err); }
      }
    },
    recordMove: ({ move, timestamp, clock }) => {
      if (!smartCubeAttemptProducerRef.current.recordMove(move, timestamp, clock)) return;
      if (eventAtStartRef.current === 'pll-chain') return;
      // Use only this attempt's accepted moves, never the 3D anchor's scramble log.
      const moves = smartCubeAttemptProducerRef.current.snapshotMoves();
      publishLiveSolve();
      attemptSplitRecorder.observeMoves({
        event: eventAtStartRef.current,
        moves,
        scramble: scrambleAtStartRef.current,
        timeMs: Math.max(0, timestamp - attemptStartedAtRef.current),
      });
    },
    sequenceComplete: ({ move, facelets }) => pllChainRef.current.observe(move, facelets),
    solve: async (fromFacelets, targetFacelets) => {
      const from = fromFaceletString(fromFacelets);
      const target = fromFaceletString(targetFacelets);
      return from && target ? fixupScramble(from, target) : null;
    },
    startFromCube: (timestamp, clock) => {
      startingFromCubeMoveRef.current = true;
      try {
        if (!timerHandleRef.current.startFromCube(timestamp, clock)) return false;
        phaseSnapshotRef.current = 'running';
        cubeStartedRef.current = true;
        return true;
      } finally {
        startingFromCubeMoveRef.current = false;
      }
    },
    stopFromCube: (timestamp, clock) => {
      const stopped = timerHandleRef.current.stopFromCube(timestamp, clock);
      if (stopped) { phaseSnapshotRef.current = 'stopped'; cubeStartedRef.current = false; }
      return stopped;
    },
  }), [attemptSplitRecorder, timingOn]);
  const smartCubeSoloController = useMemo(() => new SmartCubeSoloTimerController(smartCubeTimerOptions), [smartCubeTimerOptions]);
  const nextTrainingScrambleRef = useRef(nextScramble);
  nextTrainingScrambleRef.current = nextScramble;
  const multiTraining = useMemo(() => new MultiCubeTrainingController<TrainingCubeContext, CubeMoveMetadata>({
    timer: smartCubeTimerOptions,
    onChange: setMultiSnapshot,
    onActive: (id) => {
      activeCubeIdRef.current = id;
      bluetoothCubeRef.current = trainingCubes.handlesRef.current.get(id) ?? null;
      const gyro = cubeGyrosRef.current.get(id);
      gyroQuatRef.current = gyro?.quat ?? null;
      scrambleGyroRef.current = gyro?.scramble ?? gyro?.quat ?? null;
      calibrationReferenceRef.current = gyro?.calibration ?? null;
      setCalibrateNonce(value => value + 1);
    },
    onNeedScramble: () => { if (!multiResetPendingRef.current) nextTrainingScrambleRef.current(); },
    onCancelArm: () => { timerHandleRef.current.cancelArm(); phaseSnapshotRef.current = 'idle'; },
    onDisplay: context => {
      const current = scrambleHistRef.current;
      const idx = current.list.findIndex(entry => entry.id === context.entry.id);
      applyScrambleHist(idx < 0 ? histPush(current, context.entry) : { list: current.list, idx });
    },
  }), [smartCubeTimerOptions, applyScrambleHist]);
  multiTrainingRef.current = multiTraining;

  /**
   * 管理员假魔方:没有真魔方时把**录制**这条路走通。
   *
   * 假魔方(`__cuberootFakeCube`)立的是 GAN v4 的 GATT,但它不发姿态帧,所以
   * `onGyro` 永远不会响 —— 3D 实况那边靠的是 `LiveCubeState` 自己轮询
   * `window.__cuberootFakeQuat`(见那个文件的 `useSyntheticQuat`),那条路绕开了
   * 蓝牙层,录制器就看不见。这里按同样的节奏、同样的来源补一路,让录制在没有
   * 硬件的时候也能被真的验一遍。
   *
   * 仅在管理员主动开启假魔方时采样。
   */
  useEffect(() => {
    if (!fakeCubeEnabled) return;
    if (!settings.recordGyro) return;
    const id = setInterval(() => {
      if (activeCubeIdRef.current !== FIRST_TRAINING_CUBE) return;
      const q = readDevQuatSource(performance.now());
      if (!q) return;
      gyroQuatRef.current = q;
      if (phaseSnapshotRef.current === 'running') {
        smartCubeAttemptProducerRef.current.recordGyro(q, performance.now() - gyroStartRef.current);
      }
    }, 40);
    return () => clearInterval(id);
  }, [fakeCubeEnabled, settings.recordGyro, timer.phase]);

  const resetLessonSensor = useCallback(() => {
    assessmentRef.current?.lesson?.sensor?.reset();
    if (!cubeStartedRef.current) return;
    timerHandleRef.current.reset();
    phaseSnapshotRef.current = 'idle';
    cubeStartedRef.current = false;
    smartCubeSoloController.setRunning(false);
  }, [smartCubeSoloController]);

  const trainingCubes = useTrainingCubes((cubeId) => ({
    allowSimulated: cubeId === FIRST_TRAINING_CUBE && fakeCubeEnabled,
    // Passing onGyro is what turns the stream on at all (MoYu32 has an explicit
    // enable opcode), so ask for it when the live view or replay uses it.
    onGyro: (settings.gyroEnabled || settings.recordGyro)
      ? (q) => {
        const gyro = cubeGyrosRef.current.get(cubeId) ?? { quat: null, scramble: null, calibration: null };
        gyro.quat = q;
        cubeGyrosRef.current.set(cubeId, gyro);
        if (cubeId !== activeCubeIdRef.current) return;
        gyroQuatRef.current = q;
        if (settings.recordGyro) reviewCube?.pose(q, performance.now());
        // The scramble reference and current sample recover the net inspection grip at start.
        if (settings.recordGyro && phaseSnapshotRef.current === 'running') {
          smartCubeAttemptProducerRef.current.recordGyro(q, performance.now() - gyroStartRef.current);
        }
      }
      : undefined,
    onMove: (move, ts, facelets, metadata, clock) => {
      previewAnchorsRef.current.get(cubeId)?.move(move, ts);
      if (multiEnabledRef.current) {
        if (cubeId === activeCubeIdRef.current) liveAnchorRef.current?.move(move, ts);
        const outcome = multiTraining.move(cubeId, { facelets, metadata, move, timestamp: ts, clock });
        const cube = multiTraining.snapshot().cubes.find(candidate => candidate.id === cubeId);
        const gyro = cubeGyrosRef.current.get(cubeId);
        if (outcome?.guidancePenultimate && getSettings().autoCalibrateGyro && gyro?.quat) {
          resetSmartCubeOrientation(cubeId);
        }
        if (gyro && cube?.context?.targetFacelets === facelets && !metadata?.futureHistory) {
          gyro.scramble = gyro.quat ? { ...gyro.quat } : null;
        }
        return;
      }
      if (cubeId !== FIRST_TRAINING_CUBE || ordinaryLessonActive) return;
      if (reviewCube) {
        reviewCube.move(move, ts, facelets, clock);
        liveAnchorRef.current?.move(move, ts);
        return;
      }
      if (!timerSupportsTrainingTiming(event)) setBluetoothOpen(false);
      liveAnchorRef.current?.move(move, ts);
      if (isPllChain && phaseSnapshotRef.current !== 'running') pllChainOriginRef.current = pllChainBeforeMove(facelets, move);
      const outcome = smartCubeSoloController.move({ facelets, metadata, move, timestamp: ts, clock });
      // Solo still drives device selection, guidance and the clock. Only the
      // lesson knows which intermediate state ends this particular scramble.
      const sensor = assessmentRef.current?.lesson?.sensor;
      if (sensor && attemptCanStartRef.current && !externalTimerActiveRef.current
        && (!anyModalOpenRef.current || cubeStartedRef.current)
        && !assessmentRef.current?.blocked && !layoutEditingRef.current) {
        const run = sensor.move(move, ts, facelets, metadata, clock);
        if (run?.status === 'invalid') {
          if (cubeStartedRef.current) {
            timerHandleRef.current.reset();
            cubeStartedRef.current = false;
            phaseSnapshotRef.current = 'idle';
          }
        } else if (run?.status === 'solved') {
          timerHandleRef.current.stopExternal(run.trace.ms);
          cubeStartedRef.current = false;
          phaseSnapshotRef.current = 'stopped';
        } else if (run?.startedAt != null && !cubeStartedRef.current) {
          cubeStartedRef.current = true;
          phaseSnapshotRef.current = 'running';
          timerHandleRef.current.startNow();
        }
      }
      if (outcome.guidancePenultimate && getSettings().autoCalibrateGyro && gyroQuatRef.current) {
        resetSmartCubeOrientation();
      }
      if (outcome.guidanceCompleted && !scrambleGyroRef.current && gyroQuatRef.current) {
        scrambleGyroRef.current = { ...gyroQuatRef.current };
      }
    },
    onSolved: (atMs, clock) => {
      if (multiEnabledRef.current) { multiTraining.solved(cubeId, atMs, clock); return; }
      if (cubeId !== FIRST_TRAINING_CUBE || reviewCube || assessmentRef.current?.lesson) return;
      smartCubeSoloController.solved(atMs, clock);
    },
    onNeedMac: requestMac,
    // The hook has always emitted these; nothing consumed them, so a cube that
    // dropped mid-session went quiet with no explanation. Surface them.
    onConnectionEvent: (ev) => {
      if (cubeId === FIRST_TRAINING_CUBE && assessmentRef.current?.lesson && ev.kind === 'disconnected') resetLessonSensor();
      if (cubeId === FIRST_TRAINING_CUBE && ev.kind === 'disconnected') reviewCube?.disconnect();
      if (cubeId === FIRST_TRAINING_CUBE && ev.kind === 'disconnected' && eventAtStartRef.current === 'pll-chain'
        && phaseSnapshotRef.current === 'running') pllChainRef.current.interrupt();
      if (multiEnabledRef.current && ev.kind === 'disconnected') {
        multiTraining.connect(cubeId, false);
      }
      // Keep a smart-cube attempt device-driven while reconnecting.
      if (ev.kind === 'disconnected' && phaseSnapshotRef.current === 'running'
        && cubeId === activeCubeIdRef.current) {
        setInfoToast({
          msg: tr({
            zh: '智能魔方已断开，正在等待重连；按 Esc 可取消本次计时',
            en: 'Smart cube disconnected. Wait for reconnection or press Esc to cancel this attempt.',
          }),
        });
        return;
      }
      if (ev.kind === 'disconnected' && ev.reason === 'manual') return; // user asked for it
      setInfoToast({
        msg:
          ev.kind === 'disconnected'
            ? tr({ zh: '智能魔方连接断开', en: 'Smart cube disconnected' })
            : ev.kind === 'reconnecting'
              ? tr({
                  zh: `正在重连智能魔方（第 ${ev.attempt}/${ev.maxAttempts} 次）`,
                  en: `Reconnecting to smart cube (${ev.attempt}/${ev.maxAttempts})`,
                })
              : ev.kind === 'reconnected'
                ? tr({ zh: '智能魔方已重新连接', en: 'Smart cube reconnected' })
                : tr({ zh: '智能魔方重连失败，请重新配对', en: 'Smart cube reconnect failed — pair again' }),
      });
    },
  }));
  const bluetoothCube = trainingCubes.handlesRef.current.get(activeCubeIdRef.current) ?? trainingCubes.first;

  // Connected smart cubes show outer turns in the selected training grip.
  const displayScramble = formatScrambleForEvent(event,
    bluetoothCube.status.connected && timerSupportsSmartCubeAutoTiming(event)
      ? normalizeWcaScramble(scramble) ?? scramble
      : scramble);
  bluetoothCubeRef.current = bluetoothCube;
  // Dev-only: publish the fake-smart-cube console API. Gives the whole
  // smart-cube flow (connect → scramble check → auto-stop → live view) a way
  // to be exercised without hardware. No-op in production builds.
  const scrambleForFakeRef = useRef(scramble);
  scrambleForFakeRef.current = timerSmartCubeAttemptScramble(event, scramble, settings.preScrT);
  useEffect(() => { if (fakeCubeEnabled) return installFakeCube(() => scrambleForFakeRef.current, true); }, [fakeCubeEnabled]);

  // ── Live cube-state mirror ──────────────────────────────────────
  // The flat views read `bluetoothCube.facelets` (the cube's own state)
  // directly. This log exists only for the 3D view, which is alg-driven: it
  // is anchored either at the last moment the cube was SOLVED or at a derived
  // opening (see the anchor effect below), so replaying it from a solved cube
  // reproduces the current state exactly. `algAnchored` says whether that
  // anchor exists at all. Re-anchoring keeps the last verified 3D pose visible.
  const listedCubes = trainingCubes.connectedHandles;
  const connectedCubes = listedCubes.map((entry, index) => ({ ...entry, number: index + 1 }));
  const connectedPanelCubeId = listedCubes.some(({ id }) => id === bluetoothPanelCubeId)
    ? bluetoothPanelCubeId : listedCubes[0]?.id ?? FIRST_TRAINING_CUBE;
  useLayoutEffect(() => {
    if (bluetoothPanelCubeId !== connectedPanelCubeId) setBluetoothPanelCubeId(connectedPanelCubeId);
  }, [bluetoothPanelCubeId, connectedPanelCubeId]);
  const multiEligible = !guided && !isPllChain && (event === '333' || timerSupportsTrainingTiming(event)) && !mayUseMiniProgramBridge();
  const showTrainingCubes = multiEnabled || (multiEligible && connectedCubes.length > 1);
  const { anchor: liveAnchor, moves: liveMoves, algAnchored } = useLiveCubeAnchor(
    !showTrainingCubes && supportsSmartCube && bluetoothCube.status.connected
      ? bluetoothCube.status.deviceId || bluetoothCube.status.deviceName || 'cube' : null,
    bluetoothCube.facelets,
  );
  liveAnchorRef.current = liveAnchor;
  const cubeConnected = supportsSmartCube && bluetoothCube.status.connected && !ordinaryLessonActive;
  const lessonSensor = lesson?.sensor;
  useLayoutEffect(() => {
    if (!lessonSensor) return;
    if (!cubeConnected || bluetoothCube.hijacked) { resetLessonSensor(); return; }
    if (!attemptCanStart || bluetoothCube.lastMoveMetadata?.futureHistory) return;
    const faces = bluetoothCube.getFaces();
    if (faces) lessonSensor.sync(toFaceletString(faces));
    if (lessonSensor.snapshot()?.status === 'invalid' && cubeStartedRef.current) resetLessonSensor();
  }, [lessonSensor, cubeConnected, bluetoothCube.hijacked, bluetoothCube.facelets,
    bluetoothCube.lastMoveMetadata, bluetoothCube.getFaces, attemptCanStart, resetLessonSensor]);
  useLayoutEffect(() => {
    if (!multiEligible && timer.phase !== 'running') {
      setBluetoothPanelCubeId(FIRST_TRAINING_CUBE);
    }
  }, [multiEligible, timer.phase === 'running']);
  const trainingContext = useMemo<TrainingCubeContext>(() => ({
    event, id: currentScrambleEntry.id, scramble, targetFacelets: scrambleTarget,
    orientation: trainingOrientation, cnMode: settings.cnMode, entry: currentScrambleEntry,
  }), [event, currentScrambleEntry, scramble, scrambleTarget, trainingOrientation, settings.cnMode]);
  useLayoutEffect(() => () => multiTraining.reset(false), [multiTraining]);
  // Settings/source changes invalidate only this training session, not BLE links.
  useLayoutEffect(() => {
    if (!multiEnabledRef.current) return;
    multiResetPendingRef.current = true;
  }, [genScramble, trainingOrientation, settings.cnMode, settings.trainingStartMode, multiTraining, timer.reset]);
  useLayoutEffect(() => {
    if (!multiEligible) {
      if (multiEnabledRef.current && timer.phase === 'running') return;
      if (multiEnabledRef.current) {
        multiEnabledRef.current = false;
        setMultiEnabled(false);
        multiTraining.reset();
        multiResetPendingRef.current = false;
        activeCubeIdRef.current = FIRST_TRAINING_CUBE;
      }
      return;
    }
    // Extra connections report in child layout effects. The render-time list
    // can still contain the previous move here and would revoke a fresh ready
    // state. Reconcile from the live registry after those reports have run.
    const connections = [...trainingCubes.handlesRef.current];
    const connected = connections.filter(([, cube]) => cube.status.connected);
    let restoreFirst = false;
    if (!multiEnabledRef.current && connected.length > 1 && timer.phase !== 'running') {
      restoreFirst = ['ready', 'inspecting', 'holding'].includes(phaseSnapshotRef.current);
      timer.cancelArm();
      phaseSnapshotRef.current = 'idle';
      smartCubeSoloController.setConnected(false);
      multiEnabledRef.current = true;
      setMultiEnabled(true);
      setRecapId(null);
      setModalSolve(previous => previous?.autoRecap ? null : previous);
      autoRecapInputBlockedRef.current = false;
    }
    if (!multiEnabledRef.current) return;
    if (multiResetPendingRef.current) {
      if (timer.phase === 'running') return;
      timer.cancelArm();
      phaseSnapshotRef.current = 'idle';
      multiTraining.reset();
      multiResetPendingRef.current = false;
    }
    for (const [id, cube] of connections) multiTraining.connect(id, cube.status.connected);
    const count = Math.max(1, Math.min(scramblerCount, connected.length - 1));
    if (count !== scramblerCount) setScramblerCount(count);
    multiTraining.setScramblerCount(count);
    if (scrambleSourceCurrentRef.current && scrambleHistRef.current === scrambleHist) multiTraining.setContext(trainingContext);
    for (const cube of multiTraining.snapshot().cubes) {
      if (!cube.context) continue;
      const gyro = cubeGyrosRef.current.get(cube.id) ?? { quat: null, scramble: null, calibration: null };
      if (gyro.ticketId !== cube.context.id) { gyro.ticketId = cube.context.id; gyro.scramble = null; }
      cubeGyrosRef.current.set(cube.id, gyro);
    }
    for (const [id, cube] of connections) if (cube.facelets) multiTraining.syncFacelets(id, cube.facelets);
    if (restoreFirst) multiTraining.restoreReady(FIRST_TRAINING_CUBE);
    multiTraining.resume();
  });
  useEffect(() => {
    if (cubeConnected) {
      void import('@cuberoot/timer-ui/reconstruct/library-cache')
        .then(({ reconstructionLibraries }) => reconstructionLibraries.warm())
        .then(() => reconstructionAnalyzer.warmup()).catch(() => {});
    }
  }, [cubeConnected]);
  const trainingTimingActive = cubeConnected && timerSupportsTrainingTiming(event);
  useEffect(() => {
    // A new start preference or lost transport cancels an unstarted observation;
    // an already running attempt keeps its frozen mode and timestamps.
    if (!multiEnabledRef.current) timer.cancelArm();
  }, [settings.trainingStartMode, trainingTimingActive, timer.cancelArm]);
  useEffect(() => {
    if (!cubeConnected) {
      gyroQuatRef.current = null;
      scrambleGyroRef.current = null;
      calibrationReferenceRef.current = null;
    }
  }, [cubeConnected]);
  const latestPresenceSolve = solves.at(-1);
  const cubePresenceKey = trainingCubes.handles.map(({ id, cube }) => `${id}:${cube.status.connected}:${cube.status.deviceName}`).join('|');
  useEffect(() => {
    const devices = [...trainingCubes.handlesRef.current.values()].filter(cube => cube.status.connected);
    onPresenceChange?.({
      ...(devices.length ? { normal: 0, smart: devices.length } : { normal: 1, smart: 0 }),
      mode: 'solo',
      players: 1,
      events: [event],
      results: latestPresenceSolve ? [{
        event: latestPresenceSolve.event,
        timeMs: latestPresenceSolve.timeMs,
        penalty: latestPresenceSolve.penalty,
        at: latestPresenceSolve.ts,
      }] : [],
      devices: devices.map(cube => ({ name: cube.status.deviceName,
        ...(cube.status.deviceId ? { id: cube.status.deviceId } : {}),
      })),
    });
  }, [
    cubeConnected,
    cubePresenceKey,
    bluetoothCube.status.deviceId,
    bluetoothCube.status.deviceName,
    event,
    latestPresenceSolve?.event,
    latestPresenceSolve?.penalty,
    latestPresenceSolve?.timeMs,
    latestPresenceSolve?.ts,
    onPresenceChange,
  ]);
  // Anchor generation, late-turn queue and resync invalidation are shared with
  // installed clients. A changing facelet render never cancels the only request.

  // 连上魔方后并行预取复盘和三维回放组件,减少停表后的下载等待。
  // 公式识别表由复盘 Worker 加载,不在主线程重复预热。
  useEffect(() => {
    if (!cubeConnected) return;
    return onIdle(() => {
      void import('../_components/SolveRecap');
      void import('../_components/ReconstructReport');
      void import('@/components/sim-embed/SimCubeView');
      void import('@/components/sim-embed/mountSimWorld');
    }, { timeout: 1000 });
  }, [cubeConnected]);

  // ── Cube previews under the digits ──────────────────────────────
  // Multi-cube training renders each connection's independent display stream.
  // The existing single-cube/static preview keeps its own layout contract.
  // One box, two tenants. Without a smart cube it shows the scramble — the
  // state you are trying to REACH. With one connected it shows the cube itself
  // — the state you are actually IN — because that strictly dominates: the app
  // already tells you whether the two agree ("matches the scramble") and hands
  // you the moves back when they don't, so a static target picture beside a
  // live one is the same fact twice.
  //
  // The shared solo surface owns the fixed preview frame for both states.
  const cubeDisplayStatus = (id: string, connected: boolean): TrainingCubeStatus => {
    if (!connected) return 'disconnected';
    const stage = multiEnabled ? multiSnapshot.cubes.find(cube => cube.id === id)?.stage : undefined;
    const ownsTimer = multiEnabled ? multiSnapshot.activeId === id : activeCubeIdRef.current === id;
    if (ownsTimer && timer.phase === 'running') return 'running';
    if (ownsTimer && timer.phase === 'inspecting') return 'inspecting';
    if (ownsTimer && (timer.phase === 'ready' || timer.phase === 'holding')) return 'active';
    return stage ?? 'connected';
  };
  const hasLiveCubePreview = showTrainingCubes || cubeConnected || cubeStartedRef.current;
  const centerCubeSlot = showTrainingCubes ? (
    <div className="training-cube-previews" data-no-timer role="region" tabIndex={0}
      aria-label={tr({ zh: '已连接智能魔方实时状态，按连接顺序排列', en: 'Connected smart cubes in connection order' })}>
      {connectedCubes.map(({ id, cube, deviceName, number }) => <TrainingCubePreview key={id}
        id={id} number={number} cube={cube} name={deviceName} status={cubeDisplayStatus(id, true)}
        orientation={trainingOrientation} trainingMask={trainingMask} mode={settings.liveCubeView} finish={settings.liveCubeFinish} turnSound={settings.liveCubeTurnSound} useGyro={settings.gyroEnabled}
        calibrateToken={cubeCalibrateTokens[id] ?? 0}
        gyros={cubeGyrosRef} onSource={registerPreviewAnchor} />)}
    </div>
  ) : hasLiveCubePreview ? (
    <div
      className="timer-live-cube"
      data-no-timer
      title={tr({ zh: '智能魔方实时状态（每次拧动同步）', en: 'Live smart-cube state (updates per move)' })}
    >
      <LiveCubeState deviceName={bluetoothCube.status.deviceName}
        enableDevSource={fakeCubeEnabled}
        key={bluetoothCube.status.deviceId || bluetoothCube.status.deviceName}
        facelets={bluetoothCube.facelets}
        moves={liveMoves}
        liveSource={liveAnchor}
        algAnchored={algAnchored}
        displayOrientation={trainingOrientation}
        trainingMask={trainingMask}
        // 陀螺仪只决定这颗魔方**朝哪儿**,不决定它是什么状态 —— 没有姿态流
        // 的魔方照样该用 3D:贴纸一模一样准,而且每拧一手能把那一层转给你看,
        // 展开图做不到。没姿态就用引擎自己的等轴视角,不假装在跟手。
        mode={settings.liveCubeView} finish={settings.liveCubeFinish} turnSound={settings.liveCubeTurnSound}
        useGyro={settings.gyroEnabled}
        quatRef={settings.gyroEnabled ? gyroQuatRef : undefined}
        calibrateToken={calibrateNonce}
        calibrationReference={calibrationReferenceRef.current}
        sensorBasis={sensorBasisForBrand(bluetoothCube.status.brand)}
        mirror={mirrorForBrand(bluetoothCube.status.brand)}
      />
    </div>
  ) : !isPllChain && settings.showCubePreview && !settings.soloLayout.hideCubePreview ? (
    <CubePreview event={event} scramble={previewScramble} fill visualization={settings.prefer3D ? '3D' : '2D'} />
  ) : undefined;

  // ── Scramble verification and Solo timing orchestration ─────────
  useLayoutEffect(() => {
    if (multiEnabledRef.current) return;
    smartCubeSoloController.setContext({
      event: smartEvent,
      id: currentScrambleEntry.id,
      scramble,
      targetFacelets: scrambleTarget,
      orientation: trainingOrientation,
      cnMode: settings.cnMode,
    });
  }, [currentScrambleEntry.id, smartEvent, scramble, scrambleTarget, smartCubeSoloController, trainingOrientation, settings.cnMode]);
  useLayoutEffect(() => {
    smartCubeSoloController.setConnected(cubeConnected && !multiEnabled);
    return () => smartCubeSoloController.setConnected(false);
  }, [cubeConnected, smartCubeSoloController, multiEnabled]);
  // Mid-solve the strip goes back to plain text: the cube has left the
  // scrambled state on purpose, so "you still owe R" would be nonsense.
  useLayoutEffect(() => {
    smartCubeSoloController.setRunning(timer.phase === 'running' && !multiEnabled);
  }, [smartCubeSoloController, timer.phase, multiEnabled]);
  useLayoutEffect(() => {
    if (!multiEnabledRef.current && bluetoothCube.facelets) smartCubeSoloController.syncFacelets(bluetoothCube.facelets);
  }, [
    bluetoothCube.facelets,
    cubeConnected,
    currentScrambleEntry.id,
    event,
    scramble,
    smartCubeSoloController,
    scrambleTarget,
    timer.phase,
  ]);

  // ── Round simulation ────────────────────────────────────────────
  const trainingRound = useTimerRound(solves, settings.round, `${activeSessionId}|${event}`);

  // ── Live move count + TPS ───────────────────────────────────────
  // Turns per second was previously only available after the fact, in the
  // reconstruction modal. The move recorder already stamps every turn, so the
  // same numbers can be shown live. Rolling rather than cumulative: an average
  // over the whole solve barely moves after a few seconds, which makes it
  // useless as feedback — a short window actually tracks what the hands do.
  const [liveTps, setLiveTps] = useState<{ count: number; tps: number } | null>(null);
  // Own window rather than reading the move recorder: subscriber order in the Set is an
  // implementation detail, and depending on the recorder having already pushed
  // this move would be a silent off-by-one if that ever changed.
  const tpsWindowRef = useRef<number[]>([]);
  const tpsCountRef = useRef(0);
  useEffect(() => {
    const subs = bluetoothSubscribersRef.current;
    const meter = (_m: string, ts: number) => {
      if (phaseSnapshotRef.current !== 'running') return;
      const win = tpsWindowRef.current;
      win.push(ts);
      if (win.length > TPS_WINDOW_MOVES) win.shift();
      tpsCountRef.current += 1;
      const span = win.length > 1 ? ts - win[0] : 0;
      setLiveTps({
        count: tpsCountRef.current,
        tps: span > 0 ? ((win.length - 1) * 1000) / span : 0,
      });
    };
    subs.add(meter);
    return () => { subs.delete(meter); };
  }, []);
  useEffect(() => {
    if (timer.phase === 'running') return;
    tpsWindowRef.current = [];
    tpsCountRef.current = 0;
    setLiveTps(null);
  }, [timer.phase]);

  // ── WCA inspection-phase move classification ───────────────────
  const [inspectionIllegalCount, setInspectionIllegalCount] = useState(0);
  const prevPhaseRef = useRef(timer.phase);
  useEffect(() => {
    const prev = prevPhaseRef.current;
    if (timer.phase === 'inspecting' && prev !== 'inspecting' && prev !== 'holding') {
      setInspectionIllegalCount(0);
    }
    prevPhaseRef.current = timer.phase;
  }, [timer.phase]);
  useEffect(() => {
    const subs = bluetoothSubscribersRef.current;
    const inspector = (m: string) => {
      const ph = phaseSnapshotRef.current;
      if (ph !== 'inspecting' && ph !== 'holding' && ph !== 'ready') return;
      const trimmed = m.trim();
      if (!trimmed) return;
      if (/^[xyzXYZ][2']?$/.test(trimmed)) return;
      if (/[UDFBLRMESudfblr]/.test(trimmed)) setInspectionIllegalCount(c => c + 1);
    };
    subs.add(inspector);
    return () => { subs.delete(inspector); };
  }, []);

  // ── External timing devices (BLE smart timer / Stackmat mic) ───
  // Both devices use the normal attempt recorder. The first RUNNING edge owns
  // the attempt until that same device stops or resets it.
  const claimExternalAttempt = (kind: ExternalTimerInput): boolean => {
    if (assessmentRef.current?.lesson?.smartCubeOnly || !timingOn() || anyModalOpenRef.current
      || manualEntryOnly || (!assessmentRef.current && getSettings().manualInput)) return false;
    const phase = phaseSnapshotRef.current;
    if (externalTimerOwnerRef.current !== null || phase === 'running'
      || (multiEnabledRef.current && !multiTraining.active()?.context)) return false;
    if (phase === 'ready' || phase === 'inspecting' || phase === 'holding') timer.cancelArm();
    externalTimerOwnerRef.current = kind;
    return true;
  };
  const setExternalCubeRunning = (running: boolean) => {
    if (!multiEnabledRef.current) smartCubeSoloController.setRunning(running);
    else if (running) multiTraining.startExternal();
    else multiTraining.finishActive();
  };
  const cancelExternalAttempt = (kind: ExternalTimerInput): boolean => {
    if (externalTimerOwnerRef.current !== kind) return false;
    externalTimerOwnerRef.current = null;
    timer.reset();
    phaseSnapshotRef.current = 'idle';
    setExternalCubeRunning(false);
    return true;
  };
  const stopExternalAttempt = (kind: ExternalTimerInput, ms: number, inspectionMs?: number) => {
    if (externalTimerOwnerRef.current !== kind || phaseSnapshotRef.current !== 'running') return;
    if (!Number.isFinite(ms) || ms < 0) {
      cancelExternalAttempt(kind);
      setInfoToast({
        msg: tr({ zh: '计时器返回了无效读数，未保存成绩', en: 'The timer returned an invalid reading; no result was saved' }),
      });
      return;
    }
    // onStart already captured the attempt and applied its smart-cube orientation.
    timer.stopExternal(ms, inspectionMs);
    phaseSnapshotRef.current = 'stopped';
    setExternalCubeRunning(false);
    externalTimerOwnerRef.current = null;
  };
  const devices = useTimerDeviceInput({
    onStart: (kind, elapsedMs) => {
      if (layoutEditingRef.current || !attemptCanStartRef.current || !claimExternalAttempt(kind)) return;
      timer.startNow(elapsedMs);
      phaseSnapshotRef.current = 'running';
      setExternalCubeRunning(true);
    },
    onCancel: cancelExternalAttempt,
    onStop: stopExternalAttempt,
    onConnectionLost: () => {
      const interrupted = cancelExternalAttempt('bluetooth');
      setInfoToast({
        msg: interrupted
          ? tr({ zh: '蓝牙计时器已断开，这一次可能无法自动记录', en: 'Bluetooth timer disconnected; this attempt may not be recorded automatically' })
          : tr({ zh: '蓝牙计时器连接断开', en: 'Bluetooth timer disconnected' }),
      });
    },
  });
  const externalTimerActive = !lesson?.smartCubeOnly && devices.active;
  externalTimerActiveRef.current = externalTimerActive;
  useEffect(() => {
    const phase = phaseSnapshotRef.current;
    if (externalTimerActive && (phase === 'ready' || phase === 'inspecting' || phase === 'holding')) {
      timer.cancelArm();
    }
  }, [externalTimerActive, timer.cancelArm, timer.phase]);

  // ── Metronome ───────────────────────────────────────────────────
  // Holds the shared metronome on for the inspect/solve stretch instead of
  // driving it directly, so it hands control straight back to the floating
  // panel afterwards (and never stops a panel the user started themselves).
  // Releasing only on unmount keeps the beat continuous across inspect→run.
  useEffect(() => {
    setMetronomeHold('timer', timerMetronomeActive(timer.phase, settings.metronomeOn));
  }, [settings.metronomeOn, timer.phase]);

  useEffect(() => () => setMetronomeHold('timer', false), []);

  // ── Press input wiring (pointer + mouse fallback) ───────────────
  const { cancelArm, cancelPress } = timer;
  const reset = useCallback(() => {
    timer.reset();
    phaseSnapshotRef.current = 'idle';
    if (multiEnabledRef.current) multiTraining.finishActive();
  }, [timer.reset, multiTraining]);
  const solvesRef = useRef(solves);
  useEffect(() => { solvesRef.current = solves; }, [solves]);

  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const digitsRef = useRef<HTMLDivElement | null>(null);

  // Stable host effects keyed by the shared eight-direction action IDs. The
  // direction order and enabled rules live in @cuberoot/shared/timer.
  const gestureActionsRef = useRef<Partial<Record<TimerGestureActionId, () => void>>>({});

  // Radial press-and-drag dial (idle/stopped) — shared with the /alg trainer run page via the
  // useGestureWheel hook. A plain hold still times; only a drag fires a slot.
  const { wheelRef: gestureWheelRef } = useGestureWheel({
    manualInput: manualEntryEnabled,
    surfaceRef,
    canGesture: () => {
      if (assessmentRef.current?.blocked || layoutEditingRef.current || padMode) return false;
      const ph = phaseSnapshotRef.current;
      return timerCanUseGestureWheel(ph);
    },
    enabledFor: () => {
      return timerGestureActionStates({
        event,
        hasLastSolve: solvesRef.current.length > 0,
        hasPreviousScramble: scrambleHistRef.current.idx > 0,
      }).map((action) => action.enabled && action.id !== 'copy-scramble'
        && !(testing && action.id === 'delete-last')
        && !(testing && !competition && action.id === 'comment-last')
        && !(competition && action.id === 'next-scramble'));
    },
    fireAction: (direction) => {
      const action = timerGestureActionAt(direction);
      if (action) gestureActionsRef.current[action.id]?.();
    },
    // 计时关(练习模式):按下不预备,松开(未拖动)直接下一个打乱,不计时不记成绩。同 /alg 训练器。
    onPressDown: () => {
      if (!timingOn() || padMode) return;
      onPressDown(true);
    },
    onPressCancel: () => { if (!smartCubeInputBlocked()) cancelPress(); },
    onPressUp: () => { if (padMode) return; if (!timingOn()) { nextScramble(); return; } onPressUp(); },
    onArmCancel: () => { if (!smartCubeInputBlocked()) cancelArm(); },
    ignoreTarget: target => anyModalOpenRef.current || shouldIgnoreTimerTarget(target),
  });

  // Mouse handlers on the React node are now redundant (pointerdown covers
  // mouse) but kept as a no-op guard so child buttons stay isolated and we
  // never double-fire if a browser emits both. With touch-action:none +
  // pointer events the synthetic mouse path is suppressed; these stay inert.
  const onCenterMouseDown = useCallback((_e: ReactMouseEvent<HTMLDivElement>) => {}, []);
  const onCenterMouseUp = useCallback((_e: ReactMouseEvent<HTMLDivElement>) => {}, []);

  // ── Solve mutators ──────────────────────────────────────────────
  const updateSolve = useCallback((solveId: string, patch: Partial<Solve>) => {
    if (patch.penalty === '+2' && !timerEventUsesStopwatch(event)) return;
    if (assessmentRef.current) {
      if (patch.penalty && !assessmentRef.current.blocked) assessmentRef.current.onPenalty?.(solveId, patch.penalty);
      return;
    }
    if (patch.penalty === 'DNF' || patch.penalty === 'DNS') petReact('error');
    const last = solves.at(-1);
    if (patch.penalty && last?.id === solveId && last.penalty !== patch.penalty) markOnCommit(solveId);
    setByEvent(prev => {
      const result = updateTimerHistorySolve(prev[event] ?? [], solveId, patch);
      return result.changed
        ? { ...prev, [event]: result.solves as Solve[] }
        : prev;
    });
  }, [event, solves, markOnCommit]);

  const deleteSolve = useCallback((solveId: string) => {
    setByEvent(prev => {
      const result = deleteTimerHistorySolve(prev[event] ?? [], solveId);
      return result.changed
        ? { ...prev, [event]: result.solves as Solve[] }
        : prev;
    });
  }, [event]);

  const changeLastPenalty = useCallback((p: Penalty) => {
    const last = solves[solves.length - 1];
    if (!last) return;
    updateSolve(last.id, { penalty: p });
  }, [solves, updateSolve]);

  // Swipe and keyboard delete use the same session-bound undo toast.
  const quickDeleteSolve = useCallback((id?: string) => {
    if (assessmentRef.current) return;
    const last = id ? solves.find(solve => solve.id === id) : solves.at(-1);
    if (!last) return;
    const ev = event;
    const completed = liveCompletionRef.current;
    const restoreReadout = completed?.context === activeSessionId && completed.solve.id === last.id
      ? timerHandleRef.current.discardStopped() : undefined;
    if (restoreReadout) {
      liveCompletionRef.current = null;
      phaseSnapshotRef.current = 'idle';
    }
    deleteSolve(last.id);
    setInfoToast({
      msg: id ? tr({ zh: '已删除成绩', en: 'Deleted solve' })
        : tr({ zh: '已删除最后一次成绩', en: 'Deleted last solve' }),
      undo: bindSessionUndo(activeSessionId, getActiveSessionId, () => {
        if (previousEvent.current === ev && solvesRef.current.at(-1)?.id === solves.at(-2)?.id && restoreReadout?.()) {
          liveCompletionRef.current = completed;
          phaseSnapshotRef.current = 'stopped';
        }
        setByEvent(prev => {
          const result = restoreTimerHistorySolve(prev[ev] ?? [], last);
          return result.changed ? { ...prev, [ev]: result.solves as Solve[] } : prev;
        });
      }),
    });
  }, [solves, event, deleteSolve, activeSessionId]);
  const swipeDeleteLast = useCallback(() => quickDeleteSolve(), [quickDeleteSolve]);

  const confirmDialog = useTimerConfirm();
  const clearAll = useCallback(() => {
    if (!solves.length) return;
    const evName = eventInfo(event);
    const name = tr({ en: evName?.nameEn ?? event, zh: evName?.nameZh ?? event });
    void confirmDialog({
      message: tr(timerClearCurrentEventConfirmation(name, solves.length)),
      destructive: true,
      confirmLabel: tr({ zh: '清空', en: 'Clear' }),
    }).then(accepted => {
      if (!accepted) return;
      setByEvent(prev => ({ ...prev, [event]: [] }));
    });
  }, [confirmDialog, event, isZh, solves.length]);

  // Penalties are now direct radial-gesture directions (↗ OK · ↑ +2 · ↖ DNF ·
  // ↓ delete), so the old swipe-up action sheet was removed. gestureActionsRef
  // is wired below, after the solve-detail modal state exists (note gesture).

  // ── Target-time (time-attack) ──────────────────────────────────
  const targetMs = useMemo<number | null>(() => {
    const v = settings.targetMsByEvent?.[event];
    return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;
  }, [settings.targetMsByEvent, event]);
  // The surface only needs a render when crossing the target, not on every tick.
  const targetExceeded = useSyncExternalStore(runningClock.subscribe,
    () => timer.phase === 'running' && targetMs !== null && runningClock.read() > targetMs, () => false);
  const feedbackMs = timer.phase === 'running' ? (targetExceeded ? runningClock.read() : 0) : timer.displayMs;
  const targetFeedbackClass = useTimerTargetFeedback(timer.phase, feedbackMs, targetMs);
  const practiceChoices = useTimerPracticeChoices(activeSessionId, event, targetMs);

  // ── Modals ──────────────────────────────────────────────────────
  const [modalSolve, setModalSolve] = useState<{
    s: Solve;
    idx: number;
    autoRecap?: boolean;
    closeRequested?: boolean;
    simulated?: boolean;
  } | null>(null);
  const [reconstruction, setReconstruction] = useState<{ solve: Solve; shareId?: string } | null>(null);
  const [coachSession,clearCoachSession]=useQueryState('coachSession',parseAsString);
  useEffect(()=>{
    if(!coachSession||testing||!authUser||competition||lesson||trainingOrg)return;
    let live=true;
    void import('@/lib/assistant-coach-timer').then(({takeCoachTimerLink})=>{
      if(!live)return;
      const intent=takeCoachTimerLink(coachSession,event);
      if(!intent)return;
      void clearCoachSession(null);
      if(!sessionSnapshot.sessions.some(s=>s.id===intent.session)){
        setInfoToast({msg:tr({zh:'训练分组已不存在，请重新选择。',en:'Training session missing. Select a session.'})});
        return;
      }
      if(getActiveSessionId()!==intent.session){
        setActiveSession(intent.session);
        reloadActiveSession();
      }
      if(intent.solveId){
        const solve=loadAll()[event]?.find(s=>s.id===intent.solveId);
        if(solve?.moves?.length)setReconstruction({solve});
        else setInfoToast({msg:tr({zh:'这条转动记录已不可用。',en:'This recording is no longer available.'})});
      }
    });
    return ()=>{live=false;};
  },[coachSession,testing,authUser,competition,lesson,trainingOrg,event,sessionSnapshot,clearCoachSession,reloadActiveSession,setInfoToast]);

  // ── 停表后自动复盘 ──────────────────────────────────────────────
  // 存 id 不存 solve:桌面右栏始终读最新成绩；本次复盘的整屏详情另带 autoRecap 标记，
  // 这样蓝牙转动只会关闭本次复盘，不会误关用户从历史记录手动打开的详情。
  const [recapId, setRecapId] = useState<string | null>(null);
  const recapSolve = useMemo(
    () => (recapId ? simulationResult?.solve.id === recapId ? simulationResult.solve : solves.find(s => s.id === recapId) ?? null : null),
    [recapId, solves, simulationResult],
  );
  // 开下一把就收起。停表时保留桌面右栏；换项目/换会话由上面 find 不到自然落空。
  useEffect(() => {
    if (timer.phase !== 'stopped') setRecapId(null);
  }, [timer.phase]);
  const cameraReplayId = modalSolve?.s.videoReconstruction ? modalSolve.s.id
    : recapSolve?.videoReconstruction ? recapSolve.id : undefined;
  useEffect(() => {
    cameraWorkspace?.selectTimerReplay(cameraReplayId);
    return () => cameraWorkspace?.selectTimerReplay();
  }, [cameraWorkspace, cameraReplayId]);
  const cameraReplay = useSyncExternalStore(cameraWorkspace?.subscribe ?? subscribeNone, () =>
    cameraReplayId ? cameraWorkspace?.getSnapshot().timerReplays[cameraReplayId] : undefined,
    noCameraReplay);
  const sourceMovie = latestMovie && latestMovie.id === cameraReplayId ? latestMovie.file : undefined;
  const cameraSourceVideo = (sourceMovie || cameraReplay?.complete) &&
    <CameraSourceReplay key={cameraReplayId} clip={cameraReplay} movie={sourceMovie} />;
  const fullscreenRecapId = modalSolve?.autoRecap && !modalSolve.simulated ? modalSolve.s.id : null;
  useEffect(() => {
    if (!fullscreenRecapId) {
      const wasBlocked = autoRecapInputBlockedRef.current;
      autoRecapDismissGestureRef.current.reset();
      autoRecapInputBlockedRef.current = false;
      // Reconcile only the final physical state after the close animation.
      // Turns used inside the recap must not become next-scramble history.
      if (wasBlocked && !multiEnabledRef.current) {
        const faces = bluetoothCubeRef.current?.getFaces();
        if (faces) smartCubeSoloController.syncFacelets(toFaceletString(faces));
      }
      return;
    }
    const subscribers = bluetoothSubscribersRef.current;
    const dismissAutoRecapOnMove = (move: string) => {
      if (!autoRecapDismissGestureRef.current.observe(move)) return;
      setModalSolve(current => (
        current?.autoRecap && current.s.id === fullscreenRecapId
          ? { ...current, closeRequested: true }
          : current
      ));
    };
    subscribers.add(dismissAutoRecapOnMove);
    return () => { subscribers.delete(dismissAutoRecapOnMove); };
  }, [fullscreenRecapId, smartCubeSoloController]);
  const markAutoRecapDisplayed = useCallback(() => {
    if (!autoRecapInputBlockedRef.current) return;
    autoRecapDismissGestureRef.current.markDisplayed();
  }, []);

  // Gesture: open the last solve's detail (to add a note / comment).
  const commentLast = useCallback(() => {
    if (assessmentRef.current?.competition) {
      if (!assessmentRef.current.blocked) assessmentRef.current.competition.onCommentLast();
      return;
    }
    if (assessmentRef.current) return;
    const cur = solvesRef.current;
    const last = cur[cur.length - 1];
    if (!last) return;
    setModalSolve({ s: last, idx: cur.length - 1 });
  }, []);

  // Wire the shared gesture IDs to Web effects. Availability is resolved by
  // timerGestureActionStates above; this map contains no placeholder effects.
  useEffect(() => {
    gestureActionsRef.current = {
      'next-scramble': nextScramble,
      'penalty-ok': () => changeLastPenalty('ok'),
      'toggle-plus2': () => changeLastPenalty(solves.at(-1)?.penalty === '+2' ? 'ok' : '+2'),
      'toggle-dnf': () => changeLastPenalty(solves.at(-1)?.penalty === 'DNF' ? 'ok' : 'DNF'),
      'prev-scramble': prevScramble,
      'comment-last': commentLast,
      'delete-last': swipeDeleteLast,
    };
  }, [nextScramble, prevScramble, changeLastPenalty, solves, commentLast, swipeDeleteLast]);

  // ?replay= is a consume-once deep link: decode it into an ephemeral solve, open
  // the reconstruct modal, then strip the param. nuqs owns it (replace — clearing
  // a transient deep link should not push history); the hash is left untouched
  // automatically. After setReplay(null) the param is gone and this re-run early
  // returns (consume-once).
  const [replay, setReplay] = useQueryState('replay', parseAsString.withOptions({ history: 'replace' }));
  useEffect(() => {
    if (testing || !replay) return;
    const decoded = decodeReplayParam(replay);
    if (!decoded) {
      console.warn('[timer] invalid ?replay= payload');
    } else {
      const ephemeral = solveFromReplay(decoded, byEvent[decoded.event] ?? []);
      const originalId = new URLSearchParams(window.location.search).get('practiceSolve');
      const original = originalId && byEvent[decoded.event]?.find(s => s.id === originalId && s.scramble === decoded.scramble && Math.round(s.timeMs) === decoded.totalMs);
      setReconstruction({ solve: original || ephemeral });
    }
    void setReplay(null);
  }, [testing, replay, setReplay, byEvent]);

  // Keep the share URL copyable and reloadable, even after dismissing the dialog.
  const [shareId] = useQueryState('share', parseAsString);
  const reconstructSolve: Solve | null = reconstruction?.shareId && reconstruction.shareId !== shareId
    ? null : reconstruction?.solve ?? null;
  useEffect(() => {
    if (testing || !shareId) return;
    let cancelled = false;
    void fetchServerReplayShare(shareId).then((solve) => {
      if (!cancelled && solve) setReconstruction({ solve, shareId });
    });
    return () => { cancelled = true; };
  }, [testing, shareId]);

  const [replayImportOpen, setReplayImportOpen] = useState(false);
  const handlePasteReplay = useCallback(() => setReplayImportOpen(true), []);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reanalyzeBusy, setReanalyzeBusy] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const closeSettings = useCallback(() => { setSettingsOpen(false); setMigrating(false); }, []);
  const [bluetoothOpen, setBluetoothOpen] = useState(false);
  const bluetoothButtonRef = devices.bluetoothButtonRef;
  const cancelCubeMac = useCallback(() => {
    if (macResolverRef.current) resolveMac(null);
  }, [resolveMac]);
  const cubeConnection = useSmartCubeConnection(bluetoothCube, cancelCubeMac);
  const { start: startCubeConnection } = cubeConnection;
  const [trainerSubsetOpen, setTrainerSubsetOpen] = useState<'oll' | 'pll' | null>(null);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [manualEntryOpen, setManualEntryOpen] = useState(false);
  const [tool, setTool] = useState<TimerTool | null>(null);
  const solverOpen = tool === 'solver';
  const bulkScrambleOpen = tool === 'bulk';
  const bldHelperOpen = tool === 'bld-helper';


  const bluetoothAccountId = authUser?.uid;
  useEffect(() => {
    if (supportsSmartCube && bluetoothAccountId && navigator.bluetooth && !mayUseMiniProgramBridge()) {
      void syncAccountMacs();
    }
  }, [supportsSmartCube, bluetoothAccountId]);

  const pickPrimary = useWebCubePicker(trainingCubes.first, cubeConnection, () => setBluetoothOpen(false), device => {
    if ([...trainingCubes.handlesRef.current].some(([id, cube]) => id !== FIRST_TRAINING_CUBE && cube.status.deviceId === device.id)) {
      throw new Error(tr({ zh: '这颗智能魔方已在连接列表中', en: 'This smart cube is already in the connection list' }));
    }
  });
  const connectFromBluetoothModal = async (pick?: ConnectPickOptions) => {
    if (multiEnabledRef.current || bluetoothPanelCubeId !== FIRST_TRAINING_CUBE) {
      await trainingCubes.connectSlot(bluetoothPanelCubeId);
    } else {
      await pickPrimary(pick, assessmentRef.current?.lesson?.smartCubeOnly);
    }
  };

  const connectSmartCubeCenter = useCallback(() => {
    if (!supportsSmartCube) return;
    setBluetoothOpen(true);
    if (!multiEnabledRef.current) startCubeConnection();
  }, [supportsSmartCube, startCubeConnection]);

  useEffect(() => {
    if (supportsSmartCube) return;
    setBluetoothOpen(false);
    setDevFakeCubeOpen(false);
  }, [supportsSmartCube]);

  // ── Fullscreen ──────────────────────────────────────────────────
  const [fullscreen, setFullscreen] = useState(false);
  const [miniProgramFullscreen, setMiniProgramFullscreen] = useState(false);
  const toggleFullscreen = useCallback(() => {
    // In-app fullscreen may be the only option in an embedded browser. Exit
    // that layout directly instead of asking the browser to enter it again.
    if (fullscreen && !fullscreenElement()) {
      setFullscreen(false);
      return;
    }
    setMiniProgramFullscreen(isMiniProgramWebView());
    void togglePageFullscreen(document.documentElement, msg => {
      if (fullscreenElement()) setInfoToast({ msg });
      else setFullscreen(true);
    });
  }, [fullscreen, setInfoToast]);
  useEffect(() => observeFullscreen(() => setFullscreen(Boolean(fullscreenElement()))), []);

  // ── Keyboard shortcuts ──────────────────────────────────────────
  // phaseRef is declared up by genScramble (the scramble buffer's safety gate
  // reads it); keep it in sync with the live timer phase here.
  useEffect(() => { phaseRef.current = timer.phase; }, [timer.phase]);
  // 成绩 / 图表面板在非桌面宽度下是整屏的(桌面是右侧常驻栏,不挡计时器),所以只有
  // 整屏那一形态要算进「有东西盖住计时器」—— 否则空格会穿到后面预备计时。
  const panelFullscreen = panelTab !== null && !isDesktop;
  const [difficultyOpen, setDifficultyOpen] = useState(false);
  const confirmOpen = useTimerConfirmOpen();
  const [deviceMenuOpen, setDeviceMenuOpen] = useState(false);
  const [toolbarMenu, setToolbarMenu] = useState<TimerOverlayId | null>(null);
  const changeToolbarMenu = useCallback((open: boolean, { id }: TimerOverlayOpenChangeDetails) => {
    // A closing picker must not unblock a second picker opened in the same interaction.
    setToolbarMenu(current => open ? id : current === id ? null : current);
  }, []);
  const otherModalOpen = deviceMenuOpen || toolbarMenu !== null || difficultyOpen || confirmOpen || (settings.scrambleSource === 'manual' && manualEditing) || !!assessment?.blocked || !!videoReview || layoutEditing || solverBlocking ||
    settingsOpen || bluetoothOpen || devices.open ||
    trainerSubsetOpen !== null || statsModalOpen || historyOverlayOpen ||
    manualEntryOpen || solverOpen || bulkScrambleOpen ||
    drillModalOpen || bldHelperOpen || panelFullscreen ||
    sessionSwitcherOpen || modalSolve !== null || reconstructSolve !== null || replayImportOpen;
  // 整屏之后没有「点空白处关掉」了(遮罩全被盖住,已删),所以 Escape 得亲自接住 ——
  // 主键盘处理器见 anyModalOpenRef 那道闸,面板开着时它整个不响应,不会误触 reset()。
  useEffect(() => {
    if (!panelFullscreen || sessionSwitcherOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanelTab(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelFullscreen, sessionSwitcherOpen]);

  const anyModalOpen = otherModalOpen || hintsSheetOpen || pllChain.orderOpen;
  useLayoutEffect(() => { anyModalOpenRef.current = anyModalOpen; }, [anyModalOpen]);
  useAutoReady({
    // A subscription belongs to one armable attempt. Leaving that phase or
    // covering the timer cancels gestures; returning starts a fresh lifetime.
    // Multi-cube handoff is driven by each ticket's scramble verification;
    // single-cube gestures must not arm a different cube's waiting attempt.
    enabled: !lesson && !externalTimerActive && !isPllChain && !multiEnabled && !trainingTimingActive && settings.timingEnabled && !manualEntryEnabled && attemptCanStart && !anyModalOpen
      && (timer.phase === 'idle' || timer.phase === 'inspecting' || timer.phase === 'stopped')
      && (settings.bluetoothAutoReady === 'still' || settings.bluetoothAutoReady === 'double-flick')
      && cubeConnected && timerSmartCubeStartsAttemptOnTurn(event),
    mode: settings.bluetoothAutoReady === 'double-flick' ? 'double-flick' : 'still',
    onReady: () => {
      if (externalTimerActiveRef.current || multiEnabledRef.current || !timingOn() || manualEntryEnabled || anyModalOpenRef.current) return;
      const ph = phaseSnapshotRef.current;
      if (ph === 'idle' || ph === 'stopped') {
        warmupSound();
        timer.armFromCube();
        if (!scrambleGyroRef.current && gyroQuatRef.current) scrambleGyroRef.current = { ...gyroQuatRef.current };
        phaseSnapshotRef.current = (assessmentRef.current ? guidedInspection() : getSettings().inspectionSec) > 0 ? 'inspecting' : 'ready';
      }
    },
    onMoveSubscriber: (cb) => {
      const subs = bluetoothSubscribersRef.current;
      subs.add(cb);
      return () => { subs.delete(cb); };
    },
  });
  // 解法全屏浮层是唯一的例外:它盖住整屏,但讲的就是眼前这条打乱 —— 换题键(默认左右键)
  // 仍要能用,否则全屏形态下只能先关掉浮层才能换题。其余键照旧被吞(空格不能穿到后面预备计时)。
  const hintsOnlyRef = useRef(false);
  useEffect(() => { hintsOnlyRef.current = hintsSheetOpen && !otherModalOpen; }, [hintsSheetOpen, otherModalOpen]);
  // 换题(浮层里的键盘 / 手势共用):计时、预备、观察进行中不换 —— 那会把正在解的题换掉。
  const canSwitchScramble = useCallback(() => {
    if (multiEnabledRef.current) {
      const snapshot = multiTrainingRef.current?.snapshot();
      return Boolean(snapshot?.scrambleId && !snapshot.slots.length);
    }
    return timerCanSwitchScramble(phaseRef.current);
  }, []);
  const sheetPrevScramble = useCallback(() => { if (canSwitchScramble()) prevScramble(); }, [canSwitchScramble, prevScramble]);
  const sheetNextScramble = useCallback(() => { if (canSwitchScramble()) nextScramble(); }, [canSwitchScramble, nextScramble]);
  // Through a ref so rebinding a key doesn't tear down and re-add the window
  // listeners — and so the handler's dep array stays as it was.
  const resolvedKeymap = useMemo(() => resolveKeymap(settings.keymap), [settings.keymap]);
  const keymapRef = useRef(resolvedKeymap);
  useEffect(() => { keymapRef.current = resolvedKeymap; }, [resolvedKeymap]);
  useEffect(() => {
    const executeKeyboardDecision = (
      decision: ReturnType<typeof timerKeyDownDecision>,
      event: KeyboardEvent,
      modal: TimerKeyboardModalState,
    ) => {
      if (decision.preventDefault) event.preventDefault();
      if (decision.blurActiveElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      const command = decision.command;
      if (assessmentRef.current && (command.id === 'delete-last' || command.id === 'open-solve' || command.id === 'toggle-dns')) return;
      const currentSolves = solvesRef.current;
      const last = currentSolves[currentSolves.length - 1];
      const togglePenalty = (penalty: Penalty) => {
        if (!last) return;
        const next: Penalty = last.penalty === penalty ? 'ok' : penalty;
        updateSolve(last.id, { penalty: next });
      };

      switch (command.id) {
        case 'none':
          return;
        case 'press-down':
          if (padMode) return;
          onPressDown(command.warmupSound);
          return;
        case 'press-up':
          if (padMode) return;
          onPressUp();
          return;
        case 'reset':
          if (event.repeat || externalTimerOwnerRef.current !== null) return;
          if (assessmentRef.current?.lesson?.sensor && cubeStartedRef.current) {
            resetLessonSensor();
            return;
          }
          if (phaseSnapshotRef.current === 'running' && smartCubeInputBlocked()) {
            abortingSmartCubeRef.current = true;
            try {
              if (timerHandleRef.current.abortRun()) {
                phaseSnapshotRef.current = 'stopped';
                cubeStartedRef.current = false;
                smartCubeSoloController.setRunning(false);
                if (multiEnabledRef.current) multiTrainingRef.current?.finishActive();
              }
            } finally {
              abortingSmartCubeRef.current = false;
            }
            return;
          }
          reset();
          return;
        case 'mark-stage':
          attemptSplitRecorder.markStage(command.stage, runningClock.read());
          return;
        case 'mark-bld-memo':
          attemptSplitRecorder.markMemo(runningClock.read());
          return;
        case 'delete-last':
          swipeDeleteLast();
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
          (modal === 'hints-only' ? sheetNextScramble : nextScramble)();
          return;
        case 'prev-scramble':
          (modal === 'hints-only' ? sheetPrevScramble : prevScramble)();
          return;
        case 'toggle-fullscreen':
          void toggleFullscreen();
          return;
        case 'open-solve': {
          const index = currentSolves.length - command.offsetFromLast;
          if (index >= 0) setModalSolve({ s: currentSolves[index], idx: index });
          return;
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (padMode && e.code !== 'Escape') return;
      const modal: TimerKeyboardModalState = timerSoloModalState(anyModalOpenRef.current && !hintsOnlyRef.current, hintsOnlyRef.current);
      executeKeyboardDecision(timerKeyDownDecision({
        event,
        input: e,
        target: timerKeyboardTargetContext(e.target),
        modal,
        phase: phaseRef.current,
        timingEnabled: timingOn(),
        multiStageActive,
        bldMemoActive,
        keymap: keymapRef.current,
        solveCount: solvesRef.current.length,
      }), e, modal);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      executeKeyboardDecision(timerKeyUpDecision({
        event,
        input: e,
        target: timerKeyboardTargetContext(e.target),
        modalOpen: anyModalOpenRef.current,
        timingEnabled: timingOn(),
      }), e, 'none');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onPressDown, onPressUp, reset, resetLessonSensor, smartCubeInputBlocked, smartCubeSoloController, updateSolve, swipeDeleteLast, nextScramble, prevScramble,
    sheetNextScramble, sheetPrevScramble, toggleFullscreen, multiStageActive, bldMemoActive, timingOn, padMode]);

  // 计时进行中:点屏幕任何地方都停表。计时面板内由 useGestureWheel(surfaceRef)处理,
  // 这里只补面板之外的区域,并跳过面板内目标避免双触发(双触发会停表后立即重新进入 hold/观察)。
  useEffect(() => {
    const onDocDown = (e: PointerEvent) => {
      if (padMode) return;
      const t = e.target as Node | null;
      if (shouldIgnoreTimerTarget(t)) return;
      const insideSurface = !!(surfaceRef.current && t && surfaceRef.current.contains(t));
      if (timerShouldStopFromExternalPointer(phaseSnapshotRef.current, insideSurface)) {
        onPressDown();
      }
    };
    document.addEventListener('pointerdown', onDocDown);
    return () => document.removeEventListener('pointerdown', onDocDown);
  }, [onPressDown, padMode]);

  // Canonical tool effects are grouped into the settings panel by the Web host.
  const moreItems = useMemo<MoreMenuItem[]>(() => visibleTimerMoreActions({
    compactViewport: isMobile,
    drillActive: drillTarget !== null,
    event,
    fullscreen,
    solveCount: solves.length,
  }).map((action): MoreMenuItem => {
    const base = { ...action, label: tr(TIMER_MORE_ACTION_COPY[action.id]) };
    switch (action.id) {
      case 'more.marks':
        return { ...base, href: '/timer/marks' };
      case 'more.stats-mobile':
        return { ...base, onSelect: () => setStatsModalOpen(true) };
      case 'more.language-mobile':
        return {
          ...base,
          onSelect: () => {
            let next: 'en' | 'zh' = 'zh';
            if (i18n.language.startsWith('zh')) next = 'en';
            void i18n.changeLanguage(next);
            syncLangToUrl(next);
          },
        };
      case 'more.resources':
        return { ...base, href: '/timer?training=home' };
      case 'more.drill':
        return { ...base, onSelect: () => setDrillModalOpen(true) };
      case 'more.bld-helper':
        return { ...base, onSelect: () => setTool('bld-helper') };
      case 'more.fullscreen':
        return { ...base, onSelect: toggleFullscreen };
      case 'more.manual-entry':
        return { ...base, onSelect: () => setManualEntryOpen(true) };
      case 'more.replay':
        return { ...base, onSelect: handlePasteReplay };
      case 'more.solver':
        return { ...base, onSelect: () => setTool('solver') };
      case 'more.bulk':
        return { ...base, onSelect: () => setTool('bulk') };
      case 'more.print':
        return { ...base, onSelect: () => printControllerRef.current?.print() };
      case 'more.clear-event':
        return { ...base, onSelect: clearAll };
    }
  }), [clearAll, drillTarget, event, fullscreen, handlePasteReplay, i18n, isMobile, isZh, solves.length, toggleFullscreen]);

  const sessionHistory = useTimerSessionHistory(byEvent);

  // ── Derived display (digits text + color class) ─────────────────
  const stats = useMemo(() => timerSessionSummary(solves, event), [solves, event]);
  const trainingStatistics = useMemo(() => timerTrainingSummaries(solves, event, settings.trainingStartMode),
    [solves, event, settings.trainingStartMode]);
  const inspectionLimit = guided ? timer.snapshot().inspectionSec ?? guidedInspection() : settings.inspectionSec;
  const liveShare = useTimerLiveShare({ apiUrl: liveApiUrl, websocketUrl: websocketApiUrl('/v1/timer/live-shares/socket') }, {
    snapshot: () => {
      const machine = timer.snapshot();
      const now = performance.now();
      return {
        state: { context: getActiveSessionId(), sessionName: activePrintSessionName ?? '', event, scramble: displayScramble,
          controls: { contentId: selectedTimerPracticeContent(timerPracticeContents(event, { pllChain: true }), event, type222, null)?.id ?? 'solve',
            source: effectiveScrambleSource },
          guidance: { hint: displayedGuidance?.hint ?? null, correctionActive: displayedGuidance?.correctionActive ?? false,
            match: displayedGuidance?.match ?? null },
          phase: machine.phase, elapsedMs: machine.phase === 'running' ? Math.max(0, now - (machine.startedAtMs ?? now)) : machine.lastMs ?? 0,
          inspectionMs: machine.inspectionStartedAtMs === null ? 0 : Math.max(0, now - machine.inspectionStartedAtMs),
          inspectionSec: inspectionLimit, sampledAt: Date.now(), lastPenalty, trainingObservation: trainingTimingActive, timingEnabled: settings.timingEnabled, hideTime: settings.hideTime,
          precision: settings.precision, runningPrecision: settings.runningPrecision,
          appearance: { timerFont: settings.timerFont, timerFontScale: settings.timerFontScale,
            scrambleFont: settings.scrambleFont, scrambleFontScale: settings.scrambleFontScale, soloLayout: settings.soloLayout } },
        cube: { connected: cubeConnected, facelets: bluetoothCube.facelets, moves: liveMoves, algAnchored,
          quaternion: cubeConnected && settings.gyroEnabled && gyroQuatRef.current ? applyOrientation(gyroQuatRef.current, calibrationReferenceRef.current,
            { basis: sensorBasisForBrand(bluetoothCube.status.brand), mirror: mirrorForBrand(bluetoothCube.status.brand) }) : null },
        attempt: machine.phase === 'stopped' ? timerLiveCompletedAttempt(liveCompletionRef.current, getActiveSessionId(), event) : captureTimerLiveAttempt(smartCubeAttemptProducerRef.current, machine.phase === 'running' ? {
          startedAt: attemptStartedAtRef.current, event: eventAtStartRef.current, scramble: scrambleAtStartRef.current,
          trainingStartMode: machine.trainingStartMode } : null),
        history: sessionHistory.live(),
      };
    },
    detail: (id, context) => {
      if (context !== getActiveSessionId()) return null;
      const solve = sessionHistory.solves().find(s => s.id === id);
      return solve ? timerLiveSolveDetail(solve) : null;
    },
  }, !testing && !communityDisabled && !multiEnabled);
  const liveShareSettings = !testing && !communityDisabled && <TimerLiveShareSettings controller={liveShare} language={isZh ? 'zh' : 'en'} copy={browserClipboardTransport}
    watchBase={typeof window === 'undefined' ? 'https://cuberoot.me/timer/watch' : `${window.location.origin}${isZh ? '/zh' : ''}/timer/watch`} />;
  const colorClass = useMemo(() => {
    if (timer.phase === 'holding') return 'holding';
    if (timer.phase === 'ready') return 'ready';
    if (timer.phase === 'running') return 'running';
    if (timer.phase === 'inspecting') {
      if (trainingTimingActive) return 'inspection';
      const penalty = inspectionPenalty(timer.inspectionDisplayMs, inspectionLimit);
      if (penalty === 'DNF') return 'inspection-dnf';
      if (penalty === '+2') return 'inspection-plus2';
      const sec = Math.floor(timer.inspectionDisplayMs / 1000);
      if (sec >= 12) return 'inspection-warn-12';
      if (sec >= 8) return 'inspection-warn-8';
      return 'inspection';
    }
    if (timer.phase === 'stopped' && (lastPenalty === 'DNF' || lastPenalty === 'DNS')) return 'dnf';
    return '';
  }, [timer.phase, timer.inspectionDisplayMs, inspectionLimit, lastPenalty, trainingTimingActive]);

  const resumed = timer.phase === 'idle' ? assessment?.solves.at(-1) : undefined;
  const digitsText = useCallback(() => {
    return formatTimerTimingDisplay({
      displayMs: resumed?.timeMs ?? (timer.phase === 'running' ? runningClock.read() : timer.displayMs),
      hideTime: settings.hideTime,
      inspectionDisplayMs: timer.inspectionDisplayMs,
      inspectionLimitSec: inspectionLimit,
      trainingObservation: trainingTimingActive,
      lastPenalty,
      phase: resumed ? 'stopped' : timer.phase,
      precision: settings.precision,
      runningPrecision: settings.runningPrecision,
      timingEnabled: settings.timingEnabled,
    });
  }, [runningClock, resumed, timer.phase, timer.inspectionDisplayMs, timer.displayMs, inspectionLimit, lastPenalty, settings.hideTime, settings.precision, settings.runningPrecision, settings.timingEnabled, trainingTimingActive]);


  // 短按进入 holding 时屏幕仍显示上一把成绩,排名徽章也应保持不动；长按到 ready
  // 后读数已清零,再隐藏徽章。inspectionDisplayMs 用来排除观察阶段里的 holding。
  const rankBadgePhase = !simulationAttempt.current && (timer.phase === 'stopped'
    || (timer.phase === 'holding' && timer.lastMs !== null && timer.inspectionDisplayMs === 0));
  // Rank badge centis from the last effective time (DNF -> null). 练习模式(计时关)下
  // timer.lastMs 可能还残留关闭前最后一次真实成绩 —— 没有新成绩产生,徽章不该显示。
  const rankCentis = useMemo<number | null>(() => {
    if (!settings.timingEnabled) return null;
    if (!rankBadgePhase || timer.lastMs === null || !Number.isFinite(timer.lastMs)) return null;
    if (lastPenalty === 'DNF' || lastPenalty === 'DNS') return null;
    const ms = lastPenalty === '+2' ? timer.lastMs + 2000 : timer.lastMs;
    return Math.round(ms / 10);
  }, [rankBadgePhase, timer.lastMs, lastPenalty, settings.timingEnabled]);

  const scrambleCapability = timerScrambleCapability(event);
  const nativeRandomMoves = scrambleCapability?.kind === 'shared'
    && scrambleCapability.provider === 'native-random-move';
  const realSourceAvailable = timerSupportsRealWcaScrambles(event) && !(event === '222' && type222 === '3gen');
  const effectiveScrambleSource = !realSourceAvailable && settings.scrambleSource === 'wca'
    ? 'random' : settings.scrambleSource;
  useEffect(() => {
    // A formula deep link cannot consume an official pool that does not exist.
    // Keep its content identity and make all source consumers use the real fallback.
    if (!realSourceAvailable && settings.scrambleSource === 'wca') updateSettings({ scrambleSource: 'random' });
  }, [realSourceAvailable, settings.scrambleSource]);
  const randomSourceOptionLabel = nativeRandomMoves
    ? tr({ zh: '练习用随机转动', en: 'Practice random moves' })
    : tr(TIMER_SCRAMBLE_SOURCE_COPY.randomOption);
  // 「难度」开关的挂点。开关的可用性归打乱来源那两个配置组件(只有它们知道当前项目 / 当前
  // 比赛能不能按难度筛),但它属于顶栏这排常驻控件 —— 所以状态留在原处,DOM 用 portal 送上来。
  // 用 state 而非 ref:portal 的目标必须在子组件渲染时已存在,ref.current 那一帧还是 null。
  const [diffSlot, setDiffSlot] = useState<HTMLSpanElement | null>(null);
  const [wcaSourceSlot, setWcaSourceSlot] = useState<HTMLDivElement | null>(null);
  const [mergeSlot, setMergeSlot] = useState<HTMLDivElement | null>(null);
  const historyWorkspaceRef = useRef<TimerHistoryWorkspaceHandle>(null);
  const [historyQuery, setHistoryQuery] = useState('');

  // Keep the scrambler's workspace stable as soon as multiple cubes are
  // connected, including a second connection added during an ongoing solve.
  const distractionFree = !showTrainingCubes && timer.phase === 'running' && !prefersReducedMotion;
  // Opt-in, and stronger than `distractionFree`: that one only fades
  // .surface-chrome, this also takes the results panel; docked solutions stay. It is
  // NOT gated on prefers-reduced-motion — the user asked for things to be
  // hidden, not animated; the reduced-motion block below drops the transition.
  const hideAllUi = !showTrainingCubes && timerHidesRunningUi(timer.phase, settings);
  const sourceControlsEnabled = !guided && timer.phase !== 'running';
  const cameraLabel = cameraOpen ? tr({ zh: '关闭摄像头计时', en: 'Close camera timer' }) : tr({ zh: '视频复盘', en: 'Video reconstruction' });
  const cubeReviewCanOpen = cubeConnected && cameraSupportedEvent && !cameraOpen && !cameraWaiting
    && (timer.phase === 'ready' || timer.phase === 'inspecting');
  const cameraToggleDisabled = !timerCanSwitchScramble(timer.phase) || cameraWaiting;
  const openTimedCamera = (deviceId?: string) => {
    if (!timedCameraAllowed || cameraToggleDisabled) return;
    void setVideoReview(null);
    connectCamera(deviceId);
    if (!cameraMounted) {
      setCameraMounted(true);
      void import('../_lib/storage/legacy-camera').then(module => module.importLegacyCameraSession()).catch(() => {});
    }
    setCameraOpen(true);
  };
  const simulationLabel = tr({ zh: '模拟', en: 'Simulate' });
  const simulationReportTitle = tr({ zh: '模拟复盘', en: 'Simulated reconstruction' });
  const chooseSimulationFile = () => {
    if (timedCameraAllowed && !cameraToggleDisabled) simulationFileInput.current?.click();
  };

  // ── Side-panel body ─────────────────────────────────────────────
  const renderPanelBody = (tab: PanelTab) => {
    if (tab === 'times') {
      return (
        <HistoryPanel ref={historyWorkspaceRef} onMigrate={guided ? undefined : () => { setMigrating(true); setSettingsOpen(true); }} onBlockingChange={setHistoryOverlayOpen}
          minimal
          searchQuery={historyQuery}
          onSearchQueryChange={setHistoryQuery}
          historyContextKey={`${activeSessionId}|${event}`}
          solves={solves}
          isZh={isZh}
          rollingStatColumns={settings.statsRollingColumns}
          onRowClick={(s, idx) => setModalSolve({ s, idx })}
          onQuickPenalty={(id, p) => updateSolve(id, { penalty: p })}
          onQuickDelete={quickDeleteSolve}
          onBulkDelete={ids => { if (!deleteSessionSolves(activeSessionId, event, ids)) return false; reloadActiveSession(); return true; }}
          onQuickComment={(s, idx) => setModalSolve({ s, idx })}
        />
      );
    }
    if (tab === 'stats') {
      return <TimerStatisticsWorkspace compact view={tab} language={isZh ? 'zh' : 'en'} event={event} solves={solves}
        labels={timerStatsPanelLabels(isZh ? 'zh' : 'en')} rollingColumns={settings.statsRollingColumns}
        onRollingColumnsChange={statsRollingColumns => updateSettings({statsRollingColumns})}
        targetMs={targetMs} practiceChoices={practiceChoices} sessionData={statisticsSessions} activeSessionId={activeSessionId}
        onOpenFull={() => setStatsModalOpen(true)} />;
    }
    return null;
  };

  // 解法提示(仅 333)。同一个组件在两处挂点里二选一:桌面进左侧 .shell-rail(展开成竖栏),
  // 手机进顶栏那一组控件的末尾(点开 = 全屏浮层)。写成一个变量,免得两处各写一遍 props。
  const solverHintPanel = !guided && !douyin && hasTrainingSolution(event)
    ? <TimerTrainingSolution key={JSON.stringify([event, scramble, settings.cnMode])}
        event={event} scramble={scramble} mode={settings.cnMode} language={isZh ? 'zh' : 'en'}
        onBlockingChange={setSolverBlocking} onOpen={isDesktop ? undefined : closeResultsPanel} />
    : !guided && !douyin && timerSupportsStageSolver(event)
    ? (
        <SolverHintPanel
          scramble={scramble}
          solutionsFooter={wcaSource && <ScrambleStatistics panel compId={wcaSource.ci} event={wcaSource.e}
            scramble={scramble} solutionScramble={scramble} resolveOriginal />}
          onScrambleChange={!testing && timerCanSwitchScramble(timer.phase) ? manualScrambles => {
            if (!canSwitchScramble()) return;
            updateSettings({ scrambleSource: 'manual', manualScrambles });
            void setSourceParam('manual');
            setManualEditing(false);
          } : undefined}
          isZh={isZh}
          autoCollapseOnReady={!showTrainingCubes && timer.phase === 'ready' && bluetoothCube.status.connected}
          autoOpenOnSolve={solverOpenRequest}
          onBlockingChange={setSolverBlocking}
          resultsPanelOpen={!isDesktop && panelTab !== null}
          onOpen={isDesktop ? undefined : closeResultsPanel}
          onPrevScramble={sheetPrevScramble}
          onNextScramble={sheetNextScramble}
        />
      )
    : null;

  // Live and completed reconstruction share the desktop dock. Both expand
  // naturally with the document; narrow screens show live moves below the timer.
  const liveSolutionPanel = !cameraCapturing && !showTrainingCubes && timer.phase === 'running' && liveSolve ? (
    <TimerLiveSolutionPanel language={isZh ? 'zh' : 'en'}>
      <LiveReconstructReport key={liveSolve.id} solve={liveSolve} liveGyroSamples={liveSolve.liveGyroSamples} isZh={isZh} live liveStageTarget={liveStageTarget} />
    </TimerLiveSolutionPanel>
  ) : null;

  // 桌面复盘占右栏；窄屏在 recordSolve 中直接进入整屏成绩详情。
  const cameraReportStatus = (solve: Solve) => {
    if (!solve.videoReconstruction || solve.videoReconstruction === 'solved' || solve.moves?.length) return;
    if (cameraRecovery?.id === solve.id) return <SimulationFileProgress workspace={cameraRecovery.workspace} />;
    if (isCameraPending(solve.id)) return <CameraReconstructionProgress workspace={cameraWorkspace} solveId={solve.id}
      simulated={simulationResult?.solve.id === solve.id} />;
    const reconstruction = cameraWorkspace?.getSnapshot().timerReconstructions[solve.id]
      ?? (cameraReplay?.id === solve.id ? cameraReplay.reconstruction : undefined);
    const missingSolvedEnd = reconstruction?.result?.bidirectional_fallback === 'No corroborated flat solved end frame';
    return <p role="status">{missingSolvedEnd
      ? tr({ zh: '结尾画面无法确认魔方已还原。', en: 'The closing frames did not show enough of the cube to verify the solve.' })
      : tr({ zh: '视频复盘未完成', en: 'Video reconstruction incomplete' })}</p>;
  };
  const simulationRecapNote = (id: string) => {
    if (simulationResult?.solve.id !== id || !simulationResult.fileRecovery) return null;
    const message = simulationResult.liveMessage;
    return <p>{message?.includes('timed out')
      ? tr({ zh: '实时搜索超时，已用原视频补读。', en: 'Live search timed out. Recovered from the original video.' })
      : message === 'Search state limit'
        ? tr({ zh: '实时搜索达到上限，已用原视频补读。', en: 'Live search reached its limit. Recovered from the original video.' })
        : tr({ zh: '已用原视频补读。', en: 'Recovered from the original video.' })}</p>;
  };
  const isSimulationRecap = recapSolve !== null && simulationResult?.solve.id === recapSolve.id;
  const solveRecap = recapSolve ? (
    <SolveRecap
      key={recapSolve.id}
      solve={recapSolve}
      previewOnly={isSimulationRecap}
      title={isSimulationRecap ? simulationReportTitle : undefined}
      reportStatus={cameraReportStatus(recapSolve)}
      sourceVideo={<>{simulationRecapNote(recapSolve.id)}{!modalSolve && cameraReplayId === recapSolve.id ? cameraSourceVideo : undefined}</>}
      isZh={isZh}
      history={byEvent[recapSolve.event] ?? []}
      onFull={() => {
        const idx = solves.findIndex(s => s.id === recapSolve.id);
        autoRecapDismissGestureRef.current.reset();
        autoRecapInputBlockedRef.current = true;
        setModalSolve({ s: recapSolve, idx: idx >= 0 ? idx : solves.length - 1, autoRecap: true, simulated: isSimulationRecap });
      }}
      onDismiss={() => setRecapId(null)}
      onUseScramble={isSimulationRecap ? undefined : useScramble}
      onReconFeedback={isSimulationRecap ? undefined : (ok) => updateSolve(recapSolve.id, { reconOk: ok })}
    />
  ) : null;

  const retryDisplayedScramble = () => {
    if (ordinaryFailed) { setOrdinaryRetry(value => value + 1); return; }
    if (seedFailed) { setSeedRetry(value => value + 1); return; }
    if (byStepsFailed) {
      setByStepsRetry((value) => value + 1);
      return;
    }
    if (randomOptimalFailed) {
      const source = randomOptimalSourceRef.current;
      if (!source) return;
      retryOptimal333(source);
      setRandomOptimalRetry((value) => value + 1);
      return;
    }
    if (trainerMiss === 'rare' || trainerMiss === 'error') {
      const spec = trainerSpecRef.current;
      if (!spec) return;
      retryTrainer(spec);
      if (randomOptimalRequested) {
        const source = randomOptimalSourceRef.current;
        if (!source) return;
        retryOptimal333(source);
        setRandomOptimalRetry((value) => value + 1);
      } else {
        setTrainerRetry((value) => value + 1);
      }
      return;
    }
    if (cstimerFailed) { setCstimerRetry((value) => value + 1); return; }
    if (wcaSourceFailed) setWcaRetry((value) => value + 1);
  };
  const scrambleStatusReason = ordinaryFailed ? 'error-generated' : ordinaryLoading ? 'loading-generated' : seedFailed ? 'error-generated' : seedLoading ? 'loading-generated' : randomOptimalLoading
    ? 'loading-optimal'
    : scrambleLoading
      ? 'loading-real'
      : cstimerLoading || trainerLoading || byStepsLoading
        ? 'loading-generated'
        : byStepsFailed
          ? 'error-steps'
          : randomOptimalFailed
            ? 'error-optimal'
            : cstimerFailed
              ? 'error-generated'
              : wcaSourceFailed
                ? 'error-real'
                : trainerMiss === 'error'
                  ? 'error-generated'
                  : trainerMiss === 'empty'
                  ? 'empty-trainer'
                  : trainerMiss === 'rare'
                    ? 'rare-trainer'
                    : wcaSourceEmpty
                      ? timerWcaScrambleEmptyReason({
                          competitionUnindexed: isWcaCompUnindexed(wcaSpec),
                          hasByStepsFilter: Boolean(wcaStep),
                          hasDifficultyFilter: Boolean(wcaSpec.diff),
                          hasTypeFilter: Boolean(wca222Type),
                          mode: wcaSpec.mode,
                        })
                      : null;
  const scrambleStatus = scrambleStatusReason ? timerScrambleStatus(scrambleStatusReason) : null;
  const stripStatus: React.ComponentProps<typeof TimerScrambleStrip>['status'] = scrambleStatus
    ? scrambleStatus.retryable
      ? {
          kind: scrambleStatus.kind,
          message: tr(scrambleStatus.message),
          onRetry: retryDisplayedScramble,
          retryLabel: tr(TIMER_SCRAMBLE_CLICK_TITLE_COPY.retry),
        }
      : {
          kind: scrambleStatus.kind,
          message: tr(scrambleStatus.message),
          delayedAction: randomOptimalLoading ? {
            key: `${randomOptimalKey}|${currentScrambleEntryId}|${randomOptimalRetry}`,
            delayMs: 5000,
            label: tr({ zh: '切换为非最优打乱', en: 'Switch to non-optimal scrambles' }),
            onSelect: () => {
              releaseOptimal333();
              updateSettings({ wcaUseOptimal: false });
            },
          } : undefined,
        }
    : undefined;
  const requestedScrambleAction = timerScrambleClickEffect(
    settings.scrambleClickAction,
    displayScramble.length > 0,
    attemptCanStart,
    scrambleStatus?.retryable === true,
    manualEntryEnabled,
  );
  // Only submitting a lesson attempt advances its assigned scramble.
  const scrambleClickEffect = lesson && requestedScrambleAction === 'next' ? 'none' : requestedScrambleAction;

  const scrambleClipboard = !layoutEditing && timerCanSwitchScramble(timer.phase)
    ? { localize: tr, writeText: browserTimerToolTransport.copy } : undefined;

  const panelCube = trainingCubes.handlesRef.current.get(bluetoothPanelCubeId) ?? bluetoothCube;
  const trainingCubeLabel = (id: string | null) => {
    const index = listedCubes.findIndex(cube => cube.id === id);
    const name = listedCubes[index]?.deviceName ?? '';
    return index < 0 ? '—' : `${index + 1} ${name}`;
  };
  const manualEditor = settings.scrambleSource === 'manual' && manualEditing ? <ManualScrambleQueueEditor
    inputRef={manualScrambleInput} inline disabled={timer.phase !== 'idle' && timer.phase !== 'stopped'}
    ariaLabel={tr({ zh: '手动输入打乱', en: 'Manual scramble input' })}
    placeholder={tr({ zh: '输入打乱，回车提交', en: 'Enter scramble, press Enter to apply' })}
    value={settings.manualScrambles}
    onChange={manualScrambles => { updateSettings({ manualScrambles }); setManualEditing(parseManualScrambleQueue(manualScrambles).length === 0); }}
  /> : undefined;
  const parallel = multiEnabled && multiSnapshot.slots.length > 0;
  const scramblerName = (index: number) => {
    const name = index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
    return tr({ zh: `陪练 ${name}`, en: `Scrambler ${name}` });
  };
  const nextScrambler = multiSnapshot.slots.indexOf(multiSnapshot.queue[0]);
  const preparingCube = multiSnapshot.cubes.find(cube => cube.id === multiSnapshot.scrambleId);
  const activeTrainingCube = multiSnapshot.cubes.find(cube => cube.id === multiSnapshot.activeId);
  // Once the lesson accepts a grip or a 2×2 corner setup, matching the
  // remaining 3×3 stickers would incorrectly instruct the learner to turn.
  const lessonReady = useSyncExternalStore(lessonSensor?.subscribe ?? subscribeNone,
    () => lessonSensor?.snapshot()?.status === 'active', () => false);
  const displayedGuidance = multiEnabled ? preparingCube?.guidance
    : lessonReady ? { match: timer.phase !== 'running' ? true : null, correctionActive: false, hint: null }
    : scrambleGuidance;
  const bluetoothDialog = supportsSmartCube && bluetoothOpen && (
    <BluetoothModal anchorRef={bluetoothButtonRef} isZh={isZh} cube={panelCube} {...cubeConnection.modalProps}
      scramblers={multiEnabled ? { count: scramblerCount, onChange: setScramblerCount } : undefined}
      {...trainingCubePanelProps(trainingCubes, multiEligible, bluetoothPanelCubeId, setBluetoothPanelCubeId, cubeDisplayStatus)}
      onResetGyro={() => resetSmartCubeOrientation(bluetoothPanelCubeId)}
      allowDeviceCalibration={bluetoothPanelCubeId !== activeCubeIdRef.current || timer.phase === 'idle' || timer.phase === 'stopped'}
      macPrompt={macPrompt} onSubmitMac={mac => resolveMac(mac)} onCancelMac={() => resolveMac(null)}
      onClose={() => {
        trainingCubes.cancelConnect();
        cubeConnection.stop();
        setBluetoothOpen(false);
      }}
      onConnect={connectFromBluetoothModal} />
  );



  return (
    <TimerWorkspace soloLayout={settings.soloLayout} resizeLabel={tr({ zh: '拖动调整侧栏宽度', en: 'Drag to resize panel' })} panelOpen={Boolean(panelTab) && !liveSolutionPanel} recap={liveSolutionPanel ?? solveRecap}
      className={`timer-shell${assessment ? ' course-timer' : ''}${lesson ? ' lesson-timer' : ''}${fullscreen ? ' fullscreen' : ''}${distractionFree ? ' is-solving' : ''}${hideAllUi ? ' hide-ui' : ''}${isDesktop && (panelTab || recapSolve || liveSolutionPanel) ? ' panel-open' : ''}${isDesktop && (liveSolutionPanel || (recapSolve && !panelTab)) ? ' recap-open' : ''}`}
      data-layout-editing={layoutEditing ? '' : undefined}
      data-solving={timer.phase === 'running' ? 'true' : undefined}
      data-camera-capture={cameraCapturing && timer.phase === 'running' ? '' : undefined}
      data-mini-program-fullscreen={fullscreen && miniProgramFullscreen ? '' : undefined}
      data-live-reconstruction={liveSolutionPanel ? '' : undefined}
      data-pll-chain={isPllChain ? '' : undefined}
    >
      {trainingCubes.connections}
      {pllChain.orderOpen && <PllChainOrderDialog order={pllChain.order} cases={pllChain.cases} defaults={pllChain.defaults}
        onSave={pllChain.saveOrder} onClose={() => pllChain.setOrderOpen(false)} />}
      {videoReview && <TimerVideoReviewDialog scramble={cameraSupportedEvent ? reviewScramble ?? scramble : ''} cubeComparison={reviewCube && { capture: reviewCube, solveOpening: solve333, render: solve =>
          <LiveReconstructReport key={solve.id} solve={solve} isZh={isZh} hideDate hideActions /> }}
        onClose={() => void setVideoReview(null)}
        onTimedCapture={timedCameraAllowed && !cameraToggleDisabled ? openTimedCamera : undefined}
        onSimulateCamera={timedCameraAllowed && !cameraToggleDisabled ? chooseSimulationFile : undefined} />}
      {timedCameraAllowed && <input ref={simulationFileInput} hidden type="file" accept="video/*,.mp4,.mov,.webm" onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file || !timedCameraAllowed || cameraToggleDisabled) return;
        void setVideoReview(null);
        simulateCamera(file, () => {
          const clock = timerHandleRef.current;
          if (!externalTimerActiveRef.current && simulationAttempt.current && clock.snapshot().phase === 'running') clock.onPressDown();
        });
        setSimulationFile(file);
        setCameraMounted(true);
        setCameraOpen(true);
      }} />}
      <TimerPrintController
        currentResult={digitsText}
        currentScramble={displayScramble}
        currentScrambleSource={nativeRandomMoves && effectiveScrambleSource === 'random'
          ? randomSourceOptionLabel
          : timerPrintScrambleSource(
              effectiveScrambleSource,
              isZh ? 'zh' : 'en',
              wcaSrcDisplay ? `${wcaSrcDisplay.name} ${wcaSrcDisplay.meta}` : undefined,
            )}
        event={event}
        language={isZh ? 'zh' : 'en'}
        ref={printControllerRef}
        sessionName={activePrintSessionName}
        solves={solves}
        transport={browserPrintTransport}
      />

      {/* ── Topbar ──────────────────────────────────────────── */}
      <TimerSoloPage fullscreenExit={{ label: tr({ zh: '退出全屏', en: 'Exit fullscreen' }), onExit: toggleFullscreen }}
        keepPreviewInline={showTrainingCubes} resizeLabel={tr({ zh: '拖动调整侧栏宽度', en: 'Drag to resize panel' })} tools={{
          tool: tool,
          event: event,
          scramble: scramble,
          language: timerLanguage,
          randomOptions: { cnMode: settings.cnMode, scramble222Mode: get222Mode() },
          transport: browserTimerToolTransport,
          onClose: () => setTool(null)
        }}
        topbar={{
          brand: <PageBackLink fallback={competition ? '/comp-sim' : testing ? '/platform' : '/'} className="tb-btn shell-topbar-home" data-no-timer
            onClick={assessment ? e => {
              e.preventDefault();
              if (timer.phase === 'running') return;
              timer.cancelArm();
              assessment.onExit();
            } : undefined} />,
          controls: (
          <>
          {!testing && !communityDisabled && <TimerLiveShareStatus controller={liveShare} language={isZh ? 'zh' : 'en'} />}
          {!lesson?.smartCubeOnly && trainingOrg && trainingAssignment &&
            <HomeworkProgressLink org={trainingOrg} assignment={trainingAssignment} />}
          {!testing && showReconTestEntry(isAdmin, cubeConnected, event, false) && <ReconTestPicker
            canSelect={cubeConnected && (timer.phase === 'idle' || timer.phase === 'stopped')}
            onSelect={useReconTestScramble} />}
          {!douyin && !multiEnabled &&
            <button type="button" className="tb-btn timer-camera-toggle" data-no-timer
              aria-label={cameraLabel} aria-haspopup={cameraOpen ? undefined : 'dialog'} aria-expanded={cameraOpen || !!videoReview} disabled={cameraToggleDisabled && !cubeReviewCanOpen}
              onClick={() => {
                if (cameraOpen) {
                  closeCamera();
                  return;
                }
                if (cubeReviewCanOpen) timer.cancelArm();
                void setVideoReview(true);
              }}>
              <Video size={16} aria-hidden />
            </button>}
          <WebTimerDeviceCenter onMenuOpenChange={setDeviceMenuOpen}
            triggerRef={bluetoothButtonRef}
            className="shell-topbar-device-center"
            cube={supportsSmartCube ? bluetoothCube : undefined}
            cubeOnly={lesson?.smartCubeOnly}
            onCube={connectSmartCubeCenter}
            extraItems={supportsSmartCube && fakeCubeEnabled ? [{
                id: 'dev-fake-cube',
                iconKey: 'fake-cube' as const,
                label: tr({ zh: '假魔方', en: 'Fake cube' }),
                onSelect: () => setDevFakeCubeOpen(true),
            }] : []}
          >
            {supportsSmartCube && fakeCubeEnabled && (
              <DevFakeCubePanel
                open={devFakeCubeOpen}
                onClose={() => setDevFakeCubeOpen(false)}
                connected={bluetoothCube.status.connected}
                deviceName={bluetoothCube.status.deviceName ?? null}
                onConnect={bluetoothCube.connect}
                onDisconnect={bluetoothCube.disconnect}
                scramble={timerSmartCubeAttemptScramble(event, scramble, settings.preScrT)}
              />
            )}
          </WebTimerDeviceCenter>
          <TimerTrainingMenu onOpenChange={changeToolbarMenu} assessment={guided} assignedContent={competition?.sourceLabel ?? lesson?.contentLabel} currentEvent={event} onTimerEventChange={selectEvent}
            disabled={!sourceControlsEnabled} showProject
            onAdvancedSettings={() => setSettingsOpen(true)}
            sourceControl={competition || isPllChain ? () => null : onSelectCases => <TimerScrambleSourceSelect onOpenChange={changeToolbarMenu}
            readOnly={guided} showArrow={false}
            disabled={!sourceControlsEnabled}
            className="shell-scramble-source-select"
            triggerClassName="shell-players-select"
            popupClassName="shell-scramble-source-popup"
            labels={{
              ariaLabel: tr(TIMER_SCRAMBLE_SOURCE_COPY.title),
              real: tr(TIMER_SCRAMBLE_SOURCE_COPY.wca),
              realOption: tr(TIMER_SCRAMBLE_SOURCE_COPY.wcaOption),
              random: tr(TIMER_SCRAMBLE_SOURCE_COPY.random),
              randomOption: randomSourceOptionLabel,
              manual: tr(TIMER_SCRAMBLE_SOURCE_COPY.manual),
              manualOption: tr(TIMER_SCRAMBLE_SOURCE_COPY.manualOption),
            }}
            value={effectiveScrambleSource}
            realAvailable={realSourceAvailable}
            trainingItems={onSelectCases ? [{ value: 'cases', label: tr({ zh: '选定情况', en: 'Selected cases' }) }] : []}
            onTrainingChange={onSelectCases}
            onChange={(scrambleSource) => {
              if (scrambleSource === 'manual') {
                focusManualScrambleEditor(manualScrambleInput, () => {
                  setManualEditing(true);
                  updateSettings({ scrambleSource });
                });
              } else {
                updateSettings({ scrambleSource });
              }
              void setSourceParam(scrambleSource === 'wca' ? null : scrambleSource);
            }}
            realValue="wca"
            realMenuContent={<div ref={setWcaSourceSlot} />}
          />}
            beforeSettings={<>
          {isPllChain && <Tooltip content={tr({ zh: '调整顺序', en: 'Edit order' })}>{tip => (
            <button {...tip} type="button" className="tb-btn" data-no-timer
              aria-label={tr({ zh: '调整顺序', en: 'Edit order' })}
              disabled={!pllChain.ready || !['idle', 'stopped'].includes(timer.phase)}
              onClick={() => pllChain.setOrderOpen(true)}><ListOrdered size={18} /></button>
          )}</Tooltip>}
          <span className="shell-topbar-diff" data-no-timer ref={setDiffSlot} />
            </>}
          />
          {/* 解法提示(手机形态)。桌面同一个组件挂在左侧 .shell-rail 里(见下),
              这里是二选一 —— 两处同时挂就有两个实例抢同一个 ?hints。 */}

          </>
        ),
        }}
        stage={{
          className: "shell-main",
          fullscreen: fullscreen,
          rankings: !assessment && settings.rankScopes.length > 0 && rankBadgePhase && solves.length > 0 ? (
            <RankBadge eventId={event} centis={rankCentis} type="single" country={rankCountry} isZh={isZh} scopes={settings.rankScopes} wcaId={authUser?.wcaId} />
          ) : undefined,
          source: competition ? null : assessment?.progress ?? (!guided && !douyin && !isPllChain && <ScrambleSourceBar onDifficultyOpenChange={setDifficultyOpen} disabled={!sourceControlsEnabled || !timerCanSwitchScramble(timer.phase)} event={event} isZh={isZh} diffSlot={diffSlot} mergeSlot={mergeSlot} wcaSourceSlot={wcaSourceSlot} />),
          devices: !lesson || timer.phase === 'idle' ? assessment?.devices : undefined,
          statistics: assessment ? assessment.statistics : <TimerStatRail
            ariaExpanded={panelTab != null}
            language={timerLanguage}
            sessionName={trainingOrg && trainingAssignment ? tr({ zh: '本机成绩', en: 'On device' }) : activePrintSessionName}
            summary={stats}
            trainingSummaries={trainingStatistics}
            panelActions={{ openTimes: () => setPanelTab('times'), openStats: () => openResultsTab('stats'),
              statsOpen: panelTab === 'stats', close: closeResultsPanel }}
          />,
        }}
        solver={solverHintPanel}
        timing={{
phase: timer.phase,
colorClass: `${colorClass} tf-${settings.timerFont}`.trim(),
fontScale: settings.timerFontScale,
digits: manualEntryEnabled ? <TimerManualInput
              key={JSON.stringify([activeSessionId, event])}
              entryId={currentScrambleEntryId}
              active={!anyModalOpen && !manualEditing}
              event={event}
              currentScramble={displayScramble}
              labels={timerManualEntryCopy(timerLanguage)}
              disabled={layoutEditing || !attemptCanStart}
              onOpen={() => setManualEntryOpen(true)}
              onSubmit={value => {
                const solve = makeManualSolve(value, currentScrambleEntry, displayScramble);
                appendPracticeSolve(solve);
                nextScramble();
                return true;
              }}
            /> : <SoloDigits clock={runningClock} format={digitsText} padHost={guided ? undefined : {
              down: () => onPressDown(true), up: onPressUp, cancel: timer.cancelPress,
              running: () => phaseSnapshotRef.current === 'running', indicator: timer.phase === 'ready' ? 'ready' : timer.phase === 'holding' ? 'holding' : 'idle',
              enabled: !anyModalOpen && !layoutEditing && settings.timingEnabled && !smartCubeInputBlocked() && !externalTimerActive,
            }} />,
digitsRef: digitsRef,
surfaceRef: surfaceRef,
className: isTimerCustomCube(event) ? `timing-surface--high-order ${targetFeedbackClass ?? ''}` : targetFeedbackClass,
onMouseDown: onCenterMouseDown,
onMouseUp: onCenterMouseUp,
scrambleSlot: isPllChain ? <>
            {pllChain.ready ? <PllChainProgress order={pllChain.shownOrder} completed={pllChain.completed} interrupted={pllChain.interrupted} />
              : <span data-no-timer>{pllChain.failed ? <button type="button" onClick={pllChain.retry}>{tr({ zh: 'PLL 加载失败，重试', en: 'PLL loading failed. Retry' })}</button> : tr({ zh: '加载中…', en: 'Loading…' })}</span>}
            {pllChain.syncState === 'error' && <span role="alert">{tr({ zh: '顺序同步失败，请重试保存', en: 'Order sync failed. Save again to retry.' })}</span>}
            </> : <>
            {parallel && <div className="training-scramblers" data-no-timer>
              {manualEditor && <div className="training-manual-editor">{manualEditor}</div>}
              {multiSnapshot.slots.map((id, index) => {
                const cube = multiSnapshot.cubes.find(c => c.id === id);
                const text = cube?.context?.scramble ?? '';
                const pending = id && id === multiSnapshot.scrambleId;
                const position = id ? multiSnapshot.queue.indexOf(id) : -1;
                return <section key={index} aria-label={scramblerName(index)}>
                  <div className="training-scramble-status">
                    <strong>{scramblerName(index)}</strong>
                    <span>{trainingCubeLabel(id)}</span>
                    {position >= 0 && <strong className="training-cube-status" data-status="queued">
                      {position === 0 ? tr({ zh: '下一颗', en: 'Up next' }) : tr({ zh: '已就绪', en: 'Ready' })}
                    </strong>}
                  </div>
                  <TimerScrambleStrip clipboard={scrambleClipboard} key={cube?.context?.id ?? 'pending'}
                    compact={settings.compactScramble} font={settings.scrambleFont} fontScale={settings.scrambleFontScale}
                    copiedLabel={tr({ zh: '已复制', en: 'Copied' })} timingEnabled={false}
                    correctionActive={cube?.guidance.correctionActive} hint={cube?.guidance.hint} match={cube?.guidance.match}
                    scramble={formatScrambleForEvent(event, normalizeWcaScramble(text) ?? text)}
                    verificationLabels={{ copiedCorrection: tr({ zh: '已复制原打乱', en: 'Copied the scramble' }) }}
                    fallback={tr({ zh: '等待打乱', en: 'Waiting for scramble' })}
                    status={pending ? stripStatus : undefined}
                  />
                </section>;
              })}
            </div>}
            {multiEnabled && !parallel && <div className="training-scramble-status" data-no-timer>
              <span>{tr({ zh: '打乱', en: 'Scramble' })}: {multiSnapshot.scrambleId ? trainingCubeLabel(multiSnapshot.scrambleId) : tr({ zh: '全部已就绪', en: 'All prepared' })}</span>
              {multiSnapshot.cubes.filter(cube => cube.stage === 'queued').map(cube => <span key={cube.id}>
                {tr({ zh: '待练', en: 'Queued' })}: {trainingCubeLabel(cube.id)}
              </span>)}
            </div>}
            {!parallel && (!multiEnabled || Boolean(multiSnapshot.scrambleId)) && <TimerScrambleStrip
              clipboard={scrambleClipboard}
              editor={manualEditor}
              compact={settings.compactScramble}
              copiedLabel={tr({ zh: '已复制', en: 'Copied' })}
              correctionActive={displayedGuidance?.correctionActive ?? false}
              fallback={settings.scrambleSource === 'manual' && manualQueue.length === 0
                ? ''
                : '—'}
              fallbackKind="empty"
              font={settings.scrambleFont}
              fontScale={settings.scrambleFontScale}
              hint={displayedGuidance?.hint ?? null}
              match={displayedGuidance?.match ?? null}
              nonOptimal={wcaNonOptimal ? {
                label: tr(TIMER_WCA_SCRAMBLE_SOURCE_COPY.nonOptimalLabel),
                title: tr(TIMER_WCA_SCRAMBLE_SOURCE_COPY.nonOptimalTitle),
              } : undefined}
              scramble={scrambleStatus || (multiEnabled && !multiSnapshot.scrambleId) ? '' : displayScramble}
              status={stripStatus}
              title={settings.scrambleSource === 'manual' ? tr({ zh: '编辑打乱，回车提交', en: 'Edit scramble, press Enter to apply' }) : tr(TIMER_SCRAMBLE_CLICK_TITLE_COPY[scrambleClickEffect])}
              timingEnabled={!multiEnabled && !layoutEditing && settings.scrambleSource !== 'manual' && scrambleClickEffect === 'start'}
              onActivate={layoutEditing ? undefined : settings.scrambleSource === 'manual' ? () => { if (canSwitchScramble()) focusManualScrambleEditor(manualScrambleInput, () => setManualEditing(true)); } : scrambleClickEffect === 'next' ? sheetNextScramble
                : scrambleClickEffect === 'copy' ? () => {
                  if (!canSwitchScramble()) return;
                  void browserTimerToolTransport.copy(displayScramble).then(() => {
                    setInfoToast({ msg: tr({ zh: '已复制打乱', en: 'Scramble copied' }) });
                  }).catch(() => {
                    setInfoToast({ msg: tr({ zh: '复制失败，请重试', en: 'Copy failed. Please try again.' }) });
                  });
                } : undefined}
              verificationLabels={{
                copiedCorrection: tr({ zh: '已复制原打乱', en: 'Copied the scramble' }),
              }}
            >
              {/* 「按难度生成」的打乱 + 答案(只在该来源下有 meta 时出现)。 */}
              {!randomOptimalLoading
                && !scrambleLoading
                && !trainerLoading
                && !byStepsLoading
                && currentScrambleEntry.trainerMeta && (
                  <TrainerCaseBar
                    depth={currentScrambleEntry.trainerMeta.depth}
                    language={timerLanguage}
                    occurrenceKey={currentScrambleEntry.id}
                    solve={(signal) => solveTrainerCase(
                      currentScrambleEntry.trainerMeta!,
                      isZh,
                      signal,
                    )}
                    spec={currentScrambleEntry.trainerMeta.spec}
                  />
                )}
              {wcaSrcDisplay && wcaSource && !settings.soloLayout.hideCompetitionInfo && (
                <TimerWcaScrambleSource
                  competitionName={wcaSrcDisplay.name}
                  country={wcaSrcDisplay.iso2}
                  eventLabel={timerEventPickerName(event, timerLanguage)}
                  eventId={wcaSrcDisplay.event}
                  groupId={wcaSource.g}
                  href={`${languagePrefix}/scramble/gen?comp=${encodeURIComponent(wcaSrcDisplay.ci)}`}
                  isExtra={wcaSource.x === 1}
                  roundTypeId={wcaSource.r}
                  scrambleNumber={wcaSource.n}
                  title={tr(TIMER_WCA_SCRAMBLE_SOURCE_COPY.viewCompetition)}
                >
                <TimerWcaScrambleProgress
                  key={curMarkKey ?? 'wca-source-progress'}
                  allMarksHref={`${languagePrefix}/timer/marks`}
                  language={timerLanguage}
                  marked={myMark}
                  marks={curMarks?.marks.map((mark) => ({
                    country: mark.country,
                    dateLabel: new Date(mark.createdAt * 1000).toISOString().slice(0, 10),
                    name: mark.name,
                    personHref: markPersonHref(languagePrefix, mark.wcaId),
                    timeLabel: visibleMarkTime(wcaSource.e, mark.timeCs),
                    wcaId: mark.wcaId,
                  }))}
                  progress={poolRun ?? undefined}
                />
                </TimerWcaScrambleSource>
              )}
            </TimerScrambleStrip>}
            {competition?.scrambleSizing}
            {competition && assessment?.progress}
            </>,
cornerSlot: centerCubeSlot,
cubeFooter: <>
  {liveSolutionPanel && <div ref={setLiveStageTarget} className="timer-live-stage" data-no-timer />}
</>,
cornerAspect: cubeConnected || cubeStartedRef.current ? undefined : timerCubePreviewAspect(event, previewScramble),
children: <>
          {lesson?.feedback}
          {lesson && !assessment?.blocked && !cubeConnected && !externalTimerActive && attemptCanStart
            && lesson.guide(timer.phase, reset)}
          {cubeConnected && lesson?.controls(resetLessonSensor)}
          {multiEnabled && <div data-no-timer>
            {tr({ zh: '计时', en: 'Timing' })}: {activeTrainingCube ? trainingCubeLabel(activeTrainingCube.id) : tr({ zh: '等待打乱完成', en: 'Waiting for a prepared cube' })}
            {parallel && multiSnapshot.activeFrom !== null && activeTrainingCube?.stage === 'active' &&
              <strong> {tr({ zh: `从${scramblerName(multiSnapshot.activeFrom)}接过`, en: `Take from ${scramblerName(multiSnapshot.activeFrom)}` })}</strong>}
          </div>}
          {parallel && multiSnapshot.queue[0] && <div data-no-timer aria-live="polite">
            {tr({ zh: '下一颗', en: 'Up next' })} {trainingCubeLabel(multiSnapshot.queue[0])}
            {nextScrambler >= 0 && <> {scramblerName(nextScrambler)}</>}
          </div>}
          {/* sub-content under the digits */}
          {isPllChain && cubeConnected && (timer.phase === 'idle' || timer.phase === 'stopped' || timer.phase === 'ready') && <div className="timer-live-tps">
            {timer.phase === 'ready' ? tr({ zh: '首转开始', en: 'Turn to start' }) : tr({ zh: '按空格或点击计时区准备', en: 'Press Space or tap the timer to get ready' })}
          </div>}
          <TimerTrainingTimingStatus event={guided ? undefined : event} mode={!isPllChain && trainingTimingActive ? settings.trainingStartMode : undefined}
            phase={timer.phase} matched={(multiEnabled ? activeTrainingCube?.guidance.match : scrambleGuidance.match) === true} language={isZh ? 'zh' : 'en'} />
          {timer.phase === 'running' && targetMs !== null && <SoloTarget clock={runningClock} targetMs={targetMs} />}
          {!trainingTimingActive && timer.phase === 'inspecting' && inspectionIllegalCount > 0 && (
            <div className="inspection-illegal-warn" title={tr({ zh: 'WCA 4d: 观察期间只允许整体旋转 (x/y/z)，转面会判 DNF', en: 'WCA 4d: only rotations (x/y/z) are legal during inspection — face turns are DNF'
            })}>
              <AlertTriangle size={14} />
              <span>{tr({
                zh: `检测到 ${inspectionIllegalCount} 次违规转面（WCA 应判 DNF）`,
                en: `${inspectionIllegalCount} illegal face turn${inspectionIllegalCount === 1 ? '' : 's'} detected (WCA: DNF)`,
              })}</span>
            </div>
          )}
          {timer.phase === 'running' && !lessonSensor && liveTps && (
            <TimerLiveMoveMetrics count={liveTps.count} tps={liveTps.tps} localize={tr} />
          )}
          {timer.phase === 'running' && (multiStageActive || bldMemoActive) && (
            <TimerAttemptSplitStatus
              bldMemoActive={bldMemoActive}
              localize={tr}
              multiStageActive={multiStageActive}
              onMarkMemo={() => attemptSplitRecorder.markMemo(runningClock.read())}
              onMarkStage={(stage) => attemptSplitRecorder.markStage(stage, runningClock.read())}
              precision={settings.precision}
              state={attemptSplitState}
            />
          )}
        </>
}}
        narrowRecap={liveSolutionPanel}
        capturePreview={<>
          {cameraMounted && <div className="timer-camera-preview" hidden={!cameraOpen || !cameraSupportedEvent}>
            {simulationFile && timedCameraAllowed && <p>{simulationLabel}&ensp;<bdi>{simulationFile.name}</bdi></p>}
            <CameraTimerWorkspace
              mode={cameraOpen && timedCameraAllowed ? 'timer' : null}
              simulatedCamera={simulationFile && timedCameraAllowed ? { pick: chooseSimulationFile, disconnect: closeCamera } : undefined}
              timedCameraControls={simulationFile ? undefined : { close: closeCamera, locked: cameraToggleDisabled }}
              onWorkspace={attachCamera} />
          </div>}
        </>}
        afterTiming={assessment ? (timer.phase === 'idle' || timer.phase === 'stopped' ? assessment.actions : null) : <>
        {cameraOpen && !cameraSupportedEvent && <p role="status">
          {tr({ zh: '摄像头复盘适用于三阶和三阶单手。', en: 'Camera reconstruction supports 3×3 and 3×3 one-handed.' })}
        </p>}
        {/* Goal pill + trainer subset + solver hints (chrome, fade while solving) */}
        <div className="shell-undersurface surface-chrome">
          {!!settings.dailySolveGoal && <GoalProgress solves={sessionHistory.solves()} goal={settings.dailySolveGoal} isZh={isZh} />}
          <RoundPanel
            solves={trainingRound.solves}
            config={settings.round}
            targetMs={settings.targetMsByEvent[event] ?? null}
            event={event}
            precision={settings.precision}
            onReset={trainingRound.start}
          />
          {(event === 'oll' || event === 'pll') && (() => {
            const total = event === 'oll' ? OLL_CASES.length : PLL_CASES.length;
            const subset = event === 'oll' ? settings.ollSubset : settings.pllSubset;
            const sel = subset && subset.length > 0 ? subset.length : null;
            return (
              <button type="button" className="trainer-subset-btn" onClick={() => setTrainerSubsetOpen(event === 'oll' ? 'oll' : 'pll')} title={tr({ zh: '选择训练子集', en: 'Pick training subset'
            })}>
                {sel !== null
                  ? tr({ zh: `子集 (${sel}/${total})`, en: `Subset (${sel}/${total})` })
                  : tr({ zh: `全部 (${total})`, en: `All (${total})` })}
              </button>
            );
          })()}
        </div>
        {!guided && !douyin && (event === '222' || event === 'pyra' || event === 'skewb' || event === 'sq1' || event === 'mega') && (
          <div className="shell-undersurface surface-chrome"><SolverHints scramble={scramble} isZh={isZh} event={event} /></div>
        )}

        {/* 左侧配置栏:解法提示(仅 333,逐阶段最优 + 分步解法)常驻可折叠面板 ——
            桌面收成主区左侧竖栏。手机上这颗 pill 挂在顶栏(见上),不再落在打乱图下方。
            打乱来源已移到计时读数上方(见 ScrambleSourceBar)。 */}


      </>}
        history={visiblePanelTab && !liveSolutionPanel && (
        <aside ref={resultsRailRef} inert={!panelTab} data-results-open={Boolean(panelTab)}
          className={`timer-workspace-panel shell-panel${isDesktop ? ' shell-panel--rail' : ' shell-panel--sheet'}`}>
          <TimerResultsTabs value={visiblePanelTab} onChange={openResultsTab}
            onClose={() => setPanelTab(null)} language={isZh ? 'zh' : 'en'} />
          <TimerResultsBody value={visiblePanelTab} context={`${activeSessionId}|${event}`}
            query={historyQuery} toolbar={(
              <SessionSwitcher
                precision={settings.precision}
                onSelectSolves={!assessment && solves.length ? () => historyWorkspaceRef.current?.selectSolves() : undefined}
                query={historyQuery}
                onQueryChange={setHistoryQuery}
                isZh={isZh}
                event={event}
                open={sessionSwitcherOpen}
                onOpenChange={setSessionSwitcherOpen}
                onSessionsChanged={handleSessionsChanged}
              />
            )}>
            {renderPanelBody(visiblePanelTab)}
          </TimerResultsBody>
        </aside>
      )}
      />
      {/* ── Radial gesture wheel (touch press-and-drag, idle/stopped) ── */}
      <GestureWheel
        ref={gestureWheelRef}
        isZh={isZh}
        labels={TIMER_GESTURE_ACTION_CONTRACTS
          .map((action) => action.id === 'copy-scramble' ? '' : tr(action.copy))}
      />

      {/* ── Modals (unchanged) ───────────────────────────────── */}
      {modalSolve && (() => {
        const liveIdx = solves.findIndex(x => x.id === modalSolve.s.id);
        const displayIdx = liveIdx >= 0 ? liveIdx : modalSolve.idx;
        const displaySolve = modalSolve.simulated && simulationResult?.solve.id === modalSolve.s.id ? simulationResult.solve
          : modalSolve.s.videoReconstruction ? solves[liveIdx] ?? modalSolve.s : modalSolve.s;
        const detailSource = cameraReplayId === displaySolve.id ? cameraSourceVideo : undefined;
        return (
          <SolveModal
            /* Keyed to remount when switching solves — but NAMESPACED, because
               the ReconstructModal below is a sibling keyed by the same solve
               id, and opening it from this modal would otherwise give two
               siblings the same key (React then reuses one for the other). */
            key={`detail-${modalSolve.s.id}`}
            closeRequested={modalSolve.closeRequested}
            solve={displaySolve}
            title={modalSolve.simulated ? simulationReportTitle : undefined}
            reportStatus={cameraReportStatus(displaySolve)}
            sourceVideo={modalSolve.simulated ? <>{simulationRecapNote(displaySolve.id)}{detailSource}</> : detailSource}
            index={displayIdx}
            isZh={isZh}
            onDisplayed={modalSolve.autoRecap && !modalSolve.simulated ? markAutoRecapDisplayed : undefined}
            onClose={() => {
              setModalSolve(null);
              if (modalSolve.autoRecap) setRecapId(null);
            }}
            onChangePenalty={modalSolve.simulated ? undefined : (p) => {
              updateSolve(modalSolve.s.id, { penalty: p });
              setModalSolve({ ...modalSolve, s: { ...modalSolve.s, penalty: p } });
            }}
            onChangeComment={modalSolve.simulated ? undefined : (text) => {
              updateSolve(modalSolve.s.id, { comment: text });
              setModalSolve({ ...modalSolve, s: { ...modalSolve.s, comment: text } });
            }}
            onDelete={modalSolve.simulated ? undefined : () => {
              deleteSolve(modalSolve.s.id);
              setModalSolve(null);
              if (modalSolve.autoRecap) setRecapId(null);
            }}
            history={modalSolve.simulated ? [] : byEvent[modalSolve.s.event] ?? []}
            onUseScramble={!modalSolve.simulated && modalSolve.s.event === event
              && !multiEnabled && timerCanSwitchScramble(timer.phase)
              ? (text) => {
                useScramble(text);
                if (isMobile) closeResultsPanel();
              }
              : undefined}
            // Two writes because the page reads a *snapshot*: the store keeps
            // the answer, and the copy being rendered has to agree with it or
            // the button won't look pressed.
            onReconFeedback={modalSolve.simulated ? undefined : (ok) => {
              updateSolve(modalSolve.s.id, { reconOk: ok });
              setModalSolve(m => (m ? { ...m, s: { ...m.s, reconOk: ok } } : m));
            }}
            moveTargets={modalSolve.simulated ? undefined : timerHistoryMoveTargets(sessionSnapshot.sessions, activeSessionId)}
            onMoveToSession={modalSolve.simulated ? undefined : (toId) => {
              if (moveSolveToSession(modalSolve.s.id, toId)) {
                reloadActiveSession();
                setModalSolve(null);
                if (modalSolve.autoRecap) setRecapId(null);
              }
            }}
          />
        );
      })()}

      {replayImportOpen && <TimerReplayImportModal language={isZh ? 'zh' : 'en'} onClose={() => setReplayImportOpen(false)}
        load={(input, signal) => readTimerReplay(input, sessionHistory.solves(), { apiUrl: replayApiUrl, fetcher: fetch }, signal)}
        onOpen={(solve) => setReconstruction({ solve })} />}
      {reconstructSolve && (
        <ReconstructModal
          key={`recon-${reconstructSolve.id}`}
          solve={reconstructSolve}
          isZh={isZh}
          onClose={() => setReconstruction(null)}
          history={byEvent[reconstructSolve.event] ?? []}
          onUseScramble={useScramble}
          // Two writes because the modal reads a *snapshot*: the store keeps the
          // answer, and the copy the modal is rendering has to agree with it or
          // the button won't look pressed.
          onReconFeedback={(ok) => {
            updateSolve(reconstructSolve.id, { reconOk: ok });
            setReconstruction(current => current?.solve.id === reconstructSolve.id && current.shareId === reconstruction?.shareId
              ? { ...current, solve: { ...current.solve, reconOk: ok } } : current);
          }}
        />
      )}

      {layoutEditing && <SoloLayoutEditor surfaceRef={surfaceRef}
        contentKey={`${displayScramble}:${settings.showCubePreview}:${cubeConnected}`}
        hideableRegions={hasLiveCubePreview ? ['sourceGap'] : ['sourceGap', 'cubeGap']}
        onDone={finishLayoutEditing} />}
      {settingsOpen && <SettingsPanel migrate={migrating} assessment={guided}
        reanalyzeBusy={reanalyzeBusy} setReanalyzeBusy={setReanalyzeBusy}
        onStagesUpdated={() => {
          // Stage metadata alone must not reset the current round or last penalty.
          refreshSession();
        }}
        onViewGroup={async (id, importedEvent) => {
          setActiveSession(id);
          await flushTimerWrites();
          reloadActiveSession();
          if (event !== importedEvent) void setEvent(importedEvent);
          setHistoryQuery('');
          closeSettings();
          openResultsTab('times');
        }}
        layoutAction={{
          disabled: timer.phase !== 'idle' && timer.phase !== 'stopped',
          onSelect: () => { layoutEditingRef.current = true; setLayoutEditing(true); },
        }}
        liveShare={liveShareSettings} event={event} actions={guided ? [] : douyin ? moreItems.filter(item => !['more.resources', 'more.drill', 'more.bld-helper', 'more.solver', 'more.bulk'].includes(item.id)) : moreItems} playersControl={playersControl} presenceControl={presenceControl} mergeSlotRef={setMergeSlot} onClose={closeSettings} onDataReplaced={() => { trainingRound.reset(); reloadActiveSession(); }} />}

      {infoToast && (
        <TimerInfoToast
          key={infoToast.sequence}
          message={infoToast.msg}
          onDismiss={() => setInfoToast(null)}
          onUndo={infoToast.undo}
          undoLabel={tr({ zh: '撤销', en: 'Undo' })}
        />
      )}

      {trainerSubsetOpen && <TrainerSubsetModal kind={trainerSubsetOpen} isZh={isZh} onClose={() => setTrainerSubsetOpen(null)} />}

      {bluetoothDialog}

      {devices.dialogs}

      {statsModalOpen && <StatsModal event={event} solves={solves} isZh={isZh} onClose={() => setStatsModalOpen(false)} />}


      {manualEntryOpen && (
        <ManualEntryModal
          slot={currentScrambleEntry}
          event={event}
          currentScramble={displayScramble}
          competition={!!competition}
          onClose={() => setManualEntryOpen(false)}
          onSubmit={(solve) => {
            if (assessment?.competition) {
              if (!assessment.blocked) assessment.onSolve(solve);
              setManualEntryOpen(false);
              return;
            }
            appendPracticeSolve(solve);
            setManualEntryOpen(false);
            if (manualEntryEnabled && solve.scramble === currentScrambleEntry.scramble) nextScramble();
          }}
        />
      )}


      {drillModalOpen && (
        <DrillModal
          activeCase={drillTarget}
          initialType={event === 'pll' ? 'pll' : 'oll'}
          language={timerLanguage}
          onPick={setDrillTarget}
          onExit={() => setDrillTarget(null)}
          onClose={() => setDrillModalOpen(false)}
        />
      )}

    </TimerWorkspace>
  );
}
