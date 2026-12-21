import { activeWorkPeriod, isPlanningDate, shiftWorkDate, type WorkCalendarData, type WorkCalendarMember } from '@cuberoot/shared/workspace-planning';
import { workspaceApi } from './WorkspaceHost';

type ReportCalendar = Omit<WorkCalendarData, 'members'> & {
  members: (WorkCalendarMember & { memberId: number | null })[];
};

export async function loadReportHours(date: string, memberId: number | undefined, signal: AbortSignal) {
  if (!isPlanningDate(date)) return;
  const to = shiftWorkDate(date, 1);
  const data = await workspaceApi<ReportCalendar>(`work-calendar?from=${date}&to=${to}`, undefined, signal);
  // Reports use workspace member IDs, while calendar periods belong to app users.
  const userId = memberId === undefined ? data.me : data.members.find(m => m.memberId === memberId)?.userId;
  if (userId == null) return;
  const period = activeWorkPeriod(data.periods, userId, date);
  if (!period) return;
  const override = data.exceptions.find(e => e.periodId === period.id && e.date === date);
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const slots = [...(override?.slots ?? period.slots.filter(s => s.weekday === weekday))]
    .sort((a, b) => a.startHour - b.startHour);
  // The report has only one range. Don't count breaks as worked hours.
  if (!slots.length || slots.some((s, i) => i > 0 && s.startHour !== slots[i - 1].endHour)) return;
  return { startHour: slots[0].startHour, endHour: slots[slots.length - 1].endHour };
}
