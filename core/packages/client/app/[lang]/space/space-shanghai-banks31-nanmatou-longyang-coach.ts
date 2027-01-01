import { printSign } from './space-bund-chen-square-inscriptions';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  coachBase, coachPad, longyangAxis, longyangCoach, longyangCoachKey,
} from './space-shanghai-banks31-nanmatou-longyang-plan';
import { shiboCourtWay, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import type { Face, Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

const {u:mid,v:centre,length,width,height,wheelbase}=longyangCoach;
const nose=length/2, side=width/2;
const front=nose-2.623, rear=front-wheelbase;
const tau=Math.PI*2;
function frame(p:Plot) {
  const lane=stations(p,longyangAxis);
  const at=(x:number,y:number,z:number):Vec3=>{
    const [a,b]=lane.point(mid+x,centre+z);
    return [a,coachBase+y,b];
  };
  function box(k:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    lane.box(k,mid+x,centre+z,coachBase+y,w,d,h);
  }
  function beam(k:string,a:Vec3,b:Vec3,w:number,d=w) {
    p.beam(k,at(...a),at(...b),w,4,d);
  }
  return {at,box,beam};
}

function wheel(p:Plot,x:number,s:number) {
  const {at}=frame(p), h=.482;
  const point=(i:number,r:number,v:number,n=20)=>at(x+Math.cos(i*tau/n)*r,h+Math.sin(i*tau/n)*r*s,v*s);
  // Looped cross-sections produce a rounded sidewall, a bright rim and
  // a recessed dish. There are two tyres beyond each rear wheel arch.
  function turn(k:string,steps:Plan) {
    for (let i=0;i<20;i++) for (let j=1;j<steps.length;j++) {
      const a=steps[j-1],b=steps[j];
      p.quad(k,point(i,...a),point(i+1,...a),point(i+1,...b),point(i,...b));
    }
  }
  for (const z of x===rear?[.785,1.077]:[1.077]) {
    turn('tyre',[[.276,z-.125],[.422,z-.123],[.482,z-.092],[.482,z+.094],
      [.433,z+.139],[.337,z+.147],[.276,z+.127]]);
  }
  turn('zinc',[[.311,1.181],[.308,1.222],[.291,1.238],[.279,1.228],[.263,1.154],
    [.185,1.173],[.124,1.199],[.087,1.215],[.082,1.242]]);
  const centre=at(x,h,1.242*s);
  for (let j=0;j<20;j++) p.tri('ink',centre,point(j,.082,1.242),point(j+1,.082,1.242));
  for (let j=0;j<10;j++) {
    const t=j*tau/10,a=Math.cos(t),b=Math.sin(t)*s;
    const around=(u:number,r:number,z:number)=>at(x+a*r-b*u,h+b*r+a*u,z*s);
    const q=(u:number,r:number)=>around(u*s,r,1.197);
    p.quad('ink',q(.029,.192),q(.038,.243),q(-.038,.243),q(-.029,.192));
    p.beam('ink',around(0,.134,1.165),around(0,.134,1.214),.036,6);
  }
}

function sides(p:Plot,s:number) {
  const {at,box,beam}=frame(p);
  const surface=(k:string,a:Vec3,b:Vec3,c:Vec3,d:Vec3)=>{
    if (s>0) p.quad(k,a,b,c,d);
    else p.quad(k,b,a,d,c);
  };
  const blue=(u:number)=>.382+.821*(.5+.5*Math.cos((u-front)*tau/wheelbase));
  const sill=(u:number)=>{
    const t=Math.min(Math.abs(u-front),Math.abs(u-rear));
    return t<.594?.481+Math.sqrt(.594**2-t*t):.238;
  };
  // Wavy Pudong livery stops at the two actual wheel openings.
  const start=-5.135,end=5.023;
  const samples=Array.from({length:53},(_,i)=>start+i*(end-start)/52);
  for (const x of [front,rear]) for (const d of [-.599,-.593,-.544,.544,.593,.599]) samples.push(x+d);
  samples.sort((a,b)=>a-b);
  for (let i=1;i<samples.length;i++) {
    const a=samples[i-1],b=samples[i],v=side*s;
    const h=(u:number)=>at(u,blue(u),v);
    const k=(u:number)=>at(u,sill(u),v);
    surface('fleet',k(a),k(b),h(b),h(a));
    surface('chalk',h(a),h(b),at(b,1.285,v),at(a,1.285,v));
    surface('ink',k(b),k(a),at(a,sill(a),v*.763),at(b,sill(b),v*.763));
  }
  for (const u of [front,rear]) {
    wheel(p,u,s);
    const curve=(j:number):Vec3=>[u-.594*Math.cos(j*Math.PI/15),.481+.594*Math.sin(j*Math.PI/15),s*1.265];
    for (let j=0;j<15;j++) beam('ink',curve(j),curve(j+1),.021);
  }
  // Fixed glazing, black frames, opening transoms and the front doors.
  const bays=s>0?[
    [-5.037,-3.418],[-3.313,-1.439],[-.007,1.819],[1.927,3.517],[4.901,5.017],
  ]:[
    [-5.037,-3.418],[-3.313,-1.617],[-1.511,.157],[.275,1.966],[2.075,3.519],[3.678,5.017],
  ];
  for (const [i,[a,b]] of bays.entries()) {
    const w=b-a,u=(a+b)*.5;
    box('glass',u,2.072,1.255*s,w,1.368,.026);
    if (w<1) continue;
    box('void',u,2.516,s*1.278,w+.011,.038,.022);
    box('ink',u,2.638,s*1.281,.036,.245,.019);
    if (i%2) box('zinc',u,2.783,s*1.271,.052,.018,.043);
    box('zinc',u,2.724,s*1.277,w-.044,.012,.014);
  }
  for (const x of [-4.969,-1.676,1.585,3.724,4.895])
    box('amber',x,.414,1.268*s,.123,.045,.023);
  for (const d of [-1,1]) box('amber',front+d*.777,.913,1.271*s,.08,.044,.027);
  if (s>0) {
    for (const x of [4.224,-.718]) {
      box('void',x,1.547,1.274,1.313,2.618,.034);
      box('zinc',x,.257,1.297,1.328,.039,.049);
      for (const t of [-1,1]) {
        const q=x+t*.307;
        box('glass',q,1.56,1.296,.532,2.184,.036);
        box('ink',q,.676,1.317,.543,.106,.027);
        box('ink',q,1.302,1.318,.559,.137,.019);
        box('gold',q,1.319,1.337,.453,.028,.016);
        box('gold',q-t*.171,1.647,1.332,.036,.693,.017);
        box('zinc',q,2.641,1.316,.519,.025,.027);
      }
    }
  } else {
    for (let j=0;j<9;j++) box('ink',-4.557,.59+j*.058,-1.271,.834,.029,.022);
  }
  box('ink',-.12,2.844,s*1.259,10.167,.052,.034);
  box('zinc',-.132,2.928,s*1.243,10.156,.023,.047);
  for (let i=0;i<7;i++) box('ink',-4.549+i*.119,3.107,s*1.206,.06,.126,.036);
}

// The driver side and passenger side meet the same rings at the nose,
// rear and roof. Keep the long lower side panels open for the wheel bays.
function shell(p:Plot) {
  const {at,box}=frame(p);
  const shape:Plan=[
    [-5.135,-side],[5.023,-side],[5.189,-1.225],[5.319,-1.145],[5.396,-1.037],[nose,-.874],
    [nose,.874],[5.396,1.037],[5.319,1.145],[5.189,1.225],[5.023,side],
    [-5.135,side],[-5.298,1.209],[-5.397,1.081],[-nose,.932],
    [-nose,-.932],[-5.397,-1.081],[-5.298,-1.209],
  ];
  const profile=(y:number,trim=0,depth=0)=>shape.map(([x,z])=>
    at(x*(1-depth/nose),y,z*(1-trim/side)));
  function belt(k:string,lower:Vec3[],upper:Vec3[],ends=false) {
    for (let j=0;j<shape.length;j++) {
      if (ends && (!j||j===10)) continue;
      const n=(j+1)%shape.length;
      const paint=!ends&&j>0&&j<10&&k==='chalk'?'ink':k;
      p.quad(paint,lower[j],upper[j],upper[n],lower[n]);
    }
  }
  const a=profile(.238),b=profile(.393),c=profile(1.285),d=profile(2.852),
    e=profile(3.032,.032,.042),f=profile(3.19,.104,.158),roof=profile(3.247,.222,.345);
  belt('fleet',a,b,true);
  belt('chalk',b,c,true);
  belt('void',c,d);
  belt('chalk',d,e);
  belt('chalk',e,f);
  belt('chalk',f,roof);
  for (let i=1;i+1<roof.length;i++) p.tri('chalk',roof[0],roof[i+1],roof[i]);
  box('void',0,.631,0,10.443,.729,1.896);
  box('void',0,1.117,0,10.054,.311,2.44);
  // Rounded shroud over the rooftop ventilation unit.
  box('zinc',-.841,3.247,0,4.341,.071,1.71);
  box('chalk',-.842,height-.032,0,4.216,.064,1.679);
  for (const x of [-2.041,-.807,.381]) {
    box('ink',x,height+.001,0,.946,.014,1.32);
    for (let j=-7;j<=7;j++) box('zinc',x+.057*j,height+.012,0,.019,.018,1.278);
  }
  for (const x of [-4.144,2.648]) box('zinc',x,3.263,0,.903,.042,.961);
}

function fittings(p:Plot) {
  const {at,box,beam}=frame(p);
  box('glass',5.431,1.832,0,.051,1.613,1.805);
  box('void',5.452,2.569,0,.047,.402,1.807);
  box('ink',5.434,1.081,0,.066,.142,1.849);
  for (const s of [-1,1]) {
    const rim=(x:number,y:number,v:number)=>at(x,y,v*s);
    // Inclined light blades wrap over the corners of the front fairing.
    const blades=[
      [5.484,1.018,.619],[5.483,1.073,.88],[5.446,1.12,1.038],[5.362,1.165,1.162],[5.231,1.191,1.242],
    ];
    for (let i=1;i<blades.length;i++) {
      const [u,y,v]=blades[i-1],[x,h,z]=blades[i];
      const a=rim(u,y,v),b=rim(u,y+.044,v),c=rim(x,h+.044,z),d=rim(x,h,z);
      if (s>0) p.quad('light',a,b,c,d);
      else p.quad('light',b,a,d,c);
    }
    box('ink',5.423,.621,.86*s,.114,.277,.423);
    box('zinc',5.476,.621,.86*s,.031,.216,.358);
    box('void',5.497,.634,.86*s,.016,.145,.323);
    for (let j=0;j<3;j++) box('light',5.506,.633,(.766+.09*j)*s,.012,.078,.043);
    beam('ink',[5.482,1.119,s*.566],[5.485,1.429,s*.233],.025);
    beam('ink',[5.491,1.34,s*.173],[5.491,1.591,s*.796],.038);
    beam('ink',[4.929,2.715,s*1.252],[5.479,2.705,s*1.61],.047);
    beam('ink',[5.464,2.711,s*1.601],[5.529,2.241,s*1.667],.048);
    box('void',5.497,2.224,s*1.641,.167,.465,.254);
    box('zinc',5.405,2.223,s*1.645,.034,.4,.205);
    box('ink',-5.409,1.411,s*1.018,.046,1.634,.112);
    box('signal',-5.437,.992,s*1.018,.033,.766,.092);
    box('amber',-5.438,1.463,s*1.018,.035,.121,.092);
    box('signal',-5.438,1.754,s*1.018,.036,.411,.088);
    box('signal',-5.447,2.931,s*.767,.036,.047,.356);
  }
  box('zinc',5.453,.77,0,.067,.162,.164);
  box('ink',5.493,.768,0,.024,.106,.107);
  box('fleet',5.438,.361,0,.077,.211,1.269);
  box('ink',-5.443,2.381,0,.046,.439,1.612);
  box('glass',-5.435,1.772,0,.032,.643,1.803);
  for (let i=0;i<9;i++) box('void',-5.446,.65+.057*i,0,.021,.024,1.187);
  // Flat registration panels omit personal identifiers.
  for (const s of [-1,1]) box('zinc',5.481*s,.443,0,.036,.124,.482);
}

export const longyangCoachSite: ShanghaiSite={
  key:longyangCoachKey,ways:[],requires:[shiboCourtWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(longyangAxis)(mid,centre),'Longyang Road 988');
    p.palette();
    p.paint('glass',0x294656,.34,.278,.064);
    p.paint('fleet',0x2964af,.226,.389,.045);
    p.paint('tyre',0x262626,.021,.962,.011);
    p.surface('bay','asphalt',0x545753,.039,.829,.034);
    stations(p,longyangAxis).slab('bay',coachPad,coachBase);
    shell(p);
    sides(p,1);
    sides(p,-1);
    fittings(p);
    const {at,box}=frame(p);
    const frontFace:Face=(x,y,z=0)=>p.point(...at(z,y,-x));
    const backFace:Face=(x,y,z=0)=>p.point(...at(-z,y,x));
    const doorFace:Face=(x,y,z=0)=>p.point(...at(x,y,z));
    const m=p.finishMaterial('amber');
    printSign(p.g,frontFace,font,'988',[-.543,2.566,5.481],.451,.233,m);
    printSign(p.g,frontFace,font,'御青路御桥路',[.281,2.568,5.482],1.049,.161,m);
    printSign(p.g,backFace,font,'988',[0,2.389,5.471],.593,.268,m);
    box('void',2.671,1.623,1.273,1.008,.349,.038);
    printSign(p.g,doorFace,font,'988',[2.677,1.619,1.306],.51,.213,m);
    return p.finish();
  },
};
