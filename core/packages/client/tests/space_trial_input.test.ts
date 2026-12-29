import { expect, it } from 'vitest';
import { readGamepadInput } from '@/app/[lang]/space/space-input-controller';
import { TrialInput } from '@/app/[lang]/space/road-fleet/trial-input';

function pad(axes: number[], ...down: number[]) {
  const buttons = Array.from({ length: 16 }, (_, i) => ({ value: Number(down.includes(i)) }));
  return readGamepadInput([{ axes, buttons }]);
}

it('combines independent steering and look axes with keyboard, touch and pedal braking', () => {
  const input = new TrialInput();
  input.sample(pad([.5, -1, .5, -.5], 6, 7), false);
  const first = input.read();
  expect(first.brake).toBe(1);
  expect(first.throttle).toBe(0);
  expect(first.steering).toBeLessThan(0);
  expect(first.dx).toBeLessThan(0);
  expect(first.dy).toBeGreaterThan(0);
  input.physical.add('KeyA').add('ArrowLeft').add('ArrowRight');
  input.virtual.add('KeyW');
  input.sample(pad([.5, 0, .5, -.5], 6), false);
  expect(input.read()).toMatchObject({ brake: 1, throttle: 0, steering: 1, dx: 0, dy: first.dy });
  input.physical.clear();
  input.sample(readGamepadInput([]), false);
  expect(input.read()).toMatchObject({ throttle: 1, brake: 0 });
});

it('requires a fresh Menu press to resume and a released trigger before accelerating again', () => {
  const input = new TrialInput();
  expect(input.sample(pad([], 7, 9), false)).toBe('pause');
  input.clear(pad([], 7, 9));
  expect(input.sample(pad([], 7, 9), true)).toBeUndefined();
  expect(input.sample(pad([], 3, 7, 8), true)).toBeUndefined();
  expect(input.sample(pad([], 7, 9), true)).toBe('pause');
  input.clear(pad([], 7, 9));
  expect(input.sample(pad([0, 0, 1], 7, 9), false)).toBeUndefined();
  expect(input.read().dx).toBe(-1);
  expect(Math.abs(input.read().throttle)).toBe(0);
  input.sample(pad([], 6, 7), false);
  expect(input.read()).toMatchObject({ throttle: 0, brake: 1 });
  input.sample(pad([]), false);
  input.sample(pad([], 7), false);
  expect(input.read().throttle).toBe(1);
});

it('drops stale commands and axes after a disconnect or a reset', () => {
  const input = new TrialInput();
  const held = () => pad([0, -1], 3, 7, 9);
  input.sample(pad([]), false);
  input.sample(readGamepadInput([]), false);
  expect(input.sample(held(), false)).toBeUndefined();
  expect(input.changing).toBe(false);
  input.sample(pad([]), false);
  expect(input.sample(pad([], 3), false)).toBe('view');
  expect(input.sample(pad([], 3, 8), false)).toBe('reset');
  input.virtual.add('KeyW');
  input.physical.add('KeyA');
  input.clear(held());
  expect(input.sample(held(), false)).toBeUndefined();
  expect(input.changing).toBe(false);
});
