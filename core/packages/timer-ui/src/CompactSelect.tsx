'use client';

import { TimerMenuPresence, TimerMenuSurface, useTimerMenuHighlights } from './TimerMenuSurface';
import { Check, ChevronDown } from 'lucide-react';
import { NativeTimerMenuContext, type TimerMenuChoice } from './native-timer-menu';
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

import { useBottomSheetDrag, useIsMobileSheet } from './useBottomSheetDrag';
import { useDialogMotion } from './useDialogMotion';
import { useModalBackdrop } from './useModalDismiss';
import { usePopoverDismiss } from './usePopoverDismiss';
import { POPOVER_GAP as PANEL_GAP, usePopoverPosition, type PopoverAvoid } from './usePopoverPosition';
import { useTimerHaptic } from './timer-haptics';
import { Tooltip } from './Tooltip';
import './timer-bottom-sheet.css';

export interface CompactSelectItem<T extends string | number> {
  value: T;
  label: ReactNode;
  nativeOption?: Pick<TimerMenuChoice, 'label' | 'colors'>;
  ariaLabel?: string;
  /** Hover/focus name for icon-only options. */
  tooltip?: string;
  /** Browser-native hover text for options. */
  title?: string;
  /** One-based cell coordinates for options in a grid popup. */
  gridPosition?: { row: number; column: number };
  disabled?: boolean;
}

export interface CompactSelectProps<T extends string | number> {
  id?: string;
  disabled?: boolean;
  label: ReactNode;
  items: readonly CompactSelectItem<T>[];
  value?: T;
  /** Multi-selection uses the same menu; onChange toggles the chosen value. */
  selectedValues?: readonly T[];
  onChange: (value: T) => void;
  /** Transient option preview; null restores the committed value. */
  onPreview?: (value: T | null) => void;
  ariaLabel: string;
  valueText?: string;
  /** Move focus into a single-column option list when opened from the keyboard. */
  keyboardListNavigation?: boolean;
  title?: string;
  className?: string;
  triggerClassName?: string;
  triggerData?: Record<`data-${string}`, string | undefined>;
  triggerTooltip?: string;
  /** Keep menu behavior while the host supplies the trigger's complete appearance. */
  unstyledTrigger?: boolean;
  /** Pointer activation keeps the current text editor focused (and its keyboard open). */
  preserveFocus?: boolean;
  popupClassName?: string;
  /** Align option content with an external row containing the trigger. */
  contentAnchorRef?: RefObject<HTMLElement | null>;
  align?: 'start' | 'center' | 'end';
  /** Prefer above for message actions, or right for sidebars; still clamp to the viewport. */
  side?: 'vertical' | 'right' | 'top';
  variant?: 'pill' | 'plain';
  /** Some icon-only triggers are self-explanatory and do not need a caret. */
  showArrow?: boolean;
  footer?: (close: () => void) => ReactNode;
  /** Replace options with an inline editor, preserving anchoring and dismissal. */
  panelContent?: ReactNode | ((close: () => void) => ReactNode);
  dataNoTimer?: boolean;
  /** Mouse hover opens the menu; touch and keyboard keep click activation. */
  openOnHover?: boolean;
  /** Close immediately outside the trigger/popup, retaining their small crossing gap. Defaults to openOnHover. */
  dismissOnMouseLeave?: boolean;
  /** Fixed content below the popup, such as Mobile's bottom navigation. */
  viewportBottomInset?: number;
  /** Keep nearby form controls visible while the menu is open. */
  avoid?: PopoverAvoid;
  /** Optional host control for modal/back-button coordination. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Host-owned persistent panel, instead of an anchored popup. */
  panelContainer?: HTMLElement | null;
  /** On narrow mobile viewports (<= 640px), open options in a swipe-to-dismiss bottom sheet. */
  mobileSheet?: boolean;
}

function CompactSelectSheet({
  ariaLabel,
  className,
  dataNoTimer,
  selectedValues,
  onClose,
  onEscapeClose,
  children,
}: {
  ariaLabel: string;
  className: string;
  dataNoTimer: boolean;
  selectedValues?: readonly unknown[];
  onClose: () => void;
  onEscapeClose?: () => void;
  children: ReactNode;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const { motionRef, close } = useDialogMotion(onClose, { sheet: true });
  const backdrop = useModalBackdrop(close);
  const sheetDrag = useBottomSheetDrag({ sheetRef, onClose: close });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
        onEscapeClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [close, onEscapeClose]);

  return (
    <div
      ref={motionRef}
      className="compact-select-sheet-overlay"
      data-no-timer={dataNoTimer ? '' : undefined}
      {...backdrop}
    >
      <div
        ref={sheetRef}
        className={className}
        data-site-surface="popover"
        data-af-glass-optics="frosted"
        role="listbox"
        aria-multiselectable={selectedValues ? true : undefined}
        aria-label={ariaLabel}
        data-no-timer={dataNoTimer ? '' : undefined}
        onClick={event => event.stopPropagation()}
        {...sheetDrag}
      >
        <div className="timer-sheet-handle" data-sheet-handle aria-hidden="true" />
        <div className="compact-select-sheet-header">
          <h3 className="compact-select-sheet-title">{ariaLabel}</h3>
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * Runtime-agnostic compact single-choice menu. The Web compatibility export
 * and timer-ui consumers share this exact DOM, focus, dismiss, and visual
 * viewport clamping implementation.
 */
export function CompactSelect<T extends string | number>({
  id,
  disabled = false,
  label,
  items,
  value,
  selectedValues,
  onChange,
  onPreview,
  ariaLabel,
  valueText,
  keyboardListNavigation = false,
  title,
  className,
  triggerClassName,
  triggerData,
  triggerTooltip,
  unstyledTrigger = false,
  preserveFocus = false,
  popupClassName,
  contentAnchorRef,
  align = 'start',
  side = 'vertical',
  variant = 'pill',
  showArrow = false,
  footer,
  panelContent,
  dataNoTimer = false,
  openOnHover = false,
  dismissOnMouseLeave = openOnHover,
  viewportBottomInset = 0,
  avoid,
  open: controlledOpen,
  onOpenChange,
  panelContainer,
  mobileSheet = false,
}: CompactSelectProps<T>) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean | ((current: boolean) => boolean)) => {
    const value = typeof next === 'function' ? next(open) : next;
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(value);
  };
  const haptic = useTimerHaptic();
  const isMobileViewport = useIsMobileSheet();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusOptionOnOpen = useRef(false);
  const previousOpenRef = useRef(open);
  const close = () => setOpen(false);
  const hasPanelContent = panelContent != null;
  const nativeMenu = useContext(NativeTimerMenuContext);
  const nativePending = useRef(false);
  // UIKit scrolls long menus. Only use a custom panel for interactions it cannot represent.
  const presentMenu = nativeMenu && !selectedValues && !onPreview && !footer && !panelContainer
    && !hasPanelContent && !openOnHover
    && items.length > 0
    && items.every(item => !item.gridPosition && (item.nativeOption || typeof item.label === 'string' || typeof item.label === 'number'))
    ? nativeMenu : undefined;
  const useSheet = Boolean(mobileSheet && isMobileViewport && !panelContainer && !hasPanelContent);
  const keepEditorFocus = (event: { preventDefault: () => void }) => {
    const focused = document.activeElement;
    if (preserveFocus && (focused instanceof HTMLTextAreaElement
      || focused instanceof HTMLInputElement || (focused instanceof HTMLElement && focused.isContentEditable))) {
      event.preventDefault();
    }
  };
  usePopoverDismiss(open && !panelContainer && !useSheet, close, panelRef, triggerRef);

  useEffect(() => {
    if (!open || panelContainer || useSheet) return;
    // Capture Escape before any enclosing dialog (e.g. TimerSettingsPanel) so
    // the first Escape closes only the open menu and restores trigger focus.
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onEscape, true);
    return () => document.removeEventListener('keydown', onEscape, true);
  }, [open, panelContainer, useSheet]);

  useEffect(() => {
    const wasOpen = previousOpenRef.current;
    previousOpenRef.current = open;
    if (controlledOpen !== undefined && wasOpen && !open && !disabled && !panelContainer) triggerRef.current?.focus();
  }, [controlledOpen, disabled, open, panelContainer]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open || !dismissOnMouseLeave) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      const target = event.target as Node | null;
      if (target && (trigger?.contains(target) || panel?.contains(target))) return;
      if (trigger && panel) {
        const a = trigger.getBoundingClientRect();
        const b = panel.getBoundingClientRect();
        // The popup is a portal separated by PANEL_GAP. Keep only the narrow
        // vertical crossing corridor interactive, not the surrounding toolbar.
        const top = b.top >= a.bottom ? a.bottom : b.bottom;
        const bottom = b.top >= a.bottom ? b.top : a.top;
        if (event.clientX >= Math.max(a.left, b.left)
          && event.clientX <= Math.min(a.right, b.right)
          && event.clientY >= top && event.clientY <= bottom
          && bottom - top <= PANEL_GAP + 1) return;
        if (side === 'right' && event.clientX >= a.right && event.clientX <= b.left
          && event.clientY >= Math.max(a.top, b.top) && event.clientY <= Math.min(a.bottom, b.bottom)
          && b.left - a.right <= PANEL_GAP + 1) return;
      }
      setOpen(false);
    };
    const onWindowLeave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && !event.relatedTarget) setOpen(false);
    };
    const onBlur = () => setOpen(false);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerout', onWindowLeave);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onWindowLeave);
      window.removeEventListener('blur', onBlur);
    };
  }, [open, dismissOnMouseLeave, side]);

  const panelStyle = usePopoverPosition({
    open: open && !panelContainer && !useSheet, triggerRef, panelRef, contentAnchorRef, align, side, viewportBottomInset, avoid,
    contentKey: String(items.length) + ':' + hasPanelContent,
  });

  const panelVisible = panelStyle?.visibility === 'visible';
  useEffect(() => {
    if (!open || !panelVisible || !focusOptionOnOpen.current) return;
    focusOptionOnOpen.current = false;
    const panel = panelRef.current;
    const option = panel?.querySelector<HTMLButtonElement>('button[role="option"][aria-selected="true"]:enabled, button[role="radio"][aria-checked="true"]:enabled')
      ?? panel?.querySelector<HTMLButtonElement>('button[role="option"]:enabled, button[role="radio"]:enabled');
    option?.focus();
  }, [open, panelVisible]);

  const trigger = (tip: HTMLAttributes<HTMLElement> = {}) => (
    <button
      {...tip}
      {...triggerData}
      ref={triggerRef}
      id={id}
      disabled={disabled}
      type="button"
      className={['compact-select-trigger', presentMenu && !open && 'timer-native-menu-trigger', unstyledTrigger && 'compact-select-trigger--unstyled', triggerClassName].filter(Boolean).join(' ')}
      onClick={async event => {
        if (disabled) return;
        if (presentMenu && !open) {
          if (nativePending.current) return;
          const anchor = event.currentTarget;
          nativePending.current = true;
          let id: string | undefined;
          try {
            id = await presentMenu(anchor, {
              groups: [{ label: '', items: items.map((item, index) => ({
                id: String(index), label: item.nativeOption?.label ?? String(item.label),
                colors: item.nativeOption?.colors, disabled: item.disabled,
                accessibilityLabel: item.ariaLabel ?? item.tooltip ?? item.title,
              })) }],
              selected: String(items.findIndex(item => item.value === value)),
            });
          } catch {
            if (anchor.isConnected && !anchor.disabled) setOpen(true);
            return;
          } finally {
            nativePending.current = false;
          }
          const item = id === undefined ? undefined : items[Number(id)];
          if (item && !item.disabled && anchor.isConnected && !anchor.disabled) onChange(item.value);
          return;
        }
        focusOptionOnOpen.current = keyboardListNavigation && !open && event.detail === 0;
        setOpen(current => !current);
      }}
      onPointerDown={keepEditorFocus}
      onMouseDown={keepEditorFocus}
      onPointerEnter={event => {
        tip.onPointerEnter?.(event);
        if (!disabled && openOnHover && event.pointerType === 'mouse') setOpen(true);
      }}
      aria-label={ariaLabel}
      aria-description={valueText}
      aria-expanded={open && !disabled}
      aria-haspopup={hasPanelContent ? 'dialog' : presentMenu && !open ? 'menu' : 'listbox'}
      title={title}
    >
      <span className="compact-select-current">{label}</span>
      {showArrow && (
        <ChevronDown
          size={14}
          strokeWidth={2}
          className={`compact-select-arrow${open ? ' open' : ''}`}
          aria-hidden="true"
        />
      )}
    </button>
  );

  const highlight = useTimerMenuHighlights();
  const toolbar = !panelContainer && triggerRef.current?.closest('.shell-topbar, .timer-training-workspace__toolbar, .solver-toolbar-start');
  const toolbarMenu = Boolean(toolbar);
  const Panel = toolbarMenu ? TimerMenuSurface : 'div';
  return (
    <div
      className={[
        'compact-select',
        `compact-select--${variant}`,
        className,
      ].filter(Boolean).join(' ')}
      data-no-timer={dataNoTimer ? '' : undefined}
      onKeyDown={event => {
        if (open && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close();
          triggerRef.current?.focus();
          return;
        }
        if (!keyboardListNavigation || event.defaultPrevented) return;
        if (open && event.key === 'Tab') {
          triggerRef.current?.focus();
          close();
          return;
        }
        const horizontal = hasPanelContent && (event.key === 'ArrowLeft' || event.key === 'ArrowRight');
        if (!horizontal && !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        if (!open) {
          if (presentMenu) { triggerRef.current?.click(); return; }
          focusOptionOnOpen.current = true;
          setOpen(true);
          return;
        }
        const group = horizontal ? document.activeElement?.closest('[role="listbox"]') : null;
        const options = Array.from((group ?? panelRef.current)?.querySelectorAll<HTMLButtonElement>('button[role="option"]:enabled, button[role="radio"]:enabled') ?? []);
        const current = options.indexOf(document.activeElement as HTMLButtonElement);
        let next = current + (event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1);
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = options.length - 1;
        options[Math.max(0, Math.min(options.length - 1, next))]?.focus();
      }}
    >
      {triggerTooltip
        ? <Tooltip content={triggerTooltip} disabled={disabled || open}>{trigger}</Tooltip>
        : trigger()}

      {useSheet ? (
        open && !disabled && typeof document !== 'undefined' && createPortal(
          <CompactSelectSheet
            ariaLabel={ariaLabel}
            className={['compact-select-popup', 'compact-select-sheet', highlight && 'timer-menu-selection', popupClassName].filter(Boolean).join(' ')}
            dataNoTimer={dataNoTimer}
            selectedValues={selectedValues}
            onClose={close}
            onEscapeClose={() => triggerRef.current?.focus({ preventScroll: true })}
          >
            <div className="compact-select-options">
              {items.map(item => {
                const active = selectedValues ? selectedValues.includes(item.value) : item.value === value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="option"
                    aria-label={item.ariaLabel ?? item.tooltip ?? item.title}
                    aria-selected={active}
                    title={item.title}
                    className={`compact-select-option${active ? ' active' : ''}`}
                    disabled={item.disabled}
                    onClick={() => {
                      if (item.disabled) return;
                      haptic?.('selection');
                      onChange(item.value);
                      close();
                    }}
                  >
                    <span className="compact-select-option-label">{item.label}</span>
                    {active && !highlight && (
                      <Check size={18} className="compact-select-option-check" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
            {footer?.(close)}
          </CompactSelectSheet>,
          triggerRef.current?.closest('dialog') ?? document.body,
        )
      ) : (
      <TimerMenuPresence animate={toolbarMenu}>{open && !disabled && typeof document !== 'undefined' && createPortal(
        <Panel {...(toolbarMenu ? { anchorRef: triggerRef } : {})}
          ref={panelRef}
          className={['compact-select-popup', toolbarMenu && 'timer-toolbar-menu', !toolbarMenu && highlight && 'timer-menu-selection', !hasPanelContent && 'compact-select-popup--options', popupClassName].filter(Boolean).join(' ')}
          popover={triggerRef.current?.closest('dialog, [role="dialog"]') ? 'manual' : undefined}
          data-site-surface="popover" data-af-glass-optics="frosted"
          data-popover-placed={panelStyle ? '' : undefined}
          role={hasPanelContent ? 'dialog' : 'listbox'}
          aria-multiselectable={!hasPanelContent && selectedValues ? true : undefined}
          aria-label={ariaLabel}
          data-no-timer={dataNoTimer ? '' : undefined}
          onMouseDown={hasPanelContent && keyboardListNavigation && preserveFocus ? keepEditorFocus : undefined}
          style={panelStyle}
        >
          {typeof panelContent === 'function' ? panelContent(() => {
            if (panelRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
            close();
          }) : panelContent ?? <div className="compact-select-options">
            {items.map(item => {
              const active = selectedValues ? selectedValues.includes(item.value) : item.value === value;
              const option = (tip: HTMLAttributes<HTMLElement> = {}) => (
                <button
                  {...tip}
                  type="button"
                  role="option"
                  aria-label={item.ariaLabel ?? item.tooltip ?? item.title}
                  aria-selected={active}
                  title={item.title}
                  key={item.value}
                  className={`compact-select-option${active ? ' active' : ''}`}
                  style={item.gridPosition ? { gridArea: `${item.gridPosition.row} / ${item.gridPosition.column}` } : undefined}
                  disabled={item.disabled}
                  onPointerDown={keepEditorFocus}
                  onMouseDown={keepEditorFocus}
                  onPointerEnter={event => {
                    tip.onPointerEnter?.(event);
                    if (!item.disabled && event.pointerType === 'mouse') onPreview?.(item.value);
                  }}
                  onPointerLeave={event => { tip.onPointerLeave?.(event); onPreview?.(null); }}
                  onFocus={event => { tip.onFocus?.(event); if (!item.disabled) onPreview?.(item.value); }}
                  onBlur={event => { tip.onBlur?.(event); onPreview?.(null); }}
                  onClick={event => {
                    if (item.disabled) return;
                    if (keyboardListNavigation && event.detail === 0) triggerRef.current?.focus();
                    haptic?.('selection');
                    onChange(item.value);
                    if (!panelContainer) close();
                  }}
                >
                  {item.label}
                </button>
              );
              return item.tooltip
                ? <Tooltip key={item.value} content={item.tooltip} disabled={item.disabled}>{option}</Tooltip>
                : option();
            })}
          </div>}
          {footer?.(close)}
        </Panel>,
        // Native modal dialogs make the rest of the document inert. Keep the
        // shared, viewport-clamped popup in its trigger's top-layer surface.
        panelContainer ?? triggerRef.current?.closest('dialog, [role="dialog"]') ?? document.body,
      )}</TimerMenuPresence>
      )}
    </div>
  );
}
