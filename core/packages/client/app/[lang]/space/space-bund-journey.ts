import * as THREE from 'three';
import type { Vehicle } from './space-travel-modes';
import { FleetDrive } from './road-fleet/drive';
import { cabinKmh, speedDigits } from './road-fleet/cabin-speed';
import { backingView, chaseHeading, mirrorGlance } from './road-fleet/driving-view';
import { specs, wheelRoll, type CarModel, type VehiclePose } from './road-fleet/kit';
import { advanceWheels } from './road-fleet/wheel-roll';
import { fleetFootprint } from './road-fleet/footprint';
import { MotorcycleDrive, motorcycleSize } from './space-motorcycle-drive';
import type { SavedVehicle } from './space-save';
import { travelForward, travelLateral } from './space-input-controller';
import { body, eye as passengerEye } from './cybercab/kit';
import { shanghaiRoadElevations, type ShanghaiRoad } from './space-shanghai-bridges';
import { shanghaiRoadWidth } from './space-shanghai-streets';
import { longteng, streetRise, bedRise } from './space-xuhui-avenue';
import { local, onWestBund, world } from './space-xuhui-survey';
import type { TrafficObstacle } from './space-shanghai-traffic';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// A sightseeing route inside the model. No directions service or location
// permission: both carriageways retrace the shipped Huangpu street graph.
export type { Vehicle } from './space-travel-modes';
export const vehicleSize={car:body,bike:{width:.72,length:2.58},motorcycle:motorcycleSize};
const northStops = {
  regent: { zh: '丽晶酒店', en: 'Regent' },
  astor: { zh: '浦江饭店', en: 'Astor House' },
  bridge: { zh: '外白渡桥', en: 'Waibaidu Bridge' },
  park: { zh: '黄浦公园', en: 'Huangpu Park' },
  peace: { zh: '和平饭店', en: 'Peace Hotel' },
  customs: { zh: '海关大楼', en: 'Customs House' },
  bund: { zh: '外滩南段', en: 'South Bund' },
};
const westStops = {
  airfield: { zh:'龙华机场', en:'Longhua Airfield' },
  alibaba: { zh:'阿里滨江园区', en:'Alibaba campus' },
  tanks: { zh:'油罐艺术中心', en:'Tank Shanghai' },
  dome: { zh:'西岸穹顶', en:'West Bund Dome' },
  dream: { zh:'西岸梦中心', en:'Gate M' },
};
export const stops = {...northStops,...westStops};
export type RoadStop = keyof typeof stops;
export function localStops(stop:RoadStop) {
  return Object.keys(Object.hasOwn(westStops,stop) ? westStops : northStops) as RoadStop[];
}
export type RideInfo = {
  speed: number; auto: boolean; reverse: boolean; stop: RoadStop; metres: number; end: boolean; free: boolean;
  blocked: 'front' | 'rear' | 'exit' | null;
  chase:boolean;
  motor?:{gear:number;rpm:number};
  model?:CarModel;
  lift?:boolean;
};
export function rideSpeedDigits(ride:RideInfo) {
  return ride.model ? speedDigits(ride.speed) : String(ride.speed);
}
export type RideAction = 'pause' | 'turn' | 'centre' | 'auto' | 'tour' | 'free' | 'recover' | 'camera' | 'lift' | RoadStop;
// Each destination is projected onto the outbound or return lane, so
// changing direction never sends a rider against a one-way carriageway.
const waypoints:Record<RoadStop,[number,number]>={
  airfield:world(-22,-170), alibaba:world(-56,-27), tanks:world(-45,65),
  dome:world(5,210), dream:world(65,352),
  regent:[-1109.4,819.5], astor:[-1192,830.8], bridge:[-1267.4,884.1],
  park:[-1291.3,982], peace:[-1286,1367], customs:[-1254,1644], bund:[-1151,1954],
};
const quay = [47270944,-144968539,-27498117,-144960887];
const outbound = [...quay,1091862741,11620131,1298040464,1298040482,1068447135,448931481,1298040469,448931482,1201643770];
const inbound = [40301368,1298040465,1298040466,1298040472,...quay.map(id=>-id).reverse()];
type Node = { p:THREE.Vector3; half:number; divided:boolean; s:number };
type Sample = { p:THREE.Vector3; half:number; offset:number; right:THREE.Vector3; yaw:number; pitch:number };
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
const toward = (a:number,b:number,amount:number) => a+clamp(b-a,-amount,amount);
const angleDiff = (a:number,b:number) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
const roadRight = (v:THREE.Vector3) => new THREE.Vector3(-v.z,0,v.x).normalize();

class StreetLine {
  readonly nodes:Node[]=[];
  readonly length:number;
  readonly stops:Record<RoadStop,number>;
  readonly names:RoadStop[];
  constructor(ids:readonly number[], roads:Map<number,{r:ShanghaiRoad; heights:number[]}>, readonly west=false, readonly cycle=false) {
    this.names=localStops(west ? 'tanks' : 'regent');
    for (const id of ids) {
      const item=roads.get(Math.abs(id));
      if (!item) throw new Error('Incomplete Huangpu route');
      const {r,heights}=item;
      if ((r.oneway??0)*id<0) throw new Error('Reversed one-way street');
      const half=r.id===47270944 ? 2.74 : shanghaiRoadWidth(r)/2;
      const start=r.id===47270944?r.points.findIndex(p=>p[0]===waypoints.regent[0] && p[1]===waypoints.regent[1]):0;
      if (start<0) throw new Error('Missing Huangpu Road start');
      const path=r.points.map(([x,z],i)=>new THREE.Vector3(x,heights[i],z)).slice(start);
      if (id<0) path.reverse();
      for (const [i,p] of path.entries()) {
        const previous=this.nodes.at(-1);
        if (i===0 && previous) {
          if (previous.p.distanceTo(p)>.002) throw new Error('Disconnected Bund street level');
          continue;
        }
        const span=previous?.p.distanceTo(p) ?? 0;
        if (previous && span<.01) continue;
        this.nodes.push({p,half,divided:!!r.oneway,s:(previous?.s??0)+span});
      }
    }
    this.length=this.nodes.at(-1)!.s;
    this.stops=Object.fromEntries(this.names.map(name=>[name,this.nearest(...waypoints[name])])) as Record<RoadStop,number>;
  }

  nearest(x:number,z:number) {
    let score=Infinity,at=0;
    for(let i=1;i<this.nodes.length;i++) {
      const a=this.nodes[i-1],b=this.nodes[i];
      const dx=b.p.x-a.p.x,dz=b.p.z-a.p.z;
      const t=clamp(((x-a.p.x)*dx+(z-a.p.z)*dz)/(dx*dx+dz*dz),0,1);
      const d=(a.p.x+dx*t-x)**2+(a.p.z+dz*t-z)**2;
      if(d<score){ score=d;at=mix(a.s,b.s,t); }
    }
    return at;
  }

  private interval(s:number) {
    let lo=1,hi=this.nodes.length-1;
    while(lo<hi) {
      const mid=(lo+hi)>>>1;
      if(this.nodes[mid].s<s)lo=mid+1;else hi=mid;
    }
    return lo;
  }

  private point(s:number) {
    s=clamp(s,0,this.length);
    const i=this.interval(s),a=this.nodes[i-1],b=this.nodes[i];
    return a.p.clone().lerp(b.p,(s-a.s)/(b.s-a.s));
  }

  // Local averaging rounds the wheel path only a few metres either side
  // of a turning point. Long sections remain exactly on their acquired line.
  private centre(s:number) {
    return this.point(s).multiplyScalar(.25)
      .addScaledVector(this.point(s-1.8),.25).addScaledVector(this.point(s+1.8),.25)
      .addScaledVector(this.point(s-3.6),.125).addScaledVector(this.point(s+3.6),.125);
  }

  sample(s:number,kind:Vehicle,shift:number):Sample {
    s=clamp(s,0,this.length);
    const i=this.interval(s),a=this.nodes[i-1],b=this.nodes[i];
    const corner=THREE.MathUtils.smoothstep(s-a.s,-.05,Math.min(13,b.s-a.s));
    const half=mix(a.half,b.half,corner);
    // The painted edge narrows at both sets of bridgehead planters.
    const clearance=(half:number)=>half>4.5 ? 1.638 : .729;
    const lane=(n:Node) => kind==='bike'?n.half-clearance(n.half):n.divided?Math.min(1.139,n.half*.33):n.half*.492;
    const offset=this.cycle ? clamp(shift,-.48,.48) : clamp(mix(lane(a),lane(b),corner)+shift,.52,half-(kind==='bike'?clearance(half)-.27:1.146));
    const p=this.centre(s);
    const tangent=this.centre(s+2.4).sub(this.centre(s-2.4)).normalize();
    const right=roadRight(tangent);
    p.addScaledVector(right,offset);
    if (this.west) p.y+=streetRise(local(p.x,p.z)[1],this.cycle);
    return {p,half,offset,right,yaw:Math.atan2(-tangent.x,-tangent.z),pitch:Math.asin(tangent.y)};
  }

  stopAt(s:number) {
    return this.names.reduce((best,name)=>
      Math.abs(this.stops[best]-s)<Math.abs(this.stops[name]-s)?best:name);
  }
}

export function bundRoads(roads:ShanghaiRoad[],heights=shanghaiRoadElevations(roads)) {
  const index=new Map<number,{r:ShanghaiRoad;heights:number[]}>();
  roads.forEach((r,i)=>{if(r.id!==undefined)index.set(r.id,{r,heights:heights[i]});});
  if([...outbound,...inbound].some(id=>!index.has(Math.abs(id))))return;
  const bund=[new StreetLine(outbound,index),new StreetLine(inbound,index)] as const;
  // Longteng Avenue has separate northbound and southbound bicycle paths.
  // Do not approximate the latter by offsetting the centre of a car lane.
  if (longteng.flat().some(id=>!index.has(id))) return {bund};
  const [south,north,bikeSouth,bikeNorth]=longteng.map((ids,i)=>new StreetLine(ids,index,true,i>=2));
  const carriageway=[south,north] as const;
  return {bund,west:{car:carriageway,motorcycle:carriageway,bike:[bikeSouth,bikeNorth]}} as const;
}
export type BundRoads = NonNullable<ReturnType<typeof bundRoads>>;

// Vehicle pose and gaze are independent. Moving the view to a side window
// must not steer off the road, cancel the trip or rotate the dashboard.
export class BundJourney {
  private reverse=false;
  private shift=0;
  private s=0;
  speedScale=1;
  steeringScale=1;
  private speed=0;
  private auto=false;
  private yaw=0;
  private pitch=0;
  private steer=0;
  private total=0;
  private last='';
  private skip=false;
  readonly base=new THREE.Vector3();
  readonly rotation=new THREE.Euler(0,0,0,'YXZ');
  readonly eye=new THREE.Vector3();
  readonly gaze=new THREE.Quaternion();
  private west:boolean;
  private free=false;
  private brakeTime=0;
  private braking=false;
  private blocked:RideInfo['blocked']=null;
  private chase=false;
  // An explicit view reset starts at the requested range. Zero means the
  // camera had to retreat into the cabin and still needs a safe way out.
  private boom?:number;
  private followYaw=0;
  private backing=false;
  get reversingView(){return this.backing;}
  cameraSettling=false;
  private distance=0;
  private readonly gearbox=new MotorcycleDrive();
  private fleet?:FleetDrive;
  private phaseAtStop=0;
  private tourSteer=0;
  private wheels=wheelRoll();
  private elapsed=0;
  private lift=0;
  private lowered=false;
  wet=0;
  surfaceWater=0;
  lights=false;
  get carModel():CarModel {return this.fleet?.model ?? 'cybercab';}
  blockedByTraffic?:(vehicle:TrafficObstacle,from:THREE.Vector3,fromYaw?:number)=>boolean;
  private readonly proposal=new THREE.Vector3();
  get obstacle():TrafficObstacle {return {center:this.base,yaw:this.rotation.y,size:this.size,speed:this.speed};}
  get size(){return this.fleet ? fleetFootprint(this.fleet.model) : vehicleSize[this.kind];}
  // A launch is not an escape manoeuvre. Compare a stationary footprint
  // at the proposed pose, including the NEW vehicle's width and height.
  private launchCheck(size=this.size) {
    const blocked=this.blockedByTraffic;
    return blocked ? (center:THREE.Vector3,yaw:number)=>blocked({center,yaw,size},center,yaw) : undefined;
  }

  get occupied() { return !!this.launchCheck()?.(this.base,this.rotation.y); }

  private selectModel(kind:Vehicle,model:CarModel) {
    this.backing=false;
    this.fleet=kind==='car' && model!=='cybercab' ? new FleetDrive(model) : undefined;
    this.phaseAtStop=this.tourSteer=0;
    this.wheels=wheelRoll(this.total);
    this.lift=1;
    this.lowered=false;
  }
  roadPose(exterior:boolean,brake:boolean,parked:boolean):VehiclePose {
    const {gear,rpm,phase,power,pedal}=this.fleet!;
    return {metres:this.total,wheels:this.wheels,steer:this.steer,speed:this.speed,brake,exterior,parked,
      surfaceWater:this.surfaceWater,rpm:parked?0:rpm,pedal:parked?0:pedal,
      pitch:parked?0:this.fleet!.bodyPitch,roll:parked?0:this.fleet!.bodyRoll,
      time:this.elapsed,phase:this.phaseAtStop+phase,open:0,lift:this.lift,lights:!parked&&this.lights,
      gear:parked?'P':gear,power};
  }
  // The diesel keeps turning while stopped. Each geared electric motor only
  // turns through the part of a clipped step the wheels actually cover.
  private stopDrive(previousPhase=0,accepted=1) {
    if (!this.fleet) return;
    this.tourSteer=0;
    this.phaseAtStop+=this.fleet.model==='u9x'
      ? mix(previousPhase,this.fleet.phase,accepted) : this.fleet.phase;
    this.fleet.reset();
  }
  private cruisePedals(limit:number) {
    const gap=limit-this.speed,tractor=this.carModel==='tractor';
    // Ease off over the last 1.5 m/s. A lower target calls for braking
    // independently of frame rate, even on a gently falling speed limit.
    if (gap<-.0001) return {throttle:0,brake:clamp(-gap,.05,tractor?.6:.24)};
    const pull=clamp(gap/1.5,0,1);
    const demand=tractor?mix(.3,1,pull):mix(.025,.24,pull);
    return {throttle:limit>0?demand:0,brake:0};
  }
  get motor(){return this.kind==='motorcycle' ? this.gearbox : undefined;}
  private get route(){
    const lines=this.west && this.roads.west ? this.roads.west[this.kind] : this.roads.bund;
    return lines[this.reverse?1:0];
  }
  constructor(private roads:BundRoads,public kind:Vehicle,eye:THREE.Vector3,
    readonly terrain?:ShanghaiTerrain, heading?:THREE.Vector3, floor?:number, model:CarModel='cybercab',
    traffic?:BundJourney['blockedByTraffic']) {
    this.blockedByTraffic=traffic;
    this.selectModel(kind,model);
    this.west=!!roads.west && onWestBund(eye);
    if (terrain && heading) {
      this.free=true;
      // A low sightseeing camera can be on the lawn, facing a wall.
      // Pick a clear lane on first mount. Walking transfers, parked
      // vehicles and restored saves must keep their checked position.
      const occupied=this.launchCheck();
      const lane=(kind==='motorcycle' || !!this.fleet) && floor===undefined
        ? terrain.roadStart(eye,Math.atan2(-heading.x,-heading.z),this.size,undefined,occupied) : undefined;
      const start=lane ?? terrain.vehicleStart(eye,heading,floor,this.size,occupied);
      this.base.copy(start.position);
      this.rotation.y=start.yaw;
      this.centre();
      return;
    }
    if(this.west && roads.west) {
      // Board on the side facing the current attraction. A rider in the
      // garden starts on the river side, looking towards the airport.
      const distances=roads.west[kind].map(r=>{
        const {p}=r.sample(r.nearest(eye.x,eye.z),kind,0);
        return Math.hypot(p.x-eye.x,p.z-eye.z);
      });
      this.reverse=distances[1]<=distances[0];
    }
    const nearest=this.route.nearest(eye.x,eye.z);
    const origin=this.route.sample(nearest,kind,0).p;
    this.s=nearest;
    if (!this.west && (Math.hypot(eye.x-origin.x,eye.z-origin.z)>=185 || this.s<8 ||
      Math.abs(this.s-this.route.stops.regent)<38)) this.s=this.route.stops.regent;
    if (this.s>this.route.length-50) this.action('turn');
    this.auto=kind==='car';
    this.centre();
  }

  get instruments() {
    return {gear:this.speed<0?'R':this.speed>0||this.auto?'D':'P', path:this.free ? null : this.route.nodes, speed:Math.round(Math.abs(this.speed)*3.6),
      metres:Math.round(this.free ? this.distance : this.route.length-this.s)};
  }

  get odometer(){return this.total;}

  snapshot():SavedVehicle {
    return {...(this.fleet ? {model:this.fleet.model} : {}),base:this.base.toArray(),yaw:this.rotation.y,look:this.yaw,pitch:this.pitch,
      chase:this.chase,distance:this.distance,
      ...(this.fleet?.model==='tractor'&&this.lowered ? {lowered:true}:{}),
      ...(!this.free?{route:{west:this.west,reverse:this.reverse,at:this.s,shift:this.shift}}:{})};
  }
  resume(saved:SavedVehicle) {
    const [x,y,z]=saved.base;
    if (this.launchCheck()?.(this.proposal.set(x,y,z),saved.yaw)) return false;
    const floor=this.supportedFloor(x,y,z,saved.yaw);
    // Validate against today's lane and building geometry, even if a saved
    // trip started in pass-through mode. Keep the safe spawn on failure.
    if (floor===null || Math.abs(floor-y)>.65) return false;
    this.free=true;
    // Routes can move between releases. Only rejoin when today's centreline
    // still agrees with the parked position, otherwise stay in free drive.
    const savedRoute=saved.route;
    if (savedRoute && (!savedRoute.west||this.roads.west)) {
      const route=(savedRoute.west&&this.roads.west?this.roads.west[this.kind]:this.roads.bund)[savedRoute.reverse?1:0];
      if (savedRoute.at<=route.length) {
        const place=route.sample(savedRoute.at,this.kind,savedRoute.shift);
        if (Math.hypot(place.p.x-x,place.p.z-z)<.4&&Math.abs(place.p.y-floor)<.4 &&
            this.supportedFloor(place.p.x,place.p.y,place.p.z,place.yaw)!==null) {
          this.west=savedRoute.west;this.reverse=savedRoute.reverse;
          this.s=savedRoute.at;this.shift=savedRoute.shift;this.free=false;
        }
      }
    }
    this.auto=false;
    this.speed=this.steer=this.brakeTime=0;
    this.braking=false;
    this.base.set(x,floor,z);
    this.rotation.set(0,saved.yaw,0);
    this.gearbox.reset();
    this.phaseAtStop=this.tourSteer=0;
    this.fleet?.reset();
    this.resumeProgress(saved);
    return true;
  }
  // Keep the trip even when traffic or terrain requires a different spawn.
  resumeProgress(saved:SavedVehicle) {
    this.backing=false;
    this.lowered=this.fleet?.model==='tractor' && !!saved.lowered;
    this.lift=this.lowered?0:1;
    this.distance=this.total=saved.distance;
    this.wheels=wheelRoll(this.total);
    this.chase=saved.chase && this.kind!=='bike';
    this.followYaw=this.rotation.y;
    this.centre();
    this.look(saved.look,saved.pitch-this.pitch);
  }

  // A dismount is only valid after the vehicle has come to rest.  Keep the
  // threshold below one display unit so a frame that rounds to 0 km/h cannot
  // still carry the rider through the collision mesh.
  get stopped(){return Math.abs(this.speed)<.08;}

  // A spring arm follows the actual rear axle, not the road polyline.
  // Collapse immediately against a wall, extend gradually after clearing it.
  follow(camera:THREE.PerspectiveCamera,dt:number,reduced:boolean) {
    this.cameraSettling=false;
    // Start from the cockpit gaze installed by updateJourney. A valid
    // chase position replaces it, an obstructed arm retains it.
    if (this.backing) camera.rotateY(-mirrorGlance(this.carModel==='tractor',camera.aspect,this.chase ? 0 : this.yaw));
    if (!this.chase || this.kind==='bike' || !this.terrain) return false;
    const {x,y,z}=this.base;
    const heading=this.fleet ? chaseHeading(this.rotation.y,this.speed,this.steer,reduced) : this.rotation.y;
    const delta=angleDiff(heading,this.followYaw);
    const snapYaw=reduced || !this.boom || Math.abs(delta)>1.4 || Math.abs(delta)<.001;
    this.followYaw+=delta*(snapYaw ? 1 : 1-Math.exp(-dt*9));
    const angle=this.followYaw+this.yaw+(this.backing ? Math.PI : 0),s=Math.sin(angle),c=Math.cos(angle);
    const probe={width:.46,length:.46};
    const tractor=this.carModel==='tractor';
    const height=tractor ? 1.63 : .83;
    const ideal=(this.motor ? 3.92 : tractor ? 8.66 : this.fleet ? 7.22 : 6.35)+(reduced ? 0 : Math.abs(this.speed)*.064);
    let range=ideal;
    for (let d=.25;d<=ideal+.24;d+=.22) {
      if (!this.terrain.fits(x+s*d,y,z+c*d,angle,probe)) { range=d-.23; break; }
    }
    const rise=clamp((this.motor ? .161 : .268)-this.pitch,.11,.98);
    const anchor=this.base.clone().setY(y+height);
    const end=new THREE.Vector3(x+s*range,y+height+range*Math.tan(rise),z+c*range);
    range*=this.terrain.cameraFraction(anchor,end,.24,y);
    // Clear a full probe step before leaving the cabin. Start just outside
    // the vehicle so the return never sweeps through the bodywork.
    const minimum=this.motor ? 2.12 : tractor ? 4.15 : 3.2;
    if (range<minimum+(this.boom===0 ? .24 : 0)) {
      this.boom=0;
      // Recheck the final heading even if the vehicle stopped on the same frame.
      // A collapsed boom snaps yaw on that recheck, avoiding a redraw loop.
      this.cameraSettling=!snapYaw;
      return false;
    }
    if (this.boom===undefined || reduced || range<=this.boom+.01) this.boom=range;
    else this.boom=this.boom===0 ? minimum : THREE.MathUtils.damp(this.boom,range,5,dt);
    this.cameraSettling=!snapYaw || this.boom<range;
    camera.position.set(x+s*this.boom,y+height+this.boom*Math.tan(rise),z+c*this.boom);
    let tilt=rise-.145;
    if (this.fleet && this.boom<ideal) {
      // A wall shortens the arm. Keep the near edge of the vehicle above
      // the toolbar without extending the camera through the obstacle.
      const halfView=THREE.MathUtils.degToRad(Math.min(65,camera.getEffectiveFOV())/2);
      const relative=angle-this.rotation.y, pitch=this.rotation.x;
      const reach=this.boom-Math.abs(Math.sin(relative))*this.size.width/2;
      const distance=Math.cos(relative)*Math.cos(pitch)*this.size.length/2;
      const drop=Math.sin(pitch)*this.size.length/2;
      const h=camera.position.y-y;
      const edge=Math.max(Math.atan2(h+drop,reach-distance),Math.atan2(h-drop,reach+distance));
      const weight=THREE.MathUtils.smoothstep(ideal-this.boom,0,1.1);
      tilt+=weight*Math.max(0,Math.min(.85,edge-.72*halfView)-tilt);
    }
    camera.rotation.set(-tilt,angle,0,'YXZ');
    return true;
  }

  park(exitBlocked=false) {
    this.action('pause');
    this.braking=false;
    this.brakeTime=this.steer=0;
    this.blocked=exitBlocked ? 'exit' : null;
    this.last='';
    this.centre();
  }

  private centre(){
    this.boom=undefined;
    this.cameraSettling=false;
    this.yaw=0;
    this.pitch=this.motor ? -.206 : this.kind==='bike'||this.carModel==='tractor'?-.123:-.079;
  }
  look(yaw:number,pitch:number) {
    const limit=this.chase ? Math.PI : this.kind==='car'?2.1:2.413;
    this.yaw=clamp(this.yaw+yaw,-limit,limit);
    this.pitch=clamp(this.pitch+pitch,-1.127,.983);
  }
  change(kind:Vehicle,model:CarModel='cybercab') {
    // Resolve space for the replacement before mutating the old vehicle.
    const yaw=this.rotation.y;
    const heading=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
    const size=kind==='car'&&model!=='cybercab'?fleetFootprint(model):vehicleSize[kind];
    const occupied=this.launchCheck(size);
    const start=this.terrain?.vehicleStart(this.base,heading,this.base.y,size,occupied);
    if (start && occupied?.(start.position,start.yaw)) return false;
    this.selectModel(kind,model);
    this.steer=0;
    this.chase=false;
    this.gearbox.reset();
    this.rotation.z=0;
    this.blocked=null;
    if (start) {
      this.kind=kind;
      if (!start.position.equals(this.base) || Math.abs(angleDiff(start.yaw,yaw))>1e-9) {
        this.base.copy(start.position);
        this.rotation.set(0,start.yaw,0);
      }
      this.action('free');
      this.action('pause');
      this.centre();
      return;
    }
    const {p}=this.route.sample(this.s,this.kind,0);
    this.kind=kind;
    if(this.west) this.s=this.route.nearest(p.x,p.z);
    this.shift=0;
    this.speed=0;
    this.auto=kind==='car';
    this.centre();
    this.last='';
  }
  action(which:RideAction) {
    if (which==='lift') {
      if (this.carModel==='tractor') this.lowered=!this.lowered;
      return;
    }
    if (which==='camera') {
      if (this.kind!=='bike') {this.chase=!this.chase;this.centre();}
      return;
    }
    if (which==='centre') {this.centre();return;}
    if (which==='pause' || which==='recover' || which==='turn' || which==='tour' || Object.hasOwn(stops,which)) {
      this.gearbox.reset();
      this.stopDrive();
      this.braking=false;
      this.brakeTime=0;
      if (this.motor) this.rotation.z=0;
    }
    if (which==='pause') {this.auto=false;this.speed=0;return;}
    if (which==='recover' || which==='turn') this.backing=false;
    if (which==='recover') {
      if (!this.terrain) return;
      this.speed=this.steer=this.brakeTime=0;
      this.braking=this.auto=false;
      const start=this.terrain.roadStart(this.base,this.rotation.y,this.size,undefined,this.launchCheck());
      if (!start) return;
      this.free=true;
      this.blocked=null;
      this.base.copy(start.position);
      this.rotation.set(0,start.yaw,0);
      this.centre();
      return;
    }
    if (which!=='auto') this.blocked=null;
    if (which==='free') {
      // A tour uses the same drivetrain. Keep its shaft phase and engine
      // load through the first frame of manual steering.
      if (this.terrain) { this.free=true; this.auto=false; if (!this.fleet && !this.motor) this.steer=0; this.last=''; }
      return;
    }
    if (this.free && which==='turn') {
      this.rotation.y+=Math.PI;
      this.speed=this.steer=0;
      this.centre();
      return;
    }
    if (this.free && which==='auto') {
      // Switching cruise off releases the throttle, retaining momentum.
      this.auto=!this.auto;
      return;
    }
    if (which==='tour' || this.free) {
      this.west=which==='tour' ? !!this.roads.west && onWestBund(this.base) : Object.hasOwn(westStops,which);
      this.free=false;
      this.reverse=false;
      this.auto=true;
      if (which==='tour') {
        this.s=this.route.nearest(this.base.x,this.base.z);
        if (this.s>=this.route.length-1) this.s=0;
        this.speed=this.shift=this.steer=0;
        this.centre();
        return;
      }
    }
    if (which==='auto') {
      if (this.s>=this.route.length-.1)this.action('turn');
      this.auto=!this.auto;
      if (!this.auto) { this.speed=0; this.stopDrive(); }
      return;
    }
    if (which==='turn') {
      const here=this.route.sample(this.s,this.kind,0).p;
      this.reverse=!this.reverse;
      this.s=this.route.nearest(here.x,here.z);
    } else {
      if(!this.route.names.includes(which)) return;
      this.s=this.route.stops[which];
      if(this.s>this.route.length-19)this.action('turn');
    }
    this.shift=0;this.speed=0;this.steer=0;this.skip=true;this.centre();
  }
  tick(dt:number,keys:Set<string>,reducedMotion:boolean) {
    this.elapsed+=dt;
    if (this.fleet) this.lift=toward(this.lift,this.lowered?0:1,dt*.84);
    if (this.terrain && !this.free && ['forward','back','left','right'].some(key=>keys.has(key))) this.action('free');
    if (this.free) return this.drive(dt,keys,reducedMotion);
    const car=this.kind!=='bike', motor=this.motor;
    const near=this.route.sample(this.s,this.kind,this.shift);
    const remaining=Math.max(0,this.route.length-this.s),lookahead=Math.min(remaining,5.4);
    const turn=motor ? 0 : angleDiff(this.route.sample(this.s+lookahead,this.kind,this.shift).yaw,near.yaw);
    const throttle=keys.has('forward'),brake=keys.has('back')||keys.has('brake');
    if (brake) this.auto=false;
    const max=Math.min(this.carModel==='tractor'?50/3.6:Infinity,(car?12.5:7.22)*this.speedScale);
    const limit=mix(max,(car?4.3:3.42)*Math.min(1,this.speedScale),THREE.MathUtils.smoothstep(Math.abs(turn),.055,.64));
    const target=brake?0:throttle?limit*travelForward(keys):this.auto?Math.min((car?8.33:4.44)*this.speedScale,limit):0;
    const previousPhase=this.fleet?.phase;
    let travel:number,braking=brake;
    if (motor) {
      const step=motor.tour({speed:this.speed,target,brake,pedal:throttle?travelForward(keys):1,
        slope:near.pitch,wet:this.wet,dt,road:this.route,at:this.s});
      this.speed=step.speed;
      travel=step.distance;
      braking=step.braking;
    } else if (this.fleet) {
      // The route controls heading and cruise speed. Let the road drivetrain
      // supply acceleration, hill load, gear, revs and shaft rotation. Aim
      // for 2.2 m/s² laterally in bends and slow at 2 m/s² near the end.
      const bend=Math.sqrt(2.2*lookahead/Math.max(.001,Math.abs(turn)));
      const cruise=Math.min(target,bend,Math.sqrt(4*remaining));
      const pedals=brake?{throttle:0,brake:1}:this.cruisePedals(cruise);
      braking=pedals.brake>0;
      const step=this.fleet.step(dt,{
        ...pedals,
        steering:0,steeringAngle:this.tourSteer,
        slope:near.pitch,wet:this.wet,limit:cruise,
      });
      this.speed=step.speed;
      this.steer=step.steer;
      travel=step.distance;
    } else {
      this.speed=toward(this.speed,target,dt*(brake?6.68:target>0?car?3.64:2.317:1.243));
      travel=this.speed*dt;
    }
    const side=travelLateral(keys);
    if(!car) {
      const lateral=side*dt*Math.min(1.591,.46*this.speed);
      this.shift=clamp(this.shift+lateral,-Math.max(.43,near.half-1.23),.209);
    }
    const d=Math.min(travel,remaining);
    const pose=this.route.sample(this.s+d,this.kind,this.shift);
    if (d>0 && this.blockedByTraffic?.({center:pose.p,yaw:pose.yaw,size:this.size},this.base,this.rotation.y)) {
      this.blocked='front';this.speed=0;this.fleet?.stopAtBarrier(travel);
      return this.frame(dt,keys,reducedMotion,near.pitch,near.yaw,true,false);
    }
    this.blocked=null;
    this.s+=d;this.total+=d;this.distance+=Math.abs(d);
    if(this.s>=this.route.length-.001){
      if(this.speed) this.stopDrive(previousPhase,travel?d/travel:1);
      this.speed=0;this.auto=false;
    }
    this.base.copy(pose.p);
    if (motor) {
      this.steer=motor.routeSteer(d,angleDiff(pose.yaw,near.yaw));
    } else if (this.fleet) {
      // Recover the target road-wheel angle from the arc just driven. The
      // same steering actuator smooths this command and the manual takeover.
      const model=this.fleet.model,{wheelbase,lock}=specs[model];
      const yaw=angleDiff(pose.yaw,near.yaw);
      advanceWheels(this.wheels,model,d,yaw);
      const lateral=wheelbase*yaw;
      const forward=Math.sqrt(Math.max(0,d*d-lateral*lateral/4));
      this.tourSteer=d>0?clamp(Math.atan2(lateral,forward),-lock,lock):0;
    } else {
      this.steer=THREE.MathUtils.damp(this.steer,clamp(turn*.81-(car?0:.132*side),-.384,.384),8.7,dt);
    }
    return this.frame(dt,keys,reducedMotion,pose.pitch,pose.yaw,braking,!braking&&target>0);
  }

  // Integrate steering in world metres. The wheel angle controls the turning
  // radius, while dragging the camera only changes gaze. Brake to a stop
  // before backing up, including after taking over an automatic tour.
  private drive(dt:number,keys:Set<string>,reducedMotion:boolean) {
    // A separate brake has priority over both pedals. Holding it at a
    // standstill must never select a direction, even with a stick deflected.
    const stopping=keys.has('brake') || keys.has('forward') && keys.has('back');
    const car=this.kind==='car', forward=!stopping&&keys.has('forward'), back=!stopping&&keys.has('back');
    if (stopping || forward || back) this.auto=false;
    if (this.fleet) {
      // The city speed setting is a governor, not a multiplier on time or
      // gravity. Keep the full high-speed run on the straight test course.
      const tractor=this.carModel==='tractor';
      const top=tractor ? 50/3.6 : 139.77;
      const cruise=8.33*this.speedScale;
      const limit=Math.min(top,this.auto?cruise:(tractor?top:30.56)*this.speedScale);
      const pedals=this.auto?this.cruisePedals(limit):{throttle:stopping?0:travelForward(keys),brake:stopping?1:0};
      const braking=this.speed*pedals.throttle<0 || pedals.brake>0;
      const step=this.fleet.step(dt,{...pedals,
        steering:-travelLateral(keys)*this.steeringScale,
        slope:this.rotation.x,wet:this.wet,limit});
      this.speed=step.speed;
      this.steer=step.steer;
      const length=specs[this.fleet.model].wheelbase;
      return this.advance(dt,keys,reducedMotion,step.distance,step.yaw,length,braking,!braking&&pedals.throttle!==0);
    }
    // Reverse immediately from park. Only require a deliberate hold if the
    // same key press first braked a moving vehicle to a standstill.
    if (!back) this.braking=false;
    else if (this.speed>0) this.braking=true;
    this.brakeTime=back && this.braking && this.speed===0 ? this.brakeTime+dt : 0;
    const brake=stopping || back && this.speed>0;
    const pedal=stopping ? 1 : Math.abs(travelForward(keys));
    const motor=this.motor;
    const top=motor ? Math.min(34,22*this.speedScale) : (car ? 15.3 : 7.22)*this.speedScale;
    const target=back ? !this.braking || this.speed<0 || this.brakeTime>.35 ? (motor ? -.85 : car ? -3.5 : -1.2)*pedal : 0 :
      forward ? top*pedal : this.auto ? (motor ? 11.11 : car ? 8.33 : 4.44)*this.speedScale : 0;
    const side=-travelLateral(keys);
    if (motor) {
      const step=motor.step({speed:this.speed,target,brake,pedal,slope:this.rotation.x,wet:this.wet,dt,
        angle:this.steer,side,gain:this.steeringScale});
      this.speed=step.speed;
      this.steer=step.steer;
      return this.advance(dt,keys,reducedMotion,step.distance,step.yaw,motorcycleSize.wheelbase,brake,target!==0);
    }
    const force=brake ? 7.5 : target ? car ? 3.64 : 2.32 : 1.24;
    this.speed=toward(this.speed,target,dt*force*(pedal ? Math.max(.18,pedal) : 1));
    const limit=Math.min(.89,(car ? .58 : .69)*this.steeringScale)/(1+.011*this.speed**2);
    this.steer=THREE.MathUtils.damp(this.steer,side*limit,8.7,dt);
    const length=car ? body.wheelbase : 1.07;
    const distance=dt*this.speed;
    return this.advance(dt,keys,reducedMotion,distance,distance*Math.tan(this.steer)/length,length,brake,target!==0);
  }

  // A stationary pose must have the same support as the first driving step.
  // Do not demand a clear lane ahead of a car parked facing a wall.
  supportedFloor(x:number,previous:number,z:number,yaw:number,sign=1,retreatYaw?:number) {
    const terrain=this.terrain;
    if (!terrain) return null;
    const size=this.size;
    const y=terrain.floor(x,z,previous,size.width);
    if (y===null) return null;
    const span=this.motor ? motorcycleSize.wheelbase : this.fleet ? specs[this.fleet.model].wheelbase : size.length;
    const half=sign*span/2, ax=half*Math.sin(yaw), az=half*Math.cos(yaw);
    const leading=terrain.floor(x-ax,z-az,y,size.width);
    if (leading===null) return null;
    let trailing=terrain.floor(x+ax,z+az,y,size.width);
    // Only a straight retreat may bring an already unsupported axle ashore.
    if (trailing===null && retreatYaw!==undefined) {
      const u=this.base.x+half*Math.sin(retreatYaw), v=this.base.z+half*Math.cos(retreatYaw);
      if (terrain.floor(u,v,this.base.y,size.width)===null && terrain.waterAt(u,v)) trailing=y;
    }
    if (trailing===null || Math.max(y,leading,trailing)-Math.min(y,leading,trailing)>1.05) return null;
    return terrain.fits(x,y,z,yaw,size) ? y : null;
  }

  // Compare both tracks with their axle centres. A raised kerb under a
  // single tyre or one side of the car is not a continuous cross slope.
  private roadBank(yaw:number,pitch:number,front:number,rear:number) {
    const {x,y,z}=this.base, s=Math.sin(yaw), c=Math.cos(yaw);
    let grade=0, error=0;
    for (const axle of specs[this.fleet!.model].axles) {
      const u=x+s*axle.z, v=z+c*axle.z;
      const left=this.terrain!.floor(u-c*axle.x,v+s*axle.x,y,axle.width);
      const right=this.terrain!.floor(u+c*axle.x,v-s*axle.x,y,axle.width);
      if (left===null || right===null) return this.rotation.z;
      const slope=(right-left)/(2*axle.x);
      const centre=axle.z<0 ? front : rear;
      error=Math.max(error,Math.abs((left+right)/2-centre));
      if (axle.z>0) error=Math.max(error,Math.abs(slope-grade)*axle.x/2);
      grade+=slope;
    }
    // Fade out discrepancies of 1–4 cm. In YXZ the local roll axis has
    // already pitched with the road, so project the lateral grade onto it.
    const weight=1-THREE.MathUtils.smoothstep(error,.01,.04);
    return weight*Math.atan(clamp(grade/2,-.12,.12)*Math.cos(pitch));
  }

  private advance(dt:number,keys:Set<string>,reducedMotion:boolean,distance:number,yawStep:number,
                  length:number,brake:boolean,powered:boolean) {
    const count=Math.max(1,Math.ceil(Math.abs(distance)/.15));
    const d=distance/count, turn=yawStep/count;
    // Only project the map displacement. Wheel travel and the odometer
    // still measure the signed distance along the road.
    const planar=this.fleet || this.motor ? d*Math.cos(this.rotation.x) : d;
    const size=this.size;
    const sign=Math.sign(d), straight=d!==0 && Math.abs(turn*length/d)<.001;
    let yaw=this.rotation.y;
    for (let i=0;i<count && d!==0;i++) {
      // FleetDrive integrates curvature around the centre of the wheelbase.
      // The centre's velocity includes the rear axle's half-wheelbase offset.
      const mid=yaw+turn*.5+(this.fleet ? Math.asin(clamp(.5*length*turn/d,-1,1)) : 0), dx=-Math.sin(mid), dz=-Math.cos(mid);
      const x=this.base.x+dx*planar, z=this.base.z+dz*planar;
      const nextYaw=yaw+turn;
      const y=this.supportedFloor(x,this.base.y,z,nextYaw,sign,straight ? yaw : undefined);
      if (y===null ||
          this.blockedByTraffic?.({center:this.proposal.set(x,y,z),yaw:nextYaw,size},this.base,yaw)) {
        this.blocked=d>0?'front':'rear';
        this.auto=false; this.speed=0;
        this.fleet?.stopAtBarrier(distance-d*i);
        break;
      }
      this.blocked=null;
      this.base.set(x,y,z);
      this.total+=d; this.distance+=Math.abs(d);
      if (this.fleet) advanceWheels(this.wheels,this.fleet.model,d,turn);
      yaw=nextYaw;
    }
    const {x,y,z}=this.base;
    // The slope starts when the tyres reach it, not one wheelbase early.
    // Keep the two contacts on their common chord at ramps and crests.
    // Only the sprung body is damped. A partially unsupported reverse
    // manoeuvre retains the last safe ground orientation until both land.
    const half=.5*length, dx=half*Math.sin(yaw), dz=half*Math.cos(yaw);
    const front=this.terrain!.floor(x-dx,z-dz,y,size.width);
    const rear=this.terrain!.floor(x+dx,z+dz,y,size.width);
    let pitch=this.rotation.x, bank=this.fleet ? this.rotation.z : 0;
    if (front!==null && rear!==null && Math.max(y,front,rear)-Math.min(y,front,rear)<=1.05) {
      pitch=clamp(Math.atan2(front-rear,length),-.34,.34);
      if (this.fleet) bank=this.roadBank(yaw,pitch,front,rear);
      this.base.y=(front+rear)/2;
    }
    return this.frame(dt,keys,reducedMotion,pitch,yaw,brake,powered,bank);
  }

  private frame(dt:number,keys:Set<string>,reducedMotion:boolean,pitch:number,yaw:number,brake:boolean,powered:boolean,bank=0) {
    const car=this.kind==='car', speed=Math.abs(this.speed);
    const pedal=this.total*1.53;
    const gain=reducedMotion?0:Math.min(1,speed*.423);
    const motor=this.motor;
    motor?.update(this.speed,this.steer,powered,brake,dt);
    this.rotation.set(pitch,yaw,motor ? motor.bank : car ? bank : this.steer*.106*gain,'YXZ');
    if (motor) {
      // Keep the rider over the tank while the eyes level the horizon.
      this.eye.set(0,1.51-(reducedMotion?0:motor.dive*.046),.085);
      this.gaze.setFromEuler(new THREE.Euler(pitch,yaw,reducedMotion?0:motor.bank*.32,'YXZ'));
    } else {
      if (this.fleet) this.eye.fromArray(specs[this.fleet.model].eye);
      else if (car) this.eye.set(...passengerEye);
      else this.eye.set(0,1.626,0);
      const bounce=car?.002*Math.sin(pedal*2.2):.009*Math.sin(pedal*2);
      this.eye.y+=bounce*gain;
      this.gaze.setFromEuler(this.rotation);
      if (this.fleet && !reducedMotion) {
        this.gaze.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.fleet.bodyPitch*.63,0,this.fleet.bodyRoll*.56)));
      }
    }
    // In steady mode follow the road slope without the bike's lateral head travel.
    if (motor && reducedMotion) this.eye.applyQuaternion(this.gaze);
    else this.eye.applyEuler(this.rotation);
    this.eye.add(this.base);
    const backing=!!this.fleet && this.free && backingView(this.backing,this.speed);
    if (backing!==this.backing) {
      this.backing=backing;
      this.boom=undefined;
    }
    // If a building forces a chase view into the cab, do not carry the
    // exterior orbit through the head restraint or into the driver's lap.
    const fallback=this.chase && !!this.fleet;
    const down=fallback ? (this.carModel==='tractor' ? -.123 : -.079) : this.pitch;
    this.gaze.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(down,fallback ? 0 : this.yaw,0,'YXZ')));
    const kmh=this.fleet ? cabinKmh(speed) : Math.round(speed*3.6);
    const info:RideInfo={speed:kmh,auto:this.auto,free:this.free,blocked:this.blocked,chase:this.chase,reverse:this.free ? this.speed<0 : this.reverse,
      stop:this.route.stopAt(this.s),metres:Math.round((this.free ? this.distance : this.route.length-this.s)/5)*5,
      end:!this.free && this.s>=this.route.length-.001};
    if (this.fleet) {
      info.model=this.fleet.model;
      if (this.carModel==='tractor') info.lift=!this.lowered;
    }
    if (motor) info.motor={gear:motor.gear,rpm:Math.round(motor.rpm/100)*100};
    const stamp=JSON.stringify(info), changed=stamp!==this.last||this.skip;
    this.last=stamp;this.skip=false;
    return {info:changed?info:undefined,pedal,steer:this.steer,speed,brake,powered,motor,
      fleet:this.fleet ? {model:this.fleet.model,rpm:this.fleet.rpm,power:this.fleet.power,
        gripUse:this.fleet.gripUse,sideUse:this.fleet.sideUse}:undefined,
      moving:!!this.fleet && (Math.abs(this.steer)>.001 || Math.abs(this.fleet.bodyPitch)>.00005 ||
        Math.abs(this.fleet.bodyRoll)>.00005 || this.lift!==(this.lowered?0:1)) || speed>0 || keys.size>0 || this.auto || !!motor &&
        (Math.abs(motor.bank)>.001 || Math.abs(motor.dive)>.001 || motor.rpm>1251 || Math.abs(this.steer)>.001)};
  }
}

// Dismount on the side nearest the lane in use. A walker can follow the
// whole waterfront route with free heading and stop anywhere on the deck.
// Use the measured timber walkway and raised approach levels on the bridge.
export class BundPromenade {
  private route:StreetLine;
  private s:number;
  private lateral=0;
  private frame:ReturnType<BundPromenade['frameAt']>;
  constructor(roads:BundRoads, eye:THREE.Vector3, heading:THREE.Vector3) {
    const lanes=roads.west && onWestBund(eye) ? roads.west.bike : roads.bund;
    const sides=lanes.map(road=>{
      const s=road.nearest(eye.x,eye.z);
      const pose=road.sample(s,'bike',0);
      const delta=pose.p.clone().sub(eye).setY(0);
      const forward=new THREE.Vector3(-Math.sin(pose.yaw),0,-Math.cos(pose.yaw));
      return {road,s,cost:delta.length()-.73*forward.dot(heading)};
    });
    const choice=sides[0].cost<sides[1].cost ? sides[0]:sides[1];
    this.route=choice.road;
    this.s=!this.route.west && choice.cost>145 ? this.route.stops.regent:choice.s;
    this.frame=this.frameAt(this.s);
  }
  private frameAt(s:number) {
    const {p,right,half,offset}=this.route.sample(s,'bike',0);
    if(this.route.west) {
      p.addScaledVector(right,2.19);
      p.y+=.121*bedRise(local(p.x,p.z)[1]);
      return {p,right,limit:.705};
    }
    const deck=THREE.MathUtils.smoothstep(p.y,2.95,5.85);
    const approach=THREE.MathUtils.smoothstep(p.y,-.5,1.66);
    const edge=mix(half-.42,half+.81,approach);
    p.addScaledVector(right,mix(edge,7.53,deck)-offset);
    p.y+=mix(.034,.179,approach)+(.323-.179)*deck;
    return {p,right,limit:mix(.277,.753,deck)};
  }

  at() { return this.frame.p.clone().addScaledVector(this.frame.right,this.lateral); }
  move(dx:number,dz:number) {
    const {right}=this.frame;
    this.s=clamp(this.s+right.z*dx-right.x*dz,0,this.route.length);
    this.frame=this.frameAt(this.s);
    this.lateral=clamp(this.lateral+right.x*dx+right.z*dz,-this.frame.limit,this.frame.limit);
    return this.at().toArray();
  }
}
