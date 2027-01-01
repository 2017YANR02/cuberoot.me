import { ShanghaiSightlines, contains, inside } from './space-shanghai-sightlines';
import { droneRadius, type ShanghaiFlightMeshes } from './space-shanghai-flight-meshes';
import { MathUtils, Vector3 } from 'three';
import { axles as cabAxles } from './cybercab/kit';
import type { FleetFootprint } from './road-fleet/footprint';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { bridgeAccessBlocked, bridgeCameraFraction, bridgeLip, bridgeOverheadBlocked, bridgeRoadSegments, bridgeSurfaceAt, pedestrianWidth, type BridgeRoadSegment, type LowRail } from './space-shanghai-bridge-roam';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { isShanghaiWalkway, shanghaiRoadWidth } from './space-shanghai-streets';
import { jinganBuildings, jinganGround, jinganRoads } from './space-shanghai-jingan-ground';
import { paveXuhuiShore, xuhuiSwimClear, xuhuiVehicleBlocked } from './space-xuhui-shore-ground';
import { longteng, streetRise } from './space-xuhui-avenue';
import { local } from './space-xuhui-survey';
import { bridgePath } from './space-shanghai-media-port-plan';
import { cinemaGround, mediaCinemaLot, MediaPortGround, nearMediaPort } from './space-shanghai-media-port-ground';
import { factoryFloor, factoryWay, hotelWay } from './space-shanghai-gate-m-plan';
import { hotelFloor } from './space-shanghai-gate-m-porch-plan';
import { bankLots, bankStrips } from './space-shanghai-east-bank-ground';
import { xuhui26Ground } from './space-shanghai-xuhui26-ground';
import { paveXuhui26 } from './space-shanghai-xuhui26-grade';
import { paveCrystalForecourt } from './space-shanghai-crystal-ground';
import { inRegentBarrier } from './space-bund-regent-ground';
import { stationEquipment } from './space-shanghai-hongkou-edge-pumps';
import { stationId } from './space-shanghai-hongkou-station-base';
import { huangpuGroundPatches } from './space-bund-huangpu-road';
import publicGround from './space-shanghai-public-ground.json';
import taipingLayout from './space-shanghai-taiping.json';
import { northRail, railRoom, railStand } from './space-swim-quay';
import type { StepOff, Vec3 } from './space-state';

type Point = [number,number];
// The mean surface of the mapped river and park lakes, in world metres.
export const WATER_LEVEL = -.5;
// The Waibaidu sidewalk is 323 mm above its carriageway. Include the
// surveyed kerb with a small allowance for interpolated approach heights.
export const STREET_STEP = .325;
export type FootColumn = {floor:number;safe:boolean;water?:boolean};
type Footprint = {width:number;length:number;height?:number;wheelbase?:number;axles?:never} | FleetFootprint;
const pedestrian={width:pedestrianWidth,length:pedestrianWidth};
const sameGrade=(y:number,a:number|null,b:number|null)=>
  a!==null && b!==null && Math.max(y,a,b)-Math.min(y,a,b)<=1.05;
type Landing = {position:Vector3;yaw:number};
type Occupied = (center:Vector3,yaw:number)=>boolean;
type Passage = (x:number,z:number)=>boolean;
type Wall = {a:Point;b:Point; owner: ShanghaiPolygon};

// Match the outer granite kerb of taipingEntranceStone in the east lobby's
// frame. The 320 mm corner cuts keep both turns of service way 964446745 open.
function taipingIsland():ShanghaiPolygon {
  const [a,b]=taipingLayout.plates[0].xz;
  const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
  const dx=(a[0]-b[0])/length, dz=(a[1]-b[1])/length;
  const x=-17.25+(a[0]+b[0])/2-11.5*dz, z=1926.05+(a[1]+b[1])/2+11.5*dx;
  const w=9.42/2, d=2.24/2, c=.32;
  const rim=[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
  return {id:'taipingEntranceStone',kind:'building',
    points:rim.map(([u,v])=>[x+u*dx-v*dz,z+u*dz+v*dx])};
}

// Front axle, side and back of the vehicle must all stay clear. Separating
// axes for a segment and an oriented rectangle, including very short walls.
function touchesWall({a,b}:Pick<Wall,'a'|'b'>,x:number,z:number,c:number,s:number,w:number,h:number) {
  const ax=a[0]-x,az=a[1]-z,bx=b[0]-x,bz=b[1]-z;
  const u=ax*c-az*s, v=ax*s+az*c, p=bx*c-bz*s, q=bx*s+bz*c;
  if (Math.min(u,p)>w || Math.max(u,p)<-w || Math.min(v,q)>h || Math.max(v,q)<-h) return false;
  return Math.abs(u*q-v*p)<=w*Math.abs(v-q)+h*Math.abs(u-p);
}
type Segment = { a: Point; b: Point; from: number; to: number; half: number; avenue: number; road: ShanghaiRoad; paved: boolean };
// An elevated path can decline a surface below its deck so swimmers stay in the water.
type Surface = (x:number,z:number,previous?:number) => number;
type Lip = { a:Point; b:Point; from:number; to:number };
type Tile = { forecourt?:Point[]; land: ShanghaiPolygon[]; streets: Segment[]; steps?: Segment[]; bridges?: BridgeRoadSegment[]; paving?: Surface[]; edges?: Lip[]; walls?: Wall[]; rails?: LowRail[] };
const cellSize = 96;
const cell = (n: number) => Math.floor(n/cellSize);
const key = (x: number,z: number) => x*65536+z;
const project = (x:number,z:number,a:Point,dx:number,dz:number) =>
  MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1),0,1);
// Stair flights also occur outside the bridge network. Their adjacent
// pavement and any crossing road at a different height stay accessible.
function onSteps(steps:Segment[],x:number,z:number,y:number|undefined,width:number) {
  for (const {a,b,from,to,half} of steps) {
    const dx=b[0]-a[0],dz=b[1]-a[1];
    const t=project(x,z,a,dx,dz);
    if (y!==undefined && Math.abs(y-MathUtils.lerp(from,to,t))>1.05) continue;
    if (Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<half+width/2) return true;
  }
  return false;
}
function paved(tile:Tile|undefined,x:number,z:number,previous?:number) {
  let top=-Infinity;
  if (tile?.paving) for (const surface of tile.paving) top=Math.max(top,surface(x,z,previous));
  return top;
}

// Streets supply elevation, never a constraint on heading or a destination.
// Both the base survey and later verified street details feed the same grid.
export type PavedRoad = {road:ShanghaiRoad; heights:number[]};

export class ShanghaiTerrain {
  private tiles = new Map<number,Tile>();
  private wide: Tile = {land:[],streets:[]};
  private ready = false;
  private vision?:ShanghaiSightlines;
  readonly additionalBuildings: readonly ShanghaiPolygon[] = jinganBuildings;
  get sightlines() {
    return this.vision??=new ShanghaiSightlines([...this.polygons,...this.additionalBuildings,...this.arcadeObstacles],p=>this.passages.has(p));
  }
  private readonly passages = new Map<ShanghaiPolygon, Passage>();
  private readonly arcadeObstacles: ShanghaiPolygon[] = [];
  private readonly railSegments: LowRail[] = [];
  private readonly bridgeSegments: ReturnType<typeof bridgeRoadSegments>;
  private readonly mediaPort?:MediaPortGround;
  private lastGround?:Vec3;
  passThrough = false;
  parked?:{center:Vector3;yaw:number;size:Footprint};
  /** Whether the most recent land() result was backed by an indexed surface. */
  lastLandingSafe = true;
  /** True when land() had to leave the requested point or preserve its launch plane. */
  lastLandingFallback = false;

  constructor(readonly roads: ShanghaiRoad[], private heights: number[][], readonly polygons: ShanghaiPolygon[],
    pedestrianSpans: readonly BridgeRoadSegment[] = [], private readonly pavedRoads: readonly PavedRoad[] = []) {
    if (roads.some(r=>r.id===bridgePath)&&polygons.some(p=>p.id===mediaCinemaLot)) {
      this.mediaPort=new MediaPortGround(polygons,contains);
    }
    const segments=bridgeRoadSegments(roads, heights);
    // Author-only spans share the deck and clearance solver but never
    // enter the OSM road network used for routing or road rendering.
    segments.push(...pedestrianSpans);
    this.bridgeSegments = this.mediaPort ? segments.filter(s=>!s.id.startsWith(bridgePath+'-')) : segments;
  }

  // Only a verified replacement of the original solid can open its walls.
  // Keep the original perimeter for vehicles and for other scene instances.
  openArcade(host: ShanghaiPolygon, passage: Passage, surrounds: ShanghaiPolygon[] = [],
    overhead: ShanghaiPolygon[] = [{ ...host, minHeight: 3 }]) {
    if (this.passages.has(host) || !this.polygons.includes(host)) return false;
    this.passages.set(host, passage);
    // Camera volumes replace the solid at every height. Ground travel only
    // gets the extra supports, and the road-vehicle perimeter stays closed.
    const camera = [...surrounds, ...overhead];
    if (this.vision) this.vision.addBuildings(camera);
    else this.arcadeObstacles.push(...camera);
    surrounds.forEach(this.indexLand);
    return true;
  }

  addPaving(points: Point[], elevation: Surface) {
    this.pave(points, (x,z,previous) => contains(points,x,z) ? elevation(x,z,previous) : -Infinity);
    return true;
  }

  // Surveyed rail axes use the same XZ metres and absolute cap height
  // as the renderer. Do not infer a vaultable edge from a building wall.
  addLowRails(rails:ReadonlyArray<{path:readonly Point[];top:number;bottom:number;width:number}>) {
    for (const {path,top,bottom,width} of rails) {
      if (!Number.isFinite(top) || !Number.isFinite(bottom) || bottom>=top || !(width>0 && width<=.5)) throw Error('Invalid rail profile');
      for (let i=1;i<path.length;i++) {
        const a=path[i-1],b=path[i];
        if (![...a,...b].every(Number.isFinite)) throw Error('Invalid rail axis');
        if (a[0]===b[0] && a[1]===b[1]) continue;
        const rail={a,b,top,bottom,half:width/2};
        this.railSegments.push(rail);
        this.add([a,b],7,tile=>(tile.rails ??= []).push(rail));
      }
    }
  }

  // A person's collision disk starts behind the toe. Airborne shoes can
  // pass over a cap, but the rail must never become ground for a save.
  private railTop(x:number,z:number,y:number) {
    const rails=this.tiles.get(key(cell(x),cell(z)))?.rails;
    let high=-Infinity;
    if (rails) for (const {a,b,top,half} of rails) {
      if (top<=y || top-y>2.7) continue;
      const dx=b[0]-a[0],dz=b[1]-a[1],t=project(x,z,a,dx,dz);
      const u=x-a[0]-t*dx,v=z-a[1]-t*dz,r=half+pedestrianWidth*.5;
      if (u*u+v*v<=r*r) high=Math.max(high,top);
    }
    return high;
  }

  // Prebuild the map once. A first camera/landing query may do this too.
  // Opening an arcade or adding paving updates only affected cells either way.
  prepareCollisionIndex() {
    if (!this.ready) this.index();
  }

  // The two maps and the movement grid share the same streets. Keep the
  // original indices for elevations and prefer surveyed ways on overlap.
  forEachRoad(visit: (road: ShanghaiRoad, heights?: number[]) => void) {
    const extra = new Map(jinganRoads.map(road => [road.id, road]));
    this.roads.forEach((road,i) => {
      extra.delete(road.id);
      visit(road,this.heights[i]);
    });
    // Authored streets already have their own mesh, grade and underside.
    // Share their alignments with the local map and vehicle recovery without
    // generating a second slab or feeding an extra bridge to the roof solver.
    for (const {road,heights} of this.pavedRoads) visit(road,heights);
    for (const road of extra.values()) visit(road);
  }

  private readonly add = (points: Point[], pad: number, insert: (tile:Tile)=>void) => {
    let left = Infinity, right = -Infinity, near = Infinity, far = -Infinity;
    for (const [x,z] of points) {
      left = Math.min(left,x); right = Math.max(right,x);
      near = Math.min(near,z); far = Math.max(far,z);
    }
    const x1=cell(left-pad), x2=cell(right+pad), z1=cell(near-pad), z2=cell(far+pad);
    if ((x2-x1+1)*(z2-z1+1)>360) { insert(this.wide); return; }
    for (let u=x1;u<=x2;u++) for (let v=z1;v<=z2;v++) {
      const id=key(u,v);
      let tile=this.tiles.get(id);
      if (!tile) { tile={land:[],streets:[]}; this.tiles.set(id,tile); }
      insert(tile);
    }
  };

  private readonly pave = (points:Point[], surface:Surface) =>
    this.add(points,.001,tile=>(tile.paving ??= []).push(surface));

  private readonly indexLand=(p:ShanghaiPolygon)=>{
    if (p.kind==='green' || (p.minHeight ?? 0)>2.1 || (p.height ?? 10)<.4) return;
    this.add(p.points,0,tile=>tile.land.push(p));
    if (p.kind==='building') {
      for (const ring of [p.points,...p.holes??[]]) {
        let a=ring[ring.length-1];
        for (const b of ring) {
          if (a[0]!==b[0] || a[1]!==b[1]) {
            // Look up permission on contact. The wall may predate its arcade.
            const wall={a,b,owner:p};
            this.add([a,b],3,tile=>(tile.walls??=[]).push(wall));
          }
          a=b;
        }
      }
    }
  };

  private index() {
    this.ready = true;
    const { add, indexLand, pave } = this;
    const replacedGate = this.mediaPort?.indexGate(indexLand);
    let hospital=false;
    for (const p of this.polygons) {
      if(replacedGate?.has(p.id))continue;
      // T5 north shops extend beyond the office lot. These are the six
      // street-level edges of bankE10 Retail bays in the source GLB.
      // Close inside the tower so the forecourt and service lane stay open.
      if (p.id==='way/862246973' && p.kind==='building' && inside(p,-2427,11027)) {
        indexLand({ ...p, points: [
          [-2439.157,11005.656],[-2448,10997.5],[-2455,10976],[-2446.6,10961.3],
          [-2391.2,10978.5],[-2398.3,11002],[-2403.15,11007.141],
        ] });
      }
      if (this.mediaPort && p.id===mediaCinemaLot) {
        indexLand({...p,points:cinemaGround});
        continue;
      }
      if (this.mediaPort && p.id==='way/'+factoryWay && p.points.length>=4) {
        for(const points of factoryFloor(p.points)) indexLand({...p,points});
        continue;
      }
      if (this.mediaPort && p.id==='way/'+hotelWay) {
        for(const points of hotelFloor(p.points)) indexLand({...p,points});
        continue;
      }
      // Times Plaza south annex. Keep the north drop-off and side paths open.
      if (p.id==='way/862246962' && p.kind==='building' && inside(p,-2277,11171)) {
        indexLand({ ...p, points: [
          [-2286.558,11195.001],[-2261.568,11190.454],[-2258.848,11205.409],[-2283.837,11209.955],
        ] });
      }
      // CWI east link at street level only. Exclude the courtyard and gate.
      if (p.id==='way/1332566578' && p.kind==='building' && inside(p,-2440,11494)) {
        indexLand({ ...p, points: [
          [-2434.496,11502.626],[-2424.305,11500.763],[-2418.909,11530.274],[-2429.1,11532.137],
        ] });
      }
      // The upper floors bridge the emergency court and a public arcade.
      // Index the clinic, school and columns at pedestrian height only.
      if (publicGround.replace.includes(p.id)) {
        if (!hospital) {
          for (const part of publicGround.polygons) indexLand({id:part.id,kind:'building',points:part.points as Point[]});
          hospital=true;
        }
        continue;
      }
      // Use ground floors for the classrooms, playing field fences and
      // River View Station 15. Its roof spans an open public passage.
      if (p.id==='way/496407716'||p.id==='way/496407712'||p.id==='way/865188860') {
        publicGround.groundLevel[p.id].forEach((points,i)=>indexLand({id:p.id+'/'+i,kind:'building',points:points as Point[]}));
        continue;
      }
      // This footprint is the underground interchange at Expo Avenue,
      // not a wall across the public square at street level.
      if (p.id==='way/1359776168') continue;
      // At Yangshupu Road this footprint describes the canopy at 5.45 m.
      // Keep the forecourt open and collide with the same pump islands as the mesh.
      if (p.id === stationId && p.kind === 'building') {
        add(p.points,0,tile=>{ tile.forecourt=p.points; });
        stationEquipment.forEach((points, i) => indexLand({id: stationId + '/island/' + i, kind: 'building', points}));
      } else indexLand(p);
    }
    // The folded entrances extend beyond the original survey rectangles.
    // Keep their solid faces in the terrain even as facade LODs are swapped.
    xuhui26Ground(this.polygons).forEach(indexLand);
    this.additionalBuildings.forEach(indexLand);
    // The authored island requires the Taiping lot. Index it once with the
    // ordinary ground walls, independent of how often the visible mesh loads.
    if (this.polygons.some(p=>p.id==='way/135635393') && !this.polygons.some(p=>p.id==='taipingEntranceStone')) {
      indexLand(taipingIsland());
    }
    // These decks replace OSM ground, including where the pontoon and
    // its two gangways cross the water polygon. Do not depend on the
    // visible mesh or its current LOD when switching travel modes.
    const edge = (a:Point,b:Point,from:number,to:number) => {
      const lip={a,b,from,to};
      add([a,b],6,tile=>(tile.edges ??= []).push(lip));
    };
    paveXuhui26(this.polygons, pave, inside, edge);
    paveCrystalForecourt(this.polygons, pave, indexLand);
    paveXuhuiShore(pave, edge, contains);
    for (const [y,outline] of bankLots) {
      const points:Point[] = [];
      for (let i=0;i<outline.length;i+=2) points.push([outline[i],outline[i+1]]);
      pave(points,(x,z)=>contains(points,x,z) ? y : -Infinity);
      for (let i=0;i<points.length;i++) edge(points[i],points[(i+1)%points.length],y,y);
    }
    // Same triangle strip and diagonal as spanDeck / ribbon. Interpolate
    // in the XZ plane so sloping and skewed ends meet their landings.
    for (const row of bankStrips) for (let i=0;i+8<row.length;i+=3) {
      const ax=row[i], ay=row[i+1], az=row[i+2];
      const bx=row[i+3], by=row[i+4], bz=row[i+5];
      const cx=row[i+6], cy=row[i+7], cz=row[i+8];
      const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
      if (Math.abs(det)<1e-8) continue;
      edge([ax,az],[cx,cz],ay,cy);
      if (!i) edge([ax,az],[bx,bz],ay,by);
      if (i+9===row.length) edge([bx,bz],[cx,cz],by,cy);
      pave([[ax,az],[bx,bz],[cx,cz]],(x,z)=>{
        const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det;
        const v=((z-az)*(bx-ax)-(x-ax)*(bz-az))/det;
        if (u < -1e-6 || v < -1e-6 || u+v > 1.000001) return -Infinity;
        return ay+u*(by-ay)+v*(cy-ay);
      });
    }
    // The west-bank Huangpu Road module owns these small forecourt and
    // planting slabs. Register their exact grade here so the movement index
    // cannot leave a gap or sink through the visible authored paving while a
    // streamed district is changing.
    for (const {points,surface} of huangpuGroundPatches) pave(points,surface);
    const raisedStairs = new Set<number>();
    for (const segment of this.bridgeSegments) {
      // The deck solver already respects the underside of each flight.
      // Re-indexing the original steps at ground level blocks paths beneath.
      if (segment.access === 'steps' && segment.stairWay != null) raisedStairs.add(segment.stairWay);
      // A vehicle's outside wheel can touch a walking strip in the next
      // grid cell. Use the same body margin as the street and wall index.
      const margin=segment.access ? 3 : bridgeLip;
      add([segment.a,segment.b],segment.width/2+margin,tile=>(tile.bridges??=[]).push(segment));
    }
    const addRoad = (road: ShanghaiRoad, heights?: number[]) => {
      const half=shanghaiRoadWidth(road)/2;
      const paved=this.pavedRoads.some(r=>r.road===road);
      const groundSteps = !road.bridge && road.kind === 'steps' && (road.id == null || !raisedStairs.has(road.id));
      const avenue=longteng.findIndex(ids=>(ids as readonly number[]).includes(road.id ?? -1));
      for (let i=1;i<road.points.length;i++) {
        const segment={a:road.points[i-1],b:road.points[i],half,avenue,road,paved,from:heights?.[i-1] ?? -.64,to:heights?.[i] ?? -.64};
        add([segment.a,segment.b],half+3,tile=>{
          tile.streets.push(segment);
          if (groundSteps) (tile.steps??=[]).push(segment);
        });
      }
    };
    this.forEachRoad(addRoad);
  }

  private bridgeSurface(x:number,z:number,previous:number|undefined,width:number) {
    const tile=this.tiles.get(key(cell(x),cell(z)));
    const segments=this.wide.bridges ? this.bridgeSegments : tile?.bridges;
    const deck=bridgeSurfaceAt(x,z,previous,width,segments);
    if (deck===undefined && width>pedestrian.width && tile?.steps && onSteps(tile.steps,x,z,previous,width)) return null;
    return deck;
  }

  // The drone and two-wheel camera booms sweep detailed architecture.
  // Foot, vessel and road permissions stay independent.
  flightMeshes?: ShanghaiFlightMeshes;

  droneFraction(from:Vector3,to:Vector3) {
    if (this.passThrough) return 1;
    const limit=this.cameraFraction(from,to,droneRadius);
    return this.flightMeshes?.fraction(from,to,limit,droneRadius) ?? limit;
  }

  // On re-entry the eye can already be inside several walls. Approach it
  // from outside using the ordinary drone sweep. A clear lateral approach
  // preserves a legal spot under a canopy or bridge instead of lifting it.
  recoverDrone(eye:Vector3,ceiling:number) {
    if (this.passThrough) return eye;
    const top=eye.clone().setY(ceiling);
    const safe=top.clone().lerp(eye,this.droneFraction(top,eye));
    let best=safe.distanceToSquared(eye);
    if (best<1e-10) return eye;
    const side=eye.clone(),below=eye.clone().setY(Math.max(1,eye.y-1));
    for (const level of [eye,below]) for (let i=0;i<8;i++) {
      const dx=Math.cos(i*Math.PI/4),dz=Math.sin(i*Math.PI/4);
      for (let r=.5;r<=128;r*=2) {
        side.set(eye.x+r*dx,level.y,eye.z+r*dz);
        top.copy(side).setY(ceiling);
        if (this.droneFraction(top,side)<1) continue;
        // A legal contact with a soffit may have no straight side entry.
        if (level!==eye) {
          if (this.droneFraction(side,level)<1) break;
          side.copy(level);
        }
        side.lerp(eye,this.droneFraction(side,eye));
        const distance=side.distanceToSquared(eye);
        if (distance<1e-10) return eye;
        if (distance<best) { safe.copy(side); best=distance; }
        break;
      }
    }
    return safe;
  }

  // Use the full deck for the camera, retaining the inset rails for travellers.
  cameraFraction(from:Vector3,to:Vector3,margin=.24,ground?:number) {
    if (this.passThrough) return 1;
    let limit=this.sightlines.fraction(from,to,margin);
    if (!limit || Math.min(from.y,to.y)>125) return limit;
    if (!this.ready) this.index();
    const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
    limit=bridgeCameraFraction(from,to,margin,limit);
    const x1=cell(from.x+Math.min(0,dx*limit)-margin), x2=cell(from.x+Math.max(0,dx*limit)+margin);
    const z1=cell(from.z+Math.min(0,dz*limit)-margin), z2=cell(from.z+Math.max(0,dz*limit)+margin);
    if (this.wide.bridges || (x2-x1+1)*(z2-z1+1)>64) {
      limit=bridgeCameraFraction(from,to,margin,limit,this.bridgeSegments);
      if (this.railSegments.length) limit=bridgeCameraFraction(from,to,margin,limit,this.railSegments);
    } else {
      for (let x=x1;x<=x2;x++) for (let z=z1;z<=z2;z++) {
        const tile=this.tiles.get(key(x,z));
        if (tile?.bridges) limit=bridgeCameraFraction(from,to,margin,limit,tile.bridges);
        if (tile?.rails) limit=bridgeCameraFraction(from,to,margin,limit,tile.rails);
      }
    }
    // Only a road vehicle supplies a connected floor. Follow its grade
    // under elevated roads, including the exact tip of a low camera arm.
    if (ground!==undefined) {
      // Even a vertical arm has an endpoint below the vehicle to test.
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)*limit/.66));
      for (let i=1;i<=steps;i++) {
        const t=limit*i/steps;
        const level=this.floor(from.x+t*dx,from.z+t*dz,ground);
        if (level===null) continue;
        if (level+margin>from.y+t*dy) {
          // Refine only the first contact to keep retraction smooth over a crest.
          let clear=limit*(i-1)/steps, blocked=t;
          for (let j=0;j<4;j++) {
            const mid=(clear+blocked)/2;
            const h=this.floor(from.x+mid*dx,from.z+mid*dz,ground);
            if (h!==null && h+margin>from.y+mid*dy) blocked=mid;
            else clear=mid;
          }
          return clear;
        }
        ground=level;
      }
    }
    return limit;
  }

  // Pick a connected deck at stacked roads. At street level a viaduct
  // overhead must never lift the traveller onto its carriageway.
  floor(x:number,z:number,previous?:number,footprintWidth=pedestrian.width): number | null {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    if (!this.ready) this.index();
    const temple = jinganGround(x,z,previous,footprintWidth,this.passThrough);
    if (temple !== undefined) return temple;
    const port=this.mediaPort&&footprintWidth<=pedestrian.width&&nearMediaPort(x,z)
      ? this.mediaPort.surface(x,z,previous,this.passThrough) : undefined;
    if(port===null||(port!==undefined&&port>-.34))return port;
    // Keep bridge decks available when a visible tile is still loading. The
    // dynamic road index covers every `bridge:true` segment and the authored
    // envelopes cover the named structures whose deck is above the base map.
    const bridgeLevel=this.bridgeSurface(x,z,previous,footprintWidth);
    if (bridgeLevel!==undefined) return bridgeLevel;
    const tile=this.tiles.get(key(cell(x),cell(z)));
    // A paved courtyard follows the foot of the factory and hotels.
    // Never turn a roof or a solid storefront into a public shortcut.
    if(port!==undefined){
      if(!this.passThrough)for(const area of [tile,this.wide]){
        if(area)for(const p of area.land)if(p.kind==='building'&&inside(p,x,z))return null;
      }
      return port;
    }
    let level = -.73, score = Infinity;
    for (const area of [tile,this.wide]) {
      if (!area) continue;
      for (const {a,b,from,to,half,avenue,road,paved:hasMesh} of area.streets) {
        // Keep bridges on the passenger map but never use them a second
        // time as a full-width street after the bridge check above.
        // A rounded end on an inclined lane would otherwise extend its
        // generic kerb onto the bridge and lift wheels by 32 cm.
        if (road.bridge || hasMesh) continue;
        const dx=b[0]-a[0],dz=b[1]-a[1];
        const t=project(x,z,a,dx,dz);
        const d=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
        if (d>half+2.3) continue;
        let y=MathUtils.lerp(from,to,t);
        if (avenue>=0) y+=streetRise(local(x,z)[1],avenue>=2);
        if (y>1 && d>half-.13) y+=.323;
        const rise=previous===undefined ? 0 : Math.abs(y-previous);
        if (rise>1.05) continue;
        const cost=d/half+rise*1.6;
        if (cost<score) { level=y; score=cost; }
      }
    }
    // Keep a connected viaduct above the riverside. Within a footprint,
    // the stone tread or wearing course sits on top of the structural slab.
    // This is a paved yard, not a bridge. Keep ground-level collisions
    // active for tyres and feet under the open canopy.
    if (level < 1 && tile?.forecourt && contains(tile.forecourt,x,z)) {
      if (!this.passThrough && stationEquipment.some(ring=>contains(ring,x,z))) return null;
      level = -.64;
    }
    const top=level<=1 ? paved(tile,x,z,previous) : -Infinity;
    if (top!==-Infinity) level=top;
    const deck = top!==-Infinity || level>-.3;
    // On the land side, grade the unsurveyed gap back to the old terrain.
    // The same XZ must yield the same height when getting on/off a bike.
    // Preserve the original water and building checks below this seam.
    if (!deck && tile?.edges) {
      for (const {a,b,from,to} of tile.edges) {
        const dx=b[0]-a[0],dz=b[1]-a[1];
        const t=project(x,z,a,dx,dz);
        const distance=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
        level=Math.max(level,MathUtils.lerp(from,to,t)-distance*.75);
      }
    }
    if (!this.passThrough && previous!==undefined && previous>1 && previous-level>1.05) return null;
    if (!this.passThrough && level<1.4 && inRegentBarrier(x,z)) return null;
    if (deck) return level;
    for (const area of [tile,this.wide]) {
      if (!area) continue;
      for (const p of area.land) {
        if (p.kind==='building' && (this.passThrough || score<=.94)) continue;
        if (!inside(p,x,z)) continue;
        if (footprintWidth<=pedestrian.width && this.passages.get(p)?.(x,z)) continue;
        if (!this.passThrough) return null;
        return footprintWidth<=pedestrian.width && previous!==undefined ? previous : -.46;
      }
    }
    return level;
  }

  // A high viewpoint may be above a roof or the river. Only launch needs
  // a search for dry ground. Switching modes on a valid surface stays put.
  land(eye:Vector3,previous?:number,size?:Footprint) {
    const {x,z}=eye;
    if (!Number.isFinite(previous)) previous=undefined;
    // A street-height lens beneath a bridge belongs to the lower storey.
    // An aerial view without a previous floor may still pick the deck.
    if (!size && previous===undefined && Number.isFinite(eye.y) && eye.y<5) previous=eye.y-1.65;
    const y=size ? this.floor(x,z,previous,size.width) : this.footLevel(x,z,previous);
    if (y!==null && (!size || this.fits(x,y,z,0,size))) {
      this.lastLandingSafe = true;
      this.lastLandingFallback = false;
      if (size || this.passThrough) return new Vector3(x,y,z);
      this.lastGround=railStand(this,[x,y,z]);
      return new Vector3(...this.lastGround);
    }
    // Keep the launch on the same connected level while searching. Without
    // this continuity gate a camera beside a bridge can be recovered onto its
    // upper deck simply because that deck happens to be the nearest surface.
    const located=Number.isFinite(x) && Number.isFinite(z);
    const raised=!size && previous!==undefined && previous>1 ? previous : undefined;
    let near=located ? this.nearby(x,z,raised!==undefined ? 2 : 740,size,previous) : undefined;
    if (!near && located && raised!==undefined) {
      // The old storey may no longer exist after changing sites. Beyond
      // arm's reach, consider the ground below as well as the old deck so
      // a distant overpass cannot attract a launch on a local street.
      const ground=this.footLevel(x,z,WATER_LEVEL);
      near=ground!==null && ground<=raised+STREET_STEP
        ? new Vector3(x,ground,z) : this.nearby(x,z,740,undefined,raised,true);
    }
    // Revalidate a checkpoint before restoring it. A parked vehicle or
    // changed floor can invalidate an otherwise good previous landing.
    if (!near && !size && this.lastGround) {
      const [u,h,v]=this.lastGround;
      const level=this.footLevel(u,v,h);
      if (level!==null && Math.abs(level-h)<=STREET_STEP) near=new Vector3(u,level,v);
    }
    if (near) {
      this.lastLandingSafe = true;
      this.lastLandingFallback = true;
      if (!size && !this.passThrough) {
        this.lastGround=railStand(this,near.toArray());
        near.fromArray(this.lastGround);
      }
      return near;
    }
    // There is no indexed surface in the requested radius. Preserve the
    // current launch plane rather than inventing the historical global datum.
    // Callers can expose lastLandingSafe and ask for an explicit road recovery
    // without ever teleporting a traveller to a fixed world coordinate.
    const launch=previous !== undefined && Number.isFinite(previous) ? previous : Number.isFinite(eye.y) ? eye.y-1.65 : WATER_LEVEL;
    this.lastLandingSafe = false;
    this.lastLandingFallback = true;
    return new Vector3(x,launch,z);
  }

  private nearby(x:number,z:number,range:number,size?:Footprint,previous?:number,includeBelow=false) {
    for (let r=size ? .6 : .16;r<range;r*=1.24) for (let i=0;i<32;i++) {
      const a=i*Math.PI/16, u=x+r*Math.cos(a), v=z+r*Math.sin(a);
      const floor=size ? this.floor(u,v,previous,size.width) : this.footLevel(u,v,previous);
      if (floor!==null && (!size || this.fits(u,floor,v,0,size))) return new Vector3(u,floor,v);
      if (includeBelow && previous!==undefined) {
        const ground=this.footLevel(u,v,WATER_LEVEL);
        if (ground!==null && ground<=previous+STREET_STEP) return new Vector3(u,ground,v);
      }
    }
  }

  // Wheel coordinates are local to the ground under the midpoint of the
  // wheelbase, independent of the direction of travel. Probe tyre width
  // here, since the body has already been checked against the bridge rails.
  private fleetSupported(x:number,y:number,z:number,yaw:number,size:FleetFootprint) {
    const s=Math.sin(yaw),c=Math.cos(yaw);
    // A stopped vehicle can turn 180 degrees in place. Reserve the lower
    // end's clearance on both sides (coupe splitter / lowered rear hitch).
    const clearance=size.model==='u9x' ? .10 : .21;
    let lo=y,hi=y;
    for (const axle of size.axles) {
      const u=x+s*axle.z,v=z+c*axle.z;
      const left=this.floor(u-c*axle.x,v+s*axle.x,y,axle.width);
      const right=this.floor(u+c*axle.x,v-s*axle.x,y,axle.width);
      if (left===null || right===null) return false;
      // A single wheel cannot climb a ledge above its hub. The tractor's
      // larger rear tyres can straddle a higher kerb than the low coupe.
      if (Math.max(Math.abs(left-y),Math.abs(right-y))>axle.radius ||
          Math.abs(left-right)>Math.max(STREET_STEP,axle.radius/2)) return false;
      // A wheelbase-only check leaves the splitter or ballast inside a
      // steep quay ramp. Extrapolate the axle grade to the body end and
      // allow the model's clearance there, in either direction of travel.
      const endZ=Math.sign(axle.z)*size.length/2;
      const end=this.floor(x+s*endZ,z+c*endZ,y,size.width);
      if (end===null) return false;
      const rise=Math.max(0,(left+right)/2-y)*endZ/axle.z;
      if (end>y+rise+clearance) return false;
      lo=Math.min(lo,left,right,end);
      hi=Math.max(hi,left,right,end);
    }
    return hi-lo<=1.05;
  }

  // A long vehicle can fit parallel to a quay but swing its tail into
  // the water at the first turn. Probe both arcs half a wheelbase ahead.
  private turnRoom(p:Vector3,yaw:number,size:FleetFootprint) {
    for (const turn of [-Math.PI/12,Math.PI/12]) {
      const mid=yaw+turn/2;
      const x=p.x-Math.sin(mid)*size.wheelbase/2, z=p.z-Math.cos(mid)*size.wheelbase/2;
      const y=this.floor(x,z,p.y,size.width);
      if (y===null || Math.abs(y-p.y)>1.05 || !this.fits(x,y,z,yaw+turn,size)) return false;
    }
    return true;
  }

  private blockedAbove(x:number,y:number,z:number,height:number) {
    const spans=this.wide.bridges ? this.bridgeSegments : this.tiles.get(key(cell(x),cell(z)))?.bridges;
    return bridgeOverheadBlocked(x,z,y,height,spans);
  }

  // A saved 6R may predate the mirrors. Search across the lane only if
  // the original tyres, chassis and roof fit, and leave the heading alone.
  mirrorLanding(x:number,y:number,z:number,yaw:number,size:Footprint,clear:(p:Vector3)=>boolean) {
    if (!size.axles || size.model!=='tractor' || this.fits(x,y,z,yaw,size) ||
        !this.fitsBody(x,y,z,yaw,size,false)) return;
    const c=Math.cos(yaw), s=Math.sin(yaw);
    for (let i=1;i<=9;i++) for (const side of [-1,1]) {
      const d=i*side*.025, u=x+d*c, v=z-d*s;
      const h=this.floor(u,v,y,size.width);
      if (h===null || Math.abs(h-y)>STREET_STEP) continue;
      const p=new Vector3(u,h,v);
      if (clear(p)) return p;
    }
  }

  fits(x:number,y:number,z:number,yaw:number,size:Footprint) {
    return this.fitsBody(x,y,z,yaw,size,!!size.axles && size.model==='tractor');
  }

  private fitsBody(x:number,y:number,z:number,yaw:number,size:Footprint,mirrors:boolean,overCap=false) {
    if (!this.ready) this.index();
    if (this.passThrough) return true;
    if(this.mediaPort&&nearMediaPort(x,z)&&this.mediaPort.obstructed(x,z,y,size.width/2))return false;
    const w=size.width/2,h=size.length/2;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const rails=this.tiles.get(key(cell(x),cell(z)))?.rails;
    if (rails && !overCap) {
      if (size===pedestrian) {
        if (this.railTop(x,z,y)>y) return false;
      } else for (const rail of rails) {
        if (rail.top>y && rail.top-y<=2.7 &&
            touchesWall(rail,x,z,c,s,w+rail.half,h+rail.half)) return false;
      }
    }
    // Sample the body through both bumpers. A sideways vehicle can span a
    // narrow rail even with its centre and bumper on separate valid surfaces.
    if (size.width>pedestrian.width) {
      if (y<1.4 && xuhuiVehicleBlocked(x,z,size.width/2)) return false;
      const center=this.bridgeSurface(x,z,y,size.width);
      if (center===null) return false;
      // Keep the step shorter than the smallest rail inset (0.72 m).
      const steps=Math.max(1,Math.ceil(size.length/2/.7));
      const dx=s*h/steps, dz=c*h/steps;
      for (let i=-steps;i<=steps;i++) {
        const px=x+i*dx, pz=z+i*dz;
        if (size.height!==undefined || size.length>.5) {
          // Either roof edge can enter a sloping slab before the centreline.
          const height=size.height??1.65;
          if (this.blockedAbove(px,y,pz,height) ||
              this.blockedAbove(px+c*w,y,pz-s*w,height) ||
              this.blockedAbove(px-c*w,y,pz+s*w,height)) return false;
        }
        if (!i) continue;
        if (y<1.4 && xuhuiVehicleBlocked(px,pz,size.width/2)) return false;
        if(this.mediaPort&&nearMediaPort(px,pz)&&this.mediaPort.obstructed(px,pz,y,size.width/2))return false;
        const deck=this.bridgeSurface(px,pz,y,size.width);
        if (deck===null) return false;
        if (center!==undefined && deck===undefined) {
          const ramp=this.floor(px,pz,y,size.width);
          if (ramp===null || Math.abs(ramp-y)>1.05) return false;
        }
      }
      if (size.axles && !this.fleetSupported(x,y,z,yaw,size)) return false;
    }
    if (y>=1.4) return true;
    if (inRegentBarrier(x,z,yaw,w,h)) return false;
    const tile=this.tiles.get(key(cell(x),cell(z)));
    for (const area of [tile,this.wide]) {
      if (!area) continue;
      if (area.walls) for (const wall of area.walls) {
        // Both 6R mirror pods share one short cross-section with the cab.
        // Ride mesh reaches +/-1.442 m at z=-.251. Include cab roll and
        // pitch here only, keeping the tyre tracks and bumpers unchanged.
        if (mirrors && (wall.owner.height??Infinity)>y+.65+2.48 &&
            touchesWall(wall,x-.21*s,z-.21*c,c,s,1.46,.15)) return false;
        if (touchesWall(wall,x,z,c,s,w,h) && !(size.width<=pedestrian.width && this.passages.get(wall.owner)?.(x,z))) return false;
      }
      // A road centreline can overlap a mapped building at its driveway.
      // Never let that override a whole building when spawning inside it.
      for (const p of area.land) if (p.kind==='building' && inside(p,x,z)
        && !(size.width<=pedestrian.width && this.passages.get(p)?.(x,z))) return false;
    }
    return true;
  }

  // The nearest walkable point to a room can be a terrace facing a wall.
  // Only relocate an invalid start. Once moving, steering is always free.
  vehicleStart(eye:Vector3,heading:Vector3,previous?:number,size?:Footprint,occupied?:Occupied) {
    const yaw=Math.atan2(-heading.x,-heading.z);
    const start=this.roadStart(eye,yaw,size,{previous},occupied);
    if (start) return start;
    // No indexed road or passable launch was found. Preserve a valid
    // stationary pose instead of inventing a surface on the river.
    const position=this.land(eye,previous,size);
    return {position,yaw:size && !this.fits(position.x,position.y,position.z,yaw,size) ? 0 : yaw};
  }

  // Explicit recovery goes straight to the road search. When boarding or
  // changing vehicles, try the original pose and its surroundings first.
  roadStart(eye:Vector3,yaw:number,size:Footprint=pedestrian,
    boarding?:{previous?:number},occupied?:Occupied):Landing|undefined {
    if (!this.ready) this.index();
    const {x,z}=eye;
    const vehicle=size.width>pedestrian.width;
    const half=size.length/2;
    // Fleet tyres are checked in fits() on every movement step. Retain the
    // existing spawn checks for the Cybercab and single-track vehicles.
    const fleet=!!size.axles;
    const cabTrack=cabAxles[0].x;
    const car=!fleet && size.width>=2*cabTrack;
    const axle=size.wheelbase!==undefined ? size.wheelbase/2 : car ? cabAxles[1].z : half;
    const tracks=car ? [-cabTrack,cabTrack] : fleet || axle===half ? [] : [0];
    const clear=(p:Vector3,angle:number) => {
      if (occupied?.(p,angle)) return false;
      const sx=Math.sin(angle), sz=Math.cos(angle);
      let y=p.y;
      const floor=(d:number,side=0)=>this.floor(p.x-d*sx+side*sz,p.z-d*sz-side*sx,y,size.width);
      // Follow the body and both axles on the same grade used by BundJourney.
      // Check the real tyre tracks too, since a dry centre can straddle water.
      // Preserve a safe in-place transfer. A fresh fleet launch should
      // have at least one full vehicle length of clear travel ahead.
      const transfer=boarding?.previous!==undefined && p.x===x && p.z===z && angle===yaw;
      const steps=fleet && !transfer ? 24 : 16;
      for (let i=0;i<=steps;i++) {
        const d=i/4;
        const center=i===0 ? p.y : floor(d);
        if (center===null || Math.abs(center-y)>1.05 ||
          !this.fits(p.x-d*sx,center,p.z-d*sz,angle,size)) return false;
        y=center;
        if (!fleet && !sameGrade(y,floor(d+half),floor(d-half))) return false;
        for (const side of tracks) {
          const a=floor(d+axle,side), b=floor(d-axle,side);
          if (!sameGrade(y,a,b)) return false;
        }
      }
      return !fleet || !!this.dismount(p,angle,size);
    };
    const nearStart=(origin:Vector3,previous?:number,search:'local'|'walkway'|'fallback'='local'):Landing|undefined => {
      const angles=[0,1,-1,2,-2,3,-3,4,-4,6,-6,8,-8,9,-9,10,-10,12].map(step=>yaw+step*Math.PI/12);
      const level=this.floor(origin.x,origin.z,previous,size.width);
      const at=(u:number,h:number,v:number)=>{
        const position=new Vector3(u,h,v);
        if (!vehicle) return {position,yaw};
        for (const angle of angles) if (clear(position,angle)) return {position,yaw:angle};
      };
      if (level!==null) {
        const aligned=this.mirrorLanding(origin.x,level,origin.z,yaw,size,p=>clear(p,yaw));
        if (aligned) return {position:aligned,yaw};
        const here=at(origin.x,level,origin.z);
        if (here) return here;
      }
      // Prefer a short step back from the water before trying lateral and
      // diagonal offsets. Reject blocked centres before rotating a full body.
      const probe={width:size.width,length:0,height:size.height??1.65};
      const reference=level ?? previous;
      const radii=[.25,.5,1,1.5,2,3,4,6];
      if (search!=='local') radii.push(8,12,18);
      if (search==='fallback') radii.push(27,40,60);
      const directions=search==='walkway' ? [2,-2,1,-1,3,-3,0,4] : [0,1,-1,2,-2,3,-3,4];
      for (const radius of radii) {
        for (const step of directions) {
          const angle=yaw+step*Math.PI/4;
          const u=origin.x+radius*Math.sin(angle), v=origin.z+radius*Math.cos(angle);
          const h=this.floor(u,v,reference,size.width);
          if (h===null || (reference!==undefined && Math.abs(h-reference)>1.05) || !this.fits(u,h,v,angle,probe)) continue;
          const candidate=at(u,h,v);
          if (!candidate) continue;
          // Only refine a displaced start. Keep the nearest straight
          // launch if the lane itself is too narrow for a quick turn.
          if (size.axles && !this.turnRoom(candidate.position,candidate.yaw,size)) {
            for (const d of [1,2]) {
              const nx=u+d*Math.sin(yaw), nz=v+d*Math.cos(yaw);
              if (Math.hypot(nx-origin.x,nz-origin.z)>6) continue;
              const ny=this.floor(nx,nz,h,size.width);
              if (ny===null || Math.abs(ny-h)>1.05) continue;
              const position=new Vector3(nx,ny,nz);
              if (this.turnRoom(position,candidate.yaw,size) && clear(position,candidate.yaw))
                return {position,yaw:candidate.yaw};
            }
          }
          return candidate;
        }
      }
    };
    // The walking deck may be tens of metres above a usable street.
    // Recover locally on dry ground, with full headroom and tyre checks,
    // before searching for a distant road. This includes first boarding.
    const tile=this.tiles.get(key(cell(x),cell(z)));
    const bridges=this.wide.bridges ? this.bridgeSegments : tile?.bridges;
    if (vehicle && (tile?.steps || bridges?.some(segment=>segment.access))) {
      const deck=this.bridgeSurface(x,z,undefined,pedestrian.width);
      const atStreet=eye.y<3;
      const stairs=atStreet && tile?.steps && onSteps(tile.steps,x,z,boarding?.previous,size.width);
      const walkway=bridges && deck!=null && (atStreet || Math.abs(eye.y-deck)<3) &&
        bridgeAccessBlocked(x,z,deck,size.width,bridges);
      if (stairs || walkway) {
        const local=nearStart(eye,WATER_LEVEL,'walkway');
        if (local) return local;
      }
    }
    if (boarding && (boarding.previous!==undefined || eye.y<8)) {
      const local=nearStart(eye,boarding.previous);
      if (local) return local;
    }
    // Follow the next bend when possible, instead of projecting a short
    // kerb tangent into the Regent sign. No lane constraint once moving.
    // Grade the full footprint here too. In particular the Pearl Pier
    // ramp can block a low nose just beyond the initial departure check.
    const seen=new Set<Segment>();
    const candidates:{segment:Segment;t:number;sign:number;u:number;v:number;distance:number}[]=[];
    for (let i=cell(x)-2;i<=cell(x)+2;i++) for (let j=cell(z)-2;j<=cell(z)+2;j++) {
      for (const segment of this.tiles.get(key(i,j))?.streets ?? []) {
        if (seen.has(segment)) continue;
        seen.add(segment);
        const {a,b,road,half,from,to}=segment;
        if (road.bridge || road.layer || isShanghaiWalkway(road) || road.kind==='service' ||
            road.kind?.startsWith('motorway') || Math.max(from,to)>1) continue;
        const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
        if (length<.1) continue;
        const t=project(x,z,a,dx,dz);
        const sign=road.oneway || (dx*Math.sin(yaw)+dz*Math.cos(yaw)<=0 ? 1 : -1);
        const offset=road.oneway ? 0 : sign*Math.max(0,Math.min(half*.4,half-size.width/2-.25,1.7))/length;
        const u=a[0]+t*dx-dz*offset, v=a[1]+t*dz+dx*offset;
        const distance=Math.hypot(u-x,v-z);
        candidates.push({segment,t,sign,u,v,distance});
      }
    }
    // Distance is a lower bound on the score. Try nearby projections
    // before paying for a full 26 m survey of distant roads.
    if (fleet) candidates.sort((a,b)=>a.distance-b.distance);
    let best=Infinity, start:Landing|undefined;
    for (const {segment,t,sign,u,v,distance} of candidates) {
      if (distance>=best) continue;
      const {a,b,road,from,to}=segment;
      const dx=b[0]-a[0],dz=b[1]-a[1];
      const y=this.floor(u,v,MathUtils.lerp(from,to,t),size.width);
      if (y===null) continue;
      const tangent=Math.atan2(-sign*dx,-sign*dz);
      // Look along the same road, respecting its direction of travel.
      let px=a[0]+t*dx,pz=a[1]+t*dz,remaining=26;
      for (let k=road.points.indexOf(sign>0 ? b : a);road.points[k] && remaining>0;k+=sign) {
        const [qx,qz]=road.points[k], span=Math.hypot(qx-px,qz-pz);
        if (!span) continue;
        const f=Math.min(1,remaining/span);
        px+=(qx-px)*f;pz+=(qz-pz)*f;remaining-=span;
      }
      const ahead=Math.atan2(u-px,v-pz);
      const bend=Math.acos(MathUtils.clamp(Math.cos(ahead-tangent),-1,1));
      const headings=remaining<14 && bend<.68 ? [ahead,tangent] : [tangent];
      for (const angle of headings) {
        const sx=Math.sin(angle),sz=Math.cos(angle);
        let range=0, previous=y;
        for (;range<26;range+=.5) {
          const nx=u-range*sx,nz=v-range*sz;
          const ny=this.floor(nx,nz,previous,size.width);
          if (ny===null || !this.fits(nx,ny,nz,angle,size)) break;
          if (fleet) previous=ny;
        }
        if (range<7) continue;
        const score=distance+(26-range)*.8;
        if (score>=best) continue;
        const position=new Vector3(u,y,v);
        if (vehicle && !clear(position,angle)) continue;
        start={position,yaw:angle};
        best=score;
        if (range>=26) break;
      }
    }
    if (!start && boarding && Number.isFinite(x) && Number.isFinite(z)) {
      const fallback=this.land(eye,boarding.previous,size);
      return nearStart(fallback,fallback.y,'fallback');
    }
    return start;
  }

  // One vehicle can be left behind. Keep its rotated footprint independent
  // of the static index so boarding immediately frees the space again.
  atVehicle(x:number,z:number,y:number) {
    const parked=this.parked;
    if (!parked || this.passThrough) return false;
    const {center,yaw,size}=parked;
    if (y<center.y-1.65 || y>center.y+(size.axles ? size.height : 1.65)) return false;
    const dx=x-center.x,dz=z-center.z,s=Math.sin(yaw),c=Math.cos(yaw);
    return Math.abs(dx*c-dz*s)<size.width/2+.24 && Math.abs(dx*s+dz*c)<size.length/2+.24;
  }

  dismount(center:Vector3,yaw:number,size:Footprint,occupied?:(point:Vector3)=>boolean) {
    const s=Math.sin(yaw), c=Math.cos(yaw);
    const foot=new Vector3();
    // The coupe's driver door and the tractor's boarding steps are on the
    // left. Keep the original passenger-side preference for other vehicles.
    // A shorter step still clears the parked body in a narrow street.
    const normal=size.width/2+.63, close=size.width/2+.36;
    const sides=size.axles ? [-normal,-close,normal,close,0] : [normal,-normal,0];
    const door=size.axles ? [size.exitZ,size.exitZ-.3,size.exitZ+.3] : [0,.65,-.65];
    for (const offset of sides) for (const back of (offset ? door : [1,-1])) {
      const along=offset ? back : back*(size.length/2+.56);
      const x=center.x+offset*c+along*s,z=center.z-offset*s+along*c;
      const y=this.footLevel(x,z,center.y);
      if (y===null || Math.abs(y-center.y)>.48 || northRail(this,x,y,z) || occupied?.(foot.set(x,y,z))) continue;
      // A passing vehicle can block the step even when the landing is clear.
      const steps=Math.ceil(Math.hypot(offset,along)/.15);
      let i=1;
      for (;i<steps;i++) {
        const u=MathUtils.lerp(center.x,x,i/steps),v=MathUtils.lerp(center.z,z,i/steps);
        const floor=this.footLevel(u,v,center.y);
        if (floor===null || Math.abs(floor-center.y)>.48 || occupied?.(foot.set(u,floor,v))) break;
      }
      if (i===steps) return foot.set(x,y,z);
    }
  }

  // Walking rejects both buildings and water. Only an actual mapped water
  // polygon admits a swimmer. Keep islands and over-water buildings dry.
  waterAt(x:number,z:number) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (!this.ready) this.index();
    const tile=this.tiles.get(key(cell(x),cell(z)));
    let wet=false;
    for (const area of [tile,this.wide]) {
      if (!area) continue;
      for (const p of area.land) {
        if (!inside(p,x,z)) continue;
        if (p.kind==='building') return false;
        if (p.kind==='water') wet=true;
      }
    }
    return wet;
  }

  // The water polygon continues under docks and footbridges. A low slab
  // occupies the swimmer's column, while a high span leaves it navigable.
  swimClear(x:number,z:number) {
    if (!this.waterAt(x,z)) return false;
    if (this.passThrough) return true;
    return this.floor(x,z,WATER_LEVEL)===null && xuhuiSwimClear(x,z) && this.fits(x,WATER_LEVEL,z,0,pedestrian) &&
      !this.atVehicle(x,z,WATER_LEVEL);
  }

  // A cap is a handhold only where there is a solid, unobstructed
  // footing underneath. Return the paving separately from the top so a
  // swimmer can land on dry ground, never on a narrow rail.
  railHandhold(x:number,z:number) {
    if (this.passThrough || !this.railSegments.length) return;
    const top=this.railTop(x,z,WATER_LEVEL);
    if (top===-Infinity) return;
    const floor=this.footSupport(x,z,WATER_LEVEL,true);
    if (floor===null || top-floor<.43 || top-floor>1.39) return;
    return {top,floor};
  }

  footLevel(x:number,z:number,y?:number) {
    return this.footSupport(x,z,y,false);
  }

  private footSupport(x:number,z:number,y:number|undefined,overCap:boolean) {
    const floor=this.floor(x,z,y);
    // Dismounts and walking need headroom. Swimming uses a lower profile.
    return floor!==null && Number.isFinite(floor) && !this.atVehicle(x,z,floor) &&
      (this.passThrough || !this.blockedAbove(x,floor,z,1.65)) && this.fitsBody(x,floor,z,0,pedestrian,false,overCap) ? floor : null;
  }

  // Used by both the street and detailed jump solvers. Only a genuine drop
  // from a raised level can search below its launch surface. A wall or a
  // same-level guard rail must not turn into a shortcut to the water.
  jumpColumn(x:number,z:number,launch:number,shoe?:number):FootColumn|null {
    if (this.passThrough) return {floor:launch,safe:true};
    const cap=this.railTop(x,z,launch);
    if (cap>launch) {
      if (shoe===undefined || shoe+.015<cap) return null;
      const support=this.footSupport(x,z,launch,true);
      return support!==null && support<=shoe ? {floor:support,safe:false} : null;
    }
    let floor=this.footLevel(x,z,launch);
    if (floor===null && launch>1) {
      if (this.bridgeSurface(x,z,launch,pedestrian.width)===null ||
        (this.mediaPort && nearMediaPort(x,z) && this.mediaPort.surface(x,z,launch,false)===null)) return null;
      floor=this.footLevel(x,z);
    }
    // A tucked foot can clear the surveyed cap. Its narrow top cannot
    // become a saved landing or arrest the body midway through a vault.
    if (floor!==null && shoe!==undefined && floor>launch+STREET_STEP && floor<=shoe+.015)
      return {floor:launch,safe:false};
    if (floor!==null) return {floor,safe:true};
    return this.swimClear(x,z) ? {floor:WATER_LEVEL,safe:false,water:true} : null;
  }

  // The Media Port upper promenade and footbridge have explicit rail
  // heights even when no detailed walk mesh is loaded. Examine both sides
  // of a narrow cap before allowing a plant. Solid walls never qualify.
  vaultEdge([x,y,z]:Vec3,ux:number,uz:number) {
    if (this.passThrough) return;
    if (this.tiles.get(key(cell(x),cell(z)))?.rails) {
      for (let i=1;i<=84;i++) {
        const distance=i*.02,px=x+ux*distance,pz=z+uz*distance;
        const top=this.railTop(px,pz,y);
        if (top===-Infinity) continue;
        if (top-y<.43 || top-y>1.39 || this.footSupport(px,pz,y,true)===null) return;
        // The far column has to clear the entire rail. Only mapped,
        // swimmable water qualifies when stepping off a quay.
        const far=this.jumpColumn(px+.91*ux,pz+.91*uz,y);
        if (!far || (!far.safe && !far.water) || far.floor>y+STREET_STEP) return;
        return {distance,height:top-y};
      }
    }
    if (!this.mediaPort || !nearMediaPort(x,z)) return;
    for (let i=1;i<=42;i++) {
      const distance=.04*i, px=x+distance*ux, pz=z+distance*uz;
      const top=this.mediaPort.surface(px,pz,y,false);
      if (top===null || top===undefined || top<y-STREET_STEP || top>y+1.39) return;
      if (top<y+.43) continue;
      if (this.footLevel(px,pz,y)===null) return;
      const far=this.jumpColumn(px+.43*ux,pz+.43*uz,y);
      if (!far || far.floor>y+STREET_STEP) return;
      return {distance,height:top-y};
    }
  }

  walk([x,y,z]:Vec3,dx:number,dz:number,drop?:StepOff): Vec3 {
    const length=Math.hypot(dx,dz);
    if (!Number.isFinite(length) || length>3) return [x,y,z];
    const startX=x, startZ=z;
    // A running step can span a narrow corner even on a 50 ms frame.
    const n=Math.max(1,Math.ceil(length/.1));
    const sx=dx/n,sz=dz/n;
    for (let i=0;i<n;i++) {
      dx=sx; dz=sz;
      // Should a parked body obstruct recovery, allow an outward step
      // from an old save without letting it drift further into the rail.
      const room=northRail(this,x,y,z)?.d ?? railRoom;
      for (let pass=0;pass<4;pass++) {
        const r=northRail(this,x+dx,y,z+dz,room);
        if (!r) break;
        // Resolve the full radial deficit. A tangent to a rounded end
        // changes as we move, so the final normal alone is insufficient.
        dx+=(room-r.d)*r.nx; dz+=(room-r.d)*r.nz;
      }
      if (dx*dx+dz*dz>sx*sx+sz*sz+1e-9 || northRail(this,x+dx,y,z+dz,room)) break;
      const next=this.footLevel(x+dx,z+dz,y);
      if (next!==null && Math.abs(next-y)<=STREET_STEP) { x+=dx; y=next; z+=dz; continue; }
      // The crossing preference deliberately bypasses static walls and
      // water gaps while retaining the current foot height. Keep it aligned
      // with BundWalk.move so both collision backends switch modes alike.
      if (this.passThrough) { x+=dx; z+=dz; continue; }
      if ((next===null || next<y) && drop?.([x,y,z],[x+dx,y,z+dz])) return [x+dx,y,z+dz];
      const side=dx && !northRail(this,x+dx,y,z) ? this.footLevel(x+dx,z,y) : null;
      if (side!==null && Math.abs(side-y)<=STREET_STEP) { x+=dx; y=side; continue; }
      const front=dz && !northRail(this,x,y,z+dz) ? this.footLevel(x,z+dz,y) : null;
      if (front===null || Math.abs(front-y)>STREET_STEP) break;
      z+=dz; y=front;
    }
    if (!this.passThrough && (x!==startX || z!==startZ)) this.lastGround=[x,y,z];
    return [x,y,z];
  }

  // Local road network for the passenger display, including side streets.
  drawRoads(ctx:CanvasRenderingContext2D,x:number,z:number) {
    const drawn=new Set<Segment>();
    ctx.beginPath();
    for (let i=cell(x-190);i<=cell(x+190);i++) for (let j=cell(z-190);j<=cell(z+190);j++) {
      for (const segment of this.tiles.get(key(i,j))?.streets ?? []) {
        if (drawn.has(segment)) continue;
        drawn.add(segment);
        ctx.moveTo(...segment.a); ctx.lineTo(...segment.b);
      }
    }
    ctx.stroke();
  }
}
