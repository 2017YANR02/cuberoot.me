import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { schoolCore, schoolWindow } from './space-shanghai-huabin-school-window';
import { segment } from './space-shanghai-huabin-yuannan-lane-plan';
import { firstDistrict, type FirstDistrict } from './space-shanghai-huabin-yuannan-one';
import { baiseShops, shopFoot, shopFront } from './space-shanghai-huabin-yuannan-verge-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// From Longchuan Road towards the garden entrance, all measurements
// follow the south face of record 646120. Preserve the rear skew too.
const hallEnd=26.36,screenEnd=44.948;
const doors=[0,5.173,13.029,17.556,22.22,hallEnd,31.541,35.667,40.096,screenEnd,
  50.107,55.107,shopFront.width];
const along=(scene:FirstDistrict)=>shift(scene.face(shopFront),-shopFront.width/2,0);

function exterior(scene:FirstDistrict) {
  const {site}=scene;
  const paint=(name:string,c:number,metal=.05,rough=.79)=>new Members(site.g,site.finish(name,c,metal,rough,.051));
  return {
    honey:paint('Gilt shop surround',0xdaba66,.494,.493), red:paint('Fengyu lettering',0xb44133),
    wood:paint('Dark fascia',0x533b37), garden:paint('Green overhead sign',0x2b895e),
    leaf:paint('Green wall',0x365241), dark:paint('Bronze window frames',0x435052,.366,.498),
    storefront:new Members(site.g,curtain(site.finish('Storefront',0x607885,.351,.206,.001),'entrance')),
  };
}
type Paint=ReturnType<typeof exterior>;

function shops(scene:FirstDistrict,paint:Paint,font:Font) {
  const {site,m}=scene;
  const t=along(scene);
  const labels=new Map<number,string>([
    [1,signs.baiseJinzhuang],[6,signs.baiseBaiyun],[8,signs.baiseQingmei],
  ]);
  for(let i=0;i+1<doors.length;i++) {
    const x=(doors[i+1]+doors[i])/2,w=doors[i+1]-doors[i],l=-w/2,r=w/2;
    const f=shift(t,x,0);
    const board=i===8?paint.garden:i===2?m.ochre:i===3?m.plum:i>8?paint.dark:paint.wood;
    box(f,m.granite,0,.039,0,w,.248,.543);
    if(i===2){
      for(const sign of [-1,1]){
        const p=sign*(w/2-.311);
        box(f,m.stone,p,1.473,-.123,.394,2.709,.452);
        box(f,paint.honey,p,1.463,.118,.092,2.623,.113);
        box(f,m.granite,p,.29,.065,.453,.362,.477);
      }
      box(f,m.ochre,0,2.653,.191,w-.232,.172,.772);
      box(f,paint.honey,0,2.718,.241,w-.182,.082,.821);
    }
    const n=i===1?6:4,d=(w-.333)/n;
    box(f,m.grey,l+.082,1.574,-.183,.171,3.134,.634);
    box(f,m.grey,r-.082,1.574,-.183,.171,3.134,.634);
    for(let j=0;j<n;j++) {
      const a=l+.166+d*j,b=a+d;
      const door=j===n/2||j===n/2-1;
      const y=door?.163:.456;
      sheet(paint.storefront,f,y,2.831,a,b,-.141,j,0,j+1,1);
      box(f,paint.dark,a,(y+2.877)*.5,-.067,.066,2.877-y,.122);
      if(!door)box(f,m.granite,(a+b)/2,.262,-.175,d,.39,.506);
      if(door)box(f,m.aluminium,j<n/2?b-.122:a+.122,1.352,.046,.039,.572,.068);
      if(!door&&i%3===0){
        sheet(m.cream,f,1.06,1.841,a+.231,b-.231,.022);
        sheet(paint.red,f,1.668,1.786,a+.276,b-.276,.041);
      }
    }
    box(f,paint.dark,0,2.284,-.067,w,.085,.122);
    box(f,m.granite,0,2.837,-.043,w,.142,1.183);
    box(f,board,0,3.429,-.117,w-.045,1.137,1.306);
    box(f,m.iron,0,4.049,-.024,w,.128,1.289);
    if(i!==2&&i%3===1||i>=8) {
      const fabric=i===8?paint.garden:i%2?m.plum:m.cream;
      fabric.quad(f(l+.067,2.764,.204),f(l+.067,2.364,1.079),
        f(r-.067,2.364,1.079),f(r-.067,2.764,.204));
      sheet(fabric,f,2.263,2.385,l+.067,r-.067,1.079);
      for(const u of [l+.136,r-.136]) m.iron.strut(f(u,2.134,.013),f(u,2.391,1.041),.056);
    }
    const name=labels.get(i);
    if(name)printSign(site.g,f,font,name,[0,3.428,.617],
      i===1?5.137:2.482,.515,i===1?paint.honey.material:m.cream.material);
  }
}

function archedWindow(scene:FirstDistrict,paint:Paint,f:Face,left:number,right:number) {
  const {m}=scene,mid=(left+right)/2,half=(right-left)/2;
  const top=(i:number)=>6.165+.368*Math.sin(i/10*Math.PI);
  for(let i=0;i<10;i++){
    const x=left+(right-left)*i/10,y=left+(right-left)*(i+1)/10;
    const a=top(i),b=top(i+1);
    m.beige.quad(f(x,a),f(y,b),f(y,7.657),f(x,7.657));
    paint.dark.strut(f(x,a,.061),f(y,b,.061),.085);
    m.cream.strut(f(x,a+.109,.084),f(y,b+.109,.084),.128);
    paint.dark.quad(f(x,a,-.169),f(y,b,-.169),f(y,b),f(x,a));
    paint.storefront.quad(f(x,4.862,-.169),f(y,4.862,-.169),f(y,b,-.169),f(x,a,-.169),
      i*.34,0,(i+1)*.34,1);
  }
  for(let j=0;j<=4;j++)
    box(f,paint.dark,left+j*half*.5,5.517,-.079,.084,1.469,.198);
  box(f,m.cream,mid,4.826,-.081,right-left+.177,.134,.421);
  box(f,paint.dark,mid,5.271,-.042,right-left,.063,.145);
}

function restaurant(scene:FirstDistrict,paint:Paint,font:Font) {
  const {site,m}=scene,f=along(scene);
  let left=0;
  for(const [a,b]of [[.872,4.537],[5.562,9.101],[9.939,12.742],[17.961,21.531],[22.734,25.651]]){
    sheet(m.beige,f,4.066,7.657,left,a,0);
    sheet(m.beige,f,4.066,4.862,a,b,0);
    archedWindow(scene,paint,f,a,b);
    left=b;
  }
  sheet(m.beige,f,4.066,7.657,left,hallEnd,0);
  for(const x of [.366,5.051,9.539,13.117,17.45,22.061,25.997]){
    box(f,paint.honey,x,5.809,.122,.247,3.427,.267);
    for(const [v,w]of [[4.27,.419],[7.365,.366],[7.467,.507]])
      box(f,paint.honey,x,v,.181,w,.116,.365);
  }
  box(f,paint.honey,hallEnd/2,7.619,.121,hallEnd,.13,.391);
  // Recess and small arch on the vertical nameboard of Fengyu.
  const plaque=shift(f,15.293,0);
  box(plaque,m.lime,0,6.031,.178,4.362,5.937,.922);
  for(const side of [-1,1]) {
    box(plaque,paint.honey,side*1.883,6.068,.686,.413,5.973,.423);
    box(plaque,paint.honey,side*1.944,9.013,.471,.653,.155,1.25);
  }
  for(let i=0;i<14;i++){
    const x=(i-7)*.251,y=x+.251;
    const a=9.016+.396*Math.sin(i*Math.PI/14),b=9.016+.396*Math.sin((i+1)*Math.PI/14);
    m.lime.quad(plaque(x,8.954,.671),plaque(y,8.954,.671),plaque(y,b,.671),plaque(x,a,.671));
    paint.honey.strut(plaque(x,a,.711),plaque(y,b,.711),.114);
  }
  box(plaque,paint.honey,0,3.171,.752,4.473,.119,.977);
  for(const [i,title] of [...signs.baiseFengyu].entries())
    printSign(site.g,plaque,font,title,[0,8.254-i*1.128,.769],.947,.931,paint.red.material);
}

function greenWall(scene:FirstDistrict,paint:Paint) {
  const {m}=scene,f=along(scene);
  sheet(m.cream,f,4.085,7.676,hallEnd,screenEnd,0);
  for(const [u,h,r]of [[27.14,5.038,.332],[28.881,6.294,.862],[30.996,5.106,.476],
    [33.469,5.115,.674],[35.499,6.33,.956],[38.673,5.808,.453],[41.862,5.962,1.151],
    [43.924,6.981,.286]]){
    const at=(i:number)=>f(u+r*Math.cos(i*Math.PI/12),h+r*Math.sin(i*Math.PI/12),.109);
    for(let i=0;i<24;i++)paint.leaf.triangle(f(u,h,.109),at(i),at(i+1));
  }
  let last=screenEnd;
  for(const [a,b]of [[45.22,51.431],[51.832,57.216],[57.537,shopFront.width-.243]]){
    sheet(m.cream,f,4.092,7.683,last,a,0);
    sheet(paint.leaf,f,4.091,5.166,a,b,.053);
    sheet(paint.leaf,f,6.316,7.684,a,b,.053);
    const n=b-a>3?2:1,w=(b-a)/n;
    for(let j=0;j<n;j++){
      const x=a+j*w;
      sheet(paint.leaf,f,5.166,6.316,x,x+.382,.053);
      sheet(paint.leaf,f,5.166,6.316,x+w-.398,x+w,.053);
      schoolWindow(f,paint.dark,m.windows,x+.382,x+w-.398,5.166,6.316,3,1,j);
    }
    box(f,m.cream,(a+b)/2,7.577,.083,b-a,.179,.144);
    box(f,m.cream,(a+b)/2,4.197,.083,b-a,.192,.156);
    last=b;
  }
  sheet(m.cream,f,4.092,7.683,last,shopFront.width,0);
}

function rear(scene:FirstDistrict,paint:Paint) {
  const {m,face}=scene;
  for(let i=0;i<4;i++) {
    if(i===2)continue;
    const edge=segment(shopFoot[(i+1)%4],shopFoot[i]);
    const f=face(edge),n=i===0?13:2,pitch=edge.width/n;
    for(let j=0;j<n;j++){
      const p=shift(f,(j+.5-n*.5)*pitch,0);
      const w=pitch/2,a=i===0?1.057:1.415,door=i===0&&j%4===1;
      const base=door?.041:1.118;
      sheet(m.beige,p,-.423,7.673,-w,-a,0);
      sheet(m.beige,p,-.423,7.673,a,w,0);
      sheet(m.beige,p,-.423,base,-a,a,0);
      schoolWindow(p,m.cream,door?paint.dark:m.windows,-a,a,base,2.643,3,1,j);
      sheet(m.beige,p,2.643,4.883,-a,a,0);
      schoolWindow(p,m.cream,m.pale,-a,a,4.883,6.23,3,1,j);
      sheet(m.beige,p,6.23,7.673,-a,a,0);
      if(j%2===0){
        m.aluminium.strut(p(-w+.16,.012,.134),p(-w+.16,7.794,.134),.098,5);
        box(p,m.grey,.389,4.331,.192,.936,.594,.416);
        sheet(m.steel,p,4.141,4.511,.059,.715,.409);
      }
    }
    box(f,m.cream,0,7.645,.079,edge.width,.138,.214);
    box(f,m.stone,0,3.982,.137,edge.width,.174,.261);
  }
}

function terrace(scene:FirstDistrict,paint:Paint) {
  const {site,m,local}=scene,points=shopFoot.map(local);
  const f=along(scene);
  site.g.extrude({points:schoolCore(points)},-.514,8.156,m.beige.material);
  site.g.extrude({points},7.607,.417,m.roof.material);
  site.g.extrude({points},-.388,.522,m.stone.material);
  for(let i=0;i<4;i++) {
    const edge=segment(shopFoot[(i+1)%4],shopFoot[i]);
    const run=scene.face(edge),w=edge.width,n=Math.round(w/.341);
    box(run,m.cream,0,8.097,-.035,w,.149,.277);
    box(run,paint.dark,0,9.037,-.047,w,.075,.076);
    for(let j=0;j<n;j++){
      const x=w*(j/n-.5);
      sheet(paint.dark,run,8.169,9.037,x-.022,x+.022,.019);
    }
  }
  for(let i=0;i<5;i++){
    const x=7.284+10.451*i;
    box(f,m.grey,x,8.429,-6.957,2.122,.827,1.438);
    for(let j=0;j<5;j++)sheet(m.steel,f,8.171+j*.122,8.209+j*.122,x-.924,x+.924,-6.204);
  }
  // The mast at the west end is visible above the trees even from
  // the centre of the junction. Its equipment is simplified.
  const mast=shift(f,2.806,-2.979);
  box(mast,m.stone,0,8.315,0,.961,.582,.927);
  m.steel.strut(mast(0,8.267),mast(0,17.592),.189,7);
  for(let i=0;i<3;i++){
    const p=shift(mast,0,0,i*2.0944);
    m.steel.strut(p(0,8.124,2.394),p(0,11.637),.068);
    for(const h of [12.832,15.123]){
      m.steel.strut(p(0,h),p(0,h,.688),.089);
      box(p,m.lime,0,h,.693,.387,1.79,.268);
    }
  }
}

export const baiseStoreSite:ShanghaiSite={
  key:baiseShops.key,ways:[],requires:[1365674788],
  build(lots,material,font){
    const site=block(baiseShops.key,baiseShops.anchor,lots,material);
    const scene=firstDistrict(site,baiseShops,neighboringTrees(material,font,'Baise Road corner'));
    const paint=exterior(scene);
    terrace(scene,paint);
    rear(scene,paint);
    shops(scene,paint,font);
    restaurant(scene,paint,font);
    greenWall(scene,paint);
    for(const batch of Object.values(paint))batch.flush();
    return scene.finish();
  },
};
