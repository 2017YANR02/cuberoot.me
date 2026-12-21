'use client';

import { useId } from 'react';
import { useT } from '@/hooks/useT';

export default function OrgCodeField({ label, required = false }: { label: string; required?: boolean }) {
  const t = useT();
  const hintId = useId();
  const rule = t(
    '以小写字母或数字开头，可含短横线和下划线，最多 64 位。',
    'Start with a lowercase letter or digit. Use only a-z, 0-9, hyphens and underscores, up to 64 characters.',
  );

  return <label className="org-code-field">
    {label}
    <input autoComplete="off" className="org-form-control" name="code" required={required}
      maxLength={64} pattern="[a-z0-9][a-z0-9_\-]{0,63}" autoCapitalize="none" spellCheck={false}
      aria-label={label} aria-describedby={hintId}
      onInput={event => {
        const input = event.currentTarget;
        input.setCustomValidity(input.validity.patternMismatch ? rule : '');
      }} />
    <span id={hintId} className="org-help">{rule}</span>
  </label>;
}
