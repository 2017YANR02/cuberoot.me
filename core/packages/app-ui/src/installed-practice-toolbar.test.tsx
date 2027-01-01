// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createTimerStoreData } from '@cuberoot/shared/timer';
import { practiceDestination } from '@cuberoot/shared/timer/practice-destination';
import { selectedTimerPracticeContent, timerPracticeContents } from '@cuberoot/shared/timer/practice-navigation';
import { trainingEventForTarget } from '@cuberoot/shared/timer/training-catalog';
import { useTrainerStore } from '@cuberoot/timer-ui/practice/trainer-store';
import InstalledPractice from './InstalledPractice';

// The toolbar reads the real store and catalog. Leave puzzle generation and networking out.
vi.mock('@cuberoot/timer-ui/practice/RecognizeTrainer', () => ({ default: () => null }));
vi.mock('@cuberoot/timer-ui/practice/StandardTrainer', () => ({ StandardTrainer: () => null }));

let root: Root;
let wide = true;
const method = () => document.querySelector<HTMLButtonElement>('[aria-label="Practice method"]');
const options = () => [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
const option = (label: string) => options().find(item => item.textContent === label);
async function openTraining() {
  await act(async () => method()!.click());
  await act(async () => option('Training')!.click());
}
const selectedSource = () => document.querySelector('.pp-cascade-options [aria-current="page"]')?.textContent;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: wide, addEventListener() {}, removeEventListener() {} }));
  wide = true;
  root = createRoot(document.body.appendChild(document.createElement('div')));
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.replaceChildren();
  useTrainerStore.setState(useTrainerStore.getInitialState(), true);
  vi.unstubAllGlobals();
});

async function render(path: string) {
  const destination = practiceDestination(new URL(path, 'https://cuberoot.me'))!;
  const event = trainingEventForTarget(destination.target!)!;
  const entries = timerPracticeContents(event);
  const entry = selectedTimerPracticeContent(entries, event, null, destination.target);
  const startTimer = vi.fn();
  await act(async () => root.render(<InstalledPractice key={path} destination={destination} entries={entries}
    entry={entry} language="en" active owner="guest" orientation="" sheetPage="https://cuberoot.me"
    settings={createTimerStoreData(0, 'test', 'en').settings} blocked={false} gyro={{}} device={null}
    turn={{ current: null }} back={{ current: null }} running={{ current: false }} project={() => null}
    onDifficulty={vi.fn()} tools={vi.fn()} exit={vi.fn()} choose={vi.fn()} updateSettings={vi.fn()} startTimer={startTimer} />));
  return startTimer;
}

it('returns standalone shape recognition to the Square-1 timer without offering recall', async () => {
  const startTimer = await render('/sq1/cs/name/train');
  expect(method()?.textContent).toBe('Recognition');
  await act(async () => method()!.click());
  expect(options().map(option => option.textContent)).toEqual(['Training', 'Recognition']);
  await act(async () => option('Training')!.click());
  expect(startTimer).toHaveBeenCalledWith({ event: 'sq1' }, 'random');
});

it('shows a linked case only after its own set, selection and scope agree', async () => {
  await render('/alg/3x3/oll/run?cases=1');
  await act(async () => useTrainerStore.setState({ puzzle: '3x3', set: 'pll', doubleZbll: true,
    selected: ['G|One'], scope: ['G|One'], cases: [{ subgroup: 'G', name: 'One', id: 1 }] as ReturnType<typeof useTrainerStore.getState>['cases'] }));
  await openTraining();
  expect(selectedSource()).toBe('Selected cases');
  await act(async () => useTrainerStore.setState({ set: 'oll', doubleZbll: false }));
  expect(selectedSource()).toBe('Only One');
  await act(async () => useTrainerStore.setState({ selected: [] }));
  expect(selectedSource()).toBe('Selected cases');
});

it.each([true, false])('locks the method only when split is usable (wide %s)', async viewport => {
  wide = viewport;
  await render('/alg/3x3/oll/run?split=1');
  await act(async () => useTrainerStore.setState({ puzzle: '3x3', set: 'oll', selected: ['A'] }));
  await openTraining();
  expect(option('Recall')?.disabled).toBe(false);
  await act(async () => useTrainerStore.setState({ selected: ['A', 'B'] }));
  expect(!!option('Recall')).toBe(!wide);
  expect(!!option('Recognition')).toBe(!wide);
  expect(option('Selected cases')?.disabled).toBe(false);
});

it('guards invited rooms, recovers after a failed join and respects double ZBLL', async () => {
  await render('/alg/3x3/zbll/run?room=1234');
  expect(method()?.disabled).toBe(true);
  await act(async () => useTrainerStore.setState({ puzzle: '3x3', set: 'zbll', roomError: 'not found' }));
  expect(method()?.disabled).toBe(false);
  await openTraining();
  expect(option('Recall')?.disabled).toBe(false);
  await act(async () => useTrainerStore.setState({ doubleZbll: true }));
  expect(option('Recall')).toBeUndefined();
  expect(option('Selected cases')?.disabled).toBe(false);
});
