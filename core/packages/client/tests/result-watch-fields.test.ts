import { expect, it } from 'vitest';
import { fieldLabel, orderedFields } from '@/app/[lang]/wca/result-watch/result-fields';

it('shows localized attempt metadata after results and keeps unknown changes last', () => {
  const changes = ['future', 'attempt_videos', 'average', 'pos', 'attempt_penalties', 'attempts', 'best']
    .map(field => ({ field, old: null, new: null }));
  const ordered = orderedFields(changes);
  expect(ordered.map(c => fieldLabel(c.field, zh => zh)))
    .toEqual(['单次', '平均', '各次', '尝试罚时', '尝试视频', '名次', 'future']);
  expect(ordered.map(c => fieldLabel(c.field, (_, en) => en)))
    .toEqual(['Single', 'Average', 'Solves', 'Attempt penalties', 'Attempt videos', 'Place', 'future']);
  expect(changes[0].field).toBe('future');
  expect(orderedFields(null)).toEqual([]);
});
