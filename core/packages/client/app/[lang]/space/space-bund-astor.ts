import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, lettering, localFace, onFace, panel, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { museumKit, lobbyY, doorX, width, radius, pitch } from './space-bund-astor-kit';
import { vestibuleDetails } from './space-bund-astor-vestibule';
import { tradingFloor } from './space-bund-astor-trading';
import { peacockDisplays } from './space-bund-astor-cases';
import { museumLobby } from './space-bund-astor-lobby';
import { peacockHall } from './space-bund-astor-peacock';
import { readingRoomBacking, readingRoomPane } from './space-shanghai-astor-exhibit-plan';
import { astorFinish } from './space-bund-astor-finish';
import { sheetMetal } from './space-shanghai-masonry';
import { plantMaterial, tree } from './space-shanghai-planting';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

// The L-shaped Astor House faces Huangpu Road, with the curved corner at
// Daming Road. The local x axis follows the sill from the corner towards
// Jinshan Road. Measurements and source photographs: bund-astor.md.
const angle = Math.atan2(10.2, 56.7);
const centre = radius + 8 * pitch;
const street = localFace(0, 0, 0);
const west = localFace(0, -17.46, Math.PI / 2);
const east = localFace(width, 0, -Math.PI / 2);
const at = (face: Face, offset: number): Face => (u, y, z) => face(u + offset, y, z);
const range = (n: number) => Array.from({length:n}, (_,i) => i);
const sides = [-1, 1];
type Mat = THREE.Material;

export function astorHouse(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,finish,group} = block('Astor House',[-1240,812],lots,material);
  const stone = astorFinish(finish('rusticated ashlar',0xbba992,.014,.91,.037),'ashlar');
  const light = astorFinish(finish('carved lintels',0xcec1a9,.039,.83,.039),'trim');
  const bead = astorFinish(finish('sunlit edges',0xe6d6bc,.043,.66,.094),'trim');
  const grey = astorFinish(finish('stone rebates',0x95816b,.035,.79,.105),'trim');
  const core = astorFinish(finish('recesses',0x605444,.04,.84,.08),'trim');
  const joint = astorFinish(finish('cornice shadows',0x534739,.04,.8,.054),'trim');
  const timber = astorFinish(finish('teak joinery',0x895436,.199,.541,.034),'wood');
  const metal = finish('black railings',0x343330,.46,.47,.03);
  const zinc = finish('zinc rain pipes',0x565048,.48,.43,.04);
  const roof = sheetMetal(finish('roof tiles',0x92493b,.07,.77,.04));
  const windows = [
    astorFinish(finish('shaded glass',0x263745,.112,.314,.031),'window'),
    astorFinish(finish('drawn sheers',0x43535b,.155,.352,.066),'window'),
    astorFinish(finish('warm glass',0x5a4f42,.116,.438,.53),'window'),
    astorFinish(finish('sky reflection',0x395669,.128,.291,.04),'window'),
  ];
  const gold = finish('raised brass',0xffd788,.46,.29,.87);
  const bronze = finish('oxidised letters',0x744a19,.62,.34,.55);
  const canopy = finish('entrance canopy',0xccc9bf,.073,.71,.27);
  const canvas = astorFinish(finish('sangria canvas',0x841b37,.024,.93,.061),'cloth');
  const rib = astorFinish(finish('canvas piping',0xa72847,.02,.817,.052),'cloth');
  const lamp = finish('warm bulbs',0xffd398,.035,.3,2.44);
  const base = finish('pavement',0x9f9c91,.055,.87,.073);
  const tiles = astorFinish(finish('paving band',0xa56650,.05,.74,.088),'paving');
  const box = (face: Face, x:number,y:number,z:number,w:number,h:number,d:number,m:Mat) =>
    panel(g,face,[w,h,d],[x,y,z],m);
  const section = (face:Face, pts:Point[], z:number, d:number, m:Mat) => {
    const shape = new THREE.Shape(pts.map(([x,y])=>new THREE.Vector2(x,y)));
    onFace(g,face,new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(0,0,z),m);
  };
  const round = (face:Face, u:number, bottom:number, top:number, z:number, r:number, m:Mat, r1=r, n=16) =>
    g.add(new THREE.CylinderGeometry(r1,r,top-bottom,n),m,face(u,(bottom+top)/2,z));
  const bulb = (face:Face, x:number,y:number,z:number) => {
    box(face,x,y,z,.31,.16,.22,metal);
    box(face,x,y+.082,z,.255,.02,.153,lamp);
  };
  // Backing is behind the actual aperture reveals. A chamfered cylinder
  // turns the corner without leaving a rectangular mass across the door.
  const outline: Plan = [[radius,-.56],[width-.56,-.56],[width-.56,-57.25],
    [37.05,-57.25],[37.05,-16.91],[.56,-16.91],[.56,-radius]];
  for (const i of range(8)) {
    const a = (i+1)*Math.PI/16;
    outline.push([radius-(radius-.56)*Math.cos(a),-radius+(radius-.56)*Math.sin(a)]);
  }
  // Separate the shell from the occupied volume. The sill, door reveal
  // and walkable lobby meet at a single physical threshold on the right.
  g.extrude({points:outline.slice(0,-1)},-.26,.348,core);
  g.extrude({points:outline.slice(0,-1)},11.2,10.5,core);
  readingRoomBacking(g,outline.slice(1).reverse(),core);
  const right=doorX+1.084, end=width-.56;
  box(street,(end+right)/2,5.644,-.588,end-right,11.112,.056,core);
  box(street,doorX,7.14,-.588,2.168,8.12,.056,core);
  box(street,doorX,lobbyY-.041,-.323,2.239,.082,.738,grey);

  function band(face:Face,w:number,y:number,h:number,d:number,m:Mat) {
    box(face,w/2,y,(d-.48)/2,w,h,d+.48,m);
  }
  function eaves(face:Face,w:number) {
    band(face,w,5.28,.12,.12,light);
    for (const [level,scale] of [[9.54,.87],[17.58,1]]) {
      band(face,w,level-.41,.18,.113,grey);
      band(face,w,level-.263,.12,.24,light);
      band(face,w,level-.13,.14,.38,grey);
      band(face,w,level,.19,.56*scale,light);
      band(face,w,level+.138,.095,.64*scale,bead);
      band(face,w,level+.2,.043,.64*scale,joint);
      const count = Math.round(w/.414);
      for (let i=0;i<count;i++)
        box(face,(i+.5)*w/count,level-.245,.256,.128,.185,.233,light);
    }
    band(face,w,20.71,.145,.14,grey);
    band(face,w,20.84,.126,.2,light);
    band(face,w,21.29,.82,.05,stone);
    band(face,w,21.78,.16,.15,light);
  }
  // Three concentric voussoir courses and a protruding keystone. Each
  // curve is clipped at the same spring point as the wooden fanlight.
  function archivolt(face:Face,cy:number,r:number,theta:number,inner:number,outer:number,z:number,d:number,m:Mat) {
    const arc = (dr:number,i:number):Point => {
      const a=theta*(i/8-1); return [(r+dr)*Math.sin(a),cy+(r+dr)*Math.cos(a)];
    };
    const ring = range(17).map(i=>arc(inner,i)).concat(range(17).reverse().map(i=>arc(outer,i)));
    section(face,ring,z,d,m);
  }
  function sash(face:Face,y:number,h:number,w:number,rise:number,glass:Mat,bars=2,ornate=false) {
    const top=y+h, spring=top-rise, half=w/2;
    const cut=.37;
    const clear=readingRoomPane(face,y);
    if(!clear) box(face,0,y+(spring-y)/2,-cut,w,spring-y,.09,glass);
    for (const side of sides)
      box(face,side*(half-.045),y+(spring-y)/2,-.267,.09,spring-y,.166,timber);
    box(face,0,y+.03,-.26,w,.066,.16,timber);
    let cy=top, r=0;
    if (rise>0) {
      r=(half*half+rise*rise)/(2*rise);
      cy=top-r;
      const theta=Math.asin(half/r);
      const arch=range(17).map(i=>{
        const a=theta*(i/8-1);
        return [r*Math.sin(a),cy+r*Math.cos(a)] as Point;
      });
      if(!clear) section(face,arch,-cut-.045,.09,glass);
      section(face,[...arch,[half,top+.34],[-half,top+.34]],-.46,.46,stone);
      archivolt(face,cy,r,theta,-.073,.01,-.34,.168,timber);
      if (ornate) {
        archivolt(face,cy,r,theta,0,.079,-.09,.135,light);
        archivolt(face,cy,r,theta,.079,.15,-.04,.155,grey);
        archivolt(face,cy,r,theta,.15,.213,-.03,.22,light);
        section(face,[[-.088,top-.085],[.088,top-.085],[.19,top+.39],[-.19,top+.39]],-.06,.34,bead);
        box(face,0,top+.402,.163,.426,.086,.33,light);
      }
    }
    const transom=rise>.48 ? spring : top-.26*h;
    box(face,0,transom,-.236,w,.078,.143,timber);
    for (let i=1;i<bars;i++) {
      const x=w*i/bars-half;
      const cap=rise ? cy+Math.sqrt(r*r-x*x) : top;
      box(face,x,(cap+y)/2,-.238,i*2===bars?.077:.048,cap-y,.106,timber);
    }
    if (!rise) box(face,0,top-.035,-.267,w,.07,.14,timber);
    if (bars>2) box(face,0,transom-.52,-.236,w,.042,.1,timber);
    box(face,0,y-.055,-.064,w+.24,.128,.461,light);
    box(face,0,y-.153,.008,w+.107,.061,.21,grey);
  }

  // A wrought iron Juliet balcony, a faceted bow and two rails. The
  // centre bows out so the rail follows the curve of the stone ledge.
  function grille(face:Face,w:number,y:number) {
    const point = (t:number,h:number,bulge=0) =>
      face(t*w/2,y+h,.175+(.313+bulge)*(1-t*t));
    const bars=Math.round(w/.145);
    for (const h of [.046,.71,.868]) {
      for(const i of range(8))
        g.beam(point(i/4-1,h),point((i+1)/4-1,h),h===.868?.068:.032,metal);
    }
    for (const i of range(bars+1)) {
      const t=2*i/bars-1;
      if (i%2===0) g.beam(point(t,.03),point(t,.87),.035,metal);
      else {
        g.beam(point(t,.04),point(t,.398,.084),.028,metal);
        g.beam(point(t,.398,.084),point(t,.69),.028,metal);
        g.beam(point(t,.69),point(t,.858),.028,metal);
      }
    }
  }
  function lantern(face:Face) {
    box(face,0,5.425,.094,.292,.23,.226,grey);
    box(face,0,5.46,.264,.119,.14,.219,metal);
    bulb(face,0,5.54,.34);
    g.beam(face(0,5.11,.114),face(0,5.42,.337),.047,zinc);
  }

  const net = astorFinish(finish('column trellis',0xd4c5b2,.048,.674,.062),'shaft');
  function column(face:Face) {
    for(const [y,h,r,m] of [[9.747,.185,.51,grey],[9.903,.164,.466,light],
      [10.064,.092,.409,bead],[16.93,.128,.38,bead],[17.029,.086,.44,light]] as const)
      round(face,0,y-h/2,y+h/2,.175,r,m);
    round(face,0,9.96,16.9,.175,.384,net,.334,32);
    for(const side of sides) {
      for(const [r,z,m] of [[.155,.56,light],[.094,.592,grey],[.055,.62,bead]] as const)
        onFace(g,face,new THREE.CylinderGeometry(r,r,.164,12)
          .rotateX(Math.PI/2).translate(side*.359,16.911,z),m);
    }
    box(face,0,17.154,.21,1.04,.172,.923,light);
    box(face,0,17.274,.245,1.126,.095,.988,bead);
    bulb(face,0,9.884,.818);
    box(face,0,9.727,.752,.306,.18,.416,grey);
  }

  function drain(face:Face) {
    for (const [bottom,top] of [[.09,5.45],[5.68,9.192],[9.704,17.148],[17.837,21.118]]) {
      round(face,0,bottom,top,.219,.061,zinc,.061,8);
      for(const y of [bottom+.34,top-.315]) {
        box(face,0,y,.099,.17,.08,.19,metal);
        round(face,0,y-.036,y+.036,.219,.082,metal,.082,8);
      }
    }
    for (const y of [5.57,9.101,17.064]) round(face,0,y-.097,y+.15,.219,.081,zinc,.186,8);
    g.beam(face(0,5.609,.226),face(0,5.981,.134),.105,zinc);
  }
  function archTop(face:Face,span:number,y:number,h:number,depth:number) {
    const half=span/2, r=(half*half+h*h)/(2*h), a=Math.asin(half/r);
    const cy=y+h-r;
    const points:Point[]=range(17).map(i=>[r*Math.sin(a*(i/8-1)),cy+r*Math.cos(a*(i/8-1))]);
    section(face,points,.053,depth,stone);
    archivolt(face,cy,r,a,-.018,.128,.22,depth+.043,light);
    archivolt(face,cy,r,a,.129,.188,.20,depth+.122,joint);
    archivolt(face,cy,r,a,.189,.288,.173,depth+.22,bead);
    for(const i of range(15)) {
      const angle=a*(i/7-1);
      onFace(g,face,new THREE.BoxGeometry(.126,.19,.233)
        .rotateZ(-angle).translate((r-.109)*Math.sin(angle),cy+(r-.109)*Math.cos(angle),depth+.208),light);
    }
  }
  function pediment(face:Face,span:number) {
    const half=span/2;
    box(face,0,21.375,.104,span,.892,.59,stone);
    for(const s of sides) {
      box(face,s*(half-.29),21.871,.105,.573,.692,.688,stone);
      box(face,s*(half-.29),22.237,.116,.746,.181,.768,light);
      box(face,s*1.95,21.81,.22,1.86,.322,.472,light);
      box(face,s*1.108,21.364,.357,.472,1.823,.583,light);
      box(face,s*1.108,22.293,.467,.65,.178,.742,bead);
      box(face,s*1.108,22.42,.421,.788,.111,.882,grey);
    }
    archTop(face,span-.19,17.8,1.996,.473);
    archTop(face,3.683,21.693,1.153,.315);
    box(face,0,21.044,.429,1.396,1.201,.259,joint);
    archivolt(face,21.621,.636,Math.PI/2,.019,.207,.434,.212,light);
    section(face,range(17).map(i=>[.637*Math.sin(Math.PI*(i/16-.5)),21.626+.637*Math.cos(Math.PI*(i/16-.5))]),.372,.186,joint);
    for (const s of sides) box(face,s*.789,21.058,.546,.246,1.274,.208,light);
    section(face,[[-.136,22.119],[.136,22.119],[.217,22.755],[-.217,22.755]],.498,.305,bead);
    bulb(face,0,20.59,.927);
    box(face,0,20.446,.606,.216,.177,.789,metal);
  }

  // Each bay is a series of solid pieces around a deep wooden sash. The
  // return into the window is visible from both directions along the road.
  function bay(face:Face,w:number,index:number,mode:'centre'|'wing'|'curve'|'east') {
    const central=mode==='centre', curve=mode==='curve', plain=mode==='east';
    const door=central && (index===7||index===8);
    const cornerDoor=curve && index===1;
    const glass=(i:number)=>windows[(Math.abs(index*59+i*13)+Math.floor(index/3)+i*i)%4];
    const buttress = (y:number,top:number,clear:number,projection:number) => {
      const span=(w-clear)/2;
      for (const side of sides)
        box(face,side*(clear+span)/2,(top+y)/2,(projection-.625)/2,span,top-y,projection+.625,stone);
    };
    const lintel=(low:number,high:number) =>
      box(face,0,(low+high)/2,-.323,w,high-low,.646,stone);
    const aperture=(level:number,low:number,high:number,clear:number,rise:number,solidTo:number,ornate=false)=>{
      buttress(low,high+(rise?.34:0),clear,0);
      sash(face,low,high-low,clear,rise,glass(level),!plain && clear>1.72 ? 4:2,ornate);
      lintel(high+(rise?.34:0),solidTo);
    };
    if (door || cornerDoor) {
      const clear=door?2.216:1.704;
      buttress(.1,4.37,clear,0);
      // These doorways interrupt the projecting plinth.
      if(door && index===8) {
        box(face,0,3.719,-.427,clear,1.312,.101,windows[0]);
        for(const s of sides) {
          box(face,s*.482*clear,2.12,-.278,.112,4.006,.217,timber);
          // The paired timber leaves are parked against the two reveals.
          const leaf=localFace(doorX+s*1.006,-.842,s*Math.PI/2);
          box(leaf,0,1.633,0,.988,2.781,.078,timber);
          for(const v of sides) {
            box(leaf,0,1.944,v*.044,.816,1.931,.024,windows[0]);
            box(leaf,0,.577,v*.044,.746,.421,.033,core);
            box(leaf,0,.577,v*.062,.673,.342,.024,timber);
          }
          box(leaf,-s*.341,1.442,.153,.041,.596,.041,gold);
          for(const y of [1.163,1.721]) box(leaf,-s*.341,y,.103,.052,.051,.128,bronze);
        }
        for(const y of [3.114,4.046]) box(face,0,y,-.235,clear,.137,.13,timber);
      } else if (cornerDoor) {
        // Preserve the fixed transom, jambs and bronze grille. The
        // glazed leaves swing into the reading room's curved vestibule.
        box(face,0,3.719,-.427,clear,1.312,.101,windows[0]);
        for(const s of sides) box(face,s*.482*clear,2.12,-.278,.112,4.006,.217,timber);
        box(face,0,3.564,-.278,.112,.967,.217,timber);
        for(const y of [3.114,4.046]) box(face,0,y,-.235,clear,.137,.13,timber);
      } else {
        box(face,0,2.214,-.427,clear,4.322,.101,windows[0]);
        for (const x of [-.482,0,.482])
          box(face,x*clear,2.12,-.278,.112,4.006,.217,timber);
        for(const y of [.34,3.114,4.046]) box(face,0,y,-.235,clear,.137,.13,timber);
        for(const s of sides) {
          box(face,s*.156,1.494,-.112,.049,.551,.031,gold);
          for(const y of [1.226,1.736]) box(face,s*.156,y,-.151,.047,.047,.115,gold);
        }
      }
      for(const i of range(7)) box(face,(i-3)*clear/8,3.558,-.199,.044,.821,.086,bronze);
      lintel(4.285,5.985);
    } else {
      const clear=central?1.984:1.386;
      lintel(.09,1.124);
      for(const [y,h,d,m] of [[.463,.719,.19,grey],[.865,.091,.224,light]] as const)
        band(at(face,-w/2),w,y,h,d,m);
      aperture(0,1.124,4.739,clear,central?.851:.661,5.985,!plain);
    }
    const second=central?1.949:1.494;
    aperture(1,5.985,8.752,second,central?.208:0,10.021);
    if (!plain) {
      const bracket:Point[]=[[-second*.57,5.837],[second*.57,5.837],[second*.23,5.58],[-second*.23,5.58]];
      section(face,bracket,.008,.089,light);
    }
    const third=central?2.215:curve?1.32:1.556;
    aperture(2,10.021,13.242,third,plain?.348:third*.484,14.417,!plain);
    if (!plain) grille(face,third+.275,9.78);
    const fourth=central?2.054:1.438;
    if (central && [5,6,9,10].includes(index)) {
      // Projecting oriel windows alternate with the recessed twin lights.
      lintel(14.417,18.309);
      for (const [y,h,d,m] of [[13.992,.119,.462,grey],[14.116,.123,.552,light],
        [14.343,.389,.48,stone],[14.652,.17,.549,bead],[16.962,.344,.473,stone]] as const)
        box(face,0,y,d/2,fourth-.117,h,d,m);
      box(face,0,15.794,.16,fourth-.155,2.153,.312,glass(3));
      for(const s of [-1,0,1]) box(face,s*(fourth/2-.136),15.802,.282,.108,2.218,.395,timber);
      box(face,0,16.338,.341,fourth-.144,.082,.072,timber);
    } else {
      aperture(3,14.417,16.694,fourth,0,18.309);
      if (central) box(face,0,15.563,-.224,.146,2.361,.331,light);
      box(face,0,16.816,.058,fourth+.337,.237,.226,light);
    }
    aperture(4,18.309,20.427,1.286,0,21.772);
    box(face,0,20.462,.116,1.653,.157,.394,light);
    box(face,0,20.58,.133,1.844,.114,.46,bead);
    if (!plain) lantern(at(face,w/2));
  }

  const bordeaux = astorFinish(finish('burgundy valances',0x70142b,.075,.75,.115),'cloth');
  function awning(face:Face, flat=false) {
    if (flat) {
      onFace(g,face,new THREE.BoxGeometry(2.64,.124,1.576).rotateX(.573).translate(0,4.203,.614),canvas);
      for(const s of sides) {
        onFace(g,face,new THREE.BoxGeometry(.06,.131,1.577).rotateX(.573).translate(1.281*s,4.201,.614),rib);
        g.beam(face(1.255*s,3.27,0),face(1.255*s,3.782,1.242),.036,bronze);
      }
      box(face,0,3.716,1.276,2.643,.249,.065,bordeaux);
      return;
    }
    const canopyPoint=(i:number,j:number,offset=0):Vec3=>{
      const a=Math.PI*i/24, theta=Math.PI*j/16;
      const radial=(1.201+offset)*Math.cos(theta);
      return face(radial*Math.cos(a),3.832+(1.137+offset)*Math.sin(theta),radial*Math.sin(a));
    };
    const dome=new THREE.SphereGeometry(1,24,8,0,Math.PI,0,Math.PI/2);
    dome.scale(1.201,1.137,1.201).translate(0,3.832,0);
    canvas.side=THREE.DoubleSide;
    onFace(g,face,dome,canvas);
    for(const i of range(9))
      for (const j of range(8)) g.beam(canopyPoint(i*3,j,.004),canopyPoint(i*3,j+1,.004),.018,rib);
    for (const i of range(12)) {
      const a=canopyPoint(2*i,0),b=canopyPoint(2*i+2,0),c=canopyPoint(2*i+1,0);
      c[1]-=.056;
      g.beam(a,c,.153,bordeaux,.049);
      g.beam(c,b,.153,bordeaux,.049);
    }
  }

  eaves(at(street,radius),width-radius);
  for (const i of range(16)) {
    const face=at(street,radius+(i+.5)*pitch);
    const central=i>=4 && i<12;
    bay(face,pitch,i,central?'centre':'wing');
    if ([4,5,6,9,10,11].includes(i)) awning(face,i===6 || i===9);
    if ([0,4,6,10,12,16].includes(i)) drain(at(face,-pitch/2));
    if (i>=4&&i<=12) column(at(face,-pitch/2));
  }
  function endWing(face: Face, w:number) {
    for(const i of [0,1,3,4]) {
      box(face,i*w/4,13.327,.038,.412,7.183,.323,light);
      box(face,i*w/4,10,.148,.547,.364,.384,light);
      box(face,i*w/4,16.963,.208,.611,.313,.485,bead);
    }
    for (const h of [13.87,17.084]) box(face,w/2,h,.112,w/2-.237,.15,.315,light);
    for(const [x,m] of [[1,grey],[3,grey]] as const)
      box(face,x*w/4,13.539,.189,.071,6.47,.131,m);
    pediment(at(face,w/2),w*.739);
  }
  endWing(at(street,radius),4*pitch);
  endWing(at(street,width-4*pitch),4*pitch);
  const westWidth=17.46-radius;
  eaves(west,westWidth);
  for (const i of range(4)) bay(at(west,(i+.5)*westWidth/4),westWidth/4,i,'wing');
  endWing(west,westWidth);
  drain(at(west,.21));
  drain(at(west,westWidth-.209));
  const corner=(a:number,r:number): Face => localFace(radius-r*Math.cos(a),-radius+r*Math.sin(a),Math.PI/2-a);
  const turnPitch=2*radius*Math.sin(Math.PI/12);
  for (const i of range(3)) {
    const face=corner((i+.5)*Math.PI/6,radius*Math.cos(Math.PI/12));
    eaves(at(face,-turnPitch/2-.041),turnPitch+.082);
    bay(face,turnPitch,i,'curve');
    if (i===1) awning(face);
    for(const side of sides)
      box(face,side*(turnPitch/2-.037),13.452,.137,.188,7.379,.354,light);
  }
  const span=57.81;
  eaves(east,span);
  for(const i of range(16)) {
    bay(at(east,(i+.5)*span/16),span/16,i,'east');
    if (i%4===0) drain(at(east,i*span/16+.02));
  }
  // Simpler, service-side elevations around the deep light court. The
  // rear block visible across Jinshan Road has a different opening rhythm.
  function service(face:Face,w:number,count:number) {
    box(face,w/2,10.78,-.301,w,21.971,.619,stone);
    for(const y of [.78,5.28,9.55,17.58,21.72]) band(face,w,y,.179,.213,light);
    for (let i=0;i<count;i++) {
      const x=w*(i+.5)/count;
      for (const [y,h] of [[3,2.361],[7.18,2.438],[11.868,2.744],[15.746,2.372],[19.246,1.936]]) {
        box(face,x,y,.033,1.647,h,.071,timber);
        box(face,x,y,.077,1.506,h-.146,.046,windows[(i+Math.floor(y))%4]);
        box(face,x,y,.121,.071,h,.113,timber);
        box(face,x,y+h*.185,.12,1.626,.061,.115,timber);
        box(face,x,y-h/2,.096,1.873,.109,.327,light);
      }
      if(i%5===0) drain(at(face,x-.995));
    }
  }
  service(localFace(width,-span,Math.PI),width-36.5,6);
  service(localFace(36.5,-span,Math.PI/2),span-17.46,11);
  service(localFace(36.5,-17.46,Math.PI),36.5,10);

  // The hip returns around the octagonal lantern. Use a broad valley on
  // the L, leaving the rain gutters and roof equipment below the ridge.
  function hipped(x:number,z:number,w:number,d:number,rise:number) {
    const eave=21.387, high=eave+rise;
    const dx=Math.min(w*.37,d*.342), dz=Math.min(d*.37,w*.342);
    const pts:Vec3[]=[[x,eave,z],[x+w,eave,z],[x+w,eave,z-d],[x,eave,z-d]];
    const ridge:Vec3[]=[[x+dx,high,z-dz],[x+w-dx,high,z-dz],[x+w-dx,high,z-d+dz],[x+dx,high,z-d+dz]];
    for(const i of range(4)) {
      const j=(i+1)%4;
      ribbon(g,[ridge[i],ridge[j]],[pts[i],pts[j]],roof);
      g.beam(ridge[i],pts[i],.162,roof);
      g.beam(ridge[i],ridge[j],.173,zinc);
    }
    g.box([w-2*dx,.28,d-2*dz],[x+w/2,high-.13,z-d/2],roof);
  }
  hipped(1.972,-.712,width-2.672,16.16,2.28);
  hipped(37.23,-8,width-37.91,49,2.351);
  for (const i of range(5)) {
    const x=43.716+i%2*3.711,z=-20.55-i*6.16;
    g.box([2.47,1.25,2.282],[x,24.114,z],grey);
    for(const j of range(7)) g.box([.129,.072,1.876],[x-.857+.283*j,24.748,z],zinc);
    g.box([1.212,.623,2.113],[x-1.783,24.021,z],zinc);
  }
  const turret=localFace(radius,-radius,0);
  for(const [y,h,r,m,n] of [[21.787,.541,4.738,light,36],[22.291,.486,4.16,stone,32],
    [22.57,.218,4.298,bead,32],[24.033,3.21,3.096,stone,16],[25.463,.181,3.624,light,16],
    [25.601,.147,3.787,grey,16],[25.764,.226,3.921,light,16],[25.936,.103,3.746,zinc,16]] as const)
    round(turret,0,y-h/2,y+h/2,0,r,m,r,n);
  for(const i of range(12)) {
    const a=i*Math.PI/6;
    const face=corner(a,3.154);
    box(face,0,24.021,-.13,1.736,2.996,.318,stone);
    box(face,0,24.067,.05,.872,2.126,.183,grey);
    box(face,0,24.086,.166,.664,1.938,.132,windows[i%4]);
    box(face,0,24.144,.237,.046,1.871,.051,timber);
    box(face,0,24.551,.247,.679,.061,.043,timber);
    box(face,0,25.134,.221,1.076,.153,.317,light);
    const post=corner(a+Math.PI/12,3.309);
    box(post,0,24.025,.048,.422,2.824,.53,light);
    box(post,0,25.323,.084,.637,.279,.729,bead);
    bulb(post,0,22.711,.513);
    const next=corner(a+Math.PI/6,3.154);
    for(const h of [26.202,26.809]) g.beam(face(0,h,.114),next(0,h,.114),.039,metal);
    box(face,0,26.402,.114,.046,.93,.046,metal);
  }

  // Museum entrance with a pair of older gables showing above the new
  // marquee. The two interlocking shapes sit on different depth planes.
  const entry=at(street,centre);
  for(const s of sides) {
    const x=s*pitch/2;
    section(entry,[[x-1.796,4.428],[x+1.796,4.428],[x,5.694]],0,.227,stone);
    for(const end of sides) {
      g.beam(entry(x,5.742,.276),entry(x+1.928*end,4.426,.276),.129,light,.182);
      g.beam(entry(x,5.681,.38),entry(x+1.928*end,4.365,.38),.062,grey);
    }
    section(at(entry,x),[[-.258,5.333],[.258,5.333],[.168,4.92],[-.168,4.92]],.222,.312,light);
    g.beam(entry(s*3.667,5.797,.148),entry(s*3.826,4.395,2.265),.087,metal,.087,true);
    box(entry,s*3.677,5.798,.155,.211,.273,.264,metal);
    box(entry,s*3.337,2.164,.033,.574,.38,.112,s===1?bronze:gold);
    box(entry,s*3.337,1.643,.033,.533,.367,.109,light);
    for(const i of range(3)) box(entry,s*3.337,1.719-.082*i,.093,.325,.026,.016,bronze);
  }
  box(entry,-3.337,2.164,.098,.513,.329,.031,gold);
  lettering(g,entry,font,'15',[-3.337,2.184,.12],.277,.147,metal,.016);
  box(entry,0,3.931,1.176,8.584,1.037,2.636,canopy);
  for(const y of [3.472,4.398]) box(entry,0,y,2.483,8.647,.036,.079,grey);
  for(const i of range(9)) {
    for(const j of range(3)) {
      const x=(i-4)*.955, z=.394+j*.882;
      round(entry,x,3.39,3.415,z,.078,metal,.078,10);
      round(entry,x,3.381,3.401,z,.055,lamp,.055,10);
    }
  }
  lettering(g,entry,font,labels.securities,[0,4.081,2.543],5.798,.363,bronze,.067);
  lettering(g,entry,font,labels.securitiesEnglish,[0,3.696,2.539],5.416,.144,bronze,.055);
  const red=finish('vermilion',0xc4212b,.147,.45,.415);
  const emblem=(x:number,y:number,z:number,k:number)=>{
    const f=at(entry,x);
    for(const s of sides) {
      section(f,[[.38,.283],[.67,.283],[.67,-.44],[-.056,-.44],[-.056,-.14],[.38,-.14]]
        .map(([a,b]):Point=>[s*b*k,y+s*a*k]),z,.084,red);
      section(f,[[.38,.283],[.67,.283],[.67,-.44],[-.056,-.44],[-.056,-.14],[.38,-.14]]
        .map(([a,b]):Point=>[s*a*k,y-s*b*k]),z-.051,.082,gold);
    }
  };
  emblem(0,5.248,2.138,.959);
  box(entry,0,4.618,2.139,.728,.237,.136,metal);
  box(entry,0,2.332,.081,.837,.599,.093,bronze);
  emblem(0,2.369,.201,.264);
  box(entry,0,1.524,.114,.556,.72,.122,grey);
  for(const i of range(7))
    box(entry,0,1.733-i*.059,.186,i===0?.233:.359,.017,.013,joint);
  for (const i of range(4)) {
    const f=at(entry,(i-2)*pitch);
    box(f,0,10.969,.713,.107,.873,.149,bronze);
    lettering(g,f,font,labels.pujiang[i],[0,11.115,.849],1.059,.942,gold,.183);
  }

  const silk=finish('red silk',0xdf1b23,.015,.77,.43);
  const stars=finish('yellow silk',0xffdd34,.027,.751,.598);
  round(entry,0,4.422,8.584,1.384,.037,zinc);
  g.add(new THREE.SphereGeometry(.068,10,6),gold,entry(0,8.623,1.384));
  const flutter=(u:number,v:number,dz=0):Vec3=>entry(u*.871,8.391-v-.134*u,
    1.417+.341*u+.096*Math.sin(6.27*u+.371*v)+dz);
  const columns=range(27).map(i=>i*1.83/26);
  for(const i of range(5)) {
    const a=columns.map(u=>flutter(u,i*.244)), b=columns.map(u=>flutter(u,(i+1)*.244));
    ribbon(g,a,b,silk);
    ribbon(g,b,a,silk);
  }
  for(const [x,y,r,theta] of [[.305,.305,.18,0],[.607,.123,.061,-1.257],[.737,.24,.061,-1.637],
    [.737,.429,.061,-1.728],[.607,.555,.061,-.922]]) {
    for (const s of sides) {
      const points=range(10).map(i=>[x+Math.sin(theta+i*.2*Math.PI)*r*(i%2?.384:1),y-Math.cos(theta+i*.2*Math.PI)*r*(i%2?.384:1)] as Point);
      // Subdivide the large star so it follows the ripples instead of
      // sinking into the cloth. Reverse winding on the far side.
      for(const i of range(10)) {
        const a=points[i],b=points[(i+1)%10];
        const pts=[ [x,y] as Point,a,b ];
        const half=(p:Point,q:Point):Point=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
        const ua=half(pts[0],a), ub=half(pts[0],b), ab=half(a,b);
        for (const triangle of [[pts[0],ua,ub],[ua,a,ab],[ub,ab,b],[ua,ab,ub]]) {
          const xyz = (s===1 ? triangle.reverse() : triangle).flatMap(([u,v])=>flutter(u,v,.027*s));
          const geo=new THREE.BufferGeometry();
          geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
          geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1],2));
          geo.computeVertexNormals(); g.add(geo,stars);
        }
      }
    }
  }

  // The red footway, corner kerb and planters sit just over the base
  // pavement. Keep the entrances open, including the curved corner door.
  const leaf=plantMaterial(finish('plane trees',0x556839,.013,.84,.001));
  const green=astorFinish(finish('box hedge',0x40582d,.02,.837,.12),'hedge');
  const sage=astorFinish(finish('palm leaves',0x738346,.031,.756,.139),'hedge');
  const flowers=finish('red geraniums',0xc03734,.047,.611,.241);
  const clay=finish('clay planters',0x614331,.07,.63,.098);
  box(street,(radius+width)/2,.026,1.915,width-radius+.017,.162,4.247,base);
  box(street,(radius+width)/2,.112,1.708,width-radius+.017,.039,3.656,tiles);
  box(west,westWidth/2,.026,1.915,westWidth,.162,4.246,base);
  box(west,westWidth/2,.112,1.708,westWidth,.039,3.656,tiles);
  box(east,span/2,.024,1.117,span,.159,2.46,base);
  const quadrant:Point[]=range(23).map(i=>[radius-(radius+4.04)*Math.cos(i*Math.PI/44),-radius+(radius+4.04)*Math.sin(i*Math.PI/44)]);
  g.extrude({points:[...quadrant,[radius,-radius]]},-.056,.163,base);
  g.extrude({points:[...quadrant.map(([x,z]):Point=>[radius+(x-radius)*.943,-radius+(z+radius)*.943]),[radius,-radius]]},.106,.026,tiles);
  for(const s of sides) {
    box(entry,s*8.467,.33,.493,9.148,.395,.951,light);
    box(entry,s*8.467,.761,.493,8.941,.443,.769,green);
    for (const i of range(46)) {
      const x=s*(4.153+i*.19);
      const y=.952+.068*Math.cos(i*7.817);
      g.add(new THREE.IcosahedronGeometry(.165,0),i%3?green:sage,entry(x,y,.642));
      if(i%2===0) g.add(new THREE.IcosahedronGeometry(.091,0),flowers,entry(x,y+.096,.697));
      box(entry,x,.349,.976,.029,.31,.039,grey);
    }
    const fern=at(entry,s*3.481);
    round(fern,0,.137,.578,1.139,.214,clay,.312,12);
    round(fern,0,.514,.608,1.139,.326,bronze,.326,12);
    for (const i of range(19)) {
      const a=i*2.4, h=1.641-i*.048;
      const x=Math.cos(a), z=Math.sin(a), d=.583+i*.015;
      const start=fern(0,.537,1.139), end=fern(d*x,h,1.139+d*z);
      const high=fern(.477*d*x,h+.184,1.139+.477*d*z);
      g.beam(start,high,.089,i%3?sage:green,.045);
      g.beam(high,end,.173,i%3?green:sage,.047);
    }
  }
  for (const i of [0,1,2,3,12,13,14,15]) {
    const f=at(street,radius+(i+.5)*pitch);
    box(f,0,1.213,.114,1.426,.191,.356,clay);
    for (const k of range(11)) {
      g.add(new THREE.IcosahedronGeometry(.113,0),k%3 ? flowers:green,f((k-5)*.12,1.36+.063*Math.cos(k+i),.193));
    }
  }
  box(entry,0,.14,1.477,6.209,.032,3.314,joint);
  for (const k of range(26)) box(entry,0,.154,.063+k*.116,6.174,.017,.033,metal);
  for (const i of [8.091,16.413,45.913,54.012]) {
    box(street,i,.129,2.632,1.288,.077,1.325,metal);
    tree(g,street(i,.134,2.627),9.661+.95*Math.cos(i),2.033+.29*Math.cos(i),core,leaf);
  }

  const result=group();
  const kit=museumKit(finish,font);
  peacockHall(kit);
  peacockDisplays(kit);
  tradingFloor(kit);
  museumLobby(kit);
  vestibuleDetails(kit);
  result.add(...kit.done());
  for (const item of result.children as THREE.Mesh[]) item.geometry.rotateY(-angle);
  return result;
}
