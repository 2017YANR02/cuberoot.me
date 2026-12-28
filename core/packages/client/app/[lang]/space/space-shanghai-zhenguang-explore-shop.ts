import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { onFace, type Face } from './space-shanghai-block';
import { frame, type TrueLightRooms } from './space-shanghai-zhenguang-explore-kit';
import { stock } from './space-shanghai-zhenguang-explore-display';

// Aesop, 8 Hong Kong Road. The exterior sink, vase, shop sign, street piers and
// storefront mullions are still on the original paired building.
export function clayShop(room: TrueLightRooms) {
  const { floor: f, half, m, post, box, top, rect, lathe, g } = room;
  const goods = stock(room);
  // The two street elevations are not quite square. The rear walls
  // terminate behind the last extant clay return, not over the glass.
  box(f,5.713,.021,3.437,11.062,.098,6.569,m.paving);
  box(f,5.678,3.049,3.384,11.079,.081,6.515,m.earth);
  box(f,5.732,1.538,6.674,11.104,3.084,.164,m.earth);
  box(f,11.179,1.548,3.409,.166,3.084,6.68,m.earth);
  box(f,5.679,.157,6.571,10.859,.177,.051,m.darkClay);
  box(f,11.077,.164,3.431,.042,.181,6.223,m.darkClay);
  // Clay inserts set into a darker matrix. Published accounts mention
  // 102 recovered bricks. Their distribution on this floor is inferred.
  for (let j=0; j<64; j++) {
    for (let i=0; i<48; i++) {
      const x = .375+i*.222+(j%2)*.111, n = .327+j*.098;
      const reclaimed = ((j*48+i)*733)%3072 < 102;
      top(f,x-.073,x+.073,n-.024,n+.024,.072,reclaimed ? m.old : m.brick);
    }
  }
  // Parallel dropped beams with concealed edge lights and recessed
  // triplets, running along Hong Kong Road instead of across the bays.
  for (const [i,n] of [.682,2.248,3.812,5.396].entries()) {
    const width = i===0 ? .668 : .784, bottom = i===0 ? 2.767 : 2.716;
    box(f,5.662,(3.045+bottom)/2,n,10.911,3.045-bottom,width,m.earth);
    for (const s of [-1,1]) {
      box(f,5.689,2.93,n+s*(width*.5+.011),10.825,.14,.026,m.cove);
      box(f,5.698,2.852,n+s*(width*.5+.027),10.829,.051,.059,m.lightClay);
    }
    for (const x of [1.607,3.73,5.978,8.037,10.164]) {
      for (let k=-1; k<=1; k++) {
        post(f,x+.109*k,bottom-.004,n,.033,.011,m.bronze,10);
        post(f,x+.109*k,bottom-.011,n,.022,.007,m.opal,10);
      }
    }
    if (i===2 || i===1) {
      post(f,4.426,bottom-.008,n,.063,.023,m.lightClay,14);
      post(f,4.426,bottom-.028,n,.034,.021,m.paper,12);
    }
  }
  // Deep reveal at the southeast masonry corner and aligned sills.
  box(f,.663,1.534,.625,.536,2.965,.571,m.earth);
  box(f,.421,1.543,.803,.325,2.957,.112,m.lightClay);
  box(f,5.362,1.552,.537,.397,2.944,.412,m.earth);
  box(f,5.344,1.537,.746,.51,2.928,.036,m.lightClay);
  box(f,5.421,.174,.801,.24,.233,.103,m.darkClay);
  for (const i of [0,1]) box(f,.208+i*.088,1.542,6.438-i*.069,.138,2.944,.263,m.earth);

  // Hong Kong Road entrance. Centre and clear opening come from the
  // original two door lights. Hinge the leaves away from the counter.
  const bay = 18.849-14.59, centre = 2*half-14.59-bay*(.279+.411/2);
  const door = frame(f,centre,.214,Math.PI), halfWidth = bay*.411/2;
  box(door,0,.085,.033,1.728,.028,.286,m.bronze);
  box(door,0,.079,-.541,1.515,.015,.838,m.old);
  for (let i=0; i<21; i++) box(door,0,.089,-.922+i*.038,1.466,.005,.008,m.brick);
  box(door,0,2.921,0,1.757,.093,.128,m.black);
  for (const s of [-1,1]) {
    const leaf = frame(door,s*(halfWidth-.012),0,-s*1.395);
    const w = halfWidth-.029, mid = -s*w/2;
    rect(leaf,mid-w/2+.024,mid+w/2-.024,.141,2.824,0,m.glass);
    for (const u of [-s*.019,-s*(w-.019)])
      box(leaf,u,1.479,0,.037,2.744,.055,m.black);
    for (const y of [.135,2.826]) box(leaf,mid,y,0,w-.062,.044,.051,m.black);
    for (const a of [-1,1]) {
      box(leaf,-s*(w-.122),1.199,.091*a,.029,.616,.036,m.bronze);
      for (const y of [.94,1.458]) box(leaf,-s*(w-.122),y,.052*a,.025,.023,.085,m.brass);
    }
    for (const y of [.229,2.66]) post(leaf,0,y,0,.025,.168,m.steel,8);
  }
  // Small glazed water dish beside the entrance, clear of both leaves.
  box(f,1.757,.028,-.164,.476,.059,.395,m.terrazzo);
  lathe(f,1.757,.058,-.164,[[.111,0],[.142,.057],[.146,.089],[.137,.095],
    [.127,.088],[.118,.042],[.109,.034]],m.lightClay,24);
  post(f,1.757,.117,-.164,.127,.003,m.water,22);

  goods.wallCases();
  basins(room,goods);
  sales(room);

  // Slim display ledge and hand basin at the return on Yuanmingyuan.
  const east = frame(f,.305,5.587,-Math.PI/2);
  box(east,0,.746,.253,1.511,.427,.49,m.earth);
  box(east,0,.965,.267,1.528,.024,.54,m.bronze);
  top(east,-.488,.022,.135,.496,.978,m.black);
  for (const side of [-1,1]) box(east,-.233+side*.25,.981,.316,.009,.007,.343,m.nickel);
  tap(room,east,-.234,.119);
  goods.refill(east,.119,.693,.978,.239,6);
  const display = frame(f,.293,1.933,-Math.PI/2);
  box(display,0,.986,.155,1.892,.031,.328,m.bronze);
  for (let i=0; i<12; i++) {
    const x = (i-5.5)*.109;
    goods.bottle(display,x,1.002,.201,.135,false,i%2 ? m.earth : m.paper);
    if (i%2===0) goods.bottle(display,x+.025,1.002,.086,.161,false,m.paper);
  }
  for (const s of [-1,1]) {
    box(display,s*.861,.654,.13,.021,.644,.025,m.bronze);
    box(display,s*.86,.332,.126,.052,.037,.215,m.black);
  }
  // Low curtain of shadow under the hanging wash cabinets.
  for (let i=0; i<4; i++) {
    const x = 5.891+1.254*i;
    g.beam(f(x,.257,.468),f(x,.32,.965),.031,m.bronze,.031);
  }
}

function tap(room: TrueLightRooms, f: Face, x: number, z: number) {
  const { post, m, curve, box } = room;
  post(f,x,.986,z,.028,.017,m.nickel,10);
  curve(f,[[x,.983,z],[x,1.166,z],[x,1.233,z+.02],[x,1.252,z+.085],
    [x,1.251,z+.256],[x,1.237,z+.318],[x,1.185,z+.338]],.012,m.nickel,17,8);
  post(f,x,1.18,z+.338,.015,.015,m.steel,10);
  post(f,x+.112,1.014,z,.022,.078,m.nickel,10);
  box(f,x+.112,1.052,z+.039,.012,.013,.093,m.nickel);
}

type Stock = ReturnType<typeof stock>;
function basins(room: TrueLightRooms, goods: Stock) {
  const { floor, m, g, rect, post, top, box, lathe } = room;
  // Deep wash troughs with a continuous edge and a recessed bottom.
  // Openings are formed by splitting the tiled worktop around each well.
  function run(f: Face, span: number, wells: [number,number][]) {
    const sections = Math.round(span/.51);
    box(f,span/2,.537,.339,span-.018,.516,.627,m.darkClay);
    for (let i=0; i<sections; i++) {
      const w = span/sections;
      box(f,w*(i+.5),.62,.705,w-.005,.681,.043,m.earth);
    }
    box(f,span/2,.937,.087,span,.077,.174,m.lightClay);
    box(f,span/2,.937,.678,span,.077,.098,m.earth);
    box(f,span/2,.273,.381,span-.012,.015,.666,m.bronze);
    let cursor = 0;
    function tile(from: number,to: number) {
      const n = Math.ceil((to-from)/.43);
      for (let i=0; i<n; i++) {
        const w = (to-from)/n;
        box(f,from+(i+.5)*w,.936,.401,w-.003,.079,.455,m.fired);
      }
    }
    for (const [l,r] of wells) {
      tile(cursor,l);
      const x = (l+r)*.5, width = r-l;
      box(f,x,.817,.401,width,.028,.454,m.bronze);
      for (const edge of [l,r]) box(f,edge,.903,.4,.015,.157,.446,m.nickel);
      for (const d of [.176,.624]) {
        box(f,x,.903,d,width-.009,.156,.011,m.steel);
        box(f,x,.979,d,width+.007,.008,.017,m.nickel);
      }
      post(f,x,.833,.399,.047,.008,m.black);
      post(f,x,.838,.399,.034,.006,m.nickel);
      for (const u of [-.014,0,.014]) box(f,x+u,.842,.399,.005,.003,.041,m.black);
      tap(room,f,l+.246,.105);
      const trayWidth = width-.664;
      if (trayWidth>.4) goods.refill(f,l+.479,r-.185,.976,.085,Math.floor(trayWidth/.092));
      const cup = r-.129;
      lathe(f,cup,.978,.092,[[.061,0],[.08,.08],[.076,.084],[.07,.079],[.052,.022]],m.nickel,12);
      for (const [dx,dz,h] of [[-.027,.003,.076],[.024,.018,.098],[.014,-.034,.063]])
        g.add(new THREE.IcosahedronGeometry(.032,0),m.paper,f(cup+dx,.978+h,.092+dz));
      cursor = r;
    }
    tile(cursor,span);
  }
  const south = frame(floor,5.59,.366), west = frame(floor,11.018,.353,Math.PI/2);
  run(south,4.684,[[.326,1.964],[2.311,4.132]]);
  run(west,3.395,[[1.105,2.854]]);

  // Towels follow the front lip, with a hem on each hanging edge.
  for (const [x,dx] of [[2.106,.154],[4.397,.187]]) {
    const cloth = new RoundedBoxGeometry(dx,.023,.292,1,.009).translate(x,.989,.612);
    onFace(g,south,cloth,m.paper);
    const fall = new RoundedBoxGeometry(dx,.163,.022,1,.009).translate(x,.914,.75);
    onFace(g,south,fall,m.paper);
    rect(south,x-dx*.493,x+dx*.493,.848,.853,.763,m.terrazzo);
    rect(south,x-dx*.493,x+dx*.493,.857,.861,.763,m.terrazzo);
  }
  // Framed, low-contrast line relief over the end sink. Its placement is
  // visible in the photos. No source image or lettering is reproduced.
  box(west,1.988,1.779,-.029,1.997,1.136,.126,m.lightClay);
  rect(west,1.043,2.939,1.252,2.304,.041,m.salt);
  for (let i=0; i<19; i++) {
    const u = 1.161+i*.09;
    const offset = .017*Math.sin(i*1.716);
    g.beam(west(u,1.327,.047),west(u+.095,2.215+offset,.047),.005,m.terrazzo);
    const a = u-.012, b = a+.079;
    for (let j=0; j<4; j++) {
      const y = 1.453+.196*j+.047*Math.sin(i*.379+j);
      rect(west,a,b,y,y+.008,.052,m.terrazzo);
    }
  }
  for (let i=0; i<12; i++) {
    const x = 1.068+i*.148;
    const y = (v:number) => 1.733+.131*Math.sin(v*.653);
    g.beam(west(x,y(i),.055),west(x+.149,y(i+1),.055),.017,m.bronze);
  }
  for (const u of [1.021,2.949]) box(west,u,1.776,.041,.016,1.082,.02,m.brass);
  for (const y of [1.241,2.312]) box(west,1.988,y,.041,1.948,.013,.018,m.brass);
  top(west,.178,.817,.12,.581,.979,m.bronze);
}

function sales({ floor: f, m, g, box, top }: TrueLightRooms) {
  // The two continuous counters are staggered by about one end panel.
  for (const [x,n,w] of [[5.821,2.799,3.161],[5.41,3.501,3.137]]) {
    box(f,x,.439,n,w-.047,.752,.658,m.darkClay);
    for (const s of [-1,1]) {
      for (let i=0; i<5; i++) {
        const u = x+(i-2)*w/5;
        box(f,u,.519,n+s*.337,w/5-.004,.894,.021,m.lightClay);
      }
      for (let i=0; i<2; i++) box(f,x+s*(w/2-.012),.516,n+(i-.5)*.327,.022,.89,.324,m.earth);
    }
    box(f,x,.952,n,w-.064,.036,.631,m.earth);
    for (let i=0; i<4; i++) {
      const u = x+(i-1.5)*(w-.097)/4;
      box(f,u,.972,n,(w-.097)/4-.003,.013,.601,m.fired);
    }
    top(f,x-w/2+.061,x+w/2-.061,n-.316,n-.309,.974,m.bronze);
  }
  // The back-to-back seat is lower than the trial counter.
  const seat = frame(f,8.672,3.243);
  box(seat,0,.263,0,1.208,.362,.564,m.bronze);
  for (const s of [-1,1]) {
    onFace(g,seat,new RoundedBoxGeometry(1.578,.116,.438,1,.031).translate(0,.481,s*.24),m.terrazzo);
    box(seat,s*.587,.269,0,.051,.373,.716,m.lightClay);
  }
  onFace(g,seat,new RoundedBoxGeometry(1.577,.332,.091,2,.038).translate(0,.669,0),m.terrazzo);
}
