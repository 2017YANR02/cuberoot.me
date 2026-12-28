import type { BundWalk } from './space-bund-walk';
import { WATER_LEVEL, type ShanghaiTerrain } from './space-shanghai-terrain';
import { walkFloor, walkObstacleAt, type RoomStyle, type Vec3, type WalkObstacle } from './space-state';

export const GRAVITY = 9.81;
const normalRise = .7;
const waterContactEpsilon = 1e-3;
type Room = { style: RoomStyle; obstacles: readonly WalkObstacle[] };
type Velocity = { x:number; z:number };
type Column = {floor:number;safe:boolean;water?:boolean};
type Plant = { approach:number; duration:number; ax:number; az:number; ay:number };

// Positions track the body relative to standing height, not the soles of
// bent legs. Only contact with the ground or a reachable rail can add energy.
export class WalkJump {
  private vy = Math.sqrt(2*GRAVITY*normalRise);
  private vx:number;
  private vz:number;
  private readonly launch:number;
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
    this.launch=origin[1];
    this.vx=Number.isFinite(velocity.x) ? velocity.x : 0;
    this.vz=Number.isFinite(velocity.z) ? velocity.z : 0;
    if (kind==='fall') { this.vy=0; return; }
    const speed=Math.hypot(this.vx,this.vz);
    if (!walk || !speed) return;
    const ux=this.vx/speed, uz=this.vz/speed;
    const edge=walk.vaultEdge(origin,ux,uz);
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
    const fall=new WalkJump(last,room,terrain,walk,velocity,'fall');
    const [x,y,z]=edge, hit=fall.column(x,z,y,y);
    if (!hit || (!hit.water && hit.floor>=y-.227)) return;
    fall.position=edge;
    return fall;
  }

  private column(x:number,z:number,from:number,to:number):Column|null {
    if (this.walk) {
      // Let the trailing shoe clear the vertical face of the ledge on
      // departure. The toes and torso are still checked against the wall.
      const trailing=Math.hypot(x-this.start[0],z-this.start[2])<.29 && to<=this.launch ? .22 : 0;
      return this.walk.jumpColumn(x,z,from,to,this.launch,this.terrain,Math.max(trailing,this.fold*this.bent(Math.min(from,to))));
    }
    // Keep the crossing preference consistent with ordinary terrain.walk.
    // A jump over a wall or water gap stays on its launch plane instead of
    // entering Swim or getting rejected by the static polygon index.
    if (this.terrain?.passThrough) return {floor:this.launch,safe:true};
    const floor=this.terrain ? this.terrain.footLevel(x,z,this.launch) ?? this.terrain.footLevel(x,z)
      : walkFloor(x,z,this.launch,this.room.style) ?? (this.launch>0 ? walkFloor(x,z,0,this.room.style) : null);
    if (this.terrain && (floor===null || floor<=WATER_LEVEL) && this.terrain.waterAt(x,z))
      return {floor:WATER_LEVEL,safe:false,water:true};
    if (floor===null || floor>Math.max(from,to)+.015) return null;
    if (this.terrain) return {floor,safe:true};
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
    // Split exactly at shoe contact and release, and sweep at most 8 cm
    // horizontally. Changing frame rate or looking around cannot steer flight.
    for (let left=dt;left>1e-9 && !this.landed;) {
      const p=this.plant, pushing=p && p.approach<=1e-9;
      const h=Math.min(left,1/120,p ? pushing ? p.duration : p.approach : Infinity);
      left-=h;
      const ax=pushing ? p.ax : 0, az=pushing ? p.az : 0, ay=pushing ? p.ay : -GRAVITY;
      const ny=y+this.vy*h+ay*h*h/2;
      const nx=x+this.vx*h+ax*h*h/2, nz=z+this.vz*h+az*h*h/2;
      let hit=this.column(nx,nz,y,ny);
      if (!hit) {
        this.plant=undefined;
        hit=this.column(x,z,y,ny);
        if (!hit) {
          // No column under the current body means a ceiling or an indexed
          // gap. Cancel ascent at a ceiling and recover from the last proven
          // ground point when descending outside the walkable area.
          if (ny>y) { this.vy=0; continue; }
          // A missing column means the traveller left the indexed walkable
          // area. Do not leave the camera suspended at the last airborne
          // sample. The latest safe projection is the only grounded point we
          // can prove, so use it as the recovery landing.
          [x,y,z]=this.safe;
          this.vx=this.vz=0;
          this.landed=true;
          break;
        }
        // Inelastic side impact. Never resume the old run after clearing it.
        this.vx=this.vz=0;
        // A valid column under the current body means the failed probe was a
        // horizontal side impact, not a ceiling. Preserve vertical momentum
        // so a wall cannot freeze the jump halfway through its arc.
        if (ny>y) {
          if (hit.safe) this.safe=[x,hit.floor,z];
          this.vy+=ay*h;
          y=ny;
          continue;
        }
      } else {
        if (p) {
          if (!pushing) p.approach-=h;
          else if ((p.duration-=h)<=1e-9) this.plant=undefined;
        }
        if (ny<=hit.floor && this.vy+ay*h<=0) {
          // Solve the descending root, including a change of storey. Keep
          // this tied to the acceleration used for this substep so an
          // assisted descent cannot silently use the wrong gravity constant.
          const t=this.descendingRoot(y,hit.floor,this.vy,ay,h);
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
          y=hit.floor;
          if (hit.safe) this.safe=[x,y,z];
          break;
        }
        x=nx; z=nz;
        this.vx+=ax*h; this.vz+=az*h;
      }
      if (hit.safe) this.safe=[x,hit.floor,z];
      this.vy+=ay*h;
      y=ny;
    }
    return this.position=[x,y,z];
  }
}
