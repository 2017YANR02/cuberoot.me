import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { shiyanHall, shiyanKey, shiyanMap, shiyanTop, shiyanWay } from './space-shanghai-huabin-homes-yt-school-plan';

// South of Longrui Road. The source map repeats the same rectangle at
// all three positions. The two inner blocks have a separate return wing.
// Roof survey, credits and estimates: design/space/references/huabin-homes.md
export const huabinYingtaiSouthKey = 'huabinYingtaiSouth';
export const huabinYingtaiRiverKey = 'huabinYingtaiRiver';

function tower(way: number, form: 'slab' | 'elbow' | 'stepped' | 'river', x: number, z: number, degrees: number, floors: number,
  pitch: number, outline: Plan) {
  const angle = -degrees*Math.PI/180, c = Math.cos(angle), s = Math.sin(angle);
  const ring = outline.map(([u,v]): Point => [x+c*u-s*v,z+s*u+c*v]);
  const door = { edge: form==='slab' ? 4 : 2, x: form==='elbow' ? -2.417 : form==='river' ? -.526 : 0 };
  return { way, form, x, z, angle, floors, pitch, height: 3.23+(floors-1)*pitch, ring, door };
}
export type YingtaiTower = ReturnType<typeof tower>;

export const yingtaiApronWidth = 1.036;
export const yingtaiLanding = yingtaiApronWidth+2.592;
export const yingtaiPorch = { width:4.37, depth:.472, soffit:2.698 };
export const yingtaiLandingHalfWidth = (yingtaiPorch.width+.563)/2;
export const yingtaiWindow = { service:.256, bay:.459, rail:.557, corner:.446 };
export const yingtaiBalcony = { x:3.41, half:1.349, rail:.817 };
export function yingtaiDoor(b: YingtaiTower, u: number, depth: number): Point {
  const i = b.door.edge, [x,z] = b.ring[i], [a,c] = b.ring[i+1];
  const w = Math.hypot(x-a,z-c), dx = (x-a)/w, dz = (z-c)/w;
  return [(x+a)/2+(b.door.x+u)*dx-depth*dz,(z+c)/2+(b.door.x+u)*dz+depth*dx];
}

// Widths from the Longrui street panorama and the west aerial view.
// The stairwell rises one window above the two lower corner bays.
export const yingtaiStair = { half:4.35, front:-8.2, rise:3.141 };
const { half,front }=yingtaiStair;
const wing=7.73;
export const yingtaiSouth = [
  tower(1302204215,'slab',-4804.1,12535.8,45.3,33,2.8,[
    [-17.3,-5.7],[-wing,-5.7],[-wing,-4.1],[-half,-4.1],[-half,front],[half,front],
    [half,-4.1],[wing,-4.1],[wing,-5.7],[17.3,-5.7],[17.3,3.7],[10.1,3.7],
    [10.1,7.4],[-8.3,7.4],[-8.3,3.7],[-17.3,3.7],
  ]),
  tower(1302204211,'elbow',-4746.4,12536.4,47,18,2.88,[
    [-11.5,-14.2],[-.7,-14.2],[-.7,-2.2],[14.3,-2.2],[14.3,9.8],
    [-9.3,9.8],[-9.3,2.1],[-7.1,2.1],[-7.1,-1.9],[-11.5,-1.9],
  ]),
  tower(1302204212,'stepped',-4723.4,12596.2,45.4,28,2.84,[
    [-11.2,-15.9],[-.9,-15.9],[-.9,-3.2],[6.6,-3.2],[6.6,-.2],[14.5,-.2],
    [14.5,11.9],[10.1,11.9],[10.1,9.8],[3,9.8],[3,11.5],[-5.4,11.5],
    [-5.4,8.2],[-9.5,8.2],[-9.5,1.4],[-6.5,1.4],[-6.5,-1.6],[-11.2,-1.6],
  ]),
];

// The Longteng row shares a projecting centre bay. Keep the slight
// change of bearing measured on each roof (460336, 460334, 460333).
const riverOutline: Plan = [
  [-16.7,-3.8],[-11.3,-3.8],[-11.3,-7.3],[7.9,-7.3],[7.9,-3.8],[17.4,-3.8],[17.4,6],[-16.7,6],
];
export const yingtaiRiver = [
  tower(1302204210,'river',-4678.5,12480,43.16,18,2.96,riverOutline),
  tower(1302204209,'river',-4665.9,12535.1,43.2,18,2.96,riverOutline),
  tower(1302204208,'river',-4652.5,12584,43.62,18,2.96,riverOutline),
];

const sitesByWay = new Map<string,{ key: string; b: YingtaiTower }>();
for (const b of yingtaiSouth) sitesByWay.set('way/'+b.way,{key:huabinYingtaiSouthKey,b});
for (const b of yingtaiRiver) sitesByWay.set('way/'+b.way,{key:huabinYingtaiRiverKey,b});

// Follow the first two floors, leaving the bare stair returns at their
// original line. The pedestrian square projects 22.6 cm onto these
// diagonal walls. Stop the collision face a little inside the thin
// guards to keep the narrow strip of apron between them walkable.
function walkingWall({form,ring}:YingtaiTower):Plan {
  const {service,rail}=yingtaiWindow, bay=rail-.17;
  function offset(i:number,w:number) {
    if (form==='river') return i===1 || i===3 ? service : bay;
    if (form==='slab') {
      if ([0,8,10,12,14].includes(i)) return bay;
      return [2,6,11,13].includes(i) ? service : 0;
    }
    if (i===0) return bay;
    if (i===2) return form==='stepped' ? 0 : service;
    return w<3.5 ? 0 : w<5.73 ? service : bay;
  }
  // The plans are orthogonal. Each mitre is the sum of the two
  // neighbouring wall offsets, including at the re-entrant corners.
  const out=ring.map(([x,z],i):Point=>{
    const [u,v]=ring[(i+1)%ring.length], w=Math.hypot(u-x,v-z),d=offset(i,w)/w;
    return [d*(v-z),d*(x-u)];
  });
  return ring.map(([x,z],i):Point=>{
    const [dx,dz]=out[(i+ring.length-1)%ring.length];
    return [x+dx+out[i][0],z+dz+out[i][1]];
  });
}
// Only the entrance projects into the centre of the approach path.
// Its canopy is high enough to walk under right up to the two doors.
export function yingtaiDoorFronts(sites:ReadonlySet<string>): ShanghaiPolygon[] {
  const doors:ShanghaiPolygon[]=[];
  const {width,depth,soffit}=yingtaiPorch;
  for (const {key,b} of sitesByWay.values()) if (sites.has(key)) {
    const e=width/2;
    const p=[yingtaiDoor(b,-e,0),yingtaiDoor(b,e,0),yingtaiDoor(b,e,depth),yingtaiDoor(b,-e,depth)];
    doors.push({id:key+'/porch/'+b.way,kind:'building',points:[...p,p[0]],height:soffit});
    if (b.form==='river') {
      const {x,half,rail}=yingtaiBalcony;
      const l=x-half-b.door.x-.08,r=x+half-b.door.x+.08,d=rail-.128;
      const rim=[yingtaiDoor(b,l,0),yingtaiDoor(b,r,0),yingtaiDoor(b,r,d),yingtaiDoor(b,l,d)];
      doors.push({id:key+'/guard/'+b.way,kind:'building',points:[...rim,rim[0]],height:b.height});
    }
  }
  return doors;
}
export function huabinYingtaiSouthLand(p: ShanghaiPolygon, sites: ReadonlySet<string>): ShanghaiPolygon {
  if (p.id==='way/'+shiyanWay && sites.has(shiyanKey))
    return { ...p,height:shiyanTop,points:shiyanMap([...shiyanHall,shiyanHall[0]]) };
  const t = sitesByWay.get(p.id);
  if (!t || !sites.has(t.key)) return p;
  const wall=walkingWall(t.b);
  return { ...p, height:t.b.height, points:[...wall,wall[0]] };
}
