import { describe, expect, it } from 'vitest';
import { blankDocument, newSection } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';
import { exportStudioChanges, prepareStudioChanges, restoreDraft, savedDraft } from '@/app/[lang]/tutorial/components/course-template/studio/studio-changes';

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

  it('keeps a newer translation out of a stale draft export even after saving and reopening', () => {
    const document = structuredClone(source);
    document.title.zh = '改过的标题';
    const latest = structuredClone(source);
    latest.title.en = 'Updated translation';
    latest.chapters[0].sections[0].scenes[0].note.zh = '其他案例已更新';
    const saved = JSON.parse(JSON.stringify(savedDraft('template', { base: source, document })));
    const reopened = restoreDraft('template', saved)!;
    expect(reopened.legacy).toBe(false);
    expect(restoreDraft('3x3-cross', saved)).toBeNull();
    const { output, conflicts } = prepareStudioChanges('template', latest, reopened);
    expect(conflicts).toEqual([]);
    expect(output.changes).toEqual([{ op: 'replace', path: ['title', 'zh'], before: source.title.zh, value: document.title.zh }]);
    latest.title.zh = document.title.zh;
    expect(prepareStudioChanges('template', latest, reopened).output.changes).toEqual([]);
  });

  it('does not treat existing differences in legacy drafts as new edits', () => {
    const old = structuredClone(source);
    old.title.en = 'New callout';
    const restored = restoreDraft('template', old)!;
    expect(restored.legacy).toBe(true);
    expect(prepareStudioChanges('template', source, restored).output.changes).toEqual([]);
    const document = { ...restored.document, title: { ...restored.document.title, zh: '新标题' } };
    expect(prepareStudioChanges('template', source, { ...restored, document }).output.changes)
      .toEqual([{ op: 'replace', path: ['title', 'zh'], before: old.title.zh, value: '新标题' }]);
  });

  it('detects edits to the same field or deleted parent but allows independent reordering', () => {
    const document = structuredClone(source);
    document.chapters[0].title.zh = '草稿';
    const latest = structuredClone(source);
    latest.chapters[0].title.zh = '源码';
    const check = () => prepareStudioChanges('template', latest, { base: source, document }).conflicts;
    expect(check()).toEqual([['chapters', { id: 'first' }, 'title', 'zh']]);
    latest.chapters = [];
    expect(check()).toHaveLength(1);
    latest.chapters = [{ ...source.chapters[0], id: 'new' }, ...source.chapters];
    expect(check()).toEqual([]);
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
