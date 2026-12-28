import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { floor, ground, quarter, signs, type Studio, type Frame, type Paint } from './space-shanghai-hang-seng-kit';

// Senmao's typical plan gives 44.60 m across, a 6.40 m structural bay and
// two 6.30 m end bays. The corners of the shaft are glazed returns, not
// bevels. The second ledge at the 45th storey steps in again.
const cornice = floor(8), head = floor(45), roof = ground+186.1;
const jamb = 16.86, radius = 22.3, glassLine = 20.82;
const outside = 22.56;
function notched(half: number, shoulder: number): Plan {
  return [
    [-shoulder,-half],[shoulder,-half],[shoulder,-shoulder],[half,-shoulder],
    [half,shoulder],[shoulder,shoulder],[shoulder,half],[-shoulder,half],
    [-shoulder,shoulder],[-half,shoulder],[-half,-shoulder],[-shoulder,-shoulder],
  ];
}

// Mirrored returns need opposed normals so the reveals cast shadows on
// both sides of the glazed spine.
function reveal(f: Frame, mat: Paint, x: number, low: number, high: number, inner: number, outer: number) {
  const a=x>0?inner:outer,b=x>0?outer:inner;
  f.quad(mat,[x,low,a],[x,low,b],[x,high,b],[x,high,a]);
}

// Continuous spandrels and short solid piers leave true, deep punched
// openings. Sharing the courses avoids coincident faces between bays.
function band(k: Studio, f: Frame, side: number, story: number, start: number, end: number,
  span: number, first: number, count: number, half: number, low: number, high: number, z: number,
  makeClear: boolean, seed: number) {
  const {m} = k;
  const base = floor(story), top = floor(story+1);
  const l = Math.min(side*start,side*end), r = Math.max(side*start,side*end);
  const behind = z-.23;
  f.face(m.stone,l,r,base,low,z);
  f.face(m.stone,l,r,high,top,z);
  if (makeClear) {
    f.face(m.plaster,r,l,base,low,z-.56);
    f.face(m.plaster,r,l,high,top,z-.56);
  }
  let previous = l;
  for (let j=0;j<count;j++) {
    const x = side*(first+span*(side===1?j:count-1-j));
    const a = x-half, b = x+half;
    f.face(m.stone,previous,a,low,high,z);
    if (makeClear) f.face(m.plaster,a,previous,low,high,z-.56);
    const d = makeClear ? z-.56 : behind;
    f.quad(m.reveal,[a,low,z],[a,low,d],[a,high,d],[a,high,z]);
    f.quad(m.reveal,[b,low,d],[b,low,z],[b,high,z],[b,high,d]);
    f.quad(m.reveal,[a,high,z],[a,high,d],[b,high,d],[b,high,z]);
    f.quad(m.reveal,[a,low,d],[a,low,z],[b,low,z],[b,low,d]);
    f.face(makeClear?m.glass:m.blue,a,b,low,high,behind,seed+j+.033,story+.048,.934,.905);
    if (makeClear || story<8) {
      f.bar(m.frame,[a,low,behind+.01],[b,low,behind+.01],.078,4,.072);
      f.bar(m.frame,[a,high,behind+.01],[b,high,behind+.01],.078,4,.087);
      if (makeClear) {
        for (const u of [a,b]) f.bar(m.frame,[u,low,behind],[u,high,behind],.068);
      } else {
        f.face(m.reveal,a,b,high,top,z+.025);
        f.face(m.reveal,a,b,base,low,z+.025);
        f.bar(m.metal,[a,high-.43,behind],[b,high-.43,behind],.064,4,.065);
      }
    }
    previous=b;
  }
  f.face(m.stone,previous,r,low,high,z);
  if (makeClear) f.face(m.plaster,r,previous,low,high,z-.56);
}

function middle(k: Studio, f: Frame, index: number) {
  const {m} = k;
  const seed = index*47;
  f.face(m.spine,-3.2,3.2,cornice,head,21.83,seed,8,4,37);
  for(let i=-2;i<=2;i++)f.bar(m.frame,[i*1.6,cornice,21.885],[i*1.6,head,21.885],.075);
  for (const s of signs) {
    reveal(f,m.reveal,s*3.2,cornice,head,21.83,radius);
    reveal(f,m.stone,s*jamb,cornice,head,radius,glassLine);
    const clear = (index===0&&s===-1)||(index===1&&s===1);
    for (let i=8;i<45;i++) {
      const y=floor(i);
      band(k,f,s,i,3.2,jamb,3.2,4.8,4,.824,y+.78,y+2.684,radius,clear&&i===44,seed+(s>0?8:14));
    }
    const l = s===1?jamb:-glassLine, r = s===1?glassLine:-jamb;
    const top = clear ? floor(44) : head;
    f.face(m.spine,l,r,cornice,top,glassLine,seed+(s>0?22:26),8,3,clear?36:37);
    if (clear) {
      f.face(m.glass,l,r,top+.642,head-1.03,glassLine);
      f.box(m.frame,(l+r)/2,top+.328,glassLine-.022,r-l,.652,.185);
      f.box(m.frame,(l+r)/2,head-.529,glassLine-.022,r-l,1.048,.185);
    }
    for(let j=0;j<=3;j++) {
      const u = l+(r-l)*j/3;
      if (s===-1&&j===0) continue;
      f.bar(m.frame,[u,cornice,glassLine+.025],[u,head,glassLine+.025],.086);
    }
    for(let i=8;i<45;i++) {
      const y = floor(i)+.257;
      f.face(m.frame,l,r,y,y+.122,glassLine+.064);
    }
  }
  for (let i=8;i<45;i++) f.face(m.frame,-3.2,3.2,floor(i)+.257,floor(i)+.379,21.92);
}

function lowRise(k: Studio, f: Frame, index: number) {
  const {m} = k;
  const seed=index*41;
  f.face(m.spine,-1.62,1.62,floor(3),cornice,22.03,seed,3,2,5);
  f.bar(m.frame,[0,floor(3),22.04],[0,cornice,22.04],.082);
  for (const s of signs) {
    const offset = s>0?1:0;
    const start=1.62, end=18.39;
    reveal(f,m.reveal,s*start,floor(3),cornice,22.03,outside);
    for (let i=3;i<8;i++) {
      const y=floor(i);
      band(k,f,s,i,start,end,3.2,3.2,5,.907,y+.664,y+2.833,outside,false,seed+offset*12+2);
    }
    for (let i=0;i<=5;i++) {
      const x = s*(start+i*3.2);
      f.box(m.stone,x,(cornice+floor(3))*.5,outside+.05,.245,cornice-floor(3),.131);
    }
    const l = s>0?end:-22.13,r = s>0?22.13:-end;
    f.face(m.spine,l,r,floor(3),cornice,22.13,seed+23+offset*4,3,3,5);
    reveal(f,m.reveal,s*end,floor(3),cornice,outside,22.13);
    for (let i=0;i<=2;i++){
      const x=l+(r-l)*(i+1)/3;
      f.bar(m.frame,[x,floor(3),22.15],[x,cornice,22.15],.093);
    }
  }
  f.box(m.coping,0,cornice-.157,22.482,44.246,.328,.718);
  f.box(m.coping,22.482,cornice-.157,22.482,.718,.328,.718);
  f.face(m.line,-22.61,22.61,cornice-.367,cornice-.306,22.746);
}

function attic(k: Studio, f: Frame, index: number) {
  const {m} = k;
  const half = 5.38, capY=roof-.98, rise=1.52;
  const arc = (x: number) => capY - rise*(x/half)**2;
  const x0=-half,x1=half;
  for(let i=0;i<14;i++) {
    const a = x0+(x1-x0)*i/14, b = x0+(x1-x0)*(i+1)/14;
    f.quad(m.crown,[a,arc(a),radius],[b,arc(b),radius],[b,roof,radius],[a,roof,radius]);
    f.quad(m.reveal,[a,arc(a),radius],[a,arc(a),21.83],[b,arc(b),21.83],[b,arc(b),radius]);
    f.bar(m.line,[a,arc(a)+.05,radius+.05],[b,arc(b)+.05,radius+.05],.095);
    const base=21.83;
    const style = k.batch(m.spine);
    const u=i*.5+index*11;
    style.quad(f.f(b,head,base),f.f(b,arc(b),base),f.f(a,arc(a),base),f.f(a,head,base),u+.5,45,u,47.63);
    if (i%2===0) f.bar(m.frame,[a,head,21.876],[a,arc(a),21.876],.095);
  }
  for (const s of signs) {
    f.box(m.crown,11.12*s,roof-1.73,radius-.17,11.48,3.46,.34);
    let left = half;
    for (const x of [8,11.2,14.4]) {
      const u=x-.829,v=x+.829;
      f.box(m.crown,s*((left+u)*.5),(head+roof-3.46)*.5,radius-.165,u-left,roof-3.46-head,.33);
      f.face(m.blue,Math.min(s*u,s*v),Math.max(s*u,s*v),head,roof-3.46,21.98,index*35+x*5,45,1,2);
      for(const y of [head+1.95,head+3.9,head+5.85])f.bar(m.frame,[u*s,y,22.03],[v*s,y,22.03],.073,4,.106);
      left=v;
    }
    f.box(m.crown,s*((left+jamb)*.5),(head+roof-3.46)*.5,radius-.165,jamb-left,roof-3.46-head,.33);
    const a=s>0?jamb:-20.23,b=s>0?20.23:-jamb;
    f.face(m.spine,a,b,head,roof-2.28,jamb-.128,index*35+18,45,2,2);
    f.box(m.crown,s*18.545,roof-1.14,jamb-.18,3.37,2.28,.36);
    f.box(m.crown,s*21.08,(head+roof)*.5,jamb-.18,1.70,roof-head,.36);
    if(s>0)f.box(m.crown,jamb-.157,(head+roof)*.5,jamb-.157,.314,roof-head,.314);
    f.bar(m.frame,[s*18.55,head,jamb-.086],[s*18.55,roof-2.28,jamb-.086],.082);
    f.box(m.coping,s*19.572,roof+.063,jamb-.073,5.411,.126,.306);
  }
  f.box(m.coping,0,roof+.073,22.253,33.89,.146,.299);
}

function barrel(k: Studio, f: Frame, half: number, spring: number, rise: number, z: number,
  depth: number, trim: Paint, crown: boolean) {
  const {m}=k;
  const count=crown?32:20;
  const arc=(x:number)=>spring+rise*(1-(x/half)**2);
  const h=crown ? .39 : .52;
  for(let i=0;i<count;i++) {
    const a=-half+2*half*i/count,b=-half+2*half*(i+1)/count;
    const y=arc(a),v=arc(b);
    f.quad(trim,[a,y-h,z],[b,v-h,z],[b,v,z],[a,y,z]);
    f.quad(trim,[a,y,z],[b,v,z],[b,v,z-depth],[a,y,z-depth]);
    f.quad(trim,[a,y-h,z-depth],[b,v-h,z-depth],[b,v-h,z],[a,y-h,z]);
    f.quad(trim,[a,y,z-depth],[b,v,z-depth],[b,v-h,z-depth],[a,y-h,z-depth]);
    f.bar(m.line,[a,y-.078,z+.035],[b,v-.078,z+.035],.094);
    if(crown){
      const gableY = (u:number) => Math.abs(u)>10 ? roof+3.94 : roof+.88;
      const base=gableY((a+b)*.5);
      f.quad(m.crown,[a,base,z-.195],[b,base,z-.195],[b,v-h,z-.195],[a,y-h,z-.195]);
      f.quad(m.reveal,[a,base,z-.39],[a,y-h,z-.39],[b,v-h,z-.39],[b,base,z-.39]);
      f.quad(m.coping,[a,base,z-.39],[b,base,z-.39],[b,base,z-.195],[a,base,z-.195]);
      if(i%4===0&&i>0)f.bar(m.reveal,[a,base,z-.168],[a,y-h,z-.168],.051);
      const inner=(u:number)=>Math.max(9.786,Math.abs(u));
      f.bar(m.metal,[a,y-.276,z-depth],[a,y-.276,inner(a)],.203,4,.185);
      f.bar(m.frame,[a,y-.408,(z-depth+inner(a))*.5],[b,v-.408,(z-depth+inner(b))*.5],.154);
      if(a>9)f.bar(m.frame,[a,y-.367,inner(a)],[b,v-.367,inner(b)],.149);
    }else{
      const back=i%5===0;
      f.quad(m.crown,[a,roof+.05,z-.059],[b,roof+.05,z-.059],[b,v-h,z-.059],[a,y-h,z-.059]);
      f.quad(m.reveal,[a,roof+.05,z-.243],[a,y-h,z-.243],[b,v-h,z-.243],[b,roof+.05,z-.243]);
      if(back&&i>0)f.bar(m.reveal,[a,roof+.16,z-.036],[a,y-h,z-.036],.042);
    }
  }
}

function lantern(k:Studio) {
  const {root,m}=k;
  // Two nested sets of four curved screens and the open slats between
  // them enclose the square emergency landing pad seen in the aerial.
  const high = ground+203.35, deck=ground+200.53;
  root.box(m.slab,0,(deck+roof)/2,0,18.55,deck-roof,18.55);
  for(let i=0;i<4;i++){
    const f=root.sub(0,0,quarter*i);
    barrel(k,f,14.57,roof+4.66,5.73,15.69,.87,m.slab,true);
    barrel(k,f,9.86,high-2.78,2.78,9.86,.718,m.slab,false);
    f.box(m.crown,14.94,roof+2.25,14.94,2.22,4.5,2.22);
    f.drum(m.white,14.94,roof+4.79,14.94,.934,.434,.89,16);
    f.add(m.white,new THREE.SphereGeometry(.897,12,5,0,2*Math.PI,0,quarter),14.94,roof+5,14.94);
    for (const x of [-10.41,10.41]) {
      f.bar(m.frame,[x,roof,15.18],[x,roof+6.91,15.18],.342);
      f.bar(m.frame,[x,roof+.03,15.18],[x,roof+6.64,10],.232);
    }
    f.box(m.coping,0,roof+.637,15.28,20.18,.49,.72);
    f.box(m.reveal,0,roof+.197,15.234,20.126,.395,.382);
    f.badge(-6.33,roof+5.77,15.551,2.12);
    f.title(m.ink,'恒生',2.58,roof+5.71,15.481,10.88,4.26,.42);
    f.bar(m.white,[-5.245,deck+.016,5.34],[5.435,deck+.016,5.34],.19,4,.027);
    for(const x of [-6.4,0,6.4]) {
      f.box(m.frame,x,roof+.263,18.36,1.4,.244,.658);
      f.box(m.line,x,roof+.431,18.24,1.12,.122,.32);
    }
  }
  root.add(m.white,new THREE.RingGeometry(2.31,2.64,36).rotateX(-quarter),0,deck+.031,0);
  for(const s of signs)root.box(m.white,s*.731,deck+.032,0,.293,.025,2.69);
  root.box(m.white,0,deck+.032,0,1.169,.025,.307);
}

export function tower(k: Studio) {
  const {m,slab}=k;
  slab(m.slab,notched(outside-.096,22.104),cornice-.268,.261);
  slab(m.coping,notched(radius+.06,glassLine+.06),head-.146,.153);
  slab(m.slab,notched(radius-.113,jamb-.089),roof-.217,.273);
  for(let i=0;i<4;i++) {
    const f=k.root.sub(0,0,i*quarter);
    lowRise(k,f,i);
    middle(k,f,i);
    attic(k,f,i);
  }
  lantern(k);
}
