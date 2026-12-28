import { MathUtils, Vector3 } from 'three';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { bridgeLip, bridgeRoadSegments, bridgeSurfaceAt, pedestrianWidth, type BridgeRoadSegment } from './space-shanghai-bridge-roam';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { isShanghaiWalkway, shanghaiRoadWidth } from './space-shanghai-streets';
import { longteng, streetRise } from './space-xuhui-avenue';
import { local } from './space-xuhui-survey';
import { bridgePath } from './space-shanghai-media-port-plan';
import { cinemaGround, mediaCinemaLot, MediaPortGround, nearMediaPort } from './space-shanghai-media-port-ground';
import { factoryFloor, factoryWay, hotelWay } from './space-shanghai-gate-m-plan';
import { hotelFloor } from './space-shanghai-gate-m-porch-plan';
import { bankLots, bankStrips } from './space-shanghai-east-bank-ground';
import { xuhui26Ground } from './space-shanghai-xuhui26-ground';
import { paveXuhui26 } from './space-shanghai-xuhui26-grade';
import { inRegentBarrier } from './space-bund-regent-ground';
import { stationEquipment } from './space-shanghai-hongkou-edge-pumps';
import { stationId } from './space-shanghai-hongkou-station-base';
import { huangpuGroundPatches } from './space-bund-huangpu-road';
import publicGround from './space-shanghai-public-ground.json';
import taipingLayout from './space-shanghai-taiping.json';
import type { StepOff, Vec3 } from './space-state';

type Point = [number,number];
// The mean surface of the mapped river and park lakes, in world metres.
export const WATER_LEVEL = -.5;
type Footprint = {width:number;length:number};
const pedestrian={width:pedestrianWidth,length:pedestrianWidth};
type Landing = {position:Vector3;yaw:number};
type Passage = (x:number,z:number)=>boolean;
type Wall = {a:Point;b:Point; passage?: Passage};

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
function touchesWall({a,b}:Wall,x:number,z:number,c:number,s:number,w:number,h:number) {
  const ax=a[0]-x,az=a[1]-z,bx=b[0]-x,bz=b[1]-z;
  const u=ax*c-az*s, v=ax*s+az*c, p=bx*c-bz*s, q=bx*s+bz*c;
  if (Math.min(u,p)>w || Math.max(u,p)<-w || Math.min(v,q)>h || Math.max(v,q)<-h) return false;
  return Math.abs(u*q-v*p)<=w*Math.abs(v-q)+h*Math.abs(u-p);
}
type Segment = { a: Point; b: Point; from: number; to: number; half: number; avenue: number; road: ShanghaiRoad };
type Surface = (x:number,z:number) => number;
type Lip = { a:Point; b:Point; from:number; to:number };
type Tile = { forecourt?:Point[]; land: ShanghaiPolygon[]; streets: Segment[]; bridges?: BridgeRoadSegment[]; paving?: Surface[]; edges?: Lip[]; walls?: Wall[] };
const cellSize = 96;
const cell = (n: number) => Math.floor(n/cellSize);
const key = (x: number,z: number) => x*65536+z;
const project = (x:number,z:number,a:Point,dx:number,dz:number) =>
  MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1),0,1);
const contains = (points: Point[], x: number, z: number) => {
  let inside = false;
  for (let i=0,j=points.length-1; i<points.length; j=i++) {
    const [ax,az] = points[i], [bx,bz] = points[j];
    if ((az>z) !== (bz>z) && x < ax+(bx-ax)*(z-az)/(bz-az)) inside = !inside;
  }
  return inside;
};
const inside = (p:ShanghaiPolygon,x:number,z:number) =>
  contains(p.points,x,z) && !p.holes?.some(h=>contains(h,x,z));
function paved(tile:Tile|undefined,x:number,z:number) {
  let top=-Infinity;
  if (tile?.paving) for (const surface of tile.paving) top=Math.max(top,surface(x,z));
  return top;
}

// Streets supply elevation, never a constraint on heading or a destination.
// The grid is built on first ground travel, independently of visible LODs.
export class ShanghaiTerrain {
  private tiles = new Map<number,Tile>();
  private wide: Tile = {land:[],streets:[]};
  private ready = false;
  private readonly passages = new Map<ShanghaiPolygon, Passage>();
  private readonly arcadeObstacles: ShanghaiPolygon[] = [];
  private readonly sitePaving: {points: Point[]; surface: Surface}[] = [];
  private readonly bridgeSegments: ReturnType<typeof bridgeRoadSegments>;
  private readonly mediaPort?:MediaPortGround;
  passThrough = false;
  parked?:{center:Vector3;yaw:number;size:Footprint};
  /** Whether the most recent land() result was backed by an indexed surface. */
  lastLandingSafe = true;
  /** True when land() had to leave the requested point or preserve its launch plane. */
  lastLandingFallback = false;

  constructor(readonly roads: ShanghaiRoad[], private heights: number[][], readonly polygons: ShanghaiPolygon[]) {
    if (roads.some(r=>r.id===bridgePath)&&polygons.some(p=>p.id===mediaCinemaLot)) {
      this.mediaPort=new MediaPortGround(polygons,contains);
    }
    const segments=bridgeRoadSegments(roads, heights);
    this.bridgeSegments = this.mediaPort ? segments.filter(s=>!s.id.startsWith(bridgePath+'-')) : segments;
  }

  // Only a verified replacement of the original solid can open its walls.
  // Keep the original perimeter for vehicles and for other scene instances.
  openArcade(host: ShanghaiPolygon, passage: Passage, surrounds: ShanghaiPolygon[] = []) {
    if (this.ready || this.passages.has(host) || !this.polygons.includes(host)) return false;
    this.passages.set(host, passage);
    this.arcadeObstacles.push(...surrounds);
    return true;
  }

  addPaving(points: Point[], elevation: Surface) {
    if (this.ready) return false;
    this.sitePaving.push({ points, surface: (x,z) => contains(points,x,z) ? elevation(x,z) : -Infinity });
    return true;
  }

  private index() {
    this.ready = true;
    const add = (points: Point[], pad: number, insert: (tile:Tile)=>void) => {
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
    const indexLand=(p:ShanghaiPolygon)=>{
      if (p.kind==='green' || (p.minHeight ?? 0)>2.1 || (p.height ?? 10)<.4) return;
      add(p.points,0,tile=>tile.land.push(p));
      if (p.kind==='building') {
        const passage = this.passages.get(p);
        for (const ring of [p.points,...p.holes??[]]) {
          let a=ring[ring.length-1];
          for (const b of ring) {
            if (a[0]!==b[0] || a[1]!==b[1]) {
              const wall=passage ? {a,b,passage} : {a,b};
              add([a,b],3,tile=>(tile.walls??=[]).push(wall));
            }
            a=b;
          }
        }
      }
    };
    const replacedGate = this.mediaPort?.indexGate(indexLand);
    let hospital=false;
    for (const p of this.polygons) {
      if(replacedGate?.has(p.id))continue;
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
    this.arcadeObstacles.forEach(indexLand);
    // The authored island requires the Taiping lot. Index it once with the
    // ordinary ground walls, independent of how often the visible mesh loads.
    if (this.polygons.some(p=>p.id==='way/135635393') && !this.polygons.some(p=>p.id==='taipingEntranceStone')) {
      indexLand(taipingIsland());
    }
    // These decks replace OSM ground, including where the pontoon and
    // its two gangways cross the water polygon. Do not depend on the
    // visible mesh or its current LOD when switching travel modes.
    const pave = (points:Point[], surface:Surface) =>
      add(points,.001,tile=>(tile.paving ??= []).push(surface));
    const edge = (a:Point,b:Point,from:number,to:number) => {
      const lip={a,b,from,to};
      add([a,b],6,tile=>(tile.edges ??= []).push(lip));
    };
    paveXuhui26(this.polygons, pave, inside, edge);
    for (const {points, surface} of this.sitePaving) pave(points, surface);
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
    for (const segment of this.bridgeSegments) {
      add([segment.a,segment.b],segment.width/2+bridgeLip,tile=>(tile.bridges??=[]).push(segment));
    }
    this.roads.forEach((road,r)=>{
      const half=shanghaiRoadWidth(road)/2;
      const avenue=longteng.findIndex(ids=>(ids as readonly number[]).includes(road.id ?? -1));
      for (let i=1;i<road.points.length;i++) {
        const segment={a:road.points[i-1],b:road.points[i],half,avenue,road,from:this.heights[r][i-1],to:this.heights[r][i]};
        add([segment.a,segment.b],half+3,tile=>tile.streets.push(segment));
      }
    });
  }

  private bridgeSurface(x:number,z:number,previous:number|undefined,width:number) {
    const segments=this.wide.bridges ? this.bridgeSegments : this.tiles.get(key(cell(x),cell(z)))?.bridges;
    return bridgeSurfaceAt(x,z,previous,width,segments);
  }

  // Pick a connected deck at stacked roads. At street level a viaduct
  // overhead must never lift the traveller onto its carriageway.
  floor(x:number,z:number,previous?:number,footprintWidth=pedestrian.width): number | null {
    if (!this.ready) this.index();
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
      for (const {a,b,from,to,half,avenue,road} of area.streets) {
        // Keep bridges on the passenger map but never use them a second
        // time as a full-width street after the bridge check above.
        if (road.bridge) continue;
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
    const top=level<=1 ? paved(tile,x,z) : -Infinity;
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
        return this.passThrough ? -.46 : null;
      }
    }
    return level;
  }

  // A high viewpoint may be above a roof or the river. Only launch needs
  // a search for dry ground. Switching modes on a valid surface stays put.
  land(eye:Vector3,previous?:number,size?:Footprint) {
    const {x,z}=eye;
    if(this.mediaPort&&!size&&previous===undefined&&nearMediaPort(x,z)&&eye.y<5)previous=eye.y-1.65;
    const y=size ? this.floor(x,z,previous,size.width) : this.footLevel(x,z,previous);
    if (y!==null && (!size || this.fits(x,y,z,0,size))) {
      this.lastLandingSafe = true;
      this.lastLandingFallback = false;
      return new Vector3(x,y,z);
    }
    // Keep the launch on the same connected level while searching. Without
    // this continuity gate a camera beside a bridge can be recovered onto its
    // upper deck simply because that deck happens to be the nearest surface.
    const near=this.nearby(x,z,740,size,previous);
    if (near) {
      this.lastLandingSafe = true;
      this.lastLandingFallback = true;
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

  private nearby(x:number,z:number,range:number,size?:Footprint,previous?:number) {
    for (let r=.6;r<range;r*=1.24) for (let i=0;i<32;i++) {
      const a=i*Math.PI/16, u=x+r*Math.cos(a), v=z+r*Math.sin(a);
      const floor=size ? this.floor(u,v,previous,size.width) : this.footLevel(u,v,previous);
      if (floor!==null && (!size || this.fits(u,floor,v,0,size))) return new Vector3(u,floor,v);
    }
  }

  fits(x:number,y:number,z:number,yaw:number,size:Footprint) {
    if (!this.ready) this.index();
    if (this.passThrough) return true;
    if(this.mediaPort&&nearMediaPort(x,z)&&this.mediaPort.obstructed(x,z,y,size.width/2))return false;
    // Sample the body through both bumpers. A sideways vehicle can span a
    // narrow rail even with its centre and bumper on separate valid surfaces.
    if (size.width>pedestrian.width) {
      const center=this.bridgeSurface(x,z,y,size.width);
      if (center===null) return false;
      // Keep the step shorter than the smallest rail inset (0.72 m).
      const steps=Math.max(1,Math.ceil(size.length/2/.7));
      const dx=Math.sin(yaw)*size.length/(2*steps), dz=Math.cos(yaw)*size.length/(2*steps);
      for (let i=-steps;i<=steps;i++) {
        if (!i) continue;
        const px=x+i*dx, pz=z+i*dz;
        if(this.mediaPort&&nearMediaPort(px,pz)&&this.mediaPort.obstructed(px,pz,y,size.width/2))return false;
        const deck=this.bridgeSurface(px,pz,y,size.width);
        if (deck===null) return false;
        if (center!==undefined && deck===undefined) {
          const ramp=this.floor(px,pz,y,size.width);
          if (ramp===null || Math.abs(ramp-y)>1.05) return false;
        }
      }
    }
    if (y>=1.4) return true;
    const w=size.width/2,h=size.length/2;
    if (inRegentBarrier(x,z,yaw,w,h)) return false;
    const tile=this.tiles.get(key(cell(x),cell(z)));
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for (const area of [tile,this.wide]) {
      if (!area) continue;
      if (area.walls) for (const wall of area.walls) {
        if (touchesWall(wall,x,z,c,s,w,h) && !(size.width<=pedestrian.width && wall.passage?.(x,z))) return false;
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
  vehicleStart(eye:Vector3,heading:Vector3,previous?:number,size?:Footprint) {
    const {x,z}=eye;
    const level=this.floor(x,z,previous,size?.width);
    const yaw=Math.atan2(-heading.x,-heading.z);
    if (level!==null && (previous!==undefined || eye.y<8) && (!size || this.fits(x,level,z,yaw,size))) return {position:new Vector3(x,level,z),yaw};

    const clear=(p:Vector3,angle:number) => [0,1,2,4,6].every(d => {
      const u=p.x-d*Math.sin(angle), v=p.z-d*Math.cos(angle);
      const floor=this.floor(u,v,p.y,size?.width);
      return floor!==null && (!size || this.fits(u,floor,v,angle,size));
    });
    // Waterline camera shots can start just beyond the railing. Reuse the
    // walking landing on the same quay instead of jumping to a distant road.
    const tile=this.tiles.get(key(cell(x),cell(z)));
    if (eye.y<8 && previous===undefined && tile?.paving &&
        [tile,this.wide].some(area=>area.land.some(p=>p.kind==='water' && inside(p,x,z)))) {
      const near=this.nearby(x,z,14,size);
      if (near && paved(this.tiles.get(key(cell(near.x),cell(near.z))),near.x,near.z)===near.y &&
          clear(near,yaw)) return {position:near,yaw};
    }
    const road=this.roadStart(eye,yaw,size);
    if (road) return road;
    const position=this.land(eye,previous,size);
    const open=[yaw,yaw+Math.PI/2,yaw-Math.PI/2,yaw+Math.PI].find(angle=>clear(position,angle));
    // If all directions have an obstacle ahead, keep a valid stationary pose.
    if (open===undefined && size && !this.fits(position.x,position.y,position.z,yaw,size)) return {position,yaw:0};
    return {position,yaw:open ?? yaw};
  }

  // Only for entering from an invalid location or an explicit recovery.
  // Aim down the *next bend* instead of projecting a short kerb tangent
  // straight into the Regent sign. No lane constraints once moving.
  roadStart(eye:Vector3,yaw:number,size:Footprint=pedestrian):Landing|undefined {
    if (!this.ready) this.index();
    const {x,z}=eye;
    const seen=new Set<Segment>();
    let best=Infinity, start:Landing|undefined;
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
        if (distance>=best) continue;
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
          let clear=0;
          for (;clear<26;clear+=.5) {
            const nx=u-clear*sx,nz=v-clear*sz;
            const ny=this.floor(nx,nz,y,size.width);
            if (ny===null || !this.fits(nx,ny,nz,angle,size)) break;
          }
          if (clear<7) continue;
          const score=distance+(26-clear)*.8;
          if (score<best) {start={position:new Vector3(u,y,v),yaw:angle};best=score;}
          if (clear>=26) break;
        }
      }
    }
    return start;
  }

  // One vehicle can be left behind. Keep its rotated footprint independent
  // of the static index so boarding immediately frees the space again.
  atVehicle(x:number,z:number,y:number) {
    const parked=this.parked;
    if (!parked || this.passThrough || Math.abs(y-parked.center.y)>1.65) return false;
    const {center,yaw,size}=parked;
    const dx=x-center.x,dz=z-center.z,s=Math.sin(yaw),c=Math.cos(yaw);
    return Math.abs(dx*c-dz*s)<size.width/2+.24 && Math.abs(dx*s+dz*c)<size.length/2+.24;
  }

  dismount(center:Vector3,yaw:number,size:Footprint) {
    const s=Math.sin(yaw), c=Math.cos(yaw);
    // Prefer a clear passenger door, then the other side and either end.
    for (const side of [1,-1,0]) for (const back of (side ? [0,.65,-.65] : [1,-1])) {
      const offset=side*(size.width/2+.63), along=side ? back : back*(size.length/2+.56);
      const x=center.x+offset*c+along*s,z=center.z-offset*s+along*c;
      const y=this.footLevel(x,z,center.y);
      if (y===null || Math.abs(y-center.y)>.48) continue;
      // The entire exit, not just the landing, must be on the same side of a barrier.
      const steps=Math.ceil(Math.hypot(offset,along)/.15);
      let i=1;
      for (;i<steps;i++) {
        const floor=this.footLevel(MathUtils.lerp(center.x,x,i/steps),MathUtils.lerp(center.z,z,i/steps),center.y);
        if (floor===null || Math.abs(floor-center.y)>.48) break;
      }
      if (i===steps) return new Vector3(x,y,z);
    }
  }

  // Walking rejects both buildings and water. Only an actual mapped water
  // polygon admits a swimmer. Keep islands and over-water buildings dry.
  waterAt(x:number,z:number) {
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

  footLevel(x:number,z:number,y?:number) {
    const floor=this.floor(x,z,y);
    return floor!==null && !this.atVehicle(x,z,floor) && this.fits(x,floor,z,0,pedestrian) ? floor : null;
  }

  walk([x,y,z]:Vec3,dx:number,dz:number,drop?:StepOff): Vec3 {
    const length=Math.hypot(dx,dz);
    if (!Number.isFinite(length) || length>3) return [x,y,z];
    // A running step can span a narrow corner even on a 50 ms frame.
    const n=Math.max(1,Math.ceil(length/.1));
    dx/=n; dz/=n;
    for (let i=0;i<n;i++) {
      const next=this.footLevel(x+dx,z+dz,y);
      // Match the authored indoor walk step. A terrain seam may rise or
      // fall by at most one tread per substep. Without the upper bound a
      // missing ramp can lift a pedestrian straight onto a bridge or roof.
      const blocked=next===null || next<y-.32 || next>y+.32;
      if (blocked && drop?.([x,y,z],[x+dx,y,z+dz])) return [x+dx,y,z+dz];
      if (next!==null && !blocked) { x+=dx; y=next; z+=dz; continue; }
      // The crossing preference deliberately bypasses static walls and
      // water gaps while retaining the current foot height. Keep it aligned
      // with BundWalk.move so both collision backends switch modes alike.
      if (this.passThrough) { x+=dx; z+=dz; continue; }
      const side=dx ? this.footLevel(x+dx,z,y) : null;
      if (side!==null && side>=y-.32 && side<=y+.32) { x+=dx; y=side; continue; }
      const front=dz ? this.footLevel(x,z+dz,y) : null;
      if (front===null || front<y-.32 || front>y+.32) break;
      z+=dz; y=front;
    }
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
