import { Vector3, type PerspectiveCamera } from 'three';
import type { BundWalk } from './space-bund-walk';
import type { SpaceRoom } from './space-room';
import type { ShanghaiScene } from './space-shanghai';
import { SHANGHAI_BRIDGES } from './space-shanghai-bridges';
import { vesselSpecs, type VesselKind } from './vessels/specs';
import { weatherRoof } from './space-weather';
import { companyRoomAt } from './space-state';
import { distanceAttenuation } from './space-sound-mixer';

type Borders = ReturnType<ShanghaiScene['soundSources']>['banks'];
type Source = { distance: number; pan: number };
type BridgeAcoustics = { amount: number; pan: number };
export type VesselPose = { kind: VesselKind; x: number; z: number; yaw: number };

function source(eye:Vector3, right:Vector3, x:number, y:number, z:number): Source {
  const dx = x-eye.x, dz = z-eye.z, distance = Math.hypot(dx,y-eye.y,dz);
  return { distance, pan: .83 * (dx*right.x + dz*right.z)/Math.max(2,distance) };
}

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

// Bridges are tall enough to be useful visual landmarks long before they are
// acoustically close. Keep the reflection cue local to the deck envelope and
// fade it by the listener's clearance under the soffit. This leaves the open
// river sounding open while Waibaidu's low steel span gets a clear, short
// under-bridge colour.
function bridgeAcoustics(eye: Vector3, right: Vector3): BridgeAcoustics {
  let amount = 0, pan = 0;
  for (const bridge of Object.values(SHANGHAI_BRIDGES)) {
    const dx = eye.x - bridge.x, dz = eye.z - bridge.z;
    const c = Math.cos(bridge.angle), s = Math.sin(bridge.angle);
    const along = dx * s + dz * c;
    const across = dx * c - dz * s;
    const alongEdge = Math.max(0, Math.abs(along) - bridge.length / 2);
    const acrossEdge = Math.max(0, Math.abs(across) - bridge.width / 2);
    const horizontal = Math.hypot(alongEdge, acrossEdge);
    if (horizontal > 18 || eye.y > bridge.deck + .2) continue;
    // Large highway decks are perceptible from below, but their reflection
    // weakens quickly with vertical clearance. The smaller Waibaidu span
    // remains present at promenade height without turning the whole Bund into
    // a tunnel.
    const clearance = Math.max(0, bridge.deck - eye.y);
    const vertical = Math.exp(-clearance / (bridge.name === 'Waibaidu Bridge' ? 8 : 15));
    const horizontalWeight = 1 - Math.min(1, horizontal / 18);
    const candidate = vertical * horizontalWeight;
    if (candidate <= amount) continue;
    const centreX = bridge.x + along * s + across * c;
    const centreZ = bridge.z + along * c - across * s;
    const distance = Math.max(2, Math.hypot(centreX - eye.x, centreZ - eye.z));
    amount = candidate;
    pan = .78 * ((centreX - eye.x) * right.x + (centreZ - eye.z) * right.z) / distance;
  }
  return { amount, pan };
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

  // In the vessel frame +X is starboard and +Z is aft. Machinery centres
  // follow vessels/diesel and vessels/propulsion. Water runs along both
  // sides, so use the closest point on each side to the current listener.
  ship(camera:PerspectiveCamera, {kind,x,z,yaw}:VesselPose) {
    const {length,beam,draft} = vesselSpecs[kind], bulk = kind === 'antonis';
    const eye = camera.position, c = Math.cos(yaw), s = Math.sin(yaw);
    this.right.set(1,0,0).applyQuaternion(camera.quaternion);
    const side = Math.max(-length*.35,Math.min(length*.35,(eye.x-x)*s+(eye.z-z)*c));
    const at = (across:number, aft:number, height:number, reach:number) => {
      const {distance,pan} = source(eye,this.right,x+across*c+aft*s,height,z-across*s+aft*c);
      return { pan, gain:1/Math.hypot(1,distance/reach) };
    };
    return {
      engine:at(0,bulk ? 81.63 : 13.97,-draft*.4,length*.83),
      screw:at(0,bulk ? 102.8 : 20.65,-draft*.55,length*.67),
      horn:at(0,bulk ? 79 : -13,bulk ? 34 : 11,length*1.5),
      port:at(-beam/2,side,0,beam*1.6), starboard:at(beam/2,side,0,beam*1.6),
    };
  }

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
    const locate = (x: number, y: number, z: number) => source(eye,this.right,x,y,z);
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
        // Keep a nearby passing vessel audible. The player's own vessel uses
        // ship() below, so this only selects ambient traffic in the city scene.
        if (boat.distance > 8 && boat.distance < (vessel?.distance ?? 750)) vessel = boat;
      }
    }
    const island = room?.environment === 'island';
    const home = room && !hotel && !promenade && Math.abs(eye.x)<55 && Math.abs(eye.z)<55;
    const indoor = this.ground.covered || !!(home && eye.y <= weatherRoof(eye.x,eye.z,room.style,
      room.root.userData.spaceArchitecture === 'rubik-atrium'));
    const floor = home && room.style === 'company' ? companyRoomAt(eye.x, eye.z)?.finish : undefined;
    const finish = this.ground.finish || floor || (promenade && eye.y > 4.5 ? 'deck' : home ? room.style : '');
    const water = locate(this.bank.x,0,this.bank.z), plants = locate(this.park.x,0,this.park.z);
    const bridge = city ? bridgeAcoustics(eye, this.right) : { amount: 0, pan: 0 };
    return { indoor, finish, vessel, approach, passing, traffic:car?.visibility ?? 0,
      shore:island ? .72 : distanceAttenuation(water.distance,32) ** 2, waterPan:island ? 0 : water.pan,
      trees:city ? distanceAttenuation(plants.distance,35) ** 2 : .64, treesPan:city ? plants.pan : -.32,
      bridge: bridge.amount, bridgePan: bridge.pan };
  }
}
