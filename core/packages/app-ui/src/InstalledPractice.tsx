import { TimerPracticeControl } from '@cuberoot/timer-ui/TimerSoloPage';
import { TIMER_SCRAMBLE_SOURCE_COPY } from '@cuberoot/shared/timer/wca-source-config';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { algCaseHref } from '@cuberoot/shared/recon/alg-case-link';
import { encodeTimerPracticeSearch } from '@cuberoot/shared/practice/timer-practice-url';
import { createPortal } from 'react-dom';
import { applyCubieAlg, cubieStateFromFacelets, cubieToFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { createSmartCubeGuidanceController } from '@cuberoot/shared/smart-cube/scramble-guidance';
import { hintSmartCubeScramble, type SmartCubeScrambleHint } from '@cuberoot/shared/smart-cube/scramble-hint';
import { FaceletsCube } from '@cuberoot/timer-ui/FaceletsCube';
import LiveCubeState, { liveCubeFacelets, type LiveCubeStateProps } from '@cuberoot/timer-ui/LiveCubeState';
import { Spinner } from '@cuberoot/timer-ui/Spinner';
import { useCubePreferences } from '@cuberoot/timer-ui/practice/cube-preferences';
import { TrainerCubeSettings } from '@cuberoot/timer-ui/practice/TrainerCubeSettings';
import { autoStopStep, caseTargetFacelets, trainerPhysicalScramble, trainerStepComplete } from '@cuberoot/timer-ui/practice/smartcube';
import { purifyScramble } from '@cuberoot/timer-ui/practice/trainer-scramble';
import type { QuickCrossChange, TimerStoreSettings, PracticeDestination, TimerPracticeContent } from '@cuberoot/shared/timer';
import { CompactSelect, TimerQuickPractice, TimerPracticeContentPicker, TimerPracticeMethodPicker } from '@cuberoot/timer-ui';
import { VisualCube } from '@cuberoot/timer-ui/recon/visual-cube';
import { PracticeImage } from '@cuberoot/timer-ui/practice/PracticeImage';
import { configurePracticeUI, type PracticeUI } from '@cuberoot/timer-ui/practice/PracticeHost';
import { LocalPracticeQuery, useQueryState } from '@cuberoot/timer-ui/practice/LocalPracticeQuery';
import { StandardTrainer, type CaseDetailsProps, type UseTrainerCubeOpts, type PracticeCube } from '@cuberoot/timer-ui/practice/StandardTrainer';
import TrainerSetClient from '@cuberoot/timer-ui/practice/TrainerSetClient';
import RecognizeTrainer from '@cuberoot/timer-ui/practice/RecognizeTrainer';
import { TrainerToolbar } from '@cuberoot/timer-ui/practice/TrainerStage';
import { findCaseByKey } from '@cuberoot/shared/practice/trainer-case-key';
import { primaryCaseName } from '@cuberoot/shared/recon/alg-case-display';
import { virtualTrainingSessionId } from '@cuberoot/shared/timer/training-set-metadata';
import { useTrainerSplitScreen } from '@cuberoot/timer-ui/practice/useTrainerSplitScreen';
import { parseMixSets } from '@cuberoot/timer-ui/practice/alg-mix';
import { TimerState, useTrainerStore, trainerPool, mixSessionId } from '@cuberoot/timer-ui/practice/trainer-store';
import { configurePracticeText, tr } from '@cuberoot/timer-ui/practice/messages';
import LsllSelection from '@cuberoot/timer-ui/practice/LsllSelection';
import { assetUrl, bindPractice, installPracticeLoader } from './practice-data';
import { mobileApiUrl } from './data/api-url';
import { solveMobileSmartCubeFixup } from './smart-cube/fixup';
import { exportPracticeSheet } from './practice-sheet';
import './installed-practice.css';

const brandMark = new URL('../../../assets/brand/CubeRoot-mark.svg', import.meta.url).href;
installPracticeLoader();
export type PracticeExternalInputHandlers = {
  onStart(kind: 'bluetooth' | 'stackmat', elapsedMs: number): void;
  onStop(kind: 'bluetooth' | 'stackmat', ms: number): void;
  onCancel(kind: 'bluetooth' | 'stackmat'): void;
  onConnectionLost(): void;
};
type Props = {
  destination: PracticeDestination; language: 'zh' | 'en'; active: boolean; settings: TimerStoreSettings;
  owner: string; token?: string; facelets?: string | null; orientation: string;
  project(control: { open: boolean; onOpenChange(open: boolean): void }): React.ReactNode;
  device: React.ReactNode; blocked: boolean;
  sheetPage: string;
  exportBlob?: import('./platform').InstalledAppHost['exportBlob'];
  externalTimer?: {
    bluetooth: boolean;
    stackmat: boolean;
    handlersRef: MutableRefObject<PracticeExternalInputHandlers | null>;
  };
  turn: MutableRefObject<((move: string, facelets: string, at: number) => void) | null>;
  gyro: Pick<LiveCubeStateProps, 'quatRef' | 'sensorBasis' | 'mirror' | 'calibrateToken'>;
  updateSettings(patch: Partial<TimerStoreSettings>): void;
  entries: readonly TimerPracticeContent[]; entry?: TimerPracticeContent;
  nativeMenu?: React.ComponentProps<typeof TimerPracticeContentPicker>['nativeMenu'];
  back: MutableRefObject<(() => void) | null>; running: MutableRefObject<boolean>;
  onDifficulty(change: QuickCrossChange): void;
  startTimer(timer: NonNullable<TimerPracticeContent['timer']>, source: 'random' | 'manual'): void;
  exit(): void; tools(path: string): void; choose(entry: TimerPracticeContent, method: 'train' | 'memo' | 'recognize'): void;
};
type Screen = Props & {
  params: Record<string, string>; query: URLSearchParams;
  portals: ReturnType<PracticeUI['useTrainingHost']>;
};
const Context = createContext<Screen | null>(null);
const useScreen = () => useContext(Context)!;
function useRouter() {
  const { tools } = useScreen();
  return useMemo(() => ({ push: tools, replace: tools }), [tools]);
}
function useSettings() {
  const { settings, orientation } = useScreen();
  return { ...settings, preScrT: orientation };
}
configurePracticeUI({
  Link({ href, prefetch: _prefetch, replace: _replace, onClick, ...attrs }) {
    const { tools, exit } = useScreen();
    return <a {...attrs} href={href} onClick={event => {
      onClick?.(event);
      if (event.defaultPrevented || !href.startsWith('/')) return;
      event.preventDefault();
      if (href === '/') exit(); else tools(href);
    }} />;
  },
  PageBackLink({ fallback }) {
    const { tools } = useScreen();
    return <button onClick={() => tools(fallback)}>{tr({ zh: '返回', en: 'Back' })}</button>;
  },
  Sq1ToolNav: () => null,
  VisualCube(props) { return <VisualCube {...props} language={useScreen().language} apiUrl={mobileApiUrl} />; },
  CaseThumb({ item, orientation, fullState, puzzle, set, sticker, setup = '', alg, mask, size = 88, sq1Layer, alt }) {
    const image = useMemo(() => ({ sticker, setup, alg, size, view: 'plan' as const,
      renderer: sq1Layer === 'top' ? 'sq1-top-layer' as const : undefined }), [sticker, setup, alg, size, sq1Layer]);
    return <PracticeImage item={set === 'lsll' ? item : undefined} orientation={orientation} fullState={fullState}
      puzzle={puzzle} set={set} image={image} mask={mask} size={size} url={assetUrl} alt={alt} />;
  },
  Spinner,
  ClientLoadStatus: ({ label }) => <div className="practice-loading">
    <Spinner size={26} label={tr(label ?? { zh: '加载中', en: 'Loading' })} />
  </div>,
  useTrainingParams: <T,>() => useScreen().params as T,
  useTrainingRouter: useRouter,
  useTrainingHost: () => useScreen().portals,
  useTrainingSearchParams: () => useScreen().query,
  useTrainingQueryState: useQueryState,
  useActive: () => { const { active, blocked } = useScreen(); return active && !blocked; },
  useSettings,
});

function useInstalledTimerDeviceInput(handlers: PracticeExternalInputHandlers) {
  const { blocked, externalTimer } = useScreen();
  const latest = useRef(handlers);
  latest.current = handlers;
  const stable = useMemo<PracticeExternalInputHandlers>(() => ({
    onStart: (kind, elapsedMs) => latest.current.onStart(kind, elapsedMs),
    onStop: (kind, ms) => latest.current.onStop(kind, ms),
    onCancel: (kind) => latest.current.onCancel(kind),
    onConnectionLost: () => latest.current.onConnectionLost(),
  }), []);
  useLayoutEffect(() => {
    if (!externalTimer) return;
    externalTimer.handlersRef.current = stable;
    return () => {
      if (externalTimer.handlersRef.current === stable) externalTimer.handlersRef.current = null;
    };
  }, [externalTimer, stable]);
  const bluetooth = Boolean(externalTimer?.bluetooth);
  const stackmat = Boolean(externalTimer?.stackmat);
  return { open: blocked, active: bluetooth || stackmat, bluetooth, stackmat, dialogs: null };
}

// Consume every turn before React can coalesce multiple BLE notifications.
function useInstalledCube(opts: UseTrainerCubeOpts) {
  const { facelets, orientation, turn, active, blocked, settings } = useScreen();
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const timerState = useTrainerStore(s => s.timerState);
  const preferences = useCubePreferences();
  const virtual = preferences.practiceMode === 'virtual';
  const externalTimerActive = opts.externalTimerActive === true;
  const purifiedScramble = useMemo(() => opts.puzzle === '3x3' && opts.currentScramble
    ? purifyScramble('3x3', opts.currentScramble) : '', [opts.puzzle, opts.currentScramble]);
  const scramble = useMemo(() => opts.puzzle === '3x3' && opts.currentScramble
    ? trainerPhysicalScramble(opts.currentScramble, orientation) : null, [opts.puzzle, opts.currentScramble, orientation]);
  const target = useMemo(() => caseTargetFacelets(scramble), [scramble]);
  const stopStep = useMemo(() => autoStopStep(opts.puzzle, opts.sessionSet, opts.currentCase,
    caseTargetFacelets(opts.currentScramble)), [opts.puzzle, opts.sessionSet, opts.currentCase, opts.currentScramble]);
  const connected = !!facelets;
  const enabled = active && !blocked && opts.enabled && connected && preferences.practiceLoaded && !!target;
  const [preview, setPreview] = useState({ position: '', moves: [] as string[], armed: false });
  const attempt = useRef(preview);
  const [manualHint, setManualHint] = useState<SmartCubeScrambleHint | null>(null);
  const [guidance] = useState(() => createSmartCubeGuidanceController({
    onChange: state => setManualHint(state.hint),
    correctionLimit: () => settingsRef.current.smartCubeCorrectionLimit,
    solve: solveMobileSmartCubeFixup,
  }));
  const running = timerState === TimerState.RUNNING || (!externalTimerActive && preview.moves.length > 0);
  function sync(position: string, moves: string[], armed: boolean) {
    attempt.current = { position, moves, armed };
    setPreview(attempt.current);
  }
  useLayoutEffect(() => {
    sync(virtual ? target ?? '' : '', [], enabled && virtual);
  }, [enabled, virtual, target, opts.currentAttempt]);
  useEffect(() => {
    if (!enabled || virtual || !target || !purifiedScramble) {
      guidance.setConnected(false);
      setManualHint(null);
      return;
    }
    guidance.setConnected(true);
    guidance.setRunning(running);
    guidance.setContext({
      id: opts.currentKey ?? target,
      targetFacelets: target,
      scramble: purifiedScramble,
      orientation,
    });
    return () => guidance.setConnected(false);
  }, [guidance, enabled, virtual, target, purifiedScramble, orientation, opts.currentKey, opts.currentAttempt, running]);
  useEffect(() => {
    if (!enabled || virtual || !facelets || running) return;
    guidance.syncFacelets(facelets);
  }, [guidance, enabled, virtual, facelets, running, target, opts.currentAttempt]);
  useLayoutEffect(() => {
    if (!enabled || !target) return;
    if (!virtual && facelets === target && !attempt.current.armed) sync(target, [], true);
    turn.current = (move, physical, at) => {
      const { position, armed, moves } = attempt.current;
      if (externalTimerActive && !virtual) {
        if (useTrainerStore.getState().timerState !== TimerState.RUNNING) {
          guidance.observe(physical, move);
          sync(physical === target ? target : '', [], physical === target);
        } else {
          sync(physical, [...moves, move], true);
        }
        return;
      }
      if (!armed) {
        if (!virtual) {
          guidance.observe(physical, move);
          if (physical === target) sync(target, [], true);
        }
        return;
      }
      if (!virtual && !moves.length) guidance.setRunning(true);
      const base = virtual ? cubieStateFromFacelets(position) : null;
      const next = base ? cubieToFacelets(applyCubieAlg(base, move)) : physical;
      const store = useTrainerStore.getState();
      if (!moves.length && opts.timing && !externalTimerActive && (store.timerState === TimerState.NOT_RUNNING
        || store.timerState === TimerState.STOPPING)) store.startTimer(at);
      if (externalTimerActive) {
        sync(next, [...moves, move], true);
        return;
      }
      store.recordChainTurn(move, at, orientation);
      if (!trainerStepComplete(stopStep ?? 'solved', next, orientation, target)) {
        sync(next, [...moves, move], true);
        return;
      }
      sync('', [], false);
      if (!opts.timing) store.nextScramble();
      else if (useTrainerStore.getState().timerState === TimerState.RUNNING) {
        store.stopTimer(at, 'smart-cube');
        store.setTimerState(TimerState.NOT_RUNNING);
      }
    };
    return () => { turn.current = null; };
  }, [turn, enabled, virtual, target, facelets, stopStep, orientation, opts.timing, opts.currentAttempt, externalTimerActive, guidance]);
  const scrambleHint = useMemo(() => {
    if (!enabled || !connected || virtual || !purifiedScramble || !facelets || running) return null;
    if (!preview.armed) return manualHint;
    return hintSmartCubeScramble(purifiedScramble, facelets, undefined, orientation);
  }, [enabled, connected, virtual, purifiedScramble, facelets, running, preview.armed, manualHint, orientation]);
  return { ...preferences, orientation, stopStep, cube: { status: { connected } }, queue: null,
    armed: preview.armed, position: preview.position || facelets, moves: preview.armed ? [...(scramble?.split(/\s+/) ?? []), ...preview.moves] : [],
    reason: !connected ? 'disconnected' : !target ? 'unreadable-case' : running ? 'running' : preview.armed ? 'ready' : 'scrambling',
    scrambleHint, canAbandon: !externalTimerActive && connected && preview.armed, abandonAttempt() {
      if (externalTimerActive) return;
      sync('', [], false);
      const state = useTrainerStore.getState();
      state.setTimerState(TimerState.NOT_RUNNING);
      state.nextScramble();
    } } satisfies PracticeCube & typeof preferences & { stopStep: typeof stopStep; position?: string | null; moves: string[] };
}

type InstalledCube = ReturnType<typeof useInstalledCube>;
function CubeSettings({ state, supported, settingsPortal, externalTimerActive }: {
  state: InstalledCube; supported: boolean; settingsPortal?: HTMLElement | null; externalTimerActive: boolean;
}) {
  const { settings, updateSettings } = useScreen();
  return supported && settingsPortal ? createPortal(<TrainerCubeSettings state={state} settings={settings}
    updateSettings={updateSettings} externalTimerActive={externalTimerActive} />, settingsPortal) : null;
}

function CubePreview({ state, idle, trainingMask }: { state: InstalledCube; idle: React.ReactNode; trainingMask: LiveCubeStateProps['trainingMask'] }) {
  const { settings, gyro } = useScreen();
  if (!state.position || state.view === 'none') return idle;
  const view = state.view;
  return <div className="trainer-live-cube" data-no-timer>
    {view === 'qcube' || view === 'qlast' || view === 'q2look'
      ? <FaceletsCube fd={liveCubeFacelets(state.position, state.orientation, trainingMask).toLowerCase()}
          deviceColors={!!trainingMask} size={140} view={view} />
      : <div className="timer-live-cube"><LiveCubeState {...gyro} useGyro={settings.gyroEnabled}
          mode={!state.armed ? '2d' : view === 'timer' ? settings.liveCubeView : '3d'} finish={settings.liveCubeFinish} turnSound={settings.liveCubeTurnSound}
          trainingMask={trainingMask} displayOrientation={state.orientation} facelets={state.position} moves={state.moves} algAnchored={state.armed} /></div>}
  </div>;
}

function CaseDetails({ caseObj, puzzle, set, href, onClose }: CaseDetailsProps) {
  const { tools } = useScreen();
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    onClose();
    tools(href ?? algCaseHref(puzzle, caseObj.srcSet ?? set, caseObj));
  }, [caseObj, puzzle, set, href, onClose, tools]);
  return null;
}

export default function InstalledPractice(props: Props) {
  const { owner, token, language } = props;
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    configurePracticeText(value => value[language]);
    bindPractice(owner, token ?? '');
    setReady(true);
  }, [owner, token, language]);
  return ready ? <ScreenContent {...props} /> : null;
}

function PracticePdf({ options, title }: React.ComponentProps<NonNullable<React.ComponentProps<typeof StandardTrainer>['PdfButton']>>) {
  const { sheetPage, exportBlob, destination, query } = useScreen();
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);
  const run = async (theme: 'light' | 'dark') => {
    if (job.current) return;
    const controller = job.current = new AbortController();
    setProgress(0);
    setFailed(false);
    try {
      const params = new URLSearchParams({ training: destination.target!.path });
      for (const [key, value] of query) params.set('train.' + key, value);
      const page = new URL(sheetPage);
      const url = page.origin + (page.pathname === '/zh' ? '/zh' : '') + '/timer?' + encodeTimerPracticeSearch(params);
      await exportPracticeSheet(sheetPage, options, theme, url, exportBlob, controller.signal, setProgress);
    } catch (error) {
      if (!controller.signal.aborted && !(error instanceof DOMException && error.name === 'AbortError')) setFailed(true);
    } finally {
      setProgress(null);
      job.current = null;
    }
  };
  return <>
    {progress === null ? <CompactSelect<'light' | 'dark'> label="PDF" ariaLabel={title} title={title}
      items={[{ value: 'light', label: tr({ zh: '浅色纸', en: 'Light' }) },
        { value: 'dark', label: tr({ zh: '深色纸', en: 'Dark' }) }]} onChange={run} />
      : <button type="button" className="trainer-opts-btn is-ghost" onClick={() => job.current?.abort()}>
        {progress}% {tr({ zh: '取消', en: 'Cancel' })}
      </button>}
    {failed && <span role="alert">{tr({ zh: '无法生成 PDF，请联网后重试', en: 'Could not export PDF. Check your connection and try again.' })}</span>}
  </>;
}

function ScreenContent(props: Props) {
  const section = useRef<HTMLElement>(null);
  const { language, destination, entry, nativeMenu, active, back, running, tools } = props;
  // Solo overlays are retired when practice replaces the solo view. Own the
  // toolbar here so a late close from one picker cannot unlock a second one.
  type Menu = 'more' | 'quick' | 'project' | 'content' | 'method' | 'source';
  const [menu, setMenu] = useState<Menu | null>(null);
  const menuProps = (id: Menu) => ({
    open: menu === id,
    onOpenChange: (open: boolean) => setMenu(current => open ? id : current === id ? null : current),
  });
  const blocked = props.blocked || menu !== null;
  useLayoutEffect(() => {
    if (!menu) return;
    // Dismiss before document capture closes the picker and lets the same
    // pointerdown reach the trainer's document-level press handler.
    const dismiss = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !section.current?.contains(event.target)
        || event.target.closest('.timer-training-workspace__toolbar')) return;
      event.preventDefault();
      event.stopPropagation();
      setMenu(null);
    };
    window.addEventListener('pointerdown', dismiss, true);
    return () => window.removeEventListener('pointerdown', dismiss, true);
  }, [menu]);
  useEffect(() => { if (!active) setMenu(null); }, [active]);
  useLayoutEffect(() => {
    // A Tools button retaining keyboard focus would consume Space as another tab switch.
    if (active && !blocked) section.current?.focus({ preventScroll: true });
  }, [active, blocked]);
  const target = destination.target!;
  const lsll = target.kind === 'lsll' || target.kind === 'lsll-group';
  const picking = target.kind === 'alg-select' || lsll;
  const recognize = target.kind === 'recognize';
  const [query, setQuery] = useState(() => {
    const search = new URLSearchParams();
    for (const [key, value] of destination.params) if (key.startsWith('train.')) search.append(key.slice(6), value);
    if (!search.has('mode')) search.set('mode', 'recap');
    return search;
  });
  const mode = recognize ? 'recognize' : query.get('mode') === 'memo' ? 'memo' : 'train';
  const [settingsPortal, settings] = useState<HTMLDivElement | null>(null);
  const [contextPortal, context] = useState<HTMLDivElement | null>(null);
  const [solutionPortal, setSolutionPortal] = useState<HTMLSpanElement | null>(null);
  const portals = useMemo(() => ({ settingsPortal, contextPortal, solutionPortal, inputBlocked: blocked }), [settingsPortal, contextPortal, solutionPortal, blocked]);
  // A previous trainer can still own the store while the new set is loading.
  const sessionId = entry?.puzzle && entry.set ? (entry.set === 'mix'
    ? mixSessionId(parseMixSets(entry.puzzle, query.get('sets')))
    : virtualTrainingSessionId(entry.puzzle, entry.set, query.get('scope')?.trim().toLowerCase() || null, query.get('drill') === '1')) : null;
  const ownsSession = useTrainerStore(s => !!sessionId && s.puzzle === entry?.puzzle && s.set === sessionId);
  const runningSet = target.kind === 'alg-run' && ownsSession;
  const locked = useTrainerStore(s => runningSet && (s.timerState !== TimerState.NOT_RUNNING || s.roomBusy));
  const count = useTrainerStore(s => ownsSession ? s.randomPairKeys?.length ?? trainerPool(s.selected, s.scope).length : 0);
  const roomLocked = useTrainerStore(s => target.kind === 'alg-run' &&
    (!!(ownsSession && s.room) || (!!query.get('room') && !(ownsSession && s.roomError))));
  const doubleZbll = useTrainerStore(s => ownsSession && s.doubleZbll);
  const { eligible: split } = useTrainerSplitScreen({
    requested: query.get('split') === '1' && entry?.set !== 'lsll', sessionReady: runningSet,
    doubleZbll, room: roomLocked, caseCount: count,
  });
  const fixedMethod = roomLocked || doubleZbll || split;
  const linkedCase = useTrainerStore(s => {
    const id = query.get('cases');
    if (!runningSet || !id || s.scope?.length !== 1 || !s.selected.includes(s.scope[0])) return;
    const item = findCaseByKey(s.cases, s.scope[0]);
    if (!item || String(item.id) !== id) return;
    return s.set === 'zbll' ? primaryCaseName('3x3', 'zbll', item) : item.name;
  });
  const selectedLabel = linkedCase ? tr({ zh: `仅 ${linkedCase}`, en: `Only ${linkedCase}` }) : tr({ zh: '选定', en: 'Selected' });
  useEffect(() => {
    if ((menu === 'method' && fixedMethod) || (menu === 'source' && roomLocked)) setMenu(null);
  }, [menu, fixedMethod, roomLocked]);
  const route = (path: string, method: string) => {
    const url = new URL(path, 'https://cuberoot.me');
    for (const key of ['scope', 'sets', 'cases', 'draw']) if (query.has(key)) url.searchParams.set(key, query.get(key)!);
    const all = path === entry?.runPath && (query.get('pool') === 'all' || query.get('randomPair') === '1');
    if (all) {
      if (entry?.randomPairPath) url.searchParams.set('randomPair', '1');
      else url.searchParams.set('pool', 'all');
    }
    const draw = (mode === 'memo' ? query.get('draw') : query.get('mode')) === 'train' ? 'train' : 'recap';
    if (method === 'memo') url.searchParams.set('draw', draw);
    url.searchParams.set('mode', method === 'memo' ? 'memo' : all ? 'train' : draw);
    if (entry?.set === 'lsll' && path === entry.selectPath) {
      const params = new URLSearchParams({ training: path });
      for (const [key, value] of url.searchParams) params.set('train.' + key, value);
      tools('/timer?' + encodeTimerPracticeSearch(params));
    } else tools(url.href);
  };
  const select = entry?.selectPath;
  const randomLsll = entry?.set === 'lsll' && query.get('scope') === 'random';
  const rounds = query.get('drill') !== '1' && (query.get('scope')?.startsWith('zbls') ?? !picking);
  const randomPath = entry?.fullPoolPath ?? entry?.randomPairPath;
  const randomPair = query.get('randomPair') === '1' || query.get('pool') === 'all'
    || (entry?.set === 'zbls' && query.get('scope') === 'vhls');
  function goBack() {
    if (locked) return;
    if (!picking && !randomLsll && !randomPair && mode === 'train' && select) route(select, mode);
    else props.exit();
  }
  useLayoutEffect(() => {
    running.current = locked;
    back.current = goBack;
    return () => { running.current = false; back.current = null; };
  });
  const invite = new URLSearchParams({ training: target.path });
  for (const [k, v] of query) invite.set('train.' + k, v);
  return <Context.Provider value={{ ...props, blocked, query, portals, params: { lang: language, ...target.params, ...(lsll ? { puzzle: '3x3', set: 'lsll' } : {}) } }}>
    <LocalPracticeQuery searchParams={query} updateUrl={next => setQuery(new URLSearchParams(next))}>
      <section ref={section} tabIndex={-1} className="installed-practice timer-training-workspace" hidden={!active} data-timer-training>
        <TrainerToolbar home={<button className="shell-topbar-home" aria-label={tr({ zh: '返回', en: 'Back' })} disabled={locked} onClick={goBack}>
          <img src={brandMark} alt="" width={32} height={19} /></button>}
          run={target.kind === 'alg-run' ? {
            more: menuProps('more'),
            solutionRef: mode === 'train' ? setSolutionPortal : undefined,
            device: mode === 'train' && props.device, deviceLocked: locked,
            contextRef: context, settingsRef: settings,
          } : undefined}>
          <TimerPracticeControl inert={locked}>{props.project(menuProps('project'))}</TimerPracticeControl>
          <TimerPracticeContentPicker {...menuProps('content')} entries={props.entries} selectedId={entry?.id} label={(entry?.title ?? target.title)[language]}
            language={language} nativeMenu={nativeMenu} disabled={locked} onSelect={id => {
              const next = props.entries.find(e => e.id === id);
              if (next && next !== entry) props.choose(next, mode);
            }} />
          {!fixedMethod && (entry?.runPath || recognize) && <TimerPracticeMethodPicker {...menuProps('method')} language={language} nativeMenu={nativeMenu} disabled={locked}
            value={mode} recall={!!entry?.runPath} recognize={recognize || !!entry?.recognizePath} onChange={next => {
              if (next === mode) return;
              // Standalone recognition (e.g. Square-1 shapes) has no formula run.
              if (!entry?.runPath) {
                const timer = entry?.timer ?? props.entries.find(item => item.id === 'solve')?.timer;
                if (timer) props.startTimer(timer, 'random');
                return;
              }
              if (randomLsll && next === 'memo') return tools('/timer?content=lsll&source=cases&view=select&method=recall');
              if (lsll) {
                const q = new URLSearchParams(query);
                if (mode === 'train') q.set('draw', q.get('mode') || 'recap');
                q.set('mode', next === 'memo' ? 'memo' : q.get('draw') || 'recap');
                setQuery(q);
              } else if (next === 'recognize' && entry.recognizePath) tools(entry.recognizePath);
              else route((picking || (recognize && !count)) && select ? select : entry.runPath, next);
            }} />}
          <TimerPracticeControl>
            {entry?.set === 'lsll' ? <CompactSelect {...menuProps('source')} align="center" variant="plain" showArrow={false} dataNoTimer disabled={locked || roomLocked}
              ariaLabel={tr(TIMER_SCRAMBLE_SOURCE_COPY.title)} label={randomLsll ? tr({zh:'随机',en:'Random'}) : rounds ? tr({zh:'分轮',en:'Rounds'}) : tr({zh:'选定',en:'Selected'})}
              value={randomLsll ? 'random' : rounds ? 'rounds' : 'cases'}
              items={[{value:'random',label:tr({zh:'随机训练',en:'Random practice'})},
                {value:'cases',label:tr({zh:'选定情况',en:'Selected cases'})},{value:'rounds',label:tr({zh:'分轮训练',en:'Rounds'})}]}
              onChange={source => {
                if (source === 'random') return tools('/timer?content=lsll&source=random');
                const q = new URLSearchParams({training:'/alg/lsll', 'train.mode':mode === 'memo' ? 'memo' : 'recap'});
                if (source === 'rounds') q.set('train.scope',rounds && query.get('scope') || 'zbls');
                else if (!rounds && !randomLsll && query.has('scope')) q.set('train.scope',query.get('scope')!);
                tools('/timer?' + encodeTimerPracticeSearch(q));
              }} /> : mode === 'train' && (entry?.timer || randomPath) && select ? <CompactSelect {...menuProps('source')}
              align="center" variant="plain" showArrow={false} dataNoTimer disabled={locked || roomLocked}
              ariaLabel={tr(TIMER_SCRAMBLE_SOURCE_COPY.title)}
              label={randomPair ? tr({ zh: '随机', en: 'Random' }) : selectedLabel}
              value={randomPair ? 'random' : 'cases'}
              items={[{ value: 'random', label: tr(TIMER_SCRAMBLE_SOURCE_COPY.randomOption) },
                { value: 'cases', label: tr({ zh: '选定情况', en: 'Selected cases' }) },
                ...(entry?.timer ? [{ value: 'manual', label: tr(TIMER_SCRAMBLE_SOURCE_COPY.manualOption) }] : [])]}
              onChange={source => {
                if (source === 'cases') return tools(select);
                if (entry?.timer) return props.startTimer(entry.timer, source === 'manual' ? 'manual' : 'random');
                if (randomPath) tools(randomPath);
              }} />
            : !recognize && !picking && select && <button className="practice-select timer-practice-settings__action" disabled={locked || roomLocked} onClick={() => route(select, mode)}
              aria-label={(linkedCase ? selectedLabel : tr({ zh: '选定情况', en: 'Selected cases' })) + ' (' + count + ')'}>{linkedCase ? selectedLabel : tr({ zh: '选定', en: 'Cases' })}</button>}
          </TimerPracticeControl>
        </TrainerToolbar>
        <div className="timer-training-workspace__content" inert={menu !== null}>
          {recognize ? <RecognizeTrainer algSetId={target.params.algSetId} />
            : lsll ? <LsllSelection installed group={target.params.group} /> : picking ? <TrainerSetClient />
            : <StandardTrainer active={active} PdfButton={PracticePdf} getSettings={() => props.settings} updateSettings={props.updateSettings}
              inviteHref={'https://cuberoot.me/timer?' + encodeTimerPracticeSearch(invite)}
              useTrainerCube={useInstalledCube} useTimerDeviceInput={useInstalledTimerDeviceInput}
              SmartCubeRow={CubeSettings} TrainerLiveCube={CubePreview} AlgCaseMetaModal={CaseDetails} />}
        </div>
        <div className="timer-training-quick" data-no-timer>
          <TimerQuickPractice {...menuProps('quick')} language={language} settings={props.settings}
            onDifficulty={props.onDifficulty} disabled={locked || roomLocked} onSelect={tools} />
        </div>
      </section>
    </LocalPracticeQuery>
  </Context.Provider>;
}
