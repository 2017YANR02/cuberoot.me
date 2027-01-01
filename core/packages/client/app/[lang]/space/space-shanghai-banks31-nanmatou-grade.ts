import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number,number];

export const nanpuLanes = [
  { way:730934055, pre:1138563581, ride:false, cut:74, old:'nanmatouTwinLegacyWalk', raised:'nanmatouTwinRaisedWalk', trunk:'nanmatouTwinWalk' },
  { way:914661635, pre:627591422, ride:true, cut:10, old:'nanmatouTwinLegacyRide', raised:'nanmatouTwinRaisedRide', trunk:'nanmatouTwinRide' },
] as const;
type Lane = typeof nanpuLanes[number];
export const nanpuRaised = (key:string) => nanpuLanes.some(lane=>lane.raised===key);
export const nanpuNorth = (lane:Lane, start:number) => lane.ride ? start<lane.cut : start>=lane.cut;

// A replacement road carries the original nodes for the bridge graph. This
// keeps the elevations of streets outside the four edited ways bit-for-bit
// identical, including the far landing of each elevated greenway.
type Adjustment = { original:ShanghaiRoad; levels:number[]; depths?:Map<Point,number> };
const adjustment=Symbol('nanpu-ramp');
type Road = ShanghaiRoad & { [adjustment]?:Adjustment };
export const nanpuAdjustment = (road:Road)=>road[adjustment];

const distance = (p:Point,q:Point) => Math.hypot(q[0]-p[0],q[1]-p[1]);
const lerp = (a:Point,b:Point,t:number):Point => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const eq = (p:Point|undefined,x:number,z:number)=>p?.[0]===x && p[1]===z;
// Leave a 3.5 m straight landing after the sharp bend. The rear wheel
// clears the previous turn before entering the narrow ramp envelope.
const start = -Math.hypot(13.7,38.3)-Math.hypot(.5,13.5)+3.5;
const endFill = 0;
// Station 0 is the old OSM join. Start after the bend on the red path and
// at the corresponding distance on the cycle track. Ease in over 7 m,
// clear service road 1518639308, then ease back into the actual 4.5%
// deck grade. Integration fixes both the end height and the end slope.
// The vertical curve and girder depths are estimates, not survey data.
function profile(end:number) {
  const run=.065, a=start+7, b=23, c=34, d=end-16;
  const mid=(end*.045-run*(3.5+b-a+(c-b)/2)-.045*8)/((c-b)/2+d-c+8);
  if(mid<0 || mid>.012) throw Error('Unachievable Nanpu north grade');
  const curve=[[start,0],[a,run],[b,run],[c,mid],[d,mid],[end,.045]];
  function elevation(s:number) {
    let y=-.64;
    for(let i=1;i<curve.length;i++) {
      const [x,g]=curve[i-1], [z,h]=curve[i], ds=Math.min(s,z)-x;
      if(ds>0) y+=ds*(g+.5*ds*(h-g)/(z-x));
    }
    return y;
  }
  return {elevation,knots:[a,b,c,d]};
}

// The two lanes are evaluated in the same north-to-south direction.
// Keep every source vertex. Only subdivide the modified part of each
// road, and terminate exactly on a vertex of the retained southern mesh.
export function nanpuRamp(roads:ShanghaiRoad[],lane:Lane) {
  const {way,pre,ride,cut}=lane;
  const road=roads.find(r=>r.id===way), approach=roads.find(r=>r.id===pre);
  const kind=ride?'cycleway':'footway';
  if(!road?.bridge || !approach || approach.bridge || road.kind!==kind || approach.kind!==kind ||
      road.width!==2 || approach.width!==2 || road.layer!==1 ||
      road.points.length!==(ride?63:89) || approach.points.length!==(ride?71:11)) return;
  const path=road.points, flat=approach.points;
  const [tip,turn,outer]=ride?flat.slice(-3).reverse():flat;
  const north=ride?path.slice(0,cut+1):path.slice(cut).reverse();
  if(distance(tip,north[0])!==0) return;
  if(ride ? !eq(tip,462.3,5154.2)||!eq(turn,482.1,5119.7)||!eq(outer,495.9,5088.8)||!eq(path[cut],448.6,5264.4)
          : !eq(tip,460.1,5153.7)||!eq(turn,473.8,5115.4)||!eq(outer,473.3,5101.9)||!eq(path[cut],445.5,5264.1)) return;
  const bend=-distance(turn,tip);
  const toe=lerp(turn,outer,(bend-start)/distance(turn,outer));
  const raw=[toe,turn,...north];
  const stations=[start,bend,0];
  for(let i=3;i<raw.length;i++)stations.push(stations[i-1]+distance(raw[i-1],raw[i]));
  const end=stations[stations.length-1];
  if(end<119.7 || end>119.8) return;
  const {elevation,knots}=profile(end);
  const supports=ride?[10.6,40.6,63.6,86.6]:[10.6,40.6,63.6,86.6,117.2];
  const marks=[...knots,start+3.5,end-5.2,...supports].sort((a,b)=>a-b);
  const rows:{at:number; p:Point; y:number; depth:number; support:boolean}[]=[];
  const add=(at:number,p:Point)=>{
    const y=elevation(at);
    const depth=at<endFill ? y+1.063 : .568+(1.6-.568)*Math.max(0,1-(end-at)/5.2);
    rows.push({at,p,y,depth,support:supports.includes(at)});
  };
  add(start,toe);
  for(let i=1;i<raw.length;i++) {
    const a=stations[i-1], b=stations[i];
    let s=a;
    for(const last of [...marks.filter(v=>a<v&&v<b),b]) {
      const count=Math.ceil((last-s)/5.2);
      for(let j=1;j<=count;j++) {
        const at=j===count ? last : s+(last-s)*j/count;
        add(at,at===b?raw[i]:lerp(raw[i-1],raw[i],(at-a)/(b-a)));
      }
      s=last;
    }
  }
  return {lane,rows,road,approach,end,endFill,outer,
    next:path[ride?cut+1:cut-1],previous:outer};
}
export type NanpuRamp = NonNullable<ReturnType<typeof nanpuRamp>>;

// The dirt embankment at the toe is represented by the actual depth
// of each sloped slab, not by a building polygon across the entrances.
// Only the exposed columns are independent vertical obstacles.
export function nanpuColumns(ramp:NanpuRamp):ShanghaiPolygon[] {
  return ramp.rows.filter(row=>row.support).map(({at,p:[x,z],y,depth})=>{
    const d=.528;
    return {id:ramp.lane.raised+'/'+at,kind:'building',minHeight:0,height:y-depth+.65,
      points:[[x-d,z-d],[x+d,z-d],[x+d,z+d],[x-d,z+d]]};
  });
}

export function connectNanpuRoads(roads:ShanghaiRoad[],levels:number[][],ramps:NanpuRamp[]) {
  const next:Road[]=roads.slice();
  for(const [index,{road,approach,rows,lane:{ride,cut},endFill}] of ramps.entries()) {
    const lane=roads.indexOf(road), flat=roads.indexOf(approach);
    if(lane<0 || flat<0) return;
    const old=levels[index],join=rows[rows.length-1];
    if(!old || Math.abs(old[cut]-join.y)>1e-7)return;
    const ordered=ride?rows:rows.slice().reverse();
    const depths=new Map<Point,number>();
    for(let i=1;i<ordered.length;i++) {
      const a=ordered[i-1],b=ordered[i];
      if(distance(a.p,b.p)<.1) return;
      // Carry the full earth face under the ramp, and include the 14 mm
      // soffit crossbar at the deepest point of each open section.
      const max=Math.max(a.at,b.at)<=endFill ? Math.max(a.y,b.y)+1.063 : Math.max(a.depth,b.depth)+.014;
      depths.set(a.p,max);
    }
    function replace<T>(prior:T[],north:T[]) {
      return ride ? [...north,...prior.slice(cut+1)] : [...prior.slice(0,cut),...north];
    }
    const points=replace(road.points,ordered.map(p=>p.p));
    const grade=replace(old,ordered.map(p=>p.y));
    next[lane]={...road,points,[adjustment]:{original:road,levels:grade,depths}};
    const foot=ride ? [...approach.points.slice(0,-2),rows[0].p] : [rows[0].p,...approach.points.slice(2)];
    next[flat]={...approach,points:foot,[adjustment]:{original:approach,levels:foot.map(()=>-.64)}};
  }
  return next;
}
