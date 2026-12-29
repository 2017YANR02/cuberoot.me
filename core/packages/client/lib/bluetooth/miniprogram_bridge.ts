import {
  SMART_CUBE_RELAY_PATH,
  isSmartCubeRelayReady,
  isSmartCubeRelayPayload,
  type SmartCubeRelayEvent,
  type SmartCubeRelayHello,
} from '@cuberoot/shared/smart-cube/relay';
import { websocketApiUrl } from '@/lib/api-base';
import {
  confirmMiniProgramEnvironment,
  getInstalledMiniProgramNavigationApi,
  isMiniProgramWebView,
  loadMiniProgramNavigationApi,
  mayUseMiniProgramBridge,
  type MiniProgramNavigationApi,
} from '@/lib/miniprogram-bridge';
import type { CubeMoveMetadata } from './driver';

export { isMiniProgramWebView, mayUseMiniProgramBridge };

export interface MiniProgramCubeBridgeCallbacks {
  onTimer?(event: import('@cuberoot/shared/timer/external/types').ExternalTimerEvent): void;
  onBattery(level: number): void;
  onGyro(
    quaternion: { w: number; x: number; y: number; z: number },
    velocity?: { x: number; y: number; z: number },
  ): void;
  onMove(move: string, deviceTs?: number, metadata?: CubeMoveMetadata, calibration?: boolean): void;
  onState(facelets: string, calibration?: boolean): void;
  onStatus(status: Extract<SmartCubeRelayEvent, { type: 'status' }>): void;
}

export interface MiniProgramCubeBridgeConnection {
  readonly brand: string;
  readonly deviceName: string;
  readonly hasGyro: boolean;
  resetDeviceState?: () => Promise<void>;
  activate(): void;
  disconnect(): void;
}

const CONNECT_TIMEOUT_MS = 45_000;
const RECONNECT_DELAYS_MS = [250, 500, 1_000, 2_000, 4_000] as const;
const REPLAY_TIMEOUT_MS = 5_000;

function randomRelayToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function connectMiniProgramCubeBridge(
  callbacks: MiniProgramCubeBridgeCallbacks,
  deviceMode?: 'bluetooth-timer' | 'stackmat',
  signal?: AbortSignal,
): Promise<MiniProgramCubeBridgeConnection> {
  if (!mayUseMiniProgramBridge()) throw new Error('NOT_MINIPROGRAM_WEBVIEW');
  const loadedMiniProgramApi = getInstalledMiniProgramNavigationApi()
    ?? await loadMiniProgramNavigationApi();
  if (!loadedMiniProgramApi) throw new Error('MINIPROGRAM_BRIDGE_UNAVAILABLE');
  const miniProgramApi: MiniProgramNavigationApi = loadedMiniProgramApi;
  if (!isMiniProgramWebView() && !(await confirmMiniProgramEnvironment(miniProgramApi))) {
    throw new Error('NOT_MINIPROGRAM_WEBVIEW');
  }

  const token = randomRelayToken();
  let socket: WebSocket | null = null;
  let active = true;
  let activated = false;
  let settled = false;
  let navigated = false;
  let reconnectAttempt = 0;
  let reconnectTimer: number | null = null;
  let replayTimer: number | null = null;
  let lastMoveSeq = 0;
  let connectedStatus: Extract<SmartCubeRelayEvent, { type: 'status' }> | null = null;
  let resetPending: { id: string; finish(error?: Error): void } | null = null;
  const resetDeviceState = (): Promise<void> => {
    if (!active || !connectedStatus?.canResetDevice || socket?.readyState !== WebSocket.OPEN)
      return Promise.reject(new Error('Device calibration unavailable'));
    if (resetPending) return Promise.reject(new Error('Device calibration already in progress'));
    return new Promise<void>((resolve, reject) => {
      const id = randomRelayToken();
      const timer = setTimeout(() => task.finish(new Error('Device calibration timed out')), 8000);
      const task = { id, finish(error?: Error) {
        if (resetPending !== task) return;
        resetPending = null; clearTimeout(timer);
        if (error) reject(error); else resolve();
      } };
      resetPending = task;
      try { socket!.send(JSON.stringify({ type: 'command', command: 'reset-device', requestId: id })); }
      catch { task.finish(new Error('Device calibration relay unavailable')); }
    });
  };
  const pendingEvents: SmartCubeRelayEvent[] = [];
  let finish: (connection: MiniProgramCubeBridgeConnection) => void = () => {};
  let fail: (error: Error) => void = () => {};

  const dispatch = (payload: SmartCubeRelayEvent): void => {
    if (payload.type === 'command-result') return;
    if (payload.type === 'move') {
      const metadata = payload.futureHistory === undefined
        ? undefined
        : { futureHistory: payload.futureHistory };
      callbacks.onMove(payload.move, payload.deviceTs, metadata, payload.calibration);
    }
    else if (payload.type === 'state') callbacks.onState(payload.facelets, payload.calibration);
    else if (payload.type === 'battery') callbacks.onBattery(payload.level);
    else if (payload.type === 'gyro') callbacks.onGyro(payload.quaternion, payload.velocity);
    else if (payload.type === 'timer') callbacks.onTimer?.(payload.event);
    else callbacks.onStatus(payload);
  };

  const queueOrDispatch = (payload: SmartCubeRelayEvent): void => {
    if (activated) dispatch(payload);
    else pendingEvents.push(payload);
  };

  const clearRelayTimers = (): void => {
    if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
    if (replayTimer !== null) window.clearTimeout(replayTimer);
    reconnectTimer = null;
    replayTimer = null;
  };

  const close = (notifySource: boolean): void => {
    if (!active) return;
    active = false;
    resetPending?.finish(new Error('Cube disconnected'));
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
    clearRelayTimers();
    const currentSocket = socket;
    socket = null;
    if (notifySource && currentSocket?.readyState === WebSocket.OPEN) {
      try {
        currentSocket.send(JSON.stringify({ type: 'command', command: 'disconnect' }));
      } catch {
        // The relay is already unavailable, so the native source will close itself.
      }
    }
    currentSocket?.close(1000, 'timer bridge closed');
  };

  const connectionPromise = new Promise<MiniProgramCubeBridgeConnection>((resolve, reject) => {
    finish = resolve;
    fail = reject;
  });

  const terminateRelay = (): void => {
    if (!active) return;
    close(false);
    queueOrDispatch({ type: 'status', phase: 'disconnected' });
  };

  const scheduleReconnect = (): void => {
    if (!active || !settled || !connectedStatus || reconnectTimer !== null) return;
    if (reconnectAttempt >= RECONNECT_DELAYS_MS.length) {
      terminateRelay();
      return;
    }
    const delay = RECONNECT_DELAYS_MS[reconnectAttempt++];
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      openSocket(true);
    }, delay);
  };

  const handlePayload = (payload: SmartCubeRelayEvent): void => {
    if (payload.type === 'command-result') {
      if (resetPending?.id === payload.requestId) resetPending.finish(payload.ok ? undefined : new Error(payload.error || 'Device calibration failed'));
      return;
    }
    if (payload.type === 'status' && (payload.phase === 'disconnected' || payload.phase === 'error')) resetPending?.finish(new Error('Cube disconnected'));
    if (payload.type === 'move' || payload.type === 'timer' || (payload.type === 'state' && payload.calibration === true)) {
      if (payload.relaySeq === undefined || payload.relaySeq > lastMoveSeq + 1) {
        terminateRelay();
        return;
      }
      if (payload.relaySeq <= lastMoveSeq) return;
      lastMoveSeq = payload.relaySeq;
    }
    if (payload.type === 'status') {
      if (!deviceMode && payload.phase === 'disconnected' && !settled) {
        abort();
        return;
      }
      if (payload.phase === 'error' && !settled) {
        settled = true;
        close(false);
        fail(new Error(payload.error || 'MINIPROGRAM_CUBE_CONNECT_FAILED'));
        return;
      }
      queueOrDispatch(payload);
      if (payload.phase === 'connected' && !settled) {
        settled = true;
        connectedStatus = payload;
        clearTimeout(timeout);
        finish({
          brand: payload.brand ?? 'unknown',
          deviceName: payload.deviceName ?? '智能魔方',
          hasGyro: payload.hasGyro === true,
          resetDeviceState: payload.canResetDevice ? resetDeviceState : undefined,
          activate: () => {
            if (activated) return;
            activated = true;
            for (const pending of pendingEvents.splice(0)) dispatch(pending);
          },
          disconnect: () => close(true),
        });
      }
      return;
    }
    queueOrDispatch(payload);
  };

  function openSocket(isReconnect: boolean): void {
    if (!active) return;
    const nextSocket = new WebSocket(websocketApiUrl(SMART_CUBE_RELAY_PATH));
    socket = nextSocket;

    nextSocket.addEventListener('open', () => {
      if (!active || socket !== nextSocket) return;
      const hello: SmartCubeRelayHello = {
        type: 'hello', role: 'sink', token, lastMoveSeq,
      };
      try {
        nextSocket.send(JSON.stringify(hello));
      } catch {
        nextSocket.close(1011, 'relay hello failed');
        if (!settled) {
          settled = true;
          close(false);
          fail(new Error('MINIPROGRAM_CUBE_RELAY_UNAVAILABLE'));
        } else {
          scheduleReconnect();
        }
        return;
      }
      if (isReconnect) {
        replayTimer = window.setTimeout(() => {
          replayTimer = null;
          if (socket === nextSocket) {
            nextSocket.close(1012, 'relay replay timeout');
            scheduleReconnect();
          }
        }, REPLAY_TIMEOUT_MS);
      }
    });

    nextSocket.addEventListener('message', (event) => {
      if (!active || socket !== nextSocket || typeof event.data !== 'string') return;
      let payload: unknown;
      try {
        payload = JSON.parse(event.data) as unknown;
      } catch {
        return;
      }
      if (isSmartCubeRelayReady(payload)) {
        if (payload.role !== 'sink' || payload.lastMoveSeq !== lastMoveSeq) {
          terminateRelay();
          return;
        }
        reconnectAttempt = 0;
        if (replayTimer !== null) window.clearTimeout(replayTimer);
        replayTimer = null;
        if (isReconnect || navigated) return;
        navigated = true;
        try {
          miniProgramApi.navigateTo({
            url: deviceMode
              ? `/pages/external-timer/index?mode=${deviceMode}&token=${encodeURIComponent(token)}`
              : `/pages/smart-cube/index?token=${encodeURIComponent(token)}`,
            fail: () => {
              if (settled) return;
              settled = true;
              close(false);
              fail(new Error('MINIPROGRAM_SMART_CUBE_PAGE_UNAVAILABLE'));
            },
          });
        } catch {
          if (settled) return;
          settled = true;
          close(false);
          fail(new Error('MINIPROGRAM_SMART_CUBE_PAGE_UNAVAILABLE'));
        }
        return;
      }
      if (!isSmartCubeRelayPayload(payload) || payload.type === 'command') return;
      handlePayload(payload);
    });

    nextSocket.addEventListener('error', () => {
      if (!active || socket !== nextSocket || settled) return;
      settled = true;
      close(false);
      fail(new Error('MINIPROGRAM_CUBE_RELAY_UNAVAILABLE'));
    });

    nextSocket.addEventListener('close', (event) => {
      if (!active || socket !== nextSocket) return;
      socket = null;
      resetPending?.finish(new Error('Device calibration relay disconnected'));
      if (replayTimer !== null) window.clearTimeout(replayTimer);
      replayTimer = null;
      if (!settled) {
        settled = true;
        close(false);
        fail(new Error('MINIPROGRAM_CUBE_RELAY_CLOSED'));
      } else {
        const closeEvent = event as CloseEvent;
        if (closeEvent.reason === 'relay replay unavailable') {
          terminateRelay();
          return;
        }
        scheduleReconnect();
      }
    });
  }

  const timeout = window.setTimeout(() => {
    if (settled) return;
    settled = true;
    close(true);
    fail(new Error('MINIPROGRAM_CUBE_CONNECT_TIMEOUT'));
  }, deviceMode ? 120_000 : CONNECT_TIMEOUT_MS);

  const abort = (): void => { close(true); if (!settled) { settled = true; fail(new Error('TIMER_CONNECTION_CANCELLED')); } };
  if (signal?.aborted) abort();
  else { signal?.addEventListener('abort', abort, { once: true }); openSocket(false); }
  return connectionPromise;
}
