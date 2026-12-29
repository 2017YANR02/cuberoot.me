import type { ShanghaiRoad } from './space-shanghai-bridges';
import { pedestrianWidth } from './space-shanghai-bridge-roam';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import site from './space-shanghai-jingan-site.json';

// These blocks are drawn by space-shanghai-horizon, outside the Huangpu
// movement map. Retain the adjoining OSM ways from skyline-261218.json.gz,
// excluding the old temple shells in site.replaces. No second skyline fetch.
export const jinganRoads: ShanghaiRoad[] = [
  {id:10683639, kind:'secondary', width:11.5, bridge:false, oneway:1, name:'华山路', points:[[-5627.8,3113.3],[-5622.1,3125.2],[-5600.9,3157.4],[-5566.7,3216.6]]},
  {id:72142225, kind:'secondary', width:11, bridge:false, oneway:1, name:'万航渡路', points:[[-5623.2,3100.8],[-5638,3087.1],[-5704.4,3042],[-5785.5,2978.8]]},
  {id:377874582, kind:'secondary', width:8, bridge:false, oneway:0, name:'南京西路', points:[[-5381.6,3108.2],[-5559.3,3211.7]]},
  {id:448934515, kind:'secondary', width:11, bridge:false, oneway:1, name:'华山路', points:[[-5559.3,3211.7],[-5612.6,3117.9],[-5623.2,3100.8]]},
  {id:448934516, kind:'secondary', width:18.5, bridge:false, oneway:1, name:'华山路', points:[[-5566.7,3216.6],[-5536,3391.3]]},
  {id:448934518, kind:'secondary', width:8, bridge:false, oneway:0, name:'南京西路', points:[[-5566.7,3216.6],[-5635,3265],[-5684.2,3298.3],[-5783.6,3349.7]]},
  {id:448934519, kind:'secondary', width:11, bridge:false, oneway:1, name:'万航渡路', points:[[-5792.9,2989.5],[-5643.7,3099.8],[-5627.8,3113.3]]},
  {id:455842359, kind:'secondary', width:4.5, bridge:false, oneway:1, name:'华山路', points:[[-5548,3264],[-5559.3,3211.7]]},
  {id:641143750, kind:'secondary', width:8, bridge:false, oneway:0, name:'南京西路', points:[[-5559.3,3211.7],[-5566.7,3216.6]]},
];
const adjoining = [
  {id:'way/206349164', kind:'building', height:12.8, points:[[-5652.3,3111.1],[-5653.9,3117.2],[-5658.1,3122.5],[-5695.4,3142.9],[-5703.7,3133],[-5674,3116.6],[-5701,3097.4],[-5687.6,3077.9],[-5655.8,3100.9]]},
  {id:'way/255637011', kind:'building', height:12, points:[[-5493.1,3106.2],[-5492.6,3124.8],[-5494.2,3125.4],[-5504,3118.9],[-5549.4,3032.4],[-5469.7,2989.6],[-5448.8,3032.4],[-5445.1,3029.7],[-5430.1,3061.8],[-5425.3,3058.6],[-5401.8,3104.6],[-5456.3,3129.7],[-5479.4,3129.1],[-5484.3,3106.6]]},
  {id:'way/448178910', kind:'building', height:12, points:[[-5592.5,3214.3],[-5598.9,3222.5],[-5636,3249.9],[-5673.6,3163.7],[-5630.8,3140.6],[-5597.4,3192.7],[-5593.4,3203.9]]},
  {id:'way/1246090679', kind:'building', height:12, points:[[-5572.1,3047.1],[-5563,3064.3],[-5588.4,3077.7],[-5597.5,3060.6]]},
  {id:'way/1246090678', kind:'building', height:12, points:[[-5612.9,3076.9],[-5602.5,3071.1],[-5596,3082.7],[-5606.4,3088.5]]},
  {id:'way/1246090670', kind:'building', height:12, points:[[-5508.1,3149.5],[-5502.4,3160.2],[-5512.9,3166.3],[-5518.7,3155.2]]},
  {id:'way/1246090671', kind:'building', height:12, points:[[-5557.6,3177.1],[-5547.3,3170.8],[-5541.1,3181.3],[-5551.3,3187.4]]},
  {id:'way/1246090669', kind:'building', height:12, points:[[-5522.9,3162.9],[-5519.2,3169.7],[-5535.1,3178.3],[-5538.8,3171.5]]},
  {id:'way/1246090680', kind:'building', height:12, points:[[-5592.9,3069.4],[-5590.8,3073.2],[-5598.9,3077.6],[-5601,3073.8]]},
  {id:'way/1246090672', kind:'building', height:12, points:[[-5542.7,3178.3],[-5536.8,3175.2],[-5535.1,3178.3],[-5541.1,3181.3]]},
  {id:'way/1246090673', kind:'building', height:12, points:[[-5514.4,3163.5],[-5512.9,3166.3],[-5519.2,3169.7],[-5520.6,3167.2]]},
] satisfies ShanghaiPolygon[];

const { anchor, frontage: [[x0,z0],[x1,z1]], apron, gate, hall, stairs, shops } = site;
const angle = Math.atan2(z1-z0,x0-x1);
const c = Math.cos(angle), s = Math.sin(angle);
const world = (x:number,z:number):[number,number] => [anchor[0]+x*c+z*s, anchor[1]-x*s+z*c];
const sides = [-1,1];
const stairFoot = stairs.top-stairs.run*stairs.count;
const apronFront = apron.z-apron.depth/2;
const apronRadius = Math.hypot(apron.width/2,Math.abs(apron.z)+apron.depth/2+apron.tread);

// Keep the solid pieces separate. The terrain uses their world edges for
// bumper sweeps and sightlines, while the two storeys share a local plan.
type Solid = {left:number; right:number; front:number; back:number; bottom:number; top:number};
const solids: Solid[] = [];
function box(x:number,z:number,width:number,depth:number,top:number,bottom=0) {
  solids.push({left:x-width/2, right:x+width/2, front:z-depth/2, back:z+depth/2, bottom, top});
}
function portal(plan:typeof gate, front:boolean, bottom:number, top:number) {
  const { centreHalf, sideStart, sideEnd } = plan;
  const z = front ? plan.front : plan.back, inward = front ? 1 : -1;
  const closed = !front && bottom>0;
  if (closed) box(0,z,2*sideStart,.64,top,bottom);
  for (const sign of sides) {
    if (!closed) box(sign*(sideStart+centreHalf)/2,z,sideStart-centreHalf,.64,top,bottom);
    box(sign*(15+sideEnd)/2,z,15-sideEnd,.64,top,bottom);
    // Folded door leaves project into each passage.
    const leaves = [sideStart+.08, sideEnd-.08];
    if (!closed) leaves.push(centreHalf-.08);
    for (const x of leaves) box(sign*x,z+inward*.56,.16,1.65,top,bottom);
  }
}

for (const front of [true,false]) {
  portal(gate,front,0,6.05);
  portal(hall,front,hall.level,13.34);
}
for (const sign of sides) {
  box(sign*28,gate.front,26,.66,3.78);
  box(sign*40.6,-1,.85,75.4,4.45);
  box(sign*14.7,(gate.front+gate.back)/2,.6,gate.back-gate.front-.64,6.05);
  for (const z of [-35.6,-28]) for (const x of [3.96,10.45]) box(sign*x,z,.96,.96,5.55);
  for (const z of [-34.7,-28.8]) box(sign*12.81,z,2.9,4.89,5.06);
  for (const dx of [-5.2,5.2]) for (const dz of [-5.2,5.2]) box(sign*27+dx,-31.5+dz,.84,.84,12);
  // Gallery columns, side doors and open bays under the upper deck.
  box(sign*35.76,-2,.48,40,10.55);
  for (const z of [-21.8,17.8]) box(sign*28.95,z,13.1,.4,10.55);
  for (let i=0;i<10;i++) box(sign*19.75,-20+i*4,.46,.46,10.55);
  for (const [a,b] of [[-22,-14],[-10,6],[10,18]]) box(sign*22.55,(a+b)/2,.36,b-a,10.55);
  for (const [a,b] of [[-2.4,5],[9,22.4]]) box(sign*17.85,(a+b)/2,.5,b-a,4.15);
  box(sign*14.76,10.5,.48,20.36,13.34,hall.level);
  for (const x of [12,6.62]) for (const z of [2.25,6.3,10.35,14.4,18.45]) {
    box(sign*x,z,1.08,1.08,12.33,hall.level);
  }
}
box(0,36.22,80.35,.85,4.45);
box(0,30.2,35,8.4,13.03);
box(29.2,28,10.7,10.7,36.75);
box(5.42,-18.38,4.74,4.74,3.1);
box(-7.5,-18.38,3.43,1.25,1.31);
for (const z of [stairs.top+.3,22.7]) box(0,z,36.2,.6,4.15);
box(0,17.11,10.3,5.8,8.8+hall.level,hall.level);
box(0,13.3,7.53,1.49,1.32+hall.level,hall.level);
for (const [x,z,scale] of site.trees) box(x,z,.6*scale,.6*scale,3.45*scale);
for (const [x,width] of shops.units) box(x,shops.z,width,shops.depth,shops.height);

export const jinganBuildings: ShanghaiPolygon[] = [
  ...adjoining.map(p=>({...p, minHeight:-.65, height:p.height-.65})),
  ...solids.map(({left,right,front,back,bottom,top},i):ShanghaiPolygon=>({
    id:'jinganTemple/'+i, kind:'building', minHeight:apron.level+bottom, height:apron.level+top,
    points:[world(left,front),world(right,front),world(right,back),world(left,back)],
  })),
];

// The apron remains a continuous surface when the detailed walk mesh is
// unloaded. A rider can cross the entire forecourt up to the gate. Only
// pedestrians take the three doorways and the stairs into the sanctuary.
export function jinganGround(x:number,z:number,previous?:number,width=pedestrianWidth,passThrough=false) {
  const dx=x-anchor[0], dz=z-anchor[1];
  if (Math.abs(dx)>apronRadius || Math.abs(dz)>apronRadius) return;
  const u=c*dx-s*dz, v=s*dx+c*dz, across=Math.abs(u);
  if (across>apron.width/2 || v<apronFront-apron.tread || v>apron.z+apron.depth/2) return;
  if (v<apronFront) return apron.level-apron.step;
  if (!passThrough && width>pedestrianWidth && v>=gate.front && v<=36.22 && across<=40.6) return null;

  let rise=0;
  if (across<=stairs.width/2 && v>=stairFoot && v<stairs.top) {
    if (!passThrough && stairs.rails.some(rail=>Math.abs(u-rail)<.24)) return null;
    const step=Math.min(stairs.count,1+Math.floor((v-stairFoot)/stairs.run));
    rise=hall.level*step/stairs.count;
  } else if ((previous===undefined || previous>=apron.level+hall.level-1.05) &&
      ((across<=18.5 && v>=stairs.top && v<=23) || (across>=18.5 && across<=36 && v>=-22 && v<=18))) {
    rise=hall.level;
  }
  if (!passThrough) {
    if (previous!==undefined && previous>1 && previous-apron.level-rise>1.05) return null;
    for (const b of solids) {
      if (rise>=b.top || rise<b.bottom) continue;
      if (u>=b.left && u<=b.right && v>=b.front && v<=b.back) return null;
    }
  }
  return apron.level+rise;
}
