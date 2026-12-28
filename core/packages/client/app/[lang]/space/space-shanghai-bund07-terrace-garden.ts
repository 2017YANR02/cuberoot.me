import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { signs, type Terrace } from './space-shanghai-bund07-terrace-kit';
import { pot, porcelainBasin } from './space-shanghai-bund07-terrace-pots';
import { foliage } from './space-shanghai-bund07-terrace-leaves';

const turn=2.39996323;
const out=([x,y,z]:Vec3,a:number,r:number,h:number):Vec3=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
const lerp=(a:Vec3,b:Vec3,t:number):Vec3=>[
  a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),
];
type Crown=ReturnType<typeof foliage>;

function rushes(k:Terrace,c:Crown,p:Vec3) {
  const {green,deep,lime}=k.m;
  for(let j=0;j<8;j++){
    const a=j*turn;
    const root=out(p,a,.172*Math.sqrt(j/7),-.008);
    for(let i=0;i<7;i++){
      const d=a+turn*i;
      const h=.196+.149*Math.cos(i*1.327+a);
      c.blade(root,d,.063+.074*Math.sin(i*2.163+j)**2,.009+.004*(i%3),h,.081,i%3?green:lime);
    }
    // Broad floating leaves appear between the taller clumps.
    const petiole=c.twig(root,out(root,a,.034,.047+.018*Math.sin(a)),.003);
    c.blade(petiole,a+1.23,.099,.056,-.02,.026,j%3?deep:green);
  }
}

function grass(k:Terrace,c:Crown,p:Vec3,r:number) {
  for(let i=0;i<34;i++) {
    const a=turn*i+p[0],t=i/34;
    const leaf=out(p,a,r*.52*t,-.004);
    const h=r*(1.88-3.23*t+.32*Math.cos(4*a));
    c.blade(leaf,a,r*(.762+1.014*t),.011+.0048*Math.cos(a)**2,h,r*(.791+.587*t),i%3?k.m.green:k.m.lime,true);
  }
}

function sprig(k:Terrace,c:Crown,p:Vec3,h:number,r:number,dense=false){
  const {green,deep,lime}=k.m;
  const axis=c.twig(p,out(p,p[0],.022,h*.857),.009,.003);
  const stems=dense?13:10;
  for(let i=0;i<stems;i++){
    const a=i*turn+p[2];
    const t=i/stems;
    const foot=lerp(p,axis,.037+.82*t);
    const bud=c.twig(foot,out(foot,a,r*(.49+.146*Math.cos(i*4.11)-.14*t),h*(.381-.223*t)),.0044,.0018);
    for(let j=0;j<4;j++){
      const u=j/3;
      const q=lerp(foot,bud,.256+u*.744);
      for(const s of signs){
        const heading=a+s*(.815+.194*Math.sin(j+i)+.462*(1-u));
        const end=c.twig(q,out(q,heading,.052*r,.023*h),.0019,.0013);
        const length=r*(.389+.076*Math.sin(j*3.9+a)+.072*t);
        const high=h*(.063+.086*Math.cos(3.022*j+i)+.069*u);
        const mat=(j+i)%5===1||u>.9&&t>.74?lime:i%2?deep:green;
        c.blade(end,heading,length,length*(dense?.224:.344),high,.029,mat);
      }
    }
    c.blade(bud,a,.23*r,.083*r,.116*h,.026,lime);
  }
}

function umbrella(k:Terrace,c:Crown,p:Vec3,h:number,r:number){
  const {green,lime,deep}=k.m;
  const split=c.twig(p,out(p,-.343,.024,.423*h),.022,.013);
  for(let i=0;i<7;i++){
    const a=i*turn+p[0],d=.31+.069*Math.sin(i*6.183+a);
    const start=i<3?lerp(p,split,.69+.087*i):split;
    const mid=c.twig(start,out(start,a,d*r,(.197+.036*Math.sin(i*2.13))*h),.012,.006);
    const end=c.twig(mid,out(mid,a+.46,r*(.173-.021*i),(.116+.043*i)*h),.007,.003);
    for(let j=0;j<5;j++){
      const u=(j+.93)/5;
      const branch=lerp(mid,end,u);
      const angle=a+turn*j;
      const palm=c.twig(branch,out(branch,angle,r*(.214+.029*Math.sin(i+j)),.042+.041*u),.0039,.0021);
      const count=j===0?5:7;
      for(let v=0;v<count;v++){
        const dir=angle+v*2*Math.PI/count;
        const span=r*(.335+.064*Math.cos(dir*2.43+i)-.094*(1-u));
        const height=.027*Math.sin(dir*7.28+i)-.063+.057*u;
        c.blade(palm,dir,span,span*.202,height,.044,(i+v)%3===1?green:u>.54?lime:deep);
      }
    }
  }
}

function citrus(k:Terrace,c:Crown,p:Vec3,h:number,r:number,fruiting:boolean) {
  const {g,m}=k;
  const trunk=c.twig(p,out(p,1.276,.019,.251*h),.021,.015);
  const top=c.twig(trunk,out(trunk,.284,.042,.639*h),.016,.006);
  for(let i=0;i<12;i++){
    const a=p[0]+i*turn,t=i/12;
    const base=lerp(trunk,top,t*.935);
    const first=c.twig(base,out(base,a,r*(.344+.12*Math.sin(i*7.834)),h*(.104-.032*t)),.008,.005);
    const tip=c.twig(first,out(first,a+.3,r*(.259-.135*t),h*(.169-.048*t)),.006,.0038);
    for(let j=0;j<5;j++){
      const u=(j+.86)/5;
      const d=a+Math.sin(turn*j)*1.694;
      const start=lerp(first,tip,u);
      const bud=c.twig(start,out(start,d,r*(.19+.067*Math.sin(i*4.617)),h*.069),.0039,.0021);
      for(let v=0;v<4;v++){
        const l=r*(.226+.056*Math.sin(d*7.64-v*3.821));
        const q=lerp(start,bud,(v+.87)/4);
        const angle=d+1.127*v-1.714;
        c.blade(q,angle,l,l*.251,.041*Math.sin(angle+4)-.007,.019,(i+j+v)%7===1?m.green:m.deep);
      }
      if(fruiting&&(i+2*j)%3===0){
        const radius=.029+.0054*Math.cos(d*4.353);
        const stem=c.twig(bud,out(bud,d,.016,-.034),.0024,.0019);
        const center=out(stem,d,.003,-radius*.811);
        const fruit=new THREE.SphereGeometry(radius,8,5).scale(1,.901,.951);
        g.add(fruit,(i+j)%5?m.fruit:m.amber,center);
        g.add(new THREE.ConeGeometry(.009,.005,5),m.deep,stem);
      }
    }
  }
}

export function terraceGarden(k:Terrace) {
  const {m}=k,c=foliage(k);
  // Looking south. Low porcelain beside the river parapet, potted
  // evergreens against the drum and a citrus tree by the blue mansard.
  rushes(k,c,porcelainBasin(k,-6.448,-1.336));
  sprig(k,c,pot(k,-6.96,-1.764,.144,.458,m.porcelain),.696,.197);
  sprig(k,c,pot(k,-6.837,-2.217,.192,.354,m.clay),.438,.26);
  sprig(k,c,pot(k,-6.52,-2.501,.147,.223,m.red),.302,.196);
  sprig(k,c,pot(k,-6.964,-2.756,.211,.359,m.umber),1.272,.238,true);
  grass(k,c,pot(k,-6.333,-2.903,.17,.452,m.porcelain),.17);
  umbrella(k,c,pot(k,-4.63,-2.999,.269,.456,m.clay),1.484,.564);
  citrus(k,c,pot(k,-3.795,-2.674,.209,.419,m.umber),.832,.417,true);
  // Retain the seven northern positions of the existing model. No
  // second porcelain basin, fruit or additional rows are assumed here.
  sprig(k,c,pot(k,6.718,-1.186,.182,.341,m.clay),.583,.226);
  sprig(k,c,pot(k,6.934,-1.724,.197,.405,m.umber),1.31,.272,true);
  citrus(k,c,pot(k,6.795,-2.344,.206,.427,m.clay),.969,.349,false);
  grass(k,c,pot(k,5.198,-2.731,.177,.302,m.porcelain),.141);
  umbrella(k,c,pot(k,4.413,-2.891,.242,.461,m.umber),1.423,.49);
  sprig(k,c,pot(k,3.847,-2.785,.169,.321,m.red),.719,.239);
  sprig(k,c,pot(k,1.417,-2.813,.202,.398,m.clay),.756,.253);
  c.flush();
}
