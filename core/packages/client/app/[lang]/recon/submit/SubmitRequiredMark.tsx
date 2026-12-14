'use client';

import { tr } from '@/i18n/tr';

export function SubmitRequiredBadge() {
  return (
    <span className="submit-required-mark" data-required-badge="true">
      <span className="submit-required-star" aria-hidden="true">*</span>
      <span>{tr({ zh: '必填', en: 'Required' })}</span>
    </span>
  );
}

export function SubmitRequiredLegend({ hint }: { hint?: { zh: string; en: string } }) {
  return (
    <p className="submit-required-legend">
      <SubmitRequiredBadge />
      <span>{tr(hint ?? {
        zh: '为必填项，其余字段均为选填。',
        en: 'marks required fields; all other fields are optional.',
      })}</span>
    </p>
  );
}
