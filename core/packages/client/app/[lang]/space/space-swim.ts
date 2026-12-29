import { MathUtils } from 'three';
import type { BundWalk } from './space-bund-walk';
import { STREET_STEP, WATER_LEVEL, type ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';
import { GRAVITY } from './space-walk-jump';

type Direction={x:number;z:number};
type Exit={end:Vec3;top:number};
type Climb=Exit & {start:Vec3;elapsed:number;duration:number};
export type SwimStatus={speed:number;stamina:number;shore:boolean;climbing:boolean};
const tau=2*Math.PI;
const smooth=MathUtils.smoothstep;
const bodyCentreAboveFeet=.85;
const waterImmersionRange=1.45;
const maxSwimPace=4;
const armReach=.79;
const maxClimb=1.57;
const gripSamples=9;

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
  private boostDirection:Direction={x:0,z:0};
  private exhausted=false;
  private check=0;
  private shore?:Exit;
  private climb?:Climb;
  private water=WATER_LEVEL;
  readonly impact:number;
  elapsed=0;
  phase=0;
  effort=0;
  stamina=1;
  strokes=0;
  done=false;

  constructor(readonly home:Vec3, landing:Vec3, velocity:Vec3, private terrain:ShanghaiTerrain, private walk?:BundWalk) {
    this.x=Number.isFinite(landing[0]) ? landing[0] : 0;
    this.eye=(Number.isFinite(landing[1]) ? landing[1] : WATER_LEVEL)+1.65;
    this.z=Number.isFinite(landing[2]) ? landing[2] : 0;
    this.vx=Number.isFinite(velocity[0]) ? velocity[0] : 0;
    this.vy=Number.isFinite(velocity[1]) ? velocity[1] : 0;
    this.vz=Number.isFinite(velocity[2]) ? velocity[2] : 0;
    this.impact=Math.min(1,Math.hypot(this.vx,this.vy,this.vz)/8);
  }

  get speed(){ return Math.hypot(this.vx,this.vz); }
  get feet():Vec3 { return [this.x,this.eye-1.65,this.z]; }
  get depth(){ return this.water-this.eye; }
  get floating(){ return smooth(this.depth,-1.45,-.14); }
  get status():SwimStatus {
    return {speed:Math.round(this.speed*10)/10,stamina:Math.round(this.stamina*100),
      shore:!!this.shore,climbing:!!this.climb};
  }

  private open(x:number,z:number) {
    return Number.isFinite(x) && Number.isFinite(z) &&
      this.terrain.swimClear(x,z) && (this.terrain.passThrough || !this.walk || this.walk.swimClear(x,z));
  }

  private findShore(facing:Direction):Exit|undefined {
    if (this.depth>.05 || this.depth<-.56 || this.climb) return;
    const fx=Number.isFinite(facing?.x) ? facing.x : 0;
    const fz=Number.isFinite(facing?.z) ? facing.z : 0;
    const length=Math.hypot(fx,fz);
    if (length<.001) return;
    const dx=fx/length,dz=fz/length;
    const exit=(distance:number,level:number,crest:number):Exit|undefined=>{
      // Put both feet on the landing, beyond the edge of the quay. A
      // handrail cap alone cannot support a standing player.
      const reach=distance+.18, x=this.x+reach*dx,z=this.z+reach*dz;
      const shore=this.walk?.shoreAt(x,z);
      const floor=shore ? (shore.stand ? shore.top : null) : this.terrain.footLevel(x,z,WATER_LEVEL);
      if (floor===null || floor-this.water>maxClimb || Math.abs(floor-level)>STREET_STEP ||
          this.terrain.atVehicle(x,z,floor)) return;
      const top=Math.max(floor,crest);
      if (!this.terrain.passThrough) {
        // A detailed landing can overlap a mapped wall. Check both
        // collision sources all the way from open water to the dry tread.
        const steps=Math.ceil(reach/.095);
        for (let i=0;i<=steps;i++) {
          const d=reach*i/steps, px=this.x+d*dx, pz=this.z+d*dz;
          if (this.walk && !this.walk.climbClear(px,pz,top)) return;
          if (!this.terrain.swimClear(px,pz)) {
            const support=this.terrain.footLevel(px,pz,WATER_LEVEL);
            if (support===null || support>top+.08) return;
          }
        }
      }
      return {end:[x,floor,z],top};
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
      if (this.open(x,z)) {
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
        if (floor===null && this.walk && this.terrain.swimClear(x,z)) continue;
        if (floor===null || floor-this.water>maxClimb || crest-floor>=1.37) return;
        return exit(d,floor,Math.max(crest,floor));
      }
    }
  }

  action(facing:Direction) {
    if (this.climb || this.depth<-.56 || this.depth>.05) return;
    const shore=this.findShore(facing);
    if (shore) {
      this.climb={...shore,start:this.feet,elapsed:0,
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

  private pullUp(c:Climb,dt:number) {
    const t=Math.min(1,(c.elapsed+=dt)/c.duration);
    const across=smooth(t,.51,1);
    this.x=MathUtils.lerp(c.start[0],c.end[0],across);
    this.z=MathUtils.lerp(c.start[2],c.end[2],across);
    const high=c.top+.07;
    this.eye=1.65+MathUtils.lerp(MathUtils.lerp(c.start[1],high,smooth(t,0,.6)),c.end[1],smooth(t,.79,1));
    this.done=t>=1;
  }

  advance(dt:number,move:Direction,facing:Direction,fast:boolean,pace:number,water:number) {
    if (this.done || !Number.isFinite(dt) || dt<=0) return this.feet;
    this.elapsed+=dt;
    this.water=Number.isFinite(water) ? water : WATER_LEVEL;
    if (this.climb) {
      this.pullUp(this.climb,dt);
      return this.feet;
    }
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
      const drive=active ? this.effort**2*(.51+3.62*pull+5.33*kick)*Math.min(1.45,paceValue) : 0;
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
      const nx=this.x+this.vx*h,nz=this.z+this.vz*h;
      if (this.open(nx,nz)) { this.x=nx; this.z=nz; }
      else {
        if (this.vx && this.open(nx,this.z)) this.x=nx;
        else this.vx=0;
        if (this.vz && this.open(this.x,nz)) this.z=nz;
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
