import { authHeaders, handleApi } from '@/lib/admin-api';
import { apiUrl } from '@/lib/api-base';
import { sessionFetch } from '@/lib/session-fetch';
import { dayBounds, workSummary, type ReportInterval } from '@/lib/team-activity';

async function loadReports(from: string, signal: AbortSignal) {
  const reports: ReportInterval[] = [];
  // The reports endpoint already filters by access and orders by descending work date.
  for (let page = 1; ; page++) {
    const response = await sessionFetch(apiUrl('/v1/workspace/reports?page=' + page), {
      headers: authHeaders(false), cache: 'no-store', signal,
    });
    const batch = await handleApi<{ reports: ReportInterval[]; hasMore: boolean }>(response);
    reports.push(...batch.reports);
    if (!batch.hasMore || !batch.reports.length || batch.reports.at(-1)!.workDate < from) break;
  }
  return reports;
}

export async function loadTeamWorkHours(days: number, signal: AbortSignal) {
  const { from, to } = dayBounds(days);
  const [reports, session] = await Promise.all([
    loadReports(from, signal),
    sessionFetch(apiUrl('/v1/workspace/session'), {
      headers: authHeaders(false), cache: 'no-store', signal,
    }).then(handleApi<{ employee: { id: number } }>),
  ]);
  return workSummary([], reports, from, to).map(row => ({
    name: row.name,
    hours: row.days ? row.total : null,
    isCurrent: row.id === session.employee.id,
  }));
}
