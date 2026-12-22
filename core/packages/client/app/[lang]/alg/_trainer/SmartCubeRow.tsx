'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { TrainerCubeSettings } from '@cuberoot/timer-ui/practice/TrainerCubeSettings';
import { WebTimerDeviceCenter, useBluetoothButtonRef, useWebCubePicker } from '@/app/[lang]/timer/_shared/WebTimerDevices';
import '@/components/wca-source.css';
import '@cuberoot/timer-ui/timer-settings-panel.css';
import { updateSettings, useSettings } from '@/app/[lang]/timer/_lib/settings';
import BluetoothModal from '@/components/BluetoothModal';
import { mayUseMiniProgramBridge } from '@/lib/bluetooth';
import { trainingCubePanelProps } from '@/app/[lang]/timer/_shared/useTrainingCubes';
import { useSmartCubeConnection } from '@/lib/bluetooth/useSmartCubeConnection';
import type { TrainerCubeState } from './useTrainerCube';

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
  const { cube, pool, activeId, reason, view, macPrompt, submitMac, cancelMac } = state;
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
  const controls = <TrainerCubeSettings state={state} settings={settings} updateSettings={updateSettings}
    externalTimerActive={externalTimerActive} />;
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
