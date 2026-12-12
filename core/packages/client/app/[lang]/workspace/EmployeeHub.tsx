'use client';

import { useCallback, useContext } from 'react';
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
import '@app-foundation/employee-workspace/hub.css';

type SearchItem = Omit<HubResult, 'category'> & { kind: keyof typeof category };
const category = {
  message: ['私聊', 'Direct message'], group: ['项目群聊', 'Project chat'], weekly: ['周报', 'Weekly report'],
  summary: ['项目总结', 'Project summary'], task: ['项目任务', 'Project task'], schedule: ['排期', 'Schedule'],
  report: ['日报', 'Daily report'], post: ['团队动态', 'Team update'], html: ['HTML 分享页', 'HTML page'],
} as const;

export default function EmployeeHub({ actor }: { actor: StaffActor & Delegation }) {
  const { api } = useWorkspace();
  const t = useT();
  const lang = useLang();
  const explicitEnglish = useExplicitEnglishPath();
  const prefix = lang === 'zh' ? '/zh' : explicitEnglish ? '/en' : '';
  const settings = useResource<{
    siteOverview?: SiteOverview; config: ExpenseConfig; version: number; outstandingTasks: number; pendingRequests: number;
  }>('hub-overview');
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
      ...content.map(item => ({ ...item, href: prefix + item.href, category: t(category[item.kind][0], category[item.kind][1]) })),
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
  entry('tasks', t('项目任务','Project tasks'), team + 'tasks', 'task', 'work',
    settings.data ? t(`${settings.data.outstandingTasks} 项待处理`, `${settings.data.outstandingTasks} to do`) : undefined);
  entry('checklists', t('清单', 'Checklists'), team + 'checklists', 'task');
  entry('schedule', t('团队排期', 'Team schedule'), team + 'schedule', 'calendar');
  if (actor.kind === 'admin') entry('work-calendar', t('工作日历', 'Work calendar'), team + 'work-calendar', 'calendar');
  if (isWorkspaceSuperAdmin(actor)) {
    entry('members', t('成员', 'Members'), team + 'members', 'tools', 'work',
      settings.data ? t(`${settings.data.pendingRequests} 项待审批`, `${settings.data.pendingRequests} pending`) : undefined);
  }
  entry('dm', t('好友私聊','Direct messages'), '/friends?view=chats', 'chat');
  entry('room', t('项目群聊','Project chats'), rooms + 'chat', 'chat');
  entry('mine', t('我的日报','My daily reports'), team + 'mine', 'report');
  entry('weekly', t('团队周报','Weekly reports'), rooms + 'weekly', 'report');
  entry('summary', t('项目总结','Project summaries'), rooms + 'summary', 'report');
  entry('news', t('团队动态','Team updates'), team + 'communication', 'bell');
  entry('inbox', t('通知','Notifications'), '/notifications', 'bell');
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
