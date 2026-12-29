import { between, counterclockwise, front, length, type Plan, type Point } from './space-shanghai-block';
import { makeMediaPort, northOffice, pavement, riverOffice, upper, type MediaPortKit } from './space-shanghai-media-port-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { displayBays } from './space-shanghai-media-port-retail';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';

// Upper promenade facing west, Shanghai Urban Planning, 2024, p. 6.
// CCTV's east aerial shows the M4 retail pavilion at the footbridge,
// M2 and the pre-existing hotel on the opposite side.
// Only the inner walls turn in plan. End walls follow the street survey.
function curve(plan:Plan, from:number, to:number):Plan {
  const result=plan.slice(0,from);
  for(let i=from;i<to;i++){
    const a=plan[i],b=plan[i+1],prev=plan[Math.max(from,i-1)],next=plan[Math.min(to,i+2)];
    const n=Math.ceil(length(a,b)/2.6);
    for(let j=0;j<n;j++){
      const t=j/n,s=1-t;
      const at=(k:0|1)=>a[k]+(b[k]-a[k])*t*t*(3-2*t)+
        ((b[k]-prev[k])*s-(next[k]-a[k])*t)*s*t*.5;
      result.push([at(0),at(1)]);
    }
  }
  return counterclockwise([...result,...plan.slice(to)]);
}

// The CNR construction photographs distinguish the 24 m, three-storey M4
// from the 40 m, seven-storey M2. The gallery has its own shop bay rhythm.
// https://m.cnr.cn/news/20190124/t20190124_524493137.html
function waveform(kit:MediaPortKit,plan:Plan,river:boolean,roof:number,font:Font) {
  const {m,strip}=kit;
  const floors=river?2:5;
  const start=river?13.29:12.98;
  const pitch=(roof-start)/floors;
  let station=0;
  for(let i=0;i<plan.length;i++){
    const a=plan[i],b=plan[(i+1)%plan.length],span=length(a,b),half=span/2;
    const face=front(a,b),bays=Math.max(1,Math.round(span/.874));
    // Long sides have opaque aluminium fins which exchange sides as they
    // turn, forming a dark/light wave. At the ends the glass is continuous.
    const side=Math.abs(b[0]-a[0])>.9*Math.abs(b[1]-a[1]);
    const inward=side&&(river?b[0]>a[0]:b[0]<a[0]);
    const depth=side?.521:.376;
    if(inward||(!side&&span>19)) {
      displayBays(kit,face,span,upper,start-upper,station,span>18?[font,river?'M4':'M2']:undefined);
    } else {
      strip(m.arcade,face,-half,half,upper,start,0,station*1.49,10.299,Math.ceil(bays/2)*1.49,5.136);
      strip(m.reveal,face,-half,half,start-.84,start,.021);
      m.light.strut(face(-half,start-.869,.04),face(half,start-.869,.04),.046);
    }
    strip(m.office,face,-half,half,start,roof,0,station,0,bays,floors*4.32);
    strip(m.vent,face,-half,half,roof-.16,roof+.84,-.013);
    strip(m.reveal,face,-half,half,roof-.19,roof+.038,.017);
    strip(m.sill,face,-half,half,roof+.812,roof+.9,.015);
    for(let level=0;level<floors;level++) {
      const low=start+level*pitch;
      strip(m.reveal,face,-half,half,low+.014,low+.184,.031);
      strip(m.sill,face,-half,half,low+.152,low+.213,.043);
      if(!side)strip(m.dark,face,-half,half,low+.213,low+.63,.032);
    }
    for(let j=0;j<bays;j++) {
      const u=half-j*span/bays;
      const x=a[0]+(b[0]-a[0])*j/bays;
      const t=river?(x-7)/52:(x+84)/60;
      // The black and white fields are continuous across floor joints.
      // Split each blade where its wave crosses it, not at a floor slab.
      const wave=.78*Math.sin((t*2-.33)*Math.PI)+.223*Math.sin(t*4.16*Math.PI+.17);
      const blade=(sign:number,h:number)=>{
        const y=(h-start)/pitch;
        const d=side?depth*(1.28+.17*Math.sin(y+wave*3)):.275;
        return face(u+sign*(side?.105:.052)+(side?.106*Math.sin(y*2.8+wave):0),h,d);
      };
      strip(m.dark,face,u-.044,u+.044,start,roof+.82,.022);
      const field=(h0:number,h1:number,white:boolean)=>{
        const low=Math.max(start+.006,h0),hi=Math.min(roof+.87,h1);
        if(hi-low<.002)return;
        const tint=white?m.rib:m.dark;
        const loL=blade(-1,low),loR=blade(1,low),hiL=blade(-1,hi),hiR=blade(1,hi);
        tint.quad(loL,loR,hiR,hiL);
        tint.quad(face(u+.035,low,.012),face(u+.035,hi,.012),hiR,loR);
        (side?tint:m.sill).quad(face(u-.035,hi,.012),face(u-.035,low,.012),loL,hiL);
        if(hi===roof+.87)tint.quad(hiL,hiR,face(u+.035,hi),face(u-.035,hi));
      };
      if(!side)field(start,roof+1,true);
      else{
        const seam=(i:number)=>start+pitch*(i*.981+.095+
          wave*(.97+.14*Math.cos(i*1.42))+.156*Math.cos(i*.83+t*8));
        for(let i=-2;i<=floors+1;i++) field(seam(i),seam(i+1),(i%2===0)===inward);
      }
    }
    station+=bays;
  }
}

function crown(kit:MediaPortKit,plan:Plan,roof:number,river:boolean) {
  const {slab,m,g,drum,barrier}=kit;
  slab(m.base,plan,roof-.26,roof);
  const step=river?-.164:-.146;
  const x=river?31.95:-54.13,z=river?47.58:-20.32;
  const local=(u:number,v:number):Point=>[x+u*Math.cos(step)-v*Math.sin(step),z+u*Math.sin(step)+v*Math.cos(step)];
  const rect=(u:number,v:number,a:number,b:number):Plan=>[local(u-a,v-b),local(u+a,v-b),local(u+a,v+b),local(u-a,v+b)];
  slab(m.vent,rect(-3.8,1.1,9.52,3.21),roof,roof+1.93);
  slab(m.sill,rect(-3.8,1.1,9.67,3.36),roof+1.93,roof+2.104);
  for (const dz of [-4.65,5.64]) {
    const a=local(-19.22,dz),b=local(17.29,dz);
    slab(m.granite,rect(-.96,dz,18.26,.55),roof,roof+.08);
    for(const y of [.32,.68])m.sill.strut([a[0],roof+y,a[1]],[b[0],roof+y,b[1]],.157,6);
    for(let i=0;i<=7;i++)drum(m.dark,between(a,b,i/7),roof+.08,roof+.69,.078,5);
  }
  for (const x of [-17.85,9.43,14,18.57]){
    slab(m.reveal,rect(x,.38,1.96,2.69),roof,roof+.18);
    slab(m.vent,rect(x,.38,1.83,2.54),roof+.18,roof+1.47);
    for(const z of [-.84,1.64]) {
      const c=local(x,z);
      drum(m.sill,c,roof+1.47,roof+1.63,1.121,16);
      drum(m.reveal,c,roof+1.63,roof+1.65,.967,16);
      drum(m.sill,c,roof+1.65,roof+1.73,.22,8);
      for (let a=0;a<Math.PI;a+=Math.PI/4) {
        const dir=(d:number):Vec3=>[c[0]+d*Math.cos(a),roof+1.683,c[1]+d*Math.sin(a)];
        m.dark.strut(dir(-1.01),dir(1.01),.048);
      }
    }
  }
  // Glazed access and a single maintenance ladder at the penthouse.
  barrier([local(-12,-1.25),local(-1,-1.25)],roof+2.104);
  for(let i=0;i<7;i++) {
    const [a,b]=[local(-1.28,-2.36),local(-.54,-2.36)];
    g.beam([a[0],roof+.21+.27*i,a[1]],[b[0],roof+.21+.27*i,b[1]],.037,m.sill.material);
  }
}

function portOffice(river:boolean):ShanghaiSite['build'] {
  return (lots,material,font)=>{
    const kit=makeMediaPort(river?'Longteng return':'Longwen office',lots,material);
    const {m,outline,strip,complete}=kit;
    const raw=outline(river?riverOffice:northOffice);
    if(raw.length!==(river?15:12))throw Error('Review the Media Port office footprint');
    const plan=river?curve(raw,7,14):curve(raw,0,8);
    const parapet=river?23.1:39.1;
    // The plaza is one continuous mesh. Continuing the old individual
    // aprons across it would cover the light wells and cause z fighting.
    for(let i=0;i<plan.length;i++){
      const a=plan[i],b=plan[(i+1)%plan.length],span=length(a,b),half=span/2;
      const f=front(a,b),bays=Math.ceil(span/2.15);
      strip(m.arcade,f,-half,half,pavement,upper-.94,0,i*7.45,10.299,bays*1.49,5.136);
      strip(m.dark,f,-half,half,pavement,pavement+.25,.046);
      strip(m.reveal,f,-half,half,upper-2.33,upper-1.09,.07);
      strip(m.light,f,-half,half,upper-2.34,upper-2.265,.079);
      for(let j=0;j<bays;j++){
        const u=half-span*j/bays;
        m.sill.strut(f(u,pavement,.044),f(u,upper-.94,.044),.102);
        if(j%4===2)kit.drum(m.hull,[f(u,0,1.3)[0],f(u,0,1.3)[2]],pavement,upper-.94,.236);
      }
    }
    waveform(kit,plan,river,parapet,font);
    crown(kit,plan,parapet,river);
    return complete();
  };
}
export const mediaPortOffices:ShanghaiSite[]=[
  {key:'westBundMediaNorth',ways:[northOffice],build:portOffice(false)},
  {key:'westBundMediaRiver',ways:[riverOffice],build:portOffice(true)},
];
