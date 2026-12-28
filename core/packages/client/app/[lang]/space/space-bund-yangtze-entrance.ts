import * as THREE from 'three';
import { onFace, planPoint, wordmark, type Face, type Plan } from './space-shanghai-block';
import { arc, bays, groundJoints, oval, range, rect, wings, type House } from './space-bund-yangtze-kit';
import labels from './space-shanghai-inscriptions.json';

function lantern({ f, box, m, rod, lathe }: House, x: number, camera: boolean) {
  box(f, x, 3.27, .315, .119, .372, .094, m.frame);
  rod(f, [x, 3.18, .32], [x, 3.36, .55], .043, m.iron);
  lathe(f, x, .55, [[.012, 3.13], [.062, 3.206], [.126, 3.232], [.112, 3.26]], m.iron, 8);
  lathe(f, x, .55, [[.095, 3.241], [.123, 3.487]], m.light, 6);
  for (const i of range(6)) {
    const a = i * Math.PI / 3, u = Math.sin(a), v = Math.cos(a);
    rod(f, [x + .096 * u, 3.24, .55 + .096 * v], [x + .126 * u, 3.49, .55 + .126 * v], .018, m.iron);
  }
  lathe(f, x, .55, [[.129, 3.476], [.156, 3.507], [.149, 3.523],
    [.056, 3.575], [.043, 3.628], [.018, 3.631], [.008, 3.665]], m.iron, 8);
  if (camera) {
    const outlet = x + (x < 6 ? -.334 : .326);
    box(f, x - .121, 3.053, .314, .123, .099, .072, m.high);
    rod(f, [x - .121, 3.048, .316], [outlet, 3.102, .288], .019, m.iron);
    rod(f, [outlet, 3.1, .289], [outlet, 3.423, .289], .018, m.iron);
    rod(f, [outlet, 3.339, .289], [x, 3.274, .32], .021, m.iron);
    rod(f, [outlet, 3.423, .289], [outlet, 3.423, .086], .019, m.iron);
    box(f, x - .123, 2.936, .358, .058, .159, .17, m.frame);
    rod(f, [x - .118, 3.034, .399], [x - .08, 2.938, .603], .103, m.high);
    box(f, x - .08, 2.934, .607, .073, .072, .045, m.iron);
  }
}

function door({ g, f, font, m, slab, box, carve, inlay, bankSeal }: House, x: number) {
  // A deep reveal surrounds the paired cast doors. The hardware and leafy
  // relief on the fixed transom survive on both of the two street portals.
  box(f, x, .014, -.105, 2.85, .102, 1.045, m.shade);
  if (x < 0) box(f, x, 2.006, -.642, 2.72, 3.932, .094, m.iron);
  else box(f, x, 3.418, -.642, 2.72, 1.108, .094, m.iron);
  box(f, x, 3.329, -.513, 2.572, .747, .122, m.patina);
  box(f, x, 2.963, -.435, 2.63, .102, .084, m.relief);
  box(f, x, 3.134, -.432, 2.54, .04, .063, m.relief);
  for (const sign of wings) {
    // Swing the north pair inwards on their jambs. The transom, frieze
    // and strap work outside the reveal stay on the fixed elevation.
    const angle = sign * 1.433, cos = Math.cos(angle), sin = Math.sin(angle);
    const pivot = x + sign * 1.207;
    const leaf: Face = x < 0 ? f : (u, y, z = 0) => f(
      pivot + cos * (u - pivot) - sin * (z + .536), y, -.638 + sin * (u - pivot) + cos * (z + .536));
    const c = x + sign * .609;
    box(leaf, c, 1.475, -.536, 1.197, 2.789, .132, m.patina);
    slab(leaf, rect(c, 1.067, .333, 2.796), -.473, -.433, m.relief, [rect(c, 1.018, .359, 2.771)]);
    const edge: Plan = [[-.409, 1.04], [-.409, 2.227], [-.215, 2.227], [-.215, 2.403],
      [.212, 2.403], [.212, 2.227], [.408, 2.227], [.408, 1.04],
      [.161, 1.04], [.161, .849], [-.161, .849], [-.161, 1.04]];
    const panel = (scale: number): Plan => edge.map(([a, b]) => [c + a * scale, 1.634 + (b - 1.634) * scale]);
    slab(leaf, panel(1), -.483, -.403, m.frame);
    slab(leaf, panel(.91), -.421, -.382, m.patina);
    for (const u of wings) {
      box(leaf, c + .296 * u, 1.555, -.373, .022, .559, .037, m.relief);
      for (const y of [.572, 2.55]) {
        const a = c + u * .273;
        box(leaf, a, y, -.456, .312, .294, .092, m.frame);
        box(leaf, a, y, -.409, .226, .22, .065, m.patina);
        g.add(new THREE.DodecahedronGeometry(.079), m.relief, leaf(a, y, -.382));
      }
    }
    slab(leaf, oval(c, 2.067, .219, .233, 24), -.404, -.335, m.relief, [oval(c, 2.067, .181, .193, 24)]);
    for (const i of range(5)) {
      const h = .195 + .132 * Math.cos(.72 * (i - 2));
      box(leaf, c + (i - 2) * .051, 2.067, -.358, .026, h, .057, m.relief);
    }
    for (const s of wings) {
      box(leaf, c + s * .288, 2.067, -.369, .199, .056, .061, m.relief);
      box(leaf, c + s * .155, 1.526, -.373, .033, .713, .033, m.relief);
    }
    box(leaf, c, .212, -.422, .142, .042, .104, m.relief);
    const pull = x + sign * .102;
    for (const y of [1.135, 1.895]) box(leaf, pull, y, -.391, .073, .066, .191, m.relief);
    g.beam(leaf(pull, 1.062, -.285), leaf(pull, 1.958, -.285), .043, m.frame, .043, true);
    for (const a of [.281, .888]) box(f, x + sign * a, 3.33, -.437, .028, .346, .064, m.relief);
    carve(range(16).map(i => {
      const t = i * .512;
      return [x + sign * (.436 + (.239 - i * .011) * Math.cos(t + 2.93)),
        3.316 + (.174 - i * .009) * Math.sin(t + 2.93)];
    }), -.458, .041, .061, m.relief, true);
    for (const k of range(5)) {
      const u = .117 * k;
      carve([[x + sign * u, 3.165], [x + sign * (u + .128), 3.311 + k * .021],
        [x + sign * (u + .367), 3.438 - k * .029]], -.454, .103, .056, m.relief, true);
    }
    const jamb: Plan = [[1.223, -.708], [2.153, -.708], [2.153, .221], [1.525, .221],
      [1.505, .158], [1.437, .158], [1.404, .084], [1.354, .084], [1.249, -.069], [1.223, -.151]];
    g.extrude({ points: jamb.map(([u, z]) => planPoint(f, x + sign * u, z)) }, -.035, 4.099, m.trim);
    box(f, x + sign * 1.202, 1.963, -.516, .092, 3.916, .192, m.frame);
    box(f, x + sign * 1.842, 2.014, .249, .584, 4.119, .061, m.stone, [3.342, .976, 1.354]);
    // Stepped stone brackets under the two projecting balcony wings.
    const bracket = x + sign * 1.801;
    const cheek: Face = (u, y, z = 0) => f(bracket - z, y, u);
    const section: Plan = [[.085, 4.136], [.365, 4.136], [.398, 4.341], [.706, 4.593],
      [.731, 4.673], [.707, 4.919], [.781, 5.145], [.898, 5.237], [.898, 5.44], [.085, 5.44]];
    slab(cheek, section, -.233, .233, m.trim);
    slab(cheek, section.map(([a, b]) => [a + .055, b + .006]), -.154, .154, m.high);
    box(f, bracket, 4.163, .233, .512, .106, .495, m.shade);
    box(f, bracket, 5.285, .525, .595, .155, .926, m.trim);
  }
  slab(f, oval(x, 3.319, .127, .119), -.472, -.389, m.frame);
  slab(f, oval(x, 3.319, .103, .095), -.403, -.353, m.relief);
  box(f, x, 3.817, -.197, 2.719, .173, .76, m.shade);
  box(f, x, 3.961, -.122, 2.983, .152, .673, m.trim);
  box(f, x, 4.074, .174, 3.172, .117, .179, m.high);
  plaque(x, 2.865);
  inlay('中国农业银行', x, 4.695, .356, 2.08, .232, m.gold);
  if (x < 0) {
    const u = x + 1.838;
    box(f, u, 2.748, .309, .348, .286, .059, m.gold);
    inlay('26', u, 2.793, .348, .157, .117, m.iron);
    inlay(labels.bundZhongshan, u, 2.672, .348, .269, .045, m.iron);
    box(f, u, 2.152, .302, .582, .596, .058, m.high);
    inlay('扬子大楼', u, 2.349, .345, .297, .066, m.frame);
    inlay(labels.bundHistoricBuilding, u, 2.23, .345, .517, .042, m.frame);
    for (const dy of [-.172, -.126, -.078]) box(f, u, 2.152 + dy, .343, .434, .007, .007, m.shade);
  } else {
    const u = x - 1.836;
    box(f, u, 2.115, .306, .632, 1.103, .064, m.relief);
    bankSeal(u - .215, 2.502, .336, .039);
    inlay('中国农业银行', u + .052, 2.503, .351, .409, .061, m.iron);
    inlay(labels.bundBranch, u, 2.285, .351, .276, .059, m.iron);
    inlay(labels.bundBusinessHours, u, 1.874, .351, .292, .053, m.iron);
    for (const y of [1.757, 1.985, 2.109, 2.397]) box(f, u, y, .343, .505, .011, .012, m.patina);
    box(f, u, 1.274, .301, .433, .247, .061, m.high);
    inlay(labels.bundDepositInsurance, u, 1.273, .343, .328, .065, m.frame);
    box(f, u, .945, .305, .427, .327, .058, m.green);
    box(f, u, .828, .342, .412, .077, .021, m.high);
    // Wheelchair symbol on the turquoise panel below the deposit notice.
    slab(f, oval(u + .033, 1.066, .019, .019, 10), .331, .352, m.high);
    const wheel = (r: number): Plan => arc(u + .037, .949, r, 2.226, 12).map(([a, b]) => [a, 1.898 - b]);
    slab(f, [...wheel(.064), ...wheel(.046).reverse()], .338, .354, m.high);
    box(f, u + .015, 1.006, .344, .021, .085, .021, m.high);
    box(f, u - .027, .976, .347, .098, .018, .021, m.high);
    box(f, u - .075, .949, .347, .02, .069, .022, m.high);
    // The English inscription spans all three windows. No extra bank
    // initials or historical company name on the intervening upper wall.
    plaque(0, 7.119);
    wordmark(g, f, font, 'AGRICULTURAL BANK OF CHINA', [0, 4.696, .349], 6.056, .248, m.gold,
      { depth: .046, weight: 0, spacing: .066 });
  }
  function plaque(cx: number, width: number) {
    box(f, cx, 4.689, .153, width - .032, .706, .274, m.frame);
    box(f, cx, 4.689, .278, width - .18, .531, .073, m.patina);
    for (const s of wings) {
      box(f, cx, 4.689 + s * .319, .333, width, .044, .093, m.relief);
      box(f, cx + s * (width / 2 - .068), 4.689, .324, .042, .596, .063, m.relief);
    }
  }
}

function hallWindow({ g, f, m, box, slab, lathe }: House, x: number) {
  // Clear panes belong to bund26Hall. Keep the historic bars, transom and notices.
  box(f, x, 3.65, -.352, 1.523, .622, .052, m.relief);
  if (x) {
    // Pale panels at the far side of the reveal. The sign in the
    // northernmost casement hangs just behind the bars.
    const height = x < 0 ? 2.793 : 1.475;
    box(f, x - .443, .528 + height / 2, -.436, .681, height, .027, m.hall);
    box(f, x - .459, .528 + height / 2, -.406, .535, height - .025, .025, m.trim);
  } else box(f, x + .112, 1.343, -.402, .411, .238, .035, m.cladding);
  if (x > 0) {
    box(f, x + .252, 1.416, -.399, .477, .292, .058, m.red);
    box(f, x + .252, 1.317, -.366, .481, .085, .017, m.lead);
    for (const y of [1.405, 1.477]) box(f, x + .273, y, -.365, .292, .017, .018, m.gold);
  } else for (const u of x ? [x + .251] : [x - .337, x + .345]) {
    lathe(f, u, -.061, [[.079, .513], [.11, .704], [.122, .72]], m.high, 8);
    for (const i of range(7)) {
      const a = i * .895;
      const leaf = new THREE.OctahedronGeometry(.115).scale(.39, 1.37, .557).rotateZ(.128 + i * .148)
        .translate(-.072, -.011, 0).rotateY(a);
      g.add(leaf, m.leaves, f(u, .819, -.063));
    }
    g.add(new THREE.IcosahedronGeometry(.061), m.red, f(u + .023, .945, -.088));
  }
  for (const i of range(5)) box(f, x + (i - 2) * .379, 2.445, -.261, .033, 3.961, .153, m.frame);
  for (const y of [.554, 1.253, 1.954, 2.035, 2.671, 3.323, 3.982]) {
    box(f, x, y, -.227, 1.582, .045, .12, m.frame);
  }
  box(f, x, .468, -.044, 1.713, .143, .907, m.trim);
  for (const y of [.611, 1.238]) box(f, x, y, .293, 1.624, .043, .063, m.iron);
  for (const i of range(9)) box(f, x + (i - 4) * .185, .91, .29, .024, .645, .041, m.iron);
  box(f, x, 1.023, .308, 1.481, .022, .04, m.iron);
  for (const s of wings) {
    slab(f, oval(x + s * .277, .843, .073, .073, 10), .281, .317, m.frame,
      [oval(x + s * .277, .843, .051, .051, 10)]);
  }
}

// The wide blocks are quarry-faced. Their broken arrises catch the sun
// very differently from the thin, flush bands that separate them.
function rockFace({ g, m, f, box }: House, x: number, lo: number, hi: number, width: number, out: number) {
  const back = -.367;
  box(f, x, (lo + hi) / 2, (back + out - .042) / 2, width, hi - lo, out - .042 - back, m.stone);
  const xyz: number[] = [], uv: number[] = [], index: number[] = [];
  const cols = 13, rows = 8;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const seed = x * 132.8 + lo * 11.7 + i * 71.57 + j * 16.6;
    const edge = Math.min(i, j, rows - i, cols - j);
    const noise = (d: number) => Math.sin(297.34 * Math.cos(seed * d));
    const u = (j + (edge ? .26 * noise(2.817) : 0)) / cols;
    const v = (i + (edge ? .24 * noise(1.008) : 0)) / rows;
    const relief = edge ? .009 * noise(.493) - (edge === 1 ? .019 + .018 * noise(1.44) : 0) : -.056;
    xyz.push(...f(x + (u - .5) * width, lo + v * (hi - lo), out + relief));
    uv.push(u, v);
    const k = i * (cols + 1) + j;
    if (i && j) index.push(k - cols - 2, k - cols - 1, k - 1, k - 1, k - cols - 1, k);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  g.add(geo, m.stone);
}

function entrances(house: House) {
  const { f, half, box, m, slab } = house;
  const openings = bays.map(x => Math.abs(x) > 4 ? rect(x, 2.59, .041, 3.904) : rect(x, 1.56, .524, 4.267));
  slab(f, rect(0, half * 2, -.214, 5.64), -.512, -.136, m.joint, openings);
  for (const s of wings) {
    door(house, s * 6.28);
    for (const p of wings) lantern(house, s * 6.28 + p * 1.842, s > 0);
    for (const [x, w, depth] of [[1.245, .931, .131], [3.863, 1.198, .15], [8.824, .993, .181]]) {
      box(f, s * x, .123, -.026, w + .073, .631, .528, m.shade);
      for (let i = 1; i < groundJoints.length; i++) {
        const lo = groundJoints[i - 1], hi = groundJoints[i];
        if (x < 2 && lo >= 4.279) continue;
        const out = depth - .047;
        if (i % 2) box(f, s * x, (lo + hi) / 2, (out - .33) / 2, w - .009, hi - lo - .022, out + .33, m.stone);
        else rockFace(house, s * x, lo + .012, hi - .012, w - .009, depth + .026);
        if (x > 2 && x < 8) box(f, s * (x - .328), (lo + hi) / 2, out - .043, .538,
          hi - lo - .026, .21, m.stone);
      }
    }
  }
  for (const x of bays.slice(1, 4)) {
    hallWindow(house, x);
    box(f, x, .117, -.108, 1.625, .525, .605, m.shade);
  }
  box(f, 0, 4.284, -.063, 7.307, .136, .461, m.shade);
  box(f, 0, 5.226, -.029, half * 2 - .194, .36, .427, m.shade);
  for (const s of wings) {
    for (const i of range(4)) box(f, s * (5.305 + i * .653), 5.303, .469, .307, .112, .569, m.trim);
  }
  for (const [x, w, d] of [[-6.521, 5.912, 1.038], [0, 7.13, .771], [6.521, 5.912, 1.038]]) {
    box(f, x, 5.468, (d - .495) / 2, w, .307, d + .495, m.stone);
    box(f, x, 5.663, d - .053, w, .083, .227, m.trim);
  }
}

function alleyGate({ f, box, rod, slab, m, lathe }: House) {
  // The iron double gate is in the lane towards No. 27, not a sixth bay.
  // Keep the feet clear of the first 147 mm quoin and of the opposite
  // 133 mm sill. Both project beyond the two parcel boundaries.
  const x = 11.728, z = -1.201, halfSpan = 2.021, pitch = .124;
  for (const s of wings) {
    const u = x + halfSpan * s;
    box(f, u, 1.567, z, .339, 3.456, .484, m.iron);
    box(f, u, .361, z, .381, .936, .571, m.frame);
    box(f, u, 3.334, z, .381, .138, .568, m.frame);
    lathe(f, u, z, [[.146, 3.369], [.155, 3.445], [.069, 3.621], [.01, 3.725]], m.iron, 6);
    const mid = x + s * .958;
    for (const y of [.172, 1.261, 1.383, 2.539]) box(f, mid, y, z, 1.874, .072, .092, m.iron);
    for (const y of [.393, 2.389]) {
      const hinge = u - .167 * s;
      box(f, hinge, y, z + .102, .273, .099, .183, m.iron);
      lathe(f, hinge, z + .196, [[.043, y - .133], [.043, y + .133]], m.frame, 8);
    }
    box(f, x + .165 * s, 1.333, z + .055, .291, .205, .068, m.frame);
    box(f, x + .106 * s, 1.316, z + .137, .031, .209, .126, m.relief);
    for (const k of range(15)) {
      const offset = .063 + k * pitch;
      const top = 3.136 - .486 * (offset / (halfSpan - .167)) ** 2;
      box(f, x + s * offset, top / 2 + .069, z, k ? .028 : .071, top - .115, .051, m.iron);
      lathe(f, x + s * offset, z, [[.012, top - .004], [.041, top + .079], [.006, top + .17]], m.frame, 4);
      if (k) rod(f, [x + s * (offset - pitch), top + .058, z + .029],
        [x + s * offset, top + .014, z + .029], .056, m.iron);
    }
    for (const p of wings) {
      rod(f, [mid - .678, 1.966, z + .062], [mid, 1.966 + p * .574, z + .062], .051, m.frame);
      rod(f, [mid + .678, 1.966, z + .062], [mid, 1.966 + p * .574, z + .062], .051, m.frame);
    }
    slab(f, oval(mid, 1.962, .257, .257, 16), z + .045, z + .101, m.relief, [oval(mid, 1.962, .21, .21, 16)]);
    for (const k of range(8)) {
      const a = Math.PI * .25 * k;
      rod(f, [mid, 1.962, z + .077], [mid + .236 * Math.cos(a), 1.962 + .236 * Math.sin(a), z + .077], .031, m.relief);
    }
  }
}

function planter({ g, f, m, rod, lathe }: House, i: number) {
  const u = 8.56 + i * .486, out = .403 + .087 * i, rim = 1.064 - i * .109;
  lathe(f, u, out, [[.142, -.041], [.153, .066], [.159, .102], [.197, .276],
    [.216, rim * .67], [.193, rim - .018], [.171, rim]], m.patina);
  lathe(f, u, out, [[.175, -.024], [.169, .049], [.123, .091]], m.relief);
  const flower = (x: number, y: number, z: number, a: number, white: boolean) => {
    const bud = new THREE.SphereGeometry(.058, 10, 3);
    const p = bud.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const petal = (j % 11) % 2;
      const scale = .675 + .436 * petal;
      const v = p.getY(j);
      const height = Math.abs(v) > .05 ? v * .461 : (v > 0 ? .006 : -.019) + .021 * petal;
      p.setXYZ(j, p.getX(j) * scale, height, p.getZ(j) * scale);
    }
    bud.rotateZ(-.917 + .232 * Math.sin(5 * a)).rotateY(-a).translate(x, y, z);
    onFace(g, f, bud, white ? m.high : m.red);
    g.add(new THREE.OctahedronGeometry(.014), m.gold,
      f(x + .021 * Math.cos(a), y + .02, z + .021 * Math.sin(a)));
  };
  for (const k of range(11)) {
    const a = k * 2 * Math.PI / 11, c = Math.cos(a), s = Math.sin(a);
    const rib = (y: number, r: number): [number, number, number] => [u + r * c, y, out + r * s];
    rod(f, rib(.063, .14), rib(.208, .197), .049, m.relief);
    rod(f, rib(.187, .191), rib(rim - .137, .223), .057, m.relief);
    rod(f, rib(rim - .143, .222), rib(rim + .017, .181), .055, m.relief);
    const x = u + c * .167, z = out + s * .169, phase = k * 2.92 + 1.8 * i;
    const top = rim + .081 + .044 * Math.cos(phase);
    const leaf = new THREE.IcosahedronGeometry(.095).scale(1, .663 + .288 * c * c, .968);
    g.add(leaf, m.leaves, f(x, rim - .018 + .035 * s, z));
    const sprig = new THREE.OctahedronGeometry(.102).scale(.389, 1.47, .524)
      .rotateZ(.52 * Math.sin(phase)).rotateY(-a).translate(u + .229 * c, rim - .084, out + .229 * s);
    onFace(g, f, sprig, m.leaves);
    rod(f, rib(rim - .061, .112), [x, top, z], .016, m.leaves);
    flower(x, top, z, a, false);
  }
  const height = rim + .311 + i * .053;
  rod(f, [u, rim - .05, out], [u, height, out], .033, m.leaves);
  for (const k of range(6)) {
    const a = i * .716 + k * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
    g.add(new THREE.IcosahedronGeometry(.093).scale(.867, 1.353, .867), m.leaves,
      f(u + .062 * c, height - .054, out + .058 * s));
    flower(u + .093 * c, height + .051 + .041 * Math.sin(3.21 * a), out + .098 * s, a, (k + i) % 4 !== 1);
  }
}

function laneDetails(house: House) {
  const { f, m, box } = house;
  // A pale, shallow service booth on the south party wall. The return
  // gate of No. 24 lies further back in this two-metre-wide passage.
  const x = -9.969;
  box(f, x, 1.226, -2.46, 1.253, 2.755, 1.802, m.trim);
  box(f, x, 1.46, -1.534, .81, 1.612, .056, m.shade);
  box(f, x, 1.46, -1.493, .727, 1.555, .044, m.high);
  box(f, x, 2.66, -2.447, 1.351, .163, 1.942, m.stone);
  box(f, x, 2.778, -2.439, 1.386, .106, 1.995, m.trim);
  box(f, x, .189, -2.41, 1.317, .426, 1.855, m.shade);
  box(f, 3.482, .356, .472, .434, .597, .389, m.red);
  box(f, 3.482, .664, .473, .458, .059, .411, m.red);
  for (const s of wings) {
    box(f, 3.482 + s * .191, .037, .472, .049, .145, .379, m.red);
    box(f, 3.482 + s * .177, .347, .666, .017, .541, .013, m.red);
  }
  box(f, 3.482, .473, .674, .202, .009, .018, m.high);
  for (const i of range(4)) box(f, 3.398 + .056 * i, .521, .675, .026, .041, .019, m.high);
  for (const i of range(3)) box(f, 3.397 + .085 * i, .226, .675, .031, .031, .019, m.high);
  for (const i of range(3)) planter(house, i);
}

export function streetLevel(house: House) {
  entrances(house);
  alleyGate(house);
  laneDetails(house);
}
