import type { Point, Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { BridgeRoadSegment } from './space-shanghai-bridge-roam';
import { offsetPoint } from './space-shanghai-plan-path';
import { northPark, parkPaths } from './space-shanghai-botanic-north-plan';
import { segmentDistance } from './space-xuhui-survey';

// The pale, meandering canopy walk between the glasshouses and the
// Mediterranean garden. The horizontal alignment and grades are estimates.
// Keep transport, supports, tree clearances and the mesh on the same line.
const controls: Plan = [
  [710.9,344.04],[713,339],[718,333],[723,331],[733,332],[738,329],
  [740,319],[744,314],[751,315],[759,319],[768,319],[774,315],[778,307],
  [784,303],[792,303],[796,299],[795,294],[789,289],[782,289],[775,295],
  [773,303],[769,307],[763,307],[755,305],[751,300],[751,291],[754,285],
  [761,281],[779,280],[786,277],[790,271],[789,263],[784,259],[777,260],
  [771,266],[765,271],[759,272],[753,269],[750,264],[751,258],[756,254],
  [762,253],[773,255],[785,253],[793,255],[802,262],[807,272],[809,280],
  [813,286],[825,292],[832,299],[834,310],[837,322],[844,328],[852,328],
  [860,324],[871,311],[880,306],[891,307],[898,314],[902,324],[909,332],
  [920,338],[941.5,341.03],
];

function rounded(line: Plan) {
  const smooth:Plan=[line[0]];
  for (let i=1; i<line.length; i++) {
    const [x,z]=line[i-1], [u,v]=line[i];
    smooth.push([.75*x+.25*u,.75*z+.25*v],[.25*x+.75*u,.25*z+.75*v]);
  }
  smooth.push(line[line.length-1]);
  return smooth;
}

const width=3.45, line=rounded(rounded(controls));
const distance=[0];
for (let i=1;i<line.length;i++) {
  const [x,z]=line[i-1], [u,v]=line[i];
  distance.push(distance[i-1]+Math.hypot(x-u,z-v));
}

// Start with level landings. Ease the two ramps into the outlook. Use
// accumulated metres so the tangent is continuous across changes in pitch.
function ramp(x:number) {
  const end=141, ease=13, s=Math.max(0,x-2.2);
  if (s<ease) return .5*s*s/ease;
  if (s<=end-ease) return s-ease*.5;
  if (s<end) return end-ease-.5*(end-s)**2/ease;
  return end-ease;
}
export const galleryLine=line.map((p,i)=>{
  const at=distance[i], d=Math.min(at,distance[distance.length-1]-at);
  return { p, at, y:-.598+.084*ramp(d), left:offsetPoint(line,i,-width/2), right:offsetPoint(line,i,width/2) };
});
export const gallerySpans:BridgeRoadSegment[]=galleryLine.slice(1).map((p,i)=>({
  id:'botanic-gallery-'+i, a:northPark(galleryLine[i].p), b:northPark(p.p),
  from:galleryLine[i].y, to:p.y, access:'walk', width, depth:.415,
}));

// A single column with a flared head sits clear of the lower paths.
// Do not place a support in the mapped circular footway or the canal approach.
const underpasses:Plan[]=[
  [[781,362],[782,338],[788,326],[800,302],[795,297],[792,290],[792,282],[797,276],
    [803,274],[810,276],[815,281],[817,287],[816,293],[813,298],[807,301],[800,302]],
  [[803,274],[800,234]],[[815,281],[841,262],[849,258],[855,255]],
];
export function offPath([x,z]:Point,plan:Plan,margin:number) {
  for(let i=1;i<plan.length;i++) {
    if(segmentDistance(x,z,plan[i-1],plan[i])<margin)return false;
  }
  return true;
}
export function clearGlade(p:Point,margin:number) {
  return underpasses.every(track=>offPath(p,track,1+margin)) &&
    parkPaths.every(({points,width})=>offPath(p,points,width/2+margin));
}
export const galleryCamphor:Point=[760.1,262.4];
let lastPier=0;
export const galleryPiers=galleryLine.filter(({p,at,y})=>{
  if (y<1.75 || at-lastPier<10.6 || !clearGlade(p,1.17)) return false;
  lastPier=at;
  return true;
});
function pierFoot([u,v]:Point, i:number, radius:number, height:number):ShanghaiPolygon {
  return { id:'gallery-pier-'+i, kind:'building', height,
    points:Array.from({length:9},(_,j)=>northPark([u+radius*Math.cos(j*Math.PI/4),v+radius*Math.sin(j*Math.PI/4)])) };
}
export const galleryFeet = [
  pierFoot(galleryCamphor,0,.36,14.9),
  ...galleryPiers.map(({p,y},i)=>pierFoot(p,i+1,.23,y+.25)),
];

// Clumps grow between the deck's loops. The dimensions and species are
// estimates. A single set of trunks is shared by the mesh and pedestrian map.
const canopyTrack=galleryLine.map(({p})=>p);
export const gladeTrees: { p:Point; h:number; r:number }[]=[];
const seeds:Plan = [
  [722,293],[733,283],[743,299],[729,305],[725,315],[721,322],[746,331],[756,337],
  [736,355],[765,350],[730,250],[741,257],[743,273],[752,247],[768,246],[766,263],
  [759,296],[766,291],[768,299],[781,269],[786,249],[803,254],[803,319],[806,306],
  [817,307],[821,316],[813,327],[826,331],[832,338],[808,341],[773,329],[775,340],
  [852,301],[842,298],[849,311],[863,295],[882,320],[887,329],[900,298],[911,303],
];
for (const [i,p] of seeds.entries()) {
  const h=6.8+Math.sin(3.5+i*2.18)*2.8+(i%7===3?4.2:0),r=Math.min(3.68,1.15+h*.209);
  if (!clearGlade(p,1.85) || !offPath(p,canopyTrack,2.28+r*1.42)) continue;
  if (Math.hypot(p[0]-galleryCamphor[0],p[1]-galleryCamphor[1])<8) continue;
  gladeTrees.push({p,h,r});
}
export const gladeFeet=gladeTrees.map(({p,h},i)=>pierFoot(p,i+1+galleryPiers.length,.022*h,h*.64));
