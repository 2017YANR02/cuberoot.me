import { mkdir, open, rename, unlink, type FileHandle } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { serialize, deserialize } from 'node:v8';
import { query, sql } from '../db/connection.js';

export const FAMILY_333 = ['333', '333oh', '333bf', '333ft', '333fm'];
const COLORS = 6;
const MISSING = 255;
const NO_DATE = -2147483648;
const MAX_ROWS = 2_000_000;
const MAX_SLOTS = 360;
const MAX_BYTES = 800 * 1024 * 1024;
const BATCH = 4096;
const MAX_PROBES = 8192;
// At most (1024 + 512) × 2048 × 4 = 12 MiB of retained IDs per snapshot,
// in addition to keys and Map overhead. Each range stores just one side.
const MAX_SMALL_POOLS = 1024;
const SMALL_POOL_LIMIT = 2048;
const MAX_RANGE_PLANS = 512;
const RANGE_WORK_SLICE = 32_768;
const PAGE_ROWS = 128;
const RESERVE_ROWS = 32;

export type StepsLayout = {
  revision: string;
  length: number;
  variants?: Record<string, Record<string, Record<string, number>>>;
  tails?: Record<string, number[]>;
  rare_k?: number;
};

// Only a recently checked snapshot may supply optional timer inventory.
// Never trigger a layout read just for an unfiltered draw.
let lastLayout: { value: StepsLayout; expires: number } | undefined;

// The steps manifest and its data are published atomically. The official
// mirror and the optimal solutions also have independent delta imports.
// Include their write counters to invalidate the compact copy on either.
export async function getStepsLayout(): Promise<StepsLayout | null> {
  try {
    const [row] = await query<{ layout: Omit<StepsLayout, 'revision'>; revision: string }>(
      `SELECT layout, concat_ws('/', current_database(), pg_postmaster_start_time()::text,
              xmin::text, (SELECT string_agg(concat_ws(':', id, pg_stat_get_tuples_inserted(id),
                 pg_stat_get_tuples_updated(id), pg_stat_get_tuples_deleted(id)), '/' ORDER BY id)
                FROM unnest(ARRAY['wca_scrambles'::regclass,'wca_scramble_optimal'::regclass,
                                  'wca_competitions'::regclass]) source(id))) AS revision
         FROM wca_scramble_steps_meta WHERE id = 1`,
    );
    const value = row ? { ...row.layout, revision: row.revision } : null;
    lastLayout = value ? { value, expires: Date.now() + 60_000 } : undefined;
    return value;
  } catch (err) {
    lastLayout = undefined;
    console.error('[wca-scrambles] steps layout read failed:', err);
    return null;
  }
}

type SourceRow = {
  competition_id: string; event_id: string; round_type_id: string; group_id: string;
  is_extra: number; scramble_num: number; scramble: string; name: string | null;
  day: number | null; optimal_scramble: string | null; htm: number | null;
  steps: string | null; occurrence: number;
};

// Each block stores the six colours together for one stage. Keep official
// texts packed, decoding only the winning rows instead of keeping a million
// JS objects or performing hundreds of random heap/index reads per request.
interface Block {
  size: number;
  event: Uint8Array;
  day: Int32Array;
  htm: Uint8Array;
  length: Uint8Array;
  stages: Buffer[];
  offsets: Uint32Array;
  text: Buffer;
  byStep?: Uint16Array[];
  pageMax?: Uint8Array[];
}
type RangePlan = { include: Uint32Array; preferred: number } | { exclude: Uint32Array };
interface Index {
  revision: string;
  blocks: Block[];
  count: number;
  bytes: number;
  // Only complete sets of official row IDs. Never store an individual's
  // draw order, history or progress. Replacing the snapshot drops all keys.
  smallPools?: Map<string, Uint32Array>;
  // A complete small side before optimal preference, or null for normal sampling.
  ranges?: Map<string, RangePlan | null>;
}
let ready: Index | undefined;
let building: Promise<void> | undefined;
let retryAfter = 0;

function project(text: string, stages: Buffer[], offset: number) {
  if (text === '{}') return;
  let value = 0, slot = 0;
  for (let i = 1; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 48 && code <= 57) value = value * 10 + code - 48;
    else if (code === 78 && text.startsWith('NULL', i)) {
      value = MISSING;
      i += 3;
    } else if (code === 44 || code === 125) {
      if (value > MISSING || slot >= stages.length * COLORS) throw new Error('Invalid WCA steps layout');
      stages[Math.floor(slot / COLORS)][offset + slot % COLORS] = value;
      slot++;
      value = 0;
    } else throw new Error('Invalid WCA step value');
  }
}

function pack(rows: SourceRow[], slots: number): Block {
  const size = rows.length;
  const stages = Array.from({ length: slots / COLORS }, () => Buffer.alloc(size * COLORS, MISSING));
  const event = new Uint8Array(size), day = new Int32Array(size);
  const htm = new Uint8Array(size).fill(MISSING), length = new Uint8Array(size);
  const offsets = new Uint32Array(size + 1);
  const texts: string[] = [];
  for (const [i, row] of rows.entries()) {
    event[i] = 1 << FAMILY_333.indexOf(row.event_id);
    day[i] = row.day ?? NO_DATE;
    length[i] = Math.min(MISSING, row.scramble.trim().split(/\s+/).length);
    htm[i] = row.htm ?? MISSING;
    // Steps have one record per natural key. Match the publisher's first
    // rnd in case of duplicate official slots. Length uses all occurrences.
    if (row.occurrence === 1 && row.steps) project(row.steps, stages, i * COLORS);
    const text = JSON.stringify({
      scramble: row.scramble, ci: row.competition_id, cn: row.name ?? row.competition_id,
      e: row.event_id, r: row.round_type_id, g: row.group_id, n: row.scramble_num,
      x: row.is_extra, o: row.optimal_scramble ?? undefined,
    });
    offsets[i + 1] = offsets[i] + Buffer.byteLength(text);
    texts.push(text);
  }
  return { size, stages, event, day, htm, length, offsets, text: Buffer.from(texts.join('')) };
}

// Immutable cache, published by atomic rename. Bounded frames keep both
// I/O and serialization off the request path. A cache miss is recoverable.
const cacheDir = join(process.cwd(), '.tmp/cache');
const cacheFile = join(cacheDir, 'wca-difficulty-v2');
function append(index: Index, block: Block, bytes: number) {
  if (index.blocks.length * BATCH !== index.count || block.size < 1 || block.size > BATCH
      || index.count + block.size > MAX_ROWS || index.bytes + bytes > MAX_BYTES) {
    throw new Error('WCA index capacity exceeded');
  }
  index.blocks.push(block);
  index.count += block.size;
  index.bytes += bytes;
}

async function restore(revision: string): Promise<Index | undefined> {
  const file = await open(cacheFile, 'r').catch(() => null);
  if (!file) return;
  try {
    const header = Buffer.alloc(4);
    const index: Index = { revision, blocks: [], count: 0, bytes: 0 };
    while ((await file.read(header)).bytesRead === 4) {
      const size = header.readUInt32LE();
      if (!size || size > 8 * 1024 * 1024) return;
      const bytes = Buffer.allocUnsafe(size);
      if ((await file.read(bytes)).bytesRead !== size) return;
      const value = deserialize(bytes);
      if (value.revision !== revision) return;
      if (value.end) return value.count === index.count ? index : undefined;
      append(index, value.block, size);
    }
  } catch { /* Incomplete or incompatible runtime cache. Rebuild from PostgreSQL. */ }
  finally { await file.close(); }
}

async function writeFrame(file: FileHandle, data: Buffer) {
  const header = Buffer.alloc(4);
  header.writeUInt32LE(data.length);
  const result = await file.writev([header, data]);
  if (result.bytesWritten !== data.length + header.length) throw new Error('Short WCA cache write');
}

async function build({ revision, length }: StepsLayout): Promise<Index> {
  const index: Index = { revision, blocks: [], count: 0, bytes: 0 };
  const temp = join(cacheDir, randomUUID());
  let file = await mkdir(cacheDir, { recursive: true }).then(() => open(temp, 'wx', 0o600)).catch(() => null);
  try {
    // Sort narrow official rows first, then merge against the naturally
    // ordered steps PK. Avoid spilling a hash of the entire wide steps table.
    const cursor = sql<SourceRow[]>`
      SELECT w.event_id,w.competition_id,w.round_type_id,w.group_id,w.is_extra,w.scramble_num,
             w.scramble,w.name,w.day,w.htm,w.optimal_scramble,s.steps::text AS steps,w.occurrence
        FROM (
          SELECT a.*, c.name, c.start_date - DATE '1970-01-01' AS day, o.htm, o.optimal_scramble,
                 (row_number() OVER (PARTITION BY a.competition_id,a.event_id,a.round_type_id,
                   a.group_id,a.is_extra,a.scramble_num ORDER BY a.rnd,a.id))::int AS occurrence
            FROM wca_scrambles a
            LEFT JOIN wca_scramble_optimal o USING (competition_id,event_id,round_type_id,group_id,is_extra,scramble_num)
            LEFT JOIN wca_competitions c ON c.id=a.competition_id
           WHERE a.event_id IN ${sql(FAMILY_333)}
        ) w
        LEFT JOIN wca_scramble_steps s USING (competition_id,event_id,round_type_id,group_id,is_extra,scramble_num)
       ORDER BY w.competition_id,w.event_id,w.round_type_id,w.group_id,w.is_extra,w.scramble_num`.cursor(BATCH);
    for await (const rows of cursor) {
      const block = pack(rows, length);
      const bytes = serialize({ revision, block });
      append(index, block, bytes.length);
      if (file) {
        try { await writeFrame(file, bytes); }
        catch { await file.close(); file = null; }
      }
    }
    if (file) {
      try {
        await writeFrame(file, serialize({ revision, end: true, count: index.count }));
        await file.close();
        await rename(temp, cacheFile);
      } catch { /* A full or read-only disk must not discard a valid in-memory index. */ }
    }
    return index;
  } finally {
    await file?.close();
    await unlink(temp).catch(() => {});
  }
}

// The six-colour minimum is the common slider metric. Store row numbers
// grouped by that value, relative to a 4096-row block, so two bytes suffice.
// Offsets 0..61 precede the lists. Missing values never enter a list.
const STEP_LIMIT = 61; // parseStepList accepts 0 through 60
function groupRows(values: Uint8Array, size: number) {
  const group = new Uint16Array(STEP_LIMIT + 1 + size);
  for (let i = 0; i < size; i++) {
    if (values[i] < STEP_LIMIT) group[values[i]]++;
  }
  let end = STEP_LIMIT + 1;
  for (let bin = 0; bin <= STEP_LIMIT; bin++) {
    end += group[bin];
    group[bin] = end;
  }
  for (let i = 0; i < size; i++) {
    const bin = values[i];
    if (bin < STEP_LIMIT) group[--group[bin]] = i;
  }
  return group;
}

async function groupSteps(index: Index) {
  // The snapshot is already usable. Yield between blocks so restoring the
  // optional acceleration never holds up serving a draw or checking health.
  const minimum = new Uint8Array(BATCH);
  for (const block of index.blocks) {
    await new Promise<void>(resolve => setImmediate(resolve));
    const pages = Math.ceil(block.size / PAGE_ROWS);
    const bytes = (block.stages.length + 2) * (STEP_LIMIT + 1 + block.size) * 2
      + block.stages.length * pages;
    if (ready !== index || index.bytes + bytes > MAX_BYTES) return;
    const pageMax: Uint8Array[] = [];
    const groups = block.stages.map(data => {
      for (let i = 0, j = 0; i < block.size; i++, j += COLORS) {
        minimum[i] = Math.min(data[j], data[j + 1], data[j + 2], data[j + 3], data[j + 4], data[j + 5]);
      }
      const rows = groupRows(minimum, block.size);
      // Any subset minimum lies between the six-colour minimum and maximum.
      // Bound the high end in small pages in group order. A missing colour
      // raises the bound to 255, forcing exact verification of that page.
      const high = new Uint8Array(pages);
      for (let p = rows[0]; p < rows[STEP_LIMIT]; p++) {
        const j = rows[p] * COLORS, page = Math.floor((p - rows[0]) / PAGE_ROWS);
        high[page] = Math.max(high[page], data[j], data[j + 1], data[j + 2], data[j + 3], data[j + 4], data[j + 5]);
      }
      pageMax.push(high);
      return rows;
    });
    groups.push(groupRows(block.htm, block.size), groupRows(block.length, block.size));
    block.pageMax = pageMax;
    block.byStep = groups;
    index.bytes += bytes;
  }
}

export async function warmWcaDifficultyIndex(restoreOnly = false) {
  if (building) return building;
  if (Date.now() < retryAfter) return;
  building = (async () => {
    const meta = await getStepsLayout();
    if (!meta || ready?.revision === meta.revision || !(meta.length > 0)
        || meta.length > MAX_SLOTS || meta.length % COLORS) return;
    const started = performance.now();
    const cached = await restore(meta.revision);
    if (!cached && restoreOnly) return;
    const next = cached ?? await build(meta);
    if (!next.count || (await getStepsLayout())?.revision !== next.revision) return;
    ready = next;
    void groupSteps(next).catch(err => console.warn('[wca-scrambles] using ungrouped index', err));
    console.info('[wca-scrambles] index ready', { rows: next.count, cached: !!cached,
      bytes: next.bytes, ms: Math.round(performance.now() - started) });
  })().catch(err => {
    retryAfter = Date.now() + 60_000;
    console.error('[wca-scrambles] index unavailable, using SQL', err);
  }).finally(() => { building = undefined; });
  return building;
}

interface DifficultySelection {
  revision: string;
  metric: 'length' | 'htm' | number[];
  events: string[];
  bins: number[];
  from: string;
  to: string;
  optimal: boolean;
}

function decode(block: Block, i: number) {
  return JSON.parse(block.text.toString('utf8', block.offsets[i], block.offsets[i + 1]));
}

// Independent, unfiltered sample for the next slider edits. Never reuse a
// filtered batch as the population for a different method, colour or range.
export function sampleWcaReserve() {
  const layout = lastLayout && lastLayout.expires > Date.now() ? lastLayout.value : null;
  const index = ready;
  if (!index || index.revision !== layout?.revision || !layout.variants || index.count < RESERVE_ROWS) return;
  const ids = new Set<number>();
  for (let i = 0; ids.size < RESERVE_ROWS && i < RESERVE_ROWS * 8; i++) ids.add(Math.floor(Math.random() * index.count));
  if (ids.size !== RESERVE_ROWS) return;
  const rows = Array.from(ids, id => {
    const block = index.blocks[Math.floor(id / BATCH)], i = id % BATCH;
    const steps = new Uint8Array(layout.length);
    for (const [stage, data] of block.stages.entries()) {
      steps.set(data.subarray(i * COLORS, (i + 1) * COLORS), stage * COLORS);
    }
    return { item: decode(block, i), steps: Array.from(steps), htm: block.htm[i], length: block.length[i] };
  });
  return { variants: layout.variants, rows };
}

// Numeric counters for the existing 30-second diagnostics. Count only
// buffer payloads; the process RSS also includes JS objects and allocator slack.
export function wcaDifficultyMemory() {
  const index = ready;
  let wcaIndexBytes = 0, wcaPoolBytes = 0, wcaIncludeBytes = 0, wcaExcludeBytes = 0;
  if (index) {
    for (const b of index.blocks) {
      wcaIndexBytes += b.event.byteLength + b.day.byteLength + b.htm.byteLength
        + b.length.byteLength + b.offsets.byteLength + b.text.byteLength;
      for (const stage of b.stages) wcaIndexBytes += stage.byteLength;
      for (const rows of b.byStep ?? []) wcaIndexBytes += rows.byteLength;
      for (const pages of b.pageMax ?? []) wcaIndexBytes += pages.byteLength;
    }
    for (const pool of index.smallPools?.values() ?? []) wcaPoolBytes += pool.byteLength;
    for (const plan of index.ranges?.values() ?? []) {
      if (!plan) continue;
      if ('include' in plan) wcaIncludeBytes += plan.include.byteLength;
      else wcaExcludeBytes += plan.exclude.byteLength;
    }
  }
  return { wcaIndexBytes, wcaPoolBytes, wcaIncludeBytes, wcaExcludeBytes };
}

// Partial Fisher-Yates on a private copy. Even a full 2048-row cache needs
// only one random choice per requested row, not a shuffle of the whole pool.
function drawRows(ids: Uint32Array | number[], count: number, get: (id: number) => unknown) {
  const order = ids.slice();
  const result: unknown[] = [];
  for (let end = order.length; end && result.length < count; end--) {
    const pick = Math.floor(Math.random() * end);
    result.push(get(order[pick]));
    order[pick] = order[end - 1];
  }
  return result;
}

function containsId(sorted: Uint32Array, id: number) {
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sorted[mid] === id) return true;
    if (sorted[mid] < id) lo = mid + 1;
    else hi = mid;
  }
  return false;
}

// Measure the whole slider interval and its complement (both tails together).
// An optimal-only draw may omit original rows, so never subtract previous draws.
function rangePlan(
  index: Index, group: number, subset: boolean, key: string, bins: number[],
  inScope: (block: Block, i: number) => boolean,
  matchesStep: (block: Block, i: number) => boolean,
) {
  if (!bins.length || !index.blocks.at(-1)?.byStep) return;
  const lo = bins[0], hi = bins[bins.length - 1];
  if (lo < 0 || hi >= STEP_LIMIT || !bins.every((bin, i) => bin === lo + i)) return;
  const cache = index.ranges ??= new Map<string, RangePlan | null>();
  if (cache.has(key)) return cache.get(key);
  if (cache.size >= MAX_RANGE_PLANS) cache.delete(cache.keys().next().value!);
  cache.set(key, null);

  // Record up to SMALL_POOL_LIMIT IDs per side. Once one side overflows, skip pages
  // guaranteed to be on that side. No need to count a million common rows.
  let inside: number[] | null = [], outside: number[] | null = [];
  let b = 0;
  function scan(): RangePlan | null {
    let budget = RANGE_WORK_SLICE;
    for (; b < index.blocks.length; b++) {
      if (budget <= 0) {
        // A narrow date window or incomplete colours can require more work.
        // Keep the request on the exact sampler while completing in slices.
        setImmediate(() => {
          if (ready === index && cache.has(key)) cache.set(key, scan());
        });
        return null;
      }
      const block = index.blocks[b], base = b * BATCH;
      const rows = block.byStep![group], end = rows[STEP_LIMIT];
      const high = subset ? block.pageMax![group] : null;
      for (let start = rows[0], page = 0; start < end; start += PAGE_ROWS, page++) {
        const stop = Math.min(start + PAGE_ROWS, end);
        // A subset minimum cannot be less than the six-colour minimum.
        const above = start >= rows[hi + 1];
        const below = high ? high[page] < lo : stop <= rows[lo];
        const within = start >= rows[lo] && (high ? high[page] <= hi : stop <= rows[hi + 1]);
        if ((!outside && (above || below)) || (!inside && within)) continue;
        budget -= stop - start;
        for (let p = start; p < stop; p++) {
          const i = rows[p];
          if (!inScope(block, i)) continue;
          const match = within || (!above && !below &&
            (subset ? matchesStep(block, i) : p >= rows[lo] && p < rows[hi + 1]));
          if (match) {
            if (inside && inside.push(base + i) > SMALL_POOL_LIMIT) inside = null;
          } else if (outside && outside.push(base + i) > SMALL_POOL_LIMIT) outside = null;
          if (!inside && !outside) return null;
        }
      }
    }
    if (!inside) return outside ? { exclude: Uint32Array.from(outside).sort() } : null;
    // Store both preferences in one array. Prefer equivalent scrambles only
    // when at least one exists, without rescanning the whole pool per draw.
    const include = new Uint32Array(inside.length);
    let preferred = 0, tail = inside.length;
    for (const id of inside) {
      const optimal = index.blocks[Math.floor(id / BATCH)].htm[id % BATCH] !== MISSING;
      include[optimal ? preferred++ : --tail] = id;
    }
    return { include, preferred };
  }
  const plan = scan();
  cache.set(key, plan);
  return plan;
}

export function sampleDifficulty(input: DifficultySelection, count: number): unknown[] | null {
  const index = ready;
  if (!index || index.revision !== input.revision) {
    void warmWcaDifficultyIndex();
    return null;
  }
  if (input.events.some(e => !FAMILY_333.includes(e))) return null;
  const events = input.events.reduce((mask, e) => mask | (1 << FAMILY_333.indexOf(e)), 0);
  const metric = input.metric;
  const slots = Array.isArray(metric) ? metric : [];
  const stage = Math.floor((slots[0] - 1) / COLORS);
  if (Array.isArray(metric) && (!index.blocks[0].stages[stage]
      || slots.some(s => Math.floor((s - 1) / COLORS) !== stage))) return null;
  const colors = slots.map(slot => (slot - 1) % COLORS);
  const allColors = colors.length === COLORS;
  const group = metric === 'length' ? index.blocks[0].stages.length + 1
    : metric === 'htm' ? index.blocks[0].stages.length : stage;
  const bins = new Uint8Array(256);
  for (const bin of input.bins) bins[bin] = 1;
  const from = input.from ? Date.parse(input.from) / 86400000 : -Infinity;
  const to = input.to ? Date.parse(input.to) / 86400000 : Infinity;
  const dated = !!(input.from || input.to);
  const inScope = (block: Block, i: number) => !!(events & block.event[i])
    && (!dated || (block.day[i] !== NO_DATE && block.day[i] >= from && block.day[i] <= to));
  const matchesStep = (block: Block, i: number) => {
    if (metric === 'length') return bins[block.length[i]] === 1;
    if (metric === 'htm') return bins[block.htm[i]] === 1;
    const data = block.stages[stage];
    if (allColors) {
      const j = i * COLORS;
      return bins[Math.min(data[j], data[j + 1], data[j + 2], data[j + 3], data[j + 4], data[j + 5])] === 1;
    }
    let best = MISSING;
    for (let c = 0; c < colors.length; c++) best = Math.min(best, data[i * COLORS + colors[c]]);
    return bins[best] === 1;
  };
  const get = (row: number) => decode(index.blocks[Math.floor(row / BATCH)], row % BATCH);
  const rangeKey = JSON.stringify([events, metric, input.bins, input.from, input.to]);
  const key = rangeKey + (input.optimal ? '/optimal' : '/original');
  const pool = index.smallPools?.get(key);
  if (pool) return drawRows(pool, count, get);
  // Sampling common bins stops as soon as a complete batch is available.
  // Sparse matches must be exhaustive so the timer can track finite pools.
  const lastBin = Math.max(...input.bins);
  const grouped = allColors || typeof metric === 'string';
  const plan = rangePlan(index, group, !grouped, rangeKey, input.bins, inScope, matchesStep);
  if (plan && 'include' in plan) {
    const ids = input.optimal && plan.preferred ? plan.include.subarray(0, plan.preferred) : plan.include;
    return drawRows(ids, count, get);
  }
  const excluded = plan?.exclude;
  const hits = new Set<number>();
  for (let i = 0; i < MAX_PROBES; i++) {
    const row = Math.floor(Math.random() * index.count);
    const block = index.blocks[Math.floor(row / BATCH)], offset = row % BATCH;
    let j = offset;
    if (excluded) {
      // The grouped list is a permutation of valid rows. Reject its unused
      // tail, keeping the same probability for every official row.
      const rows = block.byStep![group];
      j = rows[0] + offset < rows[STEP_LIMIT] ? rows[rows[0] + offset] : -1;
    }
    if (j >= 0 && (!input.optimal || block.htm[j] !== MISSING) && inScope(block, j)) {
      const id = row - offset + j;
      if (excluded ? !containsId(excluded, id) : matchesStep(block, j)) hits.add(id);
    }
    if (hits.size === count) return Array.from(hits, get);
    // A cold bin is cheaper to read from its row lists. Discard the probes
    // and draw afresh, so the switch does not bias the successful sample.
    if (i === 255 && hits.size < 2 && index.blocks.at(-1)?.byStep) break;
  }
  // Reservoir sample without replacement. Start over on the first preferred
  // row if we were collecting originals in case no equivalent exists.
  const result: number[] = [];
  const capacity = Math.max(SMALL_POOL_LIMIT, count);
  let seen = 0, preferred = false;
  const collect = (block: Block, base: number, i: number) => {
    if (!inScope(block, i)) return;
    if (input.optimal) {
      if (block.htm[i] !== MISSING) {
        if (!preferred) { result.length = 0; seen = 0; preferred = true; }
      } else if (preferred) return;
    }
    const position = seen < capacity ? seen : Math.floor(Math.random() * (seen + 1));
    if (position < capacity) result[position] = base + i;
    seen++;
  };
  for (let b = 0; b < index.blocks.length; b++) {
    const block = index.blocks[b], base = b * BATCH;
    const rows = block.byStep?.[group];
    if (rows && grouped) {
      for (const bin of input.bins) {
        const end = rows[bin + 1];
        for (let pos = rows[bin]; pos < end; pos++) collect(block, base, rows[pos]);
      }
    } else if (rows && rows[lastBin + 1] - rows[0] < block.size / 2) {
      // The minimum across all colours cannot exceed the selected subset's
      // minimum. Test that subset precisely on just the possible rows.
      for (let pos = rows[0]; pos < rows[lastBin + 1]; pos++) {
        const i = rows[pos];
        if (matchesStep(block, i)) collect(block, base, i);
      }
    } else {
      for (let i = 0; i < block.size; i++) {
        if (matchesStep(block, i)) collect(block, base, i);
      }
    }
  }
  // A truncated reservoir is a random sample, never evidence of a closed
  // pool. Only retain all matches after the exhaustive preference pass.
  if (seen === result.length && seen <= SMALL_POOL_LIMIT) {
    const pools = index.smallPools ??= new Map<string, Uint32Array>();
    if (pools.size >= MAX_SMALL_POOLS) pools.delete(pools.keys().next().value!);
    pools.set(key, Uint32Array.from(result));
  }
  return drawRows(result, count, get);
}
