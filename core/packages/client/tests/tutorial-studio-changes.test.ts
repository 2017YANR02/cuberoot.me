import { describe, expect, it } from 'vitest';
import { blankDocument, newSection } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';
import { exportStudioChanges } from '@/app/[lang]/tutorial/components/course-template/studio/studio-changes';

describe('tutorial change export', () => {
  const section = newSection();
  const source = {
    ...blankDocument(),
    chapters: [{ id: 'first', title: { zh: '第一章', en: 'First chapter' }, sections: [section] }],
  };

  it('exports nothing for an unchanged copy', () => {
    expect(exportStudioChanges('4x4-beginner', source, structuredClone(source)).changes).toEqual([]);
  });

  it('includes the exact edited field without carrying unrelated scenes or translations', () => {
    const draft = structuredClone(source);
    draft.chapters[0].sections[0].scenes[0].note.zh = '新说明';
    expect(exportStudioChanges('4x4-beginner', source, draft).changes).toEqual([{
      op: 'replace',
      path: ['chapters', { id: 'first' }, 'sections', { id: section.id }, 'scenes', { id: section.scenes[0].id }, 'note', 'zh'],
      before: '', value: '新说明',
    }]);
  });

  it('uses stable IDs for adding, deleting, and rearranging content', () => {
    const starting = structuredClone(source);
    starting.chapters.push({ ...starting.chapters[0], id: 'second' }, { ...starting.chapters[0], id: 'third' });
    const draft = structuredClone(starting);
    const [first, , third] = draft.chapters;
    const fourth = { id: 'fourth', title: { zh: '第四章', en: 'Fourth chapter' }, sections: [] };
    draft.chapters = [third, first, fourth];
    expect(exportStudioChanges('template', starting, draft).changes).toEqual([
      { op: 'remove', path: ['chapters', { id: 'second' }] },
      { op: 'add', path: ['chapters', { id: 'fourth' }], value: fourth },
      { op: 'reorder', path: ['chapters'], before: ['first', 'second', 'third'], order: ['third', 'first', 'fourth'] },
    ]);
  });
});
