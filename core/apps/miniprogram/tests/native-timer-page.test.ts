import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { timerWcaDifficultyMethods, timerWcaDifficultyStagesOf } from '@cuberoot/shared/timer/wca-difficulty';
import { nativeTimerPreview } from '../src/lib/native-timer-preview';
import { NativeTimer } from '../src/lib/native-timer';
import { createNativeTimerPageOptions } from '../src/lib/native-timer-page';
import { loadNativeCompetitionScrambles, nativeCompetitionCatalog } from '../src/lib/native-timer-wca';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { renderCubeSVG } from '@cuberoot/visualcube/render';
import { timer333StepNotation } from '@cuberoot/puzzle-solvers/timer-333-step';

const clipboard = vi.hoisted(() => ({
  write: vi.fn<(options: { data: string; success?: () => void; fail?: () => void }) => void>(),
  toast: vi.fn(),
  switchTab: vi.fn(),
  showModal: vi.fn(),
  requestJson: vi.fn(),
  storage: null as null | Map<string, unknown>,
  fs: null as null | Record<string, unknown>,
  session: null as null | { token: string; user: { uid: number; wcaId?: string } },
  mountCube: vi.fn(),
  scanCube: vi.fn(),
}));

vi.mock('../src/lib/native-timer-wca', () => ({
  createNativeWcaPool: vi.fn(() => ({
    dispose: vi.fn(),
    cancelSource: vi.fn(),
    sourceKey: () => 'wca',
    isWcaCompUnindexed: () => false,
    startNext: () => ({ cancel: vi.fn(), result: new Promise(() => {}) }),
  })),
  loadNativeCompetitionCountry: vi.fn(async () => ''),
  loadNativeCompetitionScrambles: vi.fn(),
  nativeCompetitionCatalog: { load: vi.fn() },
  nativeWcaDifficulty: {
    loadCatalog: vi.fn(async () => ({ distribution: null, eventLengths: null, layout: null })),
    probeCompetitionCoverage: vi.fn(async () => null),
  },
}));
vi.mock('../src/lib/platform', async importOriginal => ({
  ...await importOriginal<typeof import('../src/lib/platform')>(), miniProgramApi: () => ({
    env: { USER_DATA_PATH: '/user-data' },
    getSystemInfoSync: () => ({ platform: 'ios' }),
    getStorageSync: (key: string) => clipboard.storage?.get(key),
    setStorageSync: (key: string, value: unknown) => { clipboard.storage?.set(key, value); },
    removeStorageSync: (key: string) => { clipboard.storage?.delete(key); },
    ...(clipboard.storage ? { getStorageInfoSync: () => ({ keys: [...clipboard.storage!.keys()] }) } : {}),
    ...(clipboard.fs ? { getFileSystemManager: () => clipboard.fs } : {}),
    openBluetoothAdapter: vi.fn(), setClipboardData: clipboard.write, showToast: clipboard.toast,
    showModal: clipboard.showModal, switchTab: clipboard.switchTab, setNavigationBarTitle: vi.fn(),
  }),
}));
vi.mock('../src/lib/auth', () => ({
  ApiError: class ApiError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } },
  getStoredSessionSnapshot: () => ({ session: clipboard.session }),
  requestJson: (...args: unknown[]) => clipboard.requestJson(...args),
}));
vi.mock('../src/lib/native-timer-cube-view', () => ({
  mountNativeTimerCubeView: (...args: unknown[]) => clipboard.mountCube(...args),
}));
vi.mock('../src/lib/appearance', () => ({ applyNativeAppearance: vi.fn() }));
vi.mock('../src/lib/external-timer/session', () => ({ disconnectExternalTimer: vi.fn(), startExternalTimer: vi.fn() }));
vi.mock('../src/lib/smart-cube/session', () => ({ getSmartCubeSession: () => ({
  stopLocal: vi.fn(), startLocal: vi.fn(), scan: clipboard.scanCube,
  subscribe(listener: (snapshot: { phase: string; battery: null }) => void) {
    listener({ phase: 'disconnected', battery: null });
    return () => {};
  },
}) }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function fixture(useWca = false, now?: () => number, solutionHints = true) {
  const pool = useWca ? {
    sourceKey: () => 'test-wca', isWcaCompUnindexed: () => false, cancelSource: vi.fn(),
    startNext: () => ({ cancel: vi.fn(), result: new Promise(() => {}) }),
  } as unknown as ConstructorParameters<typeof NativeTimer>[2] : undefined;
  const timer = new NativeTimer({ getStorageSync: () => undefined, setStorageSync: vi.fn(), removeStorageSync: vi.fn() }, now, pool);
  timer.settings.wcaComp = 'Test2026';
  const options = createNativeTimerPageOptions({ solutionHints }) as {
    data: Record<string, unknown>;
    scrambleTap(): void;
    toggleInlineKeys(): void;
    pressInlineKey(event: WechatMiniprogram.TouchEvent): void;
    onShow(): void;
    markAttemptSplit(event: WechatMiniprogram.TouchEvent): void;
    openSheet(event: WechatMiniprogram.TouchEvent): void;
    openDeviceCenter(): void;
    selectDevice(e: WechatMiniprogram.TouchEvent): void;
    openScrambleOrientation(): void;
    selectScrambleOrientation(event: WechatMiniprogram.TouchEvent): void;
    clearWca(event: WechatMiniprogram.TouchEvent): void;
    closeSheet(): void;
    chooseSource(event: WechatMiniprogram.TouchEvent): void;
    selectProject(event: WechatMiniprogram.TouchEvent): void;
    inputManualScrambles(event: WechatMiniprogram.Input): void;
    finishManualScrambles(): void;
    changeManualEntry(event: WechatMiniprogram.Input): void;
    selectSettingsCategory(event: WechatMiniprogram.PickerChange): void;
    openSettingsAction(event: WechatMiniprogram.TouchEvent): void;
    changeStatistics(event: WechatMiniprogram.TouchEvent): void;
    chooseStatisticsMode(event: WechatMiniprogram.PickerChange): void;
    switchResultsTab(event: WechatMiniprogram.TouchEvent): void;
    searchHistory(event: WechatMiniprogram.Input): void;
    onResize(event: WechatMiniprogram.Page.IResizeOption | { windowWidth: number; windowHeight?: number }): void;
    inputBulkCount(event: WechatMiniprogram.Input): void;
    generateBulkScrambles(): void;
    toggleBulkProjectMenu(): void;
    toggleLayout(): void;
    startLayoutDrag(event: WechatMiniprogram.TouchEvent): void;
    moveLayoutDrag(event: WechatMiniprogram.TouchEvent): void;
    endLayoutDrag(event: WechatMiniprogram.TouchEvent): void;
    cancelLayoutDrag(): void;
    hideLayoutRegion(event: WechatMiniprogram.TouchEvent): void;
    resetLayout(): void;
    difficultyTrackDown(event: WechatMiniprogram.TouchEvent): void;
    updateDifficultyTrack(event: WechatMiniprogram.TouchEvent): void;
    toggleDifficultyMenu(event: WechatMiniprogram.TouchEvent): void;
    chooseDifficultyColor(event: WechatMiniprogram.TouchEvent): void;
    chooseDifficultyMethod(event: WechatMiniprogram.TouchEvent): void;
    chooseDifficultyStage(event: WechatMiniprogram.TouchEvent): void;
    saveDifficulty(): void;
    timerDown(): void;
    timerUp(): void;
    stageTouch(event: WechatMiniprogram.TouchEvent): void;
    pageTimerTouch(event: WechatMiniprogram.TouchEvent): void;
    editResult(event: WechatMiniprogram.TouchEvent): void;
    changeDetailPenalty(event: WechatMiniprogram.PickerChange): void;
    resultAction(event: WechatMiniprogram.TouchEvent): void;
    draftInput(event: WechatMiniprogram.Input): void;
    saveDraft(): Promise<void>;
    changeEntryPenalty(event: WechatMiniprogram.PickerChange): void;
    seekSolverStep(event: WechatMiniprogram.TouchEvent): void;
    copySolverScramble(): void;
    copySolverSteps(): void;
    changeSetting(event: WechatMiniprogram.PickerChange | WechatMiniprogram.SwitchChange | WechatMiniprogram.SliderChange): void;
  };
  const page = {
    ...options, data: { ...options.data }, active: true, nativeTimer: timer,
    setData(data: Record<string, unknown>) { Object.assign(this.data, data); },
  };
  return { page, timer };
}
const event = (dataset: Record<string, string>) => ({ currentTarget: { dataset } }) as WechatMiniprogram.TouchEvent;
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };

function selectSettingsCategory(page: ReturnType<typeof fixture>['page'], id: string) {
  const categories = page.data.settingsCategories as { id: string }[];
  const value = String(categories.findIndex(category => category.id === id));
  page.selectSettingsCategory({ detail: { value } } as WechatMiniprogram.PickerChange);
}

it('copies shared step notation and reports a denied clipboard write without moving playback', () => {
  vi.useFakeTimers();
  try {
    const { page } = fixture();
    const scramble = 'R F';
    const notation = timer333StepNotation({ totalMoves: 2, stages: [
      { head: 'Cross', moves: ["F'"] }, { head: 'F2L-1', moves: ["R'"] },
    ] }, 'cfop', 'en');
    Object.assign(page, { sheet: 'solver', solverScramble: scramble, solverStepNotation: notation,
      solverPlayback: { setup: scramble, moves: notation.moves }, solverPausedByUser: true });
    page.data.solverView = 1;
    clipboard.write.mockImplementation(({ success }) => success?.());

    page.copySolverScramble();
    expect(clipboard.write.mock.lastCall?.[0].data).toBe('R F');
    page.seekSolverStep(event({ index: '1' }));
    expect(clipboard.write.mock.lastCall?.[0].data).toBe("R' // F1");
    expect(page.data.playback).toMatchObject({ frame: 1 });
    expect(page.data.playing).toBe(false);
    page.copySolverSteps();
    expect(clipboard.write.mock.lastCall?.[0].data).toBe("R F\n\nF' // Cross\nR' // F1");
    expect(page.data.solverNotationCopied).toBe(true);
    vi.advanceTimersByTime(1500);
    clipboard.write.mockImplementation(({ fail }) => fail?.());
    page.copySolverSteps();
    expect(clipboard.toast).toHaveBeenCalledWith({ title: expect.any(String), icon: 'none' });
    expect(page.data.solverNotationCopied).toBe(false);
    expect(page.data.playback).toMatchObject({ frame: 1 });
  } finally {
    clipboard.write.mockReset();
    vi.useRealTimers();
  }
});

describe('native timer source sheet lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(nativeCompetitionCatalog.load).mockResolvedValue([]);
  });

  it('keeps removed Douyin tools closed without interrupting the active timer sheet', () => {
    const { page } = fixture(false, undefined, false);
    page.openSheet(event({ sheet: 'source' }));
    for (const sheet of ['video', 'solver', 'puzzle-hints']) {
      page.openSheet(event({ sheet }));
      expect(page.data.sheet).toBe('source');
    }
  });

  it('opens the inline manual queue and accepts its first line without a second submit', () => {
    const { page, timer } = fixture();
    page.openSheet(event({ sheet: 'source' }));
    page.closeSheet();
    expect(timer.currentSource).toBe('random');
    page.openSheet(event({ sheet: 'source' }));
    page.chooseSource(event({ source: 'manual' }));
    expect(page.data).toMatchObject({ sheet: '', manualEditing: true });
    expect(timer.currentSource).toBe('manual');
    expect(timer.scramble).toBe('');
    page.inputManualScrambles({ detail: { value: 'R U\nR2 F2' } } as WechatMiniprogram.Input);
    expect(timer.scramble).toBe('R U');
    page.finishManualScrambles();
    expect(page.data.manualEditing).toBe(false);
    timer.nextScramble();
    expect(timer.scramble).toBe('R2 F2');
  });

  it('keeps the manual keypad open across solves and ignores scramble taps', () => {
    const { page, timer } = fixture();
    timer.settings.manualInput = true;
    timer.settings.timingEnabled = false;
    timer.setManualScrambles('R U\nR2 F2');
    page.scrambleTap();
    expect(timer.scramble).toBe('R U');
    page.toggleInlineKeys();
    for (const key of '125⌫34') page.pressInlineKey(event({ key }));
    expect(page.data.inlineTime).toBe('12.34');
    page.pressInlineKey(event({ key: '✓' }));
    expect(timer.records[0]).toMatchObject({ timeMs: 12340, scramble: 'R U' });
    expect(page.data.inlineKeysOpen).toBe(true);
    expect(page.data.inlineTime).toBe('');
    for (const key of '987✓') page.pressInlineKey(event({ key }));
    expect(timer.records).toHaveLength(2);
    expect(timer.records).toContainEqual(expect.objectContaining({ timeMs: 9870, scramble: 'R2 F2' }));
    page.toggleInlineKeys();
    expect(page.data.inlineKeysOpen).toBe(false);
  });

  it('edits and commits quick penalties with the displayed numeric time', () => {
    const { page, timer } = fixture();
    timer.settings.manualInput = true;
    timer.settings.timingEnabled = false;
    timer.setManualScrambles('R U\nF U\nB U');
    page.toggleInlineKeys();
    const press = (key: string) => page.pressInlineKey(event({ key }));
    for (const key of ['1', '2', '+2', '3', '4']) press(key);
    expect(page.data.inlineTime).toBe('12.34+2');
    press('⌫');
    expect(page.data.inlineTime).toBe('12.34');
    press('+2'); press('✓');
    expect(timer.records[0]).toMatchObject({ penalty: '+2', timeMs: 12340 });
    for (const key of ['DNF', 'DNS']) {
      press(key); press('✓');
      expect(timer.records.at(-1)).toMatchObject({ penalty: key, timeMs: 0 });
    }
    timer.dispose();
  });

  it.each(['DNF', 'DNS', 'ok'])('rejects unsolved FMC submissions then accepts %s', async penalty => {
    vi.useFakeTimers();
    const { page, timer } = fixture();
    try {
      page.openSheet(event({ sheet: 'project' }));
      page.selectProject(event({ id: '333fm' }));
      vi.advanceTimersByTime(20);
      timer.setManualScrambles('R U');
      page.openSheet(event({ sheet: 'manual' }));
      expect(page.data.entryPenalties).toEqual(['OK', 'DNF', 'DNS']);
      const edit = (field: string, value: string) => page.changeManualEntry({ currentTarget: { dataset: { field } }, detail: { value } } as unknown as WechatMiniprogram.Input);
      edit('scramble', 'R U'); edit('fmcSolution', "R' U'");
      await page.saveDraft();
      expect(timer.records).toHaveLength(0);
      expect(page.data.formError).toBeTruthy();
      if (penalty === 'ok') edit('fmcSolution', "U' R'");
      else page.changeEntryPenalty({ detail: { value: penalty === 'DNF' ? '1' : '2' } } as unknown as WechatMiniprogram.PickerChange);
      await Promise.all([page.saveDraft(), page.saveDraft()]);
      expect(timer.records).toHaveLength(1);
      expect(timer.records[0].penalty).toBe(penalty);
    } finally { timer.dispose(); vi.clearAllTimers(); vi.useRealTimers(); }
  });

  it('uses the canonical special project score formats during native entry', () => {
    vi.useFakeTimers();
    try {
      const { page, timer } = fixture();
      for (const [eventId, fields, expected] of [
        ['333fm', { fmcMoveCount: '26' }, { event: '333fm', timeMs: 26000 }],
        ['333mbld', { mbldAttempted: '5', mbldSolved: '4', time: '58:02' }, { event: '333mbld', timeMs: 3482000, mbld: { solved: 4, attempted: 5 } }],
      ] as const) {
        page.openSheet(event({ sheet: 'project' }));
        page.selectProject(event({ id: eventId }));
        vi.advanceTimersByTime(20);
        expect(timer.settings.timingEnabled).toBe(true);
        expect(page.data).toMatchObject({ timingEnabled: false, manualInput: true, display: '' });
        page.openSheet(event({ sheet: 'manual' }));
        for (const [field, value] of Object.entries(fields)) {
          page.changeManualEntry({ currentTarget: { dataset: { field } }, detail: { value } } as unknown as WechatMiniprogram.Input);
        }
        page.saveDraft();
        expect(page.data.formError, eventId).toBe('');
        expect(page.data.sheet).toBe('');
        expect(timer.solves[0]).toMatchObject(expected);
        expect(timer.display()).toBe('');
      }
      page.openSheet(event({ sheet: 'project' }));
      page.selectProject(event({ id: '333' }));
      vi.advanceTimersByTime(20);
      expect(page.data).toMatchObject({ timingEnabled: true, manualInput: false, display: '0.000' });
    } finally { vi.useRealTimers(); }
  });

  it.each(['settings', 'manual', 'difficulty', 'history', 'project'])('blocks hardware while %s is open', sheet => {
    const { page, timer } = fixture();
    timer.setManualScrambles('R U');
    timer.receiveExternal({ type: 'status', phase: 'connected', brand: 'gan-timer' });
    page.openSheet(event({ sheet }));
    timer.receiveExternal({ type: 'timer', event: { state: 'RUNNING' } });
    expect(timer.state.phase).toBe('idle');
    timer.receiveExternal({ type: 'timer', event: { state: 'STOPPED', solveTime: 8000 } });
    expect(timer.records).toEqual([]);
    page.closeSheet();
    timer.receiveExternal({ type: 'timer', event: { state: 'RUNNING' } });
    expect(timer.state.phase).toBe('running');
    timer.dispose();
  });

  it('does not open or change the training grip in ordinary projects', () => {
    const { page, timer } = fixture();
    timer.updateSettings({ preScrT: 'z2' });
    page.openSheet(event({ sheet: 'settings' }));
    selectSettingsCategory(page, 'scramble');
    page.openScrambleOrientation();
    const menu = page.data.orientationMenu as { options: { value: string }[] };
    const index = menu.options.findIndex(option => option.value === 'x');
    expect(index).toBeGreaterThanOrEqual(0);
    page.selectScrambleOrientation(event({ index: String(index) }));
    expect(page.data.orientationMenu).toBeNull();
    selectSettingsCategory(page, 'smart-cube');
    page.openScrambleOrientation();
    expect(page.data.orientationMenu).toBeNull();
    page.selectScrambleOrientation(event({ index: '0' }));
    expect(timer.settings).toMatchObject({ preScr: 'x', preScrT: 'z2' });
  });

  it('groups settings and hides only surrounding controls during a run', () => {
    const { page, timer } = fixture();
    timer.setManualScrambles('R U');
    page.openSheet(event({ sheet: 'settings' }));
    selectSettingsCategory(page, 'appearance');
    expect(page.data.settingsCategory).toBe('appearance');
    page.changeSetting({ currentTarget: { dataset: { setting: 'hideAllUiWhileRunning', kind: 'switch' } }, detail: { value: true } } as unknown as WechatMiniprogram.SwitchChange);
    expect(timer.settings.hideAllUiWhileRunning).toBe(true);
    expect(page.data.hideChrome).toBe(false);
    page.closeSheet();
    timer.down(); timer.dispatch({ type: 'hold-ready' }); page.timerUp();
    expect(page.data.phase).toBe('running');
    expect(page.data.hideChrome).toBe(true);
    timer.down(); page.timerUp();
    expect(page.data.phase).toBe('stopped');
    expect(page.data.hideChrome).toBe(false);
  });

  it('updates only the clock and changed training indicators during a solo solve', () => {
    vi.useFakeTimers();
    const { page, timer } = fixture(false, Date.now);
    try {
      timer.setManualScrambles('R U');
      timer.settings.multiStage = true;
      timer.settings.targetMsByEvent = { '333': 1000 };
      const write = vi.spyOn(page, 'setData');
      const summary = vi.spyOn(timer, 'summary');
      page.onShow();
      expect(summary).toHaveBeenCalledTimes(1);
      expect(page.data.settingsCategories).toBeUndefined();

      page.openSheet(event({ sheet: 'settings' }));
      expect(page.data.settingsCategories).toBeDefined();
      expect(summary).toHaveBeenCalledTimes(1);
      page.closeSheet();

      timer.dispatch({ type: 'start-now', nowMs: Date.now() });
      timer.onChange?.();
      const summaryCalls = summary.mock.calls.length;
      write.mockClear();
      vi.advanceTimersByTime(50);
      expect(write).toHaveBeenCalledTimes(1);
      expect(Object.keys(write.mock.calls[0][0]).sort()).toEqual(['display', 'trainingTarget']);
      expect(page.data.display).toBe('0.050');
      expect(page.data.trainingTarget).toMatchObject({ overshot: false });

      write.mockClear();
      page.markAttemptSplit(event({ mark: 'cross' }));
      expect(write.mock.calls[0][0]).toEqual({ attemptSplitChips: expect.any(Array) });
      expect(page.data.attemptSplitChips).toEqual(expect.arrayContaining([
        expect.objectContaining({ key: 'cross', action: false, time: '0.050' }),
      ]));
      vi.advanceTimersByTime(1000);
      expect(page.data.trainingTarget).toMatchObject({ overshot: true });
      expect(summary).toHaveBeenCalledTimes(summaryCalls);
    } finally {
      timer.dispose();
      vi.clearAllTimers();
      vi.useRealTimers();
    }
  });

  it('arms a zero-delay solo tap before the finger lifts', () => {
    const { page, timer } = fixture();
    try {
      timer.settings.holdMs = 0;
      timer.setManualScrambles('R U');
      page.data.generating = false;
      page.timerDown();
      expect(timer.state.phase).toBe('ready');
      page.timerUp();
      expect(timer.state.phase).toBe('running');
    } finally { timer.dispose(); }
  });

  it('uses empty stage space to time while ignoring controls and cancelling a swipe', () => {
    vi.useFakeTimers();
    try {
      const { page, timer } = fixture();
      timer.setManualScrambles('R U\nF R');
      page.data.generating = false;
      const touch = (type: string, y = 20, timerSurface?: string, insideStage = true) => {
        const point = { identifier: 1, clientX: 20, clientY: y, pageX: 20, pageY: y };
        const target = { id: '', offsetTop: 0, offsetLeft: 0, dataset: { timerSurface } };
        const event = { type, detail: {}, timeStamp: 0, target, currentTarget: target,
          touches: type === 'touchend' ? [] : [point], changedTouches: [point] };
        if (insideStage) page.stageTouch(event);
        if (type === 'touchstart') page.pageTimerTouch(event);
      };
      touch('touchstart');
      touch('touchstart', 20, 'page', false);
      timer.settings.scrambleClickAction = 'copy';
      touch('touchstart', 20, 'scramble');
      expect(timer.state.phase).toBe('idle');
      touch('touchstart', 20, 'stage');
      expect(timer.state.phase).toBe('holding');
      touch('touchmove', 70);
      vi.advanceTimersByTime(timer.settings.holdMs);
      touch('touchend', 70);
      expect(timer.state.phase).toBe('idle');
      touch('touchstart', 20, 'stage');
      vi.advanceTimersByTime(timer.settings.holdMs);
      touch('touchend');
      expect(timer.state.phase).toBe('running');
      vi.advanceTimersByTime(1234);
      touch('touchstart');
      touch('touchstart', 20, undefined, false);
      expect(timer.state.phase).toBe('running');
      touch('touchstart', 20, 'page', false);
      touch('touchend', 20, 'page', false);
      expect(timer.state.phase).toBe('stopped');
      expect(timer.solves).toHaveLength(1);

      timer.settings.scrambleClickAction = 'start';
      touch('touchstart', 20, 'scramble');
      vi.advanceTimersByTime(timer.settings.holdMs);
      touch('touchend', 20, 'scramble');
      expect(timer.state.phase).toBe('running');
      vi.advanceTimersByTime(1234);
      touch('touchstart', 20, 'stage');
      touch('touchend', 20, 'stage');
      expect(timer.state.phase).toBe('stopped');
      expect(timer.solves).toHaveLength(2);
    } finally { vi.useRealTimers(); }
  });

  function connectedProject(id: string) {
    const { page, timer } = fixture(false, () => Date.now(), false);
    timer.settings.showCubePreview = true;
    timer.setManualScrambles('R U\nR U');
    timer.receiveCube({ type: 'status', phase: 'connected', brand: 'gan-v4' });
    timer.receiveCube({ type: 'state', facelets: smartCubeTargetFacelets('R')! });
    page.openSheet(event({ sheet: 'project' }));
    expect(page.data.livePreview).toBeTruthy();
    page.selectProject(event({ id }));
    vi.advanceTimersByTime(20);
    expect(timer.event).toBe(id);
    const press = () => {
      const point = { identifier: 1, clientX: 20, clientY: 20, pageX: 20, pageY: 20 };
      const target = { id: '', offsetTop: 0, offsetLeft: 0, dataset: { timerSurface: 'stage' } };
      const touch = { detail: {}, timeStamp: 0, target, currentTarget: target, changedTouches: [point] };
      page.stageTouch({ ...touch, type: 'touchstart', touches: [point] });
      vi.advanceTimersByTime(timer.settings.holdMs);
      page.stageTouch({ ...touch, type: 'touchend', touches: [] });
    };
    return { page, timer, press };
  }

  it.each(['333bld', '333ni'])('starts %s by touch, records turns and stops on solved', id => {
    vi.useFakeTimers();
    try {
      const { page, timer, press } = connectedProject(id);
      timer.settings.bluetoothAutoReady = 'still';
      timer.receiveCube({ type: 'move', move: 'U', deviceTs: 1000 });
      vi.advanceTimersByTime(5000);
      expect(timer.state.phase).toBe('idle');
      expect(page.data.livePreview).toBeTruthy();
      press();
      expect(timer.state.phase).toBe('running');
      vi.advanceTimersByTime(800);
      timer.receiveCube({ type: 'move', move: "U'", deviceTs: 9000 });
      vi.advanceTimersByTime(200);
      timer.receiveCube({ type: 'move', move: "R'", deviceTs: 9200 });
      expect(timer.state.phase).toBe('stopped');
      expect(timer.solves[0].moves?.map(move => move.m)).toEqual(["U'", "R'"]);
      expect(timer.solves[0].timeMs).toBe(1000);
      timer.dispose();
    } finally { vi.useRealTimers(); }
  });

  it.each(['222', '444', 'pyra'] as const)('restores %s touch and scramble preview while paired', id => {
    vi.useFakeTimers();
    try {
      const { page, timer, press } = connectedProject(id);
      expect(timer.cubeConnected).toBe(true);
      expect(page.data.livePreview).toBe('');
      expect(page.data.preview).toBeTruthy();
      expect(page.data.preview).toBe(nativeTimerPreview(id, 'R U'));
      press();
      expect(timer.state.phase).toBe('running');
      timer.receiveCube({ type: 'move', move: "R'", deviceTs: 1000 });
      expect(timer.liveShareSnapshot().cube.connected).toBe(false);
      timer.receiveCube({ type: 'status', phase: 'disconnected' });
      expect(timer.state.phase).toBe('running');
      press();
      expect(timer.state.phase).toBe('stopped');
      expect(timer.solves[0].moves).toBeUndefined();
      timer.dispose();
    } finally { vi.useRealTimers(); }
  });

  it('lets the external clock own the blind attempt when a cube is also paired', () => {
    vi.useFakeTimers();
    try {
      const { timer } = connectedProject('333bld');
      timer.receiveExternal({ type: 'status', phase: 'connected', brand: 'stackmat-mic' });
      timer.receiveExternal({ type: 'timer', event: { state: 'RUNNING' } });
      vi.advanceTimersByTime(1200);
      timer.receiveCube({ type: 'move', move: "R'", deviceTs: 1000 });
      expect(timer.state.phase).toBe('running');
      timer.receiveExternal({ type: 'timer', event: { state: 'STOPPED', solveTime: 1300 } });
      expect(timer.solves).toHaveLength(1);
      expect(timer.solves[0]).toMatchObject({ timeMs: 1300, moves: [{ m: "R'" }] });
      timer.dispose();
    } finally { vi.useRealTimers(); }
  });

  it.each(['333bld', '333ni', '222', '444'])('checks pairing against the timing capability for %s', async id => {
    const { page, timer } = fixture();
    clipboard.scanCube.mockClear();
    timer.selectEvent(id);
    page.openDeviceCenter();
    page.selectDevice(event({ kind: 'smart-cube' }));
    await flush();
    expect(timer.event).toBe(id);
    expect(clipboard.scanCube).toHaveBeenCalledTimes(id.startsWith('333') ? 1 : 0);
    timer.dispose();
  });

  it.each([true, false])('opens the completed smart cube move list only when enabled (%s)', async enabled => {
    let now = 1_000;
    const { page, timer } = fixture(false, () => now);
    timer.updateSettings({ autoRecap: false, autoOpenSolution: enabled });
    timer.setManualScrambles('F R U');
    page.onShow();
    try {
      timer.receiveCube({ type: 'status', phase: 'connected', brand: 'gan-v4', deviceName: 'GAN16' });
      timer.receiveCube({ type: 'state', facelets: smartCubeTargetFacelets("F R U R'")! });
      for (const move of ['R', "U'", "R'", "F'"]) {
        now += 500;
        timer.receiveCube({ type: 'move', move, deviceTs: now });
      }
      expect(timer.lastResult?.moves).toHaveLength(3);
      if (enabled) {
        await vi.waitFor(() => expect(page.data.recapMovesOpen).toBe(true));
        expect(page.data.recapScramble).toBe('F R U');
      } else expect(page.data.sheet).not.toBe('recap');
    } finally { (page as unknown as { onHide(): void }).onHide(); }
  });

  it('blocks gesture readiness while the device center is open and restores it on close', () => {
    vi.useFakeTimers();
    try {
      const { page, timer } = connectedProject('333');
      timer.settings.bluetoothAutoReady = 'still';
      page.openDeviceCenter();
      expect(page.data.sheet).toBeTruthy();
      timer.receiveCube({ type: 'move', move: 'U', deviceTs: 1000 });
      vi.advanceTimersByTime(2500);
      expect(timer.state.phase).toBe('idle');
      page.closeSheet();
      timer.receiveCube({ type: 'move', move: "U'", deviceTs: 4000 });
      vi.advanceTimersByTime(2500);
      expect(timer.state.phase).toBe('ready');
      timer.dispose();
    } finally { vi.useRealTimers(); }
  });

  it('switches the native live image with the same connected cube state and updates it after a move', () => {
    const { page, timer } = fixture();
    const facelets = smartCubeTargetFacelets('R U')!;
    timer.receiveCube({ type: 'status', phase: 'connected', brand: 'gan-v4' });
    timer.receiveCube({ type: 'state', facelets });
    page.openSheet(event({ sheet: 'settings' }));
    selectSettingsCategory(page, 'smart-cube');
    const choose = (index: number) => page.changeSetting({
      currentTarget: { dataset: { setting: 'liveCubeView', kind: 'picker' } }, detail: { value: String(index) },
    } as unknown as WechatMiniprogram.PickerChange);
    const svg = () => decodeURIComponent(String(page.data.livePreview).split(',')[1]);
    const expected = (value: string, view?: 'q2look') => renderCubeSVG({
      cubeSize: 3, width: 88, height: 88, facelets: value.toLowerCase().split(''), ...(view ? { view } : {}),
    });
    const net = svg();
    choose(1);
    expect(timer.settings.liveCubeView).toBe('q2look');
    expect(svg()).toBe(expected(facelets, 'q2look'));
    choose(3);
    expect(svg()).toBe(expected(facelets));
    choose(2);
    expect(svg()).toBe(net);
    choose(1);
    page.closeSheet();
    const after = smartCubeTargetFacelets('R U F')!;
    timer.receiveCube({ type: 'move', move: 'F', deviceTs: 1000 });
    page.timerUp();
    expect(svg()).toBe(expected(after, 'q2look'));
    timer.receiveCube({ type: 'status', phase: 'disconnected' });
    page.timerUp();
    expect(page.data.livePreview).toBe('');
    timer.dispose();
  });

  it('keeps the live canvas mounted across the smart cube device panel', () => {
    const { page, timer } = fixture();
    const facelets = smartCubeTargetFacelets('R U')!;
    timer.settings.liveCubeView = '3d';
    timer.receiveCube({ type: 'status', phase: 'connected', brand: 'qiyi' });
    timer.receiveCube({ type: 'state', facelets });
    const liveCubeView = { dispose: vi.fn(), reset: vi.fn() };
    Object.assign(page, {
      liveCubeView, liveCubeWanted: true, liveCubeFacelets: facelets, liveCubeDeviceName: timer.cubeDeviceName, createSelectorQuery: vi.fn(),
      cubeDeviceSnapshot: { phase: 'connected', deviceName: 'QiYi', battery: 5 },
    });
    page.setData({ liveCanvas: true, liveCanvasReady: true });

    page.openDeviceCenter();
    expect(page.data.sheet).toBe('devices');
    expect(page.data.deviceCenter).toMatchObject({ items: [{ kind: 'smart-cube' }, { kind: 'smart-timer' }, { kind: 'stackmat' }] });
    page.selectDevice(event({ kind: 'smart-cube' }));
    expect(page.data.sheet).toBe('device-management');
    expect(page.data.deviceManagement).toMatchObject({ kind: 'smart-cube', deviceName: 'QiYi', battery: '5%' });
    expect(page.data.preview).toBe('');
    expect(page.data.liveCanvasReady).toBe(true);

    page.closeSheet();
    expect(liveCubeView.dispose).not.toHaveBeenCalled();
    expect(liveCubeView.reset).not.toHaveBeenCalled();
    timer.dispose();
  });

  it('opens the shared data tools from the native gear category', () => {
    const { page } = fixture();
    page.openSheet(event({ sheet: 'settings' }));
    page.openSettingsAction(event({ action: 'more.manual-entry' }));
    expect(page.data.sheet).toBe('settings');
    selectSettingsCategory(page, 'data');
    expect(page.data.settingsCategory).toBe('data');
    expect(page.data.settingsActions).toMatchObject([
      { id: 'more.stats-mobile', category: 'data' }, { id: 'more.manual-entry', category: 'data' },
      { id: 'more.replay', category: 'training' }, { id: 'more.bulk', category: 'scramble' },
    ]);
    page.openSettingsAction(event({ action: 'more.manual-entry' }));
    expect(page.data.sheet).toBe('manual');
    page.openSheet(event({ sheet: 'settings' }));
    page.openSettingsAction(event({ action: 'more.stats-mobile' }));
    expect(page.data.sheet).toBe('statistics');
  });

  it('keeps the full statistics range across tabs and starts fresh on reopening', () => {
    const { page, timer } = fixture();
    timer.setManualScrambles('R U\nF2\nL U');
    timer.manualEntry('12.88');
    timer.manualEntry('10.50');
    page.openSheet(event({ sheet: 'statistics' }));
    expect(page.data.statistics).toMatchObject({ tab: 'overview', range: 'all', count: 2,
      overview: { pb: { scramble: 'F2', result: '10.500' } } });
    page.changeStatistics(event({ action: 'metrics' }));
    expect(page.data.statisticsExpanded).toBe(true);
    page.changeStatistics(event({ action: 'range', value: '7d' }));
    page.changeStatistics(event({ action: 'tab', value: 'charts' }));
    expect(page.data.statistics).toMatchObject({ tab: 'charts', range: '7d', overview: null,
      charts: { scatter: { visible: true } } });
    page.changeStatistics(event({ action: 'tab', value: 'daily' }));
    page.chooseStatisticsMode({ detail: { value: '1' } } as WechatMiniprogram.PickerChange);
    expect(page.data.statistics).toMatchObject({ daily: { practice: { total: true } } });
    page.onResize({ windowWidth: 800 });
    expect(page.data.statistics).toMatchObject({ wide: true, overview: { rows: expect.any(Array) },
      daily: { practice: { total: true } }, charts: { scatter: { visible: true } }, cases: { cfop: expect.any(Array) } });
    page.onResize({ windowWidth: 768 });
    expect(page.data.statistics).toMatchObject({ wide: false, overview: null, charts: null, cases: null,
      daily: { practice: { total: true } } });
    page.closeSheet();
    page.openSheet(event({ sheet: 'statistics' }));
    expect(page.data.statistics).toMatchObject({ tab: 'overview', range: 'all' });
    expect(page.data.statisticsExpanded).toBe(false);
  });

  it('keeps original solve numbers and rolling columns when switching the results tabs or searching', () => {
    const { page, timer } = fixture();
    timer.setManualScrambles('R U');
    for (const value of ['10.00', '11.00', '12.00', '13.00', '14.00']) timer.manualEntry(value);
    page.openSheet(event({ sheet: 'history' }));
    const summary = () => page.data.summary as { rows: Array<{ number: number; rolling: { key: string; value: string }[] }> };
    expect(summary().rows[0]).toMatchObject({ number: 5, rolling: expect.arrayContaining([{ key: 'ao5', value: '12.000', isPb: true }]) });
    page.searchHistory({ detail: { value: '10.00' } } as WechatMiniprogram.Input);
    expect(summary().rows.map(row => row.number)).toEqual([1]);
    page.switchResultsTab(event({ sheet: 'statistics' }));
    expect(page.data).toMatchObject({ sheet: 'statistics', resultsWorkspace: true });
    page.switchResultsTab(event({ sheet: 'history' }));
    expect(summary().rows.map(row => row.number)).toEqual([1]);
  });

  it('preserves roomy spacing and compacts the preview and stats independently on resize', () => {
    const { page, timer } = fixture();
    const savedGap = timer.settings.soloLayout.scrambleGap;
    page.onResize({ windowWidth: 800, windowHeight: 600 });
    expect(page.data).toMatchObject({ soloCompactStage: false, soloScrambleGap: savedGap });
    page.onResize({ windowWidth: 800, windowHeight: 516 });
    expect(page.data).toMatchObject({ soloCompactStage: true, soloScrambleGap: 4, soloTightFooter: false });
    page.onResize({ windowWidth: 800, windowHeight: 406 });
    expect(page.data).toMatchObject({ soloTightFooter: true, soloHorizontalStats: false });
    page.onResize({ windowWidth: 800, windowHeight: 296 });
    expect(page.data.soloHorizontalStats).toBe(true);
    page.onResize({ windowWidth: 393, windowHeight: 658 });
    expect(page.data).toMatchObject({ soloCompactStage: false, soloScrambleGap: savedGap, soloTightFooter: false });
  });

  it('generates an independent native bulk batch and drops scheduled work on close', async () => {
    vi.useFakeTimers();
    try {
      const { page, timer } = fixture();
      timer.setManualScrambles('R U');
      page.openSheet(event({ sheet: 'settings' }));
      page.selectSettingsCategory({ detail: { value: '2' } } as WechatMiniprogram.PickerChange);
      page.openSettingsAction(event({ action: 'more.bulk' }));
      expect(page.data.sheet).toBe('bulk');
      expect(page.data.bulkCount).toBe('12');
      page.toggleBulkProjectMenu();
      page.selectProject(event({ id: 'custom' }));
      expect(page.data.bulkProjectMenu).toBeTruthy();
      page.selectProject(event({ id: '222' }));
      expect(page.data.bulkProjectMenu).toBeNull();
      expect(timer.event).toBe('333');
      page.toggleBulkProjectMenu();
      page.selectProject(event({ id: '333' }));

      page.inputBulkCount({ detail: { value: '101' } } as WechatMiniprogram.Input);
      expect(page.data.bulkCount).toBe('100');

      page.inputBulkCount({ detail: { value: '2' } } as WechatMiniprogram.Input);
      page.generateBulkScrambles();
      await vi.runAllTimersAsync();
      expect(page.data.bulkBatch).toMatchObject({ filename: 'cuberoot-scrambles-333-2.txt', rows: [{ number: '1)' }, { number: '2)' }] });
      expect((page.data.bulkBatch as { text: string }).text.split('\n')).toEqual([
        expect.stringMatching(/^1\) (?:[UDLRFB](?:['2])? ?){20}$/),
        expect.stringMatching(/^2\) (?:[UDLRFB](?:['2])? ?){20}$/),
      ]);
      expect(timer.scramble).toBe('R U');
      expect(timer.records).toEqual([]);

      page.generateBulkScrambles();
      page.inputBulkCount({ detail: { value: '3' } } as WechatMiniprogram.Input);
      await vi.runAllTimersAsync();
      expect(page.data.bulkBatch).toBeNull();
      expect(page.data.bulkGenerating).toBe(false);
      page.generateBulkScrambles();
      page.closeSheet();
      page.openSheet(event({ sheet: 'bulk' }));
      await vi.runAllTimersAsync();
      expect(page.data.bulkBatch).toBeNull();
      expect(page.data.bulkGenerating).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('previews an independent offset, discards cancelled touches, and commits the latest bounded drag', () => {
    const { page, timer } = fixture();
    const original = { ...timer.settings.soloLayout };
    const rect = (top: number, bottom: number) => ({ top, bottom, height: bottom - top, left: 10, right: 200 });
    const bounds = [rect(80, 120), rect(20, 200), rect(30, 55), null, rect(155, 195)];
    let measure: ((rows: typeof bounds) => void) | undefined;
    Object.assign(page, { createSelectorQuery: () => ({
      select: () => ({ boundingClientRect: vi.fn() }),
      exec: (done: NonNullable<typeof measure>) => { measure = done; },
    }) });
    const touch = (clientY: number) => ({
      ...event({ region: 'timerGap', mode: 'move' }), touches: [{ identifier: 3, clientY }],
      changedTouches: [{ identifier: 3, clientY }],
    }) as WechatMiniprogram.TouchEvent;
    page.toggleLayout();
    page.startLayoutDrag(touch(100));
    page.moveLayoutDrag(touch(125));
    measure?.(bounds);
    expect(page.data.timerLayout).toEqual({ ...original, timerOffsetY: 25 });
    expect(timer.settings.soloLayout).toEqual(original);
    page.cancelLayoutDrag();
    expect(page.data.timerLayout).toEqual(original);
    page.startLayoutDrag(touch(100));
    page.moveLayoutDrag(touch(160));
    page.endLayoutDrag(touch(160));
    expect(timer.settings.soloLayout).toEqual(original);
    measure?.(bounds);
    expect(timer.settings.soloLayout).toEqual({ ...original, timerOffsetY: 40, cubeOffsetY: 5 });
    page.toggleLayout();
    expect(page.data.layoutEditing).toBe(false);
  });

  it('hides solo layout regions until reset without disabling the preview setting', () => {
    const { page, timer } = fixture();
    page.chooseSource(event({ source: 'manual' }));
    page.inputManualScrambles({ detail: { value: 'R U' } } as WechatMiniprogram.Input);
    page.finishManualScrambles();
    page.toggleLayout();
    expect(page.data.preview).toBeTruthy();
    page.hideLayoutRegion(event({ region: 'sourceGap' }));
    page.hideLayoutRegion(event({ region: 'cubeGap' }));
    expect(timer.settings.soloLayout).toMatchObject({ hideCompetitionInfo: true, hideCubePreview: true });
    expect(timer.settings.showCubePreview).toBe(true);
    expect(page.data.preview).toBe('');
    page.resetLayout();
    expect(timer.settings.soloLayout).toMatchObject({ hideCompetitionInfo: false, hideCubePreview: false });
    expect(page.data.preview).toBeTruthy();
  });

  it('applies the whole new cross difficulty range only on save', () => {
    const { page, timer } = fixture(true);
    const track = { left: 20, width: 140 };
    Object.assign(page, { createSelectorQuery: () => ({
      select: () => ({ boundingClientRect: vi.fn() }),
      exec: (done: (bounds: typeof track[]) => void) => done([track]),
    }) });
    page.openSheet(event({ sheet: 'difficulty' }));
    const range = page.data.difficultySlider as { min: number; max: number; low: number };
    const gesture = (type: string, value: number, identifier = 1) => ({
      type, changedTouches: [{ identifier, clientX: track.left + track.width * (value - range.min) / (range.max - range.min) }],
    }) as WechatMiniprogram.TouchEvent;
    page.difficultyTrackDown(gesture('touchstart', range.low));
    page.updateDifficultyTrack(gesture('touchmove', 5, 2));
    expect(page.data.difficultySlider).toMatchObject({ low: 4, high: 6 });
    page.updateDifficultyTrack(gesture('touchend', 5));
    expect(page.data.difficultySlider).toMatchObject({ low: 5, high: 6 });
    expect(timer.settings.wcaDifficultyOn).toBe(false);
    page.saveDifficulty();
    expect(timer.settings).toMatchObject({ wcaDifficultyOn: true, wcaDiffVariant: 'std', wcaDiffStage: 'cross', wcaDiffSteps: [5, 6] });
  });

  it('shows arrows for nested methods and keeps the last method reachable in both mini programs', () => {
    const template = readFileSync(new URL('../src/templates/native-timer.wxml', import.meta.url), 'utf8');
    const column = template.split('<template name="nt-method-stage-options">')[1].split('</scroll-view>')[0];
    expect(column).toContain('<scroll-view scroll-y');
    expect(column).toContain('wx:for="{{methods}}"');
    expect(column).toContain('bindtap="chooseDifficultyMethod"');
    expect(column).toMatch(/wx:if="{{!item.direct}}"[^>]*'chevron-right'/);
  });

  it('opens the complete shared WCA menu in order and selects length directly', () => {
    const { page } = fixture(true);
    page.openSheet(event({ sheet: 'difficulty' }));
    page.toggleDifficultyMenu(event({ field: 'method' }));
    const methods = timerWcaDifficultyMethods('333');
    expect(page.data.difficultyMethodOptions).toEqual(methods.map(key =>
      expect.objectContaining({ key, direct: key === 'length' })));
    for (const method of methods) {
      page.chooseDifficultyMethod(event({ method }));
      if (method === 'length') {
        expect(page.data.difficultyOptionPanel).toBe('');
        expect(page.data.difficultySelectedMethod).toBe('length');
      } else {
        expect(page.data.difficultyOptionMethod).toBe(method);
        expect(page.data.difficultyStageOptions).toEqual(timerWcaDifficultyStagesOf(method)
          .map(key => expect.objectContaining({ key })));
      }
    }
  });

  it('keeps difficulty method browsing and selected colors separate from the saved settings', () => {
    const { page, timer } = fixture(true);
    page.openSheet(event({ sheet: 'difficulty' }));
    page.toggleDifficultyMenu(event({ field: 'method' }));
    expect(page.data.difficultyOptionMethod).toBe('std');
    expect(page.data.difficultyStageOptions).toEqual(expect.arrayContaining([expect.objectContaining({ key: 'cross' })]));
    page.chooseDifficultyMethod(event({ method: 'eo' }));
    expect(page.data.difficultyOptionMethod).toBe('eo');
    expect(page.data.difficultySelectedMethod).toBe('std');
    page.chooseDifficultyStage(event({ stage: 'eo' }));
    expect(page.data).toMatchObject({ difficultySelectedMethod: 'eo', difficultySelectedStage: 'eo', difficultyOptionPanel: '' });
    page.toggleDifficultyMenu(event({ field: 'colors' }));
    page.chooseDifficultyColor(event({ key: 'W' }));
    expect(page.data.difficultyColorKey).toBe('W');
    expect(timer.settings).toMatchObject({ wcaDifficultyOn: false, wcaDiffVariant: 'std', wcaDiffStage: 'cross' });
    page.saveDifficulty();
    expect(timer.settings).toMatchObject({ wcaDifficultyOn: true, wcaDiffVariant: 'eoline', wcaDiffStage: 'eo', wcaDiffColors: 'W' });
  });

  it('preserves a restored font scale between slider increments until explicitly changed', () => {
    const { page, timer } = fixture();
    timer.updateSettings({ timerFontScale: 1.23 });
    page.openSheet(event({ sheet: 'settings' }));
    const sections = page.data.settingSections as { rows: { key: string; value: number; valueText: string }[] }[];
    const rows = sections.flatMap(section => section.rows);
    const row = rows.find(row => row.key === 'timerFontScale')!;
    expect(row).toMatchObject({ value: 1.23, valueText: '123%' });
    expect(timer.settings.timerFontScale).toBe(1.23);
    selectSettingsCategory(page, 'appearance');
    page.changeSetting({ currentTarget: { dataset: { setting: row.key, kind: 'number-range' } }, detail: { value: 125 } } as unknown as WechatMiniprogram.SliderChange);
    expect(timer.settings.timerFontScale).toBe(1.25);
  });

  it('updates penalties in place while preserving the raw result and source', () => {
    const { page, timer } = fixture();
    timer.setManualScrambles('R U');
    timer.updateSettings({ precision: 2 });
    timer.manualEntry('12.34');
    const original = structuredClone(timer.records[0]);
    page.editResult(event({ id: original.id }));
    page.changeDetailPenalty({ detail: { value: '1' } } as WechatMiniprogram.PickerChange);
    expect(page.data.sheet).toBe('detail');
    expect(page.data.detail).toMatchObject({ result: '14.34', scramble: 'R U' });
    expect(timer.records[0]).toEqual({ ...original, penalty: '+2' });
    page.changeDetailPenalty({ detail: { value: '3' } } as WechatMiniprogram.PickerChange);
    expect(page.data.detail).toMatchObject({ result: 'DNS' });
    page.closeSheet();
    expect(page.data.sheet).toBe('history');
  });

  it('returns to the same detail after saving or cancelling a comment', () => {
    const { page, timer } = fixture();
    timer.setManualScrambles('R U'); timer.manualEntry('12');
    const id = timer.records[0].id;
    page.editResult(event({ id }));
    page.resultAction(event({ action: 'history.quick.comment' }));
    page.draftInput({ detail: { value: 'Saved note' } } as WechatMiniprogram.Input);
    page.saveDraft();
    expect(page.data.sheet).toBe('detail');
    expect(page.data.detail).toMatchObject({ id, comment: 'Saved note' });
    page.resultAction(event({ action: 'history.quick.comment' }));
    page.draftInput({ detail: { value: 'Discarded note' } } as WechatMiniprogram.Input);
    page.closeSheet();
    expect(page.data.sheet).toBe('detail');
    expect(timer.records[0].comment).toBe('Saved note');
  });

  it('projects recorded split and device metadata without mutating the solve', () => {
    const { page, timer } = fixture();
    timer.setManualScrambles('R U'); timer.manualEntry('12');
    timer.updateSettings({ precision: 2 });
    const solve = timer.records[0];
    solve.inspectionMs = 9000;
    solve.device = { model: 'gan-v4', name: 'GAN16' };
    solve.stages = { cross: 2000, f2l: 7000, oll: 9000, pll: 12000 };
    const original = structuredClone(solve);
    page.editResult(event({ id: solve.id }));
    expect(page.data.detail).toMatchObject({
      inspection: '9.00', deviceName: 'GAN16',
      stages: [
        { id: 'cross', duration: '2.00', cumulative: '2.00' },
        { id: 'f2l', duration: '5.00', cumulative: '7.00' },
        { id: 'oll', duration: '2.00', cumulative: '9.00' },
        { id: 'pll', duration: '3.00', cumulative: '12.00' },
      ],
    });
    expect(timer.records[0]).toEqual(original);
  });

  it('shows the current competition rounds and groups', async () => {
    vi.mocked(loadNativeCompetitionScrambles).mockResolvedValue([
      { eventId: '333', roundTypeId: '1', groupId: 'A', scramble: 'R U', scrambleNumber: 1, isExtra: false, optimalScramble: null },
    ]);
    const { page } = fixture();
    page.openSheet!(event({ sheet: 'wca' }));
    await flush();
    expect(page.data.rounds).toEqual(['', '1']);
    expect(page.data.groups).toEqual(['', 'A']);
  });

  it('does not repopulate rounds after clearing the selected competition', async () => {
    const pending = deferred<Awaited<ReturnType<typeof loadNativeCompetitionScrambles>>>();
    vi.mocked(loadNativeCompetitionScrambles).mockReturnValue(pending.promise);
    const { page } = fixture();
    page.openSheet!(event({ sheet: 'wca' }));
    page.clearWca!(event({ setting: 'comp' }));
    pending.resolve([{ eventId: '333', roundTypeId: '1', groupId: 'A', scramble: 'R U', scrambleNumber: 1, isExtra: false, optimalScramble: null }]);
    await flush();
    expect(page.data.rounds).toEqual(['']);
    expect(page.data.groups).toEqual(['']);
  });

  it('ignores an older request when the same competition is reopened', async () => {
    const old = deferred<Awaited<ReturnType<typeof loadNativeCompetitionScrambles>>>();
    vi.mocked(loadNativeCompetitionScrambles).mockReturnValueOnce(old.promise).mockResolvedValueOnce([]);
    const { page } = fixture();
    page.openSheet!(event({ sheet: 'wca' }));
    page.closeSheet!();
    page.openSheet!(event({ sheet: 'wca' }));
    await flush();
    old.reject(new Error('stale rounds'));
    await flush();
    expect(page.data.formError).toBe('');
  });

  it('does not show a late catalog failure in another sheet', async () => {
    const catalog = deferred<Awaited<ReturnType<typeof nativeCompetitionCatalog.load>>>();
    vi.mocked(nativeCompetitionCatalog.load).mockReturnValue(catalog.promise);
    vi.mocked(loadNativeCompetitionScrambles).mockResolvedValue([]);
    const { page } = fixture();
    page.openSheet!(event({ sheet: 'wca' }));
    page.closeSheet!();
    page.openSheet!(event({ sheet: 'settings' }));
    catalog.reject(new Error('offline'));
    await flush();
    expect(page.data.sheet).toBe('settings');
    expect(page.data.formError).toBe('');
  });

  it('initializes localBackups and auto-backup wiring across real onLoad -> onShow lifecycle', async () => {
    const writes: Record<string, string> = {};
    clipboard.storage = new Map<string, unknown>();
    clipboard.fs = {
      mkdirSync: vi.fn(),
      readdirSync: vi.fn(() => Object.keys(writes).map(p => p.split('/').pop()!)),
      writeFile: vi.fn((opts: { filePath: string; data: string; success?: () => void }) => {
        writes[opts.filePath] = opts.data;
        opts.success?.();
      }),
      renameSync: vi.fn((from: string, to: string) => {
        writes[to] = writes[from];
        delete writes[from];
      }),
      statSync: vi.fn(() => ({ size: 128 })),
      readFileSync: vi.fn((path: string) => writes[path] ?? ''),
      unlinkSync: vi.fn((path: string) => { delete writes[path]; }),
    };
    try {
      const options = createNativeTimerPageOptions() as Record<string, any>;
      const page: Record<string, any> = {
        ...options,
        data: { ...options.data },
        setData(patch: Record<string, unknown>) { Object.assign(this.data, patch); },
      };
      page.onLoad();
      page.onShow();
      expect(page.localBackups).toBeDefined();
      expect(page.nativeTimer.onPersistedSolve).toBeTypeOf('function');
      page.nativeTimer.updateSettings({ autoBackupEvery: 1 });
      page.nativeTimer.setManualScrambles('R U');
      page.nativeTimer.manualEntry('11.23');
      await flush();
      expect(Object.keys(writes).length).toBeGreaterThan(0);
      page.onHide();
    } finally {
      clipboard.fs = null;
      clipboard.storage = null;
    }
  });

  it('exports only current event solves for History Speedstacks export', () => {
    const { page, timer } = fixture();
    timer.setManualScrambles('R U\nF2');
    timer.manualEntry('12.34');
    timer.selectEvent('222');
    timer.setManualScrambles('R U');
    timer.manualEntry('3.45');
    clipboard.write.mockClear();
    (page as unknown as { exportResults(format: 'csv' | 'cstimer' | 'speedstacks'): void }).exportResults('speedstacks');
    const exported = clipboard.write.mock.calls[0]?.[0]?.data ?? '';
    expect(exported).toContain('3.45');
    expect(exported).not.toContain('12.34');
  });

  it('guards stale sign-in actions and surfaces cloudBackup errors inside Settings', async () => {
    const { page } = fixture();
    clipboard.session = { token: 'tok', user: { uid: 1 } };
    clipboard.toast.mockClear();
    clipboard.showModal.mockClear();
    clipboard.requestJson.mockReset();
    try {
      page.openSheet(event({ sheet: 'settings' }));
      await (page as unknown as { cloudBackup(e: WechatMiniprogram.TouchEvent): Promise<void> }).cloudBackup(event({ action: 'sign-in' }));
      expect(clipboard.showModal).not.toHaveBeenCalled();

      clipboard.requestJson.mockRejectedValueOnce(new Error('network down'));
      await (page as unknown as { cloudBackup(e: WechatMiniprogram.TouchEvent): Promise<void> }).cloudBackup(event({ action: 'download' }));
      expect(String(page.data.cloudError)).not.toBe('');
      expect(clipboard.toast).toHaveBeenCalledWith(expect.objectContaining({ icon: 'none', title: page.data.cloudError }));
    } finally {
      clipboard.session = null;
    }
  });

  it('keeps smart-cube running moves on the lightweight cube-state fast path without recomputing summary', () => {
    let now = 1_000;
    const { page, timer } = fixture(false, () => now);
    timer.settings.liveSolutionAnalysis = false;
    timer.setManualScrambles('F R U');
    page.onShow();
    try {
      timer.receiveCube({ type: 'status', phase: 'connected', brand: 'gan-v4', deviceName: 'GAN16' });
      timer.receiveCube({ type: 'state', facelets: smartCubeTargetFacelets(timer.scramble + " R'")! });
      timer.receiveCube({ type: 'move', move: 'R', deviceTs: 1000 });
      expect(timer.state.phase).toBe('ready');
      expect(page.data.liveMoves).toBeNull();
      now = 2_000;
      timer.receiveCube({ type: 'move', move: "U'", deviceTs: 2000 });
      expect(timer.state.phase).toBe('running');

      expect(page.data.liveMoves).toMatchObject({ count: 1, tps: '0.00' });
      now += 100;
      const summarySpy = vi.spyOn(timer, 'summary');
      timer.receiveCube({ type: 'move', move: "R'", deviceTs: 2100 });
      expect(summarySpy).not.toHaveBeenCalled();
      expect(page.data.liveMoves).toMatchObject({ count: 2, tps: '10.00' });
      now += 100;
      timer.receiveCube({ type: 'move', move: "F'", deviceTs: 2200 });
      expect(page.data.liveMoves).toBeNull();
    } finally {
      (page as unknown as { onHide(): void }).onHide();
    }
  });

  it('diffs only changed player clock fields in the 50ms local battle ticker', async () => {
    vi.useFakeTimers();
    try {
      const { page } = fixture();
      page.onShow();
      (page as unknown as { choosePlayerCount(e: WechatMiniprogram.PickerChange): void }).choosePlayerCount({ detail: { value: '1' } } as WechatMiniprogram.PickerChange);
      await vi.advanceTimersByTimeAsync(100);
      const localBattle = (page as unknown as { localBattle: { clocks(): { active: boolean; players: Array<{ phase: string; display: string }> }; snapshot(): unknown } }).localBattle;
      const setDataSpy = vi.spyOn(page, 'setData');
      const snapshotSpy = vi.spyOn(localBattle, 'snapshot');
      const clocksSpy = vi.spyOn(localBattle, 'clocks')
        .mockReturnValueOnce({ active: true, players: [{ phase: 'running', display: '0.100' }, { phase: 'idle', display: '0.000' }] })
        .mockReturnValueOnce({ active: true, players: [{ phase: 'running', display: '0.100' }, { phase: 'idle', display: '0.000' }] })
        .mockReturnValueOnce({ active: true, players: [{ phase: 'running', display: '0.100' }, { phase: 'idle', display: '0.000' }] })
        .mockReturnValueOnce({ active: true, players: [{ phase: 'running', display: '0.100' }, { phase: 'idle', display: '0.000' }] });

      setDataSpy.mockClear();
      snapshotSpy.mockClear();
      vi.advanceTimersByTime(50);
      expect(clocksSpy).toHaveBeenCalled();
      expect(snapshotSpy).not.toHaveBeenCalled();
      expect(setDataSpy).toHaveBeenCalledWith({
        'battle.players[0].display': '0.100',
        'battle.players[0].phase': 'running',
      });

      // Second tick with identical display/phase must not call setData at all.
      setDataSpy.mockClear();
      vi.advanceTimersByTime(50);
      expect(setDataSpy).not.toHaveBeenCalled();
      (page as unknown as { onHide(): void }).onHide();
    } finally {
      vi.useRealTimers();
    }
  });

  it('passes deviceName to 3D recap view, skips 2D SVG generation, and skips redundant ticks on unchanged index', async () => {
    const fakeCube = {
      replaySetup: vi.fn(),
      replayMove: vi.fn(),
      pose: vi.fn(),
      resetOrientation: vi.fn(),
      dispose: vi.fn(),
    };
    clipboard.mountCube.mockReset().mockResolvedValue(fakeCube);
    const { page, timer } = fixture();
    const setDataCalls: Array<Record<string, unknown>> = [];
    page.setData = function (patch: Record<string, unknown>, cb?: () => void) {
      setDataCalls.push(patch);
      Object.assign(this.data, patch);
      cb?.();
    };
    (page as unknown as { createSelectorQuery: () => unknown }).createSelectorQuery = () => ({});
    timer.setManualScrambles('R U');
    timer.manualEntry('1.00');
    const solve = timer.records[0];
    solve.device = { model: 'gan-v4', name: 'GAN16ui' };
    solve.moves = [{ m: "U'", ts: 0 }, { m: "R'", ts: 500 }];
    (page as unknown as { resultId: string }).resultId = solve.id;

    page.openSheet(event({ sheet: 'recap' }));
    await vi.waitFor(() => {
      expect(clipboard.mountCube).toHaveBeenCalledWith(
        expect.anything(),
        '#nt-recap-canvas',
        expect.any(Function),
        expect.objectContaining({ deviceName: 'GAN16ui' }),
      );
      expect(page.data.recapCanvasReady).toBe(true);
    });
    expect((page.data.recapFrame as { image: string }).image).toBe('');

    // Start playback: ticks between 0ms and 500ms keep the same move index -> no redundant setData.
    vi.useFakeTimers();
    try {
      setDataCalls.length = 0;
      (page as unknown as { toggleRecapPlayback(): void }).toggleRecapPlayback();
      const callsAfterStart = setDataCalls.length;
      vi.advanceTimersByTime(140);
      expect(setDataCalls.length).toBe(callsAfterStart);
      (page as unknown as { onHide(): void }).onHide();
    } finally {
      vi.useRealTimers();
    }
  });
});
