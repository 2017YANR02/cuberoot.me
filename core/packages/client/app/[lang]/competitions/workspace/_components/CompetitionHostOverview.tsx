'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Plus } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { PlatformState } from '@/components/platform/PlatformState';
import { useT } from '@/hooks/useT';
import { COMPETITION_WORKSPACES, competitionWorkspaceHref, competitionTitle } from '@/lib/competition-links';
import { getCompetitionHostOverview, type CompetitionHostOverview as Overview } from '@/lib/online-competition-api';

export function CompetitionHostCreateButton() {
  const t = useT();
  const { title } = COMPETITION_WORKSPACES.create;
  return <AppLink href={competitionWorkspaceHref('create')} prefetch={false} className="competition-primary">
    <Plus size={16} aria-hidden />{t(title.zh, title.en)}
  </AppLink>;
}

export function formatMinorCurrency(
  amount: string | null,
  currency: Intl.NumberFormat,
  pendingLabel: string,
): string {
  if (amount === null) return pendingLabel;
  const minor = BigInt(amount);
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  const whole = abs / 100n;
  const fraction = String(abs % 100n).padStart(2, '0');
  const sample = negative ? (whole === 0n ? -0.1 : -whole) : whole;
  return currency.formatToParts(sample as number | bigint).map(part => {
    if (part.type === 'integer' && whole === 0n && negative) return '0';
    if (part.type === 'fraction') return fraction;
    return part.value;
  }).join('');
}

export function CompetitionHostOverview() {
  const t = useT();
  const [request, setRequest] = useState(0);
  const [overview, setOverview] = useState<Overview | 'error' | null>(null);

  useEffect(() => {
    let active = true;
    void getCompetitionHostOverview().then(data => {
      if (active) setOverview(data);
    }, () => {
      if (active) setOverview('error');
    });
    return () => { active = false; };
  }, [request]);

  if (!overview) return <PlatformState kind="loading" message={t('正在读取报名与收款数据。', 'Loading registration and payment data.')} />;
  if (overview === 'error') return <PlatformState kind="error"
    title={t('赛事数据暂不可用', 'Competition data is unavailable')}
    onRetry={() => { setOverview(null); setRequest(value => value + 1); }} />;

  const locale = t('zh-CN', 'en');
  const integer = new Intl.NumberFormat(locale);
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: overview.currency });
  const pendingLabel = t('待确认', 'Pending');
  const money = (amount: string | null) => formatMinorCurrency(amount, currency, pendingLabel);
  const totals = overview.totals;
  const statuses: Record<string, string> = {
    draft: t('草稿', 'Draft'), pending_approval: t('待平台审核', 'Pending review'),
    rejected: t('已退回修改', 'Changes requested'), published: t('已发布', 'Published'),
    provisional_results: t('成绩公示', 'Provisional results'), completed: t('已结束', 'Completed'),
    cancelled: t('已取消', 'Cancelled'),
  };
  const stats = [
    { name: t('有效报名人次', 'Confirmed entries'), value: integer.format(totals.registered) },
    { name: t('报名净收款', 'Net entry payments'), value: money(totals.netCollectedMinor) },
    { name: t('已退款', 'Refunded'), value: money(totals.refundedMinor) },
    { name: t('主办方应收', 'Organizer proceeds'), value: money(totals.organizerAmountMinor) },
  ];

  return <div className="competition-host-overview">
    <dl className="competition-host-metrics">
      {stats.map(({ name, value }) => <div key={name}>
        <dt>{name}</dt><dd>{value}</dd>
      </div>)}
    </dl>
    <section className="competition-host-breakdown" aria-labelledby="competition-host-breakdown-heading">
      <div className="competition-host-section-heading">
        <div className="competition-host-breakdown-title">
          <h2 id="competition-host-breakdown-heading">{t('赛事明细', 'Competition breakdown')}</h2>
          <InfoTooltip iconSize={17} ariaLabel={t('报名与收款统计口径', 'How entries and payments are counted')}
            content={t('报名按每场比赛的确认选手统计。净收款为报名支付金额扣除已退款，主办方应收按结算条款计算。', 'Entries count confirmed competitors once per competition. Net payments deduct completed refunds, and organizer proceeds follow the settlement terms.')} />
        </div>
        <AppLink href={competitionWorkspaceHref('manage')} prefetch={false}>{t('赛事管理', 'Competition management')}<ArrowRight size={16} aria-hidden /></AppLink>
      </div>
      {overview.competitions.length ? <>
        {overview.competitionCount > overview.competitions.length && <p className="competition-host-overview-note">
          {t(`显示最近更新的 ${overview.competitions.length} 场，共 ${overview.competitionCount} 场比赛。`, `Showing the ${overview.competitions.length} most recently updated of ${overview.competitionCount} competitions.`)}
        </p>}
        <div className="competition-host-table-scroll" data-table-scroll role="region" aria-labelledby="competition-host-breakdown-heading" tabIndex={0}>
          <table className="competition-host-table" role="table" aria-labelledby="competition-host-breakdown-heading">
            <thead role="rowgroup"><tr role="row">
              <th scope="col" role="columnheader">{t('比赛', 'Competition')}</th>
              <th scope="col" role="columnheader">{t('报名人数', 'Competitors')}</th>
              <th scope="col" role="columnheader">{stats[1].name}</th>
              <th scope="col" role="columnheader">{stats[2].name}</th>
              <th scope="col" role="columnheader">{stats[3].name}</th>
            </tr></thead>
            <tbody role="rowgroup">{overview.competitions.map(row => <tr key={row.id} role="row">
              <th scope="row" role="rowheader">
                <AppLink href={competitionWorkspaceHref('manage', row.id)} prefetch={false}>{competitionTitle(row, t)}</AppLink>
                <span>{[row.organizationName, row.status ? statuses[row.status] : null].filter(Boolean).join(t('，', ', '))}</span>
              </th>
              <td role="cell"><span className="competition-host-cell-label" aria-hidden>{t('报名人数', 'Competitors')}</span>{integer.format(row.registered)}</td>
              <td role="cell"><span className="competition-host-cell-label" aria-hidden>{stats[1].name}</span>{money(row.netCollectedMinor)}</td>
              <td role="cell"><span className="competition-host-cell-label" aria-hidden>{stats[2].name}</span>{money(row.refundedMinor)}</td>
              <td role="cell"><span className="competition-host-cell-label" aria-hidden>{stats[3].name}</span>{money(row.organizerAmountMinor)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </> : <p className="competition-empty">{t('还没有可管理的赛事。创建比赛后，这里会显示报名和收款明细。', 'When you create a competition, its registration and payment details will appear here.')}</p>}
    </section>
  </div>;
}
