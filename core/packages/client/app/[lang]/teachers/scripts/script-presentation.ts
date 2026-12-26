import { tr } from '@/i18n/tr';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';
import type { LocalizedScriptText, TeacherLiveScript } from '@/lib/teacher-live-scripts-api';

export function scriptAuthor({ nameZh, nameEn }: Pick<TeacherLiveScript['teacher'], 'nameZh' | 'nameEn'>) {
  return localDirectoryText(nameZh.trim(), nameEn.trim());
}

// Keep fallback text out of the editable draft. A translation may cover only part of a script.
export function scriptText(field: LocalizedScriptText): string {
  return tr(field).trim() || field.zh.trim() || field.en.trim();
}

export function scriptTitle(script: TeacherLiveScript): string {
  return scriptText({ zh: script.titleZh, en: script.titleEn });
}

export function presentScript(script: TeacherLiveScript) {
  const { content } = script;
  const summary = { zh: script.summaryZh, en: script.summaryEn };
  const fields = [
    { zh: script.titleZh, en: script.titleEn }, summary,
    ...content.preparation, ...content.notes,
    ...content.referenceLinks.map(link => link.label),
    ...content.sections.flatMap(section => [
      section.title, section.duration, section.goal, ...section.beats.map(beat => beat.text),
    ]),
  ];
  const hasFallback = fields.some(field => !tr(field).trim() && (field.zh.trim() || field.en.trim()));
  const languageNote = !hasFallback ? '' : fields.some(field => tr(field).trim())
    ? tr({ zh: '部分内容为英文', en: 'Some text is in Chinese' })
    : tr({ zh: '英文原文', en: 'In Chinese' });
  const count = content.sections.length;
  return {
    sectionCount: tr({ zh: `${count} 个章节`, en: count === 1 ? '1 section' : `${count} sections` }),
    title: scriptTitle(script) || tr({ zh: `话术 #${script.id}`, en: `Script #${script.id}` }),
    summary: scriptText(summary),
    languageNote,
  };
}
