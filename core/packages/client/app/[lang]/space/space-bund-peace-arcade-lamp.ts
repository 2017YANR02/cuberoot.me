import * as THREE from 'three';
import { ribbon, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

type Lantern = { iron: THREE.Material; brass: THREE.Material; opal: THREE.Material };
const turn = Math.PI / 4, sine = Math.sin(turn / 2), cosine = Math.cos(turn / 2);

// HBA's Chandelier Detail shows the same eight-sided frame above the
// revolving door and over the counters. The suspension length is independent
// of the shade diameter. The scrolls are open strips of double-sided iron.
export function peaceChandelier(g: CityGeometry, at: Vec3, m: Lantern, scale = 1, drop = 1.78) {
  const { iron, brass, opal } = m;
  const base = at[1] - drop;
  const point = (x: number, y: number, z: number): Vec3 =>
    [at[0] + scale * x, base + y * scale, at[2] + scale * z];
  const hub = (r: number, top: number, low: number, high: number, mat: THREE.Material) =>
    g.add(new THREE.CylinderGeometry(top * scale, r * scale, (high - low) * scale, 8),
      mat, point(0, (high + low) / 2, 0));
  const mount = drop / scale;
  hub(.009, .057, 0, .092, iron);
  hub(.046, .059, .089, .13, brass);
  hub(.052, .029, .968, 1.073, iron);
  if (mount > 1.1) hub(.018, .018, 1.066, mount - .022, iron);
  hub(.042, .13, mount - .118, mount - .042, brass);
  hub(.137, .166, mount - .049, mount + .002, iron);

  for (let i = 0; i < 8; ++i) {
    const a = i * turn, c = Math.cos(a), s = Math.sin(a);
    // u runs from -1 to 1 across a face. This keeps the sloped glass,
    // lead stars, scalloped skirt and the ironwork on the same octagon.
    const edge = (u: number, y: number, r: number): Vec3 =>
      point((s * cosine + c * u * sine) * r, y, (c * cosine - s * u * sine) * r);
    const shade = (profile: Point[], mat: THREE.Material) =>
      ribbon(g, profile.map(([y, r]) => edge(-1, y, r)), profile.map(([y, r]) => edge(1, y, r)), mat);
    shade([[.083,.032],[.168,.332],[.287,.433],[.459,.647]], opal);
    shade([[.16,.336],[.177,.349]], iron);
    shade([[.276,.437],[.302,.471]], iron);
    shade([[.455,.655],[.486,.693]], iron);
    shade([[.484,.693],[.493,.685]], brass);
    // The glass is suspended inside the pierced outer skirt. A wide lip
    // covers the top edge, including the view down from upper windows.
    shade([[.489,.679],[.489,.012]], opal);

    const rib = (from: Vec3, to: Vec3, width: number, mat = iron) =>
      g.beam(from, to, width * scale, mat);
    const joint = edge(1,.48,.68);
    const neck = edge(1,.834,.217);
    rib(edge(1,.087,.034), edge(1,.169,.343), .015);
    rib(edge(1,.163,.34), edge(1,.293,.455), .02);
    rib(edge(1,.283,.447), joint, .023);
    rib(joint, neck, .019);
    rib(neck, edge(1,1.014,.043), .016);
    rib(neck, edge(-1,.834,.217), .014, brass);
    // Triangular leaded tracery across the milky glass.
    const crown = edge(0,.287,.453);
    for (const sign of [-1,1]) {
      rib(edge(sign,.166,.344), crown, .012);
      rib(edge(sign,.286,.452), edge(0,.169,.345), .009);
    }
    rib(edge(0,.171,.346), crown, .009);

    // Draw the two facing S-scrolls in the inclined plane of each skirt.
    // A band has real gaps at the volute and remains thin from below.
    for (const sign of [-1,1]) {
      const outer: Vec3[] = [], inner: Vec3[] = [];
      const curl = (x: number, y: number, dx: number, dy: number) => {
        const k = .0105 / Math.hypot(dx, dy);
        const offset = (d: number) => {
          const h = y + d * k * dx;
          const r = .484 + (h - .29) * 1.064;
          return edge(sign * (x - d * k * dy) / (sine * r), h, r);
        };
        outer.push(offset(-1));
        inner.push(offset(1));
      };
      curl(.144,.292,-.19,.038);
      curl(.064,.321,-.049,.042);
      for (let j = 0; j <= 17; ++j) {
        const t = j * .443, a = -.669 + t, r = .088 - .0093 * t;
        const u = Math.cos(a), v = Math.sin(a);
        curl(.106 - r * u, .397 + r * .84 * v, .0093*u+r*v, .84*(-.0093*v+r*u));
      }
      ribbon(g, outer, inner, iron);
      // A smaller pair of spirals is visible from directly below. Follow
      // the actual slope of the glass, offset by the depth of the leading.
      const scroll = (d: number) => Array.from({length:12},(_,j)=>{
        const phi = j*.636, r = .043-.0032*j+d*.0054;
        const x = .039+r*Math.cos(phi), radius = .243+r*Math.sin(phi);
        return edge(sign*x/(sine*radius),.078+(radius-.032)*.28333,radius);
      });
      ribbon(g,scroll(1),scroll(-1),iron);
    }
    const foot = edge(1,.298,.463);
    rib(foot, edge(1,.293,.499), .026, brass);
  }
}
