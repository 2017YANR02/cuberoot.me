// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useStagePlayback } from '@/app/[lang]/tutorial/components/course-template/studio/useStagePlayback';
import type { StageSegment } from '@/app/[lang]/tutorial/components/course-template/studio/studio-stage-timeline';
import { newSection } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';
import CourseExtras, { CourseExtrasContext, type CourseRenderers } from '@/app/[lang]/tutorial/components/course-template/CourseExtras';

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  root = createRoot(host, { onCaughtError: () => {} });
});
afterEach(() => {
  act(() => root.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const segments: StageSegment[] = [
  { sceneId: 'a', kind: 'move', localStep: 0, move: 0, start: 0, end: 720 },
  { sceneId: 'a', kind: 'pause', localStep: 1, move: 1, start: 720, end: 1220 },
  { sceneId: 'a', kind: 'move', localStep: 2, move: 1, start: 1220, end: 1940 },
];

function playbackFixture(timeline = segments) {
  let now = 0;
  let tick: FrameRequestCallback | undefined;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { tick = fn; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { tick = undefined; });
  const seekTurn = vi.fn(), seekStep = vi.fn(), locate = vi.fn();
  const player = { current: { getPlayer: () => null, seekTurn, seekStep, setAnimationPaused: vi.fn() } };
  let control: ReturnType<typeof useStagePlayback>;
  function Harness({ cursor, sceneId, ready }: { cursor: number; sceneId: string; ready: boolean }) {
    const localStep = timeline.find(segment => segment.end > cursor)?.localStep ?? timeline.length;
    control = useStagePlayback({ cursor, sceneId, localStep, ready, player, enabled: true, segments: timeline, locate });
    return null;
  }
  return {
    render: (cursor: number, sceneId = 'a', ready = true) => act(() => root.render(createElement(Harness, { cursor, sceneId, ready }))),
    advance(ms: number) {
      now += ms;
      const next = tick;
      tick = undefined;
      act(() => next?.(now));
    },
    toggle: () => act(() => control.toggle()),
    speed: (rate: number) => act(() => control.setSpeed(rate)),
    running: () => control.running,
    seekTurn, seekStep, locate,
  };
}

it('scrubs a partial turn, pauses precisely, and preserves elapsed time across a pause and a speed change', () => {
  const p = playbackFixture();
  p.render(180);
  expect(p.seekTurn).toHaveBeenLastCalledWith(0, .25);
  p.toggle();
  p.advance(180);
  expect(p.seekTurn).toHaveBeenLastCalledWith(0, .5);
  p.advance(8);
  p.toggle();
  expect(p.locate).toHaveBeenLastCalledWith(0, 368);
  p.advance(5000);
  expect(p.locate).toHaveBeenLastCalledWith(0, 368);
  p.toggle();
  p.advance(400);
  expect(p.seekStep).toHaveBeenLastCalledWith(1);
  expect(p.locate).toHaveBeenLastCalledWith(1, 768);
  p.speed(2);
  p.advance(316);
  expect(p.seekTurn).toHaveBeenLastCalledWith(2, 180 / 720);
  p.advance(270);
  expect(p.locate).toHaveBeenLastCalledWith(3, 1940);
  expect(p.running()).toBe(false);
});

it('waits for the next scene to mount before advancing the shared clock', () => {
  const p = playbackFixture([...segments, { ...segments[0], sceneId: 'b', start: 1940, end: 2660 }]);
  p.render(1840);
  p.toggle();
  p.advance(130);
  expect(p.locate).toHaveBeenLastCalledWith(3, 1940);
  p.render(1940, 'b', false);
  p.advance(2500);
  expect(p.locate).toHaveBeenLastCalledWith(3, 1940);
  p.render(1940, 'b');
  p.advance(360);
  expect(p.seekTurn).toHaveBeenLastCalledWith(0, .5);
  expect(p.locate).toHaveBeenLastCalledWith(3, 2300);
});

it('only renders registered course components and isolates broken or unknown extensions', () => {
  const section = newSection();
  const data = { description: '<b>data only</b>' };
  section.customContent = [
    { id: 'unknown', type: 'constructor', data },
    { id: 'broken', type: 'broken', data },
    { id: 'ok', type: 'diagram', data },
  ];
  const renderers: CourseRenderers = {
    broken: () => { throw new Error('Unsupported diagram version'); },
    diagram: props => createElement('span', { 'data-step': props.step }, (props.data as typeof data).description),
  };
  act(() => root.render(createElement(CourseExtrasContext.Provider, { value: renderers },
    createElement(CourseExtras, { section, step: 3, editing: true, language: 'en' }))));
  expect(host.querySelectorAll('[role="status"]')).toHaveLength(2);
  expect(host.textContent).toContain('Custom content preserved');
  expect(host.querySelector('b')).toBeNull();
  expect(host.querySelector('[data-step="3"]')?.textContent).toBe(data.description);
});
