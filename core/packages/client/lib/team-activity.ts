// Git wall-clock dates include the author's offset. Work reports use the entered local work date.
export type CommitFact = { hash: string; authorId: string; name: string; date: string; title: string; bot: boolean };
export type CommitSnapshot = { asOf: string; revision: string; shallow: boolean; commits: CommitFact[] };
export type Contributor = { id: string; name: string; count: number; activeDays: number; hours: number[]; daily: Record<string,number>; latest: CommitFact[] };
export function dayBounds(days: number, now = new Date()) {
  return { from: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days + 1)).toISOString().slice(0,10), to: now.toISOString().slice(0,10) };
}
export function contributions(snapshot: CommitSnapshot, from: string, to: string) {
  const authors = new Map<string, Contributor>();
  let automated = 0;
  for (const commit of snapshot.commits) {
    const date = commit.date.slice(0,10);
    if (date < from || date > to) continue;
    if (commit.bot) { automated++; continue; }
    let person = authors.get(commit.authorId);
    if (!person) {
      person = { id: commit.authorId, name: commit.name, count: 0, activeDays: 0, hours: Array(24).fill(0), latest: [], daily: {} };
      authors.set(commit.authorId, person);
    }
    person.count++; person.hours[Number(commit.date.slice(11,13))]++;
    if (!person.daily[date]) person.activeDays++;
    person.daily[date] = (person.daily[date] ?? 0)+1;
    if (person.latest.length < 6) person.latest.push(commit);
  }
  const people: Contributor[] = Array.from(authors.values());
  people.sort((a,b) => b.count-a.count || a.name.localeCompare(b.name));
  return { from, to, people, automated, asOf: snapshot.asOf, revision: snapshot.revision, shallow: snapshot.shallow };
}
export type Member = { id: number; name: string; active: boolean };
export type ReportInterval = { id: string; memberId: number; name: string; status: string; workDate: string; startHour?: number | null; endHour?: number | null };
export function workSummary(members: Member[], reports: ReportInterval[], from: string, to: string) {
  const rows = new Map<number, { id: number; name: string; dates: Map<string, Set<number>>; missing: number }>();
  function member(id: number, name: string) {
    let row = rows.get(id);
    if (!row) { row = { id, name, dates: new Map(), missing: 0 }; rows.set(id,row); }
    return row;
  }
  for (const item of members) if (item.active) member(item.id,item.name);
  const seen = new Set<string>();
  for (const r of reports) {
    if (r.status !== 'submitted' || r.workDate < from || r.workDate > to || seen.has(r.id)) continue;
    seen.add(r.id);
    const row = member(r.memberId,r.name), start = r.startHour, end = r.endHour;
    if (start == null || end == null || !Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 24 || start >= end) { row.missing++; continue; }
    const hours = row.dates.get(r.workDate) ?? new Set<number>();
    for (let h=start; h<end; h++) hours.add(h);
    row.dates.set(r.workDate,hours);
  }
  return Array.from(rows.values(), row => {
    const hours = Array<number>(24).fill(0);
    for (const day of row.dates.values()) for (const hour of day) hours[hour]++;
    const total = hours.reduce((n,h) => n+h,0), daytime = hours.slice(8,20).reduce((n,h) => n+h,0);
    return { id: row.id, name: row.name, days: row.dates.size, total, daytime, night: total-daytime, missing: row.missing, hours };
  }).sort((a,b) => b.total-a.total || a.name.localeCompare(b.name));
}
