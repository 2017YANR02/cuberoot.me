import * as THREE from 'three';
import { doorWidth, northDoor } from './space-shanghai-bund-westin-core';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { both, northEnd, outerFront, pi, roomY, sideBay, type Westin } from './space-shanghai-bund-westin-kit';

// A two-bay studio at the north wall. Keep the curtain tracks, room floor
// and head of the opening tied to the same bays as the outside glazing.
const origin = outerFront+9*sideBay;
const wide = sideBay*2;
const at = (x:number,y:number,z:number):Vec3 => [origin+x,roomY+y,northEnd+z];

function roomKit(k:Westin) {
  function box(a:Members,x:number,y:number,z:number,w:number,h:number,d:number,angle=0) {
    k.box(a,...at(x,y,z),w,h,d,angle);
  }
  function pad(a:Members,x:number,y:number,z:number,w:number,h:number,d:number,r:number,turn=0,lean=0) {
    k.cushion(a,...at(x,y,z),w,h,d,r,turn,lean);
  }
  function disc(a:Members,x:number,y:number,z:number,r:number,h:number,b=r,n=10) {
    k.drum(a,...at(x,y,z),r,h,b,n);
  }
  function loop(a:Members,x:number,y:number,z:number,r:number,w:number) {
    const geometry=new THREE.TorusGeometry(r,w,4,18).rotateX(pi/2);
    k.g.add(geometry,a.material,at(x,y,z));
  }
  function lamp(x:number,z:number,h=2.92) {
    disc(k.m.bronze,x,h-.015,z,.084,.037,.089,8);
    disc(k.m.white,x,h-.037,z,.069,.018,.074,8);
  }
  return { k,m:k.m,box,pad,disc,loop,lamp };
}
type Room=ReturnType<typeof roomKit>;

function shell({ m,box,lamp }:Room) {
  box(m.cloth,wide/2,-.104,5.406,wide,.208,10.23);
  box(m.ivory,wide/2,3.04,5.397,wide,.24,10.267);
  for (const x of [.065,wide-.065]) {
    box(m.ivory,x,1.498,5.413,.162,3.003,10.358);
    box(m.walnut,x,.082,5.426,.213,.175,10.353);
  }
  const x=northDoor-origin, l=x-doorWidth/2, r=x+doorWidth/2;
  box(m.ivory,l/2,1.478,10.47,l,2.984,.157);
  box(m.ivory,(r+wide)/2,1.478,10.47,wide-r,2.984,.157);
  box(m.walnut,x,2.651,10.47,doorWidth+.031,.609,.163);
  // Room doorway opens onto a short lift lobby.
  box(m.walnut,.309,1.47,8.174,.622,2.959,.172);
  box(m.walnut,(wide+1.91)/2,1.472,8.174,wide-1.91,2.959,.172);
  box(m.walnut,1.264,2.635,8.173,1.326,.612,.179);
  box(m.walnut,.674,1.169,7.54,.101,2.319,1.254);
  box(m.gold,.798,1.023,7.059,.131,.049,.212);
  box(m.black,2.112,1.423,8.308,.238,.426,.105);
  box(m.lamp,2.112,1.564,8.369,.187,.026,.031);
  box(m.walnut,4.683,1.44,10.354,3.225,2.876,.189);
  box(m.bronze,4.683,1.189,10.252,2.442,2.383,.194);
  for (const s of both) {
    box(m.steel,4.683+s*.512,1.151,10.119,.996,2.297,.104);
    box(m.gold,4.683+s*1.078,1.192,10.122,.082,2.386,.139);
  }
  box(m.gold,6.165,1.123,10.18,.142,.318,.069);
  box(m.lamp,6.165,1.171,10.14,.071,.05,.026);
  for (const x of [1.239,3.644,6.049]) lamp(x,9.269);
  for (const x of [2.399,6.763]) {
    box(m.walnut,x,1.381,8.324,.489,2.762,.093);
    box(m.lamp,x,1.673,8.427,.243,.546,.127);
    box(m.gold,x,1.37,8.408,.298,.069,.173);
  }

  // A pair of sliding partitions behind the headboard and TV leave
  // separate routes to the bedroom and the four-piece stone bathroom.
  box(m.walnut,3.459,1.461,1.127,.144,2.955,1.529);
  box(m.walnut,3.459,1.463,4.252,.146,2.952,1.904);
  box(m.walnut,3.459,2.649,2.583,.16,.564,1.493);
  box(m.walnut,4.097,1.487,5.149,3.819,2.985,.152);
  box(m.walnut,7.162,1.481,5.151,.244,2.98,.163);
  box(m.walnut,6.528,2.622,5.151,1.095,.679,.164);
  box(m.gold,6.525,2.271,5.079,1.049,.029,.036);
  box(m.walnut,2.309,1.469,6.633,.158,2.963,2.953);
  box(m.cloth,2.184,1.397,6.632,.119,2.769,2.743);
  for(let i=0;i<4;i++) box(m.walnut,2.103,1.473,5.305+i*.888,.086,2.943,.077);
  box(m.gold,2.022,1.193,6.436,.086,.63,.031);
  box(m.gold,2.022,1.193,6.706,.086,.63,.031);
  box(m.ivory,wide/2,2.858,.752,wide-.163,.159,.796);
  for (let i=0;i<2;i++) {
    const u=sideBay*(i+.5);
    box(m.bronze,u,2.747,.718,3.232,.058,.09);
    for(const s of both) {
      const x=u+1.286*s;
      for(let j=0;j<12;j++) {
        const fold=(n:number,h:number)=>at(x+(n-6)*(.049+.005*(2.74-h)),
          h,.793+.067*Math.cos(1.571*n+.122*h));
        m.cloth.quad(fold(j,.061),fold(j,2.773),fold(j+1,2.773),fold(j+1,.061));
      }
    }
    box(m.lamp,u,2.764,1.123,3.332,.056,.042);
    for (const z of [1.386,4.647]) lamp(u,z);
  }
  box(m.ivory,wide/2,2.799,5.01,wide-.217,.244,.623);
  for(let i=0;i<4;i++) box(m.bronze,4.975,2.741+i*.027,4.691,2.923,.012,.031);
  for(const z of [5.772,7.515]) lamp(1.195,z);
}

function carpet({ m }:Room) {
  // Staggered chocolate dots at the joints of the tan carpet, matching
  // the repeat visible beside the desk and at the foot of the bed.
  for(let j=0;j<11;j++) for(let i=0;i<9;i++) {
    const x=.481+.78*i+(j%2)*.39,z=.874+.658*j;
    if (x>2.24 && z>5.055) continue;
    const p=(dx:number,dz:number)=>at(x+dx,.004,z+dz);
    m.walnut.quad(p(-.037,0),p(0,.052),p(.037,0),p(0,-.052));
    if(i===8||j===10) continue;
    for (const s of both) {
      if (x+s*.39<.281 || x+s*.39>7.158) continue;
      m.gold.quad(p(-.013,0),p(.39*s-.013,.658),p(.39*s+.013,.658),p(.013,0));
    }
  }
}

// Continue the top of the duvet over the foot and down both sides.
// The fold grows near the hanging hem, with a deeper drop at each corner.
function duvet(m:Westin['m'],x:number) {
  const edge=(i:number,part:number)=>{
    const t=i/16;
    const u=t<1?-1:t<2?2*t-3:1;
    const v=t<1?1-2*t:t<2?-1:2*t-5;
    const corner=Math.abs(u*v)**4;
    const ripple=.017*Math.sin(i*1.644)+.008*Math.cos(i*3.742);
    const r=part===0?.932:part===1?1.025:1.041+ripple;
    const h=part===0?.693:part===1?.578:.172-.083*corner+.58*ripple;
    return at(x+1.072*u*(r-.041*corner),h,3.577+.978*v*(r-.045*corner));
  };
  for(let i=0;i<48;i++) for(let j=0;j<2;j++)
    m.linen.quad(edge(i,j+1),edge(i,j),edge(i+1,j),edge(i+1,j+1));
}

function bedroom({ m,box,pad,disc,k }:Room) {
  const x=4.915;
  for (let i=0;i<5;i++) box(m.bronze,3.636+i*.566,1.463,5.069,.012,2.924,.022);
  box(m.steel,4.882,2.319,5.044,2.648,.699,.024);
  box(m.gold,x,1.96,5.019,2.637,.061,.047);
  box(m.gold,x,1.016,5.034,2.601,1.947,.091);
  pad(m.ivory,x,1.034,4.94,2.478,1.79,.147,.052);
  for(let i=-2;i<=2;i++) for(let j=0;j<3;j++) {
    const stud=new THREE.CylinderGeometry(.017,.024,.019,6).rotateX(pi/2);
    k.g.add(stud,m.cloth.material,at(x+i*.411,1.181+.257*j,4.864));
  }
  pad(m.walnut,x,.174,3.817,1.962,.313,2.194,.098);
  pad(m.linen,x,.406,3.804,2.016,.291,2.191,.106);
  pad(m.linen,x,.579,3.577,2.159,.244,1.965,.116);
  duvet(m,x);
  pad(m.ivory,x,.699,4.037,2.176,.13,.43,.056);
  for (const s of both) {
    pad(m.linen,x+s*.516,.944,4.688,.991,.61,.202,.098,.019*s,.209);
    pad(m.linen,x+s*.474,.883,4.484,.95,.49,.268,.118,-.054*s,.289);
    const u=x+s*1.124;
    m.gold.strut(at(u,1.461,4.867),at(u,1.461,4.621),.047,6);
    disc(m.lamp,u,1.418,4.601,.071,.105,.052,9);
    box(m.walnut,u,.274,4.663,.357,.548,.512);
    box(m.black,u,.571,4.659,.395,.069,.553);
    box(m.gold,u,.442,4.392,.133,.019,.056);
  }
  pad(m.linen,x,.863,4.217,1.284,.321,.294,.131,.015,.219);
  box(m.black,7.174,1.531,2.393,.131,.84,1.473);
  box(m.blue,7.101,1.534,2.392,.022,.746,1.37);
  box(m.walnut,7.039,.769,2.397,.421,.144,1.951);
  box(m.marble,7.021,.856,2.398,.443,.051,1.938);
  box(m.gold,6.911,.927,2.832,.155,.089,.292);
}

function study({m,box,disc,pad,k}:Room) {
  pad(m.cloth,.764,.279,2.385,1.061,.428,2.487,.135);
  pad(m.ivory,.798,.524,2.383,1.116,.193,2.518,.087);
  pad(m.cloth,.362,.739,2.404,.224,.848,2.556,.093);
  pad(m.velvet,.577,.887,1.68,.273,.56,.572,.121,.21);
  pad(m.walnut,.559,.883,2.288,.241,.563,.55,.106,.135);
  box(m.gold,.213,1.546,2.514,.119,2.328,3.637);
  box(m.steel,.283,1.546,2.501,.041,2.242,3.519);
  // The oval desk is pulled free of the chaise so the window is usable.
  k.g.add(new THREE.CylinderGeometry(1,1,.073,22).scale(.808,1,.472),m.glass.material,at(1.487,.788,3.99));
  k.g.add(new THREE.CylinderGeometry(1,1,.046,22).scale(.809,1,.471),m.bronze.material,at(1.487,.732,3.99));
  for (const s of both) disc(m.walnut,1.487+.522*s,.363,3.99,.113,.726,.127,8);
  box(m.linen,1.434,.836,4.006,.379,.023,.269,.195);
  box(m.black,1.569,.854,4.055,.156,.016,.018,.241);
  disc(m.white,1.942,.918,4.043,.056,.176,.047,8);
  pad(m.black,1.327,.453,4.681,.536,.112,.525,.043);
  pad(m.black,1.324,.797,4.897,.531,.673,.103,.047);
  disc(m.steel,1.327,.219,4.681,.043,.405,.059,8);
  for(let i=0;i<5;i++) {
    const a=i*pi*.4;
    m.steel.strut(at(1.326,.11,4.686),at(1.326+.287*Math.cos(a),.067,4.686+.287*Math.sin(a)),.057);
    disc(m.bronze,1.326+.287*Math.cos(a),.036,4.686+.287*Math.sin(a),.037,.071,.038,6);
  }
  disc(m.gold,.494,.046,3.87,.139,.086,.147);
  disc(m.gold,.494,.917,3.87,.019,1.714,.024,7);
  disc(m.white,.494,1.693,3.87,.131,.342,.069);
  box(m.black,3.304,1.432,4.224,.108,.741,1.295);
  box(m.blue,3.242,1.433,4.223,.017,.682,1.237);
  box(m.walnut,3.149,.423,4.244,.486,.805,1.679);
  box(m.marble,3.124,.851,4.244,.541,.066,1.724);
  disc(m.glass,.979,.973,3.946,.055,.296,.053,8);
  disc(m.bronze,.979,1.132,3.946,.036,.031,.037,8);
  box(m.ash,1.683,.966,3.74,.188,.284,.063);
}

function bath({k,m,box,lamp,disc,loop,pad}:Room) {
  box(m.marble,4.804,.013,6.66,4.787,.045,2.847);
  box(m.black,4.782,1.451,8.016,4.791,2.898,.127);
  box(m.black,2.444,1.473,6.607,.129,2.93,2.831);
  box(m.walnut,2.893,.456,6.681,.722,.866,2.257);
  box(m.ivory,2.943,.908,6.684,.842,.111,2.344);
  box(m.steel,2.547,1.795,6.675,.067,1.51,1.945);
  for (const z of [5.665,7.704]) {
    box(m.gold,2.627,1.838,z,.117,1.492,.166);
    box(m.white,2.706,1.837,z,.083,1.281,.121);
  }
  const china=new THREE.LatheGeometry([
    new THREE.Vector2(.195,.958),new THREE.Vector2(.255,1.084),
    new THREE.Vector2(.236,1.084),new THREE.Vector2(.158,.988),new THREE.Vector2(.025,.984),
  ],16);
  k.g.add(china,m.linen.material,at(3.034,0,6.575));
  disc(m.steel,3.034,.974,6.575,.026,.025,.026,8);
  disc(m.steel,2.74,1.117,6.568,.023,.325,.039,8);
  box(m.steel,2.853,1.264,6.571,.226,.039,.039);
  for(const z of [5.875,7.309]) pad(m.linen,2.988,1.029,z,.35,.123,.219,.054);

  // Oval soaking tub, with a lowered basin and a rolled stone rim.
  const oval=(r:number)=>Array.from({length:24},(_,i):[number,number]=>[
    origin+4.736+r*.978*Math.cos(i*pi/12),northEnd+7.242+r*.545*Math.sin(i*pi/12)]);
  k.slab(m.ivory,oval(1),roomY+.036,.526,[oval(.862)]);
  k.g.add(new THREE.CircleGeometry(1,24).rotateX(-pi/2).scale(.858,1,.481),m.water.material,at(4.736,.409,7.242));
  disc(m.steel,5.769,.416,7.31,.036,.755,.062);
  box(m.steel,5.64,.783,7.31,.276,.053,.064);
  box(m.black,6.584,.113,7.219,1.183,.151,1.341);
  box(m.glass,5.989,1.23,7.219,.024,2.26,1.493);
  box(m.glass,6.865,1.26,6.49,.709,2.21,.026);
  box(m.gold,6.579,1.123,6.429,.055,.571,.08);
  disc(m.steel,6.651,2.622,7.344,.027,.639);
  disc(m.steel,6.651,2.312,7.344,.224,.075,.24,16);
  loop(m.gold,4.912,2.713,6.135,.541,.028);
  disc(m.lamp,4.912,2.891,6.135,.706,.073,.692,24);
  disc(m.ivory,4.912,2.846,6.135,.63,.04,.622,24);
  for (const s of both) {
    box(m.gold,4.912+s*.543,2.792,6.135,.022,.191,.022);
    lamp(4.912+s*1.49,6.371);
  }
}

export function guestStudio(k: Westin) {
  const room=roomKit(k);
  shell(room);
  carpet(room);
  bedroom(room);
  study(room);
  bath(room);
}
