// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PlatformTimerTask } from '@cuberoot/shared/platform';
import { smartCubeTargetFacelets, SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import { SmartCubeSessionController } from '@cuberoot/shared/smart-cube/session';
import type { CubeMoveMetadata } from '@/lib/bluetooth';
import { createLessonSensor, LessonContinuity } from '@/app/[lang]/timer/_shell/LessonContinuity';

vi.mock('@/i18n/tr', () => ({ useLang: () => 'en' }));

const rule: PlatformTimerTask = { eventId: '333', targetCount: 5, maxMs: null, maxTps: 2, maxGapMs: 1000 };
const scramble = 'R U F';
const target = smartCubeTargetFacelets(scramble)!;
let root: Root;
let host: HTMLElement;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

function setup(task = rule) {
  const sensor = createLessonSensor(task, scramble)!;
  const cube = new SmartCubeSessionController<CubeMoveMetadata>({
    now: () => 100,
    onMove: event => sensor.move(event.move, event.timestamp, event.facelets, event.metadata, event.clock),
  });
  const device = cube.open();
  const reset = vi.fn(sensor.reset);
  act(() => root.render(createElement(LessonContinuity, { sensor, rule: task, onReset: reset })));
  return { sensor, cube, device, reset };
}

it('arms only on the verified scramble, reports live metrics and returns one solve per round', () => {
  const { sensor, device } = setup();
  act(() => {
    device.move('R', 100);
    device.move('L', 200);
    device.move("L'", 300);
    device.move('U', 400);
  });
  expect(sensor.snapshot()).toBeNull();
  act(() => { device.move('F', 500); });
  expect(sensor.snapshot()).toMatchObject({ status: 'active', startedAt: null, trace: { moves: [] } });
  expect(host.textContent).toContain('Scramble verified');
  expect(host.querySelector('dl')).toBeNull();
  act(() => {
    device.move("F'", 600);
    device.move("U'", 900);
  });
  expect([...host.querySelectorAll('dd')].map(value => value.textContent)).toEqual(['2', '0.300', '3.33']);
  expect(host.querySelector('dd[data-over=true]')?.textContent).toBe('3.33');
  act(() => { device.move("R'", 1400); });
  const solved = sensor.snapshot();
  expect(solved?.status).toBe('solved');
  expect(solved?.trace).toEqual({ moves: ["F'", "U'", "R'"], ms: 800, moveTimesMs: [0, 300, 800] });
  act(() => {
    device.move('R', 1500);
    sensor.sync(target);
  });
  expect(sensor.snapshot()).toBe(solved);
});

it.each(['222', '333', '333oh'])('accepts %s already scrambled when connecting and waits for the first turn', eventId => {
  const { sensor, cube, device } = setup({ ...rule, eventId });
  expect(device.adoptFacelets(target)).toBe(true);
  act(() => sensor.sync(cube.getFacelets()!));
  expect(sensor.snapshot()?.startedAt).toBeNull();
  act(() => { device.move("F'", 100); });
  expect(sensor.snapshot()?.trace).toMatchObject({ moves: ["F'"], moveTimesMs: [0] });
  act(() => { device.move("U'", 1200); });
  expect(host.querySelector('dd[data-over=true]')?.textContent).toBe('1.100');
});

it('drops the interrupted trace on disconnect and ignores late turns from the previous lease', () => {
  const { sensor, cube, device } = setup();
  device.adoptFacelets(target);
  act(() => {
    sensor.sync(target);
    device.move("F'", 100);
  });
  expect(sensor.snapshot()?.trace.moves).toEqual(["F'"]);
  cube.close();
  act(() => sensor.reset());
  expect(sensor.snapshot()).toBeNull();
  expect(host.querySelector('dl')).toBeNull();
  const reconnected = cube.open();
  expect(device.move("U'", 200)).toBeNull();
  reconnected.adoptFacelets(target);
  act(() => sensor.sync(cube.getFacelets()!));
  expect(sensor.snapshot()).toMatchObject({ startedAt: null, trace: { moves: [] } });
});

it('rejects a state jump even to solved and can reset after another verified setup', () => {
  const { sensor, device, reset } = setup();
  device.adoptFacelets(target);
  act(() => {
    sensor.sync(target);
    device.move("F'", 100);
    sensor.sync(SOLVED_SMART_CUBE_FACELETS);
  });
  expect(sensor.snapshot()?.status).toBe('invalid');
  expect(host.querySelector('[role=alert]')).not.toBeNull();
  act(() => { device.move('F', 200); });
  expect(sensor.snapshot()?.startedAt).toBeNull();
  act(() => host.querySelector('button')!.click());
  expect(reset).toHaveBeenCalledOnce();
  expect(sensor.snapshot()).toBeNull();
  expect(host.querySelector('button')).toBeNull();
});

it('does not arm from a future history frame or show an estimated pause as measured', () => {
  const { sensor, device } = setup({ ...rule, maxGapMs: undefined });
  act(() => {
    device.move('R', 100);
    device.move('U', 200);
    device.move('F', 300, { futureHistory: true });
  });
  expect(sensor.snapshot()).toBeNull();
  act(() => {
    sensor.sync(target);
    device.move("F'", 400);
    device.move("U'", 800, { estimatedTime: true });
  });
  expect([...host.querySelectorAll('dd')].map(value => value.textContent)).toEqual(['2', '—', '2.50']);
});

it('leaves unsupported events and invalid setups to the regular timer', () => {
  expect(createLessonSensor({ ...rule, eventId: '444' }, scramble)).toBeUndefined();
  expect(createLessonSensor(rule, "R R'")).toBeUndefined();
});
