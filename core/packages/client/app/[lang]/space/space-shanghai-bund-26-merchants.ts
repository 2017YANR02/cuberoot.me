import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { centralBays, lampAxes, lampZ, loggiaLevels, loggiaZ } from './space-bund-merchants-layout';
import { pair } from './space-bund-merchants-model';
import { between, block, front, ribbon, type Face, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The restored loggia shows rectangular plaster mouldings over the bowls
// and projecting stone scrolls below the three broad arches on each floor.
// https://sghimages.shobserver.com/img/catch/2023/01/08/04780e52-c69b-4f52-bd7b-6f8b6a0b2f55.jpg
function loggia(g: CityGeometry, f: Face, stone: Material, trim: Material) {
  for (const { ceiling, niche, spring } of loggiaLevels) {
    // Match the underside of the two slabs in merchantsGallery. Leave the
    // original pendant, its collar and the space above the lamp untouched.
    const y = ceiling - .05;
    for (const x of lampAxes) {
      const frame = (inset: number, drop: number) => {
        const u = (Math.abs(x) > 5 ? 1.77 : 1.489) - inset;
        const v = .69 - inset;
        return [[-u, v], [u, v], [u, -v], [-u, -v], [-u, v]]
          .map(([a, b]) => f(x + a, y - drop, b + lampZ));
      };
      let edge = frame(0, -.006);
      for (const [i, d] of [[.016, .037], [.044, .037], [.06, .013],
        [.087, .013], [.103, .028], [.121, .025], [.128, -.005]]) {
        const next = frame(i, d);
        ribbon(g, edge, next, trim);
        edge = next;
      }
    }
    const shoulder = niche + .119;
    // S-shaped corbels, tapered below the existing horizontal imposts.
    // Their projection and the chased centre ridge are estimated.
    const profile = [
      [-.453, -.006, .056], [-.436, .096, .061], [-.398, .125, .072],
      [-.367, .116, .07], [-.323, .154, .076], [-.235, .173, .083],
      [-.163, .224, .093], [-.104, .241, .101], [-.058, .205, .105],
      [-.035, .111, .103],
    ];
    for (const bay of centralBays) for (const side of pair) {
      const x = bay + side * shoulder;
      const row = (edge: number) => profile.map(([dy, depth, w]) => {
        const t = Math.abs(edge);
        const z = t === 2 ? -.008 : depth - .02 * t;
        return f(x + Math.sign(edge) * (t === 2 ? w : w * .74), spring + dy, z + loggiaZ);
      });
      const strips = [-2, -1, 0, 1, 2].map(row);
      for (let i = 0; i < 4; i++) ribbon(g, strips[i], strips[i + 1], i === 0 || i === 3 ? stone : trim);
    }
  }
}

// The inner arris of each ashlar block turns from the jamb into the arch.
// Follow the original eleven voussoirs at depth -.303 and the open doorway.
// https://sghimages.shobserver.com/img/catch/2023/01/08/136df055-b473-4f00-a26b-f43c4fcb06a1.jpg
function portal(g: CityGeometry, f: Face, stone: Material, trim: Material) {
  type Station = (radius: number, depth: number) => Vec3;
  const spring = 2.559;
  const bead: Point[] = [[1.014, -.643], [.978, -.605], [.978, -.318],
    [.998, -.278], [1.029, -.278], [1.06, -.316]];
  // Carry the short return across the face of the jamb, so its six beds
  // run through to the edge without exposing the wall's wider coursing.
  const jambFace: Point[] = [...bead.slice(0, -1), [1.05, -.294], [1.175, -.294], [1.196, -.318]];
  function course(stations: Station[], profile = bead) {
    const rows = profile.map(([r, z]) => stations.map(at => at(r, z)));
    for (let i = 1; i < rows.length; i++) ribbon(g, rows[i - 1], rows[i], i === 4 ? trim : stone);
  }
  const pitch = (spring - .713) / 6;
  for (const sign of pair) for (let i = 0; i < 6; i++) {
    const jamb = (offset: number): Station => (r, z) => f(sign * r, .713 + pitch * (i + .5) + offset, z);
    course([jamb(-sign * (pitch / 2 - .005)), jamb(sign * (pitch / 2 - .005))], jambFace);
  }
  for (let j = 0; j < 11; j++) {
    const at = (u: number): Station => {
      const angle = (j + u) * Math.PI / 11;
      return (r, z) => f(r * Math.cos(angle), spring + r * Math.sin(angle), z);
    };
    course([at(.018), at(.5), at(.982)]);
  }
}

export const merchants26: ShanghaiSite = {
  key: 'merchants26', ways: [], requires: [178408820],
  build(lots, material) {
    const points = lots.get('way/178408820')!.points;
    const site = block('Bund 9 carved stone', between(points[17], points[18], .5), lots, material);
    const ring = site.outline(178408820);
    const face = front(ring[18], ring[17]);
    const street: Face = (x, y, z) => face(x, y + .21, z);
    const stone = heritageFinish(site.finish('reveals', 0xb5ab98, .031, .81, .089), 'granite');
    const trim = heritageFinish(site.finish('mouldings', 0xc7c0aa, .021, .78, .114), 'trim');
    loggia(site.g, street, stone, trim);
    portal(site.g, street, stone, trim);
    return site.group();
  },
};
