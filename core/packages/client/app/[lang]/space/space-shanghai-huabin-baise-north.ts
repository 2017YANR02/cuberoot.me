import { CylinderGeometry, ShapeGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, length, localFace, planPoint, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import {
  baiseCenter, baisePoint, baiseRoadSign, baiseTaxi, baiseWall, drops, gateBricks, gateCenter, kerbs,
  legs, northRails, northTrees, sideGate, sidewalk, sidewalkGrade,
} from './space-shanghai-huabin-baise-north-plan';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { tianranGrid } from './space-shanghai-huabin-tianran-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Members } from './space-shanghai-tower-members';
import { leaf } from './space-xuhui-botany';

const walkY=sidewalkGrade+.65;
type Site=ReturnType<typeof block>;
type Plants=ReturnType<typeof neighboringTrees>['plants'];

function materials({g,finish}:Site) {
  const batch=(role:string,color:number,metal=.061,night=.043)=>
    new Members(g,finish(role,color,metal,metal>.23?.44:.74,night));
  return {
    stone:batch('Stone',0xaaa497), chalk:batch('Chalk',0xe7dfc9),
    white:batch('Reflective lettering',0xfaf4df,.12,.49),
    silver:batch('Rail posts',0xb9bcb9,.36), dark:batch('Bronze edging',0x434340,.49),
    amber:batch('Taxi disc',0xe7a230,.13,.24),blue:batch('Blue road sign',0x167ab6,.2,.25),
    red:batch('Peach piers',0xb56855),yellow:batch('Yellow render',0xd9ad54),
    glass:batch('Glass blocks',0x929d93,.37), brown:batch('Granite feet',0xa37e63),
  };
}
type Finishes=ReturnType<typeof materials>;

const local=(origin:Point)=>(p:Point):Point=>[p[0]-origin[0],p[1]-origin[1]];
const span=(a:Point,b:Point)=>localFace((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]));

// Silver chevrons are continuous between low and high posts, except at
// the taxi bay and the entrances to the site on the north side.
export function baiseRail(m:Pick<Finishes,'silver'>,a:Point,b:Point) {
  const w=length(a,b),f=span(a,b),n=Math.max(1,Math.round(w/2.16));
  for(let i=0;i<=n;i++) {
    const x=(i/n-.5)*w,h=i%2===0?1.04:.85;
    box(f,m.silver,x,(h+walkY)*.5,0,.091,h-walkY,.09);
    if(!i)continue;
    for(const dy of [0,-.177,-.354,-.531]) {
      const other=i%2===0?.85:1.04;
      m.silver.strut(f(x-w/n,other+dy),f(x,h+dy),.032);
    }
  }
}
function roadSigns(site:Site,m:Finishes,font:Font) {
  const relative=local(baiseCenter);
  const f=localFace(...relative(baiseRoadSign),-.19);
  box(f,m.silver,0,1.64,0,.092,3.1,.091);
  box(f,m.blue,0,2.83,.1,2.23,.63,.13);
  box(f,m.white,0,2.56,.19,2.23,.061,.052);
  printSign(site.g,f,font,signs.baiseRoad,[0,2.84,.205],1.32,.333,m.white.material);
  for(const s of [-1,1])
    printSign(site.g,f,font,s<0?'西':'东',[s*.927,2.84,.205],.164,.18,m.white.material);
  baiseTaxiSign(site,m,font,relative(baiseTaxi),-.291);
  baiseTaxiMarking(site,m,font,relative(baisePoint(-5463,2.72)),relative(baisePoint(-5447,2.72)),4);
}

export function baiseTaxiSign(site:Site,m:Pick<Finishes,'silver'|'amber'|'dark'|'white'>,
  font: Font,base: Point,angle:number) {
  const taxi=localFace(...base,angle);
  box(taxi,m.silver,0,1.6,0,.081,3.2,.087);
  function disc(r:number,d:number,member:Members) {
    const g=new CylinderGeometry(r,r,.076,24);
    g.rotateX(Math.PI/2);
    g.rotateY(-angle);
    site.g.add(g,member.material,taxi(0,3.04,d));
  }
  disc(.448,.096,m.amber);
  disc(.391,.154,m.dark);
  printSign(site.g,taxi,font,'TAXI',[0,3.193,.21],.433,.112,m.amber.material);
  box(taxi,m.amber,0,2.93,.22,.43,.114,.046);
  box(taxi,m.amber,0,3.051,.22,.297,.038,.046);
  for(const s of [-1,1]) {
    m.amber.strut(taxi(.198*s,2.964,.22),taxi(.132*s,3.052,.22),.039);
    box(taxi,m.amber,.159*s,2.848,.22,.068,.069,.046);
    box(taxi,m.dark,.147*s,2.942,.248,.066,.041,.02);
  }
  box(taxi,m.dark,0,2.438,.106,.822,.267,.093);
  box(taxi,m.white,0,2.438,.159,.784,.229,.046);
  printSign(site.g,taxi,font,'临时上下客',[0,2.438,.197],.704,.133,m.dark.material);
}

// Both May 2019 taxi bays read from the pavement. A and B follow the
// road in opposite directions on the two sides of Baise Road.
export function baiseTaxiMarking(site:Site,m:Pick<Finishes,'amber'|'chalk'>,font:Font,a:Point,b:Point,count:number) {
  const lane=span(a,b),y=.046;
  for(let i=-count;i<=count;i++) {
    box(lane,m.amber,i*1.83,y,-1.14,1.26,.012,.136);
    box(lane,m.amber,i*1.83,y,1.14,1.26,.012,.136);
  }
  for(const s of [-1,1])for(const k of [-1,1])
    box(lane,m.amber,s*(count*1.83+.56),y,k*.818,.137,.012,.699);
  const ink=new ShapeGeometry(font.generateShapes('出租车',1.16),3).center();
  ink.scale(count===1?.96:1.29,1,1).rotateX(-Math.PI/2).rotateY(Math.PI-Math.atan2(b[1]-a[1],b[0]-a[0]));
  site.g.add(ink,m.chalk.material,lane(0,y+.005));
}

const boulevard:ShanghaiSite={
  key:'huabinBaiseNorth',ways:[],requires:[1267862828,1267862839,1267862817,1267862857],
  build(lots,material,font) {
    const site=block('Baise north walk',baiseCenter,lots,material),m=materials(site),city=civicFinishes(site.finish);
    const relative=local(baiseCenter),planting=neighboringTrees(material,font,'Baise plane trees');
    const flags=new Members(site.g,city('pale-pavers'));
    for(const points of sidewalk)
      site.g.extrude({points:points.map(relative)},-.26,walkY+.26,flags.material);
    const graded=([x,y,z]:Vec3):Vec3=>[x-baiseCenter[0],y+.65,z-baiseCenter[1]];
    for(const [a,b,c] of drops)flags.triangle(graded(a),graded(b),graded(c));
    for(const path of kerbs)
      m.stone.chain(path.map(p=>{
        const [x,z]=relative(p);
        return [x,.089,z];
      }),.184,4,false,.156);
    for(const [a,b] of northRails)baiseRail(m,relative(a),relative(b));
    northTrees.forEach((pt,i)=>{
      const [x,z]=relative(pt);
      const f=localFace(x,z,i<19?-.13:-.264);
      box(f,m.brown,0,.169,0,1.32,.043,1.31);
      planting.tree([x,.17,z],8.56+(i*5%11)*.31,3.86+i%4*.265,5);
    });
    roadSigns(site,m,font);
    for(const member of [...Object.values(m),flags])member.flush();
    return site.group().add(...planting.finish());
  },
};

function westGate(m:Finishes,a:Point,b:Point) {
  const f=span(a,b),w=length(a,b),half=w/2-1.719;
  box(f,m.stone,0,.111,.397,w,.091,.78);
  for(const s of [-1,1]) {
    for(const x of [half+.331,w/2-.313]) {
      box(f,m.stone,s*x,1.19,0,.64,2.383,.833);
      box(f,m.brown,s*x,.242,0,.69,.287,.917);
      box(f,m.brown,s*x,2.414,0,.72,.142,.948);
      box(f,m.chalk,s*x,2.573,0,.425,.222,.427);
      for(let j=0;j<4;j++)box(f,m.brown,s*x,.687+j*.481,.42,.647,.012,.033);
    }
    box(f,m.stone,s*(half+.857),.534,0,.535,.894,.691);
    box(f,m.dark,s*half/2,.244,0,half,.143,.117);
    box(f,m.dark,s*half/2,2.187,0,half,.107,.132);
    for(let j=s>0?1:0;j<=15;j++)box(f,m.dark,s*half*j/15,1.218,0,.042,1.919,.056);
    for(let j=0;j<8;j++)box(f,m.dark,s*half/2,.422+j*.201,.004,half,.028,.061);
  }
}

function glassWall(m:Finishes,plants:Plants,a:Point,b:Point) {
  const f=span(a,b),w=length(a,b),count=Math.max(1,Math.round(w/5.1)),step=w/count;
  box(f,m.brown,0,.38,0,w,.61,.47);
  box(f,m.dark,0,1.46,-.051,w,1.63,.128);
  for(let i=0;i<count;i++) {
    const x=(i+.5)*step-w/2;
    box(f,m.yellow,x,1.44,.057,step*.64,1.72,.212);
    box(f,m.dark,x,1.42,.181,step*.392,1.367,.071);
    box(f,m.glass,x,1.42,.252,step*.35,1.21,.127);
    for(const s of [-1,1]) {
      box(f,m.red,x+s*step*.307,1.38,.084,.242,1.86,.246);
      for(let j=0;j<4;j++)
        box(f,m.dark,x+s*step*.245,.927+j*.346,.19,.211,.21,.083);
    }
    for(let j=-2;j<3;j++)box(f,m.chalk,x+j*.286,1.42,.333,.033,1.21,.04);
    for(const y of [1.12,1.42,1.72])box(f,m.chalk,x,y,.332,step*.348,.042,.04);
    box(f,m.red,x+step*.5,1.04,0,.39,2.06,.37);
    box(f,m.chalk,x+step*.5,2.224,0,.45,.35,.427);
    const [u,v]=planPoint(f,x+step*.478,.171);
    plants.bush(u,.49,v,1.34,1.92);
    for(let j=0;j<3;j++){
      const [p,q]=planPoint(f,x+step*(j-1)*.33,.54);
      plants.tuft(leaf.privet,p,.116,q,2.04,.83);
    }
  }
}

function trellis(m:Finishes,plants:Plants,f:Face) {
  for(const [x,z] of legs) {
    box(f,m.chalk,x,3.62,z,.789,4.76,.93);
    box(f,m.brown,x,.906,z,1.06,1.83,1.17);
    box(f,m.stone,x,1.917,z,1.09,.22,1.213);
    box(f,m.chalk,x,5.84,z,1,.39,1.18);
  }
  for(const s of [-1,1]) {
    box(f,m.stone,0,6.13,s*1.29,13.44,.77,.43);
    box(f,m.chalk,0,6.54,s*1.29,13.67,.16,.63);
    box(f,m.chalk,0,5.75,s*1.29,13.55,.16,.57);
  }
  for(let j=0;j<=16;j++) {
    const x=(j-8)*.748;
    box(f,m.chalk,x,6.37,0,.166,.46,2.57);
    for(const s of [-1,1]) {
      const [u,v]=planPoint(f,x,s*1.65);
      plants.bush(u,6.294,v,.62,.61,j%3===0);
      plants.spray(leaf.privet,'shrub',u,6.74,v,1.061,-.834-(j*7%9)*.135,tianranGrid.angle,.44*s);
    }
  }
}
const gate:ShanghaiSite={
  key:'huabinTianranGate',ways:[],requires:[1267862830,1267862831,1267862839],
  build(lots,material,font) {
    const site=block('Tianran garden wall',gateCenter,lots,material),m=materials(site);
    const relative=local(gateCenter),planting=neighboringTrees(material,font,'Tianran climbing vines');
    westGate(m,relative(sideGate[0]),relative(sideGate[1]));
    for(let i=1;i<baiseWall.length;i++)
      glassWall(m,planting.plants,relative(baiseWall[i-1]),relative(baiseWall[i]));
    const f=localFace(0,0,tianranGrid.angle);
    const city=civicFinishes(site.finish);
    site.g.extrude({points:gateBricks.map(relative)},-.28,.331,city('warm-grey-tiles'));
    for(let i=-5;i<=5;i++)box(f,i%2?m.dark:m.chalk,i*.536,.076,.14,.536,.067,.331);
    for(let i=0;i<9;i++)box(f,i%2?m.dark:m.amber,-4.02,.082,-2.58+i*.652,.292,.17,.652);
    trellis(m,planting.plants,f);
    for(const member of Object.values(m))member.flush();
    return site.group().add(...planting.finish());
  },
};
export const baiseNorthSites=[boulevard,gate];
