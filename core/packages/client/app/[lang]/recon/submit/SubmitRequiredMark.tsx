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
