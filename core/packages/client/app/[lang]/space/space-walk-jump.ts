import { northRail, railFlight, railStand, quayEdge, quayHalf, shoulderClearance, shoulderRadius, shoulderSweep, swimQuays } from './space-swim-quay';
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
  private quayHit?:Velocity & {left:number};
  private readonly wall={x:0,z:0};
  private sliding=false;
  private readonly departure?:Vec3;
  private waterContact=false;
  readonly overRail:boolean=false;
  private fold=0;
  private kneeLift=0;
  private rise=normalRise;
  safe:Vec3;
  landed=false;
  splash?:Vec3;
  quayYaw?:number;
  landingVelocity?:Velocity;

  constructor(readonly start:Vec3, private room:Room, private terrain?:ShanghaiTerrain, private walk?:BundWalk,
      velocity:Velocity={x:0,z:0}, kind:'jump'|'fall'='jump', facing?:Velocity) {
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
    if (kind==='fall') { this.vy=0; this.departure=origin; return; }
    const speed=Math.hypot(this.vx,this.vz);
    if (!speed || terrain?.passThrough) return;
    const ux=this.vx/speed, uz=this.vz/speed;
    const arc=terrain && !walk && railFlight(terrain,origin,velocity,WATER_LEVEL);
    if (arc) {
      // One ground impulse. The hands, feet and camera travel freely
      // under gravity with the rail directly beneath the apex.
      this.overRail=true;
      this.rise=arc.rise;
      this.vy=Math.sqrt(2*GRAVITY*this.rise);
      this.vx=arc.ux*arc.run*GRAVITY/this.vy;
      this.vz=arc.uz*arc.run*GRAVITY/this.vy;
      return;
    }
    const edge=walk ? walk.vaultEdge(origin,ux,uz,terrain) : terrain?.vaultEdge(origin,ux,uz);
    if (!edge) {
      // The ordinary forward tuck bends the knee by .42 * 2.34 radians.
      // Two links totalling .82 m shorten by about .097 m at full tuck.
      if (walk && facing) this.kneeLift=.097*Math.min(1,Math.max(0,ux*facing.x+uz*facing.z));
      this.clearQuay(facing);
      return;
    }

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

  // The mapped river starts halfway through the stone. Redirect takeoff
  // only when the descending arc has passed the edge of the dry ground.
  private clearQuay(facing?:Velocity) {
    const terrain=this.terrain;
    if (!terrain || terrain.passThrough || this.walk || this.launch<=WATER_LEVEL+.35 || !(this.vx || this.vz)) return;
    const [sx,y,sz]=this.position,arc=2*this.vy/GRAVITY;
    if (!this.departure && northRail(terrain,sx,y,sz,Math.hypot(this.vx,this.vz)*arc+1)) return;
    if (!terrain.jumpColumn(sx+this.vx*arc,sz+this.vz*arc,y)?.water) return;
    const t=(this.vy+Math.sqrt(this.vy*this.vy+2*GRAVITY*(y-WATER_LEVEL)))/GRAVITY;
    let x=sx+this.vx*t,z=sz+this.vz*t;
    const end=terrain.jumpColumn(x,z,y);
    if (!end) return;
    if (!end.water) {
      // A narrow inlet may end before the splash. Correct only when the
      // descending body is already too low to land on the opposite tread.
      let lo=arc,hi=t,bank=end;
      for (let i=0;i<9;i++) {
        const m=(lo+hi)/2,hit=terrain.jumpColumn(sx+this.vx*m,sz+this.vz*m,y);
        if (!hit) return;
        if (hit.water) lo=m;
        else { hi=m; bank=hit; }
      }
      const before=Math.max(arc,lo-1/120);
      if (!bank.safe || y+this.vy*before-GRAVITY*before*before/2+.015>=bank.floor) return;
      x=sx+this.vx*lo;
      z=sz+this.vz*lo;
    }
    // A free camera turn between takeoff and entry must not rotate both
    // shoulders into the wall on the very first swim frame.
    if (facing && (facing.x || facing.z)) this.quayYaw=Math.atan2(-facing.x,-facing.z);
    const px=x,pz=z;
    let adjusted=false;
    let contact:{nx:number;nz:number;vn:number}|undefined;
    const walls=swimQuays(terrain);
    // Keep both faces of a narrow inlet. Correct only the missing normal
    // distance. At running speed redirect momentum instead of speeding up.
    for (let pass=0;pass<4;pass++) {
      let changed=false;
      for (const q of walls) {
        const dx=x-q.x,dz=z-q.z,along=dx*q.ux+dz*q.uz;
        if (along < -shoulderSweep || along > q.length+shoulderSweep) continue;
        const tip=along-Math.max(0,Math.min(q.length,along));
        let nx:number,nz:number,gap:number;
        if (tip) {
          const side=dx*q.uz-dz*q.ux;
          const edge=quayEdge(q,tip,side-Math.max(-quayHalf,Math.min(quayHalf,side)),shoulderRadius,facing);
          if (!edge) continue;
          nx=edge.nx; nz=edge.nz; gap=edge.depth;
        } else {
          const sign=Math.sign((px-q.x)*q.uz-(pz-q.z)*q.ux);
          if (!sign) continue;
          nx=q.uz*sign; nz=-q.ux*sign;
          const pad=facing ? shoulderClearance(nx,nz,facing) : shoulderRadius;
          gap=quayHalf+pad-dx*nx-dz*nz;
        }
        if (!(gap>1e-6)) continue;
        // Resolve straight faces first. Their normal correction can also
        // move the landing clear of an adjoining end.
        if (tip && !pass) { changed=true; continue; }
        // For a jump over water use the launch impulse already needed
        // to leave the near bank. Only a descending foot below the cap
        // can hit the finite far wall before splashdown.
        const jumping=!this.departure && end.water;
        const ux=jumping ? (x-sx)/t : this.vx, uz=jumping ? (z-sz)/t : this.vz;
        const vn=ux*nx+uz*nz;
        if (!tip && !contact && (jumping || this.departure && !end.water) && vn < -1e-7) {
          const d=gap+(x-sx)*nx+(z-sz)*nz;
          const left=d/vn, cx=sx+ux*left, cz=sz+uz*left;
          const u=(cx-q.x)*q.ux+(cz-q.z)*q.uz;
          if (left>arc && left<t && u>=0 && u<=q.length &&
              (!jumping || y+this.vy*left-GRAVITY*left*left/2<=q.top) && terrain.jumpColumn(cx,cz,y)?.water) {
            contact={nx,nz,vn};
            x=sx+ux*t+(d-vn*t)*nx;
            z=sz+uz*t+(d-vn*t)*nz;
            changed=adjusted=true;
            continue;
          }
        }
        // Correct the launch along the contacted face if the other bank
        // crowds this landing. The impact itself keeps all tangent speed.
        const dot=contact ? nx*contact.nx+nz*contact.nz : 0;
        if (contact && Math.abs(dot)<.99) {
          x+=(nx-dot*contact.nx)*gap/(1-dot*dot);
          z+=(nz-dot*contact.nz)*gap/(1-dot*dot);
        } else { x+=nx*gap; z+=nz*gap; }
        const normal=(x-sx)*nx+(z-sz)*nz;
        if (Math.abs(normal)>9.6*t) return;
        const tangent=-(x-sx)*nz+(z-sz)*nx;
        const bound=Math.sqrt((9.6*t)**2-normal**2);
        const excess=tangent-Math.max(-bound,Math.min(tangent,bound));
        x+=nz*excess; z-=nx*excess;
        changed=adjusted=true;
      }
      if (!changed) break;
    }
    if (!adjusted || !terrain.jumpColumn(x,z,y)?.water) return;
    const vx=(x-sx)/t,vz=(z-sz)/t;
    if (arc && !terrain.jumpColumn(sx+vx*arc,sz+vz*arc,y)?.water) return;
    if (contact) {
      const {nx,nz,vn}=contact;
      const mean=vx*nx+vz*nz;
      const tx=vx-mean*nx,tz=vz-mean*nz;
      const incoming=Math.max(vn,-Math.sqrt(Math.max(0,9.6**2-tx*tx-tz*tz)));
      if (incoming<mean && mean<0) {
        this.vx=tx+incoming*nx;
        this.vz=tz+incoming*nz;
        this.quayHit={left:t*mean/incoming,x:tx,z:tz};
        return;
      }
    }
    this.vx=vx;
    this.vz=vz;
  }

  private bent(y:number) {
    const t=Math.min(1,Math.max(0,(y-this.launch)/this.rise));
    return t*t*(3-2*t);
  }
  get tuck() {
    if (this.overRail) return this.bent(this.launch+(this.position[1]-this.launch)/.65);
    return this.bent(this.position[1])*(this.fold ? this.fold/.52 : .42);
  }
  private shoeLift(y:number) {
    const bend=this.bent(y);
    return this.fold*bend+this.kneeLift*bend*bend;
  }
  get footLift() { return this.shoeLift(this.position[1]); }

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

  static stepOff(last:Vec3,edge:Vec3,room:Room,terrain:ShanghaiTerrain|undefined,walk:BundWalk|undefined,velocity:Velocity,facing?:Velocity) {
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
    } else {
      fall.position=edge;
      if (hit.water) fall.clearQuay(facing);
    }
    return fall;
  }

  private column(x:number,z:number,from:number,to:number,wall?:Velocity,sliding=false):FootColumn|null {
    if (this.walk) {
      // A deliberate jump may tuck both feet. Walking off a ledge can
      // release only the trailing shoe from the surface it just left.
      const distance=Math.hypot(x-this.start[0],z-this.start[2]);
      const low=Math.min(from,to);
      const trailing=!this.departure && distance<.29 && to<=this.launch ? .22 : 0;
      const ledge=distance<.37 && low>=this.launch-.36 ? this.departure : undefined;
      const hit=this.walk.jumpColumn(x,z,from,to,this.launch,this.terrain,Math.max(trailing,this.shoeLift(low)),ledge,wall);
      // Sliding can track a narrow plinth for metres before a forced
      // rollback. Keep a landing or open water under the projected path.
      if (sliding && hit && !hit.safe && !(hit.water && this.walk.swimClear(x,z,ledge))) {
        if (wall) wall.x=wall.z=0;
        return null;
      }
      return hit;
    }
    if (this.terrain) {
      const r=!this.overRail && northRail(this.terrain,x,this.launch,z);
      if (r) {
        if (wall) { wall.x=r.nx; wall.z=r.nz; }
        return null;
      }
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

  // A low rim may pass under the shoes but never support a landing if a
  // wall closes the gap. Probe only when leaving the last supported column.
  // Reuse the current frame split so a step or wall end stays passable.
  // Bound the work even on a long glancing jump along an unsupported edge.
  private blockedRim(x:number,z:number,y:number,vy:number,limit:number,frame:number,left:number) {
    for (let i=0;i<128;i++) {
      if (left<=1e-9) left=frame;
      const h=Math.min(left,limit), next=y+vy*h-GRAVITY*h*h/2;
      if (next<this.floor) break;
      x+=this.vx*h;
      z+=this.vz*h;
      this.wall.x=this.wall.z=0;
      const hit=this.column(x,z,y,next,this.wall);
      if (!hit) return this.vx*this.wall.x+this.vz*this.wall.z < -1e-7;
      if (hit.safe || hit.water) break;
      left-=h;
      y=next;
      vy-=GRAVITY*h;
    }
    return false;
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
      const limit=Math.min(1/120,Math.max(1/480,.02/speed));
      let h=Math.min(left,limit,p ? pushing ? p.duration : p.approach : this.quayHit?.left ?? Infinity);
      let ny=y+this.vy*h+ay*h*h/2;
      // Stop the horizontal probe at the current surface crossing first.
      // The rest of this substep may already be over a lower tread or bank.
      if (y>this.floor && ny<this.floor) {
        h=this.descendingRoot(y,this.floor,this.vy,ay,h);
        ny=this.floor;
      }
      left-=h;
      let nx=x+this.vx*h+ax*h*h/2, nz=z+this.vz*h+az*h*h/2;
      const wall=this.wall;
      wall.x=wall.z=0;
      let hit=this.column(nx,nz,y,ny,wall,this.sliding);
      if (hit && !hit.safe && !hit.water && this.walk && speed>0 && !this.departure && !this.fold &&
          x===this.safe[0] && z===this.safe[2] && this.blockedRim(nx,nz,ny,this.vy+ay*h,limit,dt,left)) hit=null;
      if (!hit) {
        this.plant=undefined;
        this.quayHit=undefined;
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
        // Only a verified vertical face can redirect a free flight. Keep
        // the tangential velocity after leaving the wall. A second contact
        // at a corner has to pass the same full-body and landing checks.
        const vn=this.vx*wall.x+this.vz*wall.z;
        ax=az=0;
        if (!p && vn < -1e-7) {
          this.vx-=vn*wall.x;
          this.vz-=vn*wall.z;
          nx=x+this.vx*h; nz=z+this.vz*h;
          const slide=this.column(nx,nz,y,ny,undefined,true);
          if (slide) { this.sliding=true; hit=slide; }
          else { this.vx=this.vz=0; nx=x; nz=z; }
        } else { this.vx=this.vz=0; nx=x; nz=z; }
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
        if (hit.safe && !this.splash) this.landingVelocity={x:this.vx,z:this.vz};
        if (hit.safe || this.splash) y=hit.floor;
        else [x,y,z]=this.safe;
        break;
      }
      x=nx; z=nz;
      this.floor=hit.floor;
      this.vx+=ax*h; this.vz+=az*h;
      if (this.quayHit && (this.quayHit.left-=h)<=1e-9) {
        this.vx=this.quayHit.x;
        this.vz=this.quayHit.z;
        this.quayHit=undefined;
      }
      if (hit.safe && !this.overRail) this.safe=[x,hit.floor,z];
      this.vy+=ay*h;
      y=ny;
    }
    // Collision can be re-enabled after a takeoff in free passage.
    if (this.landed && !this.splash && !this.walk && this.terrain && northRail(this.terrain,x,y,z)) {
      return this.position=this.safe=railStand(this.terrain,[x,y,z]);
    }
    return this.position=[x,y,z];
  }
}
