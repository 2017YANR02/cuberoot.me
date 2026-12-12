'use client';

import MoreToggle from '@/components/MoreToggle';
import { entityStatusLabel } from '@/components/teaching/TeachingUi';
import { commerceMoney } from '@/lib/platform-commerce-format';
import { useT } from '@/hooks/useT';
import { editableEntity } from './PlatformFormValues';
import { text, ADMIN_FORMS } from './PlatformFormDefinitions';
import { DomainForm, ActionButton } from './PlatformForm';
import { type CommonProps } from './PlatformActionTypes';

export function PlatformAdminCollectionManager({ definition, entities = [], busy, runAction }: CommonProps) {
  const t = useT();
  const base = ADMIN_FORMS[definition.id];
  if (!base || !['admin-paths', 'admin-coupons', 'admin-invites', 'admin-qr-prompts'].includes(definition.id)) return null;
  const qrTemplates = definition.id === 'admin-qr-prompts';
  return (
    <div className="platform-records">
      <details>
        <MoreToggle as="summary">{t(base.title.zh, base.title.en)}</MoreToggle>
        <DomainForm definition={definition} busy={busy} runAction={runAction} spec={{ ...base, titleHidden: true }} />
      </details>
      {entities.map((raw) => {
        const entity = editableEntity(raw);
        const archived = entity.status === 'archived';
        const data = entity.data ?? {};
        const detail = data.discountType === 'fixed' ? commerceMoney(data.discountAmountMinor, data.currency)
          : data.discountType === 'percent' && data.discountBps != null ? `${Number(data.discountBps) / 100}%` : entity.summary;
        return (
          <details key={entity.id}>
            <MoreToggle as="summary">
              <span><strong>{String(data.code || entity.title)}</strong>{detail && <small>{detail}</small>}</span>
              {entity.status && <em>{entity.status === 'paused' ? t('已暂停', 'Paused') : entityStatusLabel(entity.status, t)}</em>}
            </MoreToggle>
            <DomainForm definition={definition} entity={entity} resourceId={entity.id} busy={busy} runAction={runAction} spec={{ ...base, titleHidden: true, title: text(`编辑：${entity.title}`, `Edit: ${entity.title}`) }} />
            <div className="platform-write-actions">
              {archived && qrTemplates ? <ActionButton action="qr-template-restore" resourceId={entity.id} label={text('恢复模板', 'Restore template')} busy={busy} runAction={runAction} /> : (
                <ActionButton action="admin-delete" resourceId={entity.id} label={text('归档', 'Archive')} confirm={text('确定归档这条记录吗？', 'Archive this record?')} busy={busy} runAction={runAction} />
              )}
              {archived && qrTemplates ? <ActionButton action="qr-template-purge" resourceId={entity.id} label={text('永久删除', 'Permanently delete')} confirm={text('这会永久删除模板，确定继续吗？', 'This permanently deletes the template. Continue?')} busy={busy} runAction={runAction} /> : null}
            </div>
          </details>
        );
      })}
      {qrTemplates && entities.length ? (
        <DomainForm definition={definition} busy={busy} runAction={runAction} spec={{
          title: text('保存当前排序', 'Save current order'),
          action: 'qr-template-reorder',
          fields: [],
          payloadBase: { items: entities.map((item, index) => ({ id: item.id, sortOrder: index })) },
        }} />
      ) : null}
      {entities.length === 0 ? <p className="platform-domain-note">{t('当前列表没有记录。', 'No records in this view.')}</p> : null}
    </div>
  );
}
