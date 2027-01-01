import * as THREE from 'three';
import { between, front, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { curvedSign, ground, lattice, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { quayEnd, quayWalls, yuanwangKey } from './space-shanghai-banks31-jiangnan-dock-plan';

// A moored exhibit at its former shipyard. Not a second navigable vessel.
// Dimensions from CNSA and fittings from the 2021 World Expo Museum visit
// and the 2025 Shanghai city heritage photographs, see the reference file.
// https://www.cnsa.gov.cn/n6758968/n6758973/c6771556/content.html
export const yuanwang: ShanghaiSite = {
  key: yuanwangKey, ways: [441878350],
  build(lots, material, font) {
    const { g, outline, axes, paint, post, box, foundation } = yard('Yuanwang 1 at No 2 Dock', [-1365, 6366], lots, material);
    const p = outline(441878350);
    // The sharp inland end is the bow. The helicopter deck looks out to
    // the river. Local +z runs to the stern, +x is starboard.
    const { build } = axes(p[10], between(p[3], p[4], .5), true);
    const enamel = paint('China white', 0xe4e7de, .21, .49, .222);
    enamel.material.side = THREE.DoubleSide;
    const topside = paint('Hull plates', 0xc6cece, .294, .47, .134, 'aluminium');
    const deck = paint('Sea green deck', 0x427e67, .136, .56, .104);
    const flood = paint('Floodlit reflectors', 0xf1e7d5, .161, .496, .736);
    flood.material.side = THREE.DoubleSide;
    const dark = paint('Ports and anchor', 0x192327, .39, .41, .041);
    const rail = paint('Guard rails', 0xc2c7c5, .46, .357, .125);
    const glass = paint('Wheelhouse windows', 0x1e3949, .272, .21, .042, 'glass');
    const slate = paint('Funnel', 0x536782, .254, .476, .106);
    const yellow = paint('Lifeboats', 0xf1932c, .089, .481, .259);
    const red = paint('Funnel markings', 0xad3023, .192, .49, .483);
    const light = paint('Deck lamps', 0xffefd6, .11, .296, 2.168);
    const concrete = paint('Dock edge', 0x837970, .041, .802, .062, 'promenade');
    // The ship and the 32 m wide dock sit just inland of the mapped bank.
    // Shade the apron below the hull, leaving the Huangpu polygon alone.
    foundation(dark, 0, .259, 95.63, 31.46, 189.13);
    // Guard the open end visible in the entrance photograph. Its base
    // spans the exact gap between the two side walls, below the bow.
    foundation(concrete,0,.277,quayEnd.z,quayEnd.w,quayEnd.d);
    for(let i=0;i<=20;i++) {
      const x=quayEnd.w*(i/20-.5);
      box(dark,x,.782,quayEnd.z,.073,1.127,.107);
      box(rail,x,.311,quayEnd.z,.161,.094,.171);
    }
    for(let i=0;i<=5;i++) {
      const y=.407+i*.186,r=i===5?.071:.034;
      box(i===5?rail:dark,0,y,quayEnd.z,quayEnd.w+.061,r,r);
    }

    // Waterline and flare differ greatly at the bow. Each row stores
    // station, deck half-breadth, exposed deck height and knuckle offset.
    const stations = [
      [0, .25, 13.6, 8.4], [2.7, 2.14, 13.27, 7.3], [7, 4.16, 12.85, 5.9],
      [12, 6.08, 12.32, 4.44], [17, 7.53, 11.82, 3.02], [30, 9.18, 10.94, .85],
      [38, 10.05, 10.72, .3], [49, 11.08, 10.54, 0], [57, 11.3, 10.42, 0],
      [73, 11.3, 10.42, 0], [119, 11.3, 10.42, 0], [145, 11.3, 10.42, 0],
      [155, 11.11, 10.42, -.08], [169, 10.37, 10.42, -.47], [178, 9.47, 10.42, -1.16],
      [185, 8.07, 10.42, -2.41], [189, 6.95, 10.42, -4.61], [191, 6.03, 10.42, -6.05],
    ];
    function point(i: number, s: number, level: number): Vec3 {
      const [z, width, h, retreat] = stations[i];
      const t = [1, .91, .574, 0][level];
      const w = width * (1 - t * (.09 + .087 * Math.abs(retreat)));
      return [s * w, [ground, 1.12, 4.65, h][level], z + retreat * t];
    }
    for (let i = 1; i < stations.length; i++) {
      for (const s of signs) {
        const [a, b] = s > 0 ? [i - 1, i] : [i, i - 1];
        for (let j = 0; j < 3; j++) {
          (j ? topside : deck).quad(point(a, s, j), point(a, s, j + 1),
            point(b, s, j + 1), point(b, s, j));
        }
        const p = point(a, s, 3), q = point(b, s, 3);
        enamel.strut(p, q, .185);
        rail.strut([p[0], p[1] + .94, p[2]], [q[0], q[1] + .94, q[2]], .102);
        const posts = Math.ceil(Math.abs(p[2] - q[2]) / 3.71);
        for (let n = 0; n < posts; n++) {
          const u = n / posts, x = p[0] + u * (q[0] - p[0]), h = p[1] + u * (q[1] - p[1]);
          const z = p[2] + u * (q[2] - p[2]);
          rail.strut([x, h - .05, z], [x, h + 1, z], .079);
          if ((n + i) % 2 === 0 && z > 3 && z < 188) {
            // Spaced fixtures just inside the deck edge. The No 2 dock
            // has no continuous luminous strip at pavement height.
            box(rail, x - s*.07, h + .194, z, .219, .354, .277);
            box(light, x - s*.063, h + .368, z, .241, .127, .284);
          }
        }
      }
      deck.quad(point(i - 1, -1, 3), point(i, -1, 3), point(i, 1, 3), point(i - 1, 1, 3));
    }
    const last = stations.length - 1;
    for (let i = 0; i < 3; i++) {
      const m = i ? topside : deck;
      m.quad(point(0, -1, i), point(0, -1, i + 1), point(0, 1, i + 1), point(0, 1, i));
      m.quad(point(last, 1, i), point(last, 1, i + 1), point(last, -1, i + 1), point(last, -1, i));
    }

    for (const s of signs) {
      // Each paint mark follows the actual two triangles of its plate.
      // The straight run and the flare have different slopes.
      const skin: Vec3[][] = [];
      for (let i = 1; i < stations.length; i++) {
        const [a, b] = s > 0 ? [i - 1, i] : [i, i - 1];
        const p = point(a, s, 2), q = point(a, s, 3), r = point(b, s, 3), t = point(b, s, 2);
        skin.push([p, q, r], [p, r, t]);
      }
      function hull(z: number, h: number): Vec3 {
        for (const [a, b, c] of skin) {
          const dy = b[1] - a[1], dz = b[2] - a[2], ey = c[1] - a[1], ez = c[2] - a[2];
          const determinant = dy * ez - dz * ey;
          const u = ((h - a[1]) * ez - (z - a[2]) * ey) / determinant;
          const v = (dy * (z - a[2]) - dz * (h - a[1])) / determinant;
          if (u >= -.0001 && v >= -.0001 && u + v <= 1.0001)
            return [a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v + .041 * s, h, z];
        }
        throw new Error('Yuanwang hull marking leaves the ship');
      }
      function roundel(z: number, h: number, r: number) {
        const point = (j: number) => hull(z + s * r * Math.sin(j * Math.PI / 3), h + r * Math.cos(j * Math.PI / 3));
        for (let i = 0; i < 6; i++) dark.triangle(hull(z, h), point(i), point(i + 1));
      }
      for (let z = 38; z <= 155; z += 2.2) {
        if (z % 14 > 11) continue;
        for (const h of [5.29, 8.57]) roundel(z, h, .225);
      }
      const nameplate: Face = (u, h) => hull(23.41 - s * u, h);
      curvedSign(dark, nameplate, font, '望 1', 1.64, 8.88, 4.44, 2.21, .207);
      curvedSign(dark, nameplate, font, 'YUANWANG', -1.14, 6.88, 5.86, .64, .133);
      // The simplified 远 of the bow inscription is outside the font subset.
      for (const path of ['01 12', '04 14 17 08', '17 39 99', '41 81', '34 94',
        '54 56 37', '74 77 97 96']) {
        const stroke = path.split(' ').map(pair => {
          const h = 9.94 - +pair[1] * .237;
          return nameplate(-4.09 + +pair[0] * .246 + .207 * (h - 8.88), h);
        });
        for (let i = 1; i < stroke.length; i++) lattice(dark, stroke[i - 1], stroke[i], .133, [s, 0, 0]);
      }
      const x = hull(13.65, 7.38)[0];
      dark.strut([x, 8.3, 13.19], [x, 6.55, 13.83], .237);
      for (const side of signs)
        dark.strut([x, 6.55, 13.83], [x, 7.04, 13.83 + side], .273);
      for (let j = 0; j < 3; j++)
        roundel(6.35 + j * 1.25, 12.01 - j * .1, .234);
      const lip=quayWalls[s > 0 ? 1 : 0];
      foundation(concrete, lip.x, .93, lip.z, lip.w, lip.d);
      box(rail, lip.x, .928, lip.z, lip.w+.093, .113, lip.d+.04);
      const rx=s*quayEnd.w/2;
      for(let i=1;i<=93;i++)box(dark,rx,1.148,quayEnd.z+i*2.029,.062,.392,.067);
      for(const y of [1.149,1.337])box(rail,rx,y,lip.z,.062,.062,lip.d);
      for(let i=0;i<31;i++) {
        const z=4.616+i*6;
        box(dark, lip.x-s*.147, 1.044, z, .307, .178, .429);
        box(light, lip.x-s*.239, 1.136, z, .147, .046, .297);
      }
      for (let z = 7; z < 188; z += 12) {
        post(dark, s * 15.85, z, .83, 1.38, .235);
        box(dark, s * 15.85, 1.425, z, .51, .123, .863);
      }
    }

    function deckhouse(w: number, z0: number, z1: number, foot: number, crown: number, bridge = false) {
      const shape: Plan = [[-w + 2.1, z0], [w - 2.1, z0], [w, z0 + 1.87], [w, z1], [-w, z1], [-w, z0 + 1.87]];
      g.extrude({ points: shape }, foot, crown - foot, enamel.material);
      g.extrude({ points: shape.map(([x, z]) => [1.023 * x, z + (z > z0 + 3 ? .19 : -.2)]) },
        crown - .18, .238, deck.material);
      sides(shape, (a, b, i, span) => {
        const f = front(a, b);
        const panes = Math.max(1, Math.round(span / (bridge ? 1.22 : 1.71)));
        const h = crown - (bridge ? 1.95 : 1.71);
        for (let j = 0; j < panes; j++) {
          if (!bridge && (i + j) % 6 === 3) continue;
          const x = ((j + .5) / panes - .5) * span, half = bridge ? .523 : .282;
          sheet(glass, f, h, h + (bridge ? 1.26 : .77), x - half, x + half, .062);
        }
        box(rail, 0, crown - .061, .113, span + .077, .172, .191, f);
        if (span > 10) {
          rail.strut(f(-span / 2, crown + .91), f(span / 2, crown + .91), .065);
          for (let j = .3; j < span; j += 3.92)
            rail.strut(f(j - span / 2, crown + .91), f(j - span / 2, crown), .072);
        }
      });
    }
    deckhouse(8.21, 36.5, 160.65, 10.31, 13.63);
    deckhouse(8.68, 36.32, 72, 13.64, 16.61);
    deckhouse(7.05, 37.3, 68.52, 16.63, 19.62);
    deckhouse(9.1, 36.48, 47.52, 19.66, 22.5, true);
    deckhouse(4.8, 51.6, 63.3, 19.68, 21.97);
    deckhouse(5.53, 91.52, 114.72, 13.68, 16.69);
    deckhouse(3.95, 115.1, 130.23, 13.68, 16.11);
    deckhouse(4.21, 133.9, 143.11, 13.68, 16.86);

    function dome(x: number, y: number, z: number, radius: number) {
      post(rail, x, z, y, y + .55, radius * .86);
      g.add(new THREE.SphereGeometry(radius, 12, 6), enamel.material, [x, y + radius * .78, z]);
    }
    for (const x of [-5.95, 0, 5.95]) dome(x, 22.565, 40.29, x ? 1.456 : 1.86);
    dome(0, 16.745, 99.7, 3.186);
    dome(0, 16.745, 105.94, 1.786);

    // Open ribbed reflectors rather than solid radar balls. The three
    // elevations and different diameters distinguish this ship from the
    // passenger vessels. These are decorative representations only.
    function dish(z: number, radius: number, bottom: number, stem: number) {
      post(enamel, 0, z, bottom, stem - .95, radius * .486, radius * .255, 14);
      post(rail, 0, z, stem - 1.01, stem - .54, radius * .345, radius * .345, 14);
      post(flood, 0, z, stem - .54, stem + .32, radius * .227);
      const spoke = (i: number, r: number): Vec3 => {
        const t = 2 * Math.PI * i / 18;
        return [radius * r * Math.sin(t), stem + radius * (.045 + .389 * r * r), z + radius * r * Math.cos(t)];
      };
      for (let k = 0; k < 18; k++) {
        const next = (k + 1) % 18;
        for (const r of [.5, 1]) {
          const a = spoke(k, r), b = spoke(next, r);
          if (r === .5) flood.triangle([0, stem + radius * .045, z], a, b);
          else flood.quad(spoke(k, .5), a, b, spoke(next, .5));
          rail.strut(a, b, .123, 4, .103);
        }
        rail.strut(spoke(k, 1), [0, stem - .57, z], .101);
        if (k % 3 === 0) {
          const t=k*Math.PI/9;
          const a=radius*Math.sin(t), b=radius*Math.cos(t);
          const v:Vec3=[a*.372,stem-.852,z+b*.372];
          rail.strut([a*.136,stem-.852,z+b*.136],v,.13);
          box(rail,v[0],v[1]+.045,v[2],.354,.182,.359);
          box(light,v[0],v[1]+.148,v[2],.319,.062,.327);
          const x=a*.56, q=z+b*.56;
          box(rail,x,bottom+.092,q,.317,.258,.327);
          box(light,x,bottom+.221,q,.277,.083,.301);
        }
        if (k % 6 === 0) {
          dark.strut(spoke(k, .93), [0, stem + radius * .736, z], .072);
        }
      }
      post(rail, 0, z, stem + radius * .687, stem + radius * .82, .245);
    }
    dish(82.48, 5.63, 13.68, 25.73);
    dish(116.51, 4.97, 16.16, 25.56);
    dish(136.78, 4.37, 16.92, 24.79);

    for (const z of [43.37, 151.42]) {
      const h = z < 100 ? 36.85 : 31.58;
      post(rail, 0, z, z < 100 ? 22.53 : 13.69, h, .66, .238);
      for (let j = 0; j < 3; j++) {
        const y = h - 2.23 - 2.5 * j, w = 4.3 - j * .46;
        box(enamel, 0, y, z, w * 2, .21, .36);
        for (const s of signs) {
          rail.strut([0, y - 1.89, z], [s * (w - .43), y, z], .089);
          dark.strut([s * w, y, z], [s * w, y + 1.37, z], .074);
          if(j!==1) {
            box(rail,s*(w-.28),y+.198,z,.313,.197,.317);
            box(light,s*(w-.28),y+.277,z,.284,.126,.231);
          }
        }
      }
      box(dark, 0, h - .389, z, 4.61, .378, .536);
      post(red, 0, z, h, h + .32, .112);
    }
    post(rail, 0, 2.79, 13.29, 21.56, .089);
    for (const [z, r] of [[8.4, .834], [13.53, 1.15], [23.42, 1.665], [29.97, 1.213]]) {
      const h = z < 10 ? 12.88 : z < 15 ? 12.41 : z < 26 ? 11.61 : 11.19;
      for (const s of signs) {
        const x = (z < 17 ? .187 : .189) * s * z;
        post(deck, x, z, h - .52, h + .427, r, r, 8);
        post(rail, x, z, h + .408, h + .704, r * .778, r * .778, 8);
      }
    }
    // Dressing lines follow shallow curves between the two masts.
    // The moored exhibit has no moving deck equipment.
    for (const fabric of [red, yellow, slate]) fabric.material.side = THREE.DoubleSide;
    for (const [z0, y0, z1, y1, dip] of [[2.79, 21.53, 43.37, 36.62, 1.266],
      [43.37, 36.62, 151.42, 31.49, 2.16], [151.42, 31.49, 190.28, 15.816, 1.016]]) {
      const at = (t: number): Vec3 => [0, y0 + t * (y1 - y0) - dip * 4 * t * (1 - t), z0 + t * (z1 - z0)];
      const sections = Math.ceil((z1 - z0) / 4.21);
      for (let i = 0; i < sections; i++) {
        rail.strut(at(i / sections), at((i + 1) / sections), .059);
        const [, y, z] = at((i + .5) / sections);
        const flag = [red, enamel, yellow, slate][(i + sections) % 4];
        const corner: Vec3 = [1.244, y - 1.06, z + .44];
        const a = at((i + .402) / sections), b = at((i + .598) / sections);
        const fold: Vec3 = [.689, y - .807, z + .048];
        flag.triangle(a, b, fold);
        flag.triangle(fold, b, corner);
      }
    }
    // The broad twin stacks carry a red star on a white band.
    for (const s of signs) {
      const x = s * 3.42, z = 154.41;
      const silhouette: Plan = [[x - 1.68, z - 3.06], [x + 1.68, z - 3.06], [x + 2.097, z + 3.56], [x - 2.097, z + 3.56]];
      for (const [m, h, d] of [[slate, 13.65, 7.12], [enamel, 20.79, 4.11], [dark, 24.91, 1.86]] as const)
        g.extrude({ points: silhouette }, h, d, m.material);
      const star: Vec3 = [x + s * 1.996, 22.93, z - .48];
      const ray = (n: number): Vec3 => {
        const t = n * Math.PI / 5, r = n % 2 ? .499 : 1.345;
        return [star[0] - .063 * r * Math.sin(t), star[1] + r * Math.cos(t), star[2] - s * r * Math.sin(t)];
      };
      for (let n = 0; n < 10; n++) red.triangle(star, ray(n + 1), ray(n));
      for (const dy of [-.95, -.406, .133, .68]) for (const side of signs) {
        const wave = (i: number): Vec3 => {
          const offset = (i - 2) * .509 + side * 1.918;
          return [x + s * (1.923 + .063 * offset), star[1] + dy + .159 * (i % 2), z + offset];
        };
        for (let i = 0; i < 4; i++) lattice(slate, wave(i), wave(i + 1), .151, [s, 0, 0]);
      }
      for (const station of [135.87, 145.18, 154.32]) {
        const at = s * 8.84;
        const boat = new THREE.SphereGeometry(1, 10, 6).scale(1.36, 1.4, 4.09);
        g.add(boat, yellow.material, [at, 16.21, station]);
        box(dark, at, 16.192, station, 2.79, .172, 6.383);
        box(enamel, at, 17.55, station, 1.79, .571, 2.68);
        for (const dz of [-2.51, 2.51]) {
          rail.strut([s * 6.57, 13.67, station + dz], [at, 18.42, station + dz], .229);
          rail.strut([at, 18.42, station + dz], [at, 17.14, station + dz], .117);
        }
      }
      // Open rail at the wheelhouse and forward crane deck.
      for (let z = 42; z < 70; z += 5.97) {
        box(enamel, s * 9.273, 12.32, z, .61, 3.66, .78);
        box(light, s * 9.25, 13.68, z + 1.55, .387, .104, 1.877);
      }
      box(enamel, s * 9.1, 14.02, 56.36, 1.87, .493, 31.32);
      box(deck, s * 9.106, 14.31, 56.36, 1.918, .105, 31.38);
      // The two folded deck cranes are visible in the museum's side views.
      const pedestal = s * 6.43;
      post(enamel, pedestal, 123.59, 13.68, 16.53, .746, .727, 8);
      post(rail, pedestal, 123.59, 16.51, 17.016, .817, .817, 8);
      box(enamel, pedestal, 17.56, 123.59, 1.46, 1.18, 1.947);
      enamel.strut([pedestal, 17.69, 123.33], [pedestal, 19.46, 115.86], .614, 4, .837);
      rail.strut([pedestal, 16.66, 123.31], [pedestal, 18.58, 118.42], .237);
      rail.strut([pedestal, 19.46, 115.86], [pedestal, 14.17, 115.86], .069);
      box(red, pedestal, 14.23, 115.86, .285, .338, .33);
      for (const z of [161.13, 166.19]) {
        post(dark, s * 8.91, z, 10.42, 10.867, .305, .305, 8);
        box(rail, s * 8.91, 10.93, z, .718, .174, 1.24);
      }
    }
    const target = (n: number, r: number): Vec3 =>
      [r * Math.sin(n * Math.PI / 18), 10.485, 178 + r * Math.cos(n * Math.PI / 18)];
    for (let n = 0; n < 36; n++) {
      for (const [m, r, thickness] of [[yellow, 8.184, .27], [enamel, 7.8, .103], [enamel, 3.61, .171]] as const)
        m.quad(target(n, r), target(n + 1, r), target(n + 1, r - thickness), target(n, r - thickness));
    }
    lattice(enamel, [-3.52, 10.49, 178], [3.52, 10.49, 178], .325, [0, 1, 0]);
    lattice(enamel, [0, 10.49, 174.47], [0, 10.49, 181.53], .325, [0, 1, 0]);
    post(rail, 0, 190.28, 10.433, 16, .075);
    return build();
  },
};
