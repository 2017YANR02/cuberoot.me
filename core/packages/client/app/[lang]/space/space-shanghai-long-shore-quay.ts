import { between, length, type Plan, type Point } from './space-shanghai-block';
import { offset } from './space-xuhui-kit';
import { leaf } from './space-xuhui-botany';
import { bends, edge, grade, trolleyInset } from './space-shanghai-long-shore-survey';
import { angle, mix, up, type Shore } from './space-shanghai-long-shore-kit';
import type { Vec3 } from './space-state';

const at = (v:number,d:number):Point=>[edge(v)-d,v];

// The road front, museum footprint and river have independent alignments.
// The recess in the middle clears the end of the original coal hopper.
function paving(q:Shore) {
  const {m,fill,strip}=q;
  const street:Plan=[[76,-126],[76,54],[95.7,54],[95.7,66],[76,66],[76,151.6],
    [85.7,166.6],[93.4,184.7],[96.8,204.8],[96.6,256.5],[98.31,288.5],[103.36,312]];
  const pavement=bends.map(v=>at(v,38)).reverse();
  fill(m.flag,[...street,...pavement],grade,-.094);

  for(let j=1;j<bends.length;j++){
    const a=bends[j-1], b=bends[j];
    const n=Math.ceil((b-a)/13.1);
    for(let i=0;i<n;i++) {
      const lo=mix(a,b,i/n), hi=mix(a,b,(i+1)/n);
      for(const x of [0,19]) {
        m.quay.quad(up(at(lo,x+19),grade),up(at(hi,x+19),grade),up(at(hi,x),grade),up(at(lo,x),grade));
      }
    }
  }
  // Transverse timber, stone and the red two-way lane are separate
  // finishes. Keep the outer course between the crane bogies unobstructed.
  // At the end sections trim to V, the shared edge with the next
  // reach. Constant perpendicular offsets are used between the bends.
  function course(b:typeof m.flag,d:number,w:number,h:number) {
    let run=0;
    for(let j=1;j<bends.length;j++) {
      const a=bends[j-1],r=bends[j],span=length(at(a,0),at(r,0));
      const pos=(v:number,s:number)=>{
        const k=Math.hypot(1,(edge(v+1)-edge(v-1))*.5);
        return up(at(v,(d+w*.5*s)*k),h);
      };
      b.quad(pos(a,-1),pos(a,1),pos(r,1),pos(r,-1),run,d-w*.5,run+span,d+w*.5);
      run+=span;
    }
  }
  course(m.plank,1.68,2.04,.224);
  course(m.asphalt,4.257,3.044,.222);
  course(m.track,8.18,2.89,.234);
  for(const d of [6.79,9.57])course(m.coping,d,.064,.245);
  for(const d of [5.95,6.04,6.13,6.22])course(m.salt,d,.053,.236);
  for(let v=-124;v<310;v+=2.18) {
    strip(m.coping,[at(v,8.18),at(v+.777,8.18)],.051,.248);
  }
  // A short pair of chevrons on each half of the lane.
  for(let v=-103;v<309;v+=49)for(const s of [-1,1]) {
    const d=8.18+s*.682;
    strip(m.coping,[at(v,d-.239),at(v+s*.57,d),at(v,d+.239)],.064,.251);
  }
}

function parapet(q:Shore) {
  const {m,box,light}=q;
  for(let i=1;i<bends.length;i++){
    const lo=bends[i-1],hi=bends[i], span=length(at(lo,0),at(hi,0));
    const base=(v:number,d:number,h:number)=>up(at(v,d),h);
    // The footing penetrates below the water plane. Only the outboard
    // stone face, bronze tide band and low lip are visible from a boat.
    const face=(b:typeof m.salt,d:number,h:number,x:number,y:number)=>{
      b.quad(base(lo,d,h),base(lo,x,y),base(hi,x,y),base(hi,d,h),0,h,span,y);
    };
    face(m.salt,-.043,-1.4,-.043,.17);
    face(m.ore,-.051,.17,-.051,.236);
    face(m.salt,-.053,.236,-.053,.362);
    face(m.pale,-.053,.362,.648,.362);
    face(m.pale,.648,.362,.648,.191);
    for(const [d,h,w] of [[.342,1.421,.073],[.38,1.197,.025],[.439,1.002,.026],
      [.517,.809,.03],[.551,.644,.031],[.481,.466,.045]]){
      m.steel.strut(base(lo,d,h),base(hi,d,h),w,6);
    }
    const n=Math.ceil(span/2.252);
    for(let j=0;j<n;j++){
      const v=mix(lo,hi,(j+.1)/n);
      m.girder.chain([base(v,.461,.353),base(v,.571,.69),base(v,.34,1.42)],.066,4,false,.088);
      if(j%9===4) {
        m.amber.strut(base(v-.64,.391,1.374),base(v+.64,.391,1.374),.036);
        light.lamp(base(v,1.41,1.34),3.12,.29);
      }
    }
  }
  // Four amber floodlights on each frame wash the stone between
  // the old undercarriages. The bodies of the lamps are in longWharf.
  for(const v of [-61.96,237])for(const s of [-1,1]){
    const t=angle(at(v,0),at(v+1,0))-Math.PI*.5;
    const f=(u:number,z:number)=>up(offset(...at(v,trolleyInset),t,u,z),grade);
    light.shade(f(5.12*s,0),2.09,8.73,t,.43);
    light.lamp(f(3.8*s,-4.52),6.89,.73);
    light.lamp(f(3.8*s,4.52),6.89,.73);
  }
  // The old cast-iron mooring heads are outboard of the safety railing.
  for(let v=-114;v<305;v+=29.3){
    const a=at(v,-.131), t=angle(at(v,0),at(v+1,0));
    box(m.dark,a[0],.355,a[1],.93,.114,.516,t);
    for(const d of [-.22,.22]){
      const [x,z]=offset(...a,t,d,0);
      m.dark.strut([x,.403,z],[x,.716,z],.217,8);
      box(m.dark,x,.743,z,.31,.086,.292,t);
    }
  }
}

function lanterns(q:Shore) {
  const {m,box,light,bench}=q;
  for(let v=-118;v<310;v+=17.612){
    if(Math.abs(v+62.2)<10 || Math.abs(v-237)<10)continue;
    const [x,z]=at(v,12.85);
    m.steel.strut([x,.198,z],[x,3.48,z],.12,7);
    m.opal.strut([x,3.47,z],[x,4.51,z],.152,7);
    box(m.steel,x,4.54,z,.139,.06,.138);
    box(m.girder,x,.382,z,.238,.381,.239);
    light.lamp([x,2.3,z],7,.56);
    light.shade([x,grade,z],.64,.61);
  }
  for(const v of [-110,-104,-95.5,-23,-17,-11,40,46,52,98,105,112,151,158,165,199,206,213,271,278,285]) {
    const t=angle(at(v,1),at(v+1,1));
    const seat=at(v,v<0||v>117?15.3:3.1);
    bench(seat,t,v<0||v>117?3.93:2.3,.222);
  }
  for(const v of [-77,53.9,173.8,270.2]){
    // Rescue cabinet with a hollow, painted life ring and its two ties.
    const t=angle(at(v,1),at(v+1,1)), a=at(v,.762);
    box(m.girder,a[0],1.064,a[1],.861,.841,.153,t);
    for(const d of [-.294,.294]) {
      const p=offset(...a,t,d,0);
      m.girder.strut(up(p,.192),up(p,.734),.076);
      m.steel.strut(up(p,.918),up(offset(...p,t,0,-.319),.918),.056);
    }
    const points:Vec3[]=[];
    for(let j=0;j<=16;j++){
      const theta=2*Math.PI*j/16;
      points.push(up(offset(...a,t,.301*Math.cos(theta),.144),1.075+.301*Math.sin(theta)));
      if(j>0)(j%4===1?m.coping:m.ember).strut(points[j-1],points[j],.115,6);
    }
  }
}

function southernPark(q:Shore) {
  const {m,fill,strip,box,plants,trees,bench}=q;
  const walk:Plan=[[86.31,68.32],[87.01,114.43],[87.8,124.34],[91,136.34],[97.74,155.43],
    [101.26,165.57],[105.99,183.29],[107.77,198.56],[107.45,273.67],[108.62,291.24],[111.76,311.82]];
  const inshore:Plan=[[89.64,106.46],[104.82,106.46],[116.48,191.92],[121.56,229.94],
    [126.75,277.44],[130.49,304.29],[114.43,307.73],[110.36,280.9],[110.84,192.47],[104.1,165.26],
    [95.47,140.5],[90.41,123.66]];
  fill(m.turf,inshore,.281,.191);
  fill(m.moss,[[98.95,198.62],[104.45,198.62],[104.73,281.82],[100.34,278.28]],.24,.158);
  strip(m.pale,walk,3.9,.267);
  const path:Plan=[[93.39,184.51],[105.99,183.29],[118.6,182.1],[151.45,179.67]];
  strip(m.flag,path,3.52,.302);
  // Additional red walkway and tapered planter strips visible against
  // the straight grey wall through the gap below the overhead conveyor.
  strip(m.track,[[118.6,182.1],[120.19,196.58],[115.9,200.74],[117.73,216.1],
    [121.68,217.63],[125.64,254.84],[119.39,260.97],[122.98,288.88],[131.57,292.68],[146.56,291.8]],2.8,.318);
  strip(m.pale,[[146.1,291.84],[163.63,299.54],[165.02,300.28],
    [164.1,300.71],[139.72,303.82]],2.86,.261);
  for(let j=0;j<11;j++) {
    const v=109.5+6.41*j, u=101.73+(v-106)*.148;
    plants.tree(j%2?'camphor':'lime',u,.291,v,6.91+trees.random()*1.92,2.56);
    plants.bush(u-1.11,.263,v+.77,1.15,.831);
    if(j%3===2)bench([u-3.59,v+1.34],1.426,3.71,.278);
  }
  for(let j=0;j<14;j++) {
    const v=191.8+8.22*j;
    const a=v<201?112.55:v>284?114.12:111.57;
    plants.tree(j%3?'plane':'camphor',a,.276,v,7.37+1.44*trees.random(),2.89);
    if(j>2&&j<11)plants.tree('lime',101.8,.24,v+2.32,5.4+trees.random()*2.4,2.214);
    for(let i=0;i<8;i++)plants.tuft(i%3?leaf.blade:leaf.gold,a+1.7+trees.random(),.286,v+i*.72,.874,.622);
  }
  for(let j=0;j<7;j++){
    const v=117+j*8.65,u=103.39+(v-117)*.131;
    m.coping.strut([u,.24,v],[u,8.84,v],.121,7);
    for(const s of [-1,1]){
      m.steel.strut([u,8.45,v],[u+s*.54,8.7,v],.097);
      box(m.opal,u+s*.54,8.66,v,.34,.071,.343);
    }
  }
  // Wood-topped terraces on the inland side of the second unloading
  // tower. Keep a gap opposite the cross-walk from Longteng Avenue.
  for(const [v0,v1] of [[122,141],[145,172.2],[190,218.3]]) {
    const t=Math.atan2(1,.122), len=(v1-v0)*1.0074;
    for(let j=0;j<3;j++){
      const u=118.5+.122*((v0+v1)*.5-106)+j*1.121;
      const h=.23+(3-j)*.19;
      box(m.ore,u,h*.5+.08,(v0+v1)*.5,len,h-.14,1.143,t);
      box(m.plank,u,h+.037,(v0+v1)*.5,len+.04,.107,1.115,t);
    }
    for(let j=0;j<37;j++){
      const v=mix(v0+.53,v1-.62,j/36);
      plants.tuft([leaf.silver,leaf.verbena,leaf.pink][j%3],117.33+.122*(v-106),.291,v,1.04,.88);
    }
  }
  for(const [v0,v1] of [[116,139],[146,173],[191,216]]) {
    const axis:Plan=[[edge(v0)-25.3,v0],[edge(v1)-25.3,v1]];
    const t=angle(axis[0],axis[1]);
    const span=length(axis[0],axis[1]);
    const [x,z]=between(axis[0],axis[1],.5);
    box(m.salt,x,.406,z,span,.412,3.51,t);
    box(m.coping,x,.668,z,span+.085,.099,3.62,t);
    box(m.moss,x,.737,z,span-.39,.084,3.21,t);
    for(let j=0;j<32;j++) {
      const [u,v]=offset(x,z,t,(j/31-.5)*(span-1.014),.92*(2*trees.random()-1));
      plants.tuft([leaf.panicle,leaf.pink,leaf.silver,leaf.purple][j%4],u,.79,v,1.45,.84+trees.random()*.41);
    }
  }
}

export function quay(q:Shore) {
  paving(q);
  parapet(q);
  lanterns(q);
  southernPark(q);
}
