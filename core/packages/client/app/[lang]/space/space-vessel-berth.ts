import { Vector3 } from 'three';
import { fleetFootprint, type FleetFootprint } from './road-fleet/footprint';
import type { CarModel } from './road-fleet/kit';
import { vehicleSize, type Vehicle } from './space-bund-journey';
import cameras from './space-shanghai-cameras.json';
import { STREET_STEP, WATER_LEVEL, type ShanghaiTerrain } from './space-shanghai-terrain';
import { VesselNavigation, vesselWater, type VesselKind, type VesselPose } from './space-vessel-navigation';

// Use the walk entrances on the city map, never a camera on a moored ship.
// Heights are resolved from the current walking surface, including its ramps.
const entrances = [
  cameras.bundLanding, cameras.bundLandingMap, cameras.bundQinFerryQuayside,
  cameras.bundQinPierQuay, cameras.qichangFerryPontoon, cameras.pearlPier,
  cameras.dongchangFerry, cameras.yangjiadu, cameras.bundShiliupuPortGangway,
  cameras.bundRiversideSouthBoard, cameras.bundShiliupuPortBoard, cameras.westBundDockEntry,
].map(place=>place.camera);

type Mooring = { kind:VesselKind; pose:VesselPose; feet:Vector3 };
type Exit = {feet:Vector3; dx:number; dz:number; shore?:Vector3};
type LandingSize = (typeof vehicleSize)[Vehicle] | FleetFootprint;
const moored = new WeakMap<ShanghaiTerrain,Mooring>();
const launches = new WeakMap<ShanghaiTerrain,{kind:VesselKind; pose:VesselPose; entry:Vector3}>();
const distance=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z);
const boardingRadius=5;
const forwardClearance=4;
const deckReach=20;
const footRadius=.16;

/** Called from walking mode. Keep the detailed ship models lazy, and don't
 * offer a berth to someone on a bridge or storey above the same map pin. */
export function nearbyVessel(terrain:ShanghaiTerrain,eye:Vector3):VesselKind|undefined {
  const last=moored.get(terrain);
  if (last && distance(eye,last.feet)<boardingRadius && Math.abs(eye.y-last.feet.y-1.65)<1) return last.kind;
  for (const [x,,z] of entrances) {
    if ((x-eye.x)**2+(z-eye.z)**2>=boardingRadius**2) continue;
    const floor=terrain.footLevel(x,z,WATER_LEVEL);
    if (floor!==null && Math.abs(eye.y-floor-1.65)<1) return 'star';
  }
}

/** A transfer is a single mode change. Only remember a berth after both a
 * full-size sailing pose and an unobstructed exit have been verified. */
export class VesselBerth {
  readonly nav:VesselNavigation;
  private readonly departure:VesselPose;
  private readonly entry:Vector3;
  landingFailure?:'noShore'|'obstructed'|'stopping';

  constructor(private terrain:ShanghaiTerrain, kind:VesselKind, origin:Vector3, yaw:number) {
    const last=moored.get(terrain);
    const returnTo=last && last.kind===kind && distance(origin,last.feet)<boardingRadius &&
      Math.abs(origin.y-last.feet.y)<4 ? last : undefined;
    // Switching hulls in place supplies the old waterline, not the walking
    // entrance. Only carry the gate across while still at that launch.
    const prior=launches.get(terrain);
    const transfer=prior && prior.kind!==kind && Math.abs(origin.y-WATER_LEVEL)<.1 &&
      distance(origin,prior.pose)<2 ? prior.entry : undefined;
    // Keep the original gate unless the last transfer put a parked car
    // there. In that case reuse the mooring from the actual boarding point.
    const gate=returnTo?.feet;
    this.entry=(gate && !terrain.atVehicle(gate.x,gate.z,gate.y) ? gate : transfer ?? origin).clone();
    // Revalidate even a known berth when a larger water tile has arrived.
    this.nav=new VesselNavigation(terrain,kind,returnTo?.pose ?? {x:origin.x,z:origin.z,yaw});
    const {x,z,yaw:heading}=this.nav;
    this.departure={x,z,yaw:heading};
    launches.set(terrain,{kind,pose:this.departure,entry:this.entry});
  }

  private foot(x:number,z:number,size:LandingSize|undefined,inland:number,heading?:Vector3,gate=false) {
    const {terrain}=this;
    const water=vesselWater(terrain);
    // The terrain knows the inner map. The navigation chart also contains
    // the outer GLB river. Pass a water-level reference to stay under bridges.
    const y=terrain.footLevel(x,z,WATER_LEVEL);
    if (y===null || !Number.isFinite(y) || y>3.5) return;
    const deck=terrain.waterAt(x,z);
    // A surveyed low landing can cover water. Only return to a known gate
    // there, and require a continuous walk off the deck onto dry land.
    if (deck && (!gate || size || terrain.passThrough || y<=WATER_LEVEL)) return;
    if (size && terrain.floor(x,z,y,size.width)!==y) return;
    const w=size ? size.width/2+footRadius : .65,h=size ? size.length/2+footRadius : .65;
    const corners=size ? [[-w,-h],[w,-h],[-w,h],[w,h]] : [[-w,0],[w,0]];
    const angles=[inland,inland+Math.PI/4,inland-Math.PI/4,inland+Math.PI/2,inland-Math.PI/2];
    if (heading && Math.hypot(heading.x,heading.z)>.001) {
      const view=Math.atan2(heading.x,heading.z);
      if (Math.cos(view-inland)>.5) angles.unshift(view);
    }
    // Check the actual forward corridor, including both shoulders or both
    // bumpers. Probing with walk() would overwrite the saved checkpoint.
    direction: for (const angle of angles) {
      const dx=Math.sin(angle),dz=Math.cos(angle),yaw=Math.atan2(-dx,-dz);
      const half=forwardClearance/2;
      if (!deck && !water.dry(x+dx*half,z+dz*half,yaw,w,h+half)) continue;
      let level=y,drySteps=0;
      const reach=forwardClearance+(deck ? deckReach : 0);
      for (let i=0;i<=reach*10;i++) {
        const u=x+dx*i/10,v=z+dz*i/10;
        const next=terrain.footLevel(u,v,level);
        if (next===null || Math.abs(next-level)>STREET_STEP) break;
        if (size && !terrain.fits(u,next,v,yaw,size)) break;
        const wet=terrain.waterAt(u,v);
        if (wet && (!deck || next<=WATER_LEVEL)) break;
        level=next;
        // A floating platform that merely overlaps the bank may still end
        // in a drop. Continue along the approach after crossing the waterline.
        if (deck) drySteps=!wet && water.dry(u,v,yaw,w,h) ? drySteps+1 : 0;
        const ashore=(deck ? drySteps : i)>=forwardClearance*10;
        // Spacing is shorter than the pedestrian collision diameter.
        if (i%3===0 || ashore) for (const [side,end] of corners) {
          const a=u+dz*side+dx*end,b=v-dx*side+dz*end;
          const floor=size ? terrain.floor(a,b,level,size.width) : terrain.footLevel(a,b,level);
          if (floor===null || Math.abs(floor-level)>STREET_STEP ||
            (terrain.waterAt(a,b) && (!deck || floor<=WATER_LEVEL))) continue direction;
        }
        if (ashore) {
          const feet=new Vector3(x,y,z);
          // A new vehicle must start in this exact pose. The road controller
          // can otherwise turn it or move it to a neighbouring street.
          if (size) {
            if ('axles' in size) {
              const door=terrain.dismount(feet,yaw,size);
              // At Shiliupu the driver can step beyond the dry body envelope.
              if (!door || !water.dry(door.x,door.z,yaw,footRadius,footRadius)) continue direction;
            }
            const start=terrain.roadStart(feet,yaw,size,{previous:y});
            if (!start || !start.position.equals(feet) || start.yaw!==yaw) continue direction;
          }
          return {feet,dx,dz,shore:deck ? new Vector3(u,level,v) : undefined};
        }
      }
    }
  }

  private remember(pose:VesselPose,{feet,dx,dz}:Exit,heading?:Vector3) {
    moored.set(this.terrain,{kind:this.nav.kind,pose,feet:feet.clone()});
    this.landingFailure=undefined;
    heading?.set(dx,0,dz);
    return feet;
  }

  // Keep a vehicle on the passenger's bank. A second search along the river
  // can prefer the opposite shore when the closest quay is too narrow.
  private connected(from:Vector3,angle:number,run:number) {
    const dx=Math.sin(angle),dz=Math.cos(angle);
    const half=run/2;
    if (!vesselWater(this.terrain).dry(from.x+dx*half,from.z+dz*half,angle,footRadius,half)) return;
    let y=from.y;
    const steps=Math.ceil(run/.15);
    for (let i=1;i<=steps;i++) {
      const x=from.x+dx*run*i/steps,z=from.z+dz*run*i/steps;
      const next=this.terrain.footLevel(x,z,y);
      if (next===null || Math.abs(next-y)>STREET_STEP || this.terrain.waterAt(x,z)) return;
      y=next;
    }
    return new Vector3(from.x+dx*run,y,from.z+dz*run);
  }

  private passengerLanding(heading?:Vector3) {
    const {entry,departure,nav}=this;
    // Walking straight back off the ship should use the same gate, even
    // where a long boarding bridge reaches past several separate pontoons.
    // The carrier sits 91 m off the Pearl pier after a Shanghai Star transfer.
    if (distance(departure,nav)<2 && nav.distanceToHull(entry)<96) {
      const inland=Math.atan2(entry.x-departure.x,entry.z-departure.z);
      const exit=this.foot(entry.x,entry.z,undefined,inland,heading,entry.y>WATER_LEVEL+.1);
      if (exit && Math.abs(exit.feet.y-entry.y)<4) return {pose:departure,exit,inland};
      // A door step clears the parked body but may leave too little shoulder
      // room to walk forward. Try just outside the door on the same pavement.
      const car=this.terrain.parked?.center;
      if (car && distance(entry,car)<boardingRadius) {
        const y=this.terrain.footLevel(entry.x,entry.z,WATER_LEVEL);
        if (y!==null && Math.abs(y-entry.y)<4) {
          const start=new Vector3(entry.x,y,entry.z);
          const away=Math.atan2(entry.x-car.x,entry.z-car.z);
          for (const d of [.5,1,1.5]) {
            const point=this.connected(start,away,d);
            if (!point) break;
            const step=this.foot(point.x,point.z,undefined,inland,heading);
            if (step) return {pose:departure,exit:step,inland};
          }
        }
      }
    }
    this.landingFailure='noShore';
    for (const {pose,px,pz,nx,nz} of nav.berths()) {
      this.landingFailure='obstructed';
      const inland=Math.atan2(-nx,-nz);
      for (const [x,,z] of entrances) {
        if ((x-px)*nx+(z-pz)*nz>0) continue;
        // Dongchang's public gate is 37 m behind the bank. After a short
        // braking run prefer the original approach over a spot behind the
        // terminal. Keep the new berth pose and recheck the full corridor.
        const offset=Math.hypot(x-px,z-pz),extended=offset>30;
        if (extended && (offset>30+deckReach || distance(departure,nav)>deckReach ||
          Math.hypot(x-entry.x,z-entry.z)>=boardingRadius)) continue;
        const forward=extended ? Math.atan2(x-departure.x,z-departure.z) : inland;
        const exit=this.foot(x,z,undefined,forward,extended ? undefined : heading,true);
        if (exit) return {pose,exit,inland:forward};
      }
      // Work inland from this bank only. Never search radially out of the
      // river centre, which could put the passenger on an overhead road.
      for (const inset of [4,7,12,20,2]) {
        const exit=this.foot(px-inset*nx,pz-inset*nz,undefined,inland,heading);
        if (exit) return {pose,exit,inland};
      }
    }
  }

  /** On success, heading receives the tested walking or driving direction. */
  landing(mode:Vehicle|'walk'='walk',heading?:Vector3,carModel:CarModel='cybercab') {
    // The helm brakes under inertia to an exact stop. Keep it active and
    // resolve the bank from the final position when the passenger retries.
    if (this.nav.speed!==0) {
      this.nav.setSpeed(0);
      this.landingFailure='stopping';
      return;
    }
    const landing=this.passengerLanding(heading);
    if (!landing) return;
    const {pose,exit,inland}=landing;
    if (mode==='walk') return this.remember(pose,exit,heading);
    this.landingFailure='obstructed';
    const size=mode==='car' && carModel!=='cybercab' ? fleetFootprint(carModel) : vehicleSize[mode];
    const start=exit.shore ?? exit.feet;
    const here=this.foot(start.x,start.z,size,inland,heading);
    if (here) return this.remember(pose,here,heading);
    // Only move the start along a continuous dry path from the shared gate.
    // Try inland and both directions along the quay, nearest first.
    for (const d of [2,4,8,12,20]) for (const angle of [inland,inland+Math.PI/2,inland-Math.PI/2]) {
      const point=this.connected(start,angle,d);
      if (!point) continue;
      const candidate=this.foot(point.x,point.z,size,inland,heading);
      if (candidate) return this.remember(pose,candidate,heading);
    }
  }
}
