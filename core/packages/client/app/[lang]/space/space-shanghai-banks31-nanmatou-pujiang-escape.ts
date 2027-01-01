import { pavementBottom } from './space-shanghai-banks31-nanmatou-axes';
import { pujiangFaces, type PujiangFrame } from './space-shanghai-banks31-nanmatou-pujiang-faces';
import {
  exitLevels, exitU0, exitU1, exitV0, exitV1, gallery, north, sixPoint, stairKey,
  stoneTop, towerWest, west,
} from './space-shanghai-banks31-nanmatou-pujiang-plan';
import { hallWay } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

const mid=(exitU0+exitU1)/2,width=exitU1-exitU0;
const inner=exitV0+.979,outer=exitV1-.991;

function flight(p:Plot,{point,box}:PujiangFrame,up:number,top:number,reverse:boolean) {
  // Both strings rise to the top of the next landing. The flight on
  // the river side returns towards the door behind the translucent bay.
  const sign=reverse?-1:1;
  const u=mid+sign*width*.25;
  const a=reverse?outer:inner,b=reverse?inner:outer;
  const n=Math.round((top-up)/.171),step=(b-a)/n,rise=(top-up)/n;
  const xyz=(x:number,v:number,y:number):Vec3=>{
    const [x0,z0]=point(x,v);
    return [x0,y,z0];
  };
  for(let j=1;j<=n;j++) {
    const v=a+step*(j-.5),y=up+rise*j;
    box('basalt',u,v,y-.048,1.433,Math.abs(step)+.005,.096);
    box('stone-joint',u,v-step*.467,y-.074,1.439,.056,.158);
  }
  for(const x of [u-.712,u+.712]) {
    const segment=(k:string,y:number,w:number)=>
      p.beam(k,xyz(x,a,up+y),xyz(x,b,top+y),w,4);
    segment('bronze',-.056,.139);
    segment('stair-light',.138,.062);
    segment('bronze',1.112,.064);
    segment('bronze',.655,.044);
    for(let i=0;i<=n;i+=2) {
      const v=a+i*step;
      box('bronze',x,v,up+i*rise+.502,.047,.04,1.19);
    }
  }
}

function landing({box}:PujiangFrame,y:number,side:boolean) {
  const a=side?outer:exitV0,b=side?exitV1:inner;
  const v=side?b:a;
  box('basalt',mid,(a+b)/2,y-.125,width+.087,b-a,.251);
  for (const u of [exitU0,exitU1]) {
    box('stair-light',u,(a+b)/2,y-.126,.115,b-a,.076);
    box('bronze',u,(a+b)/2,y+1.106,.079,b-a,.064);
    box('bronze',u,(a+b)/2,y+.655,.077,b-a,.051);
    for(let j=0;j<4;j++) box('bronze',u,a+.097+j*.263,y+.555,.049,.046,1.118);
  }
  if(side) {
    box('bronze',mid,v,y+1.106,width,.079,.064);
    box('bronze',mid,v,y+.655,width,.077,.051);
    box('stair-light',mid,v,y-.128,width,.089,.063);
    for(let j=1;j<=11;j++) box('bronze',exitU0+j*width/12,v,y+.555,.051,.037,1.113);
  } else {
    box('bronze',mid,v-.115,y+1.436,width,.18,2.882);
    for(const s of [-1,1]) {
      box('river',mid+.676*s,v-.014,y+1.367,1.231,.064,2.574);
      box('stone-joint',mid+.169*s,v+.032,y+1.145,.059,.042,.523);
    }
    box('honey',mid,v+.043,y+2.671,2.483,.063,.099);
  }
}

function stairGlass(f:PujiangFrame) {
  const width=west-towerWest;
  const {box}=f.face([north,(towerWest+west)/2],[0,1]);
  box('bronze',0,8.754,.343,width,19.583,.538);
  for(let i=0;i<5;i++) {
    const y=exitLevels[i],t=i===4?18.379:exitLevels[i+1];
    box('river',0,(y+t)/2,.642,width-.189,t-y-.293,.103);
    for(let j=-2;j<=2;j++) {
      const x=j*width/5;
      box('bronze',x-.691,(y+t)/2,.712,.073,t-y,.109);
      if ((j+i)%3===0) box('sky',x,(y+t)/2,.702,width/5-.071,t-y-.304,.041);
    }
    box('bronze',0,t-.172,.703,width+.024,.306,.143);
    box('honey',0,t-.219,.789,width-.141,.069,.039);
  }
  for(const s of [-1,1]) box('bronze',s*(width/2-.089),9.214,.689,.211,18.168,.238);
  box('basalt',0,18.556,.419,width+.163,.388,.871);
}

export const pujiangEscape:ShanghaiSite={
  key:stairKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...sixPoint(mid,98.63),'Pujiang riverside switchback stair');
    const f=pujiangFaces(p),{box}=f;
    p.paint('stair-light',0xeab677,.09,.38,3.128);
    stairGlass(f);
    for(const u of [exitU0,exitU1]) {
      for(const v of [exitV0,exitV1]) {
        const h=(v===exitV1?(gallery+stoneTop)/2:stoneTop)+1.176;
        box('bronze',u,v,(h+pavementBottom)/2,.147,.139,h-pavementBottom);
        box('limestone',u,v,-.297,.267,.27,1.307);
      }
    }
    for (const [i,y] of exitLevels.entries()) {
      landing(f,y,false);
      if(!i) continue;
      const low=exitLevels[i-1],turn=(low+y)/2;
      landing(f,turn,true);
      flight(p,f,low,turn,false);
      flight(p,f,turn,y,true);
    }
    // Screen the stair base along the public path.
    const v=(exitV0+exitV1)/2;
    box('basalt',mid,v,-.564,width,exitV1-exitV0,.998);
    for(const u of [exitU0,exitU1]) {
      box('bronze',u,v,.697,.083,exitV1-exitV0,1.774);
      for(let i=0;i<18;i++) box('stone-joint',u,v,.026+.084*i,.109,exitV1-exitV0-.13,.031);
    }
    box('bronze',mid,exitV1,.751,width,.113,1.832);
    for(let j=-9;j<=9;j++) box('stone-joint',mid+j*.156,exitV1,.762,.043,.141,1.781);
    return p.finish();
  },
};
