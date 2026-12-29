import { isRecoveredMove } from './smart-cube/recovered-move';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LiveSmartCubeAnchor, type LiveSmartCubeAnchorSnapshot } from '@cuberoot/shared/smart-cube/anchor';
import { mirrorForBrand, sensorBasisForBrand, type Quat } from '@cuberoot/shared/smart-cube/orientation';
import type { TimerSmartCubeSettings } from '@cuberoot/shared/timer';
import LiveCubeState from '@cuberoot/timer-ui/LiveCubeState';
import { LocalBattleMode, type BattleSmartCubeHandlers, type LocalBattleModeProps } from './BattleModes';
import { solveMobileSmartCubeAnchor } from './smart-cube/fixup';
import type { BleTransport } from './smart-cube/transport';
import { useInstalledSmartCube } from './smart-cube/use-smart-cube';

type Props = LocalBattleModeProps & {
  createExtraCubeTransport?: () => BleTransport;
  liveCubeSettings?: Pick<TimerSmartCubeSettings, 'liveCubeView' | 'liveCubeFinish' | 'gyroEnabled'> & { liveCubeTurnSound?: boolean };
};

export function InstalledLocalBattleMode({ createExtraCubeTransport, liveCubeSettings, ...props }: Props) {
  return createExtraCubeTransport
    ? <LocalBattleWithCubeSlots {...props} createTransport={createExtraCubeTransport} liveCubeSettings={liveCubeSettings} />
    : <LocalBattleMode {...props} />;
}

function LocalBattleWithCubeSlots({ createTransport, liveCubeSettings, ...props }: LocalBattleModeProps & {
  createTransport(): BleTransport;
  liveCubeSettings?: Props['liveCubeSettings'];
}) {
  const handlers = useRef<readonly BattleSmartCubeHandlers[]>([]);
  const setHandlers = useCallback((value: readonly BattleSmartCubeHandlers[]) => { handlers.current = value; }, []);
  const p2 = useLocalBattleCubeSlot(0, createTransport, props.language, handlers, liveCubeSettings);
  const p3 = useLocalBattleCubeSlot(1, createTransport, props.language, handlers, liveCubeSettings);
  const p4 = useLocalBattleCubeSlot(2, createTransport, props.language, handlers, liveCubeSettings);
  return <LocalBattleMode {...props} extraSmartCubes={[p2, p3, p4]} onExtraCubeHandlersChange={setHandlers} />;
}

function useLocalBattleCubeSlot(index: number, createTransport: () => BleTransport, language: LocalBattleModeProps['language'],
  handlers: { current: readonly BattleSmartCubeHandlers[] }, display: Props['liveCubeSettings']) {
  const [snapshot, setSnapshot] = useState<LiveSmartCubeAnchorSnapshot>({ moves: [], algAnchored: false });
  const [anchor] = useState(() => new LiveSmartCubeAnchor({ solve: solveMobileSmartCubeAnchor, onChange: setSnapshot }));
  const [calibration, setCalibration] = useState(0);
  const quatRef = useRef<Quat | null>(null);
  const cube = useInstalledSmartCube(createTransport, {
    language,
    onMove(move, at, facelets, metadata, clock) {
      anchor.move(move, at);
      handlers.current[index]?.onMove(move, at, facelets, clock, isRecoveredMove(metadata));
    },
    onSolved: (at, clock) => handlers.current[index]?.onSolved(at, clock),
    onGyro(q, at) {
      quatRef.current = q;
      handlers.current[index]?.onGyro?.(q, at);
    },
    onConnectionEvent(event) {
      if (event.kind === 'disconnected' || event.kind === 'error') handlers.current[index]?.onConnectionLost?.();
    },
  });
  useEffect(() => {
    anchor.setConnection(cube.phase === 'connected' ? cube.deviceName : null);
    anchor.observeFacelets(cube.facelets);
  }, [anchor, cube.deviceName, cube.facelets, cube.phase]);
  useEffect(() => () => anchor.setConnection(null), [anchor]);
  return {
    cube,
    calibrate: () => setCalibration(value => value + 1),
    renderLiveCube: (facelets: string) => <div className="timer-live-cube" data-no-timer>
      <LiveCubeState deviceName={cube.deviceName} facelets={facelets} algAnchored={snapshot.algAnchored} moves={snapshot.moves}
        liveSource={anchor} calibrateToken={calibration} language={language}
        mode={display?.liveCubeView} finish={display?.liveCubeFinish} turnSound={display?.liveCubeTurnSound} useGyro={display?.gyroEnabled}
        quatRef={quatRef} sensorBasis={sensorBasisForBrand(cube.model)} mirror={mirrorForBrand(cube.model)} />
    </div>,
  };
}
