// Each vehicle keeps its own controls. For drones the setting is a velocity,
// for ground and water travel it scales the vehicle's normal operating range.
import { controlModes, type ControlMode } from './space-travel-modes';
export type { ControlMode } from './space-travel-modes';

// The HUD and the keyboard share one layout across all travel modes.
export const TRAVEL_DIRECTIONS = [
  { key: 'W', move: 'forward', arrow: 'ArrowUp', look: 'look-up' },
  { key: 'A', move: 'left', arrow: 'ArrowLeft', look: 'look-left' },
  { key: 'S', move: 'back', arrow: 'ArrowDown', look: 'look-down' },
  { key: 'D', move: 'right', arrow: 'ArrowRight', look: 'look-right' },
] as const;
export const travelKeys = new Map<string, string>(
  TRAVEL_DIRECTIONS.flatMap(({ key, move, arrow, look }) => [[`Key${key}`, move] as const, [arrow, look] as const]),
);

export type TravelSettings = {
  speed: number;
  sensitivity: number;
  invert: boolean;
  steady: boolean;
  vertical: number;
  steering: number;
  // Missing in older preferences. A saved ride may still carry its own camera.
  chase?: boolean;
};

export type PerspectiveMode = 'bike' | 'motorcycle' | 'drone' | 'indoorDrone';
export function hasPerspective(mode:ControlMode): mode is PerspectiveMode {
  return mode==='bike' || mode==='motorcycle' || isFlight(mode);
}

export const TRAVEL_KEY = 'cuberoot.space.travel.v1';
export const SHANGHAI_ORBIT = { maxTargetRadius: 20_000, maxDistance: 24_000 } as const;
export const DRONE_DEFAULT_SPEED = 10;
export const DRONE_MIN_SPEED = .1;
export const DRONE_MAX_SPEED = 2000;
export const DRONE_SPEEDS = [.1,.5,1,2,5,10,20,50,100,200,500,1000,2000] as const;
const paceSteps = [.25,.5,.75,1,1.25,1.5,1.75,2] as const;
export type TravelPreferences = Partial<Record<ControlMode,TravelSettings>>;
export const isFlight = (mode:ControlMode)=>mode==='drone'||mode==='indoorDrone';
export const speedSteps = (mode:ControlMode)=>isFlight(mode)?DRONE_SPEEDS:paceSteps;
export function nextSpeed(mode:ControlMode,speed:number,sign:number) {
  const list = speedSteps(mode);
  return sign>0 ? list.find(n=>n>speed) ?? list[list.length-1]
    : list.findLast(n=>n<speed) ?? list[0];
}
export function defaultControls(mode:ControlMode):TravelSettings {
  const speed = mode==='drone'?DRONE_DEFAULT_SPEED:mode==='indoorDrone'?2:1;
  return {speed, sensitivity:1, invert:false, steady:false, vertical:1, steering:1,
    ...(hasPerspective(mode) ? {chase:false} : {})};
}
export function checkedControls(mode:ControlMode,input:Partial<TravelSettings>):TravelSettings {
  const fallback = defaultControls(mode);
  const bounded = (v:number|undefined,min:number,max:number,base=1) =>
    typeof v==='number' && Number.isFinite(v) ? Math.min(max,Math.max(min,v)) : base;
  const list = speedSteps(mode);
  return {
    speed:bounded(input.speed,list[0],list[list.length-1],fallback.speed),
    sensitivity:bounded(input.sensitivity,.25,3),vertical:bounded(input.vertical,.1,2),
    steering:bounded(input.steering,.5,1.5),invert:input.invert===true,steady:input.steady===true,
    ...(hasPerspective(mode) && typeof input.chase==='boolean' ? {chase:input.chase} : {}),
  };
}
export function loadControls(fallback:TravelPreferences={}):TravelPreferences {
  const settings:TravelPreferences={...fallback};
  try {
    const saved=JSON.parse(localStorage.getItem(TRAVEL_KEY)??'null');
    for (const mode of controlModes) {
      if (!saved?.[mode] || typeof saved[mode]!=='object') continue;
      settings[mode]=checkedControls(mode,{...fallback[mode],...saved[mode]});
    }
  } catch { /* Browsers that block storage still have session settings. */ }
  return settings;
}
