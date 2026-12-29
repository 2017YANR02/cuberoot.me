import { CatmullRomCurve3, DoubleSide, Mesh, Vector3 } from 'three';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The hospitality tiers and paired open webs are visible in ECADI's arena
// photographs. Furniture dimensions and rung spacing are estimates in metres.
// https://www.thepaper.cn/newsDetail_forward_27463710
// https://www.chinasmcc.com/scg_js_gsxw/2024-03-01/Detail_235128.htm
const way = 1341490851;

// The existing central chords sit on alternate and intermediate stations
// of bankG09's roof. Include the neighbouring controls at the ends to keep
// the intermediate supports on the original centripetal spline.
type Hinge = [x: number, z: number, backX: number, backZ: number, level: number];
const publicHinges: Hinge[] = [
  [-61.5,4.8,-66,29.3,14.7],
  [-52.5,7.3,-60.5,36.8,14.8], [-44.5,13.8,-52.5,47,15],
  [-32.3,30.3,-41.3,56.8,15], [-24.3,36,-27.5,62.3,15],
  [-15.5,38.5,-10.3,64.3,15], [-6.3,37,8.5,60.3,15],
  [5,30.3,29.3,48.3,15], [20.5,19.5,42,34.8,15],
  [26.5,13,52.3,19.8,15], [30,3.3,56.5,7,15],
  [29.5,-5.3,55.8,-7.3,15], [25,-14.3,51.8,-18.8,15],
  [17.3,-24.3,44.5,-28.5,14.9], [11.5,-36.5,40.8,-34.8,14.8],
  [12,-44.3,41,-41.8,14.6],
];
const boxHinges: Hinge[] = [
  [-70.6,8.2,-71,5.8,13.6], [-60,5.6,-67.5,-7.8,13.8],
  [-51.3,7.6,-62,-21.3,13.9], [-37.3,.5,-51.5,-34.5,14],
  [-23.3,-6.8,-36.3,-46.8,14.1], [-8.5,-17.8,-16.3,-55.3,14.1],
  [1.5,-26.8,.8,-57.3,14], [12,-36.5,12,-56.5,13.8],
];

function rib([x,z,bx,bz,h]: Hinge, fall: number) {
  const dx = bx-x, dz = bz-z, length = Math.hypot(dx,dz);
  const slope = (fall*.58 + .48*Math.sin(.58*Math.PI) + 2.12 - .55)/.58;
  // The 190 mm chord is square in its own plane, inclined along this axis.
  const under = .55 + .095*Math.hypot(1,slope/length);
  const edge = (t: number, width: number, drop=0): Vec3 => {
    const v = .055 + .277*t, w = width/length;
    return [x + v*dx - w*dz, h - under - slope*v - drop, z + v*dz + w*dx];
  };
  const lip = (t: number, side: number, drop=0) => edge(t,side*(1.32+.42*t),.21+drop);
  const keel = (t: number, drop=0, offset=0) => edge(t,offset,.68 + .66*t + drop);
  const skin = (t: number) => edge(t,0);
  return { lip, keel, skin };
}

function roofWeb(controls: Hinge[], vip: boolean, metal: Members, shade: Members, light: Members) {
  const nose = new CatmullRomCurve3(controls.map(([x,z,,,y]) => new Vector3(x,y,z)));
  const back = new CatmullRomCurve3(controls.map(([,,x,z,y]) => new Vector3(x,y,z)));
  const sideToNext = vip ? 1 : -1;
  let last: ReturnType<typeof rib> | undefined;
  // The first half-span of the lower roof closes against the curved glass.
  for (let i=vip ? 4 : 2; i<=(vip ? 12 : 27); i++) {
    const fraction = i/(2*(controls.length-1));
    const a = nose.getPoint(fraction), b = back.getPoint(fraction);
    // The two curves have independent knot spacing even at equal levels.
    const fall = (vip ? .85 : 1.52) + a.y - b.y;
    const current = rib([a.x,a.z,b.x,b.z,a.y],fall);
    const { lip, keel, skin } = current;
    for (const side of [-1,1]) {
      metal.quad(lip(0,side),lip(1,side),lip(1,side,.14),lip(0,side,.14));
    }
    for (let j=0; j<8; j++) {
      const lo = j*.14, hi = lo+.017;
      for (const side of [-1,1]) {
        metal.quad(lip(lo,side,.14),lip(hi,side,.14),keel(hi),keel(lo));
      }
      if (last) {
        metal.quad(last.lip(lo,sideToNext,.14),last.lip(hi,sideToNext,.14),
          lip(hi,-sideToNext,.14),lip(lo,-sideToNext,.14));
      }
    }
    metal.quad(keel(0),keel(1),keel(1,.14),keel(0,.14));
    for (const lo of [.14,.56,.98]) {
      const hi = lo+.017;
      metal.quad(skin(lo),skin(hi),keel(hi),keel(lo));
    }
    last = current;
    if (i%2) continue;
    // Recessed reflectors in pairs, facing into the arena.
    for (const lo of [.59,.67]) {
      const hi = lo+.062;
      const lamp = (t: number, side: number, depth: number) => keel(t,.14+depth,side*.26);
      for (const side of [-1,1]) {
        shade.quad(lamp(lo,side,0),lamp(hi,side,0),lamp(hi,side,.14),lamp(lo,side,.14));
      }
      shade.quad(lamp(lo,-1,0),lamp(lo,1,0),lamp(hi,1,0),lamp(hi,-1,0));
      light.quad(lamp(lo,-1,.14),lamp(hi,-1,.14),lamp(hi,1,.14),lamp(lo,1,.14));
    }
  }
}

const tilt = 35*Math.PI/180, c = Math.cos(tilt), s = Math.sin(tilt);
const arena = (u: number, v: number, h: number): Vec3 => [-7 + c*u + s*v, h, 5 - s*u + c*v];

function hospitality(white: Members, blue: Members) {
  // Same 90 x 60 m ring and skew as the original six balcony tiers. Leave
  // the aisles open and trim the end tables to the rounded gallery wall.
  const bay = 86/6, pitch = (bay-1.26)/3, radius = pitch*.465;
  for (let row=0; row<6; row++) {
    const v = 30.62 + 1.52*row, h = 1.31 + .79*row;
    const extent = 51*(1 - ((v+.74)/39)**3.15)**(1/3.15);
    for (let i=0; i<6; i++) for (let j=0; j<3; j++) {
      const mid = (i-2.5)*bay + (j-1)*pitch;
      if (Math.abs(mid)+radius > extent-.3) continue;
      const point = (t: number, depth: number, up: number) => arena(mid+radius*t,-v-depth,h+up);
      const edge = (t: number, height: number) => point(t,.59-.91*Math.sqrt(1-t*t),height);
      const foot = point(0,.09,0), back = point(0,.59,.77);
      let top = edge(-1,.77), lip = edge(-1,.655);
      for (const t of [-.84,-.43,0,.43,.84,1]) {
        const next = edge(t,.77), lower = edge(t,.655);
        white.triangle(back,top,next);
        white.quad(top,lip,lower,next);
        blue.triangle(lip,foot,lower);
        top = next;
        lip = lower;
      }
      for (const s of [-1,1]) blue.triangle(edge(s,.655),foot,point(s*.78,.4,0));
    }
  }
}

// Divide the tall end panes between the original eight mullion bays. Leave
// the doors, their threshold and the gardener's roof path unobstructed.
function gardenEnds(trim: Members, steel: Members, light: Members) {
  for (const east of [true,false]) {
    const width = east ? 39 : 17, pitch = .79*width/8;
    const at = (u: number, y: number, out=0): Vec3 => east
      ? [106.8+out,y,-51+u] : [-85+u,y,68+out];
    const top = east ? 8.03 : 7.26, sill = 4.025, half = (top+sill)/2;
    // Return the projecting sandstone folds at the end of the wing.
    // The first 110 mm of the reveal belongs to the corner mullion.
    const end = width*.88, start = end+.11;
    for (const y of [4.18,top]) {
      const heel = y-.55+.55*.11/(width*.08);
      trim.quad(at(start,heel),at(width*.96,y),at(width*.91,y+.86),at(start,y+.86));
    }
    steel.quad(at(width*.14,top),at(end,top),at(end,top+.12),at(width*.14,top+.12));
    for (let i=east ? 0 : 1; i<8; i++) {
      const a = width*.09 + i*pitch, mid = a+pitch*.5;
      const fold = (side: number, y: number) => at(mid+side*.052,y,side ? 0 : .217);
      for (const side of [-1,1]) {
        (side<0 ? trim : steel).quad(fold(side,sill),fold(0,sill),fold(0,top),fold(side,top));
        const u = mid+side*(pitch*.5-.11), v = mid+side*.052;
        trim.quad(at(u,half,0),at(v,half,0),at(v,half,.109),at(u,half,.109));
        trim.quad(at(u,half,.109),at(v,half,.109),at(v,half-.087,.109),at(u,half-.087,.109));
        const [p,q] = (side>0)===east ? [v,u] : [u,v];
        light.quad(at(p,half-.087,.109),at(q,half-.087,.109),at(q,half-.087),at(p,half-.087));
      }
    }
  }
}

// Rest a slim handrail on the existing folded sandstone balcony. Follow
// the same 72 chords on the inside, where the box transom returns into
// the 230 mm square columns. Both spans remain open between uprights.
function galleries(steel: Members, trim: Members) {
  const at = (i: number, r: number, y: number): Vec3 => {
    const a = Math.PI*i/36, u = Math.cos(a), v = Math.sin(a);
    const k = (Math.abs(u)**3.15+Math.abs(v)**3.15)**(-1/3.15);
    return arena((32+r)*u*k,(20+r)*v*k,y);
  };
  for (let i=0; i<72; i++) {
    const edge = (j: number, y: number) => at(j,25.57,y);
    const rail = (j: number, y: number) => at(j,18.74,y);
    // The lower roof's diagonal braces close these service bays.
    if (i<47 || i>=55) {
      steel.quad(edge(i,11.19),edge(i,11.27),edge(i+1,11.27),edge(i+1,11.19));
      steel.quad(edge(i,11.27),at(i,25.68,11.27),at(i+1,25.68,11.27),edge(i+1,11.27));
    }
    if (i<=47 || i>=55) {
      trim.quad(edge(i,10.21),edge(i,11.19),at(i,25.68,11.19),at(i,25.68,10.21));
    }
    trim.quad(rail(i,7.63),rail(i,7.86),rail(i+1,7.86),rail(i+1,7.63));
    steel.quad(rail(i,7.63),at(i,18.58,7.63),at(i+1,18.58,7.63),rail(i+1,7.63));
    if (i%2===0) {
      const [x,,z] = at(i,19,0), [u,,v] = rail(i,0);
      const inner = 19 - .26*.115/Math.max(Math.abs(x-u),Math.abs(z-v));
      trim.quad(rail(i,7.63),rail(i,7.86),at(i,inner,7.86),at(i,inner,7.63));
    }
  }
}

export const expoJussDetails: ShanghaiSite = {
  key: 'expoJussDetails', ways: [], requires: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('Juss arena', [-2696,8553], lots, material);
    const batch = (name: string, rgb: number, metal: number, rough: number, illumination: number) => {
      const m = finish(name,rgb,metal,rough,illumination);
      m.side = DoubleSide;
      return new Members(g,m);
    };
    const white = batch('Hospitality tables',0xe9e9e2,.08,.59,.29);
    const trim = batch('Folded supports and housings',0x516580,.34,.46,.095);
    const steel = batch('Tapered truss webs',0xcad1d6,.36,.44,.17);
    const light = batch('Shielded downlights',0xffeed6,.05,.35,1.52);
    hospitality(white,trim);
    roofWeb(publicHinges,false,steel,trim,light);
    roofWeb(boxHinges,true,steel,trim,light);
    gardenEnds(trim,steel,light);
    galleries(steel,trim);
    for (const m of [white,trim,steel,light]) m.flush();
    const result = group();
    const [,a,,b] = outline(way);
    const angle = Math.atan2(a[1]-b[1],b[0]-a[0]);
    for (const mesh of result.children) if (mesh instanceof Mesh) {
      mesh.geometry.rotateY(angle);
      mesh.castShadow = mesh.material !== light.material;
    }
    return result;
  },
};
