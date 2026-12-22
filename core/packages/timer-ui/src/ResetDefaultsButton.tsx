'use client';

import { Tooltip } from './Tooltip';
import { useTimerConfirm } from './TimerConfirmDialog';
import type { TimerSettingCopy } from '@cuberoot/shared/timer';
import { TIMER_RESET_SETTINGS_COPY } from '@cuberoot/shared/timer/settings-contract';
import './reset-defaults-button.css';

export interface ResetDefaultsButtonProps {
  onReset(): void;
  title?: string;
  className?: string;
  disabled?: boolean;
  localize(copy: TimerSettingCopy): string;
}

export function ResetDefaultsButton({ onReset, title, className, disabled, localize: tr }: ResetDefaultsButtonProps) {
  return <Tooltip content={title ?? ''}>{tip => <button {...tip} type="button" className={className ? `reset-defaults-btn ${className}` : 'reset-defaults-btn'}
    onClick={onReset} disabled={disabled}>
    {tr({ zh: '恢复默认', en: 'Reset defaults' })}
  </button>}</Tooltip>;
}

export const TIMER_RESET_SETTING_FIELD_IDS = ['settings.advanced.reset-defaults'] as const;

export function TimerResetSettings({ onReset, confirmReset, disabled, localize: tr }: {
  onReset(): void;
  confirmReset?(message: string): boolean | Promise<boolean>;
  disabled?: boolean;
  localize(copy: TimerSettingCopy): string;
}) {
  const confirmDialog = useTimerConfirm();
  return <div className="settings-reset-row" data-setting-id={TIMER_RESET_SETTING_FIELD_IDS[0]}>
    <ResetDefaultsButton disabled={disabled} localize={tr}
      title={tr(TIMER_RESET_SETTINGS_COPY.description)}
      onReset={() => {
        const message = tr(TIMER_RESET_SETTINGS_COPY.confirmation);
        const decision = confirmReset
          ? confirmReset(message)
          : confirmDialog({ message, destructive: true, confirmLabel: tr({ zh: '恢复默认', en: 'Reset' }) });
        if (typeof decision === 'boolean') {
          if (decision) onReset();
          return;
        }
        void decision.then(accepted => { if (accepted) onReset(); });
      }} />
  </div>;
}
