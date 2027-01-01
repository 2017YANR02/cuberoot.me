import { CylinderGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { civicFrontage } from './space-shanghai-huabin-yuannan-civic';
import { soundBarrier } from './space-shanghai-huabin-yuannan-screen';
import { westernLots } from './space-shanghai-huabin-yuannan-west';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { yuannanSpeedLimit } from './space-shanghai-huabin-yuannan-walk';
import {
  avenue, avenueAngle, avenueAt, avenueLights, avenueTrees, civic, cornerRails, cornerWalls, crossingArms,
  eastPlanes, footRail, gateHouse, gateTablet, islandBeds, islands, liftingArm, links, pingfu, pingfuLights,
  pingfuSpeed, pingfuWall, railV, roadRails, schoolSections, segment, sideU, sideV, southGate, southWall,
  screens, stone, west, westPlanes, westPosts, westSteps, type Frontage, type Span,
} from './space-shanghai-huabin-yuannan-lane-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Site=ReturnType<typeof block>;
function materials({g,finish}:Site) {
  const coat=(role:string,color:number,metal=.071,roughness=.692,night=.036)=>
    new Members(g,finish(role,color,metal,roughness,night));
  return {
    stucco:coat('Pink stucco',0xcb938a),sand:coat('Ochre stucco',0xdfbd86),
    edge:coat('Ochre piers',0xb68167),plum:coat('Roof tiles',0x8a493f),
    blue:coat('Steel arches',0x7894b6,.382,.531),navy:coat('Blue enamel',0x246b9a),
    iron:coat('Dark metal',0x47494a,.481),grey:coat('Stone',0x777470),
    white:coat('Porcelain',0xe5e0d3),red:coat('Red enamel',0xb14438),yellow:coat('Amber',0xd4a145),
    gold:coat('Gilt lettering',0xcc9e54,.491,.419,.224),
    steel:coat('Streetlights',0x969c9d,.446,.471),tile:coat('Eaves',0x673931),
    grass:coat('Hedge',0x5b733d),shade:coat('Hedge base',0x4e6036),
    window:new Members(g,curtain(finish('Guard booth',0x617b89,.347,.229,.001),'entrance')),
    lamp:new Members(g,civicFinishes(finish)('opal-glass')),
  };
}

function district(site:Site,street:Frontage) {
  const {anchor}=street;
  const relative=([x,z]:Point):Point=>[x-anchor[0],z-anchor[1]];
  const local=(p:Point)=>relative(avenueAt(p));
  const frame=(p:Point,angle=0)=>localFace(...local(p),avenueAngle+angle);
  const panel=({mid,angle}:Span)=>frame(mid,angle);
  const city=civicFinishes(site.finish);
  for(const {points,finish,top} of street.patches) {
    const surface=finish==='asphalt-base'?site.finish(finish,0x414746,.025,.93,.001):city(finish);
    site.g.extrude({points:points.map(relative)},-.43,top+.43,surface);
  }
  const bricks=new Members(site.g,city('warm-grey-paving'));
  const vector=([x,y,z]:Vec3):Vec3=>[x-anchor[0],y+.65,z-anchor[1]];
  for(const [a,b,c] of [...street.tiles,...street.edges])bricks.triangle(vector(a),vector(b),vector(c));
  bricks.flush();
  return {site,m:materials(site),frame,panel,local};
}
export type Crew=ReturnType<typeof district>;

// The powder-blue outer arch, centre hoop and two curved feet are
// visible from both the bike lane and the narrow pavement behind them.
function arches({m,frame}:Crew,{a,width,angle}:Span) {
  const count=Math.round(width/1.961),step=width/count;
  const rail=frame(a,angle),batch=m.blue;
  box(rail,batch,width*.5,.316,0,width,.058,.067);
  for(let i=0;i<=count;i++){
    const x=i*step;
    box(rail,batch,x,.612,0,.075,.939,.075);
    box(rail,batch,x,1.089,0,.095,.067,.097);
    if(i===count)break;
    const cx=x+step*.5;
    const arc=(d:number,n:number,width:number,at:(t:number)=>Point)=>{
      let [u,y]=at(0);
      for(let j=1;j<=n;j++) {
        const [v,h]=at(j/n),r=.5*width/Math.hypot(v-u,h-y);
        const dx=(h-y)*r,dy=(u-v)*r;
        for(const s of [1,-1]) {
          const p=d+s*.013;
          batch.quad(rail(u+s*dx,y+s*dy,p),rail(v+s*dx,h+s*dy,p),
            rail(v-s*dx,h-s*dy,p),rail(u-s*dx,y-s*dy,p));
        }
        u=v;y=h;
      }
    };
    arc(0,6,.047,t=>[x+t*step,1.017+.201*(1-(2*t-1)**2)]);
    arc(.019,10,.029,t=>[cx+.227*Math.cos(2*t*Math.PI),.628+.273*Math.sin(2*t*Math.PI)]);
    box(rail,batch,cx,.757,-.021,.027,.87,.023);
    for(const s of [-1,1]){
      arc(-.033,4,.033,t=>[cx+s*step*.445*Math.cos(t*1.571),.337+.737*Math.sin(t*1.571)]);
      arc(.047,3,.032,t=>[cx+s*(.241+.266*Math.sin(t*1.571)),.331+.236*Math.cos(t*1.571)]);
    }
  }
}
function tiledBooth(m:Crew['m'],f:Face) {
  box(f,m.white,0,1.468,0,3.49,2.894,3.905);
  box(f,m.grey,0,.238,0,3.525,.381,3.947);
  box(f,m.tile,0,2.909,0,4.293,.183,4.552);
  box(f,m.red,0,2.842,0,4.241,.086,4.508);
  const w=2.21,d=2.33;
  for(const s of [-1,1]){
    m.plum.quad(f(-w*s,2.998,d*s),f(w*s,2.998,d*s),f(.66*s,3.864),f(-.66*s,3.864));
    m.plum.triangle(f(w*s,2.998,d*s),f(w*s,2.998,-d*s),f(.66*s,3.864));
  }
  box(f,m.tile,0,3.854,0,1.591,.111,.141);
  function window(pane:Face,r:number){
    sheet(m.iron,pane,1.016,2.286,-r-.071,r+.071,.049);
    sheet(m.window,pane,1.079,2.218,-r,r,.088,0,0,2,1);
    for(const u of [-r,0,r])sheet(m.white,pane,1.028,2.261,u-.031,u+.031,.115);
    box(pane,m.grey,0,1.017,.131,r*2+.213,.082,.247);
  }
  const front=shift(f,0,1.953), booth=shift(f,-1.745,0,Math.PI/2);
  for(const s of [-1,1]) {
    const face=shift(f,1.745*s,0,-s*Math.PI/2);
    for(let j=-13;j<=13;j++)sheet(m.grey,face,.433,2.805,j*.143-.005,j*.143+.005,.014);
    for(let j=0;j<17;j++)sheet(m.grey,face,.449+j*.141,.458+j*.141,-1.941,1.941,.015);
  }
  for(let i=-12;i<=12;i++)sheet(m.grey,front,.437,2.805,i*.141-.005,i*.141+.005,.014);
  for(let j=0;j<17;j++)sheet(m.grey,front,.449+j*.141,.458+j*.141,-1.737,1.737,.015);
  window(shift(front,.412,0),.689);
  window(shift(booth,.698,0),.956);
  window(shift(f,1.745,.511,-Math.PI/2),.676);
  sheet(m.iron,booth,.088,2.438,-1.759,-.661,.062);
  sheet(m.window,booth,.273,2.33,-1.644,-.783,.096,0,0,1,2);
  box(booth,m.steel,-.859,1.055,.155,.041,.247,.077);
  box(front,m.navy,-1.061,1.584,.061,.715,1.354,.081);
  box(front,m.yellow,-1.061,1.081,.109,.713,.229,.027);
  box(front,m.navy,1.403,1.862,.049,.237,1.007,.063);
  box(booth,m.tile,-.521,2.513,.409,2.601,.161,.83);
}

function entrance({m,site,frame}:Crew,font:Font) {
  const wall=frame(gateTablet);
  box(wall,m.white,0,1.033,0,3.76,2.082,.589);
  box(wall,m.grey,0,.208,0,3.841,.298,.628);
  box(wall,m.sand,0,2.083,0,3.807,.061,.663);
  for(let i=-13;i<=13;i++)
    sheet(m.grey,wall,.35,2.055,i*.139-.006,i*.139+.006,.303);
  for(let j=0;j<12;j++)
    sheet(m.grey,wall,.401+j*.142,.411+j*.142,-1.87,1.87,.304);
  // The clear 2013 frontage shows the two lines separately. A pole,
  // the raised arm and a bin obscure the middle in the 2019 view.
  printSign(site.g,wall,font,signs.baiseXincun,[-.04,1.574,.357],2.484,.421,m.gold.material);
  printSign(site.g,wall,font,signs.baiseThirdGate,[-.04,1.016,.357],1.721,.319,m.gold.material);
  const post=shift(wall,1.188,-.073);
  m.steel.strut(post(0,2.086),post(0,2.506),.067,7);
  const disc=new CylinderGeometry(.343,.343,.057,26);
  disc.rotateX(Math.PI/2).rotateY(-avenueAngle);
  site.g.add(disc,m.red.material,post(0,2.511,.053));
  box(post,m.white,0,2.511,.09,.544,.102,.029);
  tiledBooth(m,frame(gateHouse));
  const arm=frame(liftingArm);
  box(arm,m.iron,0,.716,0,.334,1.292,1.26);
  // Keep the raised pivot clear of the eave above the walking channel.
  const raised=(t:number)=>arm(-.133-.812*t,1.093+3.414*t,.237);
  m.white.strut(raised(0),raised(1),.137,4,.15);
  for(let j=0;j<6;j++)m.red.strut(raised(j/6),raised((j+.5)/6),.157,4,.176);
  const rail=frame(footRail);
  for(const v of [-.687,.687])box(rail,m.iron,0,.761,v,.119,1.385,.124);
  for(const y of [.312,1.351])box(rail,m.iron,0,y,0,.062,.068,1.416);
  for(let j=-4;j<=4;j++)box(rail,m.iron,0,.839,j*.136,.033,1.051,.035);
  for(let j=0;j<5;j++)box(rail,m.yellow,0,.729+j*.148,.756,.111,.072,.022);
  const threshold=frame([southGate,-11.856]);
  for(const s of [-1,1])box(threshold,m.white,s*1.736,.076,0,.092,.009,6.39);
}


function light({m,frame}:Crew,p:Point,yaw:number) {
  const f=frame(p,yaw);
  m.steel.strut(f(0,.132),f(0,7.583),.175,7);
  m.steel.strut(f(0,.138),f(0,.997),.211,7);
  m.steel.chain([f(0,7.54),f(0,7.913,.113),f(0,8.156,.438),
    f(0,8.303,1.077),f(0,8.445,2.743)],.102);
  box(f,m.steel,0,8.445,2.991,.411,.169,.929);
  box(f,m.lamp,0,8.331,2.991,.383,.086,.841);
}

export type Canopy=ReturnType<typeof neighboringTrees>;
function tree({m,local,frame}:Crew,trees:Canopy,p:Point,i:number,yaw=0) {
  const [x,z]=local(p),h=8.79+(i*5%11)*.151;
  trees.tree([x,.15,z],h,h*.366,5);
  const f=frame(p,yaw);
  box(f,m.grey,0,.16,0,1.139,.038,.667);
  box(f,m.shade,0,.184,0,.981,.026,.546);
  for(let i=-3;i<=3;i++)if(i)box(f,m.iron,i*.116,.203,0,.051,.025,.563);
}

const approach:ShanghaiSite={
  key:avenue.key,ways:[],requires:[1203106017,1203106018],
  build(lots,material,font) {
    const scene=district(block(avenue.key,avenue.anchor,lots,material),avenue);
    const {site,m,panel}=scene;
    const trees=neighboringTrees(material,font,'Shangzhong Road north trees');
    for(const [a,b] of roadRails)arches(scene,segment([a,railV],[b,railV]));
    avenueMarkings(scene);
    entrance(scene,font);
    for(const [i,span] of southWall.entries()) {
      const f=panel(span),w=span.width;
      box(f,m.stucco,0,.973,0,w,1.994,.186);
      box(f,m.grey,0,.244,0,w,.292,.248);
      box(f,m.tile,0,1.967,0,w+.013,.062,.263);
      const count=Math.ceil(w/5.49);
      for(let j=0;j<count;j++)
        box(f,m.edge,(j/count-.5)*w,1.123,0,.178,1.714,.226);
      if(span.mid[1]>-7.76)continue;
      const clusters=Math.ceil(w/2.13);
      box(f,m.grey,0,.227,.294,w,.159,.413);
      for(let k=0;k<clusters;k++) {
        if((k+i*4)%13===2)continue;
        const x=((k+.5)/clusters-.5)*w;
        box(f,(k+i)%4?m.grass:m.shade,x,.431,.314,w/clusters-.042,.354+(k%3)*.039,.376);
      }
    }
    avenueLights.forEach(p=>light(scene,p,0));
    avenueTrees.forEach((p,i)=>tree(scene,trees,p,i));
    for(const batch of Object.values(m))batch.flush();
    return site.group().add(...trees.finish());
  },
};
function pointGate({m,frame,site}:Crew,font:Font) {
  const f=frame([sideU,sideV],-Math.PI/2);
  for(const s of [-1,1]) {
    box(f,m.sand,s*1.773,1.258,0,.352,2.523,.721);
    box(f,m.grey,s*1.773,.267,0,.397,.393,.759);
    box(f,m.edge,s*1.773,2.534,0,.44,.116,.812);
    for(const d of [-1.231,-.601,.039])box(f,m.iron,s*1.549,1.139,d,.067,2.033,.063);
    for(let i=0;i<7;i++)box(f,m.steel,s*1.547,.249+i*.311,-.597,.083,.049,1.331);
    box(f,m.steel,s*1.548,1.354,.254,.117,2.633,.116);
    const canopy=Array.from({length:9},(_,j)=>
      f(s*1.548,2.348+.663*Math.sin(Math.PI*j/8),-.826*Math.cos(Math.PI*j/8)));
    m.steel.chain(canopy,.073);
  }
  box(f,m.steel,0,2.368,.839,3.279,.093,.082);
  box(f,m.steel,0,2.368,-.839,3.279,.093,.082);
  for(let j=0;j<8;j++){
    const at=(x:number,k:number)=>f(x,2.348+.663*Math.sin(Math.PI*k/8),-.826*Math.cos(Math.PI*k/8));
    m.white.quad(at(-1.57,j),at(-1.57,j+1),at(1.57,j+1),at(1.57,j));
    m.grey.quad(at(1.57,j),at(1.57,j+1),at(-1.57,j+1),at(-1.57,j));
  }
  box(f,m.navy,1.773,1.622,.388,.32,1.243,.042);
  [...signs.baiseSancun].forEach((letter,i)=>
    printSign(site.g,f,font,letter,[1.773,2.041-i*.276,.428],.205,.237,m.white.material));
}

function pingfuWalls({m,panel}:Crew) {
  for(const span of [...cornerWalls,...pingfuWall]) {
    const f=panel(span),w=span.width;
    box(f,cornerWalls.includes(span)?m.stucco:m.sand,0,1.079,0,w,2.081,.24);
    box(f,m.grey,0,.27,0,w,.347,.284);
    box(f,m.edge,0,2.106,0,w,.081,.339);
    if(w<3.1)continue;
    if(span.mid[1]>-19) {
      box(f,m.iron,0,1.268,.142,2.087,1.079,.071);
      sheet(m.white,f,.791,1.731,-.977,.977,.193);
      sheet(m.grass,f,.786,.942,-.979,.979,.211);
      sheet(m.blue,f,1.079,1.631,-.853,-.361,.216);
    }
  }
  for(const span of schoolSections) {
    const f=panel(span),w=span.width;
    box(f,m.sand,0,1.204,0,w,2.437,.243);
    box(f,m.grey,0,.248,0,w,.426,.312);
    box(f,m.plum,0,2.414,0,w,.071,.294);
    const bays=Math.ceil(w/4.882),bay=w/bays;
    for(let i=0;i<bays;i++) {
      const x=i*bay-w*.5;
      box(f,m.edge,x,1.31,0,.298,2.394,.373);
      box(f,m.plum,x,2.493,0,.376,.104,.433);
      box(f,m.grey,x,2.583,0,.252,.122,.271);
      if(w>4.9) {
        const arch=Array.from({length:11},(_,j)=>
          f(x+.16+(bay-.32)*j/10,1.831+.421*Math.sin(j*.314159),.143));
        m.edge.chain(arch,.033);
        sheet(m.edge,f,.449,.471,x+.15,x+bay-.15,.158);
      }
    }
  }
}

function safetyIsland({m,panel,frame,local}:Crew,trees:Canopy) {
  for(const ring of islands)for(const side of links([...ring,ring[0]])) {
    const f=panel(side);
    box(f,m.grey,0,.065,0,side.width,.153,.162);
    box(f,m.white,0,.141,0,side.width,.029,.144);
  }
  for(const p of islandBeds){
    const [x,z]=local(p);
    trees.plants.bush(x,.133,z,1.042,.749,false);
  }
  const f=frame(stone,.28);
  const at=(i:number,y:number,w:number,d:number)=>f(w*Math.cos(i*Math.PI/4),y,d*Math.sin(i*Math.PI/4));
  for(let j=0;j<8;j++){
    const h=.764+.099*Math.sin(j*.785),k=.764+.099*Math.sin((j+1)*.785);
    const a=at(j,h,.518,.344),b=at(j+1,k,.518,.344);
    m.grey.quad(at(j,.099,.676,.481),a,b,at(j+1,.099,.676,.481));
    m.grey.triangle(b,a,f(.132,.93,.079));
  }
}

function paint({m,frame,panel}:Crew) {
  const stripe=(a:Point,b:Point,d:number,ink=m.white)=>{
    const span=segment(a,b);
    box(panel(span),ink,0,.029,0,span.width,.009,d);
  };
  for(const arm of crossingArms) {
    const f=panel(arm),step=(arm.width-.21)/5;
    for(let j=-2;j<=2;j++)
      box(f,m.white,j*step,.031,0,step*.477,.011,3.094);
  }
  const lane=(points:Point[],d=.133,ink=m.white)=>{
    for(const {a,b} of links(points))stripe(a,b,d,ink);
  };
  lane([[-5.013,-18.754],[-1.134,-16.745]],.312);
  lane([[1.334,-20.934],[1.514,-29.513],[2.204,-82.334]],.137,m.yellow);
  lane([[1.307,-21.162],[1.04,-23.413],[.987,-31.987]],.134,m.yellow);
  lane([[.138,-20.993],[.652,-23.012],[.898,-31.986]],.127,m.yellow);
  lane([[-1.131,-18.024],[-.488,-21.146],[-.157,-26.651],[.153,-50.985]]);
  lane([[4.166,-19.647],[3.147,-23.335],[2.98,-26.712],[3.354,-56.814]]);
  lane([[-2.971,-12.684],[-7.132,-6.22],[8.019,-6.077],[3.645,-10.851]]);
  for(let j=0;j<5;j++) {
    const x=-5.97+j*2.89;
    stripe([x,-6.353],[x+.381,-6.737],.262);
  }
  for(const v of [-37.08,-67.318]) {
    const f=frame([.289,v],.017);
    box(f,m.white,0,.027,0,.18,.01,2.845);
    box(f,m.white,-.476,.027,1.334,.947,.01,.169);
    m.white.triangle(f(-.912,.034,.958),f(-1.531,.034,1.332),f(-.912,.034,1.716));
  }
  lane([[-19.38,-3.64],[-13.161,-4.147],[-11.264,-5.092]]);
}

function avenueMarkings({frame,m}:Crew) {
  const f=frame([0,0]);
  box(f,m.white,-87.07,.029,-3.64,135.38,.009,.133);
  for(let i=0;i<13;i++)
    box(f,m.white,-156.39+i*10.47,.029,1.171,3.219,.009,.133);
}

const junction:ShanghaiSite={
  key:pingfu.key,ways:[],requires:[1203106017,1203106018],
  build(lots,material,font) {
    const scene=district(block(pingfu.key,pingfu.anchor,lots,material),pingfu);
    const trees=neighboringTrees(material,font,'Pingfu Road junction trees');
    const {site,m,frame}=scene;
    for(const wall of cornerRails)arches(scene,wall);
    pingfuWalls(scene);
    pointGate(scene,font);
    safetyIsland(scene,trees);
    paint(scene);
    yuannanSpeedLimit(site,m,font,frame(pingfuSpeed),2.32);
    pingfuLights.forEach((p,i)=>light(scene,p,i===2?Math.PI/2:-Math.PI/2));
    [...westPlanes,...eastPlanes].forEach((p,i)=>tree(scene,trees,p,i,i===0?-.789:i===1?-1.017:Math.PI/2));
    for(const batch of Object.values(m))batch.flush();
    return site.group().add(...trees.finish());
  },
};
const courtyard:ShanghaiSite={
  key:civic.key,ways:[],requires:[1203106017,1203106018],
  build(lots,material,font) {
    const scene=district(block(civic.key,civic.anchor,lots,material),civic);
    const trees=neighboringTrees(material,font,'Pingfu Road courtyard');
    civicFrontage(scene,trees,font);
    for(const batch of Object.values(scene.m))batch.flush();
    return scene.site.group().add(...trees.finish());
  },
};
const western:ShanghaiSite={
  key:west.key,ways:[],requires:[1203106017,1203106018],
  build(lots,material,font) {
    const scene=district(block(west.key,west.anchor,lots,material),west);
    const trees=neighboringTrees(material,font,'Shangzhong Road west gardens');
    westernLots(scene,trees,font);
    westPosts.forEach(p=>light(scene,p,0));
    westSteps.forEach((p,i)=>tree(scene,trees,p,i));
    for(const batch of Object.values(scene.m))batch.flush();
    return scene.site.group().add(...trees.finish());
  },
};
const expressway:ShanghaiSite={
  key:screens.key,ways:[],requires:[1203106017,1203106018],
  build(lots,material,font) {
    const scene=district(block(screens.key,screens.anchor,lots,material),screens);
    const trees=neighboringTrees(material,font,'Shangzhong Road divider planting');
    soundBarrier(scene,trees);
    for(const batch of Object.values(scene.m))batch.flush();
    return scene.site.group().add(...trees.finish());
  },
};
export const yuannanLaneSites:ShanghaiSite[]=[approach,junction,courtyard,western,expressway];
