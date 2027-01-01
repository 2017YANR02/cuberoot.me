import {
  atBrick, brickAxis, brickFifth, brickFourth, brickRoofKey, brickStep, brickWest,
  fifthPlan, southFace, westPlan,
} from './space-shanghai-banks31-nanmatou-brick-plan';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { length, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

type Floor=ReturnType<typeof stations>;

function parapet(p:Plot,f:Floor,ring:Plan,y:number,upper:boolean) {
  const {point}=f;
  for(let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    if(!upper&&a[0]===brickStep&&b[0]===brickStep) continue;
    const d=length(a,b),n=Math.ceil(d/(upper?3.951:4.513));
    const {box}=stations(p,[point(...a),point(...b)]);
    const high=upper?1.339:1.185;
    if(upper) {
      // Pale posts frame a dark metal screen, with the service grille
      // visible behind it at a low angle from the bridge parking court.
      box('sill',d/2,.027,y+.086,d,.433,.161);
      box('mullion',d/2,.139,y+.731,d,.064,1.152);
      for(let k=0;k<9;k++)
        box('rail-metal',d/2,.015,y+.256+.129*k,d,.071,.038);
    } else {
      box('brick-red',d/2,.111,y+high*.5,d,.223,high);
      box('sill',d/2,.085,y+high-.012,d,.282,.067);
    }
    if(d<1.6) continue;
    for(let j=0;j<=n;j++) {
      const u=.143+j*(d-.286)/n;
      box('sill',u,.069,y+high*.5,upper?.29:.318,.329,high);
      if(!upper||j===n) continue;
      for(let k=1;k<=3;k++)
        box('rail-metal',u+(d-.286)/n*k/4,.051,y+.741,.054,.045,1.128);
    }
  }
}

function terrace(p:Plot,f:Floor) {
  const {box,point}=f,y=brickFourth+.075;
  p.slab('deck',westPlan.map(q=>point(...q)),brickFourth-.025,y);
  for(let i=0;i<43;i++)
    box('terracotta',8.863,4.666+.24*i,y+.012,11.82,.232,.038);
  box('sill',14.897,9.796,y+.07,.264,10.781,.174);
  // A short open canopy and an exit onto the lower west roof.
  box('mullion',brickStep-.077,7.221,y+1.249,.129,2.642,2.492);
  for(const dir of [-1,1])
    box('roof-pane',brickStep-.163,7.221+.633*dir,y+1.236,.06,1.163,2.379);
  for(const v of [4.229,7.646,10.989,14.336]) {
    box('mullion',15.477,v,y+1.372,.098,.096,2.731);
    box('rail-metal',17.562,v,y+2.658,4.295,.078,.136);
  }
  box('membrane',17.524,9.257,y+2.774,4.369,10.547,.176);
  parapet(p,f,westPlan,y,false);
  box('sill',brickWest+.148,southFace-.021,y+1.117,.213,.328,.191);
}

function upperRoof(p:Plot,f:Floor) {
  const {box,point}=f,y=brickFifth+.173;
  const cover=fifthPlan.map(q=>point(...q));
  p.slab('sill',cover,brickFifth-.021,y-.084);
  p.slab('membrane',cover,y-.112,y);
  parapet(p,f,fifthPlan,y,true);
  for(let i=0;i<15;i++) {
    const u=20.744+i*2.097,b=u<33?14.833:14.071;
    box('joint',u,(b+3.896)/2,y+.008,.064,b-3.896,.019);
  }
  for(const u of [23.265,37.306,48.031]) {
    box('slate',u,4.24,y+.122,1.072,.596,.25);
    for(let j=0;j<9;j++)
      box('rail-metal',u+.105*(j-4),4.24,y+.269,.055,.527,.061);
  }
}

export const nanpuBrickRoof:ShanghaiSite={
  key:brickRoofKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...atBrick(27,9),'Nanpu screened roof terrace').palette();
    exteriorFinish(p.paint('brick-red',0x813a29,.021,.841,.06),'brick');
    p.surface('sill','concrete',0xdacfc0,.032,.757,.054);
    p.surface('mullion','aluminium',0x232c32,.383,.543,.032);
    p.surface('rail-metal','aluminium',0x494b51,.497,.541,.03);
    p.surface('roof-pane','glazing',0x425462,.479,.346,.108);
    p.surface('terracotta','terracotta',0xb17252,.077,.769,.056);
    p.surface('deck','deck',0x764630,.046,.871,.032);
    p.surface('membrane','asphalt',0x343539,.019,.904,.016);
    p.paint('joint',0x515152,.091,.688,.024);
    const f=stations(p,brickAxis);
    terrace(p,f);
    upperRoof(p,f);
    return p.finish();
  },
};
