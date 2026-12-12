'use client';

import { useEffect, useRef, useState } from 'react';
import { toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { mirrorForBrand, sensorBasisForBrand, type Quat } from '@cuberoot/shared/smart-cube/orientation';
import { hintSmartCubeScramble } from '@cuberoot/shared/smart-cube/scramble-hint';
import { TimerScrambleStrip } from '@cuberoot/timer-ui';
import BluetoothModal from '@/components/BluetoothModal';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { useBluetoothCube } from '@/lib/bluetooth';
import { useSmartCubeConnection } from '@/lib/bluetooth/useSmartCubeConnection';
import LiveCubeState from '../_components/LiveCubeState';
import { useSettings } from '../_lib/settings';
import { useLiveCubeAnchor } from '../_shared/useLiveCubeAnchor';
import type { AttemptProps } from './LessonContinuity';
import { armSmartContinuity, type ContinuityRun } from './LessonContinuityRun';
import styles from './LessonContinuity.module.css';

export default function LessonContinuitySmart({ initial, onFinish, children, disabled, scramble }: AttemptProps) {
  const t = useT();
  const lang = useLang();
  const { liveCubeView, gyroEnabled, scrambleFontScale } = useSettings();
  const gyro = useRef<Quat | null>(null);
  const [run, setRun] = useState<ContinuityRun | null>(null);
  const active = useRef<ReturnType<typeof armSmartContinuity>>(null);
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const [mac, setMac] = useState<{ deviceName: string; isWrongKey?: boolean } | null>(null);
  const resolver = useRef<((mac: string | null) => void) | null>(null);
  function resolveMac(value: string | null) {
    resolver.current?.(value);
    resolver.current = null;
    setMac(null);
  }
  useEffect(() => () => resolver.current?.(null), []);

  function interrupt() {
    if (!active.current) return;
    setRun(active.current.interrupt());
    active.current = null;
  }

  const cube = useBluetoothCube({
    shareConnection: true,
    allowSimulated: false,
    onNeedMac: (deviceName, isWrongKey) => new Promise(resolve => {
      resolver.current = resolve;
      setMac({ deviceName, isWrongKey });
    }),
    onConnectionEvent: () => { gyro.current = null; interrupt(); },
    onGyro: gyroEnabled ? sample => { gyro.current = sample; } : undefined,
    onMove: (...args) => {
      live.anchor.move(args[0], args[1]);
      if (!active.current) return;
      if (disabled) return interrupt();
      const next = active.current.move(...args);
      if (next.status !== 'active') active.current = null;
      setRun(next);
      if (next.status === 'solved') onFinish(next.trace);
    },
  });
  const connection = useSmartCubeConnection(cube, () => resolveMac(null), false);
  const physical = cube.status.connected && !cube.hijacked ? cube.facelets : null;
  const device = cube.status.deviceId || cube.status.deviceName || 'cube';
  const wants3D = liveCubeView === '3d' || liveCubeView === 'twizzle';
  const live = useLiveCubeAnchor(physical && wants3D ? device : null, physical);
  const matches = physical === toFaceletString(initial.faces)
    && !cube.lastMoveMetadata?.futureHistory && !cube.lastMoveMetadata?.estimatedTime;

  // A state snapshot without a matching turn may correct a lost notification.
  // It can invalidate the attempt but can never complete it.
  useEffect(() => {
    if (!active.current || active.current.matches(physical)) return;
    // A newer BLE batch can arrive before this effect observes the previous render.
    const latest = cube.getFaces();
    if (cube.hijacked || !latest || !active.current.matches(toFaceletString(latest))) interrupt();
  }, [physical, cube.getFaces, cube.hijacked]);

  function arm() {
    const faces = cube.getFaces();
    if (disabled || !matches || !faces || active.current) return;
    active.current = armSmartContinuity(initial, toFaceletString(faces));
    if (active.current) setRun(initial);
  }

  const preparing = run === null || run.status === 'invalid';
  const hint = preparing && physical ? hintSmartCubeScramble(scramble, physical) : null;
  const scrambleSlot = preparing && cube.status.connected ? <TimerScrambleStrip scramble={scramble} timingEnabled={false}
    fontScale={scrambleFontScale} copiedLabel={t('已复制打乱', 'Scramble copied')}
    verificationLabels={{ copiedCorrection: '' }} hint={hint} match={matches} /> : undefined;
  const cornerSlot = physical ? <div className="timer-live-cube" data-no-timer>
    <LiveCubeState key={device} facelets={physical} moves={live.moves} algAnchored={live.algAnchored}
      liveSource={live.anchor} mode={liveCubeView} useGyro={gyroEnabled} quatRef={gyroEnabled ? gyro : undefined}
      sensorBasis={sensorBasisForBrand(cube.status.brand)} mirror={mirrorForBrand(cube.status.brand)} />
  </div> : null;
  const controls = <>
    <button type="button" ref={anchor} className={styles.reset} disabled={disabled || run?.status === 'active'}
      onClick={() => { setOpen(true); connection.start(); }}>
      {cube.status.connected ? cube.status.deviceName : t('连接智能魔方', 'Connect smart cube')}
    </button>
    {run?.status === 'invalid' && <small role="alert">{t('转动或设备时间不连续，本把无效。', 'Missing turns or device timing. This attempt is invalid.')}</small>}
    {run?.status === 'active' ? <>
      <small role="status">{run.startedAt === null ? t('打乱已核对，首步开始计时。', 'Scramble verified. Turn to start.')
        : t('复原后自动停止。', 'Timing stops when solved.')}</small>
      <button className={styles.reset} type="button" disabled={disabled} onClick={() => { active.current = null; setRun(null); }}>
        {t('重置本把', 'Reset attempt')}
      </button>
    </> : cube.status.connected && run?.status !== 'solved' && <>
      <small role="status">{matches ? t('打乱已匹配。', 'Scramble matched.')
        : physical && !hint ? t('与打乱不符，请复原后重新打乱。', 'Scramble mismatch. Solve the cube and reapply the scramble.')
        : t('白顶绿前，按上方打乱转动。', 'Apply the scramble with white on top and green in front.')}</small>
      <button className="stage-test-button" type="button" disabled={disabled || !matches || open} onClick={arm}>
        {t('准备计时', 'Ready to time')}
      </button>
    </>}
    {open && <BluetoothModal isZh={lang === 'zh'} cube={cube} anchorRef={anchor} {...connection.modalProps}
      onConnect={connection.connectCube} allowDeviceCalibration={false}
      macPrompt={mac} onSubmitMac={resolveMac} onCancelMac={() => resolveMac(null)}
      onClose={() => { connection.stop(true); setOpen(false); }} />}
  </>;
  return children({ run: run ?? initial, controls, scrambleSlot, cornerSlot });
}
