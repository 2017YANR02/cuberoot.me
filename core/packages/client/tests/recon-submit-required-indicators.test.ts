// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ReconSubmitForm from '@/app/[lang]/recon/submit/ReconSubmitForm';
import AltSubmitForm from '@/app/[lang]/recon/[id]/alt/AltSubmitForm';
import ReconReuseModal from '@/app/[lang]/recon/submit/ReconReuseModal';
import { uploadReconVideo, addRecon, updateRecon, checkDuplicate, getRecon, listRecons, updateAlternative, addAlternative, listPersonRecons } from '@/lib/recon-api';
import { checkReconCompletion } from '@cuberoot/shared/recon-completion';

const fixture = vi.hoisted(() => ({
  user: { uid: 7, wcaId: '2025TEST01', name: 'Default Solver' } as null | { uid: number; wcaId: string; name: string; isAdmin?: boolean },
  searchParams: new URLSearchParams(),
  changeSolution: null as null | ((value: string) => void),
}));

vi.mock('@cuberoot/shared/recon-completion', async original => ({
  ...await original<typeof import('@cuberoot/shared/recon-completion')>(),
  checkReconCompletion: vi.fn(async () => ({ status: 'unchecked' })),
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/zh/recon/submit',
  useParams: () => ({ lang: 'zh' }),
  useSearchParams: () => fixture.searchParams,
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('@/app/[lang]/recon/revalidate-action', () => ({ revalidateRecon: vi.fn(async () => {}) }));
vi.mock('@/lib/auth-store', async original => ({
  ...await original<typeof import('@/lib/auth-store')>(),
  getAuthUser: () => fixture.user,
  authActions: { login: vi.fn() },
  useAuthStore: Object.assign((selector: (state: unknown) => unknown) => selector({ user: fixture.user, login: vi.fn() }), { getState: () => ({ user: fixture.user }) }),
  useAuthUser: () => fixture.user,
}));
vi.mock('@/lib/recon-api', async original => ({
  ...await original<typeof import('@/lib/recon-api')>(),
  addRecon: vi.fn(async () => ({ id: 42 })),
  getRecon: vi.fn(),
  listPersonRecons: vi.fn(),
  addAlternative: vi.fn(),
  updateAlternative: vi.fn(),
  listRecons: vi.fn(async () => []),
  updateRecon: vi.fn(async () => ({ ok: true })),
  deleteRecon: vi.fn(),
  uploadReconVideo: vi.fn(),
  checkDuplicate: vi.fn(async () => ({ exists: false })),
  fetchMethodCubeHistory: vi.fn(async () => ({ methods: [], cubes: [] })),
}));
vi.mock('@/hooks/useMembership', () => ({ useMembership: () => ({ isMember: true }) }));
vi.mock('@/hooks/useRequireMembership', () => ({ useRequireMembership: () => () => true }));
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));
vi.mock('@/lib/comp-search', async original => ({ ...await original<typeof import('@/lib/comp-search')>(), loadComps: vi.fn(async () => []) }));
vi.mock('@/lib/comp-wcif', async original => ({
  ...await original<typeof import('@/lib/comp-wcif')>(),
  fetchCompRounds: vi.fn(async () => ({})),
}));
vi.mock('@/lib/wca-results-api', async original => ({
  ...await original<typeof import('@/lib/wca-results-api')>(),
  fetchAttempts: vi.fn(async () => null),
  fetchResultRow: vi.fn(async () => null),
  fetchScrambleGroups: vi.fn(async () => ['A', 'B']),
  fetchMatchingScrambleGroup: vi.fn(async () => null),
  fetchScrambles: vi.fn(async () => null),
  fetchOptimalScrambles: vi.fn(async () => null),
}));
vi.mock('@/app/[lang]/recon/submit/SubmitVideoReview', () => ({
  default: ({ onUse }: { onUse(file: File, draft: { solution: string; inferredScramble: string }): void }) =>
    createElement('button', { type: 'button', 'data-use-video': true, onClick: () =>
      onUse(new File(['clip'], 'clip.mp4', { type: 'video/mp4' }), { solution: "R'", inferredScramble: 'R' }) }),
}));
vi.mock('@/components/ReconPlayerPane', () => ({ default: () => null }));
vi.mock('@/components/ReconSolutionField', () => ({
  default: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => {
    fixture.changeSolution = onChange;
    return createElement('textarea', {
      'data-editor': true,
      className: 'submit-field-textarea submit-solution-textarea',
      value,
      onChange: (event: { target: { value: string } }) => onChange(event.target.value),
    });
  },
}));

let host: HTMLDivElement;
let root: Root;
if (!HTMLElement.prototype.scrollIntoView) HTMLElement.prototype.scrollIntoView = vi.fn();

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  fixture.user = { uid: 7, wcaId: '2025TEST01', name: 'Default Solver' };
  fixture.searchParams = new URLSearchParams();
  vi.mocked(addRecon).mockReset().mockResolvedValue({ id: 42 } as Awaited<ReturnType<typeof addRecon>>);
  vi.mocked(listRecons).mockReset().mockResolvedValue([]);
  vi.mocked(checkDuplicate).mockReset().mockResolvedValue({ exists: false });
  vi.mocked(checkReconCompletion).mockReset().mockResolvedValue({ status: 'unchecked' });
  vi.mocked(getRecon).mockReset();
  vi.mocked(updateRecon).mockClear();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

const render = (editId?: string) => act(async () => {
  root.render(createElement<{ editId?: string }>(ReconSubmitForm, { editId }));
});

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('ReconSubmitForm editing', () => {
  const solve = {
    id: 7, event: '3bld', official: 'non_wca', person: 'Default Solver', addedById: '2025TEST01',
    solution: "R'", wcaScramble: 'R', rawTime: 10.02, average: 18.03, execTime: 7.01,
    memoTime: 3.01, solveNum: 2, tps: 4,
  } as Awaited<ReturnType<typeof getRecon>>;

  it('offers one removal action per video and keeps a blank field after the last clear', async () => {
    const first = 'https://example.com/1', second = 'https://example.com/2';
    vi.mocked(getRecon).mockResolvedValueOnce({ ...solve, videoUrl: first + '\n\n' + second });
    await render('7');
    const removals = () => host.querySelectorAll<HTMLButtonElement>('.submit-video-heading button:not(.submit-video-add)');
    const values = () => [...host.querySelectorAll<HTMLTextAreaElement>('.submit-video-group textarea')].map(el => el.value);
    expect(removals()).toHaveLength(2);
    await act(async () => removals()[0].click());
    expect(values()).toEqual([second]);
    expect(removals()).toHaveLength(1);
    await act(async () => removals()[0].click());
    expect(values()).toEqual(['']);
    expect(removals()).toHaveLength(0);
  });

  it('keeps the unregistered reconstructor on an auth refresh during edit', async () => {
    vi.mocked(getRecon).mockResolvedValueOnce({ ...solve, reconer: 'Other author' });
    await render('7');
    fixture.user = { ...fixture.user!, name: 'Refreshed editor' };
    await render('7');
    await act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());
    expect(updateRecon).toHaveBeenCalledWith(7, expect.objectContaining({
      reconer: 'Other author', reconerId: '',
    }));
  });

  it('preflights the same normalized scramble as the final edit', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(getRecon).mockResolvedValueOnce(solve);
      await render('7');
      await act(async () => setNativeValue(host.querySelector<HTMLTextAreaElement>('.submit-scramble-textarea')!, ' RU  F\n   B '));
      await act(async () => { await vi.advanceTimersByTimeAsync(500); });
      const params = vi.mocked(checkDuplicate).mock.calls.at(-1)![0];
      expect(params.wcaScramble).toBe('R U F\nB');
      await act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());
      expect(updateRecon).toHaveBeenCalledWith(7, expect.objectContaining({ wcaScramble: params.wcaScramble }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('routes an existing attempt to the original page and its alternative form without an override', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(getRecon).mockResolvedValueOnce(solve);
      vi.mocked(checkDuplicate).mockResolvedValueOnce({ exists: true, id: 2914, sameAttempt: true });
      await render('7');
      await act(async () => { await vi.advanceTimersByTimeAsync(500); });
      expect(host.querySelector('.submit-existing-recon a[href$="/recon/2914"]')).toBeTruthy();
      expect(host.querySelector('.submit-actions a[href$="/recon/2914/alt"]')).toBeTruthy();
      expect(host.querySelector('.submit-actions button.submit-btn-primary')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('drops the previous duplicate immediately, ignores late matches and permits a save during debounce', async () => {
    vi.useFakeTimers();
    try {
      const late = Promise.withResolvers<{ exists: boolean; id: number }>();
      vi.mocked(checkDuplicate)
        .mockResolvedValueOnce({ exists: true, id: 11 })
        .mockReturnValueOnce(late.promise)
        .mockResolvedValueOnce({ exists: false });
      vi.mocked(getRecon).mockResolvedValueOnce({ ...solve });
      await render('7');
      const change = (value: string) => act(async () =>
        setNativeValue(host.querySelector<HTMLTextAreaElement>('.submit-scramble-textarea')!, value));
      const waitForCheck = () => act(async () => { await vi.advanceTimersByTimeAsync(500); });
      await waitForCheck();
      expect(host.querySelector('.submit-existing-recon a[href$="/recon/11"]')).toBeTruthy();
      await change('U');
      expect(host.querySelector('.submit-existing-recon')).toBeNull();
      await waitForCheck();
      await change('F');
      expect(vi.mocked(checkDuplicate).mock.calls[1][1]?.aborted).toBe(true);
      await waitForCheck();
      await act(async () => late.resolve({ exists: true, id: 12 }));
      expect(host.querySelector('.submit-existing-recon')).toBeNull();
      await change('D');
      await act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());
      expect(updateRecon).toHaveBeenCalledWith(7, expect.objectContaining({ wcaScramble: 'D' }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('clears every derived statistic when removing a solution to keep only timing', async () => {
    vi.mocked(getRecon).mockResolvedValueOnce({ ...solve, pickupTime: 0.1, putdownTime: 0.2, stm: 1, pll: 'A' });
    await render('7');
    await act(async () => fixture.changeSolution!(''));
    await act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());
    expect(updateRecon).toHaveBeenCalledWith(7, expect.objectContaining({
      recordType: 'timing', solution: '', pickupTime: 0.1, putdownTime: 0.2,
      stm: null, tps: null, oll: null, pll: null, ollShort: null, pllShort: null, freePair: null,
      yRot: null, regrip: null, lockup: null, crossType: null, crossStm: null, f2l: null,
      ll: null, sMove: null, crossColor: null,
    }));
  });

  it('submits explicit clears for the result, blind times, solve number, and TPS', async () => {
    vi.mocked(getRecon).mockResolvedValueOnce(solve);
    await render('7');
    const inputs = [...host.querySelectorAll('input')];
    for (const value of ['10.02', '18.03', '7.01', '2']) {
      const input = inputs.find(el => el.value === value);
      expect(input, value).toBeDefined();
      await act(async () => setNativeValue(input!, value === '18.03' ? '12x' : ''));
    }
    await act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());
    expect(updateRecon).toHaveBeenCalledWith(7, expect.objectContaining({
      rawTime: null, value: '', average: null, execTime: null, memoTime: null, solveNum: null, tps: null,
    }));
  });
});

it('applies the video draft, retries a failed upload and reuses it after a failed save', async () => {
  const url = 'https://example.com/review.mp4';
  vi.mocked(uploadReconVideo).mockReset().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ id: 7, url });
  vi.mocked(addRecon).mockRejectedValueOnce(new Error('retry save'));
  await render();
  const input = host.querySelector<HTMLInputElement>('input[type=file][accept*="video"]')!;
  Object.defineProperty(input, 'files', { value: [new File(['raw'], 'source.mp4', { type: 'video/mp4' })] });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await vi.waitFor(() => expect(document.querySelector('[data-use-video]')).not.toBeNull());
  await act(async () => document.querySelector<HTMLButtonElement>('[data-use-video]')!.click());
  const submit = () => act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());
  expect(host.querySelector<HTMLTextAreaElement>('[data-editor]')?.value).toBe("R'");
  await submit();
  expect(host.textContent).toContain('offline');
  expect(addRecon).not.toHaveBeenCalled();
  await submit();
  expect(host.textContent).toContain('retry save');
  await submit();
  expect(uploadReconVideo).toHaveBeenCalledTimes(2);
  expect(vi.mocked(uploadReconVideo).mock.calls.map(([file]) => file.name)).toEqual(['clip.mp4', 'clip.mp4']);
  expect(addRecon).toHaveBeenCalledTimes(2);
  for (const [data] of vi.mocked(addRecon).mock.calls) {
    expect(data).toMatchObject({ scramble: 'R', solution: "R'", videoUrl: url });
  }
});

describe('ReconSubmitForm required indicators', () => {
  it('shows red asterisk indicators on solver, event, and solution without a top legend', async () => {
    await render();
    expect(host.querySelector('.submit-required-legend')).toBeNull();

    const solverField = host.querySelector('.submit-solver-pill')!.closest('.submit-field')!;
    expect(solverField.querySelector('[data-required-badge="true"]')).not.toBeNull();

    const eventField = host.querySelector('.submit-hero .submit-field-fit')!;
    expect(eventField.querySelector('[data-required-badge="true"]')).not.toBeNull();

    const solutionField = host.querySelector('[data-editor]')!.closest('.submit-field')!;
    expect(solutionField.querySelector('[data-required-badge="true"]')).not.toBeNull();

    await act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());
    expect(solutionField.classList.contains('submit-field--invalid')).toBe(true);
    expect(addRecon).not.toHaveBeenCalled();
  });

  it('highlights the solver field when submitting without a solver', async () => {
    await render();
    await act(async () => host.querySelector<HTMLButtonElement>('.submit-solver-pill button')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());

    const solverField = host.querySelector('.submit-hero > .submit-field')!;
    expect(solverField.classList.contains('submit-field--invalid')).toBe(true);
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('switches required badges dynamically when entering timing-only durations', async () => {
    await render();
    const durationFields = [...host.querySelectorAll('.submit-field-duration')];
    expect(durationFields).toHaveLength(2);
    expect(durationFields.every(f => !f.querySelector('[data-required-badge="true"]'))).toBe(true);

    const pickupInput = durationFields[0].querySelector<HTMLInputElement>('input')!;
    await act(async () => setNativeValue(pickupInput, '0.25'));

    // Solution becomes optional in timing-only mode; both pickup & putdown become required.
    const solutionField = host.querySelector('[data-editor]')!.closest('.submit-field')!;
    expect(solutionField.querySelector('[data-required-badge="true"]')).toBeNull();
    expect(durationFields[0].querySelector('[data-required-badge="true"]')).not.toBeNull();
    expect(durationFields[1].querySelector('[data-required-badge="true"]')).not.toBeNull();

    // Submitting with only pickup filled highlights the missing putdown field directly.
    await act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());
    expect(durationFields[1].classList.contains('submit-field--invalid')).toBe(true);
    expect(durationFields[1].querySelector('[role="alert"]')).not.toBeNull();
    expect(addRecon).not.toHaveBeenCalled();
  });

  it('marks group required when a published WCA round has multiple groups', async () => {
    fixture.searchParams = new URLSearchParams({
      event: '3x3', round: '1', solveNum: '1', official: 'wca', compWcaId: 'Example2026', comp: 'Example 2026',
      personId: '2025TEST01', person: 'Default Solver',
    });
    await render();

    const groupField = host.querySelector('.submit-group-compare')?.closest('.submit-field');
    expect(groupField).not.toBeNull();
    expect(groupField?.querySelector('[data-required-badge="true"]')).not.toBeNull();
    expect(groupField?.classList.contains('submit-field--invalid')).toBe(true);
  });

  it('shows the required badge and invalid state on unsolved reason when submitting an unsolved solve', async () => {
    vi.mocked(checkReconCompletion).mockResolvedValue({ status: 'unsolved' });
    await render();
    await act(async () => fixture.changeSolution!('R'));
    await act(async () => host.querySelector<HTMLButtonElement>('.submit-btn-primary')!.click());

    const reasonField = host.querySelector('textarea[required]')?.closest('.submit-field');
    expect(reasonField).not.toBeNull();
    expect(reasonField?.querySelector('[data-required-badge="true"]')).not.toBeNull();
    expect(reasonField?.classList.contains('submit-field--invalid')).toBe(true);
    expect(addRecon).not.toHaveBeenCalled();
  });
});

describe('reconstruction draft protection', () => {
  const solve = {
    id: 42, event: '3x3', scramble: 'U',
    alternatives: [{ solution: 'R', addedById: '2025TEST01', addedBy: 'Solver', createdAt: 123 }],
  } as Awaited<ReturnType<typeof getRecon>>;

  it('waits for a signed-in viewer before reading the parent or seeding the editor', async () => {
    const user = fixture.user;
    fixture.user = null;
    vi.mocked(getRecon).mockResolvedValueOnce(solve);
    const renderEditor = () => act(async () => root.render(createElement(AltSubmitForm, { parentId: '42', editIdx: 0 })));
    await renderEditor();
    expect(getRecon).not.toHaveBeenCalled();
    fixture.user = user;
    await renderEditor();
    expect(getRecon).toHaveBeenCalledOnce();
    expect(host.querySelector<HTMLTextAreaElement>('[data-editor]')?.value).toBe('R');
  });

  it('submits one alternative when two clicks arrive before React re-renders', async () => {
    vi.mocked(getRecon).mockResolvedValueOnce(solve);
    vi.mocked(addAlternative).mockClear().mockResolvedValueOnce([]);
    await act(async () => root.render(createElement(AltSubmitForm, { parentId: '42' })));
    await act(async () => fixture.changeSolution!('R U'));
    const save = host.querySelector<HTMLButtonElement>('.submit-actions .recon-btn-edit')!;
    await act(async () => { save.click(); save.click(); });
    expect(addAlternative).toHaveBeenCalledTimes(1);
  });

  it.each(['add', 'edit'])('keeps the %s form and input mounted on save failure', async mode => {
    vi.mocked(getRecon).mockResolvedValueOnce(solve);
    if (mode === 'add') vi.mocked(addAlternative).mockRejectedValueOnce(new TypeError('Failed to fetch'));
    else vi.mocked(updateAlternative).mockRejectedValueOnce(Object.assign(new Error('Changed'), { status: 409 }));
    await act(async () => root.render(createElement(AltSubmitForm, { parentId: '42', editIdx: mode === 'edit' ? 0 : undefined })));
    const editor = host.querySelector<HTMLTextAreaElement>('[data-editor]')!;
    await act(async () => fixture.changeSolution!("R U R'"));
    const save = host.querySelector<HTMLButtonElement>('.submit-actions .recon-btn-edit')!;
    await act(async () => save.click());
    expect(host.querySelector('[data-editor]')).toBe(editor);
    expect(editor.value).toBe("R U R'");
    expect(host.querySelector('[role=alert]')?.textContent).toBeTruthy();
    expect(save.disabled).toBe(false);
  });

  it('discards a late reuse response after closing the picker', async () => {
    const onClose = vi.fn();
    const onPick = vi.fn();
    const pending = Promise.withResolvers<typeof solve>();
    vi.mocked(listPersonRecons).mockResolvedValueOnce([solve]);
    vi.mocked(getRecon).mockReturnValueOnce(pending.promise);
    await act(async () => root.render(createElement(ReconReuseModal, { wcaId: '2025TEST01', isZh: true, onClose, onPick })));
    await act(async () => host.querySelector<HTMLButtonElement>('.rr-card')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.rr-close')!.click());
    expect(onClose).toHaveBeenCalledOnce();
    await act(async () => pending.resolve(solve));
    expect(onPick).not.toHaveBeenCalled();
  });
});
