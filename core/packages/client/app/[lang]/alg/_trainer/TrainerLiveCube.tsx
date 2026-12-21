'use client';

import { useMemo, type ReactNode } from 'react';
import LiveCubeState from '@/app/[lang]/timer/_components/LiveCubeState';
import { useSettings } from '@/app/[lang]/timer/_lib/settings';
import { FaceletsCube } from '@/components/FaceletsCube';
import { tr } from '@/i18n/tr';
import { mirrorForBrand, sensorBasisForBrand } from '@cuberoot/shared/smart-cube/orientation';
import type { TrainerCubeState } from './useTrainerCube';
import { orientCubeFacelets } from '@cuberoot/shared/timer';
import { pickTrainerLiveVisual } from './trainer-live-view';

export default function TrainerLiveCube({
  state, idle,
}: {
  state: TrainerCubeState;
  /** 关闭实况或等待状态时显示的情况图。 */
  idle: ReactNode;
}) {
  const { calibrateNonce, calibrate, gyroEnabled } = state;
  const { cube, moves, quatRef, view, practiceMode, physicalMoves, physicalScramble } = state;
  const displayFacelets = cube.facelets ? orientCubeFacelets(cube.facelets, state.orientation) : null;
  const visual = pickTrainerLiveVisual(view, !!cube.facelets);
  const flatView = visual === 'qcube' || visual === 'qlast' || visual === 'q2look'
    ? visual
    : null;

  const { liveCubeView, liveCubeFinish } = useSettings();
  const mode = view === 'timer' ? liveCubeView : '3d';
  const showGyro = (visual === 'timer' || visual === '3d') && (mode === '3d' || mode === 'twizzle');
  // Virtual turns are relative to the projected case. Manual turns are already anchored.
  const log = useMemo(
    () => practiceMode === 'manual' ? physicalMoves ?? [] : [...physicalScramble.trim().split(/\s+/).filter(Boolean), ...moves],
    [physicalScramble, moves, practiceMode, physicalMoves],
  );

  return (
    <div className="trainer-live-cube" data-no-timer>
      {flatView && cube.facelets ? (
        <FaceletsCube
          fd={displayFacelets!.toLowerCase()}
          view={flatView}
          size={140}
          alt={tr({ zh: '智能魔方实时状态', en: 'Live smart-cube state' })}
        />
      ) : visual === 'idle' ? idle : (
        <div className="timer-live-cube">
          <LiveCubeState
            key={cube.status.deviceId || cube.status.deviceName}
            facelets={cube.facelets}
            moves={log}
            algAnchored={practiceMode === 'virtual' || physicalMoves !== null}
            displayOrientation={state.orientation}
            mode={mode}
            finish={liveCubeFinish}
            useGyro={gyroEnabled}
            quatRef={gyroEnabled ? quatRef : undefined}
            calibrateToken={calibrateNonce}
            sensorBasis={sensorBasisForBrand(cube.status.brand)}
            mirror={mirrorForBrand(cube.status.brand)}
          />
        </div>
      )}
      {showGyro && gyroEnabled && cube.status.hasGyro && (
        <button
          type="button"
          className="trainer-opts-btn is-ghost"
          onClick={calibrate}
          title={tr({
            zh: '把魔方当前朝向设为正面朝上的基准',
            en: 'Set the cube’s current orientation as the upright reference',
          })}
        >
          {tr({ zh: '校准朝向', en: 'Calibrate' })}
        </button>
      )}
    </div>
  );
}
