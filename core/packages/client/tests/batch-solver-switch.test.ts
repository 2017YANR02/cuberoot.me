// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import BatchSolverPage from '@/app/[lang]/scramble/batch-solver/page';
import { createBatchSolverWorker } from '@/lib/batch-solver-client';

vi.mock('@/lib/batch-solver-client', () => ({ createBatchSolverWorker: vi.fn() }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/PuzzlePicker/PuzzlePicker', () => ({
  default: ({ onSelect }: { onSelect: (name: string) => void }) =>
    createElement('button', { id: 'select-puzzle', onClick: () => onSelect('2x2x2') }),
}));
vi.mock('@/app/[lang]/scramble/batch-solver/_CaseImage', () => ({
  default: () => null, BATCH_IMAGE_KINDS: [], IMAGE_KIND_FOR_PUZZLE: {},
}));

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it.each(['#select-puzzle', '.bsv-chip:nth-of-type(2)'])('discards the old batch on %s', async selector => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const worker = { postMessage: vi.fn(), terminate: vi.fn() } as unknown as Worker;
  vi.mocked(createBatchSolverWorker).mockReturnValue(worker);
  const host = document.createElement('div');
  const root = createRoot(host);
  const click = (css: string) => act(async () => host.querySelector<HTMLButtonElement>(css)!.click());
  const sendCase = () => act(async () => worker.onmessage!(new MessageEvent('message', {
    data: { type: 'next-state', value: { index: 1, num: 1, setup: 'R' } },
  })));
  try {
    await act(async () => root.render(createElement(BatchSolverPage)));
    await click('.bsv-chip');
    await click('.bsv-run');
    expect(worker.postMessage).toHaveBeenCalledOnce();
    await sendCase();
    expect(host.querySelector('.bsv-output')).not.toBeNull();
    await click(selector);
    expect(worker.terminate).toHaveBeenCalledOnce();
    await sendCase();
    expect(host.querySelector('.bsv-output')).toBeNull();
    expect(host.querySelector('.bsv-run')).not.toBeNull();
  } finally {
    act(() => root.unmount());
  }
});
