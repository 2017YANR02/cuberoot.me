import * as THREE from 'three';
import { block, counterclockwise, curvedFront, front, localFace, onFace, panel, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import { mountLetterFaces } from './space-shanghai-pudong-lettering-depth';
import { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import hotels from './space-shanghai-north-hotels.json';

const hotel = hotels.mandarin;

// The eleven leaves follow the existing entrance fan. The smaller inner
// radius leaves the ribs exposed above the hinge, even at a grazing angle.
function crownFan(g: CityGeometry, face: Face, y: number, gold: THREE.Material) {
  const x = -9.45, hinge = y - .71;
  for (let i = -5; i <= 5; i++) {
    const angle = i * .231;
    const end = 1.54 - .041 * Math.abs(i);
    const point = (a: number, r: number) => new THREE.Vector2(x + r * Math.sin(a), hinge + r * Math.cos(a));
    const leaf = new THREE.Shape([
      point(angle - .105, .45), point(angle - .105, end),
      point(angle + .105, end), point(angle + .105, .45),
    ]);
    const fold = new THREE.ExtrudeGeometry(leaf, { depth: .086, bevelEnabled: false });
    onFace(g, face, fold.translate(0, 0, .435), gold);
    const rib = (r: number) => face(x + r * Math.sin(angle), hinge + r * Math.cos(angle), .51);
    g.beam(rib(.071), rib(.52), .015, gold);
  }
  g.beam(face(x, hinge, .38), face(x, hinge, .555), .16, gold, .16, true);
}

// https://arquitectonica.com/brochures/134210275-Arquitectonica-Hospitality.pdf#page=22
// and the photograph of the built towers at dusk in
// https://www.vividkollage.com/pdf/tonglang-china.pdf#page=17
// show the vertical fins and high illuminated names. Projection, lettering
// and mounting dimensions are estimates scaled to the existing window bays.
export const mandarinExteriorDetail: ShanghaiSite = {
  key: 'mandarinExteriorDetail',
  ways: [],
  requires: hotel.ways,
  build(lots, material, font) {
    const { g, finish, group } = block('Mandarin Oriental curved facades', hotel.anchor as Point, lots, material);
    const trim = (id: string) => hotel.trim.find(t => t.id === id)!;
    const silver = exteriorFinish(finish('fin edges', trim('hotel-end-fins').color, .62, .31, .035), 'aluminium');
    const channel = finish('recessed channels', trim('hotel-ne-rebates').color, .48, .4, .013);
    const sign = hotel.signs[0];
    const gold = finish('crown letters and fans', sign.color, .41, .32, 1.17);

    for (const wing of ['hotel', 'residence']) {
      const rooms = hotel.parts.find(p => p.id === wing + '-rooms')!;
      const plan = rooms.base as Plan;
      const first = rooms.front.findIndex(f => f[4] === 'moRoom');
      const last = rooms.front.findLastIndex(f => f[4] === 'moRoom');
      if (first < 0 || last <= first || rooms.front.slice(first, last + 1).some(f => f[4] !== 'moRoom')) {
        throw Error('Mandarin Oriental ' + wing + ' has no continuous arrival facade');
      }
      const [bottom, top] = rooms.y;
      const strips = trim(wing + '-ne-strips').lines;
      // The end screens, four-bay light strips and river rooms already
      // belong to the main loft. Add depth only to its intermediate posts.
      for (let i = first + 1; i <= last; i++) {
        const [x, z] = plan[i];
        if (strips.some(([[a, , b]]) => Math.hypot(a - x, b - z) < .3)) continue;
        const [nx, nz] = rooms.front[i];
        const face = localFace(x, z, Math.atan2(-Number(nx), Number(nz)));
        const y = (bottom + top) / 2, h = top - bottom;
        panel(g, face, [.053, h - .04, .147], [0, y, .119], channel);
        panel(g, face, [.082, h - .086, .065], [0, y, .211], silver);
      }

      // The two wings wind in opposite directions. Use the same local
      // ring as the curtain wall and retain its centre after reversal.
      const ring = counterclockwise(plan);
      const station = plan[Math.floor((first + last + 1) / 2)];
      const face = curvedFront(ring, ring.indexOf(station));
      const upper = trim(wing + '-final-spandrel').lines[0][0][1];
      const y = (top + upper) / 2;
      // Carry the letters on an opaque, curved tray like the arrival sign.
      // Its front lip overlaps the glyph backs and shields the vertical
      // light strips at night. The brackets cross the cap at zero offset.
      const tray = new THREE.BoxGeometry(22.4, 1.88, .084, 24);
      onFace(g, face, tray.translate(0, y, .396), channel);
      for (const h of [y - .36, y + .36]) {
        for (let i = -9; i <= 9; i += 3) {
          g.beam(face(i, h, -.018), face(i, h, .408), .094, channel);
        }
      }
      crownFan(g, face, y, gold);
      wordmark(g, face, font, sign.text, [1.53, y, .428], 18.6, 1.26, gold,
        { weight: 0, depth: .128, spacing: .105, curveSegments: 2 });
    }
    return group();
  },
};

// The dusk photograph on Tonglang p.17 shows the pale folded noses on
// the end screens and the warm underside of the upswept hotel skirt.
// Follow the built loft's two opposing curves, as in Arquitectonica p.22.
// The eight existing lights on each NE wall line up with the marina view:
// https://xmart.com.br/content/uploads/2019/05/MOPUD-Hotel-Factsheet-EN.pdf#page=1
// Section depths and reflected light levels are estimates.
export const mandarinFacadeDetail: ShanghaiSite = {
  key: 'mandarinFacadeDetail',
  ways: [],
  requires: hotel.ways,
  build(lots, material, font) {
    const { g, finish, group } = block('Mandarin folded fins and soffit',
      hotel.anchor as Point, lots, material);
    const trim = (id: string) => hotel.trim.find(t => t.id === id)!;
    const satin = new Members(g, finish('satin noses', trim('hotel-end-fins').color, .43, .45, .146));
    const fold = new Members(g, finish('shadow returns', trim('hotel-ne-rebates').color, .46, .47, .089));
    const cove = new Members(g, finish('reflected lobby light', trim('canopy-reflection').color, .29, .39, .53));

    for (const wing of ['hotel', 'residence']) {
      const rooms = hotel.parts.find(p => p.id === wing + '-rooms')!;
      const plan = rooms.base as Plan;
      const drip = trim(wing + '-drip').lines[0];
      const coping = trim(wing + '-coping').lines[0];
      const reserved = [...trim(wing + '-ne-strips').lines, ...trim(wing + '-side-frames').lines];
      if (drip.length !== plan.length || coping.length !== plan.length)
        throw Error('Mandarin ' + wing + ' sill and roof stations differ');

      // Tonglang p.17, left-hand tower. This is the straight SE end of
      // the hotel, distinct from the two curved arrival signs in the GLB.
      // The photographed name covers about 20 m of the 26.16 m end wall.
      if (wing === 'hotel') {
        const start = rooms.front.findLastIndex(f => f[4] === 'moRoom') + 1;
        const end = rooms.front.findIndex(f => f[4] === 'moCool');
        const court = front(plan[start], plan[end]);
        const y = rooms.y[1] + .92, sign = hotel.signs[0];
        const gold = finish('court name and fan', sign.color, .41, .32, 1.17);
        // Keep the tray above the last guest window, supported on the
        // existing end fins. The end wall bows 23 mm at its centre.
        panel(g, court, [20.58, 1.74, .088], [.42, y, .411], fold.material);
        for (let i = start + 3; i < end - 1; i += 3) {
          const [x, z] = plan[i], [nx, nz] = rooms.front[i];
          const post = localFace(x, z, Math.atan2(-Number(nx), Number(nz)));
          panel(g, post, [.086, .74, .16], [0, y, .317], fold.material);
        }
        // The fan centre is 8.31 m left of the centreline in this view.
        crownFan(g, (u, h, d) => court(u + 1.14, h, d), y, gold);
        // The supplied O already has sixteen arcs per contour. Additional
        // subdivisions create sub-mm² slivers at the tops of the three As.
        const lettering = new CityGeometry();
        wordmark(lettering, court, font, sign.text, [2, y, .442], 16.94, 1.25, gold,
          { weight: 0, depth: .108, spacing: .105, curveSegments: 1 });
        mountLetterFaces(g, lettering, court, fold.material);
      }

      // Extend the existing mitre vectors through the corners. Nominal
      // projection of the drip centre is 138 mm on each abutting face.
      const lip = (i: number, depth: number, drop: number): Vec3 => {
        const [x, z] = plan[i], [u, y, v] = drip[i];
        return [x + (u - x) * depth / .138, y - drop, z + (v - z) * depth / .138];
      };
      const reverse = counterclockwise(plan) === plan;
      for (let i = 0; i < plan.length; i++) {
        const j = (i + 1) % plan.length;
        const a = reverse ? j : i, b = reverse ? i : j;
        // Return the reflector to the wall under a dark folded fascia.
        // Pitch it towards the court so the warm underside reads from below.
        fold.quad(lip(a, .266, .102), lip(b, .266, .102), lip(b, .266, -.034), lip(a, .266, -.034));
        fold.quad(lip(a, .266, -.034), lip(b, .266, -.034), lip(b, .152, -.034), lip(a, .152, -.034));
        cove.quad(lip(a, .006, .175), lip(b, .006, .175), lip(b, .266, .102), lip(a, .266, .102));

        const [nx, nz, , , skin] = rooms.front[i];
        // The southern view shows closely spaced blades on the concave
        // apartment wing. Keep the hotel river room openings untouched.
        if (skin !== 'moRoom' && skin !== 'moEdge' && !(skin === 'moCool' && wing === 'residence')) continue;
        if (rooms.front[(i + plan.length - 1) % plan.length][4] !== skin) continue;
        const [x, z] = plan[i];
        if (reserved.some(([[u, , v]]) => Math.hypot(x - u, z - v) < .3)) continue;
        const face = localFace(x, z, Math.atan2(-Number(nx), Number(nz)));
        // Taper from the old post to a narrow satin face. Keep the noses
        // behind the sign tray (354 mm to its back) even above the louvers.
        const depth = skin === 'moRoom' ? .295 : .284;
        const half = skin === 'moRoom' ? .052 : .073;
        const section = (y: number) => [
          face(-.041, y, .058), face(-half, y, depth),
          face(half, y, depth), face(.041, y, .058),
        ];
        const blade = (lo: number, hi: number) => {
          const low = section(lo), high = section(hi);
          fold.quad(low[0], low[1], high[1], high[0]);
          satin.quad(low[1], low[2], high[2], high[1]);
          fold.quad(low[2], low[3], high[3], high[2]);
          fold.quad(low[3], low[2], low[1], low[0]);
          satin.quad(high[0], high[1], high[2], high[3]);
        };
        const sill = drip[i][1], head = coping[i][1] + .045;
        // Leave 18 mm each side of the 458 mm backplates supporting the
        // five canopy ties (suspendedCanopy in mandarin-entry-doors).
        if (wing === 'hotel' && [10, 14, 18, 22, 26].includes(i)) {
          blade(sill, 9.736 - .247);
          blade(9.736 + .247, head);
        } else blade(sill, head);
      }
    }
    fold.flush();
    satin.flush();
    cove.flush();
    return group();
  },
};
