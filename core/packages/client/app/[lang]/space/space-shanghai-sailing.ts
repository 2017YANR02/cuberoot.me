import * as THREE from 'three';
import type { ShanghaiData } from './space-shanghai';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { vesselWater } from './space-vessel-navigation';
import type { VesselWakeState } from './space-vessel-wake';

export type CruiseView = 'air' | 'deck' | 'helm' | 'stern';
type Path = THREE.CurvePath<THREE.Vector3>;
type Pass = { side:number; shift:number; angle:number };
type Encounter = { station:number; across:number; halfWidth:number; halfLength:number;
  x:number; z:number; nx:number; nz:number; player:VesselWakeState; water:ReturnType<typeof vesselWater> };

// Keep the survey's distances for both the original flyover and the boats.
// Blending the centre line over one vessel length gives the bow time to
// swing into a turn instead of snapping between two adjacent map edges.
export class HuangpuSailing {
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private centre = new THREE.Vector3();
  private direction = new THREE.Vector3();
  private hull = new THREE.Object3D();
  private board = new THREE.Matrix4();
  private previousClock = NaN;
  private previousPhase = NaN;
  private phase = 0;
  private aboard = false;
  terrain?: ShanghaiTerrain;
  private passes?: Pass[];

  static route(points: ShanghaiData['river']) {
    const route = new THREE.CurvePath<THREE.Vector3>();
    for (let i=1; i<points.length; ++i) {
      const [x,z]=points[i-1], [u,v]=points[i];
      if (x!==u || z!==v) route.add(new THREE.LineCurve3(new THREE.Vector3(x,0,z),new THREE.Vector3(u,0,v)));
    }
    return route;
  }

  private station(route: Path, t: number, span: number) {
    route.getPoint(Math.max(0,t-span), this.a);
    route.getPoint(Math.min(1,t+span), this.b);
    route.getPoint(t, this.centre);
    this.centre.multiplyScalar(.5).addScaledVector(this.a,.25).addScaledVector(this.b,.25);
    this.direction.subVectors(this.b,this.a).normalize();
  }

  // Only the background fleet has lanes. Locate the meeting on its line
  // once, so approaching vessels don't change sides through a bend.
  private encounter(route:Path, length:number, player:VesselWakeState, terrain:ShanghaiTerrain):Encounter {
    let best=Infinity, station=0, run=0;
    for (const line of route.curves as THREE.LineCurve3[]) {
      const {v1:a,v2:b}=line, dx=b.x-a.x,dz=b.z-a.z;
      const span=Math.hypot(dx,dz);
      const d=THREE.MathUtils.clamp(((player.x-a.x)*dx+(player.z-a.z)*dz)/span,0,span);
      const dist=(a.x+dx*d/span-player.x)**2+(a.z+dz*d/span-player.z)**2;
      if (dist<best) { best=dist; station=run+d; }
      run+=span;
    }
    this.station(route,station/length,62/length);
    const {x,z}=this.centre, nx=this.direction.z,nz=-this.direction.x;
    const across=(player.x-x)*nx+(player.z-z)*nz;
    const c=Math.cos(player.yaw),s=Math.sin(player.yaw);
    const forward=Math.abs(c*nx-s*nz), sideways=Math.abs(s*nx+c*nz);
    return {station,across,x,z,nx,nz,player,water:vesselWater(terrain),
      halfWidth:(player.length*sideways+player.beam*forward)/2,
      halfLength:(player.length*forward+player.beam*sideways)/2};
  }

  private pass(i:number, meeting:Encounter, at:number, lane:number, scale:number, dt:number) {
    const {player,water,across,halfLength,halfWidth}=meeting;
    const gap=Math.abs(at-meeting.station)-halfLength-34;
    const pass=this.passes![i]??={side:0,shift:0,angle:0};
    if (gap>365 && !pass.shift) { pass.side=pass.angle=0; return; }
    const {centre,direction,hull}=this;
    const nx=direction.z,nz=-direction.x;
    const beam=6*scale, length=29*scale;
    const room=halfWidth+beam+13;
    const prefer=pass.side || Math.sign(lane-across) || Math.sign(lane);
    const offset=(side:number)=>side*Math.max(0,room-side*(lane-across));
    const clearAtMeeting=(shift:number)=>water.fits(
      meeting.x+meeting.nx*(lane+shift),meeting.z+meeting.nz*(lane+shift),
      Math.atan2(-meeting.nz,meeting.nx),beam+5,length+20);
    // Aim for the near side unless the bank, a pier or a mooring closes it.
    // Keep that decision until the stern clears, even if the player turns.
    if (gap>340) pass.side=0;
    else if (!pass.side && Math.abs(lane-across)<room+15) {
      pass.side=!clearAtMeeting(offset(prefer)) && clearAtMeeting(offset(-prefer)) ? -prefer : prefer;
    }
    const side=pass.side || prefer;
    // At a bend the present normal and the normal at the meeting are
    // different. Keep the whole passing hull clear in the latter frame.
    const dot=nx*meeting.nx+nz*meeting.nz;
    const sweep=length*Math.abs(nx*meeting.nz-nz*meeting.nx);
    const bend=(centre.x-meeting.x)*meeting.nx+(centre.z-meeting.z)*meeting.nz;
    const local=(across+side*(room+sweep)-bend)/Math.max(.65,dot)-lane;
    let goal=THREE.MathUtils.lerp(side*Math.max(0,side*local),offset(side),
      THREE.MathUtils.smoothstep(gap,16,140))*(1-THREE.MathUtils.smoothstep(gap,24,340));
    // Once clear, stop chasing a crossing vessel toward the bank.
    const past=(at-meeting.station)*(i%2 ? -1 : 1)>0;
    if (past && gap>6) goal=pass.shift*(1-.45*THREE.MathUtils.smoothstep(gap,6,105));
    // Look six seconds ahead for projecting pontoon corners. Reduce the
    // order now, before a correction would require a sideways jump.
    if (goal) {
      const lead=i%2 ? -30 : 30;
      const open=(s:number)=>water.fits(centre.x+nx*(lane+s)+direction.x*lead,
        centre.z+nz*(lane+s)+direction.z*lead,hull.rotation.y,beam+6,length+30);
      if (!open(goal) && open(0)) {
        let lo=0, hi=goal;
        for (let k=0;k<7;k++) {
          const mid=(lo+hi)/2;
          if (open(mid)) lo=mid; else hi=mid;
        }
        goal=lo;
      }
    }
    const speed=dt>0 ? THREE.MathUtils.clamp((goal-pass.shift)*2.6,-8,8) : 0;
    let shift=pass.shift+speed*Math.min(dt,.35);
    const turn=THREE.MathUtils.clamp(Math.atan2(speed*(i%2 ? -1 : 1),9),-.46,.46);
    let angle=THREE.MathUtils.damp(pass.angle,turn,2.5,dt);
    if (Math.abs(shift)<.002 && !goal) shift=0;
    const yaw=hull.rotation.y;
    const px=Math.sin(player.yaw),pz=Math.cos(player.yaw);
    // Use both hulls' axes. On a diagonal pass the corners of a 225 m
    // vessel's world bounding box are often well outside the actual hull.
    const clear=(s:number,a:number)=>{
      const x=centre.x+nx*(lane+s), z=centre.z+nz*(lane+s);
      const dx=x-player.x,dz=z-player.z;
      const u=Math.sin(yaw+a),v=Math.cos(yaw+a);
      const c=Math.abs(u*px+v*pz),t=Math.abs(u*pz-v*px);
      const w=player.beam/2+4,h=player.length/2+4;
      if (Math.abs(dx*pz-dz*px)<w+c*beam+t*length && Math.abs(dx*px+dz*pz)<h+t*beam+c*length &&
          Math.abs(dx*v-dz*u)<beam+c*w+t*h && Math.abs(dx*u+dz*v)<length+t*w+c*h) return false;
      return water.fits(x,z,yaw+a,beam+2,length+2);
    };
    // A nearby launch or a sudden change of course can shorten the normal
    // approach. Find the nearest safe lateral opening, keeping every part
    // and its reflection on the same instance matrix.
    if (!clear(shift,angle)) {
      for (let step=0;step<=320;step++) {
        const left=shift+side*step, right=shift-side*step;
        if (clear(left,angle)) { shift=left; break; }
        if (clear(right,angle)) { shift=right; break; }
        if (clear(left,0)) { shift=left; angle=0; break; }
        if (clear(right,0)) { shift=right; angle=0; break; }
        if (step===320) return false;
      }
    }
    pass.shift=shift; pass.angle=angle;
    hull.position.x+=nx*shift;
    hull.position.z+=nz*shift;
    hull.rotation.y+=angle;
  }

  update(route: Path, boats: THREE.InstancedMesh, parts: THREE.InstancedMesh[], elapsed: number,
    camera: THREE.PerspectiveCamera, target: THREE.Vector3, distance: number, view?: CruiseView,
    player?: VesselWakeState | null) {
    const length = route.getLength();
    const t = THREE.MathUtils.clamp(distance / length,0,1);
    const riding = !!view && view!=='air';
    // Keep a paused viewpoint on board until the observer leaves the vessel.
    if (player) this.aboard=false;
    else if (riding) this.aboard=true;
    else if (this.aboard && (view || camera.position.distanceToSquared(this.centre)>60**2)) this.aboard=false;
    if (this.aboard) this.phase=t;
    else if (Number.isFinite(this.previousClock)) this.phase=(this.phase + (elapsed-this.previousClock)*.0006)%1;
    else this.phase=(elapsed*.0006)%1;

    if (elapsed!==this.previousClock || this.phase!==this.previousPhase || player || this.passes) {
      const { hull, centre, direction }=this;
      const span=62/length;
      const meeting=player && this.terrain ? this.encounter(route,length,player,this.terrain) : undefined;
      const dt=Number.isFinite(this.previousClock) ? Math.max(0,elapsed-this.previousClock) : 0;
      if (meeting) this.passes??=[];
      else this.passes=undefined;
      for (let i=boats.count-1;i>=0;--i) {
        const returning=i%2===1;
        const offset=i/boats.count+(returning ? -elapsed*.0005 : this.phase);
        const station=i===0 && this.aboard ? t : offset-Math.floor(offset);
        this.station(route,station,span);
        const lane=returning ? 65 : -65;
        const scale=i===0 ? 1 : .65+i%3*.17;
        hull.position.set(centre.x+direction.z*lane,-.5+.95*scale,centre.z-direction.x*lane);
        hull.rotation.y=Math.atan2(direction.x,direction.z)+(returning ? Math.PI : 0);
        // If neither side has room, hold the last safe transform.
        if (meeting && this.pass(i,meeting,station*length,lane,scale,dt)===false) continue;
        hull.scale.setScalar(scale);
        hull.updateMatrix();
        boats.setMatrixAt(i,hull.matrix);
      }
      this.previousPhase=this.phase;
      this.previousClock=elapsed;
      boats.instanceMatrix.needsUpdate=true;
      boats.computeBoundingSphere();
      for (const part of parts) part.computeBoundingSphere();
      boats.updateWorldMatrix(true,false);
      boats.getMatrixAt(0,this.board);
      this.board.premultiply(boats.matrixWorld);
      this.centre.setFromMatrixPosition(this.board);
    }

    // The voyage camera can still be set on the hand-off frame. Keep the
    // fleet moving and avoiding the player, but leave the helm in control.
    if (!view || player) return;
    if (view==='air') {
      route.getPoint(Math.min(.998,t),camera.position);
      route.getPoint(Math.min(1,(distance+460)/length),target);
      camera.position.y=165;
      target.y=125;
    } else {
      const pilot=view==='helm';
      // Stand beside the upper railing at z=-18.238 to look down the wake.
      camera.position.set(0,pilot ? 6.08 : 9.04,pilot ? 12 : view==='stern' ? -17.78 : 10.1).applyMatrix4(this.board);
      if (view==='stern') target.set(0,1.85,-39);
      else if (pilot) target.set(0,5.04,25);
      else target.set(0,6.4,27);
      target.applyMatrix4(this.board);
    }
    camera.lookAt(target);
  }
}
