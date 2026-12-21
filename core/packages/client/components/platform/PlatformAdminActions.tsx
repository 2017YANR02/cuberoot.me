'use client';

import { useT } from '@/hooks/useT';
import AppLink from '@/components/AppLink';
import type { CommonProps } from './PlatformActionTypes';
import MoreToggle from '@/components/MoreToggle';
import { PlatformQrMetadataEditor } from './PlatformQrMetadataEditor';
import { text, option, field, ADMIN_FORMS } from './PlatformFormDefinitions';
import { DomainForm, ActionButton } from './PlatformForm';
import { PlatformAdminCourseManager } from './PlatformCourseManager';
import { PlatformAdminCollectionManager } from './PlatformAdminCollectionManager';
import { PlatformRedemptionCodeManager } from './PlatformRedemptionCodeManager';
import { PlatformPayoutManager } from './PlatformPayoutManager';
import { PlatformAdminOrderActions } from './PlatformOrderActions';
import { instructorRevocation } from './PlatformRouteHelpers';
import { PlatformInstructorReview } from './PlatformInstructorApplication';

export function PlatformAdminActions(props: CommonProps) {
  const { definition, params, entity, busy, runAction, entities } = props;
  const t = useT();
  if (definition.id === 'admin-course') return <PlatformAdminCourseManager key={entity?.id} {...props} />;
  if (definition.id === 'admin-order') return <PlatformAdminOrderActions {...props} />;
  if (definition.id === 'admin-invites') return <PlatformRedemptionCodeManager {...props} />;
  if (['admin-paths', 'admin-coupons', 'admin-qr-prompts'].includes(definition.id)) {
    return <PlatformAdminCollectionManager {...props} />;
  }
  if (definition.id === 'admin-payouts') return <PlatformPayoutManager {...props} />;
  if (definition.id === 'admin-teacher') {
    const entryId = entity?.data?.teacherEntryId;
    const profileLink = entryId != null ? <AppLink href={`/teachers/edit?id=${encodeURIComponent(String(entryId))}`} className="platform-button" prefetch={false}>{t('编辑统一讲师资料', 'Edit canonical teaching profile')}</AppLink> : null;
    if (entity?.status === 'unverified') return <div className="platform-domain-stack"><p>{t('历史名录资料尚未通过讲师入驻审核，不具有课程发布权限。', 'This legacy directory profile is not approved to publish courses.')}</p>{profileLink}<AppLink href="/platform/admin/teacher-applications" className="platform-button" prefetch={false}>{t('查看入驻申请', 'View admission applications')}</AppLink></div>;
    return (
      <div className="platform-domain-stack">
        {profileLink}
        {entryId == null && <p>{t('尚未关联统一讲师资料，请核对历史记录。', 'The canonical teaching profile has not yet been linked. Verify legacy records.')}</p>}
        {entryId == null && Array.isArray(entity?.data?.profiles) && entity.data.profiles.map((raw, index) => {
          if (!raw || typeof raw !== 'object') return null;
          const profile = raw as Record<string, unknown>;
          return <div key={index} className="platform-application-profile"><span>{t(String(profile.nameZh || profile.nameEn), String(profile.nameEn || profile.nameZh))}</span><ActionButton action="admin-save" resourceId={params.id} payload={{ teacherEntryId: Number(profile.id) }} label={text('确认关联资料', 'Confirm profile link')} confirm={text('确认这份历史资料属于该讲师？', 'Confirm this legacy profile belongs to the instructor?')} busy={busy} runAction={runAction} /></div>;
        })}
        {entity?.status === 'active' && <ActionButton action="admin-save" resourceId={params.id}
          payload={{ status: 'suspended' }} label={text('暂停讲师权限', 'Suspend instructor access')}
          confirm={text('确认暂停权限并下架课程？恢复权限后不会自动恢复课程归属或公开展示。',
            'Suspend access and delist courses? Reinstatement will not automatically restore course ownership or public listings.')}
          busy={busy} runAction={runAction} />}
        {entity?.status === 'suspended' && <ActionButton action="admin-save" resourceId={params.id}
          payload={{ status: 'active' }} label={text('恢复讲师权限', 'Reinstate instructor access')}
          confirm={text('仅恢复讲师权限，课程归属和公开展示需另行处理。', 'Reinstate instructor access only? Course ownership and visibility must be managed separately.')}
          busy={busy} runAction={runAction} />}
        {entity?.status === 'archived'
          ? <p>{t('讲师权限已撤销。再次入驻需重新申请并通过审核。', 'Instructor access revoked. Rejoining requires a new approved application.')}</p>
          : entity && <ActionButton action="admin-delete" resourceId={params.id}
            label={text('撤销讲师权限', 'Revoke instructor access')} confirm={instructorRevocation(entity.title)}
            busy={busy} runAction={runAction} secondary />}
      </div>
    );
  }
  const form = ADMIN_FORMS[definition.id];
  if (form) {
    if (definition.id === 'admin-qr-detail') {
      if (!entity) return null;
      return (
        <div className="platform-domain-stack">
          <PlatformQrMetadataEditor
            entity={entity}
            resourceId={entity.id}
            busy={busy}
            runAction={(id, payload) => runAction('admin-save', id, payload)}
          />
          <DomainForm definition={definition} busy={busy} runAction={runAction} resourceId={entity.id} spec={{
            title: text('复制二维码', 'Duplicate QR code'),
            action: 'qr-duplicate',
            fields: [field('code', '新编码（留空自动生成）', 'New code (leave blank to generate)', { pattern: '[a-z0-9][a-z0-9_-]{5,79}', minLength: 6, maxLength: 80 })],
          }} />
          <section className="platform-domain-actions">
            <h2>{t('可用状态', 'Availability')}</h2>
            <ActionButton
              action="qr-toggle"
              resourceId={entity.id}
              payload={{ disabled: entity.data?.status !== 'disabled' }}
              label={entity.data?.status === 'disabled' ? text('重新启用', 'Enable') : text('停用', 'Disable')}
              confirm={text('确定更新这个二维码的可用状态吗？', 'Update this QR code availability?')}
              busy={busy}
              runAction={runAction}
            />
          </section>
        </div>
      );
    }
    const editor = <DomainForm definition={definition} entity={entity} resourceId={params.id ?? params.code} busy={busy} runAction={runAction} spec={form} />;
    return editor;
  }
  if (definition.id === 'admin-application') {
    return <PlatformInstructorReview {...props} />;
  }
  if (definition.id === 'admin-reconcile') {
    return (
      <div className="platform-records">
        <details>
          <MoreToggle as="summary">{t('导入渠道对账单', 'Import provider statement')}</MoreToggle>
          <DomainForm definition={definition} busy={busy} runAction={runAction} spec={{
            titleHidden: true, title: text('导入渠道对账单', 'Import provider statement'),
            action: 'admin-reconcile-run',
            fields: [
              field('provider', '支付渠道', 'Payment provider', { kind: 'select', options: [option('wechat', '微信支付', 'WeChat Pay'), option('alipay', '支付宝', 'Alipay')] }),
              field('statementDate', '账单日期', 'Statement date', { kind: 'date', required: true }),
              field('records', '交易记录 JSON 数组', 'Transaction record JSON array', { kind: 'json', rows: 10, required: true, placeholder: text('[{"providerTransactionId":"…","amountMinor":100,"currency":"CNY"}]', '[{"providerTransactionId":"…","amountMinor":100,"currency":"CNY"}]') }),
            ],
          }} />
        </details>
        {(entities??[]).filter(item=>!['matched','resolved'].includes(item.status??'')).map(item => (
          <details key={item.id}>
            <MoreToggle as="summary">
              <span className="platform-inline-facts">
                <span>{t('处理差异', 'Resolve difference')}</span>
                <span>{String(item.data?.providerTransactionId ?? item.title)}</span>
              </span>
            </MoreToggle>
            <DomainForm definition={definition} entity={item} resourceId={item.id} busy={busy} runAction={runAction} spec={{ titleHidden: true, title:text(`处理差异：${item.data?.providerTransactionId??item.title}`,`Resolve: ${item.data?.providerTransactionId??item.title}`),action:'admin-reconcile',fields:[field('resolutionNote','处理说明','Resolution note',{kind:'textarea',rows:3,required:true,maxLength:4000})] }} />
          </details>
        ))}
      </div>
    );
  }
  return null;
}
