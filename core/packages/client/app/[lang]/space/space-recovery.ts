/**
 * Small, renderer-independent recovery primitives for the Cube space.
 *
 * Keeping this module free of Three.js makes it safe to use from loading
 * boundaries and from tests that do not have a WebGL implementation.
 */

export type SpaceFailureKind = 'asset' | 'network' | 'webgl' | 'memory' | 'unknown';
export type MemoryPressure = 'normal' | 'constrained' | 'critical';

export interface RecoverySafeZone {
  sceneId: string;
  x: number;
  y: number;
  z: number;
  yaw?: number;
  mode?: string;
  updatedAt?: number;
}

export interface MemorySnapshot {
  deviceMemory?: number;
  jsHeapSizeLimit?: number;
  usedJSHeapSize?: number;
  totalJSHeapSize?: number;
}

export const SPACE_RECOVERY_KEY = 'cuberoot.space.recovery.v1';
const MAX_SAFE_ZONES = 8;
const MIN_ZONE_DISTANCE = 1.5;
const MIN_ZONE_INTERVAL_MS = 900;
const RETRY_DELAYS_MS = [250, 1_000, 2_500, 5_000] as const;

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validZone(value: unknown): value is RecoverySafeZone {
  if (!value || typeof value !== 'object') return false;
  const zone = value as Partial<RecoverySafeZone>;
  return typeof zone.sceneId === 'string' && zone.sceneId.length > 0 && zone.sceneId.length <= 96 &&
    finite(zone.x) && finite(zone.y) && finite(zone.z) &&
    (zone.yaw === undefined || finite(zone.yaw)) &&
    (zone.mode === undefined || typeof zone.mode === 'string');
}

function getStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try { return window.localStorage; } catch { return null; }
}

/** Read only validated coordinates. Corrupt storage is ignored and replaced on the next save. */
export function readRecoverySafeZones(storage?: Storage | null): RecoverySafeZone[] {
  const target = getStorage(storage);
  if (!target) return [];
  try {
    const raw = JSON.parse(target.getItem(SPACE_RECOVERY_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter(validZone).slice(0, MAX_SAFE_ZONES).map(zone => ({
      ...zone,
      updatedAt: finite(zone.updatedAt) ? zone.updatedAt : undefined,
    }));
  } catch { return []; }
}

export function writeRecoverySafeZones(zones: readonly RecoverySafeZone[], storage?: Storage | null): boolean {
  const target = getStorage(storage);
  if (!target) return false;
  const clean = zones.filter(validZone).slice(0, MAX_SAFE_ZONES).map(zone => ({
    ...zone,
    updatedAt: finite(zone.updatedAt) ? zone.updatedAt : Date.now(),
  }));
  try {
    target.setItem(SPACE_RECOVERY_KEY, JSON.stringify(clean));
    return true;
  } catch { return false; }
}

/** Keep the newest point for each scene and bound the amount persisted. */
export function rememberRecoverySafeZone(zone: RecoverySafeZone, storage?: Storage | null): RecoverySafeZone[] {
  if (!validZone(zone)) return readRecoverySafeZones(storage);
  const next = { ...zone, updatedAt: finite(zone.updatedAt) ? zone.updatedAt : Date.now() };
  const zones = readRecoverySafeZones(storage)
    .filter(existing => existing.sceneId !== next.sceneId)
    .concat(next)
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    .slice(0, MAX_SAFE_ZONES);
  writeRecoverySafeZones(zones, storage);
  return zones;
}

export function nearestRecoverySafeZone(
  position: Pick<RecoverySafeZone, 'x' | 'y' | 'z'>,
  zones: readonly RecoverySafeZone[],
  sceneId?: string,
): RecoverySafeZone | undefined {
  if (!finite(position.x) || !finite(position.y) || !finite(position.z)) return undefined;
  let best: RecoverySafeZone | undefined;
  let bestDistance = Infinity;
  for (const zone of zones) {
    if (!validZone(zone) || sceneId && zone.sceneId !== sceneId) continue;
    const distance = Math.hypot(zone.x - position.x, zone.y - position.y, zone.z - position.z);
    if (distance < bestDistance) { best = zone; bestDistance = distance; }
  }
  return best;
}

export function readMemorySnapshot(): MemorySnapshot {
  if (typeof navigator === 'undefined') return {};
  const nav = navigator as Navigator & { deviceMemory?: number };
  const performanceMemory = (typeof performance !== 'undefined'
    ? performance as Performance & { memory?: MemorySnapshot }
    : undefined)?.memory;
  return {
    deviceMemory: finite(nav.deviceMemory) ? nav.deviceMemory : undefined,
    jsHeapSizeLimit: finite(performanceMemory?.jsHeapSizeLimit) ? performanceMemory?.jsHeapSizeLimit : undefined,
    usedJSHeapSize: finite(performanceMemory?.usedJSHeapSize) ? performanceMemory?.usedJSHeapSize : undefined,
    totalJSHeapSize: finite(performanceMemory?.totalJSHeapSize) ? performanceMemory?.totalJSHeapSize : undefined,
  };
}

export function memoryPressure(snapshot: MemorySnapshot = readMemorySnapshot()): MemoryPressure {
  const heapRatio = snapshot.jsHeapSizeLimit && snapshot.usedJSHeapSize
    ? snapshot.usedJSHeapSize / snapshot.jsHeapSizeLimit
    : snapshot.totalJSHeapSize && snapshot.usedJSHeapSize
      ? snapshot.usedJSHeapSize / snapshot.totalJSHeapSize
      : undefined;
  if (heapRatio !== undefined && heapRatio >= 0.94) return 'critical';
  if (snapshot.deviceMemory !== undefined && snapshot.deviceMemory <= 1) return 'critical';
  if (heapRatio !== undefined && heapRatio >= 0.82) return 'constrained';
  if (snapshot.deviceMemory !== undefined && snapshot.deviceMemory <= 2) return 'constrained';
  return 'normal';
}

export function isWebGLContextLost(error: unknown): boolean {
  if (typeof Event !== 'undefined' && error instanceof Event && error.type === 'webglcontextlost') return true;
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /webgl|gpu|context\s*lost|context\s*reset/i.test(message);
}

export function isNetworkFailure(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (typeof DOMException !== 'undefined' && error instanceof DOMException && error.name === 'AbortError') return true;
  if (error instanceof TypeError) return true;
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /network|offline|fetch|load(?:ing)?\s+failed|failed\s+to\s+(?:fetch|load)|timeout|503|504/i.test(message);
}

export function classifySpaceFailure(error: unknown, fallback: SpaceFailureKind = 'unknown'): SpaceFailureKind {
  if (isWebGLContextLost(error)) return 'webgl';
  if (isNetworkFailure(error)) return 'network';
  if (memoryPressure() === 'critical') return 'memory';
  return fallback;
}

export function retryDelay(attempt: number): number {
  if (!finite(attempt) || attempt < 0) return RETRY_DELAYS_MS[0];
  return RETRY_DELAYS_MS[Math.min(RETRY_DELAYS_MS.length - 1, Math.floor(attempt))];
}

export class SpaceRecoveryController {
  private readonly zones: RecoverySafeZone[];
  private readonly attempts = new Map<string, number>();
  private lastWrite?: RecoverySafeZone;

  constructor(private readonly storage?: Storage | null) {
    this.zones = readRecoverySafeZones(storage);
  }

  get memoryPressure(): MemoryPressure { return memoryPressure(); }

  recordSafeZone(zone: RecoverySafeZone): RecoverySafeZone[] {
    if (!validZone(zone)) return this.zones;
    const previous = this.lastWrite;
    if (previous && previous.sceneId === zone.sceneId &&
      Math.hypot(previous.x - zone.x, previous.y - zone.y, previous.z - zone.z) < MIN_ZONE_DISTANCE &&
      Date.now() - (previous.updatedAt ?? 0) < MIN_ZONE_INTERVAL_MS) return this.zones;
    const next = rememberRecoverySafeZone(zone, this.storage);
    this.zones.splice(0, this.zones.length, ...next);
    this.lastWrite = { ...zone, updatedAt: Date.now() };
    return this.zones;
  }

  nearest(position: Pick<RecoverySafeZone, 'x' | 'y' | 'z'>, sceneId?: string) {
    return nearestRecoverySafeZone(position, this.zones, sceneId);
  }

  nextRetry(key: string): number {
    const attempt = this.attempts.get(key) ?? 0;
    this.attempts.set(key, attempt + 1);
    return retryDelay(attempt);
  }

  resetRetry(key: string) { this.attempts.delete(key); }
}
