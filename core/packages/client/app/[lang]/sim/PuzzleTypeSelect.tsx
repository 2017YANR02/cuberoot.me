'use client';

import { tr } from '@/i18n/tr';
import PuzzlePicker, { type PuzzlePickerGroup, type PuzzlePickerItem } from '@/components/PuzzlePicker/PuzzlePicker';
import { groupSimPuzzleOptions, type SimPuzzleTypeOption } from './puzzleOptions';

export function PuzzleTypeSelect({ value, onChange, isZh, allowedValues, showName = false }: {
  value: string;
  onChange: (v: string) => void;
  isZh: boolean;
  /** Optional subset for another /sim tool that shares this selector. */
  allowedValues?: readonly string[];
  showName?: boolean;
}) {
  const catalog = groupSimPuzzleOptions(allowedValues);
  const options = catalog.flatMap(group => group.options);
  const current = options.find((option) => option.value === value) ?? options[0];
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
    groups.push({ id: wca.id, label, items: pinned.map(toItem) });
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
      selectedEvent={current?.value}
      groups={groups}
      openSubmenuOnHover
      onSelect={onChange}
      showTriggerIcon={!showName}
    />
  );
}

