import { CylinderGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { baiseRail } from './space-shanghai-huabin-baise-north';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { yuannanFence } from './space-shanghai-huabin-yuannan-towers';
import { yuannanAt, yuannanBearing } from './space-shanghai-huabin-yuannan-towers-plan';
import {
  crossingNorth, crossingSouth, crossingU, edges, gatePosts, gateSignV, guardU, guardV, pavement, pedestrianPosts, phonePost, planes, rails,
  schoolWarning, shopEnd, shopFace, shopStart, streetFence, streetLights, streetSign, walkAnchor, walkOpening,
  walkPatches, walkSite, walkTreeV,
} from './space-shanghai-huabin-yuannan-walk-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf as foliage } from './space-xuhui-botany';

type Site = ReturnType<typeof block>;
const local = ([x,z]: Point): Point => [x-walkAnchor[0],z-walkAnchor[1]];
const frame = (u:number,v:number) => localFace(...local(yuannanAt([u,v])),yuannanBearing);
function finishes({g,finish}:Site) {
  const coat = (role:string,color:number,metal=.09,rough=.69,night=.04) =>
    new Members(g,finish(role,color,metal,rough,night));
  return {
    grey:coat('Grey piers',0xa9aaab), beige:coat('Warm plaster',0xe0cd9d),
    iron:coat('Grilles',0x383f3d,.37,.52), plum:coat('Red timber',0x814338),
    slate:coat('Black brick',0x464948), black:coat('Gate plaques',0x202429,.2,.48),
    mortar:coat('Mortar',0x878983), dark:coat('Granite sill',0x737174),
    white:coat('Porcelain',0xe6e7de), gold:coat('Brass lettering',0xdab364,.49,.37,.19),
    steel:coat('Railings',0x869091,.46,.43), silver:coat('Chrome',0xb5bbbb,.62,.29),
    leaf:coat('Hedges',0x526838), yellow:coat('Amber markings',0xe0b348),
    red:coat('Red enamel',0xb44339), blue:coat('Road signs',0x23628e),
    aqua:coat('Canopy',0x418b97,.19,.53), green:coat('Awnings',0x62866d),
    window:new Members(g,curtain(finish('Pavilion glazing',0x607886,.39,.231,.001),'entrance')),
    lamp:new Members(g,civicFinishes(finish)('opal-glass')),
  };
}
type Finish = ReturnType<typeof finishes>;

function tablet(site:Site,m:Finish,font:Font) {
  const centre = (gatePosts[0]+gatePosts[3])/2;
  const bed = frame(centre,gateSignV);
  // At the north entrance a pedestrian looks south. Screen left is east.
  const inscription = [...signs.baiseXincun].reverse();
  box(bed,m.mortar,0,.218,-.178,6.883,.303,1.273);
  box(bed,m.leaf,0,.421,-.275,6.51,.317,.846);
  gatePosts.forEach((u,i) => {
    const f = shift(frame(u,gateSignV),0,0,Math.PI);
    box(f,m.slate,0,1.189,0,.939,2.156,.804);
    box(f,m.iron,0,2.284,0,.988,.082,.87);
    for (let k=0;k<14;k++) {
      const y=.531+k*.119;
      sheet(m.mortar,f,y,y+.014,-.463,.463,.411);
      for (let j=0;j<3;j++) {
        const x = (j-1.15+k%2*.481)*.321;
        sheet(m.mortar,f,y,y+.117,x,x+.012,.414);
      }
    }
    box(f,m.black,0,1.514,.421,.619,.673,.072);
    printSign(site.g,f,font,inscription[i],[0,1.514,.486],.412,.43,m.gold.material);
    if (i===0)return;
    const x=gatePosts[i]-gatePosts[i-1];
    for (let k=0;k<5;k++) {
      const t=k*.31+.571;
      m.iron.strut(f(.46,t),f(x-.46,t+.35),.024);
      m.iron.strut(f(.46,t+.35),f(x-.46,t),.024);
    }
  });
}

function kiosk(m:Finish) {
  const f = frame(guardU,guardV);
  box(f,m.beige,0,1.451,0,3.51,2.897,3.76);
  box(f,m.slate,0,.312,0,3.571,.487,3.827);
  box(f,m.dark,0,2.915,0,4.126,.383,4.391);
  box(f,m.plum,0,3.143,-.07,3.398,.093,3.412);
  const a=1.79,r=1.75;
  for (const sign of [-1,1]) {
    m.plum.quad(f(-a*sign,3.203,r*sign),f(a*sign,3.203,r*sign),f(.98*sign,3.519),f(-.98*sign,3.519));
    m.plum.triangle(f(a*sign,3.203,r*sign),f(a*sign,3.203,-r*sign),f(.98*sign,3.519));
  }
  for (const face of [shift(f,-.611,-1.883,Math.PI),shift(f,-1.759,-.506,Math.PI/2)]) {
    box(face,m.silver,0,1.708,.053,2.076,1.542,.184);
    sheet(m.window,face,1.058,2.361,-.942,.942,.179,3,2,6,3);
    for (const s of [-1,1])box(face,m.white,s*.319,1.706,.191,.068,1.401,.067);
    box(face,m.white,0,1.989,.195,1.943,.067,.068);
    box(face,m.dark,0,.975,.138,2.193,.093,.441);
  }
  const side = shift(f,-1.761,1.071,Math.PI/2);
  box(side,m.iron,0,1.257,.063,1.137,2.34,.095);
  sheet(m.window,side,.827,2.288,-.465,.465,.135,11,2,12,3);
}

function gate(m: Finish) {
  const axis = frame(149.22,9.91);
  box(axis,m.yellow,0,.162,0,.47,.218,4.21);
  for (let k=-3;k<=3;k++)box(axis,m.iron,0,.166,k*.55,.484,.221,.303);
  // Keep the barrier raised in the navigation model. Its base stays
  // on the island, with a separate handrail for each pedestrian lane.
  box(axis,m.iron,0,.652,-1.434,.334,.931,.491);
  box(axis,m.red,0,2.334,-1.434,.106,2.717,.133);
  for (let k=0;k<4;k++)
    box(axis,m.white,0,1.265+k*.61,-1.434,.121,.292,.147);
  for (const x of pedestrianPosts) {
    const f = frame(x,9.256);
    for (const z of [-2.34,0,2.34])m.silver.strut(f(0,.061,z),f(0,1.164,z),.061,6);
    for (const y of [.653,1.139])m.silver.strut(f(0,y,-2.343),f(0,y,2.343),.049,6);
    box(f,m.red,0,.423,-2.349,.096,.736,.117);
    for (const y of [.3,.5,.7])box(f,m.yellow,0,y,-2.349,.109,.09,.126);
  }
}

function passage(m:Finish) {
  const f=frame(walkOpening,gateSignV);
  for (const s of [-1,1])box(f,m.grey,s*.973,1.264,0,.263,2.457,1.059);
  for (let i=0;i<10;i++) {
    const at = (j:number,s:number) => f(s*1.23,2.31+.588*Math.sin(j*Math.PI/10),-.811*Math.cos(j*Math.PI/10));
    m.aqua.quad(at(i,-1),at(i+1,-1),at(i+1,1),at(i,1));
    for (const s of [-1,1]) {
      m.aqua.triangle(at(s>0?i:i+1,s),at(s>0?i+1:i,s),f(s*1.231,2.317,-.04));
      m.iron.strut(at(i,s),at(i+1,s),.063);
    }
  }
  box(f,m.iron,0,2.352,-.815,2.464,.082,.082);
}

function shops(m:Finish) {
  const f = shift(frame(shopFace,(shopStart+shopEnd)/2),0,0,Math.PI/2);
  const w = shopEnd-shopStart;
  box(f,m.white,0,1.739,-1.177,w,3.47,2.354);
  const bands = [m.red,m.green,m.blue,m.iron,m.aqua,m.plum];
  const bay = w/bands.length;
  for (const [i,board] of bands.entries()) {
    const x = (i+.5-bands.length*.5)*bay;
    sheet(m.window,f,.148,2.577,x-bay*.447,x+bay*.447,.084,i*3,1,i*3+3,2);
    for (const side of [-1,1])box(f,m.silver,x+side*.46,1.307,.133,.069,2.492,.129);
    box(f,m.dark,x,2.088,.172,bay-.203,.098,.123);
    box(f,board,x,2.923,.149,bay-.044,.748,.307);
    box(f,m.white,x,3.331,.286,bay-.04,.124,.708);
    box(f,m.silver,x,.14,.233,bay-.11,.109,.718);
  }
}

function roadsideGuide(site:Site,m:Finish,font:Font) {
  const f = shift(frame(...streetSign),0,0,Math.PI/2);
  m.steel.strut(f(0,.082),f(0,5.977),.169,8);
  for (const y of [4.744,5.812]) {
    box(f,m.steel,-1.91,y,0,3.941,.098,.084);
    box(f,m.silver,0,y,0,.253,.119,.228);
  }
  box(f,m.steel,-2.311,5.273,.08,3.343,1.882,.094);
  sheet(m.white,f,4.365,6.187,-3.947,-.672,.143);
  sheet(m.blue,f,4.403,6.152,-3.908,-.711,.151);
  const label=(s:string,x:number,y:number,w:number,h:number)=>
    printSign(site.g,f,font,s,[x,y,.197],w,h,m.white.material);
  label('龙吴路',-2.93,5.875,1.347,.346);
  label('上中路',-1.728,5.352,1.361,.329);
  label('平福路',-2.889,4.814,1.406,.289);
  sheet(m.white,f,4.603,5.015,-3.723,-2.139,.161);
  sheet(m.blue,f,4.639,4.979,-3.687,-2.129,.167);
  sheet(m.white,f,5.013,5.427,-3.008,-2.848,.166);
  m.white.triangle(f(-3.136,5.36,.172),f(-2.72,5.36,.172),f(-2.928,5.625,.172));
  m.white.triangle(f(-2.142,4.603,.161),f(-1.891,4.809,.161),f(-2.142,5.015,.161));
  m.blue.triangle(f(-2.133,4.639,.167),f(-1.941,4.809,.167),f(-2.133,4.979,.167));
  sheet(m.white,f,4.738,4.881,-1.99,-1.267,.169);
  label('12',-1.661,4.997,.151,.114);
  m.white.triangle(f(-1.272,4.599,.172),f(-1.017,4.809,.172),f(-1.272,5.021,.172));
  box(f,m.blue,0,2.683,.141,.714,1.976,.094);
  for (const x of [-.123,.123]) {
    for (let i=0;i<7;i++)sheet(m.white,f,3.439-i*.216,3.512-i*.216,x-.087,x+.087,.212);
  }
}

export function yuannanCrossingSign(m:Pick<Finish,'steel'|'blue'|'white'|'iron'>,f:Face) {
  m.steel.strut(f(0,.059),f(0,3.152),.102,7);
  box(f,m.blue,0,2.897,0,.801,.795,.109);
  m.white.triangle(f(-.345,2.607,.07),f(.345,2.607,.07),f(0,3.204,.07));
  for (let i=-2;i<=2;i++)sheet(m.iron,f,2.626,2.683,i*.111-.042,i*.111+.042,.081);
  m.iron.chain([f(-.123,2.683,.083),f(.018,2.811,.083),f(.126,2.683,.083)],.037);
  m.iron.strut(f(0,2.791,.084),f(-.032,2.962,.084),.054);
  m.iron.strut(f(-.14,2.837,.084),f(.071,2.913,.084),.032);
  box(f,m.iron,-.039,3.011,.088,.066,.066,.031);
}

export function yuannanSpeedLimit(site:Site,
  m: Pick<Finish,'iron'|'steel'|'white'|'red'>,font:Font,f:Face,arm:number) {
  const [x,,z]=f(0,0,1), [a,,b]=f(0,0);
  m.steel.strut(f(0,.063),f(0,5.481),.158,8);
  m.steel.chain([f(0,5.443),f(-arm+.568,5.859),f(-arm-1.06,5.859)],.094);
  const disc=(r:number,d:number,batch:Members) => {
    const shape=new CylinderGeometry(r,r,.047,24);
    shape.rotateX(Math.PI/2);
    shape.rotateY(Math.atan2(x-a,z-b));
    site.g.add(shape,batch.material,f(-arm,5.859,d));
  };
  disc(.416,.065,m.steel);
  disc(.414,.118,m.red);
  disc(.344,.161,m.white);
  printSign(site.g,f,font,'40',[-arm,5.859,.212],.517,.341,m.iron.material);
}

export function schoolZone(site:Site,
  m: Pick<Finish,'iron'|'steel'|'white'|'red'|'yellow'>,font:Font,f:Face,school=false) {
  const arm=school?4.204:2.681;
  yuannanSpeedLimit(site,m,font,f,arm);
  const warning = shift(f,-arm-.903,.151);
  m.steel.triangle(warning(.427,5.498,-.06),warning(-.427,5.498,-.06),warning(0,6.282,-.06));
  for(const [i,sign] of [m.iron,m.yellow].entries()) {
    const r=.427-i*.052;
    sign.triangle(warning(-r,5.859-r*.842,i*.031),warning(r,5.859-r*.842,i*.031),
      warning(0,5.859+r*.994,i*.031));
  }
  const person = (q:Face,size:number) => {
    const p = (x:number,y:number) => q(x*size,5.612+y*size,.08);
    m.iron.strut(p(0,.056),p(-.023,.198),.047*size);
    m.iron.chain([p(-.089,0),p(0,.089),p(.099,0)],.034*size);
    m.iron.strut(p(-.071,.108),p(.077,.151),.031*size);
    box(q,m.iron,-.023*size,5.612+.236*size,.08,.058,.063,.042);
  };
  if(school) {
    person(warning,1.306);
    box(warning,m.white,0,5.364,0,.843,.269,.044);
    printSign(site.g,warning,font,'学校',[0,5.364,.037],.548,.169,m.iron.material);
    for(let k=-2;k<=2;k++)sheet(m.iron,warning,5.566,5.641,k*.124-.046,k*.124+.046,.062);
  } else {
    person(shift(warning,-.097,0),1.174);
    person(shift(warning,.073,0),.916);
  }
}

type Planting = ReturnType<typeof neighboringTrees>['plants'];
function streetObjects(m:Finish,plants:Planting) {
  for(const [i,u] of streetLights.entries()) {
    const f = frame(u,5.113);
    m.steel.strut(f(0,.116),f(0,7.517),.169,8);
    m.steel.strut(f(0,.088),f(0,.977),.228,8);
    m.steel.chain([f(0,7.453),f(0,7.836,-.107),f(0,8.113,-.493),
      f(0,8.214,-1.182),f(0,8.298,-2.838)],.103);
    box(f,m.steel,0,8.317,-3.037,.417,.163,1.013);
    box(f,m.lamp,0,8.214,-3.037,.373,.097,.841);
    for (let j=0;j<3;j++) {
      const y=5.827+j*.271, d=(j-1)*.091;
      box(f,m.iron,0,y,0,.264,.088,.452);
      if(!i)continue;
      const reach=u-streetLights[i-1];
      const cable=Array.from({length:7},(_,k)=>{
        const t=k/6;
        return f(-t*reach,y-(1.51+j*.131)*t*(1-t),d);
      });
      m.iron.chain(cable,j?.031:.059);
    }
  }
  const f = shift(frame(...phonePost),0,0,Math.PI/2);
  m.steel.strut(f(0,.147),f(0,1.341),.196,8);
  box(f,m.red,0,1.78,-.052,.721,1.212,.133);
  box(f,m.red,0,2.372,.097,.773,.097,.677);
  for(const side of [-1,1])box(f,m.red,.336*side,1.864,.178,.071,.917,.456);
  box(f,m.steel,0,1.624,.054,.496,.743,.171);
  box(f,m.iron,0,1.782,.144,.431,.218,.057);
  for(let i=0;i<3;i++)box(f,m.white,0,1.337+i*.087,.154,.232,.052,.039);
  m.iron.strut(f(-.155,1.351,.172),f(-.155,1.828,.172),.083);
  yuannanFence(m,frame,streetFence);
  wallGarden(m,plants);
  for (const [a,b] of rails)
    baiseRail({silver:m.steel},local(yuannanAt([a,4.179])),local(yuannanAt([b,4.179])));
  for (const u of planes) {
    const f = frame(u,walkTreeV);
    box(f,m.dark,0,.142,0,1.042,.074,1.051);
    for(const side of [-1,1]) {
      box(f,m.grey,side*.581,.15,0,.119,.082,1.283);
      box(f,m.grey,0,.15,side*.581,1.043,.082,.119);
    }
  }
}

// The 2019 perimeter has framed prints alternating with the open
// ironwork. Keep only their octagonal mats and a simple leaf motif.
function wallGarden(m:Finish,plants:Planting) {
  for(let i=0;i<12;i++) {
    const [x,z] = local(yuannanAt([141.09+i*.547,gateSignV-.319]));
    plants.bush(x,.422,z,.445,.426,i%5===0);
  }
  for(const [a,b,n] of streetFence) {
    const w=(b-a)/n;
    for(let i=0;i<n;i++) {
      const f=shift(frame(a+(i+.5)*w,gateSignV),0,0,Math.PI);
      box(f,m.dark,0,.125,.642,w,.132,.44);
      box(f,m.leaf,0,.216,.628,w-.028,.11,.33);
      for(let j=0;j<8;j++) {
        const [x,,z]=f(((j+.5)/8-.5)*w,0,.643);
        const h=.414+((i+13*j)%7)*.028;
        plants.tuft((i+j)%7===0?foliage.spiraea:foliage.privet,x,.2,z,1.067,h);
      }
      if(i%4===1)continue;
      const poster=shift(f,-1.092,.144);
      sheet(m.white,poster,.858,2.078,-1.65,1.625,.012);
      const frameColor=[m.plum,m.green,m.aqua,m.yellow][i%4];
      const leaf=shift(poster,i%2?.619:-.622,.022);
      const rim=(j:number,r:number,d:number) => {
        const theta=(j+.5)*Math.PI/4;
        return leaf(Math.cos(theta)*r*1.413,1.471+Math.sin(theta)*r,d);
      };
      for(let j=0;j<8;j++) {
        m.iron.triangle(rim(j,.548,.003),rim(j+1,.548,.003),leaf(0,1.471,.003));
        frameColor.triangle(rim(j,.514,.011),rim(j+1,.514,.011),leaf(0,1.471,.011));
      }
      const imageInk=i%3===0?m.yellow:m.green;
      for(let k=0;k<5;k++) {
        const t=1.253+k*.096, x=-.286+k*.124, sign=k%2?-1:1;
        const tip=leaf(x-.154*sign,t+.216*sign,.027);
        const base=leaf(x,t,.027);
        imageInk.quad(base,leaf(x+.043*sign,t+.146*sign,.027),tip,
          leaf(x-.153*sign,t+.081*sign,.027));
      }
      m.white.strut(leaf(-.448,1.153,.033),leaf(.394,1.799,.033),.022);
    }
  }
}

function crossing(m:Finish) {
  for (let i=0;i<12;i++) {
    const v=(i-5.5)*.649;
    box(frame(crossingU(v),v),m.white,0,.029,0,3.512,.011,.321);
  }
  const stripe = (a:number,b:number,v:number,batch:Members) =>
    box(frame((a+b)/2,v),batch,0,.029,0,b-a,.011,.123);
  stripe(-7.76,101.74,0,m.yellow);
  stripe(105.12,151.51,0,m.yellow);
  stripe(-7.76,103.28,-2.547,m.white);
  stripe(103.39,151.18,-2.547,m.white);
  stripe(-7.76,34.33,2.547,m.white);
  stripe(51.93,101.56,2.547,m.white);
  stripe(129.77,146.38,2.547,m.white);
  stripe(164.41,191.21,0,m.yellow);
  for(let a=194.46;a<325;a+=6.014)stripe(a,a+3.022,0,m.yellow);
  stripe(162.43,273.38,2.547,m.white);
  stripe(280.48,327.83,2.547,m.white);
  stripe(195.47,327.83,-2.547,m.white);
  box(frame(crossingSouth-3.287,0),m.white,0,.029,1.681,.304,.011,3.44);
  const s=shift(frame(crossingNorth+2.34,-1.962),0,0,-1.039);
  box(s,m.white,0,.029,0,4.369,.011,.142);
}

const walk: ShanghaiSite = {
  key:walkSite, ways:[], requires:[1203106017],
  build(lots,material,font) {
    const site=block(walkSite,walkAnchor,lots,material), m=finishes(site);
    const trees = neighboringTrees(material,font,'Baise Road south trees');
    tablet(site,m,font);
    kiosk(m);
    gate(m);
    shops(m);
    passage(m);
    streetObjects(m,trees.plants);
    roadsideGuide(site,m,font);
    schoolZone(site,m,font,shift(frame(...schoolWarning),0,0,Math.PI/2),true);
    yuannanCrossingSign(m,shift(frame(159.09,5.221),0,0,Math.PI/2));
    crossing(m);
    for (const batch of Object.values(m))batch.flush();
    const city=civicFinishes(site.finish);
    for (const {points,top,finish} of walkPatches)
      site.g.extrude({points:points.map(local)},-.39,top+.39,city(finish));
    const flags=new Members(site.g,city('fine-granite'));
    const at=([x,y,z]:Vec3):Vec3=>[x-walkAnchor[0],y+.65,z-walkAnchor[1]];
    for (const [a,b,c] of [...pavement,...edges])flags.triangle(at(a),at(b),at(c));
    flags.flush();
    planes.forEach((u,i)=>{
      const [x,z] = local(yuannanAt([u,walkTreeV]));
      const h=9.45+(i*7%13)*.173;
      trees.tree([x,.151,z],h,h*.387,5);
    });
    return site.group().add(...trees.finish());
  },
};
export const yuannanWalkSites: ShanghaiSite[] = [walk];
