import type { Face, Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  bayRecess, bendEave, bendRing, bendShop, bendStorey, bendWall,
  streetWings, worldBend,
} from './space-shanghai-huabin-longchuan-luocheng-row-plan';
import type { condenser, surfaces } from './space-shanghai-huabin-longchuan-rows';
import { sheet } from './space-shanghai-residential';

type Trim=ReturnType<typeof surfaces>;
type Wing=typeof streetWings[number];
const h=bendEave;

// The short red ridges step with the three wings, over a continuous
// concrete cap. Keep the rounded outer corners visible from the junction.
function roof(m:Trim,at:Face,w:Wing,i:number){
  const a=w.east-(i?0:.231),b=w.west+(i===2?.231:0);
  const c=w.front-.255,d=w.back+.286;
  const x=at(a,h,c),y=at(b,h,c),z=at(b,h,d),t=at(a,h,d);
  const p=at(a+2.74,h+1.698,(c+d)*.5),q=at(b-2.74,h+1.698,(c+d)*.5);
  m.red.quad(x,y,q,p,0,0,(b-a)/2,6);
  m.red.triangle(y,z,q);
  m.red.quad(z,t,p,q,0,0,(b-a)/2,6);
  m.red.triangle(t,x,p);
  for(const [l,r]of [[p,x],[p,t],[q,y],[q,z],[p,q]])m.ridge.strut(l,r,.126,5);
  for(let k=0;k<w.groups;k++){
    const u=a+(b-a)*(k+.5)/w.groups;
    box(at,m.dark,u,h+1.463,(d+c)*.5,2.218,1.017,1.784);
    box(at,m.grey,u,h+2.024,(d+c)*.5,2.413,.117,1.964);
    box(at,m.enamel,u-2.491,h+1.396,c+4.029,.541,1.205,.449);
  }
}

function window(m:Trim,f:Face,u:number,sill:number,r:number,height:number,n:number,metal=false){
  const trim=n%4?m.chalk:m.coal;
  const top=sill+height;
  sheet(trim,f,sill-.046,top+.048,u-r-.046,u+r+.046,.027);
  sheet(m.windows[(n*7+2)%3],f,sill,top,u-r,u+r,.049,0,0,n%3===1?2:1,1);
  sheet(trim,f,sill,top,u-.032,u+.032,.073);
  if(n%3)sheet(trim,f,top-.394,top-.346,u-r,u+r,.071);
  if(!metal)return;
  for(let j=-4;j<=4;j++){
    const x=u+j*(r+.018)/4;
    sheet(m.grey,f,sill-.071,top+.04,x-.017,x+.017,.334);
  }
  for(const y of [sill-.061,sill+.228,top-.007]){
    sheet(m.coal,f,y,y+.044,u-r-.037,u+r+.037,.349);
    for(const x of [u-r,u+r])m.coal.quad(f(x,y,.05),f(x,y,.351),f(x,y+.044,.351),f(x,y+.044,.05));
  }
}

function fenestration(m:Trim,at:Face,w:Wing,i:number,unit:typeof condenser){
  const start=i===2?bayRecess.west:w.east,end=i===1?bayRecess.east:w.west;
  const pitch=(end-start)/w.groups;
  const road:Face=(x,y,d=0)=>at(x,y,w.front-d);
  const rear:Face=(x,y,d=0)=>at(-x,y,w.back+d);
  for(let j=0;j<w.groups;j++){
    const c=start+(j+.5)*pitch,bay=i*2+j;
    const stair:Face=(x,y,d=0)=>road(c+x,y,d+.247);
    box(road,m.enamel,c,(h+bendShop)/2,.091,3.333,h-bendShop,.294);
    for(const side of [-1,1]){
      const x=c+side*1.856;
      box(road,m.dark,x,(h+bendShop)/2,.052,.303,h-bendShop,.196);
      m.chalk.strut(road(x,bendShop+.062,.246),road(x,h-.027,.246),.099,6);
    }
    for(let k=0;k<6;k++){
      const y=bendShop+k*bendStorey,n=k+7*bay;
      const v=1.116,low=y+.611;
      sheet(m.coal,stair,low,low+1.322,-v,v,.032);
      sheet(m.windows[2],stair,low+.047,low+1.263,-v+.049,v-.049,.053);
      for(const x of [-.717,0,.717])sheet(m.coal,stair,low,low+1.322,x-.027,x+.027,.081);
      sheet(m.coal,stair,low+.693,low+.754,-v,v,.079);
      for(const side of [-1,1]){
        const x=c+side*pitch*.231,u=c+side*pitch*.369;
        window(m,road,x,y+.987,.692,1.506,n+(side+1),k<2||n%5===3);
        window(m,road,u,y+1.086,.578,1.329,n+1,k===1);
        if(k>0&&(n+side)%4===1)unit(m,road,x,y+.572,.093);
        if((n+2*side)%3===1)box(road,m.grey,x,y+2.595,.192,1.617,.074,.471);
        window(m,rear,-x,y+1.018,1.126,1.461,n);
        if(k>0&&(n+side)%6===1)unit(m,rear,-u,y+.961,.089);
      }
      window(m,rear,-c,y+1.037,1.407,1.559,n+3);
    }
    for(const x of [-c-2.949,-c,-c+2.949])window(m,rear,x,1.191,.936,1.604,bay+7);
  }
}

// The outer gables are visible on the two approaches. Only the public
// facade is detailed. Interior floors are omitted throughout.
export function luochengRow(m:Trim,local:(p:Point)=>Point,unit:typeof condenser){
  const at:Face=(u,y,v=0)=>{
    const [x,z]=local(worldBend([u,v]));
    return [x,y,z];
  };
  const wall=bendWall.map(local);
  botanySlab(m.g,wall,h-.161,m.enamel.material);
  m.g.extrude({points:wall},h-.172,.147,m.grey.material);
  m.g.extrude({points:wall},h-.033,.061,m.chalk.material);
  for(const [i,w]of streetWings.entries()){
    roof(m,at,w,i);
    fenestration(m,at,w,i,unit);
    if(i===1)continue;
    const side=i===0?-1:1,x=i===0?w.east:w.west,d=(w.front+w.back)/2;
    const f:Face=(u,y,n=0)=>at(x+side*n,y,d+side*u);
    for(let k=0;k<6;k++){
      const y=bendShop+k*bendStorey;
      for(const u of [-3.318,-.248,2.967])window(m,f,u,y+1.096,.74,1.341,k+i,k===1);
      if(k%2===1)unit(m,f,-3.32,y+.675,.089);
      sheet(m.grey,f,y+.018,y+.059,-4.389,4.389,.036);
    }
  }
  const recess:Face=(u,y,n=0)=>at((bayRecess.east+bayRecess.west)/2+u,y,bayRecess.inside-n);
  for(let k=0;k<6;k++)window(m,recess,0,bendShop+k*bendStorey+1.097,.817,1.319,k+1);
  for(const y of [bendShop+.019,h-.182]){
    for(const [i,p]of bendRing.entries()){
      const q=bendRing[(i+1)%bendRing.length];
      m.dark.strut(at(p[0],y,p[1]),at(q[0],y,q[1]),.093);
    }
  }
}

