'use client';

import { useCallback, useContext, useEffect } from 'react';
import { AccessSummary } from '@app-foundation/employee-workspace/access-ui';
import { granted, type Delegation, type SiteOverview } from '@app-foundation/employee-workspace/access';
import { WorkspaceHub, type HubEntry, type HubResult } from '@app-foundation/employee-workspace/hub';
import type { ExpenseConfig } from '@app-foundation/employee-workspace/expense';
import { ErrorNotice, useResource, useWorkspace, type StaffActor } from '@app-foundation/workspace-ui';
import { useLang } from '@/i18n/tr';
import { CONTRACT_LIST_HREF } from '@/lib/contract-reader-route';
import { useT } from '@/hooks/useT';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { fetchDocuments } from '@/lib/document-api';
import { isWorkspaceSuperAdmin, WorkspaceSidebarHrefs } from './WorkspaceIdentity';
import { workspaceApi } from './WorkspaceHost';
import { usePendingReviews } from './usePendingReviews';
import '@app-foundation/employee-workspace/hub.css';

type SearchItem = Omit<HubResult, 'category'> & { kind: keyof typeof category };
const category = {
  message: ['私聊', 'Direct message'], group: ['项目群聊', 'Project chat'], weekly: ['周报', 'Weekly report'],
  summary: ['项目总结', 'Project summary'], task: ['项目任务', 'Project task'], schedule: ['排期', 'Schedule'],
  report: ['日报', 'Daily report'], post: ['团队动态', 'Team update'], html: ['HTML 分享页', 'HTML page'],
} as const;

export default function EmployeeHub({ actor, onReady }: { actor: StaffActor & Delegation; onReady?: () => void }) {
  const { api } = useWorkspace();
  const t = useT();
  const lang = useLang();
  const explicitEnglish = useExplicitEnglishPath();
  const prefix = lang === 'zh' ? '/zh' : explicitEnglish ? '/en' : '';
  const settings = useResource<{
    siteOverview?: SiteOverview; config: ExpenseConfig; version: number; outstandingTasks: number; pendingRequests: number;
  }>('hub-overview');
  const settingsReady = Boolean(settings.data || settings.error);
  useEffect(() => {
    if (settingsReady) onReady?.();
  }, [settingsReady, onReady]);
  const isAdmin = actor.kind === 'admin';
  const isSuperAdmin = isWorkspaceSuperAdmin(actor);
  const { counts: reviewCounts } = usePendingReviews(isAdmin);
  const search = useCallback(async (query: string, signal: AbortSignal): Promise<HubResult[]> => {
    const [content, documents] = await Promise.all([
      workspaceApi<SearchItem[]>('hub-search?q=' + encodeURIComponent(query), undefined, signal),
      fetchDocuments('all', query, signal),
    ]);
    signal.throwIfAborted();
    return [
      ...documents.map(doc => {
        const sheet = doc.kind === 'spreadsheet';
        return { id: doc.id, title: doc.title, category: sheet ? t('表格','Sheet') : t('文档','Document'),
          href: prefix + (sheet ? '/sheets' : '/docs') + '/edit?id=' + encodeURIComponent(doc.id) };
      }),
      ...content
        .filter(item => item.kind !== 'message')
        .map(item => ({ ...item, href: prefix + item.href, category: t(category[item.kind][0], category[item.kind][1]) })),
    ];
  }, [prefix, t]);
  const team = '/admin/team?section=';
  const rooms = '/admin/team-room?view=';
  const sidebarHrefs = useContext(WorkspaceSidebarHrefs);
  const outsideSidebar = ({ href }: { href: string }) => !sidebarHrefs.has(href.replace(/^\/(?:zh|en)(?=\/)/, ''));
  const entries: HubEntry[] = [];
  function entry(id: string, title: string, href: string, icon: HubEntry['icon'], group: HubEntry['group'] = 'work', description?: string) {
    entries.push({id, title, href: prefix + href, icon, group, description});
  }
  const projectSummary = settings.data && settings.data.outstandingTasks > 0
    ? t(`${settings.data.outstandingTasks} 项待处理任务`, `${settings.data.outstandingTasks} open tasks`)
    : t('任务、群聊、周报与总结', 'Tasks, chats, weekly reports & summaries');
  entry('projects', t('项目管理', 'Project management'), rooms + 'tasks', 'tools', 'work', projectSummary);
  if (isAdmin) {
    const reviewParts = [
      reviewCounts.total,
      isSuperAdmin ? (settings.data?.pendingRequests ?? null) : null,
    ].filter((value): value is number => value !== null);
    const reviewTotal = reviewParts.length > 0 ? reviewParts.reduce((sum, value) => sum + value, 0) : null;
    const reviewSummary = reviewTotal !== null
      ? (reviewTotal > 0
        ? t(`${reviewTotal} 项待审核`, `${reviewTotal} pending`)
        : t('当前暂无待审核', 'All clear'))
      : t('论坛、反馈、投稿与审批', 'Forum, feedback, submissions & approvals');
    entry('reviews', t('待办审核', 'Pending reviews'), team + 'reviews', 'task', 'work', reviewSummary);
  }
  entry('checklists', t('清单', 'Checklists'), team + 'checklists', 'task');
  entry('schedule', t('团队排期', 'Team schedule'), team + 'schedule', 'calendar');
  if (isAdmin) entry('work-calendar', t('工作日历', 'Work calendar'), team + 'work-calendar', 'calendar');
  if (isSuperAdmin) entry('members', t('成员', 'Members'), team + 'members', 'tools');
  entry('mine', t('我的日报','My daily reports'), team + 'mine', 'report');
  entry('news', t('团队动态','Team updates'), team + 'communication', 'bell');
  entry('doc', t('协作文档','Documents'), '/docs', 'doc','library');
  entry('sheet', t('协作表格','Spreadsheets'), '/sheets', 'sheet','library');
  entry('html', t('分享 HTML','Publish HTML'), '/admin/share-pages', 'html','library');
  const templates = [
    { title: t('项目简报模板','Project brief template'), href: '/api/workspace-template?lang=' + lang },
    { title: t('团队开发手册','Development handbook'), href: prefix + team + 'sop' },
    { title: t('合同','Contracts'), href: prefix + CONTRACT_LIST_HREF },
  ];
  return <>
    <ErrorNotice error={settings.error} retry={settings.reload} />
    {!!actor.grants?.length && <AccessSummary site="cuberoot" grants={actor.grants} overview={settings.data?.siteOverview} t={t} />}
    <WorkspaceHub lang={lang} entries={entries.filter(outsideSidebar)} templates={templates.filter(outsideSidebar)} search={search} expense={settings.data?.config ?? {}}
      onSaveExpense={(actor.kind === 'admin' || granted(actor, 'expense')) && settings.data && !settings.error ? async config => {
        await api('expense-settings', { config, version: settings.data!.version });
        settings.reload();
      } : undefined} />
  </>;
}
