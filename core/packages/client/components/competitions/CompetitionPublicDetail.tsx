'use client';

import { competitionLoginHref, useCompetitionPath } from '@/components/competitions/useCompetitionPath';
import type { ReactNode } from 'react';
import { parseAsString, useQueryStates } from 'nuqs';
import { ArrowRight, CircleUserRound } from '@app-foundation/icons/lucide';
import { usePathname } from 'next/navigation';
import AppLink from '@/components/AppLink';
import BackHome from '@/components/BackHome';
import HeaderToggles from '@/components/HeaderToggles';
import MoreToggle from '@/components/MoreToggle';
import PageBackLink from '@/components/PageBackLink';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { useAuthUser } from '@/lib/auth-store';
import { isPastCompetition, statusLabel } from '@/lib/competition-status';
import { COMPETITIONS_PATH } from '@/lib/competition-links';
import { competitionFeeText } from '@/lib/competition-fees';
import { competitionDateTime } from '@/lib/competition-date';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import type { OnlineCompetition } from '@/lib/online-competition-api';
import { competitionDeviceName, competitionFormatName, competitionModeName } from './CompetitionDraftForm';
import { CompetitionDeadline } from './CompetitionPriority';
import { useCompetitionCountdown } from './competition-registration';
import './competition-public-detail.css';

export function CompetitionPublicHeader() {
  const t = useT();
  const user = useAuthUser();
  const pathname = usePathname() ?? COMPETITIONS_PATH;
  const prefix = useCompetitionPath(pathname.startsWith('/zh/'));
  const [{ project, session }] = useQueryStates({
    project: parseAsString, session: parseAsString,
  });
  const selection = new URLSearchParams();
  if (project) selection.set('project', project);
  if (session) selection.set('session', session);
  const returnTo = selection.size ? pathname + '?' + selection : pathname;
  return <header className="competition-public-site-header">
    <BackHome homeOnly className="competition-public-site-back" />
    <nav className="competition-public-site-actions" aria-label={t('个人与设置', 'Account and settings')}>
      <AppLink href={user ? `${COMPETITIONS_PATH}?mine=true` : competitionLoginHref(prefix, returnTo)} prefetch={false} className="competition-public-quiet">
        {user && <CircleUserRound size={16} aria-hidden="true" />}{user ? t('我的比赛', 'My competitions') : t('登录', 'Sign in')}
      </AppLink>
      <HeaderToggles />
    </nav>
  </header>;
}

export function CompetitionPublicDetail({
  competition, title, status, hrefToResults, hrefToWatch, badge, share, notice, errors, personal, rules, venue, history, scores, reviews, registration,
  isDraftPreview, registrationFull, registrationPaused,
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
  registrationFull: boolean;
  registrationPaused: boolean;
  isDraftPreview: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const past = isPastCompetition(status);
  const ongoing = status === 'in_progress';
  const open = status === 'registration_open';
  const displayedStatus = isDraftPreview ? t('赛事预览', 'Competition preview')
    : registrationPaused ? t('暂停报名', 'Registration paused')
    : registrationFull ? t('已满', 'Full') : statusLabel(status, t);
  const endTime = competition.finishedAt ?? competition.endsAt;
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
  const base = competition.baseFeeMinor ?? 0;
  const baseLabel = base > 0 ? competitionFeeText(t, base) : t('免基础费', 'No base fee');
  const details = <div className="competition-public-overview">
    {!registration && competition.projects.length > 0 && <section aria-labelledby="competition-public-projects">
      <h2 id="competition-public-projects">{t('项目与费用', 'Events and fees')}</h2>
      <div className="competition-public-base-fee">
        <span>{t('基础报名费', 'Base registration fee')}
          {base > 0 && <small>{t('每人每场一次', 'Once per competitor')}</small>}
        </span>
        <strong>{baseLabel}</strong>
      </div>
      <ul className="competition-public-projects">
        {competition.projects.map(project => {
          const amount = project.amountMinor > 0 ? '+' + competitionFeeText(t, project.amountMinor, project.currency)
            : base ? t('不加收', 'Included') : t('免费', 'Free');
          return <li key={project.id}>
            <div><strong><EventIcon event={project.project} aria-hidden />{eventDisplayName(project.project, lang === 'zh')}</strong>
              <span>{competitionDeviceName(project.device, t)}</span>
            </div>
            <div><strong>{amount}</strong>
              {open && <span>{project.available === undefined ? t('共 ' + project.capacity + ' 位', project.capacity + ' places')
                : project.available === 0 ? t('已满', 'Full') : t('余 ' + project.available + ' 位', project.available + ' left')}</span>}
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
        <div><dt>{t('比赛时间', 'Competition time')}</dt><dd className="competition-public-range">
          <time dateTime={competition.startsAt}>{competitionTime}</time>
          <span className="competition-public-range-end">– <time dateTime={endTime}>{competitionDateTime(endTime)}</time></span>
        </dd></div>
      </dl>
      <details className="competition-public-fold">
        <MoreToggle as="summary">{t('赛制与计时', 'Format and timing')}</MoreToggle>
        <p>{competition.format === 'advancement'
          ? t('胜者组和败者组采用三局两胜，总决赛采用五局三胜。', 'The winners and losers brackets are best of three. The grand final is best of five.')
          : t('每位选手完成五把，去掉最快和最慢，用其余三把的平均时间排名。', 'Each competitor completes five solves. The ranking uses the mean of the middle three times.')}</p>
      </details>
      {!registration && rules}
    </section>
    {venue}
  </div>;
  return <div className="competitions competition-public-detail" data-offstage data-finished={past || undefined} data-registration-page={registration ? true : undefined}>
    <div className="competition-public-breadcrumb">
      <PageBackLink fallback={COMPETITIONS_PATH} label={t('返回线上比赛', 'Back to online competitions')} className="competition-public-back" />
      <span>{t('线上比赛', 'Online competitions')}</span>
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
        <span>{t('开赛', 'Starts')}</span>
        <time dateTime={competition.startsAt}>
          <strong>{competitionTime.slice(11) || competitionTime}</strong>
          <small>{competitionTime.slice(0, 10)} {t('北京时间', 'UTC+8')}</small>
        </time>
      </div>
    </header>
    {errors}
    {past ? <div className="competition-public-finished">
      <div className="competition-public-finished-results">{scores}</div>
      {reviews}
      {personal}
      {history}
      <details className="competition-public-finished-information">
        <MoreToggle as="summary">{t('比赛信息', 'Competition information')}</MoreToggle>
        {details}
      </details>
    </div> : <div className={registration ? 'competition-public-open' : 'competition-public-columns'}>
      <aside className="competition-public-aside" aria-label={t('报名与参赛安排', 'Registration and entry')}>
        {personal}
        {(registrationFull || hrefToWatch || hrefToResults || (!registration && !personal)) && <section className="competition-public-action" data-site-surface="panel">
          <h2>{registrationFull ? t('报名', 'Registration') : hrefToWatch ? t('赛况', 'Live matches')
            : hrefToResults ? t('成绩', 'Results') : t('报名', 'Registration')}</h2>
          {registrationFull && <p className="competition-public-amount" role="status">{t('报名名额已满', 'All places are filled')}</p>}
          {hrefToWatch || hrefToResults ? <div className="competition-public-actions">
            {hrefToWatch && <AppLink href={hrefToWatch} prefetch={false} className="competition-primary">
              {t('观赛', 'Watch')}<ArrowRight size={15} aria-hidden="true" />
            </AppLink>}
            {hrefToResults && <AppLink href={hrefToResults} prefetch={false} className={hrefToWatch ? 'competition-secondary' : 'competition-primary'}>
              {competition.format === 'advancement' ? t('查看对阵', 'View bracket') : t('查看成绩', 'View results')}<ArrowRight size={15} aria-hidden="true" />
            </AppLink>}
          </div> : !registrationFull && <p className="competition-muted">{displayedStatus}</p>}
        </section>}
      </aside>
      <div className="competition-public-content">
        {hrefToResults && ongoing ? <>{scores}{details}</> : <>{details}{registration}{scores}</>}
        {history}
      </div>
    </div>}
  </div>;
}
