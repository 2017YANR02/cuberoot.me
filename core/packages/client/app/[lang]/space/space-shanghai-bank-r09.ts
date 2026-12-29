import * as THREE from 'three';
import { between, block, length, localFace, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jingbin Apartments, 518 Jiming Road. Shanghai Housing Administration's
// plan identifies this as the middle building of the north row, 2#, 27F.
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg
// The architect's fourth and sixth photographs show 24 framed floors above
// a recessed transfer level and a two-storey base, with two deeper loggias.
// https://www.shzjy.com/Project/Info/10198
// Panel depths, rear service bays, roof plant and indoor light are estimates.
const id = 1269024703;
const grade = .21, plinth = grade + 6.9, sill = plinth + 3, crown = sill + 24*3;

function jingbin(lots: Lot, material: MaterialFactory) {
  const [sw,se,ne] = lots.get('way/'+id)!.points;
  const yaw = Math.atan2(sw[1]-se[1],se[0]-sw[0]);
  const site = block('Yaohua Jingbin Apartments 2',between(sw,ne,.5),lots,material);
  const { g, finish } = site;
  const x = length(sw,se)/2, z = length(se,ne)/2;
  const south = localFace(0,z,0), north = localFace(0,-z,Math.PI);
  const west = localFace(-x,0,Math.PI/2), east = localFace(x,0,-Math.PI/2);
  const batch = (mat: THREE.Material) => new Members(g,mat);
  const m = {
    white: batch(exteriorFinish(finish('White precast bands',0xe6e5df,.08,.568,.091),'aluminium')),
    metal: batch(finish('Brown aluminium',0x403e3d,.386,.413,.076)),
    stone: batch(exteriorFinish(finish('Lift core',0x98968e,.117,.62,.069),'map')),
    dark: batch(finish('Deep reveals',0x192129,.13,.603,.024)),
    pane: batch(curtain(finish('Insulated apartment windows',0x536675,.339,.162,.001),'apartment')),
    guard: batch(architecturalGlass(finish('Balustrades',0x8399ad,.266,.162,.001))),
    vent: batch(exteriorFinish(finish('AC grilles',0x343837,.38,.47,.053),'louvre')),
    amber: batch(finish('Reading lights',0xeabd88,.072,.58,.455)),
    milk: batch(finish('Linen blinds',0xb1c1cd,.08,.51,.281)),
    glow: batch(finish('Vestibule lighting',0xffe8bb,.054,.34,1.17)),
  };
  const box = (part: Members, at: Vec3, dims: Vec3) => g.box(dims,at,part.material);
  function group() {
    for (const b of Object.values(m)) b.flush();
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  }
  return { m, x, z, south, west, east, north, box, group };
}
type Kit = ReturnType<typeof jingbin>;

// Positive depth is towards the street in each elevation. Only the five
// exposed sides of a return are needed against the continuous dark backing.
function face(part: Members, f: Face, l: number, r: number, b: number, t: number, d: number) {
  part.quad(f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d));
}
function reveal(part: Members, f: Face, l: number, r: number, b: number, t: number, back: number, d: number) {
  face(part,f,l,r,b,t,d);
  part.quad(f(l,b,d),f(l,t,d),f(l,t,back),f(l,b,back));
  part.quad(f(r,b,back),f(r,t,back),f(r,t,d),f(r,b,d));
  part.quad(f(l,t,back),f(l,t,d),f(r,t,d),f(r,t,back));
  part.quad(f(l,b,d),f(l,b,back),f(r,b,back),f(r,b,d));
}

// Most units share the city's apartment shader. Selected rooms keep a
// real air gap between the outer glass, blind, lit wall and ceiling slot.
function windowBay({ m }: Kit, f: Face, l: number, r: number, b: number, t: number, d: number,
  panes: number, row: number, column: number) {
  const seed = 97*column+row*37+column*row*13+row*row*7;
  const lit = seed%29 < 6;
  if (lit) {
    const blind = (r-l)*(.13+.086*(seed%5));
    const side = seed%2 === 0;
    face(seed%7<4 ? m.amber : m.milk,f,l,r,b,t,d-.237);
    face(m.metal,f,side ? l : r-blind,side ? l+blind : r,b,t,d-.123);
    const edge = side ? l+blind : r-blind, fold = edge+(side ? .09 : -.09);
    const a = Math.min(edge,fold), c = Math.max(edge,fold);
    m.stone.quad(f(c,b,d-.111),f(c,t,d-.111),f(a,t,d-.189),f(a,b,d-.189));
    if (r-l>1.7) {
      const centre = side ? l+blind+.36 : r-blind-.36;
      face(m.dark,f,centre-.091,centre+.091,b+.193,b+.668,d-.067);
    }
    face(m.dark,f,l,r,b,b+.27,d-.108);
    if (seed%3) face(m.glow,f,l+.19,r-.19,t-.206,t-.143,d-.149);
    face(m.guard,f,l,r,b,t,d);
  } else {
    const u = 163+column*7;
    m.pane.quad(f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d),u+panes,41+row,u,42+row);
  }
  for (let i=1; i<panes; i++) {
    const u = l+(r-l)*i/panes;
    face(m.metal,f,u-.032,u+.032,b,t,d+.025);
  }
  face(m.dark,f,l,r,t-.083,t,d+.034);
}

function balcony({ m }: Kit, f: Face, l: number, r: number, floor: number, d: number) {
  const top = floor+.934;
  face(m.guard,f,l,r,floor,top,d);
  face(m.metal,f,l,r,top-.053,top,d+.028);
  m.metal.quad(f(l,top,d-.048),f(l,top,d+.028),f(r,top,d+.028),f(r,top,d-.048));
  for (const u of [l+.026,(l+r)/2,r-.026]) face(m.metal,f,u-.024,u+.024,floor,top,d+.017);
  for (const u of [l,r]) {
    m.guard.quad(f(u,floor,d-.69),f(u,top,d-.69),f(u,top,d),f(u,floor,d));
    m.metal.quad(f(u-.036,top,d-.693),f(u-.036,top,d),f(u+.036,top,d),f(u+.036,top,d-.693));
  }
}

function livingRooms(k: Kit) {
  const { m, south: f, x } = k;
  // Widths digitised from the courtyard view. The left loggia is half
  // the size of the glazed pairs. The right-hand return is bronze.
  const l = -x+1.33, r = 13.57;
  reveal(m.white,f,-x,l,sill-.52,crown+1.45,-1.576,.23);
  reveal(m.white,f,r,r+1.142,sill-.52,crown+1.45,-1.579,.23);
  reveal(m.white,f,l,r,crown-.082,crown+1.45,-1.508,.214);
  reveal(m.white,f,l,r,sill-.51,sill+.738,-1.568,.213);
  reveal(m.metal,f,16.93,17.28,plinth-.06,crown+.384,-1.49,-.062);
  reveal(m.metal,f,14.716,x-.359,crown-.223,crown+.309,-1.486,-.089);
  reveal(m.stone,f,x-.358,x,plinth-.031,crown+.77,-1.5,-.019);
  for (const [a,c] of [[-13.05,-7.8],[-2.26,3.12],[8.53,r]]) {
    const u = (a+c)/2;
    reveal(m.vent,f,u-.566,u+.566,sill,crown,-1.425,-.74);
    for (const v of [u-1.172,u+1.172]) reveal(m.stone,f,v-.123,v+.123,sill,crown,-1.334,-.722);
  }
  for (let i=0; i<24; i++) {
    const y = sill+3*i, top = y+2.777;
    if (i) reveal(m.white,f,l,r,y-.223,y+.377,-1.507,.139);
    const base = y+(i ? .377 : .738);
    // The two deeper sills are the broken white rhythm in the photograph.
    for (const [j,a,b] of [[0,-7.8,-2.26],[1,3.12,8.53]]) {
      if (i) reveal(m.white,f,a,b,y+.356,y+.826,-.221,.148);
      windowBay(k,f,a+.043,b-.043,y+.819,top,-.133,6,i,7+j);
      face(m.metal,f,a,b,y+1.302,y+1.382,-.063);
      for (const v of [a,b]) reveal(m.metal,f,v-.04,v+.04,base,top,-1.17,-.067);
      face(m.guard,f,a,b,y+.836,y+1.36,-.034);
    }
    for (const [j,a,b] of [[0,-13.05,-7.8],[1,-2.26,3.12],[2,8.53,r]]) {
      const u = (a+b)/2;
      for (const sign of [-1,1]) {
        const c = u+sign*1.694;
        windowBay(k,f,c-.759,c+.759,base,top-.15,-.977,2,i,15+3*j+sign);
        face(m.stone,f,c-.793,c+.793,top-.15,top,-.831);
      }
      // Fine slats use the shared louvre material. The wider intermediate
      // blades and opaque AC spandrels survive a view across the river.
      for (const h of [1.06,1.59,2.12]) face(m.metal,f,u-.58,u+.58,y+h,y+h+.066,-.663);
    }
    windowBay(k,f,l+.032,-16.103,base,top,-1.041,2,i,0);
    windowBay(k,f,-16.036,-13.106,base,top,-.608,3,i,2);
    balcony(k,f,-16.071,-13.06,base,.026);
    reveal(m.stone,f,14.715,16.93,y-.18,y+.38,-1.428,-.137);
    windowBay(k,f,14.743,16.9,y+.378,top,-.821,2,i,23);
    balcony(k,f,14.772,16.89,y+.382,-.222);
    windowBay(k,f,17.3,x-.37,y+.332,top,-.763,2,i,24);
    face(m.vent,f,17.28,x-.36,y-.24,y+.353,-.652);
  }
}

// The west end is visible beyond Building 1 when viewing from Xuhui.
// A narrow service recess separates the blank insulated wall from the
// stack of open balconies. Their deep cheeks read even at grazing angles.
function ends(k: Kit) {
  const { m, z, east, west } = k;
  for (const side of [-1,1]) {
    const f = side===1 ? west : east;
    const front = (a: number, b: number): [number,number] => side===1 ? [a,b] : [-b,-a];
    const cut = side===1 ? -.28 : .617;
    const window = front(-5.46, -2.91);
    const slot = front(-1.894,cut-.49);
    const [l,r] = window;
    const joint = cut+1.91;
    reveal(m.white,f,...front(cut,joint),plinth-.054,crown+1.335,-1.528,.076);
    reveal(m.white,f,...front(joint+.187,z-.014),plinth-.054,crown+1.335,-1.528,.076);
    reveal(m.stone,f,...front(joint,joint+.187),plinth-.054,crown+1.314,-1.494,-.129);
    reveal(m.stone,f,...front(-z,-5.46),grade,crown+.795,-1.477,-.021);
    reveal(m.metal,f,...front(-2.91,-2.37),grade,crown+.814,-1.468,.015);
    reveal(m.stone,f,...front(-2.37,-1.894),grade,crown+.828,-1.486,-.213);
    reveal(m.dark,f,...front(cut-.477,cut),grade,crown+.67,-1.422,-.201);
    reveal(m.metal,f,...front(cut,z-.034),grade,plinth-.052,-1.51,-.059);
    for (const u of [3.739,5.585]) {
      face(m.stone,f,side*u-.022,side*u+.022,plinth,crown+1.31,.097);
    }
    // Opaque plinth returns below the insulated panels. Split the wide
    // metal field with the recessed intake and its projecting weather cap.
    face(m.vent,f,...front(1.06,5.51),grade+.514,plinth-.877,-.033);
    for (const u of [1.08,2.544,4.014,5.498]) {
      reveal(m.stone,f,side*u-.048,side*u+.048,grade+.5,plinth-.859,-.083,.044);
    }
    reveal(m.metal,f,...front(.841,5.743),plinth-.902,plinth-.748,-.17,.343);
    for (let i=0; i<27; i++) {
      const y = i<2 ? grade+3.45*i : plinth+3*(i-2);
      const top = y+(i<2 ? 3.45 : 3);
      reveal(m.metal,f,l,r,y-.034,y+.504,-1.516,.064);
      windowBay(k,f,l+.072,r-.072,y+.502,top-.036,-.919,3,i,side===1 ? 31 : 44);
      for (const u of [l+.37,r-.37]) {
        reveal(m.metal,f,u-.072,u+.072,y+.501,top-.031,-1.151,-.667);
      }
      balcony(k,f,l+.047,r-.047,y+.503,-.088);
      windowBay(k,f,slot[0],slot[1],y+.752,top-.14,-.655,1,i,side===1 ? 32 : 45);
      face(m.vent,f,slot[0],slot[1],y-.138,y+.752,-.467);
      reveal(m.stone,f,slot[0],slot[1],y+.679,y+.781,-.729,-.23);
      if (i>2 && i%2===0) {
        face(m.stone,f,...front(joint+.187,z-.013),y-.035,y+.012,.098);
      }
    }
    reveal(m.stone,f,...front(-5.46,-2.91),crown-.048,crown+.819,-1.539,.074);
  }
}

function rear(k: Kit) {
  const { m, north: f, x } = k;
  // The two separate service cores leave a recess in the centre. Vertical
  // grey reveals stay visible between the narrow kitchen and stair windows.
  const walls = [-x,-15.328,-11.41,-8.293,-4.355,0,4.355,8.293,11.41,15.328,x];
  for (let i=0; i<walls.length; i++) {
    const u = walls[i], core = i===3 || i===7;
    const half = core ? .912 : .235;
    reveal(core ? m.stone : m.metal,f,Math.max(-x,u-half),Math.min(x,u+half),
      grade,crown+.337,-1.564,core ? .024 : -.228);
  }
  for (let floor=0; floor<27; floor++) {
    const y = floor<2 ? grade+3.45*floor : plinth+3*(floor-2);
    const top = y+(floor<2 ? 3.45 : 3);
    if (floor>0) reveal(m.stone,f,-x+.083,x-.082,y-.197,y+.333,-1.481,-.161);
    for (let i=0; i<walls.length-1; i++) {
      if (floor===0 && (i===4 || i===5)) continue;
      const l = walls[i]+.314, r = walls[i+1]-.314;
      const core = i===3 || i===6;
      const inset = core ? -.622 : -.948;
      windowBay(k,f,l,r,y+.624,top-.208,inset,core ? 2 : 3,floor,60+i);
      face(core ? m.vent : m.metal,f,l,r,y+.334,y+.629,inset+.131);
      if (!core) face(m.metal,f,l,r,y+1.476,y+1.554,inset+.055);
    }
  }
}

function entrance(k: Kit) {
  const { m, south: f, north, box, x, z } = k;
  box(m.stone,[0,-.154,0],[2*x+.362,.728,2*z+.33]);
  box(m.dark,[0,(grade+crown)/2,0],[2*x-2.775,crown-grade,2*z-2.82]);
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    box(m.dark,[sx*(x-1.321),(grade+crown)/2,sz*(z-1.377)],[.303,crown-grade,.362]);
  }
  // Shadow storey and two-level base are interrupted by the central gate.
  for (let i=0; i<3; i++) {
    const y = grade+i*3.45, top = i===2 ? sill-.52 : y+3.03;
    for (let j=0; j<13; j++) {
      const a = -x+j*(2*x/13), b = a+2*x/13;
      windowBay(k,f,a+.128,b-.124,y+.069,top,-1.01,3,i,88+j);
      reveal(m.metal,f,a-.032,a+.114,y,top,-1.457,-.543);
      if (i===1) face(m.guard,f,a,b,y+.137,y+1.185,-.205);
    }
  }
  reveal(m.white,f,-x,x-.615,plinth-.619,plinth+.381,-1.443,.308);
  reveal(m.metal,f,-x,x-.656,grade+3.004,grade+3.514,-1.449,-.161);
  for (const u of [-x+.61,-6.72,-2.42,x-1.293]) {
    reveal(m.white,f,u-.618,u+.618,grade,plinth-.615,-1.541,.346);
  }
  // Recessed entrance on the north forecourt, reached from Yaohua Road.
  face(m.amber,north,-4.28,4.28,grade,grade+3.24,-1.353);
  for (let j=-3; j<=3; j++) {
    const u = j*1.214;
    reveal(m.metal,north,u-.061,u+.061,grade,grade+3.285,-1.398,-.353);
    if (j<3) face(m.guard,north,u+.061,u+1.148,grade+.1,grade+3.176,-.531);
  }
  reveal(m.metal,north,-4.94,4.94,grade+3.055,grade+3.373,-1.462,2.34);
  for (const u of [-3.31,0,3.31]) {
    box(m.glow,north(u,grade+3.029,1.46),[2.78,.071,.184]);
  }
  for (const u of [-4.431,4.431]) reveal(m.stone,north,u-.181,u+.181,grade,grade+3.058,.721,1.126);
  for (let j=0; j<4; j++) {
    const h = .722-j*.18;
    box(m.stone,north(0,-.524+h/2,.626+j*.786),[11+j*.468,h,.834]);
  }
}

function roof({ m, box, x, z }: Kit) {
  box(m.stone,[0,crown+.147,0],[2*x-.238,.469,2*z-.426]);
  box(m.metal,[0,crown+.487,-z+.476],[2*x-.184,.332,.353]);
  // The low service room is recessed behind the raised white perimeter.
  for (const [u,w,h] of [[-7.8,7.05,2.337],[5.58,9.174,2.719]]) {
    box(m.metal,[u,crown+.36+h/2,-1.166],[w,h,5.192]);
    box(m.stone,[u,crown+.431+h,-1.166],[w+.233,.187,5.387]);
    box(m.vent,[u,crown+.411+h/2,1.517],[w-1.09,h-.682,.241]);
    for (const x of [u-w*.31,u+w*.31]) {
      box(m.stone,[x,crown+1.094,-4.561],[1.391,1.595,1.141]);
      box(m.dark,[x,crown+1.94,-4.561],[1.151,.135,.865]);
    }
  }
  for (const sign of [-1,1]) {
    const u = sign*(x-.696);
    for (let i=-5; i<=5; i++) m.metal.strut([u,crown+.366,i],[u,crown+1.391,i],.071);
    m.metal.strut([u,crown+1.391,-5],[u,crown+1.391,5],.078);
    m.metal.strut([u,crown+.813,-5],[u,crown+.813,5],.048);
    // Short rooftop screen at the back of each lift overrun.
    const x0 = sign*12.16, x1 = sign*16.247;
    for (const t of [-4.963,-1.253]) {
      for (let i=0; i<=4; i++) {
        const x = x0+(x1-x0)*i/4;
        m.metal.strut([x,crown+.36,t],[x,crown+2.68,t],.113);
      }
      m.metal.strut([x0,crown+2.694,t],[x1,crown+2.694,t],.157);
    }
    for (const x of [x0,x1]) {
      m.metal.strut([x,crown+2.694,-4.963],[x,crown+2.694,-1.253],.157);
    }
    box(m.vent,[(x0+x1)/2,crown+1.174,-3.166],[3.44,1.627,2.973]);
  }
}

export const bankR09: ShanghaiSite = {
  key: 'bankR09', ways: [id],
  build(lots,material) {
    const k = jingbin(lots,material);
    entrance(k);
    livingRooms(k);
    ends(k);
    rear(k);
    roof(k);
    return k.group();
  },
};
