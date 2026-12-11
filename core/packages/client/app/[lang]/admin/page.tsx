'use client';

import { useEffect, useState, useSyncExternalStore, type ComponentType } from 'react';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { parseAsInteger, parseAsStringEnum, useQueryState } from 'nuqs';
import { BadgeCheck, BellRing, BookOpen, Clapperboard, Compass, Gift, GraduationCap, Grid3X3, HardDrive, HeartHandshake, History, Images, Inbox, Layers, Library, ListChecks, MessageSquare, Music, Pin, Presentation, ScanSearch, ShieldCheck, ShoppingBag, Users, Wrench } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getRolePreview, loginHref, useIsAdmin, useAuthUser } from '@/lib/auth-store';
import { useLang } from '@/i18n/tr';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { authHeaders } from '@/lib/admin-api';
import { apiUrl } from '@/lib/api-base';
import { sessionFetch, getWebAccessTokenBeforeAbort } from '@/lib/session-fetch';
import { getWebSessionMarker } from '@/lib/web-session';
import BootDiagnostics from './BootDiagnostics';
import { reportDevDashboardHeight, useDevDashboardFrame } from '@/lib/dev-dashboard-frame';
import Dashboard from './Dashboard';
import { loadTeamWorkHours } from './load-team-work-hours';
import UsersManagement from './users/UsersManagement';
import DiskManagement from './disk/DiskManagement';
import WorkResources from './WorkResources';
import AssistantMonitoring from './AssistantMonitoring';
import { ADMIN_SECTIONS, ADMIN_SECTION_LABELS, COMPETITION_ADMIN_DESTINATIONS, DESTINATION_SECTIONS, SYSTEM_DESTINATION_VIEWS, SYSTEM_VIEWS, SYSTEM_VIEW_LABELS } from './sections';
import './admin.css';

interface AdminDestination {
  href: string;
  Icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
  title: readonly [string, string];
}

function TaxMenuPath({ steps }: { steps: readonly string[] }) {
  return (
    <div className="admin-tax__menu-path">
      {steps.map((step, index) => (
        <span className="admin-tax__menu-segment" key={step}>
          {index > 0 && <span className="admin-tax__menu-arrow">→</span>}
          <span className="admin-tax__menu-node">{step}</span>
        </span>
      ))}
    </div>
  );
}

// Order snapshot: product analytics, 28 days / public audience, read 2026-11-09 (Pacific).
// Rank by sessions for the managed public feature; use exact page sessions for standalone pages.
// Content leaders: alg 1868, recon 609, sim 227; commerce: platform 6, org 3, teachers 1.
// Unmeasured admin-only destinations retain their relative order after measured entries.
const DESTINATIONS: AdminDestination[] = [
  { href: '/admin/careers', Icon: Users, title: ['招聘申请', 'Career applications'] },
  { href: '/admin/interview', Icon: MessageSquare, title: ['采访准备', 'Interview preparation'] },
  { href: '/admin/disk', Icon: HardDrive, title: ['磁盘空间', 'Disk space'] },
  { href: '/admin/users', Icon: Users, title: ['用户、增长与权限', 'Users, growth, and access'] },
  { href: '/admin/releases', Icon: Wrench, title: ['应用版本管理', 'App releases'] },
  { href: '/platform/admin', Icon: ShoppingBag, title: ['平台管理', 'Platform admin'] },
  { href: '/org#enterprise-admin', Icon: BadgeCheck, title: ['企业认证与收款设置', 'Enterprise verification and payments'] },
  { href: '/support', Icon: HeartHandshake, title: ['赞助管理', 'Sponsorships'] },
  { href: '/alg', Icon: Library, title: ['公式库管理', 'Algorithm library'] },
  { href: '/recon', Icon: Clapperboard, title: ['精选复盘管理', 'Featured reconstructions'] },
  { href: '/sim', Icon: Layers, title: ['模拟器遮罩管理', 'Simulator masks'] },
  { href: '/dev/ops', Icon: Wrench, title: ['运维工具', 'Operations'] },
  { href: '/music/manage', Icon: Music, title: ['音乐审核与管理', 'Music review and management'] },
  { href: '/quiz/manage', Icon: ListChecks, title: ['社区题管理', 'Community questions'] },
  { href: '/site', Icon: Compass, title: ['网站导航管理', 'Site directory'] },
  { href: '/ruimin-yan', Icon: Images, title: ['创作者作品管理', 'Creator gallery'] },
  { href: '/membership', Icon: Users, title: ['会员方案与权益', 'Membership plans and benefits'] },
  { href: '/forum/review', Icon: ShieldCheck, title: ['论坛审核', 'Forum moderation'] },
  { href: '/wiki', Icon: BookOpen, title: ['词条管理', 'Wiki entries'] },
  { href: '/feedback/admin', Icon: MessageSquare, title: ['反馈处理', 'Feedback'] },
  { href: '/regulation/post', Icon: Pin, title: ['公告首页置顶', 'Featured announcements'] },
  { href: '/scramble/pattern/search', Icon: Grid3X3, title: ['图案示例管理', 'Pattern examples'] },
  { href: '/account?view=submissions', Icon: Inbox, title: ['公式投稿', 'Algorithm submissions'] },
  { href: '/teachers', Icon: GraduationCap, title: ['教师资料管理', 'Teacher profiles'] },
  { href: '/recon/ground-truth', Icon: ScanSearch, title: ['复盘回归样本', 'Reconstruction samples'] },
  { href: '/wca/result-watch', Icon: History, title: ['成绩变更', 'Result changes'] },
  { href: '/platform/admin/invites', Icon: Gift, title: ['课程兑换码', 'Course redemption codes'] },
  { href: '/docs', Icon: Wrench, title: ['协作文档', 'Collaborative Docs'] },
  ...COMPETITION_ADMIN_DESTINATIONS,
  { href: '/courses', Icon: Presentation, title: ['教学课程内容', 'Teaching course content'] },
  { href: '/account', Icon: BellRing, title: ['页面通知与公式校验', 'Page notices and algorithm validation'] },
];

type WorkbenchHoursBridge = {
  postMessage: (result: {
    request: string; state: string; rows?: Awaited<ReturnType<typeof loadTeamWorkHours>>; cacheSession?: string;
  }) => void;
};

function workbenchHoursBridge() {
  if (typeof window === 'undefined' || window.top !== window) return undefined;
  return (window as Window & { webkit?: { messageHandlers?: { workbenchHours?: WorkbenchHoursBridge } } })
    .webkit?.messageHandlers?.workbenchHours;
}

const subscribeBridge = () => () => {};
function WorkbenchHours({ days, request, access, account }: {
  days: number; request: string; access: 'guest' | 'denied' | 'admin'; account?: number | string;
}) {
  useEffect(() => {
    const bridge = workbenchHoursBridge();
    if (!bridge) return;
    const marker = getWebSessionMarker();
    const controller = new AbortController();
    const { signal } = controller;
    if (access === 'guest' && marker && !getRolePreview()) {
      void getWebAccessTokenBeforeAbort(marker, AbortSignal.any([signal, AbortSignal.timeout(12000)])).catch(() => {
        if (!signal.aborted) bridge.postMessage({ request, state: getWebSessionMarker() ? 'unavailable' : 'guest' });
      });
      return () => controller.abort();
    }
    if (access !== 'admin') {
      bridge.postMessage({ request, state: access });
      return;
    }
    void loadTeamWorkHours(days, signal).then(rows => {
      if (!signal.aborted) bridge.postMessage({
        request, state: 'ready', rows,
        ...(marker && marker === getWebSessionMarker() && !getRolePreview() ? { cacheSession: marker } : {}),
      });
    }).catch(() => {
      if (!signal.aborted) bridge.postMessage({ request, state: 'unavailable' });
    });
    return () => controller.abort();
  }, [days, request, access, account]);
  return null;
}

export default function AdminPage() {
  const t = useT();
  const router = useRouter();
  const user = useAuthUser();
  const isAdmin = useIsAdmin();
  const lang = useLang();
  const explicitEnglish = useExplicitEnglishPath();
  const framed = useDevDashboardFrame();
  const [mounted, setMounted] = useState(false);
  const [workbenchDays] = useQueryState('workbenchHours', parseAsInteger);
  const [workbenchRequest] = useQueryState('workbenchRequest');
  const nativeBridge = useSyncExternalStore(subscribeBridge, () => !!workbenchHoursBridge(), () => false);
  const workbenchMode = nativeBridge && workbenchDays !== null && [7, 30, 90].includes(workbenchDays) && workbenchRequest;
  const [section] = useQueryState('section', parseAsStringEnum([...ADMIN_SECTIONS]).withDefault('overview'));
  const [view] = useQueryState('view', parseAsStringEnum([...SYSTEM_VIEWS]).withDefault('tools'));
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (mounted && !user && !framed && !workbenchMode) router.replace(loginHref());
  }, [mounted, user, router, framed, workbenchMode]);

  useEffect(() => {
    if (!mounted || !user || isAdmin || framed || workbenchMode || section !== 'overview') return;
    const controller = new AbortController();
    void sessionFetch(apiUrl('/v1/workspace/member-request'), {
      headers: authHeaders(false), cache: 'no-store', signal: controller.signal,
    }).then(async response => {
      if (!response.ok) return;
      const membership = await response.json();
      if (membership.status === 'enabled' && !controller.signal.aborted) {
        const prefix = lang === 'zh' ? '/zh' : explicitEnglish ? '/en' : '';
        router.replace(prefix + '/admin/team?section=hub');
      }
    }).catch(() => { /* The employee workspace link remains available for retry. */ });
    return () => controller.abort();
  }, [mounted, user, isAdmin, framed, workbenchMode, section, lang, explicitEnglish, router]);

  useEffect(() => {
    if (!framed || !mounted) return;
    const panel = document.querySelector('main.admin-hub');
    if (!panel) return;
    const announceSize = () => reportDevDashboardHeight(Math.ceil(panel.getBoundingClientRect().height));
    const observer = new ResizeObserver(announceSize);
    observer.observe(panel); announceSize();
    return () => observer.disconnect();
  }, [framed, mounted, user, isAdmin, section]);
  if (workbenchMode && workbenchDays !== null) {
    return mounted ? <WorkbenchHours days={workbenchDays} request={workbenchMode} account={user?.uid ?? user?.wcaId}
      access={!user ? 'guest' : isAdmin ? 'admin' : 'denied'} /> : null;
  }
  if (framed && mounted && !user) return <main className="admin-hub dev-frame-guest">
    <p>{t('登录管理员账号即可查看运营总览。','Sign in as an administrator to view the operations overview.')}</p>
    <a href={loginHref()} onClick={() => reportDevDashboardHeight(650)}>{t('登录 CubeRoot','Sign in to CubeRoot')}</a>
  </main>;
  if (!mounted || !user) return <main className="admin-hub" />;
  if (!isAdmin) {
    return (
      <main className="admin-hub">
        <h1>{t('管理后台', 'Administration')}</h1>
        <p className="admin-hub__status">{t('只有管理员可以进入此页面。', 'Only administrators can access this page.')}</p>
        <AppLink className="admin-hub__account-link" href="/admin/team?section=hub" prefetch={false}>{t('进入员工工作台', 'Open employee workspace')}</AppLink>
        <AppLink className="admin-hub__account-link" href="/account" prefetch={false}>{t('前往账号页', 'Go to account')}</AppLink>
      </main>
    );
  }

  if (section === 'system' && view === 'workspace') return <WorkResources />;
  if (section === 'users') return <UsersManagement />;
  if (section === 'system' && view === 'tools') return <DiskManagement />;

  return (
    <main className={`admin-hub admin-hub--dashboard${framed ? ' dev-frame-home' : ''}`}>
      <header className="admin-hub__heading">
        <h1>{section === 'system' ? t(...SYSTEM_VIEW_LABELS[view]) : t(...ADMIN_SECTION_LABELS[section])}</h1>
      </header>
      {section === 'overview' && <>
        {!framed && <AppLink className="admin-hub__account-link" href="/admin/team?section=hub" prefetch={false}>{t('员工工作台', 'Employee workspace')}</AppLink>}
        <Dashboard />
      </>}
      {section !== 'overview' && (section !== 'system' || view === 'tools' || view === 'workspace') && <nav className="admin-hub__nav" aria-label={t('管理工具', 'Administration tools')}>
        {DESTINATIONS.filter(({ href }) => DESTINATION_SECTIONS[href] === section && (section !== 'system' || SYSTEM_DESTINATION_VIEWS[href] === view)).map(({ href, Icon, title }) => (
          <AppLink key={href} href={href} prefetch={false} className="admin-hub__link">
            <Icon size={20} aria-hidden />
            <span className="admin-hub__destination-label">
              <strong>{t(title[0], title[1])}</strong>
            </span>
          </AppLink>
        ))}
      </nav>}
      {section === 'system' && view === 'monitoring' && <>
        <AppLink href="/account/mcp" className="admin-hub__account-link" prefetch={false}>
          {t('ChatGPT 只读连接', 'ChatGPT read-only connection')}
        </AppLink>
        <AssistantMonitoring />
        <BootDiagnostics />
      </>}
      {section === 'system' && view === 'tax' && <section aria-labelledby="admin-tax-title">
        <h2 id="admin-tax-title" className="admin-dashboard__tools-title">{t('税务办理', 'Tax filing')}</h2>
        <div className="admin-hub__nav admin-tax__portals">
          <section aria-labelledby="admin-tax-shanghai">
            <a className="admin-hub__link" href="https://etax.shanghai.chinatax.gov.cn/" target="_blank" rel="noopener noreferrer">
              <ShieldCheck size={20} aria-hidden />
              <span>
                <strong id="admin-tax-shanghai">{t('上海市电子税务局', 'Shanghai Electronic Tax Bureau')}</strong>
                <small>{t('增值税及附加、其他税费、财务报表', 'VAT and surcharges, other taxes, and financial statements')}</small>
              </span>
            </a>
            <ol className="admin-tax__steps">
              <li>
                <strong>{t('核对应报项目和已报记录', 'Check what is due and what was filed')}</strong>
                <p>{t('以企业身份登录，选择工作室。查税费种认定和申报记录，对照办税日历逐期核对，即使待办为空也要查。', 'Sign in as a business and select the studio. Compare registered tax obligations and filing records with the tax calendar, even when the task list is empty.')}</p>
                <TaxMenuPath steps={[t('我要查询', 'Queries'), t('一户式查询', 'Taxpayer records'), t('纳税人信息查询', 'Taxpayer information'), t('税费种认定信息', 'Registered tax obligations')]} />
                <TaxMenuPath steps={[t('我要办税', 'Tax services'), t('一户式查询', 'Taxpayer records'), t('申报信息查询', 'Filing records')]} />
              </li>
              <li>
                <strong>{t('选择项目并填表', 'Open and complete each return')}</strong>
                <TaxMenuPath steps={[t('我要办税', 'Tax services'), t('税费申报及缴纳', 'Filing and payment'), t('选择应报项目', 'Select the return')]} />
                <p>{t('确认已漏报的，按逾期申报办理。财务报表在同一菜单下选择「财务报表报送」。', 'Use late filing for confirmed overdue returns. For financial statements, choose Financial Statement Filing in the same menu.')}</p>
              </li>
              <li>
                <strong>{t('提交并确认结果', 'Submit and verify')}</strong>
                <TaxMenuPath steps={[t('核对并提交', 'Review and submit'), t('有税款时缴纳', 'Pay tax if due'), t('申报信息查询', 'Filing records')]} />
              </li>
            </ol>
            <div className="admin-tax__deadlines">
              <h3>{t('申报截止日期', 'Filing deadlines')}</h3>
              <p>{t('增值税按月申报，通常在次月 15 日前办理；按季申报，通常在季末后 15 日内办理，对应 1、4、7、10 月征期。', 'Monthly VAT is generally due by the 15th of the next month. Quarterly VAT is generally due within 15 days of quarter-end, in January, April, July, or October.')}</p>
              <p>{t('财务报表按系统核定周期报送。若要求报送年报，通常在年度结束后 5 个月内办理。其他税费按认定的申报周期和当期征期核对。', 'File financial statements on the schedule shown in the portal. If annual statements are required, they are generally due within five months of year-end. For other taxes, check the registered filing frequency and the current tax calendar.')}</p>
              <a href="https://shanghai.chinatax.gov.cn/bsfw/zqrl/" target="_blank" rel="noopener noreferrer">{t('上海税务办税日历', 'Shanghai tax calendar')}</a>
            </div>
          </section>
          <section aria-labelledby="admin-tax-individual">
            <a className="admin-hub__link" href="https://etax.chinatax.gov.cn/" target="_blank" rel="noopener noreferrer">
              <Users size={20} aria-hidden />
              <span>
                <strong id="admin-tax-individual">{t('自然人电子税务局', 'Individual Electronic Tax Bureau')}</strong>
                <small>{t('经营所得个税、企业代扣代缴', 'Individual income tax on business income and employer withholding')}</small>
              </span>
            </a>
            <ol className="admin-tax__steps">
              <li>
                <strong>{t('扫码登录并逐季查记录', 'Scan to sign in and check each quarter')}</strong>
                <p>{t('用「个人所得税」App 扫码登录。', 'Scan to sign in with the Individual Income Tax app.')}</p>
                <TaxMenuPath steps={[t('我要查询', 'Queries'), t('申报信息查询', 'Filing information'), t('申报查询（更正/作废申报）', 'Filing records (amend or void)')]} />
                <p>{t('查询页的卡片简称「申报查询」。按所属期止逐季核对，确认漏报就补报。', 'On the Queries page, the card is labeled Filing Records. Check each quarter by its end date and file any confirmed missing returns.')}</p>
              </li>
              <li>
                <strong>{t('选表和所属期', 'Choose the form and period')}</strong>
                <TaxMenuPath steps={[t('我要办税', 'Tax services'), t('税费申报', 'Tax filing'), t('经营所得申报', 'Business income filing'), t('经营所得（A表）', 'Business income (Form A)')]} />
                <p>{t('A 表选年度，按统一社会信用代码添加工作室，所属期止选 3、6、9 或 12 月。年度汇算选同一栏的「经营所得（B表）」。', 'On Form A, select the year, add the studio by its unified social credit code, and choose March, June, September, or December as the end month. For annual reconciliation, choose Business Income (Form B) in the same section.')}</p>
              </li>
              <li>
                <strong>{t('核对账目并提交', 'Check the books and submit')}</strong>
                <TaxMenuPath steps={[t('录入计税信息', 'Enter tax figures'), t('录入减免税额', 'Enter tax relief'), t('确认申报信息', 'Review filing'), t('提交', 'Submit')]} />
                <p>{t('A 表填从年初到季末的累计收入和成本，B 表核对全年账目和已预缴税额。提交后查申报记录，有应缴税款时缴纳。', 'Enter year-to-date income and expenses on Form A. On Form B, verify the full-year figures and prepayments. After submitting, check the filing record and pay any tax due.')}</p>
              </li>
            </ol>
            <div className="admin-tax__deadlines">
              <h3>{t('申报截止日期', 'Filing deadlines')}</h3>
              <p>{t('A 表：季末后 15 日内申报，具体日期看当期征期。10 月经营所得随第四季度在次年 1 月申报，所属期止选 12 月。', 'Form A: file within 15 days of quarter-end, subject to the official filing calendar. Include October business income in the fourth-quarter filing the following January, with December as the end month.')}</p>
              <p>{t('B 表：次年 3 月 31 日前完成经营所得年度汇算。', 'Form B: complete the annual business income reconciliation by March 31 of the following year.')}</p>
              <p>{t('如有工资薪金等扣缴事项，走「单位办税 → 扣缴申报」，通常在次月 15 日前申报缴纳。', 'If the studio has salary or other withholding obligations, use Business Services → Withholding Returns. Filing and payment are generally due by the 15th of the next month.')}</p>
              <a href="https://shanghai.chinatax.gov.cn/yptax/ztzl/xgrsdszc/201903/t444282.html" target="_blank" rel="noopener noreferrer">{t('经营所得申报规则', 'Business income filing rules')}</a>
            </div>
          </section>
        </div>
      </section>
      }
    </main>
  );
}
