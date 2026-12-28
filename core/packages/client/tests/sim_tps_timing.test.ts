import { afterEach, describe, expect, it, vi } from 'vitest';
import Cube from '@/app/[lang]/sim/engine/nxn/cube';
import { TwistAction } from '@/app/[lang]/sim/engine/nxn/twister';
import World from '@/app/[lang]/sim/engine/world';
import ClockBoard from '@/app/[lang]/sim/engine/clock/clockBoard';
import { DEFAULT_SETTINGS } from '@/app/[lang]/sim/SettingDrawer';
import tweener, { Tween } from '@/app/[lang]/sim/engine/tweener';
import { timing } from '@/app/[lang]/sim/engine/tweenTiming';
import {
  SIM_DEFAULT_TPS,
  elapsedMsToSimTicks,
  formulaTurnTicks,
  simSpeedToTicks,
  simSpeedToTps,
  simStepDurationMs,
  simTpsToSpeed,
  uniformSimTimeline,
} from '@/lib/sim_timing';

afterEach(() => {
  tweener.finish();
  timing.frames = 30;
});

describe('sim TPS timing', () => {
  it('keeps both slices of a wide turn at the same angle through the last frame', () => {
    const cube = new Cube(3);
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => ++now);
    try {
      expect(cube.twister.twist(new TwistAction("l'"), false, false, 60)).toBe(true);
      expect(tweener.length).toBe(2);
      const [outside, middle] = cube.table.groups.x;
      for (const frameMs of [250, 1000, 1001, 1002, 1100]) {
        for (const tween of [...tweener.tweens]) {
          if (tween.updateAt(frameMs)) tweener.cancel(tween);
        }
        expect(outside.angle).toBe(middle.angle);
      }
      expect(cube.busy).toBe(false);
    } finally {
      clock.mockRestore();
      tweener.finish();
      cube.dispose();
    }
  });
  it('reaches the same wide-turn angle and pause boundary across render cadences', () => {
    const play = (cadence: number[]) => {
      const cube = new Cube(3);
      const world: World = Object.create(World.prototype);
      const moves = [new TwistAction('r'), new TwistAction('.')];
      let step = 0;
      const stop = world.startHandPlayback(cube, () => {
        if (step === moves.length) return false;
        expect(cube.twister.twist(moves[step++], false, false, 12)).toBe(true);
      });
      try {
        for (const dt of cadence) world.tickHands(dt); // 125 ms into a 200 ms turn
        const angle = cube.table.groups.x[2].angle;
        expect(angle).not.toBe(0);
        world.tickHands(175);
        expect(step).toBe(2);
        expect(cube.twister.remainingTicks).toBeCloseTo(6);
        world.tickHands(100);
        expect(cube.busy).toBe(false);
        return angle;
      } finally {
        stop();
        cube.dispose();
      }
    };
    expect(play([8, 44, 19, 54])).toBeCloseTo(play([125]), 10);
  });

  it.each([0.5, 2, 6, 12])('includes finger preparation in each beat at %s TPS', tps => {
    for (const cadence of [[1000 / 60], [1000 / 120], [1000 / 144], [8, 19, 75, 11, 42]]) {
      const cube = new Cube(3);
      let readyMs = 0;
      const tick = (dt: number) => {
        expect(dt).toBeLessThanOrEqual(100.00001);
        if (!cube.busy) readyMs += dt;
        return true;
      };
      const world: World = Object.assign(Object.create(World.prototype), { hands: { tick } });
      const tokens = ['R', 'U2', 'F'];
      let step = 0;
      const stop = world.startHandPlayback(cube, prepared => {
        if (step === tokens.length) return false;
        if (readyMs < 300) return;
        readyMs = 0;
        expect(cube.twister.twist(new TwistAction(tokens[step++]), false, false, formulaTurnTicks(1, prepared))).toBe(true);
      }, 60 / tps);
      try {
        let time = 0, frame = 0;
        for (let beat = 1; beat <= tokens.length; beat++) {
          const end = beat * 1000 / tps;
          while (end - time > 0.000001) {
            const dt = Math.min(cadence[frame++ % cadence.length], end - time);
            world.tickHands(dt);
            time += dt;
          }
          expect(step).toBe(beat);
          expect(cube.twister.remainingTicks).toBeCloseTo(0, 8);
        }
        world.tickHands(1);
        expect(cube.busy).toBe(false);
      } finally {
        stop();
        cube.dispose();
      }
    }
  });

  it('presents the solved hand frame with its matching half turn, even across a missed paint', () => {
    const cube = new Cube(3);
    const start = cube.serialize();
    const layer = cube.table.groups.x[2];
    let pose = 0, shown = 0, published = 0;
    const surface = { bytes: 8, read: () => pose, display: (angle: number) => { shown = angle; } };
    const hands = {
      isEnabled: true,
      playbackSurface: () => surface,
      samplePlayback: (source: Cube, run: () => void) => {
        hands.tick = () => { pose = source.table.groups.x[2].angle; };
        run();
      },
      tick: () => {},
    };
    const world: World = Object.assign(Object.create(World.prototype), { cube, hands });
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    try {
      cube.twister.halfTurnDirection = () => -1;
      const stop = world.bufferHandPlayback(cube, 5, 0, 1, (_, rehearsal) => {
        if (!rehearsal || rehearsal.step) return false;
        rehearsal.step++;
        rehearsal.publish(() => published++);
        rehearsal.cube.twister.twist(new TwistAction('R2'), false, false, 60);
      }, vi.fn(), vi.fn(), vi.fn());
      vi.runAllTimers();
      expect(published).toBe(0);
      expect(cube.serialize()).toBe(start);
      cube.twister.halfTurnDirection = () => 1;
      world.tickHands(16);
      expect(published).toBe(1);
      expect(layer.angle).toBeLessThan(0);
      expect(shown).toBe(layer.angle);
      world.tickHands(1000 / 30);
      expect(shown).toBe(layer.angle);
      world.tickHands(100);
      expect(cube.busy).toBe(false);
      expect(cube.serialize()).not.toBe(start);
      stop?.();
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
      cube.dispose();
    }
  });

  it('applies a new TPS to the unfinished part of the current turn', () => {
    const cube = new Cube(3);
    const world: World = Object.create(World.prototype);
    let stop = world.startHandPlayback(cube, () => {
      cube.twister.twist(new TwistAction('R'), false, false, 60);
    }, 60);
    try {
      world.tickHands(250);
      expect(cube.twister.remainingTicks).toBeCloseTo(45);
      stop();
      stop = world.startHandPlayback(cube, () => false, 30);
      world.tickHands(375);
      expect(cube.busy).toBe(false);
    } finally {
      stop();
      cube.dispose();
    }
  });

  it('excludes elapsed time before playback started on a slow first paint', () => {
    const cube = new Cube(3);
    const world: World = Object.create(World.prototype);
    const time = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const stop = world.startHandPlayback(cube, () => { cube.twister.twist(new TwistAction('R'), false, false, 60); });
    try {
      world.tickHands(500, 1010);
      expect(cube.twister.remainingTicks).toBeCloseTo(59.4);
    } finally {
      stop();
      time.mockRestore();
      cube.dispose();
    }
  });

  it('freezes a single cube mid-turn and preserves its queued move on resume', () => {
    const pausedCube = new Cube(3), otherCube = new Cube(3);
    try {
      timing.frames = 60;
      pausedCube.twister.push('R U');
      otherCube.twister.push('F');
      tweener.update(15);
      const groups = Object.values(pausedCube.table.groups).flat();
      const angles = groups.map(group => group.angle);
      expect(angles.some(angle => angle !== 0)).toBe(true);
      pausedCube.twister.setAnimationPaused(true);
      tweener.update(60);
      expect(groups.map(group => group.angle)).toEqual(angles);
      expect(pausedCube.twister.backlog).toBe(2);
      expect(otherCube.twister.backlog).toBe(0);
      pausedCube.twister.setAnimationPaused(false);
      tweener.update(45);
      expect(pausedCube.twister.backlog).toBe(1);
      tweener.update(60);
      expect(pausedCube.twister.backlog).toBe(0);
    } finally {
      pausedCube.dispose(); otherCube.dispose();
    }
  });
  it('maps the slider to exact bounded TPS durations', () => {
    expect(simSpeedToTicks(0)).toBe(120);
    expect(simSpeedToTps(0)).toBe(0.5);
    expect(simStepDurationMs(0.5)).toBe(2000);
    expect(simSpeedToTicks(100)).toBe(5);
    expect(simSpeedToTps(100)).toBe(12);
    expect(simStepDurationMs(6)).toBeCloseTo(1000 / 6);
    expect(simTpsToSpeed(0.5)).toBe(0);
    expect(simTpsToSpeed(12)).toBe(100);
    expect(simSpeedToTicks(Number.NaN)).toBe(62.5);
    expect(simSpeedToTps(simTpsToSpeed(SIM_DEFAULT_TPS))).toBeCloseTo(1.0, 12);
    expect(simSpeedToTps(DEFAULT_SETTINGS.speed)).toBeCloseTo(1.0, 12);
  });

  it('finishes at the same elapsed time at 60 Hz and 240 Hz', () => {
    const run = (hz: number): number => {
      let elapsedMs = 0;
      const tween = new Tween(0, 1, 60, (v) => v >= 1);
      while (elapsedMs < 2000) {
        const frameMs = 1000 / hz;
        elapsedMs += frameMs;
        if (tween.update(elapsedMsToSimTicks(frameMs))) return elapsedMs;
      }
      throw new Error('tween did not finish');
    };

    expect(run(60)).toBeCloseTo(1000, 8);
    expect(run(240)).toBeCloseTo(1000, 8);
  });

  it('gives U2, slices and rotations one NxN beat each', () => {
    timing.frames = 60;
    const cube = new Cube(3);
    try {
      for (const token of ['U', 'U2', 'M', 'E', 'S', 'x', 'y', 'z']) {
        expect(cube.twister.twist(new TwistAction(token), false, true), token).toBe(true);
        expect(tweener.tweens.length, token).toBeGreaterThan(0);
        expect(tweener.tweens.every((tween) => tween.duration === 60), token).toBe(true);
        tweener.finish();
      }
    } finally {
      cube.dispose();
    }
  });

  it('stores a per-action live duration without changing shared /sim timing', () => {
    timing.frames = 60;
    const liveCube = new Cube(3);
    const simCube = new Cube(3);
    try {
      liveCube.twister.push('R', false, 1, 7.2);
      expect(tweener.tweens).toHaveLength(1);
      expect(tweener.tweens[0].duration).toBe(7.2);
      liveCube.twister.finish();

      simCube.twister.push('R');
      expect(tweener.tweens).toHaveLength(1);
      expect(tweener.tweens[0].duration).toBe(60);
    } finally {
      liveCube.twister.finish();
      simCube.twister.finish();
      liveCube.dispose();
      simCube.dispose();
    }
  });

  it('counts the active NxN turn in the live backlog', () => {
    const cube = new Cube(3);
    try {
      cube.twister.push('R U');
      expect(cube.busy).toBe(true);
      expect(cube.twister.length).toBe(1);
      expect(cube.twister.backlog).toBe(2);
      cube.twister.finish();
      expect(cube.twister.backlog).toBe(0);
    } finally {
      cube.twister.finish();
      cube.dispose();
    }
  });

  it('gives every shared non-NxN token one beat regardless of magnitude', () => {
    timing.frames = 60;
    const board = new ClockBoard();
    for (const token of ['UR1+', 'UR6+', 'y2']) {
      board.twister.push(token);
      expect(tweener.tweens).toHaveLength(1);
      expect(tweener.tweens[0].duration, token).toBe(60);
      board.twister.finish();
    }
  });

  it('builds a one-beat-per-leaf cubing.js timeline', () => {
    const leaves = ['U2', 'M', 'x'];
    expect(uniformSimTimeline(leaves)).toEqual([
      { animLeaf: 'U2', start: 0, end: 1000 },
      { animLeaf: 'M', start: 1000, end: 2000 },
      { animLeaf: 'x', start: 2000, end: 3000 },
    ]);
  });
});
