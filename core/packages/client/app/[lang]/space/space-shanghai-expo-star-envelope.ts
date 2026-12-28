import { localFace, type Face } from './space-shanghai-block';
import { atRoof, bay, both, east, eave, half, mezz, west, type Start } from './space-shanghai-expo-star-kit';
import type { Vec3 } from './space-state';

// The apparent floating upper roof is independent of this corrugated skin.
// Leave the roof lights open through every folded strip on both pitches.
function pitchedRoof(k:Start) {
  const {m,box}=k;
  for (const side of both) {
    const point=(x:number,d:number,dy=0):Vec3=>[x,atRoof(d)+dy,d*side];
    const ridge=(d:number,y:number,p:number)=>m.steel.strut(point(-9*bay,d,y),point(9*bay,d,y),p);
    const strips=26, pitch=bay/strips;
    const profile=[0,.14,.5,.64,1], wave=[0,.042,.042,0,0];
    for(let j=-9;j<9;j++) {
      const a=bay*j,b=a+bay;
      const high=j>=-4 && j<1;
      const light=high?2.27:[-6,2,4,6].includes(j)?5.756:0;
      const near=light || .14;
      for(let r=0;r<strips;r++) {
        const edge=(q:number,d:number,dy=0)=>point(a+(r+profile[q])*pitch,d,wave[q]+dy);
        for(let q=0;q<4;q++) {
          m.aluminium.quad(edge(q,near),edge(q,eave),edge(q+1,eave),edge(q+1,near));
          // A subtly darker return along each open eave reads in low views.
          m.steel.quad(edge(q,eave),edge(q,eave,-.072),edge(q+1,eave,-.072),edge(q+1,eave));
        }
        const x=a+(r+.5)*pitch;
        // Trapezoidal backs of the deck visible in the galleries.
        m.steel.quad(point(x-.057,near,-.084),point(x-.057,eave-.01,-.084),
          point(x+.057,eave-.01,-.084),point(x+.057,near,-.084));
      }
      m.iron.quad(point(a,near,-.066),point(a,eave-.018,-.066),
        point(b,eave-.018,-.066),point(b,near,-.066));
      if(light) {
        m.glass.quad(point(a,.14),point(a,light),point(b,light),point(b,.14));
        m.silver.strut(point(a,light),point(b,light),.141,4,.24);
        for(let r=1;r<6;r++) {
          const x=a+bay*r/6;
          m.steel.strut(point(x,.14,-.042),point(x,light,-.042),.053,4,.128);
          m.silver.strut(point(x,.14,.031),point(x,light,.031),.075,4,.032);
        }
        const count=high?3:6;
        for(let r=1;r<count;r++) {
          const d=.14+(light-.14)*r/count;
          m.silver.strut(point(a,d,-.032),point(b,d,-.032),.066,4,.106);
        }
      }
    }
    for (const d of [6.456,7.71,9.173,10.717,12.263,13.46]) ridge(d,-.145,.133);
    // A set of tapering, haunched rafter ends, in place of horizontal
    // ties across the ridge. Web and flanges are separate shadow edges.
    for(let j=-9;j<=9;j++) {
      const x=j*bay;
      const stations=[.052,7.49,13.34], depth=[.472,.578,.207];
      for(let i=0;i<2;i++) {
        const a=stations[i],b=stations[i+1];
        m.steel.quad(point(x,a,-.162),point(x,a,-depth[i]),
          point(x,b,-depth[i+1]),point(x,b,-.162));
        m.iron.strut(point(x,a,-depth[i]),point(x,b,-depth[i+1]),.245,4,.047);
        m.steel.strut(point(x,a,-.135),point(x,b,-.135),.229,4,.048);
      }
      // Knee plate and the exposed silver I columns. No centre posts.
      const z=side*(half-.155),h=atRoof(z)-.38;
      box(m.steel,x,h/2,z,.104,h,.368);
      for(const q of both) box(m.steel,x,h/2,z+q*.198,.311,h,.04);
      box(m.silver,x,.132,z,.371,.264,.493);
      box(m.iron,x,h-.358,z,.365,.59,.394);
      if(j>-9 && j<=7) {
        for(const q of both) for(const v of [0,1,2]) {
          box(m.silver,x+q*.221,h-.17-v*.124,z-side*.226,.047,.047,.031);
        }
      }
    }
    // Outer soffit rails and exposed down-lights continue into the
    // glazed end bays, including the open sheltered court at the east.
    for (let j=-9;j<9;j++) {
      const x=(j+.5)*bay;
      m.steel.strut(point(x,7.69,-.244),point(x,13.38,-.244),.101,4,.113);
      box(m.iron,x,4.278,side*12.88,.292,.115,.216);
      box(m.warm,x,4.21,side*12.88,.236,.031,.151);
    }
    ridge(.13,-.03,.146);
    for(const sign of both) {
      const x=sign*9*bay;
      m.silver.strut(point(x,.008,-.014),point(x,eave,-.014),.115,4,.159);
    }
  }
  box(m.silver,0,12.009,0,18*bay+.19,.133,.316);
  box(m.iron,0,11.703,0,18*bay,.407,.298);
  box(m.steel,0,11.464,0,18*bay,.064,.412);
}

// Full-height lights have a clear central 2.42 m passage only where
// a door is open. The leaves are stacked clear of the opening.
function sashes(k:Start,face:Face,left:number,right:number,h:number,count:number,door:boolean) {
  const {m}=k, head=2.584, mid=(left+right)/2;
  const panel=(l:number,r:number,b:number,t:number,d=0)=>{
    m.glass.quad(face(l,b,d),face(l,t,d),face(r,t,d),face(r,b,d),l,b,r,t);
  };
  const clear=1.21;
  if(door) {
    panel(left,mid-clear,0,head);
    panel(mid+clear,right,0,head);
    panel(left,right,head,h);
    for(const side of both) {
      const a=mid+side*clear,b=a+side*1.158;
      panel(a,b,.077,head-.074,.098);
      for(const x of [a,b]) m.silver.strut(face(x,0,.096),face(x,head,.096),.072);
      for(const y of [.088,1.121,head-.073]) m.silver.strut(face(a,y,.096),face(b,y,.096),.076);
      for(const y of [.792,1.343]) m.iron.strut(face(a+side*.134,y,.088),face(a+side*.134,y,.189),.034);
      m.steel.strut(face(a+side*.134,.735,.195),face(a+side*.134,1.411,.195),.036,8);
    }
    m.silver.strut(face(mid-2.449,head+.098,.067),face(mid+2.449,head+.098,.067),.145,4,.186);
    m.iron.strut(face(mid-.125,head+.073,.164),face(mid+.125,head+.073,.164),.058);
  } else panel(left,right,0,h);
  for(let i=0;i<=count;i++) {
    const x=left+(right-left)*i/count;
    const bottom=door && Math.abs(x-mid)<clear-.01?head:0;
    m.silver.strut(face(x,bottom,.006),face(x,h,.006),.057,4,.086);
  }
  for(const y of [.085,1.122,head,4.031,5.577,7.006]) {
    if(y>h-.04) continue;
    if(door && y<head) {
      m.steel.strut(face(left,y,.022),face(mid-clear,y,.022),.064);
      m.steel.strut(face(mid+clear,y,.022),face(right,y,.022),.064);
    } else m.steel.strut(face(left,y,.022),face(right,y,.022),.064);
  }
}

function endWalls(k:Start) {
  const {m,box,slab,guard,sign}=k;
  for (const side of both) {
    const x=side<0?west:east,h=side<0?mezz-.39:4.95;
    const f=localFace(x,0,-side*Math.PI/2);
    const l=7.315;
    sashes(k,f,-l,l,h,12,true);
    box(m.steel,x,h,0,.32,.203,2*l);
    for(let i=-6;i<6;i++) {
      const a=l*i/6,b=l*(i+1)/6;
      m.glass.quad(f(a,h+.054),f(a,atRoof(a)-.356),f(b,atRoof(b)-.356),f(b,h+.054));
      m.steel.strut(f(a,h),f(a,atRoof(a)-.225),.063,4,.106);
      m.iron.strut(f(a,atRoof(a)-.279),f(b,atRoof(b)-.279),.116,4,.134);
    }
    m.steel.strut(f(l,h),f(l,atRoof(l)-.225),.063,4,.106);
    for(const y of [h+1.24,6.735]) m.steel.strut(f(-l,y),f(l,y),.059,4,.096);
    box(m.steel,x,7.122,0,.166,.175,14.662);
  }
  const outer=-9*bay;
  const f=localFace(outer-.131,0,Math.PI/2);
  slab(m.deck,outer,west,-7.44,7.44,mezz,.274);
  box(m.silver,outer,mezz-.25,0,.265,.598,15.02);
  box(m.iron,outer-.131,mezz-.505,0,.039,.045,15.08);
  for (const side of both) {
    box(m.steel,west-bay/2,mezz-.282,side*7.46,bay,.478,.247);
    guard([outer,mezz,side*7.308],[west,mezz,side*7.308]);
  }
  guard([outer+.032,mezz,-7.304],[outer+.032,mezz,7.304],1.143,1.229);
  for(let i=-5;i<=5;i++) {
    const z=1.21*i;
    m.steel.strut([outer,mezz-.327,z],[west,mezz-.327,z],.083,4,.207);
  }
  // The entrance lettering is fixed to the projecting balcony fascia.
  sign(m.iron,f,'START',-1.161,mezz-.225,.002,2.976,.437,.086);
  sign(m.iron,f,'星美术馆',1.612,mezz-.225,.003,2.135,.434,.086);
  for(const side of both) {
    box(m.white,west-2.9,mezz-.455,3.29*side,4.462,.054,.079);
    box(m.steel,west-3,mezz-.389,3.29*side,4.835,.104,.124);
  }
}

function longWalls(k:Start) {
  const {m,box}=k;
  for (const side of both) {
    for(let j=-8;j<7;j++) {
      const x=(j+.5)*bay,z=half*side;
      const light=[-7,-6,1,2,4].includes(j) || (j===-1&&side>0);
      const door=side>0 && (j===-6 || j===1);
      if(light) {
        const f=localFace(x,z,side>0?0:Math.PI);
        sashes(k,f,-bay/2+.087,bay/2-.087,7.127,4,door);
        box(m.steel,x,7.162,z,bay-.07,.176,.172);
      } else {
        // Operable steel outer skin and continuous white exhibition lining.
        box(m.shutter,x,3.614,z,bay-.082,7.226,.232);
        box(m.wall,x,3.594,side*7.362,bay-.153,7.188,.249);
        box(m.iron,x,.109,side*7.22,bay-.192,.096,.037);
        box(m.shadow,x,6.936,side*7.231,bay-.322,.13,.041);
        for(let i=-1;i<=1;i++) {
          box(m.iron,x+i*bay/4,3.546,side*7.728,.034,7.082,.037);
        }
      }
      box(m.iron,x,7.238,side*7.446,bay-.083,.289,.326);
      box(m.steel,x,7.098,side*7.43,bay-.096,.049,.459);
    }
  }
}

export function startEnvelope(k:Start) {
  const {m,slab,box}=k;
  // The train recess on the north and the riverside planting bed on the
  // south remain independent, outside the museum's covered apron.
  slab(m.concrete,west,east,-half,half,0,.368);
  slab(m.paving,-65,west,-15.15,15.84,0,.317);
  slab(m.paving,east,65,-15.15,15.84,0,.312);
  slab(m.paving,west,east,-9.176,-half,0,.296);
  const lip=14.127;
  slab(m.planks,west,east,half,lip,0,.347);
  for (const x of [west,east]) {
    box(m.steel,x,.002,0,.093,.009,14.648);
  }
  // The two stairs visible in the riverside photographs have openings
  // through the low parapet opposite the sliding doors. Fit two actual
  // steps into the 31 cm drop to the existing city park plane at -0.75.
  const westExit=-5.5*bay,eastExit=1.5*bay,clear=1.368;
  for(const x of [westExit,eastExit]) {
    box(m.silver,x,.004,half,2.492,.012,.208);
    for(let i=0;i<2;i++) {
      const start=lip+i*.427, height=-.148*(i+1);
      slab(m.deck,x-clear,x+clear,start,start+.427,height,.401+height);
      box(m.silver,x,height+.002,start+.042,2*clear-.02,.009,.071);
    }
    slab(m.paving,x-clear,x+clear,lip+.854,15.84,-.296,.16);
    for(const side of both) {
      const u=x+side*clear;
      for(const [z,y] of [[lip-.247,0],[lip,0],[lip+.854,-.296],[15.724,-.296]]) {
        box(m.silver,u,y+.528,z,.059,1.056,.061);
        box(m.steel,u,y+.021,z,.093,.046,.111);
      }
      for(const h of [.17,.436,.706,1.044]) {
        m.silver.chain([[u,h,lip-.271],[u,h,lip],[u,h-.296,lip+.854],[u,h-.296,15.75]],.048,6);
      }
    }
  }
  for(const [l,r] of [[west,westExit-clear],[westExit+clear,eastExit-clear],[eastExit+clear,east]]) {
    slab(m.planks,l,r,lip,15.84,0,.347);
    box(m.concrete,(l+r)/2,.253,15.794,r-l,.57,.216);
    box(m.iron,(l+r)/2,.789,15.79,r-l,.07,.098);
    for(let i=Math.ceil(l/bay);i<=Math.floor(r/bay);i++) {
      box(m.iron,i*bay,.657,15.79,.077,.287,.076);
    }
  }
  pitchedRoof(k);
  longWalls(k);
  endWalls(k);
}
