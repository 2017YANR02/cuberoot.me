import type {Vector3} from 'three';
import type {BundJourney,Vehicle} from './space-bund-journey';
import type {SavedParked} from './space-save';
import type {Traveller} from './space-bund-traveller';
import {BundWalk,walkingSites} from './space-bund-walk';
import type {ShanghaiScene} from './space-shanghai';
import {pedestrianWidth} from './space-shanghai-bridge-roam';
import {local} from './space-xuhui-survey';

const walker={width:pedestrianWidth,length:pedestrianWidth,height:1.65};

// The city owns one active vehicle. Getting out hands the existing mesh and
// drivetrain to the street. Getting back in returns the same pair.
export class StreetParking {
  private parked?:{ride:BundJourney;model:Traveller};

  leave(ride:BundJourney,model:Traveller) {
    const {base,rotation,terrain}=ride;
    if (!terrain) return;
    // Do not turn a moving car into a parked collision obstacle.  The caller
    // keeps the ride active and reports the blocked exit, allowing the driver
    // to brake and try again in a clear spot.
    if (!ride.stopped) return;
    // Check each potential doorway as a stationary pedestrian. Starting
    // inside an AI car must never count as sliding out of a previous contact.
    const blocked=ride.blockedByTraffic;
    const foot=terrain.dismount(base,rotation.y,ride.size,
      blocked ? center=>blocked({center,yaw:0,size:walker},center) : undefined);
    if (!foot) return;
    this.install(ride,model);
    return foot;
  }

  install(ride:BundJourney,model:Traveller) {
    this.clear();
    ride.park();
    model.ride(ride,ride.odometer*1.53,0,true,false,true);
    if (ride.terrain) ride.terrain.parked=ride.obstacle;
    this.parked={ride,model};
  }

  snapshot():SavedParked|undefined {
    const ride=this.parked?.ride;
    return ride ? {kind:ride.kind,...ride.snapshot()} : undefined;
  }

  nearby(eye:Vector3):Vehicle|undefined {
    const ride=this.parked?.ride;
    if (!ride?.terrain || Math.abs(eye.y-1.65-ride.base.y)>.86) return;
    const {base,terrain,kind}=ride;
    const distance=Math.hypot(eye.x-base.x,eye.z-base.z);
    if (distance>(kind==='car' ? 3.6 : 2.4) || ride.occupied) return;
    const center=ride.blockedByTraffic?base.clone():undefined;
    // A wall or water between the door and player blocks entry.
    for (let n=1;n<12;n++) {
      const x=base.x+(eye.x-base.x)*n/12,z=base.z+(eye.z-base.z)*n/12;
      const y=terrain.floor(x,z,base.y);
      if (y===null || Math.abs(y-base.y)>.86 || !terrain.fits(x,y,z,0,{length:.16,width:.16})) return;
      if (center && ride.blockedByTraffic) {
        center.set(x,y,z);
        if (ride.blockedByTraffic({center,yaw:0,size:walker},center)) return;
      }
    }
    return kind;
  }

  get parkedCar() {
    const ride=this.parked?.ride;
    return ride?.kind==='car'?ride.carModel:undefined;
  }

  canBoardCar(eye:Vector3,model:import('./road-fleet/kit').CarModel) {
    return this.parked?.ride.carModel===model && this.nearby(eye)==='car';
  }

  take(mode:Vehicle,eye:Vector3,model?:import('./road-fleet/kit').CarModel) {
    const sameCar=mode!=='car'|| !model || model===this.parked?.ride.carModel;
    const pair=sameCar && this.nearby(eye)===mode ? this.parked : undefined;
    if (pair) this.parked=undefined;
    if (pair?.ride.terrain) pair.ride.terrain.parked=undefined;
    this.clear();
    return pair;
  }

  clear() {
    if (!this.parked) return;
    const {ride,model}=this.parked;
    if (ride.terrain) ride.terrain.parked=undefined;
    model.dispose();
    this.parked=undefined;
  }
}

// Load the same collision meshes used by a guided walk when approaching
// on foot. The street footprint under the TANK garden is not its sloping roof.
type Entrance = {city:ShanghaiScene; site:'regent'|'westBundTanks'; walk?:BundWalk};
export class StreetEntrance {
  private active?:Entrance;

  at(city:ShanghaiScene,eye:Vector3,door:readonly number[]) {
    const d=Math.hypot(eye.x-door[0],eye.z-door[2]);
    const [u,v]=local(eye.x,eye.z);
    // Distance from the planted roof in survey coordinates. Preload before
    // reaching the foot of the slope and keep it through a short detour.
    const park=Math.max(-40-u,u-142,-64-v,v-80);
    if (this.active && (city!==this.active.city || (this.active.site==='regent' ? d>90 : park>32))) this.clear();
    if (this.active) return this.active.walk;
    const site=park<14 && eye.y<11 ? 'westBundTanks' : d<=44 && Math.abs(eye.y-door[1])<=3 ? 'regent' : undefined;
    if (!site) return;
    const request:Entrance={city,site};
    this.active=request;
    const build=(loaded:boolean)=>{
      if (this.active!==request) return;
      if (loaded) request.walk=new BundWalk(city.root,site,eye.y);
      else city.stream?.releaseWalk();
    };
    if (city.stream) void city.stream.prepareWalk(walkingSites(site,eye.y,city.root)).then(build,()=>build(false));
    else build(true);
    return request.walk;
  }

  clear() {
    this.active?.city.stream?.releaseWalk();
    this.active=undefined;
  }
}
