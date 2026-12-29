import { isRecoveredMove } from './smart-cube/recovered-move';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8');
const solo = readFileSync(new URL(import.meta.resolve('@cuberoot/timer-ui/TimerSoloPage')), 'utf8');
const battleModes = readFileSync(new URL('./BattleModes.tsx', import.meta.url), 'utf8');
const copy = readFileSync(new URL('./copy.ts', import.meta.url), 'utf8');

describe('Mobile capability surface guard', () => {
  it('routes every player option to shared in-app local or online modes', () => {
    const playersControl = app.match(/<TimerPlayersSelect[\s\S]*?\/>/)?.[0];

    expect(playersControl).toBeDefined();
    expect(playersControl).not.toContain('readOnly');
    expect(playersControl).toContain('onChange');
    expect(playersControl).toContain('value={1}');
    expect(app).toContain('<LocalBattleMode');
    expect(app).toContain('<NetBattleMode');
    expect(app).not.toMatch(/[?&]players=/);
    expect(app).not.toMatch(/openFullTimer|openTimerMode/);
    expect(app).toMatch(/timingRunningRef\.current\s*\|\|\s*battleModeActiveRef\.current/);
  });

  it('does not expose Stackmat without a native microphone adapter', () => {
    const deviceActions = app.match(/<TimerDeviceCenter[\s\S]*?\/>/)?.[0];

    expect(deviceActions).toBeDefined();
    expect(deviceActions).not.toContain('onMicrophone');
    expect(deviceActions).not.toContain('microphoneAriaLabel');
    expect(copy).not.toMatch(/coming soon|即将推出|暂未开放/i);
  });

  it('uses the shared smart-cube device surface without losing direct scan', () => {
    expect(app).toContain('<TimerSmartCubeDeviceModal');
    expect(app).toContain('onConnect={connectSmartCube}');
    expect(app).toContain('onDisconnect={disconnectSmartCube}');
    expect(app).toContain('onResetState={panelCube.resetState ? resetSmartCubeState : undefined}');
    expect(app).toContain('openOverlayRef.current = TIMER_OVERLAY_IDS.smartCubeDevice');
    expect(app).toContain("if (panelCube.phase === 'idle' || panelCube.phase === 'error')");
    expect(app).toContain('void connectSmartCube().catch(() => undefined)');
    expect(app).toContain('onSelect: openSmartCubeDevice');
    expect(app).not.toContain('onConnect={toggleSmartCube}');
  });

  it('keeps the installed timer surface aligned with the shared Web layout contract', () => {
    expect(app).toContain('<TimerSoloPage');
    expect(app).toContain('timing={{');
    expect(solo).toContain('...canvas } = timing');
    expect(solo).toContain('<TimingSurface {...canvas}');
    expect(solo).toContain('layout="solo"');
    expect(app).toContain('<TimerScrambleStrip');
    expect(app).toContain('<LiveCubeState');
    expect(app).toContain('<TimerSmartCubeDeviceModal');
    expect(app).toContain('<TimerDeviceCenter');
    expect(app).not.toContain('className="live-cube-calibrate"');
  });

  it('routes clipboard writes through the installed host capability', () => {
    expect(app).toContain('host.writeClipboardText');
    expect(app).toContain('writeClipboardText={host.writeClipboardText}');
    expect(battleModes).toContain('copyKind: "invite"');
    expect(battleModes).toContain('writeClipboardText(inviteUrl)');
    expect(battleModes).toContain('url: inviteUrl');
    expect(battleModes).toContain('copyScramble: { text: scramble, writeText: writeClipboardText }');
    expect(`${app}\n${battleModes}`).not.toContain('navigator.clipboard');
  });

  it('classifies estimated timestamps as recovered turns on every battle seat', () => {
    const extraSeats = readFileSync(new URL('./InstalledLocalBattleMode.tsx', import.meta.url), 'utf8');
    expect(extraSeats).toContain('onMove(move, at, facelets, clock, isRecoveredMove(metadata))');
    for (const metadata of [{ estimatedTime: true }, { delayed: true }, { futureHistory: true }]) {
      expect(isRecoveredMove(metadata)).toBe(true);
    }
    expect(isRecoveredMove({ estimatedTime: false })).toBe(false);
    expect(isRecoveredMove()).toBe(false);
  });

  it('routes Solo smart-cube timing through the shared controller', () => {
    const onMove = app.match(/onMove: \(move, timestamp, facelets, metadata, clock\) => \{[\s\S]*?(?=\n    onSolved:)/)?.[0];
    const controller = app.match(/const cubeTimerOptions = useMemo<SmartCubeSoloTimerControllerOptions[\s\S]*?\n  \}\), \[attemptSplitRecorder\]\)/)?.[0];

    expect(onMove).toBeDefined();
    expect(controller).toBeDefined();
    expect(onMove).toContain('if (timerModeRef.current !== 1)');
    expect(onMove).toContain('const futureHistory = metadata?.futureHistory === true');
    // Battle hosts need recovered turns for active solves. Mark them so only live input can start one.
    expect(onMove).toMatch(/if \(timerModeRef\.current !== 1\) \{\s*battleSmartCubeHandlersRef\.current\?\.onMove\(move, timestamp, facelets, clock, isRecoveredMove\(metadata\)\);\s*return;/);
    expect(onMove).toContain('smartCubeSoloController.move({ facelets, metadata, move, timestamp, clock })');
    expect(onMove).toContain('smartCubeAnchorController.move(move, timestamp)');
    expect(onMove!.indexOf('smartCubeAnchorController.move(move, timestamp)'))
      .toBeLessThan(onMove!.indexOf('smartCubeSoloController.move'));
    expect(controller).toMatch(/canStartAttempt: .*trainingRef\.current\.active\(\).*: attemptCanStartRef\.current/);
    expect(onMove).toContain('trainingRef.current.move(id, { facelets, metadata, move, timestamp, clock })');
    expect(app).toContain('new SmartCubeSoloTimerController(cubeTimerOptions)');
    expect(app).toContain('timer: cubeTimerOptions');
    expect(controller).toContain('isTimingEnabled: () => timingEnabledRef.current');
    expect(controller).toMatch(/autoReadyOnScramble: \(\) => trainingRef\.current \? true : trainingTimingMode\(\) \? trainingTimingMode\(\) !== 'manual'\s*: storeRef\.current\?\.settings\.bluetoothAutoReady === 'scrambled'/);
    expect(controller).toContain('startFromCube: (timestamp, clock) => timerRef.current.startFromCube(timestamp, clock)');
    expect(controller).toContain('smartCubeAttemptProducerRef.current.recordMove(move, timestamp, clock)');
    expect(controller).toContain('attemptSplitRecorder.observeMoves');
    expect(controller).toContain('smartCubeMoveSubscribersRef.current');
    expect(app).toContain('smartCubeAttemptProducerRef.current.begin(startedAtMs, connectedSmartCubeRef.current,');
    expect(app).toMatch(/smartCubeAttemptProducerRef\.current\.begin\(startedAtMs, connectedSmartCubeRef\.current,\s*storeRef\.current\?\.settings\.recordGyro && reference && initial\s*\? \{ reference, initial, orientation: timerSmartCubeTrainingOrientation\(activeEvent, storeRef\.current\?\.settings\.preScrT\) \}\s*: undefined, cubeStart\)/);
    expect(app).toContain('new SmartCubeSoloTimerController');
    expect(app).toContain('id: currentScrambleEntry.id');
    expect(app).toContain('smartCubeSoloController.setConnected(connected && !trainingRef.current)');
    expect(app).toContain("smartCubeSoloController.setRunning(!trainingRef.current && timer.machine.phase === 'running')");
    expect(app).toContain('smartCubeSoloController.syncFacelets(smartCube.facelets)');
    expect(app).toMatch(/syncFacelets\(smartCube\.facelets\);[\s\S]*?currentScrambleEntry\?\.id,[\s\S]*?smartCube\.phase,[\s\S]*?smartCubeTarget,[\s\S]*?timer\.machine\.phase,[\s\S]*?timerMode,/);
    expect(app).toContain('hint={smartCubeGuidance.hint}');
    expect(app).toContain('correctionActive={smartCubeGuidance.correctionActive}');
    expect(app).not.toContain('createSmartCubeGuidanceController');
    expect(app).not.toContain('verifySmartCubeScramble');
    expect(app).not.toContain('createSmartCubeFixupRequester');
    expect(app).not.toContain('smartCubeGuidanceCompleteRef');
    expect(app).toMatch(/smartCubeAttemptProducerRef\.current\.finishSolveFields\(solve\)[\s\S]*?repository\.savePreparedSolve\(solve, sessionId\)/);
    expect(app).toMatch(/repository\.savePreparedSolve\(solve, sessionId\)[\s\S]*?setPendingSolves/);
    expect(app).toContain('repository.savePreparedSolve(pending.solve, pending.sessionId)');
    expect(app).toContain('onUndo={retryPendingSolve}');
    expect(app).toContain('durationMs={null}');
    expect(app).toContain('actionBusy={retryingPendingSolve}');
    expect(app).toContain('copy.saveFailed(pendingSolves.length)');
    expect(app).toContain('smartCubeSoloController.solved(timestamp, clock)');
    expect(controller).toContain('timerRef.current.stopFromCube(timestamp, clock)');
    // Scramble verification and the shared still/double-flick gesture are the
    // two explicit ready sources; neither may bypass the shared controller.
    expect(controller).toContain('timerRef.current.armFromCube(timestamp, clock)');
    expect(app).toContain('useAutoReady({');
    expect(battleModes.match(/timer\.armFromCube\b/g)).toHaveLength(1);
    expect(battleModes).toMatch(/const netGuidance = useBattleCube\(\{[\s\S]*?onReady: timer\.armFromCube,/);
    const battleCube = readFileSync(new URL('./use-battle-cube.ts', import.meta.url), 'utf8');
    expect(battleCube).toContain('createSmartCubeGuidanceController({');
    expect(battleCube).toContain('createTimerAutoReadyController(');
  });
});
