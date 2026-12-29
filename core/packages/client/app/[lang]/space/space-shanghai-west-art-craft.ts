import { block, localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { east, fill } from './space-shanghai-west-art-centre-kit';
import { bearing, plaza } from './space-xuhui-survey';

// Hall A, way/307455604. The 120 m shop, 24 + 30 m spans and portal are
// documented at https://www.westbund.com/cn/index/NEWS-CENTER/2023-0501.html
// Size the ironwork and joints by eye against the existing 6 m bays.
export const westArtCraft: ShanghaiSite = {
  key: 'westBundArtHallDrains', ways: [], requires: [307455604],
  build(lots, material) {
    const site = block('West Bund Art Center A rainwater and porch', [-4005.95, 9359.825], lots, material);
    const granite = new Members(site.g, site.finish('granite drip', 0x747a79, .1, .69, .018));
    const iron = new Members(site.g, site.finish('cast iron', 0x3f494b, .56, .38, .012));
    const zinc = new Members(site.g, site.finish('folded zinc', 0x909a9c, .64, .33, .022));
    const seam = new Members(site.g, site.finish('shadow joints', 0x252d30, .21, .67, .006));

    for (const side of [-1, 1]) {
      // longSide() measures along each outward face. The north pipe run
      // therefore follows the reverse order in the shop's X coordinates.
      const at = localFace(0, side * 26.878, side < 0 ? Math.PI : 0);
      for (let i = 0; i < 20; i++) {
        const l = -60 + 6 * i, r = l + 6;
        // Recessed south porch spans two full bays. Keep its threshold clear.
        if (side > 0 && (i === 8 || i === 9)) continue;
        fill(granite, l + .274, r - .274, .456, .502, .081, .177, at);
        fill(seam, l + .282, r - .282, .434, .46, .116, .15, at);
      }
      // Finish the ten existing pipe elbows. The gully touches the slab
      // foundation and reaches city grade, including outside the paved apron.
      for (let j = 0; j < 5; j++) {
        const u = -54 + 24 * j;
        fill(granite, u - .293, u + .293, -.683, -.046, .212, .792, at);
        fill(seam, u - .252, u + .252, -.054, -.026, .281, .756, at);
        fill(iron, u - .097, u + .097, -.055, .127, .381, .568, at);
        fill(zinc, u - .11, u + .11, .071, .112, .366, .581, at);
        for (let k = -3; k <= 3; k++) {
          const x = u + .072 * k;
          fill(zinc, x - .012, x + .012, -.032, -.011, Math.abs(k) < 2 ? .578 : .307, .739, at);
        }
        // The existing 141 mm pipe ends under the black fascia. Fold the
        // hopper back into that channel, in front of the solid spandrel.
        fill(iron, u - .183, u + .183, 12.771, 13.069, .108, .374, at);
        // Embed the return 10 mm into the .092 m face of the spandrel.
        fill(zinc, u - .209, u + .209, 12.983, 13.035, .082, .39, at);
        fill(zinc, u - .105, u + .105, 12.713, 12.792, .114, .302, at);
      }
    }

    // The eastern canopy projects beyond both gables. Close only its end
    // grain and the front beam joints, leaving all glazed bays unobstructed.
    for (const s of [-1, 1]) {
      const end = localFace(63.42, s * 26.912, s < 0 ? Math.PI : 0);
      fill(iron, -3.334, 3.334, 4.125, 4.483, -.066, .041, end);
      fill(zinc, -3.362, 3.362, 4.431, 4.501, -.085, .076, end);
    }
    for (let i = 0; i <= 9; i++) {
      const u = 26.771 - 5.949 * i;
      fill(zinc, u - .046, u + .046, 4.098, 4.416, 6.819, 6.852, east);
      if (i === 5) continue; // no post in the open entrance
      fill(iron, u - .151, u + .151, 3.851, 4.063, 6.054, 6.358, east);
      fill(zinc, u - .197, u + .197, 3.986, 4.024, 6.013, 6.406, east);
    }

    // Set joints and paired threshold strips into the actual 0.9% apron
    // slope from approach(), stopping before the existing slot drain.
    const pavement: Face = (u, y, d = 0) => east(u, y - .018 - (d - 6.862) * .009, d);
    for (let i = 1; i < 9; i++) {
      const u = 27 - 6 * i;
      fill(granite, u - .014, u + .014, -.014, .004, 6.898, 14.861, pavement);
    }
    for (const [middle, half] of [[-2.35, 1.451], [-8.0925, .985]]) {
      for (const d of [7.132, 7.284]) {
        fill(iron, middle - half, middle + half, -.013, .009, d, d + .053, pavement);
      }
    }

    // Match hallKit's anchor and centre offset. Keep the root unrotated for
    // the Blender importer and batch each finish only once.
    for (const batch of [granite, iron, zinc, seam]) {
      batch.flush(g => g.translate(-3.35, plaza - site.g.group.position.y, 0).rotateY(-bearing));
    }
    return site.group();
  },
};
