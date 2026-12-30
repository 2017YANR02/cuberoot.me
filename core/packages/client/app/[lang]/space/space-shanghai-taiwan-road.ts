import { ShapeUtils, Vector2 } from 'three';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// OpenStreetMap way 73898085, between Shitan Lane and Wufu Lane. The
// 0.29–1.23 m strips taper to the exported walls. The recessed yard on
// the south side crosses ShanghaiTerrain's 2.30 m street extension.
export function appendTaiwanRoad(roads: readonly ShanghaiRoad[], polygons: readonly ShanghaiPolygon[],
  positions: number[], uv: number[]) {
  const street = (id: number) => roads.find(r => r.id === id && !r.bridge && !r.layer && r.width === 4);
  const road = street(73898085), west = street(178436075), east = street(39841152);
  if (road?.points.length !== 3 || !west || !east) return;
  const [, [x,z], [endX,endZ]] = road.points;
  const length = Math.hypot(endX-x, endZ-z);
  if (Math.abs(length-87.502) > .002) return;
  const u = (endX-x)/length, v = (endZ-z)/length;
  const local = ([a,b]: [number,number]) => new Vector2((a-x)*u + (b-z)*v, (a-x)*v - (b-z)*u);
  const w = west.points.slice(0,3).map(local), e = east.points.slice(1,4).map(local);
  if (w.length !== 3 || e.length !== 3 || w[1].length() > .001 || e[1].distanceTo(new Vector2(length,0)) > .001 ||
      w[0].y < 10 || e[0].y < 10 || w[2].y > -10 || e[2].y > -10) return;
  // Intersect both sides with the actual skewed cross streets. Only the
  // short southwest facade extends into a lane, so clip it there.
  function cross(line: Vector2[], c: number, sign: number) {
    const d = line[c > 0 ? 0 : 2].clone().sub(line[1]);
    return new Vector2(line[1].x + c*d.x/d.y + sign*2*d.length()/Math.abs(d.y),c);
  }
  const cut = (a: Vector2, b: Vector2, c: number) => a.clone().lerp(b, (c-a.y)/(b.y-a.y));
  // Preserve the survey order, ring sizes and shared corners before using
  // vertex indices. The aliases below refer to the last two digits of each way.
  const required = [[1198843246,8],[1198843245,7],[1198843244,6],[1198843243,8],[1198843242,8],
    [1198843241,6],[1198843240,5],[1198893550,6],[1198893549,8],[1198893543,7],[1198893544,6],
    [1198893545,5],[1198893546,6],[1198893547,6]] as const;
  const lots = new Map<string, Vector2[]>(required.map(([id]) => ['way/'+id, []]));
  for (const p of polygons) {
    if (p.kind === 'building' && p.minHeight === 0 && !p.holes?.length && lots.has(p.id))
      lots.set(p.id,p.points.map(local));
  }
  const rings = [...lots.values()];
  if (rings.some((r,i) => r.length !== required[i][1])) return;
  const [n46,n45,n44,n43,n42,n41,n40,s50,s49,s43,s44,s45,s46,s47] = rings;
  if (![n46[0].equals(n45[1]), n45[0].equals(n44[3]), n44[4].equals(n43[1]), n43[0].equals(n42[1]),
    n42[0].equals(n41[1]), n41[0].equals(n40[3]), s50[4].equals(s49[5]), s49[4].equals(s43[1]),
    s43[5].equals(s44[0]), s44[1].equals(s45[0]), s45[1].equals(s46[0]), s46[1].equals(s47[0])].every(Boolean)) return;
  const rim = 4.3;
  if (s50[4].y >= -rim || s43[1].y >= -rim || s50[3].y <= -rim || s43[0].y <= -rim) return;
  const north = [cross(w,2,1), cross(w,rim,1), cut(n46[1],n46[2],rim), n46[1],n46[0],n45[0],n44[4],n43[0],n42[0],n41[0],n40[2],
    cut(n40[2],n40[1],rim), cross(e,rim,-1), cross(e,2,-1)];
  const offset = (q: Vector2) => q.x-cross(w,q.y,1).x;
  const t = offset(s50[2])/(offset(s50[2])-offset(s50[3]));
  if (!(t > 0 && t < 1)) return;
  const left = cut(s50[3],s50[4],-rim), right = cut(s43[0],s43[1],-rim);
  const south = [cross(w,-2,1), s50[2].clone().lerp(s50[3],t), s50[3],left,right,
    s43[0],s43[5],s44[1],s45[1],s46[1],s47[1],cut(s47[1],s47[2],-rim), cross(e,-rim,-1), cross(e,-2,-1)];
  const yard = [left,s50[4],s43[1],right];
  if ([...north,...south,...yard].some(q => !(q.x > 0 && q.x < length && Math.abs(q.y) >= 2 && Math.abs(q.y) < 5.4))) return;

  function point(q: Vector2, y: number) {
    positions.push(x + q.x*u + q.y*v, y, z + q.x*v - q.y*u);
    uv.push(0,0); // Keep the ordinary street finish and contact lighting.
  }
  function fill(ring: Vector2[], y: number) {
    for (const tri of ShapeUtils.triangulateShape(ring,[])) for (const i of tri) point(ring[i],y);
  }
  function edge(a: Vector2,b: Vector2,lo: number,hi: number) {
    point(a,lo); point(a,hi); point(b,hi);
    point(a,lo); point(b,hi); point(b,lo);
  }
  fill(north,-.64);
  fill(south,-.64);
  fill(yard,-.73);
  // Return the 9 cm step and close the 8 cm below the existing wall bases.
  edge(right,left,-.73,-.64);
  for (let i=1;i<yard.length;i++) edge(yard[i-1],yard[i],-.73,-.65);
  // Short vertical ends at the three open returns, just below the backing.
  edge(north[1],north[2],-1.01,-.64);
  edge(north[11],north[12],-1.01,-.64);
  edge(south[12],south[11],-1.01,-.64);
}
