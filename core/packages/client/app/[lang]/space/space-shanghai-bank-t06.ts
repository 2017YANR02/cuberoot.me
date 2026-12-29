import { SphereGeometry } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Huoshan Building, 288 Huoshan Road. The recent entrance and corner
// views show a three-storey taupe wing, two asymmetric window groups
// facing the court, wire condenser racks and a rail above the parapet.
// https://m.fang.com/xiaoqu/photo/sh/1210755934.html
// https://www.quanhuaoffice.com/office/2743.html (earlier street gate)
// https://m.city8.com/sh/hotel/8db55o795lh2bfaa27 (second-floor lodging)
const way = 1352904846, tower = 1352904845;

export const bankT06: ShanghaiSite = {
  key: 'bankT06',
  ways: [way],
  requires: [tower],
  build(lots, material) {
    const { g, finish, outline, group } = block('Huoshan street podium', [922, -451], lots, material);
    // Follow the tower's lobby wall to leave an open court on Huoshan
    // Road. T05 supplies its cladding, door, ramp and eastern wing.
    const p = outline(way), core = outline(tower);
    if (p.length !== 10 || core.length !== 23 || Math.abs(length(p[7], p[8]) - 30.47) > .15 ||
        length(p[9], core[8]) > .01 || length(p[0], core[13]) > .01 || length(p[3], core[16]) > .01) {
      throw Error('Check the Huoshan entrance against both adjoining building surveys');
    }
    // Recess the shared core 14 mm behind the tower's entrance facing,
    // including the overlap with the bottom of its upper cantilever.
    const court = core.slice(4, 9);
    const lining = court.slice(0, -1).map((_, i) => offsetPoint(court, i, .014));
    const street = [...p.slice(0, 8), between(p[7], p[8], .46), lining[0]];
    const joint = between(p[9], p[0], .5);
    const plan: Plan = [...street, ...lining.slice(1), p[9], [joint[0] + .08, joint[1] - .04]];
    const plaster = finish('Tea render', 0xb1998b, .039, .791, .022);
    const stone = heritageFinish(finish('Limestone gate and sills', 0xccc3b7, .091, .723, .037), 'ashlar');
    const frame = finish('Brown black joinery', 0x363234, .341, .44, .013);
    const alloy = finish('Galvanised rails', 0x878785, .51, .389, .046);
    const red = finish('Claret fascias', 0x863941, .193, .429, .106);
    const honey = finish('Ochre fascias', 0xe1a249, .179, .475, .226);
    const glass = heritageFinish(finish('Smoke panes', 0x39464a, .35, .251, .016), 'window');
    const lamp = heritageFinish(finish('Warm rooms', 0xb29c7b, .28, .32, .776), 'window');
    const shop = heritageFinish(finish('Shop interiors', 0x889897, .263, .279, .531), 'display');
    const rails = new Members(g, alloy), iron = new Members(g, frame), canvas = new Members(g, red);
    g.extrude({ points: plan }, -.482, 12.482, plaster);
    // Miter the low plinth continuously around the Baoding Road bend.
    const foot = street.slice();
    foot[0] = between(foot[0], foot[1], .015);
    foot[9] = between(foot[9], foot[8], .024);
    const edge = (d: number) => foot.map((_, i) => offsetPoint(foot, i, d));
    g.extrude({ points: [...edge(-.186), ...edge(.039).reverse()] }, -.425, .62, stone);

    // The service racks sit below the top lights. Their two consoles
    // return into the wall. An open front keeps the grille in shadow.
    function rack(f: Face, x: number, w: number, count: number) {
      const y = 8.48;
      panel(g, f, [w, .1, .69], [x, y, .298], alloy);
      for (const u of [x - w * .44, x + w * .44]) {
        iron.strut(f(u, y - .48, -.04), f(u, y, .54), .061);
      }
      for (let i = 0; i < count; i++) {
        const u = x + (count === 1 ? .5 : i - .5) * (w - 1.1);
        panel(g, f, [.93, .69, .43], [u, y + .37, .31], stone);
        panel(g, f, [.68, .52, .031], [u - .05, y + .4, .534], frame);
        for (let j = 0; j < 5; j++) {
          const h = y + .197 + .096 * j;
          rails.strut(f(u - .403, h, .554), f(u + .301, h, .554), .027);
        }
      }
      for (const u of [x - w / 2 + .027, x + w / 2 - .027]) {
        rails.chain([f(u, y, .61), f(u, y + .91, .61), f(u, y + .91, .046)], .041);
      }
      for (const h of [.35, .89]) {
        rails.strut(f(x - w / 2, y + h, .61), f(x + w / 2, y + h, .61), .037);
      }
    }

    function windowBay(f: Face, u: number, width: number, y: number, lit: boolean) {
      const height = y < 3 ? 1.56 : 1.79;
      const panes = Math.max(2, Math.round(width / .96));
      panel(g, f, [width + .18, height + .19, .13], [u, y, .047], frame);
      panel(g, f, [width, height, .072], [u, y, .109], lit ? lamp : glass);
      for (let i = 1; i < panes; i++) {
        const x = u + width * (i / panes - .5);
        iron.strut(f(x, y - height / 2 - .03, .15), f(x, y + height / 2 + .03, .15), .059, 4, .077);
      }
      panel(g, f, [width + .32, .095, .272], [u, y - height / 2 - .106, .103], plaster);
      panel(g, f, [width + .25, .12, .217], [u, y + height / 2 + .1, .08], plaster);
      for (const end of [-1, 1]) {
        panel(g, f, [.126, height + .125, .257], [u + end * (width / 2 + .131), y, .091], plaster);
      }
    }

    function storefront(f: Face, u: number, w: number, index: number) {
      const corner = index === 30;
      const fascia = index % 4 === 1 ? honey : index % 3 || corner ? red : frame;
      const door = u + ((index % 2 ? -1 : 1) * (w - 2.18)) / 2;
      panel(g, f, [w, 3.05, .17], [u, 1.515, .064], frame);
      panel(g, f, [w - .19, 2.68, .061], [u, 1.49, .147], index % 5 || corner ? shop : glass);
      for (const du of [-.826, 0, .826]) {
        panel(g, f, [.081, 2.815, .087], [door + du, 1.423, .185], frame);
      }
      panel(g, f, [w - .11, .083, .103], [u, 2.351, .187], frame);
      for (const side of [-1, 1]) {
        const q = door + .144 * side;
        rails.chain([f(q, .78, .166), f(q, .78, .282), f(q, 1.49, .282), f(q, 1.49, .166)], .042, 6);
      }
      panel(g, f, [w + .18, 1.028, .388], [u, 3.497, .168], frame);
      panel(g, f, [w - .115, .791, .109], [u, 3.522, .376], fascia);
      if (index % 3 === 1) {
        // The short striped fabric awnings have a sloping top and a
        // hanging valance. Keep the tenant boards anonymous.
        const bands = 13, pitch = (w - .09) / bands;
        for (let i = 0; i < bands; i++) {
          const x = u - w / 2 + .045 + i * pitch;
          const cloth = i % 2 ? iron : canvas;
          cloth.quad(f(x + pitch, 2.568, .946), f(x + pitch, 3.045, .307),
            f(x, 3.045, .307), f(x, 2.568, .946));
          cloth.quad(f(x + pitch, 2.407, .946), f(x + pitch, 2.568, .946),
            f(x, 2.568, .946), f(x, 2.407, .946));
        }
      }
      panel(g, f, [2.012, .523, .694], [door, -.199, .302], stone);
      panel(g, f, [2.207, .353, .427], [door, -.272, .799], alloy);
    }

    // Clockwise in the street view from the rear yard to the north
    // return. The five shorter west chords pick up the turning shops.
    const bays = [4, 4, 4, 4, 2, 1, 1, 2, 2];
    for (const [side, count] of bays.entries()) {
      const a = street[side], b = street[side + 1], f = front(a, b), span = length(a, b);
      const pitch = (span - .58) / count;
      const retail = side >= 2 && side <= 6;
      const service = side < 2;
      panel(g, f, [span - .051, .133, .164], [0, 11.951, .061], frame);
      panel(g, f, [span - .054, .087, .076], [0, 7.94, .021], alloy);
      if (retail) panel(g, f, [span - .086, .192, .325], [0, 4.198, .112], plaster);
      for (let j = 0; j < count; j++) {
        const index = 5 * side + j;
        const u = pitch * (j - .5 * (count - 1));
        const width = side === 7 ? j ? 3.62 : 5.24 : pitch * (service ? .49 : .701);
        const centre = side === 7 ? u - .32 : u;
        for (const upper of [false, true]) {
          const lit = upper ? index % 4 === 2 : (index + side) % 5 < 2;
          windowBay(f, centre, width, upper ? 9.743 : 6.045, lit);
        }
        if (side === 7 || (side !== 8 && index % 3 === 1)) {
          rack(f, centre, width + .16, width >= 3.4 && (side !== 7 || !j) ? 2 : 1);
        }
        if (retail) storefront(f, u, pitch - .328, index);
        else if (service || (side === 8 && j === 0)) windowBay(f, u, width, 2.057, index % 4 === 0);
        else if (side === 7 && !j) {
          panel(g, f, [3.057, 2.511, .129], [u, 1.401, .035], frame);
          for (const x of [-.732, .732]) panel(g, f, [1.409, 2.389, .111], [u + x, 1.403, .084], red);
        } else panel(g, f, [width * .82, 1.53, .121], [u, 1.919, .03], alloy);
        if (j) panel(g, f, [.222, 12.145, .305], [u - pitch / 2, 5.813, .11], plaster);
      }
      if ([1, 2, 3, 7].includes(side)) {
        const u = side === 7 ? .315 : .023;
        const bottom = retail ? 4.222 : .158;
        rails.chain([f(u, bottom, .196), f(u, bottom + .265, .34), f(u, 10.358, .34),
          f(u, 10.538, .242), f(u, 10.538, -.01)], .097, 6);
        for (const y of [5.137, 7.434, 9.724]) {
          iron.strut(f(u, y, -.01), f(u, y, .373), .076);
        }
      }
      const cap = span / 2 - .714;
      const posts = Math.ceil(cap * 2 / 2.45);
      for (let i = 0; i <= posts; i++) {
        const x = cap * (i * 2 / posts - 1);
        rails.strut(f(x, 11.934, -.217), f(x, 12.848, -.217), .052);
      }
      for (const y of [12.388, 12.828]) {
        rails.strut(f(-cap, y, -.217), f(cap, y, -.217), .047);
        if (side && side !== 3) {
          const prev = front(street[side - 1], a);
          rails.strut(prev(.714 - length(street[side - 1], a) / 2, y, -.217), f(cap, y, -.217), .043);
        }
      }
    }

    // The two stone gate piers leave a clear approach to the stair.
    // The old scaffold visible in the construction photos is gone.
    const gate = front(street[8], p[8]);
    for (const x of [-5.58, 3.17, 7.27]) {
      panel(g, gate, [.825, 3.237, .86], [x, 1.18, -.547], stone);
      panel(g, gate, [1.043, .187, 1.039], [x, 2.817, -.547], stone);
      panel(g, gate, [.737, .235, .694], [x, 2.988, -.547], frame);
      g.add(new SphereGeometry(.287, 10, 6), stone, gate(x, 3.31, -.547));
    }
    // Number 288 is on the street pier, not the tenant fascia.
    panel(g, gate, [.611, .367, .056], [3.17, 2.135, -.106], frame);
    for (const i of [-1, 0, 1]) {
      const x = 3.17 + i * .166;
      for (const y of [2.035, 2.135, 2.235]) {
        panel(g, gate, [.114, .019, .024], [x, y, -.072], stone);
      }
      for (const y of [-1, 1]) for (const side of [-1, 1]) {
        if (i === -1 && side !== y) continue;
        panel(g, gate, [.02, .084, .018], [x + side * .05, 2.135 + y * .05, -.074], stone);
      }
    }
    for (const [start, end] of [[-8.09, -5.943], [3.571, 6.91]]) {
      const x = (start + end) / 2;
      panel(g, gate, [end - start, .82, .394], [x, -.043, -.581], stone);
      for (const y of [.576, 1.954]) iron.strut(gate(start, y, -.562), gate(end, y, -.562), .073);
      for (let u = start + .14; u < end; u += .172) {
        iron.strut(gate(u, .324, -.562), gate(u, 2.206, -.562), .041);
      }
    }
    rails.flush();
    iron.flush();
    canvas.flush();
    return group();
  },
};
