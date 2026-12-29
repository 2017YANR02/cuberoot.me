import inscriptions from './space-shanghai-inscriptions.json';
import { rightToLeft, offset, type Finish, type YFrame, type YuKit } from './space-shanghai-yu-kit';

const signs = [-1, 1];

function chair(k: YuKit, p: YFrame, red = false) {
  const m = red ? 'wine' : 'ebony';
  k.panel(m, p, [0, .417, 0], [.494, .071, .463]);
  k.panel(red ? 'cedar' : 'wood', p, [0, .457, .009], [.431, .044, .395]);
  for (const s of signs) {
    k.beam(m, p(s * .203, .004, -.206), p(s * .202, .839, -.232), .044);
    k.beam(m, p(s * .205, .004, .195), p(s * .191, .393, .184), .043);
    k.beam(m, p(s * .201, .188, -.212), p(s * .199, .188, .19), .034);
  }
  k.line(m, [p(-.23, .851, -.225), p(0, .876, -.274), p(.23, .851, -.225)], .048);
  k.beam(m, p(0, .447, -.212), p(0, .869, -.26), .12, 4, .032);
}

function teapot(k: YuKit, p: YFrame, m: Finish) {
  k.post(m, p(0, 0, 0), .056, .066, 9, .084);
  k.post(m, p(0, .066, 0), .084, .055, 9, .052);
  k.post(m, p(0, .121, 0), .059, .018, 9, .024);
  k.ball('gold', p(0, .146, 0), [.013, .011, .013], 6, 3);
  k.line(m, [p(.062, .057, 0), p(.106, .077, 0), p(.139, .126, 0)], .027, 6);
  k.line(m, [p(-.051, .103, 0), p(-.107, .123, 0), p(-.117, .075, 0), p(-.058, .037, 0)], .019, 5);
}

function cup(k: YuKit, p: YFrame, x: number, z: number) {
  k.post('jade', p(x, 0, z), .058, .009, 8);
  k.post('plaster', p(x, .008, z), .023, .059, 8, .04);
  k.post('cedar', p(x, .067, z), .032, .002, 8);
}

function table(k: YuKit, f: YFrame, x: number, z: number, yaw: number, r = .498) {
  const p = offset(f, x, 0, z, yaw);
  k.post('wood', p(0, .713, 0), r - .018, .064, 16, r);
  k.post('lime', p(0, .777, 0), r - .069, .014, 16);
  for (const s of signs) {
    for (const t of signs) {
      k.line('ebony', [p(r * .514 * s, .003, r * .514 * t), p(r * .39 * s, .587, r * .39 * t),
        p(r * .462 * s, .72, r * .462 * t)], .062);
    }
    chair(k, offset(p, (r + .243) * s, 0, 0, s * Math.PI / 2));
  }
  const tray = offset(p, 0, .791, 0, -.18);
  k.panel('wood', tray, [0, .011, 0], [.455, .022, .272]);
  const top = offset(tray, 0, .022, 0);
  teapot(k, offset(top, -.034, 0, -.039, .54), 'jade');
  cup(k, top, .128, .049);
  cup(k, top, -.137, .069);
}

function bar(k: YuKit, f: YFrame) {
  const p = offset(f, 0, 0, .567, Math.PI);
  k.panel('wood', p, [0, .491, 0], [3.66, .982, .649]);
  k.panel('ebony', p, [0, .993, 0], [3.836, .099, .78]);
  k.panel('gold', p, [0, .121, .339], [3.61, .029, .029]);
  for (let i = -7; i <= 7; i++) {
    k.panel(i % 3 === 0 ? 'ebony' : 'jade', p, [i * .238, .545, .339], [.21, .788, .045]);
    k.panel('cedar', p, [i * .238 - .104, .545, .366], [.016, .784, .022]);
  }
  k.panel('amber', p, [0, .927, .363], [3.61, .021, .034]);
  const ledge = offset(p, .61, 1.042, 0, .142);
  k.panel('jade', ledge, [0, .014, 0], [.591, .028, .318]);
  teapot(k, offset(ledge, -.122, .028, 0), 'plaster');
  for (const s of signs) cup(k, offset(ledge, 0, .028, 0), .132, s * .074);

  // Bookshelf and crockery display seen through the open north doors.
  const shelf = offset(p, 0, 0, -1.612);
  k.panel('ebony', shelf, [0, 1.692, -.155], [3.843, 3.382, .071]);
  k.panel('wood', shelf, [0, .45, 0], [3.823, .9, .286]);
  // Stop the stiles below the upper shelf, clear of the inscription.
  const shelfTop = .92 + .522 * 3;
  for (const x of [-1.87, -.946, .032, .815, 1.87]) {
    k.panel('wood', shelf, [x, (.9 + shelfTop) / 2, .01], [.052, shelfTop - .9, .373]);
  }
  for (let j = 0; j <= 3; j++) {
    const h = .92 + .522 * j;
    k.panel('wood', shelf, [0, h, .032], [3.788, .057, .396]);
    if (j) k.panel('amber', shelf, [0, h - .044, .07], [3.576, .023, .026]);
    if (j === 3) continue;
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * .455;
      const m = (i * 3 + j) % 5;
      if (m === 0) teapot(k, offset(shelf, x, h + .029, .038, -.241), 'plaster');
      if (m === 1 || m === 2) {
        k.post(m === 2 ? 'jade' : 'lime', shelf(x, h + .029, .042), .083, .121, 8, .103);
        k.post(m === 2 ? 'jade' : 'lime', shelf(x, h + .15, .042), .103, .088, 8, .049);
        k.post('gold', shelf(x, h + .238, .042), .052, .024, 8);
      }
      if (m === 3) {
        k.beam('gold', shelf(x, h + .171, -.026), shelf(x, h + .171, .028), .286, 12);
        k.ball('plaster', shelf(x, h + .171, .03), [.131, .131, .021], 10, 4);
        k.ball('jade', shelf(x, h + .171, .049), [.04, .04, .004], 8, 3);
        k.panel('cedar', shelf, [x, h + .047, 0], [.172, .038, .116]);
      }
    }
  }
  k.sign(shelf, rightToLeft(inscriptions.yuFirst), [0, shelfTop + .304, .116], 2.917, .506, 'gold', 'black');
  for (const s of signs) {
    k.panel('ebony', shelf, [s * 1.418, 2.751, -.039], [.082, .316, .251]);
    k.panel('amber', shelf, [s * 1.633, 1.224, -.106], [.033, .337, .018]);
    const pendant = offset(p, s * 1.479, 0, -.07);
    k.beam('gold', pendant(0, 3.626, 0), pendant(0, 2.623, 0), .015);
    k.post('wood', pendant(0, 2.554, 0), .151, .075, 10, .033);
    k.post('light', pendant(0, 2.529, 0), .133, .029, 10);
  }
  for (const s of signs) {
    const pillar = offset(p, s * 1.985, 0, -.824);
    k.post('wine', pillar(0, 0, 0), .137, 3.624, 10);
    k.post('granite', pillar(0, 0, 0), .187, .179, 8, .166);
    k.post('gold', pillar(0, 2.995, 0), .141, .034, 10);
    k.lattice(pillar, [s * .451, 1.652, 0], .748, 2.617, 'diamond', 'wine', null);
    k.panel('wood', pillar, [s * .451, .174, 0], [.744, .346, .085]);
  }
  // A low celadon vase and flowering branch at the end of the counter.
  const vase = offset(p, 1.451, 1.042, -.058);
  k.post('jade', vase(0, 0, 0), .077, .168, 10, .126);
  k.post('jade', vase(0, .168, 0), .126, .139, 10, .056);
  for (const s of signs) {
    k.line('bark', [vase(0, .298, 0), vase(.021 * s, .507, .036), vase(s * .181, .703, 0)], .014);
    for (let j = 0; j < 5; j++) {
      k.ball(j % 3 ? 'pink' : 'flower', vase(s * (.065 + .028 * j), .56 + .034 * j, .021 * (j % 2)), [.042, .032, .035], 6, 3);
    }
  }
}

// Mounted ink landscapes. The recessed field is a fabric roll with two
// wooden battens. Draw the hills, distant sun and pine as layers on the silk.
function scroll(k: YuKit, p: YFrame, variant: number) {
  k.panel('wood', p, [0, 0, 0], [.727, 1.444, .041]);
  k.panel('lime', p, [0, 0, .023], [.678, 1.385, .017]);
  for (const s of signs) {
    k.beam('ebony', p(-.399, s * .708, 0), p(.399, s * .708, 0), .052, 8);
    k.ball('gold', p(s * .401, -.708, 0), [.028, .028, .028], 6, 3);
  }
  k.ball('red', p(.153 * variant, .414, .033), [.064, .064, .004], 10, 4);
  for (let j = 0; j < 3; j++) {
    const h = .108 - j * .203;
    const peak = (i: number) => h + .087 * Math.sin(i * 1.706 + j) + .072 * Math.cos(i * .428 + variant);
    const z = .034 + .0015 * j;
    for (let i = 0; i < 16; i++) {
      const x = (i - 8) * .036;
      k.quad(j === 0 ? 'stone' : j === 1 ? 'granite' : 'jade',
        p(x, peak(i), z), p(x + .036, peak(i + 1), z), p(x + .036, -.509, z), p(x, -.509, z));
    }
  }
  k.line('black', [p(-.181, -.51, .042), p(-.214, -.229, .042),
    p(-.12, -.025, .042), p(-.161, .19, .042)], .011);
  for (let i = 0; i < 5; i++) {
    const x = -.163 + .064 * Math.sin(i * 2.146);
    k.ball('pine', p(x, .18 - i * .092, .041), [.077, .034, .003], 6, 3);
  }
  k.panel('wine', p, [.23, -.588, .033], [.048, .079, .009]);
}

function salon(k: YuKit, f: YFrame, up: YFrame) {
  // Inlaid granite seams continue from the landing to the counter.
  for (let i = -4; i <= 4; i++) k.panel('paving', f, [.779 * i, .001, -.175], [.009, .003, 7.08]);
  for (let i = -4; i <= 4; i++) k.panel('paving', f, [0, .0016, .78 * i - .184], [6.76, .004, .011]);
  k.panel('granite', f, [0, .003, -3.757], [2.58, .007, .119]);
  for (const z of [-2.77, 2.921]) k.panel('wood', f, [0, 3.401, z], [6.762, .193, .166]);
  for (const s of signs) {
    k.panel('ebony', f, [s * 1.167, 3.376, -.143], [.125, .189, 7.08]);
    k.panel('amber', f, [s * 1.17, 3.279, -.142], [.037, .024, 6.781]);
    scroll(k, offset(f, s * .825, 1.677, 2.383), s);
    scroll(k, offset(up, -.043, 1.505, 6.811 + s * 1.25, -Math.PI / 2), s);
    // Thin gilded frames flank the back of the bar, facing the tea hall.
    k.panel('gold', f, [s * 1.603, 1.665, 2.369], [.022, 3.203, .019]);
    const screen = offset(up, s * 2.132, 0, 1.441);
    k.lattice(screen, [0, 1.235, 0], 1.365, 2.447, 'ice', 'wood', null);
    k.panel('ebony', screen, [0, .109, 0], [1.422, .214, .216]);
    k.panel('lime', screen, [0, 1.272, -.061], [.803, 1.571, .034]);
    scroll(k, offset(screen, 0, 1.263, -.095, Math.PI), -s);
  }
}

function stairs(k: YuKit, f: YFrame, h: number) {
  const n = 12, riser = h / (2 * n), tread = 3.42 / n;
  const mid = h / 2;
  k.panel('wood', f, [-2.42, mid - .082, 7.485], [2.42, .164, 1.33]);
  for (const x of [-3.504, -1.334]) k.post('ebony', f(x, 0, 8.037), .089, mid - .08, 8);
  for (let i = 0; i < n; i++) {
    const z = 3.4 + tread * (i + .5);
    for (const s of signs) {
      const x = -2.42 + s * .605;
      const y = s < 0 ? riser * (i + 1) : h - riser * i;
      k.panel('wood', f, [x, y - riser * .5, z], [1.206, riser, tread]);
      k.panel('cedar', f, [x, y - .017, z + s * tread / 2], [1.199, .034, .036]);
      if (i % 2 === 0) {
        const u = x + s * .546;
        k.post('ebony', f(u, y, z), .029, .887, 6);
        k.post('ebony', f(x - s * .546, y, z), .029, .887, 6);
      }
    }
  }
  for (const s of signs) {
    const a = s < 0 ? riser : h;
    for (const t of signs) {
      const x = -2.42 + s * .605 + t * .546;
      k.beam('ebony', f(x, a + .876, 3.538), f(x, (s < 0 ? mid : mid + riser) + .876, 6.684), .071, 8);
      k.beam('ebony', f(x, a - .164, 3.4), f(x, (s < 0 ? mid : mid + riser) - .164, 6.82), .106, 4, .169);
    }
  }
  k.rail(f, [-3.538, 8.029], [-1.302, 8.029], mid, .89, 'wood');
  k.rail(f, [-3.572, 3.327], [-2.432, 3.327], h, .945, 'ebony');
  k.rail(f, [-1.146, 3.473], [-1.146, 8.218], h, .945, 'ebony');
  k.rail(f, [-1.146, 8.218], [-3.635, 8.218], h, .945, 'ebony');
}

function teaService(k: YuKit, p: YFrame) {
  // A long upper-room table, pale runner, pairs of red chairs, individual
  // pots and a pair of hanging cascades of green leaf-shaped glass.
  k.panel('wood', p, [0, .752, 0], [1.2, .102, 4.75]);
  k.panel('lime', p, [0, .807, 0], [.356, .009, 4.762]);
  for (const s of signs) {
    k.panel('lime', p, [0, .677, s * 2.379], [.356, .262, .011]);
    for (const t of signs) k.panel('ebony', p, [s * .496, .364, t * 2.2], [.097, .724, .114]);
    for (let i = -2; i <= 2; i++) {
      chair(k, offset(p, s * .89, 0, .878 * i, s * Math.PI / 2), true);
      const tray = offset(p, s * .386, .803, .878 * i, s * Math.PI / 2);
      k.panel('jade', tray, [0, .007, 0], [.45, .014, .272]);
      teapot(k, offset(tray, -.117, .014, 0), 'wine');
      cup(k, offset(tray, 0, .014, 0), .107, -.017);
    }
    k.panel('gold', p, [s * .17, 2.562, 0], [.153, .082, 4.637]);
    k.panel('light', p, [s * .17, 2.514, 0], [.085, .026, 4.406]);
    for (let j = 0; j < 31; j++) {
      const z = (j - 15) * .14, x = s * (.149 + .057 * Math.sin(j * 1.59));
      const h = 2.243 - .317 * (1 - Math.abs(z) / 2.1) - .093 * Math.cos(j * 2.39);
      k.beam('gold', p(x, 2.553, z), p(x, h, z), .009);
      for (let i = 0; i < 3; i++) {
        const y = h + (2.5 - h) * i / 3;
        k.ball(i === 1 && j % 3 === 2 ? 'lotus' : 'jade', p(x, y, z), [.046, .09, .044], 6, 4);
      }
    }
  }
  for (const z of [-1.77, 0, 1.77]) k.panel('ebony', p, [0, 2.698, z], [4.884, .199, .171]);
}

export function teaRooms(k: YuKit, f: YFrame, upper: number) {
  bar(k, f);
  stairs(k, f, upper);
  const up = offset(f, 0, upper, 0);
  salon(k, f, up);
  for (const s of signs) {
    for (const z of [-.926, .926]) table(k, f, s * 4.702, z, s * .112, .418);
    table(k, f, s * 2.376, -2.424, Math.PI / 2, .399);
    table(k, up, s * 4.809, 0, s * Math.PI / 4, .613);
    table(k, up, s * 2.138, -2.485, 0, .403);
    for (const y of [0, upper]) {
      const p = offset(f, s * 4.505, y, 0);
      k.beam('gold', p(0, y ? 3.833 : 3.62, 0), p(0, 2.219, 0), .018);
      k.lantern(p(0, 2.035, 0), .164, .403, 'silk');
      k.post('wine', f(s * 3.347, y, 2.144), .128, y ? 2.381 : 3.62, 10);
    }
  }
  table(k, f, 1.836, 5.081, .036);
  table(k, f, 1.836, 7.858, .036);
  table(k, f, -2.314, 9.13, 0, .417);
  table(k, up, -2.359, 9.152, 0, .397);
  teaService(k, offset(up, 1.347, 0, 6.811));
  k.panel('wood', up, [-.13, 1.362, 6.785], [.136, 2.718, 4.803]);
  k.panel('ebony', up, [0, 2.262, 3.665], [7.587, .188, .163]);
  k.beam('gold', up(0, 4.821, -.166), up(0, 2.51, -.166), .024);
  k.lantern(up(0, 2.236, -.166), .304, .624, 'silk');
}
