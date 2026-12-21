import type { ReconSolve } from '@cuberoot/shared/types';

export const RECON_BADGE_MIN = 10;
export type ReconRole = 'reconer' | 'solver';

export function publicRecon(s: ReconSolve) {
  return (!s.visibility || s.visibility === 'public') && s.recordType !== 'timing';
}

export function reconRoles(s: ReconSolve, id: string) {
  return {
    reconer: s.reconerId === id,
    solver: s.personId === id || !!s.coPersons?.some(c => c.id === id),
  };
}

export function rankedReconsHref(id: string, role: ReconRole) {
  return `/recon/person/${encodeURIComponent(id)}?role=${role}&ranked=true`;
}

export function rankPeople(rows: ReconSolve[], role: ReconRole) {
  const people = new Map<string, { id?: string; count: number; names: Map<string, number> }>();
  for (const s of rows) {
    const credits = role === 'reconer' ? [{ id: s.reconerId, name: s.reconer }]
      : [{ id: s.personId, name: s.person }, ...(s.coPersons ?? [])];
    const seen = new Set<string>();
    for (const { id, name } of credits) {
      const label = name?.trim();
      if (!label || /^(anonymous|unknown|匿名|未知)$/i.test(label)) continue;
      const key = id || 'name:' + label.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const person = people.get(key) ?? { id, count: 0, names: new Map<string, number>() };
      person.count++;
      person.names.set(label, (person.names.get(label) ?? 0) + 1);
      people.set(key, person);
    }
  }
  let rank = 0;
  return Array.from(people, ([key, { id, count, names }]) => ({
    key, id, count, name: [...names].sort((a, b) => b[1] - a[1])[0][0],
  })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((person, i, sorted) => {
      if (person.count !== sorted[i - 1]?.count) rank = i + 1;
      return { ...person, rank };
    });
}
