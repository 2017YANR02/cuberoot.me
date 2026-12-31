import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Metric = 'single' | 'average';
type Frame = { d: string; rows: { p: string; v: number }[] };
type Scope = Record<Metric, Frame[]>;
interface DayIndex {
  version: string;
  days: [number, string][];
  files: Record<string, string>;
}

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const valid = (s: string) => /^[a-f0-9]{64}$/.test(s);

// Reuse the verified public frames, never the mutable ranking trees. Replaying
// result rows is cheap. Scanning every active person on every past day is not.
export class SorDailyCache {
  private readonly directory: string;
  private readonly index: DayIndex;
  private readonly previous = new Map<string, Scope>();
  private readonly cursors = new Map<string, number>();
  readonly through: number;

  constructor(directory: string, version: string, days: [number, string][]) {
    this.directory = directory;
    this.index = { version, days, files: {} };
    this.through = 0;
    const path = join(directory, 'day-index.json');
    if (!existsSync(path)) return;
    try {
      const old: DayIndex = JSON.parse(readFileSync(path, 'utf8'));
      if (!valid(version) || old.version !== version || !valid(old.files['world'])) return;
      // Compare the ordered dates, not just keys. A deleted day also invalidates
      // every subsequent ranking, even if the later results didn't change.
      let n = 0;
      while (n < days.length && days[n][0] === old.days[n]?.[0] && days[n][1] === old.days[n][1]) n++;
      if (!n) return;
      for (const [key, digest] of Object.entries(old.files)) {
        if (!/^(world|(continent|country)\/[A-Za-z0-9_-]+)$/.test(key)) throw Error('Invalid race path');
        const raw = readFileSync(join(directory, key + '.json'), 'utf8');
        if (sha(raw) !== digest) throw Error('Race data changed');
        this.previous.set(key, JSON.parse(raw));
      }
      this.through = days[n - 1][0];
      console.log('[sor-daily] verified ' + n + '/' + days.length + ' days through ' + this.through);
    } catch {
      this.previous.clear();
      console.warn('[sor-daily] incomplete cache, rebuilding all days');
    }
  }

  has(key: string) { return this.previous.has(key); }

  // Files only contain frames for days on which the order changed.
  frame(key: string, metric: Metric, date: string) {
    const frames = this.previous.get(key)?.[metric];
    if (!frames) return;
    const cursor = metric + '/' + key;
    const i = this.cursors.get(cursor) ?? 0;
    if (frames[i]?.d !== date) return;
    this.cursors.set(cursor, i + 1);
    return frames[i].rows;
  }

  save(key: string, data: Scope) {
    const raw = JSON.stringify(data);
    writeFileSync(join(this.directory, key + '.json'), raw);
    this.index.files[key] = sha(raw);
  }

  finish() {
    if (valid(this.index.version)) writeFileSync(join(this.directory, 'day-index.json'), JSON.stringify(this.index));
  }
}
