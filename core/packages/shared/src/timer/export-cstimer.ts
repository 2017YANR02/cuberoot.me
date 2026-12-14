/**
 * csTimer JSON exporter — symmetric inverse of `import_cstimer.ts`.
 *
 * Builds the cstimer "Local backup → Export" shape from our flat per-event
 * solve store: one cstimer session per non-empty event. The output is
 * round-trip-compatible with `parseCstimerExport`.
 */

import type { EventId, Solve } from './types';
import { timerExportEventIds, eventInfo, isTimerCustomCube } from './types';

/** Upstream has no dedicated generator for these goals; retain our identity separately. */
export const CSTIMER_TRAINING_FALLBACKS = { cfzb: 'zbls', eocp: 'll', ollcp: 'll', l10p: 'cmll' } as const;

/** Events without their own csTimer type retain their identity in metadata.
 * Native puzzles use manual input; Sphere Cube shares the ordinary 3x3 generator. */
export const CSTIMER_EVENT_FALLBACKS = {
  'pll-chain': 'input',
  ...CSTIMER_TRAINING_FALLBACKS,
  pyraminx_duo: 'input',
  baby_fto: 'input',
  superz: 'input',
  dogic: 'input',
  octahedron4: 'input',
  dinoskewb: 'input',
  cube3dino: 'input',
  lattice: 'input',
  hyperx: 'input',
  latticex: 'input',
  masterbrilic: 'input',
  masterftov2: 'input',
  quadx: 'input',
  dinoocta: 'input',
  fto5: 'input',
  fto6: 'input',
  eto: 'input',
  radiocrystal: 'input',
  cube3skewb: 'input',
  heliskewb: 'input',
  comboctahedron: 'input',
  circoradiolarian: 'input',
  icosababyface: 'input',
  cube2heli: 'input',
  cube3heli: 'input',
  radiojewel: 'input',
  radioweb: 'input',
  radiojam: 'input',
  catscradle: 'input',
  radiocanon: 'input',
  radiolarian3: 'input',
  radiostar: 'input',
  radiogem: 'input',
  radiofathom: 'input',
  sphere: '333',
} as const;

/** csTimer stores DNS as DNF with a recoverable comment marker. */
export function encodeDnsComment(comment: string | undefined): string {
  const rest = (comment ?? '').trim();
  return rest ? `DNS ${rest}` : 'DNS';
}

/**
 * Inverse of `CSTIMER_EVENT_MAP` in import_cstimer.ts. We pick a single
 * canonical cstimer scrType per EventId (cstimer accepts our '333',
 * 'pyram' for pyra, etc.).
 */
const EVENT_TO_CSTIMER_SCRTYPE: Record<EventId, string> = {
  '222': '222',
  '333': '333',
  '444': '444',
  '555': '555',
  '666': '666',
  '777': '777',
  '333oh': '333oh',
  '333fm': '333fm',
  '333bld': '333bld',
  '333mbld': '333mbld',
  '333ni': '333ni',
  '333mr': 'mirblocks',
  sphere: CSTIMER_EVENT_FALLBACKS.sphere,
  '444bld': '444bld',
  '555bld': '555bld',
  '666bld': '666bld',
  '777bld': '777bld',
  pyra: 'pyram',
  skewb: 'skbso',
  sq1: 'sq1',
  mega: 'megamx',
  clock: 'clkwca',
  magic: 'magic',
  mmagic: 'mmagic',
  // Non-WCA puzzles — cstimer's own scrambler keys (see scramble/nonwca.ts),
  // so a round-tripped session lands on the right puzzle in real csTimer too.
  fto: 'ftoso',
  baby_fto: CSTIMER_EVENT_FALLBACKS.baby_fto,
  kilominx: 'klmso',
  gear: 'gearso',
  ivy: 'ivyso',
  redi: 'redim',
  mpyram: 'mpyrso',
  pyraminx_duo: CSTIMER_EVENT_FALLBACKS.pyraminx_duo,
  superz: CSTIMER_EVENT_FALLBACKS.superz,
  dogic: CSTIMER_EVENT_FALLBACKS.dogic,
  octahedron4: CSTIMER_EVENT_FALLBACKS.octahedron4,
  dinoskewb: CSTIMER_EVENT_FALLBACKS.dinoskewb,
  cube3dino: CSTIMER_EVENT_FALLBACKS.cube3dino,
  lattice: CSTIMER_EVENT_FALLBACKS.lattice,
  hyperx: CSTIMER_EVENT_FALLBACKS.hyperx,
  latticex: CSTIMER_EVENT_FALLBACKS.latticex,
  masterbrilic: CSTIMER_EVENT_FALLBACKS.masterbrilic,
  masterftov2: CSTIMER_EVENT_FALLBACKS.masterftov2,
  quadx: CSTIMER_EVENT_FALLBACKS.quadx,
  dinoocta: CSTIMER_EVENT_FALLBACKS.dinoocta,
  fto5: CSTIMER_EVENT_FALLBACKS.fto5,
  fto6: CSTIMER_EVENT_FALLBACKS.fto6,
  eto: CSTIMER_EVENT_FALLBACKS.eto,
  radiocrystal: CSTIMER_EVENT_FALLBACKS.radiocrystal,
  cube3skewb: CSTIMER_EVENT_FALLBACKS.cube3skewb,
  heliskewb: CSTIMER_EVENT_FALLBACKS.heliskewb,
  comboctahedron: CSTIMER_EVENT_FALLBACKS.comboctahedron,
  circoradiolarian: CSTIMER_EVENT_FALLBACKS.circoradiolarian,
  icosababyface: CSTIMER_EVENT_FALLBACKS.icosababyface,
  cube2heli: CSTIMER_EVENT_FALLBACKS.cube2heli,
  cube3heli: CSTIMER_EVENT_FALLBACKS.cube3heli,
  radiojewel: CSTIMER_EVENT_FALLBACKS.radiojewel,
  radioweb: CSTIMER_EVENT_FALLBACKS.radioweb,
  radiojam: CSTIMER_EVENT_FALLBACKS.radiojam,
  catscradle: CSTIMER_EVENT_FALLBACKS.catscradle,
  radiocanon: CSTIMER_EVENT_FALLBACKS.radiocanon,
  radiolarian3: CSTIMER_EVENT_FALLBACKS.radiolarian3,
  radiostar: CSTIMER_EVENT_FALLBACKS.radiostar,
  radiogem: CSTIMER_EVENT_FALLBACKS.radiogem,
  radiofathom: CSTIMER_EVENT_FALLBACKS.radiofathom,
  r3: 'r3',
  r4: 'r4',
  r5: 'r5',
  cross: 'cross',
  f2l: 'f2l',
  ll: 'll',
  oll: 'ollt',
  pll: 'pllt',
  'pll-chain': CSTIMER_EVENT_FALLBACKS['pll-chain'],
  'cll': 'cll',
  'ell': 'ell',
  'eocp': CSTIMER_TRAINING_FALLBACKS.eocp,
  '2gll': '2gll',
  'ollcp': CSTIMER_TRAINING_FALLBACKS.ollcp,
  'zzll': 'zzll',
  'zbls': 'zbls',
  'cfzb': CSTIMER_TRAINING_FALLBACKS.cfzb,
  'lse': 'lse',
  'l10p': CSTIMER_TRAINING_FALLBACKS.l10p,
  coll: 'collt',
  cmll: 'cmll',
  zbll: 'zbllt',
  eg1: 'eg1',
  eg2: 'eg2',
  // cstimer has no native "custom" scramble type — fall back to 333; the
  // user's hand-typed scrambles are preserved verbatim either way.
  custom: '333',
};

/**
 * Convert one of our Solves to a cstimer per-solve tuple:
 *   [[penalty, time_ms], scramble, comment, ts_seconds]
 *
 * The penalty comes FIRST and the time is in MILLISECONDS — verified against
 * upstream csTimer, which writes the tuple in lib/tdconverter.js:112-126 and
 * reads the final result as `time[0] + time[1]` in stats/stats.js:1288,
 * stats/hugestat.js:27 and tools/onlinecomp.js:294. (We previously emitted
 * `[time_cs, penalty]`, which round-tripped against our own importer but was
 * unreadable by real csTimer, and made real csTimer files import as all-zero.)
 *
 *   - DNF → penalty -1, time_ms = the recorded time (csTimer keeps it)
 *   - +2  → penalty 2000, time_ms = recorded time BEFORE the penalty
 *   - ok  → penalty 0
 *   - DNS → csTimer has no DNS code, so we emit DNF (-1) and prefix the
 *     comment with "DNS ". `parseCstimerExport` / `importCstimerJson` sniff
 *     that prefix back off. Real csTimer just shows it as a DNF with a note,
 *     which is the correct degradation (DNS scores as DNF everywhere).
 */
function solveToTuple(s: Solve): [[number, number], string, string, number] {
  const ms = Math.max(0, Math.round(s.timeMs));
  let pen: number;
  if (s.penalty === 'DNF' || s.penalty === 'DNS') pen = -1;
  else if (s.penalty === '+2') pen = 2000;
  else pen = 0;
  const comment = s.penalty === 'DNS' ? encodeDnsComment(s.comment) : (s.comment ?? '');
  return [[pen, ms], s.scramble ?? '', comment, Math.floor(s.ts / 1000)];
}

export interface TimerCstimerExportResult {
  json: string;
  solveCount: number;
  sessionCount: number;
}

/**
 * Build a cstimer-shaped JSON string from all stored solves. One cstimer
 * session per non-empty event; empty events are skipped.
 */
export function exportTimerCstimerJson(byEvent: Partial<Record<EventId, Solve[]>>): TimerCstimerExportResult {


  // Stable ordering: follow EVENTS list (WCA first, then BLD, etc.) so
  // session ids are deterministic across exports.
  const sessionsToEmit: Array<{ event: EventId; solves: Solve[] }> = [];
  for (const event of timerExportEventIds(byEvent)) {
    const arr = byEvent[event];
    if (!arr || arr.length === 0) continue;
    sessionsToEmit.push({ event, solves: arr });
  }

  const outer: Record<string, unknown> = {};
  const sessionData: Record<string, { name: string; opt: { scrType: string }; rank: number; cuberootEvent?: EventId }> = {};

  let totalSolves = 0;
  sessionsToEmit.forEach((entry, idx) => {
    const sid = String(idx + 1);
    const tuples = entry.solves.map(solveToTuple);
    outer['session' + sid] = JSON.stringify(tuples);
    const info = eventInfo(entry.event);
    sessionData[sid] = {
      name: info.nameEn,
      opt: { scrType: isTimerCustomCube(entry.event) ? 'input' : EVENT_TO_CSTIMER_SCRTYPE[entry.event] },
      rank: idx + 1,
      ...(isTimerCustomCube(entry.event) || Object.prototype.hasOwnProperty.call(CSTIMER_EVENT_FALLBACKS, entry.event) ? { cuberootEvent: entry.event } : {}),
    };
    totalSolves += entry.solves.length;
  });

  outer['properties'] = {
    sessionData: JSON.stringify(sessionData),
  };

  return {
    json: JSON.stringify(outer),
    solveCount: totalSolves,
    sessionCount: sessionsToEmit.length,
  };
}
