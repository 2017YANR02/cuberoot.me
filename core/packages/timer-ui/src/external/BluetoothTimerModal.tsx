'use client';

import { useCallback, useEffect, useState, type RefObject } from 'react';
import { ClearButton } from '../ClearButton';
import { Bluetooth, ExternalLink } from 'lucide-react';
import '../smart-cube-device-modal.css';
import { TimerSmartCubeDeviceModal } from '../TimerSmartCubeDeviceModal';
import type { ExternalTimerLocalize } from './types';
import { normalizeMac } from '@cuberoot/shared/timer/external/mac';
import { formatBluetoothError, isBluetoothSelectionCancelled } from '@cuberoot/shared/user-error';
import { BLUETOOTH_TIMER_DIALOG_COPY as copy, BLUETOOTH_TIMER_KIND_LABELS, BLUETOOTH_TIMER_STATE_LABELS, bluetoothTimerMacInstructions } from '@cuberoot/shared/timer/device-contract';
import type { BluetoothTimerHandle } from './use-bluetooth-timer';
import { formatMs } from '@cuberoot/shared/timer';

export interface BluetoothTimerModalProps {
  localize: ExternalTimerLocalize;
  anchorRef?: RefObject<HTMLButtonElement | null>;
  devices?: readonly {id: string; name: string; rssi?: number}[];
  onSelectDevice?(id: string): void;
  supported?: boolean;
  advice?: { title: {en:string;zh:string}; body: {en:string;zh:string}; url?: string; urlLabel?: {en:string;zh:string} } | null;
  timer: Pick<BluetoothTimerHandle, "status" | "connect" | "disconnect">;
  /** Connection already started by the bottom Bluetooth button's user gesture. */
  connectAttempt?: Promise<void> | null;
  macPrompt: { deviceName: string; suggestedMac?: string } | null;
  onSubmitMac: (mac: string) => void;
  onCancelMac: () => void;
  onClose: () => void;
}

function connectErrorMessage(err: unknown, tr: ExternalTimerLocalize): string {
  const language = tr({ zh: 'zh', en: 'en' }) === 'zh' ? 'zh' : 'en';
  return formatBluetoothError(err, language, 'smart-timer');
}

export default function BluetoothTimerModal({
  timer, devices, onSelectDevice,
  localize: tr, anchorRef, supported = true, advice,
  connectAttempt,
  macPrompt,
  onSubmitMac,
  onCancelMac,
  onClose,
}: BluetoothTimerModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [macInput, setMacInput] = useState('');
  const [macError, setMacError] = useState('');

  const connected = timer.status.connected;
  const close = useCallback(() => {
    if (macPrompt) onCancelMac();
    if (busy && !connected) timer.disconnect();
    onClose();
  }, [macPrompt, onCancelMac, onClose, busy, connected, timer]);



  useEffect(() => {
    if (!macPrompt) return;
    setMacInput(macPrompt.suggestedMac ?? '');
    setMacError('');
  }, [macPrompt]);

  const connect = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      await timer.connect();
    } catch (err) {
      if (
        (err as { kind?: unknown } | null)?.kind !== 'no-web-bluetooth'
        && !isBluetoothSelectionCancelled(err)
      ) {
        setError(connectErrorMessage(err, tr));
      }
    } finally {
      setBusy(false);
    }
  }, [timer, tr]);

  useEffect(() => {
    if (!connectAttempt) return;
    let active = true;
    setBusy(true);
    setError('');
    void connectAttempt.then(
      () => { if (active) setBusy(false); },
      (reason: unknown) => {
        if (!active) return;
        if (
          (reason as { kind?: unknown } | null)?.kind !== 'no-web-bluetooth'
          && !isBluetoothSelectionCancelled(reason)
        ) {
          setError(connectErrorMessage(reason, tr));
        }
        setBusy(false);
      },
    );
    return () => { active = false; };
  }, [connectAttempt]);

  const submitMac = useCallback(() => {
    const normalized = normalizeMac(macInput);
    if (!normalized) {
      setMacError(tr(copy.invalidMac));
      return;
    }
    onSubmitMac(normalized);
  }, [macInput, onSubmitMac]);

  return (
    <TimerSmartCubeDeviceModal
      popover
      anchorRef={anchorRef}
      className="timer-modal bluetooth-modal bt-timer-modal"
      language={tr({ zh: 'zh', en: 'en' }) === 'zh' ? 'zh' : 'en'}
      title={tr(copy.title)}
      snapshot={{ phase: connected ? 'connected' : busy ? 'connecting' : 'idle' }}
      onClose={close}
      overrideBody={<div className="bt-timer-content">
        {macPrompt && (
          <div className="modal-section">
            <p>
              {tr(bluetoothTimerMacInstructions(macPrompt.deviceName))}
            </p>
            <input
              data-autofocus
              value={macInput}
              onChange={(event) => {
                setMacInput(event.target.value);
                setMacError('');
              }}
              onKeyDown={(event) => { if (event.key === 'Enter') submitMac(); }}
              aria-label={tr(copy.macLabel)}
              placeholder="AA:BB:CC:DD:EE:FF"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              style={{ width: 'min(100%, 20em)' }}
            />
            {macInput && <ClearButton ariaLabel={tr(copy.clearMac)} onClick={() => { setMacInput(''); setMacError(''); }} />}
            {macError && <p className="bt-error-detail">{macError}</p>}
            <p className="bt-tip">
              {tr(copy.macTip)}
            </p>
            <div className="modal-actions">
              <button className="primary modal-action-btn" onClick={submitMac}>
                {tr(copy.submitMac)}
              </button>
              <button className="modal-action-btn" onClick={onCancelMac}>
                {tr(copy.cancelMac)}
              </button>
            </div>
          </div>
        )}

        {!macPrompt && !supported && advice && (
          <>
            <div className="modal-section bt-warn">
              <h3 className="bt-warn-title">{tr(advice.title)}</h3>
              <p>{tr(advice.body)}</p>
            </div>
            {advice.url && (
              <div className="modal-section">
                <a className="bt-install-btn" href={advice.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={14} />
                  <span>{advice.urlLabel ? tr(advice.urlLabel) : advice.url}</span>
                </a>
              </div>
            )}
          </>
        )}

        {!macPrompt && supported && !connected && (
          <div className="modal-section">
            <p>
              {tr(copy.instructions)}
            </p>
            <p className="bt-tip">
              {tr(copy.supported)}
            </p>
            <button className="bt-connect-btn" disabled={busy} onClick={() => { void connect(); }}>
              <Bluetooth size={14} />
              <span>{tr(busy ? copy.connecting : copy.connect)}</span>
            </button>
            {busy && devices && <div role="list" aria-label={tr(copy.available)}>
              {devices.map(device => <div role="listitem" key={device.id}><button className="bt-connect-btn" onClick={() => onSelectDevice?.(device.id)}>{device.name}</button></div>)}
              {devices.length === 0 && <p>{tr(copy.searching)}</p>}
            </div>}
            {error && <p className="bt-error-detail">{error}</p>}
          </div>
        )}

        {!macPrompt && supported && connected && (
          <>
            <div className="modal-section bt-connected-summary">
              <div className="bt-connected-primary">
                <strong className="bt-connected-device">{timer.status.deviceName}</strong>
                <span className="bt-value bt-connected-state ok">
                  {tr({ zh: '已连接', en: 'Connected' })}
                </span>
              </div>
              <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'max-content minmax(0, 1fr)', gap: '4px 14px' }}>
                <dt className="bt-label">{tr(copy.device)}</dt>
                <dd style={{ margin: 0 }}>{tr(BLUETOOTH_TIMER_KIND_LABELS[timer.status.kind])}</dd>
                <dt className="bt-label">{tr(copy.state)}</dt>
                <dd style={{ margin: 0 }}>{tr(BLUETOOTH_TIMER_STATE_LABELS[timer.status.state])}</dd>
                <dt className="bt-label">{tr(copy.lastResult)}</dt>
                <dd style={{ margin: 0, fontFamily: 'var(--font-mono)' }}>
                  {timer.status.lastTimeMs > 0 ? formatMs(timer.status.lastTimeMs) : '—'}
                </dd>
              </dl>
            </div>
            <p className="modal-section bt-connected-help">
              {tr(copy.connectedHelp)}
            </p>
          </>
        )}

        {!macPrompt && connected && (
          <div className="modal-actions">
            <button className="danger modal-action-btn" onClick={timer.disconnect}>
              {tr({ zh: '断开', en: 'Disconnect' })}
            </button>
          </div>
        )}
      </div>}
    />
  );
}
