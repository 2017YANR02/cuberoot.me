import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { tailongGarden } from './space-shanghai-banks31-laobaidu-tailong-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { localFace, panel, planPoint, type block, type Face, type Plan } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import { Members } from './space-shanghai-tower-members';

export function gardenKit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const { heading } = tailongGarden;
  const frame = localFace(0, 0, heading);
  const at = (x: number, z: number, a = 0) => localFace(...planPoint(frame, x, z), heading + a);
  const tree = courtyardTrees(site, 'Riverbank canopies', 0x574e6a, .012, .614);
  const finishes = {
    granite: new Members(g, finish('Honed granite', 0x95887f, .075, .725, .043)),
    slab: new Members(g, finish('Paving blocks', 0xa0a1a6, .056, .844, .028)),
    cream: new Members(g, finish('Pale coping', 0xe1d9cb, .143, .582, .061)),
    reveal: new Members(g, finish('Basalt joints', 0x393c3d, .119, .738, .024)),
    slat: new Members(g, finish('Teak strips', 0x91553b, .061, .697, .036)),
    leaves: new Members(g, bedding(finish('Boxwood', 0x425c30, .014, .826, .022))),
    grass: new Members(g, bedding(finish('Zoysia', 0x74833d, .015, .865, .023))),
    red: new Members(g, bedding(finish('Azaleas', 0x831f38, .012, .889, .028))),
    light: new Members(g, finish('Warm strip light', 0xffce87, .037, .416, .866)),
    white: new Members(g, finish('South lettering A', 0xfffceb, .111, .382, 1.187)),
    opal: new Members(g, finish('South lettering B', 0xfffceb, .111, .382, 1.187)),
    orange: new Members(g, finish('Vermilion tail', 0xf97422, .181, .441, 1.19)),
    yellow: new Members(g, finish('Golden tail', 0xffbd16, .185, .367, 1.11)),
  };
  function box(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
    panel(g, f, [w, h, d], [x, y + h / 2, z], m.material);
  }
  function slab(m: Members, shape: Plan, base: number, top: number) {
    const points = shape.map(([x, z]) => planPoint(frame, x, z));
    g.extrude({ points }, base, top - base, m.material);
  }
  function shrub(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
    const geo = new IcosahedronGeometry(1);
    geo.rotateY(x * 2.873 + z).scale(w, h, d);
    const p = f(0, 0), q = f(1, 0);
    geo.rotateY(-Math.atan2(q[2] - p[2], q[0] - p[0]));
    g.add(geo, m.material, f(x, y, z));
  }
  function drum(m: Members, f: Face, x: number, y: number, z: number, r: number, h: number, n = 12) {
    g.add(new CylinderGeometry(r, r, h, n), m.material, f(x, y + h / 2, z));
  }
  function done() {
    Object.values(finishes).forEach(m => m.flush());
    return site.group();
  }
  return { ...finishes, site, frame, box, at, tree, bed: slab, shrub, drum, done };
}
export type GardenKit = ReturnType<typeof gardenKit>;
