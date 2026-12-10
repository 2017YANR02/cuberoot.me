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
  it('samples the same wide turn and notation pause across different hand playback frame rates', () => {
    const play = (cadence: number[]) => {
      const cube = new Cube(3);
      const angles: number[] = [];
      const tick = vi.fn((dt: number) => {
        if (dt) angles.push(cube.table.groups.x[2].angle);
        return true;
      });
      const world: World = Object.assign(Object.create(World.prototype), { hands: { tick } });
      const moves = [new TwistAction('r'), new TwistAction('.')];
      let step = 0;
      const stop = world.startHandPlayback(cube, () => {
        if (cube.busy) return;
        if (step === moves.length) return false;
        expect(cube.twister.twist(moves[step++], false, false, 12)).toBe(true);
      });
      try {
        for (let i = 0; i < 120; i++) world.tickHands(cadence[i % cadence.length]);
        expect(step).toBe(moves.length);
        expect(cube.busy).toBe(false);
        expect(angles.some(angle => angle !== 0)).toBe(true);
        return angles;
      } finally {
        stop();
        cube.dispose();
      }
    };
    expect(play([8, 44, 19, 11])).toEqual(play([1000 / 60]));
  });

  it('shows intermediate hand poses even when the renderer falls behind', () => {
    const cube = new Cube(3);
    const tick = vi.fn(() => true);
    const world: World = Object.assign(Object.create(World.prototype), { hands: { tick } });
    const stop = world.startHandPlayback(cube, () => {});
    try {
      tick.mockClear();
      for (const elapsed of [100, 250, 1000]) {
        world.tickHands(elapsed);
        expect(tick).toHaveBeenCalledTimes(2);
        tick.mockClear();
      }
    } finally {
      stop();
      cube.dispose();
    }
    world.tickHands(100);
    expect(tick).toHaveBeenCalledWith(1000 / 30);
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
    expect(simSpeedToTicks(100)).toBe(10);
    expect(simSpeedToTps(100)).toBe(6);
    expect(simStepDurationMs(6)).toBeCloseTo(1000 / 6);
    expect(simTpsToSpeed(0.5)).toBe(0);
    expect(simTpsToSpeed(6)).toBe(100);
    expect(simSpeedToTicks(Number.NaN)).toBe(65);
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
