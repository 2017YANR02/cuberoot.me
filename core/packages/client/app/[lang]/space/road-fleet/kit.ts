import type * as THREE from 'three';

export type CarModel = 'cybercab'|'u9x'|'tractor';
export type FleetModel = Exclude<CarModel,'cybercab'>;
export type XYZ = [number,number,number];
export const carModels = ['cybercab','u9x','tractor'] as const;
export const carModel = (value:unknown):CarModel => value==='u9x'||value==='tractor'?value:'cybercab';

// The roof antenna extends above the published cab height.
export const tractorAntennaHeight = 3.422;

// Metres. Origin on the road at mid wheelbase, -Z forward, X+ right, Y+ up.
// Body envelope & axle spacing use published dimensions. Tractor track, driver eye,
// the static loaded radius and the driveline packaging are visual estimates.
// Steering ratio and maximum handwheel rate (rad/s) are simulation estimates.
export const specs = {
  u9x: {
    lock:.54, steeringRatio:12, handwheelRate:7.2, width:2.029, height:1.351, length:4.991, wheelbase:2.90,
    eye:[-.354,1.045,.257] as XYZ,
    // Half the front and rear tracks from BYD's U9X table (1669 / 1676 mm).
    // https://media.byd.com/focus-technique-de-la-yangwang-u9-a-la-yangwang-u9-xtreme-detentrice-du-record-mondial-de-vitesse/?lang=fra
    axles:[{z:-1.45,x:.8345,radius:.364,width:.325,rim:.254},
      {z:1.45,x:.838,radius:.364,width:.325,rim:.254}],
  },
  tractor: {
    lock:.40, steeringRatio:16, handwheelRate:6.4, width:2.52,height:3.12,length:4.93,wheelbase:2.765,
    eye:[0,2.47,.805] as XYZ,
    axles:[{z:-1.3825,x:.99,radius:.738,width:.54,rim:.3556},
      {z:1.3825,x:.92,radius:.911,width:.65,rim:.4826}],
  },
} as const;

export const parts = {
  'u9-shell':['nose','deck','flanks','canopy','windscreen','doors'],
  'u9-aero':['splitter','diffuser','wing','headlights','tailLights','mirrors'],
  'u9-cabin':['dash','wheel','seats','console','trim'],
  'u9-power':['motors','rotors','reduction','battery','modules','inverters','coolant'],
  'u9-frame':['tub','subframes','arms','dampers','shafts'],
  't-hood':['bonnet','grille','headlights','weights','exhaust','tanks','steps'],
  't-cab':['cab','glass','roof','mirrors','fenders','tailLights'],
  't-controls':['dash','wheel','seats','console','pedals'],
  't-engine':['block','pistons','crank','head','turbo','radiator','intake'],
  't-ballast':['ballast'],
  't-trans':['frame','axles','cvT','prop','hitch','hydraulics','pto'],
  wheels:['frontTires','rearTires','frontRims','rearRims','hubs','brakes'],
} as const;
export type PartId=(typeof parts)[keyof typeof parts][number];
export type WheelRoll = Record<'fl'|'fr'|'rl'|'rr',number>;
export function wheelRoll(distance=0):WheelRoll {return {fl:distance,fr:distance,rl:distance,rr:distance};}
export type Motion='steer'|'frontWheel'|'rearWheel'|'driver'|'open'|'lift'|'electric'|'crank'|'pto'|'gear';
export type VehiclePose={
  /** Signed distance and road wheel yaw in radians (positive = left). */
  /** Linear velocity in m/s. Power is relative to drive power (+) or battery recovery capacity (−). */
  parked?:boolean;
  /** Liquid water available for tyre spray, independent of snow and lighting. */
  surfaceWater?:number;
  /** Sprung body angles relative to the road, in radians. */
  pitch?:number; roll?:number;
  wheels?:WheelRoll;
  metres:number; steer:number; speed:number; rpm:number; brake:boolean;
  /** Right foot command in [-1, 1]. Positive accelerates in either gear, negative brakes. */
  pedal:number;
  /** Absolute simulation time (seconds) and crank phase (radians). */
  time:number; phase:number; open:number; lift:number; lights:boolean; exterior:boolean;
  gear:string; power:number;
};
export type RoadKit = {
  model:FleetModel; ride:boolean;
  readonly signals:Readonly<{stop:boolean;reverse:boolean}>;
  readonly pedals:Readonly<{across:number; brake:number; accelerator:number}>;
  /** Identity transform. Build every assembly in vehicle coordinates. */
  part(id:PartId):THREE.Group;
  /** Pivot in parent's coordinates, default +X except steering +Y. scale is
   * multiplier for angles and full travel (radians) for open & lift. */
  motion(node:THREE.Object3D,kind:Motion,scale?:number,axis?:XYZ):void;
  /** Opt out of batching a moving node by registering it with this callback. */
  animate(node:THREE.Object3D,update:(p:VehiclePose)=>void):void;
  paint:THREE.MeshStandardMaterial;
  glass:THREE.MeshStandardMaterial;
  black:THREE.MeshStandardMaterial;
  alloy:THREE.MeshStandardMaterial;
  rubber:THREE.MeshStandardMaterial;
  carbon:THREE.MeshStandardMaterial;
  accent:THREE.MeshStandardMaterial;
};
