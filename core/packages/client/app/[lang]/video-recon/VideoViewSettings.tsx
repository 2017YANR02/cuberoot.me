'use client';

import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, Settings } from 'lucide-react';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { useT } from '@/hooks/useT';

export function VideoViewSettings({ host, onReset, followSetting, children }: {
  host?: HTMLDivElement | null;
  onReset?: () => void;
  followSetting?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const label = t('视角设置', 'View settings');
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  usePopoverDismiss(open, reason => {
    if (reason === 'escape') close();
    else setOpen(false);
  }, panel, trigger);
  const settings = <div className="video-four-tools">
    <button type="button" ref={trigger} className="video-four-gear" aria-label={label}
      aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <Settings size={18} aria-hidden />
    </button>
    {open && <div ref={panel} className="video-four-settings" role="group" aria-label={label}>
      {children}
      {onReset && <button className="video-four-reset" type="button" onClick={() => {
        onReset();
        close();
      }}>
        <RotateCcw size={16} aria-hidden />{t('重置视角', 'Reset view')}
      </button>}
      {followSetting}
    </div>}
  </div>;
  return host ? createPortal(settings, host) : settings;
}
