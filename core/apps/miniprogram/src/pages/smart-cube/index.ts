import { applyNativeAppearance } from '../../lib/appearance';
import {
  getSmartCubeSession,
  type SmartCubeSessionSnapshot,
} from '../../lib/smart-cube/session';
import { miniProgramApi, isDouyinMiniProgram } from '../../lib/platform';
import { tr } from '../../lib/i18n';
import { getStoredSessionSnapshot } from '../../lib/auth';
import { openRequiredSessionLogin } from '../../lib/required-session';

const SIMULATOR_MOVES = ['U', "U'", 'R', "R'", 'F', "F'", 'D', "D'", 'L', "L'", 'B', "B'"];
const RETURN_UNLOCK_MS = 1200;

interface SmartCubePageData extends SmartCubeSessionSnapshot {
  appearanceStyle: string;
  busy: boolean;
  copy: ReturnType<typeof createSmartCubeCopy>;
  simulator: boolean;
  simulatorMoves: string[];
}

function createSmartCubeCopy() { return {
  battery: tr({ en: 'Battery', zh: '电量' }),
  connected: tr({ en: 'Connected to', zh: '已连接' }),
  connecting: tr({ en: 'Connecting to', zh: '正在连接' }),
  chooseDevice: tr({ en: 'Choose a smart cube', zh: '请选择要连接的智能魔方' }),
  disconnected: tr({ en: 'Connection lost', zh: '连接已断开' }),
  disconnect: tr({ en: 'Disconnect', zh: '断开连接' }),
  failed: tr({ en: 'Connection failed. Try again.', zh: '连接失败，请重试' }),
  latestMove: tr({ en: 'Latest move', zh: '最近动作' }),
  preparing: tr({ en: 'Preparing connection…', zh: '正在准备连接…' }),
  scanEnded: tr({ en: 'Scan finished', zh: '扫描已结束' }),
  rescan: tr({ en: 'Scan again', zh: '重新扫描' }),
  retry: tr({ en: 'Try again', zh: '重试' }),
  returnToTimer: tr({ en: 'Return to timer', zh: '返回计时器' }),
  searching: tr({ en: 'Searching for nearby Bluetooth devices…', zh: '正在搜索附近蓝牙设备…' }),
  simulatorMoves: tr({ en: 'Send simulated moves', zh: '发送仿真动作' }),
  smartCube: tr({ en: 'smart cube', zh: '智能魔方' }),
  title: tr({ en: 'Connect Smart Cube', zh: '连接智能魔方' }),
  wakeCube: tr({ en: 'Turn the cube to wake it up', zh: '请转动魔方将它唤醒' }),
}; }

interface SmartCubePageInstance {
  active?: boolean;
  autoReturnAttempted?: boolean;
  connectionAttempt?: number;
  pairingGeneration?: number;
  latestPhase?: SmartCubeSessionSnapshot['phase'];
  returnUnlockTimer?: ReturnType<typeof setTimeout>;
  returningToTimer?: boolean;
  simulator?: boolean;
  token?: string;
  nativeTimer?: boolean;
  unsubscribe?: () => void;
  setData(data: Partial<SmartCubePageData>): void;
}

function clearReturnUnlockTimer(page: SmartCubePageInstance): void {
  if (page.returnUnlockTimer === undefined) return;
  clearTimeout(page.returnUnlockTimer);
  page.returnUnlockTimer = undefined;
}

function navigateBackToTimer(page: SmartCubePageInstance, force = false): void {
  if (!page.active || (page.returningToTimer && !force)) return;

  clearReturnUnlockTimer(page);
  page.returningToTimer = true;

  const unlock = () => {
    clearReturnUnlockTimer(page);
    if (page.active) page.returningToTimer = false;
  };

  page.returnUnlockTimer = setTimeout(unlock, RETURN_UNLOCK_MS);
  try {
    miniProgramApi().navigateBack({ fail: unlock });
  } catch {
    unlock();
  }
}

async function startConnection(page: SmartCubePageInstance): Promise<void> {
  const attempt = (page.connectionAttempt ?? 0) + 1;
  page.connectionAttempt = attempt;
  try {
    const session = getSmartCubeSession();
    const previous = session.pairingGeneration;
    // Reuse the live relay after a scan; its handshake token is single-use.
    const start = page.nativeTimer || page.latestPhase === 'choosing' ? undefined : session.start(page.token ?? '');
    const generation = session.pairingGeneration;
    // Only a valid new relay has claimed the session before its handshake resolves.
    if (generation !== previous) page.pairingGeneration = generation;
    if (start) await start;
    if (!page.active || page.connectionAttempt !== attempt || generation !== session.pairingGeneration) return;
    page.pairingGeneration = generation;
    if (page.simulator) await session.connect('simulator');
    else await session.scan(page.nativeTimer ? { scanTimeoutMs: 30_000 } : undefined);
    if (
      page.active
      && page.connectionAttempt === attempt
      && (page.token || page.nativeTimer)
      && page.latestPhase === 'connected'
      && !page.autoReturnAttempted
    ) {
      page.autoReturnAttempted = true;
      navigateBackToTimer(page);
    }
  } catch (error) {
    if (!page.active || page.connectionAttempt !== attempt) return;
    page.setData({
      phase: 'error',
      error: error instanceof Error ? error.message : createSmartCubeCopy().failed,
    });
  }
}

async function connectSelectedDevice(page: SmartCubePageInstance, deviceId: string): Promise<void> {
  if (!page.active || !deviceId || page.latestPhase === 'connecting') return;
  const attempt = (page.connectionAttempt ?? 0) + 1;
  page.connectionAttempt = attempt;
  page.autoReturnAttempted = false;
  try {
    await getSmartCubeSession().connectDevice(deviceId);
    if (
      page.active
      && page.connectionAttempt === attempt
      && (page.token || page.nativeTimer)
      && page.latestPhase === 'connected'
      && !page.autoReturnAttempted
    ) {
      page.autoReturnAttempted = true;
      navigateBackToTimer(page);
    }
  } catch (error) {
    if (!page.active || page.connectionAttempt !== attempt) return;
    page.setData({
      phase: 'error',
      error: error instanceof Error ? error.message : createSmartCubeCopy().failed,
      busy: false,
    });
  }
}

Page<SmartCubePageData, WechatMiniprogram.Page.CustomOption>({
  data: {
    phase: 'idle',
    brand: '',
    deviceName: '',
    devices: [],
    battery: null,
    error: '',
    lastMove: '',
    busy: false,
    copy: createSmartCubeCopy(),
    appearanceStyle: '',
    simulator: false,
    simulatorMoves: SIMULATOR_MOVES,
  },

  onLoad(options) {
    const page = this as unknown as SmartCubePageInstance;
    page.nativeTimer = isDouyinMiniProgram() && options.native === '1' && getSmartCubeSession().relayOpen;
    const stored = getStoredSessionSnapshot();
    if (!stored.session && !page.nativeTimer) {
      const token = typeof options.token === 'string' ? options.token : '';
      openRequiredSessionLogin({
        tab: false,
        url: token
          ? `/pages/smart-cube/index?token=${encodeURIComponent(token)}`
          : '/pages/smart-cube/index',
      });
      return;
    }
    page.active = true;
    page.autoReturnAttempted = false;
    page.connectionAttempt = 0;
    page.latestPhase = 'idle';
    page.returningToTimer = false;
    page.token = options.token ?? '';
    try {
      miniProgramApi().setNavigationBarTitle({ title: createSmartCubeCopy().title });
    } catch {
      // The platform title is cosmetic and may be unavailable in test runtimes.
    }
    page.unsubscribe = getSmartCubeSession().subscribe((snapshot) => {
      page.latestPhase = snapshot.phase;
      page.setData({
        ...snapshot,
        busy: snapshot.phase === 'scanning' || snapshot.phase === 'connecting',
      });
    });
    try {
      page.simulator = miniProgramApi().getSystemInfoSync().platform === 'devtools';
    } catch {
      page.simulator = false;
    }
    page.setData({ simulator: page.simulator });
    void startConnection(page);
  },

  refreshLocale() {
    const copy = createSmartCubeCopy();
    this.setData({ copy });
  },
  onShow() {
    this.refreshLocale();
    applyNativeAppearance();
    miniProgramApi().setNavigationBarTitle({ title: this.data.copy.title });
  },

  onUnload() {
    const page = this as unknown as SmartCubePageInstance;
    page.active = false;
    page.connectionAttempt = (page.connectionAttempt ?? 0) + 1;
    clearReturnUnlockTimer(page);
    page.unsubscribe?.();
    page.unsubscribe = undefined;
    if (page.pairingGeneration !== undefined && page.latestPhase !== 'connected') {
      void getSmartCubeSession().cancelPairing(page.pairingGeneration);
    }
  },

  retryConnection() {
    const page = this as unknown as SmartCubePageInstance;
    if (page.latestPhase === 'scanning' || page.latestPhase === 'connecting') return;
    // The local receiver survives a failed scan; only the WebView relay needs
    // to return to its timer to establish a new transport after an error.
    if (!getSmartCubeSession().relayOpen || (!page.nativeTimer && page.latestPhase === 'error')) {
      navigateBackToTimer(page, true);
      return;
    }
    page.autoReturnAttempted = false;
    void startConnection(page);
  },

  selectDevice(event: WechatMiniprogram.TouchEvent) {
    const page = this as unknown as SmartCubePageInstance;
    const deviceId = event.currentTarget.dataset.deviceId;
    if (typeof deviceId === 'string') void connectSelectedDevice(page, deviceId);
  },

  simulateMove(event: WechatMiniprogram.TouchEvent) {
    const move = event.currentTarget.dataset.move;
    if (typeof move === 'string') getSmartCubeSession().simulateMove(move);
  },

  disconnectCube() {
    void getSmartCubeSession().disconnect();
  },

  returnToTimer() {
    navigateBackToTimer(this as unknown as SmartCubePageInstance, true);
  },
});
