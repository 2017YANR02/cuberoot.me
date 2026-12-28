import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { between, block, type Lot, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Local datum matches space-bund-lanxin-kit. The east shopfront is at
// z = -.12. x increases towards Hong Kong Road. Dimensions are in metres.
export const ground = .1335, upper = 4.1415, ceiling = 7.545;
export const signs = [-1, 1];
export const displays = [12.22, 17.24, 22.26];
export type Finish = THREE.Material;
export type Shop = ReturnType<typeof shopKit>;

export function shopKit(lots: Lot, material: MaterialFactory) {
  const [ne, se, , nw] = lots.get('way/446934736')!.points;
  const anchor = between(se, nw, .5);
  const yaw = Math.atan2(ne[1] - se[1], ne[0] - se[0]);
  const { g, finish, group } = block('Lyceum shop interior', anchor, lots, material);
  function build() {
    const result = group();
    // The host pavement is -.44. Keep the standard new-site origin at -.65.
    for (const mesh of result.children as THREE.Mesh[]) {
      mesh.geometry.rotateY(-yaw).translate(se[0] - anchor[0], -.44 - result.position.y, se[1] - anchor[1]);
    }
    return result;
  }

  const mineral = (name: string, color: number, glow: number, rough = .64) =>
    heritageFinish(finish(name, color, .02, rough, glow), 'granite');
  const textile = (name: string, color: number, glow = .107) => finish(name, color, .009, .945, glow);
  const m = {
    mint: heritageFinish(finish('mint terrazzo', 0xa2b39c, .025, .42, .25), 'granite'),
    biscuit: mineral('unglazed biscuit', 0xdbc9a9, .235),
    green: mineral('hand glazed jade', 0x488679, .17, .39),
    grout: mineral('tile rebates', 0x978e7b, .116),
    chalk: mineral('lime plaster', 0xe3dfd1, .19, .78),
    oak: heritageFinish(finish('oiled oak', 0x996342, .023, .5, .103), 'wood'),
    walnut: heritageFinish(finish('dark joinery', 0x59392b, .021, .44, .088), 'wood'),
    steel: finish('satin steel', 0xb8bcb8, .65, .32, .112),
    black: finish('oxidised steel', 0x303433, .39, .45, .051),
    brass: finish('brass ferrules', 0xbe965d, .54, .361, .113),
    clear: regentGlass(finish('interior glazing', 0xbcd8da, .08, .19, .004)),
    lamp: finish('opal lenses', 0xfff3d8, .04, .4, 1.215),
    vellum: finish('backlit parchment', 0xfbf1d1, .012, .58, .491),
    china: finish('porcelain', 0xf4e9ce, .024, .3, .204),
    coffee: finish('espresso', 0x52392a, .025, .28, .05),
    teal: textile('deep teal upholstery', 0x285751, .141),
    cream: textile('ecru cotton', 0xe2dccb, .184),
    olive: textile('olive weave', 0x727452),
    clay: textile('fired clay linen', 0xad5640),
    sand: textile('washed ochre', 0xce9d57),
    indigo: textile('indigo denim', 0x35465f),
    mist: textile('dusty blue knit', 0x90a9ae, .134),
    ink: textile('carbon twill', 0x26282a, .081),
  };

  function add(geo: THREE.BufferGeometry, mat: Finish, at: Vec3, heading = 0) {
    if (heading) geo.rotateY(heading);
    g.add(geo, mat, at);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number,
    mat: Finish, heading = 0, edge = 0) {
    const geo = edge ? new RoundedBoxGeometry(w, h, d, 1, Math.min(edge, Math.min(w, h, d) * .45)) :
      new THREE.BoxGeometry(w, h, d);
    if (mat === m.oak || mat === m.walnut) {
      // Use metres along the long edge even when the member turns a corner.
      const { position: p, normal: n, uv } = geo.attributes;
      for (let i = 0; i < p.count; ++i) {
        const a = p.getX(i) + x, b = p.getZ(i) + z, c = p.getY(i) + y;
        if (Math.abs(n.getY(i)) > .6) uv.setXY(i, d > w ? b : a, d > w ? a : b);
        else uv.setXY(i, Math.abs(n.getX(i)) > .6 ? b : a, c);
      }
    }
    add(geo, mat, [x, y, z], heading);
  }
  function post(x: number, y: number, z: number, r: number, h: number,
    mat: Finish, top = r, sides = 10) {
    g.add(new THREE.CylinderGeometry(top, r, h, sides), mat, [x, y, z]);
  }
  function rod(a: Vec3, b: Vec3, diameter: number, mat: Finish) {
    g.beam(a, b, diameter, mat, diameter, true);
  }
  function sweep(points: Vec3[], radius: number, mat: Finish, steps: number, sides = 6) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    g.add(new THREE.TubeGeometry(path, steps, radius, sides), mat);
  }
  function turn(x: number, y: number, z: number, profile: Point[], mat: Finish, segments = 14) {
    // Open profiles have no zero-radius pole. Covers use a separate flat disc.
    g.add(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), segments), mat, [x, y, z]);
  }
  function sheet(x: number, y: number, z: number, w: number, h: number, mat: Finish, heading = 0) {
    add(new THREE.PlaneGeometry(w, h), mat, [x, y, z], heading);
  }
  // Hand-fired units have a tall narrow face and darker joints. Grout lines
  // on each plane use two different offsets to avoid crossed z-fighting.
  function courses(x0: number, x1: number, y0: number, y1: number, z: number, nx: number, ny: number,
    reverse = false, mat: Finish = m.grout) {
    const side = reverse ? -1 : 1, heading = reverse ? Math.PI : 0;
    for (let i = 1; i < nx; ++i)
      sheet(x0 + (x1 - x0) * i / nx, (y0 + y1) / 2, z + .002 * side, .005, y1 - y0, mat, heading);
    for (let i = 1; i < ny; ++i)
      sheet((x0 + x1) / 2, y0 + (y1 - y0) * i / ny, z + .003 * side, x1 - x0, .006, mat, heading);
  }
  function slab(x0: number, x1: number, z0: number, z1: number, y: number, h: number, mat: Finish) {
    box((x0 + x1) / 2, y - h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, mat);
  }
  return { g, m, build, add, box, post, rod, sweep, turn, sheet, courses, slab };
}
