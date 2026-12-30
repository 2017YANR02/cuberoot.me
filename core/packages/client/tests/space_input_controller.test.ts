import { afterEach, expect, it, vi } from 'vitest';
import { SpaceScene } from '@/app/[lang]/space/space-scene';
import { readGamepadInput, suppressHeldGamepad, TravelKeys, travelForward, travelLateral } from '@/app/[lang]/space/space-input-controller';

function sample(axes: number[], ...pressed: number[]) {
  const buttons = Array.from({ length: 16 }, (_, index) => ({ value: Number(pressed.includes(index)) }));
  return readGamepadInput([{ axes, buttons }]);
}

it('reaches full movement and look speed at the circular stick rim while filtering drift on each axis', () => {
  const drift = sample([.16, -.15, .14, -.1]);
  expect(Math.hypot(drift.moveX, drift.moveY, drift.lookX, drift.lookY)).toBe(0);
  const diagonal = sample([Math.SQRT1_2, -Math.SQRT1_2, -.6, .8]);
  expect(Math.hypot(diagonal.moveX, diagonal.moveY)).toBeCloseTo(1);
  expect(Math.hypot(diagonal.lookX, diagonal.lookY)).toBeCloseTo(1);
  expect(diagonal.moveX).toBeCloseTo(diagonal.moveY);
  const straight = sample([NaN, -.5, -.5, .15]);
  expect(straight.moveX).toBe(0);
  expect(straight.lookY).toBe(0);
  expect(straight.moveY).toBeGreaterThan(0);
  expect(straight.moveY).toBeLessThan(1);
  expect(sample([.5, .160001]).moveX).toBeCloseTo(sample([.5, .159999]).moveX, 5);
});

it('honours the D-pad over a deflected right stick only on the requested look axis', () => {
  const input = sample([0, 0, -.17, -.6], 15);
  expect(input.lookX).toBe(1);
  expect(input.lookY).toBeLessThan(0);
});

it('keeps keyboard lift and steering in control while the free axis follows the stick or pedals', () => {
  const pad = sample([1, -.5, 0, 0], 1, 6);
  const flight = new TravelKeys(['up', 'left']).withPad(pad, false, true);
  expect(flight.has('down')).toBe(false);
  expect(travelLateral(flight)).toBe(-1);
  expect(travelForward(flight)).toBe(pad.moveY);
  expect(new TravelKeys().withPad(pad, false, true).has('down')).toBe(true);
  const car = new TravelKeys().withPad(pad, true, false);
  expect(car.has('down')).toBe(false);
  expect(travelForward(car)).toBe(-1);
  expect(pad.buttons).toBe(1 << 1);
});

it('brakes both cars and vessels on overlapping pedals without losing steering or driving from stick Y', () => {
  const input = sample([.5, -1], 6, 7);
  for (const pad of [input, readGamepadInput([{ axes: [.5, -1], buttons: [
    {}, {}, {}, {}, {}, {}, { value: .25 }, { value: .9 },
  ] }])]) {
    const keys = new TravelKeys().withPad(pad, true, false);
    expect(travelForward(keys)).toBe(0);
    expect(keys.has('forward') && keys.has('back') && keys.has('brake')).toBe(true);
    expect(travelLateral(keys)).toBeGreaterThan(0);
  }
  expect(travelForward(new TravelKeys().withPad(input, false, false))).toBe(input.moveY);
  expect(new TravelKeys(['forward']).withPad(sample([], 6), true, false).has('brake')).toBe(true);
  expect(travelForward(new TravelKeys(['back']).withPad(sample([], 7), true, false))).toBe(-1);
});

it('requires each interrupted pedal to be physically released, even across equal opposing pressure', () => {
  for (const [held, fresh] of [[7, 6], [6, 7]]) {
    let mask = suppressHeldGamepad(sample([], held), 'all');
    const read = (...down: number[]) => {
      const pad = sample([], ...down);
      mask = suppressHeldGamepad(pad, mask);
      return new TravelKeys().withPad(pad, true, false);
    };
    expect(read(held, fresh).has('brake')).toBe(true);
    expect(read(held).size).toBe(0);
    expect(travelForward(read(fresh))).toBe(fresh === 7 ? 1 : -1);
    expect(travelForward(read(held))).toBe(held === 7 ? 1 : -1);
  }
});

afterEach(() => { vi.unstubAllGlobals(); });

function controls() {
  const scene = Object.create(SpaceScene.prototype) as SpaceScene;
  const pad = { axes: [0, -1, 0, 0], buttons: Array.from({ length: 16 }, () => ({ value: 0 })) };
  const focus = vi.fn(() => true);
  const look = vi.fn();
  vi.stubGlobal('navigator', { getGamepads: () => [pad] });
  vi.stubGlobal('document', { hidden: false, hasFocus: focus });
  vi.stubGlobal('HTMLElement', class {});
  Object.assign(scene, {
    city: {}, inViewport: true, navigation: 'orbit', walkKeys: new Map(), motion: { stop: vi.fn() },
    host: { closest: () => null, hasAttribute: () => false }, look, callbacks: { pause: vi.fn() },
    entrance: { clear: vi.fn() }, heldPadControls: 0, padButtons: 0,
    enterNavigation: (mode: 'walk' | 'orbit') => {
      scene['clearMovement']();
      scene.navigation = mode;
    },
  });
  return { scene, pad, focus, look };
}

it.each([true,false])('toggles drone perspective once with Y and levels with RB (city %s)',city=>{
  const {scene,pad,focus}=controls();
  const setPerspective=vi.fn(),flightAction=vi.fn();
  Object.assign(scene,{navigation:'drone',drone:{},city:city?{}:null,setPerspective,flightAction});
  pad.axes.fill(0);
  pad.buttons[3].value=1;
  scene['sampleGamepad']();
  scene['sampleGamepad']();
  expect(setPerspective).toHaveBeenCalledTimes(1);
  expect(flightAction).not.toHaveBeenCalled();
  pad.buttons[3].value=0;
  pad.buttons[5].value=1;
  scene['sampleGamepad']();
  expect(flightAction).toHaveBeenCalledWith('horizon');
  focus.mockReturnValue(false);
  pad.buttons[3].value=1;
  scene['sampleGamepad']();
  focus.mockReturnValue(true);
  scene['sampleGamepad']();
  expect(setPerspective).toHaveBeenCalledTimes(1);
});

it('keeps the initial stick push into walking, then waits for neutral after an exit', () => {
  const { scene, pad } = controls();
  scene['sampleGamepad']();
  expect(scene['gamepadMovementActive']()).toBe(true);
  scene.setNavigation('walk');
  expect(travelForward(scene['movementKeys'](.05))).toBe(1);
  pad.buttons[1].value = 1;
  scene['sampleGamepad']();
  expect(scene.navigation).toBe('orbit');
  expect(scene['gamepadMovementActive']()).toBe(false);
  pad.buttons[1].value = 0;
  scene['sampleGamepad']();
  expect(scene['gamepadMovementActive']()).toBe(false);
  pad.axes[1] = .1;
  scene['sampleGamepad']();
  pad.axes[1] = -1;
  scene['sampleGamepad']();
  expect(scene['gamepadMovementActive']()).toBe(true);
});

it('drops held input across blur without blocking a fresh camera axis or repeating Start', () => {
  const { scene, pad, focus, look } = controls();
  scene.navigation = 'walk';
  focus.mockReturnValue(false);
  scene['sampleGamepad']();
  focus.mockReturnValue(true);
  pad.axes[2] = .8;
  pad.buttons[9].value = 1;
  scene['sampleGamepad']();
  scene['sampleGamepad']();
  expect(scene['callbacks'].pause).toHaveBeenCalledTimes(1);
  expect(scene['movementKeys'](.05).size).toBe(0);
  expect(look).toHaveBeenCalledTimes(1);
  Object.assign(scene, { gamePaused: true });
  scene['sampleGamepad']();
  expect(scene['callbacks'].pause).toHaveBeenCalledTimes(1);
  pad.buttons[9].value = 0;
  scene['sampleGamepad']();
  pad.buttons[9].value = 1;
  scene['sampleGamepad']();
  expect(scene['callbacks'].pause).toHaveBeenCalledTimes(2);
});

it('reserves each look axis for held arrows, including opposing arrows', () => {
  const { scene, pad, look } = controls();
  pad.axes = [0, 0, 1, -.5];
  scene['sampleGamepad']();
  const keys = scene['walkKeys'];
  keys.set('ArrowLeft', { direction: 'look-left', held: true, remaining: 0 });
  scene['movementKeys'](.05);
  expect(look.mock.calls[0][0]).toBeGreaterThan(0);
  expect(look.mock.calls[0][1]).toBeGreaterThan(0);
  keys.set('ArrowRight', { direction: 'look-right', held: true, remaining: 0 });
  scene['movementKeys'](.05);
  expect(look.mock.calls[1][0]).toBe(0);
});
