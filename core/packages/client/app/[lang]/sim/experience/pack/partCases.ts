import * as T from 'three';
import { drawBrand } from './brand';
import { block, decal, group, mesh, plate, plastic, rectangle, tube, wall } from './forms';
import { arc, clearResin, collar, css, cylinder, printSurface, steel, turn, white, type PartModel } from './partGeometry';

const seat = -.504;
const half = .558;
const smooth = T.MathUtils.smoothstep;

function hinge(g: T.Group, mat: T.Material, x: number, y: number, z: number, w: number, side: number) {
  cylinder(g, mat, .022, w, x, y, z).rotation.z = Math.PI / 2;
  block(g, mat, w, .038, .043, x, y + side * .023, z + .019, .006);
}

function hook(g: T.Group, mat: T.Material, y: number, x: number) {
  const shape = new T.Shape();
  shape.moveTo(-.075, -.016);
  shape.absarc(0, -.008, .075, Math.PI, 0, true);
  shape.lineTo(.075, -.016);
  shape.closePath();
  const hole = new T.Path();
  hole.absarc(0, .027, .018, 0, arc, true);
  shape.holes.push(hole);
  const tab = new T.ExtrudeGeometry(shape, { depth: .008, bevelThickness: .0015, bevelSize: .002, bevelSegments: 2 });
  mesh(g, tab, mat, x, y, 0).rotation.y = Math.sign(x) * Math.PI / 2;
}

// X-BOX. Each leaf is a half-shell with the joining edge open. Moving a pair
// of complete boxes would put a solid wall through the middle of the cube.
function xBox({ g, part, choice }: PartModel) {
  const mat = part.clear ? clearResin() : plastic(part.color ?? white, .29);
  const gan = choice.product.id.startsWith('222-gan251');
  const liner = plastic(part.accent ?? (gan ? 0xf8f6f1 : 0xf3ead6), .48);
  const hardware = steel();
  const seam = -.091;
  plate(g, mat, rectangle(1.105, 1.105, .069), .045, seat - .0225, .005);
  wall(g, mat, 1.115, .076, .026, () => seat - .014, () => seam);
  plate(g, liner, rectangle(1.05, 1.05, .044), .004, seat - .001, .0008);
  if (gan) {
    const emblem = printSurface(352, 352, c => drawBrand(c, choice, 31, 34, 290, 284, '#d5cdbe'));
    decal(g, emblem, .213, .213, 0, -.335, .559, 'front');
    const clasp = rectangle(.21, .067, .026);
    clasp.holes.push(rectangle(.106, .022, .01));
    const loop = plate(g, mat, clasp, .014, 0);
    loop.rotation.x = Math.PI / 2;
    loop.position.set(0, seam + .02, .572);
  }
  const pivots = [-1, 1].map(sign => {
    const pivot = group(g, sign < 0 ? 'left' : 'right', .56 * sign, seam, 0);
    const leaf = group(pivot, 'shell', -.56 * sign, -seam, 0);
    const mid = .279 * sign;
    block(leaf, mat, .554, .029, 1.109, mid, .536, 0, .012);
    block(leaf, mat, .028, .625, 1.105, .542 * sign, .22, 0, .012);
    for (const z of [-.542, .542]) {
      block(leaf, mat, .535, .622, .028, .269 * sign, .222, z, .011);
      if (!gan) cylinder(leaf, hardware, .014, .005, .01 * sign, .468, z).rotation.z = Math.PI / 2;
    }
    for (const z of [-.349, .349]) {
      cylinder(pivot, mat, .026, .22, 0, 0, z).rotation.x = Math.PI / 2;
      cylinder(g, hardware, .011, .263, .56 * sign, seam, z).rotation.x = Math.PI / 2;
    }
    return pivot;
  });
  return (p: number) => {
    const angle = (gan ? 1.45 : 1.72) * p;
    pivots[0].rotation.z = angle;
    pivots[1].rotation.z = -angle;
  };
}

/** A hard case with a moulded recess. Its two thin shells share a serrated
 * split line; the mating faces keep the interior square and the outside oval. */
function egg({ g, part }: PartModel) {
  const plasticShell = plastic(part.color ?? 0xe1e3e2, .42);
  const pivot = group(g, 'lid', 0, 0, -.962);
  const top = group(pivot, 'cap', 0, 0, .962);
  const n = 96;
  for (const sign of [-1, 1]) {
    const parent = sign > 0 ? top : g;
    const points: number[] = [], index: number[] = [];
    let rows = 0;
    function loop(r: number, y: number, square = false) {
      for (let i = 0; i < n; i++) {
        const a = arc * i / n, x = Math.cos(a), z = Math.sin(a);
        const radius = square ? r / Math.max(Math.abs(x), Math.abs(z)) : r;
        const tooth = .053 * Math.sin(i * Math.PI / 2) * (.8 + .2 * Math.cos(a * 5));
        const slack = sign > 0 && y < .01 && square ? Math.max(0, z) * .091 : 0;
        points.push(x * radius, y * sign + (y < .01 ? tooth : 0), z * radius + slack);
        if (!rows) continue;
        const q = (rows - 1) * n + i, j = q + (i === n - 1 ? 1 - n : 1);
        if (sign > 0) index.push(q, q + n, j, j, q + n, j + n);
        else index.push(q, j, q + n, j, j + n, q + n);
      }
      rows++;
    }
    loop(.001, sign > 0 ? .533 : .504, true);
    loop(.54, sign > 0 ? .533 : .504, true);
    loop(.548, .004, true);
    loop(.954, .004);
    for (let i = 1; i <= 16; i++) {
      const a = Math.PI / 2 * i / 16;
      loop(.954 * Math.cos(a) ** (sign > 0 ? .89 : .62), sign > 0 ? 1.15 * Math.sin(a) : .81 * Math.sin(Math.min(1.22, a)));
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    mesh(parent, geo, plasticShell, 0, 0, 0);
  }
  hinge(g, plasticShell, 0, 0, -.962, .29, -1);
  for (const x of [-.225, .225]) hinge(top, plasticShell, x, 0, -.962, .149, 1);
  return (p: number) => { pivot.rotation.x = -2.18 * p; };
}

// The Zephyr case has a ribbed ivory power bank and a clear, lift-off dust
// cover. The small print on the label is indistinct in the packing photo.
function zephyrDetails(g: T.Group, lid: T.Group, base: T.Material, seam: number, bottom: number, top: number) {
  const sticker = printSurface(384, 270, c => {
    c.fillStyle = '#f9da2b';
    c.beginPath(); c.roundRect(0, 0, 384, 270, 19); c.fill();
    c.strokeStyle = '#dd423c'; c.lineWidth = 3;
    c.beginPath(); c.roundRect(10, 9, 364, 252, 15); c.stroke();
    c.fillStyle = c.strokeStyle;
    c.beginPath(); c.roundRect(11, 9, 362, 45, [14, 14, 0, 0]); c.fill();
    c.fillStyle = '#fae24e';
    c.beginPath(); c.moveTo(24, 46); c.lineTo(42, 16); c.lineTo(60, 46); c.fill();
    c.fillRect(251, 19, 109, 25);
    c.fillStyle = '#983725'; c.font = 'bold 18px Arial';
    c.fillText('!', 39, 43); c.fillText('WARNING', 258, 38, 96);
    c.fillStyle = '#fffbe6'; c.fillRect(12, 111, 360, 55);
    for (let i = 0; i < 4; i++) c.fillRect(78 + 32 * i, 23, 26, 17);
    c.fillStyle = '#413728';
    for (const y of [68, 88, 126, 146, 181, 199, 218, 237]) {
      for (let x = 24; x < (y === 88 ? 192 : y === 237 ? 291 : 348);) {
        const w = 6 + (x * 5 + y) % 11;
        c.fillRect(x, y, w, 5 + y % 3);
        x += w + 3;
      }
    }
  });
  sticker.alphaTest = .5;
  sticker.transparent = false;
  sticker.depthWrite = true;
  decal(lid, sticker, .628, .459, 0, top + .003, 0);
  for (let i = 0; i < 4; i++) {
    const edge = group(g, 'side-' + i);
    edge.rotation.y = i * Math.PI / 2;
    const flutes = new T.PlaneGeometry(.889, seam - bottom - .047, 164, 1);
    const pos = flutes.getAttribute('position');
    for (let j = 0; j < pos.count; j++) pos.setZ(j, [0, .0028, .004, .0028][(j % 165) % 4]);
    flutes.computeVertexNormals();
    mesh(edge, flutes, base, 0, (bottom + seam) / 2, half + .0002);
    const mark = plastic([0x49bc73, 0xea153b, 0x3965cd, 0xff7924][i]);
    block(edge, mark, .149, .005, .017, 0, seam, .519, .002);
  }
  const panel = plastic(0xf8f4df, .49);
  block(g, panel, .557, .1, .012, 0, bottom + .14, .562, .005);
  cylinder(g, base, .034, .012, 0, bottom + .14, .569).rotation.x = Math.PI / 2;
  const light = plastic(0x757160);
  for (const x of [-.208, .091, .129, .167, .205, .243]) {
    cylinder(g, light, .0054, .003, x, bottom + .149, .569, 12).rotation.x = Math.PI / 2;
  }
}

function chargingFeet(g: T.Group, accent: number, bottom: number, front: boolean, zephyr: boolean) {
  const gold = plastic(0xe6b447, .27, .62), dark = plastic(0x262629, .5), rim = plastic(0xb7b7ad);
  for (const x of [-.063, .063]) {
    cylinder(g, rim, .028, .01, x, seat - .002, .138);
    cylinder(g, gold, .018, .012, x, seat - .004, .138);
  }
  const face = front ? 1 : -1;
  block(g, dark, .17, .05, .008, 0, bottom + .126, face * .559, .004);
  block(g, rim, .127, .008, .009, 0, bottom + .125, face * .56);
  if (front || zephyr) return;
  const lit = plastic(accent);
  for (let i = -2; i <= 2; i++) {
    cylinder(g, i <= 0 ? lit : rim, .009, .005, .052 * i, bottom + .139, .559, 16).rotation.x = Math.PI / 2;
  }
}

function zip(g: T.Group, seam: number) {
  const seamMat = plastic(0x252730, .9), metal = steel();
  wall(g, seamMat, 1.222, .143, .01, () => seam - .035, () => seam + .035);
  const stitch = rectangle(1.221, 1.221, .144).getSpacedPoints(146);
  for (const [i, p] of stitch.entries()) {
    const a = stitch[(i + 1) % stitch.length];
    const tooth = block(g, seamMat, .021, .024, .008, p.x, seam + (i % 2 ? .003 : -.003), p.y);
    tooth.rotation.y = Math.atan2(p.y - a.y, a.x - p.x);
  }
  const pull = rectangle(.211, .075, .025);
  const hole = new T.Path();
  hole.absarc(-.046, 0, .021, 0, arc, true);
  pull.holes.push(hole);
  const latch = plate(g, metal, pull, .012, 0, .002);
  latch.rotation.x = Math.PI / 2;
  latch.position.set(.19, seam, .632);
  block(g, metal, .064, .061, .033, .284, seam, .626, .012);
}

// MS3R has two hinges. The red roof swings back while the clear apron
// unfolds from its front edge. The loose blue stand is a separate casting.
function msCase({ g, choice }: PartModel) {
  const body = plastic(0xfaf7ed, .34);
  const red = clearResin(0xe51e12, .83, .4), clear = clearResin(0xe3e6e9, .423, .73);
  const blue = clearResin(0x0835be, .788, .58);
  const rear = -.548, roof = .532, width = 1.068;
  block(g, body, 1.126, .043, 1.136, 0, seat - .0215, 0, .009);
  for (const x of [-.548, .548]) block(g, body, .037, 1.084, 1.136, x, -.002, 0, .006);
  block(g, body, width, .551, .038, 0, -.233, .548, .007);
  block(g, body, width, 1.013, .038, 0, .001, rear, .006);
  block(g, blue, width, .103, .036, 0, .478, rear, .004);
  block(g, plastic(0x5e6356), .139, .049, .003, 0, -.018, .567, .001);
  const lid = group(g, 'roof', 0, roof, rear);
  const flap = group(lid, 'window', 0, 0, 1.096);
  for (const x of [-.332, .332]) {
    cylinder(g, blue, .018, .363, x, roof, rear).rotation.z = Math.PI / 2;
    cylinder(flap, clear, .018, .363, x, 0, 0).rotation.z = Math.PI / 2;
  }
  for (const z of [0, 1.096]) cylinder(lid, red, .019, .292, 0, 0, z).rotation.z = Math.PI / 2;
  block(lid, red, width - .015, .029, 1.067, 0, 0, .548, .006);
  block(flap, clear, width - .018, .468, .031, 0, -.245, 0, .008);
  block(flap, clear, width - .02, .014, .014, 0, -.342, .018, .004);
  block(flap, clear, .129, .075, .024, 0, -.509, .042, .009);
  block(flap, clear, .129, .026, .041, 0, -.468, .029, .005);
  const mark = printSurface(256, 256, c => drawBrand(c, choice, 12, 12, 232, 232, '#ffffffb4'));
  decal(flap, mark, .139, .139, 0, -.213, .0165, 'front');
  return (p: number) => {
    lid.rotation.x = -2.08 * smooth(p, .08, 1);
    // Unhook the clear tongue from the lip first, then fold the apron.
    flap.rotation.x = -.23 * smooth(p, 0, .14) + 1.75 * smooth(p, .14, .95);
  };
}

function msStand(g: T.Group, choice: PartModel['choice']) {
  const resin = clearResin(0x0752b7, .581, .8);
  block(g, resin, 1.09, .026, .225, 0, .093, .148, .004);
  const letters = printSurface(576, 132, c => {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 104px Arial';
    c.fillStyle = '#052074'; c.fillText('MSCUBE', 288, 64, 561);
  });
  decal(g, letters, .494, .112, 0, .107, .15);
  const logo = printSurface(196, 196, c => drawBrand(c, choice, 6, 6, 184, 184, '#032585'));
  for (const sign of [-1, 1]) {
    const shape = new T.Shape(), hole = new T.Path();
    shape.moveTo(-.261, .106); shape.lineTo(.123, .245);
    shape.quadraticCurveTo(.169, .255, .184, .211);
    shape.lineTo(.26, -.122); shape.lineTo(.116, -.237);
    shape.lineTo(-.191, -.237); shape.lineTo(-.261, -.165); shape.closePath();
    hole.absarc(.126, .179, .032, 0, arc, true); shape.holes.push(hole);
    const wall = new T.ExtrudeGeometry(shape, { depth: .024, bevelThickness: .003, bevelSize: .004,
      bevelSegments: 2, curveSegments: 7 });
    mesh(g, wall, resin, sign * .548 - .012, 0, 0).rotation.y = Math.PI / 2;
    decal(g, logo, .132, .132, sign * .564, -.126, .093, sign < 0 ? 'left' : 'right');
  }
}

export function storageCase(model: PartModel) {
  const { g, part, choice: { product, edition } } = model;
  const moyu = product.brand === 'MoYu';
  if (part.print === 'GAN BALL') return ganBall(model);
  if (product.id === '333-ms3r') return msCase(model);
  if (product.id === '222-weipo-v5-ai' && part.kind === 'charger') return weiPoDock(g);
  if (part.print === 'egg' || (product.id === '333-gan17' && edition.id.includes('jurassic'))) return egg(model);
  const method = part.hinge ?? (product.id.includes('tornado-v5') ? 'split' : moyu ? 'lift' : 'flip');
  if (method === 'split') return xBox(model);
  const carry = method === 'zip', flip = carry || method === 'flip';
  const charging = part.kind === 'charger' || part.print === 'charging';
  const zephyr = product.id === '333-tornado-v4-ai' && edition.id === 'zephyr' && charging;
  const radius = carry ? .145 : charging ? .11 : moyu ? .042 : .089;
  const side = carry ? 1.213 : half * 2;
  const pivotZ = -side / 2 - .029;
  const baseColor = part.color ?? (carry ? 0x252832 : white);
  const window = flip && !carry && (moyu || product.brand === 'HuaMeng');
  const blueBase = product.id === 'skewb-weilong';
  const tinted = product.brand === 'GAN' && part.clear;
  const base = tinted || blueBase ? clearResin(baseColor, blueBase ? .48 : .33) : plastic(baseColor, carry ? .92 : .34);
  const clear = !window && (part.clear ?? (moyu || charging));
  const cover = clear && !tinted ? clearResin(zephyr ? 0xf5f5f1 : part.accent ?? 0xe3ebfa, .14) : base;
  const bottom = seat - (charging ? .121 : carry ? .081 : .047);
  const top = carry ? .581 : .553;
  const seam = carry ? .183 : window ? .351 : flip ? .309 : blueBase ? -.344 : moyu ? -.026 : .018;
  const line = flip && !carry && !window ? (z: number) => seam - .455 * (z - pivotZ) : () => seam;
  const hingeAt = group(g, 'lid', 0, seam, pivotZ);
  const lid = group(hingeAt, 'shell', 0, -seam, -pivotZ);
  const thick = carry ? .04 : clear ? .018 : .023;
  plate(g, base, rectangle(side - .015, side - .015, radius - .007), seat - bottom, (seat + bottom) / 2, .006);
  wall(g, base, side, radius, .027, () => seat - .014, z => line(z) - .003);
  wall(lid, cover, side, radius, thick, z => line(z) + .003, () => top - thick + .003);
  const rim = rectangle(side - .013, side - .013, radius - .006);
  if (window && (moyu || part.clear)) {
    rim.holes.push(rectangle(.935, .935, .044));
    plate(lid, clearResin(part.accent, charging ? .46 : .16), rectangle(.934, .934, .044), .012, top - .013);
  }
  plate(lid, cover, rim, thick, top - thick / 2, .006);
  if (charging) chargingFeet(g, part.accent ?? 0x439671, bottom, window, zephyr);
  if (carry) zip(g, seam);
  if (flip && !carry) {
    hinge(g, base, 0, seam, pivotZ, .346, -1);
    for (const x of [-.288, .288]) hinge(lid, cover, x, seam, pivotZ, .22, 1);
    cylinder(g, steel(), .012, .806, 0, seam, pivotZ).rotation.z = Math.PI / 2;
    const front = line(half);
    block(g, base, .183, .059, .024, 0, front - .034, half + .004, .011);
    block(lid, cover, .157, .045, .016, 0, front + .026, half + .011, .007);
  }
  if (method === 'lift') {
    if (moyu && !blueBase) {
      for (const x of [-.518, .518]) hook(g, base, seam, x);
    } else {
      wall(g, base, side - .047, radius - .019, .01, () => seam - .007, () => seam + .021);
    }
  }
  if (zephyr) zephyrDetails(g, lid, base, seam, bottom, top);
  else if (part.print === 'charging') {
    // Indicator stripes on the recessed charging lip line up with the two contacts.
    for (const sign of [-1, 1]) {
      block(g, plastic(sign > 0 ? 0x69ba79 : 0xef7546), .09, .005, .018, .216 * sign, seam - .003, .542, .002);
    }
  }
  return (p: number) => {
    if (flip) {
      hingeAt.rotation.x = -(carry ? 1.89 : 2.04) * p;
    } else {
      // Lift the skirt clear of the puzzle before moving the detached cover to the back.
      const rise = method === 'slide' ? .625 : 1.13;
      const height = rise * (smooth(p, 0, .42) - smooth(p, .76, 1));
      hingeAt.position.y = seam + height + (bottom - seam) * smooth(p, .76, 1);
      hingeAt.position.z = pivotZ - 1.24 * smooth(p, .38, .78);
    }
  };
}

export function accessoryCarton({ g, part, choice }: PartModel) {
  if (part.print === 'GES+') return gesCase(g);
  if (part.print === 'magnets') {
    const body = clearResin(part.color, .29), divider = plastic(0xf6f6f5);
    const lid = group(g, 'lid', 0, .068, -.251);
    plate(g, body, rectangle(.768, .489, .04), .021, -.092, .005);
    wall(g, body, .778, .044, .018, () => -.084, () => .068).scale.z = .644;
    for (let i = -1; i <= 1; i++) block(g, body, .013, .134, .48, i * .192, -.011, 0);
    block(g, body, .758, .134, .013, 0, -.011, 0);
    const sheet = plate(lid, body, rectangle(.772, .495, .04), .023, .016, .004);
    sheet.position.z = .251;
    block(lid, divider, .11, .042, .027, 0, 0, .501, .007);
    return (p: number) => { lid.rotation.x = -1.84 * p; };
  }
  const moyu = choice.product.brand === 'MoYu';
  const shipping = part.print === 'mailer';
  const paper = plastic(part.color ?? (shipping ? 0xcaa376 : white), .75), liner = plastic(shipping ? 0xb28b5e : 0xf1eee7, .84);
  const w = .918, d = .718, h = .415, t = .013;
  const lid = group(g, 'lid', 0, h / 2, -d / 2);
  block(g, liner, w, t, d, 0, -h / 2, 0, .005);
  block(g, paper, w, h, t, 0, 0, -d / 2, .005);
  for (const sign of [-1, 1]) {
    block(g, paper, t, h, d, (w - t) / 2 * sign, 0, 0, .005);
    block(g, liner, .117, t, d - .031, (w / 2 - .071) * sign, h / 2 - t * 1.6, 0, .004);
  }
  const s = new T.Shape();
  s.moveTo(-w / 2, -h / 2);
  s.lineTo(w / 2, -h / 2);
  s.lineTo(w / 2, h / 2);
  s.absarc(0, h / 2, .085, 0, Math.PI, true);
  s.lineTo(-w / 2, h / 2);
  s.closePath();
  mesh(g, new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }), paper, 0, 0, d / 2 - t / 2);
  block(lid, paper, w, t, d, 0, 0, d / 2, .005);
  block(lid, paper, w - .036, .132, .009, 0, -.068, d - .019, .004);
  const label = printSurface(640, 386, c => {
    const dark = part.color !== undefined && new T.Color(part.color).getHSL({ h: 0, s: 0, l: 0 }).l < .38;
    const tint = dark ? '#eef1ff' : moyu ? '#163280' : '#087fc4';
    if (shipping) {
      c.fillStyle = '#caa376';
      c.fillRect(0, 0, 640, 386);
      c.fillStyle = '#b48758';
      c.fillRect(0, 0, 640, 19);
      c.fillRect(0, 369, 640, 17);
      drawBrand(c, choice, 188, 122, 264, 142, '#433523');
    } else if (moyu && part.print === 'MoYu') {
      drawBrand(c, choice, 179, 98, 282, 190, '#fff');
    } else if (moyu && part.print === 'MOYU') {
      drawBrand(c, choice, 198, 118, 244, 154, '#ad1f26');
    } else if (moyu) {
      c.fillStyle = dark ? css(part.color ?? white) : '#fff';
      c.fillRect(0, 0, 640, 386);
      c.fillStyle = tint;
      c.textAlign = 'center';
      c.font = '500 38px Arial, sans-serif';
      c.fillText(part.print ?? 'ACCESSORY', 320, 210);
    } else drawBrand(c, choice, 184, 90, 272, 206, tint);
  });
  decal(lid, label, w - .006, d - .006, 0, .008, d / 2);
  return (p: number) => {
    if (part.hinge === 'slide') lid.position.z = -d / 2 + p * (d + .032);
    else if (part.hinge === 'lift') lid.position.y = h / 2 + p * .61;
    else lid.rotation.x = -1.99 * p;
  };
}

/** The clock sits in a moulded saddle, with a second, higher arc at
 * either end of the channel. QiYi also has a small central web. */
function clockCradle(g: T.Group, moyu: boolean) {
  const w = moyu ? 1.075 : .798;
  const d = moyu ? .235 : .206;
  const span = moyu ? .33 : .275;
  const low = moyu ? .062 : .039;
  const mat = clearResin(0xebe8e8, .088, .828, 2.19);
  const z = d / 2;
  const saddle = (x: number) => low + .504 - Math.sqrt(.504 ** 2 - x ** 2);
  plate(g, mat, rectangle(w - .006, d - .006, .012), .014, .007, .003);
  const channel = new T.Shape();
  channel.moveTo(-w / 2 + .004, .013);
  channel.lineTo(-span - .016, saddle(span));
  channel.quadraticCurveTo(-span - .007, saddle(span) + .006, -span, saddle(span));
  for (let i = 1; i <= 32; i++) {
    const x = (i / 16 - 1) * span;
    channel.lineTo(x, saddle(x));
  }
  channel.quadraticCurveTo(span + .007, saddle(span) + .006, span + .016, saddle(span));
  channel.lineTo(w / 2 - .004, .013);
  channel.closePath();
  const bridge = new T.Path();
  bridge.moveTo(-w / 2 + .039, .023);
  bridge.lineTo(-span - .005, saddle(span) - .016);
  for (let i = 0; i <= 32; i++) {
    const x = (i / 16 - 1) * span;
    bridge.lineTo(x, saddle(x) - .016);
  }
  bridge.lineTo(span + .005, saddle(span) - .016);
  bridge.lineTo(w / 2 - .039, .023);
  bridge.closePath();
  channel.holes.push(bridge);
  const thickness = .011;
  mesh(g, new T.ExtrudeGeometry(channel, { depth: d - .011, bevelThickness: .0024,
    bevelSize: .0024, bevelSegments: 2, curveSegments: 4 }), mat, 0, 0, -z + .0055);
  const lip = new T.Shape();
  const height = (x: number) => saddle(x) + (moyu ? .022 : .028);
  lip.moveTo(-span, saddle(span) - .004);
  lip.quadraticCurveTo(-span - .017, height(span), -span, height(span));
  for (let i = 1; i <= 32; i++) {
    const x = span * (i / 16 - 1);
    lip.lineTo(x, height(x));
  }
  lip.quadraticCurveTo(span + .017, height(span), span, saddle(span) - .004);
  for (let i = 1; i <= 32; i++) {
    const x = span * (1 - i / 16);
    lip.lineTo(x, saddle(x) - .004);
  }
  lip.closePath();
  for (const side of [-1, 1]) {
    mesh(g, new T.ExtrudeGeometry(lip, { depth: thickness - .004, bevelThickness: .002, bevelSize: .002,
      bevelSegments: 2, curveSegments: 5 }), mat, 0, 0, side * (z - .007) - .0035);
  }
  if (!moyu) block(g, mat, .022, low - .025, d - .017, 0, low / 2, 0, .003);
}

// These stands are hollow truncated pyramids. Each sloping wall bears a
// recessed wordmark cast in the same plastic as the rest of the support.
function solarStand(g: T.Group, mat: T.MeshStandardMaterial) {
  const shell = turn(g, mat, [
    [.655, -.071], [.683, -.071], [.69, -.065], [.388, .077], [.379, .079],
    [.351, .079], [.349, .069], [.646, -.063], [.655, -.071],
  ], 0, 0, 0, 3);
  shell.rotation.y = Math.PI;
  mat.flatShading = true;
  const ink = printSurface(672, 98, c => {
    c.font = '900 81px Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [dy, fill] of [[3, '#ffffffb2'], [-2, '#000000a7'], [0, '#' + mat.color.getHexString()]] as const) {
      c.fillStyle = fill;
      c.fillText('DIANSHENG', 336, 53 + dy, 643);
    }
  });
  for (let i = 0; i < 3; i++) {
    const a = i * arc / 3;
    const label = decal(g, ink, .574, .084, Math.sin(a) * .271, .007, Math.cos(a) * .271);
    label.rotation.set(-Math.atan2(.151, .142), a, 0, 'YXZ');
  }
}

export function cradle({ g, part, choice }: PartModel) {
  if (choice.product.id === '333-ms3r' && part.kind === 'stand') return msStand(g, choice);
  if (part.print === 'plated-core') return displayCore(g);
  if (part.print === 'display-pane') return displayPane(g);
  if (part.print === 'GAN251 GES') {
    return gesCase(g, choice.edition.id === 'pro' ? 'pro' : 'leap');
  }
  if (choice.product.event === 'clock' && part.kind === 'stand') {
    clockCradle(g, choice.product.brand === 'MoYu');
    return;
  }
  const mat = part.clear ? clearResin(part.color, .36) : plastic(part.color ?? white, .36);
  if (part.kind === 'holder' && part.count === 6) {
    collar(g, mat, .118, .097, .134);
    collar(g, mat, .116, .035, .023, 0, -.073);
    collar(g, mat, .128, .098, .015, 0, .06);
    collar(g, mat, .046, .032, .049, 0, -.049);
    for (let i = 0; i < 4; i++) {
      const a = i * arc / 4;
      block(g, mat, .024, .047, .021, .114 * Math.sin(a), .061, .114 * Math.cos(a), .004).rotation.y = a;
    }
  } else if (part.print === 'phone') {
    const base = plate(g, mat, rectangle(.94, .68, .068), .068, 0, .01);
    base.position.z = .056;
    block(g, mat, .683, .686, .059, 0, .332, -.093, .026).rotation.x = -.3;
    for (const x of [-.24, .24]) {
      block(g, mat, .163, .076, .208, x, .084, .136, .022);
      block(g, mat, .162, .172, .054, x, .14, .224, .022);
    }
  } else if (part.print === 'crystal') {
    block(g, mat, .758, .758, .758, 0, 0, 0, .025);
  } else if (part.kind === 'stand' && choice.product.id.includes('-solar-')) {
    solarStand(g, mat);
  } else if (part.kind === 'stand') {
    const foot = new T.Shape(), hole = new T.Path();
    for (const [path, radius] of [[foot, .696], [hole, .382]] as const) {
      for (let i = 0; i < 3; i++) {
        const x = -radius * Math.sin(i * arc / 3), y = radius * Math.cos(i * arc / 3);
        if (!i) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      path.closePath();
    }
    foot.holes.push(hole);
    plate(g, mat, foot, .087, 0, .014);
    const label = printSurface(512, 148, c => drawBrand(c, choice, 30, 8, 452, 132));
    decal(g, label, .413, .118, 0, .045, .27);
  } else if (choice.product.event === 'clock' && part.kind === 'tray') {
    const flange = rectangle(1.12, 1.12, .056);
    const socket = new T.Path();
    socket.absarc(0, 0, .521, 0, arc, true);
    flange.holes.push(socket);
    plate(g, mat, flange, .014, .104, .003);
    collar(g, mat, .532, .52, .097, 0, .0485, 0, 72);
    cylinder(g, mat, .528, .011, 0, 0, 0, 72);
    if (choice.product.id === 'clock-qiyi') {
      wall(g, mat, 1.122, .053, .013, () => -.019, () => .102);
      for (const sign of [-1, 1]) {
        block(g, mat, .383, .029, .079, 0, .014, sign * .414, .012);
        block(g, mat, .022, .068, .347, sign * .384, .038, 0, .01);
      }
    }
  } else {
    const h = part.kind === 'tray' ? .113 : .045;
    plate(g, mat, rectangle(1.074, 1.074, .091), .049, -.021, .007);
    wall(g, mat, 1.086, .091, .021, () => -.024, () => h);
  }
}

/** The GAN BALL separates around the ten zigzag edges between its two
 * pentagonal cups. Each cup has a flat polar face plus five oblique ones. */
function ganBall({ g, part, choice }: PartModel) {
  const snow = plastic(part.color ?? white, .35), blue = plastic(part.accent ?? 0x1851b4, .29);
  const pivot = group(g, 'lid', 0, -.131, -.657);
  const lid = group(pivot, 'blue-cup', 0, .131, .657);
  const apothem = .52, thickness = .021;
  const normals = [new T.Vector3(0, 1, 0), new T.Vector3(0, -1, 0)];
  for (let i = 0; i < 10; i++) {
    const a = i * arc / 10;
    normals.push(new T.Vector3(2 * Math.sin(a), i % 2 ? 1 : -1, 2 * Math.cos(a)).normalize());
  }
  for (const n of normals) {
    const top = n.y > 0;
    const parent = top ? lid : g, material = top ? blue : snow;
    const localX = Math.abs(n.y) === 1 ? new T.Vector3(1, 0, 0) :
      new T.Vector3(n.z, 0, -n.x).normalize();
    const localZ = localX.clone().cross(n);
    const pose = new T.Matrix4().makeBasis(localX, n, localZ);
    const neighbour = normals.find(v => Math.abs(v.dot(n) - 1 / Math.sqrt(5)) < .001)!;
    const offset = Math.atan2(neighbour.dot(localX), neighbour.dot(localZ));
    // Distance of the face centre to each edge is a / phi.
    const radius = apothem * (Math.sqrt(5) - 1) / (2 * Math.cos(Math.PI / 5)) - .002;
    const path = new T.Shape();
    const corners: T.Vector3[] = [];
    for (let i = 0; i < 5; i++) {
      const a = offset + (i + .5) * arc / 5;
      const x = radius * Math.sin(a), z = radius * Math.cos(a);
      if (i) path.lineTo(x, -z);
      else path.moveTo(x, -z);
      corners.push(new T.Vector3(x, apothem, z).applyMatrix4(pose));
    }
    path.closePath();
    const face = plate(parent, material, path, thickness, 0, .004);
    face.geometry.translate(0, face.position.y, 0);
    face.position.copy(n).multiplyScalar(apothem);
    face.setRotationFromMatrix(pose);
    if (top && n.y < 1) {
      for (let i = 0; i < 5; i++) {
        const a = corners[i], b = corners[(i + 1) % 5];
        if (Math.max(a.y, b.y) > .2) continue;
        tube(lid, blue, [a, b].map(v => v.clone().multiplyScalar(1.015).toArray()), .016);
      }
    }
    if (n.z > .89 && n.y < 0) {
      const logo = printSurface(320, 320, c => drawBrand(c, choice, 18, 18, 284, 284, '#1a66c1'));
      const mark = decal(g, logo, .157, .157, 0, 0, 0);
      const pos = new T.Vector3(0, apothem + thickness / 2 + .0008, -.228);
      mark.position.copy(pos.applyMatrix4(pose));
      mark.setRotationFromMatrix(pose);
      mark.rotateX(-Math.PI / 2);
    }
  }
  const tab = rectangle(.108, .069, .017);
  tab.holes.push(rectangle(.069, .039, .008));
  const clasp = plate(g, snow, tab, .02, 0, .003);
  clasp.rotation.x = Math.PI / 2;
  clasp.position.set(0, .148, .63);
  return (p: number) => {
    pivot.position.y = -.131 + .061 * smooth(p, 0, .24);
    pivot.rotation.x = -2.24 * smooth(p, .035, 1);
  };
}

/** Four complete GES+ sets are supplied, including the installed green
 * ones. The spare three sets occupy a round case with four slots each. */
function gesCase(g: T.Group, gan251?: 'pro' | 'leap') {
  const clear = clearResin(0xe1e7ed, .195, .81);
  const ivory = plastic(0xfdfcf7);
  const palette = gan251 ? [clearResin(0xd4dce4, .37), clearResin(gan251 === 'pro' ? 0x559edc : 0x5ac394, .57), clearResin(0x945099, .61)] :
    [0xf4d422, 0x3080c2, 0x9e4b9c].map(color => plastic(color, .3));
  cylinder(g, clear, .426, .018, 0, -.055, 0, 56);
  collar(g, clear, .43, .416, .071, 0, -.016, 0, 56);
  const perSet = gan251 ? 6 : 4;
  if (gan251) collar(g, clear, .136, .124, .098, 0, -.003, 0, 24);
  for (let i = 0; i < 3 * perSet; i++) {
    const small = i % perSet > 3;
    const j = Math.floor(i / perSet);
    const a = j * arc / 3 + (small ? i % 2 ? .406 : -.406 : (i % perSet - 1.5) * arc / 12);
    const dist = small ? .217 : gan251 ? .34 : .315;
    const x = dist * Math.sin(a), z = -dist * Math.cos(a);
    const body = palette[j];
    const r = gan251 ? .068 : .079;
    collar(g, gan251 ? clear : ivory, r - .01, .046, .066, x, -.015, z, 12);
    collar(g, body, r, .039, .049, x, .032, z, 6).rotation.y = a;
    collar(g, body, .055, .036, .072, x, .011, z, 12);
    collar(g, gan251 ? body : ivory, .035, .017, .015, x, .019, z, 12);
  }
  if (gan251) return;
  const lid = group(g, 'lid');
  collar(lid, clear, .444, .431, .071, 0, .038, 0, 56);
  cylinder(lid, clear, .441, .012, 0, .074, 0, 56);
  return (p: number) => {
    lid.position.y = .195 * (smooth(p, 0, .27) - smooth(p, .76, 1)) - .064 * smooth(p, .76, 1);
    lid.position.z = -.947 * smooth(p, .245, .812);
  };
}

/** The WeiPo cradle has no lid. Its two finger cutouts face each other,
 * with a four-pin charging bed beneath the yellow side of the puzzle. */
function weiPoDock(g: T.Group) {
  const body = plastic(0xf7f5f1, .385), seam = plastic(0xdedbd5, .59);
  const gold = plastic(0xe4b66b, .248, .62), port = plastic(0x202328, .41);
  const w = 1.18, r = .041, bottom = -.659, top = .435;
  plate(g, body, rectangle(w - .021, w - .021, r - .009), .081, bottom - .04, .011);
  const finger = (z: number) => top - .366 * (1 - smooth(Math.abs(z), .16, .24));
  // Two full panels and two U-shaped panels form a single hollow socket.
  for (const side of [-1, 1]) {
    const z = side * (w / 2 - .044);
    block(g, body, w, top - bottom, .088, 0, (bottom + top) / 2, z, .031);
    const profile = new T.Shape();
    profile.moveTo(-.525, bottom);
    for (let i = 0; i <= 48; i++) {
      const point = (i / 24 - 1) * .525;
      profile.lineTo(point, finger(point));
    }
    profile.lineTo(.525, bottom); profile.closePath();
    const geometry = new T.ExtrudeGeometry(profile, { depth: .073, bevelThickness: .007, bevelSize: .008,
      bevelSegments: 3, curveSegments: 5 });
    mesh(g, geometry, body, .546 * side - .0365, 0, 0).rotation.y = Math.PI / 2;
    for (const shift of [-.19, .19]) {
      block(g, seam, .005, top - bottom - .031, .003, shift, (top + bottom) / 2, side * .59);
      block(g, seam, .003, finger(shift) - bottom - .012, .005, side * .59,
        (finger(shift) + bottom) / 2, shift);
      if (side > 0) {
        block(g, seam, .005, .002, .997, shift, bottom + .001, 0);
        block(g, seam, .997, .002, .005, 0, bottom + .001, shift);
      }
    }
    block(g, seam, 1.126, .005, .003, 0, -.305, side * .59);
    block(g, seam, 1.126, .005, .003, 0, .077, side * .59);
    block(g, seam, .003, .005, 1.056, side * .59, -.305, 0);
  }
  for (const x of [-.092, .092]) for (const z of [-.092, .092]) {
    cylinder(g, seam, .024, .009, x, bottom + .004, z, 14);
    turn(g, gold, [[0, 0], [.014, 0], [.014, .095], [.009, .095], [.009, .151],
      [.006, .157], [0, .157]], x, bottom, z, 16);
  }
  block(g, port, .145, .042, .008, 0, -.519, -.589, .004);
  block(g, seam, .106, .009, .008, 0, -.519, -.591, .003);
  return () => { /* The cube clears the two notches directly. */ };
}

/** Display-only ten-year anniversary component. Its silver finish uses the
 * same lighting as the rest of the kit. Keep the eight sockets hollow. */
function displayCore(g: T.Group) {
  const silver = plastic(0xd6d6d9, .14, .62), rim = plastic(0xf5f5f5, .097, .49);
  const dark = plastic(0x797982, .215, .91);
  mesh(g, new T.SphereGeometry(.117, 24, 16), silver, 0, 0, 0);
  const up = new T.Vector3(0, 1, 0);
  for (const side of [-1, 1]) {
    for (const axis of [new T.Vector3(side, 0, 0), new T.Vector3(0, side, 0), new T.Vector3(0, 0, side)]) {
      const beam = turn(g, silver, [[.052, .086], [.052, .13], [.042, .144], [.032, .382],
        [.042, .382], [.042, .4], [.02, .4], [.02, .353], [0, .353]], 0, 0, 0, 18);
      beam.quaternion.setFromUnitVectors(up, axis);
      collar(g, rim, .058, .048, .021, 0, 0, 0, 12).translateOnAxis(axis, .106).quaternion.copy(beam.quaternion);
      for (let i = 0; i < 4; i++) {
        const a = arc * i / 4;
        const rib = cylinder(g, rim, .006, .249, 0, 0, 0, 8);
        rib.position.set(.035 * Math.sin(a), .265, .035 * Math.cos(a)).applyQuaternion(beam.quaternion);
        rib.quaternion.copy(beam.quaternion);
      }
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const axis = new T.Vector3(x, side, z).normalize();
      const sleeve = turn(g, silver, [[.069, .082], [.06, .117], [.057, .164], [.065, .169],
        [.065, .177], [.061, .186], [.046, .186], [.045, .124]], 0, 0, 0, 20);
      sleeve.quaternion.setFromUnitVectors(up, axis);
      const bore = cylinder(g, dark, .045, .008);
      bore.position.copy(axis).multiplyScalar(.121);
      bore.quaternion.copy(sleeve.quaternion);
    }
  }
  g.rotation.set(.39, -.617, .141);
}

function displayPane(g: T.Group) {
  const clear = clearResin(0xe4e4e6, .16, .89, 1.48);
  const pane = new T.Shape();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const point = (x: number, y: number) => pane.lineTo(x * Math.cos(a) - y * Math.sin(a),
      y * Math.cos(a) + x * Math.sin(a));
    if (!i) pane.moveTo(-.585, .585);
    for (const x of [-.345, .345]) {
      const y = i % 2 === 0 ? .614 : .555;
      point(x - .072, .585); point(x - .072, y); point(x + .072, y); point(x + .072, .585);
    }
    point(.585, .585);
  }
  pane.closePath();
  plate(g, clear, pane, .029, 0, .003);
}
