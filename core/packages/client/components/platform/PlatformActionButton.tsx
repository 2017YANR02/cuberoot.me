'use client';

import { useT } from '@/hooks/useT';
import { PLATFORM_ACTION_LABELS } from '@/lib/platform-gateway';
import type { PlatformActionId, PlatformLocaleText } from '@/lib/platform-types';
import type { RunAction } from './PlatformActionTypes';

export function ActionButton({ action, resourceId, payload, label, confirm, secondary = false, disabled = false, busy, runAction }: {
  action: PlatformActionId;
  resourceId?: string;
  payload?: Record<string, unknown>;
  label?: PlatformLocaleText;
  confirm?: PlatformLocaleText;
  secondary?: boolean;
  disabled?: boolean;
  busy: string | null;
  runAction: RunAction;
}) {
  const t = useT();
  const key = resourceId ? `${action}:${resourceId}` : action;
  const buttonLabel = label ?? PLATFORM_ACTION_LABELS[action];
  return <button type="button" className={`platform-button${secondary ? '' : ' platform-button-primary'}`} disabled={disabled || !resourceId || busy === key} onClick={() => {
    if (confirm && !window.confirm(t(confirm.zh, confirm.en))) return;
    void runAction(action, resourceId, payload);
  }}>{busy === key ? t('处理中…', 'Working…') : t(buttonLabel.zh, buttonLabel.en)}</button>;
}
