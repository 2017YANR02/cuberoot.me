const templates = {
  zh: '# 项目简报\n\n项目名称：\n负责人：\n交付日期：\n\n## 目标与验收标准\n\n## 里程碑\n\n| 工作项 | 负责人 | 截止日期 | 状态 |\n| --- | --- | --- | --- |\n| | | | |\n\n## 风险与待决事项\n\n## 交付物与协作文档\n',
  en: '# Project brief\n\nProject name:\nOwner:\nDue date:\n\n## Goals and acceptance criteria\n\n## Milestones\n\n| Task | Owner | Due date | Status |\n| --- | --- | --- | --- |\n| | | | |\n\n## Risks and open decisions\n\n## Deliverables and documents\n',
};
export function GET(request: Request) {
  const lang = new URL(request.url).searchParams.get('lang') === 'en' ? 'en' : 'zh';
  return new Response(templates[lang], { headers: {
    'Content-Type': 'text/markdown; charset=utf-8',
    'Content-Disposition': 'attachment; filename="project-brief-' + lang + '.md"',
  } });
}
