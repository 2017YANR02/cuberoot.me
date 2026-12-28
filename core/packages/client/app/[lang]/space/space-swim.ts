import { MathUtils } from 'three';
import type { BundWalk } from './space-bund-walk';
import { WATER_LEVEL, type ShanghaiTerrain } from './space-shanghai-terrain';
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
      this.terrain.waterAt(x,z) && (!this.walk || this.walk.swimClear(x,z));
  }

  private findShore(facing:Direction):Exit|undefined {
    if (this.depth>.05 || this.depth<-.56 || this.climb) return;
    const fx=Number.isFinite(facing?.x) ? facing.x : 0;
    const fz=Number.isFinite(facing?.z) ? facing.z : 0;
    const length=Math.hypot(fx,fz);
    if (length<.001) return;
    const dx=fx/length,dz=fz/length;
    // Only grab an edge within arm's reach, never an isolated dry point on
    // the far side of a wall. Walk back from a handrail to a clear landing.
    if (this.open(this.x+.79*dx,this.z+.79*dz)) return;
    let crest=this.water;
    for (let i=1;i<=15;i++) {
      const x=this.x+.095*i*dx,z=this.z+.095*i*dz;
      const shore=this.walk?.shoreAt(x,z);
      if (shore) {
        crest=Math.max(crest,shore.top);
        if (shore.stand && crest-shore.top<1.37) return {end:[x,shore.top,z],top:crest};
      } else if (!this.terrain.waterAt(x,z)) {
        const floor=this.terrain.footLevel(x,z);
        if (floor!==null && floor-this.water<=1.57 && crest-floor<1.37)
          return {end:[x,floor,z],top:Math.max(crest,floor)};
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
    if (this.boost<=0 && this.stamina>=.2) this.boost=.86;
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
    const steps=Math.ceil(dt*100), h=dt/steps;
    for (let i=0;i<steps;i++) {
      const mx=Number.isFinite(move?.x) ? move.x : 0;
      const mz=Number.isFinite(move?.z) ? move.z : 0;
      const fx=Number.isFinite(facing?.x) ? facing.x : 0;
      const fz=Number.isFinite(facing?.z) ? facing.z : 0;
      const input=this.boost>0 && !mx && !mz ? {x:fx,z:fz} : {x:mx,z:mz};
      const length=Math.hypot(input.x,input.z);
      const active=length>.001 && this.floating>.55;
      const sprint=active && (fast || this.boost>0) && !this.exhausted;
      this.boost=Math.max(0,this.boost-h);
      this.stamina=MathUtils.clamp(this.stamina+h*(sprint ? -.19 : active ? .063 : .158),0,1);
      if (this.stamina===0) this.exhausted=true;
      if (this.stamina>.33) this.exhausted=false;
      this.effort=MathUtils.damp(this.effort,active ? sprint ? 1 : .65 : 0,6,h);
      // One breaststroke cycle: outsweep, pull, recovery, kick and glide.
      // The hands, feet, breathing, splash and thrust share the same phase.
      const paceValue=Number.isFinite(pace) ? MathUtils.clamp(pace,0,maxSwimPace) : 1;
      const cadence=(.32+.65*this.effort)*Math.sqrt(paceValue);
      const before=this.phase;
      this.phase=(this.phase+h*cadence)%1;
      if (before<.16 && this.phase>=.16 && this.effort>.18) this.strokes++;
      const pull=Math.max(0,Math.sin(tau*(this.phase+.04)))**2;
      const kick=Math.max(0,Math.sin(tau*(this.phase-.4)))**4;
      const drive=active ? this.effort**2*(.51+3.62*pull+5.33*kick)*Math.min(1.45,paceValue)/length : 0;
      // Linear skin friction plus quadratic form drag. Integrate implicitly
      // so even a fast entry cannot reverse motion in a long frame.
      // Buoyancy follows the torso volume, not the camera's eye point. The
      // feet enter first, so this gives a small restoring force immediately
      // after a jump and avoids the old one-frame free fall before the body
      // became buoyant. Keep the same surface equilibrium and drag limits.
      const bodyDepth=this.depth+bodyCentreAboveFeet;
      const wet=MathUtils.clamp((bodyDepth+.9)/waterImmersionRange,0,1.26);
      const drag=1+h*Math.min(1,wet)*(.29+.51*this.speed);
      this.vx=(this.vx+input.x*drive*h)/drag;
      this.vz=(this.vz+input.z*drive*h)/drag;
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
      this.eye+=h*this.vy;

      // A numerical overshoot should settle at the breathing envelope rather
      // than launch the swimmer through the surface or let them sink forever
      // after a long tab-suspended frame. This is a boundary condition, not a
      // visual snap, and only removes velocity directed out of the valid band.
      const surfaceLimit=this.water+.32;
      const deepLimit=this.water-4;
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
