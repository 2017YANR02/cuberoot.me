'use client';

/**
 * Bluetooth status / env-advice modal.
 *
 * Two roles:
 *  - When neither Web Bluetooth nor the Mini Program native bridge is
 *    available, show the platform advice from `envAdvice()`.
 *  - Share the anchored connection panel, device name, battery and combined
 *    cube reset action with installed apps.
 */

import { BatteryLevelIcon, TimerSmartCubeDeviceModal } from '@cuberoot/timer-ui';
import type { TimerSmartCubeAvailableDevice, TimerSmartCubeDeviceModalProps } from '@cuberoot/timer-ui';
import {
  createTimerDeviceRegistry,
  SMART_CUBE_TIMER_DEVICE_REGISTRATIONS,
} from '@cuberoot/shared/timer/device-contract';
import { useEffect, useState, useSyncExternalStore, type CSSProperties, type RefObject } from 'react';
import { installedBleAvailable, subscribeInstalledBleBridge } from '@/lib/installed-ble-bridge';
import {
  localBleBridgeAvailable,
  localBlePickerOpen,
  probeLocalBleBridge,
  shouldAutoProbeLocalBleBridge,
  subscribeLocalBleBridge,
} from '@/lib/local-ble-bridge';
import {
  BluetoothConnectError,
  CONNECT_STAGE_LABEL,
  clientEnvironmentLabel,
  detectBluetoothEnv,
  detectClientEnvironment,
  envAdvice,
  mayUseMiniProgramBridge,
} from '@/lib/bluetooth';
import { formatBluetoothError, isBluetoothSelectionCancelled } from '@cuberoot/shared/user-error';
import type { BluetoothCubeHandle, ConnectStage, ConnectPickOptions } from '@/lib/bluetooth';
import { BadgeCheck, Check, ExternalLink, LoaderCircle, Plus } from '@app-foundation/icons/lucide';
import { bluetoothConnectionLog } from '@/lib/bluetooth/connection-log';
import { copyClipboardText } from '@/lib/clipboard';
import { tr } from '@/i18n/tr';
import '@cuberoot/timer-ui/external';

interface CubeConnectionItem {
  id: string;
  name: string;
  battery: number | null;
  status: string;
  statusLabel: string;
}

interface Props {
  title?: string;
  anchorRef?: RefObject<HTMLButtonElement | null>;
  anchorAlign?: TimerSmartCubeDeviceModalProps['anchorAlign'];
  isZh: boolean;
  cube: BluetoothCubeHandle;
  onClose: () => void;
  closeOnDisconnect?: boolean;
  /**
   * A connection already started by the icon's click handler. Web Bluetooth's
   * picker needs that direct user gesture, so the modal observes the promise
   * instead of starting it later from an effect.
   */
  connectAttempt?: Promise<void> | null;
  onSkipRememberedReconnect?: () => void;
  fallbackPicker?: {
    devices: readonly TimerSmartCubeAvailableDevice[];
    connect(deviceId?: string): Promise<void>;
  };
  /**
   * Start a connection. Allowed — expected — to reject: this modal owns the
   * failure UI. It used to be each caller's job, and all three did it
   * differently (two `alert(err.message)` variants, and BattleCubes not at all,
   * which turned every failure there into a silent unhandled rejection).
   */
  onConnect: (pick?: ConnectPickOptions) => Promise<void>;
  /** Set while connect() is awaiting a manually-entered MAC for this cube. */
  macPrompt?: { deviceName: string; isWrongKey?: boolean } | null;
  onSubmitMac?: (mac: string) => void;
  onCancelMac?: () => void;
  onResetGyro?: () => void;
  allowDeviceCalibration?: boolean;
  scramblers?: { count: number; onChange(count: number): void };
  connections?: readonly CubeConnectionItem[];
  selectedConnectionId?: string;
  onSelectConnection?: (id: string) => void;
  onConnectNext?: () => Promise<void>;
  connectingNext?: boolean;
}

/** Device groups shown only after a failed connection. */
const SUPPORTED_CUBE_GROUPS = [
  { zh: 'GAN 智能：', en: 'GAN smart cubes:', devices: [
    { zh: 'GAN356 i Carry / i Carry S / i Carry 2 / Monster Go 3Ai', en: 'GAN356 i Carry / i Carry S / i Carry 2 / Monster Go 3Ai', gyro: false },
    { zh: 'GAN356 i3 / GAN Mini ui FreePlay / GAN12 ui / GAN12 ui FreePlay', en: 'GAN356 i3 / GAN Mini ui FreePlay / GAN12 ui / GAN12 ui FreePlay', gyro: true },
  ] },
  { zh: '魔域智能：', en: 'MoYu smart cubes:', devices: [
    { zh: 'V10 AI / V11 AI / 超级威龙 V2 18周年 AI', en: 'V10 AI / V11 AI / Super WeiLong V2 18th Anniversary AI', gyro: true },
  ] },
  { zh: '奇艺智能：', en: 'QiYi smart cubes:', devices: [
    { zh: 'QYSC', en: 'QYSC', gyro: false },
    { zh: 'Tornado V4', en: 'Tornado V4', gyro: true },
  ] },
  { zh: '其他：', en: 'Other cubes:', devices: [
    { zh: 'GoCube / GoCube Edge', en: 'GoCube / GoCube Edge', gyro: true },
    { zh: 'Rubik’s Connected 三阶', en: 'Rubik’s Connected 3x3', gyro: false },
    { zh: 'GiiKER i3 / i3S / 小米米家智能魔方', en: 'GiiKER i3 / i3S / Xiaomi Mi Smart Magic Cube', gyro: false },
  ] },
];

/** Small inline badge marking a gyro-capable model. Inline rather than a CSS
 *  class so this file stays self-contained (it already styles inline). */
const GYRO_TAG_STYLE: CSSProperties = {
  marginLeft: 6,
  padding: '0 5px',
  borderRadius: 3,
  fontSize: 10,
  lineHeight: '15px',
  display: 'inline-block',
  verticalAlign: 'middle',
  color: 'var(--accent)',
  background: 'color-mix(in srgb, var(--accent) 14%, transparent)',
};

const WEB_TIMER_DEVICE_REGISTRY = createTimerDeviceRegistry({
  adapterIds: ['smart-cube'],
  registrations: SMART_CUBE_TIMER_DEVICE_REGISTRATIONS,
});

function CopyConnectionLog() {
  const [copied, setCopied] = useState<boolean | null>(null);
  if (!bluetoothConnectionLog()) return null;
  return <button type="button" className="modal-action-btn" onClick={async () => {
    setCopied(await copyClipboardText(bluetoothConnectionLog()));
  }}>
    {copied === true ? tr({ zh: '已复制连接日志', en: 'Connection log copied' })
      : copied === false ? tr({ zh: '复制失败，点击重试', en: 'Copy failed, try again' })
      : tr({ zh: '复制连接日志', en: 'Copy connection log' })}
  </button>;
}

function ConnectFailure({ message, stage }: { message: string; stage: ConnectStage | null }) {
  return (
    <div className="modal-section bt-warn" role="alert">
      <h3 className="bt-warn-title">{tr({ zh: '连接失败', en: 'Connection failed' })}</h3>
      {stage && <p>{tr(CONNECT_STAGE_LABEL[stage])}</p>}
      <p>{message}</p>
      <p>{tr({ zh: '暂只支持智能三阶魔方，二阶和异形智能魔方暂不支持', en: 'Only smart 3x3 cubes are supported. Smart 2x2 and shape-mod cubes are not currently supported.' })}</p>
      {SUPPORTED_CUBE_GROUPS.map(group => (
        <div key={group.en}>
          <strong>{tr(group)}</strong>
          <ul style={{ margin: '4px 0 10px', paddingLeft: 18, lineHeight: 1.55 }}>
            {group.devices.map(device => (
              <li key={device.en}>
                {tr(device)}
                {device.gyro && <span style={GYRO_TAG_STYLE}>{tr({ zh: '陀螺仪', en: 'gyro' })}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function BluetoothModal({ title, anchorRef, anchorAlign, isZh, cube, onClose, closeOnDisconnect, onConnect, connectAttempt, onSkipRememberedReconnect, fallbackPicker, macPrompt, onSubmitMac, onCancelMac, onResetGyro, allowDeviceCalibration = true, scramblers, connections, selectedConnectionId, onSelectConnection, onConnectNext, connectingNext }: Props) {
  useSyncExternalStore(subscribeInstalledBleBridge, installedBleAvailable, () => false);
  useSyncExternalStore(subscribeLocalBleBridge, localBleBridgeAvailable, () => false);
  const pickingLocally = useSyncExternalStore(subscribeLocalBleBridge, localBlePickerOpen, () => false);
  useEffect(() => {
    if (shouldAutoProbeLocalBleBridge() && (typeof navigator === 'undefined' || !navigator.bluetooth)) {
      void probeLocalBleBridge();
    }
  }, []);
  const [connecting, setConnecting] = useState(Boolean(connectAttempt) && !cube.status.connected);
  const [connectError, setConnectError] = useState<{ stage: ConnectStage | null; message: string } | null>(null);
  const [macAddressCopied, setMacAddressCopied] = useState(false);
  const [nextError, setNextError] = useState<string | null>(null);
  const language: 'zh' | 'en' = isZh ? 'zh' : 'en';

  const runConnect = async (start: () => Promise<void>): Promise<void> => {
    setConnectError(null);
    setConnecting(true);
    try {
      await start();
    } catch (err) {
      // NO_WEB_BLUETOOTH already has its own section above (envAdvice) — don't
      // say it twice. Picker cancellation returns cleanly to idle.
      if ((err as { kind?: unknown } | null)?.kind === 'no-web-bluetooth') return;
      if (isBluetoothSelectionCancelled(err)) return;
      setConnectError({
        stage: err instanceof BluetoothConnectError ? err.stage : null,
        message: formatBluetoothError(err, language, 'smart-cube'),
      });
    } finally {
      setConnecting(false);
    }
  };

  useEffect(() => {
    if (!connectAttempt) return;
    let active = true;
    setConnectError(null);
    setConnecting(true);
    void connectAttempt.then(
      () => {
        if (active) setConnecting(false);
      },
      (err: unknown) => {
        if (!active) return;
        if (
          (err as { kind?: unknown } | null)?.kind !== 'no-web-bluetooth'
          && !isBluetoothSelectionCancelled(err)
        ) {
          setConnectError({
            stage: err instanceof BluetoothConnectError ? err.stage : null,
            message: formatBluetoothError(err, language, 'smart-cube'),
          });
        }
        setConnecting(false);
      },
    );
    return () => { active = false; };
  }, [connectAttempt, language]);

  // Keep the connection attempt alive without stacking two device dialogs.
  if (pickingLocally) return null;

  const clientEnvironment = detectClientEnvironment();
  const env = detectBluetoothEnv();
  const advice = envAdvice(env);
  const miniProgramBridge = mayUseMiniProgramBridge();
  const canConnect = miniProgramBridge || env === 'available' || env === 'available-bluefy';
  const connected = cube.status.connected;
  const resetCube = async () => {
    if (cube.resetDeviceState) await cube.resetDeviceState();
    else cube.resetState();
  };

  const macBody = macPrompt ? (
    <div className="modal-section">
      {macPrompt.isWrongKey && (
        <p style={{ fontSize: 12, color: 'var(--signal-warning)', margin: '0 0 8px' }}>
          {tr({
            zh: '刚才那个 MAC 可能不对——魔方连上了但读不到转动。核对后重新输入。',
            en: 'That MAC looked wrong — the cube connected but no turns registered. Double-check and re-enter.',
          })}
        </p>
      )}
      <p>{tr({
        zh: '没有自动读到魔方的 MAC 地址。可以取消后转动魔方再连接，也可以手动输入一次。读到魔方状态或转动后会记住地址。',
        en: 'Could not read the cube’s MAC address. Cancel, turn the cube and reconnect, or enter it once below. The address is saved after a valid state or turn.',
      })}</p>
      <p>{tr({ zh: '在 Chrome 或 Edge 的新标签页地址栏粘贴并打开对应地址：', en: 'Paste the matching address into a new Chrome or Edge tab and open it:' })}</p>
      <ul style={{ paddingLeft: 20, overflowWrap: 'anywhere' }}>
        {[
          ['Chrome', 'chrome://bluetooth-internals/#devices'],
          ['Edge', 'edge://bluetooth-internals/#devices'],
        ].map(([browser, address]) => <li key={browser}>
          {browser} <code>{address}</code>{' '}
          <button type="button" className="bt-install-btn" aria-label={tr({ zh: `复制 ${browser} 地址`, en: `Copy ${browser} address` })}
            onClick={async () => setMacAddressCopied(await copyClipboardText(address))}>
            {tr({ zh: '复制地址', en: 'Copy address' })}
          </button>
        </li>)}
      </ul>
      {macAddressCopied && <p role="status">{tr({ zh: '已复制，请粘贴到新标签页的地址栏。', en: 'Copied. Paste it into the address bar of a new tab.' })}</p>}
      <p>{tr({ zh: '在 Name 列找到自己的智能魔方，复制同一行的 Address，粘贴到下方。', en: 'Find your cube in the Name column, copy the Address from that row, and paste it below.' })}</p>
      <CopyConnectionLog />
    </div>
  ) : undefined;

  const intro = !connected && !canConnect ? (
    <>
      <p className="bt-tip" style={{ margin: '0 0 10px' }}>
        {tr({ zh: '检测到：', en: 'Detected: ' })}
        <strong style={{ color: 'var(--foreground)' }}>
          {tr(clientEnvironmentLabel(clientEnvironment))}
        </strong>
      </p>
      {advice && (
        <>
          <div className="modal-section bt-warn">
            <h3 className="bt-warn-title">{tr(advice.title)}</h3>
            <p>{tr(advice.body)}</p>
          </div>
          {advice.url && (
            <div className="modal-section">
              <a
                className="bt-install-btn"
                href={advice.url}
                rel="noopener noreferrer"
                target="_blank"
              >
                <ExternalLink size={14} />
                <span>{advice.urlLabel ? tr(advice.urlLabel) : advice.url}</span>
              </a>
            </div>
          )}
          {clientEnvironment.os === 'ios' && advice.url && (
            <div className="modal-section bt-tip">
              <p>{tr({ zh: '提示：在 Bluefy 里访问本页后，把它“添加到主屏幕”就能像 App 一样随时打开。', en: 'Tip: once Bluefy loads this page, “Add to Home Screen” so it opens like a native app.' })}</p>
            </div>
          )}
        </>
      )}
    </>
  ) : undefined;

  return (
    <TimerSmartCubeDeviceModal
      key={selectedConnectionId}
      anchorRef={anchorRef}
      anchorAlign={anchorAlign}
      closeOnDisconnect={closeOnDisconnect ?? (!connections || connections.length < 2)}
      capabilities={{
        ...WEB_TIMER_DEVICE_REGISTRY.get('smart-cube')?.capabilities,
        scan: Boolean(fallbackPicker),
        gyro: allowDeviceCalibration && Boolean(onResetGyro),
        reset: allowDeviceCalibration,
      }}
      className={`timer-modal bluetooth-modal${!macPrompt && !connectError ? ' bt-connected-modal' : ''}${connections?.length ? ' bt-training-modal' : ''}`}
      deviceSelector={connections?.length ? resetSucceeded => <><ol className="bt-cube-list" aria-label={tr({ zh: '智能魔方连接顺序', en: 'Smart cubes in connection order' })}>
        {connections.map((connection, index) => <li key={connection.id}>
          <button type="button" className="bt-cube-option" aria-pressed={selectedConnectionId === connection.id}
            aria-busy={connecting && selectedConnectionId === connection.id}
            disabled={connecting || connectingNext} onClick={() => {
              setConnectError(null);
              setNextError(null);
              onSelectConnection?.(connection.id);
            }}>
            <span className="bt-cube-number">{index + 1}</span>
            <span className="bt-cube-info">
              <strong className="bt-cube-name">{connection.name || tr({ zh: '智能魔方', en: 'Smart cube' })}</strong>
              <span className="bt-cube-meta">
                <span className="training-cube-status" data-status={connection.status}>
                  {connecting && selectedConnectionId === connection.id
                    ? tr({ zh: '连接中…', en: 'Connecting…' }) : connection.statusLabel}
                </span>
                {connection.status !== 'disconnected' && connection.battery !== null && <span className="bt-cube-battery"
                  data-low={connection.battery <= 20} aria-label={tr({ zh: `电量 ${connection.battery}%`, en: `Battery ${connection.battery}%` })}>
                  <BatteryLevelIcon level={connection.battery} width={18} height={12} />{connection.battery}%
                </span>}
              </span>
            </span>
            {resetSucceeded && selectedConnectionId === connection.id
              ? <BadgeCheck className="bt-cube-selected" size={16} aria-hidden="true" />
              : <Check className="bt-cube-selected" size={16} aria-hidden="true" />}
          </button>
        </li>)}
      </ol>
      {scramblers && connections.length >= 3 && <label className="bt-scrambler-count">
        {tr({ zh: '陪练人数', en: 'Scramblers' })}
        <select value={scramblers.count} onChange={e => scramblers.onChange(Number(e.target.value))}>
          {connections.slice(1).map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </label>}
      </> : undefined}
      connectionFailure={connectError ? <ConnectFailure {...connectError} /> : undefined}
      intro={onSkipRememberedReconnect ? (
        <p className="bt-connected-help bt-reconnect-help">
          <span>{tr({ zh: '自动连接上一次使用的智能魔方，请保持唤醒', en: 'Reconnecting to your last smart cube. Keep it awake.' })}</span>
          <button type="button" className="bt-reconnect-skip" onClick={onSkipRememberedReconnect}>
            {tr({ zh: '先连接其他魔方', en: 'Connect another cube' })}
          </button>
        </p>
      ) : intro}
      availableDevices={fallbackPicker?.devices}
      devicePickerLabels={fallbackPicker ? {
        scan: tr({ zh: '查找新设备', en: 'Find new devices' }),
        empty: tr({ zh: '没有其他已授权的智能魔方', en: 'No other smart cubes have been authorized' }),
      } : undefined}
      onScan={fallbackPicker ? () => runConnect(() => fallbackPicker.connect()) : undefined}
      actionsStart={onConnectNext ? <button type="button" className="timer-smart-cube-device__connect bt-connect-btn bt-cube-add" disabled={connectingNext || connecting} aria-busy={connectingNext}
          onClick={() => {
            setNextError(null);
            void onConnectNext().catch(error => {
              if (!isBluetoothSelectionCancelled(error)) {
                setNextError(formatBluetoothError(error, language, 'smart-cube'));
              }
            });
          }}>
          {connectingNext ? <LoaderCircle className="bt-cube-connecting" size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
          {connectingNext ? tr({ zh: '连接中…', en: 'Connecting…' })
            : tr({ zh: '连接下一个', en: 'Connect next' })}
        </button> : undefined}
      footer={nextError ? <><p className="bt-cube-error" role="alert">{nextError}</p><CopyConnectionLog /></>
        : !connecting && canConnect && (!connected || process.env.NODE_ENV === 'development')
          ? <CopyConnectionLog /> : undefined}
      language={isZh ? 'zh' : 'en'}
      onClose={onClose}
      onConnect={!macPrompt && canConnect && !onConnectNext
        ? deviceId => runConnect(() => fallbackPicker ? fallbackPicker.connect(deviceId) : onConnect())
        : undefined}
      onDisconnect={() => cube.disconnect()}
      onResetGyro={onResetGyro}
      onResetState={allowDeviceCalibration ? resetCube : undefined}
      macPrompt={macPrompt ? {
        deviceName: macPrompt.deviceName,
        instructions: macBody,
        onSubmit: (mac) => onSubmitMac?.(mac),
        onCancel: () => onCancelMac?.(),
      } : undefined}
      snapshot={{
        battery: cube.status.battery,
        deviceName: cube.status.deviceName,
        hasGyro: cube.status.hasGyro,
        lastMove: cube.lastMove,
        phase: connected ? 'connected' : connecting ? 'connecting' : connectError ? 'error' : 'idle',
        protocol: cube.status.brand,
        solved: connected ? cube.solved : null,
      }}
      title={macPrompt
        ? tr({ zh: '输入 MAC 地址', en: 'Enter MAC address' })
        : title ?? tr({ zh: '智能魔方', en: 'Smart cube' })}
    />
  );
}
