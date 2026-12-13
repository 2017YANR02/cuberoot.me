import { mkdir, open, unlink, type FileHandle } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { sql } from '../db/connection.js';

// One compact projection per stage. A request reads six bytes per official
// occurrence, independent of how deep the stage is or how rare the bin is.
// The (event_id, rnd) covering index resolves the winners back to live rows.
export const FAMILY_333 = ['333', '333oh', '333bf', '333ft', '333fm'];
const COLORS = 6;
const MISSING = 255;
const NO_DATE = -2147483648;
const MAX_ROWS = 2_000_000;
const MAX_SLOTS = 360;
const BATCH = 8192;
const MAX_PROBES = 8192;

type Index = {
  revision: string;
  slots: number;
  file: FileHandle;
  count: number;
  event: Uint8Array;
  rnd: Float64Array;
  day: Int32Array;
  reads: Map<number, Promise<Buffer>>;
};

let ready: Index | undefined;
let building: Promise<void> | undefined;
let retryAfter = 0;

// PostgreSQL's smallint[] text is comma-separated decimal integers or NULL.
// Parse once per refresh, without allocating hundreds of millions of strings.
function project(text: string, rows: Buffer[], offset: number) {
  if (text === '{}') return;
  let value = 0, slot = 0;
  for (let i = 1; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      value = value * 10 + code - 48;
    } else if (code === 78 && text.startsWith('NULL', i)) {
      value = MISSING;
      i += 3;
    } else if (code === 44 || code === 125) {
      if (value > MISSING || slot >= rows.length * COLORS) throw new Error('Invalid WCA steps layout');
      rows[Math.floor(slot / COLORS)][offset + slot % COLORS] = value;
      slot++;
      value = 0;
    } else throw new Error('Invalid WCA step value');
  }
}

async function build(revision: string, slots: number): Promise<Index> {
  // Anonymous file: never leave stale snapshots behind on shutdown or crash.
  // Only (event, random key, date) stay resident. No per-row JS objects.
  const dir = join(process.cwd(), '.tmp/cache');
  await mkdir(dir, { recursive: true });
  const path = join(dir, 'wca-' + randomUUID());
  const file = await open(path, 'wx+', 0o600);
  try {
    await unlink(path);
    const index: Index = { revision, slots, file, count: 0, reads: new Map(),
      event: new Uint8Array(MAX_ROWS), rnd: new Float64Array(MAX_ROWS), day: new Int32Array(MAX_ROWS) };
    const columns = Array.from({ length: slots / COLORS }, () => Buffer.alloc(BATCH * COLORS));
    const cursor = sql<{ event_id: string; rnd: number; day: number | null; steps: string }[]>
      `SELECT s.event_id, s.rnd, c.start_date - DATE '1970-01-01' AS day, s.steps::text AS steps
         FROM wca_scramble_steps s
         LEFT JOIN wca_competitions c ON c.id = s.competition_id`.cursor(BATCH);
    for await (const rows of cursor) {
      const start = index.count;
      if (start + rows.length > MAX_ROWS) throw new Error('WCA index capacity exceeded');
      for (const column of columns) column.fill(MISSING);
      for (const row of rows) {
        const e = FAMILY_333.indexOf(row.event_id);
        if (e < 0) continue;
        const i = index.count++;
        index.event[i] = e;
        index.rnd[i] = row.rnd;
        index.day[i] = row.day ?? NO_DATE;
        project(row.steps, columns, (i - start) * COLORS);
      }
      const size = (index.count - start) * COLORS;
      await Promise.all(columns.map(async (column, stage) => {
        const result = await file.write(column, 0, size, (stage * MAX_ROWS + start) * COLORS);
        if (result.bytesWritten !== size) throw new Error('Short WCA index write');
      }));
    }
    return index;
  } catch (err) {
    await file.close();
    throw err;
  }
}

// The steps publisher replaces the metadata row in the same transaction as
// every full/delta import. xmin distinguishes two publishes on the same day.
export async function warmWcaDifficultyIndex() {
  if (building) return building;
  if (Date.now() < retryAfter) return;
  building = (async () => {
    const [meta] = await sql`SELECT xmin::text AS revision, (layout->>'length')::int AS slots
                            FROM wca_scramble_steps_meta WHERE id = 1`;
    if (!meta || ready?.revision === meta.revision || !(meta.slots > 0)
        || meta.slots > MAX_SLOTS || meta.slots % COLORS) return;
    const started = performance.now();
    const next = await build(meta.revision, meta.slots);
    try {
      const [current] = await sql`SELECT xmin::text AS revision FROM wca_scramble_steps_meta WHERE id = 1`;
      if (current?.revision !== next.revision) return;
      const previous = ready;
      ready = next;
      console.info('[wca-scrambles] index ready', { rows: ready.count, slots: ready.slots, ms: Math.round(performance.now() - started) });
      await previous?.file.close();
    } finally {
      if (next !== ready) await next.file.close();
    }
  })().catch(err => {
    retryAfter = Date.now() + 60_000;
    console.error('[wca-scrambles] index unavailable, using SQL', err);
  }).finally(() => { building = undefined; });
  return building;
}

interface DifficultySelection {
  revision: string;
  slots: number[];
  events: string[];
  bins: number[];
  from: string;
  to: string;
  optimal: boolean;
}

interface DifficultyKey { event: string; rnd: number }

// Only one disk read per stage even if several timers request it together.
async function readStage(index: Index, stage: number) {
  const data = Buffer.allocUnsafe(index.count * COLORS);
  const { bytesRead } = await index.file.read(data, 0, data.length, stage * MAX_ROWS * COLORS);
  if (bytesRead !== data.length) throw new Error('Short WCA index read');
  return data;
}

export async function sampleDifficulty(input: DifficultySelection, count: number): Promise<{ keys: DifficultyKey[]; complete: boolean } | null> {
  const index = ready;
  if (!index || index.revision !== input.revision) {
    void warmWcaDifficultyIndex();
    return null;
  }
  const stage = Math.floor((input.slots[0] - 1) / COLORS);
  if (!Number.isInteger(stage) || stage < 0 || stage * COLORS >= index.slots
      || input.slots.some(slot => Math.floor((slot - 1) / COLORS) !== stage)
      || input.events.some(e => !FAMILY_333.includes(e))) return null;
  const { reads } = index;
  let read = reads.get(stage);
  if (!read) {
    if (reads.size >= 3) return null;
    read = readStage(index, stage).finally(() => reads.delete(stage));
    reads.set(stage, read);
  }
  const data = await read;
  const colors = input.slots.map(slot => (slot - 1) % COLORS);
  const bins = new Uint8Array(256);
  for (const bin of input.bins) bins[bin] = 1;
  const events = FAMILY_333.map(e => input.events.includes(e));
  const from = input.from ? Date.parse(input.from) / 86400000 : -Infinity;
  const to = input.to ? Date.parse(input.to) / 86400000 : Infinity;
  const dated = !!(input.from || input.to);
  const matchesRow = (i: number) => {
    if (!events[index.event[i]]) return false;
    if (dated && (index.day[i] === NO_DATE || index.day[i] < from || index.day[i] > to)) return false;
    let best = MISSING;
    for (let c = 0; c < colors.length; c++) best = Math.min(best, data[i * COLORS + colors[c]]);
    return bins[best] === 1;
  };
  const keyFor = (i: number) => ({ event: FAMILY_333[index.event[i]], rnd: index.rnd[i] });
  const target = input.optimal ? count * 2 : count;
  // Common bins need a few hundred random probes. A miss never means
  // "no matches": discard the probes and check the entire column below.
  if (index.count > MAX_PROBES) {
    const hits = new Set<number>();
    for (let i = 0; i < MAX_PROBES; i++) {
      const row = Math.floor(Math.random() * index.count);
      if (matchesRow(row)) hits.add(row);
      if (hits.size === target) return { keys: Array.from(hits, keyFor), complete: false };
    }
  }
  const matches = new Uint32Array(index.count);
  let size = 0;
  for (let i = 0; i < index.count; i++) {
    if (matchesRow(i)) matches[size++] = i;
  }
  // Unbiased partial Fisher-Yates. For optimal mode include extra candidates
  // for rows without equivalents. The caller may only declare exhaustion if
  // all candidates were checked, never on a short sample.
  const take = Math.min(size, target);
  const result: DifficultyKey[] = [];
  for (let i = 0; i < take; i++) {
    const pick = Math.floor(Math.random() * size);
    const row = matches[pick];
    matches[pick] = matches[--size];
    result.push(keyFor(row));
  }
  return { keys: result, complete: size === 0 };
}
