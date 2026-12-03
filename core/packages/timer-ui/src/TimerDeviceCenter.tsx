import { Bluetooth, Mic, Timer } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

import type { TimerDeviceKind } from '@cuberoot/shared/timer/device-contract';
import { Menu } from '@app-foundation/ui-controls/glisse';
import './timer-menu-surface.css';
import { usePanelClamp } from './usePanelClamp';

export { TIMER_DEVICE_CENTER_LABELS } from '@cuberoot/shared/timer/device-contract';

export interface TimerDeviceCenterItem {
  active?: boolean;
  detail?: string;
  disabled?: boolean;
  id: string;
  icon?: ReactNode;
  /** Omit for host-owned utility actions, such as development tools. */
  kind?: TimerDeviceKind;
  label: string;
  onSelect(): void;
}

export interface TimerDeviceCenterProps {
  triggerRef?: RefObject<HTMLButtonElement | null>;
  ariaLabel: string;
  className?: string;
  /** Host-owned panels anchored to the same device trigger. */
  children?: ReactNode;
  /** Invoke the sole action in the click event, preserving browser user activation. */
  directSingleItem?: boolean;
  items: readonly TimerDeviceCenterItem[];
  menuLabel: string;
  triggerLabel: string;
  triggerContent?: ReactNode;
  hideTooltip?: boolean;
}

/**
 * Capability-driven device chooser for the timer chrome.
 *
 * Hosts provide adapter-backed devices and optional utility actions. The center
 * owns the compact trigger, focus return, dismissal and the shared list shape.
 * A connected smart cube opens directly when it is the sole action.
 */
export function TimerDeviceCenter({
  triggerRef: suppliedTriggerRef,
  ariaLabel,
  className,
  children,
  directSingleItem = false,
  items,
  menuLabel,
  triggerContent,
  hideTooltip = false,
}: TimerDeviceCenterProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState<HTMLDivElement | null>(null);
  const ownTriggerRef = useRef<HTMLButtonElement>(null);
  const triggerRef = suppliedTriggerRef ?? ownTriggerRef;
  const panelRef = useRef<HTMLDivElement>(null);
  const active = items.some(item => item.active);
  const soleItem = items.length === 1 ? items[0] : undefined;
  const directItem = soleItem && (directSingleItem
    || (soleItem.kind === 'smart-cube' && soleItem.active && !soleItem.disabled)) ? soleItem : undefined;
  const hasMenu = items.length > 0 && !directItem;
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const trigger = menu.querySelector<HTMLButtonElement>('button')!;
    triggerRef.current = trigger;
    trigger.classList.add('shell-device-center-trigger');
    if (!hideTooltip) trigger.title = ariaLabel;
    const syncCard = () => {
      const panel = menu.querySelector<HTMLDivElement>('.lg-menu-card[data-phase="open"]');
      if (panel) panel.setAttribute('aria-label', menuLabel);
      panelRef.current = panel;
      setCard(panel);
    };
    const escapeOutsideCard = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true'
        && !panelRef.current?.contains(event.target as Node)) {
        trigger.click();
        trigger.focus();
      }
    };
    document.addEventListener('keydown', escapeOutsideCard);
    syncCard();
    const observer = new MutationObserver(syncCard);
    observer.observe(menu, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-phase'] });
    return () => {
      observer.disconnect();
      document.removeEventListener('keydown', escapeOutsideCard);
      if (triggerRef.current === trigger) triggerRef.current = null;
      trigger.removeAttribute('title');
    };
  }, [hasMenu, triggerRef, hideTooltip, ariaLabel, menuLabel]);
  usePanelClamp(Boolean(card && hasMenu), panelRef);

  if (!items.length) return null;
  return (
    <div className={`shell-device-center${active ? ' is-active' : ''}${className ? ` ${className}` : ''}`} data-no-timer>
      {directItem ? <button type="button" aria-haspopup="dialog" aria-label={directItem.label}
        className="shell-device-center-trigger" disabled={directItem.disabled} onClick={directItem.onSelect}
        ref={triggerRef} title={hideTooltip ? undefined : directItem.label}>
        {triggerContent ?? <Bluetooth aria-hidden="true" size={16} />}
      </button> : <Menu ref={menuRef} aria-label={ariaLabel} icon={<Bluetooth aria-hidden="true" size={16} />}
        items={items.map(item => ({
          icon: item.icon ?? iconForKind(item.kind ?? 'smart-cube'),
          label: <span className="shell-device-center-item-copy" data-connected={item.active || undefined}>
            <strong>{item.label}</strong>{item.detail && <small>{item.detail}</small>}
          </span>,
          disabled: item.disabled,
          onSelect: item.onSelect,
        }))} />}
      {children}
    </div>
  );
}

function iconForKind(kind: TimerDeviceKind): ReactNode {
  if (kind === 'stackmat') return <Mic aria-hidden="true" size={15} />;
  if (kind === 'smart-timer') return <Timer aria-hidden="true" size={15} />;
  return <Bluetooth aria-hidden="true" size={15} />;
}
