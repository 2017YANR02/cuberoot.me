import { createHash } from 'node:crypto';
import type { EventCache } from './stats_event_cache.js';
import { existsSync, readFileSync } from 'node:fs';

export const STATS_BUILD_MANIFEST_FILE = 'stats-build-manifest.json';
export const STATS_BUILD_PLAN_FILE = 'stats-build-plan.json';

export type StatsSource = 'results' | 'people' | 'competitions';

export interface StatsSourceFingerprints {
  results: string;
  people: string;
  competitions: string;
}

export interface StatBuildRecord {
  input: string;
  output: string;
}

export interface StatsBuildManifest {
  schema: 1;
  codeFingerprint: string;
  sources: StatsSourceFingerprints;
  events?: EventCache;
  stats: Record<string, StatBuildRecord>;
  complete: boolean;
}

export interface StatsBuildPlan {
  schema: 1;
  day: string;
  codeFingerprint: string;
  sources: StatsSourceFingerprints;
  events?: EventCache;
  changedComps: string[];
  changedSources: StatsSource[];
  noChange: boolean;
  fullRebuild: boolean;
  reason: string;
}

export function readJsonFile<T>(path: string): T | null {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch {
    return null;
  }
}

export function hashLines(lines: Iterable<string>): string {
  const hash = createHash('sha256');
  for (const line of lines) hash.update(line + '\n');
  return hash.digest('hex');
}

export function hashResults(dump: string, day: string, labels: ReadonlyMap<string, bigint>): string {
  // PostgreSQL labels can exceed Number.MAX_SAFE_INTEGER. Encode exact decimal strings.
  const lines = Array.from(labels, ([id, label]) => JSON.stringify([id, label.toString()]));
  return hashLines([dump, day, ...lines.sort()]);
}

export function hashSourceInputs(
  dependencies: readonly StatsSource[],
  sources: StatsSourceFingerprints,
): string {
  return hashLines(dependencies.map(source => `${source}=${sources[source]}`));
}
