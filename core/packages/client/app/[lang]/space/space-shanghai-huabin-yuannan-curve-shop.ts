import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, localFace, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import {
  bendBearing, bendWorld, curveEntry, innerKiosk, medianFence, retail, retailCuts, retailDepth, retailEnd, stoneTablet,
} from './space-shanghai-huabin-yuannan-curve-plan';
import { firstDistrict, type FirstDistrict } from './space-shanghai-huabin-yuannan-one';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function finish({site}:FirstDistrict) {
  const paint=(name:string,color:number,metal=.043,rough=.787)=>
    new Members(site.g,site.finish(name,color,metal,rough,.023));
  return {
    store:new Members(site.g,curtain(site.finish('Shop windows',0x586d73,.342,.223,.001),'entrance')),
    corn:paint('Pale tiled shopfronts',0xf3dfb7),
    enamel:paint('Blue enamel',0x2672b4,.174,.424),
    green:paint('Postal green',0x19744f,.114,.461),
    red:paint('Crimson letters',0xb41b35),
    pedestal:paint('Polished red granite',0x75423b,.147,.291),
    bronze:paint('Recessed storefronts',0x495259,.408,.486),
  };
}
type Trim=ReturnType<typeof finish>;

function display(scene:FirstDistrict,t:Trim,f:Face,i:number,x:number,w:number) {
  const {m}=scene;
  const a=x-w/2+.157,b=x+w/2-.157;
  if(i===1||i===9||i===10||i===13){
    const mat=i===1||i===13?t.enamel:m.grey;
    sheet(mat,f,.143,2.652,a,b,-.147);
    for(let j=0;j<18;j++)sheet(i===1||i===13?m.steel:m.lime,f,.208+j*.131,.225+j*.131,a,b,-.119);
    box(f,m.iron,x,.183,-.077,b-a,.087,.175);
    if(i===9){
      sheet(m.plum,f,1.32,1.544,x-.616,x+.616,-.093);
      box(f,m.steel,x,1.251,-.007,.194,.063,.132);
    }
    return;
  }
  const columns=i===0||w>5.927?6:4;
  const col=(b-a)/columns;
  for(let j=0;j<columns;j++){
    const l=a+j*col,r=l+col,door=(j===columns/2||j===columns/2-1)&&i!==11;
    const low=door?.154:i===11?.868:.397;
    sheet(t.store,f,low,2.662,l,r,-.297,j,0,j+1,1);
    box(f,t.bronze,l,1.354,-.232,.061,2.573,.109);
    if(door) {
      box(f,m.aluminium,j<columns/2?r-.102:l+.102,1.193,-.142,.037,.638,.065);
    }else{
      box(f,i===6||i===7?t.enamel:t.corn,(l+r)/2,low/2,-.173,col,low,.342);
      if(i===11)for(let a=0;a<6;a++){
        const u=l+col*(a+.5)/6;
        sheet(m.steel,f,low,2.602,u-.019,u+.019,-.128);
      }
      if(i===5||i===6||i===7) {
        sheet(i===5?m.signRed:t.enamel,f,.44,1.482,l+.029,r-.029,-.191);
        for(let a=0;a<3;a++)sheet(i===5?m.ochre:m.lime,f,.592+a*.19,.653+a*.19,l+.168,r-.168,-.151);
      }
    }
  }
  box(f,t.bronze,x,2.201,-.232,b-a,.075,.116);
  if(i===11)box(f,m.steel,x,1.534,-.103,b-a,.055,.053);
}

function row(scene:FirstDistrict,t:Trim,f:Face,font:Font){
  const {m,site}=scene;
  const u=curveEntry.east,v=retailEnd,mid=(u+v)*.5;
  // The exposed red drip moulding runs past the ends of each tenancy.
  // Inset glazing sits behind the white piers, including at the post office.
  box(f,t.corn,mid,1.721,-(retailDepth+.518)*.5,v-u,3.574,retailDepth-.518);
  box(f,m.cream,mid,3.447,-(retailDepth-.322)*.5,v-u+.104,.211,retailDepth+.423);
  box(f,m.plum,mid,3.623,-(retailDepth-.42)*.5,v-u+.144,.154,retailDepth+.569);
  box(f,m.stone,mid,.134,-.165,v-u,.167,.671);
  for(const u of retailCuts){
    box(f,t.corn,u,1.39,-.317,.296,2.722,.779);
    box(f,m.grey,u,.266,-.265,.324,.318,.708);
  }
  for(let i=0;i<retailCuts.length-1;i++) {
    const l=retailCuts[i],r=retailCuts[i+1],w=r-l,x=(l+r)/2;
    display(scene,t,f,i,x,w);
    box(f,m.cream,x,3.036,-.068,w,.969,.827);
    if(i===0){
      sheet(m.lime,f,2.729,3.386,l+.201,r-.205,.377);
      sheet(t.red,f,2.697,2.773,l+.201,r-.205,.419);
      printSign(site.g,f,font,'良友',[x-.96,3.069,.442],1.247,.46,t.red.material);
      printSign(site.g,f,font,'BUDDIES',[x+1.096,3.063,.442],2.124,.387,t.red.material);
    } else if(i===2||i===4||i===5||i===9){
      const label=i===2?signs.yuannanTous:i===4?signs.yuannanSalon:i===5?'心意小厨':signs.yuannanProduce;
      printSign(site.g,f,font,label,[x,3.013,.425],w*(i===9?.874:.759),.471,
        i===4?t.enamel.material:m.signRed.material);
    } else if(i===3){
      sheet(m.signRed,f,2.702,3.384,l+.13,r-.13,.385);
      printSign(site.g,f,font,'易居房友',[x,3.042,.441],w*.765,.43,m.cream.material);
    } else if(i===6||i===7){
      sheet(t.enamel,f,2.641,3.434,l+.016,r-.016,.376);
      if(i===6) {
        printSign(site.g,f,font,signs.yuannanLBX,[x,3.123,.438],w*.698,.425,m.cream.material);
        sheet(m.lime,f,2.815,2.847,x-w*.305,x+w*.305,.436);
      }else{
        for(const q of [-1,1])sheet(m.lime,f,3.004-q*.041,3.091+q*.041,x-.264+q*.677,x+.264+q*.677,.416);
      }
    } else if(i===11||i===12){
      sheet(t.green,f,2.677,3.423,l+.015,r-.015,.381);
      if(i===11) {
        printSign(site.g,f,font,signs.bundChinaPost,[x,3.188,.446],2.357,.352,m.amber.material);
        printSign(site.g,f,font,'CHINA POST',[x,2.849,.446],1.987,.157,m.amber.material);
      }
    }
  }
  for(const x of [32.237,36.923,38.35,41.067]) {
    box(f,m.lime,x,4.018,-.491,1.048,.647,.47);
    for(let j=0;j<6;j++)sheet(m.steel,f,3.792+j*.083,3.823+j*.083,x-.409,x+.12,-.231);
  }
}

function entrance(scene:FirstDistrict,t:Trim,street:Face,font:Font) {
  const {m,site}=scene;
  const {a,b,l,r}=innerKiosk;
  const p=shift(street,(a+b)*.5,-(l+r)*.5),w=b-a,d=r-l;
  box(p,t.corn,0,.372,0,w,.896,d);
  box(p,t.bronze,0,1.563,0,w-.248,1.701,d-.249);
  box(p,m.beige,0,2.489,0,w,.411,d);
  box(p,m.cream,0,2.729,0,w+.44,.182,d+.462);
  box(p,m.steel,0,2.859,0,w+.526,.111,d+.549);
  for(const sign of [-1,1]){
    const facing=shift(p,0,sign*d*.5,sign<0?Math.PI:0);
    const side=shift(p,sign*w*.5,0,-sign*Math.PI/2);
    for(const [f,span,n]of [[facing,w,3],[side,d,5]] as const){
      const s=(span-.152)/n;
      sheet(m.pale,f,.813,2.33,-span/2+.083,span/2-.083,-.068,0,0,n,1);
      for(let i=0;i<=n;i++)box(f,m.lime,(i-n*.5)*s,1.577,-.039,.068,1.595,.104);
      box(f,m.lime,0,1.929,-.018,span,.068,.14);
    }
  }
  const notice=shift(p,0,d*.5);
  box(notice,t.enamel,0,.58,.062,1.672,.839,.091);
  for(let j=0;j<6;j++)sheet(m.lime,notice,.362+.083*j,.384+.083*j,-.606,.597,.129);

  const stone=stoneTablet;
  const panel=shift(street,(stone.a+stone.b)*.5,-stone.l);
  const width=stone.b-stone.a,depth=stone.r-stone.l;
  box(panel,t.pedestal,0,.88,-depth*.5,width,1.724,depth);
  box(panel,m.plum,0,1.741,-depth*.5,width+.069,.083,depth+.033);
  box(panel,m.granite,0,.231,-depth*.5,width+.064,.36,depth+.076);
  printSign(site.g,panel,font,signs.baiseXincun,[0,1.36,.053],1.053,.204,m.ochre.material);

  // A run of low dark arches separates the two entrances in the
  // February photograph. End the railing before the lanes merge.
  const rail=medianFence,n=6,step=(rail.b-rail.a)/n;
  const f=shift(street,rail.u,-rail.a,-Math.PI/2);
  for(let i=0;i<=n;i++)box(f,m.iron,i*step,.446,0,.082,.84,.082);
  for(let i=0;i<n;i++){
    const top=(u:number)=>.644+.267*Math.sin(u*Math.PI);
    for(let j=0;j<10;j++){
      const x=(i+j/10)*step;
      m.iron.strut(f(x,top(j/10)),f(x+step/10,top((j+1)/10)),.042);
      if(j)box(f,m.iron,x,(top(j/10)+.198)*.5,0,.023,top(j/10)-.198,.027);
    }
  }
  box(f,m.iron,(rail.b-rail.a)/2,.173,0,rail.b-rail.a,.078,.067);
}

export const curveShop:ShanghaiSite={
  key:retail.key,ways:[],requires:[1365674808,1365674809,1365674810],
  build(lots,material,font){
    const {key,anchor}=retail;
    const site=block(key,anchor,lots,material);
    const scene=firstDistrict(site,retail,neighboringTrees(material,font,'Yuannan storefronts'));
    const t=finish(scene);
    const [x,z]=bendWorld(0,0);
    const street=localFace(x-anchor[0],z-anchor[1],bendBearing);
    row(scene,t,shift(street,0,-curveEntry.front),font);
    entrance(scene,t,street,font);
    for(const batch of Object.values(t))batch.flush();
    return scene.finish();
  },
};
