'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, MapPin } from '@app-foundation/icons/lucide';
import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';
import { productHref } from '@/lib/shop';
import { useT } from '@/hooks/useT';
import { renderArticleMarkdown } from '@/lib/article-markdown';
import { platformDisplayText, type PlatformEntity, type PlatformRouteDefinition } from '@/lib/platform-types';
import './platform-commerce.css';

import { platformDate, commerceRecord, commerceMoney, commerceText } from '@/lib/platform-commerce-format';
export { commerceRecord, commerceMoney, commerceText } from '@/lib/platform-commerce-format';

function bodyText(value: unknown): string {
  if (typeof value === 'string') return value;
  const body = commerceRecord(value);
  if (typeof body.markdown === 'string') return body.markdown;
  if (typeof body.text === 'string') return body.text;
  if (typeof body.content === 'string') return body.content;
  return Object.values(body).filter(item => typeof item === 'string').join('\n\n');
}
export function ticketAvailability(ticket: Record<string, unknown>, now: number): 'available' | 'closed' | 'upcoming' | 'sold-out' {
  if (ticket.status !== 'active') return ticket.status === 'sold_out' ? 'sold-out' : 'closed';
  if (Number(ticket.available ?? ticket.capacity) < 1) return 'sold-out';
  if (ticket.salesEndAt && Date.parse(String(ticket.salesEndAt)) <= now) return 'closed';
  if (ticket.salesStartAt && Date.parse(String(ticket.salesStartAt)) > now) return 'upcoming';
  return 'available';
}

function PlatformOrderTrend({rows}:{rows:unknown[]}) {
  const t=useT();const counts=new Map<string,number>();
  for(const raw of rows){const row=commerceRecord(raw);const key=String(row.date??'');counts.set(key,(counts.get(key)??0)+Number(row.orders??0));}
  const dates=[...counts.keys()].sort();const values=dates.map(date=>counts.get(date)??0);const max=Math.max(1,...values);
  if(!values.length)return <p>{t('当前范围内没有订单。','No orders in this period.')}</p>;
  const points=values.map((value,index)=>`${20+index*560/Math.max(1,values.length-1)},${150-value/max*130}`).join(' ');
  return <figure className="platform-business-trend"><figcaption>{t('每日新增订单趋势','Daily new order trend')}</figcaption><svg viewBox="0 0 600 180" role="img" aria-label={t(`最高每天 ${max} 笔订单，详细数值见下表。`,`Peak ${max} orders per day; exact values are in the table below.`)}><line x1="20" y1="150" x2="580" y2="150"/><polyline points={points}/>{values.map((value,index)=><circle key={dates[index]} cx={20+index*560/Math.max(1,values.length-1)} cy={150-value/max*130} r="4"><title>{dates[index]}: {value}</title></circle>)}</svg><div><span>{dates[0]}</span><span>{dates.at(-1)}</span></div></figure>;
}

export function PlatformCommerceContent({ definition, entity }: { definition: PlatformRouteDefinition; entity?: PlatformEntity }) {
  const t = useT();
  const data = entity?.data ?? {};
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (definition.id !== 'event-detail') return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [definition.id]);
  const title = (item: Record<string, unknown>) => platformDisplayText(commerceText(item, 'title', t));
  if (!entity) return null;
  if (definition.id === 'news-detail') {
    const zh = bodyText(data.bodyZh); const en = bodyText(data.bodyEn);
    const excerpt = commerceText(data, 'excerpt', t);
    return <article className="platform-news-story">
      <div className="platform-news-meta">
        {Boolean(data.category) && <strong>{String(data.category)}</strong>}
        {Boolean(data.publishedAt) && <time dateTime={String(data.publishedAt)}>{platformDate(data.publishedAt)}</time>}
      </div>
      {excerpt && excerpt !== entity.summary && <p>{excerpt}</p>}
      <div className="platform-prose">{renderArticleMarkdown(t(zh || en, en || zh))}</div>
      <nav className="platform-commerce-related" aria-label={t('继续阅读', 'Continue reading')}>
        {(['previous', 'next'] as const).map(key => {
          const item = commerceRecord(data[key]);
          return item.id ? <AppLink key={key} href={`/platform/news/${encodeURIComponent(String(item.slug ?? item.id))}`} prefetch={false}>
            <small>{key === 'previous' ? <><ArrowLeft aria-hidden size={15} />{t('上一篇', 'Previous')}</> : <>{t('下一篇', 'Next')}<ArrowRight aria-hidden size={15} /></>}</small>
            {title(item)}
          </AppLink> : null;
        })}
      </nav>
      {Array.isArray(data.related) && data.related.length ? <section><h2>{t('相关资讯', 'Related articles')}</h2>{data.related.map(raw => { const item=commerceRecord(raw); return <p key={String(item.id)}><AppLink href={`/platform/news/${encodeURIComponent(String(item.slug ?? item.id))}`} prefetch={false}>{title(item)}</AppLink></p>; })}</section> : null}
    </article>;
  }
  if (definition.id === 'product-detail') {
    const presentation = commerceRecord(data.presentation);
    const attributes = [data.category, presentation.brand].filter(Boolean).map(String);
    const features = t('zh','en') === 'en' ? presentation.featuresEn ?? presentation.featuresZh : presentation.featuresZh ?? presentation.featuresEn;
    const image = typeof presentation.imageUrl === 'string' && /^(https?:\/\/|\/[^/])/.test(presentation.imageUrl) ? presentation.imageUrl : null;
    return <section className="platform-commerce-content">
      {image ? <img className="platform-product-image" src={image} alt={title(data)} /> : null}
      {attributes.length > 0 && <p className="platform-inline-facts">
        {attributes.map((value, index) => <span key={index}>{value}</span>)}
      </p>}
      {data.memberOnly === true ? <p>{t('此商品仅限有效会员购买。', 'An active membership is required to purchase this product.')} <AppLink href="/platform/membership">{t('查看会员', 'View memberships')}</AppLink></p> : null}
      {Array.isArray(features) && features.length ? <ul>{features.map((feature,index)=><li key={index}>{String(feature)}</li>)}</ul> : null}
      <div className="platform-commerce-grid">{Array.isArray(data.variants) ? data.variants.map(raw => { const item=commerceRecord(raw);return <article key={String(item.id)} data-site-surface="panel"><h3>{title(item)}</h3><strong className="platform-commerce-price">{commerceMoney(item.amountMinor,item.currency)}</strong>{presentation.originalAmountMinor != null && Number(presentation.originalAmountMinor)>Number(item.amountMinor) ? <del>{commerceMoney(presentation.originalAmountMinor,item.currency)}</del> : null}{item.memberAmountMinor != null ? <p>{t('会员价', 'Member price')}: {commerceMoney(item.memberAmountMinor,item.currency)}</p> : null}<p>{Number(item.availableQuantity)>0 && item.status==='active' ? t(`可购买 ${item.availableQuantity} 件`, `${item.availableQuantity} available`) : t('暂时缺货', 'Out of stock')}</p></article>; }) : null}</div>
      {Array.isArray(data.related) && data.related.length ? <section><h2>{t('同类商品', 'Related products')}</h2>{data.related.map(raw=>{const item=commerceRecord(raw);return <p key={String(item.id)}><AppLink href={productHref({ id: String(item.id), title: '', data: item })} prefetch={false}>{title(item)}</AppLink></p>;})}</section> : null}
    </section>;
  }
  if (definition.id === 'event-detail') {
    const venue = commerceRecord(data.venue);
    const address = [venue.city, venue.name, venue.address].filter(Boolean).map(String);
    const zone = String(data.timezone ?? 'UTC');
    const date = (value: unknown) => {
      if (!value) return '—';
      try {
        return new Intl.DateTimeFormat('sv-SE', {
          year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: zone,
        }).format(new Date(String(value)));
      } catch { return String(value); }
    };
    const labels = {
      available: t('报名中', 'Registration open'), closed: t('报名已结束', 'Registration closed'),
      upcoming: t('报名尚未开放', 'Registration opens later'), 'sold-out': t('已满员', 'Sold out'),
    };
    return <section className="platform-event-info">
      <dl className="platform-commerce-facts">
        <div>
          <dt><CalendarDays size={18} aria-hidden />{t('时间', 'Time')}</dt>
          <dd>{date(data.startsAt)} – {date(data.endsAt)} <small>{zone}</small></dd>
        </div>
        <div>
          <dt><MapPin size={18} aria-hidden />{t('地点', 'Venue')}</dt>
          <dd className="platform-inline-facts">
            {address.length ? address.map((part, index) => <span key={index}>{part}</span>) : t('待公布', 'To be announced')}
          </dd>
        </div>
      </dl>
      {Array.isArray(data.program) && data.program.length > 0 && <p>
        <span className="platform-inline-facts">
          <strong>{t('活动项目', 'Program')}</strong>
          {data.program.map((item, index) => <span key={index}>{platformDisplayText(String(item))}</span>)}
        </span>
      </p>}
      {typeof data.competitionId === 'string' && <p>{t('基础报名费', 'Base registration fee')} {commerceMoney(data.baseFeeMinor, 'CNY')}</p>}
      {Array.isArray(data.tickets) && data.tickets.map(raw => {
        const item = commerceRecord(raw);
        const status = ticketAvailability(item, now);
        return <article key={String(item.id)} className="platform-event-ticket" data-status={status}>
          <div>
            <h2>{title(item)}</h2>
            {Boolean(item.salesStartAt) && <small>{t('开放', 'Opens')} {date(item.salesStartAt)}</small>}
            {Boolean(item.salesEndAt) && <small>{t('截止', 'Closes')} {date(item.salesEndAt)}</small>}
          </div>
          <div>
            <strong>{labels[status]}</strong>
            <small>{t(`余 ${item.available} / ${item.capacity} 个名额`, `${item.available} of ${item.capacity} places available`)}</small>
            <progress max={Number(item.capacity) || 1} value={Math.max(0, Number(item.capacity) - Number(item.available))} aria-label={t('报名进度', 'Registration progress')} />
          </div>
          <strong className="platform-commerce-price">{typeof data.competitionId === 'string' ? '+' : ''}{commerceMoney(item.amountMinor, item.currency)}</strong>
        </article>;
      })}
    </section>;
  }
  if (definition.id === 'admin' || definition.id === 'admin-event-analytics') {
    const summary=commerceRecord(data.summary);
    const labels: Record<string,string>={publishedCourses:t('在售课程','Published courses'),activeEntitlements:t('有效课程权益','Active course access'),orders:t('创建订单','Orders created'),paidOrders:t('付款订单','Orders paid')};
    const tasks = [
      { key: 'pendingInstructorApplications', label: t('待审讲师申请', 'Instructor applications'), href: '/platform/admin/teacher-applications?category=pending' },
      { key: 'pendingPayouts', label: t('待处理讲师结算', 'Instructor payouts'), href: '/platform/admin/payouts?pending=1' },
      { key: 'unresolvedReconciliation', label: t('未解决对账差异', 'Reconciliation differences'), href: '/platform/admin/reconcile?pending=1' },
    ];
    return <section className="platform-commerce-content">
      {definition.id === 'admin' && <section>
        <h2>{t('运营待办', 'Operations to-do')}</h2>
        <div className="platform-operations-tasks">
          {tasks.map(task => <AppLink key={task.key} href={task.href} prefetch={false}>
            <strong data-pending={Number(summary[task.key]) > 0}>{String(summary[task.key] ?? '—')}</strong>
            {task.label}<ArrowRight size={16} aria-hidden />
          </AppLink>)}
        </div>
      </section>}
      <section>
        <h2>{t('业务概况', 'Business overview')}</h2>
        <p>{t(`最近 ${data.days ?? 30} 天，按 UTC 统计。数据来自订单和退款记录。`, `Last ${data.days ?? 30} days in UTC, based on order and refund records.`)}</p>
        <dl className="platform-operations-metrics">
          {Object.entries(labels).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{String(summary[key] ?? 0)}</dd></div>)}
        </dl>
        {Array.isArray(data.money) && data.money.map(raw => {
          const row = commerceRecord(raw);
          return <p key={String(row.currency)}><span className="platform-inline-facts">
            <strong>{String(row.currency)}</strong>
            <span>{t('付款金额', 'Payments')} {commerceMoney(row.paidAmountMinor, row.currency)}</span>
            <span>{t('退款金额', 'Refunds')} {commerceMoney(row.refundedAmountMinor, row.currency)}</span>
            <span>{t('净额', 'Net')} {commerceMoney(Number(row.paidAmountMinor) - Number(row.refundedAmountMinor), row.currency)}</span>
          </span></p>;
        })}
      </section>
      <PlatformOrderTrend rows={Array.isArray(data.daily) ? data.daily : []} />
      <details className="platform-daily-orders" open={definition.id === 'admin-event-analytics'}>
        <MoreToggle as="summary">{t('每日订单', 'Daily orders')}</MoreToggle><p>{t('按订单创建日期分组；已付款和金额表示这些订单目前的付款情况。','Grouped by order creation date; paid counts and amounts reflect the current payment state of those orders.')}</p><div className="sticky-scroll"><table className="sticky-thead"><thead><tr><th>{t('日期','Date')}</th><th>{t('币种','Currency')}</th><th>{t('订单','Orders')}</th><th>{t('已付款','Paid')}</th><th>{t('金额','Amount')}</th></tr></thead><tbody>{Array.isArray(data.daily) ? data.daily.map(raw=>{const row=commerceRecord(raw);return <tr key={`${row.date}-${row.currency}`}><td>{String(row.date)}</td><td>{String(row.currency)}</td><td>{String(row.orders)}</td><td>{String(row.paidOrders)}</td><td>{commerceMoney(row.paidAmountMinor,row.currency)}</td></tr>;}) : null}</tbody></table></div>
      </details>
      <section>
        <h2>{t('最近订单', 'Recent orders')}</h2>
        {Array.isArray(data.recent) && data.recent.map(raw => {
          const row = commerceRecord(raw);
          return <p key={String(row.id)}><span className="platform-inline-facts">
            <AppLink href={`/platform/admin/orders/${encodeURIComponent(String(row.id))}`} prefetch={false}>{String(row.orderNumber)}</AppLink>
            <span>{commerceMoney(row.totalAmountMinor, row.currency)}</span>
          </span></p>;
        })}
      </section>
    </section>;
  }
  return null;
}
