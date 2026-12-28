import type { TimerPracticeContent } from '@cuberoot/shared/timer';
import { TimerPuzzlePicker, type TimerPuzzlePickerItem } from './TimerPuzzlePicker';
import { TIMER_OVERLAY_IDS, type TimerOverlayControlProps } from './timer-overlay-control';
import './timer-practice-controls.css';

export function TimerPracticeContentPicker({ nativeMenu, entries, selectedId, label, disabled, readOnly, language, onSelect, open, onOpenChange }: TimerOverlayControlProps & {
  nativeMenu?: import('./native-timer-menu').NativeTimerMenu;
  entries: readonly TimerPracticeContent[];
  selectedId?: string;
  label: string;
  disabled?: boolean;
  readOnly?: boolean;
  language: 'en' | 'zh';
  onSelect(id: string): void;
}) {
  // Preserve the catalog order, including standalone choices after a submenu.
  const items: TimerPuzzlePickerItem[] = [];
  const childrenByGroup = new Map<string, { id: string; label: string }[]>();
  for (const { id, title, group } of entries) {
    const item = { id, label: title[language] };
    if (!group) { items.push(item); continue; }
    let children = childrenByGroup.get(group.id);
    if (!children) {
      children = [];
      childrenByGroup.set(group.id, children);
      items.push({ id: group.id, label: group.title[language], children });
    }
    children.push(item);
  }
  return <span className="timer-practice-control timer-practice-control--content">
    <TimerPuzzlePicker nativeEventMenu={nativeMenu} showArrow={false} disabled={disabled} readOnly={readOnly || (entries.length === 1 && entries[0].id === selectedId)} dataNoTimer
      puzzleLabel={language === 'zh' ? '内容' : 'Content'} triggerLabel={label}
      selectedEvent={selectedId ?? ''} showSubmenuHeading={false} showItemIcons={false}
      open={open} onOpenChange={(next, details) => onOpenChange?.(next, { ...details, id: TIMER_OVERLAY_IDS.practiceContent })}
      groups={[{ id: 'content', label: '', items }]}
      onSelect={onSelect} />
  </span>;
}
