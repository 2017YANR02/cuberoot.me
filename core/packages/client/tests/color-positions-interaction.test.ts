// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import ColorPositionsPage from '@/app/[lang]/color-test/positions/page';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import { sideOrderForTop } from '@/app/[lang]/color-test/_lib/positions';
import { TRAINING_STATS_KEY, getTrainingStatsSnapshot } from '@/lib/training-stats';

vi.mock('@/components/PageBackLink', () => ({ default: () => null }));

it.each([true, false])('grades once, advances and restores the answer on return (correct=%s)', correct => {
  // Keep the original order. The first question asks for the right neighbour of side 0.
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.9999);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const choices = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.color-quiz-choice'));
  const click = (selector: string) => act(() => host.querySelector<HTMLButtonElement>(selector)!.click());
  try {
    act(() => root.render(createElement(ColorPositionsPage)));
    expect(choices()).toHaveLength(3);
    const original = host.querySelector('#position-question')!.textContent;
    const target = CUBE_COLOR_NAMES[sideOrderForTop('D')[correct ? 3 : 1]];
    const selection = choices().find(button => Object.values(target).includes(button.getAttribute('aria-label')!))!;
    expect(selection).toBeDefined();
    act(() => selection.click());
    expect(choices().every(button => button.disabled)).toBe(true);
    expect(host.querySelectorAll('.color-quiz-choice.is-correct')).toHaveLength(1);
    expect(selection.classList.contains('is-correct')).toBe(correct);
    click('.training-nav-button.is-next');
    expect(choices().every(button => !button.disabled)).toBe(true);
    click('.training-nav-button.is-previous');
    expect(host.querySelector('#position-question')!.textContent).toBe(original);
    expect(host.querySelector('.color-quiz-choice[aria-pressed=true]')?.getAttribute('aria-label')).toBe(selection.getAttribute('aria-label'));
    act(() => choices().find(button => button.getAttribute('aria-pressed') === 'false')!.click());
    expect(getTrainingStatsSnapshot()['color:positions:D']).toMatchObject({
      total: 1, correct: Number(correct), wrong: Number(!correct),
    });
  } finally {
    act(() => root.unmount());
    host.remove();
    random.mockRestore();
    localStorage.removeItem(TRAINING_STATS_KEY);
    vi.unstubAllGlobals();
  }
});
