'use client';

import { tr } from '@/i18n/tr';

export function SubmitRequiredBadge() {
  return (
    <span
      className="submit-required-mark"
      data-required-badge="true"
      title={tr({ zh: '必填', en: 'Required' })}
    >
      <span className="submit-required-star" aria-hidden="true">*</span>
      <span className="sr-only">{tr({ zh: '（必填）', en: ' (required)' })}</span>
    </span>
  );
}

export function SubmitRequiredLegend({ hint }: { hint?: { zh: string; en: string } }) {
  return (
    <p className="submit-required-legend">
      <span className="submit-required-star" aria-hidden="true">*</span>
      <span>{tr(hint ?? {
        zh: '为必填项，其余选填',
        en: 'Required; all other fields are optional',
      })}</span>
    </p>
  );
}
