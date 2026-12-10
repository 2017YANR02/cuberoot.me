'use client';

import { useId, useRef } from 'react';
import { ClearButton } from '@/components/ClearButton';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import WcaEventSelector from '@/components/WcaEventSelector';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { CSTIMER_SOLVABLE_IDS } from '@/lib/cstimer-scramble';
import { ALL_EVENT_IDS, CANCELLED_EVENT_IDS } from '@/lib/event-constants';
import { eventDisplayName, toWcaEventId } from '@/lib/wca-events';
import { formLines } from './PlatformFormValues';

export const specialtyLimit = 8;
export const specialtyLength = 50;
const wcaPuzzles = new Set(ALL_EVENT_IDS);
const activeWcaSet = new Set(ALL_EVENT_IDS.filter(id => !CANCELLED_EVENT_IDS.has(id)));
const nonWcaSet = new Set([...CSTIMER_SOLVABLE_IDS].filter(id => !wcaPuzzles.has(id)));
const puzzleIds = new Set([...wcaPuzzles, ...nonWcaSet]);
const puzzleByName = new Map<string, string>();
for (const id of puzzleIds) {
  puzzleByName.set(id, id);
  for (const isZh of [true, false]) {
    const name = eventDisplayName(id, isZh).toLowerCase();
    if (!puzzleByName.has(name)) puzzleByName.set(name, id);
  }
}

export function instructorPuzzleId(value: string): string | undefined {
  const text = value.trim().toLowerCase();
  const alias = toWcaEventId(text);
  return puzzleByName.get(text) ?? (puzzleIds.has(alias) ? alias : undefined);
}

export function instructorPuzzleValues(value: string, isZh: boolean): string[] {
  return [...new Set(formLines(value).map(tag => {
    const id = instructorPuzzleId(tag);
    return id ? eventDisplayName(id, isZh) : tag;
  }))];
}

export function InstructorPuzzleTags({ values, onRemove }: {
  values: readonly string[];
  onRemove?: (tag: string) => void;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  return <ul className="platform-application-specialty-tags" aria-label={t('已选擅长项目', 'Selected puzzles')}>
    {values.map(tag => {
      const id = instructorPuzzleId(tag);
      const name = id ? eventDisplayName(id, isZh) : tag;
      return <li key={tag}>
        {id && <span aria-hidden="true"><EventIcon event={id} /></span>}
        <span>{name}</span>
        {onRemove && <ClearButton variant="standalone" ariaLabel={t(`移除 ${name}`, `Remove ${name}`)} onClick={() => onRemove(tag)} />}
      </li>;
    })}
  </ul>;
}

export function PlatformInstructorSpecialties({ value, onChange, error, errorId }: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  errorId: string;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const labelId = useId();
  const focusRef = useRef<HTMLDivElement>(null);
  const tags = instructorPuzzleValues(value, isZh);
  const selectedPuzzleIds = new Set(tags.flatMap(tag => instructorPuzzleId(tag) ?? []));
  const full = tags.length >= specialtyLimit;
  const otherPuzzles = t('其他项目', 'Other puzzles');
  const remove = (tag: string) => {
    onChange(tags.filter(item => item !== tag).join('\n'));
    focusRef.current?.focus({ preventScroll: true });
  };
  const togglePuzzle = (id: string) => {
    if (selectedPuzzleIds.has(id)) {
      onChange(tags.filter(tag => instructorPuzzleId(tag) !== id).join('\n'));
    } else if (!full) {
      onChange([...tags, eventDisplayName(id, isZh)].join('\n'));
    }
  };

  return <div ref={focusRef} tabIndex={-1} className="platform-admission-specialties" role="group"
    data-application-field="specialties" data-full={full} aria-labelledby={labelId} aria-invalid={Boolean(error)}
    aria-describedby={error ? errorId : undefined}>
    <div className="platform-admission-specialty-heading">
      <span id={labelId}>{t('擅长项目', 'Puzzles')}</span>
      <small role="status" data-has-selection={tags.length > 0}>{t(`已选 ${tags.length} / ${specialtyLimit}`, `${tags.length} / ${specialtyLimit} selected`)}</small>
    </div>
    {tags.length ? <InstructorPuzzleTags values={tags} onRemove={remove} />
      : <small>{t('点选下方项目图标，最多选 8 项', 'Select up to 8 puzzles below')}</small>}
    <WcaEventSelector presentation="inline" onlyAvailable isZh={isZh}
      availableEvents={activeWcaSet} selectedEvents={selectedPuzzleIds} onToggle={togglePuzzle} />
    <div className="platform-application-other-puzzles">
      <PuzzlePicker placeholderLabel={otherPuzzles} triggerLabel={otherPuzzles} isZh={isZh}
        showTriggerLabel showTriggerIcon={false} showArrow triggerVariant="pill"
        wcaEvents={CANCELLED_EVENT_IDS} availableEvents={nonWcaSet}
        selectedEvents={selectedPuzzleIds} onToggle={togglePuzzle} />
    </div>
    {error && <small id={errorId} className="platform-application-field-error" role="alert">{error}</small>}
    {full && <small role="status">{t('最多选择 8 个项目', 'Up to 8 puzzles')}</small>}
  </div>;
}
