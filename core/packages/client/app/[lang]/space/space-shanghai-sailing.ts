import * as THREE from 'three';
import type { ShanghaiData } from './space-shanghai';

export type CruiseView = 'air' | 'deck' | 'helm' | 'stern';
type Path = THREE.CurvePath<THREE.Vector3>;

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

  update(route: Path, boats: THREE.InstancedMesh, parts: THREE.InstancedMesh[], elapsed: number,
    camera: THREE.PerspectiveCamera, target: THREE.Vector3, distance: number, view?: CruiseView) {
    const length = route.getLength();
    const t = THREE.MathUtils.clamp(distance / length,0,1);
    const riding = !!view && view!=='air';
    // Keep a paused viewpoint on board until the observer leaves the vessel.
    if (riding) this.aboard=true;
    else if (this.aboard && (view || camera.position.distanceToSquared(this.centre)>60**2)) this.aboard=false;
    if (this.aboard) this.phase=t;
    else if (Number.isFinite(this.previousClock)) this.phase=(this.phase + (elapsed-this.previousClock)*.0006)%1;
    else this.phase=(elapsed*.0006)%1;

    if (elapsed!==this.previousClock || this.phase!==this.previousPhase) {
      const { hull, centre, direction }=this;
      const span=62/length;
      for (let i=boats.count-1;i>=0;--i) {
        const returning=i%2===1;
        const offset=i/boats.count+(returning ? -elapsed*.0005 : this.phase);
        const station=i===0 && this.aboard ? t : offset-Math.floor(offset);
        this.station(route,station,span);
        const lane=returning ? 65 : -65;
        const scale=i===0 ? 1 : .65+i%3*.17;
        hull.position.set(centre.x+direction.z*lane,-.5+.95*scale,centre.z-direction.x*lane);
        hull.rotation.y=Math.atan2(direction.x,direction.z)+(returning ? Math.PI : 0);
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

    if (!view) return;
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
