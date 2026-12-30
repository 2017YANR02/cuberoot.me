import { Vector3, type PerspectiveCamera } from 'three';
import type { BundWalk } from './space-bund-walk';
import type { SpaceRoom } from './space-room';
import type { ShanghaiScene } from './space-shanghai';
import { bridgeRoamZones } from './space-shanghai-bridge-roam';
import * as post from './space-shanghai-bund-post-bridge-grade';
import * as zhapu from './space-shanghai-bund-zhapu-bridge-grade';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { vesselSpecs, type VesselKind } from './vessels/specs';
import { weatherRoof } from './space-weather';
import { companyRoomAt } from './space-state';
import { distanceAttenuation } from './space-sound-mixer';

type Borders = ReturnType<ShanghaiScene['soundSources']>['banks'];
type Source = { distance: number; pan: number };
export type VesselPose = { kind: VesselKind; x: number; z: number; yaw: number };

function source(eye:Vector3, right:Vector3, x:number, y:number, z:number): Source {
  const dx = x-eye.x, dz = z-eye.z, distance = Math.hypot(dx,y-eye.y,dz);
  if (!Number.isFinite(distance)) return {distance:Infinity, pan:0};
  return { distance, pan: .83 * (dx*right.x + dz*right.z)/Math.max(2,distance) };
}

function bounds(points:ShanghaiPolygon['points']) {
  let left=Infinity, right=-Infinity, near=Infinity, far=-Infinity;
  for (const [x,z] of points) {
    left=Math.min(left,x); right=Math.max(right,x);
    near=Math.min(near,z); far=Math.max(far,z);
  }
  return {left,right,near,far};
}

function nearby(borders: Borders) {
  return borders.map(({kind,points}) => ({kind,points,...bounds(points)}));
}

// Suzhou Creek's two curved spans use the same grades as the cars. Widths
// include the walks. Approximate girder depths follow the authored spans
// and structure, with the same .65 m local-to-world datum as the road.
const [zhapuX,,zhapuZ] = zhapu.world(0,0,zhapu.centre);
const spans = [
  ...bridgeRoamZones.map(b => ({ ...b, soffit: (_z:number) => b.underDeck })),
  { x:zhapuX, z:zhapuZ, angle:zhapu.bearing, length:zhapu.bearingLine(1)-zhapu.bearingLine(-1),
    width:18.1, soffit:(z:number) => zhapu.level(z+zhapu.centre)-.65-.9 },
  { x:post.origin[0], z:post.origin[1], angle:post.bearing, length:2*post.abutment,
    width:18.86, soffit:(z:number) => post.level(z)-.65-.71 },
].map(b => ({ ...b, c:Math.cos(b.angle), s:Math.sin(b.angle) }));

// A deck between source and listener filters the direct sound separately
// from the short reflection heard below it. Keep same-level traffic clear.
function throughDeck(eye:Vector3, x:number, y:number, z:number) {
  for (const b of spans) {
    const u=eye.x-b.x, v=eye.z-b.z, dx=x-b.x, dz=z-b.z;
    const a=u*b.s+v*b.c, end=dx*b.s+dz*b.c, half=b.length/2;
    if (Math.min(a,end)>half || Math.max(a,end)<-half) continue;
    const from=eye.y-b.soffit(Math.max(-half,Math.min(half,a)));
    const to=y-b.soffit(Math.max(-half,Math.min(half,end)));
    if (from*to>=0) continue;
    const t=from/(from-to);
    const across=(u+t*(dx-u))*b.c-(v+t*(dz-v))*b.s;
    if (Math.abs(a+t*(end-a))<=half && Math.abs(across)<=b.width/2) return true;
  }
  return false;
}

// Bridges are tall enough to be useful visual landmarks long before they are
// acoustically close. Keep the reflection cue local to the deck envelope and
// fade it by the listener's clearance under the soffit. This leaves the open
// river sounding open while Waibaidu's low steel span gets a clear, short
// under-bridge colour.
function bridgeAcoustics(eye: Vector3, right: Vector3) {
  let amount = 0, pan = 0, delay = .145, under = false;
  for (const bridge of spans) {
    const dx = eye.x - bridge.x, dz = eye.z - bridge.z;
    const {c,s} = bridge;
    const along = dx * s + dz * c;
    const across = dx * c - dz * s;
    const alongEdge = Math.max(0, Math.abs(along) - bridge.length / 2);
    const acrossEdge = Math.max(0, Math.abs(across) - bridge.width / 2);
    const horizontal = Math.hypot(alongEdge, acrossEdge);
    if (horizontal > 18) continue;
    const station = Math.max(-bridge.length/2, Math.min(bridge.length/2, along));
    const underDeck = bridge.soffit(station);
    if (eye.y >= underDeck) continue;
    if (!horizontal) under = true;
    // Large highway decks are perceptible from below, but their reflection
    // weakens quickly with vertical clearance. The smaller Waibaidu span
    // remains present at promenade height without turning the whole Bund into
    // a tunnel.
    const clearance = underDeck - eye.y;
    const vertical = distanceAttenuation(clearance,bridge.width*.55) ** 2;
    const horizontalWeight = 1 - Math.min(1, horizontal / 18);
    const candidate = vertical * horizontalWeight;
    if (candidate <= amount) continue;
    // A reflection comes from the deck centreline. Adding the transverse
    // offset here would project back to the listener and always centre it.
    const reflection = source(eye,right,bridge.x+station*s,underDeck,bridge.z+station*c);
    amount = candidate;
    pan = reflection.pan;
    delay = Math.max(.025, 2*reflection.distance/343);
  }
  return { amount, pan, delay, under };
}

// The visual scene streams independently. Keep a small index of the map
// footprints, shared by samplers across mute/resume. Only test surfaces on
// the listener's end of a path, never raycast the full city or wake terrain.
const wallCells = new WeakMap<ShanghaiPolygon[], Map<number, ShanghaiPolygon[]>>();
const cell = (n:number) => Math.floor(n/96);
function walls(polygons:ShanghaiPolygon[]) {
  let cells = wallCells.get(polygons);
  if (cells) return cells;
  cells = new Map<number, ShanghaiPolygon[]>();
  for (const p of polygons) {
    if (p.kind !== 'building') continue;
    const {left,right,near,far}=bounds(p.points);
    for (let i=cell(left);i<=cell(right);i++) for (let j=cell(near);j<=cell(far);j++) {
      const key = i*65536+j;
      const list = cells.get(key);
      if (list) list.push(p);
      else cells.set(key,[p]);
    }
  }
  wallCells.set(polygons,cells);
  return cells;
}

function screened(polygons:ShanghaiPolygon[]|undefined, eye:Vector3, x:number, y:number, z:number) {
  if (throughDeck(eye,x,y,z)) return true;
  if (!polygons) return false;
  const dx=x-eye.x, dz=z-eye.z, end=Math.min(1,96/Math.hypot(dx,dz));
  const u=eye.x+dx*end, v=eye.z+dz*end, cells=walls(polygons);
  for (let i=cell(Math.min(eye.x,u));i<=cell(Math.max(eye.x,u));i++) {
    for (let j=cell(Math.min(eye.z,v));j<=cell(Math.max(eye.z,v));j++) {
      const list=cells.get(i*65536+j);
      if (!list) continue;
      for (const p of list) {
        let a=p.points[p.points.length-1];
        for (const b of p.points) {
          const sx=b[0]-a[0], sz=b[1]-a[1], det=dx*sz-dz*sx;
          const ax=a[0]-eye.x, az=a[1]-eye.z;
          a=b;
          if (Math.abs(det)<1e-7) continue;
          const t=(ax*sz-az*sx)/det, f=(ax*dz-az*dx)/det;
          if (t<=0 || t>=end || f<0 || f>1) continue;
          const height=eye.y+t*(y-eye.y)+.65;
          if (height>=(p.minHeight??0) && height<=(p.height??10)) return true;
        }
      }
    }
  }
  return false;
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
  private hull = new Vector3();
  private lastBoat?: { index:number; x:number; z:number; time:number };
  private probe?: Pick<BundWalk, 'acoustics'>;
  private groundEye = new Vector3(Infinity,0,0);
  private ground = { finish:'', covered:false };

  vehicle(camera:PerspectiveCamera, base:Vector3) {
    this.right.set(1,0,0).applyQuaternion(camera.quaternion);
    const {pan,distance}=source(camera.position,this.right,base.x,base.y+.45,base.z);
    return {pan,gain:distanceAttenuation(distance,6)};
  }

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
      return { pan, gain:distanceAttenuation(distance,reach) };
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
    this.bank.set(Infinity,0,0);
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

  sample(camera: PerspectiveCamera, city: ShanghaiScene | null, hotel: Pick<BundWalk, 'acoustics'> | undefined,
    room: SpaceRoom | null, promenade: boolean, time = performance.now()/1000) {
    const eye = camera.position, sources = city?.soundSources(eye);
    this.right.set(1,0,0).applyQuaternion(camera.quaternion);
    const locate = (x: number, y: number, z: number) => source(eye,this.right,x,y,z);
    if (sources?.banks !== this.borders || this.probe !== hotel || this.last.distanceToSquared(eye) > .09) {
      this.survey(sources?.banks,eye);
      this.last.copy(eye);
    }
    // Keep the broad river survey cached. A short step across a doorway can
    // change both the ceiling and floor before the next 30 cm survey.
    if (this.probe !== hotel || (hotel && !this.groundEye.equals(eye))) {
      this.groundEye.copy(eye);
      this.probe = hotel;
      this.ground = hotel?.acoustics(eye) ?? { finish:'', covered:false };
    }
    const {car,boats} = sources ?? {};
    const buildings = city?.terrain?.polygons;
    const passing = car && {
      ...locate(car.position.x,car.position.y+.4,car.position.z),
      speed:car.passingSpeed ?? car.speed, bus:car.kind==='bus',
      screened:screened(buildings,eye,car.position.x,car.position.y+.4,car.position.z),
    };
    const approach = car && passing ? (car.direction.x*(eye.x-car.position.x) +
      car.direction.z*(eye.z-car.position.z))*passing.speed/Math.max(1,passing.distance) : 0;
    let vessel: (Source & { speed:number; screened:boolean }) | undefined;
    if (boats) {
      const m = boats.instanceMatrix.array;
      // Instance zero carries the sightseeing camera. The piloted vessel
      // has a separate hull and its own engine, screw and wake sources.
      const riding = city?.cruising && city.cruiseView!=='air';
      let index = -1, best = 750**2;
      for (let i=riding ? 16 : 0; i<boats.count*16; i+=16) {
        this.hull.fromArray(m,i+12).applyMatrix4(boats.matrixWorld);
        const d=this.hull.distanceToSquared(eye);
        if (d<best) { best=d; index=i; }
      }
      if (index>=0) {
        const {x,y,z}=this.hull.fromArray(m,index+12).applyMatrix4(boats.matrixWorld);
        const prev=this.lastBoat, dt=prev ? time-prev.time : 0;
        const speed=prev && prev.index===index && dt>0 && dt<.5 ? Math.hypot(x-prev.x,z-prev.z)/dt : 0;
        // Ignore a loop back to the route origin or an avoidance teleport.
        vessel={...locate(x,y,z),speed:speed<35 ? speed : 0,screened:screened(buildings,eye,x,y,z)};
        this.lastBoat={index,x,z,time};
      }
    }
    if (!vessel) this.lastBoat=undefined;
    const island = room?.environment === 'island';
    const home = room && !hotel && !promenade && Math.abs(eye.x)<55 && Math.abs(eye.z)<55;
    const bridge = city ? bridgeAcoustics(eye, this.right) : { amount:0, pan:0, delay:.145, under:false };
    // The walk probe also sees the underside of a low bridge as a ceiling.
    const indoor = (this.ground.covered && !bridge.under) || !!(home && eye.y <= weatherRoof(eye.x,eye.z,room.style,
      room.root.userData.spaceArchitecture === 'rubik-atrium'));
    const floor = home && room.style === 'company' ? companyRoomAt(eye.x, eye.z)?.finish : undefined;
    const finish = this.ground.finish || floor || (promenade && eye.y > 4.5 ? 'deck' : home ? room.style : '');
    const water = locate(this.bank.x,0,this.bank.z), plants = locate(this.park.x,0,this.park.z);
    return { indoor, finish, vessel, approach, passing, traffic:car?.visibility ?? 0,
      shore:island ? .72 : distanceAttenuation(water.distance,32) ** 2, waterPan:island ? 0 : water.pan,
      trees:city ? distanceAttenuation(plants.distance,35) ** 2 : .64, treesPan:city ? plants.pan : -.32,
      bridge: bridge.amount, bridgePan: bridge.pan, bridgeDelay:bridge.delay };
  }
}
