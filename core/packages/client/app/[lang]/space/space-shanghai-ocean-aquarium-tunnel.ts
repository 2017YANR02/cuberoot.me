import { course, tunnelLength } from './space-shanghai-ocean-aquarium-course';
import { deep as h } from './space-shanghai-ocean-aquarium-layout';
import { boulder, fan, grouper, ray, shark, shoal, turtle } from './space-shanghai-ocean-aquarium-marine';
import type { Kit, Station, Surface } from './space-shanghai-ocean-aquarium-kit';

const spring=1.033,radius=1.217,head=1.312,arcs=16;
const glass=(f:Station,i:number,t=0,dr=0)=>
  f(t,h+spring+(head+dr)*Math.sin(Math.PI*i/arcs),(radius+dr)*Math.cos(Math.PI*i/arcs));
function rib({m}:Kit,f:Station,zone:boolean) {
  const w=zone?.334:.041,inner=zone?-.052:-.009;
  for(let i=0;i<arcs;i++){
    const a=glass(f,i,-w/2,inner),b=glass(f,i+1,-w/2,inner);
    const c=glass(f,i+1,w/2,inner),d=glass(f,i,w/2,inner);
    (zone?m.navy:m.steel).quad(a,b,c,d);
    if(zone){
      m.steel.quad(a,b,glass(f,i+1,-w/2,.01),glass(f,i,-w/2,.01));
      m.steel.quad(c,d,glass(f,i,w/2,.01),glass(f,i+1,w/2,.01));
      if(i%4===1)m.cyan.quad(glass(f,i,-.034,-.058),glass(f,i+1,-.034,-.058),
        glass(f,i+1,.034,-.058),glass(f,i,.034,-.058));
    }
  }
}
function endPanel({m}:Kit,f:Station){
  for(let j=0;j<arcs;j++){
    const a=glass(f,j),b=glass(f,j+1);
    m.deep.quad(a,b,f(0,h+5.38,(radius+.01)*Math.cos((j+1)*Math.PI/arcs)),
      f(0,h+5.38,(radius+.01)*Math.cos(j*Math.PI/arcs)));
  }
  for(const s of [-1,1]) {
    m.deep.quad(f(0,h,s*1.21),f(0,h+5.38,s*1.227),f(0,h+5.38,s*4.05),f(0,h,s*4.05));
    m.steel.strut(f(0,h,s*1.133),f(0,h+spring,s*1.133),.091);
  }
}
function card({m}:Kit,f:Station,s:number,k:number) {
  // Species identification cards are modelled as tilted enamel insets.
  // Use silhouettes and colour keys, never rasterised visitor photographs.
  const p=(x:number,q:number,z=0)=>f(x,h+.916+.108*q+z,s*(.985+q*.221));
  m.blue.quad(p(-.47,0),p(-.47,1),p(.47,1),p(.47,0));
  const fish=k%3===0?m.gold:m.silver;
  fish.quad(p(-.34,.53,.003),p(-.231,.825,.003),p(-.077,.554,.003),p(-.24,.224,.003));
  fish.triangle(p(-.345,.53,.003),p(-.426,.82,.003),p(-.43,.247,.003));
  for(let j=0;j<3;j++) {
    const y=.185+j*.251;
    const q=j===2?m.pearl:m.cyan,d=j===2?.251:.39-j*.042;
    q.quad(p(.016,y,.003),p(.016,y+.054,.003),p(d,y+.054,.003),p(d,y,.003));
  }
}
function track(q:Kit,a:Station,b:Station,k:number) {
  const {m}=q;
  const band=(q:Surface,v:number,y:number,w:number,z:number)=>
    q.quad(a(0,h+y,v),a(0,h+z,w),b(0,h+z,w),b(0,h+y,v));
  band(m.slate,-1.024,0,.039,0);
  band(m.steel,.039,0,.069,0);
  band(m.belt,.069,0,1.024,0);
  if(k%2===0){
    m.rock.quad(a(.01,h+.003,.086),a(.01,h+.003,.971),a(.023,h+.003,.971),a(.023,h+.003,.086));
  }
  for(const s of [-1,1]) {
    band(m.steel,s*1.012,.009,s*1.017,.089);
    band(m.navy,s*1.017,.089,s*1.017,.77);
    band(m.belt,s*1.017,.77,s*.973,.9);
    band(m.navy,s*.973,.9,s*1.229,1.033);
    band(m.steel,s*1.229,1.033,s*1.19,1.05);
    m.belt.strut(a(0,h+.781,.953*s),b(0,h+.781,.953*s),.062);
    if(k%3===1)card(q,a,s,k);
    if(k%5===0){
      const p=(x:number,y:number,z=0)=>a(x,h+y,s*(1.012-z));
      for(let j=0;j<8;j++) {
        const light=(i:number)=>p(.04*Math.cos(i*Math.PI/4),.432+.067*Math.sin(i*Math.PI/4),.004);
        m.pearl.triangle(p(0,.432,.004),light(j),light(j+1));
      }
    }
  }
}
function sea({m}:Kit,a:Station,b:Station,i:number,N:number){
  // Shoals travel in the open display behind the acrylic. Pinch the
  // outer skins on the inside of a bend to keep each section in its tank.
  const far=(j:number,s:number)=>{
    const bend=j>=26&&j<=32||j>=91&&j<=105;
    const returnWell=s>0&&j>=95&&j<116;
    const end=j<6||j>151;
    return Math.min(returnWell?2.58:bend?2.683:end?3.1:3.62,3.54+.239*Math.sin(.643*j+s));
  };
  const top=(j:number,s:number)=>4.883+.145*Math.cos(j*.8+s)+.105*Math.sin(j*.42);
  const cave=i>=62&&i<88;
  const mix=cave?m.deep:(i<30||i>131)?m.surf:m.water;
  for(const s of [-1,1]){
    const w=far(i,s)*s,v=far(i+1,s)*s;
    const A=a(0,h+.452,w),B=b(0,h+.452,v);
    const C=a(0,h+2.475+.321*Math.sin(i*.43),w),D=b(0,h+2.475+.321*Math.sin((i+1)*.43),v);
    const E=a(0,h+top(i,s),w*.897),F=b(0,h+top(i+1,s),v*.897);
    m.stone.quad(a(0,h+.452,1.11*s),A,B,b(0,h+.452,1.11*s));
    (cave?m.rock:m.deep).quad(A,C,D,B);
    mix.quad(C,E,F,D);
    m.water.quad(E,a(0,h+top(i,0),0),b(0,h+top(i+1,0),0),F);
    if(!cave&&i>1&&i<N-3){
      const mtl=i%5===0?m.cyan:m.surf;
      const p=(j:number,q:number,y:number)=>a(j,h+y,s*q);
      const d=1.14+.57*Math.sin(i*2.233+2*s);
      mtl.quad(p(-.1,d,4.51),p(-.101,d+.061,4.50),
        p(.524,d+.34,4.52),p(.54,d+.266,4.51));
      mtl.triangle(p(.54,d+.266,4.51),p(.524,d+.34,4.52),p(1.01,d+.116,4.49));
      const stripe=(j:number,k:number)=>p(.198*j,.972+.693*Math.cos(2.4*i+j*.453+s)+k,4.556+.051*Math.sin(j*.46+i));
      for(let j=0;j<4;j++)m.surf.quad(stripe(j,0),stripe(j+1,0),stripe(j+1,.045),stripe(j,.042));
    }
  }
  for(let j=0;j<arcs;j++)m.glass.quad(glass(a,j),glass(a,j+1),glass(b,j+1),glass(b,j));
}

function habitat(q:Kit) {
  for(let i=0;i<158;i++){
    const s=1+(tunnelLength-2)*(i+.227*Math.sin(i))/158;
    const {f}=course(s),cave=s>60&&s<85,reef=s<30||s>127;
    for(const sign of [-1,1]){
      const seed=5*i+sign;
      const far=sign*(2.61+.225*Math.cos(seed));
      if(cave||reef||i%3!==0)boulder(q,f,0,h+.612,far,.81+.34*Math.sin(seed*.571),seed,i%4===0||reef);
      if(cave||i%7===0)boulder(q,f,.39,h+1.073,sign*2.45,.95+.29*Math.sin(seed),seed+103);
      if(cave&&i%4!==0)boulder(q,f,.26,h+1.924,sign*2.27,.915+.19*Math.sin(seed),seed+51);
      if(reef||i%4===0)fan(q,f,0,h+1.1,sign*(1.84+.29*Math.sin(seed)),.45+.23*Math.cos(seed*2.41),seed,i%3===0||!reef);
    }
    if(reef||cave&&i%4===0)grouper(q,f,.03,h+1.705+.56*Math.sin(i),i%2?1.756:-1.755,
      cave?.76:.282+.138*Math.sin(i*3.45),i%3===0?-.05:3.24,cave?'shark':i%3===0?'gold':i%2?'fin':'rust',.173*Math.cos(i));
    if(i%2===1)shoal(q,f,0,h+3.367+.483*Math.cos(i),Math.sin(i*1.621)*2.108,.4,i%5===1?3.1:.4);
    if(i%9<4)for(const sign of [-1,1])for(let j=0;j<3;j++) {
      const d=sign*(1.916+.29*Math.sin(i*j*2.11));
      shoal(q,f,j*.24,h+2.395+.182*j+.332*Math.sin(i+j*.311),d,.236+.049*Math.cos(i+j),sign>0?.138:3.22,'silver',j*.039);
    }
  }
  // Silver Whirlwind. Each ribbon of the school has its own height and
  // tangent, with a clear opening directly over the viewing belt.
  for(const s of [34.8,44.8,53.8]){
    const {f}=course(s);
    for(let i=0;i<87;i++){
      const t=i*2.381,d=.872+.128*Math.sin(i*.373);
      shoal(q,f,d*2.834*Math.cos(t),h+3.582+.53*Math.sin(t)+.377*Math.cos(i*.754),d*1.969*Math.sin(t),
        .337+.091*Math.sin(i*4.13),t+Math.PI/2,'silver',.104*Math.cos(i));
    }
  }
  for(const [s,y,d,yaw,size] of [
    [16,2.89,.43,2.71,1.43],[52.3,3.43,-.7,.064,1.67],[89.3,3.416,.094,2.36,1.36],
    [103.68,3.1,-.22,1.01,1.62],[124.1,3.16,.39,3.434,1.52],[137,3.93,.37,.855,1.3],
  ])ray(q,course(s).f,0,h+y,d,size,yaw,s);
  turtle(q,course(10.54).f,0,h+2.811,.219,1.465,1.81,.122);
  turtle(q,course(148.36).f,0,h+2.634,-.215,1.167,2.08,.254);
  for(const [s,y,d,yaw,size] of [
    [87.5,2.25,-1.84,.04,1.83],[94,3.45,.3,2.38,2.81],[101.89,2.73,.39,.84,2.18],
    [110.4,3.42,-.67,2.38,2.66],[116,2.76,-.87,3.223,2.58],[121.4,2.42,1.87,-.126,2.32],
    [126.4,3.25,-.51,3.39,2.61],
  ])shark(q,course(s).f,0,h+y,d,size,yaw,.042*Math.sin(s));
}

export function deepTunnel(q:Kit){
  const N=160;
  const marks=new Set([0,31,62,88,131,N]);
  const frames=Array.from({length:N+1},(_,i)=>course(i*tunnelLength/N).f);
  for(let i=0;i<N;i++){
    track(q,frames[i],frames[i+1],i);
    sea(q,frames[i],frames[i+1],i,N);
  }
  for(let i=0;i<=N;i++)if(i%4===0||marks.has(i))rib(q,frames[i],marks.has(i));
  for(const i of [0,N])endPanel(q,frames[i]);
  habitat(q);
}
