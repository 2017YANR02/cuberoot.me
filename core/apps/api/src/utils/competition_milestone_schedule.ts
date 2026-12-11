import { fetchCubingJson, type CubingCompetition } from '@cuberoot/shared/cubing-live';
import type { CompetitionRegistration } from '@cuberoot/shared/competition-notifications';
import { cubingHttp } from './cubing_source.js';

function organizerAlias(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  return /^https?:\/\/(?:www\.)?(?:cubing\.com|cubingchina\.com)\/competition\/([\w-]+)(?:[/?#]|$)/i.exec(value)?.[1] ?? null;
}

async function firstScheduleActivity(id: string): Promise<string | null> {
  const response = await fetch(`https://www.worldcubeassociation.org/api/v0/competitions/${encodeURIComponent(id)}/wcif/public`, {
    headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000), redirect: 'error',
  });
  if (!response.ok) throw new Error(`Competition schedule HTTP ${response.status}`);
  const wcif = await response.json() as { id: string; schedule?: { venues?: { rooms: { activities: { startTime: string }[] }[] }[] } };
  if (wcif.id !== id) throw new Error('Invalid schedule identity');
  const times = wcif.schedule?.venues?.flatMap(v => v.rooms.flatMap(r => r.activities.map(a => Date.parse(a.startTime))))
    .filter(Number.isFinite) ?? [];
  return times.length ? new Date(Math.min(...times)).toISOString() : null;
}

export async function addCompetitionMilestones(comp: CompetitionRegistration, official: Record<string, unknown>, requested?: string) {
  if (comp.cancelled_at) return;
  const alias = organizerAlias(official.external_registration_page) ?? organizerAlias(official.website);
  if (alias) {
    const source = await fetchCubingJson<CubingCompetition & { firstScheduleStartTime?: string | null }>(alias, '', undefined, cubingHttp.liveRequest);
    if (source.wcaCompetitionId !== comp.id) throw new Error('Invalid organizer competition identity');
    if (source.status === 'cancelled') {
      comp.cancelled_at = new Date().toISOString();
      return;
    }
    comp.start = source.firstScheduleStartTime;
    comp.registration_open = source.tba ? null : source.registrationStartTime;
    comp.registration_close = source.tba ? null : source.registrationEndTime;
    if (!source.tba) {
      comp.withdraw = source.cancellationEndTime;
      comp.reopen = source.registrationReopenTime;
      const now = Date.now();
      const reopen = Date.parse(comp.reopen ?? '');
      const close = Date.parse(comp.registration_close ?? '');
      comp.paused = now >= Date.parse(comp.registration_open ?? '') && now < reopen && reopen < close
        && (source.hasBeenFull === true || now >= Date.parse(comp.withdraw ?? ''));
    }
  }
  // Date-only WCA records identify candidates. Only a published activity provides a start time.
  const day = Date.parse(String(official.start_date) + 'T00:00:00Z');
  if (!comp.start && (requested === 'comp_start' || (!requested && Math.abs(day - Date.now()) < 3 * 86_400_000))) {
    try { comp.start = await firstScheduleActivity(comp.id); }
    catch (error) {
      if (requested) throw error;
      comp.scheduleUnavailable = true;
      console.warn('[competition-notifications] activity schedule unavailable:', comp.id);
    }
  }
}
