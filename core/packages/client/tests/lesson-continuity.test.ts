import { CUBE_ORIENTATIONS, orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { platformDrillCompleteInFrame } from '@cuberoot/shared/platform-drill-state';
import { isSolvedFaces, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';
import { isPlatformTimerTask, platformTaskQualifies } from '@cuberoot/shared/platform';
import { createGanV4DecodeState, decodeGanV4Frame } from '@cuberoot/shared/smart-cube/gan-v4';
import { ganV4HistoryFrame, ganV4MoveFrame } from './_bt_frame_fixtures';
import { SmartCubeSessionController } from '@cuberoot/shared/smart-cube/session';
import { describe, expect, it } from 'vitest';
import { armSmartContinuity, beginContinuity, continuityTurn } from '@/app/[lang]/timer/_shell/LessonContinuityRun';

describe('lesson slow turns', () => {
  it.each(['222', '333', '444', '555', '666', '777'])('measures actual turns and pauses on %s', id => {
    const wide = Number(id[0]) >= 6 ? '3Rw' : Number(id[0]) >= 4 ? 'Rw' : 'R';
    let run = beginContinuity(id, `${wide} U2 F'`)!;
    run = continuityTurn(run, 'F', 3400);
    run = continuityTurn(run, 'U2', 3650);
    expect(run.status).toBe('active');
    run = continuityTurn(run, wide + "'", 4500);
    expect(run.status).toBe('solved');
    expect(run.trace).toEqual({ ms: 1100, moveTimesMs: [0, 250, 1100], moves: ['F', 'U2', wide + "'"] });
    expect(run.metrics?.longestGapMs).toBe(850);
    expect(continuityTurn(run, 'D', 6000)).toBe(run);
  });

  it('accepts a solved cube in another orientation', () => {
    const run = beginContinuity('222', 'U R')!;
    expect(continuityTurn(continuityTurn(run, "R'", 1000), "D'", 1800).status).toBe('solved');
  });

  it('rejects bad setups and ignores illegal layer turns', () => {
    for (const input of ['R invalid', "R R'", 'Rw U', '3Rw F', '']) expect(beginContinuity('333', input)).toBeNull();
    expect(beginContinuity('444', '3Fw')).toBeNull();
    expect(beginContinuity('pyram', 'L U')).toBeNull();
    const run = beginContinuity('333', 'R U')!;
    expect(continuityTurn(run, 'Rw', 900)).toBe(run);
  });

  it('cannot score an unmeasurable trace', () => {
    expect(continuityTurn(beginContinuity('333', 'R')!, "R'", 0).status).toBe('invalid');
    const run = continuityTurn(beginContinuity('333', 'R U')!, "U'", 1000);
    for (const time of [900, 1000, 86_401_001]) {
      expect(continuityTurn(run, "R'", time).status).toBe('invalid');
    }
  });
});

describe('lesson smart cube measurements', () => {
  function prepare(maxGapMs?: number) {
    const initial = beginContinuity('333', 'U R F')!;
    const cube = new SmartCubeSessionController({ now: () => 100 });
    const device = cube.open();
    expect(armSmartContinuity(initial, cube.getFacelets())).toBeNull();
    device.move('U', 100);
    device.move('R', 300);
    device.move('F', 500);
    const attempt = armSmartContinuity(initial, cube.getFacelets(), maxGapMs)!;
    function send(move: string, at?: number, metadata?: { estimatedTime?: boolean; futureHistory?: boolean }) {
      const event = device.move(move, at)!;
      return attempt.move(event.move, event.timestamp, event.facelets, metadata, event.clock);
    }
    return { send, attempt, device };
  }

  it('uses the device clock even when a whole batch arrives at the same host time', () => {
    const { send } = prepare();
    send("F'", 2000);
    send("R'", 2310);
    const result = send("U'", 2820);
    expect(result.status).toBe('solved');
    expect(result.trace.moveTimesMs).toEqual([0, 310, 820]);
    expect(result.metrics?.longestGapMs).toBe(510);
  });

  it('rejects the final turn if the reported stickers disagree with the solved state', () => {
    const { send, device, attempt } = prepare();
    send("F'", 2100);
    send("R'", 2600);
    const event = device.move("U'", 3100)!;
    const otherState = device.move('R', 3200)!;
    expect(attempt.move(event.move, event.timestamp, otherState.facelets, undefined, event.clock).status).toBe('invalid');
  });

  it('accepts an interpolated GAN v4 0xD1 turn for speed and TPS but never for pause limits', () => {
    const state = createGanV4DecodeState();
    state.sync.seed(0);
    const decode = (bytes: number[]) => decodeGanV4Frame(Uint8Array.from(bytes), state);
    const first = decode(ganV4MoveFrame(1, 2, 1, 2000));
    expect(decode(ganV4MoveFrame(3, 0, 1, 2400))).toEqual([]);
    const recovered = decode(ganV4HistoryFrame(3, [{ axis: 1, pow: 1 }, { axis: 5, pow: 1 }]));
    expect(recovered).toEqual([{ mv: "R'", ts: 2200, estimatedTime: true }, { mv: "U'", ts: 2400 }]);
    const play = (maxGapMs?: number) => {
      const { send } = prepare(maxGapMs);
      return [...first, ...recovered].map(move => send(move.mv, move.ts, move));
    };
    const result = play().at(-1)!;
    expect(result.status).toBe('solved');
    expect(result.trace).toEqual({ moves: ["F'", "R'", "U'"], moveTimesMs: [0, 200, 400], ms: 400, estimatedTime: true });
    expect(result.metrics?.tps).toBe(5);
    const task = { eventId: '333', targetCount: 1, maxMs: 400 };
    for (const rule of [task, { ...task, minTps: 5 }, { ...task, minTps: 5, maxMs: null }]) {
      expect(platformTaskQualifies(rule, { ms: result.trace.ms, penalty: 'ok' }, result.trace.moveTimesMs)).toBe(true);
    }
    expect(play(500).map(turn => turn.status)).toEqual(['active', 'invalid', 'invalid']);
  });

  it('counts both opposite sensors at the same device time without inventing a gap', () => {
    const { send } = prepare(100);
    send("F'", 2000);
    send("R'", 2100);
    send('L', 2100);
    send("L'", 2200);
    const result = send("U'", 2300);
    expect(result.status).toBe('solved');
    expect(result.trace.moveTimesMs).toEqual([0, 100, 100, 200, 300]);
    expect(result.metrics).toEqual({ longestGapMs: 100, tps: 4000 / 300 });
    expect(platformTaskQualifies({ eventId: '333', targetCount: 1, maxMs: 300, minTps: 13, maxGapMs: 100 },
      { ms: 300, penalty: 'ok' }, result.trace.moveTimesMs)).toBe(true);
    const zero = prepare();
    zero.send("F'", 1000);
    zero.send("R'", 1000);
    expect(zero.send("U'", 1000).status).toBe('invalid');
  });

  it('invalidates missing moves, disconnects, unavailable clocks, future history and clock resets', () => {
    const { send, device } = prepare();
    device.move("F'", 2000);
    expect(send("R'", 2300).status).toBe('invalid');
    const disconnected = prepare();
    disconnected.send("F'", 2000);
    disconnected.attempt.interrupt();
    expect(disconnected.send("R'", 2200).status).toBe('invalid');
    expect(prepare().send("F'").status).toBe('invalid');
    expect(prepare().send("F'", undefined, { estimatedTime: true }).status).toBe('invalid');
    expect(prepare().send("F'", 2000, { futureHistory: true }).status).toBe('invalid');
    const restarted = prepare();
    restarted.send("F'", 2000);
    expect(restarted.send("R'", 1000).status).toBe('invalid');
  });
});

describe('lesson task rules', () => {
  const rule = { eventId: '333', targetCount: 5, maxMs: 3000, minTps: 2, maxTps: 4, maxGapMs: 500 };
  it('requires every enabled metric, including inspection penalties and unrounded gaps', () => {
    expect(isPlatformTimerTask(rule)).toBe(true);
    expect(isPlatformTimerTask({ ...rule, drill: 'slow' })).toBe(true);
    expect(isPlatformTimerTask({ ...rule, minTps: 4.1 })).toBe(false);
    expect(isPlatformTimerTask({ ...rule, eventId: 'pyram' })).toBe(false);
    expect(platformTaskQualifies(rule, { ms: 1000, penalty: '+2' }, [0, 500, 1000])).toBe(true);
    expect(platformTaskQualifies(rule, { ms: 1001, penalty: '+2' }, [0, 400, 800, 1001])).toBe(false);
    expect(platformTaskQualifies(rule, { ms: 1000, penalty: 'ok' }, [0, 501, 1000])).toBe(false);
    expect(platformTaskQualifies(rule, { ms: 1000, penalty: 'ok' })).toBe(false);
    expect(platformTaskQualifies({ ...rule, maxGapMs: undefined }, { ms: 1001, penalty: 'ok' }, [0, 500, 1001])).toBe(false);
    expect(platformTaskQualifies(rule, { ms: 499, penalty: 'ok' }, [0, 250, 499])).toBe(false);
  });
  it('uses the Pyraminx V mask without timing tips or waiting for a full restoration', () => {
    const start = beginContinuity('pyram', 'U L R', 'v')!;
    expect(start).toBeTruthy();
    expect(continuityTurn(start, 'r', 0)).toBe(start);
    expect(continuityTurn(start, 'R2', 0)).toBe(start);
    const first = continuityTurn(start, "R'", 500);
    expect(first.status).toBe('active');
    const last = continuityTurn(first, "L'", 900);
    expect(last.status).toBe('solved');
    expect(last.trace.ms).toBe(400);
  });
  // Unlike a rotated setup, here the device follows the displayed scramble
  // verbatim in UF. Only the goal frame changes, with the cube still unsolved.
  it.each(CUBE_ORIENTATIONS)('stops a standard UF setup on the first partial goal in $label', ({ value }) => {
    const colors = orientedFaceColors(value);
    const inGrip = (alg: string) => alg.split(' ').map(move => colors[move[0] as keyof CubeFaces] + move.slice(1));
    for (const [drill, setup, finish] of [
      ['cross', 'R U F', "F' R'"],
      ['fb', "R U R' U R F B", "B' F'"],
      ['eoline', 'R U L F B', "B' F'"],
      ['f2l', "F R U R' U' F' L U L'", "L U' L'"],
    ]) {
      const scramble = inGrip(setup);
      const initial = beginContinuity('333', scramble.join(' '), drill)!;
      const cube = new SmartCubeSessionController({ now: () => 100 });
      const driver = cube.open();
      scramble.forEach((move, index) => driver.move(move, 100 * index));
      const attempt = armSmartContinuity(initial, cube.getFacelets())!;
      const moves = inGrip(finish);
      const turns = moves.map((move, index) => {
        const event = driver.move(move, 2000 + index * 250)!;
        return attempt.move(move, event.timestamp, event.facelets, undefined, event.clock);
      });
      expect(turns.slice(0, -1).every(turn => turn.status === 'active'), drill).toBe(true);
      const last = turns.at(-1)!;
      expect(last.status, drill).toBe('solved');
      expect(last.trace.moves, drill).toEqual(moves);
      expect(last.trace.ms, drill).toBe((moves.length - 1) * 250);
      const faces = last.faces as CubeFaces;
      expect(isSolvedFaces(faces)).toBe(false);
      expect(platformDrillCompleteInFrame(drill, faces, value), drill).toBe(true);
      if (drill === 'cross' && colors.D !== 'D') expect(platformDrillCompleteInFrame(drill, faces)).toBe(false);
      expect(platformTaskQualifies({ eventId: '333', drill, targetCount: 1, minTps: 4, maxMs: 500 },
        { ms: last.trace.ms, penalty: 'ok' }, last.trace.moveTimesMs)).toBe(true);
    }
  });

  it.each(CUBE_ORIENTATIONS)('locks grip $label through the first completed Cross', ({ value }) => {
    const initial = beginContinuity('333oh', 'R U F', 'cross')!;
    const colors = orientedFaceColors(value);
    const cube = new SmartCubeSessionController({ now: () => 100 });
    const driver = cube.open();
    driver.move(colors.R, 100);
    driver.move(colors.U, 200);
    driver.move(colors.F, 300);
    const attempt = armSmartContinuity(initial, cube.getFacelets())!;
    const turn = (token: string, time: number) => {
      const event = driver.move(token, time)!;
      return attempt.move(event.move, event.timestamp, event.facelets, undefined, event.clock);
    };
    expect(turn(colors.F + "'", 500).status).toBe('active');
    const result = turn(colors.R + "'", 800);
    expect(result.status).toBe('solved');
    expect(result.trace).toEqual({ ms: 300, moves: ["F'", "R'"], moveTimesMs: [0, 300] });
    expect(turn(colors.L, 1000)).toBe(result);
  });
});
