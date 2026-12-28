import { bay, both, mezz, roofDeck, type Start } from './space-shanghai-expo-star-kit';

// Each flight has real treads, stringers, kick rails, welded mesh and
// enough clear width for a turn on the intermediate landing.
function flight(k:Start,a:number,b:number,z:number,y:number,count:number,width:number) {
  const {m,box,guard}=k, pitch=(b-a)/count, rise=.165;
  for(let i=0;i<count;i++) {
    const x=a+pitch*(i+.5),t=y+rise*(i+1);
    box(m.steel,x,t-.047,z,Math.abs(pitch)+.009,.094,width);
    box(m.silver,x-pitch*.44,t-.026,z,Math.abs(pitch)*.131,.063,width-.016);
    box(m.iron,x-pitch*.462,t-.101,z,.036,.147,width-.094);
  }
  for(const side of both) {
    const w=z+side*(width/2-.036);
    m.iron.strut([a,y-.047,w],[b,y+count*rise-.047,w],.091,4,.223);
    guard([a,y+.077,w],[b,y+count*rise+.077,w],1.015,1.13);
  }
}

// East stair in the built photos has an open square steel frame, eight
// flights and one elevated link. The ground landing opens to the court.
function eastStair(k:Start) {
  const {m,slab,box,guard}=k;
  const a=56.62,b=59.68,z=-4.76,h=11*.165;
  for(const x of [a-.183,b+.183]) for(const side of both) {
    const d=z+side*1.502;
    box(m.steel,x,8.834,d,.194,17.668,.214);
    box(m.silver,x,.128,d,.362,.256,.356);
    box(m.steel,x,17.555,z+side*.751,.191,.222,1.509);
  }
  for(const side of both) {
    box(m.steel,(a+b)/2,17.555,z+side*1.502,b-a+.315,.222,.193);
  }
  for(let i=0;i<8;i++) {
    const left=!!(i%2);
    flight(k,left?b:a,left?a:b,z+(left?.695:-.695),i*h,11,1.342);
    const base=left?a:b,end=left?a-1.503:b+1.503,t=(i+1)*h;
    slab(m.deck,Math.min(base,end),Math.max(base,end),z-1.394,z+1.394,t,.145);
    for(const side of both) {
      const d=z+side*1.353;
      guard([base,t,d],[end,t,d]);
      box(m.steel,(base+end)/2,t-.186,d,1.498,.135,.087);
    }
    box(m.steel,base,t-.185,z,.142,.217,3.012);
    box(m.silver,end,t-.122,z,.092,.231,2.838);
    if(i<7) {
      guard([end,t,z-1.353],[end,t,z+1.353]);
      box(m.white,base,t-.314,z,1.071,.043,.088);
    } else {
      guard([end,t,z-1.353],[end,t,z-.96]);
      guard([end,t,z+.96],[end,t,z+1.353]);
      guard([a,t,z-1.326],[a,t,z-.073]);
    }
  }
}

// AJN's roof plan shows two links towards the river side of the ridge
// and a third one on the north side running to the stair.
function roofPlatforms(k:Start) {
  const {m,slab,box,guard}=k;
  const t=roofDeck,d=10.52,z1=3.45,z2=-4.76;
  const platforms=[[-48.94,-22.46],[-6.8,6.8],[22.98,43.52]];
  const planes=[[-8,-7,-6,-5,-4],[-1,1],[4,5,6,7]];
  for(const [j,[l,r]] of platforms.entries()) {
    slab(m.deck,l,r,-d,d,t,.168);
    const width=r-l, mid=(l+r)/2, ribs=Math.ceil(width/1.54);
    for(let i=0;i<=ribs;i++) {
      const x=l+width*i/ribs;
      m.steel.strut([x,t-.265,-d],[x,t-.265,d],.084,4,.206);
      if(i>0 && i<ribs) box(m.steel,x,t+.001,0,.016,.004,2*d-.03);
    }
    for(const z of [-9.12,-4.77,0,4.77,9.12]) {
      box(m.steel,mid,t-.245,z,width,.217,.103);
    }
    for(const side of both) {
      const z=side*d;
      guard([l,t,z],[r,t,z]);
      box(m.silver,mid,t-.171,z,width+.07,.354,.099);
      box(m.iron,mid,t-.352,z,width+.064,.045,.114);
      const u=side*7.445;
      box(m.steel,mid,t-.428,u,width,.492,.139);
      box(m.silver,mid,t-.639,u,width,.067,.383);
      for(const i of planes[j]) {
        const x=i*bay;
        box(m.steel,x,10.575,u,.284,6.937,.271);
        box(m.silver,x,13.798,u,.395,.174,.386);
        box(m.silver,x,7.736,u,.383,.181,.388);
        box(m.steel,x,t-.443,side*5.226,.135,.198,10.379);
      }
    }
    for(const x of [l,r]) {
      box(m.steel,x,t-.158,0,.109,.323,2*d-.016);
      const gap=x===r&&j===2?z2:z1;
      if(j===0&&x===l) guard([x,t,-d],[x,t,d]);
      else {
        guard([x,t,-d],[x,t,gap-.96]);
        guard([x,t,gap+.96],[x,t,d]);
      }
    }
  }
  for(const [l,r,z] of [[-22.46,-6.8,z1],[6.8,22.98,z1],[43.52,55.117,z2]]) {
    const mid=(l+r)/2,w=r-l,n=Math.round(w/1.352);
    slab(m.deck,l,r,z-.994,z+.994,t,.154);
    for(const side of both) {
      guard([l,t,z+side*.96],[r,t,z+side*.96],1.103,w/n+.001);
      box(m.steel,mid,t-.184,z+side*.96,w,.305,.106);
      box(m.iron,mid,t-.423,z+side*.555,w,.476,.081);
      box(m.silver,mid,t-.654,z+side*.555,w,.047,.192);
    }
    for(let j=1;j<n;j++) box(m.steel,l+w*j/n,t-.256,z,.081,.155,1.913);
  }
  // Short sky terminal on the corner facing the train garden.
  box(m.steel,6.741,t+.692,-10.47,.081,1.421,.091);
  m.iron.strut([6.741,t+1.338,-10.47],[6.741,t+2.94,-10.47],.032,6);
}

function galleryStairs(k:Start) {
  const {m,box,slab,guard}=k;
  // The upper gallery is suspended from the portal frames. Neither this
  // spine nor the north service bridge has posts in the exhibition hall.
  slab(m.concrete,-4*bay,3*bay,-3.62,3.62,mezz,.179);
  for(const side of both) {
    const z=side*3.57;
    box(m.iron,-bay*.5,mezz-.317,z,7*bay,.355,.154);
    box(m.steel,-bay*.5,mezz-.484,z,7*bay,.048,.245);
    for(let j=-4;j<=3;j++) {
      const x=j*bay;
      if(j!==-4&&j!==3) {
        m.steel.strut([x,mezz-.081,z],[x,9.649,z],.092,8);
        box(m.silver,x,mezz+.125,z,.151,.248,.131);
        box(m.steel,x,9.411,z,.162,.341,.12);
        m.silver.strut([x-.13,9.371,z],[x+.13,9.371,z],.079,8);
      }
      box(m.iron,x,mezz-.31,side*1.789,.117,.312,3.564);
    }
    for(const i of [-3,1]) {
      m.steel.strut([bay*i,mezz+.027,z],[bay*(i+1),9.371,z],.026,6);
      m.steel.strut([bay*(i+1),mezz+.027,z+side*.036],[bay*i,9.371,z+side*.036],.026,6);
    }
  }
  guard([-4*bay,mezz,3.57],[4.45,mezz,3.57]);
  guard([6.12,mezz,3.57],[3*bay,mezz,3.57]);
  guard([-4*bay,mezz,-3.57],[-21.713,mezz,-3.57]);
  guard([-19.57,mezz,-3.57],[-.319,mezz,-3.57]);
  guard([1.489,mezz,-3.57],[3*bay,mezz,-3.57]);
  for(const x of [-4*bay,3*bay]) guard([x,mezz,-3.57],[x,mezz,3.57]);

  // Short north link above the western double-height bay.
  slab(m.deck,-6*bay,-19.57,-7.212,-5.281,mezz,.217);
  slab(m.deck,-21.713,-19.57,-5.282,-3.62,mezz,.213);
  guard([-6*bay,mezz,-5.305],[-21.713,mezz,-5.305]);
  guard([-21.713,mezz,-5.305],[-21.713,mezz,-3.57]);
  guard([-19.57,mezz,-7.216],[-19.57,mezz,-3.57]);
  for(const z of [-7.09,-5.356]) box(m.iron,-28.025,mezz-.21,z,16.913,.324,.155);
  for(const x of [-5*bay,-4*bay,-19.67]) {
    box(m.iron,x,mezz-.306,-6.236,.131,.23,1.959);
    m.steel.strut([x,mezz-.079,-5.367],[x,8.51,-5.367],.079,8);
  }

  for (const side of both) {
    const a=side===1?4.45:-.319, b=a-4.35, z=side*5.233;
    const inner=side*3.936,outer=side*6.533;
    flight(k,a,b,z+side*.671,0,15,1.318);
    flight(k,b,a,z-side*.671,mezz/2,15,1.318);
    slab(m.deck,b-1.532,b,Math.min(inner,outer)-.038,Math.max(inner,outer)+.038,mezz/2,.173);
    for(const d of [inner,outer]) {
      guard([b-1.532,mezz/2,d],[b,mezz/2,d]);
      box(m.iron,b-.761,mezz/2-.166,d,1.53,.207,.091);
    }
    guard([b-1.532,mezz/2,inner],[b-1.532,mezz/2,outer]);
    box(m.iron,b-1.485,mezz/2-.16,z,.132,.244,2.672);
    for(const d of [inner,outer]) m.iron.strut([b-1.493,0,d],[b-1.493,mezz/2,d],.087);
    const exit=side===1?6.12:1.489;
    slab(m.deck,a,exit,Math.min(side*3.619,outer),Math.max(side*3.619,outer),mezz,.209);
    guard([a,mezz,outer],[exit,mezz,outer]);
    guard([exit,mezz,outer],[exit,mezz,side*3.568]);
    guard([a,mezz,z+side*.058],[a,mezz,outer]);
    box(m.iron,(exit+a)/2,mezz-.279,outer,exit-a,.268,.115);
    m.iron.strut([exit,mezz-.296,side*3.59],[exit,mezz-.296,outer],.207,4,.353);
    m.steel.strut([exit,mezz-.121,outer],[exit,7.71,outer],.086,8);
  }
}

export function startPlatforms(k:Start) {
  galleryStairs(k);
  roofPlatforms(k);
  eastStair(k);
}
