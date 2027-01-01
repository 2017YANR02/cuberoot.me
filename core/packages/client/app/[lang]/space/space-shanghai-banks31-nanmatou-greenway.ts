import type { Font } from 'three/addons/loaders/FontLoader.js';
import { pathMark } from './space-shanghai-banks31-nanmatou-greenway-ink';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

type Route={
  way:number;
  ride:boolean;
  reverse?:boolean;
  start?:number;
  runs:number;
  inset:number;
  stop:number;
  marks:number[];
  paired?:boolean;
};

// The first and last coordinates of the ground paths are on the very
// same nodes as the twin bridges. Artwork lives above the existing stone
// by 24 mm. It carries no height field, obstacle, opening or road removal.
const south:Route[]=[
  {way:1518639306,ride:true,runs:2,inset:.057,stop:1.319,marks:[6.671],paired:true},
  {way:474140997,ride:false,runs:1,inset:.105,stop:.257,reverse:true,marks:[6.676],paired:true},
];
const north:Route[]=[
  {way:627591422,ride:true,reverse:true,runs:12,inset:.162,stop:1.34,marks:[7.211,64.247,126.52]},
  {way:1138563581,ride:false,runs:3,inset:.074,stop:1.611,marks:[7.232,65.67]},
  // The red course continues across the rose garden. Leave bare stone
  // through the crossing and under the first stepped path on each side.
  {way:1138563581,ride:false,start:3,runs:2,inset:1.611,stop:.263,marks:[]},
];
const clear:Route[]=[
  // Preserve the full unpainted merge between the ferry, the cycleway,
  // the riverside footway and the spur by the timber step at z=5637.5.
  {way:914661636,ride:true,start:2,runs:6,inset:6.914,stop:.195,marks:[14.231,108.443]},
  {way:730933428,ride:false,reverse:true,start:3,runs:2,inset:12.577,stop:.293,marks:[21.16,99.84]},
];
const finish=-.616, ink=-.604;
const tangent=(a:Point,b:Point):Point=>{
  const d=length(a,b);
  if (d<.046) throw new Error('Nanmatou path has no direction');
  return [(b[0]-a[0])/d,(b[1]-a[1])/d];
};

function colour(p:Plot,font:Font,roads:ShanghaiRoad[],r:Route) {
  const road=roads.find(a=>a.id===r.way);
  if (!road||road.bridge||road.kind!==(r.ride?'cycleway':'footway')||road.width!==2)
    throw new Error('Nanmatou path changed '+r.way);
  const first=r.start??0;
  const path:Plan=(r.reverse?road.points.slice().reverse():road.points).slice(first,first+r.runs+1);
  if (path.length!==r.runs+1) throw new Error('Missing path nodes '+r.way);
  // The straight footway has no node at the pinch point. Give it an
  // explicit taper break before its distance to the adjacent path stops
  // falling. A single linear taper over all 37 m crosses the lane edge.
  if (r.paired&&path.length===2) path.splice(1,0,between(path[0],path[1],21.764/length(path[0],path[1])));
  const tangents=path.slice(1).map((b,i)=>tangent(path[i],b));
  let along=0,dot=.238;
  for (let i=0;i<tangents.length;i++) {
    const [x,z]=path[i],[dx,dz]=tangents[i],len=length(path[i],path[i+1]);
    const head=i?0:r.inset,tail=i+1===tangents.length?len-r.stop:len;
    const seam=([u,v]:Point)=>(u*dz-v*dx)/(1+dx*u+dz*v);
    const left=seam(tangents[i-1]??tangents[i]),right=seam(tangents[i+1]??tangents[i]);
    const place=(u:number,v:number,y=ink):Vec3=>[x+u*dx-v*dz,y,z+u*dz+v*dx];
    // At the south landing the OSM lines close to 1.707 m. Pull the
    // inner edges clear of the neighbouring 2 m right of way. Leave
    // stone showing where the native ribbons actually overlap.
    const pair=(u:number)=>r.paired?.949-.303*Math.min(1,(along+u)/21.764):.963;
    const inner=(u:number)=>r.ride?-.963:-pair(u);
    const outer=(u:number)=>r.ride?pair(u):.963;
    const middle=(u:number)=>(outer(u)+inner(u))*.5;
    const end=(u:number,v:number,y:number,offset:number)=>place(u+v*offset,v,y);
    const line=(k:string,y:number,a:number,b:number,c:number,d:number)=>
      p.quad(k,end(head,a,y,left),end(head,b,y,left),end(tail,d,y,right),end(tail,c,y,right));
    const a=inner(head),b=outer(head),c=inner(tail),d=outer(tail);
    line(r.ride?'cycle':'run',finish,a,b,c,d);
    line('edge',ink,a+.054,a+.12,c+.054,c+.12);
    line('edge',ink,b-.12,b-.054,d-.12,d-.054);
    if (r.ride) {
      for (;dot<along+tail;dot+=.482) {
        const u=dot-along;
        if (u<head+.048||u>tail-.048) continue;
        const v=middle(u);
        const ring=(j:number)=>place(u+.039*Math.cos(j*Math.PI/3),v+.039*Math.sin(j*Math.PI/3));
        for (let j=1;j<5;j++) p.tri('edge',ring(0),ring(j+1),ring(j));
      }
    }
    for (const mark of r.marks) {
      const u=mark-along;
      if (u<head+.685||u>tail-.685) continue;
      for (const s of r.ride?[1,-1]:[1]) {
        const v=middle(u)+(r.ride?s*(outer(u)-inner(u))*.227:0);
        pathMark(p,font,(x,t)=>place(u+s*t,v+s*x),r.ride);
      }
    }
    along+=len;
  }
}
function approach(key:string,origin:Point,routes:Route[]):ShanghaiSite {
  return {
    key,ways:[],
    build(_lots,material,font,roads) {
      const p=new Plot(material,font,...origin,key);
      p.surface('run','asphalt',0x9d4336,.025,.91,.084);
      p.surface('cycle','asphalt',0x303a41,.025,.91,.084);
      p.paint('edge',0xe2dccc,.09,.54,.147);
      p.paint('wayfinding',0xf4eee0,.034,.676,.246);
      for (const route of routes) colour(p,font,roads,route);
      return p.finish();
    },
  };
}

export const greenwaySites=[
  approach('nanmatouGreenwayNorth',[474,5091],north),
  approach('nanmatouGreenwaySouth',[145,5587],south),
  approach('nanmatouGreenwayExpo',[79,5706],clear),
];

// The paths remain separate from the landing ramp north to the turning
// basin. Split at the end of the 1888 Puming Road service drive and
// keep both the access road and the transverse garden walk on bare stone.
export const nanzhanTrack=approach('nanmatouNanzhanTrack',[493.67,4912.54],[
  {way:627591422,ride:true,reverse:true,start:12,runs:16,inset:1.342,stop:2.313,marks:[13.821,86.369,143.211,202.318]},
  {way:627591422,ride:true,reverse:true,start:28,runs:3,inset:2.313,stop:.851,marks:[20.817]},
  {way:1138563581,ride:false,start:5,runs:3,inset:.217,stop:.643,marks:[8.442,70.424,143.278,202.818,268.311]},
]);
