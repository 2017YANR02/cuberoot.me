import * as THREE from 'three';
import type { Studio } from './space-bund-regent-interiors-kit';
import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { drum, lining, net, radians, xyz, type Finish } from './space-shanghai-jhotel-dining-plan';

// Thirty metres of Italian mosaic on the arrival walk. The procession,
// banners and scrolls are a new relief study of the Silk Road theme.
const arc = (x: number) => 120 - x/(radians * drum);
const face = (x: number, y: number, offset: number) => xyz(arc(x), drum+offset, y);

function tesserae(k: Studio) {
  const {m} = k;
  lining(k, m.bronze, arc(30), arc(0), drum-.008, .133, 3.355, 4);
  for (const [a,b] of [[.124,.168],[3.291,3.348]]) lining(k, m.gold, arc(30), arc(0), drum+.025, a, b);
  // Packed by tone. A small variation in the normal of each inset lets
  // specular highlights break up even after batching by material.
  const tiles: number[][] = Array.from({length:8}, () => []);
  const n = 208, rows = 19;
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const x = (i+.5)*30/n, y = .168 + (j+.5)*3.123/rows;
    const t = (i*439 + 131*j + i*j*593) % 953;
    const ripple = Math.sin(7*Math.hypot((x+1.1)%4.19 - 2.095, y-1.79) + .43*Math.sin(x*2+y));
    const shade = Math.min(7, Math.floor(2.65+t*.0027+1.85*ripple));
    const at = (u: number, v: number) => face(x+u*14.965/n, y+v*1.559/rows, .003+u*.003*Math.sin(t)+v*.003*Math.cos(t));
    const a=at(-1,-1), b=at(1,-1), c=at(1,1), d=at(-1,1);
    tiles[shade].push(...a,...b,...c,...a,...c,...d);
  }
  tiles.forEach((v, i) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length*2/3), 2));
    geo.computeVertexNormals();
    k.tone(.47 + .084*i, () => k.add(i<2 ? m.ochre : m.terrazzo, geo));
  });
}

function panelArt(k: Studio, x: number, y: number, scale: number) {
  function shape(m: Finish, points: Plan, relief: number) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(points.map(([u,v]) => new THREE.Vector2(u,v))));
    const p = g.getAttribute('position');
    for (let i=0; i<p.count; i++) p.setXYZ(i, ...face(x+p.getX(i)*scale, y+p.getY(i)*scale, relief));
    g.computeVertexNormals();
    k.add(m, g);
  }
  function medallion(m: Finish, u: number, v: number, rx: number, ry: number, offset: number) {
    shape(m, Array.from({length:12}, (_, i):Point => [u+rx*Math.cos(i*Math.PI/6), v+ry*Math.sin(i*Math.PI/6)]), offset);
  }
  function trail(m: Finish, n: number, line: (t: number) => Point, w: number, offset: number) {
    net(k, m, n, 1, (t,v):Vec3 => {
      const [a,b] = line(t), [c,d] = line(t+.0001);
      const z = (v-.5)*w/Math.hypot(c-a, d-b);
      return face(x + scale*(a-z*(d-b)), y + scale*(b+z*(c-a)), offset);
    });
  }
  return { shape, medallion, trail };
}

function rider(k: Studio, x: number, y: number, size: number, n: number) {
  const {m} = k;
  const {shape, trail, medallion} = panelArt(k, x, y, size);
  const hide = [m.walnut,m.ochre,m.washed,m.bronze][n%4];
  const coat = [m.cabernet,m.aqua,m.ochre][n%3];
  const ink = m.piano;
  // Separate limbs and almost floating tassels give the caravan a walking gait.
  const step = .136*Math.cos(n*3);
  for (const side of [-1,1]) for (const far of [0,1]) {
    const a = side*.426 + (far ? -.032 : .059);
    const hoof = a + (far ? -1 : 1) * (step+.126*side);
    const knee = .5*(a+hoof) + .082*side;
    const raise = .094*(far ? 1+Math.cos(n) : 1-Math.cos(n));
    shape(far ? m.walnut : hide,
      [[a-.104,.788],[a+.093,.735],[knee+.033,.381+raise],[hoof+.024,.081+raise],
       [hoof+.089,.022+raise],[hoof-.037,.019+raise],[knee-.04,.371+raise],[a-.084,.62]], far ? .039 : .072);
  }
  trail(ink, 12, t=>[-.512-.43*t+.062*Math.cos(t*6),.942-.699*t+.16*t*t], .106, .05);
  trail(m.gold, 12, t=>[-.50-.43*t+.064*Math.cos(t*6),.928-.699*t+.16*t*t], .017, .055);
  shape(hide, [[-.65,.71],[-.625,.923],[-.532,1.03],[-.363,1.063],[-.086,.989],[.18,1.02],
    [.357,1.176],[.566,1.508],[.614,1.403],[.685,1.527],[.701,1.36],[.942,1.151],
    [.879,1.05],[.683,1.148],[.557,1.136],[.542,.821],[.435,.685],[.07,.588],[-.305,.632],[-.536,.59]], .06);
  shape(ink, [[.085,1.014],[.274,1.22],[.54,1.466],[.42,1.172],[.286,.973]], .079);
  trail(m.gold, 16, t=>[.695 + .176*t,1.346 - .222*t], .025, .081);
  medallion(ink,.704,1.287,.029,.02,.084);
  shape(m.cabernet, [[-.37,1.076],[.23,1.036],[.286,.742],[.03,.637],[-.39,.725]], .081);
  shape(m.gold, [[-.323,1.039],[.196,1.01],[.232,.781],[.016,.693],[-.351,.761]], .086);
  shape(coat, [[-.307,1.02],[.178,1.008],[.187,.806],[.011,.735],[-.327,.785]], .089);
  trail(m.gold, 18, t=>[.116+.688*t,1.287-.171*t-.167*Math.sin(t*Math.PI)], .016, .092);
  shape(coat, [[-.277,1.093],[-.116,1.41],[-.171,1.618],[.034,1.681],[.19,1.386],
    [.36,1.323],[.305,1.241],[.079,1.281],[.149,.934],[-.155,.964]], .098);
  shape(ink, [[-.102,1.057],[.08,1.047],[.221,.711],[.325,.668],[.157,.624],[.012,.875]], .105);
  shape(m.gold, [[-.183,1.308],[.086,1.376],[.119,1.326],[-.171,1.26]], .109);
  medallion(m.washed,-.05,1.746,.106,.144,.113);
  shape(ink, [[-.205,1.795],[-.126,1.926],[-.004,1.915],[.131,1.826],[-.175,1.771]], .117);
  trail(coat, 16, t=>[-.091-.675*t,1.56+.137*Math.cos(Math.PI*2*t)-.133*t], .075, .1);
  if (n%3 === 0) {
    shape(ink, [[.275,1.218],[.304,1.226],[.54,2.37],[.517,2.374]], .118);
    shape(m.cabernet, [[.509,2.336],[-.287,2.21],[.04,2.1],[-.24,2.023],[.449,2.08]], .12);
    medallion(m.gold,.225,2.21,.065,.063,.124);
  }
}

export function silkRoad(k: Studio) {
  tesserae(k);
  const {m} = k;
  for (let j=0; j<10; j++) {
    const x=1.5+3*j;
    const {trail, medallion} = panelArt(k,x,2.379+.118*Math.sin(j),1);
    for (let i=0; i<4; i++) {
      trail([m.gold,m.bronze,m.washed,m.ochre][i], 34, t=>{
        const s = .016 + .806*t, a = 9.8*t + 1.571*i;
        return [s*Math.sin(a)*1.648,s*Math.cos(a)*.868];
      }, .05+i*.015, .016+i*.004);
    }
    medallion(m.gold,0,0,.092,.092,.032);
    for (let i=0; i<3; i++) {
      const {trail} = panelArt(k,x,.48+i*.12,1);
      trail([m.bronze,m.washed,m.ochre][i], 18, t=>[-1.5 + 3*t,.088*Math.sin(6.283*t+i)], .069, .018+i*.003);
    }
  }
  for (let i=0; i<12; i++) rider(k, 1.237+i*2.496, .493+.102*Math.sin(2.55*i), .989+.117*Math.cos(1.37*i), i);
}
