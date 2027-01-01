import { farEastSite } from './space-shanghai-banks31-nanmatou-expo';
import { avenue, park } from './space-shanghai-banks31-nanmatou-gardens';
import { pavementBottom } from './space-shanghai-banks31-nanmatou-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { course, type Route } from './space-shanghai-pudong-century-street-kit';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Centre lines from the local street extract. The two carriageways run in
// opposite directions. A positive offset points to the verge in both cases.
// Distances are measured from the first listed survey point, in metres.
const riverside = course([[-320.5, 6448.3], [-352.5, 6479.9], [-383.9, 6508.8], [-389.9, 6514.2],
  [-498.9, 6612.8], [-527.1, 6639.9], [-553.3, 6667.6],
  [-620.4, 6738.3], [-648.5, 6774.5], [-743.7, 6897.6]]); // 47402878, 1337978663
const bankFront = course([[-543.1, 6676.9], [-514.9, 6646.2], [-472, 6606.3],
  [-383.2, 6523.4], [-377.9, 6518.5], [-347, 6491]]); // 593755862
const expoFront = course([[-728.8, 6895.9], [-669.2, 6821.5], [-637, 6782.6],
  [-614.9, 6755.3], [-543.1, 6676.9]]); // 1298040478, 1337978662
const bailianjing = course([[-543.1, 6676.9], [-442.8, 6769.9], [-381.5, 6819.8],
  [-326.8, 6855.2], [-302.7, 6868.5]]); // 1337978661, 48765782
const bocheng = course([[-442.8, 6769.9], [-485.2, 6827.1], [-518.6, 6867.6],
  [-556.9, 6916.5], [-613, 6989.5]]); // 1220272652

export const expoAvenueSite: ShanghaiSite = {
  key: 'nanmatouAvenue', ways: [], requires: farEastSite.ways,
  build(_lots, material, font) {
    const p = new Plot(material, font, -546, 6720, 'Shibo Avenue river gardens');
    const plants = park(p);
    // Stone flags, dropped kerbs at grade crossings and recessed grass beds.
    // Leave each junction and the entrance to the terminal free of trees.
    function walk(q: Route, a: number, b: number, side: number, width: number, y = -.571) {
      const s = Math.sign(side);
      p.slab('flags', q.band(a, b, side + s * .084, side + s * width), pavementBottom, y);
      p.line('curb', q.slice(a + .58, b - .58, side + s * .222), y - .024, .174, .201);
    }
    function border(q: Route, a: number, b: number, v: number, depth: number, spacing: number, h = 8.3) {
      const s = Math.sign(v), y = -.516;
      p.slab('verge', q.band(a, b, v, v + s * depth), pavementBottom, y);
      const n = Math.max(1, Math.round((b - a) / spacing));
      for (let i = 0; i < n; i++) {
        const t = a + (b - a) * (i + .42 + .16 * p.random()) / n;
        const u = v + s * depth * (.38 + .24 * p.random());
        const size = h * (.86 + .26 * p.random());
        avenue(p, plants, q.pos(t, u), y, size, size * .343, 3);
        const [x, z] = q.pos(t + 1.42, u);
        plants.tuft(i % 3 ? leaf.privet : leaf.spiraea, x, y, z, 2.93, .77 + .6 * p.random(), 3, .223);
      }
    }
    function lanterns(q: Route, positions: number[]) {
      for (const u of positions) {
        const [x, z] = q.pos(u, 7.77), [a, b] = q.pos(u, 6.51);
        p.taper('zinc', [x, -.642, z], [x, 8.23, z], .127, .061, 5);
        p.beam('zinc', [x, 7.93, z], [a, 8.72, b], .101);
        const angle = q.yaw(u);
        p.box('ink', a, 8.74, b, .388, .169, 1.23, angle);
        p.box('light', a, 8.636, b, .299, .061, 1.06, angle);
      }
    }

    // River side. The open break between the two terraced gardens at M2
    // preserves the broad sight line to the water along Bailianjing Road.
    walk(riverside, 34, 610, 7, 7.8);
    for (const [a, b] of [[52, 201], [216, 261], [272, 303], [341, 395], [416, 587]])
      border(riverside, a, b, 10.87, 2.89, 10.45);
    for (const [a, b, w] of [[46, 183, 26.4], [216.3, 232.3, 4.45], [350, 379, 8.6], [415, 552, 17.8]]) {
      p.slab('turf', riverside.band(a, b, 14.75, 14.75 + w), pavementBottom, -.586);
      const n = Math.round((b - a) / 7.84);
      for (let i = 0; i < n; i++) {
        const u = a + (b - a) * (.33 + i + p.random() * .3) / n;
        const t = 14.75 + w * (.27 + .45 * p.random());
        const height = 7.11 + 4.27 * p.random();
        avenue(p, plants, riverside.pos(u, t), -.586, height, height * .424, 4);
      }
    }
    lanterns(riverside, [76, 116, 160, 203, 243, 280, 312, 333, 372, 408, 450, 496, 538, 579]);

    // White frames of the SPDB and the two UnionPay podiums face the same
    // carriageway. Set the verge back at the glazed lobby and both driveways.
    walk(bankFront, 7.2, 213.6, 7, 13.1);
    for (const [a, b] of [[13.2, 45.5], [57.4, 91.1], [103.1, 143.5], [159.8, 199.4]])
      border(bankFront, a, b, 10.94, 3.07, 9.31);
    lanterns(bankFront, [17, 53, 97, 144, 183, 206]);
    for (const [a, b] of [[13.3, 139.4], [151.5, 279.4]]) walk(expoFront, a, b, 7, 15.9);
    for (const [a, b] of [[19, 46], [57, 92], [101, 135], [158, 196], [213, 242], [252, 273.2]])
      border(expoFront, a, b, 10.98, 3.64, 8.92);
    for (const [a, b] of [[18, 40], [69, 94], [105, 136], [174, 198], [214, 231], [262, 277]])
      border(expoFront, a, b, 16.67, 4.55, 12.32, 6.73);
    lanterns(expoFront, [18, 54.7, 92.6, 136, 155.7, 196, 236, 274]);

    // Pavements return inland along Bailianjing and Bocheng roads. Follow
    // the change from 9 m to 6 m road reserve instead of a fixed baseline.
    for (const s of [-1, 1]) {
      walk(bailianjing, 21.7, 121.3, 4.5 * s, 11.8, -.579);
      walk(bailianjing, 150.1, 282.7, 4.5 * s, 9.4, -.584);
      for (const [a, b] of [[24, 61], [72, 115], [153, 196], [210, 275]])
        border(bailianjing, a, b, 8.33 * s, 3.17, 10.34, 7.51);
      walk(bocheng, 15.6, 113, 3 * s, 8.79, -.594);
      walk(bocheng, 135.4, 263.2, 3 * s, 10.4, -.594);
      for (const [a, b] of [[18.7, 49], [58, 112], [140.2, 173], [192, 253.9]])
        border(bocheng, a, b, 6.82 * s, 3.29, 11.83, 6.97);
    }
    plants.flush();
    return p.finish();
  },
};
