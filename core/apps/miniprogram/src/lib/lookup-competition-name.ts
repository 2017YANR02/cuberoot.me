import { localizeCompName } from '@cuberoot/shared/comp-localize';
import { publicQuery } from './public-query';

let names: ReadonlyMap<string, string> | undefined;

// Load alongside the records/profile. An unavailable translation must not fail the query.
export async function loadLookupNames(zh: boolean): Promise<void> {
  if (!zh || names) return;
  try {
    const entries = await publicQuery<Record<string, string>>('/stats/comp_names_zh.json', 3000);
    names = new Map(Object.entries(entries)
      .filter(([, value]) => typeof value === 'string' && value.trim())
      .map(([key, value]) => [key.trim(), value.trim()]));
  } catch { /* Retry on the next lookup. */ }
}

export function lookupCompetitionName(
  id: string, name: string | undefined, zh: boolean, date?: string, explicitNameZh?: string | null,
): string {
  // Older snapshots can still contain only a WCA ID. Preserve the ID for championship rules.
  const title = name?.trim() && name.trim() !== id ? name.trim() : id
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2');
  return localizeCompName(id, title, zh, {
    date, explicitNameZh, resolveNameZh: key => names?.get(key) ?? '',
  });
}
