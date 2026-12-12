/** Keep previously shared handbook and contract links on the matching sidebar item. */
export function workspaceSection(section: string | null, view: string | null) {
  if (section === 'onboarding' && view === 'contracts') return 'contracts';
  if (section === 'onboarding' || section === 'offboarding') return 'sop';
  return section ?? 'mine';
}
