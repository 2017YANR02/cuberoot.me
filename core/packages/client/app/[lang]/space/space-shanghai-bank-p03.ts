import * as THREE from 'three';
import { between, block, length, localFace, onFace, panel, planPoint, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Huili School Shanghai, north parcel. DLR gives the six-storey programme.
// https://www.dlrgroup.com/firm-news/huili-school-opening/
// https://www.dlrgroup.com/work/huili-international-school-ch/
// N21 and N47 show the eight bays facing the river and playing field.
// N15, N24 and N31 show the portico, illuminated rooms and court geometry.
// Roof planting and service enclosures in the school's 2026 aerial:
// https://oss.wellingtoncollege.cn/wellington/20260107/1767764510713_019224500158963442.jpg
// Roof heights, window recesses and rooftop plant are photographic estimates.
const way = 863176775;

export const bankP03: ShanghaiSite = {
  key: 'bankP03',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Huili School north teaching block', [-2502.65, 10123.25], lots, material);
    const ring = outline(way);
    const width = length(ring[1], ring[2]);
    const depth = length(ring[0], ring[1]);
    const angle = Math.atan2(ring[2][1] - ring[1][1], ring[2][0] - ring[1][0]);
    const site = localFace(...between(ring[0], ring[2], .5), angle);
    const half = width / 2, end = depth / 2, bay = width / 8;
    const grade = -.49, base = 4.65, pitch = 4.28, lintel = base + 3 * pitch;
    const eave = 22.32, roof = 27.65, towerX = bay / 2;
    const brick = exteriorFinish(finish('terracotta brickwork', 0xa35743, .032, .79, .112), 'brick');
    const stone = exteriorFinish(finish('warm limestone dressing', 0xe6d9c1, .049, .73, .154), 'ashlar');
    const slate = finish('folded slate mansard', 0x47535b, .421, .433, .057);
    const iron = finish('blackened casements and gates', 0x29363c, .573, .36, .028);
    const back = finish('recessed spandrels', 0x273747, .267, .472, .048);
    const glass = architecturalGlass(finish('classroom glazing', 0x7194a3, .181, .106, .004));
    const amber = finish('warm entrance and study lights', 0xf2b16c, .061, .55, .704);
    const white = finish('lit laboratory windows', 0xd1e9f1, .068, .42, 1.002);
    const paving = exteriorFinish(finish('court flags', 0xbfae9c, .046, .72, .084), 'square');
    const hedge = exteriorFinish(finish('clipped shrubs', 0x405e3e, .022, .93, .04), 'terrace');
    const frame = new Members(g, iron), panes = new Members(g, glass), quiet = new Members(g, back);
    const warm = new Members(g, amber), cool = new Members(g, white);
    const reveal = new Members(g, stone), zinc = new Members(g, slate);
    const south: Face = (u, y, d = 0) => site(u, y, end + d);
    const north: Face = (u, y, d = 0) => site(-u, y, -end - d);
    const flank = (sign: number): Face => (u, y, d = 0) => site(sign * (half + d), y, -sign * u);
    const shift = (f: Face, run: number): Face => (u, y, d = 0) => f(u, y, d + run);
    const part = (f: Face, u: number, y: number, d: number, w: number, h: number, t: number, m: THREE.Material) =>
      panel(g, f, [w, h, t], [u, y, d], m);
    const patch = (m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, x = 0, v = 0) => {
      const l = u - w / 2, r = u + w / 2, b = y - h / 2, t = y + h / 2;
      m.quad(f(r, b, d), f(r, t, d), f(l, t, d), f(l, b, d), x + 1, v, x, v + 1);
    };
    // Clipped hips on the main roof and the much steeper central lantern.
    function taper(f: Face, x: number, z: number, w: number, d: number, lo: number, hi: number,
      inset: number, m: THREE.Material) {
      const geo = new THREE.BoxGeometry(w, hi - lo, d);
      const p = geo.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const top = p.getY(i) > 0;
        p.setXYZ(i, x + p.getX(i) * (top ? 1 - 2 * inset / w : 1),
          top ? hi : lo, z + p.getZ(i) * (top ? 1 - 2 * inset / d : 1));
      }
      onFace(g, f, geo, m);
    }
    function seams(f: Face, u: number, w: number, count: number) {
      for (let i = 1; i < count; i++) {
        const x = u + w * (i / count - .5);
        const a = x - .018, b = x + .018;
        frame.quad(f(b, eave + .061, .284), f(b, roof, -1.176), f(a, roof, -1.176), f(a, eave + .061, .284));
      }
    }
    // Glazing stands clear of the shaded return, blind and room backing.
    // The thin glazing layer shares its reflection shader with both wings.
    function casement(f: Face, u: number, y: number, d: number, w: number, h: number, seed: number, row: number,
      room: Members = quiet) {
      const l = u - w / 2, r = u + w / 2, b = y - h / 2, t = y + h / 2;
      const skin = d + .157;
      patch(room, f, u, y, d, w, h, seed, row);
      frame.quad(f(l, b, d), f(l, t, d), f(l, t, skin), f(l, b, skin));
      frame.quad(f(r, b, skin), f(r, t, skin), f(r, t, d), f(r, b, d));
      frame.quad(f(l, t, d), f(r, t, d), f(r, t, skin), f(l, t, skin));
      zinc.quad(f(l, b, skin), f(r, b, skin), f(r, b, d), f(l, b, d));
      patch(panes, f, u, y, skin, w, h);
      patch(frame, f, u, y, skin + .018, .067, h);
      patch(frame, f, u, y + h * .245, skin + .021, w, .081);
      if (room !== quiet || (seed + 2 * row) % 5 === 0) {
        const blind = h * (.094 + .052 * ((seed + row) % 4));
        patch(zinc, f, u, y + (h - blind) * .5, d + .043, w, blind);
        patch(frame, f, u, y - h * .378, d + .029, w, .086);
      }
    }
    // The projecting stone box is embedded into the sloping roof.
    // Leave the top and cheeks visible on either side of the recessed light.
    function dormer(f: Face, u: number, seed: number, lit: boolean) {
      const y = eave + 1.97;
      part(f, u, y, -.395, 2.06, 2.79, 1.41, stone);
      part(f, u, y + 1.402, -.404, 2.27, .165, 1.71, slate);
      part(f, u, y - 1.344, .304, 2.18, .158, .273, stone);
      patch(frame, f, u, y, .314, 1.72, 2.41);
      casement(f, u, y, .327, 1.522, 2.27, seed, 5, lit ? cool : quiet);
      for (const side of [-1, 1]) patch(reveal, f, u + side * .918, y, .357, .115, 2.692);
    }

    // Windows sit behind deep red piers. The dark panels run unbroken
    // through three floors, with individually glazed openings in each strip.
    function tallBay(f: Face, u: number, seed: number, first: number, rows = 3, projection = 0) {
      const lo = base + first * pitch, h = rows * pitch;
      part(f, u, lo + h / 2, projection + .048, 6.38, h, .169, back);
      part(f, u, lo + h + .129, projection + .208, 6.59, .248, .413, stone);
      for (const offset of [-1.11, 1.11]) {
        part(f, u + offset, lo + h / 2, projection + .184, .417, h, .487, brick);
      }
      for (let j = 0; j < rows; j++) {
        const floor = j + first + 1, y = base + (floor - .5) * pitch;
        for (let k = -1; k <= 1; k++) {
          const x = u + k * 2.22;
          const lamps = seed * 7 + floor * 11;
          const room = lamps % 19 === 5 || (lamps % 17 === 7 && k < 1) ? warm : quiet;
          casement(f, x, y + .098, projection + .153, 1.804, 2.72, seed + k, floor, room);
          patch(frame, f, x, y - 1.68, projection + .151, 1.795, .046);
          patch(frame, f, x, y - 1.708, projection + .154, .044, .723);
        }
      }
    }
    function dressedWindow(f: Face, u: number, y: number, out: number, seed: number, row: number, room = quiet) {
      part(f, u, y, out + .074, 1.79, 2.692, .266, stone);
      patch(frame, f, u, y, out + .224, 1.444, 2.33);
      casement(f, u, y, out + .235, 1.31, 2.22, seed, row, room);
    }
    function groundBay(f: Face, u: number, seed: number, door: boolean, lobby: boolean) {
      for (const side of [-1, 1]) {
        const x = u + 1.839 * side;
        const entry = side === -1 && door;
        const bottom = entry ? .096 : .805;
        const h = 3.74 - bottom, y = (bottom + 3.74) / 2;
        patch(frame, f, x, y, .126, 2.672, h);
        casement(f, x, y, .15, 2.459, h - .117, seed + side, 0, lobby && side < 0 ? warm : quiet);
        part(f, x, 3.846, .181, 2.859, .222, .227, stone);
        if (entry) {
          part(f, x, 3.687, 1.023, 3.16, .138, 2.21, iron);
          part(f, x, 3.589, 1.439, 1.784, .052, .138, amber);
          part(f, x, -.053, .723, 2.99, .339, 1.68, stone);
        }
      }
    }

    part(site, 0, (base + grade) / 2, 0, width + .22, base - grade, depth + .22, stone);
    part(site, 0, (eave + base) / 2, 0, width, eave - base, depth, brick);
    part(site, 0, base - .16, 0, width + .536, .319, depth + .536, stone);
    part(site, 0, eave - .325, 0, width + .985, .61, depth + .985, stone);
    part(site, 0, eave - .012, 0, width + 1.22, .119, depth + 1.22, stone);
    taper(site, 0, 0, width + .56, depth + .56, eave, roof, 1.48, slate);

    for (const face of [north, south]) {
      const street = face === south;
      for (let i = 0; i < 8; i++) {
        const u = (i - 3.5) * bay;
        const key = (street ? 48 : 12) + i * 4;
        if (street && i === 4) continue;
        // Seen head-on in N49, bays two and seven step out beyond the
        // continuous wall, as do their sills, cornices and dormer roofs.
        const proud = i === 1 || i === 6;
        const plane = proud ? shift(face, .581) : face;
        if (proud) {
          part(face, u, (base + grade) / 2, .3, bay + .061, base - grade, .75, stone);
          part(face, u, (base + eave) / 2, .266, bay + .061, eave - base, .63, brick);
          part(face, u, eave - .31, .789, bay + 1.112, .586, .704, stone);
          taper(face, u, -1.23, bay + 1.06, 4.182, eave - .081, roof, 1.48, slate);
        }
        seams(plane, u, bay, 15);
        // The west two-storey wing meets this bay at the second landing.
        const landing = street && i === 1;
        if (!landing) groundBay(plane, u, key, !street && (i === 1 || i === 3), street && i < 6);
        tallBay(plane, u, key, landing ? 1 : 0, landing ? 2 : 3);
        for (const j of [-1, 0, 1]) {
          const lit = !street && (i === 3 || i === 5 || i === 6 || (i === 7 && j > 0));
          dressedWindow(plane, u + 2.18 * j, lintel + 2.144, 0, key + j, 4, lit ? (i === 3 ? cool : warm) : quiet);
        }
        for (const side of [-1, 1]) {
          const lit = street ? i === 0 || i === 5 || (i === 6 && side < 0) : (i === 5 && side > 0) || i === 6;
          dormer(plane, u + side * 1.728, key + side, lit);
        }
      }
      for (let i = 0; i <= 8; i++) {
        const x = (i - 4) * bay;
        const edge = i === 0 || i === 8, u = edge ? x * .988 : x;
        const stepped = i === 1 || i === 2 || i === 6 || i === 7;
        part(face, u, (base + grade) / 2, .201, edge ? .794 : 1.14, base - grade, .521, stone);
        part(face, u, (base + eave - .603) / 2, .213, edge ? .792 : 1.124, eave - base - .603, .574, brick);
        if (stepped) {
          part(face, u, (base + eave - .608) / 2, .69, .764, eave - base - .608, .553, brick);
          part(face, u, eave - .302, .545, 1.198, .521, .378, stone);
        }
      }
    }

    // On each short wall a raised stair core splits the two returns of
    // the mansard. The eastern bridge is supplied by the adjacent wing.
    for (const side of [-1, 1]) {
      const f = flank(side), key = 121 + side * 8;
      const top = roof + 1.74;
      part(f, 0, (base + top) / 2, -.168, 8.44, top - base, 1.61, brick);
      part(f, 0, top - .406, -1.957, 8.65, .843, 5.44, stone);
      part(f, 0, top + .056, -1.957, 7.95, .125, 4.81, slate);
      for (const sign of [-1, 1]) {
        const x = sign * 3.44;
        part(f, x, (base + eave) / 2, .591, .312, eave - base, .52, stone);
        part(f, sign * 10.17, lintel + .116, .047, 11.75, .256, .18, stone);
        part(f, sign * 6.22, (eave + base) / 2, .107, 2.29, eave - base, .25, back);
        for (let j = 0; j < 4; j++) {
          casement(f, sign * 6.22, base + (j + .53) * pitch, .26, 1.871, 2.705, key + sign * 5, j + 1);
        }
        part(f, sign * 6.22, eave - .61, .277, 2.492, .25, .273, stone);
        seams(f, sign * 9.53, 10.914, 18);
        if (side < 0) groundBay(f, sign * 5.826, key, true, false);
        else if (sign < 0) groundBay(f, -10.3, key, false, false);
        for (let j = 0; j < 3; j++) dormer(f, sign * (6.73 + j * 3.11), key + j, false);
      }
      tallBay(f, 0, key, side > 0 ? 1 : 0, side > 0 ? 3 : 4, .641);
      for (const k of [-1, 0, 1]) dressedWindow(f, k * 2.16, eave + 1.975, .645, key + k, 5);
    }

    // Front lantern, with a glazed oculus rather than a clock face. The
    // brick cheeks narrow at the top before the metal cap changes pitch.
    const lantern: Face = (u, y, d = 0) => south(u + towerX, y, d);
    const spring = 26.78;
    part(lantern, 0, (spring + base) / 2, -.648, bay - .12, spring - base, 3.12, brick);
    taper(lantern, 0, -3.09, bay - .12, 8, spring, 31.4, .898, brick);
    part(lantern, 0, 31.52, -3.09, bay - 1.84, .468, 6.264, stone);
    taper(lantern, 0, -3.09, bay - 1.82, 6.298, 31.754, 35.614, .714, slate);
    part(lantern, 0, 35.635, -3.09, bay - 3.15, .128, 4.991, iron);
    tallBay(lantern, 0, 94, 0, 4, .93);
    for (const sign of [-1, 1]) part(lantern, sign * 3.283, 13.246, 1.125, .294, 16.985, .355, stone);
    for (const u of [-2.36, -.785, .785, 2.36]) {
      casement(lantern, u, 24.294, .957, 1.03, 2.21, 96 + Math.round(u), 5);
      for (const y of [23.1, 25.513]) part(lantern, u, y, .994, 1.36, .178, .234, stone);
    }
    const oculus: Face = (u, y, d = 0) => lantern(u, y, d + .91 - .898 * (y - spring) / (31.4 - spring));
    onFace(g, oculus, new THREE.CylinderGeometry(1.537, 1.537, .187, 24)
      .rotateX(Math.PI / 2).translate(0, 28.8, .066), iron);
    onFace(g, oculus, new THREE.RingGeometry(1.445, 1.828, 32).translate(0, 28.8, .165), stone);
    onFace(g, oculus, new THREE.CircleGeometry(1.402, 28).translate(0, 28.8, .173), glass);
    for (const t of [-.521, .521]) {
      frame.strut(oculus(t, 27.493, .203), oculus(t, 30.107, .203), .061);
      frame.strut(oculus(-1.307, 28.8 + t, .203), oculus(1.307, 28.8 + t, .203), .061);
    }
    part(lantern, 0, roof + 1.318, -6.921, 1.349, 2.664, .412, iron);
    part(lantern, 0, roof + 2.72, -7.171, 1.776, .202, 1.066, slate);

    // The N47 view is almost on the West Bund sightline. A central slot
    // separates two long brick plant rooms, with condensers on the north
    // side visible above the cut-off hips through the slatted metal screen.
    for (const side of [-1, 1]) {
      const x = side * 16.27;
      for (const z of [-12.786, 12.786]) {
        part(site, x, roof + .162, z, 27.15, .341, 2.02, stone);
        part(site, x, roof + .341, z, 26.96, .137, 1.802, hedge);
      }
      part(site, x, roof + 1.73, 1.02, 18.98, 3.52, 7.37, brick);
      part(site, x, roof + 3.431, 1.02, 19.45, .347, 7.84, stone);
      part(site, x, roof + 3.64, 1.02, 18.63, .106, 7.14, slate);
      for (const dz of [-2.7, 4.75]) {
        part(site, x - side * 2.15, roof + 1.274, dz, 1.45, 2.56, .111, iron);
        part(site, x - side * 2.15, roof + 2.637, dz, 1.79, .127, .497, slate);
      }
      for (let i = 0; i < 6; i++) {
        const u = x + (i - 2.5) * 2.749;
        const z = i % 3 ? -5.049 : -6.101;
        part(site, u, roof + .146, z, 2.061, .31, 1.596, iron);
        part(site, u, roof + 1.076, z, 1.788, 1.659, 1.247, paving);
        part(site, u, roof + 1.116, z - .636, 1.451, 1.242, .057, back);
        for (let j = 0; j < 4; j++) patch(zinc, site, u, roof + .666 + j * .294, z + .656, 1.478, .108);
        onFace(g, site, new THREE.CircleGeometry(.444, 10).rotateX(-Math.PI / 2)
          .translate(u, roof + 1.917, z), iron);
      }
      for (const z of [-10.97, 10.86]) {
        const depth = z * side, face = side > 0 ? site : (u: number, y: number, d = 0) => site(-u, y, -d);
        for (let i = 0; i <= 12; i++) {
          const u = 5.67 + 2 * i;
          frame.strut(face(u, roof - .01, depth), face(u, roof + 1.974, depth), .105);
        }
        for (let i = 0; i <= 8; i++) {
          const y = roof + .069 + .234 * i;
          zinc.strut(face(5.66, y, depth), face(29.72, y, depth), .164, 4, .142);
        }
      }
      for (let i = 0; i <= 8; i++) {
        const y = roof + .069 + .234 * i;
        zinc.strut(site(side * 29.72, y, -10.86), site(side * 29.72, y, 10.86), .164, 4, .14);
      }
      for (let i = 0; i <= 8; i++) {
        const z = -10.8 + i * 2.7;
        frame.strut(site(side * 29.72, roof, z), site(side * 29.72, roof + 1.99, z), .113);
      }
    }
    part(site, .06, roof + .216, 1.11, 11.67, .447, 6.18, iron);
    for (let i = 0; i < 4; i++) part(site, (i - 1.5) * 2.727, roof + .528, 1.11, 2.51, .189, 5.91, glass);

    // Four stepped bases under the paired stone columns. The central
    // pediment projects beyond the two lower return wings of the canopy.
    function pediment(w: number, y: number, h: number, z: number, m: THREE.Material) {
      const section = new THREE.Shape().moveTo(-w / 2, y).lineTo(w / 2, y).lineTo(0, y + h).closePath();
      onFace(g, lantern, new THREE.ExtrudeGeometry(section, { depth: .342, bevelEnabled: false })
        .translate(0, 0, z), m);
    }
    part(lantern, 0, 2.322, .176, 6.59, 4.423, .509, stone);
    part(lantern, 0, 2.307, .462, 4.875, 3.381, .129, iron);
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 1.167;
      casement(lantern, u, 2.261, .55, 1.073, 3.201, 181 + i, 0, i === 1 || i === 2 ? cool : warm);
      if (i === 1 || i === 2) part(lantern, .149 * Math.sign(u), 1.761, .776, .058, .697, .09, iron);
    }
    for (let i = 0; i < 4; i++) {
      const h = .15 * (4 - i);
      part(lantern, 0, (h + grade) / 2, 2.179 + i * .39, 6.74 + .194 * i, h - grade, 3.447, stone);
    }
    for (const side of [-1, 1]) {
      for (const [u, d] of [[side * 2.982, 3.507], [side * 4.163, 2.501]]) {
        part(lantern, u, .753, d, .981, .939, .94, stone);
        part(lantern, u, 1.172, d, 1.071, .186, 1.003, stone);
        for (const [r, h, y] of [[.417, .173, 1.345], [.328, 3.044, 2.945], [.387, .146, 4.494], [.461, .184, 4.648]]) {
          g.add(new THREE.CylinderGeometry(r * .967, r, h, 10), stone, lantern(u, y, d));
        }
      }
      part(lantern, 4.309 * side, 4.875, 1.556, 2.628, .433, 3.12, stone);
      part(lantern, 1.443 * side, 4.537, 2.832, 1.024, .043, .153, amber);
    }
    part(lantern, 0, 4.961, 2.074, 7.214, .846, 4.116, stone);
    part(lantern, 0, 5.389, 2.137, 7.498, .148, 4.271, stone);
    pediment(7.49, 5.439, 1.664, 3.794, stone);
    pediment(6.24, 5.566, 1.218, 3.825, paving);
    for (const side of [-1, 1]) reveal.strut(lantern(0, 7.149, 4.21), lantern(3.842 * side, 5.435, 4.21), .239);

    // The two short wings flank an asymmetric court. Its scored stone
    // bands and roundel align with the portico rather than the site centre.
    const court = [[-16.63, end], [50.95, end], [50.95, 33.49], [15.42, 33.49],
      [15.42, 37.81], [-16.63, 37.81]].map(([x, z]) => planPoint(site, x, z));
    g.extrude({ points: court }, grade, .04 - grade, paving);
    const gateX = 5.065, entrance = 43.15;
    part(site, gateX, (grade + .04) / 2, 44.335, 20.71, .04 - grade, 13.05, paving);
    for (let i = 1; i <= 3; i++) {
      const y = .04 - i * .114;
      part(site, gateX, (grade + y) / 2, 50.666 + i * .387, 20.71, y - grade, .387, stone);
    }
    const medallionZ = 29.24;
    for (const [inner, outer] of [[2.24, 2.73], [3.29, 3.415], [3.85, 4.18]]) {
      const shape = new THREE.RingGeometry(inner, outer, 48).rotateX(-Math.PI / 2);
      g.add(shape, iron, site(gateX, .066, medallionZ));
    }
    for (const sign of [-1, 1]) {
      for (const offset of [1.85, 2.47]) {
        const w = offset > 2 ? .132 : .27;
        part(site, gateX + sign * offset, .053, 23.058, w, .022, 5.637, iron);
        part(site, gateX + sign * offset, .053, 37.815, w, .022, 10.27, iron);
        part(site, -7.346, .054, medallionZ + sign * offset, 17.575, .025, w, iron);
        part(site, 25.103, .054, medallionZ + sign * offset, 32.98, .025, w, iron);
      }
      const w = sign < 0 ? 13.54 : 19.396, x = gateX + sign * (w / 2 + 4.07);
      part(site, x, .054, 20.32, w, .023, .285, iron);
      part(site, x, .054, 20.92, w, .023, .132, iron);
      part(site, x, .393, 17.868, w - 1, .727, 1.81, stone);
      for (let j = 0; j < 6; j++) {
        const u = x + (j - 2.5) * (w - 1.35) / 6;
        part(site, u, .914, 17.85, (w - 1.38) / 6, .55 + (j % 3) * .078, 1.61, hedge);
      }
    }

    // P09 and P05 curve back to the two outer posts. Only this site owns
    // the posts, the two iron pedestrian gates and the central fanlight.
    const gate: Face = (u, y, d = 0) => site(gateX + u, y, entrance + d);
    const archR = 2.881, shoulder = 3.072;
    for (const side of [-1, 1]) {
      for (const pos of [3.406, 6.706, 10.355]) {
        const x = side * pos;
        const h = pos < 4 ? 4.946 : pos > 9 ? 3.85 : 3.195;
        const w = pos < 4 ? .967 : .8;
        part(gate, x, (grade + h) / 2, 0, w, h - grade, w, brick);
        part(gate, x, .238, 0, w + .166, .676, w + .162, stone);
        part(gate, x, h - .15, 0, w + .248, .274, w + .229, stone);
        part(gate, x, h - .432, 0, w + .115, .092, w + .133, stone);
        if (pos < 4) {
          g.add(new THREE.SphereGeometry(.337, 10, 6), stone, gate(x, h + .212));
        } else part(gate, x, h + .138, 0, .424, .326, .418, amber);
      }
      const x = side * 5.09;
      part(gate, x, .251, 0, 2.419, .537, .505, stone);
      part(gate, x, 1.493, 0, 2.337, 1.944, .207, hedge);
      for (const y of [.15, .536, 2.47, 2.71]) frame.strut(gate(side * 7.1, y), gate(side * 10, y), .088);
      for (let i = 0; i <= 12; i++) {
        const u = side * (7.122 + .228 * i);
        frame.strut(gate(u, .144), gate(u, 2.725), .049);
      }
    }
    const fan = (a: number, r: number) => gate(r * Math.cos(a), shoulder + r * .801 * Math.sin(a));
    for (const r of [archR, archR - .213, .483]) {
      frame.chain(Array.from({ length: 25 }, (_, i) => fan(i * Math.PI / 24, r)), .074);
    }
    for (let i = 1; i < 16; i++) frame.strut(fan(i * Math.PI / 16, .483), fan(i * Math.PI / 16, archR - .212), .046);
    for (let i = -14; i <= 14; i++) {
      const u = i * archR / 14;
      frame.strut(gate(u, .136), gate(u, shoulder), i % 7 === 0 ? .103 : .048);
    }
    for (const y of [.149, .608, 2.721, shoulder]) frame.strut(gate(-archR, y), gate(archR, y), .082);
    for (const m of [frame, panes, quiet, warm, cool, reveal, zinc]) m.flush();
    return group();
  },
};
