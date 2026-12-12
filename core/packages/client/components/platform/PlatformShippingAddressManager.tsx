'use client';

import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { useEffect, useState } from 'react';
import { loadPlatformShippingAddresses } from '@/lib/platform-gateway';
import type { PlatformEntity } from '@/lib/platform-types';
import { PlatformState } from './PlatformState';
import { type RunAction, type CommonProps } from './PlatformActionTypes';
import { text, SHIPPING_ADDRESS_FIELDS } from './PlatformFormDefinitions';
import { DomainForm, ActionButton } from './PlatformForm';

export function PlatformShippingAddressManager({ definition, entities, busy, runAction, onAddresses }: CommonProps & {
  onAddresses?: (addresses: PlatformEntity[]) => void;
}) {
  const t = useT();
  const [fetched, setAddresses] = useState<PlatformEntity[] | null>(null);
  const routeAddresses = definition.id === 'account-shipping' ? entities : undefined;
  const addresses = routeAddresses ?? fetched;
  const [error, setError] = useState<Error | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (routeAddresses) return;
    const controller = new AbortController();
    setError(null);
    void loadPlatformShippingAddresses(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setAddresses(result.items);
      onAddresses?.(result.items);
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason : new Error(String(reason)));
    });
    return () => controller.abort();
  }, [onAddresses, revision, routeAddresses]);
  const refreshingAction: RunAction = async (...args) => {
    const actionResult = await runAction(...args);
    setRevision((value) => value + 1);
    return actionResult;
  };
  return (
    <section className="platform-records">
      {error ? <PlatformState kind="error" message={error.message} onRetry={() => setRevision((value) => value + 1)} /> : addresses === null ? <PlatformState kind="loading" /> : (
        <>
          <details open={addresses.length === 0}>
            <MoreToggle as="summary">{t('新建收货地址', 'Add shipping address')}</MoreToggle>
            <DomainForm definition={definition} busy={busy} runAction={refreshingAction} spec={{ titleHidden: true, title: text('新建收货地址', 'Add shipping address'), action: 'save-shipping-address', fields: SHIPPING_ADDRESS_FIELDS }} />
          </details>
          {addresses.map((address) => (
            <details key={address.id}>
              <MoreToggle as="summary">
                <span>
                  <strong>{String(address.data?.recipientName || address.title)}</strong>
                  {address.data?.label ? <small>{String(address.data.label)}</small> : null}
                  <small>{[address.data?.region, address.data?.city, address.data?.addressLine1].filter(Boolean).join(' ')}</small>
                </span>
                {address.data?.isDefault === true && <em>{t('默认', 'Default')}</em>}
              </MoreToggle>
              <DomainForm definition={definition} entity={address} resourceId={address.id} busy={busy} runAction={refreshingAction} spec={{ titleHidden: true, title: text(`编辑地址：${address.title}`, `Edit address: ${address.title}`), action: 'save-shipping-address', fields: SHIPPING_ADDRESS_FIELDS }} />
              <ActionButton action="delete-shipping-address" resourceId={address.id} confirm={text('确定删除这个收货地址吗？', 'Delete this shipping address?')} busy={busy} runAction={refreshingAction} />
            </details>
          ))}
        </>
      )}
    </section>
  );
}
