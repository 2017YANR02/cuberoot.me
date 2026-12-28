import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { Plan, Point } from './space-shanghai-block';
import { belly, booths, firstFlight, hall, landing, loft, rect, salons, trackHeight, type Terminal } from './space-shanghai-bund-terminal-kit';

type Section = [height: number, west: number, east: number, breadth: number];
const sections: Section[] = [
  [belly, -37.7, 37.6, .861], [11.04, -39.52, 39.24, .931],
  [11.85, -40.66, 40.5, .979], [12.51, -41, 41, 1],
  [hall, -41, 41, 1], [15.6, -41, 41, 1],
  [salons, -40.15, 39.96, .976], [19.64, -39.05, 37.4, .932],
  [21.25, -37.42, 33.16, .857], [loft, -36.19, 29.63, .808],
  [23.74, -33.62, 23.77, .712], [25.13, -30.93, 16.51, .598],
  [26.31, -28.07, 8.65, .47], [27.2, -24.79, .48, .335],
  [27.86, -21.41, -6.2, .188], [28.21, -17.9, -12.31, .066],
];
const bays = 96;
const xyz = ([x,z]: Point, y: number): Vec3 => [x,y,z];

function frames(outline: Plan) {
  // Set the first bay on the broad southwest shoulder. Running around the
  // glass from west to east gives independent ribs at almost equal pitch.
  const start = outline.reduce((best, [x,z], i) =>
    Math.hypot(x+33,z-11)<Math.hypot(outline[best][0]+33,outline[best][1]-11) ? i : best, 0);
  const ordered = [...outline.slice(start), ...outline.slice(0,start)];
  if (ordered[1][0]<ordered[0][0]) ordered.push(...ordered.splice(1).reverse());
  const curve = new THREE.CatmullRomCurve3(ordered.map(([x,z]) => new THREE.Vector3(x,0,z)), true);
  curve.arcLengthDivisions = 960;
  const samples = curve.getSpacedPoints(bays).slice(0,bays);
  const normalize = (numbers: number[], size: number) => {
    const lo = Math.min(...numbers), hi = Math.max(...numbers);
    return (v: number) => size*((v-lo)/(hi-lo)-.5);
  };
  const u = normalize(samples.map(p=>p.x),82), v = normalize(samples.map(p=>p.z),31);
  // The meridian tightens at the west end, then runs down to a much lower
  // nose at the east. At the galleries hold the middle bays nearly plumb.
  return sections.map(([,west,east,breadth]) => samples.map<Point>(p => {
    const x = u(p.x), t = (x+41)/82;
    // Blend gently into a short, level ridge. The pitch stays positive
    // even at the narrow nose, so none of the last few panels fold back.
    const taper = 1 + 2*(1-Math.max(west+41,41-east)/54)**3;
    const lean = (west+41)*(1-t)**taper - (41-east)*t**taper;
    const center = (-.096*x-1.18)*breadth;
    return [x+lean, v(p.z)*breadth + center*(1-breadth)];
  }));
}

function underside(k: Terminal, outline: Plan) {
  const { m, slab, rod } = k;
  const slot = rect(landing-.16,-10.26,-2.35,2.35);
  slab(outline, belly+.143, .143, m.under, [slot]);
  // Cut the luminous grid at the real hole for the glazed incline. A row
  // behind the glass can otherwise cross the rider at the upper landing.
  for (const across of [false,true]) {
    const line = (u: number, z: number, dy: number): Vec3 =>
      across ? [z,belly-dy,u] : [u,belly-dy,z];
    const z = across ? 0 : 1, x = 1-z;
    const pitch = across ? 1.93 : 2.01;
    for (let j = -19; j <= 19; j++) {
      const u = pitch*j;
      const cuts: number[] = [];
      for (const ring of [outline,slot]) {
        ring.forEach((a,i) => {
          const b = ring[(i+1)%ring.length];
          if ((a[x]>u)===(b[x]>u)) return;
          cuts.push(a[z]+(b[z]-a[z])*(u-a[x])/(b[x]-a[x]));
        });
      }
      cuts.sort((a,b) => a-b);
      for (let i = 1; i < cuts.length; i+=2) {
        const a = cuts[i-1], b = cuts[i], d = across ? .046 : .031;
        rod(line(u,a,d),line(u,b,d),.091,m.gasket);
        if (across && j%3===0 && b-a>5)
          rod(line(u+.141,a+.9,.02),line(u+.141,b-.9,.02),.077,m.cool);
      }
    }
  }
  for (let i=0; i<slot.length; i++) {
    const a=slot[i], b=slot[(i+1)%slot.length];
    k.wall(a,b,belly,hall-belly-.32,m.steel,.09);
  }
}

// The eight apertures are open loggias, recessed behind the main grid.
// The low glass barriers, carved soffits and sliding screens are separate.
function loggia(k: Terminal, rings: Plan[], i: number) {
  const { m, rail, batch, rod, pane } = k;
  const low = rings[6], top = rings[8], h = sections[8][0];
  const door = (j: number): Point => [low[j][0],low[j][1]-3.32];
  const ceiling = batch(m.ivory);
  for (let j=i; j<i+3; j++) {
    const a = low[j], b = low[j+1], c = door(j), d = door(j+1);
    rail(xyz(a,salons),xyz(b,salons),m.silver,1.121,2.3);
    ceiling.quad(xyz(c,h),xyz(d,h),xyz(top[j+1],h),xyz(top[j],h));
    if (j!==i+1) pane(c,d,salons,h-salons);
    rod(xyz(c,h-.125),xyz(d,h-.125),.136,m.walnut);
    rod(xyz(c,h-.216),xyz(d,h-.216),.043,m.lamp);
    rod(xyz(c,salons),xyz(c,h),.071,m.dark);
  }
  rod(xyz(door(i+3),salons),xyz(door(i+3),h),.071,m.dark);
  for (const end of [i,i+3]) {
    const back = door(end);
    for (let row=6; row<8; row++) {
      const y = sections[row][0], y1 = sections[row+1][0];
      const a = xyz(rings[row][end],y), b = xyz(rings[row+1][end],y1);
      batch(m.glass).quad(a,b,xyz(back,y1),xyz(back,y));
      rod(a,b,.131,m.silver);
    }
    rod(xyz(back,h),xyz(top[end],h),.148,m.silver);
    rod(xyz(back,salons+.072),xyz(low[end],salons+.072),.11,m.silver);
  }
  const l = door(i), r = door(i+3);
  return { left: l, right: r, x: (l[0]+r[0])/2, z: (l[1]+r[1])/2 };
}
export type Loggia = ReturnType<typeof loggia>;

export function terminalShell(k: Terminal) {
  const { m, batch, rod, slab } = k;
  const rings = frames(k.outline);
  for (let j=0; j<rings.length; j++) {
    const y = sections[j][0];
    const at = (i: number) => xyz(rings[j][i], y);
    const above = (i: number) => xyz(rings[j+1][i],sections[j+1][0]);
    for (let i=0; i<bays; i++) {
      const next = (i+1)%bays;
      const a = at(i), b = at(next);
      const terrace = i<32 && i%4<3;
      if (j!==7 || !terrace) {
        rod(a,b,j===3 || j===6 ? .145 : j>11 ? .063 : .085,m.gasket);
      }
      if (j===rings.length-1) continue;
      if ((j===6 || j===7) && terrace) continue;
      const c = above(next), d = above(i);
      const sheet = j<2 ? m.under : j<4 ? m.gasket
        : j>=11 || j===10 && (i<2 || i>35) ? m.cap : m.skin;
      // One UV unit per panel for the existing fritted, reflective glass.
      batch(sheet).quad(b,c,d,a,i+1,j,i,j+1);
      if (j===6 || j===7) {
        if (i<32) continue;
      }
      if (j<12 || i%2===0) rod(a,d,j===3 ? .042 : j>10 ? .071 : .101,m.gasket);
      if (j>=8 && j<=12 && i%4===0) {
        rod([a[0],a[1]-.145,a[2]], [d[0],d[1]-.145,d[2]], .182,m.steel,8);
      }
    }
  }
  // Close the narrow crown with a triangulated blue-aluminium cover.
  slab(rings.at(-1)!,sections.at(-1)![0]+.01,.073,m.cap);
  // Connect the meridional ribs to a continuous inner ring. Cantilever
  // the pendant track from the truss nodes above the window tables.
  batch(m.steel).chain(rings[13].map(p=>xyz(p,sections[13][0]-.145)),.176,4,true);
  batch(m.lamp).chain(rings[13].map(p=>xyz(p,sections[13][0]-.236)),.045,4,true);
  batch(m.gold).chain(booths.map(p=>xyz(p,trackHeight)),.082);
  for (const [j,p] of booths.entries()) {
    const bay = [0,4,8,12,20,28,32][j];
    rod(xyz(p,trackHeight),xyz(rings[12][bay],sections[12][0]-.145),.055,m.steel);
  }
  underside(k, rings[0]);
  // Tree columns inside the bubble carry the short top deck and branch
  // out to the actual nodes of the steel net under the blue glass.
  for (const [x,z,left,right] of [
    [-25.56,-2.57,84,92],[-13.68,-2.55,72,8],[-2.8,-2.488,56,28],
  ]) {
    const fork: Vec3 = [x,loft+2.452,z];
    rod([x,hall,z],fork,.344,m.steel,12);
    for (const i of [left,right]) rod(fork,xyz(rings[12][i],sections[12][0]-.136),.199,m.steel,8);
  }
  const well = rect(landing-.004,-10.31,-2.33,2.33);
  slab(rings[4].map(([x,z])=>[x*.996,z*.996]),hall,.342,m.marble,[well]);
  const { x, run, z } = firstFlight;
  slab(rings[6],salons,.345,m.wood,[rect(x-.05,x+run+.004,z-1.31,z+1.31)]);
  return Array.from({length:8},(_,i) => loggia(k,rings,4*i));
}
