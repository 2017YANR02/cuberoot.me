import { beforeEach, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import type Practice from '../app/[lang]/tutorial/lbl/Practice';
const state = vi.hoisted(() => ({
  route: { view: 'practice', step: 'corners', case: '2' },
  setRoute: vi.fn(), props: null as null | Parameters<typeof Practice>[0],
}));
vi.mock('nuqs', () => ({ parseAsString: {}, useQueryStates: () => [state.route, state.setRoute] }));
vi.mock('../app/[lang]/tutorial/lbl/Practice', () => ({ default: (props: Parameters<typeof Practice>[0]) => { state.props = props; return null; } }));
import PracticeRoute from '../app/[lang]/tutorial/lbl/PracticeRoute';
beforeEach(() => { state.setRoute.mockClear(); state.route = { view: 'practice', step: 'corners', case: '2' }; });
const render = () => { renderToString(createElement(PracticeRoute)); return state.props!; };
it('restores the shared chapter and displayed exercise number', () => {
  const props = render();
  expect(props.step.id).toBe('corners');
  expect(props.initialIndex).toBe(1);
  props.onIndexChange!(2);
  expect(state.setRoute).toHaveBeenCalledWith({ step: 'corners', case: '3' });
});
it('crosses chapter boundaries into the first or last exercise', () => {
  const props = render();
  props.onNextChapter!();
  expect(state.setRoute).toHaveBeenLastCalledWith({ step: 'middle', case: '1' });
  props.onPreviousChapter!();
  expect(state.setRoute).toHaveBeenLastCalledWith({ step: 'cross', case: '1' });
});
it('places the single white edge between the last daisy exercise and the first corner exercise', () => {
  state.route = { view: 'practice', step: 'daisy', case: '6' };
  render().onNextChapter!();
  expect(state.setRoute).toHaveBeenLastCalledWith({ step: 'cross', case: '1' });

  state.route = { view: 'practice', step: 'cross', case: '1' };
  const whiteEdge = render();
  expect(whiteEdge.extraExample?.title.zh).toBe('白棱归位');
  expect(whiteEdge.exampleOrder).toEqual([]);
  whiteEdge.onNextChapter!();
  expect(state.setRoute).toHaveBeenLastCalledWith({ step: 'corners', case: '1' });
  whiteEdge.onPreviousChapter!();
  expect(state.setRoute).toHaveBeenLastCalledWith({ step: 'daisy', case: '6' });
});
it('returns the numbered white-edge exercise to its own tutorial section', () => {
  state.route = { view: 'practice', step: 'cross', case: '1' };
  const props = render();
  expect(props.initialIndex).toBe(0);
  expect(props.extraExample?.title.zh).toBe('白棱归位');
  props.onClose();
  expect(state.setRoute).toHaveBeenLastCalledWith({ view: null, step: 'cross', case: null, section: 'white-edge' }, { history: 'push' });
});
it('rejects the retired white-edge practice URL', () => {
  state.route = { view: 'practice', step: 'cross', case: 'white-edge' };
  expect(render).toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  expect(state.setRoute).not.toHaveBeenCalled();
});
it('falls back for invalid parameters and disables the global previous action', () => {
  state.route = { view: 'practice', step: 'invalid', case: '-1' };
  const props = render();
  expect(props.step.id).toBe('daisy');
  expect(props.initialIndex).toBe(0);
  expect(props.onPreviousChapter).toBeUndefined();
});
it('keeps the existing drag practice entry and lesson review history', () => {
  const props = render();
  props.onClose();
  expect(state.setRoute).toHaveBeenCalledWith({ view: null, step: 'corners', case: '2', section: null }, { history: 'push' });
});
