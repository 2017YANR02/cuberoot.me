import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { type Interior, type Mat, elevation, sill } from './space-shanghai-council-explore-kit';

// Low relief in the four lobes, with a circular void like the latticework
// of a Suzhou garden window. The mould, ribbon and support are separate.
export function blossom(k: Interior, x: number, y: number, z: number, mat: Mat, large = false) {
  const { m, disc, slab } = k;
  const r = large ? .143 : .082;
  const outside: Plan = [], centre: Plan = [];
  for (let j = 0; j < 24; j++) {
    const t = j * pi / 12;
    const lobe = r * (.82 + .18 * Math.cos(4 * t));
    outside.push([x + lobe * Math.cos(t), z + lobe * Math.sin(t)]);
    if (j % 3 === 0) centre.push([x + r * .269 * Math.cos(t), z + r * .269 * Math.sin(t)]);
  }
  disc(m.gold, x, y + .004, z, r * 1.09, .009, r * 1.09, 1, 14);
  slab(mat, outside, y + .008, large ? .101 : .067, [centre]);
  disc(m.tea, x, y + .03, z, r * .224, .041, r * .224, 1, 8);
  for (const s of both) for (const t of both) {
    const a = x + s * r * .372, b = z + t * r * .372;
    disc(m.satin, a, y + (large ? .112 : .078), b, r * .061, .009, r * .061, 1, 6);
  }
}

function rawBlock(k: Interior, x: number, y: number, z: number, w: number, h: number, d: number) {
  // Leave the bearing surfaces horizontal. A single continuous displacement
  // on coincident edges gives rough split sides without opening the seams.
  const stone = new THREE.BoxGeometry(w, h, d, 13, 5, 5);
  const p = stone.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), q = p.getZ(i);
    const f = Math.sin(23 * u + 11 * v + 6 * q) * Math.sin(13.6 * q + 29.7 * v - 5 * u);
    const flare = .953 + .029 * f + .036 * v / h;
    p.setXYZ(i, u * flare, v, q * flare + .074 * f + .023 * Math.sin(6 * u + 5 * v));
  }
  stone.computeVertexNormals();
  k.add(k.m.shale, stone, x, y, z);
}

// A slender branch and folded leaves. Vary the reach and elevation at
// each node, keeping the trunk rooted inside its marble-lined planting bed.
function sapling(k: Interior, x: number, z: number, h: number, phase: number) {
  const { m, add, trim, rod, disc } = k;
  const xyz: number[] = [], uv: number[] = [];
  const blade = (p: Vec3, angle: number, len: number, inclination: number) => {
    const s = Math.sin(angle), c = Math.cos(angle);
    const at = (t: number, r: number, y: number): Vec3 =>
      [p[0] + len * (t * c - r * s), p[1] + len * (y + t * inclination), p[2] + len * (t * s + r * c)];
    const a = at(.36, -.137, .068), b = at(.49, 0, .109), c1 = at(.37, .142, .037);
    const tip = at(1, 0, -.074);
    xyz.push(...p, ...b, ...a, ...a, ...b, ...tip, ...p, ...c1, ...b, ...b, ...c1, ...tip);
    for (let i = 0; i < 12; i++) uv.push(1, 0);
  };
  trim(m.shell, x, .137, z, .908, .283, .873);
  trim(m.wenge, x, .281, z, .733, .022, .7);
  for (let i = 0; i < 18; i++) {
    const t = i * 2.39, r = .071 + .0184 * (i % 13);
    k.ball(i % 3 ? m.smoke : m.shale, x + r * Math.cos(t), .297, z + r * Math.sin(t), .087, .039, .061, 6);
  }
  const trunk: Vec3[] = [[x, .236, z], [x - .074, h * .278, z - .042],
    [x + .058, h * .437, z + .013], [x + .104, h * .653, z - .049],
    [x - .041, h * .781, z + .048], [x + .064, h, z + .104]];
  for (let i = 1; i < trunk.length; i++) {
    rod(m.walnut, trunk[i - 1], trunk[i], .061 - .0095 * i);
    if (i === 1) continue;
    for (let t = 0; t < 3; t++) {
      const a = phase + t * 2.094 + i * 2.381;
      const r = .515 + .136 * Math.sin(7 * a) - .058 * (i - 2);
      const [u, y, v] = trunk[i];
      const joint: Vec3 = [u + r * Math.sin(a) * .37, y + .148, v + r * Math.cos(a) * .37];
      const end: Vec3 = [u + r * Math.sin(a), y + .283 + .106 * Math.sin(3.71 * a), v + r * Math.cos(a)];
      rod(m.walnut, trunk[i], joint, .016);
      rod(m.walnut, joint, end, .009, .009, false);
      for (let j = 1; j <= 6; j++) {
        const t0 = j / 6;
        const root: Vec3 = [joint[0] + t0 * (end[0] - joint[0]), joint[1] + t0 * (end[1] - joint[1]),
          joint[2] + t0 * (end[2] - joint[2])];
        const az = pi / 2 - a + (j % 2 ? .85 : -.96);
        const fork: Vec3 = [root[0] + .125 * Math.cos(az), root[1] + .083, root[2] + .125 * Math.sin(az)];
        rod(m.walnut, root, fork, .005, .005, false);
        for (let n = -1; n <= 1; n++) blade(fork, az + n * 1.067, .116 + .031 * Math.cos(j + a), .19 + .223 * n);
      }
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  leaves.computeVertexNormals();
  m.olive.side = THREE.DoubleSide;
  add(m.olive, leaves);
  disc(m.walnut, x, .287, z, .08, .017);
}

// Wuzhi Design suspended a Taihu stone at the turn towards the dining
// room. Three pierced openings retain changing silhouettes as one walks
// around it. The two cables terminate in the actual overhanging slab.
function scholarStone(k: Interior) {
  const { m, trim, place, add, disc } = k;
  place(9.326, 0, -8.855, .738, () => {
    trim(m.wenge, 0, 3.403, 0, 1.96, .275, 1.186);
    trim(m.gold, 0, 3.274, 0, 1.982, .026, 1.201);
    trim(m.wenge, 0, 3.239, 0, 1.921, .065, 1.147);
    const edge = [
      [-.53, -.589], [-.394, -.667], [-.187, -.583], [-.053, -.61], [.128, -.531],
      [.185, -.367], [.348, -.334], [.394, -.151], [.608, .058], [.572, .297],
      [.46, .413], [.347, .328], [.219, .462], [.16, .336], [.107, .407],
      [-.039, .624], [-.271, .682], [-.382, .527], [-.352, .346], [-.521, .208],
      [-.614, -.023], [-.486, -.148], [-.337, -.239], [-.453, -.305], [-.618, -.483],
    ];
    const outline = new THREE.Shape(edge.map(([u, v]) => new THREE.Vector2(u, v)));
    for (const [u, v, w, h] of [[-.211, .254, .09, .183], [.247, .089, .154, .099], [-.087, -.226, .156, .113]]) {
      const hole = new THREE.Path();
      for (let j = 0; j < 11; j++) {
        const a = -j * 2 * pi / 11;
        const r = 1 + .134 * Math.sin(3 * a + u * 28);
        const x = u + w * r * Math.cos(a), y = v + h * r * Math.sin(a);
        if (!j) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      hole.closePath();
      outline.holes.push(hole);
    }
    const rock = new THREE.ExtrudeGeometry(outline, {
      depth: .309, bevelEnabled: true, bevelSegments: 2, bevelSize: .024, bevelThickness: .052, steps: 2,
    }).translate(0, 0, -.1545);
    const p = rock.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const f = Math.sin(9.83 * x + 8.2 * y) * Math.cos(13.92 * y - 9.46 * x);
      p.setXYZ(i, x + .021 * Math.sin(12.3 * z + 7 * y), y + .038 * z, z * (1 + .332 * f) + .053 * f);
    }
    rock.computeVertexNormals();
    add(m.shale, rock, 0, 1.552, 0);
    for (const [x, bottom] of [[-.214, 2.18], [.439, 1.906]]) {
      disc(m.ink, x, (bottom + 3.22) * .5, 0, .006, 3.22 - bottom, .006, 1, 6);
      disc(m.gold, x, 3.187, 0, .04, .047);
    }
    trim(m.wenge, 0, .104, 0, 1.62, .217, .916);
    trim(m.shell, 0, .252, 0, 1.761, .082, .987);
    trim(m.ink, 0, .295, 0, 1.446, .015, .681);
  });
}

// The designer describes delicately carved jade on a white marble wall.
// The two low-relief surrounds echo the shop's garden-window moulds.
function entrancePanel(k: Interior) {
  const { m, add, board, trim, label, fillet } = k;
  board(m.shell, 0, 1.642, -.005, 3.568, 3.287, .114, .481);
  for (const s of both) {
    trim(m.gold, s * 1.78, 1.632, .067, .022, 3.274, .049);
    for (const r of [.199, .26]) {
      const jade = r < .21;
      const line = new THREE.TorusGeometry(r, jade ? .009 : .019, 5, 32);
      const p = line.getAttribute('position');
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j), y = p.getY(j), a = Math.atan2(y, x);
        const scale = 1 + .172 * Math.cos(4 * a) - .035 * Math.cos(8 * a);
        p.setXYZ(j, x * scale, y * scale, p.getZ(j));
      }
      line.computeVertexNormals();
      add(jade ? m.jade : m.shell, line, 1.049 * s, 1.791, .055);
    }
  }
  trim(m.wenge, 0, 1.791, .099, .772, .751, .099);
  trim(m.glow, 0, 1.791, .147, .68, .662, .035);
  label(m.ink, '瑭所', 0, 1.791, .169, .374, .176);
  trim(m.wenge, 0, .186, .28, 2.648, .384, .475);
  fillet(m.linen, 0, .411, .292, 2.602, .102, .481, .056);
}

function lightCase(k: Interior) {
  const { m, trim, pane, place, disc, rod, fillet } = k;
  // The old stepped window display stays in situ. Support the paper sign
  // on a slim frame and close the exposed cabinet backs behind its trays.
  const sign = 4.724 - .959;
  const top = (2.456 + .372 - sill) * elevation;
  for (const s of both) {
    trim(m.ink, sign + s * .188, (top + 2.982) * .5, -.711, .014, 3.012 - top, .019);
    trim(m.gold, sign + s * .188, top - .016, -.711, .021, .071, .023);
  }
  trim(m.wenge, 4.724, .459, -2.373, 2.631, .924, .071);
  trim(m.walnut, 4.724, .218, -1.984, 2.676, .444, .726);
  // Suspended, vitrined counter on a raw split stone. Its illuminated
  // returns frame the transition from the entry to the book gallery.
  place(5.29, 0, -4.441, 0, () => {
    fillet(m.wenge, 0, .059, 0, 3.484, .123, 1.136, .064);
    rawBlock(k, 0, .428, 0, 3.35, .672, 1.06);
    trim(m.wenge, 0, .834, 0, 3.799, .194, 1.307);
    trim(m.gold, 0, .753, 0, 3.814, .025, 1.321);
    trim(m.shell, 0, .946, 0, 3.845, .054, 1.351);
    trim(m.wenge, 0, .987, 0, 3.675, .032, 1.202);
    for (let j = 0; j < 3; j++) {
      const u = (j - 1) * 1.198;
      const h = .346 + .053 * (j % 2);
      const y = 1.002 + h * .5;
      pane(u, y, .591, 1.179, h);
      pane(u, y, -.551, 1.179, h);
      pane(u, y + h * .5, .02, 1.179, 1.142, true);
      for (const s of both) {
        place(u + s * .59, 0, .02, pi / 2, () => pane(0, y, 0, 1.142, h));
        trim(m.gold, u, y + h * .5, .02 + s * .572, 1.187, .014, .017);
        trim(m.ink, u + s * .584, y, .591, .015, h + .012, .022);
      }
      for (const s of both) {
        const cx = u + .264 * s;
        const body = [m.satin, m.jade, m.ochre][(j + (s < 0 ? 0 : 1)) % 3];
        disc(m.smoke, cx, 1.034, .057, .181, .064, .181, 1, 12);
        blossom(k, cx, 1.066, .057, body, true);
        trim(m.walnut, cx, 1.021, .379, .248, .036, .112);
        trim(m.linen, cx, 1.052, .392, .192, .012, .103, .235);
        trim(m.wenge, cx, 1.059, .411, .117, .005, .009, .235);
      }
    }
    for (const s of both) for (const t of both) {
      const u = s * 1.636, v = t * .415;
      rod(m.ink, [u, 2.686, v], [u, 3.564, v], .019, .018, false);
      disc(m.gold, u, 3.519, v, .037, .031);
    }
    trim(m.wenge, 0, 2.582, 0, 4.078, .268, 1.549);
    trim(m.gold, 0, 2.466, 0, 4.09, .018, 1.562);
    trim(m.wenge, 0, 2.412, 0, 3.991, .079, 1.47);
    for (const sign of both) {
      trim(m.wick, 0, 2.366, sign * .619, 3.632, .019, .046);
      trim(m.wick, sign * 1.835, 2.366, 0, .045, .019, 1.272);
    }
  });
  place(10.539, 0, -4.648, pi / 2, () => entrancePanel(k));
}

function gallery(k: Interior) {
  const { m, trim, board, place, fillet, disc, turn, rod } = k;
  place(2.865, 0, -7.675, -pi / 2, () => {
    board(m.wenge, 0, 1.655, .057, 4.614, 3.323, .179);
    for (const u of [-2.242, -.752, .752, 2.242]) trim(m.walnut, u, 1.911, .279, .065, 2.242, .415);
    for (const y of [.796, 1.312, 1.925, 2.509]) {
      trim(m.walnut, 0, y, .316, 4.506, .057, .451);
      trim(m.gold, 0, y - .011, .547, 4.529, .019, .021);
      if (y > 1) trim(m.glow, 0, y - .038, .456, 4.42, .022, .033);
    }
    trim(m.wenge, 0, .741, .524, 4.65, .105, .876);
    for (const u of [-2.15, -.392, .392, 2.15]) {
      trim(m.wenge, u, .358, .725, .084, .721, .102);
      trim(m.gold, u, .026, .725, .087, .059, .106);
    }
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 1.479;
      for (let level = 0; level < 2; level++) {
        const y = level ? 1.957 : 1.343;
        for (const s of [-1, 0, 1]) {
          const u = x + s * .409;
          const h = .184 + .129 * ((j + level + s + 1) % 2);
          const body = [m.ink, m.walnut, m.linen][(level + j) % 3];
          trim(body, u, y + h / 2, .332, .317, h, .238);
          trim(body === m.linen ? m.wenge : m.gold, u, y + h - .019, .333, .327, .017, .247);
          trim(body === m.linen ? m.tea : m.gold, u, y + h / 2, .453, .045, .089, .013);
        }
      }
      const h = .056, u = x + .146;
      for (let i = 0; i < 3; i++) {
        place(u - .046 * i, .795 + i * h, .709, (1 - i) * .121, () => {
          const cover = i % 2 ? m.walnut : m.ink;
          trim(m.linen, 0, .027, 0, .429, .044, .277);
          trim(cover, 0, .027, .14, .433, .048, .017);
          for (const v of [.003, .052]) trim(cover, 0, v, 0, .45, .007, .296);
          for (const u of [-.016, .093, .16]) trim(m.gold, u, .027, .151, .012, .048, .007);
        });
      }
    }
    trim(m.wenge, 0, 2.94, .289, 4.61, .811, .472);
    for (const u of [-1.919, .744]) {
      turn(m.jade, u, .823, .386, [[.066, 0], [.118, .038], [.127, .148], [.053, .228],
        [.047, .297], [.058, .313], [.046, .318]], 1, 14);
      disc(m.ink, u, 1.117, .386, .046, .008);
      for (const s of both) rod(m.walnut, [u, 1.117, .386], [u + s * .19, 1.288, .327], .008);
    }
    fillet(m.shell, -1.912, .809, .711, .514, .03, .273, .044, 3);
  });
  // Warm return into the dining room. A residual nib supports both the
  // gallery and a broad bay of folded linen panels on the opposite side.
  for (const x of [3.636, 9.667]) {
    trim(m.wenge, x, 1.713, -10.132, 1.702, 3.436, .314);
    trim(m.gold, x, 2.48, -9.969, 1.662, .019, .023);
  }
  trim(m.wenge, 6.671, 3.231, -10.132, 7.917, .606, .319);
  trim(m.gold, 6.671, 2.952, -10.132, 7.912, .037, .336);
  for (const x of [4.577, 8.733]) {
    disc(m.walnut, x, 1.48, -10.132, .137, 2.97);
    disc(m.gold, x, .055, -10.132, .153, .118);
    disc(m.gold, x, 2.846, -10.132, .147, .059);
  }
}

export function teaGallery(k: Interior) {
  lightCase(k);
  sapling(k, 9.693, -2.097, 2.415, .74);
  scholarStone(k);
  gallery(k);
  sapling(k, 6.537, -15.668, 2.333, .43);
  for (const [x, z] of [[7.768, -3.313], [8.146, -6.977], [4.281, -6.77],
    [4.281, -8.631], [7.167, -9.121], [6.504, -14.884]]) k.down(x, 3.529, z);
}
