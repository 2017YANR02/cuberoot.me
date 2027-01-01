import { hallFrame, type HallFrame } from './space-shanghai-banks31-nanmatou-puming-frames';
import {
  grandStairKey, grandSteps, hallFloor, hallPoint, hallWay, stairCentre,
  stairEdges, stairPiers, upperDoor,
} from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const c=stairCentre;
function pediment(p:Plot,f:HallFrame) {
  const {box,xyz}=f;
  // A low triangular gable rises above the main cornice and casts
  // across the short portico. Three courses of mouldings wrap it.
  const corner=(x:number,h:number,q:number):Vec3=>xyz(c+x,q,h);
  const base=11.812,peak=13.476,w=5.391;
  box('dressed',c,-.78,10.035,10.297,1.641,3.642);
  for (const [h,r,t] of [[8.262,.133,.114],[11.393,.113,.157],[11.692,.208,.253]])
    box('dressed',c,-.826,h,10.417+t,1.675+t,r);
  box('rose-joint',c,-1.672,8.381,10.196,.064,.036);
  p.tri('dressed',corner(-w,base,-1.706),corner(0,peak,-1.706),corner(w,base,-1.706));
  p.tri('blush',corner(w,base,.174),corner(0,peak,.174),corner(-w,base,.174));
  for (const side of [-1,1]) {
    const edge=side*w;
    const a=corner(edge,base,-1.706),b=corner(0,peak,-1.706);
    const d=corner(edge,base,.174),e=corner(0,peak,.174);
    if (side<0) p.quad('zinc',a,d,e,b);
    else p.quad('zinc',b,e,d,a);
    for (const [h,j,t] of [[-.193,-1.752,.128],[0,-1.803,.183],[.12,-1.753,.116]])
      p.beam('dressed',corner(edge,base+h,j),corner(0,peak+h,j),t,5);
    // Low relief over the triangular entrance. Use the visible leaf
    // pattern only, leaving the uncertain text on the frieze unlettered.
    for (let i=0;i<9;i++) {
      const point=(j:number)=>corner(side*(.05+j*.278),base+.409+.182*Math.cos(j*.632),-1.743);
      p.beam('silk',point(i),point(i+1),.064,5);
      if (i%2) p.beam('dressed',point(i),corner(side*(i*.278+.416),base+.664-.045*i,-1.786),.094,5);
    }
    const u=c+side*3.204;
    box('bay-window',u,-.106,1.168,2.388,.188,3.398);
    for (const x of [-1,0,1]) box('mullion',u+x*1.176,-.218,1.157,.071,.091,3.411);
    box('mullion',u,-.225,2.279,2.427,.109,.067);
    box('mullion',c+side*2.693,-.214,upperDoor+1.617,.829,.135,.911);
    for (let i=0;i<3;i++)
      box('honey',c+side*2.693,-.292,upperDoor+1.736-.17*i,i===1?.164:.464,.024,.053);
  }
  for (const u of stairPiers) {
    box('dressed',u,-.594,3.931,.686,1.188,9.013);
    for (let j=0;j<18;j++) box('rose-joint',u,-1.194,.056+.444*j,.684,.026,.026);
    box('dressed',u,-.632,7.861,1.064,1.343,.182);
    box('dressed',u,-.716,7.724,.822,1.173,.159);
    box('honey',u,-1.261,7.926,.766,.067,.066);
    box('rose-joint',u,-.581,-.031,.885,1.393,1.068);
  }
  const h=upperDoor+1.632;
  box('rose-joint',c,-.117,h,3.37,.208,3.403);
  box('mullion',c,-.214,h,3.137,.086,3.196);
  for (const side of [-1,1]) {
    const u=c+side*.705;
    box('oxblood',u,-.273,h,1.393,.061,2.938);
    for (const y of [h-.77,h+.674]) box('rose-joint',u,-.321,y,1.039,.061,.924);
    for (const y of [h-.77,h+.674]) box('oxblood',u,-.371,y,.983,.081,.872);
    box('honey',c+side*.148,-.381,h-.211,.063,.069,.564);
  }
}

export const weddingStair:ShanghaiSite={
  key:grandStairKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...hallPoint(c,-3.347),'Puming event room stair');
    const f=hallFrame(p),{box,xyz}=f;
    const plants=new Plants(p);
    p.paint('oxblood',0x661e29,.061,.536,.079);
    pediment(p,f);
    for (const [i,{near,far,y,half}] of grandSteps.entries()) {
      const height=y-hallFloor+.078;
      box('dressed',c,(near+far)/2,y-height/2,2*half,near-far,height);
      box('mullion',c,far-.018,y-.126,2*half,.059,.115);
      box('chalk',c,far-.016,y-.023,2*half+.034,.086,.045);
      for (const u of stairEdges) {
        const q=xyz(u,far+.122,y+.887);
        p.beam('mullion',xyz(u,far+.122,y-.019),q,.066,5);
        box('mullion',u,far+.122,y+.071,.147,.148,.146);
        if (i) for (const rise of [.289,.871,.948]) {
          const prev=grandSteps[i-1];
          p.beam(rise>.93?'zinc':'mullion',xyz(u,prev.far+.122,prev.y+rise),
            xyz(u,far+.122,y+rise),rise>.93?.059:.08,6);
        }
        if (near-far>.65) {
          p.beam('mullion',q,xyz(u,near-.108,y+.887),.068,5);
          p.beam('mullion',xyz(u,near-.108,y-.039),xyz(u,near-.108,y+.887),.068,5);
        }
        const [x,_,z]=q;
        plants.tuft(i%3?leaf.privet:leaf.spiraea,x,y+.762,z,.418,.378,3,.118);
      }
    }
    plants.flush();
    return p.finish();
  },
};
