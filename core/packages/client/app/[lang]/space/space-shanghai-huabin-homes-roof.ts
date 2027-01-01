import { front, sides, type Face, type Plan } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { huabinCore, huabinRear, huabinRoofThickness, type huabinPlan, type HuabinHouse, type HuabinSpan } from './space-shanghai-huabin-homes-plan';
import { gardenStairs, slabHalf, slabRim, slabShift } from './space-shanghai-huabin-homes-slabs';
import { huabinPier, huabinReturns } from './space-shanghai-huabin-homes-windows';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

type Finishes = Record<'chalk' | 'clay' | 'sand' | 'roof' | 'zinc' | 'rail' | 'grille' | 'shade', Members>;
type Roof = {
  at: Face; ring: Plan; plan: ReturnType<typeof huabinPlan>;
  base: number; top: number; old: boolean; detail: boolean;
};

// The blue waterproofing turns up at the inner toe of the parapets.
// Keep joints inside both wall lines where they hit a re-entrant corner.
function joints(house: HuabinHouse, m: Finishes, { plan, ring, at, base, top, old, detail }: Roof) {
  const seam = old || house.kind === 'point' ? m.shade : m.rail;
  // Overlap the wall head as well as the roof. The narrow slab sides
  // disappear from the distant mesh and would otherwise leave a gap.
  const lip = old ? .6845 : .996;
  // Mitre the wall, coping, and membrane on the same 45 degree lines.
  // The inside of each strip gets longer at re-entrant corners.
  const inset = ring.map(([x, z], i) => {
    const [a, b] = ring[(i + ring.length - 1) % ring.length];
    const [c, d] = ring[(i + 1) % ring.length];
    return (x - a) * (d - z) < (z - b) * (c - x);
  });
  sides(ring, (a, b, i, span) => {
    const f = front(a, b);
    const start = inset[i], end = inset[(i + 1) % ring.length];
    const left = (d: number) => span / 2 + (start ? d : -d);
    const right = (d: number) => span / 2 + (end ? d : -d);
    const l = (d: number, h: number) => f(-right(d), top + h, -d);
    const r = (d: number, h: number) => f(left(d), top + h, -d);
    const edge = detail ? m.zinc : m.chalk;
    const outer = detail ? -.0325 : -.012, back = detail ? .2245 : .204;
    const lo = detail ? lip - .0015 : -huabinRoofThickness - .014, hi = detail ? lip + .0645 : lip;
    edge.quad(l(outer, lo), r(outer, lo), r(outer, hi), l(outer, hi));
    edge.quad(r(back, lo), l(back, lo), l(back, hi), r(back, hi));
    edge.quad(l(outer, hi), r(outer, hi), r(back, hi), l(back, hi));
    edge.quad(l(back, lo), r(back, lo), r(outer, lo), l(outer, lo));
    // Carry the same mitres down to the base course. The wall already
    // closes the inside of this band at every change of direction.
    if (detail) {
      const a = -.247 - top, b = .225 - top;
      m.sand.quad(l(-.022,a),r(-.022,a),r(-.022,b),l(-.022,b));
      return;
    }
    const a0 = base - top - .0785, b0 = base - top + .0785;
    m.chalk.quad(l(-.201,a0),r(-.201,a0),r(-.201,b0),l(-.201,b0));
    m.chalk.quad(l(-.201,b0),r(-.201,b0),r(.02,b0),l(.02,b0));
    m.chalk.quad(l(.02,a0),r(.02,a0),r(-.201,a0),l(-.201,a0));
    const inner: Face = (u, y, d = 0) => f(-u, y, -.204 - d);
    sheet(seam, inner, top, top + .203, -left(.221), right(.221), .017);
    seam.quad(l(.33, .014), r(.33, .014), r(.465, .014), l(.465, .014));
  });
  if (detail) return;
  if (old) {
    // The darker roofs on the southern blocks have a cross seam
    // through the full straight part of the deck.
    const a = house.width / 2 - .456;
    const rear = Math.max(...plan.rear.map(s => s[2]));
    const front = Math.min(...plan.front.map(s => s[2]));
    const d = (rear+front)/2, y = top+.024;
    seam.quad(at(-a,y,d+.059),at(a,y,d+.059),at(a,y,d-.059),at(-a,y,d-.059));
  }
  const edge = (spans: HuabinSpan[], x: number) => spans.find(([, r]) => r >= x)![2];
  for (let p = 5.6 - house.width / 2; p < house.width / 2 - 1.1; p += 5.6) {
    const l = p - .054, r = p + .054;
    const back = Math.max(edge(plan.rear, l), edge(plan.rear, r)) + .455;
    const front = Math.min(edge(plan.front, l), edge(plan.front, r)) - .455;
    seam.quad(at(l, top + .017, front), at(r, top + .017, front),
      at(r, top + .017, back), at(l, top + .017, back));
  }
}

// The stair starts on the main deck and rises through the doorway.
// Keep the visible lower flight below the lintel, with the handrail
// continuing another metre into the opening.
function stair(f: Face, top: number, m: Finishes) {
  const n = 11, run = 2.45 / n, rise = 2.104 / n;
  for (const side of [-1, 1]) {
    const x = side * .462;
    m.zinc.strut(f(x, top, 1.331), f(x, top + 2.104, -1.119), .09);
    m.zinc.strut(f(x, top + .07, 1.236), f(x, top + .951, 1.236), .055);
    m.zinc.strut(f(x, top + 1.072, .086), f(x, top + 1.933, .086), .055);
    m.zinc.strut(f(x, top + .951, 1.236), f(x, top + 2.974, -1.13), .055);
  }
  for (let j = 1; j <= n; j++) {
    const y = top + j * rise, d = 1.331 - j * run;
    m.sand.quad(f(-.46, y, d + run), f(.46, y, d + run), f(.46, y, d), f(-.46, y, d));
    sheet(m.roof, f, y - rise, y, -.46, .46, d + run);
  }
}

// Fold the ribs into the top surface of the grille. Small end caps
// close the hollow sections visible from grazing roof angles.
function grille(m: Finishes, f: Face, u: number, y: number, d: number, w: number) {
  box(f,m.grille,u,y,d,w,.095,2.69);
  for (let j = 0; j < 5; j++) {
    const x = u + (w - .116) * (j / 4 - .5);
    const l = x - .058, r = x + .058;
    m.zinc.quad(f(l,y+.045,d+1.345), f(x,y+.113,d+1.345), f(x,y+.113,d-1.345), f(l,y+.045,d-1.345));
    m.zinc.quad(f(x,y+.113,d+1.345), f(r,y+.045,d+1.345), f(r,y+.045,d-1.345), f(x,y+.113,d-1.345));
    m.zinc.triangle(f(l,y+.045,d+1.345), f(r,y+.045,d+1.345), f(x,y+.113,d+1.345));
    m.zinc.triangle(f(r,y+.045,d-1.345), f(l,y+.045,d-1.345), f(x,y+.113,d-1.345));
  }
}

// The high towers have a tall pink overrun and a shorter pale return.
// The deep slot and the roof light remain in the main distance tier;
// the steelwork and grille divisions can disappear independently.
function overrun(m: Finishes, { at, top, detail }: Roof, u: number, lift: number, w: number, dir: number) {
  const tall = Math.min(4.72, w * .655), low = w - tall;
  const x = u + dir * low / 2, annex = u - dir * tall / 2;
  const door = x - dir * tall * .151;
  const face: Face = (a, y, d = 0) => at(door + a, y, lift + 2.185 + d);
  const rear: Face = (a, y, d = 0) => at(x - a, top+y, lift - 2.185 - d);
  const hatch = annex - door - dir * low * .225;
  const vent = annex - door + dir * low * .236;
  if (!detail) {
    box(at, m.chalk, annex, top + 1.18, lift, low + .019, 2.36, 4.34);
    box(at, m.roof, annex, top + 2.36, lift, low - .223, .14, 4.103);
    box(at, m.clay, x, top + 1.67, lift - .565, tall, 3.34, 3.24);
    for (const side of [-1, 1]) {
      const end = x + side * tall / 2, jamb = door + side * .788;
      box(at, m.clay, (end + jamb) / 2, top + 1.67, lift + 1.615, Math.abs(end - jamb), 3.34, 1.14);
    }
    box(face, m.clay, 0, top + 3.198, -.57, 1.576, .284, 1.14);
    sheet(m.shade, face, top, top + 3.056, -.788, .788, -1.117);
    sheet(m.shade, face, top+.064, top+2.082, hatch-.36, hatch+.36, .008);
    sheet(m.shade, rear, 1.19, 2.989, -.639, .639, .026);
    box(at, m.chalk, x, top + 3.413, lift, tall + .21, .146, 4.64);
    box(at, m.roof, x, top + 3.511, lift, tall - .21, .05, 4.228);
    for (const side of [-1, 1]) {
      box(at, m.chalk, x, top + 3.591, lift + side * 2.205, tall + .21, .232, .23);
      box(at, m.chalk, x + side * (tall - .02) / 2, top + 3.591, lift, .23, .232, 4.18);
    }
    return;
  }
  stair(face, top, m);
  const width = low*.184;
  sheet(m.grille, face, top+.846, top+1.725, vent-width, vent+width, .007);
  sheet(m.zinc, face, top+1.768, top+1.844, hatch-.39, hatch+.39, .021);
  sheet(m.zinc, rear, 1.964, 2.048, -.649, .649, .041);
  // Three small vents on the exposed end wall stay clear of the
  // junction between the tall shaft and the lower, white annex.
  const end: Face = (a,y,d=0) => at(x+dir*(tall/2+d),top+y,lift-dir*a);
  for (const p of [-1,0,1]) sheet(m.grille,end,2.218,2.945,p-.214,p+.214,.023);
  for (const s of [-1, 1]) {
    const d = 2.185, p = x + s * (tall - .58) / 2;
    m.zinc.strut(at(p, top, lift + d + .051), at(p, top + 3.376, lift + d + .051), .108);
  }
  grille(m,at,x,top+3.579,lift,tall-.934);
}

// A pressed panel on a sectional water tank catches the sun differently
// from a single flat box. The narrow strapping follows the panel joints.
function tank(m: Finishes, { at, top, detail }: Roof, u: number, d: number, w: number) {
  if (!detail) {
    const foot: Face = (x,y,v=0) => at(u+x,y,d-1.22+v);
    huabinPier(m.roof,foot,-w/2+.056,w/2-.056,top-.02,top+.134,2.44);
    box(at, m.zinc, u, top + .97, d, w, 1.76, 2.54);
    return;
  }
  for (let j = 0; j <= 4; j++) {
    const p = u + w * (j / 4 - .5);
    const l = p-.0325, r = p+.0325, hi = top+1.863;
    const face = d+1.282, rear = d-1.282;
    // Fold one continuous strap across the top and both outer faces.
    m.roof.quad(at(l,hi,face), at(r,hi,face), at(r,hi,rear), at(l,hi,rear));
    m.roof.quad(at(l,top+.09,face), at(r,top+.09,face), at(r,hi,face), at(l,hi,face));
    m.roof.quad(at(r,top+.09,rear), at(l,top+.09,rear), at(l,hi,rear), at(r,hi,rear));
    if (j === 4) continue;
    for (const y of [top + .53, top + 1.408]) {
      const x = p + w / 8;
      const center = at(x, y, d + 1.366);
      const rim = (i: number) => at(x + .35 * Math.cos(Math.PI * i / 4),
        y + .35 * Math.sin(Math.PI * i / 4), d + 1.275);
      for (let i = 0; i < 8; i++) m.zinc.triangle(center, rim(i), rim(i + 1));
    }
  }
  // The panel grid continues over the lid and around the short ends.
  const l = u-w/2-.012, r = u+w/2+.012;
  const shell: Face = (x,y,v=0) => at(x,y,d-1.29+v);
  huabinPier(m.roof,shell,l,r,top+.94,top+.998,2.58);
  const seam: Face = (x,y,v=0) => at(x,y,d-.0325+v);
  const lid = top + 1.87;
  m.roof.quad(seam(l-.007,lid,.065),seam(r+.007,lid,.065),seam(r+.007,lid),seam(l-.007,lid));
  huabinReturns(m.roof,seam,l-.007,r+.007,top+.09,lid,.065);
}

// From Longwu Road the southern blocks show two distinct panels behind
// the rim of each stair tower. The pressed cover and louvres sit on
// that upper deck, instead of standing next to the overrun below.
function slabOverrun(m: Finishes, { at, top, detail }: Roof, wall: Members, u: number, d: number, w: number) {
  const f: Face = (x,y,v=0) => at(u+x,top+y,d+.215+v);
  const half = slabHalf(w), span = 7.16, rim = slabRim, deck = 3.61;
  const lid = 3.977, plate = half - .326;
  if (!detail) {
    huabinPier(wall,f,-half,half,-.012,rim,span);
    m.roof.quad(f(-half,deck,span),f(half,deck,span),f(half,deck),f(-half,deck));
    // The four mitres close both the visible coping and the shallow
    // inside of the upstand without another solid layer below the deck.
    const ring = (off: number, y: number) => [
      f(-half+off,y,span-off),f(half-off,y,span-off),f(half-off,y,off),f(-half+off,y,off),
    ];
    const edge = ring(0,rim), inner = ring(.176,rim), foot = ring(.176,deck);
    for (let i=0; i<4; i++) {
      const j = (i+1)%4;
      m.chalk.quad(edge[i],edge[j],inner[j],inner[i]);
      m.roof.quad(inner[i],inner[j],foot[j],foot[i]);
    }
    box(f,m.zinc,0,(deck+lid)/2,1.901,plate*2,lid-deck,3.11);
    sheet(m.shade,f,.058,2.34,-.514,.514,span+.027);
  } else {
    grille(m,f,0,deck+.045,5.355,2*plate);
    const across = 2*plate/4, run = 3.11/3, back = 1.901-1.555;
    for (let j=1; j<4; j++) {
      const x = -plate + j*across, y = lid+.013;
      m.roof.quad(f(x-.031,y,back+3.11),f(x+.031,y,back+3.11),f(x+.031,y,back),f(x-.031,y,back));
    }
    for (let i=1; i<3; i++) {
      const z = back+i*run, y = lid+.021;
      m.roof.quad(f(-plate,y,z+.031),f(plate,y,z+.031),f(plate,y,z-.031),f(-plate,y,z-.031));
    }
    for (let j=0;j<4;j++) for (let i=0;i<3;i++) {
      const x = -plate+(j+.5)*across, z = back+(i+.5)*run;
      const p = f(x,lid+.087,z);
      const a = f(x-.38,lid,z+.357), b = f(x+.38,lid,z+.357);
      const c = f(x+.38,lid,z-.357), e = f(x-.38,lid,z-.357);
      m.zinc.triangle(a,b,p); m.zinc.triangle(b,c,p);
      m.zinc.triangle(c,e,p); m.zinc.triangle(e,a,p);
    }
    sheet(m.zinc,f,2.017,2.095,-.545,.545,span+.041);
  }
  for (const sign of [-1,1]) {
    const side: Face = (q,y,v=0) => f(sign*(half+v),y,1.971-sign*q);
    if (!detail) sheet(m.shade,side,.695,3.123,-.423,.423,.026);
    else for (const y of [1.415,2.233]) sheet(m.zinc,side,y,y+.071,-.434,.434,.046);
  }
}

// Paired round vent caps sit on a common low kerb alongside the tank.
function ventPair(m: Finishes, { at, top, detail }: Roof, u: number, d: number) {
  if (!detail) {
    box(at,m.sand,u,top+.427,d,1.194,.886,.758);
    return;
  }
  for (const x of [u-.287,u+.287]) {
    const p = (i: number, r: number, y: number) => at(x+r*Math.cos(i*Math.PI/3),top+y,d+r*Math.sin(i*Math.PI/3));
    for (let i=0;i<6;i++) {
      const j = i+1;
      m.roof.quad(p(i,.177,.858),p(i,.177,1.234),p(j,.177,1.234),p(j,.177,.858));
      m.shade.quad(p(i,.177,1.234),p(i,.246,1.234),p(j,.246,1.234),p(j,.177,1.234));
      m.zinc.quad(p(i,.246,1.234),p(i,.211,1.403),p(j,.211,1.403),p(j,.246,1.234));
      m.zinc.triangle(p(i,.211,1.403),p(0,0,1.439),p(j,.211,1.403));
    }
  }
}

export function huabinRoof(house: HuabinHouse, m: Finishes, roof: Roof) {
  const { at, plan, top, old, detail } = roof;
  joints(house, m, roof);
  const stairs = house.kind === 'garden' ? gardenStairs(plan.rear[2][2])
    : huabinRear(house,plan).filter((_,i) => huabinCore(house,i));
  stairs.forEach(([l, r, d], index) => {
    const dir = house.kind === 'point' || index%2 ? 1 : -1;
    const u = (l + r) / 2 + (old ? -slabShift(index) : dir*.114), w = r - l;
    if (old) return slabOverrun(m,roof,house.kind === 'garden' ? m.clay : m.sand,u,d,w);
    const lift = d + 2.4;
    tank(m, roof, u + dir * .715, lift + 5.54, w * .67);
    overrun(m, roof, u, lift, w - .53, dir);
    ventPair(m,roof,u-dir*(w/2-.955),lift+6.295);
  });
  if (house.kind === 'point') return;
  // Low roof vents on the flat part between the two stair towers.
  for (const sign of [-1, 1]) {
    const x = sign * house.width * .146;
    const d = sign * (house.way % 4 - 1.5) * .657;
    if (!detail) {
      const stem: Face = (u,y,v=0) => at(x+u,y,d-.531+v);
      huabinPier(m.sand,stem,-.735,.735,top-.0115,top+.8695,1.062);
      box(at, m.zinc, x, top + .926, d, 1.584, .128, 1.213);
    } else {
      sheet(m.grille, at, top + .234, top + .72, x - .598, x + .598, d + .542);
      m.zinc.strut(at(x, top + .204, d), at(x + sign * 1.559, top + .204, d), .23, 6);
      m.zinc.strut(at(x + sign * 1.5, top + .243, d), at(x + sign * 1.5, top - .018, d), .23, 6);
    }
  }
}
