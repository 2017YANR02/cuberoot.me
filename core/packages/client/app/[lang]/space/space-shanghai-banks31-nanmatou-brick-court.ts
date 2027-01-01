import { brickApron, brickCourtKey, brickTubs, condensers } from './space-shanghai-banks31-nanmatou-brick-court-plan';
import {
  atBrick, brickAxis, brickFloor, courtFace, eastDoor, southFace, westDoor,
} from './space-shanghai-banks31-nanmatou-brick-plan';
import { park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

type Frame=ReturnType<typeof stations>;
const foot=brickFloor;

function fittings(p:Plot,{box,point}:Frame,plants:Plants) {
  const xyz=(u:number,y:number,v:number):Vec3=>{
    const [x,z]=point(u,v);
    return [x,y,z];
  };
  for (const [i,{u,v,w,d}] of brickTubs.entries()) {
    box('ink',u,v,foot+.105,w-.09,d-.119,.206);
    box('wood-grain',u,v,foot+.284,w,d,.378);
    for(let j=0;j<11;j++)
      box('ink',u+(j-5)*.12,v+d/2,foot+.296,.017,.014,.353);
    box('ink',u,v,foot+.473,w-.105,d-.106,.026);
    for(const t of [-.36,0,.36]) {
      const [x,z]=point(u+t,v);
      plants.bush(x,foot+.443,z,.384+p.random()*.241,.498+p.random()*.389,i%5===2);
      plants.tuft(leaf.privet,x,foot+.438,z,.893,.653+p.random()*.622,4,.193);
    }
  }
  for(const {u,v,w,d} of condensers) {
    const y=foot+.427,z=v+d*.5;
    for(const t of [-.327,.327]) box('ink',u+t,v,foot+.076,.104,d+.051,.152);
    box('shell',u,v,y,w,d,.62);
    box('zinc',u,v,y+.329,w+.034,d+.018,.042);
    p.taper('ink',xyz(u-.083,y,z-.022),xyz(u-.083,y,z+.021),.254,.254,16);
    for(let k=-4;k<=4;k++) {
      const r=Math.sqrt(.25**2-(k*.051)**2);
      box('zinc',u-.083,z+.032,y+k*.051,r*2,.022,.023);
    }
    box('ink',u+.328,z+.009,y+.083,.114,.02,.077);
    for(const t of [-.237,.087])
      p.beam('zinc',xyz(u+.451,y+t,v),xyz(u+.451,y+t,v-.506),.031,6);
  }
}

function entrance(p:Plot,{box,point}:Frame,u:number,v:number,w:number) {
  const y=2.231,d=1.917;
  box('zinc',u,v+d/2,y,w,d,.103);
  box('ink',u,v+d,y,w+.061,.076,.134);
  box('shell',u,v+d/2,y-.068,w-.114,d-.124,.043);
  for(const t of [-.402,0,.402]) {
    const a=point(u+w*t,v+.021),b=point(u+w*t,v+d-.139);
    p.beam('zinc',[a[0],3.527,a[1]],[b[0],y+.033,b[1]],.038,6);
    box('ink',u+w*t,v+.055,3.527,.136,.116,.114);
    box('honey',u+w*t,v+.966,y-.102,.511,.109,.029);
  }
  for(const s of [-1,1]) {
    box('zinc',u+s*(w/2-.04),v+d/2,y,.087,d+.066,.153);
    box('ink',u+s*.73,v+.852,foot+.014,1.431,1.248,.028);
    for(let i=-5;i<=5;i++)
      box('slate',u+s*.73,v+.852+i*.097,foot+.029,1.341,.032,.018);
  }
}

export const nanpuBrickCourt:ShanghaiSite={
  key:brickCourtKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...atBrick(27,9),'Nanpu brick court and entrances');
    const f=stations(p,brickAxis),plants=park(p);
    p.surface('wood-grain','wood',0x583427,.067,.743,.025);
    f.slab('flags',brickApron,foot);
    f.box('lip',28.476,19.755,foot-.033,52.411,.185,.071);
    for(let i=1;i<=19;i++) {
      const u=2.681+2.543*i;
      const v=u<29.252?15.615:14.846;
      const d=19.636-v;
      f.box('lip',u,v+d/2,foot-.023,.029,d,.061);
    }
    for(const v of [17.443,18.831])
      f.box('lip',28.434,v,foot-.029,51.884,.031,.068);
    for(const u of [54.083,53.513])
      f.box('lip',u,10.593,foot-.033,.031,16.585,.079);
    entrance(p,f,westDoor,southFace,5.266);
    entrance(p,f,eastDoor,courtFace,5.814);
    fittings(p,f,plants);
    plants.flush();
    return p.finish();
  },
};
