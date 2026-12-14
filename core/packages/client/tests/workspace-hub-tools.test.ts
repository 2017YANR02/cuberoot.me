// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WorkspaceProvider, workspaceText, type WorkspaceHost } from '@app-foundation/workspace-ui';
import EmployeeHub from '@/app/[lang]/workspace/EmployeeHub';
import PendingReviews from '@/app/[lang]/workspace/PendingReviews';
import { WorkspaceSidebarHrefs } from '@/app/[lang]/workspace/WorkspaceIdentity';
import { GET as getWorkspaceTemplate } from '@/app/api/workspace-template/route';

const fetchAdminDashboard = vi.fn();
const fetchAdminUnreadSubmissions = vi.fn();

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en' }));
vi.mock('@/hooks/useExplicitEnglishPath', () => ({ useExplicitEnglishPath: () => false }));
vi.mock('@/components/AppLink', () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { prefetch?: boolean }) => {
    const rest = { ...props };
    delete rest.prefetch;
    return h('a', { href, ...rest }, children);
  },
}));
vi.mock('@/lib/admin-dashboard-api', () => ({ fetchAdminDashboard: (...args: unknown[]) => fetchAdminDashboard(...args) }));
vi.mock('@/lib/alg_api', () => ({ fetchAdminUnreadSubmissions: () => fetchAdminUnreadSubmissions() }));
vi.mock('@/lib/document-api', () => ({ fetchDocuments: vi.fn(async () => []) }));

let container: HTMLDivElement;
let root: Root;

const baseHost: WorkspaceHost = {
  api: async <T>(action: string): Promise<T> => {
    if (action === 'hub-overview') {
      return { config: {}, version: 1, outstandingTasks: 2, pendingRequests: 1 } as T;
    }
    return [] as T;
  },
  navigate: vi.fn(),
  t: text => workspaceText('en', text),
  Link: props => h('a', props),
  Button: props => h('button', props),
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  fetchAdminDashboard.mockReset();
  fetchAdminUnreadSubmissions.mockReset();
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

it('folds project tools into Project management and shows live Pending reviews for admins', async () => {
  fetchAdminDashboard.mockResolvedValue({
    pending: { feedback: 2, threads: 1, posts: 1, reports: 1, sponsorClaims: 1 },
  });
  fetchAdminUnreadSubmissions.mockResolvedValue(3);

  const onReady = vi.fn();

  await act(async () => {
    root.render(
      h(
        WorkspaceProvider,
        {
          host: baseHost,
          children: h(
            WorkspaceSidebarHrefs.Provider,
            { value: new Set(['/admin/team?section=communication']) },
            h(EmployeeHub, { actor: { kind: 'admin', id: 1, role: 'admin', name: 'Admin' }, onReady }),
          ),
        },
      ),
    );
  });

  expect(onReady).toHaveBeenCalled();

  const links = [...container.querySelectorAll<HTMLAnchorElement>('.af-hub-link')];
  const titles = links.map(link => link.querySelector('strong')?.textContent);

  expect(titles).toContain('Project management');
  expect(titles).toContain('Pending reviews');
  expect(titles).not.toContain('Members');
  expect(titles).not.toContain('Project tasks');
  expect(titles).not.toContain('Project chats');
  expect(titles).not.toContain('Weekly reports');
  expect(titles).not.toContain('Project summaries');
  expect(links.slice(2, 5).map(link => link.getAttribute('href'))).toEqual([
    '/admin/team?section=checklists', '/admin/team?section=schedule', '/admin/team?section=work-calendar',
  ]);

  const projectsLink = links.find(link => link.querySelector('strong')?.textContent === 'Project management');
  expect(projectsLink?.getAttribute('href')).toBe('/admin/team-room?view=tasks');
  expect(projectsLink?.querySelector('small')).toBeNull();

  const reviewsLink = links.find(link => link.querySelector('strong')?.textContent === 'Pending reviews');
  expect(reviewsLink?.getAttribute('href')).toBe('/admin/team?section=reviews');
  expect(reviewsLink?.querySelector('small')?.textContent).toBe('9 pending');
});

it('hides Pending reviews and skips admin review APIs for non-admin staff', async () => {
  await act(async () => {
    root.render(
      h(
        WorkspaceProvider,
        {
          host: baseHost,
          children: h(EmployeeHub, { actor: { kind: 'staff', id: 2, role: 'member', name: 'Staff' } }),
        },
      ),
    );
  });

  const titles = [...container.querySelectorAll('.af-hub-link strong')].map(node => node.textContent);
  expect(titles).toContain('Project management');
  expect(titles).not.toContain('Pending reviews');
  expect(titles).toContain('Checklists');
  expect(titles).toContain('Team schedule');
  expect(titles).not.toContain('Work calendar');
  expect(titles).not.toContain('Members');
  expect(fetchAdminDashboard).not.toHaveBeenCalled();
  expect(fetchAdminUnreadSubmissions).not.toHaveBeenCalled();
});

it('opens Members from the console for super administrators', async () => {
  fetchAdminDashboard.mockResolvedValue({ pending: {} });
  fetchAdminUnreadSubmissions.mockResolvedValue(0);
  await act(async () => {
    root.render(h(WorkspaceProvider, {
      host: baseHost,
      children: h(EmployeeHub, { actor: { kind: 'admin', id: 1, role: 'admin', name: 'Root', canManageReports: true } }),
    }));
  });
  expect(container.querySelector('a[href="/admin/team?section=members"] strong')?.textContent).toBe('Members');
});

it('renders tracked pending review queues and onboarding approvals on PendingReviews', async () => {
  fetchAdminDashboard.mockResolvedValue({
    pending: { feedback: 2, threads: 1, posts: 2, reports: 1, sponsorClaims: 0 },
  });
  fetchAdminUnreadSubmissions.mockResolvedValue(4);

  await act(async () => {
    root.render(
      h(
        WorkspaceProvider,
        {
          host: baseHost,
          children: h(PendingReviews, {
            actor: { kind: 'admin', id: 1, role: 'admin', name: 'Root', canManageReports: true },
          }),
        },
      ),
    );
  });

  expect(container.querySelector('.workspace-reviews-status')?.textContent).toContain('11 items waiting for review');
  expect(container.querySelector('a[href="/forum/review"]')?.textContent).toContain('3 to review 1 reports');
  expect(container.querySelector('a[href="/feedback/admin"]')?.textContent).toContain('2');
  expect(container.querySelector('a[href="/account?view=submissions"]')?.textContent).toContain('4');
  expect(container.querySelector('a[href="/admin/team?section=members"]')?.textContent).toContain('1');
  expect(container.querySelector('a[href="/music/manage"]')).not.toBeNull();
  expect(container.querySelector('a[href="/quiz/manage"]')).not.toBeNull();
});

it('renders structured expense details without middots and previews templates with copy and download actions', async () => {
  const writeText = vi.fn(async (_text: string) => {});
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  const expenseHost: WorkspaceHost = {
    ...baseHost,
    api: async <T>(action: string): Promise<T> => {
      if (action === 'hub-overview') {
        return {
          config: {
            title: 'CubeRoot Tech Co.',
            taxId: '91310104MAKP51EN3C',
            address: 'Shanghai',
            bankName: 'Demo Bank',
            desktopUrl: 'https://applink.feishu.cn/client/mini_program/open',
          },
          version: 2,
          outstandingTasks: 0,
          pendingRequests: 0,
        } as T;
      }
      return [] as T;
    },
  };

  await act(async () => {
    root.render(
      h(WorkspaceProvider, {
        host: expenseHost,
        children: h(EmployeeHub, { actor: { kind: 'staff', id: 2, role: 'member', name: 'Staff' } }),
      }),
    );
  });

  // Expense summary shows labeled company & tax ID and copies colon-formatted text
  expect(container.querySelector('.hub-invoice-title')?.textContent).toBe('CubeRoot Tech Co.');
  expect(container.querySelector('.hub-invoice-code')?.textContent).toBe('91310104MAKP51EN3C');
  const copyBtn = [...container.querySelectorAll('button')].find(btn => btn.textContent?.includes('Copy invoice'));
  expect(copyBtn).toBeDefined();
  await act(async () => copyBtn!.click());
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Company name: CubeRoot Tech Co.'));
  expect(writeText.mock.calls[0][0]).not.toContain('·');

  // Additional details expand without duplicating title/taxId
  const toggleBtn = container.querySelector<HTMLButtonElement>('.hub-expense-toggle');
  expect(toggleBtn).not.toBeNull();
  await act(async () => toggleBtn!.click());
  const extraText = container.querySelector('.hub-invoice-dl')?.textContent ?? '';
  expect(extraText).toContain('Shanghai');
  expect(extraText).toContain('Demo Bank');
  expect(extraText).not.toContain('91310104MAKP51EN3C');

  // Clicking a template opens the preview dialog with copy, download, and related route
  const htmlTemplateBtn = [...container.querySelectorAll<HTMLButtonElement>('.hub-template-row')]
    .find(btn => btn.textContent?.includes('HTML share page template'));
  expect(htmlTemplateBtn).toBeDefined();
  await act(async () => htmlTemplateBtn!.click());
  const preview = document.querySelector('.hub-template-preview');
  expect(preview?.textContent).toContain('<!doctype html>');
  const downloadLink = document.querySelector<HTMLAnchorElement>('.hub-template-dialog-actions a[download]');
  expect(downloadLink?.getAttribute('href')).toBe('/api/workspace-template?lang=en&kind=html-page');
  expect(document.querySelector('.hub-template-related-link')?.getAttribute('href')).toBe('/admin/share-pages');
});

it('serves default project brief, handoff, and HTML starter templates from /api/workspace-template', async () => {
  const briefRes = getWorkspaceTemplate(new Request('http://127.0.0.1:3000/api/workspace-template?lang=zh'));
  expect(briefRes.headers.get('Content-Disposition')).toContain('project-brief-zh.md');
  expect(await briefRes.text()).toContain('# 项目简报');

  const handoffRes = getWorkspaceTemplate(new Request('http://127.0.0.1:3000/api/workspace-template?lang=en&kind=handoff'));
  expect(handoffRes.headers.get('Content-Disposition')).toContain('handoff-en.md');
  expect(await handoffRes.text()).toContain('# Task handoff');

  const htmlRes = getWorkspaceTemplate(new Request('http://127.0.0.1:3000/api/workspace-template?lang=zh&kind=html-page'));
  expect(htmlRes.headers.get('Content-Type')).toContain('text/html');
  expect(htmlRes.headers.get('Content-Disposition')).toContain('html-page-zh.html');
  expect(await htmlRes.text()).toContain('<!doctype html>');
});
