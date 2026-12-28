import {TorusGeometry} from 'three';
import {spanDeck} from './space-shanghai-walkway';
import {between3,floatY,lifted,rect,sides,street,type Terminal} from './space-shanghai-qichang-ferry-kit';
import {word} from './space-shanghai-qichang-ferry-signs';
import type {Vec3} from './space-state';

// Shore and outer edge of the notch in water relation 16334990. The
// existing ferry stop 711085249 falls on this deck, west of its centre.
const left=-9.942,right=14.465,hinge=-9.823;
const end=(x:number)=>-37.065+.4*(x+10.05)/24.9;
const land=(x:number)=>-28.013-.64*(x+10.05)/24.9;
const posts=[-9.736,-4.929,-2.818,2.818,6.219,11.922,13.736];

function approach(k:Terminal){
  const {m,box,bar,slab,fence,drum}=k;
  slab(m.floor,rect(-10.85,10.85,hinge,0),street,.519);
  // The return lane widens just beyond the eastern pier.
  slab(m.floor,[[10.85,hinge],[13.768,hinge],[13.791,-1.15],[10.85,0]],street,.512);
  for(const [u,v] of [[-10.666,-10.633],[10.687,13.531]])fence([[u,street,-.209],[v,street,hinge+.116]],m.iron,1.115);
  for(const x of [-7.117,-.083,9.107]){
    for(const t of sides)bar(m.enamel,[x+t*.683,street+.006,-.255],[x+t*.683,street+.006,hinge+.562],.042,.01);
    for(let j=0;j<8;j++)box(m.ochre,x,street+.01,-1.163-j*1.015,.092,.017,.526);
  }
  for(const x of posts){
    // Folded floodgate leaves bracket each opening. Do not extend the
    // gate rail or a wall across any of the three walking surfaces.
    box(m.iron,x,street+.914,hinge+1.945,.229,1.844,3.883);
    box(m.zinc,x,street+1.84,hinge+1.921,.272,.069,3.919);
    box(m.dark,x,street+.092,hinge+1.946,.34,.155,3.919);
    for(const z of [.102,1.707,3.773]){
      box(m.zinc,x,street+.928,hinge+z,.276,1.826,.118);
      drum(m.steel,x,street+1.918,hinge+z,.096,.097);
    }
    for(const s of sides){
      const u=x+.133*s;
      for(const h of [.478,1.433])bar(m.dark,[u,street+h,hinge+.1],[u,street+h,hinge+3.756],.041,.074);
      bar(m.zinc,[u,street+.217,hinge+.128],[u,street+1.764,hinge+1.708],.036,.081);
      bar(m.zinc,[u,street+1.764,hinge+1.708],[u,street+.217,hinge+3.783],.036,.081);
    }
  }
  for(const [a,b] of [[-4.929,-2.818],[2.818,6.219],[11.922,13.736]]){
    box(m.iron,(a+b)/2,street+.771,hinge+.154,b-a,.995,.202);
    fence([[a,street,hinge+.287],[b,street,hinge+.287]],m.zinc,1.459,2.2,2);
  }
  for(const s of sides){
    const a=5.913*s;
    box(m.dark,a,street+1.302,-.329,.203,2.554,.677);
    bar(m.iron,[a,street+.104,-1.152],[a,street+2.398,-.407],.089);
  }
}

type Span=(t:number,u:number,h?:number)=>Vec3;
function canopy(k:Terminal,at:Span,r:number) {
  const {m,batch,bar}=k;
  const curve=(t:number,i:number,lift=0)=>{
    const p=(i-8)/8;
    return at(t,p*(r+.129),2.374+.624*(1-p*p)+lift);
  };
  for(let i=0;i<16;i++){
    // A fabric return on the inside and an upward-facing waterproof skin.
    // Both skins run with the slope of the steel gangway.
    batch(m.blue).quad(curve(0,i),curve(0,i+1),curve(1,i+1),curve(1,i));
    batch(m.navy).quad(curve(1,i,-.042),curve(1,i+1,-.042),curve(0,i+1,-.042),curve(0,i,-.042));
    for(const t of [0,1])bar(m.steel,curve(t,i,-.019),curve(t,i+1,-.019),.098,.098,8);
  }
  for(const s of sides){
    const a=s*(r-.114);
    bar(m.steel,at(0,a,2.408),at(1,a,2.408),.112,.104,8);
    bar(m.enamel,curve(0,s<0?0:16,-.02),curve(1,s<0?0:16,-.02),.077,.071,8);
    for(let j=0;j<=4;j++){
      const t=j/4;
      bar(m.enamel,at(t,a,.018),at(t,a,2.452),.121,.121,8);
      bar(m.steel,at(t,a,1.824),at(t,.767*a,2.632),.067,.067,6);
      bar(m.iron,at(t,a,.168),at(t,a,.453),.143,.143,8);
    }
  }
  for(let j=1;j<4;j++){
    const hoop=Array.from({length:17},(_,i)=>curve(j/4,i,-.082));
    batch(m.steel).chain(hoop,.081,6);
  }
  bar(m.zinc,curve(0,8,-.129),curve(1,8,-.129),.172,.126);
  for(const t of [.123,.371,.623,.882])bar(m.cool,curve(t-.027,8,-.196),curve(t+.027,8,-.196),.091,.033);
  const a=at(1,0,2.59);
  for(let i=0;i<16;i++){
    const p=curve(1,i,-.066),q=curve(1,i+1,-.066);
    batch(m.navy).quad([p[0],a[1]-.324,p[2]], [q[0],a[1]-.324,q[2]],q,p);
  }
  word(k,m.enamel,'上海轮渡',a[0],a[1]-.04,a[2]+.051,1.913,.226);
}

function gangway(k:Terminal,base:number,outer:number,r:number,covered:boolean){
  const {m,g,batch,bar}=k;
  const at:Span=(t,u,h=0)=>{
    const x=base+(outer-base)*t+u;
    return [x,street+t*(floatY-street)+h,hinge+t*(land(x)-hinge)];
  };
  // Main wheelway with a light-coloured central band. The narrower side
  // ramps have bare trusses, as in the photographs from the boarding end.
  spanDeck(g,m.iron,[at(0,-r),at(1,-r)],[at(0,r),at(1,r)],.262);
  for(const s of sides){
    const u=s*(r-.068);
    bar(m.dark,at(0,u,-.195),at(1,u,-.195),.208,.483);
    bar(m.zinc,at(0,u,.135),at(1,u,.135),.154,.126);
    bar(m.iron,at(0,u,1.055),at(1,u,1.055),.174,.157);
    bar(m.steel,at(0,u,1.149),at(1,u,1.149),.203,.046);
    for(const h of [.424,.719])bar(m.zinc,at(0,u-s*.052,h),at(1,u-s*.052,h),.045,.051);
    for(let i=0;i<10;i++){
      const t=i/10;
      bar(m.iron,at(t,u,.141),at(t+.05,u,1.019),.127,.091);
      bar(m.iron,at(t+.05,u,1.019),at(t+.1,u,.141),.127,.091);
      for(const j of [0,.05]){
        const h=j===0?.164:1.017;
        bar(m.steel,at(t+j,u-s*.081,h),at(t+j,u-s*.131,h),.061,.061,6);
      }
      if(!(i%2))bar(m.iron,at(t,u,.024),at(t,u,1.066),.108,.104);
    }
    for(const t of [.015,.986]){
      const p=at(t,u);
      bar(m.rubber,lifted(p,.168),lifted(p,.22),.167,.167,8);
    }
  }
  for(const t of [0,1]){
    const a=at(t,-r+.109,-.134),b=at(t,r-.109,-.134);
    bar(m.zinc,a,b,.251,.251,10);
    for(const u of [-.591,-.307,0,.307,.591])bar(m.dark,at(t,u*r,-.063),at(t,u*r,.054),.101,.101,6);
  }
  for(let i=0;i<33;i++){
    const t=i/33;
    bar(m.dark,at(t,-r+.139,.005),at(t,r-.139,.005),.022,.009);
    if(i%3===0)bar(m.zinc,at(t,-r+.152,-.319),at(t,r-.152,-.319),.136,.131);
  }
  if(covered){
    for(let j=0;j<51;j++){
      const a=j/51,b=(j+1)/51-.00091;
      batch(j%3===0?m.steel:m.zinc).quad(at(a,-.295,.013),at(a,.295,.013),at(b,.295,.013),at(b,-.295,.013));
    }
    canopy(k,at,r);
  }
}

function ring(k:Terminal,x:number,z:number) {
  const {g,m,bar}=k;
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    g.add(new TorusGeometry(.308,.066,5,6,1.165).rotateZ(a),m.red,[x,floatY+.631,z]);
    g.add(new TorusGeometry(.308,.066,5,2,Math.PI/2-1.165).rotateZ(a+1.165),m.enamel,[x,floatY+.631,z]);
  }
  for(const s of sides){
    bar(m.zinc,[x+s*.226,floatY+.432,z+.101],[x+s*.226,floatY+.298,z-.141],.049);
    bar(m.steel,[x+s*.185,floatY+.799,z+.022],[x+s*.185,floatY+.763,z-.12],.044);
  }
}

function handChain(k:Terminal,a:Vec3,b:Vec3,h:number){
  const path=Array.from({length:13},(_,i)=>{
    const u=i/12;
    return lifted(between3(a,b,u),h-.258*Math.sin(Math.PI*u));
  });
  k.batch(k.m.iron).chain(path,.027,5);
}
function bollard(k:Terminal,x:number,z:number){
  const {m,box,drum}=k;
  box(m.rubber,x,floatY+.039,z,.441,.078,1.116);
  for(const s of sides){
    const a=z+.293*s;
    drum(m.iron,x,floatY+.249,a,.136,.375,.119,10);
    drum(m.dark,x,floatY+.452,a,.181,.058,.187,10);
    for(const t of [-1,1])drum(m.zinc,x+t*.165,floatY+.092,a,.023,.028,.024,6);
  }
}
function guides(k:Terminal){
  const {m,box,drum,bar}=k;
  for(const s of sides){
    const a=s<0?left+.434:right-.434;
    const dp=s<0?left+1.061:right-1.06;
    for(const c of [end(a)+.886,land(a)-.944]){
      drum(m.iron,a,1.287,c,.293,4.061,.286,14);
      drum(m.enamel,a,3.328,c,.308,.081,.294,12);
      drum(m.ochre,a,3.122,c,.303,.153,.303,14);
      drum(m.dark,a,3.399,c,.157,.081,.135,10);
      drum(m.led,a,3.535,c,.086,.197,.086,8);
      for(const z of [c-.401,c+.401]){
        box(m.rubber,a-s*.084,floatY+.096,z,.711,.254,.165);
        bar(m.zinc,[a-s*.305,floatY+.301,z],[a-s*.305,floatY-.064,z],.089);
      }
    }
    for(const z of [end(dp)+2.751,land(dp)-2.413])bollard(k,dp,z);
    k.fence([[dp,floatY,end(dp)+.245],[dp,floatY,land(dp)-.193]],m.zinc,1.174,1.58);
  }
  // Rubber wheels, the hull rubbing strip and painted edge never span a
  // boarding opening above the pontoon deck. The opposite boat is separate.
  for(let i=0;i<12;i++){
    const x=left+1.056+2.013*i,z=end(x);
    box(m.rubber,x,floatY-.446,z-.103,.932,.682,.189);
    box(m.ochre,x,floatY-.136,z-.216,.911,.076,.069);
    k.g.add(new TorusGeometry(.291,.097,6,15),m.rubber,[x,floatY-.48,z-.264]);
    for(const s of sides)bar(m.iron,[x+s*.12,floatY-.283,z-.31],[x+s*.242,floatY-.079,z+.035],.029);
  }
}

function signal(k:Terminal,x:number,z:number){
  const {m,drum,box,bar}=k;
  drum(m.iron,x,floatY+.126,z,.174,.248);
  drum(m.steel,x,floatY+1.318,z,.052,2.437,.054,8);
  box(m.iron,x,floatY+2.226,z,.407,.731,.217);
  for(const s of sides){
    const y=floatY+2.214+s*.151;
    bar(m.rubber,[x,y,z+.08],[x,y,z+.139],.257,.257,12);
    bar(s>0?m.led:m.teal,[x,y,z+.135],[x,y,z+.155],.177,.177,12);
    k.lens(m.rubber,[x,y,z+.135],.257,.257,12);
    k.lens(s>0?m.led:m.teal,[x,y,z+.155],.177,.177,12);
    box(m.dark,x,y+.123,z+.168,.266,.047,.214);
  }
  box(m.rubber,x,floatY+2.588,z,.542,.063,.413);
}

function gate(k:Terminal,x:number){
  const {m,bar,box}=k;
  const z=end(x)+.682;
  for(const s of sides){
    const u=x+s*1.725;
    box(m.iron,u,floatY+.777,z,.142,1.554,.195);
    box(m.ochre,u,floatY+1.53,z,.194,.096,.223);
    for(const h of [.163,.914])box(m.zinc,u,floatY+h,z,.183,.107,.257);
  }
  // Both gates are shut while the ferry is on the opposite bank.
  for(const h of [.132,.499,.881,1.205,1.492])bar(m.red,[x-1.705,floatY+h,z],[x+1.705,floatY+h,z],.048,.05);
  for(let i=-4;i<=4;i++)bar(m.red,[x+.407*i,floatY+.126,z],[x+.407*i,floatY+1.496,z],.031,.03);
  for(const s of sides)box(m.enamel,x+s*.457,floatY+1.201,z+.027,.426,.067,.024);
  box(m.ochre,x,floatY+.008,z+.788,3.375,.014,.081);
  signal(k,x+1.937,z-.107);
}

function pontoon(k:Terminal){
  const {m,box,slab,fence,bar,drum}=k;
  const plan=(d:number):[number,number][]=>[[left+d,end(left)+d],[right-d,end(right)+d],
    [right-d,land(right)-d],[left+d,land(left)-d]];
  slab(m.dark,plan(.081),floatY-.128,1.189);
  slab(m.iron,plan(0),floatY,.137);
  for(const s of sides){
    const z=s<0?end:land;
    bar(m.zinc,[left,floatY-.078,z(left)],[right,floatY-.078,z(right)],.087,.152);
  }
  for(let j=1;j<10;j++){
    const x=left+2.421*j;
    bar(m.dark,[x,floatY+.004,end(x)+.082],[x,floatY+.004,land(x)-.072],.024,.007);
  }
  const opening=(a:number,b:number)=>fence([[a,floatY,end(a)+.681],[b,floatY,end(b)+.681]],m.zinc,1.114,1.379);
  opening(left+1.061,-6.984);
  opening(-3.525,5.518);
  opening(8.972,right-1.057);
  gate(k,-5.256);gate(k,7.245);
  for(const x of [-2.218,4.092])ring(k,x,end(x)+.761);
  for(const [a,b] of [[-5.28,-2.886],[2.727,7.084],[11.836,13.395]]){
    for(const x of [a,b])drum(m.zinc,x,floatY+.52,land(x)-.211,.041,1.042,.046,9);
    const c:Vec3=[a,floatY,land(a)-.211],d:Vec3=[b,floatY,land(b)-.211];
    handChain(k,c,d,.918);handChain(k,c,d,.621);
  }
  // Small metal shelter at the far end of the outside lane.
  const x=10.931,z=-33.206;
  box(m.zinc,x,floatY+.432,z,1.974,.865,1.967);
  box(m.steel,x,floatY+2.204,z,2.081,.201,2.116);
  box(m.iron,x,floatY+2.336,z,2.398,.081,2.374);
  box(m.cool,x,floatY+2.098,z+.903,1.608,.044,.108);
  for(const s of sides){
    for(const a of [-.928,0,.928])box(m.iron,x+a,floatY+1.487,z+s*.911,.057,1.248,.079);
    for(const d of [-.454,.454]){
      const u=x+d;
      k.batch(m.glass).quad([u-.418,floatY+.877,z+s*.911],[u+.418,floatY+.877,z+s*.911],
        [u+.418,floatY+2.083,z+s*.911],[u-.418,floatY+2.083,z+s*.911]);
    }
    const u=x+.933*s;
    k.batch(m.glass).quad([u,floatY+.879,z-.876],[u,floatY+.879,z+.876],[u,floatY+2.087,z+.876],[u,floatY+2.087,z-.876]);
    box(m.iron,u,floatY+1.48,z,.067,1.266,.059);
  }
  guides(k);
}

export function landing(k:Terminal){
  approach(k);
  gangway(k,-.081,-.348,2.42,true);
  gangway(k,-7.236,-7.09,1.759,false);
  gangway(k,9.073,9.346,2.142,false);
  pontoon(k);
}
