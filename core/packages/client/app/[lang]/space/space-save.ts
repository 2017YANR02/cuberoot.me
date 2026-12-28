import { persistItem } from '@/lib/safe-storage';
import {
  BRIDGE_LIGHTS, ENVIRONMENTS, RIVER_COLORS, ROOMS, WEATHER, validSceneTime,
  type BridgeLight, type Environment, type RiverColor, type RoomStyle, type Weather,
} from './space-state';
import { checkedControls, type ControlMode, type TravelPreferences, type TravelSettings } from './space-travel-settings';
import { type SoundSettings } from './space-travel-audio';
import { SPACE_QUALITY_KEY, SPACE_SESSION_KEY } from './space-storage';

/** A small, versioned snapshot kept separately from the editable cube layout. */
export const SPACE_SESSION_VERSION = 1 as const;
export { SPACE_QUALITY_KEY, SPACE_SESSION_KEY } from './space-storage';

export const SPACE_NAVIGATIONS = ['orbit', 'walk', 'bike', 'car', 'ship', 'drone'] as const;
export type SpaceNavigation = typeof SPACE_NAVIGATIONS[number];
export const SPACE_EDITOR_MODES = ['translate', 'rotate', 'twist'] as const;
export type SpaceEditorMode = typeof SPACE_EDITOR_MODES[number];
export const SPACE_QUALITIES = ['auto', 'low', 'medium', 'high'] as const;
export type SpaceQuality = typeof SPACE_QUALITIES[number];

export type SpacePlayerSnapshot = {
  view: string;
  navigation: SpaceNavigation;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  zoom: number;
};

export type SpaceSessionInput = SpacePlayerSnapshot & {
  environment?: Environment;
  room?: RoomStyle;
  weather?: Weather;
  weatherMotion?: boolean;
  timeOfDay?: string;
  riverColor?: RiverColor;
  bridgeLight?: BridgeLight;
  editorMode?: SpaceEditorMode;
  controlMode?: ControlMode;
  controls?: TravelPreferences;
  sound?: SoundSettings;
  quality?: SpaceQuality;
  discovered?: string[];
  paused?: boolean;
};

export type SpaceSession = SpaceSessionInput & {
  version: typeof SPACE_SESSION_VERSION;
  savedAt: number;
};

const DEFAULT_SOUND: SoundSettings = { enabled: true, volume: 65 };
const DEFAULT_PLAYER: SpacePlayerSnapshot = {
  view: 'home', navigation: 'orbit', position: [0, 0, 0], target: [0, 0, 0], fov: 42, zoom: 50,
};

function finiteNumber(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function vector(value: unknown, max = 20_000): value is [number, number, number] {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(item => finiteNumber(item, -max, max))) return false;
  return true;
}

function choice<T extends string>(value: unknown, values: readonly T[]): value is T {
  return typeof value === 'string' && values.includes(value as T);
}

function boundedString(value: unknown, fallback: string, max = 96) {
  return typeof value === 'string' && value.length > 0 && value.length <= max && /^[a-zA-Z0-9_-]+$/.test(value)
    ? value : fallback;
}

function checkedSound(value: unknown): SoundSettings {
  if (!value || typeof value !== 'object') return { ...DEFAULT_SOUND };
  const candidate = value as Partial<SoundSettings>;
  return {
    enabled: typeof candidate.enabled === 'boolean' ? candidate.enabled : DEFAULT_SOUND.enabled,
    volume: finiteNumber(candidate.volume, 1, 100) ? Math.round(candidate.volume) : DEFAULT_SOUND.volume,
  };
}

function checkedPreferences(value: unknown): TravelPreferences {
  if (!value || typeof value !== 'object') return {};
  const candidate = value as Record<string, unknown>;
  const result: TravelPreferences = {};
  for (const mode of ['walk', 'bike', 'car', 'ship', 'drone', 'indoorDrone', 'cruise'] as ControlMode[]) {
    if (candidate[mode] && typeof candidate[mode] === 'object') {
      result[mode] = checkedControls(mode, candidate[mode] as Partial<TravelSettings>);
    }
  }
  return result;
}

/**
 * Normalize untrusted storage data. Invalid optional values fall back to a
 * safe default. A malformed position is rejected so a bad save can never
 * move the camera to an unbounded coordinate.
 */
export function normalizeSpaceSession(value: unknown): SpaceSession | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (raw.version !== SPACE_SESSION_VERSION || !vector(raw.position) || !vector(raw.target)) return null;
  const position: SpacePlayerSnapshot = {
    view: boundedString(raw.view, DEFAULT_PLAYER.view),
    navigation: choice(raw.navigation, SPACE_NAVIGATIONS) ? raw.navigation : DEFAULT_PLAYER.navigation,
    position: raw.position,
    target: raw.target,
    fov: finiteNumber(raw.fov, 1, 120) ? raw.fov : DEFAULT_PLAYER.fov,
    zoom: finiteNumber(raw.zoom, 0, 100) ? raw.zoom : DEFAULT_PLAYER.zoom,
  };
  const session: SpaceSession = {
    version: SPACE_SESSION_VERSION,
    savedAt: finiteNumber(raw.savedAt, 0, Number.MAX_SAFE_INTEGER) ? raw.savedAt : Date.now(),
    ...position,
    environment: choice(raw.environment, Object.keys(ENVIRONMENTS) as Environment[]) ? raw.environment : undefined,
    room: choice(raw.room, Object.keys(ROOMS) as RoomStyle[]) ? raw.room : undefined,
    weather: choice(raw.weather, Object.keys(WEATHER) as Weather[]) ? raw.weather : undefined,
    weatherMotion: typeof raw.weatherMotion === 'boolean' ? raw.weatherMotion : undefined,
    timeOfDay: validSceneTime(raw.timeOfDay) ? raw.timeOfDay : undefined,
    riverColor: choice(raw.riverColor, Object.keys(RIVER_COLORS) as RiverColor[]) ? raw.riverColor : undefined,
    bridgeLight: choice(raw.bridgeLight, Object.keys(BRIDGE_LIGHTS) as BridgeLight[]) ? raw.bridgeLight : undefined,
    editorMode: choice(raw.editorMode, SPACE_EDITOR_MODES) ? raw.editorMode : 'translate',
    controlMode: choice(raw.controlMode, ['walk', 'bike', 'car', 'ship', 'drone', 'indoorDrone', 'cruise'] as ControlMode[])
      ? raw.controlMode : 'cruise',
    controls: checkedPreferences(raw.controls),
    sound: checkedSound(raw.sound),
    quality: choice(raw.quality, SPACE_QUALITIES) ? raw.quality : 'auto',
    discovered: Array.isArray(raw.discovered)
      ? raw.discovered.filter((item): item is string => boundedString(item, '', 120) !== '').slice(0, 512)
      : [],
    paused: raw.paused === true,
  };
  return session;
}

function normalizedInput(input: SpaceSessionInput): SpaceSession | null {
  return normalizeSpaceSession({ ...input, version: SPACE_SESSION_VERSION, savedAt: Date.now() });
}

export function loadSpaceSession(): SpaceSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SPACE_SESSION_KEY);
    return raw ? normalizeSpaceSession(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function loadSpaceQuality(): SpaceQuality {
  if (typeof window === 'undefined') return 'auto';
  try {
    const value = localStorage.getItem(SPACE_QUALITY_KEY);
    return choice(value, SPACE_QUALITIES) ? value : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveSpaceQuality(value: SpaceQuality): boolean {
  return persistItem(SPACE_QUALITY_KEY, value);
}

let pendingTimer: number | undefined;
let pendingIdle: number | undefined;

function cancelPendingSave() {
  if (pendingTimer !== undefined) window.clearTimeout(pendingTimer);
  if (pendingIdle !== undefined) {
    const cancel = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
    cancel?.(pendingIdle);
  }
  pendingTimer = undefined;
  pendingIdle = undefined;
}

function writeSpaceSession(input: SpaceSessionInput): boolean {
  const session = normalizedInput(input);
  return !!session && persistItem(SPACE_SESSION_KEY, JSON.stringify(session));
}

/** Write when the browser is idle so frequent camera updates never block a frame. */
export function scheduleSpaceSessionSave(input: SpaceSessionInput) {
  if (typeof window === 'undefined') return;
  cancelPendingSave();
  const write = () => {
    pendingTimer = undefined;
    pendingIdle = undefined;
    writeSpaceSession(input);
  };
  const requestIdle = (window as unknown as {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  }).requestIdleCallback;
  if (requestIdle) pendingIdle = requestIdle(write, { timeout: 1_000 });
  else pendingTimer = window.setTimeout(write, 250);
}

/** Flush the latest snapshot for pagehide or visibility changes. */
export function flushSpaceSessionSave(input: SpaceSessionInput): boolean {
  if (typeof window === 'undefined') return false;
  cancelPendingSave();
  return writeSpaceSession(input);
}
