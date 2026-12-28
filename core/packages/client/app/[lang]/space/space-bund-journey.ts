import * as THREE from 'three';
import { body, eye as passengerEye } from './cybercab/kit';
import { shanghaiRoadElevations, type ShanghaiRoad } from './space-shanghai-bridges';
import { shanghaiRoadWidth } from './space-shanghai-streets';
import { longteng, streetRise, bedRise } from './space-xuhui-avenue';
import { local, onWestBund, world } from './space-xuhui-survey';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// A sightseeing route inside the model. No directions service or location
// permission: both carriageways retrace the shipped Huangpu street graph.
export type Vehicle = 'bike' | 'car';
export const vehicleSize={car:body,bike:{width:.72,length:2.58}};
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
};
export type RideAction = 'pause' | 'turn' | 'centre' | 'auto' | 'tour' | 'free' | 'recover' | 'camera' | RoadStop;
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
  return {bund,west:{car:[south,north],bike:[bikeSouth,bikeNorth]}} as const;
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
  private boom=0;
  private followYaw=0;
  private distance=0;
  private get route(){
    const lines=this.west && this.roads.west ? this.roads.west[this.kind] : this.roads.bund;
    return lines[this.reverse?1:0];
  }
  constructor(private roads:BundRoads,public kind:Vehicle,eye:THREE.Vector3,
    readonly terrain?:ShanghaiTerrain, heading?:THREE.Vector3, floor?:number) {
    this.west=!!roads.west && onWestBund(eye);
    if (terrain && heading) {
      this.free=true;
      const start=terrain.vehicleStart(eye,heading,floor,vehicleSize[kind]);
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

  // A dismount is only valid after the vehicle has come to rest.  Keep the
  // threshold below one display unit so a frame that rounds to 0 km/h cannot
  // still carry the rider through the collision mesh.
  get stopped(){return Math.abs(this.speed)<.08;}

  // A spring arm follows the actual rear axle, not the road polyline.
  // Collapse immediately against a wall, extend gradually after clearing it.
  follow(camera:THREE.PerspectiveCamera,dt:number,reduced:boolean) {
    if (!this.chase || this.kind!=='car' || !this.terrain) return false;
    const {x,y,z}=this.base;
    const heading=this.rotation.y;
    const delta=Math.atan2(Math.sin(heading-this.followYaw),Math.cos(heading-this.followYaw));
    this.followYaw+=delta*(reduced || !this.boom || Math.abs(delta)>1.4 ? 1 : 1-Math.exp(-dt*9));
    const angle=this.followYaw+this.yaw,s=Math.sin(angle),c=Math.cos(angle);
    const probe={width:.46,length:.46};
    const ideal=6.35+(reduced ? 0 : Math.abs(this.speed)*.064);
    let range=ideal;
    for (let d=.25;d<=ideal+.24;d+=.22) {
      if (!this.terrain.fits(x+s*d,y,z+c*d,angle,probe)) { range=d-.23; break; }
    }
    // A blocked camera should never look from inside the trunk or a wall.
    if (range<3.2) { this.boom=0;return false; }
    this.boom=!this.boom || reduced ? range : Math.min(range,THREE.MathUtils.damp(this.boom,range,5,dt));
    const rise=clamp(.268-this.pitch,.11,.98);
    camera.position.set(x+s*this.boom,y+.83+this.boom*Math.tan(rise),z+c*this.boom);
    camera.rotation.set(.145-rise,angle,0,'YXZ');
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

  private centre(){this.boom=this.yaw=0;this.pitch=this.kind==='bike'?-.123:-.079;}
  look(yaw:number,pitch:number) {
    const limit=this.chase ? Math.PI : this.kind==='car'?2.1:2.413;
    this.yaw=clamp(this.yaw+yaw,-limit,limit);
    this.pitch=clamp(this.pitch+pitch,-1.127,.983);
  }
  change(kind:Vehicle) {
    this.chase=false;
    this.blocked=null;
    if (this.terrain) {
      const {x,y,z}=this.base;
      if (!this.terrain.fits(x,y,z,this.rotation.y,vehicleSize[kind])) {
        const heading=new THREE.Vector3(0,0,-1).applyEuler(this.rotation);
        const start=this.terrain.vehicleStart(this.base,heading,y,vehicleSize[kind]);
        this.base.copy(start.position);
        this.rotation.y=start.yaw;
      }
      this.kind=kind;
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
    if (which==='camera') {
      if (this.kind==='car') {this.chase=!this.chase;this.centre();}
      return;
    }
    if (which==='centre') {this.centre();return;}
    if (which==='pause') {this.auto=false;this.speed=0;return;}
    if (which==='recover') {
      if (!this.terrain) return;
      this.speed=this.steer=this.brakeTime=0;
      this.braking=this.auto=false;
      const start=this.terrain.roadStart(this.base,this.rotation.y,vehicleSize[this.kind]);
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
      if (this.terrain) { this.free=true; this.auto=false; this.steer=0; this.last=''; }
      return;
    }
    if (this.free && which==='turn') {
      this.rotation.y+=Math.PI;
      this.speed=this.steer=0;
      this.centre();
      return;
    }
    if (this.free && which==='auto') {
      this.auto=!this.auto;
      if (!this.auto) this.speed=0;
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
      if (!this.auto)this.speed=0;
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
    if (this.terrain && !this.free && ['forward','back','left','right'].some(key=>keys.has(key))) this.action('free');
    if (this.free) return this.drive(dt,keys,reducedMotion);
    const car=this.kind==='car';
    const near=this.route.sample(this.s,this.kind,this.shift);
    const ahead=this.route.sample(Math.min(this.route.length,this.s+5.4),this.kind,this.shift);
    const turn=angleDiff(ahead.yaw,near.yaw);
    const throttle=keys.has('forward'),brake=keys.has('back');
    if (brake) this.auto=false;
    const max=(car?12.5:7.22)*this.speedScale;
    const limit=mix(max,(car?4.3:3.42)*Math.min(1,this.speedScale),THREE.MathUtils.smoothstep(Math.abs(turn),.055,.64));
    const target=brake?0:throttle?limit:this.auto?Math.min((car?8.33:4.44)*this.speedScale,limit):0;
    this.speed=toward(this.speed,target,dt*(brake?6.68:target>0?car?3.64:2.317:1.243));
    const side=Number(keys.has('right'))-Number(keys.has('left'));
    if(!car) {
      const lateral=side*dt*Math.min(1.591,.46*this.speed);
      this.shift=clamp(this.shift+lateral,-Math.max(.43,near.half-1.23),.209);
    }
    const d=Math.min(this.speed*dt,this.route.length-this.s);
    this.s+=d;this.total+=d;
    if(this.s>=this.route.length-.001){this.speed=0;this.auto=false;}
    const pose=this.route.sample(this.s,this.kind,this.shift);
    this.base.copy(pose.p);
    this.steer=THREE.MathUtils.damp(this.steer,clamp(turn*.81-(car?0:.132*side),-.384,.384),8.7,dt);
    return this.frame(keys,reducedMotion,pose.pitch,pose.yaw,brake,target>0);
  }

  // Integrate steering in world metres. The wheel angle controls the turning
  // radius, while dragging the camera only changes gaze. Brake to a stop
  // before backing up, including after taking over an automatic tour.
  private drive(dt:number,keys:Set<string>,reducedMotion:boolean) {
    const car=this.kind==='car', forward=keys.has('forward'), back=keys.has('back');
    if (forward || back) this.auto=false;
    // Reverse immediately from park. Only require a deliberate hold if the
    // same key press first braked a moving vehicle to a standstill.
    if (!back) this.braking=false;
    else if (this.speed>0) this.braking=true;
    this.brakeTime=back && this.braking && this.speed===0 ? this.brakeTime+dt : 0;
    const brake=back && this.speed>0;
    const target=back ? !this.braking || this.speed<0 || this.brakeTime>.35 ? car ? -3.5 : -1.2 : 0 :
      forward ? (car ? 15.3 : 7.22)*this.speedScale : this.auto ? (car ? 8.33 : 4.44)*this.speedScale : 0;
    this.speed=toward(this.speed,target,dt*(brake ? 7.5 : target ? car ? 3.64 : 2.32 : 1.24));
    const side=Number(keys.has('left'))-Number(keys.has('right'));
    const limit=Math.min(.89,(car ? .58 : .69)*this.steeringScale)/(1+.011*this.speed**2);
    this.steer=THREE.MathUtils.damp(this.steer,side*limit,8.7,dt);
    const length=car ? body.wheelbase : 1.07;
    const distance=dt*this.speed;
    const count=Math.max(1,Math.ceil(Math.abs(distance)/.15));
    const d=distance/count, turn=d*Math.tan(this.steer)/length;
    const size=vehicleSize[this.kind];
    let yaw=this.rotation.y;
    for (let i=0;i<count && d!==0;i++) {
      const mid=yaw+turn*.5, dx=-Math.sin(mid), dz=-Math.cos(mid);
      const x=this.base.x+dx*d, z=this.base.z+dz*d;
      const y=this.terrain!.floor(x,z,this.base.y,size.width);
      const nextYaw=yaw+turn;
      const half=size.length/2;
      const forwardX=x-half*Math.sin(nextYaw), forwardZ=z-half*Math.cos(nextYaw);
      const rearX=x+half*Math.sin(nextYaw), rearZ=z+half*Math.cos(nextYaw);
      const forwardY=y===null ? null : this.terrain!.floor(forwardX,forwardZ,y,size.width);
      const rearY=y===null ? null : this.terrain!.floor(rearX,rearZ,y,size.width);
      // The centre, leading axle and trailing axle must remain on one
      // connected grade. Checking only the leading axle lets the rear bridge
      // a curb or stair riser and leaves the body half inside the old level.
      // The same 1.05 m continuity limit is used by ShanghaiTerrain.floor.
      const axleMin=y===null || forwardY===null || rearY===null ? Infinity : Math.min(y,forwardY,rearY);
      const axleMax=y===null || forwardY===null || rearY===null ? -Infinity : Math.max(y,forwardY,rearY);
      if (y===null || forwardY===null || rearY===null || axleMax-axleMin>1.05 ||
          !this.terrain!.fits(x,y,z,nextYaw,size)) {
        this.blocked=d>0?'front':'rear';
        this.auto=false; this.speed=0; break;
      }
      this.blocked=null;
      this.base.set(x,y,z);
      this.total+=d; this.distance+=Math.abs(d);
      yaw=nextYaw;
    }
    const {x,y,z}=this.base;
    const ahead=this.terrain!.floor(x-length*Math.sin(yaw),z-length*Math.cos(yaw),y,size.width) ?? y;
    const slope=clamp(Math.atan2(ahead-y,length),-.22,.22);
    const pitch=THREE.MathUtils.damp(this.rotation.x,slope,9,dt);
    return this.frame(keys,reducedMotion,pitch,yaw,brake,target!==0);
  }

  private frame(keys:Set<string>,reducedMotion:boolean,pitch:number,yaw:number,brake:boolean,powered:boolean) {
    const car=this.kind==='car', speed=Math.abs(this.speed);
    const pedal=this.total*1.53;
    const gain=reducedMotion?0:Math.min(1,speed*.423);
    this.rotation.set(pitch,yaw,car?0:this.steer*.106*gain,'YXZ');
    const bounce=car?.002*Math.sin(pedal*2.2):.009*Math.sin(pedal*2);
    if (car) this.eye.set(...passengerEye);
    else this.eye.set(0,1.626,0);
    this.eye.y+=bounce*gain;
    this.eye.applyEuler(this.rotation).add(this.base);
    this.gaze.setFromEuler(this.rotation).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch,this.yaw,0,'YXZ')));
    const info:RideInfo={speed:Math.round(speed*3.6),auto:this.auto,free:this.free,blocked:this.blocked,chase:this.chase,reverse:this.free ? this.speed<0 : this.reverse,
      stop:this.route.stopAt(this.s),metres:Math.round((this.free ? this.distance : this.route.length-this.s)/5)*5,
      end:!this.free && this.s>=this.route.length-.001};
    const stamp=JSON.stringify(info), changed=stamp!==this.last||this.skip;
    this.last=stamp;this.skip=false;
    return {info:changed?info:undefined,pedal,steer:this.steer,speed,brake,powered,
      moving:speed>0 || keys.size>0 || this.auto};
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
