'use client';

import dynamic from 'next/dynamic';
import { parseAsString, useQueryStates } from 'nuqs';
import { ArrowLeft, Bluetooth, Check, ChevronDown, Crosshair, LoaderCircle } from '@app-foundation/icons/lucide';
import type { Quat } from '@cuberoot/shared/smart-cube/orientation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import { SettingsPopover } from '@/components/TrainingSettings';
import { useT } from '@/hooks/useT';
import { T, useLang } from '@/i18n/tr';
import { detectBluetoothEnv, mayUseMiniProgramBridge, useBluetoothCube } from '@/lib/bluetooth';
import { persistItem } from '@/lib/safe-storage';
import PracticeReferenceSheet from '../../components/PracticeReferenceSheet';
import { LBL_STEPS } from '../content';
import { LBL_LESSON_STAGE_IDS, type LblLessonStageId } from '../lesson-runs';
import ConnectedLesson from './ConnectedLesson';
import { PracticeCube, PracticeWorkspace, supportsGrayUnrelatedStickers } from './PracticeWorkspace';
import { lessonStart, PRACTICE_GRIP, type PracticeCubeMove } from './lesson-guide';
import { LessonRotationTracker } from './lesson-rotation';
import './smart-practice.css';

const BluetoothModal = dynamic(() => import('@/components/BluetoothModal'), { ssr: false });
const calibrationPosition = { turns: '', pose: PRACTICE_GRIP };
const grayUnrelatedKey = 'lbl:smart-practice:gray-unrelated';

export default function SmartPracticePage() {
  const t = useT();
  const lang = useLang();
  const [route, setRoute] = useQueryStates({ step: parseAsString, case: parseAsString });
  const stage = LBL_LESSON_STAGE_IDS.find(id => id === route.step) ?? LBL_LESSON_STAGE_IDS[0];
  const legacyCase = route.case;
  useEffect(() => {
    if (legacyCase !== null) void setRoute({ case: null });
  }, [legacyCase, setRoute]);
  const [grayUnrelated, setGrayUnrelated] = useState(false);
  useEffect(() => {
    try {
      setGrayUnrelated(localStorage.getItem(grayUnrelatedKey) === '1');
    } catch { /* Keep the default if storage is unavailable. */ }
  }, []);
  const changeGrayUnrelated = (enabled: boolean) => {
    setGrayUnrelated(enabled);
    persistItem(grayUnrelatedKey, enabled ? '1' : '0');
  };
  const selectStage = (next: LblLessonStageId) => { void setRoute({ step: next, case: null }); };
  const cubeButton = useRef<HTMLButtonElement>(null);
  const onCubeMove = useRef<PracticeCubeMove | null>(null);
  const onCubeGyro = useRef<((quat: Quat) => void) | null>(null);
  const [rotationTracker] = useState(() => new LessonRotationTracker());
  const [calibrationDialog, setCalibrationDialog] = useState<'ready' | 'no-sample' | 'done' | null>(null);
  const [calibrationRevision, setCalibrationRevision] = useState(0);
  const [savedFacelets, setSavedFacelets] = useState<{ deviceId: string; facelets: string }>();
  const [deviceOpen, setDeviceOpen] = useState(false);
  const deviceOpenRef = useRef(false);
  const [connectAttempt, setConnectAttempt] = useState<Promise<void> | null>(null);
  const [macPrompt, setMacPrompt] = useState<{ deviceName: string; isWrongKey?: boolean } | null>(null);
  const macResolver = useRef<((value: string | null) => void) | null>(null);
  const resolveMac = useCallback((value: string | null) => {
    macResolver.current?.(value);
    macResolver.current = null;
    setMacPrompt(null);
  }, []);
  const cube = useBluetoothCube({
    shareConnection: true,
    onMove: (move, timestamp, facelets) => {
      if (cube.status.connected) onCubeMove.current?.(move, timestamp, facelets);
    },
    onGyro: quat => onCubeGyro.current?.(quat),
    onConnectionEvent: event => {
      if (event.kind === 'disconnected') {
        rotationTracker.interrupt();
        setCalibrationDialog(null);
      }
    },
    onNeedMac: (deviceName, isWrongKey) => new Promise(resolve => {
      if (!deviceOpenRef.current) { resolve(null); return; }
      macResolver.current = resolve;
      setMacPrompt({ deviceName, isWrongKey });
    }),
  });
  const closeDevice = useCallback(() => {
    deviceOpenRef.current = false;
    resolveMac(null);
    setDeviceOpen(false);
    setConnectAttempt(null);
  }, [resolveMac]);
  useEffect(() => {
    if (cube.status.connected) closeDevice();
  }, [cube.status.connected, closeDevice]);
  useEffect(() => {
    rotationTracker.reset();
    setCalibrationDialog(null);
    setCalibrationRevision(0);
    setSavedFacelets(undefined);
  }, [cube.status.deviceId, rotationTracker]);
  useEffect(() => {
    const { connected, deviceId } = cube.status;
    if (connected && deviceId && cube.facelets) setSavedFacelets({ deviceId, facelets: cube.facelets });
  }, [cube.status.connected, cube.status.deviceId, cube.facelets]);
  useEffect(() => () => {
    deviceOpenRef.current = false;
    macResolver.current?.(null);
    macResolver.current = null;
  }, []);
  const openDevice = () => {
    deviceOpenRef.current = true;
    setDeviceOpen(true);
    if (cube.status.connected || connectAttempt) return;
    const env = detectBluetoothEnv();
    if (env !== 'available' && env !== 'available-bluefy' && !mayUseMiniProgramBridge()) return;
    const attempt = cube.connect();
    setConnectAttempt(attempt);
    void attempt.catch(() => {});
  };
  const deviceLabel = cube.status.connected
    ? t('智能魔方已连接', 'Smart cube connected')
    : t('连接智能魔方', 'Connect smart cube');
  const deviceButton = <button ref={cubeButton} type="button" className="lbl-smart-device"
    aria-label={deviceLabel} aria-expanded={deviceOpen} aria-haspopup="dialog"
    data-connected={cube.status.connected} onClick={openDevice}>
    <Bluetooth size={16} aria-hidden="true" />
    <span>{cube.status.connected ? t('已连接', 'Connected') : t('未连接', 'Disconnected')}</span>
  </button>;
  const liveFacelets = (cube.status.connected ? cube.facelets : null)
    ?? (savedFacelets?.deviceId === cube.status.deviceId ? savedFacelets?.facelets : null);
  const calibrateGrip = () => {
    if (!rotationTracker.calibrateGrip(performance.now())) {
      setCalibrationDialog('no-sample');
      return;
    }
    setCalibrationRevision(revision => revision + 1);
    setCalibrationDialog('done');
  };
  const showLesson = Boolean(liveFacelets);
  const preview = useMemo(() => showLesson ? undefined : {
    turns: lessonStart(stage, 0).deviceAlg, pose: PRACTICE_GRIP,
  }, [showLesson, stage]);
  const stageInfo = LBL_STEPS.find(step => step.id === stage)!;
  const reviewHref = `/tutorial/lbl?${new URLSearchParams({ step: stage })}`;
  return <main className="lbl-smart-page">
    <header className="lbl-smart-header">
      <Link href={reviewHref} className="lbl-smart-action lbl-smart-back" prefetch={false} aria-label={t('回看本节教程', 'Review this lesson')}>
        <ArrowLeft size={18} aria-hidden="true" />
      </Link>
      <div className="lbl-smart-brand">
        <span><T zh="三阶层先法" en="3×3 Layer by layer" /></span>
        <h1><T zh="智能魔方练习" en="Smart cube practice" /></h1>
      </div>
      <div className="lbl-smart-device-tools">
        {deviceButton}
        {supportsGrayUnrelatedStickers(stage) &&
          <SettingsPopover label={t('练习设置', 'Practice settings')} align="end"
            triggerClassName="lbl-smart-action lbl-smart-settings-trigger">
            <BoolToggle label={t('灰化无关块', 'Gray out unrelated pieces')}
              value={grayUnrelated} onChange={changeGrayUnrelated} />
          </SettingsPopover>}
      </div>
      <div className="lbl-smart-stage-tools">
        <label className="lbl-smart-stage">
          <span><T zh="课程阶段" en="Lesson stage" /></span>
          <select className="lbl-smart-stage-select" aria-label={t('课程阶段', 'Lesson stage')} value={stage} onChange={event => {
            const next = LBL_LESSON_STAGE_IDS.find(id => id === event.target.value);
            if (next) selectStage(next);
          }}>
            {LBL_LESSON_STAGE_IDS.map(id => {
              const name = LBL_STEPS.find(step => step.id === id)!.title;
              return <option key={id} value={id}>{t(name.zh, name.en)}</option>;
            })}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </label>
        {showLesson && cube.status.connected && <button type="button" className="lbl-smart-action lbl-smart-calibration-trigger" aria-haspopup="dialog"
          aria-expanded={calibrationDialog !== null} onClick={() => setCalibrationDialog('ready')}>
          {calibrationRevision > 0 ? <Check size={16} aria-hidden="true" /> : <Crosshair size={16} aria-hidden="true" />}
          <T zh="朝向校准" en="Calibrate grip" />
        </button>}
      </div>
    </header>
    {liveFacelets
      ? <ConnectedLesson key={`${stage}/${cube.status.deviceId ?? 'ble'}`} stage={stage}
        facelets={liveFacelets} moves={onCubeMove} onNext={selectStage}
        gyro={onCubeGyro} brand={cube.status.brand} grayUnrelated={grayUnrelated}
        rotationTracker={rotationTracker} calibrationRevision={calibrationRevision} />
      : <PracticeWorkspace phase="prepare" visual={<figure className="lbl-smart-live">
        <div className="lbl-smart-cube"><PracticeCube position={preview} grayUnrelatedStage={grayUnrelated ? stage : undefined} /></div>
        <figcaption><T zh="起始示例" en="Example starting state" /></figcaption>
      </figure>} actions={!cube.status.connected && (
        <button type="button" className="lbl-smart-action lbl-smart-action--primary" onClick={openDevice}>
          <Bluetooth size={18} aria-hidden="true" /><T zh="连接智能魔方" en="Connect smart cube" />
        </button>
      )}>
        <h2>{t(stageInfo.title.zh, stageInfo.title.en)}</h2>
        {cube.status.connected
          ? <p className="lbl-smart-loading" role="status"><LoaderCircle size={17} aria-hidden="true" /><T zh="正在读取魔方状态…" en="Reading your cube…" /></p>
          : <p><T zh="连上蓝牙后，转动手上的魔方。屏幕会跟随真机，并根据当前状态给出下一步。"
            en="Connect over Bluetooth and turn your cube. The screen mirrors your cube and guides you from its current state." /></p>}
      </PracticeWorkspace>}
    {showLesson && calibrationDialog && <PracticeReferenceSheet title={<T zh="朝向校准" en="Grip calibration" />} onClose={() => setCalibrationDialog(null)}>
      <div className="lbl-smart-help lbl-smart-calibration">
        <div className="lbl-smart-preview"><PracticeCube position={calibrationPosition} /></div>
        <p><T zh="对照示范拿好真机，黄心朝上，红心朝前。" en="Match the reference. Hold the yellow center on top and the red center facing you." /></p>
        {calibrationDialog !== 'ready' && <p role="status">{calibrationDialog === 'done'
          ? <T zh="朝向已校准。" en="Grip calibrated." />
          : <T zh="还没收到可用的姿态数据。轻转整颗魔方，摆回示范朝向后再试。"
            en="No recent orientation data. Rotate the whole cube, return to the reference grip, then try again." />}</p>}
        <button type="button" className="lbl-smart-action lbl-smart-action--primary" onClick={calibrateGrip}><T zh="校准" en="Calibrate" /></button>
      </div>
    </PracticeReferenceSheet>}
    {deviceOpen && <BluetoothModal anchorRef={cubeButton} isZh={lang === 'zh'} cube={cube}
      onClose={closeDevice} connectAttempt={connectAttempt} onConnect={cube.connect} allowDeviceCalibration={false}
      macPrompt={macPrompt} onSubmitMac={resolveMac} onCancelMac={() => resolveMac(null)} />}
  </main>;
}
