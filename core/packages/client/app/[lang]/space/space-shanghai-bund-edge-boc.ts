import { length, localFace, type Face, type Point } from './space-shanghai-block';
import { bankKit, centreZ, frontPlane, pair, range, shift, shoulderInset, type BankKit } from './space-bund-bank-china-kit';
import { stroke } from './space-bund-bank-china-ornament';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The river shoulders have a plain, thin edge below the lit carved band.
// Day and night references, with the parapet faces and setbacks from
// bankChina. Joint spacing, drip projection and lamp profiles are estimates.
// https://commons.wikimedia.org/wiki/File:Bank_of_China_Building,_Shanghai_20250501.jpg
// https://commons.wikimedia.org/wiki/File:Bank_of_China_Building,_Shanghai_20250503.jpg
function coping(k: BankKit, f: Face, l: number, r: number, corner: number) {
  const { m, course } = k;
  const cut: Point = corner < 0 ? [1, 0] : [0, 1];
  // The 164 mm parapet turns through a mitre. Seat the bed in the
  // existing top and keep its narrow front drip continuous at the bend.
  course(f, l, r, 44.632, .073, -.174, .063, m.shade, cut, true);
  course(f, l + (corner > 0 ? .009 : 0), r - (corner < 0 ? .009 : 0), 44.583, .039, -.012, .034, m.carving, cut);
  const count = Math.ceil((r - l) / .93);
  const step = (r - l) / count;
  for (const i of range(count)) {
    const left = i === 0 && corner < 0, right = i === count - 1 && corner > 0;
    const a = l + i * step + (left ? 0 : .006);
    const b = l + (i + 1) * step - (right ? 0 : .006);
    course(f, a, b, 44.697, .079, -.181, .086, m.carving, [left ? 1 : 0, right ? 1 : 0], true);
  }
}

// The 51.01 m cornice has a flat frieze. Follow the existing bc_frieze
// UV intervals so its paired scrolls have a raised edge in the exported
// mesh as well. Leave the partial repeat at the return in the stone.
function relief(k: BankKit, f: Face, l: number, r: number) {
  const pitch = .5 / 1.159;
  const scale = .323 / 1.028;
  for (let i = 0; l + .012 + (i + .94) * pitch < r - .012; ++i) {
    const x = l + .012 + (i + .5) * pitch, s = i % 2 === 0 ? -1 : 1;
    const curl: Face = (u, y, d = 0) => f(x + u * pitch, 50.626 + y * scale, d);
    k.ring(curl, 0, 0, .073, .402, .09, .051, k.m.carving, 20);
    stroke(k, curl, [[s * .347, -.078], [s * .23, -.096], [s * .135, -.055],
      [s * .078, .02], [s * .041, .079]], .088, .066, .043, k.m.carving);
    k.cutout(f, range(12).map(j => [
      x + s * .041 * pitch + .042 * Math.cos(j * Math.PI / 6),
      50.626 + .079 * scale + .035 * Math.sin(j * Math.PI / 6),
    ]), .024, .058, k.m.relief);
  }
}

// Recess the lens under the projecting stone lip.
function wash(k: BankKit, f: Face, l: number, r: number) {
  const { box, m } = k;
  const pitch = (r - l - .126) / 4;
  for (const i of range(4)) {
    const x = l + .063 + (i + .5) * pitch;
    box(f, x, 50.806, .103, pitch - .009, .041, .084, m.shade, true);
    box(f, x, 50.782, .107, pitch - .041, .023, .061, m.lamp, true);
    for (const s of pair)
      box(f, x + s * (pitch / 2 - .018), 50.798, .088, .021, .061, .124, m.frame, true);
  }
}

export const bocEdge: ShanghaiSite = {
  key: 'bocEdge', ways: [], requires: [177995050, 177995048, 177998983],
  build(lots, material, font) {
    const k = bankKit(lots, material, font);
    const footprint = k.plan(177995050), cap = k.plan(177995048);
    const radius = length(footprint[2], footprint[3]) / 2, half = (cap[6][0] - cap[4][0]) / 2;
    const z = frontPlane - shoulderInset, reach = z - centreZ;
    const east = localFace(0, z, 0);
    for (const s of pair) {
      const flank = localFace(s * radius, centreZ, -s * Math.PI / 2);
      coping(k, east, s < 0 ? -radius : half, s < 0 ? -half : radius, s);
      coping(k, flank, s < 0 ? 4.214 : -reach, s < 0 ? reach : -4.214, -s);
      const high = shift(east, 0, 0, shoulderInset - 2.266);
      const l = s < 0 ? -radius + .36 : half, r = s < 0 ? -half : radius - .36;
      relief(k, high, l, r);
      wash(k, high, l, r);
    }
    const group = k.bake(new Set());
    const host = group.name;
    group.name = host + ' river terrace coping and cornice lighting';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
