import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import { stock } from './space-shanghai-hami-explore-craft';

// The pavilion's pivot has a silvered face and a back of irregular sheets
// of translucent mica. The clipped boundaries are geometry, not a texture.
// https://imagepphcloud.thepaper.cn/pph/image/331/364/683.jpg
function flakes(k: Studio, radius: number) {
  const fract = (i: number) => .5 + .5 * Math.sin(i * 81.12 + 13.26 * Math.cos(i * 3.178));
  const sites = Array.from({ length: 87 }, (_, i): Point => {
    const r = radius * Math.sqrt((i + .32) / 87) * (.91 + .14 * fract(i));
    const a = i * 2.39996 + .124 * fract(i + 21);
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  const rim = Array.from({ length: 80 }, (_, i): Point => [
    radius * Math.cos(i * pi / 40), radius * Math.sin(i * pi / 40),
  ]);
  const faces: number[][] = [[], []];
  for (const [i, p] of sites.entries()) {
    let shape = rim;
    for (const q of sites) {
      if (q === p) continue;
      const dx = q[0] - p[0], dy = q[1] - p[1];
      const offset = .5 * (dx * (p[0] + q[0]) + dy * (p[1] + q[1])) - .0029 * Math.hypot(dx, dy);
      const dist = ([x, y]: Point) => x * dx + y * dy - offset;
      const cut: Point[] = [];
      shape.forEach((a, j) => {
        const b = shape[(j + 1) % shape.length];
        const u = dist(a), v = dist(b);
        if (u < 0) cut.push(a);
        if ((u < 0) !== (v < 0)) {
          const t = u / (u - v);
          cut.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      });
      shape = cut;
    }
    if (shape.length < 3) continue;
    const centre: Point = [0, 0];
    for (const [x, y] of shape) { centre[0] += x / shape.length; centre[1] += y / shape.length; }
    const rows = faces[fract(18 + i) < .37 ? 0 : 1];
    for (const [j, a] of shape.entries()) {
      const b = shape[(j + 1) % shape.length];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .00006) rows.push(...centre, .038, ...a, .038, ...b, .038);
    }
  }
  for (const [j, vertices] of faces.entries()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
    geo.computeVertexNormals();
    k.add(j ? k.m.satin : k.m.glow, geo);
  }
}

export function moon(k: Studio) {
  const { m, add, disc, ring } = k;
  k.place(.319, 1.646, -6.404, -1.51, () => {
    const r = 1.382;
    add(m.bronze, new THREE.CylinderGeometry(r, r, .067, 80).rotateX(pi / 2));
    add(m.shell, new THREE.CircleGeometry(r - .011, 80), 0, 0, .0351);
    flakes(k, r - .017);
    // Only the one silvered plane is sent to the shared mirror resolver.
    add(m.spa, new THREE.CircleGeometry(r - .017, 80).rotateY(pi), 0, 0, -.0355);
    for (const s of both) ring(m.gold, 0, 0, s * .033, r - .008, .009, r - .008, true, 76);
    disc(m.bronze, 0, -1.435, 0, .027, .14, .027, 1, 12);
    disc(m.bronze, 0, -1.493, 0, .068, .03, .068, 1, 16);
    disc(m.bronze, 0, 1.463, 0, .032, .193, .032, 1, 12);
    disc(m.gold, 0, 1.528, 0, .078, .032, .078, 1, 16);
  });
}

// An original pine, cliffs and a little gabled pavilion. Tapered brush
// strokes follow the paper rather than substituting a billboard painting.
export function paintedScreen(k: Studio) {
  const { m } = k;
  k.place(-.603, .142, -4.126, 0, () => {
    let order = 0;
    function line(path: Point[], width: number, material = m.walnut) {
      const z = .0024 + .000021 * ++order;
      // Taper each segment independently so the short, reversed brush
      // strokes in the pine needles never twist the strip inside out.
      for (let i = 1; i < path.length; ++i) {
        const [a, b] = path[i - 1], dx = path[i][0] - a, dy = path[i][1] - b;
        const d = Math.hypot(dx, dy);
        if (d < .0001) continue;
        k.strip(material, 1, (u, high) => {
          const f = (i - 1 + u) / (path.length - 1);
          const t = (high ? .5 : -.5) * width * (1.25 - 1.04 * f) / d;
          return [a + u * dx - t * dy, b + u * dy + t * dx, z];
        });
      }
    }
    const ridges: Point[][] = [
      [[-.74,.36],[-.58,.66],[-.351,.76],[-.205,1.04],[.012,1.139],[.18,1.336],[.376,1.311],[.591,1.063],[.76,.994]],
      [[-.73,1.312],[-.56,1.428],[-.377,1.611],[-.182,1.674],[-.08,1.886],[.116,1.919],[.211,2.013],[.36,1.885],[.617,1.788],[.751,1.77]],
      [[-.73,.21],[-.559,.272],[-.263,.325],[-.141,.46],[.09,.541],[.204,.635],[.475,.58],[.59,.626],[.748,.565]],
    ];
    for (const [j, ridge] of ridges.entries()) {
      line(ridge, .013, j ? m.ochre : m.walnut);
      for (let n = 0; n < 22; n++) {
        const [x, y] = ridge[1 + n % (ridge.length - 2)];
        const dx = Math.sin(19.07 * n + j * 4.2) * .073;
        line([[x + dx, y - .013], [x + dx * .56 - .046, y - .094],
          [x + 1.67 * dx - .102, y - .165 - .042 * Math.sin(n)]], .004, m.ochre);
      }
    }
    const crown = (x: number, y: number, r: number) => {
      for (let j = 0; j < 16; ++j) {
        const a = j * 2.3999, w = r * (.33 + .63 * Math.sin(j * .424));
        const dx = w * Math.cos(a), dy = .52 * w * Math.sin(a);
        line([[x + dx * .69, y + dy * .53], [x + dx, y + dy], [x + dx * .81 + .029, y + dy + .021]], .008);
      }
    };
    line([[-.507,.267],[-.413,.55],[-.239,.672],[-.242,.825],[-.132,.945],[-.193,1.156],[-.106,1.29]], .048);
    line([[-.285,.726],[-.105,.811],[.13,.803],[.369,.949],[.532,.973]], .023);
    line([[-.194,.958],[-.426,1.085],[-.598,1.16]], .022);
    for (const [x, y, r] of [[-.114,1.29,.19],[-.559,1.132,.147],[.535,.967,.158],[.32,.939,.144],[-.29,1.206,.097],[.091,.841,.128]]) crown(x,y,r);
    const edge = -.337;
    for (const s of both) {
      line([[edge + .206 * s,1.851],[edge + .139 * s,1.837],[edge,1.928]], .012);
      line([[edge + .147 * s,1.84],[edge + .147 * s,1.677]], .008);
    }
    for (let j = 0; j < 7; ++j) {
      const x = edge - .123 + j * .041;
      line([[x,1.82],[x,1.71]], .0041);
    }
    for (const y of [1.699,1.727,1.819]) line([[edge - .177,y],[edge + .184,y]], .0061);
    stock(k, m.ruby, .565, .32, .007, .051, .081, .003);
    stock(k, m.grey, .565, .32, .009, .043, .072, .002);
    for (const s of both) stock(k, m.ruby, .565 + .011 * s, .323, .0106, .006, .052, .002);
  });
}
