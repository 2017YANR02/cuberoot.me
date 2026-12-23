'use client';

/**
 * 全站魔方项目选择下拉。
 *
 * 原「更多魔方」下拉(NonWcaPuzzlePicker)的泛化:现在一个下拉装下**全部**项目 ——
 * 传 `wcaEvents` 则 WCA 项目作为置顶分组(图标 + 名字)列出,其后按家族(长方体 / 异形扭转 /
 * Square 系 / 滑块 / 联体 / 其他)列出非 WCA 魔方。不传 `wcaEvents` = 只列非 WCA(旧行为)。
 * 新 puzzle 只要在 lib/cstimer-scramble.ts 标 `solvable: true` + `family` 就自动出现在对应
 * 分组,无需改本组件(数据驱动)。
 *
 * 契约:
 *   - selectedEvent:当前选中(命中则触发器高亮,收起态显示所选项目图标与箭头)。
 *   - selectedEvents + onToggle:多选模式,点击项目只切换选中态,弹层保持打开。
 *   - linkFor(id):链接模式,返回 { href, hard? } → 渲染真实 <a>/AppLink(中键/Ctrl 新开;
 *     跨 COEP 边界 hard=原生 <a> 整页加载)。/scramble/solver 用。
 *   - onSelect(id):回调模式(无 linkFor 时),渲染 <button>。/scramble/stats 用。
 *
 * availableEvents 省略 = 全部 solvable;传入则只列交集(供按场景收窄)。页面有自己的项目
 * catalog 时传 groups;组件仍统一负责触发器、图标 + 名称、弹层、关闭/焦点与窄屏布局。
 */

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { ChevronDown } from '@app-foundation/icons/lucide';
import { TimerPuzzlePicker, type TimerPuzzlePickerProps } from '@cuberoot/timer-ui/puzzle-picker';
import { usePopoverPosition, type PopoverAvoid } from '@cuberoot/timer-ui/popover-position';
import AppLink from '../AppLink';
import { CubingIcon } from '../EventIcon/EventIcon';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import {
  CSTIMER_SOLVABLE_IDS, CSTIMER_FAMILY_LABEL, groupCstimerByFamily,
  type CstimerEvent,
} from '@/lib/cstimer-scramble';
import { ALL_EVENT_IDS } from '@/lib/event-constants';
import { eventDisplayName, eventProseName } from '@/lib/wca-events';
import { tr } from '@/i18n/tr';
import '@cuberoot/timer-ui/puzzle-picker.css';
import '@cuberoot/timer-ui/compact-select.css';
import './puzzle_picker.css';
import '../country-pins.css';

export interface PuzzlePickerItem {
  id: string;
  label: string;
  iconClass?: string;
  textLabel?: string;
  detail?: ReactNode;
  searchText?: string;
  /** Single-select callback menus may reuse the shared two-level picker. */
  children?: readonly Omit<PuzzlePickerItem, 'children'>[];
}

export interface PuzzlePickerGroup {
  id: string;
  label: string;
  items: readonly PuzzlePickerItem[];
}

interface Props {
  discovery?: TimerPuzzlePickerProps['discovery'];
  isZh?: boolean;
  selectedEvent?: string;
  /** 多选模式的当前项目;与 onToggle 配套使用。 */
  selectedEvents?: ReadonlySet<string>;
  /** WCA 项目(置顶分组,按 ALL_EVENT_IDS 顺序);省略 = 不列 WCA。 */
  wcaEvents?: ReadonlySet<string>;
  /** 限定可选的非 WCA id(交集);省略 = 全部 solvable。 */
  availableEvents?: ReadonlySet<string>;
  /** 回调模式(无 linkFor 时用);分布页传 setEvent。 */
  onSelect?: (id: string) => void;
  /** 多选模式回调;点击后不关闭弹层。 */
  onToggle?: (id: string) => void;
  /** Keep the multi-select menu above a scrolling native dialog. */
  inDialog?: boolean;
  /** Optional controls to keep clear of the flat menu. */
  avoid?: PopoverAvoid;
  /** 链接模式;求解页传(跨 COEP 边界 hard=原生 <a>)。返回 null = 退回 button。 */
  linkFor?: (id: string) => { href: string; hard?: boolean } | null;
  /** 页面自己的项目 catalog。传入后不再生成默认 WCA + csTimer 家族分组。 */
  groups?: readonly PuzzlePickerGroup[];
  /** Extend the default catalog without duplicating its WCA and csTimer grouping. */
  additionalGroups?: readonly PuzzlePickerGroup[];
  /** Options that must appear before the catalog, such as clearing a filter. */
  leadingGroups?: readonly PuzzlePickerGroup[];
  /** 自定义 catalog 的收起态名称;省略时保持项目选择器原有名称。 */
  placeholderLabel?: string;
  /** Keep a fixed trigger label when the surrounding UI already shows the selection. */
  triggerLabel?: string;
  /** 是否显示收起态图标;纯文本触发器可关闭。 */
  showTriggerIcon?: boolean;
  showTriggerLabel?: boolean;
  triggerVariant?: TimerPuzzlePickerProps['triggerVariant'];
  openSubmenuOnHover?: boolean;
  showSubmenuHeading?: boolean;
  submenuFooter?: TimerPuzzlePickerProps['submenuFooter'];
  showArrow?: boolean;
  /** 是否显示每项的图标/文字徽标;纯文本 catalog 可关闭。 */
  showItemIcons?: boolean;
  /** 菜单分组后的附加控件。 */
  popupFooter?: ReactNode;
  itemAction?: (item: PuzzlePickerItem) => ReactNode;
  /** 计时表面用:让整个弹层都跳过空格/指针计时手势。 */
  dataNoTimer?: boolean;
}

// 取本地化名:按 isZh 索引 [en, zh],避开 isZh 文案三元(param-isZh 仅作函数参数)。
const nameOf = (e: CstimerEvent, isZh: boolean): string => [e.en, e.zh][Number(isZh)];

// Menu display only: keep catalog IDs, callbacks and puzzle data lossless.
const menuLabel = (label: string): string => label.replaceAll('魔方', '').replace(/(\d+)\s*[×xX]\s*(\d+)\s*[×xX]\s*(\d+)/g, '$1$2$3').trim();

export default function PuzzlePicker({
  isZh = false, selectedEvent, selectedEvents, wcaEvents, availableEvents, onSelect, onToggle, linkFor, inDialog = false, avoid,
  discovery, groups: suppliedGroups, additionalGroups, leadingGroups, placeholderLabel, triggerLabel: fixedTriggerLabel, showArrow = false, showTriggerIcon: triggerIcon, showTriggerLabel = false, triggerVariant, openSubmenuOnHover, showSubmenuHeading, submenuFooter, showItemIcons = true, popupFooter, itemAction, dataNoTimer,
}: Props) {
  const showTriggerIcon = triggerIcon ?? true;
  const params = useParams();
  const prefix = params?.lang === 'zh' ? '/zh' : '';
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const popupId = useId();
  const topLayer = inDialog || !!avoid;
  usePanelClamp(open && !topLayer, panelRef, triggerRef);

  const wcaIds = wcaEvents ? ALL_EVENT_IDS.filter((id) => wcaEvents.has(id)) : [];
  const ids = availableEvents
    ? new Set([...CSTIMER_SOLVABLE_IDS].filter((id) => availableEvents.has(id)))
    : CSTIMER_SOLVABLE_IDS;
  const cstimerGroups = groupCstimerByFamily(ids);

  const groups = useMemo<readonly PuzzlePickerGroup[]>(() => {
    if (suppliedGroups) return suppliedGroups.filter((group) => group.items.length > 0);
    const out: PuzzlePickerGroup[] = [];
    if (wcaIds.length > 0) {
      out.push({
        id: 'wca',
        label: tr({ zh: 'WCA 项目', en: 'WCA events' }),
        items: wcaIds.map((id) => ({ id, label: eventDisplayName(id, isZh), iconClass: `event-${id}`,
          searchText: `${eventDisplayName(id, true)} ${eventDisplayName(id, false)} ${eventProseName(id, false)}` })),
      });
    }
    for (const { family, events } of cstimerGroups) {
      out.push({
        id: family,
        label: tr(CSTIMER_FAMILY_LABEL[family]),
        items: events.map((event) => ({
          id: event.id,
          label: nameOf(event, isZh),
          searchText: `${event.zh} ${event.en}`,
          iconClass: event.iconClass || undefined,
          textLabel: event.textLabel,
        })),
      });
    }
    return [...(leadingGroups ?? []), ...out, ...(additionalGroups ?? [])].filter(group => group.items.length > 0);
  }, [suppliedGroups, additionalGroups, leadingGroups, wcaIds, cstimerGroups, isZh]);

  const isMulti = selectedEvents !== undefined && onToggle !== undefined;
  const selectedItems = groups
    .flatMap((group) => group.items.flatMap(item => item.children?.length ? item.children : [item]))
    .filter((item) => isMulti ? selectedEvents?.has(item.id) : item.id === selectedEvent);
  const hasSelection = selectedItems.length > 0;
  const showSelectedIcons = showTriggerIcon && showItemIcons && hasSelection && selectedItems.every(item => item.id);
  const placeholder = wcaEvents ? tr({ zh: '项目', en: 'Puzzle' }) : tr({ zh: '更多', en: 'More' });
  const separator = tr({ zh: '、', en: ', ' });
  const triggerLabel = fixedTriggerLabel ?? (hasSelection
    ? selectedItems.map(item => menuLabel(item.label)).join(separator)
    : menuLabel(placeholderLabel ?? (suppliedGroups ? tr({ zh: '项目', en: 'Puzzle' }) : placeholder)));
  const panelStyle = usePopoverPosition({ open: open && topLayer, panelRef, triggerRef, contentKey: triggerLabel, avoid });

  const close = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus());
  };

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Stopping propagation alone still lets Escape cancel the native dialog.
      if (inDialog) e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      requestAnimationFrame(() => triggerRef.current?.focus());
    };
    document.addEventListener('pointerdown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('pointerdown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open, inDialog]);

  if (groups.length === 0 && !popupFooter) return null;

  // Keep one implementation of submenu navigation, focus restoration, touch
  // layout and viewport clamping. Flat/link/multiselect catalogs retain their
  // existing renderer; the simulator supplies the same lossless leaf IDs here.
  if ((discovery || triggerVariant === 'pill' || groups.some(group => group.items.some(item => item.children?.length)))
    && onSelect && !isMulti && !linkFor && !itemAction && !popupFooter) {
    const normalize = (item: Omit<PuzzlePickerItem, 'children'>) => ({
      id: item.id,
      searchText: item.searchText,
      label: menuLabel(item.label),
      iconClass: item.iconClass,
      textLabel: item.textLabel && menuLabel(item.textLabel),
    });
    return <TimerPuzzlePicker
      discovery={discovery}
      groups={groups.map(group => ({
        id: group.id,
        label: menuLabel(group.label),
        items: group.items.map(item => ({
          ...normalize(item),
          children: item.children?.map(normalize),
        })),
      }))}
      showArrow={showArrow}
      showTriggerIcon={triggerIcon}
      triggerVariant={triggerVariant}
      openSubmenuOnHover={openSubmenuOnHover}
      showSubmenuHeading={showSubmenuHeading}
      submenuFooter={submenuFooter}
      selectedEvent={selectedEvent ?? ''}
      onSelect={onSelect}
      puzzleLabel={menuLabel(placeholderLabel ?? tr({ zh: '项目', en: 'Puzzle' }))}
      triggerLabel={fixedTriggerLabel || showTriggerLabel || !showTriggerIcon || !showItemIcons ? triggerLabel : undefined}
      showItemIcons={showItemIcons}
      dataNoTimer={dataNoTimer}
    />;
  }

  const iconFor = (item: PuzzlePickerItem, trigger = false) => {
    const className = trigger ? 'pp-trigger-icon' : 'pp-item-icon';
    if (item.iconClass) return <CubingIcon icon={item.iconClass} className={className} />;
    return <span className={`${className} pp-item-tag`}>{menuLabel(item.textLabel ?? item.id)}</span>;
  };

  const renderItem = (item: PuzzlePickerItem) => {
    const active = isMulti ? Boolean(selectedEvents?.has(item.id)) : item.id === selectedEvent;
    const cls = `pp-item${active ? ' pp-item--active' : ''}`;
    const inner = (
      <>
        {showItemIcons && item.id && iconFor(item)}
        <span className="pp-item-label">{menuLabel(item.label)}</span>
        {item.detail && <span className="pp-item-detail">{item.detail}</span>}
      </>
    );
    const link = linkFor ? linkFor(item.id) : null;
    if (link) {
      return link.hard ? (
        <a
          key={item.id} href={`${prefix}${link.href}`} className={cls} role="menuitem"
          aria-current={active ? 'page' : undefined} onClick={() => close()}
        >{inner}</a>
      ) : (
        <AppLink
          key={item.id} href={link.href} className={cls} role="menuitem" prefetch={false}
          aria-current={active ? 'page' : undefined} onClick={() => close()}
        >{inner}</AppLink>
      );
    }
    return (
      <button
        key={item.id} type="button" className={cls} role={isMulti ? 'menuitemcheckbox' : 'menuitem'}
        aria-checked={isMulti ? active : undefined}
        aria-current={!isMulti && active ? 'page' : undefined}
        onClick={() => {
          if (isMulti) onToggle?.(item.id);
          else { onSelect?.(item.id); close(true); }
        }}
      >{inner}</button>
    );
  };

  return (
    <div ref={ref} className="pp" data-no-timer={dataNoTimer ? '' : undefined}>
      <button
        ref={triggerRef}
        type="button"
        className={`pp-trigger touch-target${hasSelection ? ' pp-trigger--active' : ''}`}
        aria-label={triggerLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? popupId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        {showSelectedIcons ? (
          <span className="pp-trigger-selection" aria-hidden="true">
            {selectedItems.map(item => (
              <span key={item.id} title={menuLabel(item.label)}>{iconFor(item, true)}</span>
            ))}
          </span>
        ) : <span className="pp-trigger-label">{triggerLabel}</span>}
        {showSelectedIcons && showTriggerLabel && <span className="pp-trigger-label">{triggerLabel}</span>}
        {showArrow && <ChevronDown size={14} className="pp-trigger-chevron" />}
      </button>
      {open && (
        <div ref={panelRef} className="pp-popup" id={popupId} role="menu" data-site-surface="popover"
          popover={topLayer ? 'manual' : undefined} style={panelStyle}>
          {groups.map((group) => (
            <div key={group.id} className="pp-group">
              {group.label && <div className="pp-group-title">{menuLabel(group.label)}</div>}
              <div className="pp-group-items">
                {group.items.flatMap(item => item.children?.length ? item.children : [item]).map(item => itemAction ? (
                  <div key={item.id} className="country-pin-row">{renderItem(item)}{itemAction(item)}</div>
                ) : renderItem(item))}
              </div>
            </div>
          ))}
          {popupFooter && <div className="pp-footer">{popupFooter}</div>}
        </div>
      )}
    </div>
  );
}
