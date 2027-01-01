import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import {
  bayFloor, bayPanels, edgeGrade, edgePaving, forecourt, patio, patioAcc, patioEnd, patioRailLines,
  patioRailTop, patioStairs, patioWest, urns, verandaKey,
} from './space-shanghai-banks31-nanmatou-pujiang-court-plan';
import { diningFloor, east, pujiangCourt, sixPoint, south } from './space-shanghai-banks31-nanmatou-pujiang-plan';
import { hallWay } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

type CourtFrame=ReturnType<typeof parkEdge>;

function lattice(p:Plot,{box,point,line}:CourtFrame) {
  const base=diningFloor,h=patioRailTop;
  for(const path of patioRailLines) {
    line('curb',path,base+.082,.253,.161);
    line('ink',path,base+.199,.089,.063);
    line('ink',path,h-.063,.101,.054);
    for(let j=1;j<path.length;j++) {
      const [u,v]=path[j-1],[a,b]=path[j];
      const n=Math.ceil(Math.hypot(a-u,b-v)/3.463);
      const place=(s:number,y:number):Vec3=>{
        const [x,z]=point(u+(a-u)*s,v+(b-v)*s);
        return [x,y,z];
      };
      for(let i=j===1?0:1;i<=n;i++) {
        const x=u+(a-u)*i/n,z=v+(b-v)*i/n;
        box('curb',x,z,base+.485,.373,.37,.968);
        box('flags',x,z,base+.997,.481,.483,.149);
        box('honey',x,z,base+1.071,.394,.396,.027);
      }
      const m=n*3;
      for(let i=0;i<m;i++) {
        const a=i/m,b=(i+1)/m,c=(i+.5)/m;
        const mid=base+.612;
        const diamond=[place(a,mid),place(c,base+.987),place(b,mid),place(c,base+.244)];
        for (let k=0;k<4;k++) p.beam('ink',diamond[k],diamond[(k+1)%4],.058,4);
        if (i) p.beam('ink',place(a,base+.207),place(a,base+1.034),.041,4);
      }
    }
  }
}

function veranda(p:Plot,f:CourtFrame) {
  const {box,point,slab,line,plants}=f;
  slab('flags',patio,diningFloor);
  line('curb',patio,diningFloor-.209,.174,.371,true);
  for(const {shape,level} of patioStairs) {
    slab('curb',shape,level);
    line('flags',shape.slice(0,2),level-.029,.107,.055);
  }
  line('flags',[[patioAcc[0],east],[patioAcc[1],east]],diningFloor-.058,.124,.124);
  for(let j=1;j<=9;j++) {
    const u=south+(patioEnd-south)*j/10;
    box('seam',u,(east+patioWest)/2,diningFloor-.021,.024,patioWest-east-.43,.059);
  }
  for(let i=0;i<=8;i++) {
    const v=east+.569+1.443*i;
    box('seam',(south+patioEnd)/2,v,diningFloor-.019,patioEnd-south-.531,.025,.054);
  }
  lattice(p,f);
  for (const v of urns) {
    const [x,z]=point(-26.589,v);
    box('curb',-26.589,v,diningFloor+.052,.723,.713,.133);
    p.taper('flags',[x,diningFloor+.1,z],[x,diningFloor+.696,z],.42,.77,10);
    p.taper('curb',[x,diningFloor+.621,z],[x,diningFloor+.713,z],.815,.819,10);
    plants.bush(x,diningFloor+.643,z,.477,.611);
    plants.tuft(leaf.gold,x,diningFloor+.706,z,.661,.675,4,.158);
  }
}

// Keep the orange-red surfaces below the door threshold. The transverse
// bands leave a continuous paving strip between the two panels.
function covers({box,slab,line}:CourtFrame) {
  for (const plan of bayPanels) {
    const [[a,v],,[b,d]]=plan;
    slab('orange-cover',plan,bayFloor);
    line('curb',plan,bayFloor-.007,.142,.096,true);
    for (let i=1;i<9;i++) box('cover-seam',a+i*(b-a)/9,(v+d)/2,bayFloor+.007,.035,d-v-.153,.016);
    for (const u of [a+.252,b-.252]) box('curb',u,(v+d)/2,bayFloor+.013,.091,d-v-.159,.045);
    box('seam',a-.662,(v+d)/2,bayFloor-.021,.232,d-v,.076);
    for(let i=0;i<19;i++) box('curb',a-.662,v+.124+i*(d-v-.254)/18,bayFloor+.021,.206,.155,.021);
  }
}

export const pujiangVeranda:ShanghaiSite={
  key:verandaKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...sixPoint(-33.581,91.242),'Pujiang Six forecourt and garden terrace');
    const f=parkEdge(p,nanzhanAxis),{slab,box,line,plants}=f;
    p.surface('orange-cover','enamel',0xb74932,.115,.618,.08);
    p.paint('cover-seam',0x953c29,.133,.589,.038);
    slab('flags',forecourt,pujiangCourt);
    slab('curb',edgePaving,edgeGrade);
    for(let i=0;i<17;i++) {
      const u=-55.421+i*2.109;
      box('seam',u,82.431,pujiangCourt-.018,.021,6.78,.052);
      box('seam',u,101.509,pujiangCourt-.018,.021,4.991,.052);
    }
    for (const v of [79.732,81.911,84.09]) {
      box('seam',-38.312,v,pujiangCourt-.017,35.148,.02,.053);
    }
    line('curb',forecourt.slice(-2),pujiangCourt-.043,.154,.114);
    veranda(p,f);
    covers(f);
    plants.flush();
    return p.finish();
  },
};
