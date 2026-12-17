'use client';

import { NxNOrderInputRow } from '@/components/NxNOrderInput';
import { eventIconClass } from '@/components/EventIcon/EventIcon';
import { eventDisplayName } from '@/lib/wca-events';
import { specialEvents, type Discipline } from '@/lib/wca-hardware/events';
import { tr } from '@/i18n/tr';
import PuzzlePicker, { type PuzzlePickerGroup, type PuzzlePickerItem } from '@/components/PuzzlePicker/PuzzlePicker';
import { groupSimPuzzleOptions, type SimPuzzle, type SimPuzzleTypeOption } from './puzzleOptions';

const presets = [2, 3, 4, 5, 6, 7];

export function PuzzleTypeSelect({ value, onChange, isZh, allowedValues, minOrder, maxOrder, showName = false, discipline, onDiscipline }: {
  value: SimPuzzle;
  onChange: (v: SimPuzzle) => void;
  discipline?: Discipline;
  onDiscipline?: (event: Discipline) => void;
  isZh: boolean;
  allowedValues?: readonly string[];
  minOrder: number;
  maxOrder: number;
  showName?: boolean;
}) {
  const catalog = groupSimPuzzleOptions(allowedValues);
  const options = catalog.flatMap(group => group.options);
  const orderItem = (n: number) => {
    const event = presets.includes(n) ? String(n).repeat(3) : `nxn${n}`;
    return {
      id: String(n), parentId: 'nxn', label: eventDisplayName(event, isZh),
      iconClass: eventIconClass(event),
      searchText: `${eventDisplayName(event, true)} ${eventDisplayName(event, false)} ${n}x${n}`,
    };
  };
  const resolveOrder = (id: string) => {
    const n = Number(id);
    if (/^\d+$/.test(id) && n >= minOrder && n <= maxOrder) return orderItem(n);
  };
  const toItem = (option: SimPuzzleTypeOption): PuzzlePickerItem => ({
    id: option.value,
    searchText: `${option.labelEn} ${option.labelZh} ${option.value}`,
    label: [option.labelEn, option.labelZh][Number(isZh)],
    iconClass: option.iconClass,
    textLabel: option.textLabel,
  });
  const groups: PuzzlePickerGroup[] = [];
  const wca = catalog.find(group => group.id === 'wca');
  // Pin the same FTO selection beside Clock. The full series still includes
  // it between 2 and 4 layers. Search and favourites use the shared leaf ID.
  const fto = options.find(option => option.value === 'fto');
  if (wca) {
    const shortcut = fto && !wca.options.includes(fto);
    const pinned = shortcut ? [...wca.options, fto] : wca.options;
    const label = shortcut ? tr({ zh: 'WCA 项目与 FTO', en: 'WCA events & FTO' })
      : [wca.labelEn, wca.labelZh][Number(isZh)];
    const items: PuzzlePickerItem[] = pinned.map(option => option.value === 'nxn'
      ? { ...toItem(option), children: presets.map(orderItem) }
      : toItem(option));
    if (onDiscipline) items.push({
      id: 'wca-disciplines', label: tr({ zh: '盲拧、单手与最少步', en: 'Blindfolded, one-handed & FMC' }),
      iconClass: eventIconClass('333bf'),
      children: specialEvents.map(id => ({
        id, label: eventDisplayName(id, isZh), iconClass: eventIconClass(id),
        searchText: [id, eventDisplayName(id, true), eventDisplayName(id, false),
          id === '333fm' ? 'FMC' : id === '333oh' ? 'OH' : id === '333mbf' ? 'MBLD 多盲' : 'BLD'].join(' '),
      })),
    });
    groups.push({ id: wca.id, label, items });
  }
  const families = catalog.filter(group => group.submenu
    && !(wca && group.options.length === 1 && group.options[0] === fto));
  if (families.length) groups.push({
    id: 'sim-families', label: tr({ en: 'Series', zh: '系列' }),
    items: families.map(group => ({
      id: `sim-family:${group.id}`,
      label: [group.labelEn, group.labelZh][Number(isZh)],
      iconClass: group.options[0].iconClass,
      textLabel: group.options[0].textLabel,
      children: group.options.map(toItem),
    })),
  });
  const other = catalog.find(group => group.id === 'other');
  if (other) groups.push({ id: other.id, label: [other.labelEn, other.labelZh][Number(isZh)], items: other.options.map(toItem) });

  return (
    <PuzzlePicker
      discovery={{
        resolveItem: options.some(option => option.value === 'nxn') ? resolveOrder : undefined,
        storageKey: 'sim.puzzle-shortcuts',
        searchLabel: tr({ zh: '搜索项目名称 / 阶数', en: 'Search name / order' }),
        clearLabel: tr({ zh: '清除搜索', en: 'Clear search' }),
        emptyLabel: tr({ zh: '没有匹配项目', en: 'No matching puzzles' }),
        resultsLabel: '',
        recentLabel: tr({ zh: '最近使用', en: 'Recent' }),
        favoritesLabel: tr({ zh: '收藏', en: 'Favorites' }),
        favoriteLabel: tr({ zh: '收藏当前项目', en: 'Favorite current puzzle' }),
        unfavoriteLabel: tr({ zh: '取消收藏当前项目', en: 'Unfavorite current puzzle' }),
      }}
      isZh={isZh}
      selectedEvent={discipline ?? String(value)}
      groups={groups}
      openSubmenuOnHover
      showSubmenuHeading={false}
      submenuFooter={(id, choose) => id === 'nxn' && (
        <NxNOrderInputRow language={isZh ? 'zh' : 'en'} initial={typeof value === 'number' && !presets.includes(value) ? value : 8}
          min={minOrder} max={maxOrder} choose={choose} />
      )}
      onSelect={id => {
        if (onDiscipline && specialEvents.some(event => id === event)) onDiscipline(id as Discipline);
        else onChange(/^\d+$/.test(id) ? Number(id) : id as SimPuzzle);
      }}
      showTriggerIcon={!showName}
    />
  );
}
