import * as THREE from 'three';
import {
  between, front, length, localFace, panel, planPoint, wordmark, type Plan,
} from './space-shanghai-block';
import {
  arc, bow, cheek, ground, lens, level, raised, signs, tip, type FinanceKit,
} from './space-shanghai-world-finance-kit';

// The mapped outline is one OSM relation with two adjacent polygons.
// A Lot indexes these by id, so the common wall cannot be obtained from two
// different lookups. These control points are the east parcel in the same
// local frame as the transverse axis. Smooth only its long rear frontage.
const back = new THREE.CatmullRomCurve3([
  [-35.79, -30.13], [-15.61, -33.86], [-5.14, -34.51],
  [5.14, -34.51], [10.69, -34.58], [23.68, -32.48], [35.58, -24.25],
].map(([x, z]) => new THREE.Vector3(x, 0, z)));
// Keep a straight, three-bay entrance at the centre of the long curve.
const frontage: Plan = back.getSpacedPoints(18).map((p, i) => {
  if (i >= 7 && i <= 10) return [4.18 * (i - 8.5), -34.51];
  return [p.x, p.z];
});
const fan: Plan = [[-32.05, 2.69], [-52.27, -11.72], ...frontage, [47.51, -8.12], [32.05, 2.69]];
const rim: Plan = [...fan, ...tip(1).slice(4, -1), ...arc(-24, 24, 24, 0, -1), ...tip(-1).slice(1, 4)];
const forecourt: Plan = [[-16.57, 13.27], [-18.46, 17.63], [-12.35, 21.08], [-7.3, 23.39], [0, 24.45],
  [6, 23.92], [10.6, 22.34], [14.6, 19.02], [16.57, 13.27]];
const lintel = 15.08, eaves = 20.06;

export function podium(k: FinanceKit) {
  const { plate, m, face, strip, cove } = k;
  // A single, step-free floor joins the counter hall to the lobby. Stop the
  // entry apron short of the existing service lanes on the two fronts.
  const floor: Plan = [...fan, ...cheek.slice(0, 3).reverse(), ...arc(22, -22, 22), ...tip(-1).slice(5).reverse()];
  plate(floor, -.094, ground + .094, m.red);
  plate(forecourt, -.108, .306, m.paving);
  plate([[-6.94, -34.21], [-6.94, -35.31], [6.94, -35.64], [6.94, -34.21]], -.108, .306, m.paving);
  plate(fan, 10.32, .39, m.white);
  face([-32.05, 2.69], [32.05, 2.69], 10.71, lintel, m.cream);
  strip(arc(-24, 24, 24, 0, -1), 10.71, eaves, m.rose);
  plate(rim, eaves - .43, .43, m.roof);
  plate(lens(), lintel - .46, .45, m.white);
  plate(lens(), level(5) - 1.13, .311, m.vent);

  for (const s of signs) {
    // The two rows of deeply punched square windows start immediately
    // above the recessed west portal and the east podium roof.
    const ledge = arc(-24, 24, 40, .182, s);
    for (const z of [eaves, eaves + 3.46]) {
      const base = z + .734, head = z + 2.471;
      strip(ledge, z, base, m.rose);
      strip(ledge, head, z + 3.46, m.rose);
      strip(arc(-24, 24, 40, .263, s), z + .037, z + .195, m.bronze);
      strip(arc(-24, 24, 40, .225, s), z + .233, z + .308, m.silver);
      for (let j = 0; j < 20; j++) {
        const centre = -22.8 + 2.4 * j;
        const l = bow(centre - .529, .182, s), r = bow(centre + .529, .182, s);
        const il = bow(centre - .529, -.135, s), ir = bow(centre + .529, -.135, s);
        face(ledge[j * 2], l, base, head, m.rose);
        face(r, ledge[j * 2 + 2], base, head, m.rose);
        face(l, il, base, head, m.bronze);
        face(ir, r, base, head, m.bronze);
        face(l, r, base, base, m.bronze, il, ir);
        face(il, ir, head, head, m.bronze, l, r);
        face(il, ir, base, head, m.edge, il, ir, j, z, j + 1, z + 1);
      }
    }
    const end = tip(s);
    for (let i = 1; i < end.length; i++) {
      const first = end[i - 1], last = end[i];
      const low = (s > 0 ? i <= 3 : i > 4) ? ground : eaves;
      face(first, last, low, level(5) - .83, m.edge, first, last, 2 * i, 0, 2 * i + 2, (27 - low) / 3.7);
    }
    // Line the inside of each folded end with stone up to the curtain
    // wall. The solar glass outside is deliberately front-facing.
    const lining: Plan = [bow(24 * s, .177), [27.97 * s, 5.85], [28.72 * s, 6.196], [32.05 * s, 2.69]];
    strip(lining, ground, lintel, m.rose);
    for (const y of [.496, 3.651, 8.946, 13.553]) cove(lining, y, .114, .137, m.brass);
    for (const y of [20.29, 23.51, 26.94]) cove(end, y, .148, .148, m.bronze);
  }
  arrival(k);
  wings(k);
  garden(k);
}

function arrival(k: FinanceKit) {
  const { m, strip, face, batch, cove, rod, g } = k;
  const lint = arc(-24, 24, 32, .177);
  strip(lint, lintel, 16.12, m.rose);
  strip(lint, 16.12, 18.58, m.jade);
  strip(lint, 18.58, eaves, m.rose);
  for (const y of [15.34, 16.12, 18.59, 19.42]) strip(arc(-24, 24, 32, .258), y - .08, y + .08, m.bronze);
  for (const s of signs) {
    const shoulder = arc(s > 0 ? 13 : -24, s > 0 ? 24 : -13, 9, .177);
    strip(shoulder, ground, lintel, m.rose);
    strip(shoulder, lintel - .463, lintel - .463, m.cream,
      arc(s > 0 ? 13 : -24, s > 0 ? 24 : -13, 9, -.116));
    const reveal = [bow(13 * s, .177), bow(12.28 * s, -1.53), bow(12 * s, -4.32)] as Plan;
    const p = s > 0 ? reveal.slice().reverse() : reveal;
    strip(p, ground, lintel, m.rose);
    for (const y of [.74, 4.44, 9.52, 14.23]) {
      for (const b of [shoulder, p]) {
        cove(b, y, .184, .33, m.bronze);
        cove(b, y + .252, .131, .084, m.silver);
        cove(b, y - .29, .182, .149, m.bronze);
      }
    }
    const [x, z] = bow(s * 18.07, .346);
    const rail = batch(m.bronze);
    for (let i = 0; i < 9; i++) {
      const t = 17.26 + i * .196;
      const p = bow(s * t, .212);
      rail.strut(raised(p, 4.82), raised(p, 8.97), .094);
    }
    rod(x, z, -.041, .4, .572, m.bronze);
    rod(x, z, .397, .699, .3, m.black);
    rod(x, z, .68, .805, .21, m.lamp);
  }

  const from = -12, to = 12;
  const doorPlane = -.906;
  const doorRow = arc(from, to, 16, doorPlane);
  const sill = arc(from, to, 16, -.11);
  const top = arc(from, to, 16, -3.57);
  const canopy = 5.86, transom = 3.7, leafHead = transom - .114;
  for (let j = 0; j < 16; j++) {
    const a = doorRow[j], b = doorRow[j + 1];
    if (j !== 7 && j !== 8) face(a, b, ground + .16, transom, m.clear);
    face(a, b, transom, canopy, m.clear);
    face(sill[j], sill[j + 1], canopy, lintel - .47, m.clear, top[j], top[j + 1]);
    batch(m.silver).strut(raised(a, j === 8 ? transom : ground), raised(a, canopy), .133);
    batch(m.silver).strut(raised(sill[j], canopy), raised(top[j], lintel - .474), .099);
    if (!(j % 2)) {
      const lo = bow(from + j * 1.5, -1.05);
      const hi = bow(from + j * 1.5, -3.99);
      batch(m.black).strut(raised(lo, canopy), raised(hi, lintel - .42), .116);
      for (let r = 1; r <= 5; r++) {
        const y = canopy + (lintel - .46 - canopy) * r / 6;
        batch(m.silver).strut(raised(between(lo, hi, r / 6), y),
          raised(between(sill[j], top[j], r / 6), y + .47), .053, 6);
      }
    }
  }
  batch(m.silver).strut(raised(doorRow[16], ground), raised(doorRow[16], canopy), .14);
  batch(m.silver).strut(raised(sill[16], canopy), raised(top[16], lintel - .47), .14);
  for (const s of signs) {
    const index = s === -1 ? 0 : 16;
    face(doorRow[index], bow(s * 12, -3.37), ground, canopy, m.clear);
    face(sill[index], bow(s * 12, -4.33), canopy, lintel - .47, m.clear, top[index], bow(s * 12, -4.33));
    // Sliding leaves are parked behind the fixed sidelights.
    const leaf = localFace(...bow(2.305 * s, -1.072), -.062 * s);
    face(planPoint(leaf, -.88), planPoint(leaf, .88), ground + .035, transom - .07, m.clear);
    for (const sign of signs) panel(g, leaf, [.064, 3.375, .085], [sign * .874, 1.94, 0], m.silver);
    for (const y of [.291, 1.181, leafHead]) panel(g, leaf, [1.817, .054, .078], [0, y, 0], m.silver);
    panel(g, leaf, [.039, .891, .043], [-.741 * s, 1.29, .127], m.brass);
    for (const y of [.908, 1.672]) panel(g, leaf, [.036, .046, .162], [-.741 * s, y, .064], m.brass);
    const p = bow(2.085 * s, 4.2);
    rod(p[0], p[1], .183, .932, .093, m.silver);
    rod(p[0], p[1], .925, 1.053, .1, m.lamp);
    rod(p[0], p[1], 1.044, 1.082, .103, m.black);
  }
  // Stop both glazing shoes at the door jambs. The only part crossing the
  // opening at floor level is a flush metal threshold with a dark joint.
  for (const side of signs) {
    const wing = side < 0 ? doorRow.slice(0, 8) : doorRow.slice(9);
    cove(wing, ground + .075, .126, .15, m.silver);
    cove(wing, ground + .167, .087, .04, m.bronze);
    const fixed = side < 0 ? wing.slice(0, -1) : wing.slice(1);
    for (const y of [transom, transom + .241]) cove(fixed, y, .206, .194, m.silver);
  }
  const step = (d: number) => arc(-1.5, 1.5, 2, doorPlane + d);
  const floor = ground + .006;
  strip(step(.162), floor, floor, m.silver, step(.024));
  strip(step(.024), floor, floor, m.black, step(-.021));
  strip(step(-.021), floor, floor, m.silver, step(-.279));

  // The head track spans the opening and both parking bays. Recess the
  // channel into the soffit to receive the top rails of the sliding leaves.
  const track = (d: number) => arc(-3, 3, 4, doorPlane + d);
  const frontLip = track(.172), rearLip = track(-.338);
  const bottom = transom - .122, head = transom + .342;
  strip(frontLip, bottom, head, m.silver);
  strip(rearLip, head, bottom, m.silver);
  strip(frontLip, head, head, m.silver, rearLip);
  const innerStop = track(-.233), outerStop = track(-.098), seat = leafHead + .025;
  strip(rearLip, bottom, bottom, m.silver, innerStop);
  strip(innerStop, bottom, seat, m.black);
  strip(innerStop, seat, seat, m.black, outerStop);
  strip(outerStop, seat, bottom, m.black);
  strip(outerStop, bottom, bottom, m.silver, frontLip);
  face(rearLip[0], frontLip[0], bottom, head, m.silver);
  face(frontLip[4], rearLip[4], bottom, head, m.silver);
  cove(doorRow, canopy, .206, .194, m.silver);
  for (const f of [0, .25, .5, .75, 1]) {
    cove(arc(from, to, 16, -.11 - 3.46 * f), canopy + (lintel - .47 - canopy) * f, .121, .107, m.silver);
  }

  portico(k, canopy, sill, top);
}

// Retain the park-side sweep and stay positions. Section depths and the
// folded metal around the existing light strip are visual estimates.
function portico({ m, strip, face, batch, cove, rod, g }: FinanceKit, canopy: number, sill: Plan, top: Plan) {
  const start = -1.14, end = 9.58;
  const ring = (d: number) => arc(-10, 10, 20, d);
  const inner = ring(start), outer = ring(end);
  const glass = (d: number) => canopy - .03 + .643 * (d - start) / (end - start);
  const chord = (d: number) => canopy - .464 + .066 * (d - start) / (end - start);
  strip(inner, glass(start), glass(end), m.skylight, outer);

  // The glazing rises faster than the soffit. Each web joins both flanges
  // along the full radius, with a closed silver cheek on the outer ribs.
  for (let j = 0; j <= 20; j++) {
    const a = inner[j], b = outer[j];
    const radial = front(a, b);
    const rib = batch(j === 0 || j === 20 ? m.silver : m.black);
    for (const side of signs) {
      const web = (d: number, y: number) => radial((start + end) / 2 - d, y, side * .052);
      const p = side > 0 ? start : end, q = side > 0 ? end : start;
      rib.quad(web(p, chord(p)), web(p, glass(p)), web(q, glass(q)), web(q, chord(q)));
    }
    batch(m.silver).strut(raised(a, glass(start)), raised(b, glass(end)), .182, 4, .104);
    batch(m.silver).strut(raised(a, chord(start)), raised(b, chord(end)), .236, 4, .119);
    if (!(j % 2)) {
      const p = between(a, b, .572);
      rod(p[0], p[1], canopy - .601, canopy - .438, .162, m.lamp, 8);
    }
  }
  for (const d of [-.981, .791, 4.831, 8.31]) {
    cove(ring(d), glass(d) - .164, .226, .336, m.silver);
  }

  // Fold the fascia back underneath the beam ends. The narrow light slot
  // sits between two projecting lips and the inside face closes the eaves.
  const fasciaBack = ring(end - .31);
  const profile = [
    [-.597, .044, m.silver], [-.552, .113, m.silver], [-.52, .036, m.bronze],
    [-.422, .036, m.lamp], [-.386, .113, m.bronze], [-.31, .113, m.silver],
    [-.235, .024, m.silver], [.52, .024, m.silver], [.607, .126, m.silver],
    [.704, .126, m.silver],
  ] as const;
  let rim = ring(end + profile[0][1]);
  const base = canopy + profile[0][0];
  strip(fasciaBack, base, base, m.silver, rim);
  for (let i = 1; i < profile.length; i++) {
    const [height, projection, mat] = profile[i];
    const next = ring(end + projection);
    const lo = canopy + profile[i - 1][0], hi = canopy + height;
    strip(rim, lo, hi, mat, next);
    face(fasciaBack[0], rim[0], lo, hi, m.silver, fasciaBack[0], next[0]);
    face(rim[20], fasciaBack[20], lo, hi, m.silver, next[20], fasciaBack[20]);
    rim = next;
  }
  const cap = canopy + profile[profile.length - 1][0];
  strip(rim, cap, cap, m.silver, fasciaBack);
  strip(fasciaBack, cap, base, m.silver);
  for (const s of signs) {
    const edge = s < 0 ? 0 : 20;
    const mullion = s < 0 ? 1 : 15;
    const root = between(sill[mullion], top[mullion], (11.43 - canopy) / (lintel - .47 - canopy));
    const anchor = outer[edge];
    batch(m.silver).strut(raised(root, 11.43), raised(anchor, canopy + .531), .084, 6);
    for (const [p, h] of [[root, 11.43], [anchor, canopy + .531]] as const) {
      g.box([.221, .282, .286], raised(p, h), m.silver);
    }
  }
}

function wings(k: FinanceKit) {
  const { m, g, cove, face, batch, font, emblem } = k;
  for (let i = 1; i < fan.length; i++) {
    const a = fan[i - 1], b = fan[i], w = length(a, b), f = front(a, b);
    const entry = Math.abs(f(0, 0)[0]) < 4.29;
    const bays = Math.max(1, Math.round(w / 4.65));
    const at = (u: number, offset = 0) => planPoint(f, u, offset);
    const wall = (l: number, r: number, lo: number, hi: number, mat: THREE.Material, out = 0) =>
      face(at(l, out), at(r, out), lo, hi, mat);
    const band = (y: number, h: number, d: number, mat: THREE.Material) =>
      batch(mat).strut(f(-w / 2, y), f(w / 2, y), d, 4, h);

    for (let j = 0; j < bays; j++) {
      const u = w * (j / bays - .5), v = u + w / bays;
      const r = (v - u) * .212;
      if (entry) {
        // One unobstructed threshold in the east entrance opposite the bank.
        const x = f((u + v) / 2, 0)[0];
        if (Math.abs(x) > 2.02) wall(u, v, ground, 3.546, m.clear);
        wall(u, v, 3.546, 10.36, m.clear);
        panel(g, f, [.132, 10.19, .144], [u, 5.279, 0], m.silver);
      } else {
        const l = u + r, h = v - r;
        wall(u, l, ground, 10.48, m.rose);
        wall(h, v, ground, 10.48, m.rose);
        wall(l, h, ground, .731, m.rose);
        wall(l, h, .731, 9.774, m.clear, -.234);
        wall(l, h, 9.774, 10.48, m.rose);
        for (const x of [l, h]) face(at(x), at(x, -.284), .731, 9.774, m.rose);
        panel(g, f, [h - l, .211, .31], [(l + h) / 2, .677, -.133], m.silver);
        panel(g, f, [h - l, .186, .32], [(l + h) / 2, 9.8, -.135], m.bronze);
        panel(g, f, [.082, 9.174, .138], [(l + h) / 2, 5.216, -.197], m.black);
        for (const y of [3.681, 6.361, 8.731]) panel(g, f, [h - l, .123, .138], [(l + h) / 2, y, -.199], m.black);
      }
      const l = u + r * .732, h = v - r * .732;
      for (const [x, y] of [[u, l], [h, v]]) wall(x, y, 10.48, 14.889, m.rose);
      wall(l, h, 10.48, 11.18, m.rose);
      wall(l, h, 11.18, 14.13, m.jade, -.163);
      for (const x of [l, h]) face(at(x), at(x, -.181), 11.18, 14.13, m.rose);
      wall(l, h, 14.13, 14.889, m.rose);
      face(at(u), at(v), 15.391, 19.22, m.jade, at(u), at(v), (i * 3 + j) * 3, 4, (i * 3 + j + 1) * 3, 5);
    }
    wall(-w / 2, w / 2, 14.889, 15.391, m.rose);
    wall(-w / 2, w / 2, 19.22, eaves + .477, m.rose);
    for (const y of [10.429, 14.874, 15.315, 19.266]) band(y, .163, .374, m.bronze);
    for (const y of [10.62, 15.075, eaves + .433]) band(y, .091, .337, m.silver);
    if (entry) band(3.572, .315, .291, m.silver);
  }
  cove(fan, eaves + .501, .514, .149, m.rose);
  // The bank faces the small service court on the east. Use the name of the
  // real tenant; keep the landscaped triangle across the driveway untouched.
  const f = front([-6, -34.51], [6, -34.51]);
  panel(g, f, [14.14, .343, 3.54], [0, 4.42, 1.53], m.silver);
  panel(g, f, [13.93, 1.175, .22], [0, 4.958, 3.172], m.cream);
  for (const x of [-5.74, -2.46, 2.46, 5.74]) panel(g, f, [.131, .102, 3.529], [x, 4.222, 1.624], m.lamp);
  emblem((u, y, d = 0) => f(-3.189 + u, 4.956 + y, 3.318 + d), .857);
  wordmark(g, f, font, '中国建设银行', [.572, 4.956, 3.312], 5.563, .766, m.black,
    { depth: .051, weight: 0, curveSegments: 2 });
  for (const s of signs) {
    const x = 3.14 * s;
    face(planPoint(f, x - 1.024, -.148), planPoint(f, x + 1.024, -.148), .26, 3.424, m.clear);
    for (const a of signs) panel(g, f, [.077, 3.243, .071], [x + 1.012 * a, 1.861, -.148], m.silver);
    for (const y of [.326, 1.239, 3.397]) panel(g, f, [2.109, .093, .086], [x, y, -.148], m.silver);
    panel(g, f, [.063, .947, .117], [1.988 * s, 1.285, -.041], m.brass);
    for (const y of [.882, 1.677]) panel(g, f, [.211, .047, .131], [2.061 * s, y, -.115], m.brass);
  }
}

function garden({ m, plate, cove, g, rod, batch }: FinanceKit) {
  // A light guard along the parapet, set back from the stone coping.
  const guard = fan.map(([x, z]): [number, number] => [x * .996, z * .994]);
  cove(guard, eaves + 1.213, .075, .083, m.silver);
  cove(guard, eaves + .901, .042, .043, m.silver);
  for (let j = 1; j < guard.length; j++) {
    const a = guard[j - 1], b = guard[j];
    const n = Math.ceil(length(a, b) / 4.6);
    for (let i = 0; i < n; i++) {
      const p = between(a, b, i / n);
      batch(m.silver).strut(raised(p, eaves + .472), raised(p, eaves + 1.223), .066);
    }
  }
  // Two planted arcs flank the sloping skylight on the lower roof.
  for (const s of signs) {
    const bed: Plan = s === 1 ? [[16.4, -26.5], [22.8, -25.1], [29.4, -22.1], [35.7, -17.55],
      [39, -12.2], [37, -11.9], [33.4, -15.7], [28.3, -19], [22.6, -21.47], [16.4, -22.68]]
      : [[-16.4, -26.31], [-23.7, -25.8], [-32.6, -23.61], [-38, -19.8], [-43, -13.1],
        [-39.64, -13.64], [-35.7, -17.8], [-31, -20.15], [-23.4, -22.34], [-16.4, -22.78]];
    plate(bed, eaves, .567, m.rose);
    plate(bed, eaves + .533, .146, m.leaf);
    cove([...bed, bed[0]], eaves + .624, .213, .133, m.cream);
    for (let i = 0; i < 5; i++) {
      const [x, z] = between(bed[i], bed[9 - i], .49);
      rod(x, z, eaves + .575, eaves + 1.67, .084, m.bronze, 8, .068, true);
      for (let j = -1; j <= 1; j++) {
        const geo = new THREE.IcosahedronGeometry(j ? .918 : 1.256, 0)
          .scale(1.148, .946 + .173 * (i % 3), .969).rotateY(i * .995 + .163 * j);
        g.add(geo, m.leaf, [x + .798 * j, eaves + (j ? 1.747 : 2.369), z + .361 * j]);
      }
      if (i < 4) {
        const p = between(bed[i + 1], bed[8 - i], .49);
        const a = between([x, z], p, .43), b = between([x, z], p, .621);
        for (const [u, v] of [a, b]) {
          g.add(new THREE.IcosahedronGeometry(.731).scale(1.28, .803, 1.03), m.leaf, [u, eaves + .957, v]);
        }
      }
    }
  }
  g.box([23.45, .627, 11.05], [0, eaves + .257, -23.76], m.vent);
  for (let i = -6; i < 6; i++) {
    const geo = new THREE.BoxGeometry(1.86, .097, 10.76).rotateX(-.174);
    g.add(geo, m.edge, [(i + .5) * 1.892, eaves + 1.623, -23.76]);
    if (i !== -6) g.beam([i * 1.892, eaves + .644, -29.1], [i * 1.892, eaves + 2.519, -18.41], .112, m.silver);
  }
  g.box([23.1, 2.11, .511], [0, eaves + 1.113, -18.576], m.vent);
  for (const s of signs) {
    const x = 11.409 * s;
    g.beam([x, eaves + .643, -29.1], [x, eaves + 2.512, -18.41], .132, m.silver);
    batch(m.vent).triangle([x, eaves + .544, -29.1], [x, eaves + .544, -18.42], [x, eaves + 2.511, -18.42]);
  }
}
