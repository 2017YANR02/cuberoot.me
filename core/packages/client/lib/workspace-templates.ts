export type WorkspaceTemplateKind = 'project-brief' | 'handoff' | 'html-page';
export type WorkspaceTemplateLang = 'zh' | 'en';

export interface WorkspaceTemplateMeta {
  kind: WorkspaceTemplateKind;
  format: 'MD' | 'HTML';
  contentType: string;
  extension: 'md' | 'html';
  title: { zh: string; en: string };
  description: { zh: string; en: string };
  usageHint: { zh: string; en: string };
  relatedHref?: string;
  relatedLabel?: { zh: string; en: string };
  content: Record<WorkspaceTemplateLang, string>;
}

export const WORKSPACE_TEMPLATES: readonly WorkspaceTemplateMeta[] = [
  {
    kind: 'project-brief',
    format: 'MD',
    contentType: 'text/markdown; charset=utf-8',
    extension: 'md',
    title: { zh: '项目简报模板', en: 'Project brief template' },
    description: { zh: '目标、里程碑、风险与交付物', en: 'Goals, milestones, risks & deliverables' },
    usageHint: {
      zh: '开工前填写，可复制到协作文档或直接下载为 Markdown 文件。',
      en: 'Fill in before kickoff, copy into Documents, or download as Markdown.',
    },
    content: {
      zh: [
        '# 项目简报',
        '',
        '项目名称：',
        '负责人：',
        '交付日期：',
        '',
        '## 目标与验收标准',
        '',
        '## 里程碑',
        '',
        '| 工作项 | 负责人 | 截止日期 | 状态 |',
        '| --- | --- | --- | --- |',
        '| | | | |',
        '',
        '## 风险与待决事项',
        '',
        '## 交付物与协作文档',
        '',
      ].join('\n'),
      en: [
        '# Project brief',
        '',
        'Project name:',
        'Owner:',
        'Due date:',
        '',
        '## Goals and acceptance criteria',
        '',
        '## Milestones',
        '',
        '| Task | Owner | Due date | Status |',
        '| --- | --- | --- | --- |',
        '| | | | |',
        '',
        '## Risks and open decisions',
        '',
        '## Deliverables and documents',
        '',
      ].join('\n'),
    },
  },
  {
    kind: 'handoff',
    format: 'MD',
    contentType: 'text/markdown; charset=utf-8',
    extension: 'md',
    title: { zh: '任务交接模板', en: 'Task handoff template' },
    description: { zh: '目标约束、当前进度、证据与下一步', en: 'Scope, progress, evidence & next step' },
    usageHint: {
      zh: '按团队协作规范整理四段式交接信息，适合跨人接手或阶段汇报。',
      en: 'Structured four-part handoff aligned with team workflow standards.',
    },
    content: {
      zh: [
        '# 任务交接',
        '',
        '任务名称：',
        '交接人：',
        '接手人：',
        '日期：',
        '',
        '## 目标与约束',
        '- 任务范围、限制条件与已确认的授权：',
        '',
        '## 进度与位置',
        '- 已完成内容：',
        '- 成果入口与关键文件：',
        '',
        '## 证据与风险',
        '- 已完成的验证与结果：',
        '- 尚未解决的问题或风险：',
        '',
        '## 下一步',
        '- 接下来的具体动作与截止时间：',
        '',
      ].join('\n'),
      en: [
        '# Task handoff',
        '',
        'Task:',
        'From:',
        'To:',
        'Date:',
        '',
        '## Goal and constraints',
        '- Scope, limits, and granted permissions:',
        '',
        '## Progress and location',
        '- Completed work:',
        '- Result links and key files:',
        '',
        '## Evidence and risks',
        '- Checks run and observed outcomes:',
        '- Open issues or remaining risks:',
        '',
        '## Next step',
        '- Immediate next action and target date:',
        '',
      ].join('\n'),
    },
  },
  {
    kind: 'html-page',
    format: 'HTML',
    contentType: 'text/html; charset=utf-8',
    extension: 'html',
    title: { zh: 'HTML 分享页模板', en: 'HTML share page template' },
    description: { zh: '单文件响应式起步页，可直接上传发布', en: 'Standalone responsive starter ready to publish' },
    usageHint: {
      zh: '所有样式内联在单文件中，编辑后可直接前往「分享 HTML」上传生成公开链接。',
      en: 'Self-contained HTML with inline styles, ready to upload under Publish HTML.',
    },
    relatedHref: '/admin/share-pages',
    relatedLabel: { zh: '前往分享 HTML', en: 'Open Publish HTML' },
    content: {
      zh: [
        '<!doctype html>',
        '<html lang="zh-CN">',
        '<head>',
        '  <meta charset="utf-8">',
        '  <meta name="viewport" content="width=device-width, initial-scale=1">',
        '  <title>分享页标题</title>',
        '  <style>',
        '    :root { color-scheme: light dark; }',
        '    body { margin: 0; font: 16px/1.65 system-ui, -apple-system, sans-serif; padding: clamp(24px, 5vw, 56px) 20px; }',
        '    main { max-width: 720px; margin: 0 auto; }',
        '    h1 { font-size: clamp(1.6rem, 3vw, 2.2rem); line-height: 1.25; margin: 0 0 12px; }',
        '    p.lead { opacity: 0.72; margin: 0 0 28px; }',
        '    section + section { margin-top: 28px; padding-top: 24px; border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent); }',
        '  </style>',
        '</head>',
        '<body>',
        '  <main>',
        '    <h1>分享页标题</h1>',
        '    <p class="lead">简短说明这份页面的用途、背景或阅读对象。</p>',
        '    <section>',
        '      <h2>核心内容</h2>',
        '      <p>在此补充正文、图表或链接。</p>',
        '    </section>',
        '  </main>',
        '</body>',
        '</html>',
        '',
      ].join('\n'),
      en: [
        '<!doctype html>',
        '<html lang="en">',
        '<head>',
        '  <meta charset="utf-8">',
        '  <meta name="viewport" content="width=device-width, initial-scale=1">',
        '  <title>Shared page title</title>',
        '  <style>',
        '    :root { color-scheme: light dark; }',
        '    body { margin: 0; font: 16px/1.65 system-ui, -apple-system, sans-serif; padding: clamp(24px, 5vw, 56px) 20px; }',
        '    main { max-width: 720px; margin: 0 auto; }',
        '    h1 { font-size: clamp(1.6rem, 3vw, 2.2rem); line-height: 1.25; margin: 0 0 12px; }',
        '    p.lead { opacity: 0.72; margin: 0 0 28px; }',
        '    section + section { margin-top: 28px; padding-top: 24px; border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent); }',
        '  </style>',
        '</head>',
        '<body>',
        '  <main>',
        '    <h1>Shared page title</h1>',
        '    <p class="lead">Add a concise summary of what this page covers.</p>',
        '    <section>',
        '      <h2>Overview</h2>',
        '      <p>Add your content, visuals, or links here.</p>',
        '    </section>',
        '  </main>',
        '</body>',
        '</html>',
        '',
      ].join('\n'),
    },
  },
] as const;

export function getWorkspaceTemplate(kind: string | null | undefined): WorkspaceTemplateMeta {
  return WORKSPACE_TEMPLATES.find(item => item.kind === kind) ?? WORKSPACE_TEMPLATES[0];
}

export function workspaceTemplateDownloadHref(kind: WorkspaceTemplateKind, lang: WorkspaceTemplateLang): string {
  const params = new URLSearchParams({ lang });
  if (kind !== 'project-brief') params.set('kind', kind);
  return `/api/workspace-template?${params.toString()}`;
}

export function workspaceTemplateFilename(template: WorkspaceTemplateMeta, lang: WorkspaceTemplateLang): string {
  return `${template.kind}-${lang}.${template.extension}`;
}
