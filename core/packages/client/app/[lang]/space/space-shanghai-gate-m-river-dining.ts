import type { Font } from 'three/addons/loaders/FontLoader.js';
import { panel,planPoint,wordmark,type Face } from './space-shanghai-block';
import { factoryGrade } from './space-shanghai-gate-m-plan';
import type { MediaPortKit } from './space-shanghai-media-port-kit';
import type { Members } from './space-shanghai-tower-members';

// See the river-facing elevation behind the blue shelter, Arcplus
// https://m.thepaper.cn/baijiahao_30976382 and the West Bund terrace
// https://www.bln-restaurants.com/zh-hans/paulaner/west-bund/
// The visible awnings and open galleries anchor the bays. The contents
// behind the glass are an interpretation, not a survey of the kitchens.
type Kind='pizzeria'|'brasserie'|'veranda';
const frontages:Array<[number,number,Kind]>=[
  [0,3,'veranda'],[1,10,'pizzeria'],[2,3,'veranda'],[2,7,'brasserie'],[3,1,'veranda'],
];
export const diningSide=(house:number,edge:number)=>frontages.find(([a,b])=>house===a&&edge===b)?.[2];
interface Coats {
  chalk:Members;green:Members;hedge:Members;fabric:Members;red:Members;
}
function houseTable(k:MediaPortKit,f:Face,cx:number,y:number,depth:number,ceramic:boolean) {
  const {m,drum}=k;
  const p=planPoint(f,cx,depth);
  const wood=ceramic?m.chalk:m.timber;
  drum(wood,p,y+.741,y+.797,.408,10);
  m.dark.strut(f(cx,y,depth),f(cx,y+.748,depth),.081,6);
  m.dark.strut(f(cx-.22,y+.044,depth),f(cx+.22,y+.044,depth),.315,4,.061);
  m.sign.strut(f(cx,y+.795,depth),f(cx,y+.916,depth),.101,6);
  for(const s of [-1,1]){
    const x=cx+s*.679;
    wood.strut(f(x-.211,y+.452,depth),f(x+.211,y+.452,depth),.453,4,.074);
    for(const z of [depth-.189,depth+.189]){
      m.dark.strut(f(x-.184*s,y,z),f(x-.14*s,y+.45,z),.039);
      m.dark.strut(f(x+.184*s,y,z),f(x+.246*s,y+.832,z),.035);
    }
    wood.strut(f(x+.228*s,y+.757,depth-.213),f(x+.228*s,y+.757,depth+.213),.056,4,.172);
  }
}
function pendant(k:MediaPortKit,f:Face,x:number,top:number,d:number,drop:number) {
  const {m,drum}=k;
  const y=top-drop,p=planPoint(f,x,d);
  m.dark.strut(f(x,top,d),f(x,y,d),.023);
  drum(m.copper,p,y-.133,y,.218,9);
  drum(m.light,p,y-.19,y-.119,.189,9);
}

function diningRoom(k:MediaPortKit,s:Coats,f:Face,span:number,kind:Kind,seed:number){
  const {m,strip}=k;
  const w=span/2,r=w-1.793,d=-3.776,y=factoryGrade,ceiling=4.041;
  const n=Math.round(span/1.491),open=kind==='pizzeria',wood=open?m.copper:m.timber;
  // Splayed ends close the room inside the shop footprint, even on
  // acute corner lots. Floor, ceiling and rear are visible in silhouette.
  m.base.quad(f(-w,y+.016),f(w,y+.016),f(r,y+.016,d),f(-r,y+.016,d));
  wood.quad(f(-r,ceiling,d),f(r,ceiling,d),f(w,ceiling),f(-w,ceiling));
  m.dark.quad(f(-r,y,d),f(-r,ceiling,d),f(-w,ceiling),f(-w,y));
  m.dark.quad(f(w,y),f(w,ceiling),f(r,ceiling,d),f(r,y,d));
  strip(m.reveal,f,-r,r,y,ceiling,d);
  const bays=Math.ceil((2*r)/3.11),gap=2*r/bays;
  for(let j=0;j<bays;j++) {
    const x=(j+.5)*gap-r,l=x-gap/2+.121,b=x+gap/2-.121;
    const gold=(seed+j)%3===1;
    strip(wood,f,l,b,y+.116,y+3.27,d+.053);
    strip(gold?m.chalk:m.copper,f,l+.221,b-.221,y+1.293,y+2.766,d+.065);
    m.light.strut(f(l,3.35,d+.418),f(b,3.35,d+.418),.079,4,.047);
    for(let h=0;h<3;h++){
      const high=y+1.416+h*.438;
      m.dark.strut(f(l,high,d+.233),f(b,high,d+.233),.383,4,.072);
      m.sign.strut(f(l+.051,high-.036,d+.382),f(b-.051,high-.036,d+.382),.029);
      if(gold)for(let t=0;t<6;t++){
        const u=l+.34+t*(gap-.926)/5;
        const top=high+.238+.119*Math.sin(t*4.916+h*2.23);
        (t%3===1?m.copper:m.dark).strut(f(u,high+.024,d+.283),f(u,top,d+.283),.116);
      }
    }
    const v=(j+seed)%4;
    if(v===2) {
      wood.strut(f(l,y+.494,d+1.374),f(b,y+.494,d+1.374),.695,4,.964);
      m.chalk.strut(f(l,y+1.004,d+1.374),f(b,y+1.004,d+1.374),.774,4,.074);
      m.light.strut(f(l,y+.121,d+1.722),f(b,y+.121,d+1.722),.071);
    }else houseTable(k,f,x,y+.016,-1.537,gold);
    pendant(k,f,x,ceiling,-1.562,1.313+.136*v);
  }
  for(let j=0;j<=n;j++) {
    const x=-w+span*j/n,r=x+span/n;
    m.dark.strut(f(x,y,.019),f(x,ceiling,.019),.133,4,.066);
    if(j===n)break;
    const door=j===Math.floor(n/2)||j===Math.floor(n/2)-1;
    const bottom=door?y+.045:y+.187;
    strip(m.glass,f,x+.032,r-.032,bottom,ceiling-.047);
    strip(m.dark,f,x,r,y,bottom,.03);
    const hi=door?2.789:3.186;
    m.dark.strut(f(x,hi,.039),f(r,hi,.039),.093,4,.061);
    if(door){
      const left=j===Math.floor(n/2),u=left?x+.156:r-.156;
      for(const h of [y+.725,y+1.581])m.copper.strut(f(u,h),f(u,h,.13),.038);
      m.copper.strut(f(u,y+.618,.131),f(u,y+1.728,.131),.048,7);
    }else if(j%4===0) {
      s.chalk.strut(f(x,y-.015,.084),f(x,ceiling,.084),.265,4,.153);
    }
  }
  strip(m.dark,f,-w,w,ceiling-.048,4.823,.099);
}

function sunshade(k:MediaPortKit,s:Coats,f:Face,span:number,kind:Kind,font:Font) {
  const w=span/2,red=kind==='pizzeria',letter=kind==='brasserie';
  const {m,strip}=k;
  const n=span<19?3:4,d=red?2.676:2.223;
  const rail=red?s.red:m.dark;
  for(let j=0;j<n;j++) {
    const a=-w+j*span/n+.091,b=a+span/n-.197;
    const h=red?3.32:3.097;
    s.fabric.quad(f(a,h,d),f(b,h,d),f(b,4.094,.184),f(a,4.094,.184));
    strip(s.fabric,f,a,b,h-.137,h,d);
    strip(rail,f,a,b,h-.104,h-.067,d+.011);
    rail.strut(f(a,h-.133,d),f(b,h-.133,d),.035);
    for(const u of [a+.122,b-.122]){
      rail.strut(f(u,h,d-.018),f(u,4.08,.131),.056);
      rail.strut(f(u,h-.072,d-.054),f(u,h-.245,.127),.055);
      rail.strut(f(u,h-.235,.147),f(u,3.793,1.348),.043);
      m.copper.strut(f(u,3.238,.141),f(u,4.14,.141),.094);
    }
    m.sign.strut(f(a+.25,3.738,.539),f(b-.25,3.738,.539),.061,4,.036);
  }
  if(letter) {
    panel(k.g,f,[7.422,.836,.193],[0,4.497,.319],m.dark.material);
    wordmark(k.g,f,font,'PAULANER',[0,4.497,.438],5.583,.55,m.sign.material,
      {spacing:.129,weight:0,depth:.084,curveSegments:3});
  } else if(red) {
    const y=4.18;
    for(let j=0;j<20;j++){
      const a=Math.PI*j/20,b=a+Math.PI/20;
      const p=(t:number,r:number,z=.963)=>f(1.98*r*Math.cos(t),y+1.056*r*Math.sin(t),z);
      s.red.triangle(f(0,y,.963),p(a,1),p(b,1));
      m.sign.strut(p(a,.924,.99),p(b,.924,.99),.028);
    }
    wordmark(k.g,f,font,'PIZZERIA',[0,y+.361,1],2.594,.328,m.sign.material,
      {weight:0,depth:.047,spacing:.066,curveSegments:3});
    m.copper.strut(f(-2.058,y,.944),f(2.058,y,.944),.144,4,.072);
  }
}

function balcony(k:MediaPortKit,s:Coats,f:Face,w:number,y:number,top:number,kind:Kind,seed:number) {
  const {m,strip}=k;
  const n=Math.ceil(w*2/2.574),pit=2*w/n,d=kind==='veranda'?-1.921:-2.913;
  const back=w-1.565;
  m.dark.quad(f(-back,top,d),f(back,top,d),f(w,top),f(-w,top));
  strip(m.shop,f,-back,back,y,top,d,seed*1.28,1.33,n*1.39,3.162);
  for(const j of [-1,1]) {
    const a=j>0?j*w:j*back,b=j>0?j*back:j*w;
    const p=j>0?0:d,q=j>0?d:0;
    s.chalk.quad(f(a,y,p),f(a,top,p),f(b,top,q),f(b,y,q));
  }
  // A segmented guardrail in front of a second, set back window line.
  // Model only the major fins, avoiding a subpixel picket fence.
  const z=.526;
  strip(m.glass,f,-w,w,y+.114,y+.998,z);
  for(const h of [.129,1.048])m.sill.strut(f(-w,y+h,z),f(w,y+h,z),.058);
  for(let j=0;j<=n*2;j++){
    const u=j*pit/2-w;
    m.sill.strut(f(u,y,z),f(u,y+1.066,z),.054);
    if(j%2!==0)continue;
    const a=u+.041;
    if(j===0||j===2*n||j%6===4){
      s.chalk.strut(f(a,y,-.015),f(a+(j===2*n?-.71:.71),top,-.187),.396,4,.16);
      s.chalk.strut(f(a-.165,y,.284),f(a-.165,top,.284),.157,4,.166);
    }
    if(j===n*2)break;
    const x=u+pit/2;
    if(j===0||j===2*n-2) {
      m.base.strut(f(x-.757,y+.249,.014),f(x+.757,y+.249,.014),.623,4,.501);
      for(let i=-2;i<=2;i++) {
        const v=x+i*.288;
        (i%2?s.hedge:s.green).strut(f(v-.04,y+.459),f(v+.04,y+.807+.13*Math.sin(j+i)),.374,5);
      }
    } else {
      houseTable(k,f,x,y,-.935,(seed+j)%3===0);
      if((seed+j)%4)pendant(k,f,x,top,-1.485,.642);
    }
  }
}

export function waterfrontDining(k:MediaPortKit,s:Coats,f:Face,span:number,kind:Kind,font:Font,seed:number) {
  diningRoom(k,s,f,span,kind,seed);
  sunshade(k,s,f,span,kind,font);
  balcony(k,s,f,span/2,5.684,8.672,kind,seed);
  if(kind!=='veranda')balcony(k,s,f,span/2,9.394,12.207,kind,seed+1);
}
