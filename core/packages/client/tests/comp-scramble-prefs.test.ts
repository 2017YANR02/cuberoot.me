// @vitest-environment jsdom
import { createElement, act } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import CompScramblesTab from '@/app/[lang]/wca/comp/[slug]/CompScramblesTab';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/hooks/useT', () => ({ useT: () => vi.fn() }));
vi.mock('@/app/[lang]/scramble/gen/TNoodleMode', () => ({
  default: ({ showPreview, sq1Compact }: { showPreview: boolean; sq1Compact: boolean }) =>
    [showPreview, sq1Compact].join(','),
}));

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it.each([true, false])('hydrates competition scramble defaults before reading preferences (blocked=%s)', async blocked => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    if (blocked) throw new DOMException('Storage blocked', 'SecurityError');
    return { getItem: () => '0' } as unknown as Storage;
  });
  const view = createElement(CompScramblesTab, { slug: 'Test2026' });
  const host = document.createElement('div');
  host.innerHTML = renderToString(view);
  expect(host.textContent).toBe('true,true');
  const onRecoverableError = vi.fn();
  let root!: ReturnType<typeof hydrateRoot>;
  await act(async () => { root = hydrateRoot(host, view, { onRecoverableError }); });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(host.textContent).toBe(blocked ? 'true,true' : 'false,false');
  act(() => root.unmount());
});
