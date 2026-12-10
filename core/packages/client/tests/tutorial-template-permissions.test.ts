// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useAuthStore, type WcaUser } from '@/lib/auth-store';
import EditableTutorial from '@/app/[lang]/tutorial/components/course-template/EditableTutorial';

const query = vi.hoisted(() => ({ edit: false }));
vi.mock('nuqs', () => ({
  parseAsBoolean: { withDefault: () => null },
  useQueryState: () => [query.edit, vi.fn()],
}));
vi.mock('next/dynamic', () => ({ default: () => () => createElement('div', { 'data-test-studio': true }) }));
vi.mock('@/app/[lang]/tutorial/components/InteractiveTutorial', () => ({
  default: ({ headerAction }: { headerAction?: ReactNode }) => createElement('div', { 'data-test-preview': true }, headerAction),
}));
vi.mock('@/app/[lang]/tutorial/components/course-template/CourseSections', () => ({
  CourseCubeProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/app/[lang]/tutorial/components/course-template/course-document-view', () => ({
  courseDocumentChapters: () => [{ id: 'intro', sections: [{ id: 'overview' }] }],
}));
vi.mock('@/app/[lang]/tutorial/components/course-template/useLessonLocation', () => ({
  useLessonLocation: () => ({ location: { chapterIndex: 0, sectionId: 'overview' } }),
}));

const member: WcaUser = {
  uid: 11, wcaId: '', name: 'Member', country: '', avatar: '',
  avatarSource: 'auto', avatarPreset: null, isAdmin: false,
};

it('guards both template entry points in development and closes the editor when admin access is lost', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const previous = useAuthStore.getState();
  const host = document.createElement('div');
  const root = createRoot(host);
  const source = { version: 1 as const, title: { zh: '教程模板', en: 'Tutorial template' }, chapters: [] };
  const render = async (edit: boolean, user: WcaUser | null) => {
    query.edit = edit;
    await act(async () => {
      useAuthStore.setState({ user });
      root.render(createElement(EditableTutorial, { course: 'template', source }));
    });
  };

  try {
    for (const user of [null, member]) {
      for (const edit of [false, true]) {
        await render(edit, user);
        expect(host.querySelector('[data-test-preview]')).not.toBeNull();
        expect(host.querySelector('button, [data-test-studio]')).toBeNull();
      }
    }
    const admin = { ...member, isAdmin: true };
    await render(false, admin);
    expect(host.querySelector('button')?.textContent).toMatch(/编辑教程|Edit tutorial/);
    await render(true, admin);
    expect(host.querySelector('[data-test-studio]')).not.toBeNull();
    await act(async () => { useAuthStore.setState({ user: member }); });
    expect(host.querySelector('[data-test-preview]')).not.toBeNull();
    expect(host.querySelector('button, [data-test-studio]')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    useAuthStore.setState(previous, true);
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
