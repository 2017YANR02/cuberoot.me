'use client';

import { useEffect, type ReactNode } from 'react';
import { ClearButton } from '@/components/ClearButton';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { tr } from '@/i18n/tr';

export function CompetitionDialog({ className, label, onClose, children }: {
  className: string;
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { motionRef, close } = useDialogMotion(onClose);
  const backdrop = useModalDismiss(close);

  useEffect(() => {
    const trigger = document.activeElement;
    motionRef.current?.querySelector<HTMLButtonElement>('.modal-close')?.focus({ preventScroll: true });
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [motionRef]);

  return (
    <div className="modal-overlay" ref={motionRef} {...backdrop}>
      <div className={`modal-panel ${className}`} role="dialog" aria-modal="true" aria-label={label}>
        <ClearButton variant="standalone" className="modal-close" onClick={close} ariaLabel={tr({ zh: '关闭', en: 'Close' })} />
        {children}
      </div>
    </div>
  );
}
