/**
 * Per-session csTimer JSON parser.
 *
 * Returns one entry per detected `sessionN` with its mapped EventId, the
 * session's display name, and parsed Solves. Different from
 * `importCstimerJson` (in `import_export.ts`) which collapses everything into
 * a single `byEvent` map; this preserves session boundaries so the UI can
 * offer per-session Append/Replace.
 *
 * Tolerant: malformed entries are skipped, never thrown.
 */

import { isTimerCustomCube, type EventId, type Solve } from './types';
import { CSTIMER_EVENT_FALLBACKS } from './export-cstimer';
const newId = () => globalThis.crypto.randomUUID();
import type { TimerImportSession } from './import-timer';

interface CstimerSessionMeta {
  name?: string | number;
  cuberootEvent?: string;
  opt?: { scrType?: string };
  rank?: number;
  scrType?: string; // older schemas
}

/** cstimer scrType → our EventId. Synonyms collapsed; unknown → '333'. */
const CSTIMER_EVENT_MAP: Record<string, EventId> = {
  '222': '222', '2': '222', '22': '222',
  '333': '333', '3': '333', '33': '333',
  '444': '444', '4': '444', '44': '444',
  '555': '555', '5': '555', '55': '555',
  '666': '666', '6': '666', '66': '666',
  '777': '777', '7': '777', '77': '777',
  '333oh': '333oh', '3oh': '333oh', 'oh': '333oh',
  '333fm': '333fm', '3fm': '333fm', 'fm': '333fm', 'fmc': '333fm',
  '333bld': '333bld', '3bld': '333bld', 'bld': '333bld', '333ble': '333bld',
  '333mbld': '333mbld', '3mbld': '333mbld', 'mbld': '333mbld', 'mbo': '333mbld',
  '333ni': '333ni', '3ni': '333ni', 'ni': '333ni',
  '333mr': '333mr', 'mirror': '333mr', 'mirrorblocks': '333mr', 'mirblocks': '333mr',
  'sphere': 'sphere', 'spherecube': 'sphere', '球形魔方': 'sphere', '球形三阶': 'sphere',
  '444bld': '444bld', '4bld': '444bld', '4ni': '444bld',
  '555bld': '555bld', '5bld': '555bld', '5ni': '555bld',
  '666bld': '666bld', '6bld': '666bld',
  '777bld': '777bld', '7bld': '777bld',
  'pyram': 'pyra', 'pyra': 'pyra', 'pyraminx': 'pyra',
  'skewb': 'skewb', 'skbso': 'skewb',
  'sq1': 'sq1', 'sqr1': 'sq1', 'square1': 'sq1', 'sq1h': 'sq1', 'sq1a': 'sq1',
  'mega': 'mega', 'megamx': 'mega', 'megaminx': 'mega', 'minx2g': 'mega', 'mgmp': 'mega',
  'clock': 'clock', 'clkwca': 'clock',
  'r3': 'r3', '234': 'r3', '23rl': 'r3', '234relay': 'r3', 'relayw': 'r3',
  'r4': 'r4', '2345': 'r4', '2345relay': 'r4',
  'r5': 'r5', '23456': 'r5', '23456relay': 'r5',
  'cross': 'cross', 'crs': 'cross',
  'f2l': 'f2l', 'edges': 'f2l',
  'll': 'll',
  'pll': 'pll', 'pllt': 'pll',
  'oll': 'oll', 'ollt': 'oll',
  'coll': 'coll', 'collt': 'coll',
  'cll': 'cll',
  'ell': 'ell',
  'eocp': 'eocp',
  '2gll': '2gll',
  'ollcp': 'ollcp',
  'zzll': 'zzll',
  'zbls': 'zbls',
  'lse': 'lse',
  'l10p': 'l10p',
  'cmll': 'cmll',
  'zbll': 'zbll', 'zbllt': 'zbll',
  'eg1': 'eg1',
  'eg2': 'eg2',
  'magic': 'magic',
  'mmagic': 'mmagic',
  // Non-WCA puzzles — inverse of EVENT_TO_CSTIMER_SCRTYPE in export_cstimer.ts,
  // plus the plain ids so a hand-named session ("FTO") still resolves.
  'fto': 'fto', 'ftoso': 'fto',
  'babyfto': 'baby_fto', '2layerfto': 'baby_fto', '2x2fto': 'baby_fto', '2×2fto': 'baby_fto',
  '二阶fto': 'baby_fto', '二阶转面八面体': 'baby_fto',
  'kilominx': 'kilominx', 'klmso': 'kilominx', 'kilo': 'kilominx',
  'gear': 'gear', 'gearso': 'gear', 'gearo': 'gear',
  'ivy': 'ivy', 'ivyso': 'ivy', 'ivyo': 'ivy',
  'redi': 'redi', 'redim': 'redi', 'rediso': 'redi',
  'mpyram': 'mpyram', 'mpyrso': 'mpyram', 'mpyr': 'mpyram',
  // normalizeEventKey removes spaces, underscores and hyphens before lookup.
  'pyraminxduo': 'pyraminx_duo', 'duo': 'pyraminx_duo',
  '二重奏魔方': 'pyraminx_duo', '二重奏': 'pyraminx_duo',
  'superz': 'superz', '二阶＋斜转': 'superz',
  'dogic': 'dogic', 'dogic二十面体': 'dogic',
  'octahedron4': 'octahedron4', '4×4octahedron': 'octahedron4', '4x4octahedron': 'octahedron4', '四阶八面体': 'octahedron4',
  'dinoskewb': 'dinoskewb', '恐龙斜转': 'dinoskewb',
  'cube3dino': 'cube3dino', '3dino': 'cube3dino',
  '3×3+dino': 'cube3dino', '3x3+dino': 'cube3dino',
  '三阶＋恐龙': 'cube3dino', '三阶+恐龙': 'cube3dino',
  'lattice': 'lattice', 'latticecube': 'lattice', 'lat': 'lattice',
  'hyperx': 'hyperx',
  'latticex': 'latticex', 'latx': 'latticex',
  'masterbrilic': 'masterbrilic', 'mbrilic': 'masterbrilic',
  'masterftov2': 'masterftov2', 'ftov2': 'masterftov2', '四阶ftov2': 'masterftov2',
  'quadx': 'quadx',
  'dinoocta': 'dinoocta', 'dinooct': 'dinoocta', '恐龙八面体': 'dinoocta',
  'fto5': 'fto5', '5layerfto': 'fto5', '5×5fto': 'fto5', '5x5fto': 'fto5', '五阶fto': 'fto5',
  'fto6': 'fto6', '6layerfto': 'fto6', '6×6fto': 'fto6', '6x6fto': 'fto6', '六阶fto': 'fto6',
  'eto': 'eto', 'eitanseto': 'eto', "eitan'seto": 'eto', 'eitan’seto': 'eto', 'eto棱转八面体': 'eto',
  'radiocrystal': 'radiocrystal', 'radiocr': 'radiocrystal',
  'cube3skewb': 'cube3skewb', '3skewb': 'cube3skewb',
  '3×3+skewb': 'cube3skewb', '3x3+skewb': 'cube3skewb',
  '三阶＋斜转': 'cube3skewb', '三阶+斜转': 'cube3skewb',
  'heliskewb': 'heliskewb', 'helisk': 'heliskewb', 'helicopterskewb': 'heliskewb', '直升机斜转': 'heliskewb',
  'comboctahedron': 'comboctahedron', 'combo': 'comboctahedron',
  'circoradiolarian': 'circoradiolarian', 'circo': 'circoradiolarian',
  'icosababyface': 'icosababyface', 'icosa': 'icosababyface',
  'deepcuticosahedron': 'icosababyface', '深切角转二十面体': 'icosababyface',
  'cube2heli': 'cube2heli', '2heli': 'cube2heli',
  '2×2+helicopter': 'cube2heli', '2x2+helicopter': 'cube2heli',
  '二阶＋直升机': 'cube2heli', '二阶+直升机': 'cube2heli',
  'cube3heli': 'cube3heli', '3heli': 'cube3heli',
  '3×3+helicopter': 'cube3heli', '3x3+helicopter': 'cube3heli',
  '三阶＋直升机': 'cube3heli', '三阶+直升机': 'cube3heli',
  'radiojewel': 'radiojewel', 'jewel': 'radiojewel',
  'radioweb': 'radioweb', 'radiolarian6': 'radioweb',
  'radiojam': 'radiojam', 'radiolarian8': 'radiojam',
  'catscradle': 'catscradle', 'cat’scradle': 'catscradle', "cat'scradle": 'catscradle',
  'radiolarian5': 'catscradle',
  'radiocanon': 'radiocanon', 'radiocannon': 'radiocanon', 'radiolarian1.5': 'radiocanon',
  'radiolarian3': 'radiolarian3',
  'radiostar': 'radiostar', 'radiolarian11': 'radiostar',
  'radiogem': 'radiogem', 'radiolarian13': 'radiogem',
  'radiofathom': 'radiofathom', 'radiolarian14': 'radiofathom',
};

/* ------------------------------------------------------------------ */
/* DNS <-> csTimer codec                                               */
/* ------------------------------------------------------------------ */
//
// csTimer has no "Did Not Start" code — its penalty field is only
// 0 / 2000 / -1. We therefore write a DNS as a DNF (-1) and mark it by
// prefixing the comment with "DNS ", then sniff that prefix back off on
// import. Real csTimer degrades it to "a DNF with a note", which is the
// correct behaviour: DNS scores identically to DNF.
//
// Only consulted when the penalty is -1, so an ordinary comment that happens
// to start with "DNS" on a *successful* solve is never misread.

/** Matches "DNS", "DNS " and "DNS <rest>" — the shapes `encodeDnsComment` emits. */
export const CSTIMER_DNS_RE = /^DNS(?:\s+|$)/;

export { encodeDnsComment } from './export-cstimer';

/** Strip the DNS marker. Returns null when the comment isn't DNS-marked. */
export function decodeDnsComment(comment: string): string | null {
  if (!CSTIMER_DNS_RE.test(comment)) return null;
  return comment.replace(CSTIMER_DNS_RE, '');
}

/**
 * Resolve the penalty + comment of an imported csTimer solve, promoting a
 * DNS-marked DNF back to a real DNS. Shared by both importers.
 */
export function applyDnsSniff(
  penalty: Solve['penalty'],
  rawComment: unknown,
): { penalty: Solve['penalty']; comment: string | undefined } {
  const text = typeof rawComment === 'string' ? rawComment : '';
  if (penalty === 'DNF') {
    const stripped = decodeDnsComment(text);
    if (stripped !== null) {
      return { penalty: 'DNS', comment: stripped.length > 0 ? stripped : undefined };
    }
  }
  return { penalty, comment: text.length > 0 ? text : undefined };
}

function normalizeEventKey(raw: unknown): { event: EventId; matched: boolean } {
  if (typeof raw !== 'string') return { event: '333', matched: false };
  const k = raw.toLowerCase().trim().replace(/[\s_-]/g, '');
  if (k in CSTIMER_EVENT_MAP) return { event: CSTIMER_EVENT_MAP[k], matched: true };
  // Treat x as a dimension separator only between numbers, not inside names.
  const noX = k.replace(/(\d)x(?=\d)/g, '$1');
  if (noX in CSTIMER_EVENT_MAP) return { event: CSTIMER_EVENT_MAP[noX], matched: true };
  return { event: '333', matched: false };
}

/** Map a session display name (e.g. "OH", "3x3") to an EventId — used as a
 *  fallback when scrType is missing. */
function nameToEvent(name: unknown): { event: EventId; matched: boolean } {
  if (typeof name !== 'string' || !name) return { event: '333', matched: false };
  // Try the raw token first, then strip common adornments.
  const direct = normalizeEventKey(name);
  if (direct.matched) return direct;
  // Common naming patterns: "3x3 OH", "Session: 4x4", etc — extract a likely tag.
  const tokens = name.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  // Preserve the two-layer name before the standalone FTO token is considered.
  if (tokens.some((token, index) => token === 'baby' && tokens[index + 1] === 'fto')
    || /(?:^|[^a-z0-9])2(?:[\s_-]+layer|\s*[x×]\s*2)[\s_-]+fto(?:$|[^a-z0-9])|二阶[\s_-]*(?:fto|转面八面体)/i.test(name)) {
    return normalizeEventKey('babyfto');
  }
  // The first word of "Pyraminx Duo practice" names a different puzzle.
  // Preserve the compound name before trying individual event tokens.
  if (tokens.some((token, index) => token === 'pyraminx' && tokens[index + 1] === 'duo')) {
    return normalizeEventKey('pyraminxduo');
  }
  if (tokens.some((token, index) => token === 'dino' && tokens[index + 1] === 'skewb')) {
    return normalizeEventKey('dinoskewb');
  }
  if (tokens.some((token, index) => token === 'quad' && tokens[index + 1] === 'x')) {
    return normalizeEventKey('quadx');
  }
  if (tokens.some((token, index) => token === 'dino' && tokens[index + 1] === 'octa')) {
    return normalizeEventKey('dinoocta');
  }
  if (tokens.some((token, index) => token === 'radio' && tokens[index + 1] === 'crystal')) {
    return normalizeEventKey('radiocrystal');
  }
  if (tokens.some((token, index) => token === 'radio' && tokens[index + 1] === 'jewel')) {
    return normalizeEventKey('radiojewel');
  }
  // Preserve the decimal in Radiolarian 1.5 before the generic token fallback.
  if (/(?:^|[^a-z0-9])(?:radio[\s_-]*cann?on(?![a-z0-9])|radiolarian[\s_-]*1\.5(?![a-z0-9]|\.\d))/i.test(name)) {
    return normalizeEventKey('radiocanon');
  }
  if (/(?:^|[^a-z0-9])radiolarian[\s_-]*3(?![a-z0-9]|\.\d)/i.test(name)) {
    return normalizeEventKey('radiolarian3');
  }
  // Match the full name before tokenization can discard a numeric suffix.
  if (/(?:^|[^a-z0-9])(?:radio[\s_-]*star|radiolarian[\s_-]*11)(?![a-z0-9]|\.\d)/i.test(name)) {
    return normalizeEventKey('radiostar');
  }
  if (/(?:^|[^a-z0-9])(?:radio[\s_-]*gem|radiolarian[\s_-]*13)(?![a-z0-9]|\.\d)/i.test(name)) {
    return normalizeEventKey('radiogem');
  }
  if (/(?:^|[^a-z0-9])(?:radio[\s_-]*fathom|radiolarian[\s_-]*14)(?![a-z0-9]|\.\d)/i.test(name)) {
    return normalizeEventKey('radiofathom');
  }
  if (tokens.some((token, index) =>
    (token === 'radio' && tokens[index + 1] === 'web')
    || (token === 'radiolarian' && tokens[index + 1] === '6'))) {
    return normalizeEventKey('radioweb');
  }
  if (tokens.some((token, index) =>
    (token === 'radio' && tokens[index + 1] === 'jam')
    || (token === 'radiolarian' && tokens[index + 1] === '8'))) {
    return normalizeEventKey('radiojam');
  }
  if (tokens.some((token, index) =>
    (token === 'cat' && tokens[index + 1] === 's' && tokens[index + 2] === 'cradle')
    || (token === 'cats' && tokens[index + 1] === 'cradle')
    || (token === 'radiolarian' && tokens[index + 1] === '5'))) {
    return normalizeEventKey('catscradle');
  }
  // Hybrid names must be recognized before the standalone Skewb/3x3 tokens.
  if (tokens.some((token, index) => token === 'helicopter' && tokens[index + 1] === 'skewb') || name.includes('直升机斜转')) {
    return normalizeEventKey('heliskewb');
  }
  if (tokens.some((token, index) => token === 'deep' && tokens[index + 1] === 'cut' && tokens[index + 2] === 'icosahedron') || name.includes('深切角转二十面体')) {
    return normalizeEventKey('icosababyface');
  }
  // Match the complete six-layer name before generic 6/FTO tokens.
  if (/(?:^|[^a-z0-9])6(?:[\s_-]+layer|\s*[x×]\s*6)[\s_-]+fto(?:$|[^a-z0-9])|六阶[\s_-]*fto/i.test(name)) {
    return normalizeEventKey('fto6');
  }
  // Preserve the FTO order before the standalone 5/FTO tokens resolve to 555/fto.
  if (/(?:^|[^a-z0-9])5(?:[\s_-]+layer|\s*[x×]\s*5)[\s_-]+fto(?:$|[^a-z0-9])|五阶[\s_-]*fto/i.test(name)) {
    return normalizeEventKey('fto5');
  }
  if (tokens.some((token, index) => token === 'hyper' && tokens[index + 1] === 'x')) {
    return normalizeEventKey('hyperx');
  }
  if (tokens.some((token, index) => token === 'lattice' && tokens[index + 1] === 'x')) {
    return normalizeEventKey('latticex');
  }
  if (tokens.some((token, index) => token === 'master' && tokens[index + 1] === 'brilic')) {
    return normalizeEventKey('masterbrilic');
  }
  if (tokens.some((token, index) => token === 'fto' && tokens[index + 1] === 'v2')) {
    return normalizeEventKey('masterftov2');
  }
  if (/\b4\s*[x×]\s*4[\s_-]+octahedron\b/i.test(name)) {
    return normalizeEventKey('octahedron4');
  }
  // Recognize the hybrid before its 3x3 token can resolve to ordinary 333.
  if (/(?:^|[^a-z0-9])3[\s_-]*[x×][\s_-]*3[\s_-]*[+＋][\s_-]*dino(?:$|[^a-z0-9])|三阶[\s_-]*[+＋][\s_-]*恐龙/i.test(name)) {
    return normalizeEventKey('cube3dino');
  }
  if (/(?:^|[^a-z0-9])3[\s_-]*[x×][\s_-]*3[\s_-]*[+＋][\s_-]*skewb(?:$|[^a-z0-9])|三阶[\s_-]*[+＋][\s_-]*斜转/i.test(name)) {
    return normalizeEventKey('cube3skewb');
  }
  if (/(?:^|[^a-z0-9])3[\s_-]*[x×][\s_-]*3[\s_-]*[+＋][\s_-]*helicopter(?:$|[^a-z0-9])|三阶[\s_-]*[+＋][\s_-]*直升机/i.test(name)) {
    return normalizeEventKey('cube3heli');
  }
  // Preserve the combined mechanism before an ordinary 2x2 token wins.
  if (/(?:^|[^a-z0-9])2[\s_-]*[x×][\s_-]*2[\s_-]*[+＋][\s_-]*helicopter(?:$|[^a-z0-9])|二阶[\s_-]*[+＋][\s_-]*直升机/i.test(name)) {
    return normalizeEventKey('cube2heli');
  }
  for (const t of tokens) {
    // Keep the complete-name checks authoritative for decimal/word suffixes.
    if (t === 'radiolarian3' || t === 'radiolarian11' || t === 'radiostar'
      || t === 'radiolarian13' || t === 'radiogem' || t === 'radiolarian14' || t === 'radiofathom') continue;
    const tried = normalizeEventKey(t);
    if (tried.matched) return tried;
  }
  return { event: '333', matched: false };
}

export type CstimerSessionParsed = TimerImportSession;

/**
 * Parse a cstimer "Local backup → Export" JSON string into per-session entries.
 * Returns [] if the input does not look like cstimer JSON.
 */
export function parseCstimerExport(jsonText: string, createId: () => string = newId): CstimerSessionParsed[] {
  let outer: Record<string, unknown>;
  try {
    outer = JSON.parse(jsonText) as Record<string, unknown>;
  } catch {
    return [];
  }
  if (!outer || typeof outer !== 'object') return [];

  // Pull metadata table from `properties.sessionData` (string-encoded JSON).
  let sessionMeta: Record<string, CstimerSessionMeta> = {};
  const props = outer['properties'];
  if (props && typeof props === 'object') {
    const sd = (props as Record<string, unknown>)['sessionData'];
    if (typeof sd === 'string') {
      try {
        const parsed = JSON.parse(sd) as Record<string, CstimerSessionMeta>;
        if (parsed && typeof parsed === 'object') sessionMeta = parsed;
      } catch { /* tolerate */ }
    } else if (sd && typeof sd === 'object') {
      sessionMeta = sd as Record<string, CstimerSessionMeta>;
    }
  }

  const out: CstimerSessionParsed[] = [];

  for (const key of Object.keys(outer)) {
    const m = /^session(\d+)$/.exec(key);
    if (!m) continue;
    const sid = m[1];
    const raw = outer[key];

    let entries: unknown[] = [];
    try {
      if (typeof raw === 'string') {
        entries = JSON.parse(raw) as unknown[];
      } else if (Array.isArray(raw)) {
        entries = raw as unknown[];
      }
    } catch { continue; }
    if (!Array.isArray(entries)) continue;

    const meta = sessionMeta[sid];
    const scrType = meta?.opt?.scrType ?? meta?.scrType;
    // csTimer's default 3x3 sessions use numeric names and omit scrType in opt.
    // Older exports without options and custom names still need explicit mapping.
    const default333 = scrType === undefined && meta?.opt != null && typeof meta.name === 'number'
      && Number.isInteger(meta.name) && meta.name > 0;
    let { event, matched } = normalizeEventKey(default333 ? '333' : scrType);
    const original = meta?.cuberootEvent;
    if (scrType === 'input' && isTimerCustomCube(original)) {
      event = original;
      matched = true;
    }
    if (typeof original === 'string' && Object.prototype.hasOwnProperty.call(CSTIMER_EVENT_FALLBACKS, original)
      && CSTIMER_EVENT_FALLBACKS[original as keyof typeof CSTIMER_EVENT_FALLBACKS] === scrType) {
      event = original as keyof typeof CSTIMER_EVENT_FALLBACKS;
      matched = true;
    }
    if (!matched) {
      const fromName = nameToEvent(meta?.name);
      if (fromName.matched) { event = fromName.event; matched = true; }
    }
    if (!matched) {
      console.warn(`[cstimer-import] session${sid} (${meta?.name ?? '?'}, scrType=${String(scrType)}) unmapped; defaulting to 333`);
    }

    const solves: Solve[] = [];
    for (const entry of entries) {
      if (!Array.isArray(entry) || entry.length < 4) continue;
      const time = entry[0];
      const scramble = entry[1];
      const comment = entry[2];
      const dateSec = entry[3];
      if (!Array.isArray(time) || time.length < 2) continue;
      // csTimer's per-solve time array is [penalty, totalMs, ...phaseSplits]:
      //   time[0] penalty — 0 = none, 2000 = +2, -1 = DNF
      //   time[1] recorded time in MILLISECONDS, before the penalty is added
      // Verified against upstream: lib/tdconverter.js:112-126 writes the tuple,
      // and stats/stats.js:1288 / stats/hugestat.js:27 / tools/onlinecomp.js:294
      // all read the final time as time[0] + time[1].
      const pen = Number(time[0]);
      const totalMs = Number(time[1]);
      if (!Number.isFinite(pen) || !Number.isFinite(totalMs)) continue;

      let penalty: Solve['penalty'];
      if (pen === -1) penalty = 'DNF';
      else if (pen === 2000) penalty = '+2';
      else penalty = 'ok';
      // A DNF whose comment starts with "DNS" is one of our own DNS exports.
      const sniffed = applyDnsSniff(penalty, comment);
      penalty = sniffed.penalty;
      // csTimer keeps the real recorded time on a DNF, so we preserve it too.
      const timeMs = Math.max(0, totalMs);

      // Multi-phase solves carry cumulative splits after the total, ordered
      // back-to-front (tdconverter.js:124 fills `time[len-j]` descending, so
      // time[1] is the total and the highest index is the first phase). Our
      // `stages` field models exactly csTimer's default 4-phase 3x3 split, so
      // we only map that shape and ignore any other phase count.
      let stages: Solve['stages'];
      if (time.length === 5) {
        const cross = Number(time[4]);
        const f2l = Number(time[3]);
        const oll = Number(time[2]);
        if ([cross, f2l, oll].every(v => Number.isFinite(v) && v >= 0)) {
          stages = { cross, f2l, oll, pll: timeMs };
        }
      }

      const ts = Number(dateSec);
      solves.push({
        id: createId(),
        timeMs,
        penalty,
        scramble: typeof scramble === 'string' ? scramble : '',
        event,
        ts: Number.isFinite(ts) && ts >= 0 && ts <= 8.64e12 ? ts * 1000 : solves.length,
        comment: sniffed.comment,
        ...(stages ? { stages } : {}),
      });
    }
    solves.sort((a, b) => a.ts - b.ts);

    out.push({
      sessionId: sid,
      name: typeof meta?.name === 'number' ? String(meta.name) : typeof meta?.name === 'string' && meta.name ? meta.name : `Session ${sid}`,
      event,
      matched,
      solves,
      ...(entries.length > solves.length ? { skipped: entries.length - solves.length } : {}),
    });
  }

  // csTimer lets users reorder groups without renumbering sessionN. Its own
  // importer and session picker use metadata.rank, so preserve that visible
  // order and only fall back to the numeric id for older exports.
  const sourceRank = (session: CstimerSessionParsed): number => {
    const rank = sessionMeta[session.sessionId]?.rank;
    return typeof rank === 'number' && Number.isFinite(rank)
      ? rank
      : Number(session.sessionId);
  };
  out.sort((a, b) => sourceRank(a) - sourceRank(b) || Number(a.sessionId) - Number(b.sessionId));
  return out;
}
