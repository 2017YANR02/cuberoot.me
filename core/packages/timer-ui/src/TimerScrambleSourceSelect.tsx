import { TimerMenuPresence, TimerMenuSurface } from './TimerMenuSurface';
import { getUsableViewport } from './host-viewport';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { TIMER_333_TRAINING_GROUPS } from '@cuberoot/shared/timer';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

import {
  TIMER_OVERLAY_IDS,
  type TimerOverlayControlProps,
  type TimerOverlayOpenReason,
  useTimerOverlayControl,
} from './timer-overlay-control';

export type TimerScrambleSourceRealValue = 'real' | 'wca';
export type TimerScrambleSourceValue<TReal extends TimerScrambleSourceRealValue> =
  | TReal
  | 'random'
  | 'manual';

export interface TimerScrambleSourceLabels {
  ariaLabel: string;
  manual: ReactNode;
  manualOption: ReactNode;
  random: ReactNode;
  randomOption: ReactNode;
  real: ReactNode;
  realOption: ReactNode;
}

export interface TimerScrambleSourceSelectProps<
  TReal extends TimerScrambleSourceRealValue = TimerScrambleSourceRealValue,
> extends TimerOverlayControlProps {
  nativeMenu?: import('./native-timer-menu').NativeTimerMenu;
  language?: 'en' | 'zh';
  trainingItems?: readonly { value: string; label: ReactNode }[];
  trainingValue?: string;
  onTrainingChange?: (value: string) => void;
  className?: string;
  disabled?: boolean;
  readOnly?: boolean;
  labels: TimerScrambleSourceLabels;
  onChange: (value: TimerScrambleSourceValue<TReal>) => void;
  popupClassName?: string;
  /** Hide official scrambles when the selected puzzle has no real source. */
  realAvailable?: boolean;
  /** Canonical persisted source id. All active hosts pass `wca`. */
  realValue: TReal;
  /** Optional WCA settings shown at the second menu level. */
  realMenuContent?: ReactNode;
  nativeDetails?: boolean;
  triggerClassName?: string;
  showArrow?: boolean;
  value: TimerScrambleSourceValue<TReal>;
}

type CanonicalSource = 'real' | 'random' | 'manual';

const VIEWPORT_MARGIN_PX = 8;
const POPUP_GAP_PX = 6;

/**
 * The timer scramble-source control shared verbatim by Web, Android, and iOS.
 * Hosts own persistence and translated copy; this component owns the fixed
 * source menu, focus, dismissal, and viewport behavior.
 */
export function TimerScrambleSourceSelect<
  TReal extends TimerScrambleSourceRealValue,
>({
  nativeMenu, language = 'en',
  trainingItems = [],
  trainingValue,
  onTrainingChange,
  className,
  disabled = false,
  readOnly = false,
  labels,
  onChange,
  onOpenChange,
  open: controlledOpen,
  popupClassName,
  realAvailable = true,
  realValue,
  realMenuContent, nativeDetails,
  triggerClassName,
  showArrow = false,
  value,
}: TimerScrambleSourceSelectProps<TReal>) {
  const [open, changeOpen] = useTimerOverlayControl({
    id: TIMER_OVERLAY_IDS.scrambleSource,
    onOpenChange,
    open: controlledOpen,
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousOpenRef = useRef(open);
  const popupId = useId();
  const [groupId, setGroupId] = useState<string | null>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const groupTriggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const groups = TIMER_333_TRAINING_GROUPS.map(group => ({
    ...group,
    items: trainingItems.filter(item => (group.events as readonly string[]).includes(item.value)),
  })).filter(group => group.items.length > 0);
  const activeGroup = groups.find(group => group.id === groupId);
  const realMenuOpen = groupId === 'real' && realMenuContent != null;
  const submenuOpen = Boolean(activeGroup) || realMenuOpen;
  const ungroupedItems = trainingItems.filter(item => !groups.some(group => group.items.includes(item)));
  const canonicalValue: CanonicalSource = value === 'real' || value === 'wca'
    ? 'real'
    : value;
  const close = useCallback((reason: TimerOverlayOpenReason, restoreFocus = false) => {
    setGroupId(null);
    changeOpen(false, reason);
    if (restoreFocus) requestAnimationFrame(() => {
      if (reason === 'select' && document.activeElement?.hasAttribute('data-manual-scramble-editor')) return;
      triggerRef.current?.focus();
    });
  }, [changeOpen]);

  const returnToGroups = useCallback(() => {
    const previousGroup = groupId;
    setGroupId(null);
    requestAnimationFrame(() => {
      if (previousGroup) groupTriggerRefs.current.get(previousGroup)?.focus();
    });
  }, [groupId]);

  useEffect(() => {
    if (!open) setGroupId(null);
  }, [open]);

  useLayoutEffect(() => {
    if (submenuOpen) {
      const firstOption = submenuRef.current?.querySelector<HTMLButtonElement>('[role="option"]');
      (firstOption ?? submenuRef.current)?.focus();
    }
  }, [groupId, submenuOpen]);

  const items: ReadonlyArray<{ value: CanonicalSource; label: ReactNode }> = [
    ...(realAvailable ? [{ value: 'real' as const, label: labels.realOption }] : []),
    { value: 'random', label: labels.randomOption },
    { value: 'manual', label: labels.manualOption },
  ];
  const menuItems: { value: string; label: ReactNode; active: boolean; details?: boolean;
    children?: readonly { value: string; label: ReactNode }[] }[] = [
    ...items.map(item => ({ ...item, active: !trainingValue && item.value === canonicalValue,
      details: item.value === 'real' && realMenuContent != null })),
    ...groups.map(group => ({ value: group.id, label: group.label[language], children: group.items,
      active: group.items.some(item => item.value === trainingValue) })),
    ...ungroupedItems.map(item => ({ ...item, active: item.value === trainingValue })),
  ];
  const currentLabel = trainingItems.find((item) => item.value === trainingValue)?.label ?? {
    real: labels.real,
    random: labels.random,
    manual: labels.manual,
  }[canonicalValue];

  useEffect(() => {
    if (disabled && open) close('disabled');
  }, [close, disabled, open]);

  useEffect(() => {
    if (!open || disabled) return;
    // Contain even a short menu: an unscrollable popup cannot consume touch
    // overscroll itself, so lock the document for the popup's lifetime.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [disabled, open]);

  useEffect(() => {
    const wasOpen = previousOpenRef.current;
    previousOpenRef.current = open;
    if (controlledOpen !== undefined && wasOpen && !open) {
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (!active || active === document.body || panelRef.current?.contains(active)) {
          triggerRef.current?.focus();
        }
      });
    }
  }, [controlledOpen, open]);

  useEffect(() => {
    if (!open || disabled) return;
    const inside = (target: Node | null): boolean => (
      !!target
      && (!!panelRef.current?.contains(target) || !!triggerRef.current?.contains(target))
    );
    const onPointerDown = (event: PointerEvent) => {
      if (!inside(event.target as Node)) close('outside');
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {
        if (submenuOpen && !nativeMenu) returnToGroups();
        else close('escape', true);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [submenuOpen, close, disabled, open, returnToGroups, nativeMenu]);

  useLayoutEffect(() => {
    if (!open || disabled) return;
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;

    const positionPanel = () => {
      const anchor = trigger.getBoundingClientRect();
      const viewport = getUsableViewport(anchor);
      panel.style.maxWidth = `${Math.max(0, viewport.width - 16)}px`;
      panel.style.maxHeight = `${Math.max(0, viewport.height - 16)}px`;
      const maxLeft = Math.max(
        viewport.offsetLeft + VIEWPORT_MARGIN_PX,
        viewport.offsetLeft + viewport.width - panel.offsetWidth - VIEWPORT_MARGIN_PX,
      );
      const left = Math.min(Math.max(viewport.offsetLeft + VIEWPORT_MARGIN_PX, anchor.left + (anchor.width - panel.offsetWidth) / 2), maxLeft);
      const below = anchor.bottom + POPUP_GAP_PX;
      const top = below + panel.offsetHeight <= viewport.offsetTop + viewport.height - VIEWPORT_MARGIN_PX
        ? below
        : Math.max(
            viewport.offsetTop + VIEWPORT_MARGIN_PX,
            anchor.top - POPUP_GAP_PX - panel.offsetHeight,
          );
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
      panel.style.visibility = 'visible';
    };

    positionPanel();
    const observer = new ResizeObserver(positionPanel);
    observer.observe(panel);
    window.addEventListener('resize', positionPanel);
    window.addEventListener('scroll', positionPanel, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', positionPanel);
      window.removeEventListener('scroll', positionPanel, true);
    };
  }, [disabled, open, groupId]);

  const select = (id: string) => {
    if (disabled) return;
    const source = items.find(item => item.value === id)?.value;
    if (source === 'real' && realMenuContent != null) {
      if (canonicalValue !== 'real' || trainingValue) onChange(realValue);
      setGroupId('real');
      if (!open) changeOpen(true, 'trigger');
      return;
    }
    if (source) onChange(source === 'real' ? realValue : source);
    else onTrainingChange?.(id);
    if (open) close('select', true);
  };

  if (readOnly) return <span className={['timer-scramble-source-select', className].filter(Boolean).join(' ')} data-no-timer>
    <span className={['timer-scramble-source-trigger', triggerClassName].filter(Boolean).join(' ')}
      style={{ cursor: 'default' }} aria-label={labels.ariaLabel}><span className="timer-scramble-source-current">{currentLabel}</span></span>
  </span>;
  return (
    <div
      className={['timer-scramble-source-select', className].filter(Boolean).join(' ')}
      data-no-timer
    >
      <button
        aria-controls={open ? popupId : undefined}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={labels.ariaLabel}
        className={['timer-scramble-source-trigger', triggerClassName, nativeMenu && !open && 'timer-native-menu-trigger'].filter(Boolean).join(' ')}
        disabled={disabled}
        onClick={async event => {
          if (disabled) return;
          if (!nativeMenu || open) { changeOpen(!open, 'trigger'); return; }
          const id = await nativeMenu(event.currentTarget, { selected: trainingValue ?? canonicalValue,
            groups: [{ label: '', items: menuItems.map(item => ({
              id: item.value, label: String(item.label),
              children: item.children?.map(child => ({ id: child.value, label: String(child.label) })),
            })) }] });
          if (id !== undefined) select(id);
        }}
        ref={triggerRef}
        type="button"
      >
        <span className="timer-scramble-source-current">{currentLabel}</span>
        {showArrow && <ChevronDown
          aria-hidden="true"
          className={`timer-scramble-source-arrow${open ? ' open' : ''}`}
          size={14}
          strokeWidth={2}
        />}
      </button>

      {nativeDetails && open && realMenuOpen && !disabled && realMenuContent}
      <TimerMenuPresence>{open && !disabled && !(nativeDetails && realMenuOpen) && createPortal(
        <TimerMenuSurface anchorRef={triggerRef}
          aria-label={labels.ariaLabel}
          className={['timer-scramble-source-popup', popupClassName].filter(Boolean).join(' ')}
          data-site-surface="popover"
          data-native-details={nativeMenu && realMenuOpen ? true : undefined}
          data-real-menu={realMenuOpen || undefined}
          data-submenu={submenuOpen || undefined}
          data-no-timer
          id={popupId}
          ref={panelRef}
          role="dialog"
          onTouchMove={(event) => event.stopPropagation()}
          onWheel={(event) => event.stopPropagation()}
        >
          <div className="timer-scramble-source-options" role="listbox" aria-label={labels.ariaLabel}>
            {menuItems.map(item => {
              const hasSubmenu = !!item.children || item.details;
              const activate = () => item.children ? setGroupId(item.value) : select(item.value);
              return <button key={item.value} type="button" role="option"
                aria-selected={item.active}
                aria-haspopup={item.children ? 'listbox' : undefined}
                aria-expanded={hasSubmenu ? groupId === item.value : undefined}
                className={['timer-scramble-source-option', hasSubmenu && 'timer-scramble-source-group',
                  (submenuOpen ? groupId === item.value : item.active) && 'active'].filter(Boolean).join(' ')}
                ref={element => {
                  if (!hasSubmenu) return;
                  if (element) groupTriggerRefs.current.set(item.value, element);
                  else groupTriggerRefs.current.delete(item.value);
                }}
                onClick={activate}
                onKeyDown={event => {
                  if (event.key === 'ArrowRight' && hasSubmenu) { event.preventDefault(); activate(); }
                }}
              >{item.label}{hasSubmenu && <ChevronRight size={14} aria-hidden="true" />}</button>;
            })}
          </div>
          {submenuOpen && <div
            className="timer-scramble-source-secondary"
            ref={submenuRef}
            tabIndex={-1}
            role={realMenuOpen ? 'group' : 'listbox'}
            aria-label={realMenuOpen ? labels.ariaLabel : activeGroup?.label[language]}
            onKeyDown={event => {
              if (!nativeMenu && event.key === 'ArrowLeft' && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLSelectElement)) {
                event.preventDefault(); returnToGroups();
              }
            }}
          >
            {realMenuOpen ? <div className="timer-scramble-source-details">{realMenuContent}</div> : activeGroup?.items.map(item => (
              <button
                aria-selected={item.value === trainingValue}
                className={`timer-scramble-source-option${item.value === trainingValue ? ' active' : ''}`}
                key={item.value}
                onClick={() => select(item.value)}
                role="option"
                type="button"
              >{item.label}</button>
            ))}
            {activeGroup && <div className="timer-menu-width" aria-hidden="true" inert>
              {groups.flatMap(group => group.items.map(item => (
                <span key={item.value} className="timer-scramble-source-width">{item.label}</span>
              )))}
            </div>}
          </div>}
        </TimerMenuSurface>,
        triggerRef.current?.closest('dialog, [role="dialog"]') ?? document.body,
      )}</TimerMenuPresence>
    </div>
  );
}
