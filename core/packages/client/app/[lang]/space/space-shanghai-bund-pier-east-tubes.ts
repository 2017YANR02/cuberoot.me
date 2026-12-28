import { planPoint, type Face, type Point } from './space-shanghai-block';
import { boarding as y, pair, roof, throatHalfWidth, type Pier } from './space-shanghai-bund-pier-east-kit';
import type { Vec3 } from './space-state';

const hinge = 2.994, radius = 1.672, opening = 1.201;
const turn = Math.acos(opening/radius);
const chord = Math.sin(turn)*radius;
const crown = y+2.797;
const toe = y-.317;
export const endPivot = (span:number) => span-3.437;

function socket(k:Pier,short:boolean) {
  const {m,map,rod,stock,slab} = k;
  const f=short?map.east.face:map.main.face;
  const door=map.portals[short?2:1].face;
  const width=throatHalfWidth[short?2:1];
  const x=short?.879:hinge-chord;
  const throat=short?1.324:opening;
  const a = (s:number,h:number) => door(-width*s,h);
  const b = (s:number,h:number) => f(x,h,s*throat);
  const throatPlan:Point[] = [planPoint(door,width),planPoint(f,x,-throat),
    planPoint(f,x,throat),planPoint(door,-width)];
  slab(throatPlan,y,.329,m.deck);
  slab(throatPlan,crown+.083,.183,m.alloy);
  for(const s of pair) {
    if(short)stock(m.skin).quad(a(s,y),a(s,crown),b(s,crown),b(s,y));
    else {
      // Pleats take up the change in angle between the hall and drum.
      const origin=f(0,0),across=f(0,0,1);
      const fold=(i:number,h:number,lining=false):Vec3=>{
        const p=a(s,h),q=b(s,h),t=i/16;
        const amt=(lining?-.044:i%2?.073:.012)*s;
        return [p[0]+t*(q[0]-p[0])+amt*(across[0]-origin[0]),h,
          p[2]+t*(q[2]-p[2])+amt*(across[2]-origin[2])];
      };
      for(let j=0;j<16;j++){
        const u=s>0?j:j+1,v=s>0?j+1:j;
        stock(j%2?m.steel:m.boot).quad(fold(u,y),fold(v,y),fold(v,crown),fold(u,crown));
      }
      const u=s>0?0:16,v=16-u;
      stock(m.plaster).quad(fold(u,y,true),fold(u,crown,true),fold(v,crown,true),fold(v,y,true));
    }
    rod(a(s,y+.141),b(s,y+.141),.094,m.frame,4,.243);
    rod(a(s,crown-.085),b(s,crown-.085),.101,m.steel,4,.219);
    rod(a(s,y-.153),b(s,y-.153),.174,m.alloy,4,.292);
    rod(a(s,y+1.012),b(s,y+1.012),.054,m.chrome,8);
    rod(a(s,y-.211),a(s,crown),.096,m.steel);
  }
  rod(f(x-.01,y+.012,-throat),f(x-.01,y+.012,throat),.092,m.chrome,4,.024);
}

function swivel(k:Pier,x:number,terminal:boolean) {
  const {m,map,rod,stock,disk,slab} = k;
  const f=map.main.face;
  const frame:Point[]=[];
  const n=32;
  for(const side of pair) {
    const at=(i:number,h:number,r=radius):Vec3=>{
      const a=side*(turn-2*turn*i/n);
      return f(x+r*Math.sin(a),h,side*r*Math.cos(a));
    };
    for(let i=0;i<=n;i++) {
      const [u,,v]=at(i,y);
      frame.push([u,v]);
      const q=radius+(i%2?.018:-.028);
      if(i<n) {
        const r=radius+(i%2?-.028:.018);
        const a=at(i,y,q),b=at(i,crown,q),c=at(i+1,crown,r),d=at(i+1,y,r);
        // Corrugated cylinder outside, inset acoustic lining inside.
        stock(i%2?m.chrome:m.steel).quad(a,b,c,d);
        stock(m.plaster).quad(at(i,y,radius-.056),at(i+1,y,radius-.056),
          at(i+1,crown,radius-.056),at(i,crown,radius-.056));
        for(const h of [y+.047,crown+.069])rod(at(i,h,radius+.036),at(i+1,h,radius+.036),.079,m.frame);
        if(i%2===0)rod(at(i,y+1.019,radius-.16),at(i+2,y+1.019,radius-.16),.042,m.chrome,6);
      }
      if(i%8===0)rod(at(i,y+.021,radius-.079),at(i,crown,radius-.079),.063,m.steel);
      if(i===0||i===n)rod(at(i,y-.19),at(i,crown+.097),.133,m.alloy);
    }
  }
  slab(frame,y,.32,m.deck);
  slab(frame,crown+.088,.166,m.white);
  disk(f(x,crown-.112,0),.57,.087,m.frame,28);
  disk(f(x,crown-.157,0),.504,.033,m.light,24);
  disk(f(x,toe-.128,0),1.379,.246,m.steel,28);
  if(terminal) {
    disk(f(x,toe-.282,0),.97,.116,m.frame,24);
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4;
      disk(f(x+1.129*Math.cos(a),toe-.268,1.129*Math.sin(a)),.052,.053,m.chrome,6);
    }
  } else {
    disk(f(x,toe-.357,0),.961,.224,m.black,24);
    disk(f(x,toe-.537,0),.841,.147,m.chrome,22);
    disk(f(x,(toe-.611+.213)/2,0),.53,toe-.824,m.white,24);
    disk(f(x,.223,0),.978,.38,m.steel,24);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      disk(f(x+.784*Math.cos(a),.433,.784*Math.sin(a)),.066,.066,m.chrome,6);
      rod(f(x+.461*Math.cos(a),.636,.461*Math.sin(a)),
        f(x+.777*Math.cos(a),.425,.777*Math.sin(a)),.082,m.alloy);
    }
    for(const s of pair) {
      const q=[f(x-.701,toe-.05,s*.728),f(x-.657,toe-.635,s*.785),f(x-.516,toe-1.03,s*.664),
        f(x-.275,toe-1.102,s*.622),f(x+.356,toe-.576,s*.614),f(x+.737,toe-.29,s*.659)];
      stock(m.black).chain(q,.039,6);
    }
  }
}

// Glazing sits outside a succession of alternating steel diagonals. The
// wider outer tube has two visible side plates wrapping the sliding tube.
function tunnel(k:Pier,f:Face,start:number,end:number,w:number,n:number,splice=false,branch=false) {
  const {m,rod,box,glass} = k;
  const centre=(start+end)/2,length=end-start,pitch=length/n;
  const r=w-.137;
  const seal = splice?m.white:m.alloy;
  const material = splice?m.alloy:m.steel;
  box(f,[length,.278,2*w],[centre,y-.14,0],m.deck);
  box(f,[length,.169,2*w+.098],[centre,crown-.018,0],m.white);
  box(f,[length-.034,.135,.375],[centre,toe-.019,-.059],m.frame);
  for(const s of pair) {
    const outside=(w+.013)*s;
    const rails=(r-.207)*s;
    const beam=(h:number,z:number,d:number,t:number,mat:typeof m.alloy) =>
      rod(f(start,h,z*s),f(end,h,z*s),d,mat,4,t);
    beam(y-.126,w,.141,.347,m.alloy);
    beam(y+.068,w,.083,.089,m.frame);
    beam(y-.221,w+.073,.019,.043,m.steel);
    beam(crown-.047,w,.146,.202,seal);
    beam(crown-.159,w,.106,.067,m.frame);
    beam(y+.113,r,.117,.205,m.steel);
    beam(y+.167,r-.105,.039,.063,m.gold);
    beam(crown-.141,r,.117,.179,m.steel);
    beam(toe-.038,w-.229,.178,.13,m.frame);
    beam(crown-.123,.526,.099,.075,m.steel);
    glass(f,start,end,y+.071,crown-y-.198,outside,branch?m.skin:m.clear);
    if(branch) {
      beam(crown-.188,w+.019,.052,.168,m.steel);
      beam(y+.171,w+.012,.058,.227,m.alloy);
    }
    rod(f(start,y+1.016,rails),f(end,y+1.016,rails),.058,m.chrome,8);
    for(let j=0;j<n;j++) {
      const a=start+j*pitch,b=a+pitch,c=(a+b)/2;
      const d=splice?.146:.095;
      const rail=(u:number,h:number)=>f(u,h,r*s);
      // Splice panels have an extra exposed white truss.
      if(!branch) {
        rod(rail(a,y+.149),rail(c,crown-.163),d,material);
        rod(rail(c,crown-.163),rail(b,y+.149),d,material);
      }
      if(splice) {
        for(const e of [a,b])rod(f(e,y+.009,(w+.141)*s),f(c,crown-.074,(w+.141)*s),.157,m.white);
        rod(f(a,y-.036,(w+.147)*s),f(b,y-.036,(w+.147)*s),.117,m.alloy,4,.166);
      }
      rod(f(a+.008,y+.017,outside),f(a+.008,crown-.086,outside),.063,m.frame);
      rod(rail(a,y+.172),rail(a,crown-.134),.068,m.steel);
      rod(rail(a,y+.976),f(a,y+1.017,rails),.047,m.chrome,8);
      rod(rail(a,y+.128),f(a,y+1.014,rails),.034,m.steel);
      if(j%3===0) {
        rod(f(a+.14,crown-.157,s*.525),f(b-.126,crown-.157,s*.525),.063,branch?m.warm:m.light);
        rod(f(a+.17,toe-.107,s*(w-.229)),f(b-.19,toe-.107,s*(w-.229)),.044,m.warm);
      }
      if(j%2===0){
        rod(f(a+.097,y+.223,outside),f(a+.41,y+.223,outside),.033,m.warm);
        rod(f(a+.033,toe+.021,outside),f(a+.033,crown+.112,outside),.119,seal);
        rod(f(a+.032,y+.261,outside),f(a+.032,y+.261,outside+s*.082),.072,m.chrome,8);
      }
    }
  }
  for(let j=0;j<n;j++) {
    const u=start+j*pitch;
    rod(f(u,crown-.156,-r),f(u,crown-.156,r),.089,m.alloy);
    rod(f(u,crown+.067,-w),f(u,crown+.067,w),.043,m.chrome);
    rod(f(u,toe+.017,-r),f(u,toe+.017,r),.082,m.steel,4,.133);
    rod(f(u,y+.001,-r),f(u,y+.001,r),.028,m.steel,4,.01);
  }
  for(const s of pair) {
    const x=centre+s*(length/2-.039);
    rod(f(x,y-.163,-w),f(x,crown+.129,-w),.176,m.alloy);
    rod(f(x,y-.163,w),f(x,crown+.129,w),.176,m.alloy);
    rod(f(x,crown+.089,-w),f(x,crown+.089,w),.157,m.alloy);
    box(f,[.081,.019,2*r-.137],[x,y+.008,0],m.chrome);
  }
}

function reserve(k:Pier) {
  const {m,map,rod,box,glass,plate,disk}=k;
  const {face:f,span:s}=map.east;
  socket(k,true);
  tunnel(k,f,.879,s-3.135,1.414,9,false,true);
  // Closed reserve berth. Its support and terminal cover are separate
  // from the wheeled carriage on the longer river-facing gangway.
  const a=s-3.135;
  plate(f,a,s,-1.508,1.508,y,.37,m.deck);
  plate(f,a,s,-1.57,1.57,crown+.092,.206,m.alloy);
  for (const side of pair){
    const z=side*1.476;
    glass(f,a,s,y,2.785,z);
    rod(f(a+.034,y-.219,z),f(a+.034,crown,z),.197,m.white);
    rod(f(s-.066,y-.187,z),f(s-.066,crown,z),.23,m.alloy);
    rod(f(a,y+1.014,z*.796),f(s,y+1.014,z*.796),.065,m.chrome,8);
    rod(f(a,y-.203,z),f(s,y-.203,z),.114,m.alloy,4,.381);
    rod(f(a,y+1.307,z),f(s,y+1.307,z),.061,m.steel);
    const u=s-1.337;
    rod(f(u,y-1.621,.094*side),f(u,y-.555,1.156*side),.313,m.alloy);
    box(f,[.253,2.445,.064],[s-.264,y+1.247,side*1.344],m.gold);
    rod(f(s-.208,y+.093,side*.932),f(s-.208,y+1.197,side*.932),.069,m.gold,8);
  }
  for(let i=0;i<3;i++)rod(f(s-.208,y+.371+.382*i,-.938),f(s-.208,y+.371+.382*i,.938),.062,m.gold,6);
  for(let i=-10;i<=10;i++)box(f,[.155,.118,2.84],[s-.083,y+1.372+.131*i,0],m.steel);
  box(f,[.12,2.793,2.982],[s-.149,y+1.39,0],m.frame);
  const u=s-1.335;
  disk(f(u,.263,0),.906,.432,m.steel);
  disk(f(u,(y-.141)/2,0),.459,y-.858,m.white,16,.51);
  box(f,[1.382,.344,2.988],[u,y-.52,0],m.frame);
  for (const x of [4.69,14.46]) {
    disk(f(x,.213,0),.829,.414,m.alloy);
    disk(f(x,(y+.006)/2,0),.363,y-.823,m.white);
    rod(f(x,y-.396,-1.355),f(x,y-.396,1.355),.413,m.steel,4,.251);
  }
}

export function tubes(k:Pier) {
  const { m, map, rod, plate, box }=k;
  const {face:f,span}=map.main;
  const tip=endPivot(span);
  socket(k,false);
  swivel(k,hinge,false);
  const firstWindow=hinge+chord+1.663;
  pivotMachinery(k,firstWindow);
  tunnel(k,f,firstWindow,19.56,1.254,7);
  tunnel(k,f,19.56,25.63,1.386,3,true);
  tunnel(k,f,25.63,tip-chord,1.315,7);
  swivel(k,tip,true);
  plate(f,tip+chord,span-.171,-1.377,1.377,y,.358,m.deck);
  for(const side of pair) {
    const z=side*.831;
    rod(f(14.003,toe-.176,z),f(25.98,toe-.176,z),.134,m.steel,4,.252);
    for(const x of [14.11,19.69,25.78]){
      rod(f(x,toe-.286,z),f(x,y-.1,z),.14,m.steel);
      box(f,[.478,.216,.275],[x,toe-.16,z],m.alloy);
      rod(f(x,toe-.167,z),f(x,toe-.167,z+side*.159),.141,m.chrome,10);
    }
  }
  reserve(k);
}

// The opaque collar behind the first roller carries the electrical box,
// cable loops and a caged maintenance ladder by the fixed pavilion.
function pivotMachinery(k:Pier,end:number){
  const {map,m,rod,box,stock}=k;
  const f=map.main.face;
  const start=hinge+chord, w=end-start;
  const mid=(start+end)*.5;
  box(f,[w,.312,2.558],[mid,y-.156,0],m.deck);
  box(f,[w,.154,2.628],[mid,crown-.012,0],m.alloy);
  for(const s of pair){
    const z=s*1.241;
    box(f,[w,2.837,.153],[mid,y+1.323,z],m.alloy);
    box(f,[.139,3.341,.218],[start+.064,y+1.284,z],m.steel);
    box(f,[.086,3.248,.224],[end-.056,y+1.259,z],m.chrome);
    rod(f(mid,y-.176,z*1.064),f(mid,crown,z*1.064),.029,m.steel);
    rod(f(start,y+1.016,s*.922),f(end,y+1.016,s*.922),.057,m.chrome,8);
    rod(f(start+.027,toe-.023,z),f(end,toe-.023,z),.106,m.frame);
    rod(f(start+.052,y+.196,z*.914),f(end-.081,y+.196,z*.914),.04,m.gold);
    rod(f(start+.227,crown-.108,z*.69),f(end-.241,crown-.108,z*.69),.042,m.warm);
  }
  box(f,[.626,.558,.357],[start+.53,toe-.257,1.017],m.alloy);
  box(f,[.512,.462,.021],[start+.537,toe-.256,1.204],m.white);
  rod(f(start+.331,toe-.327,1.223),f(start+.331,toe-.193,1.223),.031,m.frame);
  for(let i=0;i<4;i++){
    const x=start+.686+.054*i;
    const dz=1.009+.061*i;
    stock(m.black).chain([f(x,toe-.378,dz),f(x+.266,toe-.711,dz),f(x+.476,toe-.743-i*.065,dz),
      f(x+.647,toe-.622,dz),f(x+.698,toe-.132,dz),f(x+.749,toe+.012,dz)],.03,6);
  }
  const door=map.portals[1].face;
  const step=(x:number,h:number,d=.225)=>door(x-2.211,h,d);
  for(const s of pair){
    const x=s*.299;
    rod(step(x,y-.071),step(x,roof+.347),.049,m.steel,8);
    for(let i=0;i<=4;i++)rod(step(x,y+1.049*i,-.017),step(x,y+1.049*i,.264),.051,m.steel);
  }
  for(let i=1;i<=15;i++)rod(step(-.301,y+.288*i),step(.301,y+.288*i),.035,m.chrome,6);
  const cage=(j:number,h:number)=>step(.36*Math.cos(j*Math.PI/8),h,.231+.44*Math.sin(j*Math.PI/8));
  for(let i=0;i<4;i++) {
    const h=y+1.828+i*.792;
    for(let j=0;j<8;j++)rod(cage(j,h),cage(j+1,h),.043,m.steel,4,.029);
  }
  for(let i=2;i<8;i+=2)rod(cage(i,y+1.806),cage(i,y+4.23),.027,m.frame);
}
