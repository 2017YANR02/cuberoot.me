// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import NewThread from '@/app/[lang]/forum/new/page';
import Thread from '@/app/[lang]/forum/t/[id]/ThreadClient';

const auth = vi.hoisted(() => ({ owner: 'u7' }));
vi.mock('@/lib/auth-store', () => ({
  useAuthUser: () => ({ uid: Number(auth.owner.slice(1)) }),
  useOwnerKey: () => auth.owner, useIsAdmin: () => false,
}));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({}) }));
vi.mock('@/hooks/useHashHighlight', () => ({ useHashHighlight: vi.fn() }));
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => location.pathname }));
vi.mock('nuqs', () => {
  const parser = { withDefault: () => parser, withOptions: () => parser };
  return { useQueryState: (k: string) => [k === 'page' ? 1 : k === 'size' ? 20 : null, vi.fn()], parseAsString: parser, parseAsInteger: parser };
});
vi.mock('@/lib/account-api', () => ({ fetchAccountBasicProfile: async () => ({ forumProfileExempt: true }) }));
vi.mock('@/lib/forum-api', () => ({
  fetchForumIndex: async () => ({ categories: [] }),
  trackThreadView: vi.fn(),
  fetchThread: async (id: number) => ({
    thread: { id, title: 'Thread', status: 'approved', viewCount: 1 },
    forum: {}, category: {}, posts: [], authors: {}, total: 0,
  }),
}));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: ({ en }: { en: string }) => en, T: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/PageBackLink', () => ({ default: () => null }));
vi.mock('@/components/ContentSkeleton', () => ({ ContentSkeleton: () => null }));
vi.mock('@/app/[lang]/forum/_components/ForumBreadcrumbs', () => ({ ForumBreadcrumbs: () => null }));
vi.mock('@/app/[lang]/forum/_components/PostCard', () => ({ PostCard: () => null }));
vi.mock('@/app/[lang]/forum/_components/ForumMarkdownEditor', () => ({
  ForumMarkdownEditor: ({ value }: { value: string }) => createElement('output', null, value),
}));
vi.mock('@/app/[lang]/forum/_components/ForumComposer', () => ({
  ForumComposer: ({ value, aiGenerated }: { value: string; aiGenerated: boolean }) =>
    createElement('output', { 'data-ai': aiGenerated }, value),
}));

const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  localStorage.clear();
  vi.unstubAllGlobals();
});

async function render(owner: string, thread?: number) {
  auth.owner = owner;
  history.replaceState({}, '', thread ? '/forum/t/' + thread : '/forum/new');
  await act(async () => root.render(createElement(thread ? Thread : NewThread)));
  return host.querySelector('output')!;
}

it('switches reply editors by both thread and author without copying a previous draft', async () => {
  const key = 'cuberoot:forum-draft:reply:u7:1';
  localStorage.setItem(key, JSON.stringify({ content: 'Private', aiGenerated: true }));
  expect((await render('u7', 1)).textContent).toBe('Private');
  expect((await render('u7', 2)).textContent).toBe('');
  expect(localStorage.getItem('cuberoot:forum-draft:reply:u7:2')).toBeNull();
  expect((await render('u7', 1)).dataset.ai).toBe('true');
  const second = await render('u8', 1);
  expect(second.textContent).toBe('');
  expect(second.dataset.ai).toBe('false');
  expect(localStorage.getItem('cuberoot:forum-draft:reply:u8:1')).toBeNull();
  expect((await render('u7', 1)).textContent).toBe('Private');
});

it('clears the new thread title and editor when changing author, and restores each saved draft independently', async () => {
  localStorage.setItem('cuberoot:forum-draft:new:u7', JSON.stringify({ title: 'A', content: 'Private' }));
  expect((await render('u7')).textContent).toBe('Private');
  expect((await render('u8')).textContent).toBe('');
  expect(host.querySelector('input')?.value).toBe('');
  expect(localStorage.getItem('cuberoot:forum-draft:new:u8')).toBeNull();
  expect((await render('u7')).textContent).toBe('Private');
  expect(host.querySelector('input')?.value).toBe('A');
});
