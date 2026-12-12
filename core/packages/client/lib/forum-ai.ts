export const forumAiNotice = { zh: '作者声明含 AI 生成内容', en: 'Author disclosed AI-generated content' };

const attachmentNotice = {
  zh: '附件含 AI 生成合成标识',
  en: 'An attachment contains an AI generation or synthesis marker',
};

// A marker describes the attachment, never a declaration on the author’s behalf.
export function forumAiLabel(declared?: boolean, detected?: boolean, snippet = false) {
  if (declared) return snippet
    ? { zh: '摘录来源帖的作者声明含 AI 生成内容', en: 'Source post marked by its author as containing AI-generated content' }
    : forumAiNotice;
  if (detected) return snippet
    ? { zh: '摘录来源帖的附件含 AI 生成合成标识', en: 'An attachment in the source post contains an AI generation or synthesis marker' }
    : attachmentNotice;
  return null;
}
