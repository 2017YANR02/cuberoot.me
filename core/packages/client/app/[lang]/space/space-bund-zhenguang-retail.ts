import * as THREE from 'three';
import { onFace, wordmark, type Face } from './space-shanghai-block';
import { shift, sides, type TrueLight } from './space-bund-zhenguang-kit';

export type Shop = 'clay' | 'wash' | 'basin' | 'tea' | 'teaSign' | 'teaWindow' | 'teaDisplay' | 'cycle' | 'cycleDoor' | 'gallery' | 'quiet';

// Shallow vitrines based on the street photographs. The glazing is the
// existing clear material, with separate jambs, displays and light boxes.
export function retail({ g, m, font, rect, box, sconce }: TrueLight) {
  function bottle(f: Face, x: number, y: number, z: number, h: number) {
    const r = .203 * h;
    g.add(new THREE.CylinderGeometry(r * .92, r, h * .72, 6), m.metal, f(x, y + .36 * h, z));
    g.add(new THREE.CylinderGeometry(r * .48, r * .72, h * .23, 6), m.steel, f(x, y + .805 * h, z));
    box(f, x, y + h * .963, z, r * 1.593, .084 * h, r * .63, m.steel);
    rect(f, x - r * .791, x + r * .791, y + .122 * h, y + .543 * h, z + r, m.pale);
  }

  function counter(f: Face, l: number, r: number, z: number, depth: number, colour = m.clay) {
    const n = Math.ceil((r - l) / (depth > .8 ? .409 : .552));
    box(f, (l + r) / 2, .46, z - .094, r - l - .021, .72, depth - .18, m.shade);
    for (let i = 0; i < n; i++)
      box(f, l + (i + .5) * (r - l) / n, .516, z, (r - l) / n - .009, .689, depth, colour);
    box(f, (l + r) / 2, .884, z, r - l + .014, .045, depth + .017, colour);
    if (colour === m.clay) {
      box(f, (l + r) / 2, .908, z, r - l + .018, .016, depth + .026, m.metal);
      if (depth > .8) {
        box(f, (l + r) / 2, .138, z + .024, r - l - .086, .053, depth - .134, m.metal);
        for (const s of sides) g.beam(f(r - .257, .046, z + s * .228), f(r - .257, .147, z + s * .228), .024, m.brass, .024, true);
      } else {
        rect(f, l + .059, r - .059, .143, .171, z + depth * .48, m.light);
      }
    }
  }

  function basin(f: Face, x: number, z: number) {
    box(f, x, .905, z, .521, .015, .328, m.brass);
    box(f, x, .916, z, .489, .011, .291, m.shade);
    for (const s of sides) box(f, x + s * .243, .92, z, .017, .012, .307, m.metal);
    const h = .015;
    g.beam(f(x, .9, z - .185), f(x, 1.168, z - .185), h, m.brass, h, true);
    g.beam(f(x, 1.165, z - .185), f(x, 1.165, z + .023), h, m.brass, h, true);
    g.beam(f(x, 1.162, z + .022), f(x, 1.118, z + .022), h, m.brass, h, true);
  }

  function shelves(f: Face, l: number, r: number, shop: Shop) {
    const x = (l + r) / 2, w = r - l;
    const tea = shop === 'tea' || shop === 'teaSign', cycles = shop === 'cycle' || shop === 'cycleDoor';
    rect(f, l, r, .122, 2.944, -1.867, tea ? m.pale : cycles ? m.oak : m.clay);
    if (shop === 'gallery') {
      // Unlabelled display cases. No speculative tenants on the end walls.
      rect(f, l, r, .095, 2.93, -1.6, m.shade);
      for (const s of sides) {
        sconce(f, x + s * w * .26 - .633, x + s * w * .26 + .633, .28, 2.556, -1.553, x + s * w * .26, 2.633, m.roof);
        box(f, x + s * w * .26, 2.73, -1.422, 1.183, .029, .073, m.light);
      }
      return;
    }
    if (cycles) {
      for (let i = 0; i < 4; i++) {
        const u = x + (i - 1.5) * w * .212;
        box(f, u, 1.61, -1.776, w * .198, 1.72, .085, m.oak);
        for (const d of [.45, .927, 1.375]) {
          box(f, u, .458 + d, -1.618, w * .186, .041, .352, m.metal);
          box(f, u, .496 + d, -1.58, w * .113, .019, .074, m.brass);
          box(f, u, .555 + d, -1.694, w * .152, .125, .156, i % 2 ? m.metal : m.steel);
        }
      }
      rect(f, x - .867, x + .867, 2.411, 2.724, -1.647, m.pale);
      return;
    }
    function rack(cx: number, width: number, rows: number) {
      const left = cx - width / 2, right = cx + width / 2;
      const n = tea ? Math.ceil(width / .296) : Math.ceil(width / .148);
      const step = tea ? .343 : .227;
      const top = tea ? 1.999 : 2.176;
      rect(f, left, right, top - step * rows - .033, top, -1.796, m.display);
      if (tea) {
        const u = cx + width * .124;
        rect(f, u - width * .201, u + width * .201, top - step * rows, top, -1.773, m.zinc);
        for (let i = 0; i < rows; i++) {
          const x = u + (i % 2 === 0 ? -.114 : .084), y = top - (i + 1) * step;
          rect(f, x - .071, x + .071, y + .026, y + .231, -1.744, m.steel);
        }
      }
      for (const side of sides) box(f, cx + side * width / 2, top - step * rows / 2, -1.703, .055, rows * step + .049, .294, tea ? m.oak : m.clay);
      for (let j = 0; j < rows; j++) {
        const y = top - (j + 1) * step;
        box(f, cx, y, -1.644, width, tea ? .019 : .029, .401, tea ? m.steel : m.clay);
        rect(f, left + .029, right - .029, y + step - .034, y + step - .012, -1.529, m.display);
        for (let i = 0; i < n; i++) {
          const u = left + (i + .5) * width / n;
          if (tea) {
            if ((i + j * 2) % 7 === 0) continue;
            const h = .136 + ((i + j) % 2) * .016;
            g.add(new THREE.CylinderGeometry(.043, .043, h, 7), m.pale, f(u, y + .011 + h / 2, -1.604));
            rect(f, u - .021, u + .021, y + .036, y + .049, -1.554, m.zinc);
          } else {
            const a = .035, h = .128 + .011 * ((i * 7 + j) % 3);
            rect(f, u - a, u + a, y + .013, y + h, -1.501, m.metal);
            rect(f, u - .026, u + .026, y + .034, y + .077, -1.485, i % 4 === 0 ? m.jamb : m.pale);
            rect(f, u - .015, u + .015, y + h, y + h + .032, -1.511, m.steel);
          }
        }
      }
    }
    if (tea) {
      const mid = shop === 'teaSign' ? x - .039 : x - .287;
      sconce(f, l, r, .284, 2.776, -1.846, mid, 2.558, m.pale);
      if (w > 4.7) {
        box(f, mid, 1.621, -1.776, 2.416, .861, .138, m.umber);
        rect(f, mid - .694, mid + .694, 1.183, 2.063, -1.673, m.shade);
        for (const y of [1.239, 1.513, 1.785]) {
          box(f, mid, y, -1.581, 1.482, .038, .211, m.oak);
          for (const s of sides) g.add(new THREE.CylinderGeometry(.071, .052, .113, 8), m.pale, f(mid + s * .326, y + .074, -1.567));
        }
      } else rack(mid, Math.min(w * .782, 2.754), 3);
      if (w > 3.726) {
        rect(f, r - .886, r - .37, .908, 1.986, -1.819, m.oak);
        rect(f, r - .807, r - .449, .977, 1.921, -1.785, m.display);
      }
    } else {
      const mid = x + (shop === 'basin' ? .144 : .026) * w;
      sconce(f, l, r, .133, 2.729, -1.842, mid, 2.708, m.clay);
      rack(mid, Math.min(w * .408, 2.01), 5);
      if (shop !== 'basin') rack(l + .477, .598, 5);
      for (let i = 0; i < 5; i++) {
        const u = r - .234 - w * .017 * i;
        box(f, u, 1.627, -1.691, .047, 2.608, .181, m.clay);
      }
    }
    box(f, x, 2.607, -1.668, w, .053, .223, m.metal);
    rect(f, l + .071, r - .071, 2.549, 2.58, -1.522, m.display);
  }

  // Dark ceramic vase and a small pale bouquet at the outdoor basin.
  function vase(f: Face, x: number, z: number) {
    g.add(new THREE.CylinderGeometry(.171, .089, .197, 10), m.metal, f(x, 1.014, z));
    g.add(new THREE.CylinderGeometry(.074, .174, .139, 10), m.metal, f(x, 1.181, z));
    g.add(new THREE.CylinderGeometry(.081, .075, .043, 10), m.metal, f(x, 1.263, z));
    for (let i = 0; i < 13; i++) {
      const a = i * 2.399;
      const u = x + Math.cos(a) * (.11 + .162 * (i % 4) / 3);
      const v = z + Math.sin(a) * .142;
      const y = 1.529 + .297 * ((i * 7) % 11) / 11;
      g.beam(f(x, 1.214, z), f(u, y, v), .009, m.oak);
      for (let n = 0; n < 3; n++) {
        const tip = f(u + .047 * Math.sin(a + n * 2.1), y + .041 * (n - 1), v + .035 * Math.cos(a + n * 2.1));
        g.add(new THREE.IcosahedronGeometry(.037 + .011 * n, 0), i % 3 === 0 ? m.brass : n % 2 ? m.stone : m.pale, tip);
      }
    }
  }

  function bicycle(f: Face, x: number, z: number, finish = m.brass) {
    const rod = (u: number, y: number, v: number, t: number, d: number, mat = m.steel) =>
      g.beam(f(x + u, y, z), f(x + v, t, z), d, mat, d, true);
    for (const s of sides) {
      const u = x + s * .472;
      for (const [r, d, mat] of [[.192, .023, m.steel], [.173, .009, m.zinc]] as const)
        onFace(g, f, new THREE.TorusGeometry(r, d, 5, 18).translate(u, .411, z), mat);
      for (let i = 0; i < 5; i++) {
        const dx = .172 * Math.sin(i * Math.PI / 5), dy = .172 * Math.cos(i * Math.PI / 5);
        g.beam(f(u - dx, .411 - dy, z), f(u + dx, .411 + dy, z), .0047, m.zinc);
      }
    }
    rod(-.472, .411, -.157, .581, .024, finish);
    rod(-.472, .411, -.105, .397, .024, finish);
    rod(-.158, .565, -.039, .487, .047, finish);
    rod(-.039, .487, .396, .679, .048, finish);
    rod(-.105, .397, -.238, 1.029, .029, m.zinc);
    rod(.472, .411, .394, .68, .025, finish);
    rod(.394, .68, .34, 1.131, .031, m.zinc);
    rod(.34, 1.131, .441, 1.172, .027);
    rod(.427, 1.171, .555, 1.189, .032);
    rod(-.347, 1.012, -.136, 1.027, .054);
    onFace(g, f, new THREE.TorusGeometry(.073, .012, 4, 12).translate(x - .105, .397, z + .029), m.metal);
    g.beam(f(x - .106, .397, z + .05), f(x, .347, z + .05), .013, m.steel);
    box(f, x, .346, z + .065, .108, .021, .069, m.steel);
    box(f, x, .169, z, 1.614, .059, .373, m.oak);
    box(f, x, .02, z - .032, 1.461, .245, .286, m.metal);
  }

  // 2025 refurbishment: dark wood tables, hanging metal-framed shelves
  // and ceramic vessels behind the glazing. Furniture stops at the reveal.
  function teaWindow(f: Face, c: number, w: number, display: boolean) {
    if (display) {
      sconce(f, c - w / 2 + .041, c + w / 2 - .041, .121, 2.925, -1.81, c + .67, 2.658, m.pale);
      for (const s of sides) {
        const x = c + s * w * .271, span = w * .271;
        for (const end of sides) box(f, x + end * span / 2, 1.884, -.651, .019, 2.11, .019, m.zinc);
        for (let j = 0; j < 3; j++) {
          const y = .845 + j * .515;
          box(f, x, y, -.649, span, .019, .298, m.zinc);
          for (const end of sides) {
            const u = x + end * span * .254;
            const h = j === 1 ? .125 : .091;
            g.add(new THREE.CylinderGeometry(.084, .054, h, 9), end > 0 ? m.steel : m.pale, f(u, y + h / 2 + .011, -.626));
            g.add(new THREE.CylinderGeometry(.071, .071, .007, 9), m.shade, f(u, y + h + .014, -.626));
          }
        }
      }
      box(f, c, .454, -1.211, 2.008, .722, .431, m.oak);
      box(f, c, .83, -1.211, 2.067, .031, .491, m.metal);
      for (const s of sides) box(f, c + s * .474, .86, -1.221, .518, .033, .32, m.oak);
      return;
    }
    const x = c + .184;
    rect(f, c - w / 2 + .024, c + w / 2 - .024, .104, 2.944, -1.811, m.pale);
    box(f, x, .277, -.864, w - .632, .405, .921, m.stone);
    box(f, x, .704, -.687, w - .796, .045, .484, m.oak);
    for (const s of sides) box(f, x + s * (w - .824) / 2, .591, -.687, .044, .209, .474, m.oak);
    for (let i = 0; i < 2; i++) {
      const mid = c + (i - .5) * w / 2;
      box(f, mid, 2.712, -.439, w / 2 - .036, .479, .058, m.jamb);
      box(f, mid, 2.464, -.444, w / 2 - .027, .023, .074, m.metal);
      const u = mid + .121;
      box(f, u, .743, -.621, .494, .025, .286, m.pale);
      g.add(new THREE.CylinderGeometry(.069, .05, .114, 9), m.pale, f(u, .806, -.632));
    }
    g.add(new THREE.CylinderGeometry(.048, .085, .148, 9), m.brass, f(c - .146, .801, -.741));
    // Brass standard lamp and its conical linen shade.
    const u = c - w * .31;
    g.beam(f(u, .486, -1.337), f(u, 1.933, -1.337), .029, m.brass, .029, true);
    g.add(new THREE.CylinderGeometry(.043, .272, .183, 14, 1, true), m.stone, f(u, 1.916, -1.337));
    g.add(new THREE.CylinderGeometry(.261, .269, .017, 14), m.light, f(u, 1.816, -1.337));
    sconce(f, u - .574, u + .574, .591, 2.716, -1.784, u, 1.861, m.pale);
  }

  function vitrine(f: Face, l: number, r: number, shop: Shop, splits: number[], doors: number[] = []) {
    const h = 3.066, w = r - l, c = (l + r) / 2;
    const clay = shop === 'wash' || shop === 'clay' || shop === 'basin';
    const cycles = shop === 'cycle' || shop === 'cycleDoor';
    const lining = clay ? m.clay : cycles ? m.oak : m.pale;
    // Both corner stores turn through 90 degrees. Keep their glass
    // full width but stop the cabinets and returns at the perpendicular
    // shop's back plate, so no shelf or mullion cuts across its window.
    const left = l + (shop === 'clay' ? 1.278 : 0);
    const right = r - (shop === 'teaDisplay' ? 1.447 : 0);
    const backWidth = right - left, midBack = (left + right) / 2;
    const corner = shop === 'clay' || shop === 'teaDisplay';
    box(f, c, corner ? -.006 : .002, -.874, w, .119, 2.312, m.jamb);
    box(f, c, h + (corner ? .012 : 0), -.959, w, .068, 2.066, m.jamb);
    for (const side of sides) {
      const x = c + side * (w / 2 - .024);
      // The paired south windows and the east window share one open
      // shop. Keep only the two outer returns and the glazed perimeter.
      if (clay && !(shop === 'wash' && side < 0 || shop === 'clay' && side > 0)) continue;
      const short = side < 0 ? left > l : right < r;
      box(f, x, 1.543, short ? -.379 : -1.003, .049, 2.948, short ? .548 : 1.795, lining);
    }
    if (!clay) {
      rect(f, left, right, .027, h, -1.946, shop === 'quiet' ? m.shade : m.display);
      for (let i = 0; i < 2; i++) {
        const z = -.491 - i * (1.343 / 2);
        box(f, midBack, 2.934, z, backWidth - .093, .165, .156, lining);
        box(f, midBack, 2.845, z + .011, backWidth - .137, .023, .073, shop === 'quiet' ? m.jamb : m.light);
      }
    }
    let u = l;
    for (const [index, portion] of splits.entries()) {
      const a = u, b = u += w * portion, mid = (a + b) / 2;
      const door = doors.includes(index), outsideBasin = shop === 'basin' && index === 0;
      const base = outsideBasin ? .921 : door ? .083 : .284;
      const depth = door ? -.214 : -.133;
      if (shop === 'basin' && door) {
        // The open leaves are in the interior group. Keep the jamb.
        if (index === doors[0]) box(f, a + .006, 1.567, -.152, .068, 2.992, .137, m.steel);
        continue;
      }
      if (!door && !outsideBasin) {
        box(f, mid, .149, -.152, b - a - .003, .274, .407, m.stone);
        box(f, mid, base + .018, -.136, b - a - .008, .04, .202, m.steel);
      }
      rect(f, a + .018, b - .018, base, h - .073, depth, m.clear);
      box(f, a + .006, 1.567, -.152, .068, 2.992, .137, m.steel);
      if (door) {
        for (const s of sides) {
          box(f, mid + s * ((b - a) / 2 - .028), 1.545, depth, .051, 2.924, .074, m.steel);
          box(f, mid + s * ((b - a) / 2 - .026), .09, depth, .042, .044, .085, m.zinc);
        }
        const handle = mid + (index === doors[0] ? 1 : -1) * ((b - a) / 2 - .117);
        box(f, handle, 1.198, depth + .093, .027, .617, .044, clay ? m.metal : m.steel);
        for (const y of [.929, 1.467]) box(f, handle, y, depth + .049, .024, .023, .109, m.brass);
        box(f, mid, .074, depth, b - a - .061, .032, .163, m.zinc);
        box(f, mid, 2.936, depth, b - a - .069, .059, .115, m.steel);
      }
    }
    box(f, r - .019, 1.57, -.144, .044, 2.98, .141, m.steel);
    box(f, c, h - .045, -.13, w - .014, .102, .217, m.steel);
    if (shop === 'teaWindow' || shop === 'teaDisplay') {
      teaWindow(f, midBack, backWidth, shop === 'teaDisplay');
    } else if (shop === 'teaSign' || shop === 'tea') {
      box(f, c, 2.272, -.141, w, .036, .103, m.steel);
      shelves(f, l + .067, r - .067, shop);
      if (shop === 'teaSign') {
        wordmark(g, f, font, 'BASAO', [c, 2.398, -.075], .892, .184, m.white, { depth: .014, weight: 0, spacing: .07 });
        wordmark(g, f, font, 'tea', [c, 2.156, -.074], .337, .112, m.white, { depth: .014, weight: 0, slant: .123 });
      }
      if (!doors.length) {
        const cx = shop === 'teaSign' ? c : c + .534;
        const width = shop === 'teaSign' ? 1.188 : 2.167;
        box(f, cx, .422, -.946, width - .163, .681, .558, m.oak);
        box(f, cx, .764, -.946, width, .059, .619, m.metal);
        for (const s of sides) {
          const x = cx + s * width * .245;
          box(f, x, .807, -.919, .494, .024, .269, m.oak);
          for (const i of sides) {
            const u = x + i * .119;
            g.add(new THREE.CylinderGeometry(.061, .039, .081, 9), i > 0 ? m.metal : m.pale, f(u, .861, -.891));
            g.add(new THREE.CylinderGeometry(.049, .047, .006, 9), m.shade, f(u, .902, -.891));
          }
        }
      } else {
        box(f, c, .053, .365, w + .024, .181, .794, m.roof);
        box(f, r - 1.438, .471, -1.082, 1.92, .748, .597, m.oak);
        box(f, r - 1.437, .858, -1.079, 2.016, .041, .698, m.steel);
        for (let i = 0; i < 3; i++) {
          const x = r - 1.962 + i * .583;
          box(f, x, .89, -.947, .426, .021, .27, m.oak);
          g.add(new THREE.CylinderGeometry(.047, .048, .176, 9), m.pale, f(x - .09, .991, -.977));
          g.add(new THREE.CylinderGeometry(.063, .041, .088, 9), m.pale, f(x + .09, .945, -.923));
        }
        for (const s of sides) box(f, c + s * .815, .148, .364, .015, .011, .778, m.jamb);
      }
    } else if (clay) {
      if (shop === 'basin') {
        const end = l + 1.119;
        counter(f, l + .038, end, -.085, .926);
        basin(f, l + .432, .021);
        vase(f, l + .531, -.416);
        for (let j = 0; j < 3; j++) bottle(f, end - .144 - j * .079, .911, .111, .141 + j * .011);
      } else if (shop === 'wash') {
        const x = r - .682;
        wordmark(g, f, font, 'Aesop', [x, 1.673, -.104], .642, .194, m.steel, { depth: .007, weight: 0, spacing: .016, curveSegments: 2 });
        rect(f, x - .133, x - .061, 1.748, 1.759, -.098, m.steel);
      }
    } else if (cycles) {
      shelves(f, l + .095, r - .083, shop);
      const bike = shift(f, r - 1.207, -.828);
      const reversed = shop === 'cycle';
      const yaw = reversed ? -1 : 1;
      const rotated: Face = (u, y, d = 0) => bike(yaw * u, y + .155, yaw * d);
      bicycle(rotated, 0, 0, reversed ? m.zinc : m.brass);
      if (reversed) counter(f, l + .127, c - .081, -.97, .57, m.oak);
      const brand = reversed ? 'BROMPTON' : 'BROSHOP';
      wordmark(g, f, font, brand, [reversed ? c : r - w * .254, reversed ? 2.568 : 2.203, -.083], 1.431, .152, m.white,
        { depth: .008, weight: 0, spacing: .172 });
    } else if (shop === 'gallery') {
      shelves(f, l + .081, r - .081, shop);
      for (const s of sides) {
        const x = c + s * .278 * w;
        box(f, x, .492, -.839, .528, .846, .51, m.stone);
        box(f, x, .964, -.839, .362, .094, .253, m.jamb);
        g.add(new THREE.CylinderGeometry(.104, .151, .416, 8), m.pale, f(x, 1.214, -.851));
      }
    } else {
      rect(f, l + .041, r - .041, .075, 2.967, -.591, m.glass[0]);
      for (const s of sides) box(f, c + s * w * .369, 1.615, -.566, .056, 2.62, .055, m.metal);
    }
  }

  function teaSeat(f: Face, l: number, r: number) {
    const c = (l + r) / 2, w = r - l;
    box(f, c, .152, .325, w, .27, .545, m.umber);
    for (let i = 0; i < 4; i++) box(f, c, .306, .12 + i * .137, w + .04, .048, .129, m.oak);
    for (const x of [l + .459, r - .422]) {
      box(f, x, .429, .696, .354, .022, .352, m.oak);
      for (const s of sides) {
        for (const a of sides) box(f, x + s * .164, .214, .696 + a * .155, .014, .42, .016, m.steel);
        box(f, x, .019, .696 + s * .156, .312, .017, .018, m.steel);
        box(f, x + s * .164, .017, .696, .016, .021, .29, m.steel);
      }
    }
  }
  return { vitrine, teaSeat };
}
