import { insideFlyoutTriangle, MENU_AIM_DELAY, type HoverPoint } from './menu-aim';
import { TimerMenuPresence, TimerMenuSurface, useTimerMenuHighlights } from './TimerMenuSurface';
import { methodStageLabel, variantLabel, stageMenuLabel } from '@cuberoot/shared/timer/scramble-variants';
import type { CubingIconProps } from '@cuberoot/event-icon';
import { EventIcon } from '@cuberoot/event-icon/event';
import { NxNOrderInputRow } from './NxNOrderInput';
import { TIMER_ORDER_MIN, TIMER_ORDER_MAX, isTimerCustomCube, eventInfo } from '@cuberoot/shared/timer/types';
import { TIMER_333_SCRAMBLE_TYPES, timerEventIdFromSelector, timerPuzzleSelection } from '@cuberoot/shared/timer';
import { Boxes, Check, ChevronDown, ChevronRight, Star } from 'lucide-react';
import { NativeTimerMenuContext, type NativeTimerMenu } from './native-timer-menu';
import { lazy, memo, Suspense, useContext, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

import {
  TIMER_OVERLAY_IDS,
  type TimerOverlayControlProps,
  type TimerOverlayOpenReason,
  useTimerOverlayControl,
} from './timer-overlay-control';
import { CompactSelect } from './CompactSelect';
import './touch-target.css';
import { SearchInput } from './SearchInput';
import { usePopoverDismiss } from './usePopoverDismiss';
import { usePopoverPosition } from './usePopoverPosition';

// The default trigger only needs the small WCA set. Load structural puzzle
// artwork when a non-WCA trigger or menu item is actually displayed.
const PuzzleIcon = lazy(() => import('@cuberoot/event-icon').then(m => ({ default: m.CubingIcon })));
// Closing a sibling menu on pointerdown must not replace the pressed SVG before click.
export const PickerIcon = memo(function PickerIcon({ icon, className = '' }: Pick<CubingIconProps, 'icon' | 'className'>) {
  if (icon.startsWith('event-')) return <EventIcon event={icon} ariaLabel={icon} className={className} />;
  return <Suspense fallback={<span className={`cubing-icon ${icon} ${className}`} aria-label={icon} />}>
    <PuzzleIcon icon={icon} className={className} />
  </Suspense>;
});

export interface TimerPuzzlePickerItem {
  id: string;
  label: string;
  iconClass?: string;
  textLabel?: string;
  searchText?: string;
  detail?: string;
  disabled?: boolean;
  /** Optional second level, such as formula sets belonging to this puzzle. */
  children?: readonly Pick<TimerPuzzlePickerItem, 'id' | 'label' | 'iconClass' | 'textLabel' | 'searchText' | 'detail' | 'disabled'>[];
}

export interface TimerPuzzlePickerGroup {
  id: string;
  label: string;
  items: readonly TimerPuzzlePickerItem[];
}

export interface TimerPuzzlePickerProps extends TimerOverlayControlProps {
  readOnly?: boolean;
  /** Solo timer supports orders beyond the fixed WCA shortcuts. */
  customOrderLanguage?: 'zh' | 'en';
  /** Present flat event catalogs in the host system picker. */
  nativeEventMenu?: import('./native-timer-menu').NativeTimerMenu;
  /** Optional catalog discovery; shared behavior, labels and storage scope supplied by host. */
  discovery?: {
    searchLabel: string;
    clearLabel: string;
    emptyLabel: string;
    resultsLabel: string;
    /** Resolve exact searches and saved IDs outside the visible presets. */
    resolveItem?: (id: string) => (TimerPuzzlePickerItem & { parentId: string }) | undefined;
  } & ({
    storageKey: string;
    recentLabel: string;
    favoritesLabel: string;
    favoriteLabel: string;
    unfavoriteLabel: string;
  } | { storageKey?: never });
  disabled?: boolean;
  groups: readonly TimerPuzzlePickerGroup[];
  onSelect: (id: string) => void;
  puzzleLabel: string;
  selectedEvent: string;
  dataNoTimer?: boolean;
  /** Enable the puzzle/type split on timer controls; data import may keep raw modes. */
  scrambleTypeLabel?: string;
  /** The host renders training choices in its combined source menu. */
  combineScrambleTypes?: boolean;
  /** Text-only trigger for directories such as training. */
  triggerLabel?: string;
  triggerAriaLabel?: string;
  triggerVariant?: 'icon' | 'pill';
  /** Include the selected puzzle icon beside the text in a pill trigger. */
  showTriggerIcon?: boolean;
  showArrow?: boolean;
  showItemIcons?: boolean;
  showMenuHeadings?: boolean;
  showSubmenuHeading?: boolean;
  submenuFooter?: (parentId: string, choose: (id: string) => void) => ReactNode;
  submenuLabel?: string;
  /** Mouse hover opens both levels at the current selection. Touch remains click-driven. */
  openOnHover?: boolean;
  /** Open a submenu on mouse hover after the main menu has opened. */
  openSubmenuOnHover?: boolean;
  /** Show the selected item's submenu when the trigger is clicked. */
  openSelectedSubmenu?: boolean;
}

/**
 * The timer puzzle control shared verbatim by Web, Android, and iOS.
 * Event catalogs and scramble semantics remain the caller's domain; this
 * component owns the identical trigger, menu, focus, and viewport behavior.
 */
export function TimerPuzzlePicker({
  readOnly = false,
  customOrderLanguage,
  nativeEventMenu,
  dataNoTimer,
  discovery,
  disabled = false,
  groups: suppliedGroups,
  onSelect,
  onOpenChange,
  open: controlledOpen,
  puzzleLabel,
  selectedEvent,
  scrambleTypeLabel,
  combineScrambleTypes = false,
  triggerLabel, triggerAriaLabel,
  triggerVariant = 'icon',
  showTriggerIcon = false,
  showArrow = false,
  showItemIcons = true,
  showMenuHeadings = true,
  showSubmenuHeading = showMenuHeadings,
  submenuFooter,
  submenuLabel,
  openOnHover = false,
  openSubmenuOnHover = openOnHover,
  openSelectedSubmenu = openOnHover,
}: TimerPuzzlePickerProps) {
  const [query, setQuery] = useState('');
  const shortcutsConfig = discovery?.storageKey ? discovery : undefined;
  const searchOnly = Boolean(discovery && !shortcutsConfig);
  const pill = triggerVariant === 'pill';
  const [preferences, setPreferences] = useState<{ recent: string[]; favorites: string[] }>({ recent: [], favorites: [] });
  useEffect(() => {
    if (!shortcutsConfig) return;
    try {
      const saved = JSON.parse(localStorage.getItem(shortcutsConfig.storageKey) ?? '{}');
      const ids = (value: unknown): string[] => Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))].slice(0, 100) : [];
      setPreferences({ recent: ids(saved.recent).slice(0, 8), favorites: ids(saved.favorites) });
    } catch { setPreferences({ recent: [], favorites: [] }); }
  }, [shortcutsConfig?.storageKey]);
  const savePreferences = (next: typeof preferences) => {
    setPreferences(next);
    if (shortcutsConfig) {
      try { localStorage.setItem(shortcutsConfig.storageKey, JSON.stringify(next)); } catch { /* Session preferences still work. */ }
    }
  };
  const select = (id: string) => {
    if (shortcutsConfig) savePreferences({ ...preferences, recent: [id, ...preferences.recent.filter(value => value !== id)].slice(0, 8) });
    onSelect(id);
  };
  const availableItems = suppliedGroups.flatMap((group) => group.items);
  const separateTypes = Boolean(scrambleTypeLabel && availableItems.some((item) => item.id === '333'));
  const storedEvent = timerEventIdFromSelector(selectedEvent);
  const selection = storedEvent ? timerPuzzleSelection(storedEvent) : null;
  // Non-training selectors may use WCA spellings such as 333bf; keep their UI identity.
  const selectedPuzzle = combineScrambleTypes && (selectedEvent === 'eg1' || selectedEvent === 'eg2')
    ? '222' : separateTypes && selection?.puzzle === '333' ? '333' : selectedEvent;
  const groups = suppliedGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => !(combineScrambleTypes && (item.id === 'eg1' || item.id === 'eg2')) && (!separateTypes || !TIMER_333_SCRAMBLE_TYPES.some(
      (type) => type.event !== '333' && type.event === item.id,
    ))),
  })).filter((group) => group.items.length > 0);
  const scrambleTypes = TIMER_333_SCRAMBLE_TYPES.filter((type) => availableItems.some((item) => item.id === type.event));
  const [activeMenu, setActiveMenu] = useState<'puzzle' | 'type'>('puzzle');
  const [expanded, changeOpen] = useTimerOverlayControl({
    id: TIMER_OVERLAY_IDS.puzzlePicker,
    onOpenChange,
    open: controlledOpen,
  });
  const open = expanded && activeMenu === 'puzzle';
  const [compact, setCompact] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchResultsRef = useRef<HTMLDivElement>(null);
  const wrapResults = (children: ReactNode) => searchOnly
    ? <div ref={searchResultsRef} className="pp-search-results">{children}</div>
    : children;
  const previousOpenRef = useRef(open);
  const popupId = useId();
  const [submenuId, setSubmenuId] = useState<string | null>(null);
  const focusSubmenu = useRef(true);
  const hoverCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelHoverClose = () => {
    if (hoverCloseTimer.current !== null) clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = null;
  };
  useEffect(() => cancelHoverClose, []);
  const submenuRef = useRef<HTMLDivElement>(null);
  const parentRefs = useRef(new Map<string, HTMLButtonElement>());
  const hoverOrigin = useRef<HoverPoint | null>(null);
  const pendingSwitch = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelSwitch = useCallback(() => {
    if (pendingSwitch.current !== null) clearTimeout(pendingSwitch.current);
    pendingSwitch.current = null;
  }, []);
  const resetAim = useCallback(() => {
    cancelSwitch();
    hoverOrigin.current = null;
  }, [cancelSwitch]);
  useLayoutEffect(() => resetAim, [open, query, openSubmenuOnHover, resetAim]);

  const preview = (id: string | null, event: PointerEvent<HTMLButtonElement>) => {
    if (!openSubmenuOnHover || event.pointerType !== 'mouse' || event.currentTarget.disabled) return;
    // Scaling the popup under a stationary cursor also fires pointerenter.
    // Real pointer movement still previews rows during the opening animation.
    if (event.type === 'pointerenter' && (panelRef.current?.hasAttribute('data-morphing') || panelRef.current?.style.scale)) return;
    cancelSwitch();
    const point = { x: event.clientX, y: event.clientY };
    if (id === submenuId) {
      hoverOrigin.current = point;
      return;
    }
    const activate = () => {
      pendingSwitch.current = null;
      hoverOrigin.current = point;
      focusSubmenu.current = false;
      setSubmenuId(id);
    };
    const column = submenuRef.current;
    if (column && hoverOrigin.current && insideFlyoutTriangle(hoverOrigin.current, point, column.getBoundingClientRect(), 'right')) {
      pendingSwitch.current = setTimeout(activate, MENU_AIM_DELAY);
    } else activate();
  };

  const hasSubmenus = !query.trim() && availableItems.some(item => item.children?.length);
  const leaves = groups.flatMap(group => group.items.flatMap<TimerPuzzlePickerItem>(item => item.children?.length
    ? item.children.map(child => ({ ...child, disabled: item.disabled || child.disabled, detail: `${group.label} / ${item.label}` }))
    : [{ ...item, detail: group.label }]));
  const uniqueLeaves = [...new Map(leaves.map(item => [item.id, item])).values()];
  const resolveChoice = (id: string) => {
    const resolved = discovery?.resolveItem?.(id);
    if (!resolved) return;
    const parent = availableItems.find(item => item.id === resolved.parentId);
    return parent?.disabled || uniqueLeaves.find(item => item.id === resolved.id)?.disabled
      ? { ...resolved, disabled: true } : resolved;
  };
  const shortcutItems = (ids: string[]) => ids.flatMap(id => {
    const item = uniqueLeaves.find(item => item.id === id) ?? resolveChoice(id);
    return item ? [item] : [];
  });
  const shortcuts: TimerPuzzlePickerGroup[] = shortcutsConfig ? [
    { id: 'picker-favorites', label: shortcutsConfig.favoritesLabel, items: shortcutItems(preferences.favorites) },
    { id: 'picker-recent', label: shortcutsConfig.recentLabel, items: shortcutItems(preferences.recent) },
  ].filter(group => group.items.length) : [];
  const normalizeSearch = (value: string) => value.normalize('NFKC').toLocaleLowerCase().replace(/[\s×_-]+/g, '');
  const needle = normalizeSearch(query);
  const exact = needle && resolveChoice(query.normalize('NFKC').trim());
  const menuGroups: TimerPuzzlePickerGroup[] = needle && discovery
    ? [{ id: 'picker-search', label: discovery.resultsLabel, items: exact ? [exact] : uniqueLeaves.filter(item => normalizeSearch(`${item.id} ${item.label} ${item.searchText ?? ''} ${item.detail}`).includes(needle)) }]
    : [...groups.slice(0, groups[0]?.id === 'wca' ? 1 : 0), ...shortcuts, ...groups.slice(groups[0]?.id === 'wca' ? 1 : 0)];
  const submenu = availableItems.find(item => item.id === submenuId && !item.disabled && item.children?.length);
  const resolved = discovery?.resolveItem?.(selectedPuzzle);
  const selectedItem = groups
    .flatMap((group) => group.items)
    .find((item) => item.id === resolved?.parentId || item.id === selectedPuzzle || item.children?.some(child => child.id === selectedPuzzle));
  const highlight = useTimerMenuHighlights();
  const hostMenu = useContext(NativeTimerMenuContext);
  const systemPicker = !discovery && !submenuFooter && (nativeEventMenu ?? hostMenu);
  const selectedChild = selectedItem?.children?.find(item => item.id === selectedPuzzle);
  const custom = customOrderLanguage && isTimerCustomCube(selectedPuzzle) ? eventInfo(selectedPuzzle) : null;
  const order = custom ? Number(custom.id.slice(3)) : TIMER_ORDER_MIN;
  const selectedChoice = custom
    ? { id: custom.id, label: customOrderLanguage === 'zh' ? custom.nameZh : custom.nameEn, textLabel: String(order) }
    : selectedChild ?? resolved ?? selectedItem;
  const triggerText = triggerLabel ?? (selectedChild && !selectedChild.iconClass && !selectedChild.textLabel
    ? selectedChild.label : undefined);

  const close = useCallback((reason: TimerOverlayOpenReason, restoreFocus = false) => {
    setSubmenuId(null);
    setQuery('');
    changeOpen(false, reason);
    if (restoreFocus) requestAnimationFrame(() => {
      if (reason === 'select' && document.activeElement?.hasAttribute('data-manual-scramble-editor')) return;
      triggerRef.current?.focus();
    });
  }, [changeOpen]);

  const choose = (id: string) => {
    select(id);
    close('select', true);
  };

  const closeSubmenu = useCallback(() => {
    const parent = submenuId;
    if (parent) parentRefs.current.get(parent)?.focus();
    setSubmenuId(null);
  }, [submenuId]);

  useLayoutEffect(() => {
    if (open && submenuId && focusSubmenu.current) submenuRef.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus();
  }, [open, submenuId]);

  const openSubmenuWithFocus = (id: string) => {
    focusSubmenu.current = true;
    if (id === submenuId) submenuRef.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus();
    else setSubmenuId(id);
  };

  useEffect(() => {
    if (disabled) close('disabled');
  }, [close, disabled]);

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

  usePopoverDismiss(open, reason => {
    if (reason === 'escape' && submenuId) closeSubmenu();
    else close(reason, reason === 'escape');
  }, rootRef);

  // Vite's modern CSS transform can emit Media Queries level-4 range syntax,
  // which older Android System WebViews ignore. Keep the shared picker responsive
  // from the actual layout viewport as well, without lowering the repo browser target.
  useLayoutEffect(() => {
    const updateCompact = () => setCompact(document.documentElement.clientWidth <= 480);
    updateCompact();
    window.addEventListener('resize', updateCompact);
    return () => window.removeEventListener('resize', updateCompact);
  }, []);

  const panelStyle = usePopoverPosition({
    // Keep the solo toolbar reachable above the long event list and order editor.
    open, triggerRef, panelRef, allowAnchorOverlap: !customOrderLanguage,
    contentKey: JSON.stringify([submenuId, query, compact, menuGroups.map(group => group.items.length)]),
    scrollColumnSelector: searchOnly ? undefined : '.pp-cascade-column',
  });

  // Keep short submenus near their parent without moving the main column.
  useLayoutEffect(() => {
    const column = submenuRef.current;
    const parent = submenuId && parentRefs.current.get(submenuId);
    const main = column?.previousElementSibling;
    const first = column?.firstElementChild as HTMLElement | null;
    // The trailing width probe is invisible. Include any custom footer in the alignment.
    const last = column?.querySelector<HTMLElement>(':scope > :nth-last-child(2)');
    const choice = column?.querySelector('button');
    if (!open || !openSubmenuOnHover || !parent || !main || !column || !first || !last || !choice) return;
    const align = () => {
      const bounds = column.getBoundingClientRect();
      if (!bounds.height) return;
      const scale = column.offsetHeight / bounds.height;
      const target = (parent.getBoundingClientRect().top - bounds.top) * scale - (choice.offsetTop - first.offsetTop);
      const space = column.clientHeight - (last.offsetTop - first.offsetTop + last.offsetHeight);
      first.style.marginTop = Math.max(0, Math.min(target, space)) + 'px';
    };
    align();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(align) : null;
    observer?.observe(column);
    main.addEventListener('scroll', align);
    return () => {
      observer?.disconnect();
      main.removeEventListener('scroll', align);
      first.style.marginTop = '';
    };
  }, [open, openSubmenuOnHover, submenuId, submenu?.children?.length, showSubmenuHeading]);

  if (groups.length === 0) return null;

  const renderIcon = (item: TimerPuzzlePickerItem, trigger = false) => {
    const className = trigger ? 'pp-trigger-icon' : 'pp-item-icon';
    if (item.iconClass) return <PickerIcon className={className} icon={item.iconClass} />;
    return <span className={`${className} pp-item-tag`}>{item.textLabel ?? item.id}</span>;
  };

  const triggerContent = pill ? <>
    {showTriggerIcon && selectedChoice && renderIcon(selectedChoice, true)}
    <span className="compact-select-current">{triggerText ?? selectedChoice?.label ?? puzzleLabel}</span>
  </>
    : triggerText ? <span className="pp-trigger-label">{triggerText}</span> : <>
    {selectedChoice ? renderIcon(selectedChoice, true) : <Boxes className="pp-trigger-icon" size={15} />}
    {!selectedChoice && <span className="pp-trigger-label">{puzzleLabel}</span>}
  </>;
  if (readOnly) return <span className="pp" data-no-timer>
    <span className={`pp-trigger${selectedItem ? ' pp-trigger--active' : ''}`} style={{ cursor: 'default' }}
      aria-label={triggerLabel ?? selectedChoice?.label ?? puzzleLabel}>{triggerContent}</span>
  </span>;

  return (
    <>
    <div className={`pp${compact ? ' pp--compact' : ''}${pill ? ' pp--pill' : ''}`} data-no-timer={dataNoTimer ? '' : undefined} ref={rootRef}
      onPointerDownCapture={resetAim}
      onKeyDownCapture={resetAim}
      onClickCapture={resetAim}
      onPointerEnter={cancelHoverClose}
      onPointerLeave={event => {
        if (!openOnHover || event.pointerType !== 'mouse') return;
        cancelHoverClose();
        hoverCloseTimer.current = setTimeout(() => close('outside'), 150);
      }}
      onKeyDown={event => {
        if (!open || event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        if (submenuId) closeSubmenu();
        else close('escape', true);
      }}>
      {systemPicker ? (
        <button type="button" ref={triggerRef} className={`${pill ? 'compact-select-trigger' : 'pp-trigger touch-target'} timer-native-menu-trigger`} aria-haspopup="menu"
          aria-label={pill ? triggerLabel ?? selectedChoice?.label ?? puzzleLabel : puzzleLabel} disabled={disabled} onClick={async event => {
            const id = await systemPicker(event.currentTarget, {
              groups,
              selected: selectedPuzzle,
              ...(customOrderLanguage && { orderInput: {
                label: customOrderLanguage === 'zh' ? '自定义阶数' : 'Custom order',
                cancel: customOrderLanguage === 'zh' ? '取消' : 'Cancel',
                apply: customOrderLanguage === 'zh' ? '应用' : 'Apply',
                min: TIMER_ORDER_MIN, max: TIMER_ORDER_MAX, value: order,
              } }),
            });
            if (id !== undefined) select(id);
          }}>{triggerContent}</button>
      ) : (
      <button
        aria-controls={open ? popupId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={triggerAriaLabel ?? triggerLabel ?? selectedChoice?.label ?? puzzleLabel}
        aria-description={triggerAriaLabel ? triggerLabel : undefined}
        className={pill ? 'compact-select-trigger' : `pp-trigger touch-target${selectedItem ? ' pp-trigger--active' : ''}`}
        disabled={disabled}
        onPointerEnter={event => {
          if (!openOnHover || disabled || event.pointerType !== 'mouse' || open) return;
          cancelHoverClose();
          focusSubmenu.current = false;
          setActiveMenu('puzzle');
          setSubmenuId(selectedItem?.children?.length && !selectedItem.disabled ? selectedItem.id : null);
          changeOpen(true, 'trigger');
        }}
        onKeyDown={event => {
          if (event.key !== 'ArrowDown') return;
          event.preventDefault(); setActiveMenu('puzzle'); changeOpen(true, 'trigger');
          requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>('input, [role="menuitem"]:enabled')?.focus());
        }}
        onClick={() => {
          cancelHoverClose();
          focusSubmenu.current = true;
          setActiveMenu('puzzle');
          setSubmenuId(!open && openSelectedSubmenu && selectedItem?.children?.length && !selectedItem.disabled ? selectedItem.id : null);
          if (open) close('trigger');
          else changeOpen(true, 'trigger');
        }}
        ref={triggerRef}
        type="button"
      >
        {triggerContent}
        {showArrow && <ChevronDown className={pill ? `compact-select-arrow${open ? ' open' : ''}` : 'pp-trigger-chevron'} size={14} aria-hidden="true" />}
      </button>
      )}
      <TimerMenuPresence>{open && !systemPicker && (
        <TimerMenuSurface anchorRef={triggerRef} className={`pp-popup${dataNoTimer ? ' pp-popup--timer' : ''}${customOrderLanguage ? ' pp-popup--orders' : ''}${hasSubmenus ? ' pp-popup--nested' : ''}${discovery ? ' pp-popup--discovery' : ''}${searchOnly ? ' pp-popup--search-only' : ''}`} id={popupId} ref={panelRef} role="menu"
          popover="manual" style={panelStyle} onScrollCapture={resetAim}
          data-site-surface={hasSubmenus || searchOnly ? 'popover' : undefined}
          onKeyDown={event => {
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
            if (event.target instanceof HTMLInputElement && (!discovery || event.key !== 'ArrowDown')) return;
            const menu = (event.target as Element).closest('[role="menu"]');
            const items = [...(menu?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])]
              .filter(item => !item.disabled && item.closest('[role="menu"]') === menu);
            if (!items.length) return;
            event.preventDefault();
            const current = items.indexOf(document.activeElement as HTMLButtonElement);
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
              : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
            items[next].focus();
          }}>

          <div className={searchOnly ? 'pp-search-column' : 'pp-cascade-column'}>
          {discovery && <div className="pp-discovery">
            <SearchInput value={query} onChange={value => {
              setQuery(value); setSubmenuId(null);
              if (searchResultsRef.current) searchResultsRef.current.scrollTop = 0;
            }}
              onKeyDown={event => {
                if (exact && !exact.disabled && event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  choose(exact.id);
                }
              }}
              placeholder={discovery.searchLabel} clearLabel={discovery.clearLabel} />
            {shortcutsConfig && selectedChoice && <button type="button" className="pp-favorite" aria-pressed={preferences.favorites.includes(selectedPuzzle)}
              aria-label={preferences.favorites.includes(selectedPuzzle) ? shortcutsConfig.unfavoriteLabel : shortcutsConfig.favoriteLabel}
              onClick={() => savePreferences({ ...preferences, favorites: preferences.favorites.includes(selectedPuzzle)
                ? preferences.favorites.filter(id => id !== selectedPuzzle) : [...preferences.favorites, selectedPuzzle] })}>
              <Star size={16} aria-hidden="true" />
            </button>}
          </div>}
          {wrapResults(<>
          {needle && !menuGroups[0]?.items.length && <p className="pp-empty" role="status">{discovery?.emptyLabel}</p>}
          {customOrderLanguage && <NxNOrderInputRow showRange language={customOrderLanguage}
            initial={order} min={TIMER_ORDER_MIN} max={TIMER_ORDER_MAX}
            choose={value => choose(`nxn${value}`)} />}
          {menuGroups.map((group) => (
            <div className="pp-group" key={group.id}>
              {showMenuHeadings && group.label && <div className="pp-group-title">{group.label}</div>}
              <div className="pp-group-items">
                {group.items.map((item) => {
                  const active = submenu ? submenu.id === item.id : selectedItem?.id === item.id || selectedPuzzle === item.id;
                  const hasChildren = Boolean(item.children?.length);
                  return (
                    <button
                      aria-current={selectedItem?.id === item.id || selectedPuzzle === item.id ? 'page' : undefined}
                      aria-haspopup={hasChildren ? 'menu' : undefined}
                      aria-expanded={hasChildren ? submenuId === item.id : undefined}
                      aria-controls={hasChildren && submenuId === item.id ? `${popupId}-submenu` : undefined}
                      className={`pp-item${active ? ' pp-item--active' : ''}`}
                      key={item.id}
                      disabled={item.disabled}
                      ref={node => { if (node) parentRefs.current.set(item.id, node); else parentRefs.current.delete(item.id); }}
                      onPointerEnter={event => preview(hasChildren ? item.id : null, event)}
                      onPointerMove={event => preview(hasChildren ? item.id : null, event)}
                      onPointerLeave={cancelSwitch}
                      onKeyDown={event => {
                        if (hasChildren && event.key === 'ArrowRight') {
                          event.preventDefault();
                          openSubmenuWithFocus(item.id);
                        }
                      }}
                      onClick={() => {
                        if (hasChildren) { openSubmenuWithFocus(item.id); return; }
                        choose(item.id);
                      }}
                      role="menuitem"
                      type="button"
                    >
                      {showItemIcons && item.id && (!hasSubmenus || item.iconClass || item.textLabel) && renderIcon(item)}
                      <span className="pp-item-label" data-width-label={hasSubmenus ? item.label : undefined}>{item.label}{needle && item.detail && <small className="pp-item-path">{item.detail}</small>}</span>
                      {hasChildren && <ChevronRight className="pp-submenu-arrow" size={14} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          </>)}
          </div>
          {submenu && <div key={submenu.id} className="pp-cascade-column pp-cascade-options" ref={submenuRef}
            onPointerEnter={resetAim} id={`${popupId}-submenu`} role="menu" aria-label={submenuLabel ?? submenu.label}
            onKeyDown={event => {
              if (event.key === 'ArrowLeft' && !(event.target instanceof HTMLInputElement)) { event.preventDefault(); closeSubmenu(); }
            }}>
            {showSubmenuHeading && <div className="pp-group-title">{submenuLabel ?? submenu.label}</div>}
            {submenu.children!.map(item => (
              <button key={item.id} type="button" role="menuitem" disabled={item.disabled}
                aria-current={item.id === selectedPuzzle ? 'page' : undefined}
                className={`pp-item${item.id === selectedPuzzle ? ' pp-item--active' : ''}`}
                onClick={() => choose(item.id)}>
                {showItemIcons && (item.iconClass || item.textLabel) && renderIcon(item)}
                <span className="pp-item-label">{item.label}</span>
                {!highlight && resolved && item.id === selectedPuzzle && <Check className="pp-item-check" size={14} aria-hidden="true" />}
              </button>
            ))}
            {submenuFooter?.(submenu.id, choose)}
            <div className="timer-menu-width" aria-hidden="true" inert>
              {groups.flatMap(group => group.items.map(parent => parent.children?.length ? (
                <div key={group.id + ':' + parent.id}>
                  {showSubmenuHeading && <div className="pp-width-title" data-width-label={submenuLabel ?? parent.label} />}
                  {parent.children.map(child => (
                    <span key={child.id} className="pp-width-item" data-width-label={child.label}>
                      {showItemIcons && (child.iconClass
                        ? <span className="cubing-icon pp-item-icon" />
                        : child.textLabel && renderIcon(child))}
                    </span>
                  ))}
                </div>
              ) : null))}
            </div>
          </div>}
        </TimerMenuSurface>
      )}</TimerMenuPresence>
    </div>
    {!combineScrambleTypes && separateTypes && selectedPuzzle === '333' && scrambleTypes.length > 1 && (
      <CompactSelect
        variant="plain"
        className="timer-scramble-type-select"
        open={expanded && activeMenu === 'type'}
        onOpenChange={(next) => {
          setActiveMenu('type');
          changeOpen(next, next ? 'trigger' : 'select');
        }}
        ariaLabel={scrambleTypeLabel!}
        dataNoTimer={dataNoTimer}
        disabled={disabled}
        label={storedEvent === '333' ? 'WCA' : availableItems.find((item) => item.id === storedEvent)?.label ?? 'WCA'}
        items={scrambleTypes.map((type) => ({
          value: type.event,
          label: type.event === '333' ? 'WCA' : availableItems.find((item) => item.id === type.event)!.label,
        }))}
        value={storedEvent ?? '333'}
        onChange={onSelect}
      />
    )}
    </>
  );
}

/** Shared method/stage presentation; callers retain supported options and data identities. */
interface MethodStageProps {
  method: string;
  stage: string;
  methods: readonly string[];
  stagesOf(method: string): readonly string[];
  stagesDisabled?: boolean;
  isZh: boolean;
}

export function methodStageMenu({ method, stage, methods, stagesOf, stagesDisabled, isZh }: MethodStageProps) {
  const labels = { zh: '方法与阶段', en: 'Method and stage' };
  const stages = stagesOf(method);
  const label = methodStageLabel(method, stages.length ? stage : '', isZh);
  return {
    puzzleLabel: labels[isZh ? 'zh' : 'en'], triggerLabel: label,
    selectedEvent: JSON.stringify([method, stages.length ? stage : '']),
    groups: [{ id: 'methods', label: '', items: methods.map(key => ({
      id: JSON.stringify([key, '']), label: variantLabel(key, isZh),
      children: stagesOf(key).map(value => ({ id: JSON.stringify([key, value]), label: stageMenuLabel(value, isZh), disabled: stagesDisabled })),
    })) }],
  };
}

export function MethodStagePicker({ onSelect, disabled, openOnHover = true, ...props }: MethodStageProps & {
  onSelect(method: string, stage: string): void;
  disabled?: boolean;
  openOnHover?: boolean;
}) {
  return <MethodMenu {...methodStageMenu(props)} disabled={disabled} openOnHover={openOnHover}
    onSelect={id => { const [nextMethod, nextStage] = JSON.parse(id) as [string, string]; onSelect(nextMethod, nextStage); }}
  />;
}


export function MethodMenu(props: ReturnType<typeof methodStageMenu> & {
  nativeEventMenu?: NativeTimerMenu;
  onSelect(id: string): void;
  disabled?: boolean;
  openOnHover?: boolean;
}) {
  return <TimerPuzzlePicker openSelectedSubmenu openSubmenuOnHover showArrow={false} showItemIcons={false}
    showMenuHeadings={false} showSubmenuHeading={false} {...props} />;
}
