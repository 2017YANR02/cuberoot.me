import { BoxGeometry, ExtrudeGeometry, Mesh, Shape, Vector2, type Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front as facade, localFace, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Hongkou block 52, Wusong Road 444 Lane and the Emei Road frontage.
// The lane album shows three pink gables and two-storey brick-and-timber
// houses. Nos. 3, 8, 9, 10 and 16 show both the rear and front door types.
// https://www.meipian.cn/3zz6b951
// https://sghexport.shobserver.com/html/toutiao/2020/11/06/292380.html
// Esri World Imagery 19/214186/439069 shows the red eastern roof among
// flatter service roofs. Heights, internal divisions and plant are inferred.
const lot = 1330877680;

export const bankA06: ShanghaiSite = {
  key: 'bankA06',
  ways: [lot],
  build(lots, material) {
    const [x, z] = lots.get('way/' + lot)!.points[10];
    const { g, group, outline, finish } = block('Hongkou 52 Wusong lanes', [x, z], lots, material);
    const survey = outline(lot);
    // Use the long Emei wall as the vertical plan axis. The three blind
    // gables face west. Do not bridge either recess on the Wusong side.
    const angle = Math.atan2(survey[11][0], -survey[11][1]);
    const c = Math.cos(angle), s = Math.sin(angle);
    const p: Plan = survey.map(([u, v]) => [c * u + s * v, c * v - s * u]);
    // The last metre of the south wall falls inside the model's six-metre
    // Maolin carriageway. Pull only this end back, preserving both lanes.
    const setback = 1.6;
    p[9][1] -= setback;
    p[10][1] -= setback;
    const brick = heritageFinish(finish('Rose brick', 0xc87d67, .036, .76), 'brick');
    const buff = finish('Lime plaster', 0xe3cfb7, .026, .82);
    const sill = finish('Cement dressings', 0xbdb7a9, .077, .65);
    const red = finish('Clay ridge tiles', 0x994834, .075, .72);
    const metal = finish('Zinc and iron', 0x485156, .43, .51);
    const wood = finish('Oxblood joinery', 0x652e22, .164, .55);
    const dark = heritageFinish(finish('Cool rooms', 0x38484c, .175, .292, .024), 'window');
    const lamp = heritageFinish(finish('Lit rooms', 0xb4976a, .12, .358, 1.12), 'window');
    const blind = heritageFinish(finish('Linen blinds', 0x897b67, .1, .42, .34), 'window');
    const rooms = [dark, blind, lamp, dark, dark, lamp, dark, lamp, blind];
    const batches = new Map<Material, Members>();
    function profiles(m: Material) {
      if (!batches.has(m)) batches.set(m, new Members(g, m));
      return batches.get(m)!;
    }
    const rim = (ring: Plan, d: number): Plan => {
      const loop = [ring[ring.length - 1], ...ring, ring[0]];
      return ring.map((_, i) => offsetPoint(loop, i + 1, d));
    };

    function sash(f: Face, u: number, y: number, w: number, h: number, seed: number) {
      // A deep painted surround, paired meeting rails and smaller fanlight.
      panel(g, f, [w + .19, h + .17, .206], [u, y, .032], wood);
      const r = u + w / 2, l = u - w / 2, t = y + h / 2, b = y - h / 2;
      profiles(rooms[seed % rooms.length]).quad(
        f(r,b,.149), f(r,t,.149), f(l,t,.149), f(l,b,.149), 1,0,0,1);
      const leaves = w > 1.7 ? 4 : 3;
      for (let j = 1; j < leaves; j++) {
        const a = u + w * (j / leaves - .5);
        profiles(wood).strut(f(a, b - .013, .158), f(a, t + .013, .158), .061, 4, .066);
      }
      for (const v of [y - h * .127, y + h * .252]) {
        profiles(wood).strut(f(l - .018, v, .163), f(r + .018, v, .163), .041, 4, .078);
      }
      panel(g, f, [w + .383, .126, .317], [u, y - h / 2 - .095, .146], sill);
      panel(g, f, [w + .28, .103, .224], [u, y + h / 2 + .113, .089], buff);
    }

    function gate(f: Face, a: number, rear: boolean) {
      const w = rear ? 1.07 : 1.462;
      const trim = rear ? buff : brick;
      panel(g, f, [w, 2.38, .088], [a, 1.31, .027], wood);
      panel(g, f, [w + .586, .189, .56], [a, .089, .253], sill);
      for (const sign of [-1, 1]) {
        const u = a + sign * (w / 2 + .089);
        panel(g, f, [.216, 2.48, .258], [u, 1.346, .111], trim);
        panel(g, f, [.24, .418, .282], [u, .356, .13], metal);
        const leaf = a + sign * w * .24;
        for (const h of [.648, 1.733]) {
          panel(g, f, [w * .398, h < 1 ? .677 : 1.252, .059], [leaf, h, .094], wood);
        }
        panel(g, f, [.042, .31, .103], [a + sign * .098, 1.226, .158], metal);
      }
      panel(g, f, [w + .537, .209, .282], [a, 2.588, .119], trim);
      panel(g, f, [w + .733, .098, .415], [a, 2.727, .188], metal);
      if (rear) {
        for (const i of [-3, -2, -1, 1, 2, 3]) {
          profiles(metal).strut(f(a + i * .123, 1.119, .141), f(a + i * .123, 2.312, .141), .047);
        }
      }
    }

    // Section in (minus depth, height) swept from west to east. The
    // triangular fill supports both tile slopes along their whole length.
    function ridgedRoof(a: number, b: number, back: number, front: number,
      eave: number, rise: number, tile: Material, alongStreet = false) {
      const centre = (back + front) / 2, peak = eave + rise;
      const turn = alongStreet ? -Math.PI / 2 : 0;
      const add = (geo: BoxGeometry | ExtrudeGeometry, m: Material) => g.add(geo.rotateY(turn), m);
      const shape = new Shape([
        new Vector2(-back, eave - .128), new Vector2(-centre, peak), new Vector2(-front, eave - .128),
      ]);
      add(new ExtrudeGeometry(shape, { depth: b - a, bevelEnabled: false })
        .rotateY(Math.PI / 2).translate(a, 0, 0), brick);
      const span = b - a, mid = (a + b) / 2, half = (front - back) / 2;
      const pitch = Math.atan2(rise + .128, half);
      const slope = Math.hypot(half, rise + .128);
      for (const dir of [-1, 1]) {
        const edge = centre + dir * half;
        const plate = (wide: number, deep: number, thick: number, pos: number,
          v: number, lift: number, m: Material) => {
          add(new BoxGeometry(wide, thick, deep).rotateX(dir * pitch)
            .translate(pos, peak - (rise + .128) * v + lift, centre + dir * half * v), m);
        };
        plate(span + .314 + dir * .008, slope + .448, .176, mid, .509, .024, tile);
        const seams = Math.ceil(span / 1.057);
        for (let k = 1; k < seams; k++) {
          const u = a + k * span / seams;
          const f = localFace(0, 0, -turn);
          // Fold the two exposed sides of each standing seam into the roof.
          const z0 = centre + .083 * dir, z1 = edge + dir * .144;
          const rib = f(u, peak + .137, z0), toe = f(u, eave - .026, z1);
          const right = u + dir * .047, left = u - dir * .047;
          profiles(tile).quad(rib, toe, f(right, eave - .123, z1), f(right, peak + .041, z0));
          profiles(tile).quad(toe, rib, f(left, peak + .041, z0), f(left, eave - .123, z1));
        }
        // Stepped fire wall copings run proud of the rake at both ends.
        for (const end of [a, b]) {
          plate(.245, slope + .048, .284, end, .519, .187, brick);
          plate(.328, slope + .017, .08, end, .527, .352, sill);
        }
        add(new BoxGeometry(span + .288, .142, .174)
          .translate(mid, eave - .283, edge + dir * .265), metal);
      }
      add(new BoxGeometry(span + .473, .279, .291).translate(mid, peak + .135, centre), tile);
    }

    // Use the complete footprint at grade. The apron enters the ground
    // at world -1.002 m, then narrows into a dark, continuous plinth.
    g.extrude({ points: rim(p, .034) }, -.432, .784, metal);
    g.extrude({ points: p }, .343, 2.592, brick);
    const main: Plan = [p[0], p[1], p[4], p[5], p[8], p[9], p[10], p[11], p[12], [-19.45, -82.374]];
    g.extrude({ points: rim(main, -.018) }, 2.913, 4.542, buff);
    g.extrude({ points: rim(main, .163) }, 7.43, .241, sill);

    const rows = [
      { left: 13, right: 0, rear: 13, front: 14, bays: 4, eave: 7.31, rise: 2.18 },
      { left: 2, right: 4, rear: 2, front: 3, bays: 5, eave: 7.01, rise: 2.43 },
      { left: 6, right: 8, rear: 6, front: 7, bays: 5, eave: 7.49, rise: 1.914 },
    ];
    rows.forEach((row, index) => {
      const a = p[row.left][0] + .084, b = p[row.right][0] + .074, depth = b - a;
      const rear = p[row.rear][1], front = p[row.front][1], mid = (a + b) / 2;
      const back = rear + 1.591, face = front - 2.694;
      const { eave, rise, bays } = row;
      const space = depth / bays;
      g.box([depth + .018, eave - 2.876, face - back], [mid, (eave + 2.876) / 2, (back + face) / 2], brick);
      ridgedRoof(a, b, back, face, eave, rise, index === 1 ? metal : red);
      const upper = localFace(mid, face, 0), service = localFace(mid, back, Math.PI);
      const frontGate = facade(p[row.right], p[row.front]);
      const endBack = index ? p[row.rear - 1] : between(p[13], p[12], .625);
      const backGate = facade(p[row.rear], endBack);
      // Plastered window panels above the red court walls.
      panel(g, upper, [depth - .346, eave - 3.281, .159], [0, (eave + 3.129) / 2, .051], buff);
      for (let i = 0; i < bays; i++) {
        const u = (i + .5 - bays / 2) * space;
        sash(upper, u, eave - 1.769, 2.026, 1.986, 7 * index + i);
        sash(service, -u + .163, 5.031, 1.408, 1.761, 11 * index + i + 4);
        gate(frontGate, u - .492, false);
        gate(backGate, -u - .362, true);
        if (i > 0) {
          const post = u - space / 2;
          panel(g, upper, [.126, eave - 3.372, .172], [post, (eave + 3.086) / 2, .163], wood);
          panel(g, frontGate, [.324, 2.846, .252], [post, 1.554, .083], brick);
          panel(g, frontGate, [.421, .126, .356], [post, 3.002, .098], sill);
        }
        if (i === 1 || i === 3) {
          const v = -u + .821;
          panel(g, service, [.938, .627, .448], [v, 3.682, .197], buff);
          for (let k = 0; k < 5; k++) {
            panel(g, service, [.697, .041, .062], [v, 3.492 + k * .092, .439], metal);
          }
        }
      }
      const end = localFace(a, (back + face) / 2, Math.PI / 2);
      for (const y of [3.382, 6.41]) {
        panel(g, end, [face - back - .031, .157, .091], [0, y, .026], sill);
      }
      for (const h of [frontGate, backGate]) {
        panel(g, h, [depth - .226, .132, .343], [0, 2.934, .081], metal);
      }
      // The courtyard parapet continues across the blind end wall. A
      // narrow zinc coping protects the masonry where it meets the lane.
      const west = facade(p[row.front], p[row.rear]);
      const width = Math.hypot(p[row.front][0] - p[row.rear][0], front - rear);
      panel(g, west, [width - .117, .109, .283], [0, 2.972, .046], metal);
      for (const u of [-width / 2 + .225, width / 2 - .225]) {
        panel(g, west, [.327, 2.842, .184], [u, 1.54, .057], brick);
        panel(g, west, [.411, .134, .313], [u, 3.073, .048], sill);
      }
      // Corner rain leaders, elbows and shoes return into the eave gutter.
      for (const f of [upper, service]) {
        const u = (f === upper ? -1 : 1) * (depth / 2 - .215);
        g.beam(f(u, 2.862, .192), f(u, eave - .27, .192), .108, sill);
        for (const h of [3.37, 5.97]) {
          panel(g, f, [.154, .067, .266], [u, h, .128], metal);
        }
      }
    });

    // Emei Road. The red ridge runs at right angles to the three short
    // rows. The short south terrace and chamfered north end stay flat.
    ridgedRoof(-49.7, -10.91, .43, 15.69, 7.74, 2.184, red, true);
    const street = localFace(0, 0, -Math.PI / 2);
    for (let i = 0; i < 15; i++) {
      const u = setback + (i + .5) * (-p[11][1] - setback) / 15;
      sash(street, u, 5.202, 2.238, 1.974, 4 * i + 3);
      if (i % 4 === 1) gate(street, u, false);
      else sash(street, u, 1.626, 2.44, 1.437, 5 * i);
      panel(g, street, [.245, 6.902, .215], [u - 2.092, 3.719, .078], brick);
    }
    for (const [h, thick] of [[.404, .212], [2.99, .299], [3.351, .101], [7.231, .371]]) {
      panel(g, street, [-p[11][1] - setback - .135, thick, .332], [(setback - p[11][1]) / 2, h, .138], sill);
    }
    for (const index of [0, 4]) {
      const head = facade(p[index + 1], p[index]);
      gate(head, -.653, false);
      sash(head, -.231, 5.164, 1.769, 1.913, index + 1);
      // Each lane has a different width. Join the threshold to the
      // ground with a separate hardstand and twin drainage channels.
      const x0 = p[index + 2][0], x1 = p[index][0];
      const z0 = p[index][1], z1 = p[index + 1][1];
      g.extrude({ points: [[x0, z0 - .08], [x1 + .13, z0 - .08],
        [x1 + .13, z1 + .08], [x0, z1 + .08]] }, -.407, .397, sill);
      g.box([.64, .243, z1 - z0 - .026], [x0 - .268, -.3025, (z0 + z1) / 2], sill);
      for (const d of [z0 + .758, z1 - .758]) {
        g.box([x1 - x0 - .178, .063, .127], [(x0 + x1) / 2, -.031, d], metal);
      }
      for (let n = 1; n < 11; n++) {
        g.box([.028, .048, z1 - z0 - 1.72], [x0 + n * (x1 - x0) / 11, -.022, (z0 + z1) / 2], metal);
      }
    }
    const south = facade(p[10], p[9]);
    for (const u of [-5.89, -2.021, 2.013, 5.909]) {
      sash(south, u, 5.208, 1.843, 2.019, Math.round(u + 6));
      if (u < -4) gate(south, u, false);
      else sash(south, u, 1.64, 1.79, 1.623, Math.round(u + 9));
    }
    for (const [u, d] of [[-10.34, -6.34], [-9.64, -61.41], [-12.47, -72.83]]) {
      g.box([5.869, 1.511, 3.697], [u, 8.376, d], buff);
      g.box([6.084, .189, 3.893], [u, 9.19, d], metal);
      for (let n = 0; n < 9; n++) {
        g.box([.092, .694, .236], [u + .234 * n - .972, 8.383, d + 1.88], metal);
      }
    }
    for (const batch of batches.values()) batch.flush();
    const result = group();
    for (const part of result.children) {
      if (part instanceof Mesh) part.geometry.rotateY(-angle);
    }
    return result;
  },
};
