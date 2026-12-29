import type { BundWalk } from './space-bund-walk';
import { WATER_LEVEL, type FootColumn, type ShanghaiTerrain } from './space-shanghai-terrain';
import { walkFloor, walkObstacleAt, type RoomStyle, type Vec3, type WalkObstacle } from './space-state';

export const GRAVITY = 9.81;
const normalRise = .7;
const waterContactEpsilon = 1e-3;
type Room = { style: RoomStyle; obstacles: readonly WalkObstacle[] };
type Velocity = { x:number; z:number };
type Plant = { approach:number; duration:number; ax:number; az:number; ay:number };

// Positions track the body relative to standing height, not the soles of
// bent legs. Only contact with the ground or a reachable rail can add energy.
export class WalkJump {
  private vy = Math.sqrt(2*GRAVITY*normalRise);
  private vx:number;
  private vz:number;
  private readonly launch:number;
  private floor:number;
  private position:Vec3;
  private plant?:Plant;
  private waterContact=false;
  private fold=0;
  private rise=normalRise;
  safe:Vec3;
  landed=false;
  splash?:Vec3;

  constructor(readonly start:Vec3, private room:Room, private terrain?:ShanghaiTerrain, private walk?:BundWalk,
      velocity:Velocity={x:0,z:0}, kind:'jump'|'fall'='jump') {
    // A stale camera sample must not poison the integrator. Keep the public
    // start value for callers, while the simulated state always starts from
    // a finite point and velocity.
    const origin:Vec3=[
      Number.isFinite(start[0]) ? start[0] : 0,
      Number.isFinite(start[1]) ? start[1] : 0,
      Number.isFinite(start[2]) ? start[2] : 0,
    ];
    this.position=this.safe=origin;
    this.floor=this.launch=origin[1];
    this.vx=Number.isFinite(velocity.x) ? velocity.x : 0;
    this.vz=Number.isFinite(velocity.z) ? velocity.z : 0;
    if (kind==='fall') { this.vy=0; return; }
    const speed=Math.hypot(this.vx,this.vz);
    if (!speed || terrain?.passThrough) return;
    const ux=this.vx/speed, uz=this.vz/speed;
    const edge=walk ? walk.vaultEdge(origin,ux,uz,terrain) : terrain?.vaultEdge(origin,ux,uz);
    if (!edge) return;

    // Plant one shoe on the cap at the apex. The ground impulse aims for
    // that contact. Extend the leg over a finite stance, then fly freely.
    this.fold=Math.min(.52,edge.height*.43);
    this.rise=edge.height-this.fold+.015;
    this.vy=Math.sqrt(2*GRAVITY*this.rise);
    const approach=this.vy/GRAVITY;
    const reach=Math.min(.29,edge.distance);
    const arrive=(edge.distance-reach)/approach;
    const leave=Math.min(5.8,4.25+.21*speed);
    const duration=2*(reach+.24)/(arrive+leave);
    const acceleration=(leave-arrive)/duration;
    this.vx=ux*arrive;
    this.vz=uz*arrive;
    this.plant={approach,duration,ax:ux*acceleration,az:uz*acceleration,ay:2.45/duration};
  }

  private bent(y:number) {
    const t=Math.min(1,Math.max(0,(y-this.launch)/this.rise));
    return t*t*(3-2*t);
  }
  get tuck() { return this.bent(this.position[1])*(this.fold ? this.fold/.52 : .42); }
  get footLift() { return this.bent(this.position[1])*this.fold; }

  private descendingRoot(y:number,floor:number,vy:number,ay:number,h:number) {
    const clamp=(t:number)=>Math.max(0,Math.min(h,t));
    // Keep the linear fallback explicit for an assisted frame whose vertical
    // acceleration happens to be zero.
    if (Math.abs(ay)<1e-9) return vy<0 ? clamp((floor-y)/vy) : h;
    const disc=Math.max(0,vy*vy-2*ay*(y-floor));
    const root=Math.sqrt(disc);
    let best=Infinity;
    for (const t of [(-vy-root)/ay,(-vy+root)/ay]) {
      // Pick the root reached while descending, rather than the earlier
      // ascending crossing when a floor changes storey during a jump.
      if (t>=-1e-9 && t<=h+1e-9 && vy+ay*t<=1e-7 && t<best) best=t;
    }
    return Number.isFinite(best) ? clamp(best) : h;
  }

  static stepOff(last:Vec3,edge:Vec3,room:Room,terrain:ShanghaiTerrain|undefined,walk:BundWalk|undefined,velocity:Velocity) {
    if (terrain?.passThrough) return;
    const fall=new WalkJump(last,room,terrain,walk,velocity,'fall');
    const [x,y,z]=edge, hit=fall.column(x,z,y,y);
    if (!hit || (!hit.water && hit.floor>=y-.227)) return;
    fall.floor=hit.floor;
    // Unsurveyed dry banks can be 23 cm below the river datum. Crossing
    // this boundary is a lateral water entry with no vertical impact.
    if (hit.water && y<=WATER_LEVEL && fall.column(last[0],last[2],y,y)?.safe) {
      fall.position=[x,WATER_LEVEL,z];
      fall.splash=[fall.vx,0,fall.vz];
      fall.landed=true;
    } else fall.position=edge;
    return fall;
  }

  private column(x:number,z:number,from:number,to:number):FootColumn|null {
    if (this.walk) {
      // Let the trailing shoe clear the vertical face of the ledge on
      // departure. The toes and torso are still checked against the wall.
      const trailing=Math.hypot(x-this.start[0],z-this.start[2])<.29 && to<=this.launch ? .22 : 0;
      return this.walk.jumpColumn(x,z,from,to,this.launch,this.terrain,Math.max(trailing,this.fold*this.bent(Math.min(from,to))));
    }
    if (this.terrain) {
      const low=Math.min(from,to);
      const shoe=this.fold ? low+this.fold*this.bent(low) : undefined;
      const hit=this.terrain.jumpColumn(x,z,this.launch,shoe);
      return hit && (hit.water || hit.floor<=Math.max(from,to)+.015) ? hit : null;
    }
    const floor=walkFloor(x,z,this.launch,this.room.style) ?? (this.launch>0 ? walkFloor(x,z,0,this.room.style) : null);
    if (floor===null || floor>Math.max(from,to)+.015) return null;
    let safe=true;
    for (const o of this.room.obstacles) {
      if (!walkObstacleAt(o,x,z,floor+.3,Math.max(from,to)+1.8)) continue;
      if (o.maxY>Math.min(from,to)) return null;
      safe=false;
    }
    return {floor,safe};
  }

  advance(dt:number):Vec3 {
    if (!Number.isFinite(dt) || dt<=0) return this.position;
    let [x,y,z]=this.position;
    // Match the 2 cm cap probes when sprinting. Limit the subdivision
    // even if a stale input exceeds the fastest supported run (9.6 m/s).
    for (let left=dt;left>1e-9 && !this.landed;) {
      const p=this.plant, pushing=p && p.approach<=1e-9;
      let ax=pushing ? p.ax : 0, az=pushing ? p.az : 0;
      const ay=pushing ? p.ay : -GRAVITY;
      const speed=Math.hypot(this.vx,this.vz)+(pushing ? Math.hypot(ax,az)/120 : 0);
      let h=Math.min(left,1/120,Math.max(1/480,.02/speed),p ? pushing ? p.duration : p.approach : Infinity);
      let ny=y+this.vy*h+ay*h*h/2;
      // Stop the horizontal probe at the current surface crossing first.
      // The rest of this substep may already be over a lower tread or bank.
      if (y>this.floor && ny<this.floor) {
        h=this.descendingRoot(y,this.floor,this.vy,ay,h);
        ny=this.floor;
      }
      left-=h;
      let nx=x+this.vx*h+ax*h*h/2, nz=z+this.vz*h+az*h*h/2;
      let hit=this.column(nx,nz,y,ny);
      if (!hit) {
        this.plant=undefined;
        hit=this.column(x,z,y,ny);
        if (!hit) {
          // No column under the current body means a ceiling or an indexed
          // gap. Cancel ascent at a ceiling and recover from the last proven
          // ground point when descending outside the walkable area.
          if (ny>y) { this.vy=0; continue; }
          [x,y,z]=this.safe;
          this.vx=this.vz=0;
          this.landed=true;
          break;
        }
        // A side impact cancels horizontal motion only. Still solve the
        // landing in this substep, even if the collision was at touchdown.
        this.vx=this.vz=ax=az=0;
        nx=x; nz=z;
      } else if (p) {
        if (!pushing) p.approach-=h;
        else if ((p.duration-=h)<=1e-9) this.plant=undefined;
      }
      if (ny<=hit.floor+1e-7 && this.vy+ay*h<=0) {
        // Solve the descending root, including a change of storey. Keep
        // this tied to the acceleration used for this substep so an
        // assisted descent cannot silently use the wrong gravity constant.
        let t=this.descendingRoot(y,hit.floor,this.vy,ay,h);
        if (hit.floor>this.floor && ny<=hit.floor) {
          // On rising ground the endpoint height may belong to a step
          // beyond the computed root. Find the first supported position.
          let lo=0;
          t=h;
          for (let i=0;i<12;i++) {
            const m=(lo+t)/2, bottom=y+this.vy*m+ay*m*m/2;
            const mid=this.column(x+this.vx*m+ax*m*m/2,z+this.vz*m+az*m*m/2,y,bottom);
            if (mid && bottom<=mid.floor) { t=m; hit=mid; }
            else lo=m;
          }
        }
        x+=this.vx*t+ax*t*t/2;
        z+=this.vz*t+az*t*t/2;
        this.vx+=ax*t;
        this.vz+=az*t;
        this.vy+=ay*t;
        // A water column is only an entry when the feet crossed its top
        // while descending. This keeps a jump that merely passes over a
        // mapped water polygon from starting Swim, and avoids a splash for
        // a fall that was already submerged at construction time.
        const contactVelocity=this.vy;
        const atOrAboveWater=(y>hit.floor+waterContactEpsilon) ||
          (Math.abs(y-hit.floor)<=waterContactEpsilon && contactVelocity < -waterContactEpsilon);
        if (hit.water && !this.waterContact && atOrAboveWater &&
            contactVelocity < -waterContactEpsilon) {
          this.splash=[this.vx,this.vy,this.vz];
          this.waterContact=true;
        }
        this.landed=true;
        if (hit.safe) this.safe=[x,hit.floor,z];
        if (hit.safe || this.splash) y=hit.floor;
        else [x,y,z]=this.safe;
        break;
      }
      x=nx; z=nz;
      this.floor=hit.floor;
      this.vx+=ax*h; this.vz+=az*h;
      if (hit.safe) this.safe=[x,hit.floor,z];
      this.vy+=ay*h;
      y=ny;
    }
    return this.position=[x,y,z];
  }
}
