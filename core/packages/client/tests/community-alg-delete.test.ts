// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import CommunityAlgs from '@/components/CommunityAlgs';

const remove = vi.hoisted(() => vi.fn());
vi.mock('@/lib/alg_api', () => ({ deleteSubmission: remove }));
vi.mock('@/lib/auth-store', () => ({
  useAuthUser: () => ({ uid: 1 }), hasAdminAccess: () => false, authActions: {},
}));
vi.mock('@/lib/alg_case_alignment', () => ({
  alignCaseEntry: async () => ({ alg: 'R' }), caseAlgIssue: () => null,
}));
vi.mock('@/lib/alg_validation', () => ({}));
vi.mock('@/lib/alg-preferred-algs', () => ({ preferredAlgRef: () => 'R' }));
vi.mock('@/components/PersonLink', () => ({ default: () => null }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ tr: (value: { en: string }) => value.en }));

it('keeps the submission on cancellation or deletion failure, and removes it only after success', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const onPatch = vi.fn();
  const click = async (selector: string) => act(async () => document.querySelector<HTMLButtonElement>(selector)!.click());
  const row = { puzzle: '3x3', setSlug: 'oll', caseName: 'A' };
  const request = () => click('[aria-label="Delete"]');
  try {
    await act(async () => root.render(createElement(CommunityAlgs, {
      ...row, setup: "R'", sticker: { kind: 'face', us: '', ub: '', uf: '', ul: '', ur: '' },
      submissions: [{ ...row, id: 7, alg: 'R', tags: [], authorId: 'u1', authorName: 'A', notes: null, createdAt: '' }],
      onPatch,
    })));
    await request();
    expect(document.activeElement?.hasAttribute('data-confirm-cancel')).toBe(true);
    await click('[data-confirm-cancel]');
    expect(remove).not.toHaveBeenCalled();
    let fail!: (error: Error) => void;
    remove.mockImplementationOnce(() => new Promise((_, reject) => { fail = reject; }));
    await request();
    await click('[data-confirm-accept]');
    expect(host.querySelector<HTMLButtonElement>('[aria-label="Delete"]')?.disabled).toBe(true);
    await act(async () => fail(new Error('Offline')));
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain('Offline');
    expect(onPatch).not.toHaveBeenCalled();
    await click('[data-confirm-accept]');
    await request();
    await click('[data-confirm-accept]');
    expect(remove).toHaveBeenCalledWith(7);
    expect(onPatch).toHaveBeenCalledExactlyOnceWith({ type: 'delete', id: 7 });
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
