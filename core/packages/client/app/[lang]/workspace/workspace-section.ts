export const WORKSPACE_SECTION_LABELS = {
  hub: ['控制台', 'Console'],
  sop: ['开发规范', 'Development standards'],
  mine: ['我的', 'Mine'],
  meetings: ['会议纪要', 'Meeting minutes'],
  communication: ['协作', 'Collaboration'],
  contracts: ['合同', 'Contracts'],
  tasks: ['项目任务', 'Project tasks'],
  reviews: ['待办审核', 'Pending reviews'],
  checklists: ['清单', 'Checklists'],
  schedule: ['总排期', 'Schedule'],
  'work-calendar': ['日历', 'Calendar'],
  members: ['成员', 'Members'],
  detail: ['工作记录', 'Work report'],
} as const;

/** Keep previously shared handbook and contract links on the matching sidebar item. */
export function workspaceSection(section: string | null, view: string | null) {
  if (section === 'onboarding' && view === 'contracts') return 'contracts';
  if (section === 'onboarding' || section === 'offboarding') return 'sop';
  return section ?? 'mine';
}
