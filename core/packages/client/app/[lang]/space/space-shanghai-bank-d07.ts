import { between, block, length, panel, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The longer of the two red roofs north of Maoma Warehouse, immediately
// west of Shanghai Shipyard Dock 1. No name or levels in the survey.
// https://www.openstreetmap.org/way/1532962638
// https://www.openstreetmap.org/changeset/184690581 (Esri World Imagery)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439113
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439114
// The aerial shows a red hip roof with light ridge flashings, a west
// projection, parking to the north and a pale strip on the south.
// The original 12 m height was a fallback. Short shadows relative
// to the parked cars suggest a single storey. The 3 m bays, openings,
// covered walk, entrance fittings and services are inferred.
const way = 1532962638;
const span = 36, depth = 7.5;
const floor = .116, eaves = 3.427, ridge = 4.696;

function survey(plan: Plan): Face {
  const [nw, ne, se, sw] = plan;
  if (plan.length !== 4 || Math.abs(length(nw, ne) - span) > .24 ||
      Math.abs(length(nw, sw) - depth) > .18 || ne[0] <= nw[0] || sw[1] <= nw[1]) {
    throw Error('Check the red roof west of Dock 1 against the revised yard footprint');
  }
  return (u, y, z = 0) => {
    const t = u / span + .5;
    const [x, v] = between(between(nw, ne, t), between(sw, se, t), z / depth + .5);
    return [x, y, v];
  };
}

export const bankD07: ShanghaiSite = {
  key: 'bankD07', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yangpu Dock 1 west yard red roof', [1564, 81], lots, material);
    const at = survey(outline(way));
    const south: Face = (x, y, d = 0) => at(x, y, 2.382 + d);
    const north: Face = (x, y, d = 0) => at(-x, y, -3.679 - d);
    const west: Face = (x, y, d = 0) => at(-17.931 - d, y, x - .6485);
    const east: Face = (x, y, d = 0) => at(17.931 + d, y, -x - .6485);
    const concrete = new Members(g, exteriorFinish(finish('Formed plinth', 0xb4ada0, .025, .88, .038), 'dash'));
    const pale = new Members(g, finish('Ivory panels', 0xe7e6dc, .13, .64, .073));
    const grey = new Members(g, finish('Zinc trim', 0x939d9e, .45, .46, .063));
    const iron = new Members(g, finish('Charcoal steel', 0x344047, .4, .41, .028));
    const red = new Members(g, finish('Oxide red sheets', 0xad3734, .28, .48, .049));
    const cap = new Members(g, finish('Folded hip cappings', 0xdc6652, .35, .41, .076));
    const glass = new Members(g, finish('Recessed blue glass', 0x334f60, .35, .195, .098));
    const shade = new Members(g, finish('Part drawn blinds', 0x9caba8, .08, .71, .11));
    const lit = new Members(g, finish('Warm lights', 0xffd79d, .024, .37, .926));
    const box = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);
    const plank = (m: Members, f: Face, x: number, w: number, low: number, high: number, z: number, d: number) =>
      box(m, f, x, (low + high) * .5, z, w, high - low, d);
    const both = [-1, 1];

    // The city's ground is at -1 m and the block frame at -0.65 m.
    // Sink the slab and the walk past both levels. The west landing
    // follows the photographed projection, away from the parked row.
    plank(concrete, at, 0, 36.08, -.498, floor, 0, 7.61);
    plank(concrete, at, 0, 36.28, -.461, -.048, 4.388, 1.202);
    plank(concrete, at, 0, 36.39, -.449, -.205, 5.179, .423);
    plank(concrete, west, 0, 3.27, -.49, .114, 1.058, 2.01);
    for (let i = 0; i < 2; ++i) {
      const top = -.042 - i * .156, front = 2.228 + .355 * i;
      plank(concrete, west, 0, 3.344 + .084 * i, -.443 + .009 * i, top, front, .363);
      for (const d of [.078, .116]) box(grey, west, 0, top, front + d, 3.237, .005, .017);
    }
    for (let i = -5; i <= 5; ++i) {
      box(grey, at, 3 * i, -.051, 4.393, .015, .008, 1.178);
    }

    // Cut the wall around each opening. The glazing sits behind the jambs
    // and the fixed upper light has a separate reveal from the sliding sash.
    function bay(f: Face, x: number, width: number, i: number, door = false) {
      const entry = f === west;
      const gap = entry ? 2.344 : door ? 1.694 : width * .638;
      const bottom = door ? floor : f === north ? 1.026 : .857;
      const head = 2.752, rail = door ? 2.317 : 2.229;
      const side = (width - gap) / 2;
      for (const s of both) {
        plank(pale, f, x + s * (gap + side) / 2, side, floor, head, -.086, .172);
        plank(iron, f, x + s * (gap * .5 - .032), .069, bottom, head, -.077, .127);
        plank(grey, f, x + s * (gap * .5 + .021), .045, bottom - .008, head + .018, .008, .038);
      }
      if (!door) {
        plank(pale, f, x, gap, floor, bottom, -.086, .172);
        box(grey, f, x, bottom - .023, .036, gap + .138, .054, .226);
        box(iron, f, x, bottom - .056, .137, gap + .128, .025, .022);
        box(grey, f, x, .19, .023, width - .061, .141, .059);
      } else {
        for (const s of both) {
          box(grey, f, x + s * (gap + side) / 2, .19, .023, side - .042, .141, .059);
          for (const y of [.397, 1.347, 2.129]) {
            const u = x + s * (gap / 2 - .058);
            box(grey, f, u, y, -.014, .071, .103, .026);
            grey.strut(f(u, y - .062, .003), f(u, y + .062, .003), .033, 6);
          }
        }
        box(grey, f, x, floor + .007, -.039, gap, .024, .274);
      }
      const light = door || i % 5 === 2 || i % 7 === 3;
      const pane = (m: Members, left: number, right: number, low: number, high: number, out: number) => {
        m.quad(f(left, low, out), f(right, low, out), f(right, high, out), f(left, high, out));
      };
      const a = x - gap / 2 + .048, b = x + gap / 2 - .048;
      pane(light ? lit : glass, a, b, rail, head - .043, -.112);
      for (const s of both) {
        const l = s < 0 ? a : x, r = s < 0 ? x : b;
        const z = s < 0 ? -.092 : -.117;
        const blind = door ? rail : rail - .17 - .156 * ((i + s + 5) % 4);
        pane(light && !door ? lit : glass, l, r, bottom + .031, blind, z);
        if (!door) {
          pane(shade, l, r, blind, rail, z);
          box(iron, f, (l + r) / 2, blind, z + .012, r - l, .026, .038);
          for (let y = blind + .076; y < rail - .044; y += .076) {
            pane(grey, l, r, y, y + .012, z + .005);
          }
        } else {
          box(grey, f, (l + r) / 2, floor + .139, -.039, r - l, .188, .082);
          box(grey, f, (l + r) / 2, 1.137, z + .018, r - l, .031, .016);
          iron.chain([f(x + s * .134, .946, z), f(x + s * .134, .946, .089),
            f(x + s * .134, 1.546, .089), f(x + s * .134, 1.546, z)], .033, 8);
        }
      }
      for (const y of [bottom + .027, rail, head - .026]) {
        box(iron, f, x, y, -.068, gap - .084, .068, .119);
      }
      plank(iron, f, x, door ? .098 : .046, bottom + .041, rail, -.064, .132);
      plank(grey, f, x, .037, rail + .024, head - .049, -.076, .105);
      box(pale, f, x, 3.023, -.091, width, .542, .182);
      box(grey, f, x, head + .044, .048, gap + .167, .062, .211);
    }

    for (const f of [south, north]) {
      for (let i = 0; i < 12; ++i) {
        bay(f, (i - 5.5) * 3, 3, f === south ? i : i + 2, f === south && (i === 1 || i === 9));
      }
      for (let i = -6; i <= 6; ++i) {
        plank(grey, f, i * 2.992, .067, .112, 3.321, .007, .039);
      }
    }
    bay(west, 0, 5.727, 0, true);
    for (const s of both) bay(east, s * 1.43175, 2.8635, s + 4);
    for (const f of [east, west]) {
      for (const s of both) {
        plank(grey, f, s * 2.983, .107, floor, 3.321, .056, .063);
        if (f === west) {
          for (let j = 0; j < 3; j++) {
            plank(grey, f, s * (1.469 + .539 * j), .029, .153, 3.28, .004, .018);
          }
        }
      }
    }

    // South gallery, open at both ends. The diagonal braces leave the
    // walking line and the two door bays clear below the ceiling.
    for (let i = -6; i <= 6; ++i) {
      const x = i * 2.978;
      plank(pale, at, x, .127, .102, 3.361, 3.642, .127);
      plank(iron, at, x, .195, .11, .277, 3.642, .19);
      box(grey, at, x, 3.223, 3.024, .109, .136, 1.363);
      grey.strut(at(x, 2.779, 3.653), at(x, 3.191, 3.165), .063);
      if (i % 2 !== 0) {
        const side = x + 1.489;
        box(iron, at, side, 3.285, 2.98, 1.087, .086, .157);
        box(lit, at, side, 3.234, 2.98, .943, .038, .109);
      }
    }
    box(iron, at, 0, 3.235, 3.646, 36.615, .172, .136);
    box(pale, west, 0, 2.988, 1.061, 3.174, .124, 2.18);
    box(grey, west, 0, 3.059, 1.078, 3.24, .072, 2.208);
    for (let i = -4; i <= 4; ++i) box(pale, west, i * .341, 3.101, 1.094, .029, .021, 2.158);
    box(lit, west, 0, 2.907, .964, 1.281, .055, .159);
    for (const s of both) {
      plank(iron, west, s * 1.489, .094, .11, 2.968, 1.928, .094);
      box(grey, west, s * 1.489, .18, 1.928, .192, .143, .186);
      grey.strut(west(s * 1.489, 2.476, 1.928), west(s * 1.489, 2.963, 1.372), .064);
    }

    // Four planes meet a single short ridge. Clip every standing seam
    // against the hips and carry the same fold down both triangular ends.
    const xEdge = 18.517, zEdge = 4.038, xRidge = xEdge - zEdge;
    box(pale, at, 0, eaves - .071, 0, xEdge * 2, .142, zEdge * 2);
    const apex = (x: number) => at(x, ridge, 0);
    for (const s of both) {
      const a = at(-s * xEdge, eaves, s * zEdge), b = at(s * xEdge, eaves, s * zEdge);
      const c = at(s * xEdge, eaves, -s * zEdge), r = apex(s * xRidge);
      red.quad(a, b, r, apex(-s * xRidge));
      red.triangle(b, c, r);
      cap.strut(b, r, .132, 6);
      cap.strut(c, r, .132, 6);
      box(red, at, 0, eaves - .057, s * zEdge, xEdge * 2 + .049, .146, .065);
      box(red, at, s * xEdge, eaves - .053, 0, .06, .142, zEdge * 2 - .054);
      for (let i = -59; i <= 59; i++) {
        const x = i * .31, t = Math.min(1, (xEdge - Math.abs(x)) / zEdge);
        red.strut(at(x, eaves, s * zEdge), at(x, eaves + t * (ridge - eaves), s * zEdge * (1 - t)), .036);
      }
      for (let i = -12; i <= 12; ++i) {
        const z = i * .31, t = 1 - Math.abs(z) / zEdge;
        red.strut(at(s * xEdge, eaves, z), at(s * (xEdge - zEdge * t), eaves + t * (ridge - eaves), z), .036);
      }
    }
    cap.strut(apex(-xRidge), apex(xRidge), .15, 8);
    for (const s of both) {
      const z = s * 4.087;
      box(grey, at, 0, 3.321, z, 37.087, .119, .119);
      box(iron, at, 0, 3.384, z, 37.068, .012, .089);
      for (const u of [-17.89, 0, 17.89]) {
        const offset = s * 3.783;
        grey.chain([at(u, 3.326, z), at(u, 3.166, z), at(u, 2.954, offset),
          at(u, .381, offset), at(u, .236, s * 3.932)], .097, 8);
        for (const y of [.734, 2.637]) box(iron, at, u, y, s * 3.744, .136, .043, .221);
      }
    }

    // Keep the metal roof clear as in the aerial, with small service
    // units on the parking elevation below alternate sills.
    for (const i of [-5, -2, 1, 4]) {
      const x = i * 3 + 1.5;
      for (const s of both) {
        box(iron, north, x + s * .339, .27, .239, .053, .062, .484);
        iron.strut(north(x + s * .339, .081, 0), north(x + s * .339, .277, .354), .044);
      }
      box(pale, north, x, .607, .239, .929, .638, .399);
      box(iron, north, x - .114, .605, .443, .612, .562, .024);
      for (let row = 0; row < 13; ++row) {
        box(grey, north, x - .114, .351 + row * .042, .466, .625, .022, .028);
      }
      box(grey, north, x + .315, .745, .443, .192, .113, .015);
      grey.chain([north(x + .423, .568, .18), north(x + .642, .568, .18),
        north(x + .679, .765, .109), north(x + .679, .954, -.01)], .049, 6);
    }
    for (const batch of [concrete, pale, grey, iron, red, cap, glass, shade, lit]) batch.flush();
    return group();
  },
};
