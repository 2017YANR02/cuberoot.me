import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import type { bay, finishes } from './space-shanghai-huabin-longchuan-luocheng-arcade';
import { arcadeOrigin } from './space-shanghai-huabin-longchuan-luocheng-arcade-plan';
import {
  eastShops, porticoFront, porticoPlinth, porticoSteps, porticoWalk, porticoWing, roadSign, westShops,
} from './space-shanghai-huabin-longchuan-luocheng-portico-plan';
import { luochengPoint } from './space-shanghai-huabin-longchuan-luocheng-plan';
import { bendFront, worldBend } from './space-shanghai-huabin-longchuan-luocheng-row-plan';
import { luochengElbow } from './space-shanghai-huabin-longchuan-plan';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Trim=ReturnType<typeof finishes>;
const local=([x,z]:Point):Point=>[x-arcadeOrigin[0],z-arcadeOrigin[1]];
const at=(s:number,v:number)=>local(luochengPoint(s,v));
const face=(a:number,b:number,d:number)=>front(at(b,d),at(a,d));
const shape=(path:Plan)=>path.map(worldBend).map(local);

function roadPlate(m:Trim,font:Font){
  const {station:s,offset:v,half}=roadSign;
  const f=face(s-half,s+half,v);
  for(const sign of [-1,1]){
    const x=sign*half;
    m.grey.strut(f(x,-.047),f(x,2.349),.087,7);
    box(f,m.coal,x,.154,0,.128,.329,.128);
  }
  box(f,m.grey,0,2.217,0,2.747,.641,.143);
  box(f,m.blue,0,2.298,.068,2.708,.441,.051);
  paintedLetters(m.g,font,f,'罗城路',0,2.294,.107,.316,m.chalk);
  for(const sign of [-1,1]){
    const x=sign*1.11;
    printSign(m.g,f,font,sign<0?'E':'W',[x,2.29,.114],.137,.159,m.chalk.material);
  }
  box(f,m.chalk,0,1.987,.067,2.706,.176,.052);
  printSign(m.g,f,font,'Luocheng Rd',[0,1.991,.112],1.223,.127,m.coal.material);
}

function lantern(m:Trim,f:Face,red:Members,u:number,y:number){
  const xy=(k:number,j:number)=>{
    const r=.359*Math.sin(Math.PI*k/6),a=Math.PI*j/6;
    return f(u+r*Math.cos(a),y+.258*Math.cos(k*Math.PI/6),r*Math.sin(a));
  };
  for(let j=0;j<12;j++){
    red.triangle(xy(0,j),xy(1,j+1),xy(1,j));
    red.triangle(xy(6,j),xy(5,j),xy(5,j+1));
    for(let k=1;k<5;k++)red.quad(xy(k,j),xy(k,j+1),xy(k+1,j+1),xy(k+1,j));
  }
  for(const d of [-1,1])m.ochre.strut(f(u,y+.216*d),f(u,y+.274*d),.212,10);
  red.strut(f(u,y-.248),f(u,y-.487),.071,6);
}

function arch(m:Trim,font:Font){
  const f=face(85.153,92.273,11.294),r=3.56;
  const span=2.784;
  const y=(x:number)=>3.688+1.076*Math.max(0,1-(x/span)**2);
  const red=new Members(m.g,m.finish('Vermilion lanterns',0xae3226,.071,.69,.178));
  const gold=new Members(m.g,m.finish('Painted gold',0xb89346,.326,.457,.121));
  for(let j=0;j<24;j++){
    const a=r*(j/12-1),b=r*((j+1)/12-1),p=y(a),q=y(b);
    m.chalk.strut(f(a,p),f(b,q),.051);
    m.chalk.strut(f(a,p+.473),f(b,q+.473),.042);
    m.grey.strut(f(a,p),f(a,p+.473),.036);
    m.chalk.strut(f(a,p+(j%2?.47:0)),f(b,q+(j%2?0:.47)),.029);
  }
  for(const [j,text] of [...'华东花苑'].entries()){
    const x=(j-1.5)*1.271,a=Math.atan(-2.152*x/(span*span));
    const c=Math.cos(a),s=Math.sin(a);
    const tile:Face=(u,h,d=0)=>f(x+u*c-h*s,y(x)+.239+u*s+h*c,.054+d);
    box(tile,m.chalk,0,0,0,.519,.557,.074);
    paintedLetters(m.g,font,tile,text,0,0,.052,.427,gold);
  }
  for(const side of [-1,1]){
    const x=side*1.716,h=y(x);
    m.grey.strut(f(x,h),f(x,h-.171),.036);
    lantern(m,f,red,x,h-.391);
  }
  botanySlab(m.g,porticoPlinth.map(local),3.823,m.brick.material);
  const plaque=face(84.729,85.671,10.887);
  box(plaque,m.chalk,0,3.86,0,1.018,.101,.209);
  paintedLetters(m.g,font,plaque,'罗城路',0,3.526,.044,.232,gold);
  botanySlab(m.g,porticoWing.map(local),6.754,m.dark.material);
  const side=face(92.402,94.356,10.512);
  sheet(m.windows[0],side,.226,2.461,-.829,.832,.047);
  for(const x of [-.432,.432])box(side,m.grey,x,1.336,.101,.083,2.233,.138);
  box(side,m.grey,0,2.632,.241,1.975,.221,.56);
  const west=front(local(porticoWing[1]),local(porticoWing[0]));
  const flank=front(local(porticoWing[0]),local(porticoWing.at(-1)!));
  sheet(m.windows[2],flank,.467,2.422,-1.851,1.688,.033);
  for(const u of [-1.889,-1.231,-.063,.892,1.693])box(flank,m.coal,u,1.444,.092,.068,2.036,.159);
  box(flank,m.chalk,-.103,1.968,.083,3.618,.069,.114);
  box(flank,m.coal,-.066,2.575,.194,3.793,.19,.593);
  m.blue.quad(flank(-1.962,2.413,.612),flank(1.821,2.413,.612),flank(1.821,2.648,.021),flank(-1.962,2.648,.021));
  box(flank,m.grey,-.077,2.389,.611,3.812,.083,.074);
  for(const [g,w]of [[side,1.931],[west,.762],[flank,4.718]] as [Face,number][]){
    box(g,m.ochre,0,3.972,.081,w,.826,.179);
    sheet(m.windows[0],g,4.359,5.944,-w*.463,w*.463,.021);
    const n=Math.max(1,Math.round(w/1.052));
    for(let k=0;k<=n;k++)box(g,m.chalk,(k/n-.5)*w*.947,5.11,.066,.072,1.641,.111);
    box(g,m.chalk,0,6.023,.137,w+.115,.216,.306);
    box(g,m.ochre,0,6.484,.074,w,.711,.166);
    box(g,m.chalk,0,6.857,.126,w+.076,.102,.266);
    for(const h of [3.486,6.071])box(g,m.coal,0,h,.092,w+.027,.054,.281);
  }
  red.flush();
  gold.flush();
}

function shop(m:Trim,bays:typeof bay){
  const behind=bendFront.slice().reverse();
  const wall=porticoFront.map(([x,v],i):Point=>[x,v+(i===0||i===porticoFront.length-1?0:.823)]);
  const band=(d:number):Plan=>porticoFront.map(([x,v],i):Point=>[
    x-(i<3?d*(3-i)/3:0),v-(i>1&&i<porticoFront.length-1?d:0),
  ]);
  botanySlab(m.g,shape([...wall,...behind]),3.655,m.dark.material);
  const outer=band(.971);
  m.g.extrude({points:shape([...outer,...behind])},3.118,1.067,m.canopy.material);
  m.g.extrude({points:shape([...band(1.009),...behind])},4.168,.103,m.grey.material);
  for(let i=1;i<outer.length;i++){
    const p=at(...outer[i-1]),q=at(...outer[i]),r=at(...wall[i]),s=at(...wall[i-1]);
    const f=front(q,p),w=length(q,p);
    if(i===outer.length-1)m.dark.triangle([p[0],3.118,p[1]],[s[0],3.118,s[1]],[q[0],3.118,q[1]]);
    else m.dark.quad([p[0],3.118,p[1]],[s[0],3.118,s[1]],[r[0],3.118,r[1]],[q[0],3.118,q[1]]);
    const n=Math.round(w/2.78);
    for(let k=0;k<n;k++)box(f,m.dark,w*((k+.5)/n-.5),2.997,-.823,.158,.245,1.591);
  }
  for(const {top,points}of porticoSteps)botanySlab(m.g,points.map(local),top,m.floor.material);
  const stucco=new Members(m.g,m.finish('Dark shopfront',0x739044,.081,.712,.068));
  const shutter=new Members(m.g,m.finish('Rolling shutters',0x335576,.138,.519,.031));
  const low=[18.877,31.23,eastShops,5] as const;
  const high=[33.689,80.097,westShops,17] as const;
  for(const [a,b,d,n]of [low,high]){
    const f=face(a,b,d),pitch=(b-a)/n;
    const raised=d===westShops;
    for(let j=0;j<n;j++){
      const x=pitch*(j+.5-n/2),r=pitch*.474;
      const closed=raised&&(j===1||j===7||j===8||j===13||j===14);
      const bright=raised&&j>=9&&j<=12;
      const floor=raised&&j>0?.404:.036;
      const active=closed?'shutter':j%3===1?'door':'window';
      const paint=closed&&j>10?{...m,grey:shutter}:m;
      bays(paint,f,x,pitch,floor,active,j+2);
      box(f,m.canopy,x,2.928,-.256,pitch-.006,.313,1.138);
      if(bright){
        box(f,stucco,x,2.733,.117,pitch-.019,.243,.201);
        box(f,stucco,x-r,1.566,.133,.134,2.267,.179);
      }
    }
  }
  // The short returns are painted and have no readable fascia.
  for(const i of [1,2,3,4,6,7,8,9,11,12,13,14,15]){
    const a=at(...porticoFront[i-1]),b=at(...porticoFront[i]);
    const f=front(b,a),w=length(a,b);
    box(f,m.dark,0,1.523,-.372,w+.035,3.174,.788);
    if(w>.875){
      sheet(m.windows[2],f,.592,2.234,-w*.349,w*.349,.045);
      box(f,m.grey,0,1.385,.096,.076,1.721,.117);
    }
  }
  stucco.flush();
  shutter.flush();
}

export function luochengPortico(m:Trim,font:Font,bays:typeof bay) {
  botanySlab(m.g,porticoWalk.map(local),.024,m.floor.material);
  luochengElbow.build(m.floor,arcadeOrigin);
  shop(m,bays);
  arch(m,font);
  roadPlate(m,font);
}
