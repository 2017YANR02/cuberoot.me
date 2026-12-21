'use client';

import { useT } from '@/hooks/useT';
import AppLink from '@/components/AppLink';
import type { CommonProps } from './PlatformActionTypes';
import dynamic from 'next/dynamic';
import { competitionHref } from '@/lib/competition-links';
import { apiUrl } from '@/lib/api-base';
import { isPlatformInstructorApplication } from '@/lib/platform-routes';
import { PlatformState } from './PlatformState';

const loading = () => <PlatformState kind="loading" />;
const PlatformAdminActions = dynamic(() => import('./PlatformAdminActions').then(module => module.PlatformAdminActions), { loading });
const PlatformRedemptionForm = dynamic(() => import('./PlatformRedemptionForm').then(module => module.PlatformRedemptionForm), { loading });
const PlatformLearningActions = dynamic(() => import('./PlatformLearningActions').then(module => module.PlatformLearningActions), { loading });
const PlatformShippingAddressManager = dynamic(() => import('./PlatformShippingAddressManager').then(module => module.PlatformShippingAddressManager), { loading });
const PlatformCommerceActions = dynamic(() => import('./PlatformOrderActions').then(module => module.PlatformCommerceActions), { loading });
const PlatformInstructorActions = dynamic(() => import('./PlatformInstructorActions').then(module => module.PlatformInstructorActions), { loading });
const PlatformInstructorApplication = dynamic(() => import('./PlatformInstructorApplication').then(module => module.PlatformInstructorApplication), { loading });
const PlatformPurchaseForm = dynamic(() => import('./PlatformPurchaseForm').then(module => module.PlatformPurchaseForm), { loading });
const PlatformFavoriteButton = dynamic(() => import('./PlatformFavoriteButton').then(module => module.PlatformFavoriteButton), { loading });

export function PlatformEventActions(props: CommonProps) {
  const { definition, entity, busy, runAction } = props;
  const t = useT();
  if (definition.id !== 'event-detail' || !entity) return null;
  if (typeof entity.data?.competitionId === 'string') return <AppLink className="platform-button platform-button-primary"
    href={competitionHref(entity.data.competitionId)} prefetch={false}>{t('查看比赛与报名', 'View competition and register')}</AppLink>;
  return (
    <div className="platform-event-purchase">
      <PlatformFavoriteButton definition={definition} targetType="event" entityId={entity.id} />
      <PlatformPurchaseForm entity={entity} kind="event_ticket" busy={busy} runAction={runAction} />
    </div>
  );
}

export function PlatformQrCertificateActions(props: CommonProps) {
  const t = useT();
  if (props.definition.resource !== 'qr' || !props.params.code) return null;
  const code = encodeURIComponent(props.params.code);
  return (
    <section className="platform-domain-actions">
      <h2>{t('二维码资源', 'QR resources')}</h2>
      <div className="platform-write-actions">
        <a className="platform-button platform-button-primary" href={apiUrl(`/v1/platform/qr/${code}/redirect`)}>{t('打开目标', 'Open target')}</a>
        <a className="platform-button" href={apiUrl(`/v1/platform/qr/${code}/svg`)}>{t('下载 SVG', 'Download SVG')}</a>
        <a className="platform-button" href={apiUrl(`/v1/platform/qr/${code}/card`)}>{t('查看卡片', 'View card')}</a>
      </div>
    </section>
  );
}

export function PlatformDomainActions(props: CommonProps) {
  if (props.definition.id === 'news-detail') return <PlatformFavoriteButton definition={props.definition} targetType="news" entityId={props.entity?.id} />;
  if (props.definition.id === 'account-shipping') return <PlatformShippingAddressManager {...props} />;
  if (props.definition.id === 'account-invites') return <PlatformRedemptionForm {...props} />;
  if (props.definition.id === 'event-detail') return <PlatformEventActions {...props} />;
  if (props.definition.id === 'course-detail') return <PlatformLearningActions {...props} />;
  if (['product-detail', 'order-detail', 'membership', 'me-membership'].includes(props.definition.id)) return <PlatformCommerceActions {...props} />;
  if (isPlatformInstructorApplication(props.definition.id)) return <PlatformInstructorApplication {...props} />;
  if (props.definition.area === 'instructor') return <PlatformInstructorActions {...props} />;
  if (props.definition.area === 'admin') return <PlatformAdminActions {...props} />;
  if (props.definition.resource === 'qr' || props.definition.resource === 'certificate') return <PlatformQrCertificateActions {...props} />;
  return null;
}
