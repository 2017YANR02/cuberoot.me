'use client';

import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
} from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Copy,
  Download,
  FileCheck2,
  FileCode2,
  FileText,
  FolderKanban,
  ListChecks,
  NotebookPen,
  ReceiptText,
  Search,
  Settings2,
  Table2,
  Users,
} from 'lucide-react';
import { AccessSummary } from '@app-foundation/employee-workspace/access-ui';
import { granted, type Delegation, type SiteOverview } from '@app-foundation/employee-workspace/access';
import {
  isFeishuApprovalUrl,
  validateExpense,
  type ExpenseConfig,
  type ExpenseKey,
} from '@app-foundation/employee-workspace/expense';
import { ErrorNotice, useResource, useWorkspace, type StaffActor } from '@app-foundation/workspace-ui';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { CONTRACT_LIST_HREF } from '@/lib/contract-reader-route';
import { fetchDocuments } from '@/lib/document-api';
import {
  WORKSPACE_TEMPLATES,
  workspaceTemplateDownloadHref,
  workspaceTemplateFilename,
  type WorkspaceTemplateKind,
  type WorkspaceTemplateMeta,
} from '@/lib/workspace-templates';
import { WorkspaceButton, WorkspaceDialog } from './WorkspaceControls';
import { workspaceApi } from './WorkspaceHost';
import { isWorkspaceSuperAdmin, WorkspaceSidebarHrefs } from './WorkspaceIdentity';
import { progressToPlainText } from './report-progress-markdown';
import { usePendingReviews } from './usePendingReviews';

type IconComponent = ComponentType<{
  size?: number;
  strokeWidth?: number;
  className?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}>;

type HubEntry = {
  id: string;
  title: string;
  href: string;
  group: 'work' | 'library';
  Icon: IconComponent;
  subtitle?: string;
  keywords?: string;
  highlight?: boolean;
};

type HubGuide = {
  id: string;
  title: string;
  keywords: string;
  href: string;
  Icon: IconComponent;
};

type SearchResultItem = {
  id: string;
  title: string;
  category: string;
  excerpt?: string;
  href?: string;
  templateKind?: WorkspaceTemplateKind;
};

type RemoteSearchItem = {
  id: string;
  title: string;
  href: string;
  excerpt?: string;
  kind: keyof typeof REMOTE_CATEGORIES;
};

const REMOTE_CATEGORIES = {
  message: { zh: '私聊', en: 'Direct message' },
  group: { zh: '项目群聊', en: 'Project chat' },
  weekly: { zh: '周报', en: 'Weekly report' },
  summary: { zh: '项目总结', en: 'Project summary' },
  task: { zh: '项目任务', en: 'Project task' },
  schedule: { zh: '排期', en: 'Schedule' },
  report: { zh: '日报', en: 'Daily report' },
  post: { zh: '团队动态', en: 'Team update' },
  html: { zh: 'HTML 分享页', en: 'HTML page' },
} as const;

const INVOICE_KEYS: readonly ExpenseKey[] = [
  'title',
  'taxId',
  'address',
  'phone',
  'bankName',
  'bankAccount',
  'bankRouting',
];

const LINK_KEYS: readonly ExpenseKey[] = ['desktopUrl', 'mobileUrl'];

const EXPENSE_FIELDS: Record<ExpenseKey, { zh: string; en: string }> = {
  title: { zh: '公司抬头', en: 'Company name' },
  taxId: { zh: '税号', en: 'Tax ID' },
  address: { zh: '公司地址', en: 'Address' },
  phone: { zh: '电话', en: 'Phone' },
  bankName: { zh: '开户行', en: 'Bank' },
  bankAccount: { zh: '银行账号', en: 'Bank account' },
  bankRouting: { zh: '联行号', en: 'Bank routing number' },
  desktopUrl: { zh: '电脑端飞书链接', en: 'Desktop Feishu URL' },
  mobileUrl: { zh: '手机端飞书链接', en: 'Mobile Feishu URL' },
};

const TEMPLATE_ICONS: Record<WorkspaceTemplateKind, IconComponent> = {
  'project-brief': FileText,
  handoff: ArrowLeftRight,
  'html-page': FileCode2,
};

const EXPENSE_SEARCH_TERMS = [
  '报销',
  '员工报销',
  '开票资料',
  '发票抬头',
  '税号',
  '飞书审批',
  'expense',
  'expenses',
  'reimbursement',
  'invoice',
  'tax id',
  'feishu',
];

function usesMobileFeishu(): boolean {
  const device = navigator as Navigator & { userAgentData?: { mobile?: boolean } };
  if (device.userAgentData?.mobile) return true;
  return (
    /Android|iPhone|iPad|iPod/i.test(device.userAgent) ||
    (device.platform === 'MacIntel' && device.maxTouchPoints > 1)
  );
}

function normalizePath(href: string): string {
  return href.replace(/^\/(?:zh|en)(?=\/)/, '');
}

export default function EmployeeHub({ actor, onReady }: { actor: StaffActor & Delegation; onReady?: () => void }) {
  const { api } = useWorkspace();
  const t = useT();
  const lang = useLang();
  const searchInputId = useId();
  const expenseSectionId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const expensePanelRef = useRef<HTMLElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  const settings = useResource<{
    siteOverview?: SiteOverview;
    config: ExpenseConfig;
    version: number;
    outstandingTasks: number;
    pendingRequests: number;
  }>('hub-overview');

  const settingsReady = Boolean(settings.data || settings.error);
  useEffect(() => {
    if (settingsReady) onReady?.();
  }, [settingsReady, onReady]);

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  const isAdmin = actor.kind === 'admin';
  const isSuperAdmin = isWorkspaceSuperAdmin(actor);
  const canEditExpense = Boolean((isAdmin || granted(actor, 'expense')) && settings.data && !settings.error);
  const { counts: reviewCounts } = usePendingReviews(isAdmin);

  const [input, setInput] = useState('');
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [remoteState, setRemoteState] = useState<{ query: string; rows?: SearchResultItem[]; error?: boolean }>({
    query: '',
  });
  const [focusExpenseRequest, setFocusExpenseRequest] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyFallbackNotice, setCopyFallbackNotice] = useState('');
  const [showExpenseDetails, setShowExpenseDetails] = useState(false);
  const [editingExpense, setEditingExpense] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [expenseFormError, setExpenseFormError] = useState('');
  const [mobilePlatform, setMobilePlatform] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<WorkspaceTemplateMeta | null>(null);

  useEffect(() => {
    setMobilePlatform(usesMobileFeishu());
  }, []);

  useEffect(() => {
    if (!focusExpenseRequest || !expensePanelRef.current) return;
    expensePanelRef.current.focus({ preventScroll: true });
    expensePanelRef.current.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [focusExpenseRequest]);

  const query = input.trim();

  const runRemoteSearch = useCallback(async (term: string, signal: AbortSignal): Promise<SearchResultItem[]> => {
    const [content, documents] = await Promise.all([
      workspaceApi<RemoteSearchItem[]>('hub-search?q=' + encodeURIComponent(term), undefined, signal),
      fetchDocuments('all', term, signal),
    ]);
    signal.throwIfAborted();
    return [
      ...documents.map(doc => {
        const sheet = doc.kind === 'spreadsheet';
        return {
          id: doc.id,
          title: doc.title,
          category: sheet ? t('表格', 'Sheet') : t('文档', 'Document'),
          href: (sheet ? '/sheets' : '/docs') + '/edit?id=' + encodeURIComponent(doc.id),
        };
      }),
      ...content
        .filter(item => item.kind !== 'message')
        .map(item => ({
          id: item.id,
          title: item.title,
          excerpt: item.kind === 'report' && item.excerpt ? progressToPlainText(item.excerpt) : item.excerpt,
          href: normalizePath(item.href),
          category: t(REMOTE_CATEGORIES[item.kind].zh, REMOTE_CATEGORIES[item.kind].en),
        })),
    ];
  }, [t]);

  useEffect(() => {
    if (!query) return;
    const abort = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const rows = await runRemoteSearch(query, abort.signal);
        if (!abort.signal.aborted) setRemoteState({ query, rows });
      } catch {
        if (!abort.signal.aborted) setRemoteState({ query, error: true });
      }
    }, 220);
    return () => {
      window.clearTimeout(timer);
      abort.abort();
    };
  }, [query, runRemoteSearch, searchAttempt]);

  const copyText = useCallback(async (text: string, key: string, onFailure?: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setCopyFallbackNotice('');
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedKey(current => (current === key ? null : current)), 2200);
    } catch {
      onFailure?.();
    }
  }, []);

  const sidebarHrefs = useContext(WorkspaceSidebarHrefs);
  const outsideSidebar = useCallback(
    ({ href }: { href: string }) => !sidebarHrefs.has(normalizePath(href)),
    [sidebarHrefs],
  );

  const team = '/admin/team?section=';
  const rooms = '/admin/team-room?view=';

  const entries = useMemo(() => {
    const list: HubEntry[] = [];
    list.push({
      id: 'projects',
      title: t('项目管理', 'Project management'),
      href: rooms + 'tasks',
      group: 'work',
      Icon: FolderKanban,
      keywords: t('任务 群聊 周报 总结', 'tasks chats weekly reports summaries'),
    });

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
      list.push({
        id: 'reviews',
        title: t('待办审核', 'Pending reviews'),
        href: team + 'reviews',
        group: 'work',
        Icon: ClipboardCheck,
        subtitle: reviewSummary,
        keywords: t('论坛 反馈 投稿 审批', 'forum feedback submissions approvals'),
        highlight: Boolean(reviewTotal && reviewTotal > 0),
      });
    }

    list.push({
      id: 'checklists',
      title: t('清单', 'Checklists'),
      href: team + 'checklists',
      group: 'work',
      Icon: ListChecks,
      keywords: t('待办 清单', 'todo checklists'),
    });
    list.push({
      id: 'schedule',
      title: t('团队排期', 'Team schedule'),
      href: team + 'schedule',
      group: 'work',
      Icon: CalendarRange,
      keywords: t('里程碑 进度 排期', 'milestones timeline'),
    });
    if (isAdmin) {
      list.push({
        id: 'work-calendar',
        title: t('工作日历', 'Work calendar'),
        href: team + 'work-calendar',
        group: 'work',
        Icon: CalendarDays,
        keywords: t('日程 考勤 日历', 'calendar attendance'),
      });
    }
    if (isSuperAdmin) {
      list.push({
        id: 'members',
        title: t('成员', 'Members'),
        href: team + 'members',
        group: 'work',
        Icon: Users,
        keywords: t('成员 权限 入职 审批', 'members roles onboarding'),
      });
    }
    list.push({
      id: 'mine',
      title: t('我的日报', 'My daily reports'),
      href: team + 'mine',
      group: 'work',
      Icon: NotebookPen,
      keywords: t('日报 进展 工时', 'daily reports work logs'),
    });
    list.push({
      id: 'news',
      title: t('团队动态', 'Team updates'),
      href: team + 'communication',
      group: 'work',
      Icon: Bell,
      keywords: t('群聊 通知 动态', 'updates announcements'),
    });

    list.push({
      id: 'doc',
      title: t('协作文档', 'Documents'),
      href: '/docs',
      group: 'library',
      Icon: FileText,
      keywords: t('文档 编辑 方案', 'docs notes'),
    });
    list.push({
      id: 'sheet',
      title: t('协作表格', 'Spreadsheets'),
      href: '/sheets',
      group: 'library',
      Icon: Table2,
      keywords: t('表格 数据', 'spreadsheets tables'),
    });
    list.push({
      id: 'html',
      title: t('分享 HTML', 'Publish HTML'),
      href: '/admin/share-pages',
      group: 'library',
      Icon: Code2,
      keywords: t('HTML 分享 发布 网页', 'html publish share pages'),
    });

    return list.filter(outsideSidebar);
  }, [isAdmin, isSuperAdmin, outsideSidebar, reviewCounts.total, settings.data, t]);

  const guides = useMemo(() => {
    const items: HubGuide[] = [
      {
        id: 'sop',
        title: t('团队开发手册', 'Development handbook'),
        keywords: t('开发规范 协作流程 入职指南 SOP', 'standards workflows onboarding sop'),
        href: team + 'sop',
        Icon: BookOpen,
      },
      {
        id: 'contracts',
        title: t('合同', 'Contracts'),
        keywords: t('合同 协议 模板', 'contracts agreements drafts'),
        href: CONTRACT_LIST_HREF,
        Icon: FileCheck2,
      },
    ];
    return items.filter(outsideSidebar);
  }, [outsideSidebar, t]);

  const expense = settings.data?.config ?? {};
  const populatedInvoiceFields = useMemo(
    () => INVOICE_KEYS
      .filter(key => Boolean(expense[key]))
      .map(key => ({ key, label: t(EXPENSE_FIELDS[key].zh, EXPENSE_FIELDS[key].en), value: expense[key]! })),
    [expense, t],
  );
  const fullInvoiceText = useMemo(
    () => populatedInvoiceFields
      .map(({ label, value }) => t(`${label}：${value}`, `${label}: ${value}`))
      .join('\n'),
    [populatedInvoiceFields, t],
  );
  const extraInvoiceFields = useMemo(
    () => populatedInvoiceFields.filter(item => item.key !== 'title' && item.key !== 'taxId'),
    [populatedInvoiceFields],
  );

  const desktopUrl = expense.desktopUrl || expense.mobileUrl || '';
  const mobileUrl = expense.mobileUrl || expense.desktopUrl || '';
  const approvalUrl = mobilePlatform ? mobileUrl : desktopUrl;
  const hasFeishuUrl = isFeishuApprovalUrl(approvalUrl);

  const openExpensePanel = () => {
    setInput('');
    setFocusExpenseRequest(count => count + 1);
  };

  const handleSaveExpense = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEditExpense || savingExpense || !settings.data) return;
    setExpenseFormError('');
    let validated: ExpenseConfig;
    try {
      validated = validateExpense(Object.fromEntries(new FormData(event.currentTarget)));
    } catch {
      setExpenseFormError(t('请检查字段内容和飞书链接格式', 'Check the fields and Feishu approval URLs'));
      return;
    }
    setSavingExpense(true);
    try {
      await api('expense-settings', { config: validated, version: settings.data.version });
      setEditingExpense(false);
      settings.reload();
    } catch {
      setExpenseFormError(t('保存失败，请刷新后重试', 'Could not save. Refresh and try again.'));
    } finally {
      setSavingExpense(false);
    }
  };

  const localResults = useMemo<SearchResultItem[]>(() => {
    if (!query) return [];
    const term = query.toLocaleLowerCase();
    const matches = (...fields: (string | undefined)[]) =>
      fields.some(field => field?.toLocaleLowerCase().includes(term));

    const results: SearchResultItem[] = [];
    for (const item of entries) {
      if (matches(item.title, item.subtitle, item.keywords)) {
        results.push({
          id: item.id,
          title: item.title,
          excerpt: item.subtitle,
          href: item.href,
          category: item.group === 'work' ? t('日常工作', 'Daily work') : t('协作资料', 'Shared resources'),
        });
      }
    }
    for (const guide of guides) {
      if (matches(guide.title, guide.keywords)) {
        results.push({
          id: `guide:${guide.id}`,
          title: guide.title,
          href: guide.href,
          category: t('工具与模板', 'Tools & templates'),
        });
      }
    }
    for (const tpl of WORKSPACE_TEMPLATES) {
      const title = t(tpl.title.zh, tpl.title.en);
      const description = t(tpl.description.zh, tpl.description.en);
      if (matches(title, description, tpl.format)) {
        results.push({
          id: `template:${tpl.kind}`,
          title,
          excerpt: description,
          templateKind: tpl.kind,
          category: t('工具与模板', 'Tools & templates'),
        });
      }
    }
    return results;
  }, [entries, guides, query, t]);

  const seenLocal = useMemo(
    () => new Set(localResults.map(item => `${item.href ?? ''}|${item.title}`)),
    [localResults],
  );
  const remoteResults = useMemo(
    () => (remoteState.query === query
      ? (remoteState.rows?.filter(item => !seenLocal.has(`${item.href ?? ''}|${item.title}`)) ?? [])
      : []),
    [query, remoteState.query, remoteState.rows, seenLocal],
  );
  const expenseMatchesSearch = Boolean(query) && (
    EXPENSE_SEARCH_TERMS.some(word => word.toLocaleLowerCase().includes(query.toLocaleLowerCase())) ||
    Boolean(expense.title?.toLocaleLowerCase().includes(query.toLocaleLowerCase())) ||
    Boolean(expense.taxId?.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
  );
  const searchingRemote = Boolean(query) && (remoteState.query !== query || (!remoteState.rows && !remoteState.error));

  const workEntries = entries.filter(item => item.group === 'work');
  const libraryEntries = entries.filter(item => item.group === 'library');

  return <>
    <ErrorNotice error={settings.error} retry={settings.reload} />
    {!!actor.grants?.length && (
      <AccessSummary site="cuberoot" grants={actor.grants} overview={settings.data?.siteOverview} t={t} />
    )}
    <div className="af-hub workspace-console">
      <div className="af-hub-search" role="search">
        <Search size={18} aria-hidden="true" />
        <input data-hub-input
          ref={searchInputRef}
          id={searchInputId}
          type="text"
          maxLength={100}
          value={input}
          onChange={event => setInput(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Escape') setInput('');
          }}
          placeholder={t('搜索消息、文档、任务或模板…', 'Search messages, docs, tasks, or templates…')}
          aria-label={t('搜索工作台', 'Search workspace')}
        />
        {input && (
          <ClearButton
            ariaLabel={t('清空搜索', 'Clear search')}
            onClick={() => {
              setInput('');
              searchInputRef.current?.focus();
            }}
          />
        )}
      </div>

      {query ? (
        <section aria-label={t('搜索结果', 'Search results')} className="af-hub-results">
          {expenseMatchesSearch && (
            <button type="button" className="af-hub-result" onClick={openExpensePanel}>
              <small>{t('员工报销', 'Expenses')}</small>
              <strong>{expense.title || t('员工报销', 'Expenses')}</strong>
              <span>{t('查看开票资料与飞书报销入口', 'View invoice details and submit in Feishu')}</span>
            </button>
          )}
          {[...localResults, ...remoteResults].map(result => (
            result.templateKind ? (
              <button
                key={result.id}
                type="button"
                className="af-hub-result"
                onClick={() => {
                  const found = WORKSPACE_TEMPLATES.find(item => item.kind === result.templateKind);
                  if (found) setActiveTemplate(found);
                }}
              >
                <small>{result.category}</small>
                <strong>{result.title}</strong>
                {result.excerpt && <span>{result.excerpt}</span>}
              </button>
            ) : (
              <AppLink
                key={`${result.category}:${result.id}:${result.href}`}
                href={result.href!}
                prefetch={false}
                className="af-hub-result"
              >
                <small>{result.category}</small>
                <strong>{result.title}</strong>
                {result.excerpt && <span>{result.excerpt}</span>}
              </AppLink>
            )
          ))}
          {searchingRemote ? (
            <p className="hub-search-status" role="status">{t('正在搜索…', 'Searching…')}</p>
          ) : remoteState.error ? (
            <p className="hub-search-status" role="alert">
              {t('搜索未完成，请重试', 'Search could not finish.')}{' '}
              <button
                type="button"
                className="hub-inline-action"
                onClick={() => {
                  setRemoteState({ query });
                  setSearchAttempt(value => value + 1);
                }}
              >
                {t('重试', 'Retry')}
              </button>
            </p>
          ) : (
            !expenseMatchesSearch && !localResults.length && !remoteResults.length && (
              <p className="hub-search-status" role="status">{t('没有找到匹配内容', 'No matching items')}</p>
            )
          )}
        </section>
      ) : (
        <>
          <button
            type="button"
            className="af-hub-expense-shortcut"
            onClick={openExpensePanel}
            aria-controls={expenseSectionId}
          >
            <span className="af-hub-icon">
              <ReceiptText size={18} strokeWidth={1.85} aria-hidden="true" />
            </span>
            <span className="af-hub-link-copy">
              <strong>{t('员工报销', 'Expenses')}</strong>
            </span>
            <ChevronRight size={15} className="hub-row-chevron" aria-hidden="true" />
          </button>

          <div className="af-hub-layout">
            <div className="hub-primary-column">
              {workEntries.length > 0 && (
                <section className="af-hub-section" aria-labelledby="hub-section-work">
                  <header className="hub-section-header">
                    <h2 id="hub-section-work">{t('日常工作', 'Daily work')}</h2>
                  </header>
                  <div className="af-hub-grid">
                    {workEntries.map(item => (
                      <AppLink
                        key={item.id}
                        href={item.href}
                        prefetch={false}
                        className="af-hub-link"
                        data-highlight={item.highlight ? 'true' : undefined}
                      >
                        <span className="af-hub-icon">
                          <item.Icon size={18} strokeWidth={1.85} aria-hidden="true" />
                        </span>
                        <span className="af-hub-link-copy">
                          <strong>{item.title}</strong>
                          {item.subtitle && <small>{item.subtitle}</small>}
                        </span>
                        <ChevronRight size={15} className="hub-row-chevron" aria-hidden="true" />
                      </AppLink>
                    ))}
                  </div>
                </section>
              )}

              {libraryEntries.length > 0 && (
                <section className="af-hub-section" aria-labelledby="hub-section-library">
                  <header className="hub-section-header">
                    <h2 id="hub-section-library">{t('协作资料', 'Shared resources')}</h2>
                  </header>
                  <div className="af-hub-grid">
                    {libraryEntries.map(item => (
                      <AppLink key={item.id} href={item.href} prefetch={false} className="af-hub-link">
                        <span className="af-hub-icon">
                          <item.Icon size={18} strokeWidth={1.85} aria-hidden="true" />
                        </span>
                        <span className="af-hub-link-copy">
                          <strong>{item.title}</strong>
                        </span>
                        <ChevronRight size={15} className="hub-row-chevron" aria-hidden="true" />
                      </AppLink>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <aside className="hub-secondary-column">
              <section
                id={expenseSectionId}
                ref={expensePanelRef}
                tabIndex={-1}
                aria-labelledby={`${expenseSectionId}-title`}
                className="af-hub-expense"
              >
                <header className="hub-section-header">
                  <h2 id={`${expenseSectionId}-title`}>{t('员工报销', 'Expenses')}</h2>
                  {canEditExpense && (
                    <Tooltip content={t('编辑报销设置', 'Edit expense settings')}>
                      {tip => (
                        <button
                          type="button"
                          {...tip}
                          className="hub-icon-trigger"
                          aria-label={t('编辑报销设置', 'Edit expense settings')}
                          onClick={() => {
                            setExpenseFormError('');
                            setEditingExpense(true);
                          }}
                        >
                          <Settings2 size={16} aria-hidden="true" />
                        </button>
                      )}
                    </Tooltip>
                  )}
                </header>

                {expense.title || expense.taxId ? (
                  <div className="hub-invoice-summary">
                    {expense.title && (
                      <div className="hub-invoice-field">
                        <span className="hub-invoice-label">{t('抬头', 'Company')}</span>
                        <div className="hub-invoice-value-row">
                          <span className="hub-invoice-title">{expense.title}</span>
                          <Tooltip content={copiedKey === 'title' ? t('已复制抬头', 'Company copied') : t('复制抬头', 'Copy company')}>
                            {tip => (
                              <button
                                type="button"
                                {...tip}
                                className="hub-mini-copy"
                                aria-label={t('复制抬头', 'Copy company')}
                                onClick={() => copyText(expense.title!, 'title')}
                              >
                                {copiedKey === 'title' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                              </button>
                            )}
                          </Tooltip>
                        </div>
                      </div>
                    )}
                    {expense.taxId && (
                      <div className="hub-invoice-field">
                        <span className="hub-invoice-label">{t('税号', 'Tax ID')}</span>
                        <div className="hub-invoice-value-row">
                          <code className="hub-invoice-code">{expense.taxId}</code>
                          <Tooltip content={copiedKey === 'taxId' ? t('已复制税号', 'Tax ID copied') : t('复制税号', 'Copy tax ID')}>
                            {tip => (
                              <button
                                type="button"
                                {...tip}
                                className="hub-mini-copy"
                                aria-label={t('复制税号', 'Copy tax ID')}
                                onClick={() => copyText(expense.taxId!, 'taxId')}
                              >
                                {copiedKey === 'taxId' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                              </button>
                            )}
                          </Tooltip>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="hub-expense-empty">{t('开票资料待填写', 'Invoice details pending setup')}</p>
                )}

                <div className="hub-expense-actions" data-count={fullInvoiceText && hasFeishuUrl ? '2' : '1'}>
                  {fullInvoiceText && (
                    <button
                      type="button"
                      className="hub-expense-btn hub-expense-btn--secondary"
                      onClick={() =>
                        copyText(fullInvoiceText, 'invoice-all', () => {
                          setShowExpenseDetails(true);
                          setCopyFallbackNotice(t('请从下方完整资料中手动复制', 'Select and copy the details below'));
                        })
                      }
                    >
                      {copiedKey === 'invoice-all' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                      <span>{copiedKey === 'invoice-all' ? t('已复制资料', 'Copied') : t('复制开票资料', 'Copy invoice')}</span>
                    </button>
                  )}
                  {hasFeishuUrl && (
                    <a
                      href={approvalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hub-expense-btn hub-expense-btn--primary"
                    >
                      <span>{t('去飞书报销', 'Submit in Feishu')}</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  )}
                </div>

                {!hasFeishuUrl && (
                  <p className="hub-expense-hint">{t('飞书报销链接待配置', 'Feishu expense link pending setup')}</p>
                )}

                {extraInvoiceFields.length > 0 && (
                  <div className="hub-expense-details">
                    <MoreToggle
                      expanded={showExpenseDetails}
                      className="hub-expense-toggle"
                      onClick={() => setShowExpenseDetails(open => !open)}
                    >
                      {showExpenseDetails
                        ? t('收起更多开票资料', 'Hide additional details')
                        : t('展开更多开票资料', 'Show additional invoice details')}
                    </MoreToggle>
                    <MoreTogglePanel expanded={showExpenseDetails} className="hub-expense-details-panel">
                      <dl className="hub-invoice-dl">
                        {extraInvoiceFields.map(field => (
                          <div key={field.key} className="hub-invoice-dl-row">
                            <dt>{field.label}</dt>
                            <dd>
                              <span className={field.key === 'bankAccount' || field.key === 'bankRouting' || field.key === 'phone' ? 'hub-invoice-mono' : undefined}>
                                {field.value}
                              </span>
                              <Tooltip
                                content={
                                  copiedKey === `field:${field.key}`
                                    ? t('已复制', 'Copied')
                                    : t(`复制${field.label}`, `Copy ${field.label}`)
                                }
                              >
                                {tip => (
                                  <button
                                    type="button"
                                    {...tip}
                                    className="hub-mini-copy"
                                    aria-label={t(`复制${field.label}`, `Copy ${field.label}`)}
                                    onClick={() => copyText(field.value, `field:${field.key}`)}
                                  >
                                    {copiedKey === `field:${field.key}` ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                                  </button>
                                )}
                              </Tooltip>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </MoreTogglePanel>
                  </div>
                )}

                {copyFallbackNotice && (
                  <p className="hub-expense-hint" role="status">{copyFallbackNotice}</p>
                )}
              </section>

              <section className="af-hub-templates" aria-labelledby="hub-section-templates">
                <header className="hub-section-header">
                  <h2 id="hub-section-templates">{t('工具与模板', 'Tools & templates')}</h2>
                </header>

                <div className="hub-template-list">
                  {WORKSPACE_TEMPLATES.map(template => {
                    const Icon = TEMPLATE_ICONS[template.kind];
                    return (
                      <button
                        key={template.kind}
                        type="button"
                        className="hub-template-row"
                        onClick={() => setActiveTemplate(template)}
                      >
                        <span className="af-hub-icon">
                          <Icon size={18} strokeWidth={1.85} aria-hidden="true" />
                        </span>
                        <span className="af-hub-link-copy">
                          <strong>{t(template.title.zh, template.title.en)}</strong>
                        </span>
                        <span className="hub-template-meta">
                          <span className="hub-format-tag">{template.format}</span>
                          <ChevronRight size={15} className="hub-row-chevron" aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}

                  {guides.map(guide => (
                    <AppLink key={guide.id} href={guide.href} prefetch={false} className="hub-template-row">
                      <span className="af-hub-icon">
                        <guide.Icon size={18} strokeWidth={1.85} aria-hidden="true" />
                      </span>
                      <span className="af-hub-link-copy">
                        <strong>{guide.title}</strong>
                      </span>
                      <span className="hub-template-meta">
                        <ChevronRight size={15} className="hub-row-chevron" aria-hidden="true" />
                      </span>
                    </AppLink>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>

    {editingExpense && (
      <WorkspaceDialog
        wide
        title={t('编辑报销设置', 'Edit expense settings')}
        onClose={() => {
          setEditingExpense(false);
          setExpenseFormError('');
        }}
      >
        <form className="hub-expense-form" aria-busy={savingExpense} onSubmit={handleSaveExpense}>
          <fieldset className="hub-expense-fieldset" disabled={savingExpense}>
            <div className="hub-expense-form-group">
              <h3>{t('开票资料', 'Invoice details')}</h3>
              <div className="hub-expense-form-grid">
                {INVOICE_KEYS.map(key => {
                  const wide = key === 'title' || key === 'address' || key === 'bankName';
                  return (
                    <label key={key} className={wide ? 'hub-expense-field hub-expense-field--wide' : 'hub-expense-field'}>
                      <span>{t(EXPENSE_FIELDS[key].zh, EXPENSE_FIELDS[key].en)}</span>
                      <input data-hub-input
                        name={key}
                        type="text"
                        defaultValue={expense[key] || ''}
                        maxLength={240}
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="hub-expense-form-group">
              <h3>{t('飞书审批链接', 'Feishu approval links')}</h3>
              <div className="hub-expense-form-grid">
                {LINK_KEYS.map(key => (
                  <label key={key} className="hub-expense-field hub-expense-field--wide">
                    <span>{t(EXPENSE_FIELDS[key].zh, EXPENSE_FIELDS[key].en)}</span>
                    <input data-hub-input
                      name={key}
                      type="url"
                      defaultValue={expense[key] || ''}
                      maxLength={2000}
                      placeholder="https://applink.feishu.cn/..."
                    />
                  </label>
                ))}
              </div>
            </div>

            {expenseFormError && (
              <p className="hub-expense-form-error" role="alert">{expenseFormError}</p>
            )}

            <div className="staff-actions">
              <WorkspaceButton type="submit" disabled={savingExpense}>
                {savingExpense ? t('正在保存…', 'Saving…') : t('保存设置', 'Save settings')}
              </WorkspaceButton>
              <WorkspaceButton
                variant="secondary"
                disabled={savingExpense}
                onClick={() => {
                  setEditingExpense(false);
                  setExpenseFormError('');
                }}
              >
                {t('取消', 'Cancel')}
              </WorkspaceButton>
            </div>
          </fieldset>
        </form>
      </WorkspaceDialog>
    )}

    {activeTemplate && (
      <WorkspaceDialog
        wide
        title={t(activeTemplate.title.zh, activeTemplate.title.en)}
        onClose={() => setActiveTemplate(null)}
      >
        <div className="hub-template-dialog">
          <div className="hub-template-dialog-intro">
            <p>{t(activeTemplate.usageHint.zh, activeTemplate.usageHint.en)}</p>
            <span className="hub-format-tag">{activeTemplate.format}</span>
          </div>
          <pre className="hub-template-preview">
            <code>{activeTemplate.content[lang]}</code>
          </pre>
          <div className="hub-template-dialog-actions">
            <button
              type="button"
              className="hub-expense-btn hub-expense-btn--primary"
              onClick={() => copyText(activeTemplate.content[lang], `tpl:${activeTemplate.kind}`)}
            >
              {copiedKey === `tpl:${activeTemplate.kind}` ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              <span>{copiedKey === `tpl:${activeTemplate.kind}` ? t('已复制内容', 'Copied') : t('复制模板', 'Copy template')}</span>
            </button>
            <a
              href={workspaceTemplateDownloadHref(activeTemplate.kind, lang)}
              download={workspaceTemplateFilename(activeTemplate, lang)}
              className="hub-expense-btn hub-expense-btn--secondary"
            >
              <Download size={15} aria-hidden="true" />
              <span>{t('下载文件', 'Download file')}</span>
            </a>
            {activeTemplate.relatedHref && activeTemplate.relatedLabel && (
              <AppLink
                href={activeTemplate.relatedHref}
                prefetch={false}
                className="hub-template-related-link"
                onClick={() => setActiveTemplate(null)}
              >
                <span>{t(activeTemplate.relatedLabel.zh, activeTemplate.relatedLabel.en)}</span>
                <ChevronRight size={15} aria-hidden="true" />
              </AppLink>
            )}
          </div>
        </div>
      </WorkspaceDialog>
    )}
  </>;
}
