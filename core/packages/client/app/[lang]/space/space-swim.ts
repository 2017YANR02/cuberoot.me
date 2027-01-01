import { MathUtils } from 'three';
import type { BundWalk } from './space-bund-walk';
import { northRail, railStand, stoneHalf, quayEdge, quayHalf, shoulderRadius, shoulderSweep, swimQuays, type Quay } from './space-swim-quay';
import { pedestrianWidth } from './space-shanghai-bridge-roam';
import { STREET_STEP, WATER_LEVEL, type ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';
import { GRAVITY } from './space-walk-jump';

type Direction={x:number;z:number};
type Exit={end:Vec3;top:number;grip?:{yaw:number;reach:number;top:number};lip?:{top:number;distance:number}};
type Climb=Exit & {start:Vec3;elapsed:number;duration:number;through:boolean};
export type SwimStatus={speed:number;stamina:number;shore:boolean;climbing:boolean};
const tau=2*Math.PI;
const smooth=MathUtils.smoothstep;
const bodyCentreAboveFeet=.85;
const waterImmersionRange=1.45;
const maxSwimPace=4;
const catchDuration=.48;
const armReach=.79;
const maxClimb=1.57;
const gripSamples=9;
const landingInset=.18;
// Metres and seconds. The view tracks the eyes; feet are a standing-height
// reference only. Legs fold up behind the body as it becomes buoyant.
export class Swim {
  private x:number;
  private z:number;
  private eye:number;
  private vx:number;
  private vz:number;
  private vy:number;
  private boost=0;
  private firstCatch?:number;
  private boostDirection:Direction={x:0,z:0};
  private exhausted=false;
  private check=0;
  private shore?:Exit;
  private climb?:Climb;
  private water=WATER_LEVEL;
  private readonly quays:Quay[];
  readonly impact:number;
  elapsed=0;
  phase=0;
  effort=0;
  stamina=1;
  strokes=0;
  done=false;

  constructor(readonly home:Vec3, landing:Vec3, velocity:Vec3, private terrain:ShanghaiTerrain, private walk?:BundWalk, private shoulderYaw?:number) {
    this.quays=swimQuays(terrain);
    this.x=Number.isFinite(landing[0]) ? landing[0] : 0;
    this.eye=(Number.isFinite(landing[1]) ? landing[1] : WATER_LEVEL)+1.65;
    this.z=Number.isFinite(landing[2]) ? landing[2] : 0;
    this.vx=Number.isFinite(velocity[0]) ? velocity[0] : 0;
    this.vy=Number.isFinite(velocity[1]) ? velocity[1] : 0;
    this.vz=Number.isFinite(velocity[2]) ? velocity[2] : 0;
    this.impact=Math.min(1,Math.hypot(this.vx,this.vy,this.vz)/8);
  }

  // The view and swim input turn immediately. Only the shoulders need
  // time to sweep past a wall. Use the same heading for contact and pose.
  get stoneGrip(){ return this.climb?.grip; }
  get gripProgress(){ return this.climb ? this.climb.elapsed/this.climb.duration : 0; }
  get bodyYaw(){
    const c=this.climb,yaw=this.shoulderYaw;
    if (!c?.grip || yaw===undefined) return yaw;
    const t=c.elapsed/c.duration;
    // Square the shoulders to the stone, leaving the gaze and exit unchanged.
    const turn=MathUtils.euclideanModulo(c.grip.yaw-yaw+Math.PI,tau)-Math.PI;
    return yaw+turn*(smooth(t,0,.08)-smooth(t,.43,.58));
  }
  private shoulderFacing(facing:Direction,dt:number) {
    if (!Number.isFinite(facing.x) || !Number.isFinite(facing.z) || (!facing.x && !facing.z)) {
      const yaw=this.shoulderYaw ?? 0;
      return {x:-Math.sin(yaw),z:-Math.cos(yaw)};
    }
    const target=Math.atan2(-facing.x,-facing.z);
    const yaw=this.shoulderYaw ?? target;
    const delta=MathUtils.euclideanModulo(target-yaw+Math.PI,tau)-Math.PI;
    const limit=Math.PI*Math.min(dt,.05);
    if (Math.abs(delta)>limit && this.quayContact(this.x,this.z,armReach)) {
      const next=yaw+Math.sign(delta)*limit;
      this.shoulderYaw=next;
      return {x:-Math.sin(next),z:-Math.cos(next)};
    }
    this.shoulderYaw=target;
    return facing;
  }

  get armHold() {
    const c=this.climb;
    return c?.lip && c.elapsed<c.duration*.6 ? 1-smooth(this.eye-c.lip.top,.8,1.5) : 0;
  }

  // Keep the eye position and the shoulder collision radius independent
  // of the arm pose. Facing open water leaves the stroke unrestricted.
  armBrace(yaw:number) {
    const x=Math.sin(yaw),z=Math.cos(yaw);
    let brace=0;
    // A stroke can hit either face of a corner. A scan in tile order
    // must not stop at the first wall behind the swimmer.
    this.quayContact(this.x,this.z,armReach,undefined,(nx,nz,depth)=>{
      brace=Math.max(brace,smooth(depth,0,armReach-.38)*smooth(nx*x+nz*z,-.875,-.6));
      return brace===1;
    });
    return brace;
  }

  get climbLanding(){ return this.climb?.end; }
  get speed(){ return Math.hypot(this.vx,this.vz); }
  get feet():Vec3 { return [this.x,this.eye-1.65,this.z]; }
  get depth(){ return this.water-this.eye; }
  get floating(){ return smooth(this.depth,-1.45,-.14); }
  // Only aim at the first visible lip of an already validated landing.
  get quayPitch() {
    const lip=this.shore?.lip;
    if (lip && !this.terrain.passThrough && this.depth<=0 && this.depth>=-.42 && this.vy>-.8)
      return Math.atan2(lip.top-this.eye,lip.distance);
  }
  get status():SwimStatus {
    return {speed:Math.round(this.speed*10)/10,stamina:Math.round(this.stamina*100),
      shore:!!this.shore,climbing:!!this.climb};
  }

  private open(x:number,z:number) {
    return Number.isFinite(x) && Number.isFinite(z) &&
      this.terrain.swimClear(x,z) && (this.terrain.passThrough || !this.walk || this.walk.swimClear(x,z));
  }

  // Disc against a finite, rotated box. Rounding the whole wall into a
  // capsule would close the short gaps beside stairs and gangways.
  private quayContact(x:number,z:number,radius:number,facing?:Direction,
      accept?:(nx:number,nz:number,depth:number)=>boolean) {
    if (this.terrain.passThrough) return;
    const scan=facing ? shoulderSweep : radius;
    for (const q of this.quays) {
      const dx=x-q.x,dz=z-q.z;
      const side=dx*q.uz-dz*q.ux;
      if (Math.abs(side)>quayHalf+scan) continue;
      const along=dx*q.ux+dz*q.uz;
      const end=along-MathUtils.clamp(along,0,q.length);
      if (Math.abs(end)>scan) continue;
      const outside=side-MathUtils.clamp(side,-quayHalf,quayHalf);
      if (!outside && !end) {
        // A saved pose or an entry from a low step can start inside the
        // section. Recover towards the water instead of locking the player.
        const sign=Math.sign((this.x-q.x)*q.uz-(this.z-q.z)*q.ux)||Math.sign(side)||1;
        const nx=q.uz*sign,nz=-q.ux*sign,depth=quayHalf+radius-sign*side;
        if (!accept || accept(nx,nz,depth)) return {top:q.top,nx,nz,depth};
        continue;
      }
      const hit=quayEdge(q,end,outside,radius,facing);
      if (hit && (!accept || accept(hit.nx,hit.nz,hit.depth))) return {top:q.top,...hit};
    }
  }

  private findShore(facing:Direction):Exit|undefined {
    if (this.depth>.05 || this.depth<-.56 || this.climb) return;
    const fx=Number.isFinite(facing?.x) ? facing.x : 0;
    const fz=Number.isFinite(facing?.z) ? facing.z : 0;
    const length=Math.hypot(fx,fz);
    if (length<.001) return;
    const dx=fx/length,dz=fz/length;
    let quayTop:number|undefined, lip:Exit['lip'];
    let rail:{floor:number;top:number}|undefined;
    const exit=(distance:number,level:number,crest:number,room=false):Exit|undefined=>{
      // Put both feet on the landing, beyond the edge of the quay. A
      // handrail cap alone cannot support a standing player.
      let reach=distance+landingInset;
      if (quayTop!==undefined) {
        // Include the landward half of the wall, even on an oblique approach.
        // Do not use an almost parallel grip to skip along the entire bank.
        while (this.quayContact(this.x+reach*dx,this.z+reach*dz,room ? .5 : .18)) {
          reach+=.05;
          if (reach>distance+(room ? 1.95 : 1.25)) return;
        }
      }
      const x=this.x+reach*dx,z=this.z+reach*dz;
      const shore=this.walk?.shoreAt(x,z);
      const floor=shore ? (shore.stand ? shore.top : null) : this.terrain.footLevel(x,z,WATER_LEVEL);
      if (floor===null || floor-this.water>maxClimb || (quayTop===undefined && Math.abs(floor-level)>STREET_STEP) ||
          this.terrain.atVehicle(x,z,floor)) return;
      const top=Math.max(floor,crest);
      let guard=0;
      if (!this.terrain.passThrough) {
        // A detailed landing can overlap a mapped wall. Check both
        // collision sources all the way from open water to the dry tread.
        const steps=Math.ceil(reach/.095);
        let previous:number|undefined;
        for (let i=0;i<=steps;i++) {
          const d=reach*i/steps, px=this.x+d*dx, pz=this.z+d*dz;
          if (this.walk && !this.walk.climbClear(px,pz,top)) return;
          // An oblique pull can brush a post with both endpoints clear.
          if (quayTop!==undefined && !this.walk) {
            const r=northRail(this.terrain,px,floor,pz,.54);
            if (r) guard=Math.max(guard,r.cap);
          }
          if (!this.terrain.swimClear(px,pz)) {
            let support=this.terrain.footLevel(px,pz,WATER_LEVEL);
            if (rail && support===null) {
              const hold=this.terrain.railHandhold(px,pz);
              if (!hold || hold.top>rail.top+.01 || Math.abs(hold.floor-rail.floor)>STREET_STEP) return;
              support=hold.floor;
            }
            if (support===null || support>top+.08) return;
            if (quayTop!==undefined && previous!==undefined && Math.abs(support-previous)>STREET_STEP) return;
            previous=support;
          }
        }
      }
      // A high wall can still meet the forearms during the drop behind it.
      // Try a deeper landing only after the original crossing was accepted.
      // Check the extended corridor too, preserving narrow exits if blocked.
      // Keep the reachable stone grip. Only raise the crossing after
      // the original corridor passes, and require a full dry stride.
      if (!room && quayTop!==undefined && (guard || quayTop-floor>.75)) {
        const deeper=exit(distance,level,crest,true);
        if (deeper && Math.abs(deeper.end[1]-floor)<.04) return deeper;
        if (guard) return;
      }
      if (guard && northRail(this.terrain,x,floor,z)) return;
      // Keep both palms over one continuous, reachable stone tread.
      const edge=guard && lip && northRail(this.terrain,this.x,floor,this.z,stoneHalf+.32);
      const grip=edge && lip && edge.u>.4 && edge.u<edge.q.length-.4
        ? {yaw:Math.atan2(-edge.nx,-edge.nz),reach:edge.d-stoneHalf,top:lip.top} : undefined;
      return {end:[x,floor,z],top:Math.max(top,guard),lip,grip};
    };
    // Only grab an edge within arm's reach, never an isolated dry point on
    // the far side of a wall. Walk back from a handrail to a clear landing.
    let crest=this.water;
    let touched=false;
    // Sample the full reach, including its endpoint. A shoulder brushing a
    // dock fascia is not yet a handhold on the upper edge.
    for (let i=1;i<=16;i++) {
      if (!touched && i>gripSamples) return;
      const d=armReach*i/gripSamples, x=this.x+d*dx,z=this.z+d*dz;
      // Reach is measured to the outer lip, not to the dry side behind it.
      const contact=this.quayContact(x,z,0);
      if (contact) {
        if (contact.top-this.water>maxClimb) return;
        touched=true;
        lip ??= {top:contact.top,distance:d};
        quayTop=contact.top;
        crest=Math.max(crest,contact.top);
      }
      if (this.open(x,z)) {
        if (contact) continue;
        if (touched) return;
        continue;
      }
      const shore=this.walk?.shoreAt(x,z);
      if (shore) {
        if (shore.top-this.water>maxClimb) return;
        touched=true;
        crest=Math.max(crest,shore.top);
        if (shore.stand && crest-shore.top<1.37) {
          const landing=exit(d,shore.top,crest);
          if (landing) return landing;
        }
      } else {
        // A mapped wall, parked vehicle or tall retaining face cannot be
        // skipped by finding another dry sample behind it. A detailed dock
        // fascia may, however, touch the shoulders just before its tread.
        const floor=this.terrain.footLevel(x,z,WATER_LEVEL);
        // A surveyed handrail can only be pulled over from within arm's
        // reach. Trace each blocked sample and require a full dry landing
        // afterwards. Walls, vehicles and open gaps cannot start this pull.
        if (floor===null && quayTop===undefined) {
          const hold=this.terrain.railHandhold(x,z);
          if (hold) {
            if (hold.top-this.water>maxClimb || (rail && Math.abs(hold.top-rail.top)>.01)) return;
            if (!rail) {
              // The collision sample includes the pedestrian's toe radius.
              const distance=d+pedestrianWidth/2;
              if (distance>armReach) return;
              rail=hold;
              lip={top:hold.top,distance};
              touched=true;
              crest=Math.max(crest,hold.top);
            }
            continue;
          }
        }
        if (rail && floor!==null && Math.abs(floor-rail.floor)>STREET_STEP) return;
        if (floor===null && this.walk && this.terrain.swimClear(x,z)) continue;
        if (floor===null || floor-this.water>maxClimb || (crest!==quayTop && crest-floor>=1.37)) return;
        // A sliver of paving can project in front of a railing. If the
        // landing would put both feet in the rail, keep tracing up to the
        // actual cap. Still require arm reach and the full crossing sweep.
        if (!rail && !this.walk && quayTop===undefined &&
            this.terrain.railHandhold(x+dx*landingInset,z+dz*landingInset)) {
          touched=true;
          continue;
        }
        return exit(d,floor,Math.max(crest,floor));
      }
    }
  }

  action(facing:Direction) {
    if (this.climb || this.depth<-.56 || this.depth>.05) return;
    const shore=this.findShore(facing);
    if (shore) {
      this.shoulderYaw=shore.lip ? Math.atan2(this.x-shore.end[0],this.z-shore.end[2]) : undefined;
      this.climb={...shore,start:this.feet,elapsed:0,through:this.terrain.passThrough,
        duration:Math.max(.42,.78+.36*(shore.top-this.water))};
      this.shore=undefined;
      this.vx=this.vy=this.vz=0;
      return;
    }
    // A power stroke costs energy and still has to push against the water.
    if (this.boost<=0 && this.stamina>=.2) {
      const length=Math.hypot(facing.x,facing.z);
      if (!Number.isFinite(length) || length<.001) return;
      this.boostDirection={x:facing.x/length,z:facing.z/length};
      this.boost=.86;
    }
  }

  private pullUp(c:Climb,dt:number,facing:Direction) {
    // A through-mode exit had no validated grip or rail clearance.
    // If solid collision returns, abandon that exit before clipping.
    if (c.through && !this.terrain.passThrough) {
      c.through=false;
      if (northRail(this.terrain,...c.end,1.1)) {
        const [sx,sy,sz]=c.start;
        if (this.open(sx,sz) && !this.quayContact(sx,sz,shoulderRadius,facing)) {
          this.x=sx; this.eye=sy+1.65; this.z=sz;
          this.climb=undefined; this.shoulderYaw=undefined; this.check=0;
          return;
        }
        const [x,y,z]=railStand(this.terrain,this.home);
        this.x=x; this.eye=y+1.65; this.z=z; this.done=true;
        return;
      }
    }
    const before=smooth(c.elapsed/c.duration,.51,1);
    const t=Math.min(1,(c.elapsed+=dt)/c.duration);
    const across=smooth(t,.51,1);
    // Face the grip during the lift. Follow the moving gaze again while
    // crossing the cap, taking the short arc even when yaw wraps at pi.
    if (c.lip && this.shoulderYaw!==undefined) {
      const yaw=this.shoulderYaw, target=Math.atan2(-facing.x,-facing.z);
      const delta=MathUtils.euclideanModulo(target-yaw+Math.PI,tau)-Math.PI;
      this.shoulderYaw=across>=1 ? undefined : yaw+(Number.isFinite(delta) ? delta : 0)*(across-before)/(1-before);
    }
    this.x=MathUtils.lerp(c.start[0],c.end[0],across);
    this.z=MathUtils.lerp(c.start[2],c.end[2],across);
    const high=c.top+.07;
    if (high-c.end[1]>STREET_STEP) {
      // Cross the cap before dropping to the dry pavement behind it. A
      // high quay can have a much larger drop than a normal walking step.
      const fall=Math.max(0,c.elapsed-c.duration);
      const height=high-.5*GRAVITY*fall*fall;
      this.eye=1.65+(t<1 ? MathUtils.lerp(c.start[1],high,smooth(t,0,.6)) : Math.max(c.end[1],height));
      this.done=height<=c.end[1];
      return;
    }
    this.eye=1.65+MathUtils.lerp(MathUtils.lerp(c.start[1],high,smooth(t,0,.6)),c.end[1],smooth(t,.79,1));
    this.done=t>=1;
  }

  advance(dt:number,move:Direction,facing:Direction,fast:boolean,pace:number,water:number) {
    if (this.done || !Number.isFinite(dt) || dt<=0) return this.feet;
    this.elapsed+=dt;
    this.water=Number.isFinite(water) ? water : WATER_LEVEL;
    if (this.climb) {
      this.pullUp(this.climb,dt,facing);
      return this.feet;
    }
    const shoulders=this.shoulderFacing(facing,dt);
    const mx=Number.isFinite(move?.x) ? move.x : 0;
    const mz=Number.isFinite(move?.z) ? move.z : 0;
    const length=Math.hypot(mx,mz);
    const direction=length>.001 ? {x:mx/length,z:mz/length} : undefined;
    // Only an explicit movement input can steer a power stroke. Looking
    // around while gliding must not redirect the last push.
    if (this.boost>0 && direction) this.boostDirection=direction;
    const steps=Math.ceil(dt*100), h=dt/steps;
    for (let i=0;i<steps;i++) {
      const input=this.boost>0 ? this.boostDirection : direction;
      const strength=this.boost>0 ? 1 : Math.min(1,length);
      const active=!!input && this.floating>.55;
      const sprint=active && (fast || this.boost>0) && !this.exhausted;
      // From a settled tread, angle the first scull into the requested
      // direction even if the arms are in the glide. Keep the limb phase
      // continuous and leave entry momentum and power strokes alone.
      if (!active) this.firstCatch=undefined;
      else if (this.firstCatch===undefined) {
        const settled=!this.boost && this.effort<.015 && this.speed<.025 && Math.abs(this.vy)<.35 && this.depth<0;
        this.firstCatch=settled ? catchDuration : 0;
      }
      if (this.firstCatch) this.firstCatch=Math.max(0,this.firstCatch-h);
      this.boost=Math.max(0,this.boost-h);
      this.stamina=MathUtils.clamp(this.stamina+h*(sprint ? -.19*strength : active ? .063 : .158),0,1);
      if (this.stamina===0) this.exhausted=true;
      if (this.stamina>.33) this.exhausted=false;
      // Thrust below scales with effort squared. Preserve the filtered
      // left-stick travel instead of treating any deflection as full power.
      this.effort=MathUtils.damp(this.effort,active ? (sprint ? 1 : .65)*Math.sqrt(strength) : 0,6,h);
      // One breaststroke cycle: outsweep, pull, recovery, kick and glide.
      // The hands, feet, breathing, splash and thrust share the same phase.
      const paceValue=Number.isFinite(pace) ? MathUtils.clamp(pace,0,maxSwimPace) : 1;
      const cadence=(.32+.65*this.effort)*Math.sqrt(paceValue);
      const before=this.phase;
      this.phase=(this.phase+h*cadence)%1;
      if (active && before<.16 && this.phase>=.16 && this.effort>.18) this.strokes++;
      const pull=Math.max(0,Math.sin(tau*(this.phase+.04)))**2;
      const kick=Math.max(0,Math.sin(tau*(this.phase-.4)))**4;
      const stroke=this.effort**2*(.51+3.62*pull+5.33*kick);
      const start=this.firstCatch ? 1.25*strength*Math.sin(Math.PI*this.firstCatch/catchDuration) : 0;
      const drive=active ? Math.max(stroke,start)*Math.min(1.45,paceValue) : 0;
      // Linear skin friction plus quadratic form drag. Integrate implicitly
      // so even a fast entry cannot reverse motion in a long frame.
      // Buoyancy follows the torso volume, not the camera's eye point. The
      // feet enter first, so this gives a small restoring force immediately
      // after a jump and avoids the old one-frame free fall before the body
      // became buoyant. Keep the same surface equilibrium and drag limits.
      const bodyDepth=this.depth+bodyCentreAboveFeet;
      const wet=MathUtils.clamp((bodyDepth+.9)/waterImmersionRange,0,1.26);
      // The swimmer coasts first, then opens the arms to tread water.
      // Keep the initial entry momentum while the head is above the water.
      const treading=active ? 0 : smooth(this.depth,-.65,-.28)*(1-smooth(this.effort,.05,.55));
      const drag=1+h*Math.min(1,wet)*(.29+.51*this.speed+1.45*treading);
      this.vx=(this.vx+(input?.x ?? 0)*drive*h)/drag;
      this.vz=(this.vz+(input?.z ?? 0)*drive*h)/drag;
      let nx=this.x+this.vx*h,nz=this.z+this.vz*h;
      // Resolve both faces at a corner. Cancel only incoming normal speed
      // so the swimmer can still slide along the bank or push away from it.
      let px=0,pz=0;
      for (let j=0;j<3;j++) {
        const hit=this.quayContact(nx,nz,shoulderRadius,shoulders);
        if (!hit) break;
        // In an acute corner slide along the previous face. Projecting
        // back and forth can otherwise exhaust all three contact passes.
        const dot=Math.min(0,px*hit.nx+pz*hit.nz);
        const slide=dot>-.96 ? dot : 0;
        const push=(hit.depth+.00001)/(1-slide*slide);
        nx+=(hit.nx-slide*px)*push;
        nz+=(hit.nz-slide*pz)*push;
        px=hit.nx; pz=hit.nz;
        const inward=Math.min(0,this.vx*hit.nx+this.vz*hit.nz);
        this.vx-=inward*hit.nx;
        this.vz-=inward*hit.nz;
        if (j===2 && this.quayContact(nx,nz,shoulderRadius,shoulders)) {
          nx=this.x; nz=this.z;
          this.vx=this.vz=0;
        }
      }
      if (this.open(nx,nz)) { this.x=nx; this.z=nz; }
      else {
        if (this.vx && this.open(nx,this.z) && !this.quayContact(nx,this.z,shoulderRadius,shoulders)) this.x=nx;
        else this.vx=0;
        if (this.vz && this.open(this.x,nz) && !this.quayContact(this.x,nz,shoulderRadius,shoulders)) this.z=nz;
        else this.vz=0;
      }

      // Displaced volume balances gravity at the breathing line. A deeper
      // immersion adds lift and treading thrust. No snap to the surface.
      const breathe=Math.sin(tau*(this.phase-.05))*(.32+1.09*this.effort);
      const support=GRAVITY*(wet-1)+this.floating*(breathe+Math.max(0,this.depth)*5);
      this.vy=(this.vy+support*h)/(1+h*Math.min(1,wet)*(1.92+1.21*Math.abs(this.vy)));
      // Allow the eyes to travel from standing height to the breathing line
      // on entry. From there only remove outward velocity at either limit.
      const surfaceLimit=Math.max(this.water+.32,this.eye);
      const deepLimit=this.water-4;
      this.eye+=h*this.vy;
      if (this.eye>surfaceLimit) {
        this.eye=surfaceLimit;
        if (this.vy>0) this.vy=0;
      } else if (this.eye<deepLimit) {
        this.eye=deepLimit;
        if (this.vy<0) this.vy=0;
      }
    }
    if ((this.check-=dt)<=0) {
      this.shore=this.findShore(facing);
      this.check=.1;
    }
    return this.feet;
  }
}
