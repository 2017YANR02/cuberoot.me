'use client';

import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { LayoutTemplate, X } from 'lucide-react';
import { Tooltip } from './Tooltip';
import './timer-settings-header-actions.css';

export interface TimerLayoutAction {
  disabled: boolean;
  onSelect(): void;
}

export function TimerSettingsHeaderActions({ language, children, layoutAction, close, closeImmediately }: {
  language: 'zh' | 'en';
  children?: ReactNode;
  layoutAction?: TimerLayoutAction;
  close(): void;
  closeImmediately(): void;
}) {
  const layoutLabel = language === 'zh' ? '调整布局' : 'Edit layout';
  return (
    <div className="settings-header-actions">
      {children}
      {layoutAction && <Tooltip content={layoutLabel} placement="bottom">{tip => (
        <button {...tip} type="button" className="settings-header-button" aria-label={layoutLabel}
          disabled={layoutAction.disabled} onClick={() => {
            // Release modal focus and scroll locks before the editor measures the stage.
            flushSync(closeImmediately);
            layoutAction.onSelect();
          }}>
          <LayoutTemplate size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
      )}</Tooltip>}
      <button type="button" className="settings-header-button settings-modal-close" onClick={close}
        aria-label={language === 'zh' ? '关闭设置' : 'Close settings'}><X size={18} aria-hidden="true" /></button>
    </div>
  );
}
