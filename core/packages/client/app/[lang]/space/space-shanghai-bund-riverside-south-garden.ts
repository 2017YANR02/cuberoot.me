import { between, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { leaf } from './space-xuhui-botany';
import { deck, ground, height, mix, pathCentre, river, street, survey } from './space-shanghai-bund-riverside-south-survey';
import type { Quay } from './space-shanghai-bund-riverside-south-kit';

export function seat(q:Quay,u:number,y:number,v:number,w=2.46,a=0,back=true) {
  const {box,m}=q;
  const f=localFace(u,v,a);
  for (const side of [-1,1]) {
    const t=(w/2-.28)*side;
    box(m.slate,...f(t,y+.187),.143,.403,.51,a);
    if (back) m.iron.strut(f(t,y+.37,.188),f(t,y+.816,.316),.066);
  }
  box(m.iron,...f(0,y+.369),w-.154,.071,.424,a);
  for(let j=-2;j<=2;j++) box(m.oak,...f(0,y+.434,j*.109),w,.072,.099,a);
  if (back) for (let j=0;j<3;j++)
    box(m.oak,...f(0,y+.566+.108*j,.186+.032*j),w-.018,.091,.061,a);
  m.amber.strut(f(-w*.439,y+.337,-.214),f(w*.439,y+.337,-.214),.018);
  q.light.shade([u,y,v],w*.56,.66,a,.45);
}

export function lantern(q:Quay,u:number,y:number,v:number,a=0) {
  const {m,box}=q, f=localFace(u,v,a);
  box(m.slate,...f(0,y+.086),.302,.187,.298,a);
  box(m.iron,...f(0,y+.362),.164,.573,.161,a);
  box(m.stainless,...f(0,y+.586),.187,.052,.184,a);
  box(m.iron,...f(0,y+2.166),.109,3.171,.112,a);
  box(m.iron,...f(0,y+3.796,-.239),.148,.137,.619,a);
  box(m.warm,...f(0,y+3.724,-.302),.122,.034,.418,a);
  m.stainless.strut(f(0,y+3.512,-.051),f(0,y+3.737,-.32),.036);
  q.light.lamp(f(0,y,-.841),5.82,.423);
}

function spray(q:Quay,x:number,y:number,z:number,i:number,reed=false) {
  const rand=()=>q.grove.random();
  const kind = reed ? i%3 ? leaf.blade : leaf.panicle :
    i%7===1 ? leaf.privet : i%4===1 ? leaf.spiraea : i%5===0 ? leaf.gold : leaf.verbena;
  const w=.672+.385*rand(), h=(reed?.773:.503)*(.769+.585*rand());
  q.plants.tuft(kind,x,y,z,w,h,i%3?2:3,.259);
}

type TreeSpecies='camphor'|'lime'|'plane'|'willow';

/**
 * Add a surveyed row of trees beside a quay edge. The row is deliberately
 * parameterised by the edge rather than by a free world-space line so it
 * follows the changing river wall and street kerb through the south section.
 * A small underplanting pair keeps the trunks out of the walking clearway.
 */
export function riversideTreeRow(q:Quay,a:number,b:number,edge:'river'|'street',spacing:number,
  setback:number,heightScale:number,radius:number,species:readonly TreeSpecies[]) {
  const count=Math.max(1,Math.floor((b-a)/spacing)+1);
  const start=count===1?(a+b)*.5:a+(b-a)/(count*2);
  for(let i=0;i<count;i++) {
    const u=start+i*(b-a)/count;
    const v=edge==='river'?river(u)+setback:street(u)-setback;
    const y=height(u)+.235;
    const h=heightScale*(.94+.055*(i%3));
    const r=radius*(.93+.07*(i%2));
    q.plants.tree(species[i%species.length],u,y,v,h,r);
    q.light.shade([u,height(u)+.015,v],r*1.17,r*.86,(i%2)*.18,.43);
    // Keep the low layer in the same edge strip as its tree. The offset is
    // along U so neither shrub intrudes into the route's centre line.
    for(const side of [-1,1]) {
      const shrubU=Math.max(a+.7,Math.min(b-.7,u+side*1.22));
      const shrubV=edge==='river'?river(shrubU)+setback*.78:street(shrubU)-setback*.78;
      q.plants.bush(shrubU,height(shrubU)+.2,shrubV,.62+.08*((i+side+2)%2),
        .57+.06*(i%2),side>0);
    }
  }
}

function riverEdgeTransition(q:Quay,a:number,b:number,spacing:number,setback:number,accent:boolean) {
  const count=Math.max(2,Math.ceil((b-a)/spacing));
  for(let i=0;i<count;i++) {
    const u=a+(i+.5)*(b-a)/count;
    const v=river(u)+setback;
    const y=height(u)+.205;
    q.plants.layeredBed(u,y,v,1.14,.56,accent&&i%2===0);
  }
}

// A low stone plinth with a fine reveal, wildflowers and a few woody
// shrubs. Tree planting on the roof is confined to the seating courts.
export function bed(q:Quay,a:number,b:number,v:number,d:number,y:number,h=.39,bow=0) {
  const {m,box}=q, u=(a+b)*.5, w=b-a;
  box(m.granite,u,y+h*.445,v,w-.11,h*.902,d-.099);
  box(m.ash,u,y+h-.069,v,w,.139,d);
  box(m.leaf,u,y+h-.018,v,w-.202,.068,d-.207);
  const n=Math.max(2,Math.round(w/.66));
  for (let i=0;i<n;i++) {
    const t=(i+.47)/n, pos=mix(a,b,t);
    const offset=(q.grove.random()-.5)*(d-.73);
    spray(q,pos,y+h,v+offset,i,bow>0&&i%2===0);
    if (d>1.75) spray(q,pos,y+h,v-.29*offset+.33*Math.sin(15*t),i+3,i%3===0);
  }
}

function plantedPlot(q:Quay,world:Plan,trees:Plan,scale:number) {
  const pts=world.map(survey), y=ground+.14;
  q.slab(q.m.leaf,pts,y,ground-.033);
  for (let i=0;i<pts.length;i++) {
    const a=pts[i], b=pts[(i+1)%pts.length];
    if (world[i][1]===2700 && world[(i+1)%pts.length][1]===2700) continue;
    q.m.ash.strut([a[0],y,a[1]],[b[0],y,b[1]],.102,4,.105);
    const n=Math.round(length(a,b)/1.12);
    for(let j=0;j<n;j++) {
      const [x,z]=between(a,b,(j+.39)/n);
      spray(q,x,y-.034,z,3*i+j);
    }
  }
  for (const [i,[x,z]] of trees.entries()) {
    const h=scale*(1.021+.234*q.grove.random());
    q.plants.tree(i%3===1?'lime':'camphor',x,y,z,h,h*.384);
    q.light.shade([x,y,z],h*.407,h*.369,.19,.44);
    for(const side of [-1,1]) {
      const r=side*(.646+q.grove.random()*.785);
      q.plants.bush(x+r,y,z-r*.216,.673+.337*q.grove.random(),.63+.315*q.grove.random(),side>0);
    }
  }
}

export function hotelGarden(q:Quay) {
  // The four OSM beds are separate islands. The first one straddles
  // the north site boundary. Its two cut points are interpolated at Z2700.
  plantedPlot(q,[
    [-393.967647,2700],[-391.9,2701.9],[-388,2703.9],[-382.2,2705.4],[-375.8,2706.9],
    [-371.7,2708.5],[-366.9,2712.4],[-361.3,2717],[-354.3,2723.2],[-344,2731.9],
    [-330.1,2741.9],[-318.2,2750],[-314.6,2750.9],[-319.1,2744.5],[-324.9,2738.8],
    [-333.4,2734.8],[-338.4,2733.3],[-343.8,2729.8],[-348.6,2725.7],[-352.5,2721.1],
    [-358.2,2714.9],[-363.4,2711.2],[-369.2,2707.7],[-374.6,2704.2],[-379.238806,2700],
  ],[[-148,44.2],[-132,37.7],[-119,35.64],[-90,27.67],[-81,25.4]],5.36);
  plantedPlot(q,[
    [-314.7,2755.9],[-308.3,2758.3],[-302.3,2762.9],[-298.7,2767.2],[-293.1,2775],
    [-288.6,2782.8],[-281.2,2799.5],[-281.4,2801.8],[-282.2,2803],[-283.9,2804.2],
    [-285.7,2804.8],[-287.4,2805.1],[-289.1,2804.5],[-289.5,2803.5],[-289,2790.8],
    [-300.4,2780.1],[-301.2,2775.6],[-304.2,2771.5],[-308.1,2768.9],[-312,2767.9],
    [-316.9,2767],[-318.1,2763.7],[-315.3,2761.2],
  ],[[-57,27.9],[-48,25.6],[-35,26.8],[-23,28],[-11.45,32.99]],5.79);
  plantedPlot(q,[
    [-383.3,2729.1],[-377.3,2734.1],[-372.5,2732.1],[-367.5,2732.1],[-362.2,2733.5],
    [-354,2738.1],[-334.6,2753],[-330.9,2749.6],[-352.2,2732.8],[-368.5,2719.3],
    [-371.3,2721.4],[-380.4,2720.7],[-381,2727.1],
  ],[[-128,53],[-118,46.47],[-102,42.22],[-87,39.1]],6.16);
  plantedPlot(q,[
    [-390.3,2726.8],[-403.1,2716.1],[-401.7,2712.1],[-398.4,2709],[-393.1,2707.7],
    [-387.8,2708.3],[-381.8,2710.2],[-379.5,2711.6],[-377.2,2713.5],
  ],[[-150,61],[-141,56.41]],6.27);

  // The service turnaround and Indigo drop-off remain accessible from
  // the street. Keep the open diagonal between both river garden paths.
  for (const u of [-165,-145,-122,-105]) {
    bed(q,u-4.92,u+4.92,87.74,2.48,ground,.431);
    seat(q,u,ground,86.097,3.25,0,false);
    q.plants.tree('camphor',u,ground+.44,87.74,6.15,2.316);
    lantern(q,u+5.4,ground,87.03);
  }
  for (const [u,v,a] of [[-117,32.9,-.05],[-97.3,29.18,-.41],[-62.7,23.08,-.12],
    [-51.6,21.02,.05],[-121.5,58,.28],[-79.1,43.6,-.14],[-49.2,32.6,0],[-24.7,32.9,.08]])
    seat(q,u,ground,v,2.62,a);
  for (const [u,v] of [[-121,32.52],[-95.85,27.77],[-72,22.51],[-49,20.87],
    [-151,70.49],[-119,62.3],[-96.6,54.87],[-71,41.3],[-48,34.6],[-23,34.2],[-7.3,42.37]])
    lantern(q,u,ground,v);
  for(const [u,v] of [[-65.4,54.8],[-42,51.78],[-16,49.8]]) {
    bed(q,u-8.3,u+8.3,v,1.44,ground,.321,1);
    seat(q,u-2.4,ground,v-1.071,3.83);
    q.plants.tree('lime',u+1.201,ground+.326,v,5.87,2.339);
    q.light.shade([u+1.201,ground,v],2.97,2.81,0,.477);
    for(let i=-3;i<=3;i++) q.plants.bush(u+i*2.245,ground+.32,v,.61,.626+i*.043,i%3===1);
  }
}

// Ground level change is expressed by stepped planting by the hotel and
// a broad staircase, with an independent unobstructed ramp at the water.
export function terracePlants(q:Quay) {
  for (let j=0;j<5;j++) {
    const a=-34.5+j*5.06, b=a+4.87;
    const z=22.75-.062*j;
    bed(q,a,b,z,1.295,ground,height(a)-ground+.224,1);
  }
  for (let i=0;i<3;i++) {
    const z=23.7+i*3.217;
    bed(q,5.2+4.91*i,8.91+4.91*i,z+2.942,1.98,ground,2.25+.36*i);
  }
  // Each planter sits across the ramp contour, so the soil is level.
  // Its uphill end still has a 310 mm reveal. Set the trees back from
  // the 5 m promenade and leave a clear crossing in front of the tower.
  for(let i=0;i<4;i++) {
    const a=4.61+i*6.28,b=a+5.93,u=(a+b)/2;
    const v=pathCentre(a)+4.31+Math.sin(i*1.6),y=height(a);
    const h=height(b)-y+.323;
    bed(q,a,b,v,2.373,y,h,1);
    for(let j=-1;j<=1;j++) q.plants.bush(u+1.453*j,y+h,v+.176*j,.81,.795+.114*j,j===1);
    if(i%2===0) {
      q.plants.tree(i===0?'camphor':'lime',u,y+h,v,4.74,1.892);
      q.light.shade([u,y,v],2.41,2.139,0,.48);
    }
  }
}

export function roofGarden(q:Quay) {
  for(const [a,b,v,w] of [
    [32.7,37,7.4,2.51],[50,59.5,6.38,2.37],[61.7,71.8,5.39,2.2],
    [128.4,147.6,12.1,2.56],[154.2,188.6,11.62,2.84],[197.5,226.3,12.83,2.79],
    [237.6,254.2,13.8,2.46],[262.1,277.7,12.45,2.38],[288,304.1,11.33,2.1],
    [312.6,333.4,10.69,1.59],[342.2,357,10.27,1.74],[373.6,389.4,11.53,1.48],
    [416.5,441,15.65,1.69],
  ]) {
    bed(q,a,b,v,w,deck,.366,1);
    const u=(a+b)/2;
    if (u<87 || u>333) continue;
    const d=Math.min(8.26,(b-a)*.665);
    q.box(q.m.oak,u,deck+.029,v-w/2-1.187,d,.058,2.372);
    seat(q,u,deck+.058,v-w/2-.379,d-.19,0,false);
    if (u<310) {
      for(const side of [-1,1]) {
        const x=u+side*d*.37;
        q.plants.tree('lime',x,deck+.382,v,4.26+q.grove.random()*.36,1.538);
        q.light.shade([x,deck,v],2.27,2.15,0,.53);
      }
    }
  }
  for(const [a,b] of [[129,174],[180,214],[219,248],[251,279],[283,304]]) {
    for(let i=a+2;i<b-2;i+=6.12) {
      const v=street(i)-2.424;
      bed(q,i-2.55,i+2.55,v,1.03,deck,.282,1);
    }
  }
  for (const u of [12,29,57,82,106,132,153,178,198,222,245,271,294,318,341,366,392,417,442.5])
    lantern(q,u,height(u),u<200?river(u)+7.11:pathCentre(u)+2.799);
}

export function entranceGarden(q:Quay) {
  for(const u of [82.69,107.66]) {
    const v=street(u)+1.615;
    bed(q,u-2.37,u+2.37,v,1.548,ground,.506);
    q.plants.tree('camphor',u,ground+.516,v,5.753,2.039);
    for (const t of [-1.53,-.5,.5,1.53]) q.plants.bush(u+t,ground+.51,v,.625,.912-.083*t,t<0);
  }
}

// The toe of this section starts the wavelike South Bund path. Use
// the mapped sharp waterline, softening only the inland planting edge.
export function southGarden(q:Quay) {
  const {m}=q;
  for (const [a,b,front,depth] of [[533,555,false,3.05],[545,575,true,2.51],[565,584,false,4.07]] as const) {
    const pos=(u:number,t:number):Point=>{
      const d=.285+depth*Math.sin(t*Math.PI)**1.47;
      return [u,front?river(u)+.942+d:street(u)-.694-d];
    };
    const n=22;
    for (let j=0;j<n;j++) {
      const t=j/n,p=(j+1)/n;
      const u=mix(a,b,t),v=mix(a,b,p);
      const [x,z]=pos(u,t), [r,k]=pos(v,p);
      const A=front?river(u)+.94:street(u)-.69, B=front?river(v)+.94:street(v)-.69;
      const y=height(u)+.198,h=height(v)+.198;
      m.leaf.quad([x,y,Math.min(z,A)],[x,y,Math.max(z,A)],[r,h,Math.max(k,B)],[r,h,Math.min(k,B)]);
      m.granite.quad([x,y-.212,z],[x,y,z],[r,h,k],[r,h-.212,k]);
      m.granite.quad([r,h-.212,B],[r,h,B],[x,y,A],[x,y-.212,A]);
      m.oak.strut([x,y,z],[r,h,k],.118,4,.24);
      m.amber.strut([x,y-.078,z],[r,h-.078,k],.028);
      if (j>1 && j<n-2) spray(q,x,y,mix(A,z,.54),j,front);
    }
  }

  // The mapped street-side strips are wide enough for a loose row of
  // camphor and plane trees. The river-facing strip stays lower so the
  // flood route and the ferry approach remain visible from the water.
  riversideTreeRow(q,533,555,'street',8.6,2.6,6.08,1.78,['camphor','lime','plane']);
  riversideTreeRow(q,565,584,'street',8.1,2.65,5.82,1.72,['camphor','plane']);
  riversideTreeRow(q,545,575,'river',8.9,2.42,5.34,1.48,['willow','lime']);
  riverEdgeTransition(q,545,575,4.7,1.31,true);
  for (const x of [531,551,575,591]) lantern(q,x,height(x),pathCentre(x)+2.81);
}
