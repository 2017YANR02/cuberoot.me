import { apiUrl } from '@/lib/api-base';
import { authHeaders, handleApi } from '@/lib/admin-api';
import { sessionFetch } from '@/lib/session-fetch';

export interface WcaTeam { id: number; name: string }
export interface WcaTeamsResponse {
  teams: WcaTeam[];
  assignments: Array<{ wcaId: string; teamId: number }>;
}
export async function listWcaTeams(ids: string[]): Promise<WcaTeamsResponse> {
  const params = new URLSearchParams({ persons: ids.join(','), v: '1' });
  return handleApi(await sessionFetch(apiUrl('/v1/wca/teams?' + params), { cache: 'no-store' }));
}

/** Psych sheets need only the selected team's WCA IDs, not the entire
 * competition's assignments or a fresh team catalogue with every page. */
export async function fetchTeamMemberIds(team: string, signal: AbortSignal): Promise<Set<string>> {
  const members = new Set<string>();
  for (let page = 1; ; page++) {
    signal.throwIfAborted();
    const params = new URLSearchParams({ team, page: String(page), size: '200' });
    const response = await sessionFetch(apiUrl('/v1/wca/persons-directory?' + params), { signal, cache: 'no-store' });
    const data = await handleApi<{
      team: string; page: number; size: number; total: number; rows: Array<{ wcaId: string }>;
    }>(response);
    if (data.team !== team || data.page !== page || !(data.size > 0) || !(data.total >= 0)) {
      throw new Error('Unexpected team member page');
    }
    for (const row of data.rows) members.add(row.wcaId);
    if (page * data.size >= data.total) return members;
    if (!data.rows.length) throw new Error('Incomplete team member page');
  }
}

export async function saveWcaTeams(wcaId: string, names: string[]): Promise<{ teams: WcaTeam[] }> {
  return handleApi(await sessionFetch(apiUrl('/v1/wca/teams/' + encodeURIComponent(wcaId)), {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify({ names }),
  }));
}

export async function addWcaTeamMember(teamId: number, person: { wcaId: string } | { name: string }): Promise<{
  member: { memberId: number; teamId: number; wcaId: string | null; name: string };
}> {
  return handleApi(await sessionFetch(apiUrl('/v1/wca/teams/members'), {
    method: 'POST', headers: authHeaders(), body: JSON.stringify({ teamId, ...person }),
  }));
}
