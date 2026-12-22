'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { TimerPreScrambleSettings, TimerSmartCubeSettingsFields } from '@cuberoot/timer-ui';
import { WebTimerDeviceCenter, useBluetoothButtonRef, useWebCubePicker } from '@/app/[lang]/timer/_shared/WebTimerDevices';
import BoolToggle from '@/components/BoolToggle';
import '@/components/wca-source.css';
import '@cuberoot/timer-ui/timer-settings-panel.css';
import { updateSettings, useSettings } from '@/app/[lang]/timer/_lib/settings';
import BluetoothModal from '@/components/BluetoothModal';
import { tr } from '@/i18n/tr';
import { mayUseMiniProgramBridge } from '@/lib/bluetooth';
import { trainingCubePanelProps } from '@/app/[lang]/timer/_shared/useTrainingCubes';
import { useSmartCubeConnection } from '@/lib/bluetooth/useSmartCubeConnection';
import type { CubeStep } from '@cuberoot/shared/timer/reconstruct/steps';
import type { TrainerCubeState } from './useTrainerCube';
import TrainerCubeViewPicker from './TrainerCubeViewPicker';

/** What each finish line is called, in the words the alg library already uses. */
function stepLabel(step: CubeStep): string {
  switch (step) {
    case 'solved': return tr({ zh: '整体还原', en: 'a full solve' });
    case 'oll': return tr({ zh: '顶层全部朝上', en: 'the last layer oriented' });
    case 'ocll': return tr({ zh: '顶层角块朝上', en: 'the last-layer corners oriented' });
    case 'eoll': return tr({ zh: '顶层棱块朝上', en: 'the last-layer edges oriented' });
    case 'cpll': return tr({ zh: '顶层角块归位', en: 'the last-layer corners placed' });
    case 'f2l': return tr({ zh: '前两层完成', en: 'the first two layers' });
    case 'cross': return tr({ zh: '十字完成', en: 'the cross' });
    case 'fb': return tr({ zh: '第一块完成', en: 'the first block' });
    case 'sb': return tr({ zh: '第二块完成', en: 'the second block' });
    case 'cll': return tr({ zh: 'CLL 完成', en: 'CLL' });
    case 'cmll': return tr({ zh: 'CMLL 完成', en: 'CMLL' });
  }
}

interface Props {
  supported: boolean;
  externalTimerActive: boolean;
  isZh: boolean;
  open: boolean;
  onOpenChange(open: boolean): void;
  state: TrainerCubeState;
  devicePortal?: HTMLElement | null;
  settingsPortal?: HTMLElement | null;
}

export default function SmartCubeRow({ supported, externalTimerActive, state, isZh, open, onOpenChange, devicePortal, settingsPortal }: Props) {
  const { cube, pool, activeId, stopStep, reason, view, setView, macPrompt, submitMac, cancelMac, practiceMode } = state;
  const settings = useSettings();
  const mode = view === 'timer' ? settings.liveCubeView : view;
  const triggerRef = useBluetoothButtonRef();
  const connection = useSmartCubeConnection(pool.first, cancelMac);
  useEffect(() => {
    if (macPrompt) onOpenChange(true);
  }, [macPrompt, onOpenChange]);

  const pickCube = useWebCubePicker(pool.first, connection, () => onOpenChange(false));
  const device = <WebTimerDeviceCenter
    triggerRef={triggerRef}
    className="trainer-device-center"
    cube={supported ? cube : undefined}
    onCube={() => {
      onOpenChange(true);
      if (!cube.status.connected) connection.start();
    }}
  />;
  const trainerControls = <>
    <div className="settings-row">
      <span>{tr({ zh: '打乱方式', en: 'Scramble mode' })}</span>
      <select className="settings-row-control-select" aria-label={tr({ zh: '智能魔方打乱方式', en: 'Smart cube scramble mode' })}
        value={practiceMode} disabled={reason === 'running'}
        onChange={event => state.setPracticeMode(event.target.value === 'virtual' ? 'virtual' : 'manual')}>
        <option value="manual">{tr({ zh: '手动打乱', en: 'Manual scramble' })}</option>
        <option value="virtual">{tr({ zh: '免打乱', en: 'Virtual scramble' })}</option>
      </select>
    </div>
    <div className="settings-row">
      <span>{tr({ zh: '训练视图', en: 'Training view' })}</span>
      <TrainerCubeViewPicker value={view} onChange={setView} />
    </div>
    {!externalTimerActive && cube.status.connected && <div className="trainer-opts-help">
      {tr({
        zh: `第一下转动开始计时，${stepLabel(stopStep ?? 'solved')}后停表`,
        en: `The first turn starts the clock. It stops at ${stepLabel(stopStep ?? 'solved')}.`,
      })}
    </div>}
  </>;
  const controls = <TimerSmartCubeSettingsFields trainerControls={trainerControls} value={settings} localize={tr}
      onChange={patch => {
        if (patch.liveCubeView !== undefined || patch.liveCubeFinish !== undefined) setView('timer');
        updateSettings(patch);
      }}
      renderBooleanControl={({ value, onChange, label, disabled }) =>
        <BoolToggle value={value} onChange={onChange} label={label} disabled={disabled} />}
      orientationControl={<TimerPreScrambleSettings only="training" value={settings} onChange={updateSettings} localize={tr} />}
    />;
  return <>
    {supported && pool.connections}
    {supported && open && <BluetoothModal
      anchorRef={triggerRef} isZh={isZh} cube={cube} {...connection.modalProps}
      {...trainingCubePanelProps(pool, !mayUseMiniProgramBridge(), activeId,
        id => { if (reason !== 'running') state.selectCube(id); },
        id => {
          const stage = state.queue?.cubes.find(c => c.id === id)?.stage;
          if (stage) return stage;
          if (id !== activeId) return 'connected';
          if (reason === 'running') return 'running';
          if (reason === 'ready') return 'active';
          if (reason === 'scrambling') return 'preparing';
          return 'connected';
        })}
      onConnect={pickCube}
      macPrompt={macPrompt} onSubmitMac={submitMac} onCancelMac={cancelMac}
      allowDeviceCalibration={reason !== 'running' && !state.canAbandon}
      onResetGyro={state.gyroEnabled && (mode === '3d' || mode === 'twizzle') ? state.calibrate : undefined}
      onClose={() => {
        pool.cancelConnect();
        connection.stop(true);
        onOpenChange(false);
      }}
    />}
    {devicePortal === undefined ? device : devicePortal && createPortal(device, devicePortal)}
    {supported && settingsPortal && createPortal(controls, settingsPortal)}
  </>;
}
