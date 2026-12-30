import { persistItem } from '@/lib/safe-storage';
import { onIdle } from '@/lib/on-idle';
import {
  BRIDGE_LIGHTS, ENVIRONMENTS, RIVER_COLORS, ROOMS, WEATHER, validSceneTime,
  layoutTime, type Layout, type BridgeLight, type Environment, type RiverColor, type RoomStyle, type Weather,
} from './space-state';
import { controlModes, isRoadVehicle, SPACE_NAVIGATIONS, type Vehicle } from './space-travel-modes';
import { checkedControls, SHANGHAI_ORBIT, type ControlMode, type TravelPreferences, type TravelSettings } from './space-travel-settings';
import { type SoundSettings } from './space-travel-audio';
import { SPACE_QUALITY_KEY, SPACE_SESSION_KEY } from './space-storage';

/** A small, versioned snapshot kept separately from the editable cube layout. */
export const SPACE_SESSION_VERSION = 1 as const;
export { SPACE_QUALITY_KEY, SPACE_SESSION_KEY } from './space-storage';

export { SPACE_NAVIGATIONS } from './space-travel-modes';
export type SpaceNavigation = typeof SPACE_NAVIGATIONS[number];
export const SPACE_EDITOR_MODES = ['translate', 'rotate', 'twist'] as const;
export type SpaceEditorMode = typeof SPACE_EDITOR_MODES[number];
export const SPACE_QUALITIES = ['auto', 'low', 'medium', 'high'] as const;
export type SpaceQuality = typeof SPACE_QUALITIES[number];

export type SavedVehicle = {
  model?: import('./road-fleet/kit').CarModel;
  base: [number, number, number];
  yaw: number;
  look: number;
  pitch: number;
  chase: boolean;
  distance: number;
  lowered?: boolean;
  route?: {west:boolean; reverse:boolean; at:number; shift:number};
};
export type SavedParked=SavedVehicle & {kind:Vehicle};
export type SavedVessel = {
  kind: 'star' | 'antonis';
  view: 'bow' | 'helm' | 'chase';
  x: number; z: number; yaw: number;
  bearing: number; pitch: number;
};
export type SpacePlayerSnapshot = {
  view: string;
  navigation: SpaceNavigation;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  zoom: number;
  vehicle?: SavedVehicle;
  carChoice?: SavedVehicle['model'];
  parked?: SavedParked;
  vessel?: SavedVessel;
  swim?: { home: [number, number, number]; stamina: number };
  street?: boolean;
  revision?: string;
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

// The eye can sit a full orbit radius beyond the furthest target. Ground
// positions, vehicle bodies and swimming checkpoints keep their map bounds.
const CAMERA_LIMIT = SHANGHAI_ORBIT.maxTargetRadius + SHANGHAI_ORBIT.maxDistance;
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

// A linked Shanghai preview must preserve the saved room and camera. Its
// discoveries still belong to the same local journal as a normal city visit.
const DISCOVERY_KEY = 'cuberoot.space.landmarks.v1';

function checkedDiscoveries(value: unknown) {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  for (const id of value) {
    // Legacy snapshots held camera keys. The directory uses scene:camera.
    if (typeof id === 'string' && id.length <= 193 && /^[\w-]{1,96}(?::[\w-]{1,96})?$/.test(id)) ids.add(id);
    if (ids.size >= 4096) break;
  }
  return [...ids];
}

export function loadSpaceDiscoveries(session: SpaceSession | null): string[] {
  const saved = session?.discovered ?? [];
  try {
    const local = checkedDiscoveries(JSON.parse(localStorage.getItem(DISCOVERY_KEY) ?? '[]'));
    return checkedDiscoveries([...local, ...saved]);
  } catch { return saved; }
}

export function saveSpaceDiscoveries(ids: string[]) {
  return persistItem(DISCOVERY_KEY, JSON.stringify(checkedDiscoveries(ids)));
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
  for (const mode of controlModes) {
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
  const limit = raw.navigation === 'orbit' || raw.navigation === 'drone' ? CAMERA_LIMIT : undefined;
  if (raw.version !== SPACE_SESSION_VERSION || !vector(raw.position, limit) || !vector(raw.target, limit)) return null;
  const position: SpacePlayerSnapshot = {
    view: boundedString(raw.view, DEFAULT_PLAYER.view),
    navigation: choice(raw.navigation, SPACE_NAVIGATIONS) ? raw.navigation : DEFAULT_PLAYER.navigation,
    position: raw.position,
    target: raw.target,
    fov: finiteNumber(raw.fov, 1, 120) ? raw.fov : DEFAULT_PLAYER.fov,
    zoom: finiteNumber(raw.zoom, 0, 100) ? raw.zoom : DEFAULT_PLAYER.zoom,
  };
  // Accept earlier camera-only saves. Never trust a vehicle's body, helm or
  // return-to-shore point just because its camera passed validation.
  const parked=raw.parked as Partial<SavedParked>|undefined;
  const vessel=raw.vessel as Partial<SavedVessel> | undefined;
  const swim=raw.swim as Partial<SpacePlayerSnapshot['swim'] & object> | undefined;
  const angle=(value:unknown):value is number=>finiteNumber(value,-1e6,1e6);
  function roadVehicle(kind:Vehicle,value:unknown):SavedVehicle|undefined {
    const vehicle=value as Partial<SavedVehicle>|undefined;
    if (!vehicle || !vector(vehicle.base)||!angle(vehicle.yaw)||!angle(vehicle.look)||!angle(vehicle.pitch)) return;
    const saved:SavedVehicle={base:vehicle.base,yaw:vehicle.yaw,look:vehicle.look,pitch:vehicle.pitch,
      chase:vehicle.chase===true,distance:finiteNumber(vehicle.distance,0,1e9)?vehicle.distance:0};
    if (kind==='car' && (vehicle.model==='u9x'||vehicle.model==='tractor')) saved.model=vehicle.model;
    if (saved.model==='tractor' && vehicle.lowered===true) saved.lowered=true;
    const route=vehicle.route;
    if (route && typeof route.west==='boolean' && typeof route.reverse==='boolean' &&
        finiteNumber(route.at,0,1e6) && finiteNumber(route.shift,-8,8)) {
      saved.route={west:route.west,reverse:route.reverse,at:route.at,shift:route.shift};
    }
    return saved;
  }
  if (isRoadVehicle(position.navigation)) {
    const ride=roadVehicle(position.navigation,raw.vehicle);
    if (ride) position.vehicle=ride;
  } else if (raw.environment==='shanghai' && parked && isRoadVehicle(parked.kind)) {
    const ride=roadVehicle(parked.kind,parked);
    if (ride) position.parked={...ride,kind:parked.kind};
  }
  // Riding a motorcycle must not replace the car selected in the garage.
  if (raw.environment==='shanghai' && position.navigation!=='car' &&
      (raw.carChoice==='u9x' || raw.carChoice==='tractor')) position.carChoice=raw.carChoice;
  if (position.navigation==='ship' && vessel && (vessel.kind==='star'||vessel.kind==='antonis') &&
      (vessel.view==='bow'||vessel.view==='helm'||vessel.view==='chase') &&
      finiteNumber(vessel.x,-20000,20000) && finiteNumber(vessel.z,-20000,20000) &&
      angle(vessel.yaw) && angle(vessel.bearing) && angle(vessel.pitch)) {
    position.vessel={kind:vessel.kind,view:vessel.view,x:vessel.x,z:vessel.z,yaw:vessel.yaw,
      bearing:vessel.bearing,pitch:vessel.pitch};
  }
  if (position.navigation==='walk') {
    if (typeof raw.street==='boolean') position.street=raw.street;
    if (swim && vector(swim.home)) position.swim={home:swim.home,stamina:finiteNumber(swim.stamina,0,1)?swim.stamina:1};
  }
  if (typeof raw.revision==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(raw.revision)) position.revision=raw.revision;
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
    controlMode: choice(raw.controlMode, controlModes)
      ? raw.controlMode : 'cruise',
    controls: checkedPreferences(raw.controls),
    sound: checkedSound(raw.sound),
    quality: choice(raw.quality, SPACE_QUALITIES) ? raw.quality : 'auto',
    discovered: checkedDiscoveries(raw.discovered),
    paused: raw.paused === true,
  };
  return session;
}

function normalizedInput(input: SpaceSessionInput): SpaceSession | null {
  const save = { ...input, version: SPACE_SESSION_VERSION, savedAt: Date.now() };
  const session = normalizeSpaceSession(save);
  if (!session && (input.navigation === 'drone' || input.navigation === 'orbit') &&
      vector(input.position, Number.MAX_VALUE) && vector(input.target, Number.MAX_VALUE)) {
    // Free flight is unbounded. Keep this trip's mode, preset and preferences
    // instead of reviving an older journey. A zero sightline uses view().
    return normalizeSpaceSession({ ...save, position: [0, 0, 0], target: [0, 0, 0] });
  }
  return session;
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

// Deep links open on the requested landmark. Only a reload of the same
// entry in the same tab may replace that landing with a live trip. Keep it
// separate from the player's default layout and from other browser tabs.
const TAB_SAVE=SPACE_SESSION_KEY+'.tab';
function tabEntry() {
  const {pathname,search}=window.location;
  const key=(window as Window & {navigation?:{currentEntry?:{key?:string}}}).navigation?.currentEntry?.key;
  // A workshop or a track is a temporary layer above the same trip.
  // Closing those layers on reload must not send the car back to the
  // landmark. Other query settings still belong to the landing request.
  const query=new URLSearchParams(search);
  query.delete('vehicle');
  query.delete('track');
  return JSON.stringify([pathname,query.size?'?'+query.toString():'',key]);
}

// Remember only controls that must return to neutral, never a driving command.
// A new Gamepad API can report an empty list until after the trip has loaded.
const TAB_PAD=TAB_SAVE+'.blocked';
type TabPadBlock={entry:string;mask:number};
function tabPadBlocks():TabPadBlock[] {
  try {
    const saved=JSON.parse(sessionStorage.getItem(TAB_PAD) || 'null');
    return (Array.isArray(saved)?saved:[saved]).filter(v=>typeof v?.entry==='string' &&
      Number.isInteger(v.mask) && v.mask>0 && v.mask<=0xfff).slice(0,4);
  } catch { return []; }
}

export function loadTabPadBlock():number {
  try {
    const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type!=='reload' && nav?.type!=='back_forward') return 0;
    const entry=tabEntry(),blocks=tabPadBlocks(),index=blocks.findIndex(v=>v.entry===entry);
    if (index<0) return 0;
    const [saved]=blocks.splice(index,1);
    if (blocks.length) sessionStorage.setItem(TAB_PAD,JSON.stringify(blocks));
    else sessionStorage.removeItem(TAB_PAD);
    return saved.mask;
  } catch { return 0; }
}

export function saveTabPadBlock(mask:number|undefined) {
  if (mask===undefined) return;
  try {
    if (!mask) { sessionStorage.removeItem(TAB_PAD); return; }
    // Bound history as for checkpoints. A confirmed release applies to
    // older entries too, but a new press belongs only to this entry.
    const entry=tabEntry();
    const older=tabPadBlocks().filter(v=>v.entry!==entry && (v.mask & mask))
      .slice(0,3).map(v=>({entry:v.entry,mask:v.mask & mask}));
    sessionStorage.setItem(TAB_PAD,JSON.stringify([{entry,mask},...older]));
  } catch { /* Session storage is optional. */ }
}

// Opening and then reloading the vehicle workshop creates a second history
// key. Keep a bounded set of recent landings, including legacy single saves.
function tabCheckpoints(): {entry:string;session:unknown}[] {
  try {
    const value=JSON.parse(sessionStorage.getItem(TAB_SAVE) || 'null');
    return (Array.isArray(value)?value:[value]).filter(item=>typeof item?.entry==='string').slice(0,4);
  } catch { return []; }
}

export function loadSpaceTab(): SpaceSession|null {
  if (typeof window==='undefined') return null;
  try {
    const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type!=='reload' && navigation?.type!=='back_forward') return null;
    const entry=tabEntry();
    const checkpoint=tabCheckpoints().find(item=>item.entry===entry);
    return checkpoint ? normalizeSpaceSession(checkpoint.session) : null;
  } catch { return null; }
}

export function saveSpaceTab(input:SpaceSessionInput) {
  const session=normalizedInput(input);
  if (!session) return;
  try {
    const entry=tabEntry();
    const older=tabCheckpoints().filter(item=>item.entry!==entry).slice(0,3);
    sessionStorage.setItem(TAB_SAVE,JSON.stringify([{entry,session},...older]));
  }
  catch { /* Private browsing may disable session storage. */ }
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

let pendingSave: { input: SpaceSessionInput; cancel: () => void } | undefined;

// A committed edit can outlive a pending camera save. Drop only superseded
// fields, so recovery uses the layout without replacing a newer checkpoint.
export function clearStaleSessionWeather(stored: Layout, shown: Layout, next: Layout) {
  const keys = ['weather', 'weatherMotion', 'timeOfDay', 'riverColor', 'bridgeLight'] as const;
  const changed = keys.filter(key => stored[key] !== next[key] || shown[key] !== next[key]);
  if (!changed.length) return;
  const before = [stored, shown].map(layout => ({
    ...layout, weather: layout.weather ?? 'sunny', timeOfDay: layoutTime(layout),
  }));
  const clear = (session: SpaceSessionInput) => {
    if ((session.room && session.room !== (next.room ?? 'minimal')) ||
        (session.environment && session.environment !== (next.environment ?? 'original'))) return false;
    const stale = changed.filter(key => session[key] !== undefined && session[key] !== next[key] &&
      before.some(layout => session[key] === layout[key]));
    for (const key of stale) delete session[key];
    return stale.length > 0;
  };
  if (pendingSave) clear(pendingSave.input);
  const saved = loadSpaceSession();
  if (saved && clear(saved)) persistItem(SPACE_SESSION_KEY, JSON.stringify(saved));
}

function writeSpaceSession(input: SpaceSessionInput): boolean {
  const session = normalizedInput(input);
  return !!session && persistItem(SPACE_SESSION_KEY, JSON.stringify(session));
}

/** Write when the browser is idle so frequent camera updates never block a frame. */
export function scheduleSpaceSessionSave(input: SpaceSessionInput) {
  if (typeof window === 'undefined') return;
  pendingSave?.cancel();
  const queued = { ...input };
  const cancel = onIdle(() => {
    if (pendingSave?.input !== queued) return;
    pendingSave = undefined;
    writeSpaceSession(queued);
  }, { timeout: 1_000, fallbackDelay: 250 });
  pendingSave = { input: queued, cancel };
}

/** Flush the latest snapshot for pagehide or visibility changes. */
export function flushSpaceSessionSave(input: SpaceSessionInput): boolean {
  if (typeof window === 'undefined') return false;
  pendingSave?.cancel();
  pendingSave = undefined;
  return writeSpaceSession(input);
}
