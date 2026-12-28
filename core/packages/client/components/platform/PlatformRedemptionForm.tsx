'use client';

import type { CommonProps } from './PlatformActionTypes';
import { text, field } from './PlatformFormDefinitions';
import { DomainForm } from './PlatformForm';

export function PlatformRedemptionForm({ definition, busy, runAction }: CommonProps) {
  return <DomainForm definition={definition} busy={busy} runAction={runAction} spec={{ title: text('兑换课程或会员', 'Redeem a course or membership code'), action: 'redeem-invite', submit: text('兑换', 'Redeem'), fields: [field('code', '兑换码', 'Redemption code', { required: true, minLength: 3, maxLength: 128 })] }} />;
}
