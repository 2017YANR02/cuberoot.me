import { useNetBattleLiveCube, useNetBattleLiveView, TimerNetPkArena, TimerRemoteLiveCube, timerRoomPlayerName } from '@cuberoot/timer-ui';
import type { MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import { NET_BATTLE_LIVE_PATH, type TimerSmartCubeSettings } from '@cuberoot/shared/timer';
import LiveCubeState from '@cuberoot/timer-ui/LiveCubeState';
import { LiveSmartCubeAnchor, type LiveSmartCubeAnchorSnapshot } from '@cuberoot/shared/smart-cube/anchor';
import { sensorBasisForBrand, mirrorForBrand } from '@cuberoot/shared/smart-cube/orientation';
import { solveMobileSmartCubeAnchor } from './smart-cube/fixup';

import { createRandomScrambleClient } from '@cuberoot/timer-ui/random-scramble';
import { useBattleCube } from './use-battle-cube';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import type { Quat } from '@cuberoot/shared/smart-cube/orientation';
import { formatScrambleForEvent } from '@cuberoot/shared/sq1-notation';
import { SmartCubeAttemptProducer } from '@cuberoot/shared/timer/smart-cube-attempt';
import { STACKMAT_PAD_HOLD_MS, normalizeStackmatDisplaySettings, usesStackmatPads, type StackmatDisplaySettings } from '@cuberoot/shared/timer/stackmat-display';
import { TimerDisplayModeSetting, TimerReadout } from '@cuberoot/timer-ui/timer-readout';
import {
  BATTLE_EVENT_IDS,
  inspectionPenalty,
  DEFAULT_TIMER_TYPOGRAPHY,
  LOCAL_BATTLE_DEFAULT_PLAYER_KEYS,
  LOCAL_BATTLE_INSPECTIONS,
  LOCAL_BATTLE_PRECISIONS,
  LOCAL_BATTLE_SCRAMBLE_COPY,
  NET_EVENTS,
  NetBattleAttemptRecorder,
  NetRoomController,
  assignLocalBattlePlayerKey,
  averageOfN,
  blendClockOffset,
  canManuallyStartNetAttempt,
  createLocalBattleKeyStore,
  createLocalBattleRound,
  createLocalBattleRoundStore,
  createNetAdmissionGate,
  defaultLocalBattlePreferences,
  formatMs,
  formatTimerTimingDisplay,
  initialLocalBattleState,
  isLocalBattleScrambleHidden,
  isNetAdmin,
  isNetBattleRoomCode,
  isNetRoundParticipant,
  pendingCount,
  localBattlePlayerForKey,
  myScramble,
  netAttemptSolveId,
  netErrorMessage,
  netRoomGoneReason,
  joinOrRestoreNetRoom,
  nextLocalBattleCubeHolder,
  normalizeNetBattleRoomCode,
  timerPracticeContents,
  playerEventOf,
  readLocalBattlePreferences,
  requestLocalBattleScramble,
  saveLocalBattlePreferences,
  selectorIdToNetEvent,
  startNetRoomPolling,
  startNetRoomRestore,
  summarizeLocalBattleRounds,
  syncGate,
  timerEventIdFromSelector,
  timerEventSelectorId,
  netEventToSelectorId,
  timerSupportsLocalBattleSmartCube,
  timerSupportsNetBattleSmartCube,
  transitionLocalBattle,
  type EventId,
  type LocalBattleAction,
  type LocalBattleEffect,
  type LocalBattlePlayerState,
  type LocalBattlePreferences,
  type LocalBattleRound,
  type LocalBattleScramble,
  type LocalBattleState,
  type NetBattleCredentials,
  type NetBattleEventId,
  type NetBattleSession,
  type NetIdentity,
  type NetPenalty,
  type NetRecordedAttempt,
  type NetRecordingOutbox,
  type NetRoomState,
  type Penalty,
  type Solve,
  type SolveResult,
  type TimerScramblePreviewSettings,
  type TimerStoreSettings,
  type TimerPracticeContent,
  type TimerTypographySettings,
} from '@cuberoot/shared/timer';
import type { TimerSoundOutput } from '@cuberoot/shared/timer/sound-feedback';
import { createBattleVideoClient } from '@cuberoot/shared/video';
import {
  TimerBattleAppearanceSettings,
  TimerBattleCubeControls,
  TimerBattlePracticeControls,
  TimerPracticeContentPicker,
  TimerDeviceCenter,
  TIMER_DEVICE_CENTER_LABELS,
  TimerCubePreview,
  timerCubePreviewAspect,
  TimerLocalBattlePage,
  TimerLocalBattlePlayer,
  TimerNetBattleEvent,
  TimerNetBattlePage,
  TimerPlayersSelect,
  TimerPuzzlePicker,
  TimerRoomIdentity,
  TimerScrambleStrip,
  TimerSmartCubeDeviceModal,
  battlePlayerLabel,
  shouldIgnoreTimerTarget,
  useTimerBattleOrientation,
  useNetBattleCountdown,
  useTimerSoundFeedback,
  type TimerNetBattleSettingsProps,
  type TimerSoloLayoutSettings,
  useNetRecentRooms,
  type TimerPlayersValue,
  type TimerPuzzlePickerGroup,
} from '@cuberoot/timer-ui';
import { useTimerBattleVideo } from '@cuberoot/timer-ui/video/TimerBattleVideo';
import {
  createRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { mobileApiUrl } from './data/wca-source-adapter';
const battleVideoClient = createBattleVideoClient({ apiUrl: mobileApiUrl, fetcher: (...args) => fetch(...args) });

import type { COPY, SupportedLanguage } from './copy';


import {
  getWcaPerson,
  type WcaPersonLite,
} from '@cuberoot/shared/wca-person';
import { useTimerController } from './hooks/use-timer-controller';
import { LiveTimerDigits } from './TimerLiveReadout';
import type { InstalledAppNetBattle, InstalledAppSmartCube } from './platform';

type BattleCopy = (typeof COPY)[SupportedLanguage];

interface BattleModeBaseProps {
  nativeEventMenu?: import('@cuberoot/timer-ui').NativeTimerMenu;
  onlineAvailable?: boolean;
  onOverlayCloseChange?(close: (() => void) | null): void;
  copy: BattleCopy;
  deviceControls?: ReactNode;
  inputBlocked?: boolean;
  eventGroups: readonly TimerPuzzlePickerGroup[];
  hideTime: boolean;
  holdMs: number;
  inspectionSec: number;
  language: SupportedLanguage;
  onActivityChange(active: boolean): void;
  onModeChange(mode: TimerPlayersValue): void;
  precision: 2 | 3;
  runningPrecision: 0 | 1 | 2 | 3;
}

function battleGroups(
  groups: readonly TimerPuzzlePickerGroup[],
  events: ReadonlySet<EventId>,
): readonly TimerPuzzlePickerGroup[] {
  return groups.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      const event = timerEventIdFromSelector(item.id);
      return event !== null && events.has(event);
    }),
  })).filter((group) => group.items.length > 0);
}

function systemChord(event: KeyboardEvent) {
  return event.metaKey || event.ctrlKey || event.altKey;
}

function useBattleMenus() {
  const [menu, setMenu] = useState<string | null>(null);
  return {
    open: menu !== null,
    close: useCallback(() => setMenu(null), []),
    control: (id: 'event' | 'players' | 'source' | 'content' | 'devices') => ({
      open: menu === id,
      // An outside-click dismissal may follow the next trigger opening.
      onOpenChange: (open: boolean) => setMenu(current => open ? id : current === id ? null : current),
    }),
  };
}

function timerPenalty(player: LocalBattlePlayerState): Penalty | null {
  if (!player.result) return null;
  if (player.penalty === 'dnf') return 'DNF';
  return player.penalty;
}

function playerDisplay(
  player: LocalBattlePlayerState,
  nowMs: number,
  settings: { hideTime: boolean; inspectionSec: number; precision: 0 | 1 | 2 | 3; runningPrecision: 0 | 1 | 2 | 3 },
): string {
  const displayMs = player.timer.phase === 'running'
    ? Math.max(0, nowMs - (player.timer.startedAtMs ?? nowMs))
    : player.timer.lastMs ?? 0;
  return formatTimerTimingDisplay({
    displayMs,
    hideTime: settings.hideTime,
    inspectionDisplayMs: player.timer.phase === 'inspecting'
      ? Math.max(0, nowMs - (player.timer.inspectionStartedAtMs ?? nowMs))
      : 0,
    inspectionLimitSec: player.timer.inspectionSec ?? settings.inspectionSec,
    lastPenalty: timerPenalty(player),
    phase: player.timer.phase,
    precision: settings.precision,
    runningPrecision: settings.runningPrecision,
    timingEnabled: true,
  });
}

function localPlayerColor(player: LocalBattlePlayerState): string {
  if (player.timer.phase === 'stopped') {
    if (player.penalty === 'dnf') return 'penalty-dnf';
    if (player.penalty === '+2') return 'penalty-plus2';
  }
  return player.timer.phase;
}

function scrambleLabels(copy: BattleCopy) {
  return {
    copiedCorrection: copy.scrambleCorrectionCopied,
    correction: copy.scrambleCorrection,
    correctionTitle: copy.scrambleCorrectionTitle,
    mismatch: copy.scrambleMismatch,
    ready: copy.scrambleReady,
  };
}

let localBattleRoundSequence = 0;

function nextLocalBattleRoundId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `local-${Date.now()}-${++localBattleRoundSequence}`;
}

export interface LocalBattleModeProps extends BattleModeBaseProps {
  sound?: TimerSoundOutput;
  autoReady?: TimerSmartCubeSettings['bluetoothAutoReady'];
  correctionLimit?: number;
  scrambleProvider?(event: EventId, signal: AbortSignal): Promise<LocalBattleScramble>;
  sourceSettings?(event: EventId): ReactNode;
  renderSource?(value: LocalBattleScramble): ReactNode;
  renderSmartCubeDevice?(holderControl: ReactNode, title?: string): ReactNode;
  renderLiveCube?(facelets: string): ReactNode;
  onOpenPrimaryCube?(anchor: HTMLButtonElement | null): void;
  onPrepareAdditionalCube?(): Promise<void>;
  extraSmartCubes?: readonly {
    cube: InstalledAppSmartCube;
    renderLiveCube(facelets: string): ReactNode;
    calibrate?(): void;
  }[];
  onExportRounds?(rounds: readonly LocalBattleRound[]): Promise<void>;
  onSettingsChange?(patch: Partial<TimerStoreSettings>): void;
  displaySettings?: StackmatDisplaySettings;
  source?: 'wca' | 'random';
  onSourceChange?(source: 'wca' | 'random'): void;
  onPracticeSelect?(content: TimerPracticeContent, event: EventId): void;
  roundDetails?(round: LocalBattleRound, rounds: readonly LocalBattleRound[]): ReactNode;
  recordGyro?: boolean;
  typographySettings?: TimerTypographySettings;
  scramblePreviewSettings?: TimerScramblePreviewSettings;
  onSmartCubeHandlersChange?(handlers: BattleSmartCubeHandlers | null): void;
  onExtraCubeHandlersChange?(handlers: readonly BattleSmartCubeHandlers[]): void;
  playerCount: 2 | 3 | 4;
  smartCube?: InstalledAppSmartCube;
}

export interface BattleSmartCubeHandlers {
  onConnectionLost?(): void;
  onGyro?(quaternion: Quat, timestamp: number): void;
  onMove(move: string, timestamp: number, facelets: string, clock?: MoveClockSample, recovered?: boolean): void;
  onSolved(timestamp: number, clock?: MoveClockSample): void;
}

/**
 * Installed-client controller for the shared local-battle transition.
 * Timing/business state stays in @cuberoot/shared; this file owns only React,
 * pointer/keyboard timers and scramble-provider effects.
 */
export function LocalBattleMode({
  autoReady, correctionLimit, scrambleProvider, sourceSettings, renderSource, renderSmartCubeDevice, renderLiveCube, onExportRounds,
  onOpenPrimaryCube, onPrepareAdditionalCube, extraSmartCubes, onExtraCubeHandlersChange,
  scramblePreviewSettings, onSettingsChange, displaySettings = normalizeStackmatDisplaySettings(),
  source = 'wca', onSourceChange, onPracticeSelect, roundDetails, recordGyro,
  copy,
  deviceControls,
  inputBlocked = false,
  eventGroups,
  nativeEventMenu,
  language,
  onActivityChange,
  onModeChange,
  onlineAvailable,
  onOverlayCloseChange,
  onSmartCubeHandlersChange,
  playerCount,
  sound = SILENT_BATTLE_SOUND,
  typographySettings = DEFAULT_TIMER_TYPOGRAPHY,
  smartCube,
}: LocalBattleModeProps) {
  const [preferences, setPreferences] = useState(defaultLocalBattlePreferences);
  const preferencesRef = useRef(preferences); preferencesRef.current = preferences;
  const { hideTime, inspectionSec, precision, layout, flipTopRow, syncStart } = preferences;
  const padMode = usesStackmatPads(displaySettings);
  const holdMs = padMode ? STACKMAT_PAD_HOLD_MS : preferences.holdMs;
  const runningPrecision = precision;
  const showPreview = preferences.showImage;
  const initialPreview = useRef(scramblePreviewSettings?.showCubePreview);
  const updatePreferences = (patch: Partial<LocalBattlePreferences>) => {
    const next = { ...preferencesRef.current, ...patch };
    try { saveLocalBattlePreferences(window.localStorage, next); preferencesRef.current = next; setPreferences(next); setStorageError(''); }
    catch { setStorageError(copy.actionFailed); }
  };
  const setLayout = useCallback((layout: 'side' | 'versus') => setPreferences(current => ({ ...current, layout })), []);
  useEffect(() => {
    try {
      const storage = window.localStorage;
      const saved = readLocalBattlePreferences(storage);
      setPreferences(storage.getItem('battle_showImage') === null && initialPreview.current !== undefined
        ? { ...saved, showImage: initialPreview.current }
        : saved);
    } catch { setStorageError(copy.actionFailed); }
  }, []);

  const [randomClient] = useState(createRandomScrambleClient);
  useEffect(() => () => randomClient.reset(), [randomClient]);
  const [state, setState] = useState<LocalBattleState>(() => initialLocalBattleState(playerCount));
  const [nowMs, setNowMs] = useState(0);
  const [scrambleRows, setScrambleRows] = useState<Partial<Record<EventId, LocalBattleScramble>>>({});
  const requestsRef = useRef(new Map<EventId, AbortController>());
  const sourceInitializedRef = useRef(false);
  const providerRef = useRef(scrambleProvider); providerRef.current = scrambleProvider;
  const historyWritesRef = useRef(Promise.resolve());
  const [winners, setWinners] = useState<number[]>([]);
  const [rounds, setRounds] = useState<LocalBattleRound[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layoutEditing, setLayoutEditing] = useState(false);
  const [extraCubeSlot, setExtraCubeSlot] = useState<number | null>(null);
  const cubeTriggerRef = useRef<HTMLButtonElement>(null);
  const extraCubeTokenRef = useRef(0);
  const closeExtraCubeRef = useRef<() => void>(() => undefined);
  const battleSurfaceRef = useRef<HTMLElement>(null);
  const finishLayoutEditing = useCallback(() => setLayoutEditing(false), []);
  useEffect(() => {
    if (!settingsOpen && !layoutEditing && extraCubeSlot === null) return;
    onOverlayCloseChange?.(extraCubeSlot !== null ? () => closeExtraCubeRef.current()
      : settingsOpen ? () => setSettingsOpen(false) : finishLayoutEditing);
    return () => onOverlayCloseChange?.(null);
  }, [settingsOpen, layoutEditing, extraCubeSlot, finishLayoutEditing, onOverlayCloseChange]);
  const [playerKeys, setPlayerKeys] = useState<string[]>(() => [...LOCAL_BATTLE_DEFAULT_PLAYER_KEYS]);
  const [storageError, setStorageError] = useState('');
  const [failedScrambleEvents, setFailedScrambleEvents] = useState<Set<EventId>>(() => new Set());
  const [cubeHolder, setCubeHolder] = useState(0);
  useTimerBattleOrientation(state.playerCount, setLayout);

  const menus = useBattleMenus();
  const inputBlockedRef = useRef(inputBlocked);
  inputBlockedRef.current = inputBlocked || menus.open || historyOpen || settingsOpen || layoutEditing || extraCubeSlot !== null;
  const stateRef = useRef(state);
  const roundsRef = useRef(rounds);
  const playerKeysRef = useRef(playerKeys);
  const cubeHolderRef = useRef(cubeHolder);
  const roundIdRef = useRef(nextLocalBattleRoundId());
  const recordingsRef = useRef(new Map<number, { startedAt: number; producer: SmartCubeAttemptProducer }>());
  const cubeRef = useRef(smartCube);
  cubeRef.current = smartCube;
  const extraCubesRef = useRef(extraSmartCubes);
  extraCubesRef.current = extraSmartCubes;
  const cubeMode = extraSmartCubes ? 'own' : 'shared';
  const cubeModeRef = useRef(cubeMode);
  cubeModeRef.current = cubeMode;
  const recordGyroRef = useRef(recordGyro);
  recordGyroRef.current = recordGyro;
  const roundStoreRef = useRef<ReturnType<typeof createLocalBattleRoundStore> | null>(null);
  const keyStoreRef = useRef<ReturnType<typeof createLocalBattleKeyStore> | null>(null);
  const holdTimersRef = useRef(new Map<number, number>());
  const playerPointersRef = useRef(new Map<number, number>());
  const previousLayoutRef = useRef({ layout, playerCount: state.playerCount });
  const surfaceRefs = useMemo(
    () => Array.from({ length: 4 }, () => createRef<HTMLDivElement>()),
    [],
  );
  stateRef.current = state;
  roundsRef.current = rounds;
  playerKeysRef.current = playerKeys;
  cubeHolderRef.current = cubeHolder;
  const visiblePlayers = state.players.slice(0, state.playerCount);
  const active = visiblePlayers.some((player) => (
    player.timer.phase === 'inspecting'
    || player.timer.phase === 'holding'
    || player.timer.phase === 'ready'
    || player.timer.phase === 'running'
  ));
  const pickerGroups = useMemo(
    () => battleGroups(eventGroups, new Set(BATTLE_EVENT_IDS)),
    [eventGroups],
  );

  const processEffectsRef = useRef<(effects: readonly LocalBattleEffect[]) => void>(() => undefined);
  const dispatch = useCallback((action: LocalBattleAction): boolean => {
    // A timed-out player cannot hold again until the next round.
    const finished = stateRef.current.players.slice(0, stateRef.current.playerCount).filter(player => player.result).length;
    const pendingSync = syncStart && (finished === 0 || finished === stateRef.current.playerCount);
    const transition = transitionLocalBattle(stateRef.current, action, { inspectionSec, syncStart: pendingSync });
    if (!transition.accepted) return false;
    if (action.type === 'set-player-event' || action.type === 'set-player-count' || action.type === 'next-round' || action.type === 'request-next-scramble' && !action.preserveResults) {
      roundIdRef.current = nextLocalBattleRoundId(); recordingsRef.current.clear(); setWinners([]);
    }
    stateRef.current = transition.state;
    setState(transition.state);
    setNowMs(performance.now());
    processEffectsRef.current(transition.effects);
    return true;
  }, [inspectionSec, syncStart]);

  processEffectsRef.current = (effects) => {
    for (const effect of effects) {
      if (effect.type === 'round-reset') {
        roundIdRef.current = nextLocalBattleRoundId(); recordingsRef.current.clear(); setWinners([]);
        continue;
      }
      if (effect.type === 'request-scramble') {
        setFailedScrambleEvents((current) => {
          if (!current.has(effect.event)) return current;
          const next = new Set(current);
          next.delete(effect.event);
          return next;
        });
        requestsRef.current.get(effect.event)?.abort();
        const controller = new AbortController(); requestsRef.current.set(effect.event, controller);
        setScrambleRows(rows => ({ ...rows, [effect.event]: undefined }));
        void requestLocalBattleScramble(effect.event, providerRef.current ?? (async (event, signal) => {
          const value = await randomClient.generate({ event }, signal);
          if (!value.ok || value.kind !== 'generated') throw new Error('Scramble unavailable');
          return { scramble: value.scramble };
        }), controller.signal).then(row => {
          if (controller.signal.aborted) return;
          if (dispatch({ type: 'scramble-ready', event: effect.event, revision: effect.revision, scramble: row.scramble, source: row.source })) {
            setScrambleRows(rows => ({ ...rows, [effect.event]: row }));
          }
        }).catch(() => {
          if (controller.signal.aborted) return;
          if (dispatch({ type: 'scramble-failed', event: effect.event, revision: effect.revision })) {
            setFailedScrambleEvents(current => new Set(current).add(effect.event));
          }
        });
        continue;
      }
      if (effect.type === 'round-complete') {
        setWinners(effect.winners);
        const existing = roundsRef.current.findIndex(round => round.id === roundIdRef.current);
        const previous = roundsRef.current[existing];
        const completed = createLocalBattleRound(
          stateRef.current,
          roundIdRef.current,
          previous?.ts ?? Date.now(),
        );
        if (completed) {
          for (const attempt of completed.attempts) {
            const saved = previous?.attempts.find(item => item.playerId === attempt.playerId)?.solve;
            const recording = recordingsRef.current.get(attempt.playerId);
            attempt.solve = saved ? { ...saved, ...attempt.solve }
              : { ...attempt.solve, ...recording?.producer.finishSolveFields(attempt.solve) };
          }
          recordingsRef.current.clear();
          const nextRounds = existing === -1
            ? [...roundsRef.current, completed]
            : roundsRef.current.map((round, index) => index === existing ? completed : round);
          roundsRef.current = nextRounds;
          setRounds(nextRounds);
          historyWritesRef.current = historyWritesRef.current.then(() => roundStoreRef.current?.save(nextRounds)).then(() => setStorageError('')).catch(() => setStorageError(copy.actionFailed));
          if (existing === -1) for (const event of new Set(stateRef.current.players.slice(0, stateRef.current.playerCount).map(player => player.event))) {
            dispatch({ type: 'request-next-scramble', event, preserveResults: true });
          }
        }
        continue;
      }
      if (effect.effect === 'hold-started') {
        const existing = holdTimersRef.current.get(effect.playerId);
        if (existing !== undefined) window.clearTimeout(existing);
        const ready = () => {
          holdTimersRef.current.delete(effect.playerId);
          dispatch({
            type: 'player-timer',
            playerId: effect.playerId,
            action: { type: 'hold-ready' },
          });
        };
        if (holdMs === 0) ready();
        else holdTimersRef.current.set(effect.playerId, window.setTimeout(ready, holdMs));
      }
      if (effect.effect === 'hold-cancelled' || effect.effect === 'run-started' || effect.effect === 'run-stopped') {
        const existing = holdTimersRef.current.get(effect.playerId);
        if (existing !== undefined) window.clearTimeout(existing);
        holdTimersRef.current.delete(effect.playerId);
      }
    }
  };

  useEffect(() => {
    if (!sourceInitializedRef.current) {
      sourceInitializedRef.current = true;
      let event: EventId = '333';
      try { const stored = window.localStorage.getItem('battle_puzzle') as EventId; if (BATTLE_EVENT_IDS.includes(stored)) event = stored; } catch { setStorageError(copy.actionFailed); }
      dispatch({ type: 'set-event', event });
    } else for (const event of new Set(stateRef.current.players.slice(0, stateRef.current.playerCount).map(player => player.event))) dispatch({ type: 'request-next-scramble', event });
    return () => { for (const request of requestsRef.current.values()) request.abort(); };
    // Provider identity changes only with the actual source configuration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrambleProvider]);

  useEffect(() => {
    roundStoreRef.current = createLocalBattleRoundStore(window.localStorage);
    keyStoreRef.current = createLocalBattleKeyStore(window.localStorage);
    let cancelled = false;
    void Promise.all([
      roundStoreRef.current.load(),
      keyStoreRef.current.load(),
    ]).then(([storedRounds, storedKeys]) => {
      if (cancelled) return;
      roundsRef.current = storedRounds;
      playerKeysRef.current = storedKeys;
      setRounds(storedRounds);
      setPlayerKeys(storedKeys);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (dispatch({ type: 'set-player-count', playerCount })) {
      for (const event of new Set(stateRef.current.players.slice(0, playerCount).map(player => player.event))) dispatch({ type: 'request-next-scramble', event });
    }
    if (cubeHolderRef.current >= playerCount) setCubeHolder(0);
  }, [dispatch, playerCount]);

  const deviceForPlayer = (id: number) => cubeMode === 'own'
    ? id === 0 ? smartCube : extraSmartCubes?.[id - 1]?.cube
    : id === cubeHolder ? smartCube : undefined;
  const seat = (id: number) => {
    const player = visiblePlayers[id];
    const cube = deviceForPlayer(id);
    return {
      id: id + ':' + player?.scrambleRevision,
      device: player && cube?.phase === 'connected' && timerSupportsLocalBattleSmartCube(player.event)
        && player.timer.phase !== 'running' ? cube.deviceName || 'cube' : null,
      facelets: cube?.facelets,
      scramble: player?.scramble ?? '',
      mode: autoReady, correctionLimit,
      canArm: !inputBlockedRef.current && !!player && ['idle', 'stopped'].includes(player.timer.phase)
        && (!player.result || visiblePlayers.every(p => p.result)),
      onReady() {
        if (!inputBlockedRef.current) dispatch({
          type: 'player-timer', playerId: id, action: { type: 'arm-from-cube', nowMs: performance.now() },
        });
      },
    };
  };
  const guidance = [useBattleCube(seat(0)), useBattleCube(seat(1)), useBattleCube(seat(2)), useBattleCube(seat(3))];
  const guidanceRef = useRef(guidance);
  guidanceRef.current = guidance;

  useEffect(() => {
    const ownerForSlot = (slot: number) =>
      cubeModeRef.current === 'own' ? slot : slot === 0 ? cubeHolderRef.current : -1;
    const handlersForSlot = (slot: number): BattleSmartCubeHandlers => ({
      onConnectionLost() {
        const owner = ownerForSlot(slot);
        guidanceRef.current[owner]?.disconnect();
        if (owner >= 0) dispatch({ type: 'player-timer', playerId: owner, action: { type: 'cancel-arm' } });
      },
      onMove(move, timestamp, facelets, clock, recovered) {
        const holder = ownerForSlot(slot);
        const player = stateRef.current.players[holder];
        if (!player || player.id >= stateRef.current.playerCount
          || !timerSupportsLocalBattleSmartCube(player.event)) return;
        if (recovered && player.timer.phase !== 'running') return;
        if (player.timer.phase !== 'running' && !inputBlockedRef.current) {
          dispatch({
            type: 'player-timer',
            playerId: holder,
            action: { type: 'start-from-cube', nowMs: performance.now(), atMs: timestamp, clock },
          });
        }
        const timer = stateRef.current.players[holder].timer;
        if (timer.phase === 'running' && timer.startedAtMs !== null) {
          let recording = recordingsRef.current.get(holder);
          if (recording?.startedAt !== timer.startedAtMs) {
            const producer = new SmartCubeAttemptProducer();
            const connected = slot === 0 ? cubeRef.current : extraCubesRef.current?.[slot - 1]?.cube;
            producer.begin(timer.startedAtMs, connected?.deviceName
              ? { name: connected.deviceName, model: connected.model ?? 'gan-v4' } : undefined,
            undefined, timer.cubeStart);
            recording = { startedAt: timer.startedAtMs, producer };
            recordingsRef.current.set(holder, recording);
          }
          recording.producer.recordMove(move, timestamp, clock);
          return;
        }
        if (inputBlockedRef.current) return;
        guidanceRef.current[holder]?.observe(move, facelets);
      },
      onGyro(quaternion, timestamp) {
        if (!recordGyroRef.current) return;
        const holder = ownerForSlot(slot);
        const timer = stateRef.current.players[holder]?.timer;
        const recording = recordingsRef.current.get(holder);
        if (timer?.phase === 'running' && recording && recording.startedAt === timer.startedAtMs) {
          recording.producer.recordGyro(quaternion, timestamp - recording.startedAt);
        }
      },
      onSolved(timestamp, clock) {
        const holder = ownerForSlot(slot);
        const player = stateRef.current.players[holder];
        if (!player || holder >= stateRef.current.playerCount || !timerSupportsLocalBattleSmartCube(player.event)) return;
        const stopped = dispatch({
          type: 'player-timer',
          playerId: holder,
          action: { type: 'stop-from-cube', nowMs: performance.now(), atMs: timestamp, clock },
        });
        if (!stopped || cubeModeRef.current !== 'shared') return;
        const next = nextLocalBattleCubeHolder(stateRef.current, holder);
        if (next !== null) {
          cubeHolderRef.current = next;
          setCubeHolder(next);
        }
      },
    });
    onSmartCubeHandlersChange?.(handlersForSlot(0));
    onExtraCubeHandlersChange?.([1, 2, 3].map(handlersForSlot));
    return () => {
      onSmartCubeHandlersChange?.(null);
      onExtraCubeHandlersChange?.([]);
    };
  }, [dispatch, onSmartCubeHandlersChange, onExtraCubeHandlersChange]);

  useEffect(() => {
    onActivityChange(active);
  }, [active, onActivityChange]);

  const cancelPointerPresses = useCallback(() => {
    const pressedPlayers = [...playerPointersRef.current];
    playerPointersRef.current.clear();
    for (const [playerId, pointerId] of pressedPlayers) {
      const surface = surfaceRefs[playerId].current;
      if (surface?.hasPointerCapture?.(pointerId)) surface.releasePointerCapture(pointerId);
      dispatch({ type: 'player-timer', playerId, action: { type: 'cancel-press' } });
    }
  }, [dispatch, surfaceRefs]);

  useLayoutEffect(() => {
    const previous = previousLayoutRef.current;
    previousLayoutRef.current = { layout, playerCount: state.playerCount };
    if (previous.layout === layout && previous.playerCount === state.playerCount) return;
    // Side/versus replace the player surfaces and release their captures.
    // Match Web's surface cleanup: cancel only owned presses, never a run or
    // a keyboard/smart-cube preparation that does not depend on these nodes.
    cancelPointerPresses();
  }, [cancelPointerPresses, layout, state.playerCount]);

  useEffect(() => {
    const onLostCapture = (event: PointerEvent) => {
      for (const [playerId, pointerId] of playerPointersRef.current) {
        if (pointerId !== event.pointerId) continue;
        playerPointersRef.current.delete(playerId);
        dispatch({ type: 'player-timer', playerId, action: { type: 'cancel-press' } });
      }
    };
    window.addEventListener('lostpointercapture', onLostCapture, true);
    return () => {
      window.removeEventListener('lostpointercapture', onLostCapture, true);
    };
  }, [cancelPointerPresses, dispatch]);

  // Inspection survives a second press. Use the captured deadline rather than
  // the render clock so a held key cannot postpone a DNF.
  const warned = useRef(new Map<number, number>());
  useEffect(() => {
    const jobs: number[] = [];
    const starts = new Set<number>();
    for (const { id, timer } of state.players.slice(0, state.playerCount)) {
      const start = timer.inspectionStartedAtMs;
      if (start === null || timer.phase === 'running') continue;
      const limit = timer.inspectionSec ?? inspectionSec;
      if (limit <= 0 || limit >= 9999) continue;
      const deadline = (limit + 2) * 1000;
      if (!starts.has(start)) {
        starts.add(start);
        for (const seconds of [8, 12] as const) {
          if (seconds * 1000 >= deadline || seconds <= (warned.current.get(start) ?? 0)) continue;
          jobs.push(window.setTimeout(() => {
            if (performance.now() - start >= deadline) return;
            warned.current.set(start, seconds);
            sound.play(seconds === 8 ? 'warn-8' : 'warn-12');
          }, start + seconds * 1000 - performance.now()));
        }
      }
      const expire = () => {
        const current = stateRef.current.players[id]?.timer;
        if (current?.inspectionStartedAtMs !== start || current.phase === 'running') return;
        const inspectionMs = performance.now() - start;
        if (inspectionPenalty(inspectionMs, limit) !== 'DNF') {
          jobs.push(window.setTimeout(expire, Math.ceil(deadline - inspectionMs)));
          return;
        }
        if (dispatch({ type: 'player-timer', playerId: id, action: { type: 'stop-external', timeMs: 0, inspectionMs } })
          && cubeModeRef.current === 'shared' && cubeHolderRef.current === id) {
          const next = nextLocalBattleCubeHolder(stateRef.current, id);
          if (next !== null) {
            cubeHolderRef.current = next;
            setCubeHolder(next);
          }
        }
      };
      jobs.push(window.setTimeout(expire, Math.ceil(start + deadline - performance.now())));
    }
    for (const start of warned.current.keys()) if (!starts.has(start)) warned.current.delete(start);
    return () => { for (const job of jobs) window.clearTimeout(job); };
  }, [state.players, state.playerCount, inspectionSec, dispatch, sound]);

  useEffect(() => {
    if (!visiblePlayers.some((player) => (
      player.timer.phase === 'running' || player.timer.phase === 'inspecting'
    ))) return undefined;
    let frame = 0;
    const tick = () => {
      setNowMs(performance.now());
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [visiblePlayers]);

  useEffect(() => {
    if (!inputBlockedRef.current) return;
    cancelPointerPresses();
    for (let playerId = 0;playerId < stateRef.current.playerCount;playerId += 1) {
      dispatch({ type: 'player-timer', playerId, action: { type: 'cancel-press' } });
    }
  }, [cancelPointerPresses, dispatch, inputBlocked, menus.open, historyOpen, settingsOpen, layoutEditing, extraCubeSlot]);

  useEffect(() => {
    if (padMode) return;
    // Bind a physical key to its player until release. Option/Shift can
    // change event.key between keydown and keyup.
    const down = new Map<string, number>();
    const cancel = () => {
      for (const playerId of down.values()) {
        dispatch({ type: 'player-timer', playerId, action: { type: 'cancel-press' } });
      }
      down.clear();
      cancelPointerPresses();
    };
    const hidden = () => { if (document.hidden) cancel(); };
    const onKeyDown = (event: KeyboardEvent) => {
      if (inputBlockedRef.current || event.repeat || systemChord(event) || down.has(event.code || event.key)) return;
      const playerId = localBattlePlayerForKey(playerKeysRef.current, event.key);
      if (playerId === undefined || playerId >= stateRef.current.playerCount) return;
      const playerCube = cubeModeRef.current === 'own'
        ? playerId === 0 ? cubeRef.current : extraCubesRef.current?.[playerId - 1]?.cube
        : cubeHolderRef.current === playerId ? cubeRef.current : undefined;
      if (playerCube?.phase === 'connected'
        && timerSupportsLocalBattleSmartCube(stateRef.current.players[playerId].event)) return;
      if (event.target instanceof HTMLElement && (
        event.target.matches('input,textarea,select,button') || event.target.isContentEditable || Boolean(event.target.closest('[data-no-timer]'))
      )) return;
      event.preventDefault();
      down.set(event.code || event.key, playerId);
      dispatch({
        type: 'player-timer',
        playerId,
        action: { type: 'press-down', nowMs: performance.now() },
      });
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const key = event.code || event.key;
      const playerId = down.get(key);
      if (playerId === undefined) return;
      down.delete(key);
      if (inputBlockedRef.current || systemChord(event) || shouldIgnoreTimerTarget(event.target)) {
        dispatch({ type: 'player-timer', playerId, action: { type: 'cancel-press' } });
        return;
      }
      event.preventDefault();
      dispatch({
        type: 'player-timer',
        playerId,
        action: { type: 'press-up', nowMs: performance.now() },
      });
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [dispatch, padMode, cancelPointerPresses]);

  useEffect(() => () => {
    for (const timer of holdTimersRef.current.values()) window.clearTimeout(timer);
    holdTimersRef.current.clear();
    onActivityChange(false);
  }, [onActivityChange]);

  const changeMode = (mode: TimerPlayersValue) => {
    if (active) return;
    onModeChange(mode);
  };

  const extraCube = extraCubeSlot !== null ? extraSmartCubes?.[extraCubeSlot - 1]?.cube : undefined;
  const supportsCubes = timerSupportsLocalBattleSmartCube(visiblePlayers[0].event);
  useEffect(() => {
    extraCubesRef.current?.forEach(({ cube }, index) => {
      if (supportsCubes && cubeMode === 'own' && index + 1 < playerCount) return;
      void cube.disconnect().catch(() => undefined);
    });
    if (extraCubeSlot !== null && (!supportsCubes || cubeMode !== 'own' || extraCubeSlot >= playerCount)) {
      extraCubeTokenRef.current++;
      setExtraCubeSlot(null);
    }
  }, [cubeMode, extraCubeSlot, playerCount, supportsCubes]);

  const closeExtraCube = () => {
    extraCubeTokenRef.current++;
    setExtraCubeSlot(null);
    if (extraCube && extraCube.phase !== 'connected') void extraCube.disconnect().catch(() => undefined);
    else void extraCube?.stopScan?.().catch(() => undefined);
  };
  closeExtraCubeRef.current = closeExtraCube;
  const startExtraCube = async (cube: InstalledAppSmartCube, token: number, scan = false, id?: string) => {
    await onPrepareAdditionalCube?.();
    if (token !== extraCubeTokenRef.current) return;
    if (scan && cube.scanDevices) await cube.scanDevices();
    else await cube.connect(id);
  };
  const openPlayerCube = (slot: number) => {
    if (slot === 0) {
      onOpenPrimaryCube?.(cubeTriggerRef.current);
      return;
    }
    const cube = extraSmartCubes?.[slot - 1]?.cube;
    if (!cube) return;
    setExtraCubeSlot(slot);
    const token = ++extraCubeTokenRef.current;
    if (cube.phase === 'idle' || cube.phase === 'error') {
      void startExtraCube(cube, token, !!cube.scanDevices).catch(() => undefined);
    }
  };
  const deviceCopy = TIMER_DEVICE_CENTER_LABELS;
  const playerCubeLabel = (number: number) => `${battlePlayerLabel(number, language)} ${deviceCopy['smart-cube'][language]}`;
  const battleDevices = extraSmartCubes && cubeMode === 'own' && supportsCubes
    ? <TimerDeviceCenter nativeMenu={nativeEventMenu} onMenuOpenChange={menus.control('devices').onOpenChange} triggerRef={cubeTriggerRef} ariaLabel={deviceCopy.title[language]}
        menuLabel={deviceCopy.menu[language]} triggerLabel={deviceCopy.trigger[language]}
        items={visiblePlayers.flatMap(player => {
          const cube = deviceForPlayer(player.id);
          return cube ? [{
            id: `player-${player.id}`, kind: 'smart-cube' as const,
            label: playerCubeLabel(player.id + 1),
            detail: cube.deviceName || undefined, active: cube.phase === 'connected',
            disabled: layoutEditing || cube.phase === 'connected' && player.timer.phase === 'running',
            onSelect: () => openPlayerCube(player.id),
          }] : [];
        })} />
    : supportsCubes && smartCube && deviceControls;

  const renderPlayerScramble = (player: LocalBattlePlayerState) => {
    const scrambleFailed = failedScrambleEvents.has(player.event);
    const sameEventPlayerIds = visiblePlayers
      .filter((candidate) => candidate.event === player.event)
      .map((candidate) => candidate.id);
    const scrambleHidden = isLocalBattleScrambleHidden(
      visiblePlayers.map((candidate) => ({
        hasFinished: candidate.result !== null,
        isTiming: candidate.timer.phase === 'running',
      })),
      sameEventPlayerIds,
    );
    const playerCube = deviceForPlayer(player.id);
    const rawScramble = playerCube?.phase === 'connected' && timerSupportsLocalBattleSmartCube(player.event)
      ? normalizeWcaScramble(player.scramble) ?? player.scramble
      : player.scramble;
    return !scrambleHidden ? (
      <TimerScrambleStrip font={typographySettings.scrambleFont} fontScale={preferences.scrambleScale}
        copiedLabel={copy.copied}
        fallback={copy.battleNoScramble}
        fallbackKind="custom"
        correctionActive={guidance[player.id].correctionActive}
        hint={guidance[player.id].hint}
        match={guidance[player.id].match}
        scramble={formatScrambleForEvent(player.event, rawScramble)}
        status={scrambleFailed ? {
          kind: 'error', message: LOCAL_BATTLE_SCRAMBLE_COPY.failed[language], retryLabel: copy.retry,
          onRetry: () => dispatch({ type: 'request-next-scramble', event: player.event, preserveResults: visiblePlayers.every(item => item.result !== null) }),
        } : !player.scramble ? { kind: 'loading', message: LOCAL_BATTLE_SCRAMBLE_COPY.loading[language] } : undefined}
        verificationLabels={scrambleLabels(copy)}
      >{scrambleRows[player.event] && renderSource?.(scrambleRows[player.event]!)}</TimerScrambleStrip>
    ) : undefined;
  };
  const sharedScramble = (ids: number[]) => {
    const player = visiblePlayers[ids[0]];
    if (!ids.every((id) => visiblePlayers[id]?.event === player.event)) return undefined;
    if (timerSupportsLocalBattleSmartCube(player.event) && ids.some(id => deviceForPlayer(id)?.phase === 'connected')) return undefined;
    const holder = visiblePlayers.find((candidate) => candidate.id === cubeHolder && candidate.event === player.event);
    const strip = renderPlayerScramble(holder ?? player);
    return <>
      {strip}
      {strip && showPreview && player.scramble && <div className="timing-surface-cube-frame"
        style={{ '--timer-cube-aspect': timerCubePreviewAspect(player.event, player.scramble) } as CSSProperties}>
        <TimerCubePreview event={player.event} scramble={player.scramble} fill
          ariaLabel={copy.cubeState} visualization="2D" />
      </div>}
    </>;
  };
  const summaries = summarizeLocalBattleRounds(rounds, state.playerCount);
  const getLayoutSettings = (): TimerSoloLayoutSettings => ({
    soloLayout: preferencesRef.current.contentLayout,
    timerFontScale: preferencesRef.current.timerFontScale,
    scrambleFontScale: preferencesRef.current.scrambleScale,
  });

  return <TimerLocalBattlePage className="battle-mode battle-mode--local" ariaLabel={copy.battleLocalTitle} surfaceRef={battleSurfaceRef}
    layoutEditor={{
      editing: layoutEditing,
      disabled: !layoutEditing && active,
      onToggle: () => setLayoutEditing(editing => !editing),
      onDone: finishLayoutEditing,
      contentKey: JSON.stringify([state.playerCount, layout, flipTopRow, showPreview, scrambleRows]),
      getSettings: getLayoutSettings,
      updateSettings: patch => updatePreferences({
        contentLayout: patch.soloLayout ?? preferencesRef.current.contentLayout,
        timerFontScale: patch.timerFontScale ?? preferencesRef.current.timerFontScale,
        scrambleScale: patch.scrambleFontScale ?? preferencesRef.current.scrambleScale,
      }),
    }} toolbar={{
      language: language,
      devices: battleDevices,
      disabled: active || layoutEditing,
      onHistory: () => setHistoryOpen(true),
      onSettings: () => setSettingsOpen(true),
      eventControl: <TimerPuzzlePicker {...menus.control('event')} nativeEventMenu={nativeEventMenu} dataNoTimer disabled={active || layoutEditing} groups={pickerGroups} puzzleLabel={copy.puzzle}
        scrambleTypeLabel={copy.scrambleType}
        selectedEvent={timerEventSelectorId(visiblePlayers[0].event)} onSelect={selectorId => {
          const event = timerEventIdFromSelector(selectorId);
          if (!event || !dispatch({ type: 'set-event', event })) return;
          try { window.localStorage.setItem('battle_puzzle', event); } catch { setStorageError(copy.actionFailed); }
        }} />,
      startDisabled: visiblePlayers.some((player) => !player.scramble),
      controls: <>
        <TimerPlayersSelect {...menus.control('players')} ariaLabel={{ en: 'Players', zh: '人数' }[language]} disabled={active || layoutEditing} onlineLabel={copy.online} onlineAvailable={onlineAvailable}
          onChange={changeMode} playerLabel={copy.players} value={state.playerCount as 2 | 3 | 4} />
        {onSourceChange && <TimerBattlePracticeControls event={visiblePlayers[0].event} language={language}
          contentMenu={menus.control('content')} sourceMenu={menus.control('source')}
          source={source} disabled={active || layoutEditing} onSourceChange={onSourceChange} onPracticeSelect={onPracticeSelect} />}
      </>
    }} layout={{
      playerCount: state.playerCount as 2 | 3 | 4,
      layout: layout,
      flipTopRow: flipTopRow,
      bottomScramble: sharedScramble([0, 1]),
      topScramble: state.playerCount === 4 ? sharedScramble([2, 3]) : undefined,
      renderPlayer: (playerId, cell) => {
        const player = visiblePlayers[playerId];
        const result = player.result;
        const averageSolves = rounds.flatMap(round => round.attempts
          .filter(attempt => attempt.playerId === player.id && attempt.solve.event === player.event)
          .map(attempt => attempt.solve));
        const average = averageOfN(averageSolves, 5);
        const sendPress = (type: 'press-down' | 'press-up' | 'cancel-press') => dispatch({
          type: 'player-timer', playerId, action: type === 'cancel-press' ? { type } : { type, nowMs: performance.now() },
        });
        const displayText = playerDisplay(player, nowMs, { hideTime, inspectionSec, precision, runningPrecision });
        const playerCube = deviceForPlayer(playerId);
        const ownsCube = playerCube?.phase === 'connected' && timerSupportsLocalBattleSmartCube(player.event);
        const renderPlayerCube = cubeMode === 'own' && playerId > 0 ? extraSmartCubes?.[playerId - 1]?.renderLiveCube : renderLiveCube;

        const isWinner = result !== null && winners.includes(player.id);
        const sameEventPlayerIds = visiblePlayers
          .filter((candidate) => candidate.event === player.event)
          .map((candidate) => candidate.id);
        const scrambleHidden = isLocalBattleScrambleHidden(
          visiblePlayers.map((candidate) => ({
            hasFinished: candidate.result !== null,
            isTiming: candidate.timer.phase === 'running',
          })),
          sameEventPlayerIds,
        );
        return (
          <TimerLocalBattlePlayer timerFontScale={preferences.timerFontScale}
            average={average !== null && <div className="ao5-display">ao5: {Number.isFinite(average) ? formatMs(average, precision) : 'DNF'}</div>} player={{
            className: "battle-player",
            playerNumber: player.id + 1,
            language: language,
            background: { color: preferences.bgColors[player.id], image: preferences.bgImages[player.id], opacity: preferences.bgOpacity },
            score: summaries.find((summary) => summary.playerId === player.id)?.wins ?? 0,
            winner: isWinner,
          }} penalty={result ? {
            value: player.penalty,
            onChange: penalty => dispatch({ type: 'set-penalty', playerId: player.id, penalty }),
          } : undefined} timing={{
            ariaLabel: copy.battlePlayer(player.id + 1),
            className: "battle-player-timer",
            cornerAspect: timerCubePreviewAspect(player.event, player.scramble),
            cornerSlot: ownsCube && playerCube?.facelets && showPreview ? renderPlayerCube?.(playerCube.facelets)
              : !cell.hideScramble && !scrambleHidden && showPreview && player.scramble ? (
              <TimerCubePreview
                ariaLabel={copy.cubeState}
                event={player.event}
                fill
                scramble={player.scramble}
                visualization="2D"
              />
            ) : undefined,
            colorClass: `${localPlayerColor(player)} tf-${typographySettings.timerFont}`,
            digits: <TimerReadout text={displayText} settings={displaySettings} language={language}
              padHost={{
                playerId, enabled: !inputBlockedRef.current && !ownsCube && player.scramble.length > 0,
                down: () => sendPress('press-down'), up: () => sendPress('press-up'), cancel: () => sendPress('cancel-press'),
                running: () => stateRef.current.players[playerId].timer.phase === 'running',
                indicator: player.timer.phase === 'holding' ? 'holding' : player.timer.phase === 'ready' ? 'ready' : 'idle',
              }} />,
            interactive: !padMode && !ownsCube && !inputBlockedRef.current && player.scramble.length > 0,
            onContextMenu: (event) => event.preventDefault(),
            onPointerCancel: (event) => {
              if (playerPointersRef.current.get(player.id) !== event.pointerId) return;
              playerPointersRef.current.delete(player.id);
              dispatch({ type: 'player-timer', playerId: player.id, action: { type: 'cancel-press' } });
            },
            onPointerDown: (event) => {
              if (padMode || ownsCube || inputBlockedRef.current || event.button !== 0 || shouldIgnoreTimerTarget(event.target)
                || playerPointersRef.current.has(player.id)) return;
              event.preventDefault();
              playerPointersRef.current.set(player.id, event.pointerId);
              event.currentTarget.setPointerCapture?.(event.pointerId);
              dispatch({
                type: 'player-timer',
                playerId: player.id,
                action: { type: 'press-down', nowMs: performance.now() },
              });
            },
            onPointerUp: (event) => {
              if (playerPointersRef.current.get(player.id) !== event.pointerId) return;
              playerPointersRef.current.delete(player.id);
              if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
              dispatch({
                type: 'player-timer',
                playerId: player.id,
                action: { type: 'press-up', nowMs: performance.now() },
              });
            },
            phase: player.timer.phase,
            scrambleSlot: !cell.hideScramble ? renderPlayerScramble(player) : undefined,
            surfaceRef: surfaceRefs[player.id]
          }} />
        );
      }
    }}
    settings={settingsOpen && {
      layout: {
        playerCount: state.playerCount as 2 | 3 | 4, layout, flipTopRow,
        onLayoutChange: layout => updatePreferences({ layout }), onFlipChange: flipTopRow => updatePreferences({ flipTopRow }),
      },
      language: language,
      onClose: () => setSettingsOpen(false),
      onReset: async () => {
        await historyWritesRef.current;
        try {
          await roundStoreRef.current!.clear(); roundsRef.current = []; setRounds([]); setStorageError('');
          dispatch({ type: 'next-round' });
        } catch (error) { setStorageError(copy.actionFailed); throw error; }
      },
      source: sourceSettings?.(visiblePlayers[0].event),
      syncStart: {
        value: syncStart, onChange: value => {
          updatePreferences({ syncStart: value });
        }
      },
      keys: padMode ? [] : playerKeys.slice(0, state.playerCount),
      onKeyChange: (playerId, key) => {
        const next = assignLocalBattlePlayerKey(playerKeysRef.current, playerId, key);
        playerKeysRef.current = next; setPlayerKeys(next);
        void keyStoreRef.current?.save(next).catch(() => setStorageError(copy.actionFailed));
      },
      precision: { value: precision, options: LOCAL_BATTLE_PRECISIONS, onChange: value => updatePreferences({ precision: value as LocalBattlePreferences['precision'] }) },
      inspection: { value: inspectionSec, options: LOCAL_BATTLE_INSPECTIONS, onChange: inspectionSec => updatePreferences({ inspectionSec }) },
      hold: { value: holdMs, disabled: padMode, onChange: holdMs => updatePreferences({ holdMs }) },
      preview: { value: showPreview, onChange: showImage => updatePreferences({ showImage }) },
      hideTime: { value: hideTime, onChange: hideTime => updatePreferences({ hideTime }) },
      children: <>
        {onSettingsChange && <TimerDisplayModeSetting language={language} settings={displaySettings} onChange={onSettingsChange} />}
        <TimerBattleAppearanceSettings language={language} playerCount={state.playerCount} value={preferences} onChange={updatePreferences} />
      </>
    }} history={historyOpen && {
      rounds: rounds,
      playerCount: state.playerCount,
      language: language,
      precision: precision,
      roundDetails: roundDetails && (round => roundDetails(round, rounds)),
      onClose: () => setHistoryOpen(false),
      onBackChange: onOverlayCloseChange,
      warning: storageError && <p role="alert">{storageError}</p>,
      onExport: onExportRounds ? () => { void onExportRounds(roundsRef.current).catch(error => { if (!(error instanceof DOMException && error.name === 'AbortError')) setStorageError(copy.actionFailed); }); } : undefined,
      onDelete: async (id) => {
        await historyWritesRef.current;
        const next = roundsRef.current.filter(round => round.id !== id);
        try {
          await roundStoreRef.current!.save(next);
          roundsRef.current = next; setRounds(next); setStorageError('');
          if (id === roundIdRef.current) dispatch({ type: 'next-round' });
        } catch (error) { setStorageError(copy.actionFailed); throw error; }
      },
      onClear: async () => {
        await historyWritesRef.current;
        try {
          await roundStoreRef.current!.clear();
          roundsRef.current = []; setRounds([]); setStorageError('');
          dispatch({ type: 'next-round' });
        } catch (error) { setStorageError(copy.actionFailed); throw error; }
      }
    }}
    feedback={<>
      {smartCube && renderSmartCubeDevice?.(cubeMode === 'own' ? undefined : <TimerBattleCubeControls language={language} holder={cubeHolder}
        onHolderChange={setCubeHolder}
        players={visiblePlayers.map(player => ({ id: player.id, disabled: active || !timerSupportsLocalBattleSmartCube(player.event) || player.result !== null }))} />,
        cubeMode === 'own' ? playerCubeLabel(1) : undefined)}
      {extraCube && extraCubeSlot !== null && <TimerSmartCubeDeviceModal
        anchorRef={cubeTriggerRef} language={language}
        title={playerCubeLabel(extraCubeSlot + 1)}
        availableDevices={extraCube.availableDevices} scanning={extraCube.scanning}
        macPrompt={extraCube.macPrompt ?? undefined}
        connectionFailure={extraCube.error && <p className="timer-smart-cube-device__failure">{extraCube.error}</p>}
        snapshot={{ phase: extraCube.phase, deviceName: extraCube.deviceName, battery: extraCube.status?.battery,
          hasGyro: !!extraCube.quaternion, lastMove: extraCube.lastMove, protocol: extraCube.status?.protocol ?? extraCube.model,
          solved: extraCube.solved }}
        onConnect={id => startExtraCube(extraCube, extraCubeTokenRef.current, false, id)}
        onScan={extraCube.scanDevices ? () => startExtraCube(extraCube, extraCubeTokenRef.current, true) : undefined}
        onDisconnect={async () => {
          dispatch({ type: 'player-timer', playerId: extraCubeSlot, action: { type: 'cancel-arm' } });
          await extraCube.disconnect();
        }}
        onResetGyro={extraCube.quaternion ? extraSmartCubes?.[extraCubeSlot - 1]?.calibrate : undefined}
        onResetState={extraCube.resetDeviceState ?? extraCube.resetState}
        onClose={closeExtraCube} />}
    </>}
    error={storageError} />;
}

const emptySubscribe = () => () => { };
const emptySnapshot = () => null;

export interface NetBattleModeProps extends BattleModeBaseProps {
  initialInviteCode?: string;
  onPracticeSelect?: LocalBattleModeProps['onPracticeSelect'];
  onSynchronizedStart?(): void;
  displaySettings?: StackmatDisplaySettings;
  calibrationToken?: number;
  calibrationReference?: Quat | null;
  smartCubeSettings?: Pick<TimerSmartCubeSettings, 'liveCubeView' | 'liveCubeFinish' | 'gyroEnabled'>
    & Partial<Pick<TimerSmartCubeSettings, 'liveCubeTurnSound' | 'bluetoothAutoReady' | 'smartCubeCorrectionLimit'>>;
  sessionId?: string;
  recordGyro?: boolean;
  recordingOutbox?: NetRecordingOutbox;
  onRecordSolve?(record: NetRecordedAttempt): Promise<void>;
  renderRecordedSolve?(record: NetRecordedAttempt): ReactNode;
  historyReplays?: ReadonlyMap<string, Solve>;
  renderAttemptReplay?(solve: Solve, onClose: () => void): ReactNode;
  sound?: TimerSoundOutput;
  timingSettings?: Omit<TimerNetBattleSettingsProps, 'language' | 'onClose'>;
  onOverlayCloseChange?(close: (() => void) | null): void;
  accountIdentity?: NetIdentity;
  capability?: InstalledAppNetBattle;
  onSmartCubeHandlersChange?(handlers: BattleSmartCubeHandlers | null): void;
  typographySettings?: TimerTypographySettings;
  scramblePreviewSettings: TimerScramblePreviewSettings;
  smartCube?: InstalledAppSmartCube;
  writeClipboardText(text: string): Promise<void>;
}

function netResultText(timeMs: number, penalty: NetPenalty, precision: 2 | 3): string {
  if (penalty === 'dnf') return 'DNF';
  return penalty === '+2'
    ? `${formatMs(timeMs + 2_000, precision)}+`
    : formatMs(timeMs, precision);
}


const SILENT_BATTLE_SOUND: TimerSoundOutput = { play() {}, cancelVoice() {} };

/** Shared-contract online room host; no room DTO, scoring or transport is reimplemented here. */
export function NetBattleMode({
  displaySettings = normalizeStackmatDisplaySettings(),
  calibrationToken, calibrationReference,
  smartCubeSettings = { liveCubeView: 'net', liveCubeFinish: 'original', gyroEnabled: true },
  sessionId, recordGyro, onRecordSolve, recordingOutbox, renderRecordedSolve, historyReplays, renderAttemptReplay, timingSettings, sound = SILENT_BATTLE_SOUND,
  accountIdentity,
  initialInviteCode, onPracticeSelect,
  onSynchronizedStart,
  capability,
  copy,
  deviceControls,
  inputBlocked = false,
  eventGroups,
  nativeEventMenu,
  hideTime,
  holdMs,
  inspectionSec,
  language,
  onActivityChange,
  onModeChange,
  onOverlayCloseChange,
  onSmartCubeHandlersChange,
  precision,
  runningPrecision,
  scramblePreviewSettings,
  typographySettings = DEFAULT_TIMER_TYPOGRAPHY,
  smartCube,
  writeClipboardText,
}: NetBattleModeProps) {
  const [room, setRoom] = useState<NetRoomState | null>(null);
  const { rooms: recentRooms, remember: rememberRoom, forget: forgetRoom } = useNetRecentRooms();
  const [credentials, setCredentials] = useState<NetBattleCredentials | null>(null);
  const video = useTimerBattleVideo(battleVideoClient, room?.code ?? null, credentials?.playerId ?? null, credentials?.playerToken ?? null, room?.videoGeneration ?? null, language);
  const [name, setName] = useState('');
  const [selectedPerson, setSelectedPerson] = useState<WcaPersonLite | null>(null);
  const [accountPerson, setAccountPerson] = useState<WcaPersonLite | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showTimerSettings, setShowTimerSettings] = useState(false);
  const [inspectRound, setInspectRound] = useState<number | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [roomActionTarget, setRoomActionTarget] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [inviteCode, setInviteCode] = useState(initialInviteCode);
  const [lobbyEvent, setLobbyEvent] = useState<NetBattleEventId>('333');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const activeRoomCode = room?.code;
  useEffect(() => {
    if (!error || !activeRoomCode) return;
    const timeout = setTimeout(() => setError(''), 5_000);
    return () => clearTimeout(timeout);
  }, [error, activeRoomCode]);
  const [copied, setCopied] = useState(false);
  const roomRef = useRef(room);
  const credentialsRef = useRef(credentials);
  const roomControllerRef = useRef(new NetRoomController());
  const roomController = roomControllerRef.current;
  const offsetRef = useRef<number | null>(null);
  const admissionGateRef = useRef(createNetAdmissionGate());
  const netAttemptRef = useRef(new NetBattleAttemptRecorder());
  const attemptAuthRef = useRef<NetBattleCredentials | null>(null);
  const [recordedSolve, setRecordedSolve] = useState<NetRecordedAttempt | null>(null);
  const copiedResetRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const surfaceRef = useRef<HTMLDivElement>(null);
  roomRef.current = room;
  credentialsRef.current = credentials;
  const event = room && credentials ? playerEventOf(room, credentials.playerId) : lobbyEvent;
  const playerId = credentials?.playerId;
  useEffect(() => {
    if (activeRoomCode && playerId) rememberRoom({ code: activeRoomCode, event });
  }, [activeRoomCode, playerId, event, rememberRoom]);
  const cubeConnected = timerSupportsNetBattleSmartCube(event) && smartCube?.phase === 'connected';
  useEffect(() => {
    if (!timerSupportsNetBattleSmartCube(event) && smartCube?.phase === 'connected') void smartCube.disconnect();
  }, [event, smartCube?.phase, smartCube?.disconnect]);
  const liveQuatRef = useRef<Quat | null>(null);
  const cubeAttemptRef = useRef(false);
  const cubeAttemptModelRef = useRef<string | undefined>(undefined);
  const lastCubeFaceletsRef = useRef<string | null>(null);
  if (smartCube?.facelets) lastCubeFaceletsRef.current = smartCube.facelets;
  const [liveAnchorSnapshot, setLiveAnchorSnapshot] = useState<LiveSmartCubeAnchorSnapshot>({ moves: [], algAnchored: false });
  const [liveAnchor] = useState(() => new LiveSmartCubeAnchor({ solve: solveMobileSmartCubeAnchor, onChange: setLiveAnchorSnapshot }));
  useEffect(() => {
    liveAnchor.setConnection(cubeConnected ? smartCube?.deviceName || 'cube' : null);
  }, [liveAnchor, cubeConnected, smartCube?.deviceName]);
  useEffect(() => { if (smartCube?.facelets) liveAnchor.observeFacelets(smartCube.facelets); }, [liveAnchor, smartCube?.facelets]);
  useEffect(() => () => liveAnchor.setConnection(null), [liveAnchor]);
  const { players: liveCubePlayers, ready: liveRoomReady, publishMove: publishLiveMove, publishGyro } = useNetBattleLiveCube({
    code: room?.code ?? null, credentials, round: room?.round ?? 1,
    localConnected: cubeConnected, localFacelets: smartCube?.facelets || null,
    solve: solveMobileSmartCubeAnchor,
    websocketUrl: mobileApiUrl(NET_BATTLE_LIVE_PATH).replace(/^http/, 'ws'),
  });
  const { activePkLock, viewedCubePlayerId, setViewedCubePlayerId } = useNetBattleLiveView({
    room, pid: credentials?.playerId ?? null, cubeConnected, localFacelets: smartCube?.facelets || null,
    liveCubePlayers, liveRoomReady, language,
  });

  useEffect(() => {
    const wcaId = accountIdentity?.wcaId;
    if (!wcaId) {
      setAccountPerson(null);
      return;
    }
    let cancelled = false;
    void getWcaPerson(wcaId).then((person) => {
      if (!cancelled) setAccountPerson(person);
    });
    return () => { cancelled = true; };
  }, [accountIdentity?.wcaId]);

  const identity: NetIdentity = accountIdentity ? {
    ...accountIdentity,
    name: accountPerson?.name || accountIdentity.name,
    iso2: accountPerson?.country_iso2 || accountIdentity.iso2,
  } : selectedPerson ? {
    name: selectedPerson.name,
    wcaId: selectedPerson.id,
    iso2: selectedPerson.country_iso2 || undefined,
  } : { name: name.trim() || copy.battleNamePlaceholder };

  const eventPickerGroups = useMemo(
    () => battleGroups(eventGroups, new Set<EventId>(NET_EVENTS)),
    [eventGroups],
  );
  useSyncExternalStore(recordingOutbox?.subscribe ?? emptySubscribe, recordingOutbox?.getSnapshot ?? emptySnapshot, recordingOutbox?.getSnapshot ?? emptySnapshot);
  const myResult = room && credentials
    ? recordingOutbox?.result({ code: room.code, playerId: credentials.playerId, round: room.round })
    ?? room.results[String(room.round)]?.[credentials.playerId]
    : undefined;
  const scramble = room && credentials ? myScramble(room, credentials.playerId) ?? '' : '';

  const inRoundRoster = room && credentials ? isNetRoundParticipant(room, credentials.playerId) : false;
  const synchronizedStart = room?.startAt != null && inRoundRoster && !myResult;
  const settingsOpen = showTimerSettings && !synchronizedStart;
  const menus = useBattleMenus();
  const eventLocked = !inRoundRoster || !!myResult;
  useEffect(() => {
    if (eventLocked) menus.close();
  }, [eventLocked, menus.close]);
  const overlayOpen = inputBlocked || menus.open || showAdmin || showHistory || qrOpen || renameOpen || settingsOpen;
  useEffect(() => {
    if (showTimerSettings && !settingsOpen) setShowTimerSettings(false);
  }, [showTimerSettings, settingsOpen]);
  useEffect(() => {
    onOverlayCloseChange?.(inspectRound !== null ? () => setInspectRound(null)
      : settingsOpen ? () => setShowTimerSettings(false)
      : qrOpen ? () => setQrOpen(false)
      : renameOpen ? () => setRenameOpen(false)
        : showAdmin ? () => setShowAdmin(false)
          : showHistory ? () => setShowHistory(false) : null);
    return () => onOverlayCloseChange?.(null);
  }, [onOverlayCloseChange, inspectRound, settingsOpen, qrOpen, renameOpen, showAdmin, showHistory]);

  const fail = useCallback((reason: unknown) => {
    setError(netErrorMessage(reason)[language]);
  }, [language]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      admissionGateRef.current.cancel();
      roomController.deactivate();
      if (copiedResetRef.current !== null) window.clearTimeout(copiedResetRef.current);
    };
  }, []);

  const persistRecording = useCallback((record: NetRecordedAttempt) => {
    setRecordedSolve(record);
    void onRecordSolve?.(record).then(() => {
      if (capability) void roomController.poll(capability.client.getNetRoom);
    }).catch(() => setError(copy.actionFailed));
  }, [onRecordSolve, copy.actionFailed, capability, roomController]);
  const onComplete = useCallback((result: SolveResult) => {
    const completed = netAttemptRef.current.finish(result);
    const auth = attemptAuthRef.current;
    if (!completed) return;
    if (completed.record) persistRecording(completed.record);
    if (onRecordSolve || !capability || !auth) return;
    const penalty: NetPenalty = result.autoPenalty === 'DNF' ? 'dnf' : result.autoPenalty;
    const { code, round } = completed.context;
    void roomController.submitResult(round, () => capability.client.postNetResult(code, auth, round, result.timeMs, penalty), { t: result.timeMs, p: penalty });
  }, [roomController, capability, fail, persistRecording]);

  const padMode = usesStackmatPads(displaySettings);
  const effectiveHoldMs = padMode ? STACKMAT_PAD_HOLD_MS : holdMs;
  const onSoundTransition = useTimerSoundFeedback(sound);
  const timer = useTimerController({
    onTransition: onSoundTransition,
    smartCubeActive: () => cubeConnected || cubeAttemptRef.current,
    // Only the server deadline may start through an overlay. Manual and
    // smart-cube events still require an unobstructed, ungated room.
    canStart: (synchronizedStart || !overlayOpen) && Boolean(room && credentials && scramble && !myResult),
    holdMs: effectiveHoldMs,
    inspectionSec,
    onComplete,
    onStart: (startedAtMs, cubeStart) => {
      const current = roomRef.current, auth = credentialsRef.current;
      if (!current || !auth) return;
      attemptAuthRef.current = { ...auth };
      netTimerPhaseRef.current = 'running';
      cubeAttemptRef.current = cubeConnected;
      cubeAttemptModelRef.current = cubeConnected ? smartCube?.model ?? undefined : undefined;
      setRecordedSolve(null);
      netAttemptRef.current.begin({
        code: current.code, playerId: auth.playerId, round: current.round,
        sessionId: sessionId ?? '', id: netAttemptSolveId({ code: current.code, playerId: auth.playerId, round: current.round }), ts: Date.now(),
        event: playerEventOf(current, auth.playerId), scramble: myScramble(current, auth.playerId) ?? ''
      }, startedAtMs,
        cubeConnected ? { model: smartCube?.model ?? '', name: smartCube?.deviceName ?? '' } : undefined, cubeStart);
    },
  });
  const timerPhase = timer.machine.phase;
  useEffect(() => { if (timerPhase !== 'running') cubeAttemptRef.current = false; }, [timerPhase]);
  const countdown = useNetBattleCountdown({
    scope: room && credentials ? [room.code, room.round, credentials.playerId].join(':') : null,
    startAt: room?.startAt ?? null,
    eligible: inRoundRoster && !myResult && !!scramble,
    offset: offsetRef,
    play: sound.play,
    onStart: late => {
      if (netTimerPhaseRef.current === 'running' || !timer.startNow(late)) return;
      setShowAdmin(false);
      setShowHistory(false);
      setInspectRound(null);
      setShowTimerSettings(false);
      setRenameOpen(false);
      setQrOpen(false);
      menus.close();
      onSynchronizedStart?.();
    },
  });
  const gate = room && credentials
    ? syncGate(room, credentials.playerId)
    : { gated: false, ready: false, waiting: 0 };
  const canManuallyStart = room && credentials
    ? canManuallyStartNetAttempt(room, credentials.playerId)
    : false;
  const active = timerPhase === 'running'
    || timerPhase === 'inspecting'
    || timerPhase === 'holding'
    || timerPhase === 'ready'
    || countdown !== null;
  const netSmartCubeSupported = timerSupportsNetBattleSmartCube(event);
  const advanceRound = useCallback((force: boolean) => {
    if (capability) void roomController.advance(capability.client.nextNetRound, force);
  }, [capability, roomController]);

  const mayAdvance = !!room && !!myResult && pendingCount(room) === 0 && !overlayOpen;
  const netTimerPhaseRef = useRef(timerPhase);
  netTimerPhaseRef.current = timerPhase;
  const netGuidance = useBattleCube({
    id: [room?.code, room?.round, playerId].join(':'),
    device: cubeConnected && timerPhase !== 'running' && !myResult && inRoundRoster ? smartCube.deviceName || 'cube' : null,
    facelets: smartCube?.facelets, scramble,
    correctionLimit: smartCubeSettings.smartCubeCorrectionLimit,
    mode: smartCubeSettings.bluetoothAutoReady,
    canArm: canManuallyStart && !overlayOpen && !myResult && (timerPhase === 'idle' || timerPhase === 'stopped'),
    onReady: timer.armFromCube,
  });
  const broadcastGyro = useCallback((quaternion: Quat | null) => {
    publishGyro(cubeConnected && smartCubeSettings.gyroEnabled ? quaternion : null, {
      basis: sensorBasisForBrand(smartCube?.model),
      mirror: mirrorForBrand(smartCube?.model),
      reference: calibrationReference,
    });
  }, [calibrationReference, cubeConnected, publishGyro, smartCubeSettings.gyroEnabled, smartCube?.model]);
  useEffect(() => {
    liveQuatRef.current = null;
    publishGyro(null);
  }, [cubeConnected, smartCube?.deviceName, publishGyro]);
  useEffect(() => { broadcastGyro(liveQuatRef.current); }, [broadcastGyro, calibrationToken]);

  const pressNetDown = useCallback(() => {
    const currentRoom = roomRef.current;
    const currentAuth = credentialsRef.current;
    if (!currentRoom || !currentAuth || !capability || overlayOpen) return;
    if (netTimerPhaseRef.current === 'running') {
      timer.pressDown();
      return;
    }
    if (mayAdvance) return advanceRound(false);
    if (myResult || !inRoundRoster) return;
    if (gate.gated) {
      const phase = gate.ready ? 'idle' : 'ready';
      void roomController.execute(() => capability.client.postNetStatus(currentRoom.code, currentAuth, phase));
      return;
    }
    if (!canManuallyStart) return;
    timer.pressDown();
  }, [advanceRound, mayAdvance, canManuallyStart, capability, gate.gated, gate.ready, inRoundRoster, myResult, overlayOpen, roomController, timer]);
  const pressNetUp = useCallback(() => {
    if (overlayOpen) {
      timer.cancelPress();
      return;
    }
    if (!gate.gated && (canManuallyStart || netTimerPhaseRef.current === 'running')) {
      timer.pressUp();
    }
  }, [canManuallyStart, gate.gated, overlayOpen, timer]);
  const pressNetDownRef = useRef(pressNetDown);
  pressNetDownRef.current = pressNetDown;
  const pressNetUpRef = useRef(pressNetUp);
  pressNetUpRef.current = pressNetUp;
  const inRoom = Boolean(room && credentials);
  useEffect(() => {
    if (!inRoom) return;
    let held = false;
    const cancel = () => {
      held = false;
      timer.cancelPress();
    };
    const hidden = () => { if (document.hidden) cancel(); };
    const onKeyDown = (event: KeyboardEvent) => {
      if (overlayOpen || event.repeat || systemChord(event) || shouldIgnoreTimerTarget(event.target)) return;
      const phase = netTimerPhaseRef.current;
      if (event.code === 'Escape' || event.key === 'Escape') {
        if (phase === 'idle' || phase === 'stopped') return;
        held = false;
        event.preventDefault();
        if (phase === 'running') timer.abortRun();
        else timer.cancelArm();
        return;
      }
      if (padMode) return;
      if (phase === 'running') {
        if (cubeConnected || cubeAttemptRef.current || ['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
        event.preventDefault();
        pressNetDownRef.current();
        return;
      }
      if (event.code === 'Space' && !held) {
        event.preventDefault();
        held = true;
        pressNetDownRef.current();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || !held) return;
      held = false;
      if (overlayOpen || systemChord(event) || shouldIgnoreTimerTarget(event.target)) return cancel();
      event.preventDefault();
      pressNetUpRef.current();
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      if (held) cancel();
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [inRoom, overlayOpen, padMode, cubeConnected, timer.cancelPress, timer.cancelArm, timer.abortRun]);

  useEffect(() => {
    if (!onSmartCubeHandlersChange) return undefined;
    const handlers: BattleSmartCubeHandlers = {
      onGyro(quaternion, timestamp) {
        liveQuatRef.current = quaternion;
        if (smartCubeSettings.gyroEnabled) broadcastGyro(quaternion);
        if (recordGyro && cubeAttemptRef.current && netTimerPhaseRef.current === 'running') netAttemptRef.current.recordGyro(quaternion, timestamp);
      },
      onMove(move, timestamp, facelets, clock, recovered) {
        if (!netSmartCubeSupported || (recovered && netTimerPhaseRef.current !== 'running')) return;
        if (mayAdvance && !roomController.isAdvancing) advanceRound(false);
        liveAnchor.move(move, timestamp);
        publishLiveMove(move);
        if (netTimerPhaseRef.current === 'running') {
          netAttemptRef.current.recordMove(move, timestamp, clock);
          return;
        }
        if (!netSmartCubeSupported
          || overlayOpen
          || gate.gated
          || countdown !== null
          || myResult
          || !inRoundRoster
          || !canManuallyStart) return;
        if (timer.startFromCube(timestamp, clock)) {
          netTimerPhaseRef.current = 'running';
          netAttemptRef.current.recordMove(move, timestamp, clock);
          return;
        }
        netGuidance.observe(move, facelets);
      },
      onConnectionLost() {
        liveQuatRef.current = null;
        publishGyro(null);
        netGuidance.disconnect();
        timer.cancelArm();
      },
      onSolved(timestamp, clock) {
        if (!netSmartCubeSupported
          || netTimerPhaseRef.current !== 'running'
          || !timer.stopFromCube(timestamp, clock)) return;
        netTimerPhaseRef.current = 'stopped';
      },
    };
    onSmartCubeHandlersChange(handlers);
    return () => onSmartCubeHandlersChange(null);
  }, [
    canManuallyStart,
    overlayOpen,
    recordGyro,
    countdown,
    event,
    gate.gated,
    inRoundRoster,
    myResult,
    netGuidance.observe, netGuidance.disconnect, advanceRound, mayAdvance, roomController,
    timer.cancelArm, smartCubeSettings.gyroEnabled, broadcastGyro, publishGyro,
    netSmartCubeSupported,
    onSmartCubeHandlersChange,
    liveAnchor, publishLiveMove,
    timer.startFromCube,
    timer.stopFromCube,
  ]);

  useEffect(() => onActivityChange(active), [active, onActivityChange]);
  useEffect(() => () => onActivityChange(false), [onActivityChange]);

  useEffect(() => {
    if (!capability || initialInviteCode) return;
    const intent = admissionGateRef.current.beginBackground();
    if (intent === null) return;
    return startNetRoomRestore({
      current: () => admissionGateRef.current.isCurrent(intent),
      load: () => capability.sessions.load(),
      getRoom: capability.client.getNetRoom,
      clear: () => capability.sessions.clear(),
      restored: (session, state) => {
        const auth = { playerId: session.playerId, playerToken: session.playerToken };
        credentialsRef.current = auth;
        setName(session.name); setCredentials(auth); setError('');
        roomController.activate(state, auth);
      },
      missing: () => undefined,
      gone: forgetRoom,
      error: error => roomController.callbacks.onError(error),
    });
  }, [roomController, capability, forgetRoom, initialInviteCode]);

  roomController.callbacks = {
    onState: state => {
      roomRef.current = state;
      offsetRef.current = blendClockOffset(offsetRef.current, state.now, Date.now());
      setRoom(state);
    },
    onError: fail,
    onGone: reason => {
      const code = roomRef.current?.code;
      if (code) forgetRoom(code, reason);
      admissionGateRef.current.cancel();
      credentialsRef.current = null;
      roomRef.current = null;
      setBusy(false); setRoom(null); setCredentials(null);
      setRecordedSolve(null); setShowAdmin(false); setShowHistory(false); setInspectRound(null); setShowTimerSettings(false); setRenameOpen(false); setQrOpen(false); setRoomActionTarget(null);
      offsetRef.current = null;
      netAttemptRef.current.reset(); timer.reset();
      fail(new Error(reason));
      void capability?.sessions.clear().catch(() => undefined);
    },
    isTiming: () => netTimerPhaseRef.current === 'running',
  };
  useEffect(() => {
    if (!capability || !room || !credentials) return;
    return startNetRoomPolling(roomController, capability.client.getNetRoom, {
      visible: () => !document.hidden,
      subscribeWake: wake => {
        document.addEventListener('visibilitychange', wake);
        window.addEventListener('online', wake);
        return () => { document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake); };
      },
    });
  }, [capability, credentials, room?.code, roomController]);

  useEffect(() => {
    if (!capability || !room || !credentials || scramble) return;
    void roomController.ensure(event, () => capability.client.ensureNetScramble(room.code, credentials, event));
  }, [roomController, capability, credentials, event, fail, room, scramble]);

  useEffect(() => {
    if (!capability || !room || !credentials) return;
    if (timerPhase === 'inspecting') {
      void roomController.execute(() => capability.client.postNetStatus(room.code, credentials, 'inspecting'), { quiet: true });
    } else if (timerPhase === 'running') {
      void roomController.execute(() => capability.client.postNetStatus(room.code, credentials, 'solving'), { quiet: true });
    }
  }, [roomController, capability, credentials, room?.code, timerPhase]);

  useEffect(() => {
    if (capability && !myResult && (netTimerPhaseRef.current === 'idle' || netTimerPhaseRef.current === 'stopped')) {
      void roomController.clearAbandonedPhase(capability.client.postNetStatus);
    }
  }, [capability, room, myResult, timerPhase, roomController]);

  const previousRoundRef = useRef<number | null>(null);
  useEffect(() => {
    if (!room) {
      previousRoundRef.current = null;
      return;
    }
    if (previousRoundRef.current !== null && room.round > previousRoundRef.current
      && (netTimerPhaseRef.current === 'idle' || netTimerPhaseRef.current === 'stopped')) {
      timer.reset();
    }
    previousRoundRef.current = room.round;
  }, [room?.round, timer.machine.phase, timer.reset]);

  const adopt = useCallback(async (
    admission: { state: NetRoomState; credentials: NetBattleCredentials },
    identityName: string,
  ) => {
    if (!capability) return;
    credentialsRef.current = admission.credentials;
    setCredentials(admission.credentials);
    roomController.activate(admission.state, admission.credentials);
    await capability.sessions.save({
      code: admission.state.code,
      name: identityName,
      ...admission.credentials,
    } satisfies NetBattleSession);
  }, [roomController, capability]);

  const createRoom = () => {
    if (!capability) return;
    const intent = admissionGateRef.current.beginExclusive();
    if (intent === null) return;
    const identityName = identity.name;
    setBusy(true);
    setError('');
    void capability.client.createNetRoom(lobbyEvent, identity)
      .then(async (admission) => {
        if (!admissionGateRef.current.isCurrent(intent)) {
          await capability.client.leaveNetRoom(admission.state.code, admission.credentials).catch(() => undefined);
          return;
        }
        setQrOpen(true);
        await adopt(admission, identityName);
      })
      .catch(error => { if (admissionGateRef.current.isCurrent(intent)) fail(error); })
      .finally(() => { if (admissionGateRef.current.finish(intent)) setBusy(false); });
  };

  const joinRoom = (rawCode: string) => {
    if (!capability) return;
    const code = normalizeNetBattleRoomCode(rawCode);
    if (!isNetBattleRoomCode(code)) {
      fail(new Error('invalid battle room code'));
      return;
    }
    const intent = admissionGateRef.current.beginExclusive();
    if (intent === null) return;
    setBusy(true);
    setError('');
    const current = () => admissionGateRef.current.isCurrent(intent);
    void joinOrRestoreNetRoom({
      code, identity, load: () => capability.sessions.load(), clear: () => capability.sessions.clear(),
      current, client: capability.client,
    }).then(async admission => {
      if (!admission) return;
      const { state, credentials, name, restored } = admission;
      if (!current()) {
        if (!restored) await capability.client.leaveNetRoom(state.code, credentials).catch(() => undefined);
        return;
      }
      if (restored) setName(name);
      await adopt(admission, name);
      setInviteCode(undefined);
      setJoinCode('');
    }).catch(error => {
      if (!current()) return;
      forgetRoom(code, netRoomGoneReason(error));
      fail(error);
    }).finally(() => { if (admissionGateRef.current.finish(intent)) setBusy(false); });
  };

  // An explicit invitation takes precedence over restoring an unrelated room.
  // Defer until mount settles so StrictMode cannot submit twice.
  const joinRef = useRef(joinRoom);
  joinRef.current = joinRoom;
  useEffect(() => {
    if (!inviteCode || !capability) return;
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) joinRef.current(inviteCode); });
    return () => { cancelled = true; };
  }, [inviteCode, capability]);

  const leaveRoom = useCallback(async () => {
    const currentRoom = roomRef.current;
    const auth = credentialsRef.current;
    roomController.deactivate();
    credentialsRef.current = null; roomRef.current = null;
    netAttemptRef.current.reset();
    setBusy(false);
    admissionGateRef.current.cancel();
    setRoom(null);
    setCredentials(null);
    setError('');
    setRecordedSolve(null); setShowAdmin(false); setShowHistory(false); setInspectRound(null); setShowTimerSettings(false); setRenameOpen(false); setQrOpen(false); setRoomActionTarget(null);
    offsetRef.current = null;
    timer.reset();
    await capability?.sessions.clear().catch(() => undefined);
    if (capability && currentRoom && auth) {
      await capability.client.leaveNetRoom(currentRoom.code, auth).catch(() => undefined);
    }
  }, [capability, timer.reset]);

  const practiceEntries = useMemo(() => timerPracticeContents(event), [event]);
  const practiceMenu = onPracticeSelect && practiceEntries[0] && (
    <TimerPracticeContentPicker {...menus.control('content')} nativeMenu={nativeEventMenu}
      entries={practiceEntries} selectedId={practiceEntries[0].id} label={practiceEntries[0].title[language]}
      language={language} disabled={active || busy} onSelect={id => {
        const entry = practiceEntries.find(item => item.id === id);
        if (active || busy || !entry || entry === practiceEntries[0]) return;
        if (room) void leaveRoom();
        onPracticeSelect(entry, event);
      }} />
  );

  const changeMode = (mode: TimerPlayersValue) => {
    if (active) return;
    if (mode !== 'net') void leaveRoom();
    onModeChange(mode);
  };

  if (!capability) {
    return <TimerNetBattlePage language={language} className="battle-mode battle-mode--net" ariaLabel={copy.battleOnlineTitle}
      video={video} unavailable={copy.battleOnlineUnavailable} topbar={{
        controls: <TimerPlayersSelect
          ariaLabel={{ en: 'Players', zh: '人数' }[language]} onlineLabel={copy.online} onChange={changeMode}
          playerLabel={copy.players} value="net" />
      }} />;
  }

  if (!room || !credentials) {
    return <TimerNetBattlePage language={language} className="battle-mode battle-mode--net" ariaLabel={copy.battleOnlineTitle}
      topbar={{
        controls: <>
          <TimerPlayersSelect {...menus.control('players')}
            ariaLabel={{ en: 'Players', zh: '人数' }[language]}
            disabled={busy}
            onlineLabel={copy.online}
            onChange={changeMode}
            playerLabel={copy.players}
            value="net"
          />
          {practiceMenu}
        </>
      }} video={video} lobby={{
        language: language,
        inviteCode,
        onCancelInvite: () => { setInviteCode(undefined); setError(''); },
        code: joinCode,
        busy: busy,
        error: error,
        recentRooms,
        onCodeChange: setJoinCode,
        onJoin: joinRoom,
        onExit: () => changeMode(1),
        onCreate: createRoom,
        identity: <TimerRoomIdentity language={language} account={accountIdentity ? identity : null}
          value={selectedPerson} defaultQuery={name} disabled={busy} onQueryChange={setName}
          onChange={(person) => { setSelectedPerson(person); setName(''); }} />,
        event: <TimerPuzzlePicker nativeEventMenu={nativeEventMenu} dataNoTimer disabled={busy} groups={eventPickerGroups}
          onSelect={(selectorId) => { const next = selectorIdToNetEvent(selectorId); if (next) setLobbyEvent(next); }}
          puzzleLabel={copy.puzzle} scrambleTypeLabel={copy.scrambleType} selectedEvent={netEventToSelectorId(lobbyEvent)} />
      }} />;
  }

  const currentResult = myResult;
  const overrideTimerText = countdown !== null
    ? String(countdown)
    : currentResult
      ? netResultText(currentResult.t, currentResult.p, precision)
      : null;
  const colorClass = currentResult?.p === 'dnf' ? 'dnf' : timer.machine.phase;
  const amAdmin = isNetAdmin(room, credentials.playerId);
  const ownLiveCubeSlot = (cubeConnected || cubeAttemptRef.current) && lastCubeFaceletsRef.current ? (
    <div className="shell-corner-net"><div className="shell-corner-net-imgbox"><div className="timer-live-cube" data-no-timer>
      <LiveCubeState deviceName={smartCube?.deviceName} facelets={smartCube?.facelets || lastCubeFaceletsRef.current}
        moves={[...liveAnchorSnapshot.moves]} algAnchored={liveAnchorSnapshot.algAnchored} liveSource={liveAnchor}
        mode={smartCubeSettings.liveCubeView} finish={smartCubeSettings.liveCubeFinish} turnSound={smartCubeSettings.liveCubeTurnSound} language={language} useGyro={smartCubeSettings.gyroEnabled}
        calibrateToken={calibrationToken} calibrationReference={calibrationReference}
        quatRef={smartCubeSettings.gyroEnabled ? liveQuatRef : undefined}
        sensorBasis={sensorBasisForBrand(smartCube?.model ?? cubeAttemptModelRef.current)}
        mirror={mirrorForBrand(smartCube?.model ?? cubeAttemptModelRef.current)} />
    </div></div></div>
  ) : undefined;
  const selectedRemote = viewedCubePlayerId && viewedCubePlayerId !== credentials.playerId
    ? liveCubePlayers[viewedCubePlayerId] : undefined;
  const remoteCubeSlot = selectedRemote?.connected && selectedRemote.smart && selectedRemote.round === room.round && selectedRemote.facelets
    ? <TimerRemoteLiveCube playerId={selectedRemote.playerId} live={selectedRemote}
      ownerLabel={room.players[selectedRemote.playerId] ? timerRoomPlayerName(room.players[selectedRemote.playerId], language) : undefined}
      mode={smartCubeSettings.liveCubeView} finish={smartCubeSettings.liveCubeFinish} turnSound={smartCubeSettings.liveCubeTurnSound} language={language} /> : undefined;
  const liveCubeSlot = activePkLock ? ownLiveCubeSlot : remoteCubeSlot ?? ownLiveCubeSlot;
  const ownPkStatus = !cubeConnected || !liveRoomReady
    ? language === 'zh' ? '实况重连中…' : 'Reconnecting live feed…'
    : myResult ? language === 'zh' ? '已完成' : 'Finished'
      : timerPhase === 'running' ? language === 'zh' ? '计时中' : 'Solving'
        : timerPhase === 'inspecting' ? language === 'zh' ? '观察中' : 'Inspecting'
          : gate.ready ? language === 'zh' ? '已准备' : 'Ready' : language === 'zh' ? '待开始' : 'Waiting';

  const replayForRound = (round: number) => historyReplays?.get(netAttemptSolveId({ code: room.code, playerId: credentials.playerId, round }));
  const historyReplay = showHistory && inspectRound !== null ? replayForRound(inspectRound) : undefined;
  const openRename = !accountIdentity ? (name: string) => {
    const player = room.players[credentials.playerId];
    setName(name);
    setSelectedPerson(player?.wcaId ? { id: player.wcaId, name: player.name, country_iso2: player.iso2 ?? '' } : null);
    setRenameOpen(true);
  } : undefined;

  const inviteUrl = `https://cuberoot.me${language === 'zh' ? '/zh' : ''}/timer?players=net&room=${room.code}`;

  return <TimerNetBattlePage language={language} className="battle-mode battle-mode--net" ariaLabel={copy.battleOnlineTitle}
    solving={timerPhase === 'running'} topbar={{
      controls: (
        <>
          <TimerNetBattleEvent picker={{
            ...menus.control('event'),
            nativeEventMenu,
            dataNoTimer: true,
            disabled: active || Boolean(currentResult),
            groups: eventPickerGroups,
            onSelect: (selectorId) => {
              const next = selectorIdToNetEvent(selectorId);
              if (!next || next === event) return;
              void roomController.execute(() => capability.client.postNetEvent(room.code, credentials, next), { onSuccess: () => timer.reset() });
            },
            puzzleLabel: copy.puzzle,
            selectedEvent: netEventToSelectorId(event)
          }} locked={eventLocked} />
          <TimerPlayersSelect {...menus.control('players')}
            ariaLabel={{ en: 'Players', zh: '人数' }[language]}
            disabled={active}
            onlineLabel={copy.online}
            onChange={changeMode}
            playerLabel={copy.players}
            value="net"
          />
          {practiceMenu}
        </>
      )
    }} video={video}
    room={{
      devices: smartCube && deviceControls,
      toolbar: {
        language: language,
        copied: copied,
        copyKind: "invite",
        disabled: active,
        historyOpen: showHistory,
        adminOpen: showAdmin,
        timerSettingsOpen: settingsOpen,
        timerSettingsDisabled: (overlayOpen && !settingsOpen) || gate.ready || synchronizedStart,
        onTimerSettings: timingSettings ? () => setShowTimerSettings(true) : undefined,
        onCopy: () => {
          void writeClipboardText(inviteUrl).then(() => {
            if (!mountedRef.current) return;
            setCopied(true);
            if (copiedResetRef.current !== null) window.clearTimeout(copiedResetRef.current);
            copiedResetRef.current = window.setTimeout(() => setCopied(false), 1_500);
          }).catch((reason: unknown) => { if (mountedRef.current) fail(reason); });
        },
        onQr: () => setQrOpen(true),
        onHistory: () => { setShowHistory(true); setShowAdmin(false); },
        onAdmin: amAdmin ? () => { setShowAdmin(true); setShowHistory(false); } : undefined,
        onLeave: () => void leaveRoom()
      },
      players: activePkLock ? undefined : {
        room: room,
        currentPlayerId: credentials.playerId,
        language: language,
        precision: precision,
        nowMs: Date.now() + (offsetRef.current ?? 0),
        viewedPlayerId: viewedCubePlayerId,
        onViewPlayer: setViewedCubePlayerId,
        canViewPlayer: id => {
          const live = liveCubePlayers[id];
          return id === credentials.playerId ? cubeConnected && !!smartCube?.facelets
            : !!live?.connected && live.smart && live.round === room.round && !!live.facelets;
        },
        onRename: openRename,
      },
      stage: {
        copyScramble: { text: scramble, writeText: writeClipboardText },
        scramble: {
          font: typographySettings.scrambleFont,
          fontScale: typographySettings.scrambleFontScale,
          correctionActive: netGuidance.correctionActive,
          hint: netGuidance.hint,
          match: netGuidance.match,
          scramble: formatScrambleForEvent(event,
            smartCube?.phase === 'connected' && timerSupportsNetBattleSmartCube(event)
              ? normalizeWcaScramble(scramble) ?? scramble
              : scramble),
        },
        timing: {
          ariaLabel: copy.timer,
          colorClass: `${colorClass} tf-${typographySettings.timerFont}`,
          fontScale: typographySettings.timerFontScale,
          cornerAspect: liveCubeSlot ? undefined : timerCubePreviewAspect(event, scramble),
          cornerSlot: liveCubeSlot ?? (scramblePreviewSettings.showCubePreview && scramble ? (
            <TimerCubePreview
              ariaLabel={copy.cubeState}
              event={event}
              fill
              scramble={scramble}
              visualization={scramblePreviewSettings.prefer3D ? '3D' : '2D'}
            />
          ) : undefined),
          digits: (
            <LiveTimerDigits
              fallbackLastMs={currentResult?.t ?? 0}
              hideTime={hideTime}
              inspectionLimitSec={timer.machine.inspectionSec ?? inspectionSec}
              lastPenalty={null}
              machine={timer.machine}
              overrideText={overrideTimerText}
              precision={precision}
              runningPrecision={runningPrecision}
              timingEnabled
              settings={displaySettings} language={language}
              padHost={{
                down: pressNetDown,
                up: pressNetUp,
                cancel: () => timer.cancelPress(),
                running: () => netTimerPhaseRef.current === 'running',
                indicator: timer.machine.phase === 'ready' ? 'ready' : timer.machine.phase === 'holding' ? 'holding' : 'idle',
                enabled: Boolean(padMode && !overlayOpen && scramble && !currentResult && inRoundRoster && !cubeConnected && (
                  gate.gated || canManuallyStart || timerPhase === 'running'
                )),
              }}
            />
          ),
          interactive: mayAdvance || Boolean(!padMode && !overlayOpen && scramble && !currentResult && inRoundRoster && (
            gate.gated || canManuallyStart || timerPhase === 'running'
          )),
          onContextMenu: (event) => event.preventDefault(),
          onPointerCancel: (pointer) => {
            if (padMode || shouldIgnoreTimerTarget(pointer.target)
              || !pointer.currentTarget.hasPointerCapture(pointer.pointerId)) return;
            timer.cancelPress();
          },
          onPointerDown: (pointer) => {
            if (mayAdvance && pointer.button === 0 && !shouldIgnoreTimerTarget(pointer.target)) {
              pointer.preventDefault();
              advanceRound(false);
              return;
            }
            if (padMode || overlayOpen || shouldIgnoreTimerTarget(pointer.target)
              || pointer.button !== 0
              || currentResult
              || !inRoundRoster) return;
            pointer.preventDefault();
            if (gate.gated) {
              const phase = gate.ready ? 'idle' : 'ready';
              void roomController.execute(() => capability.client.postNetStatus(room.code, credentials, phase));
              return;
            }
            if (timerPhase === 'running' ? cubeConnected || cubeAttemptRef.current : !canManuallyStart) return;
            pointer.currentTarget.setPointerCapture(pointer.pointerId);
            timer.pressDown();
          },
          onPointerUp: (pointer) => {
            if (padMode || shouldIgnoreTimerTarget(pointer.target)
              || !pointer.currentTarget.hasPointerCapture(pointer.pointerId)) return;
            pointer.currentTarget.releasePointerCapture(pointer.pointerId);
            if (overlayOpen) timer.cancelPress();
            else if (!gate.gated && (canManuallyStart || timerPhase === 'running')) timer.pressUp();
          },
          phase: timer.machine.phase,

          surfaceRef: surfaceRef
        }, status: {
          room: room,
          currentPlayerId: credentials.playerId,
          language: language,
          idle: timerPhase === 'idle' || timerPhase === 'stopped',
          countdown: countdown !== null,
          cubeAutoReadySuspended: cubeConnected && (smartCubeSettings.bluetoothAutoReady === 'still' || smartCubeSettings.bluetoothAutoReady === 'double-flick'),
          onReady: () => {
            if (!overlayOpen) void roomController.execute(() => capability.client.postNetStatus(room.code, credentials, gate.ready ? 'idle' : 'ready'));
          },
          onPenalty: (penalty) => {
            if (!currentResult) return;
            const record = netAttemptRef.current.penalty({ code: room.code, playerId: credentials.playerId, round: room.round }, penalty);
            if (onRecordSolve) {
              const identity = { code: room.code, playerId: credentials.playerId, round: room.round };
              const context = { ...identity, id: netAttemptSolveId(identity), ts: Date.now(), sessionId: sessionId ?? '', event, scramble };
              persistRecording(record ?? {
                context, solve: {
                  id: context.id, ts: context.ts, event, scramble,
                  timeMs: currentResult.t, penalty: penalty === 'dnf' ? 'DNF' : penalty
                }
              });
              return;
            }
            void roomController.submitResult(room.round, () => capability.client.postNetResult(room.code, credentials, room.round, currentResult.t, penalty), { t: currentResult.t, p: penalty });
          },
          onNext: advanceRound
        }, error
      },
      renderStage: own => activePkLock ? <TimerNetPkArena room={room} pid={credentials.playerId}
        lock={activePkLock} liveCubePlayers={liveCubePlayers} ownStatus={ownPkStatus} onRename={openRename} language={language}
        liveCubeView={smartCubeSettings.liveCubeView} liveCubeFinish={smartCubeSettings.liveCubeFinish} liveCubeTurnSound={smartCubeSettings.liveCubeTurnSound} timerFont={typographySettings.timerFont}
        timerFontScale={typographySettings.timerFontScale} precision={precision} clockOffsetMs={offsetRef.current}>
        {own}
      </TimerNetPkArena> : own,
      admin: showAdmin && amAdmin && {
        room: room,
        currentPlayerId: credentials.playerId,
        language: language,
        busy: roomActionTarget !== null,
        onClose: () => setShowAdmin(false),
        onSyncStart: (value) => {
          setRoomActionTarget('sync');
          void roomController.execute(() => capability.client.postNetSyncStart(room.code, credentials, value), { onSettled: () => setRoomActionTarget(null) });
        },
        onTransfer: (id) => {
          setRoomActionTarget(id);
          void roomController.execute(() => capability.client.postNetAdmin(room.code, credentials, id), { onSuccess: () => setShowAdmin(false), onSettled: () => setRoomActionTarget(null) });
        },
        onKick: (id) => {
          setRoomActionTarget(id);
          void roomController.execute(() => capability.client.postNetKick(room.code, credentials, id), { onSettled: () => setRoomActionTarget(null) });
        }
      },
      history: showHistory && {
        room: room,
        currentPlayerId: credentials.playerId,
        language: language,
        precision: precision,
        writeClipboardText,
        canInspectAttempt: round => !!renderAttemptReplay && !!replayForRound(round),
        onInspectAttempt: setInspectRound,
        onClose: () => { setShowHistory(false); setInspectRound(null); }
      },
      settings: settingsOpen && timingSettings && {
        ...timingSettings,
        fixedHoldMs: padMode ? STACKMAT_PAD_HOLD_MS : timingSettings.fixedHoldMs,
        onClose: () => setShowTimerSettings(false),
      },
      rename: renameOpen && {
        identity: <TimerRoomIdentity language={language} value={selectedPerson} defaultQuery={name} disabled={busy}
          onQueryChange={setName} onChange={(person) => { setSelectedPerson(person); setName(''); }} />, busy, onClose: () => setRenameOpen(false), onSave: () => {
            setBusy(true);
            void roomController.execute(() => capability.client.renameNetPlayer(room.code, credentials, identity), { onSuccess: () => setRenameOpen(false), onSettled: () => setBusy(false) });
          }
      },
      qr: qrOpen && {
        code: room.code,
        onClose: () => setQrOpen(false),
        url: inviteUrl,
        writeClipboardText: writeClipboardText
      },
    }}
    overlays={historyReplay && renderAttemptReplay?.(historyReplay, () => setInspectRound(null))}
    recap={recordedSolve && timerPhase !== 'running' && renderRecordedSolve?.(recordedSolve)} />;
}
