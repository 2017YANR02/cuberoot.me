import { across, at, front, grade, pair, pi, type Hotel, type Opening, type Plan } from './space-shanghai-bund-waterhouse-kit';
import type { Vec3 } from './space-state';

// Preserve the short gabled frontage north of the corner. It shares the
// Way with the hotel but is separated from the later steel addition by an
// alley. Its eaves and plain joinery are estimates from the 2010 river view.
function laneHouses(k:Hotel) {
  const {m,wall,box,beam}=k;
  const f=across(38.855,-22.739,-pi/2-.085), d=20.98;
  for(const [i,[a,b,h,t]] of [[0,4.08,3.848,5.232],[4.08,13.864,6.296,9.054],[13.864,22.389,5.983,8.19]].entries()) {
    const mid=(a+b)/2, w=b-a, u=at(f,a,0);
    const base:Opening[]=[[.374,1.555,grade,2.531,m.walnut]];
    if(i){
      for(let j=0;j<3;j++){
        const x=(w-2.1)*(j+.5)/3+1.96;
        base.push([x-.612,x+.612,1.008,2.488,m.shadow,2]);
        base.push([x-.616,x+.616,3.976,5.635,j===i?m.room:m.shadow,2]);
      }
      base.push([.472,1.594,3.926,5.745,m.shadow,2]);
      for(const y of [3.296,h-.126]) box(m.soot,w/2,y,.04,w,.173,.152,u);
      box(m.seam,mid,3.418,.641,w-.374,.106,1.489,f);
      for (let j=0;j<7;j++) box(m.iron,mid-w*.391+.13*w*j,3.174,.374,.036,.52,.041,f);
    }
    wall(u,0,w,grade-.06,h,.227,i===2?m.lime:m.render,base);
    const rear=at(f,b,-d,pi);
    wall(rear,0,w,grade-.06,h,.254,m.render,i===0?[]:[
      [w*.25-.638,w*.25+.638,h-2.31,h-.68,m.shadow,2],
      [w*.75-.638,w*.75+.638,h-2.31,h-.68,m.shadow,2],
    ]);
    const face=i===0?m.soot:m.render;
    face.triangle(f(a,h,0),f(b,h,0),f(mid,t,0));
    face.triangle(f(b,h,-d),f(a,h,-d),f(mid,t,-d));
    if(i===0) wall(at(f,a,-d,pi/2),0,d,grade-.081,h,.236,m.soot);
    if(i===2) wall(at(f,b,0,-pi/2),0,d,grade-.082,h,.222,m.lime);
    if(i===1) {
      wall(at(f,a,-d,pi/2),0,d,3.848,h,.227,m.lime);
      wall(at(f,b,0,-pi/2),0,d,5.983,h,.224,m.render);
    }
    // The tiled ridges fall away from the river. Do not place a flat
    // placeholder under the old pitched silhouettes.
    for(const s of pair) {
      const e=mid+s*w*.5;
      const p=(x:number,y:number,z:number)=>f(x,y,z);
      const a0=p(e,h,.27),a1=p(mid,t,.27),b1=p(mid,t,-d-.157),b0=p(e,h,-d-.157);
      const tile=i===2?m.brick:m.soot;
      if(s<0) tile.quad(a0,a1,b1,b0); else tile.quad(b0,b1,a1,a0);
      beam(m.seam,[e,h,.264],[mid,t,.264],.149,4,f);
      beam(m.iron,[e,h,-d-.145],[e,h,.29],.153,6,f);
      for(let j=1;j<9;j++){
        const x=e+(mid-e)*j/9, y=h+(t-h)*j/9+.018;
        beam(m.seam,[x,y,-d-.135],[x,y,.241],.034,4,f);
      }
    }
    beam(m.seam,[mid,t+.068,.319],[mid,t+.068,-d-.261],.153,6,f);
    if(i>0) {
      box(m.iron,mid,h+.306,.014,.921,.532,.056,f);
      for(let j=0;j<5;j++) box(m.lime,mid,h+.071+.111*j,.049,.92,.042,.045,f);
    }
    box(m.lime,mid,.918,.521,w-.074,1.494,.177,f);
    box(m.soot,mid,1.677,.521,w-.077,.098,.252,f);
    for(const x of [a+.041,b-.044]) box(m.soot,x,1.113,.518,.075,1.786,.227,f);
  }
}

function pavement(k:Hotel) {
  const {m,box,slab,beam}=k;
  const edge:Plan=[[-4.574,.002],[-4.574,3.745],[43.66,3.745],[44.609,3.618],
    [45.71,3.118],[46.68,2.152],[47.02,.744],[46.878,-.278],[38.081,-45.562],
    [15.729,-43.653],[17.48,-22.137],[36.64,-21.256],[38.82,-5.716],[34.916,-.313],[0,-.313],[0,.002]];
  slab(m.curb,edge,.215,.188);
  for(let i=1;i<8;i++) {
    const [x,z]=edge[i], [u,v]=edge[i+1];
    beam(m.lime,[x,.166,z],[u,.166,v],.126);
  }
  for(const x of [1.5,8.5,16.57,22.406,30.848,39.785]) {
    box(m.iron,x,.222,3.589,.661,.012,.198);
    for(let i=0;i<9;i++) box(m.soot,x-.276+i*.07,.234,3.592,.041,.012,.211);
  }
  for(const x of [1.2,11.5,17.875,28.231,31.241,38.79]) {
    box(m.soot,x,.256,2.946,.221,.088,.217);
    box(m.iron,x,.529,2.943,.134,.551,.13);
    box(m.nickel,x,.771,2.943,.138,.077,.133);
  }
  for(const x of [12.873,23.845,37.934]){
    k.drum(m.soot,x,.222,1.536,.384,.013,front,.384,16);
    k.drum(m.iron,x,.234,1.536,.351,.011,front,.351,16);
    for(let j=0;j<6;j++) box(m.soot,x-.204+j*.083,.243,1.536,.047,.01,.439);
  }
  const marker=across(40.914,2.779,-.376);
  beam(m.iron,[0,.202,0],[0,2.951,0],.052,6,marker);
  box(m.shadow,0,2.607,.047,.621,.704,.051,marker);
  box(m.plaster,0,2.54,.084,.114,.422,.024,marker);
  box(m.rust,0,2.765,.084,.457,.119,.029,marker);
}

function serviceLines(k:Hotel) {
  const {m,beam,drum,box}=k;
  const posts:Plan=[[-3.353,3.112],[20.26,3.109],[43.697,2.218],[43.331,-13.922],[38.283,-40.094]];
  for(const [i,[x,z]] of posts.entries()){
    const f=across(x,z,i===2?-.746:i>2?-pi/2:0);
    drum(m.render,x,5.149,z,.148,9.886,front,.096,9);
    for (const y of [3.44,5.815,8.333,9.244,9.844]){
      drum(m.iron,x,y,z,.149,.047,front,.148,9,true);
    }
    for (const y of [8.268,9.371]) {
      box(m.iron,0,y,.007,.087,.085,1.58,f);
      for(const q of [-.621,-.291,.287,.628]){
        drum(m.soot,0,y+.111,q,.044,.171,f,.042,7);
        drum(m.lime,0,y+.194,q,.064,.038,f,.056,7,true);
      }
    }
    if(i===2||i===3) {
      beam(m.iron,[0,6.416,0],[0,7.194,1.289],.071,6,f);
      beam(m.iron,[0,7.194,1.289],[0,7.32,2.186],.081,6,f);
      box(m.soot,0,7.329,2.318,.348,.137,.652,f);
      box(m.lamp,0,7.247,2.369,.277,.044,.494,f);
    }
    if(i===1||i===2){
      box(m.soot,.26,3.84,.078,.438,.618,.281,f);
      box(m.lime,.26,3.844,.228,.396,.577,.058,f);
      for(let j=0;j<4;j++) box(m.iron,.261,3.737+.041*j,.257,.273,.014,.014,f);
      const cable:Vec3[]=Array.from({length:15},(_,j)=>f(.236+.201*Math.sin(2*pi*j/15),4.61+.324*Math.cos(2*pi*j/15),.133));
      m.iron.chain(cable,.024,4,true);
    }
  }
  for(let i=1;i<posts.length;i++) {
    for(let j=0;j<7;j++){
      const level=j<4?9.587:8.482;
      const q=[-.621,-.291,.287,.628][j%4];
      const anchor=(n:number)=>{
        const [x,z]=posts[n];
        return across(x,z,n===2?-.746:n>2?-pi/2:0)(0,level,q);
      };
      const a=anchor(i-1), b=anchor(i), drop=.38+(j%4)*.11;
      const p:Vec3[]=Array.from({length:11},(_,n)=>{
        const t=n/10;
        return [a[0]*(1-t)+b[0]*t,level-drop*4*t*(1-t),a[2]*(1-t)+b[2]*t];
      });
      m.iron.chain(p,.012+j*.0017);
    }
  }
}

export function maojiayuanLane(k:Hotel) {
  pavement(k); laneHouses(k); serviceLines(k);
}
