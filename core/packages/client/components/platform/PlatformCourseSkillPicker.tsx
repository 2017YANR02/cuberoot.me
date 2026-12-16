'use client';

import { useMemo } from 'react';
import { inferPlatformCoursePuzzle } from '@cuberoot/shared/platform';
import { ClearButton } from '@/components/ClearButton';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { COURSE_LEVELS, COURSE_LEVEL_TAGS, COURSE_TOPICS, COURSE_TOPIC_IDS, isCourseCatalogTag } from '@/lib/platform-course-catalog';
import { platformPuzzleGroups } from '@/lib/platform-skill-puzzles';
import { courseSkillId, platformSkillEvents, skillCourseTags, skillDefinitions } from '@/lib/platform-skills';
import { eventDisplayName } from '@/lib/wca-events';

export function PlatformCourseSkillPicker({ title, value, onChange }: {
  title: string; value: unknown; onChange(tags: string[]): void;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const tags = Array.isArray(value) ? value.filter((tag): tag is string => typeof tag === 'string') : [];
  const puzzles = tags.filter(tag => tag.startsWith('puzzle:')).map(tag => tag.slice(7)).filter(id => platformSkillEvents.has(id));
  const eventId = puzzles.length === 1 ? puzzles[0] : undefined;
  // The title can shorten the menu path but never changes the saved classification.
  const suggested = puzzles.length ? undefined : inferPlatformCoursePuzzle(title);
  const puzzleGroups = useMemo(() => {
    const groups = platformPuzzleGroups(isZh);
    const match = suggested && groups.flatMap(group => group.items).find(item => item.id === suggested);
    if (!match) return groups;
    return [
      { id: 'suggested', label: t('根据课名推荐', 'Suggested from the course name'), items: [match] },
      ...groups.map(group => ({ ...group, items: group.items.filter(item => item.id !== suggested) })),
    ];
  }, [isZh, t, suggested]);

  // Only index the selected puzzle's skills. The shared picker indexes all nested items for search.
  const skillGroups = useMemo(() => eventId ? [{
    id: eventId, label: '',
    items: skillDefinitions(eventId).map(skill => ({
      id: skill.id, label: t(skill.zh, skill.en), searchText: skill.zh + ' ' + skill.en,
    })),
  }] : [], [eventId, t]);
  const skillId = courseSkillId(tags);
  const skill = skillGroups[0]?.items.find(item => item.id === skillId);
  // Keep legacy classifications visible and intact until the instructor replaces or clears one.
  const legacyPuzzles = puzzles.length > 1 ? puzzles.map(id => eventDisplayName(id, isZh)).join(t('、', ', ')) : undefined;
  const legacyLabels = skill ? [] : [
    ...COURSE_TOPIC_IDS.filter(id => tags.includes('topic:' + id)).map(id => COURSE_TOPICS[id]),
    ...COURSE_LEVEL_TAGS.filter(tag => tags.includes(tag)).map(tag => COURSE_LEVELS[tag]),
  ];
  const custom = tags.filter(tag => !tag.startsWith('skill:') && !tag.startsWith('puzzle:') && !isCourseCatalogTag(tag));
  const clearLabel = t('清除搜索', 'Clear search');

  return <div className="platform-course-tag-editor" onKeyDown={event => {
    // Enter in the tag search must not submit the enclosing course form.
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement && !event.nativeEvent.isComposing) event.preventDefault();
  }}>
    <PuzzlePicker groups={puzzleGroups} isZh={isZh} showArrow triggerVariant="pill" showTriggerIcon
      placeholderLabel={t('选择项目', 'Choose puzzle')} triggerLabel={legacyPuzzles} selectedEvent={eventId}
      discovery={{ searchLabel: t('搜索项目', 'Search puzzles'), clearLabel,
        emptyLabel: t('没有匹配的项目', 'No matching puzzles'), resultsLabel: '' }}
      onSelect={id => {
        if (id !== eventId) onChange([...custom, 'puzzle:' + id]);
      }} />
    {eventId && <PuzzlePicker key={eventId} groups={skillGroups} isZh={isZh} showArrow triggerVariant="pill"
      showItemIcons={false} showTriggerIcon={false} placeholderLabel={t('选择技术', 'Choose skill')} selectedEvent={skill?.id}
      discovery={{ searchLabel: t('搜索技术', 'Search skills'), clearLabel,
        emptyLabel: t('没有匹配的技术', 'No matching skills'), resultsLabel: '' }}
      onSelect={id => onChange([...custom, ...skillCourseTags(eventId, id)])} />}
    {legacyLabels.map(label => <small key={label.en}>{t(label.zh, label.en)}</small>)}
    {tags.length > custom.length && <ClearButton variant="standalone" ariaLabel={t('清除教学标签', 'Clear teaching tag')} onClick={() => onChange(custom)} />}
  </div>;
}
