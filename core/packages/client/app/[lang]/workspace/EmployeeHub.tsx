'use client';

import { useCallback } from 'react';
import { WorkspaceHub, type HubEntry, type HubResult } from '@app-foundation/employee-workspace/hub';
import type { ExpenseConfig } from '@app-foundation/employee-workspace/expense';
import { ErrorNotice, useResource, useWorkspace, type StaffActor } from '@app-foundation/workspace-ui';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { fetchDocuments } from '@/lib/document-api';
import { useEmployeeWorkspaceDesktop } from '@/lib/dev-dashboard-frame';
import { workspaceApi } from './WorkspaceHost';
import '@app-foundation/employee-workspace/hub.css';

type SearchItem = Omit<HubResult, 'category'> & { kind: keyof typeof category };
const category = {
  message: ['私聊', 'Direct message'], group: ['项目群聊', 'Project chat'], weekly: ['周报', 'Weekly report'],
  summary: ['项目总结', 'Project summary'], task: ['项目任务', 'Project task'], schedule: ['排期', 'Schedule'],
  report: ['日报', 'Daily report'], post: ['团队动态', 'Team update'], html: ['HTML 分享页', 'HTML page'],
} as const;

export default function EmployeeHub({ actor }: { actor: StaffActor }) {
  const { api } = useWorkspace();
  const t = useT();
  const lang = useLang();
  const employeeDesktop = useEmployeeWorkspaceDesktop();
  const explicitEnglish = useExplicitEnglishPath();
  const prefix = lang === 'zh' ? '/zh' : explicitEnglish ? '/en' : '';
  const settings = useResource<{
    config: ExpenseConfig; version: number; outstandingTasks: number; pendingRequests: number;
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
  const entries: HubEntry[] = [];
  function entry(id: string, title: string, href: string, icon: HubEntry['icon'], group: HubEntry['group'] = 'work', description?: string) {
    entries.push({id, title, href: prefix + href, icon, group, description});
  }
  entry('tasks', t('项目任务','Project tasks'), team + 'tasks', 'task', 'work',
    settings.data ? t(`${settings.data.outstandingTasks} 项待处理`, `${settings.data.outstandingTasks} to do`) : undefined);
  if (actor.canManageReports) {
    entry('approvals', t('员工入职审批','Employee access requests'), team + 'members', 'bell', 'work',
      settings.data ? t(`${settings.data.pendingRequests} 项待审批`, `${settings.data.pendingRequests} pending`) : undefined);
  }
  entry('schedule', t('团队排期','Team schedule'), team + 'schedule', 'calendar');
  if (employeeDesktop && actor.kind === 'admin') entry('calendar', t('工作日历','Work calendar'), team + 'work-calendar', 'calendar');
  entry('dm', t('好友私聊','Direct messages'), '/friends?view=chats', 'chat');
  entry('room', t('项目群聊','Project chats'), rooms + 'chat', 'chat');
  entry('mine', t('我的日报','My daily reports'), team + 'mine', 'report');
  entry('weekly', t('团队周报','Weekly reports'), rooms + 'weekly', 'report');
  entry('summary', t('项目总结','Project summaries'), rooms + 'summary', 'report');
  entry('news', t('团队动态','Team updates'), team + 'communication', 'bell');
  entry('inbox', t('通知','Notifications'), '/notifications', 'bell');
  entry('doc', t('协作文档','Documents'), '/docs', 'doc','library');
  entry('sheet', t('协作表格','Spreadsheets'), '/sheets', 'sheet','library');
  entry('html', t('分享 HTML 页面','Publish HTML'), '/admin/share-pages', 'html','library');
  entry('lists', t('团队清单','Team checklists'), team + 'checklists', 'task','library');
  const templates = [
    { title: t('项目简报模板','Project brief template'), href: '/api/workspace-template?lang=' + lang },
    { title: t('团队开发手册','Development handbook'), href: prefix + team + 'sop' },
    { title: t('入职与合同','Onboarding and contracts'), href: prefix + team + 'onboarding' },
  ];
  return <>
    <ErrorNotice error={settings.error} retry={settings.reload} />
    <WorkspaceHub lang={lang} entries={entries} templates={templates} search={search} expense={settings.data?.config ?? {}}
      onSaveExpense={actor.kind === 'admin' && settings.data && !settings.error ? async config => {
        await api('expense-settings', { config, version: settings.data!.version });
        settings.reload();
      } : undefined} />
  </>;
}
