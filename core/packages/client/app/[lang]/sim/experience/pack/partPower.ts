import * as T from 'three';
import { drawBrand } from './brand';
import { block, decal, group, mesh, plate, plastic, rectangle, tube, wall } from './forms';
import { arc, clearResin, collar, css, cylinder, printSurface, steel, turn, white, type PartModel } from './partGeometry';

function plug(g: T.Group, body: T.Material, metal: T.Material, dark: T.Material, x: number, z: number, a: boolean) {
  const size = a ? .268 : .18;
  const tip = group(g, a ? 'usb-a' : 'usb-c', x, 0, z);
  block(tip, body, size, .123, .269, 0, 0, 0, .026);
  for (let i = 0; i < 3; i++) cylinder(tip, body, .05 - i * .005, .043, 0, 0, -.138 - i * .04).rotation.x = Math.PI / 2;
  if (a) {
    const insert = plastic(0xeeeeed);
    block(tip, insert, .188, .031, .19, 0, -.016, .214);
    block(tip, dark, .195, .052, .021, 0, .007, .144);
    for (const sign of [-1, 1]) {
      block(tip, metal, .208, .007, .202, 0, .035 * sign, .234, .003);
      block(tip, metal, .008, .072, .204, .101 * sign, 0, .234);
      block(tip, dark, .042, .002, .037, sign * .055, .039, .252);
    }
  } else {
    block(tip, metal, .151, .048, .147, 0, 0, .196, .022);
    block(tip, dark, .135, .029, .018, 0, 0, .261, .009);
    block(tip, metal, .105, .009, .012, 0, 0, .265, .004);
  }
}

export function cable({ g, part }: PartModel) {
  const mat = plastic(part.color ?? white, .54), metal = steel(), black = plastic(0x2a2931);
  const points = [[-.178, 0, .141], [-.182, 0, -.088], [-.247, 0, -.419]];
  // A continuous folded lead joins the strain reliefs. A paper tie cinches the bundle.
  for (let i = 0; i <= 56; i++) {
    const a = i * arc / 28 + Math.PI;
    points.push([.447 * Math.cos(a), .129 * (i / 56 - .5), -.13 + .531 * Math.sin(a)]);
  }
  points.push([-.369, .073, -.536], [.057, .108, -.554], [.182, .032, -.264], [.182, 0, .141]);
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  mesh(g, new T.TubeGeometry(curve, 155, .024, 8, false), mat, 0, 0, 0);
  plug(g, mat, metal, black, -.178, .37, true);
  plug(g, mat, metal, black, .182, .37, false);
  const tie = collar(g, plastic(0xe2e3e2), .077, .067, .105, .447, 0, -.13);
  tie.rotation.x = Math.PI / 2;
}

export function power({ g, part, choice }: PartModel) {
  const metal = steel();
  if (part.kind === 'battery') {
    turn(g, metal, [[0, -.031], [.154, -.031], [.166, -.028], [.17, -.021], [.17, .017],
      [.166, .021], [.151, .021], [.149, .03], [0, .03]], 0, 0, 0, 46);
    collar(g, plastic(0x26252c), .162, .149, .007, 0, .023);
    const mark = printSurface(256, 256, c => {
      c.fillStyle = '#3e4045'; c.textAlign = 'center';
      c.font = '42px sans-serif'; c.fillText('+', 128, 100);
      if (part.print) { c.font = '600 29px sans-serif'; c.fillText(part.print, 128, 159, 207); }
    });
    decal(g, mark, .282, .282, 0, .031, 0);
    return;
  }
  const pad = plastic(part.color ?? white, .4);
  const black = plastic(0x28282b);
  if (choice.product.id === '222-gan251-ui' && part.kind === 'charger') {
    // The contactless charger is a dome with a triangular depression, not
    // the pogo-pin dock supplied with GAN's larger smart cubes.
    const dome = turn(g, pad, [
      [0, 0], [.481, 0], [.494, .008], [.496, .026], [.486, .133], [.458, .215],
      [.424, .294], [.368, .357], [.301, .41], [.231, .449], [.193, .454], [.012, .231], [0, .229],
    ], 0, 0, 0, 60);
    const pos = dome.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i), a = Math.atan2(x, z);
      const groove = Math.max(0, 1 - Math.abs(Math.hypot(x, z) - .212) / .181);
      if (y > .26) pos.setY(i, y - groove * (.047 + .045 * Math.cos(3 * a)));
    }
    dome.geometry.computeVertexNormals();
    block(g, black, .168, .062, .016, 0, .084, .494, .008);
    block(g, metal, .128, .011, .012, 0, .084, .499);
    collar(g, plastic(0x62656c, .73), .452, .416, .012, 0, -.003);
  } else if (part.kind === 'adapter') {
    block(g, pad, .315, .154, .438, 0, 0, 0, .043);
    block(g, metal, .152, .053, .156, 0, 0, -.261, .02);
    block(g, black, .174, .051, .015, 0, 0, .218, .006);
  } else {
    plate(g, pad, rectangle(1.074, 1.074, .128), .156, .074, .018);
    wall(g, pad, 1.11, .147, .029, () => .12, () => .236);
    block(g, black, .168, .058, .02, 0, .073, -.548, .009);
    block(g, metal, .134, .012, .02, 0, .072, -.551);
    const gold = plastic(0xe2ad52, .26, .61), rubber = plastic(0x787875, .72);
    for (const sign of [-1, 1]) {
      cylinder(g, gold, .021, .047, .079 * sign, .168, 0);
      block(g, rubber, .776, .018, .051, 0, 0, .394 * sign, .008);
    }
    const band = printSurface(384, 150, c => drawBrand(c, choice, 36, 0, 312, 150, '#777878'));
    decal(g, band, .318, .124, 0, .154, .323);
  }
}

function band({ g, part }: PartModel) {
  const mat = plastic(part.color ?? 0x224796, .54);
  const accent = plastic(part.accent ?? 0x1cbd78, .54);
  for (const [i, body] of [mat, accent].entries()) {
    const profile = [[.476, -.116], [.494, -.116], [.5, -.11], [.5, .11], [.494, .116], [.476, .116],
      [.471, .11], [.471, -.11], [.476, -.116]].map(([r, y]) => new T.Vector2(r, y));
    const strip = new T.LatheGeometry(profile, 48, i * Math.PI - .34, Math.PI);
    mesh(g, strip, body, 0, 0, 0);
  }
  const ink = printSurface(512, 88, c => {
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 55px Arial, sans-serif';
    c.fillText(part.print === 'band' ? 'ZEPHYR' : part.print ?? '', 256, 65, 467);
  });
  mesh(g, new T.CylinderGeometry(.501, .501, .107, 32, 1, true, -.177, 1.201), ink, 0, 0, 0);
}

// A square of interlaced red cord, worn diagonally. Alternate over and under
// at each crossing rather than drawing the knot on a solid plate.
function chineseKnot({ g, part }: PartModel) {
  const red = plastic(part.color ?? 0xc4151b, .52);
  const dark = plastic(0xa9080a, .49);
  const braid = group(g, 'knot');
  braid.rotation.y = Math.PI / 4;
  const step = .041;
  for (const along of [0, 1]) {
    const strip = group(braid, 'cord');
    strip.rotation.y = along * Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const z = (i - 2.5) * step;
      const sign = i % 2 === 0 ? 1 : -1;
      const points = Array.from({ length: 6 }, (_, j) =>
        [(j - 2.5) * step, sign * (j % 2 ? -.018 : .018), z]);
      tube(strip, red, [[-.139, 0, z], ...points, [.139, 0, z]], .0177);
      if (i % 2 !== 0) continue;
      for (const side of [-1, 1]) {
        const outer = (i === 2 ? .218 : .196) * side;
        tube(strip, red, [[.139 * side, 0, z], [outer, 0, z - .011], [outer + side * .016, 0, z + step / 2],
          [outer, 0, z + step + .011], [.139 * side, 0, z + step]], .0177);
      }
    }
  }
  tube(g, red, [[-.011, 0, -.152], [-.037, .003, -.31], [-.054, 0, -.511],
    [0, .009, -.592], [.058, 0, -.519], [.036, -.004, -.328], [.011, 0, -.152]], .012);
  cylinder(g, dark, .04, .083, 0, 0, .202).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    collar(g, red, .049, .034, .009, 0, 0, .167 + .01 * i, 16).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 35; i++) {
    const a = i * 2.39996, x = .032 * Math.cos(a), y = .025 * Math.sin(a);
    const end = .732 + .039 * Math.cos(8 * a);
    const path = new T.CatmullRomCurve3([
      new T.Vector3(x, y, .22), new T.Vector3(x * 1.58, y, .306),
      new T.Vector3(x * 2.3 + .012, y * .921, .556), new T.Vector3(x * 3.72, y, end),
    ]);
    mesh(g, new T.TubeGeometry(path, 11, .0054, 5, false), i % 4 === 0 ? dark : red, 0, 0, 0);
  }
}

function emeraldFob({ g }: PartModel) {
  const acrylic = clearResin(0xc9edf1, .246, .85, 1.36);
  const green = plastic(0x187769, .38), gold = plastic(0xd5be71, .447, .166);
  const metal = steel();
  cylinder(g, acrylic, .416, .037, 0, 0, 0, 52);
  collar(g, acrylic, .423, .391, .046, 0, 0, 0, 52);
  cylinder(g, green, .378, .012, 0, 0, 0, 52);
  const face = printSurface(512, 512, c => {
    const gradient = c.createLinearGradient(0, 0, 290, 511);
    gradient.addColorStop(0, '#56cbbd'); gradient.addColorStop(1, '#1a9188');
    for (let i = 0; i < 9; i++) {
      c.save(); c.translate(256 + (i % 3 - 1) * 139, 256 + (Math.floor(i / 3) - 1) * 139);
      c.beginPath(); c.arc(0, 0, 59, 0, arc); c.fillStyle = gradient; c.fill();
      c.fillStyle = '#e8d69a';
      c.beginPath(); c.moveTo(-8, 0); c.lineTo(0, -47); c.lineTo(8, 0); c.fill();
      c.beginPath(); c.arc(0, 0, 8, 0, arc); c.fill();
      c.restore();
    }
  });
  decal(g, face, .748, .748, 0, .007, 0);
  for (const x of [-.104, .104]) for (const z of [-.104, .104]) cylinder(g, gold, .026, .009, x, .007, z, 14);
  collar(g, acrylic, .054, .021, .043, 0, 0, -.437);
  collar(g, metal, .174, .151, .019, 0, 0, -.693);
  for (let i = 0; i < 2; i++) {
    const link = mesh(g, new T.TorusGeometry(.037, .009, 6, 16), metal, 0, 0, -.468 - i * .048);
    if (i) link.rotation.x = Math.PI / 2;
  }
}

export function keepsake(model: PartModel) {
  const { g, part, spec, choice } = model;
  if (part.print === 'band') return band(model);
  if (part.print === 'Chinese knot') return chineseKnot(model);
  if (choice.product.id === 'clock-qiyi' && part.print === 'keychain') return emeraldFob(model);
  const hue = part.color ?? spec.base, mat = plastic(hue, .32), metal = steel();
  if (part.kind === 'strap') {
    const cord = plastic(hue, .67);
    tube(g, cord, [[0, 0, .37], [-.081, 0, .251], [-.193, 0, -.374],
      [0, 0, -.552], [.193, 0, -.374], [.081, 0, .251], [0, 0, .37]], .035);
    block(g, mat, .121, .083, .116, 0, 0, .364, .019);
    collar(g, metal, .078, .063, .019, 0, 0, .469);
    return;
  }
  const badge = part.print === 'badge';
  if (badge) {
    cylinder(g, metal, .434, .062);
    turn(g, mat, [[.435, -.001], [.443, .021], [.431, .045], [.39, .054], [0, .054]], 0, 0, 0, 48);
    cylinder(g, metal, .016, .534, 0, -.067, 0).rotation.z = Math.PI / 2;
    for (const x of [-.238, .238]) block(g, metal, .078, .073, .029, x, -.057, 0, .009);
  } else {
    plate(g, mat, rectangle(.624, .624, .052), .048, 0, .006);
    collar(g, metal, .183, .162, .017, 0, 0, -.71);
    for (let i = 0; i < 4; i++) {
      const join = mesh(g, new T.TorusGeometry(.042, .009, 6, 16), metal, 0, 0, -.328 - i * .061);
      join.rotation.x = i % 2 ? 0 : Math.PI / 2;
    }
  }
  const label = printSurface(512, 512, c => {
    c.strokeStyle = css(part.accent ?? 0x9cdf60);
    c.lineWidth = 8;
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.ellipse(256, 256, 217, 84, Math.PI * i / 3, 0, arc); c.stroke();
    }
    drawBrand(c, choice, 183, 200, 146, 112, '#efefed');
  });
  const side = badge ? .774 : .589;
  decal(g, label, side, side, 0, badge ? .055 : .025, 0);
}
