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
  function prepare() {
    const initial = beginContinuity('333', 'U R F')!;
    const cube = new SmartCubeSessionController({ now: () => 100 });
    const device = cube.open();
    expect(armSmartContinuity(initial, cube.getFacelets())).toBeNull();
    device.move('U', 100);
    device.move('R', 300);
    device.move('F', 500);
    const attempt = armSmartContinuity(initial, cube.getFacelets())!;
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

  it('invalidates dropped turns, disconnects, estimated times, and clock resets', () => {
    const { send, device } = prepare();
    device.move("F'", 2000);
    expect(send("R'", 2300).status).toBe('invalid');
    const disconnected = prepare();
    disconnected.send("F'", 2000);
    disconnected.attempt.interrupt();
    expect(disconnected.send("R'", 2200).status).toBe('invalid');
    expect(prepare().send("F'").status).toBe('invalid');
    expect(prepare().send("F'", 2000, { estimatedTime: true }).status).toBe('invalid');
    expect(prepare().send("F'", 2000, { futureHistory: true }).status).toBe('invalid');
    const restarted = prepare();
    restarted.send("F'", 2000);
    expect(restarted.send("R'", 1000).status).toBe('invalid');
  });
});
