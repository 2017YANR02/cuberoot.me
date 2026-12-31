// Share the existing per-event scan with compute_all. This stores input digests
// and a small set of candidates, never a second copy of the results database.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { EVENTS_ENTRIES } from './events.js';
import { calcDays } from './format_date.js';
import type { StatJson, StatPanel, StatSection } from './statistic.js';
import { readJsonFile, type StatsBuildManifest, type StatsBuildPlan } from './stats_build_manifest.js';

interface Round {
  pid: string;
  countryId: string;
  best: number;
  average: number;
  attempts: (number | null)[];
  firstAttempt: number | null;
  compId: string;
  compDate: string;
  roundTypeId: string;
}
export interface CompetitionDates { name: string; end: string | null }
export interface EventInputs {
  metrics: string;
  newcomer: string;
  debutPeople: string[] | null;
  wait: string;
  // The top 100 distinct people by PR gap in each event, including all ties.
  candidates: [string, number][] | null;
}
type InputsByEvent = Record<string, EventInputs>;
export interface EventCache { inputs: InputsByEvent; checksum: string }

export function sealEvents(inputs: InputsByEvent): EventCache {
  return { inputs, checksum: createHash('sha256').update(JSON.stringify(inputs)).digest('hex') };
}

export function verifiedEvents(cache?: EventCache) {
  if (cache?.inputs && cache.checksum === sealEvents(cache.inputs).checksum &&
      EVENTS_ENTRIES.every(([id]) => cache.inputs[id])) return cache.inputs;
}

const LIMIT = 100;
function leaders(entries: [string, number][]) {
  entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const cutoff = entries[LIMIT - 1]?.[1] ?? 1;
  return entries.filter(([, gap]) => gap >= cutoff);
}

interface PersonalBest { value: number; end: number }
interface Progress { single?: PersonalBest; average?: PersonalBest; gap: number }

// The query orders by start date, end date, then competition. Consecutive
// improvements at the same competition update the PB but cannot add a positive
// gap. Keep the largest gap per person solely to prune the final SQL window.
export function waitLeaders(event: string, rows: readonly Round[], people: ReadonlyMap<string, string>,
  competitions: ReadonlyMap<string, CompetitionDates>): EventInputs['candidates'] {
  const state = new Map<string, Progress>();
  const averages = event !== '333mbf' && event !== '333mbo';
  // The existing scan orders same-day competitions by id. Sort only
  // competition spans so the SQL end-date tiebreaker is respected.
  const spans = [];
  for (let i = 0; i < rows.length;) {
    const from = i, { compId, compDate } = rows[i];
    while (i < rows.length && rows[i].compId === compId) i++;
    const start = Date.parse(compDate) / 86400000;
    const end = Date.parse(competitions.get(compId)?.end ?? '') / 86400000;
    if (!Number.isInteger(start) || !Number.isInteger(end) || end < start) return null;
    spans.push({ from, to: i, start, end });
  }
  spans.sort((a, b) => a.start - b.start || a.end - b.end);
  for (const { from, to, start, end } of spans) {
    for (let i = from; i < to; i++) {
      const row = rows[i];
      if (!people.has(row.pid)) continue;
      let p = state.get(row.pid);
      if (!p) { p = { gap: 0 }; state.set(row.pid, p); }
      if (row.best > 0 && (!p.single || row.best < p.single.value)) {
        if (p.single) p.gap = Math.max(p.gap, start - p.single.end);
        p.single = { value: row.best, end };
      }
      if (averages && row.average > 0 && (!p.average || row.average < p.average.value)) {
        if (p.average) p.gap = Math.max(p.gap, start - p.average.end);
        p.average = { value: row.average, end };
      }
    }
  }
  const entries: [string, number][] = [];
  for (const [id, p] of state) if (p.gap > 0) entries.push([id, p.gap]);
  const top = leaders(entries);
  return top.length <= 1000 ? top : null;
}

// A debut can enter the final top ten or set a record on its day only if
// fewer than ten earlier people are certainly faster. For a first solve or
// average the SQL may choose among several eligible rounds. Compare the new
// person's fastest possibility to the earlier people's *slowest* possibilities.
// This deliberately retains ties, ambiguous rounds and early record holders.
interface DebutRange {
  best: number;
  fastestAverage: number;
  slowestAverage: number;
  fastestFirst: number;
  slowestFirst: number;
}

class DebutCandidates {
  private day = '';
  private readonly today = new Map<string, DebutRange>();
  private readonly singles: number[] = [];
  private readonly averages: number[] = [];
  private readonly firstSolves: number[] = [];
  private readonly ids: string[] = [];

  add(row: Round) {
    if (row.compDate !== this.day) {
      this.flush();
      this.day = row.compDate;
    }
    let range = this.today.get(row.pid);
    if (!range) {
      range = { best: Infinity, fastestAverage: Infinity, slowestAverage: 0, fastestFirst: Infinity, slowestFirst: 0 };
      this.today.set(row.pid, range);
    }
    if (row.best > 0) range.best = Math.min(range.best, row.best);
    if (row.average > 0) {
      range.fastestAverage = Math.min(range.fastestAverage, row.average);
      range.slowestAverage = Math.max(range.slowestAverage, row.average);
    }
    if (row.firstAttempt !== null && row.firstAttempt > 0) {
      range.fastestFirst = Math.min(range.fastestFirst, row.firstAttempt);
      range.slowestFirst = Math.max(range.slowestFirst, row.firstAttempt);
    }
  }

  private consider(top: number[], fastest: number, slowest: number) {
    if (fastest === Infinity || (top.length === 10 && fastest > top[9])) return false;
    if (top.length < 10 || slowest < top[9]) {
      top.push(slowest);
      top.sort((a, b) => a - b);
      if (top.length > 10) top.pop();
    }
    return true;
  }

  private flush() {
    for (const [id, range] of this.today) {
      // Update all three cutoffs even if this person already qualified.
      const single = this.consider(this.singles, range.best, range.best);
      const avg = this.consider(this.averages, range.fastestAverage, range.slowestAverage);
      const first = this.consider(this.firstSolves, range.fastestFirst, range.slowestFirst);
      if (single || avg || first) this.ids.push(id);
    }
    this.today.clear();
  }

  finish() {
    this.flush();
    return this.ids.length <= 1000 ? this.ids.sort() : null;
  }
}

export function newcomerPeople(events: InputsByEvent, changed: string[]) {
  const ids = new Set<string>();
  for (const id of changed) {
    const people = events[id]?.debutPeople;
    if (!Array.isArray(people) || !people.every(pid => typeof pid === 'string' && pid)) return null;
    for (const pid of people) ids.add(pid);
  }
  return ids.size > 0 && ids.size <= 5000 ? [...ids] : null;
}

// Each event is read once by wca_stats_extra_build in chronological order.
// Collapse the arbitrary order of rows *inside* one competition before hashing.
// The first day can include multiple competitions and multiple rounds.
export function eventInputs(event: string, rows: readonly Round[], people: ReadonlyMap<string, string>,
  competitions: ReadonlyMap<string, CompetitionDates>, previous?: EventInputs): EventInputs {
  const metrics = createHash('sha256'), newcomer = createHash('sha256'), wait = createHash('sha256');
  const firstDay = new Map<string, string>();
  const debuts = new DebutCandidates();
  for (let i = 0; i < rows.length;) {
    const { compId, compDate } = rows[i];
    const comp = competitions.get(compId)!;
    const header = [compId, compDate, comp.name];
    const all: string[] = [], first: string[] = [], prs: string[] = [];
    while (i < rows.length && rows[i].compId === compId) {
      const r = rows[i++], name = people.get(r.pid);
      if (name === undefined) continue; // all three outputs join current persons
      if (!firstDay.has(r.pid)) firstDay.set(r.pid, compDate);
      const debut = firstDay.get(r.pid) === compDate;
      const valid = r.best > 0 || r.average > 0;
      if (!valid && !debut) continue;
      const data = [r.pid, name, r.countryId, r.best, r.average, r.attempts];
      if (valid) {
        all.push(JSON.stringify(data));
        prs.push(JSON.stringify([r.pid, r.best, r.average]));
      }
      if (debut) {
        debuts.add(r);
        first.push(JSON.stringify([...data, r.roundTypeId, r.firstAttempt]));
      }
    }
    if (all.length) metrics.update(JSON.stringify([header, all.sort()]));
    if (first.length) newcomer.update(JSON.stringify([header, first.sort()]));
    if (prs.length) wait.update(JSON.stringify([compId, compDate, comp.end, prs.sort()]));
  }
  const key = wait.digest('hex');
  const candidates = previous?.wait === key && validCandidates(previous.candidates)
    ? previous.candidates : waitLeaders(event, rows, people, competitions);
  return { metrics: metrics.digest('hex'), newcomer: newcomer.digest('hex'), debutPeople: debuts.finish(), wait: key, candidates };
}

function validCandidates(items: EventInputs['candidates']): items is [string, number][] {
  return Array.isArray(items) && items.length <= 1000 && items.every(item =>
    Array.isArray(item) && typeof item[0] === 'string' && item[0].length > 0 && Number.isSafeInteger(item[1]) && item[1] > 0);
}

// An excluded person has at least 100 strictly larger gaps ahead of them.
// Retaining every tie lets MySQL apply the original name collation and LIMIT.
export function waitPeople(events: InputsByEvent): string[] | null {
  const best = new Map<string, number>();
  for (const { candidates } of Object.values(events)) {
    if (!validCandidates(candidates)) return null;
    for (const [pid, gap] of candidates) best.set(pid, Math.max(best.get(pid) ?? 0, gap));
  }
  const ids = leaders([...best]).map(([pid]) => pid);
  return ids.length && ids.length <= 1000 ? ids : null;
}

export function currentPlan() {
  if (process.env.STATS_FILTER?.trim() || !process.env.STATS_BUILD_PLAN) return null;
  const plan = readJsonFile<StatsBuildPlan>(process.env.STATS_BUILD_PLAN);
  if (plan?.schema !== 1 || !/^[a-f0-9]{64}$/.test(plan.codeFingerprint) ||
      plan.codeFingerprint !== process.env.STATS_BUILD_CODE) return null;
  const events = verifiedEvents(plan.events);
  return events ? { events, codeFingerprint: plan.codeFingerprint } : null;
}

export interface PreviousSections { output: StatJson; unchanged: Set<string> }
export function previousSections(id: 'wr_newcomer' | 'wr_metric', plan = currentPlan()): PreviousSections | undefined {
  const path = process.env.STATS_MANIFEST_PATH;
  if (!path || !plan?.events) return;
  const old = readJsonFile<StatsBuildManifest>(path);
  if (!old?.complete || old.schema !== 1 || !old.events || old.codeFingerprint !== plan.codeFingerprint) return;
  const previous = verifiedEvents(old.events);
  if (!previous) return;
  const key = id === 'wr_metric' ? 'metrics' : 'newcomer';
  const unchanged = new Set(Object.entries(plan.events)
    .filter(([event, data]) => !!data[key] && data[key] === previous[event]?.[key]).map(([event]) => event));
  if (!unchanged.size) return;
  try {
    const bytes = readFileSync(join(dirname(path), id + '.json'));
    if (createHash('sha256').update(bytes).digest('hex') !== old.stats[id]?.output) return;
    const output: StatJson = JSON.parse(bytes.toString());
    if (output.id === id && Array.isArray(output.metricPanels)) return { output, unchanged };
  } catch { /* Missing or damaged result: use the original queries. */ }
}

export function hasBothPanels(panels?: StatPanel[]): panels is StatPanel[] {
  return !!panels && ['ranking', 'history'].every(kind => panels.some(p => p.id === kind && Array.isArray(p.sections)));
}

// Only the newest record is still accruing days. Recompute it at render time,
// including when a new UTC day has started since the cached snapshot.
export function previousSection(panels: StatPanel[], kind: 'history' | 'ranking', title: string): StatSection | undefined {
  const section = panels.find(p => p.id === kind)?.sections.find(s => s.title === title);
  if (!section || kind === 'ranking' || !section.rows.length) return section;
  const [latest, ...past] = section.rows;
  const row = [...latest];
  row[2] = calcDays(row[4], null);
  return { ...section, rows: [row, ...past] };
}
