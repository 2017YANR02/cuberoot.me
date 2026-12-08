import { expect, it } from 'vitest';
import { directorySpecialtyDraft, syncDirectorySpecialties } from '@/lib/teacher-directory-presentation';
import { eventDisplayName } from '@/lib/wca-events';

const id = '333';
const chinese = eventDisplayName(id, true);
const english = eventDisplayName(id, false);

it('fills a missing locale with localized events and levels and copies custom tags as written', () => {
  expect(directorySpecialtyDraft([chinese, '进阶', '比赛心态'], [])).toEqual({
    zh: `${chinese}, 进阶, 比赛心态`,
    en: `${english}, Intermediate, 比赛心态`,
  });
});

it('mirrors additions and removals without replacing independent labels in the other locale', () => {
  const next = syncDirectorySpecialties({ zh: chinese, en: `${english}, Finger tricks` }, 'zh', '盲拧训练');
  expect(next).toEqual({ zh: '盲拧训练', en: 'Finger tricks, 盲拧训练' });
  expect(syncDirectorySpecialties(next, 'en', 'Finger tricks, Advanced')).toEqual({
    zh: '高级', en: 'Finger tricks, Advanced',
  });
});

it('keeps existing translations and the eight-tag limit', () => {
  expect(syncDirectorySpecialties({ zh: chinese, en: english }, 'zh', `${chinese},`).en).toBe(english);
  const existing = 'a, b, c, d, e, f, g, h';
  expect(syncDirectorySpecialties({ zh: '', en: existing }, 'zh', chinese).en).toBe(existing);
});
