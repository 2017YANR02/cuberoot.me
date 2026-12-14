import {
  getWorkspaceTemplate,
  workspaceTemplateFilename,
  type WorkspaceTemplateLang,
} from '@/lib/workspace-templates';

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lang: WorkspaceTemplateLang = params.get('lang') === 'en' ? 'en' : 'zh';
  const template = getWorkspaceTemplate(params.get('kind'));
  const filename = workspaceTemplateFilename(template, lang);
  return new Response(template.content[lang], {
    headers: {
      'Content-Type': template.contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
