import { SHANGHAI_BRIDGES, type ShanghaiRoad } from './space-shanghai-bridges';
import { localFace, type Point } from './space-shanghai-block';
import { northJunction, southJunction, waibaiduApproaches, waibaiduDeck, waibaiduLevel } from './space-bund-waibaidu-grade';
import type { Vec3 } from './space-state';

const spec = SHANGHAI_BRIDGES.waibaidu;
const axis = localFace(0, 0, -spec.angle);
const dist = (a:Point,b:Point) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const same = (a:Point,b:Point) => a[0]===b[0] && a[1]===b[1];
export type Section = (side:number,up?:number)=>Vec3;
export type SectionAt = (run:number)=>Section;
type Meeting = { at: Point; radius:number; rim:Vec3[]; height:number };

// Keep the two graded junction fans and inclined road edges identical for the
// authored pavement and the traffic tyres. Coordinates are local to the bridge.
export function waibaiduSurface(roads: ShanghaiRoad[]) {
  const sections = [];
  const crossings: Meeting[] = [
    {at:northJunction,radius:8.714,rim:[],height:2.64},
    {at:southJunction,radius:4.03,rim:[],height:2.167},
  ];

  for(const road of roads) {
    if(road.id===undefined || !waibaiduApproaches.has(road.id))continue;
    const main=road.id===144968539 || road.id===144960887;
    const centre=road.points;
    const level=(p:Point)=>waibaiduLevel(road,p)??-.64;
    const edge=(a:Point,b:Point):Point => [(a[1]-b[1])/dist(a,b),(b[0]-a[0])/dist(a,b)];
    const cross=(j:number):Point => {
      if(j===0)return edge(centre[0],centre[1]);
      if(j===centre.length-1)return edge(centre[j-1],centre[j]);
      const p=edge(centre[j-1],centre[j]),q=edge(centre[j],centre[j+1]);
      const scale=1+p[0]*q[0]+p[1]*q[1];
      return [(p[0]+q[0])/scale,(p[1]+q[1])/scale];
    };
    const point=(j:number):Section => {
      const p=centre[j],y=level(p);
      if(main && y===waibaiduDeck) {
        const end=road.id===144968539?-1:1;
        return (u,h=0)=>axis(u,y+h,end*(spec.span+.88));
      }
      const [x,z]=cross(j);
      return (u,h=0)=>[p[0]-spec.x+x*u,y+h,p[1]-spec.z+z*u];
    };

    for(let i=1;i<centre.length;i++) {
      const p=centre[i-1],q=centre[i];
      if(level(p)===-.64 && level(q)===-.64)continue;
      const left=crossings.find(c=>same(c.at,p)), right=crossings.find(c=>same(c.at,q));
      const len=dist(p,q),begin=left?.radius??0,end=len-(right?.radius??0);
      const start=point(i-1),stop=point(i);
      const at:SectionAt = (d)=>(u,h=0)=>{
        const a=start(u,h),b=stop(u,h);
        return [a[0]+(b[0]-a[0])*d/len, a[1]+(b[1]-a[1])*d/len, a[2]+(b[2]-a[2])*d/len];
      };
      const a=at(begin),b=at(end);
      const width=road.width/2;
      const groundA = level(p) === -.64, groundB = level(q) === -.64;
      const levelA = groundA ? .014 : .002, levelB = groundB ? .014 : .002;
      left?.rim.push(a(-width,.002),a(width,.002));
      right?.rim.push(b(-width,.002),b(width,.002));
      sections.push({road, main, i, left, right, begin, end, at, a, b, width, levelA, levelB, groundA, groundB});
    }
  }
  const fans = crossings.map(c => {
    const [x,z]=[c.at[0]-spec.x,c.at[1]-spec.z];
    const rim=c.rim.sort((a,b)=>Math.atan2(a[2]-z,a[0]-x)-Math.atan2(b[2]-z,b[0]-x));
    return { centre: [x, c.height+.002, z] as Vec3, rim };
  });
  return { sections, fans };
}
