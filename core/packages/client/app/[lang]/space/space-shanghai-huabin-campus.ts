import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, front, localFace, planPoint, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { campusClasses, yuannanClass, yuannanCourt } from './space-shanghai-huabin-campus-classrooms';
import { campusEntry, yuannanEntry } from './space-shanghai-huabin-campus-entry';
import { laneNumbers } from './space-shanghai-huabin-campus-markings';
import {
  campusBeds, campusCourt, campusGrade, campusOutline, campusPoint, campusRing as ring, campusTrack, huabinCampuses,
  type CampusBuilding, type HuabinCampus,
} from './space-shanghai-huabin-campus-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { Plot } from './space-xuhui-plot';

// The two schools beyond Pingfu Road share materials, but the western
// school's brick wings, football pitch and gym have a much lower skyline.
function campusFinishes({ g, finish }: ReturnType<typeof block>) {
  const paint = (name: string, color: number, metal = .042, rough = .76) =>
    new Members(g, finish(name, color, metal, rough, .044));
  return {
    ivory: paint('Ivory lintels', 0xeeeae1),
    buff: paint('Pale ochre concrete', 0xdcc49b),
    brick: new Members(g, exteriorFinish(finish('Brick infills', 0x995450, .038, .83, .041), 'brick')),
    coral: paint('Vermilion walls', 0xb84242),
    blue: paint('Painted blue spandrels', 0x285a88),
    grey: paint('Roofing felt', 0x878987),
    shade: paint('Shaded recesses', 0x444b51),
    silver: paint('Metal framing', 0xabb2b4, .37, .39),
    pane: new Members(g, curtain(finish('Classroom glazing', 0x5b889b, .25, .31, .001), 'laminate')),
    yard: new Members(g, exteriorFinish(finish('School yard', 0x9a9a92, .023, .88, .056), 'square')),
    red: paint('Running lanes', 0xab4438),
    grass: paint('Turf', 0x487543),
    stripe: paint('Turf bands', 0x5a884e),
    aqua: paint('Court surround', 0x158aca),
    court: paint('Sports surface', 0x0963a7),
    roof: paint('Pale green roof', 0x819b85),
    line: paint('Line paint', 0xe6e6dc),
  };
}
type Palette = ReturnType<typeof campusFinishes>;
type Site = ReturnType<typeof block>;

function roof(m: Palette, f: Face, b: CampusBuilding) {
  const { form, w, d, height: h } = b;
  if (form === 'tile' || form === 'gym') {
    const sloped = form === 'tile', rise = sloped ? 2.13 : 1.18;
    const a = w / 2 + .24, v = d / 2 + .28, ridge = sloped ? a - 4.97 : a;
    const skin = sloped ? m.brick : m.shade;
    for (const s of [-1, 1]) {
      skin.quad(f(-s*a,h,s*v), f(s*a,h,s*v), f(s*ridge,h+rise), f(-s*ridge,h+rise));
      skin.triangle(f(s*a,h,s*v), f(s*a,h,-s*v), f(s*ridge,h+rise));
      for (let i = -7; i <= 7; i++) {
        const x = i * ridge / 8;
        skin.strut(f(x,h,s*v), f(x,h+rise), .087);
      }
    }
    skin.strut(f(-ridge,h+rise), f(ridge,h+rise), .21);
    return;
  }
  if (form === 'tower') {
    // A shallow green roof runs the length of the high red-ended block.
    const a = w * .299, v = d * .452;
    box(f, m.ivory, 0, h + .75, 0, 2*a, 1.57, 2*v);
    box(f, m.blue, 0, h + 1.52, 0, 2*a + .38, .28, 2*v + .43);
    for (const s of [-1, 1]) {
      m.roof.quad(f(s*a,h+1.64,s*v), f(s*a,h+1.64,-s*v), f(0,h+2.35,-s*v), f(0,h+2.35,s*v));
      m.roof.triangle(f(-s*a,h+1.64,s*v), f(s*a,h+1.64,s*v), f(0,h+2.35,s*v));
      for (let i = -8; i <= 8; i++) {
        const z = i * v / 8;
        m.roof.strut(f(0,h+2.35,z), f(s*a,h+1.64,z), .078);
      }
      for (const z of [-.361,-.052,.32])
        box(f, m.ivory, s * w * .391, h + 1.27, d * z, w * .131, 2.57, 4.46);
    }
  } else if (form === 'north') {
    const x = w / 2 - .6, z = d / 2 - .67;
    const run = 2*x*.746, n = Math.round(run/5.43);
    for (let i = 0; i <= n; i++) {
      const u = -x + run*i/n;
      for (const s of [-1,1]) box(f, m.ivory, u, h + 1.27, z*s, .49, 2.6, .49);
      box(f, m.ivory, u, h + 2.52, 0, .29, .32, d - .63);
    }
    for (const s of [-1,0,1]) box(f, m.ivory, 0, h + 2.51, z*s, w - .64, .354, .376);
    for (const s of [-1,1]) box(f,m.ivory,x,h+1.27,s*z,.49,2.6,.49);
    box(f,m.grey,run/2,h+2.662,0,2*x-run+.71,.18,2*z+.774);
    box(f, m.grey, w * .283, h + 1.096, 0, 5.52, 2.2, d * .623);
  } else if (b.court) {
    const x = w/2-.571, z = d/2-.523;
    for (const s of [-1,1]) {
      for (let i=-4;i<=4;i++) box(f,m.buff,s*x,h+.925,z*i/4,.312,1.878,.327);
      box(f,m.buff,s*x,h+1.904,0,.405,.381,2*z+.422);
      box(f,m.buff,0,h+1.881,s*z,2*x,.327,.356);
    }
  } else if (form === 'class' || form === 'hall' || form === 'wing' || form === 'terrace') {
    const x = w * .29, v = d * -.162, a = Math.min(5.25, w * .306), depth = Math.min(4.3, d * .36);
    box(f, form === 'terrace' ? m.grass : m.grey, x, h + .79, v, a, 1.619, depth);
    box(f, m.ivory, x, h + 1.63, v, a + .19, .107, depth + .2);
    if (w > 17 && form !== 'terrace') for (let i = 0; i < 3; i++) {
      box(f, m.silver, i * 1.65 - w * .364, h + .42, v, 1.07, .857, 1.17);
      box(f, m.shade, i * 1.65 - w * .364, h + .876, v, .9, .081, 1);
    }
  }
}

function classes(m: Palette, f: Face, span: number, b: CampusBuilding, edge: number, seed: number) {
  const { form, height, floors } = b;
  const end = edge % 2 === 1, center = height * .5;
  const left = -span / 2;
  const light = form === 'class' || form === 'hall' ? m.buff : m.ivory;
  const pitch = (height - .61) / floors;
  const glass = (u: number, level: number, w: number, panes: number, n: number, scale = .625) => {
    const x = seed + n * 7, y = level * pitch + .816;
    sheet(m.pane, f, y, y + pitch * scale, u - w / 2, u + w / 2, .132, x, level, x + panes, level + 1);
  };
  if (form === 'curve') {
    // The long dark ribbon continues around the corner to Baise Branch Road.
    const n = Math.max(1, Math.round(span / 4.16));
    for (let i = 0; i < n; i++) for (let level = 0; level < 2; level++) {
      const inset = span > 5 ? .39 : 0;
      const lo = left + i * span / n + inset, hi = left + (i + 1) * span / n - inset;
      const y = level * pitch + 1.56;
      sheet(m.pane, f, y+.085, y+1.126, lo+.055, hi-.055, .13, seed + i*3, level, seed + i*3 + 3, level + 1);
    }
    return;
  }
  if ((form==='tower' && edge===1) || (form==='north' && edge===2) || form==='stair' ||
      (form==='wing' && edge===2 && b.d>21))
    return campusClasses(m,f,span,b,edge,seed);
  if (form==='wing' && b.d>21 && edge===1) {
    const x = left+3.613;
    box(f,m.ivory,x,center,.036,3.09,height,.132);
    for (let k=0;k<floors;k++) glass(x,k,2.318,2,1,.516);
    return;
  }
  if (form === 'tower') {
    // Broad red slab ends flank narrow blue glazed strips. On the field
    // side the white frame rises through the upper double-height band.
    const n = end ? 8 : 6, bay = (span - 12.48) / n;
    box(f, end ? m.blue : m.ivory, 0, center, .038, span - 12.48, height - .65, .125);
    for (let j = 0; j <= n; j++) {
      const u = (j - n / 2) * bay;
      if (end || j % 2 === 0) box(f, light, u, center, .155, j % 2 ? .343 : .744, height, .336);
      if (j === n) continue;
      for (let k = 0; k < floors; k++) {
        const p = u + bay / 2;
        glass(p,k,bay-.66,3,j,k === floors - 1 ? .751 : .664);
        if (!end) sheet(m.coral, f, (k+.028)*pitch, (k+.189)*pitch, p-bay*.393, p+bay*.393, .141);
      }
    }
    for (let j = 1; j <= floors; j++) {
      const depth = j === floors ? .48 : .29;
      box(f, light, 0, j * pitch, depth / 2, span - 12.17, j === floors - 1 ? 1.15 : .43, depth);
    }
    return;
  }
  if (b.court && edge===1) return yuannanCourt(m,f,b,seed,b.court);
  if (form === 'class' && b.w>24 && (edge===1 || edge===2))
    return yuannanClass(m,f,span,b,edge,seed);
  if (form === 'gym' || (form==='hall' && b.w>32 && edge===1)) {
    // The south block has two adjoining roofs above the brick gable.
    if (form==='hall') sheet(m.brick,f,-.073,height,left,-left,.017,0,0,span,height);
    if (!end) for (let i=0;i<9;i++) glass((i-4)*span/9,1,span/9-.64,3,i,.537);
    box(f,m.ivory,0,.593,.118,span+.17,.217,.266);
    if (end) for (const s of [-1,1]) box(f,m.buff,s*(left+.16),center,.101,.317,height,.249);
    else box(f,m.buff,0,height*.514,.123,span+.2,.326,.28);
    return;
  }
  const classroom = form === 'class', lined = form === 'north';
  const n = Math.max(2, Math.round(span / (classroom ? 3.42 : lined ? 3.83 : 3.21)));
  const bay = (span - .94) / n;
  const blank = end && (classroom || form === 'terrace' || form === 'tile');
  if (lined && !end) box(f, m.blue, 0, center, .048, span * .673, height - .903, .137);
  for (let j = 0; j <= n; j++) {
    const p = bay * (j - n / 2);
    if (!blank && form !== 'tile')
      box(f, light, p, center, .119, j % 2 && lined ? .214 : .417, height, .287);
    if (j === n) break;
    const u = p + bay / 2;
    if (blank && j !== Math.floor(n / 2)) continue;
    for (let k = 0; k < floors; k++) {
      const w = blank ? bay*.393 : bay * (classroom ? .73 : .692);
      glass(u,k,w,classroom ? 3 : 2,j);
      if (classroom || (form === 'terrace' && j % 2 === 1)) {
        box(f, m.ivory, u, k*pitch+.78, .19, w+.18, .126, .401);
        if (classroom) sheet(m.ivory, f, k*pitch+1.19, k*pitch+1.241, u-w/2, u+w/2, .164);
      }
    }
  }
  for (let k = 1; k <= floors; k++) {
    if (form === 'tile' || (blank && !classroom && k < floors)) continue;
    box(f, light, 0, k*pitch+.033, .115, span+.25, k === floors ? .64 : .27, .266);
  }
  if (!end && (edge === 2 || form === 'hall')) {
    const entry = Math.min(5.283, span*.46);
    box(f, m.shade, 0, 1.382, .385, entry, 2.778, .132);
    sheet(m.pane, f, .036, 2.606, -.463*entry, .463*entry, .469, seed, 0, seed+4, 1);
    box(f, light, 0, 2.848, .969, entry+.53, .273, 2.03);
    for (const side of [-1,1]) box(f, light, side*entry*.497, 1.354, 1.593, .233, 2.786, .238);
  }
}

function building(site: Site, m: Palette, campus: HuabinCampus, b: CampusBuilding, index: number, font: Font) {
  const { form, height } = b;
  const local = ([x,z]: Point): Point => [x - campus.anchor[0], z - campus.anchor[1]];
  const points = campusOutline(campus, b).map(local);
  const body = form === 'class' || form === 'gym' ? m.brick : form === 'north' ? m.buff :
    form === 'tower' || form === 'wing' || form === 'terrace' || form === 'stair' ? m.coral : m.ivory;
  const deck = form === 'terrace' ? m.grass : form === 'curve' ? m.ivory : m.grey;
  site.g.extrude({points}, -.47, height + .387, body.material);
  site.g.extrude({points}, height - .083, .083, deck.material);
  sides(points, (a, c, i, w) => {
    const f = front(a, c);
    classes(m, f, w, b, i, 2100 + index * 436 + i * 113);
    if (form==='tower' && i===1)
      printSign(site.g,f,font,'上海市工商外国语学校',[7.023,height-.119,.662],16.32,.897,m.coral.material);
    const high = form === 'tile' || form === 'gym' ? .12 : .617;
    box(f, m.ivory, 0, height + (high - .21)/2, -.066, w+.13, high+.21, .319);
    box(f, m.silver, 0, height + high, -.066, w+.164, .081, .352);
  });
  const center = local(campusPoint(campus,[b.x,b.z]));
  roof(m,localFace(...center,campus.angle+b.turn),b);
}

// Rings are drawn as narrow flat strips, with the same tangent at each
// straight-to-curve transition. No additional material per court or lane.
function sports(site: Site, m: Palette, at: Face, { track }: HuabinCampus): Plan[] {
  const { center: [x,z], football, lanes, radius, run } = track;
  const f: Face = (u,h,d=0) => at(x+u,h,z+d);
  const flat = (surface: Members, u: number, d: number, w: number, depth: number, y: number) =>
    surface.quad(f(u-w/2,y,d+depth/2),f(u+w/2,y,d+depth/2),f(u+w/2,y,d-depth/2),f(u-w/2,y,d-depth/2));
  const band = (material: Members, strip: Plan, rim: Plan, y: number) => {
    const p = ([a,b]: Point) => f(a,y,b);
    strip.forEach((a,i) => {
      const j = (i+1)%strip.length;
      material.quad(p(a),p(strip[j]),p(rim[j]),p(rim[i]));
    });
  };
  const paint = (r: number, half: number, u = 0, v = 0, y = -.015) =>
    band(m.line,ring(r,half,u,v),ring(r+.091,half,u,v),y);
  // Disjoint track, infield, and courts avoid overlapping coloured planes
  // at the approach distance, where one depth unit can span centimetres.
  const project = (path: Plan) => path.map(([a,b]) => planPoint(f,a,b));
  const { inner, outer, courts: centers } = campusTrack(track);
  const { field } = campusGrade;
  const holes: Plan[] = [project(outer)];
  const courts: Plan[] = [];
  band(m.red,inner,outer,field);
  for (let i = 0; i <= lanes; i++) paint(radius+i*1.05,run/2);
  for (const s of [-1,1]) {
    flat(m.line,s*(radius+.525*lanes),s*run*.476,lanes*1.05,.146,-.012);
    for (let j = 1; j < lanes; j++) flat(m.line,s*(radius+j*1.05),s*(run*.46-.6*j),1.051,.099,-.011);
  }
  if (!football) {
    // The five white lane numbers are painted just before the line
    // on the west straight. Use flat strokes in the existing paint mesh.
    laneNumbers(-radius-.525,-run*.476+.588,-1.05,5,(u,v,w,h) => flat(m.line,u,v,w,h,-.008));
  }
  function rectangle(u: number, v: number, w: number, d: number) {
    for (const s of [-1,1]) {
      flat(m.line,u+s*w/2,v,.119,d,-.006);
      flat(m.line,u,v+s*d/2,w,.118,-.004);
    }
  }
  function court(u: number, v: number) {
    courts.push(project(campusCourt(u,v)));
    if (!football) flat(m.court,u,v,14.5,26.5,field);
    else {
      // The smaller western court has a green surface and red keys.
      flat(m.stripe,u,v,14.5,16.22,field);
      for (const s of [-1,1]) {
        flat(m.red,u,v+s*10.68,4.66,5.14,field);
        for (const dir of [-1,1]) flat(m.stripe,u+dir*4.79,v+s*10.68,4.92,5.14,field);
      }
    }
    rectangle(u,v,14.5,26.5);
    flat(m.line,u,v,14.5,.118,-.004);
    paint(1.73,0,u,v);
    for (const s of [-1,1]) {
      rectangle(u,v+s*10.68,4.66,5.14);
      paint(1.76,0,u,v+s*8.11,-.008);
      const post = v + s*13.97;
      const arc = (i: number, r: number) => {
        const t = i*Math.PI/18;
        return f(u+s*r*Math.cos(t),-.01,v+s*(11.34-r*Math.sin(t)));
      };
      for (let i=0;i<18;i++) m.line.quad(arc(i,6.124),arc(i,6.221),arc(i+1,6.221),arc(i+1,6.124));
      for (const dir of [-1,1]) flat(m.line,u+dir*6.173,v+s*12.293,.097,1.91,-.01);
      const pole = football ? m.shade : m.grass;
      pole.strut(f(u,-.084,post),f(u,3.244,post),.172);
      pole.strut(f(u,3.21,post),f(u,3.21,post-s*1.76),.124);
      m.ivory.strut(f(u,2.525,post),f(u,3.21,post-s*1.472),.084);
      const glass: Face = (x,y,d=0) => f(u-s*x,y,post-s*(1.802+d));
      for (const side of [-1,1]) {
        const x = side*.88, y = 3.444+side*.497;
        sheet(m.ivory,glass,2.923,3.965,x-.036,x+.036,0);
        sheet(m.ivory,glass,y-.031,y+.031,-.86,.86,0);
      }
      sheet(m.ivory,glass,3.089,3.441,-.276,.276,.026);
      const rim = ring(.226,0,u,post-s*2.053,6);
      m.red.chain(rim.map(([a,b]) => f(a,3.05,b)),.038,4,true);
    }
  }
  if (football) {
    for (let i = 0; i < 10; i++) flat(i%2 ? m.stripe : m.grass,0,(i-4.5)*run/10,2*radius,run/10,field);
    for (let i = 0; i < inner.length; i++) {
      const [a,b] = inner[i], [u,v] = inner[(i+1)%inner.length];
      if (b*v > 0) m.grass.triangle(f(0,field,Math.sign(b)*run/2),f(u,field,v),f(a,field,b));
    }
    rectangle(0,0,28,49);
    flat(m.line,0,0,28,.132,-.012);
    paint(4.2,0);
    for (const s of [-1,1]) {
      rectangle(0,s*21.45,15.7,6.1);
      rectangle(0,s*23.23,8.55,2.54);
      m.ivory.chain([f(-1.63,-.056,s*24.5),f(-1.63,2.02,s*24.5),
        f(1.63,2.02,s*24.5),f(1.63,-.056,s*24.5)],.109);
    }
  }
  for (const [u,v] of centers) court(u,v);
  if (football) holes.push(...courts);
  else site.g.extrude({points:project(inner),holes:courts},-.134,field+.134,m.aqua.material);
  for (const s of [-1,1]) for (const v of [-.51,0,.51]) {
    const u = s*(radius+lanes*1.05+1.41), d = v*run;
    m.silver.strut(f(u,-.164,d),f(u,9.42,d),.161,6);
    box(f,m.shade,u,9.273,d,.36,.41,1.73);
    for (const k of [-1,1]) box(f,m.ivory,u-s*.188,9.253,d+k*.426,.094,.359,.721);
  }
  return holes;
}

function brickFence(m: Palette, f: Face, span: number, first: boolean) {
  const n = Math.max(1,Math.round(span/4.63)), w = span/n;
  box(f,m.grey,0,.036,0,span+.054,.987,.337);
  box(f,m.ivory,0,.542,0,span+.038,.09,.351);
  box(f,m.brick,0,.866,0,span+.027,.625,.261);
  for (let i=0;i<n;i++) {
    const u = (i+.5)*w-span/2, window = .638, half = (w/2-window)/2;
    for (const s of [-1,1]) {
      const x = u+s*(window+half);
      box(f,m.brick,x,1.59,0,2*half,1.016,.262);
      box(f,m.ivory,x,2.088,0,2*half+.032,.114,.346);
    }
    for (const y of [1.203,2.361]) m.shade.strut(f(u-window,y),f(u+window,y),.053);
    for (let j=-1;j<=1;j++) {
      const x = u+j*.401;
      for (const s of [-1,1]) {
        m.shade.strut(f(x-s*.197,1.211),f(x+s*.197,1.782),.031);
        m.shade.strut(f(x+s*.197,1.782),f(x-s*.197,2.353),.031);
      }
    }
    for (const p of [-w/2,window,-window]) {
      const x = u+p;
      box(f,m.brick,x,1.787,0,.256,1.298,.338);
      box(f,m.ivory,x,2.453,0,.301,.082,.386);
    }
  }
  if (first) {
    box(f,m.brick,span/2,1.787,0,.256,1.298,.338);
    box(f,m.ivory,span/2,2.453,0,.301,.082,.386);
  }
}

function boundary(m: Palette, at: Face, wall: Plan, brick: boolean) {
  const points = wall.map(([x,z]) => planPoint(at,x,z));
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i], f = front(a,b);
    const span = Math.hypot(a[0]-b[0],a[1]-b[1]);
    if (brick) {
      brickFence(m,f,span,i===1);
      continue;
    }
    const n = Math.max(1,Math.round(span/5.86));
    box(f,m.buff,0,.528,0,span+.031,1.946,.241);
    box(f,m.ivory,0,1.497,0,span+.06,.114,.308);
    for (const y of [1.648,2.002]) m.shade.strut(f(-span/2,y),f(span/2,y),.058);
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const u = (j/n-.5)*span;
      box(f,m.brick,u,.892,0,.391,2.66,.408);
      box(f,m.ivory,u,2.234,0,.461,.104,.472);
    }
    for (let j = 1; j < n*9; j++) {
      if (j%9===0) continue;
      const u = (j/(9*n)-.5)*span;
      m.shade.strut(f(u,1.541),f(u,2.027),.036);
    }
  }
}

// The arc of mature trees shades the east side of the football pitch.
// Keep the other school's lower blue playing surface open from above.
function planting(m: Palette, at: Face, plot: Plot, {track,entry}: HuabinCampus) {
  const {plants,tree} = streetTrees(plot);
  for (const {span,count,r,point,width,depth} of campusBeds(track.football)) {
    const f: Face = (u,y,d=0) => {
      const [x,z] = point(u,d);
      return at(x,y,z);
    };
    box(f,m.grass,0,campusGrade.bed-.209/2,0,width,.209,depth);
    for (let i = 0; i < count; i++) {
      const d = (i/(count-1)-.5)*span;
      const p = f(d,.033,(plot.random()-.5)*.49);
      const height = r * (2.28 + .884*plot.random());
      tree(p, height, r * (.914 + .223*plot.random()),5);
      // Retain a dark stem below the crown at distances where the
      // fine tapered branches have already been culled.
      m.shade.strut([p[0],-.074,p[2]],[p[0],height*.545,p[2]],.371);
      plants.bush(p[0],.048,p[2],r*.353,.631+.13*plot.random(),i%5===3);
    }
  }
  const sign = entry?.find(part => part.form==='sign');
  if (sign) {
    for (let i=-4;i<=4;i++) {
      const p = at(sign.x+sign.d/2-.371,.595,sign.z+i*.711);
      plants.bush(p[0],p[1],p[2],.362,.389+.081*plot.random(),i%3===1);
    }
    // Short parking bays run along the hedge at the west straight.
    for (let i=0;i<=9;i++) {
      const z = -3.26+i*2.672, y = campusGrade.yard+.025;
      m.line.quad(at(-9.44,y,z+.051),at(-4.91,y,z+.051),at(-4.91,y,z-.051),at(-9.44,y,z-.051));
      if (i===9) break;
      m.line.quad(at(-9.44,y,z+2.62),at(-9.332,y,z+2.62),at(-9.332,y,z+.052),at(-9.44,y,z+.052));
    }
  }
  plants.flush();
  return plot.finish().children;
}

function school(campus: HuabinCampus): ShanghaiSite {
  return {
    key: campus.key, ways: [],
    build(lots, material, font) {
      const site = block(campus.name,campus.anchor,lots,material);
      const at = localFace(0,0,campus.angle), m = campusFinishes(site);
      const points = campus.grounds.map(([u,v]) => planPoint(at,u,v));
      const holes = sports(site,m,at,campus);
      site.g.extrude({points,holes},-.46,campusGrade.yard+.46,m.yard.material);
      campus.buildings.forEach((b,i) => building(site,m,campus,b,i,font));
      for (const wall of campus.walls) boundary(m,at,wall,campus.track.football);
      if (campus.entry) campusEntry(site,at,m,font,campus.entry);
      else yuannanEntry(site,at,m,font,m.yard,campus);
      const plot = new Plot(material,font,0,0,campus.name+' trees');
      const canopy = planting(m,at,plot,campus);
      for (const batch of Object.values(m)) batch.flush();
      return site.group().add(...canopy);
    },
  };
}

export const huabinCampusSites: ShanghaiSite[] = huabinCampuses.map(school);
