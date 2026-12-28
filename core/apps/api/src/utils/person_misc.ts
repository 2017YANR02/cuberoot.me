import {peerWindow} from '@cuberoot/shared/site-assistant';
import { query as run, type QueryRunner } from '../db/connection.js';
import { calculatePersonalRecordStreak } from '@cuberoot/shared/pr-streak';

// Keep the page's historical participation definition. The ranking import
// and the complete round history have different inclusion rules.
export async function loadPersonMisc(wcaId:string, year?:number, rank?:number, query:QueryRunner=run) {
  const dateFilter = year ? ' AND comp_date >= ? AND comp_date < ?' : '';
  const params = year ? [wcaId, year+'-01-01', (year+1)+'-01-01'] : [wcaId];
  const scope = {wcaId, ...(year ? {year} : {}), ...(rank ? {rank} : {})};
  const [compRows, streakRows] = await Promise.all([
    query<{ comp_id: string }>(
      `SELECT DISTINCT comp_id FROM wca_results_flat WHERE wca_id = ?${dateFilter}`,
      params,
    ),
    query<{ comp_id: string; comp_date: string; event_id: string; best: number; average: number }>(
      `SELECT comp_id, comp_date, event_id, best, average
         FROM wca_person_results
        WHERE wca_id = ?${dateFilter}
        ORDER BY comp_date, comp_id, event_id, round_type_id`,
      params,
    ),
  ]);
  const streakIds = calculatePersonalRecordStreak(streakRows.map(row => ({
    competitionId: row.comp_id,
    competitionDate: row.comp_date,
    eventId: row.event_id,
    single: Number(row.best),
    average: Number(row.average),
  })));
  const streakCompIds = [...new Set([...streakIds.current, ...streakIds.longest])];
  const streakCompRows = streakCompIds.length
    ? await query<{ id: string; name: string; start_date: string | null }>(
        `SELECT id, name, start_date FROM wca_competitions
          WHERE id IN (${streakCompIds.map(() => '?').join(',')})`,
        streakCompIds,
      )
    : [];
  const streakCompById = new Map(streakCompRows.map(row => [row.id, row]));
  const streakDetails = (ids: string[]) => ids.map(compId => {
    const row = streakCompById.get(compId);
    return { compId, name: row?.name ?? compId, date: row?.start_date ?? null };
  });
  const recordStreak = {
    current: streakDetails(streakIds.current),
    longest: streakDetails(streakIds.longest),
  };
  const compIds = compRows.map(r => r.comp_id);
  if (compIds.length === 0) {
    // A missing import is not a verified zero. The unfiltered subject must exist.
    const [ready] = await query<{present:boolean}>(`SELECT EXISTS(SELECT 1 FROM wca_results_flat WHERE wca_id = ?) AS present`,[wcaId]);
    if (!ready?.present) {
      const [known] = await query<{ready:boolean}>(`SELECT EXISTS(SELECT 1 FROM wca_results_flat)
        AND EXISTS(SELECT 1 FROM wca_persons WHERE wca_id = ?) AS ready`,[wcaId]);
      if(!known?.ready)return null;
    }
    return { ...scope, myComps: 0, totalMet: 0, closest: [], distribution: [], recordStreak };
  }

  const placeholders = compIds.map(() => '?').join(',');
  const rows = await query<{ wca_id: string; shared: number }>(
    `SELECT wca_id, COUNT(DISTINCT comp_id)::int AS shared
       FROM wca_results_flat
      WHERE comp_id IN (${placeholders})
      GROUP BY wca_id`,
    compIds,
  );

  const others=rows.filter(r=>r.wca_id!==wcaId).map(r=>({wcaId:r.wca_id,shared:Number(r.shared)}));
  const {top,distribution}=peerWindow(others,rank);
  let info = new Map<string, { name: string; iso2: string | null }>();
  if (top.length) {
    const nrows = await query<{ wca_id: string; name: string; iso2: string | null }>(
      `SELECT p.wca_id, p.name, co.iso2
         FROM wca_persons p
         LEFT JOIN wca_countries co ON co.id = p.country_id
        WHERE p.wca_id IN (${top.map(() => '?').join(',')})`,
      top.map(t => t.wcaId),
    );
    info = new Map(nrows.map(n => [n.wca_id, { name: n.name, iso2: n.iso2 }]));
  }
  const closest = top.map(t => {
    const i = info.get(t.wcaId);
    return { ...t, name: i?.name ?? t.wcaId, iso2: i?.iso2 ?? null };
  });
  return { ...scope, myComps: compIds.length, totalMet: others.length, closest, distribution, recordStreak };
}
