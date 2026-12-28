import { between, length, offsetPoint, type Plan } from './space-shanghai-block';
import { leaf } from './space-xuhui-botany';
import { cubic, pathDistance } from './space-xuhui-survey';
import { offset, ring, tau } from './space-xuhui-kit';
import { angle, mix, up, type Shore } from './space-shanghai-long-shore-kit';
import { edge, grade } from './space-shanghai-long-shore-survey';

// Arrow-shaped entrance, with the two lines of 1435 mm track continuing
// the museum group's recessed rails precisely at the edge of its floor.
function trackFan(q: Shore) {
  const {m, strip}=q;
  const paths: Plan[]=[
    cubic([-8.6,57.48],[-24,57.48],[-53.7,71],[-84.8,75.2],22),
    cubic([-8.6,62.12],[-25,62.12],[-53.9,74.7],[-84.8,78.2],22),
    cubic([-8.6,26.23],[-27,42.2],[-51.2,57.1],[-84.4,73.45],22),
  ];
  // A sampled cubic has a small secant angle at its end. Lock the
  // first interval to the hopper axis so the rail heads butt at U=-8.6.
  for (const route of paths.slice(0,2)) route[1][1]=route[0][1];
  for (const route of paths) {
    strip(m.pale,route,2.26,.216);
    for (const x of [-.7175,.7175]) {
      strip(m.dark,route,.151,.222,x);
      strip(m.ore,route,.072,.232,x);
      strip(m.steel,route,.023,.236,x+.016);
    }
    for (let i=1;i<route.length;i++) {
      const a=route[i-1], b=route[i], t=angle(a,b);
      for(const s of [-1,1]) {
        const [x,z]=offset(...between(a,b,.56),t,0,s*.825);
        q.box(m.dark,x,.23,z,.19,.019,.068,t);
      }
    }
  }
}

// Low, irregular branching like the clouds of Yoshino cherry blossom in
// the March views. Fine flowering sprays share the West Bund cutout atlas.
// The upper half of each cutout is all blossom. Tilt it over the canopy.
function cherry(q:Shore,x:number,z:number,large:boolean) {
  const {trees,plants,m}=q;
  const rnd=()=>trees.random(), h=4.87+1.54*rnd(), r=2.09+.77*rnd();
  const y=.281, s=large?7:5;
  const fork=up([x+.39*(rnd()-.5),z+.39*(rnd()-.5)],y+1.13+.372*rnd());
  const bend=up([x+.11*Math.sin(x+z),z+.117*Math.cos(x-z)],y+.61);
  trees.taper('bark-ridge',[x,y-.12,z],[bend[0],bend[1]+.061,bend[2]],.287,.213,6);
  trees.taper('bark-ridge',[bend[0],bend[1]-.064,bend[2]],fork,.228,.164,6);
  const start=rnd()*tau;
  for(let j=0;j<s;j++) {
    const a=start+j*2.39996, dr=r*(1-j*.093);
    const p=offset(x,z,a,dr*.49,(rnd()-.5)*.31);
    const w=offset(x,z,a,dr*.845,(rnd()-.5)*.65);
    const tip=y+h*(.54+.315*j/s);
    const elbow=up(p,mix(fork[1],tip,.6));
    const fraction=.47+.52*(j%3)/2;
    const base=up([mix(bend[0],fork[0],fraction),mix(bend[2],fork[2],fraction)],mix(bend[1],fork[1],fraction));
    trees.taper('bark-ridge',base,elbow,.132,.087,5);
    trees.taper('bark-ridge',elbow,up(w,tip),.092,.033,4);
    if(j%2===0){
      const side=offset(...p,a,.578,.571);
      trees.taper('bark-ridge',elbow,up(side,tip-.213),.078,.035,4);
    }
    for(let k=0;k<(large?7:5);k++) {
      const t=a+k*2.4, b=r*(.51+rnd()*.33);
      const [u,v]=offset(...w,t,(rnd()-.47)*.97,(rnd()-.47)*.89);
      plants.spray(leaf.pink,'tree',u,tip-b*.32,v,b*1.21,b*(.81+rnd()*.32),
        t,.46*b,.34*(rnd()-.5),[(u-x)/r,.46,(v-z)/r]);
      if(k===0||k===3) {
        const fan=(d:number,s:number)=>up(offset(...w,t,.546*b*d,.339*b*s),
          tip+b*(.38*s+.072*d));
        m.petal.quad(fan(-1,-1),fan(-1,1),fan(1,1),fan(1,-1),.755,.9,.994,.752);
      }
      const [f,g]=offset(u,v,t,0,.227*b);
      const level=tip+.397*b;
      const corner=(d:number,s:number)=>up(offset(f,g,t,d*b*.53,s*b*.363),
        level+b*(.081*d+.147*s));
      m.petal.quad(corner(-1,-1),corner(-1,1),corner(1,1),corner(1,-1),
        .754,.873,.996,.754);
    }
  }
}

function forecourt(q:Shore) {
  const {m,fill,box,strip,plants,trees,bench}=q;
  // The other two corners of the rectangle belong to Long Museum,
  // including the narrow portion directly under the coal hoppers.
  fill(m.flag,[[-34.9,-10],[-8.6,-10],[-8.6,90],[76,90],[76,151.6],
    [56,135],[39,126.5],[21,118.7],[-80.9,84],[-89,79.8],[-88.6,73.1]],grade,-.12);
  trackFan(q);
  const left:Plan=[[-32.9,-8.6],[-12.9,-8.6],[-12.9,25.5],[-25.2,35.8],
    [-41.7,46.4],[-59.6,55.1],[-56.5,42.6],[-44.4,22.6]];
  const right:Plan=[[-70.4,85.8],[-20.7,84.1],[-20.7,96.7],[20.9,96.7],[20.9,116.6],
    [12.5,114],[-39.8,96.55]];
  // Longteng Avenue bends behind the southern grove.
  fill(m.moss,left,.273,.191);
  fill(m.moss,right,.276,.178);
  const plant=(u:number,v:number,hero=false)=>{
    cherry(q,u+(trees.random()-.5)*.879,v+(trees.random()-.5)*.82,hero);
  };
  for (let j=0;j<14;j++) {
    const v=-5.93+4.34*j;
    for(let u=-32.7-v*.64;u<Math.min(-14.2,24-1.51*v);u+=4.46) {
      if((v>35&&u<-54.7) || (v>46&&u>-50) || (u< -30.6-.659*v))continue;
      plant(u,v,j%4===2&&u>-40);
    }
  }
  for(let i=0;i<20;i++) {
    const u=-62.5+4.21*i, bottom=u< -20?87.2:99.6;
    for(let v=bottom;v<108.9+u*.331;v+=4.25) {
      if(u< -35&&u>-47&&v<91) continue;
      plant(u,v,i%6===5);
    }
  }
  for (const [u,v,t] of [[-46,52.58,-.56],[-25.8,38.83,-.607]]) {
    bench(offset(u,v,t,0,-1.826),t,3.2,.254);
  }
  for (const u of [-24,-57.5]) bench([u,82.16],0);
  for(let i=0;i<14;i++) {
    const [x,z]=between([-52.6,50.3],[-15.6,27.1],i/14);
    plants.tuft(i%3?leaf.blade:leaf.verbena,x,.288,z,.91,.54,3);
  }
  // Covered parking shaft between two cherry rows, with a continuous
  // shadowed louvre recess below its concrete rim.
  box(m.pale,-40.72,1.445,83.377,7.43,2.48,5.24);
  box(m.dark,-40.72,2.678,83.377,6.76,.073,4.49);
  box(m.girder,-40.72,1.79,80.746,6.84,1.35,.082);
  for(let j=0;j<12;j++)box(m.steel,-40.72,1.192+j*.105,80.679,6.841,.042,.091);
  for(let j=-6;j<=6;j++)box(m.girder,-40.72+j*.488,2.729,83.377,.079,.068,4.547);
  for(const dx of [-3.5,3.5])box(m.coping,-40.72+dx,2.818,83.377,.288,.315,5.26);
  for(const dz of [-2.44,2.44])box(m.coping,-40.72,2.818,83.377+dz,7.31,.315,.284);
  // Three raised kerbs, a shallow first ramp and the covered end of
  // the parking entrance. The common city ground remains intact.
  for (const v of [90.59,94.88]) {
    box(m.pale,1.34,.767,v,31.69,1.161,.221);
    box(m.coping,1.34,1.365,v,31.77,.052,.258);
  }
  box(m.dark,1.34,.233,92.74,31.61,.042,4.04);
  strip(m.yellow,[[-13.98,92.75],[16.83,92.75]],.09,.269);
  for(let i=0;i<9;i++)box(m.coping,14.67-i*.634,.259,92.76,.202,.021,3.7);
  box(m.pale,-12.92,1.58,92.729,6.509,2.94,4.56);
  box(m.dark,-9.644,1.52,92.73,.084,2.56,4.13);
  for(let i=0;i<9;i++) box(m.girder,-12.953,3.131,90.95+i*.443,5.97,.18,.143);
  box(m.amber,-9.573,2.785,92.7,.052,.061,4.081);
  // Flush trench drains mark the edges of the wide crossing.
  strip(m.girder,[[-80,80.8],[-21,79.9]],.157,.229);
  strip(m.girder,[[-10.81,22.82],[-10.81,-8]],.133,.231);
  for(const x of [-15,12]) for(const z of [89,96.25]) box(m.ore,x,.534,z,.161,.693,.157);
}

// The pale crushed-stone footpaths of Xu Zhen's Movement Field occupy
// the tongue of lawn south of the museum. Major forks are visible from
// the bridge and in the aerials. Secondary branches are schematic.
function whiteGarden(q:Shore) {
  const {m,fill,strip,plants,box}=q;
  const garden: Plan=[[41,90.42],[75.1,90.42],[76,109.8],[84,141.1],[82.8,155],
    [78,151.5],[64.5,139.1],[53.4,131.7],[41,126.2]];
  fill(m.turf,garden,.263,.19);
  const major: Plan[]=[
    [[42,126],[51,119],[51,115.4],[60,110.1],[60,103.4],[70,101.5],[75.8,94]],
    [[56.1,91],[54.1,97],[60,103.4],[66.6,105.8],[63,112.87],[72.5,118],[73.8,127.6],[82,131.1]],
    [[42,96],[47,101.4],[53.1,102.5],[54.1,97],[60,98],[66,91]],
    [[64,139.1],[68,134],[64,123],[68.4,116.2],[63,112.87],[53,118],[53.6,132]],
    [[69.9,143.8],[70,130.6],[76.3,128.7],[78,120],[79.7,143.1],[80,151.41]],
  ];
  const thin: Plan[]=[
    [[43.7,91],[46,96],[54,93],[50.4,90.7]],[[43.4,124.2],[44.1,112.6],[48,114.3],[53,110.5],[55.6,112.4]],
    [[42.6,97.1],[45.1,106],[49.6,104],[49,110.8],[57,107.3],[58.9,104.2]],
    [[42,106],[47,111.2],[43.9,115]],[[51,103],[52,105],[55,105.2],[59.5,98.6],[64.1,96.2]],
    [[60.2,91.1],[61.6,96],[67.4,99],[72.4,92.1],[74.4,97]],
    [[61,107],[66.2,111.9],[69.1,109],[67.5,103],[70.9,105.2],[75.4,101]],
    [[53.4,132],[58,121],[64,123],[59.78,112.5]],[[63,112],[68.3,114],[71.8,108.5],[75.4,108]],
    [[50.9,128],[51,122],[47.4,121.3],[46,127.9]],[[58,134],[58.2,124],[63.5,128],[65,122]],
    [[68.6,116.7],[71.4,123.3],[65.4,131.9],[69.5,130.5],[75.8,137.6],[79.1,126.1]],
    [[66,139.3],[71.6,137.3],[74.3,146.8],[79.1,148.7],[70.5,145.8]],
    [[72,118],[76.2,115.6],[75.9,125.2],[72.6,126.5],[77,136],[81,134],[79.2,139.9]],
  ];
  thin.forEach((p,i)=>strip(m.coping,p,.418,.28+i*.00048));
  major.forEach((p,i)=>strip(m.coping,p,1.13,.29+i*.0012));
  box(m.pale,76.09,1.08,102.34,4.44,1.69,8.98);
  box(m.girder,76.09,1.952,102.34,3.86,.23,8.39);
  for(let j=0;j<10;j++)box(m.steel,76.09,2.123,98.62+j*.816,3.95,.1,.134);
  for (const [x,z] of [[47.25,107.55],[58,117.2],[70.5,113.6],[70.3,127.5],[77.2,139.7]]) {
    plants.tree('lime',x,.273,z,5.06,1.9);
    plants.bush(x+.5,.255,z,.72,.572);
  }
}

const meadowTrack=cubic([6.1,-48.8],[18.8,-69.3],[37.1,-93.8],[50.8,-125.8],17);
function railMeadow(q:Shore) {
  const {m,fill,strip,trees,plants,box,bench}=q;
  const y=.249;
  const triangle:Plan=[[-34.9,-10],[39.9,-126],[76,-126],[76,-10]];
  fill(m.flag,triangle,grade,-.11);
  const meadow:Plan=[[-18.8,-29.6],[39.9,-125.7],[75.3,-125.7],[75.3,-53.8],
    [61.4,-54],[33,-48.6],[-4.7,-45.1],[-13.9,-29.8]];
  fill(m.moss,meadow,y,.133);
  fill(m.turf,[[17,-11],[71.5,-11],[71.5,-50.5],[47,-51.6],[33.5,-44.3],[17,-43.9]],y,.151);
  fill(m.turf,[[-6.6,-37.9],[15.1,-40.6],[15.1,-14.1],[-6.1,-14.1]],y,.144);
  const routes:Plan[]=[
    [[-6.3,-43.8],[33.7,-47.34],[45.4,-55.13],[74.7,-53.89],[109.3,-52.2],[141.09,-50.77]],
    [[-8.7,-10.95],[-6.85,-41.5]],[[23.19,-22.26],[50.73,-22.03],[76.3,-21.9]],
    [[33.53,-47.34],[33.8,-39.4],[34.56,-22.07],[35,-10.05]],
    [[-83.6,74.56],[-6.98,-41.46],[-5.38,-43.95],[44.71,-122.37],[46.53,-125.85]],
  ];
  routes.forEach((p,i)=>strip(m.flag,p,i===0?3.82:i===2?1.38:2.26,.26+i*.007));
  // Two embedded lines leave the northern wall diagonally. Their
  // follows the footways 694647224 and 694647225 on the local map.
  const spurs:Plan[]=[
    [[16.02,-10],[33.84,-39.45]], [[43.3,-10],[71.88,-53.96]],
    meadowTrack,
  ];
  spurs.forEach((p,i)=>{
    strip(i===2?m.salt:m.pale,p,2.36,.288);
    for(const d of [-.7175,.7175]) {
      strip(m.dark,p,.131,.298,d);
      strip(m.ore,p,.073,.306,d);
    }
  });
  // The rusted air shafts are offset from the east-west crossing.
  for (const [x,z,w,d,h] of [[5.25,-18.5,8.77,10.16,3.61],[20.44,-55.11,7.17,7.2,2.31],
    [58.9,-59.67,14.44,3.79,2.47]]) {
    box(m.ore,x,grade+h*.5-.027,z,w,h+.054,d);
    box(m.dark,x,grade+h+.012,z+.021,w-.67,.144,d-.79);
    for(let j=-5;j<=5;j++)box(m.girder,x+j*(w-.963)/10,grade+h+.132,z,.096,.124,d-.71);
    box(m.pale,x,.383,z+d*.5+.055,w+.27,.382,.22);
    box(m.girder,x+w*.5+.026,grade+h*.55,z,.095,h*.56,d-.742);
    for(let j=-3;j<=3;j++)box(m.ore,x+w*.5+.104,grade+h*(.56+j*.078),z,.135,.071,d-.649);
    for(let j=-3;j<=3;j++){
      const u=x+j*w/7.3;
      box(m.oxide,u,grade+h*.5,z-d*.5-.017,.039,h-.062,.048);
    }
    box(m.amber,x+w*.29,h-.572,z+d*.5+.022,.68,.119,.074);
  }
  box(m.pale,21.76,.934,-31.7,7.06,1.512,8.97);
  box(m.girder,21.76,1.71,-31.7,6.38,.33,8.43);
  for(let j=-2;j<=2;j++)for(const k of [-1,1]){
    const u=21.76+1.15*j,v=-31.7+1.923*k;
    box(m.steel,u,1.919,v,1.034,.168,3.714);
    for(let i=0;i<4;i++)box(m.dark,u,2.014,v-1.24+i*.827,.875,.036,.644);
  }
  // The square light well has four raised concrete cheeks and an
  // opaque inner reveal where the generic city ground passes below.
  for(const s of [-1,1]){
    box(m.pale,43.68+s*6.84,1.144,-32.16,.483,1.838,12.83);
    box(m.pale,43.68,1.144,-32.16+s*6.2,13.29,1.838,.44);
  }
  box(m.girder,43.68,.384,-32.16,13.17,.22,11.95);
  box(m.pane,43.68,.513,-32.16,9.86,.093,8.86);
  for(let i=-3;i<=3;i++)box(m.steel,43.68+i*1.26,.59,-32.16,.059,.069,9.05);
  const shoulder:Plan=[[4.73,-47.94],[23.9,-77.66],[48.6,-124.9]];
  for(let i=1;i<spurs[2].length;i++) {
    const a=spurs[2][i-1],b=spurs[2][i],span=length(a,b);
    for(let d=.31;d<span;d+=.825) {
      const [x,z]=between(a,b,d/span);
      box(m.tie,x,.265,z,.239,.058,2.16,angle(a,b));
    }
    const center=offsetPoint(spurs[2],i,-2.53);
    if(i%3===2)bench(center,angle(a,b),2.8,y);
  }
  // Broken crowns follow the swales. Heights change across the meadow,
  // keeping the rail bed and seats level and the access paths clear.
  for(const [x,z,w,d,h] of [[35.24,-71,9.5,10,1.1],[60,-92,12,16,1.55],[58.6,-114,7,9,.87],[22.8,-63.85,3.8,3.59,.68]]) {
    const samples=15;
    const rise=(r:number)=>y-.031+h*(1-r*r);
    const at=(i:number,r:number)=>up(offset(x,z,0,Math.cos(tau*i/samples)*w*r,Math.sin(tau*i/samples)*d*r),rise(r));
    for(let j=0;j<samples;j++) {
      m.turf.triangle(at(j,.52),at(0,0),at(j+1,.52));
      m.turf.quad(at(j,1),at(j,.52),at(j+1,.52),at(j+1,1));
    }
    for(let i=0;i<35;i++) {
      const t=trees.random()*tau,r=.89*Math.sqrt(trees.random());
      const u=x+r*w*Math.cos(t), v=z+r*d*Math.sin(t);
      if(pathDistance(u,v,shoulder)<3.4||pathDistance(u,v,spurs[2])<2.05) continue;
      plants.tuft([leaf.panicle,leaf.pink,leaf.gold,leaf.silver][i%4],u,rise(r)-.095,v,1.26,.82,3);
    }
  }
  for(const [x,z] of [[3.2,-51.48],[14.5,-51.4],[29.6,-68.4],[33.4,-74.3],[44.9,-84],
    [51,-94],[61.2,-95.8],[49.2,-108.1],[59.8,-116.5],[66,-111],[69,-80]]) {
    plants.tree(trees.random()>.6?'plane':'camphor',x,.245,z,6.65+trees.random()*2.2,3.18);
  }
  for(let j=0;j<170;j++) {
    const route=spurs[2],i=1+Math.floor(trees.random()*(route.length-1));
    const gap=1.42+trees.random()*1.12;
    const [x,z]=offset(...between(route[i-1],route[i],trees.random()),angle(route[i-1],route[i]),0,gap);
    plants.tuft([leaf.panicle,leaf.blade,leaf.gold,leaf.verbena,leaf.nemophila][j%5],x,y,z,.71,.52+.44*trees.random());
  }
}

// In front of the gallery the trees are set into square steel grates.
// On the wharf they stand instead in two staggered arrays of round tubs.
function quayTrees(q:Shore) {
  const {m,box,fill,strip,plants,trees,light}=q;
  for(const u of [84.45,91.95,99.45]) for(const v of [.62,8.04,15.46,22.88]) {
    if(Math.abs(v-15.46)<1)continue;
    box(m.girder,u,.239,v,2.71,.043,2.72);
    box(m.tie,u,.27,v,2.41,.024,2.41);
    for(let j=-3;j<=3;j++)box(m.dark,u+j*.304,.291,v,.045,.027,2.406);
    plants.tree('plane',u,.289,v,6.77+trees.random()*1.48,2.41);
    light.shade([u,grade,v],2.24,2.31);
  }
  for (const [a,n] of [[12,6],[70.56,5]]) for(let i=0;i<4;i++)for(let j=0;j<n;j++){
    const u=118.55+i*3.73,v=a+j*4.29;
    const shape=ring(u,v,.589,10);
    fill(m.salt,shape,.968,.207);
    fill(m.coping,ring(u,v,.637,10),1.053,.949);
    fill(m.tie,ring(u,v,.538,10),1.056);
    plants.bush(u,1.057,v,.904,1.34,j%4===1);
    light.shade([u,grade,v],1.151,1.117);
  }
  const grass: Plan=[[78,-10],[78,-49.5],[107.3,-48.1],[107,-10]];
  fill(m.turf,grass,.283,.19);
  for(const x of [81.9,93.2,103.6])for(const z of [-45.5,-34.6,-21.1,-14.6]) {
    plants.tree('lime',x,.282,z,6.2+trees.random()*2.2,2.95);
  }
  for (const v of [-40.1,-31.6,-23,-14.55])q.bench([107.68,v],Math.PI*.5);
  strip(m.track,[[109.4,-126],[109.4,-58.6],[109.37,-9.7],[104.7,-3.4]],3.48,.261);
  strip(m.pale,[[76.2,-11.4],[76.1,-54.1]],2,.276);
  fill(m.moss,[[77,-58.4],[76.6,-125.95],[119.51,-125.95],[116.78,-85.82],[112.1,-57.84]],.247,.14);
  strip(m.flag,[[81.2,-125.96],[99.74,-110.86],[132.43,-80.16],[edge(-77.7)-16,-77.7]],3.2,.294);
  for(const [u,v] of [[80,-104],[85,-92],[81,-79],[98,-78],[103,-58.95],[103,-92],[103,-117],[114,-101],
    [114,-120],[117,-111],[117,-92]]) {
    plants.tree('camphor',u,.247,v,6.67+trees.random()*2,2.95);
    plants.bush(u+1.2,.247,v+.91,1.34,.91);
  }
}

export function gardens(q:Shore) {
  forecourt(q);
  railMeadow(q);
  whiteGarden(q);
  quayTrees(q);
  // Low groundcover between the rail and the parallel walking path.
  for(let i=1;i<meadowTrack.length;i++) {
    const a=meadowTrack[i-1], b=meadowTrack[i];
    for(let j=0;j<5;j++){
      const [x,z]=offset(...between(a,b,(j+.21)/5),angle(a,b),0,-1.6-q.trees.random()*.407);
      q.plants.tuft([leaf.blade,leaf.silver,leaf.gold][(i+j)%3],x,.246,z,.718,.37+q.trees.random()*.174);
    }
  }
}
