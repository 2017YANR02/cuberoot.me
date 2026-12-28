import { Vector3, type PerspectiveCamera } from 'three';
import type { BundWalk } from './space-bund-walk';
import type { SpaceRoom } from './space-room';
import type { ShanghaiScene } from './space-shanghai';
import { weatherRoof } from './space-weather';

type Borders = ReturnType<ShanghaiScene['soundSources']>['banks'];
type Source = { distance: number; pan: number };

function nearby(borders: Borders) {
  return borders.map(({kind,points}) => {
    let left = Infinity, right = -Infinity, near = Infinity, far = -Infinity;
    for (const [x,z] of points) {
      left = Math.min(left,x); right = Math.max(right,x);
      near = Math.min(near,z); far = Math.max(far,z);
    }
    return {kind,points,left,right,near,far};
  });
}

// Keep the actual closest point, not just a distance. Turning towards a quay
// should move the water from one ear to the centre even when standing still.
export class TravelAcoustics {
  private borders?: Borders;
  private areas: ReturnType<typeof nearby> = [];
  private last = new Vector3(Infinity,0,0);
  private right = new Vector3();
  private bank = new Vector3();
  private park = new Vector3();
  private probe?: BundWalk;
  private ground = { finish:'', covered:false };

  private survey(borders: Borders | undefined, eye: Vector3) {
    if (this.borders !== borders) {
      this.borders = borders;
      this.areas = borders ? nearby(borders) : [];
    }
    this.bank.set(eye.x+500,0,eye.z);
    this.park.copy(this.bank);
    for (const {left,right,near,far,points,kind} of this.areas) {
      if (eye.x < left-120 || eye.x > right+120 || eye.z < near-120 || eye.z > far+120) continue;
      const nearest = kind === 'water' ? this.bank : this.park;
      let distance = nearest.distanceToSquared(eye);
      for (let i=0, j=points.length-1; i<points.length; j=i++) {
        const [x,z] = points[j], dx = points[i][0]-x, dz = points[i][1]-z;
        const t = Math.min(1,Math.max(0,((eye.x-x)*dx + (eye.z-z)*dz)/(dx*dx+dz*dz || 1)));
        const d = (x+dx*t-eye.x)**2 + (z+dz*t-eye.z)**2 + eye.y**2;
        if (d < distance) { distance = d; nearest.set(x+dx*t,0,z+dz*t); }
      }
    }
  }

  sample(camera: PerspectiveCamera, city: ShanghaiScene | null, hotel: BundWalk | undefined,
    room: SpaceRoom | null, promenade: boolean) {
    const eye = camera.position, sources = city?.soundSources(eye);
    this.right.set(1,0,0).applyQuaternion(camera.quaternion);
    const locate = (x: number, y: number, z: number): Source => {
      const dx = x-eye.x, dz = z-eye.z, distance = Math.hypot(dx,y-eye.y,dz);
      return { distance, pan: .83 * (dx*this.right.x + dz*this.right.z)/Math.max(2,distance) };
    };
    if (sources?.banks !== this.borders || this.probe !== hotel || this.last.distanceToSquared(eye) > .09) {
      this.survey(sources?.banks,eye);
      this.last.copy(eye);
      this.probe = hotel;
      this.ground = hotel?.acoustics(eye) ?? { finish:'', covered:false };
    }
    const {car,boats} = sources ?? {};
    const passing = car && locate(car.position.x,car.position.y,car.position.z);
    const approach = car && passing ? (car.direction.x*(eye.x-car.position.x) +
      car.direction.z*(eye.z-car.position.z))*car.speed/Math.max(1,passing.distance) : 0;
    let vessel: Source | undefined;
    if (boats) {
      const m = boats.instanceMatrix.array;
      for (let i=0; i<boats.count*16; i+=16) {
        const boat = locate(m[i+12],m[i+13],m[i+14]);
        if (boat.distance > 32 && boat.distance < (vessel?.distance ?? 750)) vessel = boat;
      }
    }
    const island = room?.environment === 'island';
    const home = room && !hotel && !promenade && Math.abs(eye.x)<55 && Math.abs(eye.z)<55;
    const indoor = this.ground.covered || !!(home && eye.y <= weatherRoof(eye.x,eye.z,room.style,
      room.root.userData.spaceArchitecture === 'rubik-atrium'));
    const finish = this.ground.finish || (promenade && eye.y > 4.5 ? 'deck' : home ? room.style : '');
    const water = locate(this.bank.x,0,this.bank.z), plants = locate(this.park.x,0,this.park.z);
    return { indoor, finish, vessel, approach, passing, traffic:car?.visibility ?? 0,
      shore:island ? .72 : 1/(1+(water.distance/32)**2), waterPan:island ? 0 : water.pan,
      trees:city ? 1/(1+(plants.distance/35)**2) : .64, treesPan:city ? plants.pan : -.32 };
  }
}
