// @vitest-environment jsdom
import { act, createElement, Fragment } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlgCase } from '@cuberoot/shared/alg';

const mocks = vi.hoisted(() => ({
  update: vi.fn(), validate: vi.fn(), stored: vi.fn(), markInvalid: vi.fn(),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({}) }));
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));
vi.mock('@/i18n/tr', () => ({ tr: (value: { en: string }) => value.en }));
vi.mock('nuqs', () => ({
  parseAsStringEnum: () => ({ withDefault: (value: string) => value }),
  useQueryState: (_key: string, value: string) => [value],
}));
vi.mock('@/lib/alg_sets_api', () => ({ updateCase: mocks.update, createCase: vi.fn(), deleteCase: vi.fn() }));
vi.mock('@/lib/alg_validation', () => ({ validateAlgCase: mocks.validate, validateStoredAlgCase: mocks.stored }));
vi.mock('@/lib/alg_case_alignment', () => ({ commonCaseSetup: (_p: string, _s: string, c: AlgCase) => c.setup }));
vi.mock('@/components/AlgPlayer', () => ({ default: () => null }));
vi.mock('@/components/CubeKeyboardSection', () => ({ default: () => null }));
vi.mock('@/components/AlgEditor', async () => {
  const { forwardRef, useImperativeHandle } = await import('react');
  return { default: forwardRef(({ initialValue }: { initialValue: AlgCase['algs'] }, ref) => {
    useImperativeHandle(ref, () => ({ getValue: () => initialValue, markInvalid: mocks.markInvalid, hasPendingMirrorEdit: () => false }));
    return null;
  }) };
});

import AdminCaseEditor, { type InlineCaseEditorParts } from '@/components/AdminCaseEditor';

describe('inline case save pipeline', () => {
  let host: HTMLDivElement;
  let root: Root;
  const onClose = vi.fn<() => void>();
  const onSaved = vi.fn<() => void | Promise<void>>();
  const original: AlgCase = {
    id: 42, name: 'A+', subgroup: 'Adj Swap', setup: "R U R'",
    standard: 'R', trainerKey: 'key', oriNames: ['FR', 'FL'],
    sticker: { kind: 'face', us: 'yyyyyyyyy', ub: '', uf: '', ul: '', ur: '' },
    algs: [[{ alg: 'R', algHtml: '<u>R</u>', tags: ['oh'] }, { alg: '' }, { alg: 'F' }], [{ alg: 'L' }]],
  };
  const render = async () => act(async () => root.render(createElement(AdminCaseEditor, {
    puzzle: '3x3', setSlug: 'pll', state: { mode: 'edit', existing: original }, onClose, onSaved,
    children: (parts: InlineCaseEditorParts) => createElement(Fragment, null,
      parts.name, parts.subgroup, parts.setup, parts.algorithms(), parts.advanced, parts.error, parts.actions),
  })));
  const fill = async (label: string, value: string) => act(async () => {
    const owner = [...host.querySelectorAll('label')].find(el =>
      el.textContent?.startsWith(label) || el.querySelector(`[aria-label="${label}"]`));
    const field = owner!.querySelector('input,textarea')!;
    const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const autoSave = async () => act(async () => {
    await new Promise(resolve => setTimeout(resolve, 700));
  });
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    vi.clearAllMocks();
    mocks.validate.mockResolvedValue({ ok: true });
    mocks.stored.mockResolvedValue({ ok: true });
    mocks.update.mockResolvedValue(original);
    onClose.mockReset(); onSaved.mockReset();
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

  it('saves every orientation and advanced field, preserving marks and completing AUF', async () => {
    mocks.validate.mockResolvedValue({ ok: true, auf: "U'" });
    await render(); await fill('Case Name', 'A++'); await autoSave();
    const body = mocks.update.mock.calls[0][3];
    expect(body).toMatchObject({ caseName: 'A++', subgroup: 'Adj Swap', standard: 'R', trainerKey: 'key', oriNames: ['FR', 'FL'], sticker: original.sticker });
    expect(body.algs).toEqual([
      [{ alg: "R U'", algHtml: "<u>R</u> U'", tags: ['oh'], setup: original.setup }, { alg: "F U'", setup: original.setup }],
      [{ alg: "L U'", setup: original.setup }],
    ]);
    expect(mocks.stored).toHaveBeenCalledTimes(3);
    expect(onSaved).toHaveBeenCalledWith({ type: 'update', updated: original });
    expect(onClose).not.toHaveBeenCalled();
  });
  it('maps validation failures past blank rows and never sends invalid data', async () => {
    mocks.validate.mockImplementation(async (_setup, alg) => alg === 'F' ? { ok: false, reason: 'wrong case' } : { ok: true });
    await render(); await fill('Subgroup', 'Changed'); await autoSave();
    expect(mocks.markInvalid).toHaveBeenCalledWith([{ oi: 0, ai: 2, reason: 'wrong case' }]);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('edits setup directly and sends the same draft through validation and saving', async () => {
    await render();
    const field = host.querySelector('.alg-admin-setup-textarea')!;
    expect(field.closest('details')).toBeNull();
    expect(host.querySelectorAll('.alg-admin-setup-textarea')).toHaveLength(1);
    await fill('Setup', "F R U R' F'");
    await autoSave();
    expect(mocks.update.mock.calls[0][3].setup).toBe("F R U R' F'");
    expect(mocks.validate.mock.calls[0][0]).toBe("F R U R' F'");
  });
  it('honors advanced algorithm JSON supplied to the inline detail tab', async () => {
    await render();
    await fill('Algs 2D JSON', JSON.stringify([[{ alg: 'B', tags: ['oh'] }], [{ alg: 'D' }]]));
    await fill('oriNames', '["Right","Left"]');
    await autoSave();
    expect(mocks.update.mock.calls[0][3]).toMatchObject({ algs: [[{ alg: 'B', tags: ['oh'] }], [{ alg: 'D' }]], oriNames: ['Right', 'Left'] });
  });
  it('rejects malformed nested JSON before calling validation or the API', async () => {
    await render(); await fill('Algs 2D JSON', '[42]'); await autoSave();
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Advanced algs JSON invalid');
    expect(mocks.validate).not.toHaveBeenCalled(); expect(mocks.update).not.toHaveBeenCalled();
  });
  it('keeps drafts on API failure and does not close while asynchronous saved state settles', async () => {
    mocks.update.mockRejectedValueOnce(new Error('Save failed'));
    await render(); await fill('Subgroup', 'Fail once'); await autoSave();
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Save failed');
    expect(onClose).not.toHaveBeenCalled();
    let finish!: () => void;
    onSaved.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
    await fill('Subgroup', 'Retry'); await autoSave();
    expect(onClose).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenCalledTimes(2);
    await act(async () => finish());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the page and mode button mounted, cancelling discarded drafts in read mode', async () => {
    const page = (parts?: InlineCaseEditorParts) => createElement('main', null,
      createElement('button', { 'aria-pressed': !!parts }, 'Edit'),
      parts ? createElement(Fragment, null, parts.name, parts.algorithms()) : createElement('span', null, original.name));
    const show = async (editing: boolean) => act(async () => root.render(createElement(AdminCaseEditor, {
      puzzle: '3x3', setSlug: 'pll', state: { mode: 'edit', existing: original }, onClose, onSaved,
      children: page, renderReadOnly: editing ? undefined : () => page(),
    })));
    await show(false);
    const shell = host.querySelector('main');
    const button = host.querySelector('button');
    await show(true);
    expect(host.querySelector('main')).toBe(shell);
    expect(host.querySelector('button')).toBe(button);
    await fill('Case Name', 'Discarded draft');
    await show(false);
    expect(host.querySelector('main')).toBe(shell);
    expect(host.querySelector('button')).toBe(button);
    expect(button?.getAttribute('aria-pressed')).toBe('false');
    await autoSave();
    expect(mocks.update).not.toHaveBeenCalled();
    await show(true);
    expect(host.querySelector<HTMLInputElement>('.alg-case-name-input')?.value).toBe(original.name);
    await autoSave();
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
