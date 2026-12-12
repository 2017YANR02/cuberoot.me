// @vitest-environment jsdom
import { act, Activity, createElement, Fragment, useState, useSyncExternalStore } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ArenaBoardToggle, ArenaLocalCube, ArenaRemoteCube, ArenaTop, type ArenaCube, type Readout } from '@/components/competitions/CompetitionArenaParts';
import { smartCubeTargetFacelets, SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import type { CompetitionStageReplaySource } from '@/components/competitions/CompetitionStageReplay';
import { rankArena } from '@/components/competitions/competition-results';
import { useCompetitionCube } from '@/components/competitions/useCompetitionCube';
import { setInstalledBleBridge } from '@/lib/installed-ble-bridge';
import type { CompetitionArenaPlayer, OnlineCompetition } from '@/lib/online-competition-api';
import type { useBluetoothCube } from '@/lib/bluetooth';
import { TimerScrambleStrip } from '@cuberoot/timer-ui';
import { CompetitionPreflight } from '@/components/competitions/CompetitionPreflight';
import { canResetCompetitionCube } from '@/components/competitions/competition-cube-reset';

const mock = vi.hoisted(() => ({
  arenaPhase: vi.fn(), duelPhase: vi.fn(), start: vi.fn(), report: vi.fn(), refresh: vi.fn(),
  connect: vi.fn(), disconnect: vi.fn(), resetState: vi.fn(), resetDeviceState: vi.fn(),
  device: {
    facelets: null as string | null, version: 0, hardwareReset: false, listeners: new Set<() => void>(),
    onMove: undefined as NonNullable<Parameters<typeof useBluetoothCube>[0]>['onMove'],
    onConnectionEvent: undefined as NonNullable<Parameters<typeof useBluetoothCube>[0]>['onConnectionEvent'],
  },
}));

vi.mock('@cuberoot/timer-ui', async importOriginal => ({
  ...await importOriginal<typeof import('@cuberoot/timer-ui')>(),
  TimerCubePreview: ({ event, scramble, visualization }: { event: string; scramble: string; visualization: string }) =>
    createElement('div', { 'data-preview': visualization, 'data-event': event }, scramble || 'solved'),
}));
vi.mock('@cuberoot/timer-ui/reconstruct-report', () => ({
  default: () => createElement('div', { 'data-shared-reconstruct-report': true }),
}));
vi.mock('@cuberoot/timer-ui/LiveCubeState', () => ({
  default: ({ mode, facelets }: { mode: string; facelets: string }) =>
    createElement('div', { 'data-preview': mode, 'data-facelets': facelets }),
}));
vi.mock('@/lib/online-competition-api', () => ({
  setCompetitionArenaPhase: mock.arenaPhase,
  setCompetitionDuelPhase: mock.duelPhase,
  startCompetitionTelemetry: mock.start,
  reportCompetitionTelemetry: mock.report,
}));
function publishDevice(facelets: string | null, move?: string) {
  mock.device.facelets = facelets;
  if (facelets && move) mock.device.onMove?.(move, performance.now(), facelets);
  mock.device.version++;
  for (const listener of mock.device.listeners) listener();
}

function subscribeDevice(listener: () => void) {
  mock.device.listeners.add(listener);
  return () => { mock.device.listeners.delete(listener); };
}

vi.mock('@/lib/bluetooth', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/bluetooth')>(),
  mayUseMiniProgramBridge: () => false,
  useBluetoothCube: (options: Parameters<typeof useBluetoothCube>[0]) => {
    useSyncExternalStore(subscribeDevice, () => mock.device.version);
    mock.device.onMove = options?.onMove;
    mock.device.onConnectionEvent = options?.onConnectionEvent;
    return {
      status: { connected: !!mock.device.facelets, deviceId: 'cube', deviceName: 'GAN16ui', brand: 'gan-v4', hasGyro: true, battery: null },
      facelets: mock.device.facelets,
      connect: mock.connect, disconnect: mock.disconnect, resetState: mock.resetState,
      resetDeviceState: mock.device.hardwareReset ? mock.resetDeviceState : undefined,
    };
  },
}));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: ({ en }: { en: string }) => en }));
vi.mock('@/hooks/useT', () => ({ useT: () => translate }));
vi.mock('@/components/AppLink', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => createElement('a', { href }, children),
}));
function translate(_zh: string, en: string) { return en; }
vi.mock('@/app/[lang]/timer/_lib/bluetooth/scramble_fixup', () => ({ fixupScramble: vi.fn() }));
vi.mock('@/app/[lang]/timer/_lib/sound', () => ({ play: vi.fn(), playInspectionBeep: vi.fn(), warmupSound: vi.fn() }));
vi.mock('@/lib/use-web-reconstruct-host', () => ({ useWebReconstructHost: () => ({ localize: ({ en }: { en: string }) => en }) }));
vi.mock('@/components/competitions/CompetitionReconstruction', async original => ({
  ...await original<typeof import('@/components/competitions/CompetitionReconstruction')>(),
  preloadCompetitionReconstruction: vi.fn(), replaySolve: () => null,
}));

let host: HTMLDivElement;
let root: Root;
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('matchMedia', (media: string) => ({
    media, matches: media.includes('prefers-reduced-motion'), addEventListener() {}, removeEventListener() {},
  }));
  localStorage.clear();
  mock.arenaPhase.mockResolvedValue({});
  mock.duelPhase.mockResolvedValue({});
  mock.device.facelets = null;
  mock.device.hardwareReset = false;
  mock.connect.mockReset().mockImplementation(async () => { publishDevice(SOLVED_SMART_CUBE_FACELETS); });
  mock.disconnect.mockReset().mockImplementation(() => publishDevice(null));
  mock.resetState.mockReset().mockImplementation(() => publishDevice(SOLVED_SMART_CUBE_FACELETS));
  mock.resetDeviceState.mockReset().mockImplementation(async () => { publishDevice(SOLVED_SMART_CUBE_FACELETS); });
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  setInstalledBleBridge(null);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const issued = '2026-11-26T12:00:00.000Z';
function Reload({ duel, inspected, settled = false }: { duel: boolean; inspected: boolean; settled?: boolean }) {
  const cube = useCompetitionCube({
    id: 'seat', duel, smart: true, roomId: null, credentials: null, roundNumber: 2,
    round: { number: 2, issued, scramble: 'R U', inspectAt: inspected ? '2026-11-26T12:00:20.000Z' : null },
    offset: Date.parse(issued), settled, refresh: mock.refresh,
  });
  return createElement('output', null, cube.phase?.kind === 'finished' ? cube.phase.reason : cube.phase?.kind);
}

const competition = { id: 'competition', titleEn: 'Cube challenge', titleZh: '魔方赛' } as OnlineCompetition;
const credentials = { playerId: 'player01', playerToken: 'test-token' };

function DeviceProbe({ stage = 'idle', scramble, live = false, replay }: {
  stage?: Readout['stage']; scramble?: string; live?: boolean; replay?: CompetitionStageReplaySource;
}) {
  // Issue this round at mount. A long-lived test worker may already be past the scramble deadline.
  const [offset] = useState(() => Date.parse(issued) - performance.now());
  const cube = useCompetitionCube({
    id: 'seat', duel: live, smart: true, roomId: live ? 'match' : null, credentials: live ? credentials : null, roundNumber: 2,
    round: scramble ? { number: 2, issued, scramble, inspectAt: null } : null,
    offset, settled: false, refresh: mock.refresh,
  });
  return createElement(Fragment, null,
    createElement(ArenaTop, { competition, project: '333', round: '2', cube, status: null,
      allowDeviceCalibration: canResetCompetitionCube(stage, cube.phase?.kind) }),
    createElement(ArenaLocalCube, { cube, project: '333', scramble: scramble ?? '', replay }),
    scramble && createElement(TimerScrambleStrip, {
      scramble, hint: cube.guidance.hint, match: cube.guidance.match, correctionActive: cube.guidance.correctionActive,
      copiedLabel: 'Copied', verificationLabels: { copiedCorrection: 'Correction copied' },
    }),
    createElement('output', { 'data-phase': cube.phase?.kind, 'data-view-resets': cube.calibration,
      'data-correction': cube.guidance.correctionActive }, cube.moves),
  );
}

const modal = () => document.querySelector('.bluetooth-modal');
const modalButton = (label: string) => [...modal()?.querySelectorAll('button') ?? []].find(button => button.textContent?.trim() === label);
const click = async (element: HTMLElement) => act(async () => element.click());
const openArenaDevice = async () => {
  await import('@/components/BluetoothModal');
  await click(host.querySelector<HTMLButtonElement>('.competition-arena-device')!);
  await vi.waitFor(() => expect(modal()).not.toBeNull());
};

class LiveSocket extends EventTarget {
  static OPEN = 1;
  static current: LiveSocket;
  readyState = LiveSocket.OPEN;
  sent: Record<string, unknown>[] = [];
  constructor() { super(); LiveSocket.current = this; }
  send(text: string) { this.sent.push(JSON.parse(text)); }
  close() { this.readyState = 3; }
  ready() {
    this.dispatchEvent(new Event('open'));
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ type: 'ready', version: 1 }) }));
  }
}

describe('competition arena acceptance', () => {
  it.each([
    ['idle', undefined, true],
    ['resting', 'finished', true],
    ['scrambling', 'scrambling', true],
    ['finished', 'finished', true],
    ['confirming', 'scrambling', false],
    ['inspecting', undefined, false],
    ['running', 'finished', false],
    ['idle', 'confirming', false],
    ['scrambling', 'inspecting', false],
    ['finished', 'running', false],
  ] as const)('gates device resets in UI stage %s with local phase %s', (stage, phase, expected) => {
    expect(canResetCompetitionCube(stage, phase)).toBe(expected);
  });

  it.each(['idle', 'scrambling'] as const)('dismisses the connected device panel on a live turn in %s', async stage => {
    await act(async () => {
      publishDevice(SOLVED_SMART_CUBE_FACELETS);
      root.render(createElement(DeviceProbe, { stage, scramble: stage === 'scrambling' ? 'R U' : undefined }));
    });
    await openArenaDevice();
    await act(async () => mock.device.onMove?.('R', performance.now(), SOLVED_SMART_CUBE_FACELETS, { futureHistory: true }));
    expect(modal()).not.toBeNull();

    await act(async () => publishDevice(smartCubeTargetFacelets('R')!, 'R'));
    expect(modal()).toBeNull();
    expect(mock.disconnect).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(host.querySelector('.competition-arena-device'));
  });

  it.each([
    ['idle', true],
    ['scrambling', true],
    ['finished', false],
  ] as const)('uses the timer modal in %s (hardware reset=%s)', async (stage, hardwareReset) => {
    mock.device.hardwareReset = hardwareReset;
    publishDevice(SOLVED_SMART_CUBE_FACELETS);
    await act(async () => root.render(createElement(DeviceProbe, { stage })));
    await openArenaDevice();
    expect(modalButton('Disconnect')).toBeTruthy();
    expect(modalButton('Connect next')).toBeUndefined();
    await click(modalButton('Reset')!);
    expect(mock.resetDeviceState).toHaveBeenCalledTimes(hardwareReset ? 1 : 0);
    expect(mock.resetState).toHaveBeenCalledTimes(hardwareReset ? 0 : 1);
    expect(host.querySelector('output')?.getAttribute('data-view-resets')).toBe('1');
    expect(modal()?.textContent).toContain('State reset');

    for (const blocked of ['confirming', 'inspecting', 'running'] as const) {
      await act(async () => root.render(createElement(DeviceProbe, { stage: blocked })));
      expect(modalButton('Reset')).toBeUndefined();
      expect(modalButton('Disconnect')).toBeTruthy();
    }
  });

  it('keeps the shared hardware write failure feedback', async () => {
    mock.device.hardwareReset = true;
    mock.resetDeviceState.mockImplementationOnce(async () => {
      publishDevice(SOLVED_SMART_CUBE_FACELETS);
      throw new Error('Device write failed');
    });
    publishDevice(SOLVED_SMART_CUBE_FACELETS);
    await act(async () => root.render(createElement(DeviceProbe)));
    await openArenaDevice();
    await click(modalButton('Reset')!);
    expect(modal()?.textContent).toContain('Software state was reset, but writing to the device failed.');
    expect(host.querySelector('output')?.getAttribute('data-view-resets')).toBe('1');
  });

  it('restarts the scramble and sends a solved snapshot without adding a turn or starting telemetry', async () => {
    vi.stubGlobal('WebSocket', LiveSocket);
    mock.device.hardwareReset = true;
    publishDevice(SOLVED_SMART_CUBE_FACELETS);
    await act(async () => root.render(createElement(DeviceProbe, { stage: 'scrambling', scramble: 'R U', live: true })));
    const socket = LiveSocket.current;
    await act(async () => socket.ready());
    await vi.waitFor(() => expect(host.querySelector('[data-hint="current"]')?.textContent).toBe('R'));
    const wrong = smartCubeTargetFacelets('F')!;
    await act(async () => publishDevice(wrong, 'F'));
    await vi.waitFor(() => {
      expect(host.querySelector('[data-preview="3d"]')?.getAttribute('data-facelets')).toBe(wrong);
      expect(host.querySelector('output')?.getAttribute('data-correction')).toBe('true');
      expect(host.querySelector('[data-hint="correction"]')?.textContent).toBe("F'");
    });
    expect(socket.sent.at(-1)).toMatchObject({ type: 'move', round: 2, seq: 1, move: 'F' });

    await openArenaDevice();
    await click(modalButton('Reset')!);
    expect(host.querySelector('[data-preview="3d"]')?.getAttribute('data-facelets')).toBe(SOLVED_SMART_CUBE_FACELETS);
    expect(socket.sent.at(-1)).toMatchObject({ type: 'snapshot', round: 2, seq: 1, facelets: SOLVED_SMART_CUBE_FACELETS });
    expect(host.querySelector('output')?.getAttribute('data-correction')).toBe('false');
    expect(host.querySelector('[data-hint="current"]')?.textContent).toBe('R');
    expect(host.querySelector('[data-hint="correction"], [data-hint="done"]')).toBeNull();

    // Device calibration can republish snapshots without a turn event.
    await act(async () => publishDevice(smartCubeTargetFacelets('R U')!));
    await act(async () => publishDevice(SOLVED_SMART_CUBE_FACELETS));
    expect(host.querySelector('output')?.getAttribute('data-phase')).toBe('scrambling');
    expect(host.querySelector('output')?.textContent).toBe('0');
    expect(mock.duelPhase).not.toHaveBeenCalled();
    expect(mock.start).not.toHaveBeenCalled();
    expect(mock.report).not.toHaveBeenCalled();
    expect(socket.sent.filter(packet => packet.type === 'move')).toHaveLength(1);

    await act(async () => publishDevice(smartCubeTargetFacelets('R')!, 'R'));
    await openArenaDevice();
    await act(async () => {
      publishDevice(smartCubeTargetFacelets('R U')!, 'U');
      // The state machine advances on the same turn, before React commits the new stage.
      modalButton('Reset')!.click();
    });
    expect(host.querySelector('output')?.getAttribute('data-phase')).toBe('confirming');
    expect(modalButton('Reset')).toBeUndefined();
    expect(mock.resetDeviceState).toHaveBeenCalledOnce();
  });

  it('closes a successful preflight connection and reopens the same device for reset or disconnection', async () => {
    setInstalledBleBridge(window.location.origin);
    mock.device.hardwareReset = true;
    await act(async () => root.render(createElement(CompetitionPreflight, { mode: 'self_service', device: 'smart' })));
    const device = host.querySelector<HTMLButtonElement>('.competition-preflight-row button')!;
    expect(device.textContent).toBe('Connect smart cube');
    await click(device);
    await vi.waitFor(() => {
      expect(device.textContent).toBe('GAN16ui');
      expect(modal()).toBeNull();
    });
    await click(device);
    await vi.waitFor(() => expect(modalButton('Reset')).toBeTruthy());
    await click(modalButton('Reset')!);
    expect(mock.resetDeviceState).toHaveBeenCalledOnce();
    expect(mock.connect).toHaveBeenCalledOnce();
    expect(mock.disconnect).not.toHaveBeenCalled();
    await click(modalButton('Disconnect')!);
    expect(mock.disconnect).toHaveBeenCalledOnce();
    expect(modal()).toBeNull();
    expect(device.textContent).toBe('Connect smart cube');
  });

  it.each([false, true])('automatically reports DNF for an interrupted run on reload (duel=%s)', async duel => {
    await act(async () => root.render(createElement(Reload, { duel, inspected: true })));
    const phase = duel ? mock.duelPhase : mock.arenaPhase;
    expect(phase).toHaveBeenCalledExactlyOnceWith('seat', 2, 'disconnected', expect.any(String), undefined);
    expect(mock.start).not.toHaveBeenCalled();
    expect(mock.refresh).toHaveBeenCalledOnce();
    expect(host.textContent).toBe('disconnected');
  });

  it('retries reload settlement with the same key and leaves a settled run alone', async () => {
    vi.useFakeTimers();
    mock.arenaPhase.mockRejectedValueOnce(new Error('offline'));
    await act(async () => root.render(createElement(Reload, { duel: false, inspected: true })));
    await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
    expect(mock.arenaPhase).toHaveBeenCalledTimes(2);
    expect(mock.arenaPhase.mock.calls[1]).toEqual(mock.arenaPhase.mock.calls[0]);
    await act(async () => root.render(createElement(Reload, { key: 'settled', duel: false, inspected: true, settled: true })));
    expect(mock.arenaPhase).toHaveBeenCalledTimes(2);
  });

  it('resends a saved finish report when the page reloads during submission', async () => {
    const report = { serverIssuedAt: issued, durationMs: 1000 };
    localStorage.setItem(`competition-arena-report:seat:2:${issued}`, JSON.stringify({ startKey: 'start-key', pending: { key: 'report-key', report } }));
    mock.start.mockResolvedValueOnce({ runId: 'run' });
    mock.report.mockResolvedValueOnce({ status: 'device_reported' });
    await act(async () => root.render(createElement(Reload, { duel: false, inspected: true })));
    expect(mock.report).toHaveBeenCalledExactlyOnceWith('seat', false, 2, { ...report, runId: 'run' }, 'report-key');
    expect(mock.arenaPhase).not.toHaveBeenCalled();
  });

  it.each([
    { label: 'rejects connections without a Bluetooth transport', installed: false, expectedCalls: 0 },
    { label: 'uses the installed bridge without Web Bluetooth', installed: true, expectedCalls: 1 },
  ])('$label', async ({ installed, expectedCalls }) => {
    expect(navigator.bluetooth?.requestDevice).toBeUndefined();
    if (installed) setInstalledBleBridge(window.location.origin);
    function Connect() {
      const cube = useCompetitionCube({
        id: 'seat', duel: false, smart: true, roomId: null, credentials: null, roundNumber: 1,
        round: null, offset: 0, settled: true, refresh: mock.refresh,
      });
      return createElement('button', { onClick: () => cube.openDevice(true) },
        cube.deviceOpen ? 'Connection panel' : 'Connect');
    }
    await act(async () => root.render(createElement(Connect)));
    await act(async () => host.querySelector('button')!.click());
    expect(host.textContent).toBe('Connection panel');
    expect(mock.connect).toHaveBeenCalledTimes(expectedCalls);
    expect(mock.arenaPhase).not.toHaveBeenCalled();
  });

  it('keeps the device panel open until the new cube selection is remembered', async () => {
    vi.stubGlobal('navigator', { bluetooth: { requestDevice: vi.fn() } });
    const finish = Promise.withResolvers<void>();
    mock.connect.mockImplementationOnce(async (pick?: Parameters<ReturnType<typeof useBluetoothCube>['connect']>[0]) => {
      publishDevice(SOLVED_SMART_CUBE_FACELETS);
      await finish.promise;
      pick?.onDeviceConnected?.('new-cube');
    });
    function Connect() {
      const cube = useCompetitionCube({
        id: 'weekly', duel: false, smart: true, roomId: null, credentials: null, roundNumber: 1,
        round: null, offset: 0, settled: true, refresh: mock.refresh, rememberDevice: true,
      });
      return createElement('button', { onClick: () => cube.openDevice(true, true) }, cube.deviceOpen ? 'Panel open' : 'Panel closed');
    }
    await act(async () => root.render(createElement(Connect)));
    await click(host.querySelector('button')!);
    expect(host.textContent).toBe('Panel open');
    await act(async () => finish.resolve());
    expect(host.textContent).toBe('Panel closed');
    expect(localStorage.getItem('cuberoot.timer.lastCubeDeviceId')).toBe('new-cube');
    expect(mock.disconnect).not.toHaveBeenCalled();
  });

  it('preserves a live weekly attempt when effects rerun and submits only a genuine disconnect', async () => {
    const transport = {
      firstTurnRequired: true, keepScrambleUntilAligned: true, retainInterrupted: true,
      start: vi.fn().mockResolvedValue({ runId: 'weekly-run' }),
      phase: vi.fn().mockResolvedValue({}),
      report: vi.fn(),
    };
    const issuedAt = new Date(Date.now() - 1000).toISOString();
    const offset = Date.now() - performance.now();
    function WeeklyProbe({ inspectAt }: { inspectAt: string | null }) {
      const cube = useCompetitionCube({
        id: 'weekly', duel: false, smart: true, roomId: null, credentials: null, roundNumber: 1,
        round: { number: 1, issued: issuedAt, scramble: 'R U', inspectAt },
        settled: false, offset, refresh: mock.refresh, transport,
      });
      return createElement('output', null, cube.interrupted ? 'interrupted' : cube.phase?.kind);
    }
    const render = (mode: 'visible' | 'hidden', inspectAt: string | null) =>
      act(async () => root.render(createElement(Activity, { mode, children: createElement(WeeklyProbe, { inspectAt }) })));
    await render('visible', null);
    await act(async () => publishDevice(smartCubeTargetFacelets('R U')!, 'U'));
    expect(host.textContent).toBe('confirming');
    expect(transport.start).toHaveBeenCalledOnce();

    const inspectAt = new Date().toISOString();
    await render('hidden', inspectAt);
    await render('visible', inspectAt);
    expect(host.textContent).toBe('confirming');
    expect(transport.start).toHaveBeenCalledOnce();
    expect(transport.phase).not.toHaveBeenCalled();

    await act(async () => {
      mock.device.onConnectionEvent?.({ kind: 'disconnected', reason: 'gatt-lost' });
      publishDevice(null);
    });
    expect(host.textContent).toBe('finished');
    expect(transport.phase).toHaveBeenCalledExactlyOnceWith('disconnected', expect.any(String), undefined, undefined, undefined);
  });

  it('toggles replay after a full forward and reverse gesture and ignores old packets and the next scramble', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', (media: string) => ({
      media, matches: false, addEventListener() {}, removeEventListener() {},
    }));
    const deadline = performance.now() + 15_000;
    const replay = {
      key: 'attempt', number: 1, nextAt: deadline,
      solve: { id: 'replay', scramble: 'R', event: '333' as const, ts: 0, timeMs: 3000,
        penalty: 'ok' as const, moves: [{ m: "R'", ts: 2900 }] },
    };
    await act(async () => {
      publishDevice(SOLVED_SMART_CUBE_FACELETS);
      root.render(createElement(DeviceProbe, { replay }));
    });
    const isOpen = () => !!document.querySelector('.timer-solve-detail-modal--bounded');
    const emit = async (turns: Array<[string, number, boolean?]>) => act(async () => {
      for (const [move, at, futureHistory] of turns) {
        mock.device.onMove?.(move, at, SOLVED_SMART_CUBE_FACELETS, futureHistory ? { futureHistory: true } : undefined);
      }
    });

    const gesture = (right: string, up: string, at: number): Array<[string, number]> =>
      [right, up, right + "'", up + "'", up, right, up + "'", right + "'"].map((move, index) => [move, at + index * 50]);

    expect(isOpen()).toBe(false);
    await emit([['B', 10], ["F'", 20], ['U2', 30], ['L', 40], ["L'", 1050]]);
    expect(isOpen()).toBe(false);
    await emit([['D', 1060], ["D'", 1100, true]]);
    expect(isOpen()).toBe(false);
    await emit(gesture('R', 'U', 1200));
    expect(isOpen()).toBe(true);
    await emit(gesture('F', 'U', 1600));
    expect(document.querySelector('.timer-solve-detail-overlay--closing')).toBeTruthy();
    await act(async () => { await vi.advanceTimersByTimeAsync(160); });
    expect(isOpen()).toBe(false);
    await emit(gesture('B', 'U', 2010));
    expect(isOpen()).toBe(true);

    await act(async () => root.render(createElement(DeviceProbe, { scramble: 'U F' })));
    await act(async () => { await vi.advanceTimersByTimeAsync(160); });
    expect(isOpen()).toBe(false);
    await emit(gesture('U', 'F', 2420));
    expect(isOpen()).toBe(false);
  });

  it('closes the replay at the known next-start time even if the next snapshot is late', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media, matches: false, addEventListener() {}, removeEventListener() {},
    }));
    vi.useFakeTimers();
    await import('@cuberoot/timer-ui/reconstruct-report');
    const replay = {
      key: 'attempt-deadline', number: 1, nextAt: performance.now() + 1000,
      solve: { id: 'deadline', scramble: 'R', event: '333' as const, ts: 0, timeMs: 2000,
        penalty: 'ok' as const, moves: [{ m: "R'", ts: 1990 }] },
    };
    await act(async () => {
      publishDevice(SOLVED_SMART_CUBE_FACELETS);
      root.render(createElement(DeviceProbe, { replay }));
    });
    const open = () => document.querySelector('.timer-solve-detail-modal--bounded');
    const turn = () => act(async () => {
      for (const move of ['D', 'L', "D'", "L'", 'L', 'D', "L'", "D'"]) {
        mock.device.onMove?.(move, performance.now(), SOLVED_SMART_CUBE_FACELETS);
      }
    });
    await turn();
    await vi.waitFor(() => expect(open()?.querySelector('[data-replay-countdown] time')?.textContent).toBe('00:01'));
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(document.querySelector('.timer-solve-detail-overlay--closing')).toBeTruthy();
    await act(async () => { await vi.advanceTimersByTimeAsync(160); });
    expect(open()).toBeNull();
    await turn();
    expect(open()).toBeNull();
  });

  it('keeps ordinary seats in 2D and shows a solved 3D placeholder for disconnected smart seats', async () => {
    const disconnected = { cube: { status: { connected: false } } } as ArenaCube;
    await act(async () => root.render(createElement(Fragment, null,
      createElement(ArenaLocalCube, { project: '444', scramble: 'Rw U' }),
      createElement(ArenaLocalCube, { cube: disconnected, project: '333', scramble: 'R U' }),
      createElement(ArenaRemoteCube, { project: '333', scramble: 'U F', smart: true }),
      createElement(ArenaRemoteCube, { project: '333', scramble: 'F R',
        remote: { playerId: 'peer', round: 1, connected: true, smart: false,
          syncing: false, seq: 0, facelets: null, moves: [], algAnchored: false, updatedAt: 0 } }),
    )));
    expect([...host.querySelectorAll('[data-preview="2D"]')].map(net => [net.getAttribute('data-event'), net.textContent]))
      .toEqual([['444', 'Rw U'], ['333', 'solved']]);
    await vi.waitFor(() => expect(host.querySelectorAll('[data-disconnected="true"] [data-preview="3d"]')).toHaveLength(2));
    expect([...host.querySelectorAll('[data-preview="3d"]')].map(cube => cube.getAttribute('data-facelets')))
      .toEqual([SOLVED_SMART_CUBE_FACELETS, SOLVED_SMART_CUBE_FACELETS]);
    expect(host.querySelector('.competition-arena-cube-tools')).toBeNull();
    expect(host.querySelector('canvas')).toBeNull();
  });

  it('keeps a live smart seat visible while the peer is anchoring and shows ordinary opponent phases', async () => {
    const liveSource = { getSnapshot: () => ({ moves: ['R'], algAnchored: false }), subscribe: vi.fn(() => () => {}) };
    const remote = { playerId: 'peer', round: 2, connected: true, smart: true, syncing: true, seq: 1,
      facelets: SOLVED_SMART_CUBE_FACELETS, moves: ['R'], algAnchored: false, updatedAt: 0,
      liveSource };
    const draw = (stage: 'scrambling' | 'inspecting' | 'running' | 'finished') => act(async () => root.render(createElement(Fragment, null,
      createElement(ArenaRemoteCube, { project: '333', scramble: 'R U', smart: true, remote }),
      createElement(ArenaRemoteCube, { project: '333', scramble: 'R U', stage, hasPenalty: stage === 'finished' }),
    )));
    await draw('scrambling');
    await vi.waitFor(() => expect(host.querySelector('[data-preview="3d"]')).not.toBeNull());
    expect(host.querySelector('[data-disconnected]')).toBeNull();
    expect(host.querySelector('[data-preview="2D"]')?.textContent).toBe('R U');
    await draw('inspecting');
    expect(host.querySelector('[data-preview="2D"]')?.textContent).toBe('solved');
    await draw('running');
    expect(host.querySelector('[role="status"]')?.textContent).toMatch(/Solving|对手复原中/);
    await draw('finished');
    expect(host.querySelector('[role="status"]')?.textContent).toBe('DNF');
    expect(host.querySelector('[data-preview="2D"]')?.textContent).toBe('solved');
  });

  it('closes the mobile leaderboard on outside pointer down and on both timing transitions', async () => {
    const draw = (stage: 'scrambling' | 'inspecting' | 'running') =>
      createElement(ArenaBoardToggle, { stage, summary: 'Live standings', children: createElement('p', null, 'Standings') });
    await act(async () => root.render(draw('scrambling')));
    const drawer = host.querySelector('details')!;
    drawer.open = true;
    drawer.querySelector('p')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(drawer.open).toBe(true);
    host.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(drawer.open).toBe(false);
    for (const stage of ['inspecting', 'running'] as const) {
      drawer.open = true;
      await act(async () => root.render(draw(stage)));
      expect(drawer.open).toBe(false);
    }
  });

  it('uses the completed-round average and a deterministic tie break for pending seats', () => {
    const player = (id: string, scores: number[]): CompetitionArenaPlayer => ({
      id, name: 'Same name', wcaId: null, countryCode: null,
      attempts: scores.map((centiseconds, i) => ({ attemptNumber: i + 1, centiseconds, penalty: 'none',
        inspectAt: null, solveAt: null, dnfReason: null, replay: false })),
    });
    const field = [player('d', [800, 2000]), player('c', [1000, 1100]), player('b', [1000, 1100]), player('a', [5000, 5000, 999])];
    const order = (items: CompetitionArenaPlayer[]) => rankArena(items, 3, '333').map(row => row.player.id);
    expect(order(field)).toEqual(['a', 'b', 'c', 'd']);
    expect(order([...field].reverse())).toEqual(order(field));
  });
});
