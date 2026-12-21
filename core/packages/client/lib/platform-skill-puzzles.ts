import type { PuzzlePickerGroup } from '@/components/PuzzlePicker/PuzzlePicker';
import { eventIconClass } from '@/components/EventIcon/EventIcon';
import { ALL_EVENT_IDS } from './event-constants';
import { CSTIMER_FAMILY_LABEL, groupCstimerByFamily } from './cstimer-scramble';
import { SHAPE_MOD_EVENT_IDS } from './shape-mod-scramble';
import { eventDisplayName, eventProseName } from './wca-events';
import { platformSkillEvents } from './platform-skills';

// Only the two unfiltered catalogs are stable. Never retain per-query facet sets.
const fullCatalog = new Map<boolean, PuzzlePickerGroup[]>();

/** One searchable puzzle list for the learner, catalog and course editor. */
export function platformPuzzleGroups(isZh: boolean, available = platformSkillEvents): PuzzlePickerGroup[] {
  const cached = available === platformSkillEvents && fullCatalog.get(isZh);
  if (cached) return cached;
  const groups: PuzzlePickerGroup[] = [];
  const remaining = new Set([...platformSkillEvents].filter(id => available.has(id)));
  function add(id: string, zh: string, en: string, ids: Iterable<string>) {
    const items = [...ids].filter(key => remaining.delete(key)).map(key => ({
      id: key, label: eventDisplayName(key, isZh), iconClass: eventIconClass(key),
      searchText: [key, eventDisplayName(key, true), eventDisplayName(key, false), eventProseName(key, false)].join(' '),
    }));
    if (items.length) groups.push({ id, label: isZh ? zh : en, items });
  }
  add('wca', 'WCA 项目', 'WCA events', ALL_EVENT_IDS);
  for (const { family, events } of groupCstimerByFamily(remaining)) {
    const { zh, en } = CSTIMER_FAMILY_LABEL[family];
    add(family, zh, en, events.map(item => item.id));
  }
  add('shape-mods', '形变', 'Shape mods', SHAPE_MOD_EVENT_IDS);
  add('more', '更多项目', 'More puzzles', remaining);
  if (available === platformSkillEvents) fullCatalog.set(isZh, groups);
  return groups;
}
