'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, CircleUserRound } from '@app-foundation/icons/lucide';
import { usePathname } from 'next/navigation';
import AppLink from '@/components/AppLink';
import BackHome from '@/components/BackHome';
import HeaderToggles from '@/components/HeaderToggles';
import MoreToggle from '@/components/MoreToggle';
import PageBackLink from '@/components/PageBackLink';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { nextQuery, useAuthUser } from '@/lib/auth-store';
import { COMPETITIONS_PATH } from '@/lib/competition-links';
import { competitionDateTime } from '@/lib/competition-date';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import type { CompetitionProject, OnlineCompetition } from '@/lib/online-competition-api';
import { competitionDeviceName, competitionFormatName, competitionModeName } from './CompetitionDraftForm';
import { CompetitionDeadline } from './CompetitionPriority';
import { useCompetitionCountdown } from './competition-registration';
import './competition-public-detail.css';

export function CompetitionPublicHeader() {
  const t = useT();
  const user = useAuthUser();
  const pathname = usePathname() ?? COMPETITIONS_PATH;
  return <header className="competition-public-site-header">
    <BackHome homeOnly className="competition-public-site-back" />
    <nav className="competition-public-site-actions" aria-label={t('个人与设置', 'Account and settings')}>
      <AppLink href={user ? COMPETITIONS_PATH : '/account' + nextQuery(pathname)} prefetch={false} className="competition-public-quiet">
        {user && <CircleUserRound size={16} aria-hidden="true" />}{user ? t('我的比赛', 'My competitions') : t('登录', 'Sign in')}
      </AppLink>
      <HeaderToggles />
    </nav>
  </header>;
}

function feeRange(available: CompetitionProject[], free: string) {
  if (!available.length) return null;
  const amounts = available.map(project => project.amountMinor);
  const min = Math.min(...amounts), max = Math.max(...amounts);
  const format = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: available[0].currency, minimumFractionDigits: 0 });
  if (min === max) return min ? format.format(min / 100) : free;
  return [min ? format.format(min / 100) : free, format.format(max / 100)].join(' – ');
}

export function CompetitionPublicDetail({
  competition, title, status, hrefToResults, hrefToWatch, badge, share, notice, errors, personal, rules, venue, history, scores, reviews, registration,
  onRegister, onCloseRegistration, hasLivePass, isDraftPreview, registrationFull, availableProjects,
}: {
  competition: OnlineCompetition;
  title: string;
  status: string;
  hrefToResults?: string;
  hrefToWatch?: string;
  badge?: ReactNode;
  share: ReactNode;
  notice: ReactNode;
  errors: ReactNode;
  personal: ReactNode;
  rules: ReactNode;
  venue?: ReactNode;
  history: ReactNode;
  scores: ReactNode;
  reviews: ReactNode;
  registration?: ReactNode;
  onRegister?: () => void;
  registrationFull: boolean;
  availableProjects: CompetitionProject[];
  onCloseRegistration: () => void;
  hasLivePass: boolean;
  isDraftPreview: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const registerAction = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  useEffect(() => {
    if (registration || !returnFocus.current) return;
    returnFocus.current = false;
    registerAction.current?.focus({ preventScroll: true });
  }, [registration]);
  const past = status === 'completed' || status === 'provisional_results';
  const ongoing = status === 'in_progress';
  const open = status === 'registration_open';
  const displayedStatus = past ? t('已结束', 'Finished') : ongoing ? t('比赛中', 'In progress')
    : open ? t('报名中', 'Registration open') : status === 'cancelled' ? t('已取消', 'Cancelled')
    : isDraftPreview ? t('赛事预览', 'Competition preview') : t('待开赛', 'Upcoming');
  const mode = competition.supervisionMode ?? 'supervised';
  const modeLabel = competitionModeName(mode, t);
  const competitionTime = competitionDateTime(competition.startsAt);
  const deadline = open ? competition.registrationClosesAt : competition.registrationOpensAt;
  const countdown = useCompetitionCountdown(open || status === 'registration_upcoming' ? Date.parse(deadline) : NaN);
  const registrationTime = <div className="competition-public-range">
    <time dateTime={competition.registrationOpensAt}>{competitionDateTime(competition.registrationOpensAt)}</time>
    <span className="competition-public-range-end">
      <span aria-hidden="true">–</span>
      <time dateTime={competition.registrationClosesAt}>{competitionDateTime(competition.registrationClosesAt)}</time>
    </span>
  </div>;
  const price = feeRange(availableProjects, t('免费', 'Free'));
  const devices = Array.from(new Set(competition.projects.map(project => competitionDeviceName(project.device, t)))).join(' / ');
  const actionLabel = isDraftPreview ? t('查看报名表', 'View registration form') : hasLivePass
    ? t('增报其他项目', 'Register for another event') : t('选择项目报名', 'Choose events and register');
  const details = <div className="competition-public-overview">
    {competition.projects.length > 0 && <section aria-labelledby="competition-public-projects">
      <h2 id="competition-public-projects">{t('参赛项目', 'Events')}</h2>
      <ul className="competition-public-projects">
        {competition.projects.map(project => {
          const amount = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: project.currency, minimumFractionDigits: 0 }).format(project.amountMinor / 100);
          return <li key={project.id}>
            <div><strong><EventIcon event={project.project} aria-hidden />{eventDisplayName(project.project, lang === 'zh')}</strong>
              <span>{competitionDeviceName(project.device, t)}</span>
            </div>
            <div><strong>{project.amountMinor ? amount : t('免费', 'Free')}</strong>
              <span>{project.available === undefined ? t('共 ' + project.capacity + ' 位', project.capacity + ' places')
                : project.available === 0 ? t('已满', 'Full') : t('余 ' + project.available + ' 位', project.available + ' left')}</span>
            </div>
          </li>;
        })}
      </ul>
    </section>}
    <section className="competition-public-schedule" aria-labelledby="competition-public-timing">
      <div className="competition-public-section-heading">
        <h2 id="competition-public-timing">{t('时间安排', 'Schedule')}</h2>
        <span>{t('北京时间 UTC+8', 'Beijing time UTC+8')}</span>
      </div>
      <dl>
        <div><dt>{t('报名时间', 'Registration period')}</dt><dd>{registrationTime}
          {countdown !== null && countdown < 86_400 && <CompetitionDeadline seconds={countdown} deadline={deadline}
            label={open ? t('还剩', 'Time left') : t('距开放', 'Opens in')}
            expired={open ? t('报名已结束', 'Registration has ended') : t('报名已开放', 'Registration is open')} includeZone />}
        </dd></div>
        <div><dt>{t('比赛时间', 'Competition time')}</dt><dd><time dateTime={competition.startsAt}>{competitionTime}</time></dd></div>
      </dl>
      <details className="competition-public-fold">
        <MoreToggle as="summary">{t('赛制与计时', 'Format and timing')}</MoreToggle>
        <p>{competition.format === 'advancement'
          ? t('胜者组和败者组采用三局两胜，总决赛采用五局三胜。', 'The winners and losers brackets are best of three. The grand final is best of five.')
          : t('每位选手完成五把，去掉最快和最慢，用其余三把的平均时间排名。', 'Each competitor completes five solves. The ranking uses the mean of the middle three times.')}</p>
      </details>
      {rules}
    </section>
    {venue}
  </div>;
  return <div className="competitions competition-public-detail" data-offstage data-finished={past || undefined} data-registration-page={registration ? true : undefined}>
    <div className="competition-public-breadcrumb">
      {registration ? <button type="button" className="competition-public-quiet" onClick={() => {
        returnFocus.current = true;
        onCloseRegistration();
      }}>
        <ArrowLeft size={16} aria-hidden="true" />{t('比赛详情', 'Competition details')}
      </button> : <>
        <PageBackLink fallback={COMPETITIONS_PATH} label={t('返回线上比赛', 'Back to online competitions')} className="competition-public-back" />
        <span>{t('线上比赛', 'Online competitions')}</span>
      </>}
    </div>
    {notice}
    <header className="competition-heading competition-detail-heading competition-public-hero" data-site-surface="panel">
      <div>
        <div className="competition-detail-title"><h1>{title}</h1>{share}</div>
        <div className="competition-detail-status-line">
          <span className="competition-public-state" data-status={status} aria-live="polite">{displayedStatus}</span>
          {badge}<span>{modeLabel}</span><span>{competitionFormatName(competition.format ?? 'average', t)}</span>
          {competition.organizationName && <span>{competition.organizationName}</span>}
        </div>
      </div>
      <div className="competition-public-clock">
        <span>{t('比赛时间', 'Competition time')}</span>
        <time dateTime={competition.startsAt}>
          <strong>{competitionTime.slice(11) || competitionTime}</strong>
          <small>{competitionTime.slice(0, 10)} {t('北京时间', 'UTC+8')}</small>
        </time>
      </div>
    </header>
    {errors}
    {registration ?? (past ? <div className="competition-public-finished">
      <div className="competition-public-finished-results">{scores}</div>
      {reviews}
      {personal}
      {history}
      <details className="competition-public-finished-information">
        <MoreToggle as="summary">{t('比赛信息', 'Competition information')}</MoreToggle>
        {details}
      </details>
    </div> : <div className="competition-public-columns">
      <aside className="competition-public-aside" aria-label={t('报名与参赛安排', 'Registration and entry')}>
        {personal}
        {(onRegister || registrationFull || hrefToWatch || hrefToResults || !personal) && <section className="competition-public-action" data-site-surface="panel">
          <h2>{onRegister || registrationFull ? t('报名', 'Registration') : hrefToWatch ? t('赛况', 'Live matches')
            : hrefToResults ? t('成绩', 'Results') : t('报名', 'Registration')}</h2>
          {registrationFull && <p className="competition-public-amount" role="status">{t('报名名额已满', 'All places are filled')}</p>}
          {onRegister && <><p className="competition-public-amount">{price}</p>
            <dl>
              <div><dt>{t('比赛方式', 'Competition mode')}</dt><dd>{modeLabel}</dd></div>
              {devices && <div><dt>{t('参赛设备', 'Equipment')}</dt><dd>{devices}</dd></div>}
            </dl></>}
          {onRegister || hrefToWatch || hrefToResults ? <div className="competition-public-actions">
            {onRegister && <button type="button" className="competition-primary" onClick={onRegister} ref={registerAction}>
              {actionLabel}<ArrowRight size={15} aria-hidden="true" />
            </button>}
            {hrefToWatch && <AppLink href={hrefToWatch} prefetch={false} className={onRegister ? 'competition-secondary' : 'competition-primary'}>
              {t('观赛', 'Watch')}<ArrowRight size={15} aria-hidden="true" />
            </AppLink>}
            {!onRegister && hrefToResults && <AppLink href={hrefToResults} prefetch={false} className={hrefToWatch ? 'competition-secondary' : 'competition-primary'}>
              {competition.format === 'advancement' ? t('查看对阵', 'View bracket') : t('查看成绩', 'View results')}<ArrowRight size={15} aria-hidden="true" />
            </AppLink>}
          </div> : !registrationFull && <p className="competition-muted">{displayedStatus}</p>}
        </section>}
      </aside>
      <div className="competition-public-content">
        {hrefToResults && ongoing ? <>{scores}{details}</> : <>{details}{scores}</>}
        {history}
      </div>
    </div>)}
  </div>;
}
