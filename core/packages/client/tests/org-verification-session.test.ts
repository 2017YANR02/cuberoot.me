// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import EnterpriseVerification from '@/app/[lang]/org/_components/EnterpriseVerification';

const state = vi.hoisted(() => ({
  user: { uid: 1 }, marker: 'initial', recognize: vi.fn(), submit: vi.fn(), t: (zh: string) => zh,
}));
vi.mock('@/lib/auth-store', () => ({
  getAuthUser: () => state.user, getSessionToken: () => state.marker, useAuthUser: () => state.user, hasAdminAccess: () => false,
}));
vi.mock('@/hooks/useT', () => ({ useT: () => state.t }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/BoolToggle', () => ({
  default: ({ onChange }: { onChange: (value: boolean) => void }) =>
    h('button', { type: 'button', onClick: () => onChange(true) }, 'Confirm'),
}));
vi.mock('@/app/[lang]/org/_components/OrgUi', () => ({
  MutationMessage: () => null, useOperationKey: () => ({ get: () => 'fixture', reset: vi.fn() }),
}));
vi.mock('@/lib/enterprise-verification-api', () => ({
  getEnterpriseVerification: async () => ({ available: true, ocrEnabled: true, application: null }),
  recognizeEnterpriseLicense: state.recognize,
  applyEnterpriseVerification: state.submit,
  EnterpriseVerificationError: class extends Error {},
}));

let root: Root;
let host: HTMLDivElement;
const finish: (() => void)[] = [];
beforeEach(async () => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  state.user = { uid: 1 };
  state.marker = 'initial';
  state.recognize.mockResolvedValue({ license: { legalName: 'Example' } });
  state.submit.mockResolvedValue({ application: null });
  finish.length = 0;
  vi.stubGlobal('FileReader', class {
    result = 'data:image/png;base64,AAAA';
    onload?: () => void;
    readAsDataURL() { finish.push(() => this.onload?.()); }
  });
  host = document.createElement('div');
  root = createRoot(host);
  await act(async () => root.render(h(EnterpriseVerification, { orgSlug: 'demo', name: 'School', dedicated: true })));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each(['same', 'another account', 'another session', 'leave school'])(
  'checks for %s before submitting a license read asynchronously', async condition => {
    const file = new File(['test'], 'example.png', { type: 'image/png' });
    const input = host.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [file] });
    await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
    await act(async () => host.querySelector<HTMLButtonElement>('button[type=button]')!.click());
    // jsdom cannot attach a real FileList to an input. Supply the same fixture to FormData.
    const Native = FormData;
    vi.stubGlobal('FormData', class extends Native {
      constructor(form: HTMLFormElement) { super(form); this.set('license', file); }
    });
    await act(async () => { host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    expect(finish).toHaveLength(2);
    if (condition === 'another account') state.user = { uid: 2 };
    if (condition === 'another session') state.marker = 'replacement';
    if (condition === 'leave school') await act(async () => root.render(null));
    await act(async () => { finish.forEach(done => done()); });
    expect(state.recognize).toHaveBeenCalledTimes(condition === 'same' ? 1 : 0);
    expect(state.submit).toHaveBeenCalledTimes(condition === 'same' ? 1 : 0);
  },
);
