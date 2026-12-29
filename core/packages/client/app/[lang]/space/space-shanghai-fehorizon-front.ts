import { DoubleSide, Mesh } from 'three';
import { block, front, length, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// FEHORIZON's river and atrium views show the cable wall, brass fretwork
// above the portals and the warm rear loggias. Profiles are estimates in
// metres inside the existing bankG01 bays. Keep both the court and the net.
// https://www.fehorizon.com/whhj.jhtml
// https://360panorama.fehorizon.com/
const way = 862247017;
const sides = [-1,1] as const;
type Finishes = { brass: Members; pale: Members; deep: Members; lamp: Members };

// Return the cable wall into the stone. Its upper cable and exposed buttons
// project to opposite sides of the glass at 47.12 m.
function frame(f: Face, half: number, {brass,pale,deep,lamp}: Finishes) {
  const net = half-.61;
  for (const s of sides) {
    const jamb = (u: number, h: number, d: number) => f(s*(net+u),h,d-2.84);
    const fold = (m: Members, a: number, b: number, c: number, d: number) =>
      m.quad(jamb(a,.24,b),jamb(a,47.62,b),jamb(c,47.62,d),jamb(c,.24,d));
    fold(deep,0,0,.125,.15);
    fold(brass,.125,.15,.226,.33);
    fold(pale,.226,.33,.397,.266);
    fold(deep,.397,.266,.558,-.045);
  }
  const head = (m: Members, a: number, b: number, c: number, d: number) =>
    m.quad(f(-net,a,b),f(-net,c,d),f(net,c,d),f(net,a,b));
  head(deep,47.12,-2.84,47.225,-2.84);
  head(brass,47.225,-2.84,47.385,-2.51);
  head(pale,47.385,-2.51,47.62,-2.51);
  // Return across the underside of the existing lintel, behind the glass.
  for (let i=-4; i<4; i++) {
    const a = i*net/4+.16, b = (i+1)*net/4-.16;
    lamp.quad(f(a,47.62,-4.39),f(b,47.62,-4.39),f(b,47.43,-4.09),f(a,47.43,-4.09));
  }
}

function loggias(f: Face, half: number, rear: number, {brass,pale,deep,lamp}: Finishes) {
  const step = half/3;
  const at: Face = (x,y,d=0) => f(x,y,d-rear);
  // The outside piers are buried in the two flanking elevations.
  for (let i=-2; i<=2; i++) {
    const x = i*step;
    for (const s of sides) {
      const a = x+s*.22, b = x+s*.41;
      pale.quad(at(a,7.03),at(a,49),at(b,49,.115),at(b,7.03,.115));
      brass.quad(at(b,7.03,.115),at(b,49,.115),at(b,49),at(b,7.03));
    }
  }
  for (let i=-3; i<3; i++) for (let row=1; row<9; row++) {
    const a = i*step+.41, b = (i+1)*step-.41;
    const previous = 9.94-.62+4.28*(row-1);
    const h = previous+4.28-.43;
    const fold = (m: Members, y: number, d: number, v: number, z: number) =>
      m.quad(at(a,v,z),at(b,v,z),at(b,y,d),at(a,y,d));
    fold(deep,h,-.07,h-.11,.12);
    fold(lamp,h-.11,.12,h-.56,-.11);
    fold(pale,h-.56,-.11,h,-.65);
    // Slender uprights between the existing glass and the bronze rail.
    for (const t of [.27,.73]) {
      const x = a + t*(b-a);
      brass.quad(at(x-.035,previous+.43,-.714),at(x+.035,previous+.43,-.714),
        at(x+.035,previous+1.39,-.82),at(x-.035,previous+1.39,-.82));
    }
  }
}

function atriumReturns(f: Face, half: number, depth: number, {pale,brass,lamp}: Finishes) {
  // Short returns inside the atrium pick up the warm ceiling light. Stop
  // at the two bays interrupted by the dark bank of lift shafts.
  const bay = depth/9;
  for (const s of sides) {
    const wall: Face = (u,h,d=0) => f(s*(half-d),h,-u);
    for (const i of [1,2,5,6,7,8]) {
      const front = (i+.1515)*bay, back = (i+.8485)*bay;
      const [left,right] = s>0 ? [back,front] : [front,back];
      for (let j=0; j<9; j++) {
        const low = 9.94+j*4.28;
        const high = low+2.94;
        const cheek = (m: Members, u: number, d: number, x: number, z: number) =>
          m.quad(wall(u,low,d),wall(u,high,d),wall(x,high,z),wall(x,low,z));
        cheek(pale,back,0,back-.089,.146);
        cheek(brass,back-.089,.146,back-.031,.188);
        const head = (m: Members, h: number, d: number, y: number, z: number) =>
          m.quad(wall(left,h,d),wall(right,h,d),wall(right,y,z),wall(left,y,z));
        head(lamp,high,-.1,high-.178,-.017);
        head(pale,high-.178,-.017,high,0);
      }
    }
    for (const side of sides) {
      const end = depth/2-2.1+side*3.515;
      const floor = .24+.007, roof = 49.11-.105;
      const rim = (m: Members,u: number,d: number,x: number,z: number) =>
        m.quad(wall(end+side*u,floor,d),wall(end+side*u,roof,d),
          wall(end+side*x,roof,z),wall(end+side*x,floor,z));
      rim(brass,0,.855,.156,1.014);
      rim(pale,.156,1.014,.296,.89);
      rim(lamp,.296,.89,0,.601);
    }
  }
}

// Fold the soffit into each clear bay of the glazed rain canopy. Preserve
// the two column heads and the full grid of primary and secondary beams.
function porch(f: Face, {brass,pale,deep,lamp}: Finishes) {
  const canopy: Face = (u,h,d=0) => f(u,h,d-2.84);
  for (let i=-4; i<4; i++) for (let j=0; j<6; j++) {
    const cap = i===-3 || i===2;
    const l = i*1.96+.049, r = (i+1)*1.96-.049;
    const a = j===0 ? .57 : cap && j===5 ? 11.185 : .275+2.08*j;
    const b = cap && j===4 ? 10.355 : .085+2.08*(j+1);
    const left = canopy(l,5.22,a), right = canopy(r,5.22,a);
    const frontL = canopy(l,5.22,b), frontR = canopy(r,5.22,b);
    const p = canopy(l+.31,4.977,a+.26), q = canopy(r-.31,4.977,a+.26);
    const t = canopy(l+.31,4.977,b-.26), u = canopy(r-.31,4.977,b-.26);
    pale.quad(left,right,q,p);
    pale.quad(frontR,frontL,t,u);
    deep.quad(left,p,t,frontL);
    deep.quad(right,frontR,u,q);
    brass.quad(t,u,canopy(r-.31,4.924,b-.26),canopy(l+.31,4.924,b-.26));
  }
  const lip = (m: Members, y: number, d: number, h: number, z: number) =>
    m.quad(canopy(-8.85,y,d),canopy(-8.85,h,z),canopy(8.85,h,z),canopy(8.85,y,d));
  lip(brass,5.29,12.755,5.405,12.917);
  lip(deep,5.405,12.917,5.012,12.917);
  lip(pale,5.012,12.917,4.94,12.837);
  lip(brass,4.94,12.837,4.95,12.755);
  // The lamp slots at the column caps are recessed behind the drip edge.
  for (const s of sides) {
    const x = s*5.34;
    for (const side of sides) {
      const u = x+side*.385;
      brass.quad(canopy(u,.284,11.185),canopy(u,4.86,11.185),
        canopy(u-side*.069,4.86,11.278),canopy(u-side*.069,.284,11.278));
    }
    lamp.quad(canopy(x-.315,4.86,11.185),canopy(x+.315,4.86,11.185),
      canopy(x+.315,4.73,11.273),canopy(x-.315,4.73,11.273));
  }
}

function colonnade(f: Face, half: number, pitch: number, {pale,brass,deep,lamp}: Finishes) {
  // Each street pier has a narrow chamfer behind its forward arris. Light
  // is confined to the recessed return, leaving the white faces unbroken.
  for (const s of sides) for (let i=0; i<8; i++) {
    const center = s*(half+(i+.5)*pitch);
    const edge = pitch*(1-.303)/2;
    for (const side of sides) {
      if ((i===0 && side===-s) || (i===7 && side===s)) continue;
      const at = (x: number,h: number,z: number) => f(center+side*(edge-x),h,z);
      const fold = (m: Members,x: number,z: number,u: number,v: number) =>
        m.quad(at(x,.65,z),at(x,8.82,z),at(u,8.82,v),at(u,.65,v));
      fold(pale,0,-.025,.104,-.17);
      fold(lamp,.104,-.17,.104,-.345);
      fold(brass,.104,-.345,0,-.493);
    }
    // The side colonnade turns across the last bay. The atrium return
    // shortens the first opening by the depth of its corner pier.
    if (i===7) continue;
    const span = i===0 ? pitch*.5-1.22-.09 : edge*.83;
    const ceiling = (m: Members,y: number,z: number,h: number,d: number) =>
      m.quad(f(center-span,y,z),f(center+span,y,z),f(center+span,h,d),f(center-span,h,d));
    ceiling(deep,8.82,-.71,8.65,-.71);
    ceiling(lamp,8.65,-.71,8.82,-.18);
  }
}

// An open right-angle fret turns back on itself between the brass stiles.
// Each strip terminates at its neighbour, keeping the glazing visible.
function grille(at: Face, half: number, {brass,pale,deep}: Finishes) {
  const lo = 4.48, hi = 8.13;
  for (const side of sides) {
    const x = half*side;
    deep.quad(at(x,lo),at(x,hi),at(x,hi,.15),at(x,lo,.15));
  }
  const strip = (m: Members, a: number, b: number, c: number, d: number) =>
    m.quad(at(a,c,.15),at(a,d,.15),at(b,d,.15),at(b,c,.15));
  const dx = half-.11, dy = (hi-lo-.12)/3;
  for (const side of sides) strip(brass,side*dx,side*half,lo,hi);
  strip(pale,-dx,dx,lo,lo+.06);
  strip(pale,-dx,dx,hi-.06,hi);
  for (let row=0; row<3; row++) {
    const y = lo+.06+row*dy;
    for (const side of sides) {
      const bar = (a: number, b: number, bottom: number, top: number) =>
        strip(brass,side*dx*a,side*dx*b,y+dy*bottom,y+dy*top);
      bar(0,1,0,.062);
      bar(0,.043,.062,1);
      bar(.043,.82,.772,.827);
      bar(.774,.82,.254,.772);
      bar(.24,.774,.254,.309);
      bar(.24,.286,.309,.593);
      bar(.286,.604,.538,.593);
    }
  }
}

function portals(f: Face, half: number, depth: number, finishes: Finishes) {
  const {brass,deep,lamp} = finishes;
  const bay = depth/9;
  for (const s of sides) {
    const wall: Face = (u,h,d=0) => f(s*(half-d),h,-u);
    for (const i of [1,2]) {
      const center = (i+.5)*bay;
      grille((u,y,d=0) => wall(center+u,y,d),bay*.35,finishes);
    }
    const [a,b] = s>0 ? [3*bay+.13,bay-.13] : [bay-.13,3*bay+.13];
    const lintel = (m: Members, y: number, d: number, h: number, v: number) =>
      m.quad(wall(a,y,d),wall(a,h,v),wall(b,h,v),wall(b,y,d));
    lintel(brass,4.48,0,4.48,.75);
    lintel(deep,4.48,.75,4.16,.75);
    lintel(brass,4.16,.75,4.16,.63);
    lintel(lamp,4.16,.63,4.28,.38);
    lintel(deep,4.28,.38,4.28,0);
  }
}

export const fehorizonFrontDetails: ShanghaiSite = {
  key: 'fehorizonFrontDetails', ways: [], requires: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('FEHORIZON atrium',[-3150,8806],lots,material);
    const plan = outline(way);
    const north = plan.reduce((a,b) => a[0]<b[0] ? a : b);
    const south = plan.reduce((a,b) => a[1]>b[1] ? a : b);
    const width = length(north,south);
    const gallery = .65*length(north,plan.reduce((a,b) => a[1]<b[1] ? a : b));
    const half = width*3/22, f = front(south,north);
    const batch = (name: string, rgb: number, metal: number, rough: number, light: number) => {
      const m = finish(name,rgb,metal,rough,light);
      m.side = DoubleSide;
      return new Members(g,m);
    };
    const kit = {
      brass: batch('Brass screens and guides',0xb78b58,.53,.34,.31),
      pale: batch('Champagne reveals',0xe8d6ae,.24,.44,.63),
      deep: batch('Recessed trims',0x434849,.42,.43,.09),
      lamp: batch('Indirect cove strips',0xffd48e,.06,.42,1.52),
    };
    frame(f,half,kit);
    loggias(f,half,gallery,kit);
    atriumReturns(f,half,gallery,kit);
    portals(f,half,gallery,kit);
    porch(f,kit);
    colonnade(f,half,width/22,kit);
    for (const m of Object.values(kit)) m.flush();
    const result = group();
    for (const mesh of result.children) if (mesh instanceof Mesh && mesh.material===kit.lamp.material) {
      mesh.castShadow = false;
    }
    return result;
  },
};
