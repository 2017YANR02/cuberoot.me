import { DoubleSide, Vector3 } from 'three';
import { block, localFace } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { foundationBottom } from './space-shanghai-banks31-shiliupu-kit';

// This part of Pujiang Cloud descends in the gap between the two passenger
// halls. Do not lay another skin on either of the existing rooftop sections.
// The base is a shallow light well at the promenade grade. No ground cut.
export const cloud: ShanghaiSite & { maxDistance: number; baseSite: string } = {
  key: 'shiliupuCloud', ways: [], requires: [515758765, 515758786],
  baseSite: 'bundShiliupuPort', maxDistance: 480,
  build(lots, material) {
    const { g, finish, group } = block('Shiliupu Pujiang Cloud', [-540, 2572.8], lots, material);
    const f = localFace(0, 0, Math.PI / 4);
    const shell = new Members(g, exteriorFinish(finish('White steel ribs', 0xdde4e0, .22, .39, .096), 'aluminium'));
    const frame = new Members(g, finish('Stainless brackets', 0x94a1a9, .56, .28, .067));
    const panes = new Members(g, architecturalGlass(finish('Laminated canopy', 0x91b7c4, .18, .16, .001)));
    const lining = new Members(g, finish('Recessed well', 0x273947, .26, .46, .031));
    const screen = new Members(g, architecturalGlass(finish('Guard glass', 0x8aabb8, .22, .19, .001)));
    const blue = new Members(g, outlineLight(finish('Blue underlighting', 0x133eff, .1, .28, 3.24)));
    const pink = new Members(g, outlineLight(finish('Violet arc', 0xdb23e7, .1, .29, 2.35)));
    blue.material.side = pink.material.side = DoubleSide;
    const count = 28;
    const angle = (i: number) => Math.PI * 2 * i / count;
    // Centreline samples are [horizontal growth, elevation]. Separate the
    // steep throat, the curved transition and the elongated downstream tip.
    const profile = [[0, .286], [.037, 2.13], [.083, 3.97], [.142, 5.566], [.221, 7.212],
      [.322, 8.55], [.45, 9.552], [.591, 10.146], [.731, 10.365], [.866, 10.52], [1, 10.64]];
    const last = profile.length - 1;
    function node(i: number, j: number) {
      const [t, y] = profile[j];
      const a = angle(i);
      const x = Math.cos(a), z = Math.sin(a);
      const squash = (1 - .347 * (2 * x * z) ** 2) ** -.5;
      const radius = 2.52 * (1 - t) + t * squash * 12.24;
      const tip = Math.max(0, x) ** 2 * t * t;
      const u = x * radius + 20.26 * tip;
      const d = z * (1.66 * (1 - t) + t * squash * 10.09) - 4.57 * tip;
      const height = y + t * (1.09 * Math.sin(2 * a - .26) + 1.26 * tip);
      return f(u, height, d);
    }
    // Follow the underside of each *inclined* steel member. A constant
    // vertical offset would bury the lighting on the steep return.
    function lights(p: Vec3, q: Vec3, width: number, depth: number, m: Members) {
      const along = new Vector3(...q).sub(new Vector3(...p)).normalize();
      const side = new Vector3(along.z, 0, -along.x).normalize();
      const soffit = along.clone().cross(side).multiplyScalar(-depth / 2 - .009);
      const edge = (a: Vec3, s: number) => new Vector3(...a).add(soffit).addScaledVector(side, s * width / 2).toArray();
      m.quad(edge(p, -1), edge(p, 1), edge(q, 1), edge(q, -1));
    }
    const point = (i: number, u: number, d: number, y: number) =>
      f(u * Math.cos(angle(i)), y, d * Math.sin(angle(i)));
    const well = (n: number, h: number) => point(n, 5.76, 4.63, h);
    const points = Array.from({ length: count }, (_, i): [number, number] => {
      const [x, , z] = well(i, 0);
      return [x, z];
    });
    g.extrude({ points }, foundationBottom, .274 - foundationBottom, lining.material);
    for (let i = 0; i < count; i++) {
      for (let j = 0; j <= last; j++) {
        const a = node(i, j), b = node(i + 1, j);
        shell.strut(a, b, j === last ? .275 : .104, 4, j === last ? .326 : .182);
        lights(a, b, j === last ? .193 : .085, j === last ? .326 : .182, j === 7 ? pink : blue);
        if (j === last) break;
        const c = node(i, j + 1), d = node(i + 1, j + 1);
        panes.quad(a, b, d, c);
        shell.strut(a, c, .135, 4, .235);
        // A separate inset line follows the throat, then turns up with
        // the long glass lobes. The steel remains white in daylight.
        lights(a, c, .116, .235, blue);
      }
      screen.quad(well(i, .35), well(i, 1.39), well(i + 1, 1.39), well(i + 1, .35));
      frame.strut(well(i, .234), well(i, 1.45), .066);
      frame.strut(well(i, 1.45), well(i + 1, 1.45), .108);
      lining.strut(well(i, .283), well(i + 1, .283), .219, 4, .258);
    }
    // Carry the overhang on two pairs of stanchions, upstream of the trees.
    for (const i of [3, 25, 9, 19]) {
      const [x, h, z] = node(i, last - 1);
      const at = (y: number): Vec3 => [x, y, z];
      shell.strut(at(.227), at(h), .386, 8);
      frame.strut(at(foundationBottom), at(.61), .659, 8);
      frame.strut(at(h - .516), at(h - .167), .491, 8);
      for (const s of [-1, 1]) frame.strut(at(h - 1.046), node(i + s, last - 1), .088);
    }
    for (const m of [shell, frame, panes, lining, screen, blue, pink]) m.flush();
    return group();
  },
};
