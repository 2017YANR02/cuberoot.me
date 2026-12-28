import { BLUETOOTH_TIMER_DIALOG_COPY, bluetoothTimerMacInstructions } from '@cuberoot/shared/timer/device-contract';
import { applyNativeAppearance } from '../../lib/appearance';
import { startExternalTimer, disconnectExternalTimer, type NativeTimerKind } from '../../lib/external-timer/session';
import { nativeStackmatError } from '../../lib/external-timer/stackmat';
import { isBleMacUnavailableError, normalizeBleMac } from '../../lib/smart-cube/encrypted-ble';
import { getStoredSessionSnapshot } from '../../lib/auth';
import { openRequiredSessionLogin } from '../../lib/required-session';
import { miniProgramApi } from '../../lib/platform';
import { tr } from '../../lib/i18n';

function createCopy() { return {
      title: tr({ en: 'Connect timer', zh: '连接计时器' }),
      gan: 'GAN', qiyi: tr({ en: 'QiYi timer / adapter', zh: '奇艺计时器／适配器' }),
      stackmat: tr({ en: 'Start Stackmat audio input', zh: '启动 Stackmat 音频输入' }),
      audioHint: tr({ en: 'Connect the timer to the headset microphone input. Audio is decoded on this device and is not uploaded. Recording ends after 10 minutes or an interruption; reconnect to continue.', zh: '请将计时器接到有线耳麦输入。音频仅在本机解码，不上传；录音满 10 分钟或被中断后，需要重新连接。' }),
      busy: tr({ en: 'Connecting…', zh: '正在连接…' }),
      disconnect: tr({ en: 'Disconnect', zh: '断开连接' }),
      missingToken: tr({ en: 'The connection link is invalid. Return to the timer and try again.', zh: '连接凭证缺失或无效，请返回计时器重试。' }),
      macLabel: tr(BLUETOOTH_TIMER_DIALOG_COPY.macLabel),
      macHint: tr(bluetoothTimerMacInstructions('')),
      macTip: tr(BLUETOOTH_TIMER_DIALOG_COPY.macTip),
      invalidMac: tr(BLUETOOTH_TIMER_DIALOG_COPY.invalidMac),
      clearMac: tr(BLUETOOTH_TIMER_DIALOG_COPY.clearMac),
      submitMac: tr(BLUETOOTH_TIMER_DIALOG_COPY.submitMac),
      cancelMac: tr(BLUETOOTH_TIMER_DIALOG_COPY.cancelMac),
}; }

Page({
  data: {
    mode: '', token: '', busy: false, error: '', connected: false,
    qiyiMac: '', showMacInput: false,
    appearanceStyle: '',
    copy: createCopy(),
  },
  pendingMode: '',
  pendingToken: '',
  returning: false,
  active: false,
  onLoad(options: Record<string, string | undefined>) {
    this.active = true;
    const mode = options.mode === 'stackmat' ? 'stackmat' : 'bluetooth-timer';
    const token = options.token ?? '';
    this.pendingMode = mode;
    this.pendingToken = token;
    this.setData({ mode, token, error: '', showMacInput: false, qiyiMac: '' });
    if (!getStoredSessionSnapshot().session) {
      openRequiredSessionLogin({ tab: false, url: `/pages/external-timer/index?mode=${mode}&token=${encodeURIComponent(token)}` });
      return;
    }
    miniProgramApi().setNavigationBarTitle({ title: this.data.copy.title });
  },
  refreshLocale() { this.setData({ copy: createCopy() }); },
  onShow() {
    this.active = true;
    this.refreshLocale();
    applyNativeAppearance();
    if (this.pendingMode && (!this.data.mode || this.data.token !== this.pendingToken)) {
      this.setData({ mode: this.pendingMode, token: this.pendingToken });
    }
    miniProgramApi().setNavigationBarTitle({ title: this.data.copy.title });
  },
  onUnload() { this.active = false; if (!this.returning) void disconnectExternalTimer(); },
  inputQiyiMac(event: WechatMiniprogram.Input) {
    this.setData({ qiyiMac: event.detail.value, error: '' });
  },
  clearQiyiMac() {
    this.setData({ qiyiMac: '', error: '' });
  },
  cancelQiyiMac() {
    this.setData({ showMacInput: false, qiyiMac: '', error: '' });
  },
  submitQiyiMac() {
    if (this.data.busy) return;
    const mac = normalizeBleMac(this.data.qiyiMac);
    if (!mac) {
      this.setData({ error: this.data.copy.invalidMac });
      return;
    }
    void this.connectKind('qiyi-timer', mac);
  },
  connect(event: WechatMiniprogram.TouchEvent) {
    const kind = event.currentTarget.dataset.kind as NativeTimerKind;
    if (!['gan-timer', 'qiyi-timer', 'stackmat-mic'].includes(kind)) return;
    let mac: string | undefined;
    if (kind === 'qiyi-timer' && this.data.qiyiMac.trim()) {
      const normalized = normalizeBleMac(this.data.qiyiMac);
      if (!normalized) {
        this.setData({ showMacInput: true, error: this.data.copy.invalidMac });
        return;
      }
      mac = normalized;
    }
    void this.connectKind(kind, mac);
  },
  async connectKind(kind: NativeTimerKind, mac?: string) {
    if (this.data.busy) return;
    const mode = this.data.mode || this.pendingMode || 'bluetooth-timer';
    const token = this.data.token || this.pendingToken;
    if (!getStoredSessionSnapshot().session) {
      openRequiredSessionLogin({ tab: false, url: `/pages/external-timer/index?mode=${mode}&token=${encodeURIComponent(token)}` });
      return;
    }
    if (!token) {
      this.setData({ error: this.data.copy.missingToken });
      return;
    }
    this.setData({ busy: true, error: '' });
    try {
      await startExternalTimer(token, kind, undefined, {
        ...(mac ? { mac } : {}),
        ...(kind === 'stackmat-mic' ? {
          onStackmatError: (error: Error) => {
            if (this.active) this.setData({ connected: false, error: nativeStackmatError(error) });
          },
        } : {}),
      });
      if (!this.active) { await disconnectExternalTimer(); return; }
      this.setData({ connected: true, showMacInput: false });
      this.returning = true;
      // The relay belongs to the page that opened this picker, including nested tools.
      const manualReturn = () => {
        if (this.active) this.setData({ error: tr({
          en: 'Connected. Go back to the previous page manually.',
          zh: '已连接，请手动返回上一页。',
        }) });
      };
      try { miniProgramApi().navigateBack({ fail: manualReturn }); }
      catch { manualReturn(); }
    } catch (error) {
      if (!this.active) return;
      if (kind === 'stackmat-mic') {
        this.setData({ error: nativeStackmatError(error) });
      } else if (kind === 'qiyi-timer' && isBleMacUnavailableError(error)) {
        this.setData({ showMacInput: true, error: error instanceof Error ? error.message : this.data.copy.macHint });
      } else {
        this.setData({ error: error instanceof Error ? error.message : tr({ en: 'Connection failed', zh: '连接失败' }) });
      }
    } finally { if (this.active) this.setData({ busy: false }); }
  },
  disconnect() { this.returning = false; void disconnectExternalTimer(); this.setData({ connected: false, error: '' }); },
});
