import { MathUtils, Vector3 } from 'three';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { isShanghaiWalkway, shanghaiRoadWidth } from './space-shanghai-streets';
import { longteng, streetRise } from './space-xuhui-avenue';
import { local } from './space-xuhui-survey';
import { bankLots, bankStrips } from './space-shanghai-east-bank-ground';
import { inRegentBarrier } from './space-bund-regent-ground';
import type { Vec3 } from './space-state';

type Point = [number,number];
type Footprint = {width:number;length:number};
type Segment = { a: Point; b: Point; from: number; to: number; half: number; avenue: number; road: ShanghaiRoad };
type Surface = (x:number,z:number) => number;
type Lip = { a:Point; b:Point; from:number; to:number };
type Tile = { land: ShanghaiPolygon[]; streets: Segment[]; paving?: Surface[]; edges?: Lip[] };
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
  passThrough = false;

  constructor(readonly roads: ShanghaiRoad[], private heights: number[][], readonly polygons: ShanghaiPolygon[]) {}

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
    for (const p of this.polygons) {
      if (p.kind==='green' || (p.minHeight ?? 0)>2.1 || (p.height ?? 10)<.4) continue;
      add(p.points,0,tile=>tile.land.push(p));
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
    this.roads.forEach((road,r)=>{
      const half=shanghaiRoadWidth(road)/2;
      const avenue=longteng.findIndex(ids=>(ids as readonly number[]).includes(road.id ?? -1));
      for (let i=1;i<road.points.length;i++) {
        const segment={a:road.points[i-1],b:road.points[i],half,avenue,road,from:this.heights[r][i-1],to:this.heights[r][i]};
        add([segment.a,segment.b],half+3,tile=>tile.streets.push(segment));
      }
    });
  }

  // Pick a connected deck at stacked roads. At street level a viaduct
  // overhead must never lift the traveller onto its carriageway.
  floor(x:number,z:number,previous?:number): number | null {
    if (!this.ready) this.index();
    const tile=this.tiles.get(key(cell(x),cell(z)));
    let level = -.73, score = Infinity;
    for (const area of [tile,this.wide]) {
      if (!area) continue;
      for (const {a,b,from,to,half,avenue} of area.streets) {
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
        if (inside(p,x,z)) return this.passThrough ? -.46 : null;
      }
    }
    return level;
  }

  // A high viewpoint may be above a roof or the river. Only launch needs
  // a search for dry ground. Switching modes on a valid surface stays put.
  land(eye:Vector3,previous?:number) {
    const {x,z}=eye;
    const y=this.floor(x,z,previous);
    if (y!==null) return new Vector3(x,y,z);
    return this.nearby(x,z,740) ?? new Vector3(x,-.73,z);
  }

  private nearby(x:number,z:number,range:number) {
    for (let r=.6;r<range;r*=1.24) for (let i=0;i<32;i++) {
      const a=i*Math.PI/16, u=x+r*Math.cos(a), v=z+r*Math.sin(a);
      const floor=this.floor(u,v);
      if (floor!==null) return new Vector3(u,floor,v);
    }
  }

  fits(x:number,y:number,z:number,yaw:number,size:Footprint) {
    return this.passThrough || y>=1.4 || !inRegentBarrier(x,z,yaw,size.width/2,size.length/2);
  }

  // The nearest walkable point to a room can be a terrace facing a wall.
  // Only relocate an invalid start. Once moving, steering is always free.
  vehicleStart(eye:Vector3,heading:Vector3,previous?:number,size?:Footprint) {
    const {x,z}=eye;
    const level=this.floor(x,z,previous);
    const yaw=Math.atan2(-heading.x,-heading.z);
    if (level!==null && (!size || this.fits(x,level,z,yaw,size))) return {position:new Vector3(x,level,z),yaw};

    const clear=(p:Vector3,angle:number) => [0,1,2,4,6].every(d => {
      const u=p.x-d*Math.sin(angle), v=p.z-d*Math.cos(angle);
      return this.floor(u,v,p.y)!==null && (!size || this.fits(u,p.y,v,angle,size));
    });
    // Waterline camera shots can start just beyond the railing. Reuse the
    // walking landing on the same quay instead of jumping to a distant road.
    const tile=this.tiles.get(key(cell(x),cell(z)));
    if (eye.y<8 && previous===undefined && tile?.paving &&
        [tile,this.wide].some(area=>area.land.some(p=>p.kind==='water' && inside(p,x,z)))) {
      const near=this.nearby(x,z,14);
      if (near && paved(this.tiles.get(key(cell(near.x),cell(near.z))),near.x,near.z)===near.y &&
          clear(near,yaw)) return {position:near,yaw};
    }
    let best=cellSize, start:{position:Vector3;yaw:number}|undefined;
    for (let i=cell(x)-1;i<=cell(x)+1;i++) for (let j=cell(z)-1;j<=cell(z)+1;j++) {
      for (const {a,b,road,half,from,to} of this.tiles.get(key(i,j))?.streets ?? []) {
        if (road.bridge || road.layer || isShanghaiWalkway(road) || road.kind==='service' ||
            road.kind?.startsWith('motorway') || Math.max(from,to)>1) continue;
        const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
        if (length<.1) continue;
        const t=project(x,z,a,dx,dz);
        const sign=road.oneway || (dx*heading.x+dz*heading.z>=0 ? 1 : -1);
        const offset=road.oneway ? 0 : sign*Math.min(half*.45,1.7)/length;
        const u=a[0]+t*dx-dz*offset, v=a[1]+t*dz+dx*offset;
        const distance=Math.hypot(u-x,v-z);
        if (distance>=best) continue;
        const y=this.floor(u,v,MathUtils.lerp(from,to,t));
        if (y===null) continue;
        const p=new Vector3(u,y,v), angle=Math.atan2(-sign*dx,-sign*dz);
        if (!clear(p,angle)) continue;
        start={position:p,yaw:angle};
        best=distance;
      }
    }
    if (start) return start;

    const position=this.land(eye,previous);
    const open=[yaw,yaw+Math.PI/2,yaw-Math.PI/2,yaw+Math.PI].find(angle=>clear(position,angle));
    return {position,yaw:open ?? yaw};
  }

  walk([x,y,z]:Vec3,dx:number,dz:number): Vec3 {
    const next=this.floor(x+dx,z+dz,y);
    if (next!==null) return [x+dx,next,z+dz];
    const side=dx ? this.floor(x+dx,z,y) : null;
    if (side!==null) return [x+dx,side,z];
    const front=dz ? this.floor(x,z+dz,y) : null;
    return front===null ? [x,y,z] : [x,front,z+dz];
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
