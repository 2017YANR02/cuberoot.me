import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// The rows step down towards Lujiabang Road. Street view 09000300122101061432022607I
// shows that 1286965417 is a tall slab even though the two overlapping 2020
// footprints report 28.3 and 71.6 m. Keep the uncertainty in the survey notes.
export type SouthSlab = {
  key: string; way: number; at: Point; top: number; storeys: number;
  entry: number; roofEdge: number; brick: number; move?: Point;
};
export const eastSlabs: SouthSlab[] = [
  // Move both the south-west edge and its collision outline off 900603894.
  { key:'dongjiaduHaichaoNorth', way:1286965417, at:[-333.6,4535.5], top:74.66,
    storeys:24, entry:0, roofEdge:2, brick:0x997867, move:[1.5,-1.5] },
  { key:'dongjiaduHaichaoEast', way:1286965416, at:[-312.9,4611], top:80.78,
    storeys:26, entry:5, roofEdge:5, brick:0xa28370 },
  { key:'dongjiaduHaichaoCourt', way:1286965415, at:[-378.2,4683.2], top:83.84,
    storeys:27, entry:1, roofEdge:5, brick:0x9b7b66 },
  { key:'dongjiaduHaichaoSouth', way:765568187, at:[-431.5,4735.3], top:82.35,
    storeys:27, entry:4, roofEdge:2, brick:0xa58874 },
];
export function haichaoOutline(p: Plan, house: SouthSlab): Plan {
  const offset=house.move;
  return offset ? p.map(([x,z])=>[x+offset[0],z+offset[1]]) : p;
}

// Joints of the retail podium follow the original building outline.
export const haichaoCorner = {
  key:'dongjiaduHaichaoExchange', tower:289658165, base:1515071115, podium:17.29, crown:102.6,
};
// Heights approximate the 2020 roof clusters (83 m and 100 m).
// The original 12 m northern outline only reached the retail floors.
export type HaichaoWing = {
  key:string; way:number; at:Point; top:number; rows:number; entry:number;
  principal:number[]; ends:number[]; shops:number[];
};
export const haichaoCourt:HaichaoWing[]=[
  {key:'dongjiaduLujiabangWing',way:289659612,at:[-441.36,4509.5],top:83.34,
    rows:21,entry:1,principal:[2,0],ends:[3,10],shops:[0,1,2,3,10]},
  {key:'dongjiaduHaichaoWing',way:289659610,at:[-444.34,4581.35],top:101.7,
    rows:27,entry:9,principal:[8,10],ends:[7,3,9],shops:[7,8,9]},
];
// The short west-facing block is close in the street panoramas.
// Its silhouette fits 13 floors better than the 77 m remote estimate.
export type HaichaoBlock = {
  key:string; way:number; at:Point; rows:number; top:number; tone:number;
  entry:number; primary:number; school?:boolean; market?:boolean;
};
export const haichaoSouth:HaichaoBlock[]=[
  {key:'dongjiaduHaichaoShop',way:765568191,at:[-508,4670],rows:0,top:8.75,
    tone:0x555454,entry:2,primary:2,market:true},
  {key:'dongjiaduHaichaoFlats',way:1515071108,at:[-472,4646],rows:16,top:50.42,
    tone:0x967765,entry:41,primary:39},
  {key:'dongjiaduHaichaoWalk',way:1515071107,at:[-503,4704],rows:13,top:41.34,
    tone:0x9d7c69,entry:25,primary:27},
  {key:'dongjiaduHaichaoSchool',way:1515071106,at:[-506,4770],rows:14,top:53.12,
    tone:0x94725f,entry:32,primary:32,school:true},
];
// Street photographs show a continuous rounded corner. OSM records just
// its long chord. Use the same tangent arc in the podium, roof and walk index.
export const zhongfuCorner=289659612;
export const zhongfuBays=10;
export function zhongfuArc([x,z]:Point, [u,v]:Point) {
  const dx=x-u, dz=z-v, chord=Math.hypot(dx,dz), half=.712;
  const radius=chord/(2*Math.sin(half)), inset=radius*Math.cos(half);
  const point=(t:number, offset=0):Point => {
    const along=Math.sin(t*half)*(radius+offset)/chord;
    const outward=(Math.cos(t*half)*(radius+offset)-inset)/chord;
    return [(x+u)/2+dx*along-dz*outward,(z+v)/2+dz*along+dx*outward];
  };
  return {point, width:2*half*radius};
}
export function zhongfuOutline(ring:Plan):Plan {
  const { point }=zhongfuArc(ring[1],ring[2]);
  return [...ring.slice(0,2),...Array.from({length:zhongfuBays-1},(_,j)=>point(1-2*(j+1)/zhongfuBays)),
    ...ring.slice(2)];
}
// Four separate cross-shaped wings. The 2020 roof returns overlap in
// pairs. Keep their measured ground rings and use the same height for
// skyline, rooftop service core and the upper bound of the flight test.
export const westCross = [
  {key:'dongjiaduHaichaoWestA',way:1515071111,at:[-552.36,4610.68],rows:24,top:73.73},
  {key:'dongjiaduHaichaoWestB',way:1515071112,at:[-576.56,4635.06],rows:25,top:76.73},
  {key:'dongjiaduHaichaoWestC',way:1515071113,at:[-574.35,4697.38],rows:25,top:77.54},
  {key:'dongjiaduHaichaoWestD',way:1515071114,at:[-598.26,4721.16],rows:26,top:80.52},
] satisfies {key:string;way:number;at:Point;rows:number;top:number}[];
// Six levels of flats above the shopfronts on Guohuo Road. The west
// building steps forward twice at the corner with Puyu East Road.
export const guohuoRows = [
  {key:'dongjiaduGuohuoCorner',way:1435272421,at:[-682.54,4724.60],top:21.91},
  {key:'dongjiaduGuohuoMarket',way:1435272420,at:[-639.46,4729.58],top:21.66},
] satisfies {key:string; way:number; at:Point; top:number}[];
// The two rows flanking the service lane on Puyu East Road. The two small
// retail aprons do not extend up the gable wall. The footprint used for
// the ground floor meets the same landing the steps reach in the mesh.
export const haixiRows = [
  { key:'dongjiaduHaixiMarket', way:987283656, at:[-679.75,4661.2], top:20.5, shops:3.21 },
  { key:'dongjiaduHaixiStores', way:987283657, at:[-681.38,4692.2], top:20.28, shops:2.97 },
  { key:'dongjiaduHaixiEast', way:987283659, at:[-630.5,4665.18], top:19.94, shops:0 },
  { key:'dongjiaduHaixiLane', way:987283662, at:[-634.15,4696], top:19.96, shops:0 },
] satisfies { key:string; way:number; at:Point; top:number; shops:number }[];

export function haixiFront(p:Plan,depth:number) {
  if(p.length!==4 || p[0][0]<p[2][0] || p[2][1]<p[3][1]) throw Error('Check Haixi shop gables');
  const [a,b]=[p[2],p[3]], span=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const ux=(a[0]-b[0])/span, uz=(a[1]-b[1])/span;
  const point=(u:number,v:number):Point=>[(a[0]+b[0])/2+u*ux-v*uz,(a[1]+b[1])/2+u*uz+v*ux];
  const w=span/2-.26;
  const apron=(inner:number,outer:number): Plan=>[point(w,inner),point(w,outer),point(-w,outer),point(-w,inner)];
  const step=(i:number)=>({points:apron(depth-.02,depth+1.53-i*.344),y:.139*(i+1)});
  const plinth=apron(-.21,depth);
  return { width:w*2, plinth, steps:[0,1,2].map(step),
    ground:[p[0],p[1],a,point(w,0),plinth[1],plinth[2],point(-w,0),b] };
}
const haixiById = new Map(haixiRows.map(h=>['way/'+h.way,h]));
const wings=new Map([...haichaoCourt,...haichaoSouth,...westCross,...guohuoRows].map(h=>['way/'+h.way,h]));
const ownership = new Map(eastSlabs.map(h=>['way/'+h.way,h]));
export function fitHaichaoGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  const stairs: {points:Plan; y:number}[]=[];
  for (let i=0;i<ground.length;i++) {
    const p=ground[i], h=ownership.get(p.id), wing=wings.get(p.id);
    const row=haixiById.get(p.id);
    if (row && keys.has(row.key)) {
      const front=row.shops ? haixiFront(p.points.slice(0,4).reverse(),row.shops) : null;
      if(front) stairs.push(...front.steps);
      ground[i]={...p,height:row.top,points:front?.ground??p.points};
    } else if (wing && keys.has(wing.key)) {
      ground[i]={...p,height:wing.top,points:wing.way===zhongfuCorner ? zhongfuOutline(p.points) : p.points};
    } else if (keys.has(haichaoCorner.key) && p.id === 'way/'+haichaoCorner.tower) {
      ground[i]={...p,height:haichaoCorner.crown};
    } else if (keys.has(haichaoCorner.key) && p.id === 'way/'+haichaoCorner.base) {
      ground[i]={...p,height:haichaoCorner.podium};
    } else if (h && keys.has(h.key)) {
      ground[i]={...p, height:h.top, points:haichaoOutline(p.points,h)};
    }
  }
  return stairs;
}
