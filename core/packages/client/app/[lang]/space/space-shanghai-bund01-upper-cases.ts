import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bay, both, type Gallery, type Paint } from './space-shanghai-bund01-studio';
import { vessel, type Vessel } from './space-shanghai-bund01-upper-vessels';

// The summer 2026 installation has white bases, a narrow black seal, and
// clear vitrines with very slim corners. The taller objects share a stepped
// deck with smaller dishes. A through view is kept between the piers.
type ObjectOnView = [kind: Vessel, x: number, rise: number, finish?: Paint];
function vitrine(k: Gallery, f: Face, w: number, h: number, pieces: ObjectOnView[]) {
  const { box, m, pane } = k;
  const depth = w > 1 ? .851 : .673;
  const top = h + (w > 1 ? .81 : .693);
  box(m.shadow, 0, .041, 0, w - .081, .091, depth - .087, f);
  box(m.white, 0, h / 2 + .038, 0, w, h - .076, depth, f);
  box(m.iron, 0, h + .011, 0, w + .011, .022, depth + .011, f);
  box(m.trim, 0, h + .034, 0, w - .058, .028, depth - .063, f);
  for (const s of both) {
    const x = s * (w - .014) / 2, z = s * (depth - .014) / 2;
    pane(m.clear, f, 0, .5 * (top + h), z, w - .016, top - h);
    const end: Face = (u,y,d = 0) => f(x + d,y,-u);
    pane(m.clear, end, 0, .5 * (top + h), 0, depth - .022, top - h);
    box(m.iron, x, top, 0, .011, .013, depth - .012, f);
    box(m.iron, 0, top, z, w - .024, .013, .011, f);
    for (const side of both) {
      box(m.iron, x, .5 * (top + h), side * z, .009, top - h, .009, f);
    }
  }
  onFace(k.g, f, new THREE.PlaneGeometry(w - .019, depth - .019)
    .rotateX(-Math.PI / 2).translate(0,top - .002,0), m.clear);
  const count = pieces.length;
  for (const [kind,x,rise,finish] of pieces) {
    const width = Math.min(w / count - .064,.458), mount = h + .048;
    if (rise > 0) box(m.trim, x, mount + rise / 2, -.057, width, rise, .406, f);
    const pos: Face = (u,y,d = 0) => f(x + u, mount + rise + y,-.057 + d);
    vessel(k,pos,kind,finish);
    const z = depth / 2 - .101;
    box(m.pale, x, mount + .006, z, .192, .012, .095, f);
    for (const i of bay(3)) {
      const length = [.079,.137,.123][i];
      box(i ? m.nickel : m.iron, x - .071 + length / 2, mount + .013, z - .019 + i * .014,
        length, .002, i ? .003 : .005, f);
    }
  }
}

// Two runs of colour samples are mounted between the pilasters in the
// published installation view. Each ceramic sample tilts on its pin.
function colourField(k: Gallery, f: Face, colours: Paint[]) {
  const { m, box } = k;
  box(m.trim, 0, 1.664, .065, 5.136, 3.203, .068, f);
  const steps = 14;
  for (const [i,mat] of colours.entries()) for (const j of bay(8)) {
    const x = (i - (colours.length - 1) / 2) * .493;
    const y = .489 + j * .343, tilt = .11 * Math.sin(i * .761) + (j - 3.5) * .077;
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const disc: Face = (u,h,d = 0) => f(x + u,y + c * h - s * d,.18 + s * h + c * d);
    const circle = (r: number): Plan => bay(steps).map(v => [
      r * Math.cos(2 * v * Math.PI / steps), r * Math.sin(2 * v * Math.PI / steps),
    ]);
    k.cut(mat, disc, circle(.142), [], 0);
    onFace(k.g, disc, new THREE.CylinderGeometry(.142,.122,.026,steps,1,true)
      .rotateX(Math.PI / 2).translate(0,0,-.013), mat);
    k.cut(m.shadow, disc, circle(.117), [], -.027, true);
    k.g.beam(f(x,y,.099),f(x,y,.158),.013,m.nickel);
  }
}

// The supplied sign font contains 一, 世 and 界. Draw the two unsupported
// title glyphs directly with tapered strokes, without changing that font.
function signage(k: Gallery, f: Face, x: number, y: number, z: number, char: string) {
  const h = .243;
  if (char !== '瓷' && char !== '色') {
    k.letters(k.m.trim, f, char, x, y, z, h, char === '一' ? .015 : h);
    return;
  }
  const strokes: number[][] = char === '瓷' ? [
    [10,10,23,17],[8,43,25,27],[46,4,32,23],[40,14,86,14],[86,14,78,26],
    [56,20,51,34],[51,34,32,45],[54,29,71,41],[71,41,91,46],
    [11,52,90,52],[34,54,23,92],[31,65,63,65],[63,65,62,90],
    [62,90,74,94],[74,94,89,91],[89,91,91,81],[14,95,54,85],[35,73,46,82],
  ] : [
    [39,5,14,31],[33,15,69,15],[69,15,55,32],[22,34,81,34],[81,34,81,60],
    [21,58,80,58],[52,35,52,56],[21,30,21,85],[21,85,32,92],
    [32,92,81,91],[81,91,87,85],[87,85,89,73],
  ];
  for (const [j,[a,b,c,d]] of strokes.entries()) {
    const u = c - a, v = d - b, n = Math.hypot(u,v), t = Math.abs(u) > Math.abs(v) ? 1.98 : 2.841;
    const glyph: Plan = [[a - v*t/n, b + u*t/n],[a + v*t/n,b - u*t/n],
      [c + v*t/n,d - u*t/n],[c - v*t/n,d + u*t/n]];
    k.cut(k.m.trim, f, glyph.map(([u,v]) => [x + h * (u / 100 - .5), y - h * (v / 100 - .5)]),
      [], z + .00007 * j);
  }
}

function colourScreen(k: Gallery, material: MaterialFactory) {
  const { m, box, pane, height } = k;
  const f = k.edge(7.063, 18.099,-Math.PI / 2);
  for (const x of [-1.805, 1.805]) box(m.trim, x, height / 2, 0, .089, height + .041, .112, f);
  box(m.shadow, 0, height - .048, 0, 3.575, .087, .146, f);
  box(m.nickel, 0, .023, 0, 3.589, .046, .087, f);
  pane(m.clear,f,0,height / 2,0,3.544,height - .084);
  for (const [label,color,x,y,z,w,h,letters] of [
    ['Ruby',0xb20528,-1.091,1.936,.043,1.139,.793,[['一',-.278,.135],['瓷',.233,-.121]]],
    ['Indigo',0x07528e,-.346,2.31,.065,.873,1.142,[['一',.142,-.272]]],
    ['Amber',0xd0ac08,.049,1.431,.032,.727,.927,[['色',.111,-.164]]],
    ['Turquoise',0x00839a,1.091,1.954,.052,.924,1.262,[['世',-.18,.175],['界',.134,-.226]]],
  ] as const) {
    const film = material(color,.025,.139,.202);
    film.name = 'Jiushi Art Museum level three ' + label + ' hanging film';
    film.opacity = .735;
    film.depthWrite = false;
    film.transparent = true;
    film.side = THREE.DoubleSide;
    pane(film, f, x,y,z,w,h);
    for (const side of both) {
      const top = y + h / 2;
      box(m.nickel, x + w * .336 * side, (height + top) / 2, z, .004, height - top, .004, f);
    }
    for (const [char,u,v] of letters) signage(k, f, x + u, y + v, z + .004, char);
  }
}

export function porcelainExhibition(k: Gallery, material: MaterialFactory) {
  const { m, edge, box } = k;
  colourScreen(k,material);
  vitrine(k, edge(3.425,17.784,-Math.PI / 2), 1.069,1.008,
    [['plate',-.243,.072,m.clay],['bottle',.239,.027,m.clay]]);
  vitrine(k, edge(9.246,23.283,Math.PI / 2), 1.331,.953,
    [['red',-.318,.142],['bowl',.303,.046,m.clay]]);
  const coral = k.paint('Coral glaze',0xe35624,.397,'solid',.068,.162);
  colourField(k,edge(13.155,29.583,0),[m.walnut,m.clay,m.clay,coral,coral,coral,m.gold,m.gold,m.gold]);
  colourField(k,edge(18.401,29.583,0),[m.gold,m.brass,m.mist,m.mist,m.lake,m.lake,m.lake,m.ink,m.ink]);
  for (const x of [10.556,15.786,21.029]) {
    box(m.white,x,k.height / 2,29.815,.428,k.height + .012,.465);
    box(m.trim,x,.046,29.815,.454,.099,.491);
  }
  const cases: [number,Vessel,Paint?][] = [
    [12.123,'bottle',coral], [16.931,'yellow'], [19.678,'jar',m.mist],
    [22.369,'gourd'], [24.813,'pomegranate'],
  ];
  for (const [x,kind,glaze] of cases) vitrine(k,edge(x,30.314,0),.737,1.032,[[kind,0,0,glaze]]);
  vitrine(k, edge(29.49,25.677,-Math.PI / 2), 1.309,.939,
    [['bowl',-.305,.059,m.chalk],['gilt',.305,.128]]);
  vitrine(k, edge(26.916,20.004,-Math.PI / 2), .779,1.006,[['turquoise',0,0]]);
  vitrine(k, edge(26.916,17.993,-Math.PI / 2), .779,1.006,[['celadon',0,.055]]);
  vitrine(k, edge(26.916,13.459,-Math.PI / 2), 1.958,.953,
    [['bottle',-.392,.122,m.mist],['plate',.392,.059,m.mist]]);
}
