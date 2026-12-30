import { Vector3 } from 'three';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Integral of the first-order velocity response over dt. The total distance
// of a short tap (including deceleration) is independent of render rate.
export class TravelMotion {
  readonly velocity=new Vector3();
  get moving() { return this.velocity.lengthSq()>1e-5; }

  stop() { this.velocity.setScalar(0); }

  // The last push against the ground should not depend on whether a frame
  // of walking happened between pressing forward and pressing jump.
  takeoff(desired:Vector3) {
    const launch=this.velocity.clone().setY(0);
    const speed=Math.hypot(desired.x,desired.z);
    if (!speed || !Number.isFinite(speed)) return launch;
    const heading=new Vector3(desired.x/speed,0,desired.z/speed);
    const along=launch.dot(heading);
    // A planted foot can supply normal walking speed, not an instant sprint.
    // Preserve sideways momentum and never reverse a moving body in one step.
    const limit=Math.min(speed,4.4);
    if (along < -1e-9 || launch.lengthSq()>=limit*limit) return launch;
    const lateralSq=Math.max(0,launch.lengthSq()-along*along);
    return launch.addScaledVector(heading,Math.sqrt(limit*limit-lateralSq)-along);
  }

  advance(desired:Vector3,seconds:number,flight:boolean) {
    const dt=Math.min(.05,Math.max(0,seconds));
    const tau=flight?.095:.054;
    const response=-Math.expm1(-dt/tau);
    const movement=this.velocity.clone().sub(desired).multiplyScalar(tau*response).addScaledVector(desired,dt);
    this.velocity.lerp(desired,response);
    if (!this.moving) this.stop();
    return movement;
  }

  // When flying obliquely into a building, keep the vertical or tangential
  // component if clear. Test every residual from the last accepted position.
  fly(eye:Vector3,delta:Vector3,terrain:ShanghaiTerrain|undefined,min:number,max:number) {
    const end=eye.clone().add(delta);
    end.y=Math.max(min,Math.min(max,end.y));
    if (!terrain) return end;
    const amount=terrain.droneFraction(eye,end);
    if (amount===1) return end;
    const p=eye.clone().lerp(end,amount);
    for (const axis of ['y','x','z'] as const) {
      if (Math.abs(end[axis]-p[axis])<1e-6) continue;
      const candidate=p.clone();
      candidate[axis]=end[axis];
      const ratio=terrain.droneFraction(p,candidate);
      if (ratio<1) this.velocity[axis]=0;
      p.lerp(candidate,ratio);
    }
    return p;
  }
}
