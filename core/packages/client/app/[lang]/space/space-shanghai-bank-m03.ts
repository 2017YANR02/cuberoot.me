import { CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, Shape } from 'three';
import { block, counterclockwise, front, localFace, offsetPoint, panel, scaled, sides, wordmark,
  type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { logoLight } from './space-shanghai-super-cladding';
import { Members } from './space-shanghai-tower-members';

// North Bund block 89, between Dantu and Gongping roads. The stepped office
// footprint is separate from the theatre to the south (way 1352843192).
// Arcplus, completion photographs, height, refuge levels and garden:
// https://m.thepaper.cn/baijiahao_23674638
// NBBJ, orientation and vertical sunshades:
// https://www.indesignadd.com/Design/Details/3812
// https://www.lezubangong.com/news/2399.html gives a 12 m lobby and 4.5 m pitch.
// Estimate the split of the crown, blade depths, plant, glazing colours and
// occupied windows. The river view shows a dark cap with a single bright sign.
export const bankM03: ShanghaiSite = {
  key: 'bankM03', ways: [1352843193],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('North Bund AIA Financial Center', [161, -88], lots, material);
    const plan = counterclockwise(outline(1352843193));
    const ground = -1.002 - g.group.position.y;
    const lobby = ground + 12, firstOffice = ground + 21, pitch = 4.5;
    const deck = firstOffice + 33 * pitch, top = ground + 180;
    const dark = new Members(g, finish('shadow gaps', 0x22313c, .28, .327, .037));
    const frame = new Members(g, finish('fluted frames', 0x53616b, .46, .273, .082));
    const silver = new Members(g, finish('aluminium nosings', 0xb6c3ca, .51, .241, .082));
    const vision = new Members(g, curtain(finish('office glass', 0x587b91, .31, .203, .002), 'laminate'));
    const returns = new Members(g, curtain(finish('recess glass', 0x334f61, .26, .202, .002), 'bluecap'));
    const clear = new Members(g, curtain(finish('lobby glass', 0x6e8a96, .2, .199, .002), 'entrance'));
    const pearl = new Members(g, finish('office ceiling lights', 0xe1f2f4, .11, .342, .447));
    const linen = new Members(g, finish('warm office lights', 0xffdfaa, .087, .311, .494));
    const sign = logoLight(finish('opal letters', 0xb41342, .177, .262, .002));
    const green = finish('terrace planting', 0x466040, .031, .72, .045);
    const slab = (outline: Plan, lo: number, hi: number, m: Members) =>
      g.extrude({ points: outline }, lo, hi - lo, m.material);

    // Projected sill with a folded underside. The narrow glass returns
    // remain legible between the four projecting office elevations.
    const loop = [plan[plan.length - 1], ...plan, plan[0]];
    function sill(i: number, y: number, h: number, depth: number, m: Members) {
      const j = (i + 1) % plan.length;
      // Both ends share a miter even at the inward corners of the cross.
      const [x, z] = plan[i], [u, v] = plan[j];
      const [a, b] = offsetPoint(loop, i + 1, -depth), [c, d] = offsetPoint(loop, j + 1, -depth);
      m.quad([a, y, b], [a, y + h, b], [c, y + h, d], [c, y, d]);
      dark.quad([u, y, v], [x, y, z], [a, y, b], [c, y, d]);
      frame.quad([c, y + h, d], [a, y + h, b], [x, y + h, z], [u, y + h, v]);
    }
    function blade(f: Face, x: number, lo: number, hi: number, w: number, depth: number, m: Members) {
      const a = x - w / 2, b = x + w / 2;
      frame.quad(f(a, lo, -.014), f(a, lo, depth), f(a, hi, depth), f(a, hi, -.014));
      dark.quad(f(b, lo, depth), f(b, lo, -.014), f(b, hi, -.014), f(b, hi, depth));
      m.quad(f(b, lo, depth), f(b, hi, depth), f(a, hi, depth), f(a, lo, depth));
    }

    // Integrate the ceiling lights into the glass grid. Coplanar overlays
    // on an unbroken second pane would flicker when seen across the river.
    function offices(f: Face, w: number, id: number, bays: number) {
      const wide = w > 20, skin = wide ? vision : returns;
      const step = w / bays, seed = id * 47;
      const jamb = (i: number) => i * step - w / 2;
      for (let floor = 5; floor <= 37; floor++) {
        const y = firstOffice + (floor - 5) * pitch;
        if (floor === 10 || floor === 20 || floor === 30) {
          sheet(dark, f, y, y + pitch, -w / 2, w / 2, 0);
          for (let j = 0; j < 6; j++) {
            const h = y + .418 + j * .651;
            frame.quad(f(w / 2, h, .167), f(w / 2, h + .179, -.015),
              f(-w / 2, h + .179, -.015), f(-w / 2, h, .167));
          }
          sill(id, y + pitch - .247, .247, .172, frame);
          continue;
        }
        const glass = (a: number, b: number, low: number, high: number) => {
          if (b <= a) return;
          sheet(skin, f, y + low * pitch, y + high * pitch, jamb(a), jamb(b), 0,
            seed + a, floor + low, seed + b, floor + high);
        };
        // A few suites still have their lights on. Offset each row and
        // each elevation, keeping some whole floors quiet at night.
        const zones = wide ? 4 : 1;
        let next = 0;
        for (let zone = 0; zone < zones; zone++) {
          const suite = (floor + 37 * id) * 7 + zone;
          const phase = ((suite * suite * 379 + 41 * suite + 233) % 997) / 997;
          if (phase < (wide ? (floor > 22 ? .456 : .642) : .748)) continue;
          const lo = Math.round(zone * bays / zones), hi = Math.round((zone + 1) * bays / zones);
          const count = 1 + ((suite * 23 + floor) % (wide ? 4 : 2));
          const start = lo + (suite * 31 + seed) % (hi - lo - count + 1);
          const end = start + count, line = phase > .826 ? linen : pearl;
          const low = .651 + (suite % 3) * .052;
          glass(next, start, 0, 1);
          glass(start, end, 0, low);
          sheet(line, f, y + pitch * low, y + pitch * .889, jamb(start), jamb(end), 0);
          glass(start, end, .889, 1);
          next = end;
        }
        glass(next, bays, 0, 1);
        sill(id, y + .011, .281, .149, frame);
      }
      for (let i = 1; i < bays; i++) {
        const major = wide && (i === bays / 2 || i === 2 || i === bays - 2);
        blade(f, jamb(i), firstOffice - .057, deck + .071, major ? .325 : .111,
          major ? .722 : wide ? .39 : .214, major || i % 3 === 0 ? silver : frame);
      }
      if (wide) {
        // Double the centre blade to split each broad face into two leaves.
        blade(f, -.435, firstOffice, deck, .167, .645, silver);
        for (const s of [-1, 1]) {
          const x = s * (w / 2 - .223);
          blade(f, x, lobby - .14, deck + .23, .33, .511, silver);
          blade(f, x - s * .367, firstOffice, deck, .209, .331, dark);
        }
      }
    }

    // The long faces rise above the paired short returns. Keep the west
    // end of the southern screen open to the roof garden behind the glass.
    function crown(f: Face, w: number, id: number, bays: number) {
      const wide = w > 20, cap = top - (wide ? .174 : 1.724), half = w / 2;
      const left = id === 5 ? -half + 7 * w / bays : -half;
      const rail = deck + 1.321, base = deck + .108;
      sheet(returns, f, base, rail, -half, half, 0, id * 39, .188, id * 39 + bays, .89);
      sill(id, rail - .102, .121, .217, silver);
      // Continue the inward face around the open garden with mitred caps.
      const thickness = .153;
      const [a, b] = offsetPoint(loop, (id + 1) % plan.length + 1, thickness);
      const [c, d] = offsetPoint(loop, id + 1, thickness);
      frame.quad([a, base, b], [a, rail, b], [c, rail, d], [c, base, d]);
      silver.quad(f(-half, rail), f(half, rail), [c, rail, d], [a, rail, b]);
      if (id === 6 || id === 7) return;
      sheet(dark, f, rail, cap, left, half, 0);
      const rear = (h: number): [number, number, number] => id === 5 ? f(left, h, -thickness) : [a, h, b];
      frame.quad(rear(rail), rear(cap), [c, cap, d], [c, rail, d]);
      if (id === 5) dark.quad(f(left, rail), f(left, cap), rear(cap), rear(rail));
      if (id === 8) dark.quad([c, rail, d], [c, cap, d], f(half, cap), f(half, rail));
      const clip = wide ? 0 : .468;
      const extent = half - left - clip, centre = (half + left + (id % 3 === 0 ? clip : -clip)) / 2;
      panel(g, f, [extent + .018, .232, .556], [centre, cap - .027, .094], frame.material);
      panel(g, f, [extent + .047, .101, .646], [centre, cap + .1235, .105], silver.material);
      for (let j = 0; j <= bays; j++) {
        const x = (j / bays - .5) * w;
        if (x < left - .001) continue;
        if (id === 5 && Math.abs(x) < 6.7) continue;
        const strong = j % 4 === 0;
        blade(f, x, deck + .124, cap - .082, strong ? .155 : .088, strong ? .354 : .233, strong ? silver : frame);
      }
      for (let j = 0; j < 9; j++) {
        const y = rail + .276 + (cap - rail - .644) * j / 8;
        frame.quad(f(half, y, .128), f(half, y + .175, -.018), f(left, y + .175, -.018), f(left, y, .128));
      }
    }
    const south = front(plan[5], plan[6]);
    function badge() {
      // The lit southwest name is deliberately isolated from the darker
      // plant screen instead of lighting the whole parapet like its neighbours.
      const y = deck + 5.83;
      panel(g, south, [13.527, 8.679, .311], [0, y, .133], dark.material);
      wordmark(g, south, font, 'AIA', [0, y - 2.014, .269], 11.278, 3.159, sign,
        { weight: 0, curveSegments: 2, depth: .202, spacing: .042 });
      const form = new Shape();
      form.moveTo(-5.259, 0);
      form.bezierCurveTo(-4.45, 2.509, -2.362, 3.734, 0, 3.734);
      form.bezierCurveTo(2.362, 3.734, 4.45, 2.509, 5.259, 0);
      for (const [u, v] of [[3.064, 1.113], [2.623, .806], [1.117, 2.032], [.743, 1.685],
        [-.09, 2.622], [-1.581, 1.052], [-1.952, 1.312], [-3.781, .19], [-4.068, .534]]) form.lineTo(u, v);
      form.closePath();
      const dome = new ExtrudeGeometry(form, { depth: .189, bevelEnabled: false, curveSegments: 10 });
      const [ax, , az] = south(1, 0), [bx, , bz] = south(0, 0);
      g.add(dome.rotateY(-Math.atan2(az - bz, ax - bx)), sign, south(0, y - .037, .274));
    }
    function entrance() {
      const f = south;
      // Reception is set below the double-height lobby on the plaza face.
      // Keep both sides clear of the independent theatre parcel.
      panel(g, f, [18.64, .285, 2.972], [0, ground + 5.007, 1.389], frame.material);
      panel(g, f, [18.762, .102, 3.061], [0, ground + 5.164, 1.427], silver.material);
      for (let i = -9; i <= 9; i++) {
        panel(g, f, [.077, .104, 2.746], [i * .977, ground + 4.821, 1.419],
          i % 3 ? dark.material : linen.material);
      }
      panel(g, f, [14.223, 2.619, .426], [0, ground + 6.756, .193], dark.material);
      const lettering = { depth: .095, weight: 0, curveSegments: 1 };
      wordmark(g, f, font, '友邦金融中心', [0, ground + 7.104, .392], 7.836, 1.083, pearl.material, lettering);
      wordmark(g, f, font, 'AIA FINANCIAL CENTER', [0, ground + 6.096, .397], 8.619, .364, pearl.material, lettering);
      for (const hand of [-1, 1]) {
        const x = hand * 3.396;
        panel(g, f, [5.118, 4.535, .483], [x, ground + 2.579, .216], dark.material);
        sheet(clear, f, ground + .361, ground + 4.738, x - 2.428, x + 2.428, .486, 0, 0, 4, 1);
        for (let j = -2; j <= 2; j++) {
          panel(g, f, [.096, 4.49, .147], [x + j * 1.215, ground + 2.576, .49], silver.material);
        }
        panel(g, f, [4.906, .129, .191], [x, ground + 3.693, .517], frame.material);
        for (const s of [-1, 1]) {
          const u = x + s * .164;
          for (const h of [1.372, 2.644]) panel(g, f, [.077, .073, .222], [u, ground + h, .58], silver.material);
          panel(g, f, [.053, 1.423, .061], [u, ground + 2.012, .699], silver.material);
        }
      }
      for (let i = 0; i < 3; i++) {
        const outer = 1.659 - .399 * i, inner = .024 - .019 * i;
        panel(g, f, [16.652 - .762 * i, .112, outer - inner],
          [0, ground + .056 + .106 * i, (outer + inner) / 2], silver.material);
      }
    }
    function roof() {
      const heading = Math.atan2(plan[5][1] - plan[6][1], plan[5][0] - plan[6][0]);
      const f = localFace(0, 0, heading);
      // Mechanical bulkhead stays below the parapet line. Banks of intakes
      // and paired fan collars are visible from the upper riverbank views.
      panel(g, f, [34.863, 6.747, 22.611], [3.121, deck + 3.451, -5.871], frame.material);
      panel(g, f, [35.112, .279, 22.941], [3.121, deck + 6.944, -5.871], silver.material);
      for (let i = 0; i < 10; i++) {
        panel(g, f, [33.771, .211, .35], [3.131, deck + .754 + i * .603, 5.542], dark.material);
      }
      for (let i = 0; i < 4; i++) {
        const x = -9.055 + i * 8.111;
        panel(g, f, [6.833, .925, 13.012], [x, deck + 7.513, -6.317], frame.material);
        for (const z of [-9.429, -3.225]) {
          g.add(new CylinderGeometry(2.555, 2.743, .542, 16), silver.material, f(x, deck + 8.203, z));
          g.add(new CylinderGeometry(2.324, 2.377, .228, 16), dark.material, f(x, deck + 8.407, z));
          g.add(new CylinderGeometry(.612, .764, .186, 12), frame.material, f(x, deck + 8.578, z));
        }
      }
      // The southwest roof garden is behind the short corner balustrade.
      panel(g, f, [24.51, .211, 13.736], [-9.725, deck + .207, 14.595], silver.material);
      for (let i = 0; i < 3; i++) {
        const x = -19.517 + i * 7.061;
        panel(g, f, [2.426, .69, 10.218], [x, deck + .628, 14.619], frame.material);
        panel(g, f, [2.194, .436, 10.014], [x, deck + 1.079, 14.619], green);
        for (let j = 0; j < 4; j++) {
          const z = 11.026 + j * 2.377;
          g.add(new IcosahedronGeometry(1, 0).scale(1.317, 1.482 + (i + j) % 3 * .469, 1.441), green,
            f(x, deck + 1.933, z));
        }
      }
    }

    // Survey order after winding correction: the four long faces look
    // east-southeast, south-southwest, west-northwest and north-northeast.
    slab(plan, ground, ground + .313, frame);
    slab(scaled(plan, 1.009), lobby - .426, lobby + .029, dark);
    slab(scaled(plan, 1.012), firstOffice - .581, firstOffice + .026, frame);
    slab(scaled(plan, 1.014), deck - .267, deck + .133, dark);
    sides(plan, (a, b, id, w) => {
      const f = front(a, b), wide = w > 20;
      const bays = wide ? (w > 44 ? 32 : 26) : Math.round(w / 1.51);
      offices(f, w, id, bays);
      crown(f, w, id, bays);
      sheet(clear, f, ground + .313, lobby - .417, -w / 2, w / 2, 0, id * 27, 0, id * 27 + bays / 2, 2);
      sheet(returns, f, lobby + .018, firstOffice - .569, -w / 2, w / 2, 0, id * 38, 0, id * 38 + bays, 2);
      for (let j = 1; j < bays; j++) {
        blade(f, (j / bays - .5) * w, lobby, firstOffice - .491, .115, .299, silver);
        if (!(j % 2)) blade(f, (j / bays - .5) * w, ground + .281, lobby - .39, .128, .233, frame);
      }
      for (const h of [ground + 4.66, ground + 8.137, lobby + pitch]) sill(id, h, .156, .174, silver);
      if (wide) for (let i = -2; i <= 2; i++) {
        if (!i) continue;
        const x = w * i * .209;
        panel(g, f, [.66, 11.41, .612], [x, ground + 5.93, .245], frame.material);
        panel(g, f, [.232, 11.328, .069], [x, ground + 5.946, .566], silver.material);
      }
    });
    badge();
    entrance();
    roof();
    for (const m of [dark, frame, silver, vision, returns, clear, pearl, linen]) m.flush();
    return group();
  },
};
