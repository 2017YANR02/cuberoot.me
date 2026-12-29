'use client';
import { competitionFeeText } from '@/lib/competition-fees';
import { eventDisplayName } from '@/lib/wca-events';
import { competitionHref } from '@/lib/competition-links';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { platformDisplayText, type PlatformEntity, type PlatformRouteDefinition } from '@/lib/platform-types';
import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { isPlatformCourseClassroom } from '@/lib/platform-routes';
import { PlatformState } from './PlatformState';

const loading = () => <PlatformState kind="loading" />;
const PlatformClassroomContent = dynamic(() => import('./PlatformClassroomContent').then(module => module.PlatformClassroomContent), { loading });
const PlatformCourseDetailContent = dynamic(() => import('./PlatformCourseDetail').then(module => module.PlatformCourseDetailContent), { loading });
const PlatformCommerceContent = dynamic(() => import('./PlatformCommerceContent').then(module => module.PlatformCommerceContent), { loading });
const PlatformLearningPath = dynamic(() => import('./PlatformLearningWorkspace').then(module => module.PlatformLearningPath), { loading });
const PlatformCertificate = dynamic(() => import('./PlatformLearningWorkspace').then(module => module.PlatformCertificate), { loading });
const InstructorApplicationDetails = dynamic(() => import('./PlatformInstructorApplication').then(module => module.InstructorApplicationDetails), { loading });
const PlatformQrLanding = dynamic(() => import('./PlatformQrLanding').then(module => module.PlatformQrLanding), { loading });

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function string(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return null;
}

function localized(item: Record<string, unknown>, stem: string, english: boolean): string | null {
  return string(item[english ? `${stem}En` : `${stem}Zh`])
    ?? string(item[english ? `${stem}Zh` : `${stem}En`])
    ?? string(item[stem]);
}

function DomainList({ title, items, href, showStatus = true }: {
  title: string;
  items: unknown[];
  href?: (item: Record<string, unknown>) => string | null;
  showStatus?: boolean;
}) {
  const t = useT();
  if (!items.length) return <p className="platform-domain-note">{t('当前没有可展示的内容。', 'There is no content to display yet.')}</p>;
  const english = t('zh', 'en') === 'en';
  const list = (
    <div className="platform-detail-list">
      {items.map((raw, index) => {
        const item = record(raw) ?? {};
        const id = string(item.id) ?? string(item.slug) ?? String(index + 1);
        const label = platformDisplayText(localized(item, 'title', english) ?? string(item.displayName) ?? string(item.name) ?? string(item.label) ?? string(item.code) ?? id);
        const detail = localized(item, 'summary', english) ?? (showStatus ? string(item.status) ?? string(item.sku) : null);
        const target = href?.(item) ?? null;
        return (
          <div key={id}>
            <strong>{target ? <AppLink href={target} prefetch={false}>{label}</AppLink> : label}</strong>
            {detail ? <span>{detail}</span> : null}
          </div>
        );
      })}
    </div>
  );
  return <section className="platform-domain-content"><h2>{title}</h2>{list}</section>;
}

function OrderItems({ items, status, learner }: { items: unknown[]; status?: string; learner: boolean }) {
  const t = useT();
  const english = t('zh', 'en') === 'en';
  if (!items.length) return <p className="platform-domain-note">{t('订单没有项目。', 'This order has no items.')}</p>;
  const registrationGroups = new Map<string, (string | null)[]>();
  for (const raw of items) {
    const item = record(raw);
    const snapshot = record(item?.snapshot);
    const competitionId = record(snapshot?.competition) && string(snapshot?.eventId);
    if (!competitionId) continue;
    const group = registrationGroups.get(competitionId) ?? [];
    group.push(string(item?.registrationStatus));
    registrationGroups.set(competitionId, group);
  }
  function registrationMessage(states: (string | null)[]) {
    const remaining = states.filter(state => state !== 'cancelled');
    if (status === 'refunded' || states.every(state => state === 'refunded')) return t('报名费已退还。', 'Your registration fees were refunded.');
    if (!remaining.length || status === 'cancelled') return t('本单报名已取消。', 'Registration for this order was cancelled.');
    if (status === 'pending_payment') return t('请在订单到期前付款以确认报名。', 'Pay before the order expires to confirm registration.');
    if (status === 'paid') return t('已付款，正在确认报名。', 'Payment received. Registration is being confirmed.');
    if (status === 'fulfilled' && remaining.every(state => state === 'confirmed' || state === 'attended')) {
      return remaining.length < states.length ? t('其余项目报名已确认。', 'Your remaining entries are confirmed.')
        : t('报名已确认，请前往比赛查看场次和检录。', 'Your entry is confirmed. Open the competition for your session and check-in.');
    }
    return t('报名状态请在比赛页面查看。', 'Check your entry status on the competition page.');
  }
  return (
    <section className="platform-domain-content">
      <h2>{registrationGroups.size ? t('报名明细', 'Registration details') : t('订单项目与履约', 'Order items and fulfillment')}</h2>
      <div className="platform-detail-list">
        {items.map((raw, index) => {
          const item = record(raw) ?? {};
          const snapshot = record(item.snapshot) ?? {};
          const paid = learner && (status === 'paid' || status === 'fulfilled');
          const courseId = item.sellableType === 'course' ? string(item.courseId) ?? string(snapshot.id) : null;
          const lessonId = string(item.learningLessonId);
          const learningHref = paid && courseId ? `/platform/courses/${encodeURIComponent(courseId)}${lessonId ? `/learn/${encodeURIComponent(lessonId)}` : ''}`
            : paid && (item.sellableType === 'platform_membership' || item.sellableType === 'course_membership') ? '/platform/account/courses' : null;
          const division = record(snapshot.competition);
          const competitionId = division && string(snapshot.eventId);
          const eventLabel = division && typeof division.project === 'string'
            ? <strong className="platform-inline-facts">
                {eventDisplayName(division.project, !english)}
                <span>{division.device === 'smart' ? t('智能魔方', 'Smart cube') : t('普通魔方', 'Standard cube')}</span>
              </strong>
            : null;
          const fulfillment = record(item.fulfillment) ?? {};
          const events = Array.isArray(fulfillment.events) ? fulfillment.events : [];
          const label = localized(snapshot, 'title', english) ?? localized(snapshot, 'name', english) ?? string(snapshot.sku) ?? string(item.sellableType) ?? t('订单项目', 'Order item');
          const quantity = Number(item.quantity ?? 0);
          const shipped = Number(fulfillment.shippedQuantity ?? 0);
          const delivered = Number(fulfillment.deliveredQuantity ?? 0);
          const returned = Number(fulfillment.returnedQuantity ?? 0);
          return (
            <div key={string(item.id) ?? String(index)}>
              {eventLabel ?? <strong>{platformDisplayText(label)}</strong>}
              {division && typeof division.projectFeeMinor === 'number' && <span>
                {Number(division.baseFeeMinor) > 0 && <>{t('基础报名费', 'Base fee')} {competitionFeeText(t, Number(division.baseFeeMinor))} + </>}
                {t('分项费', 'Event fee')} {competitionFeeText(t, division.projectFeeMinor)}
              </span>}
              {competitionId ? item.registrationStatus === 'cancelled' && <span>{t('该组已取消。', 'This entry was cancelled.')}</span>
                : <span>{item.fulfillmentType === 'shipment'
                ? t(`共 ${quantity}，已发 ${shipped}，已送达 ${delivered}，已退回 ${returned}`, `${quantity} total, ${shipped} shipped, ${delivered} delivered, ${returned} returned`)
                : status === 'fulfilled' ? t(`数量 ${quantity}，已发放`, `Quantity ${quantity}, fulfilled`)
                  : t(`数量 ${quantity}`, `Quantity ${quantity}`)}</span>}
              {learningHref && <AppLink className="platform-button platform-button-primary" href={learningHref} prefetch={false}>
                {courseId ? t('开始学习', 'Start learning') : t('查看我的课程', 'View my courses')}
              </AppLink>}
              {events.map((eventRaw, eventIndex) => {
                const event = record(eventRaw) ?? {};
                const type = string(event.type) ?? t('履约', 'Fulfillment');
                const reference = string(event.externalReference);
                const details = [string(event.carrier), string(event.trackingNumber), string(event.note)].filter((value): value is string => Boolean(value));
                return <span key={string(event.id) ?? String(eventIndex)}>{type} {Number(event.quantity ?? 0)}{reference ? ` #${reference}` : ''}{details.length ? ` — ${details.join(' / ')}` : ''}</span>;
              })}
            </div>
          );
        })}
        {[...registrationGroups].map(([competitionId, states]) => <div key={competitionId}>
          <span role="status">{registrationMessage(states)}</span>
          <AppLink href={competitionHref(competitionId)} prefetch={false}>{t('查看比赛与报名', 'View competition and entry')}</AppLink>
        </div>)}
      </div>
    </section>
  );
}

export function PlatformDomainContent({ definition, entity, params, previewRedirect, selectedLessonId, onSelectLesson, lessonStartTime, courseActions, courseBack, courseReview }: {
  definition: PlatformRouteDefinition;
  entity?: PlatformEntity;
  params: Record<string, string>;
  previewRedirect?: boolean;
  selectedLessonId?: string | null;
  lessonStartTime?: number;
  onSelectLesson?: (id: string) => void;
  courseActions?: ReactNode;
  courseBack?: ReactNode;
  courseReview?: ReactNode;
}) {
  const t = useT();
  if (isPlatformCourseClassroom(definition.id)) {
    return <PlatformClassroomContent directLesson={definition.id === 'course-lesson'} entity={entity} params={params}
      selectedLessonId={selectedLessonId} onSelectLesson={onSelectLesson} lessonStartTime={lessonStartTime} />;
  }
  if (definition.id === 'course-detail') return <PlatformCourseDetailContent course={entity} definition={definition}
    actions={courseActions} back={courseBack} review={courseReview} />;
  if (['product-detail', 'event-detail', 'news-detail', 'admin', 'admin-event-analytics'].includes(definition.id)) return <PlatformCommerceContent definition={definition} entity={entity} />;
  if (!entity?.data) return null;
  const data = entity.data;
  if (definition.id === 'admin-application') {
    return <InstructorApplicationDetails entity={entity} admin />;
  }

  if (definition.id === 'path-detail') return <PlatformLearningPath entity={entity} />;

  if (definition.id === 'order-detail' || definition.id === 'admin-order') {
    const lines = Array.isArray(data.items) ? data.items : Array.isArray(data.lines) ? data.lines : [];
    const payments = Array.isArray(data.paymentAttempts) ? data.paymentAttempts : [];
    const refunds = Array.isArray(data.refunds) ? data.refunds : [];
    return (
      <div className="platform-domain-stack">
        <OrderItems items={lines} status={string(data.status) ?? undefined} learner={definition.id === 'order-detail'} />
        {payments.length ? <DomainList title={t('支付记录', 'Payment attempts')} items={payments} /> : null}
        {refunds.length ? <DomainList title={t('退款记录', 'Refunds')} items={refunds} /> : null}
      </div>
    );
  }

  if (definition.id === 'certificate') return <PlatformCertificate entity={entity} code={params.code} />;

  if (definition.id === 'qr') {
    return <PlatformQrLanding entity={entity} previewRedirect={previewRedirect} />;
  }

  return null;
}
