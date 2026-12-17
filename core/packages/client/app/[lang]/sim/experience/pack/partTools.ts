import * as T from 'three';
import { batch, block, decal, group, mesh, plate, plastic, rectangle, tube, wall } from './forms';
import { drawBrand } from './brand';
import { arc, clearResin, collar, cylinder, printSurface, steel, turn, white, type PartModel } from './partGeometry';

function socket(g: T.Group, mat: T.Material, radius: number, z: number, depth: number, teeth: number) {
  collar(g, mat, radius, radius - .018, depth, 0, 0, z).rotation.x = Math.PI / 2;
  for (let i = 0; i < teeth; i++) {
    const a = arc * i / teeth;
    block(g, mat, .028, .016, .018, (radius - .009) * Math.sin(a), (radius - .009) * Math.cos(a),
      z + Math.sign(z) * (depth / 2 + .007), .003).rotation.z = -a;
  }
}

// MoYu's four-way tool has one long shaft, a fork and two different sockets.
// The sockets are hollow so they remain legible when inspected end on.
function crossKey(g: T.Group, mat: T.Material) {
  const die = group(g, 'cross');
  die.rotation.y = .72;
  cylinder(die, mat, .041, .058, 0, 0, 0, 16);
  turn(die, mat, [
    [0, .016], [.028, .016], [.025, .062], [.024, .394], [.018, .401], [.015, .428], [0, .432],
  ], 0, 0, 0, 12).rotation.z = Math.PI / 2;
  for (let i = 0; i < 2; i++) {
    block(die, mat, .044, i ? .01 : .027, i ? .027 : .01, -.432, 0, 0, .003);
  }
  for (const side of [-1, 1]) {
    turn(die, mat, [[.023, .014], [.024, .09], [.051, .115], [.067, .122], [0, .128]])
      .rotation.x = side * Math.PI / 2;
    socket(die, mat, side < 0 ? .075 : .066, side * .175, .115, side < 0 ? 2 : 3);
    collar(die, mat, .077, .052, .009, 0, 0, side * .13).rotation.x = Math.PI / 2;
  }
  const fork = new T.Shape();
  fork.moveTo(.017, -.026);
  fork.lineTo(.159, -.026);
  fork.lineTo(.239, -.105);
  fork.lineTo(.259, -.105);
  fork.lineTo(.259, -.078);
  fork.lineTo(.207, -.017);
  fork.lineTo(.207, .017);
  fork.lineTo(.259, .078);
  fork.lineTo(.259, .105);
  fork.lineTo(.239, .105);
  fork.lineTo(.159, .026);
  fork.lineTo(.017, .026);
  fork.closePath();
  plate(die, mat, fork, .038, 0, .003);
  for (const z of [-.094, .094]) block(die, mat, .04, .056, .031, .258, 0, z, .006);
}

function ganKey(g: T.Group, mat: T.Material) {
  // The two pressure adjustments share one through bore. The lateral
  // sockets are octagonal on the outside and both accept the corner rods.
  collar(g, mat, .099, .076, .218);
  for (const side of [-1, 1]) {
    collar(g, mat, .06, .034, .092, side * .132, 0, 0, 8).rotation.z = Math.PI / 2;
    block(g, mat, .022, .018, .021, 0, .114, .087 * side, .003);
    block(g, mat, .082, .171, .025, 0, .002, .088 * side, .009);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * arc / 3;
    block(g, mat, .024, .019, .02, .088 * Math.sin(a), -.115, .088 * Math.cos(a), .003).rotation.y = a;
  }
}

function ganOpener(g: T.Group, mat: T.Material, withBox: boolean) {
  const outline = rectangle(.434, .434, .045);
  const hole = new T.Path();
  hole.absarc(0, 0, .058, 0, arc, true);
  outline.holes.push(hole);
  plate(g, mat, outline, .063, -.021, .006);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const angle = Math.atan2(x, z);
    block(g, mat, .042, .109, .052, x * .119, .064, z * .119, .005).rotation.y = angle;
    block(g, mat, .039, .028, .057, x * .108, .115, z * .108, .005).rotation.y = angle;
    block(g, mat, .134, .033, .026, x * .116, .024, z * .183, .005);
    block(g, mat, .026, .033, .134, x * .183, .024, z * .116, .005);
  }
  if (!withBox) return;
  const cap = group(g, 'lid');
  plate(cap, mat, rectangle(.462, .462, .052), .026, .328, .005);
  wall(cap, mat, .47, .056, .024, () => .017, () => .32);
  for (const sign of [-1, 1]) {
    block(cap, mat, .39, .139, .016, 0, .247, sign * .104);
    block(cap, mat, .018, .142, .402, sign * .123, .247, 0);
  }
  return (p: number) => { cap.position.set(.486 * T.MathUtils.smoothstep(p, .4, 1), .276 * p, 0); };
}

function driver(g: T.Group, mat: T.Material, metal: T.Material, dark: T.Material, stubby: boolean, flat: boolean) {
  const handle = group(g, 'handle');
  handle.rotation.z = Math.PI / 2;
  if (stubby) handle.scale.set(1.19, .693, 1.19);
  turn(handle, mat, [
    [0, -.68], [.068, -.68], [.082, -.668], [.084, -.645], [.083, -.618],
    [.069, -.612], [.068, -.572], [.086, -.536], [.09, -.481],
    [.082, -.195], [.067, -.144], [.068, -.102], [.088, -.083], [.088, -.052],
    [.068, -.033], [0, -.032],
  ], 0, 0, 0, 30);
  for (let i = 0; i < 10; i++) {
    const a = arc * i / 10;
    block(handle, mat, .019, .359, .019, Math.sin(a) * .083, -.349, Math.cos(a) * .083, .008)
      .rotation.set(.025, a, 0, 'YXZ');
  }
  collar(handle, dark, .083, .055, .033, 0, -.61, 0);
  collar(handle, metal, .042, .021, .045, 0, -.018, 0);
  turn(handle, metal, [[.021, -.036], [.021, .523], [.019, .559], [.012, .578], [0, .58]]);
  driverTip(handle, metal, flat);
}

// Half-length clear pocket driver. The shaft shows through the fluted grip.
function miniSlotted(g: T.Group, resin: T.Material) {
  const handle = group(g, 'flathead');
  handle.rotation.z = Math.PI / 2;
  const metal = steel();
  turn(handle, resin, [
    [0, -.294], [.024, -.293], [.038, -.286], [.044, -.268], [.043, -.061],
    [.038, -.045], [.038, -.026], [.046, -.015], [.046, 0], [.012, 0],
  ]);
  for (let i = 0; i < 8; i++) {
    const a = arc * i / 8;
    block(handle, resin, .013, .19, .011, .041 * Math.sin(a), -.164, .041 * Math.cos(a), .005).rotation.y = a;
  }
  cylinder(handle, metal, .012, .228, 0, .021, 0);
  const tip = group(handle, 'flat-tip', 0, -.167, 0);
  tip.scale.set(.64, .56, .61);
  tip.rotation.y = Math.PI / 2;
  driverTip(tip, metal, true);
}

// The adjustment screw on some smart cubes has a single slot.
function driverTip(handle: T.Group, metal: T.Material, flat: boolean) {
  const blade = new T.Shape();
  blade.moveTo(-.021, .537);
  blade.lineTo(.021, .537);
  blade.lineTo(.02, .573);
  blade.lineTo(flat ? .024 : .006, .617);
  blade.lineTo(flat ? -.024 : -.006, .617);
  blade.lineTo(-.02, .573);
  blade.closePath();
  for (let i = 0; i < (flat ? 1 : 2); i++) {
    const geo = new T.ExtrudeGeometry(blade, { depth: .008, bevelThickness: .001, bevelSize: .001, bevelSegments: 1 });
    geo.translate(0, 0, -.004);
    mesh(handle, geo, metal, 0, 0, 0).rotation.y = i * Math.PI / 2;
  }
}

// Solar's stubby driver has deep scallops, a hexagonal shank and a short
// Phillips bit. The scallops are part of the mould, not a printed grip.
function shortDriver(g: T.Group, mat: T.Material) {
  const handle = group(g, 'handle');
  handle.rotation.z = Math.PI / 2;
  const body = turn(handle, mat, [
    [0, -.31], [.13, -.31], [.14, -.306], [.145, -.299], [.145, -.289],
    [.145, -.279], [.145, -.265], [.145, .024], [.145, .041], [.145, .051],
    [.144, .061], [.138, .067], [0, .067],
  ], 0, 0, 0, 64);
  const vertices = body.geometry.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const edge = Math.min(.054 - y, y + .294);
    const depth = T.MathUtils.smoothstep(edge, 0, .029) * .096;
    const scale = 1 - depth * Math.max(0, Math.cos(Math.atan2(x, z) * 8));
    vertices.setXYZ(i, scale * x, y, scale * z);
  }
  body.geometry.computeVertexNormals();
  const metal = steel();
  cylinder(handle, metal, .032, .167, 0, .142, 0, 6);
  cylinder(handle, metal, .019, .089, 0, .257, 0, 12);
  for (const angle of [0, Math.PI / 2]) {
    block(handle, metal, .039, .06, .012, 0, .287, 0, .005).rotation.y = angle;
  }
}

// The rear plug is magnetically retained. Pull it out along the handle
// before lifting the small spare bits free of their storage recess.
function xmanDriver(g: T.Group, mat: T.Material, opening: boolean) {
  const shell = group(g, 'handle');
  shell.rotation.z = Math.PI / 2;
  const ferrule = plastic(0x232427, .41, .17), steelBit = plastic(0x48454a, .316, .625);
  turn(shell, mat, [[0, -.016], [.081, -.016], [.097, .002], [.097, .409], [.092, .416],
    [.076, .416], [.076, .082], [0, .082]], 0, 0, 0, 8);
  cylinder(shell, ferrule, .064, .092, 0, -.062, 0, 16);
  for (let i = 0; i < 16; i++) {
    const a = i * arc / 16;
    cylinder(shell, mat, .008, .077, .063 * Math.sin(a), -.062, .063 * Math.cos(a), 5);
  }
  const plug = group(shell, 'cap', 0, .417, 0);
  cylinder(plug, mat, .095, .039, 0, .02, 0, 8);
  if (opening) {
    collar(plug, mat, .072, .059, .021, 0, -.009, 0, 8);
    cylinder(plug, steel(), .054, .006, 0, -.002);
  }
  const bit = (parent: T.Group, slot: 'slot' | 'cross' | 'hex') => {
    turn(parent, steelBit, [[0, -.125], [.019, -.121], [.019, -.029], [.027, -.021], [.027, .12],
      [.024, .125], [0, .125]], 0, 0, 0, 6);
    if (slot === 'hex') cylinder(parent, steelBit, .016, .041, 0, -.137, 0, 6);
    else {
      block(parent, steelBit, .038, .04, .009, 0, -.136, 0, .003);
      if (slot === 'cross') block(parent, steelBit, .01, .04, .038, 0, -.136, 0, .003);
    }
  };
  bit(group(shell, 'working-bit', 0, -.141, 0), 'hex');
  if (!opening) return;
  const spares = group(shell, 'stored-bits', 0, .252, 0);
  bit(group(spares, 'cross', 0, 0, -.033), 'cross');
  bit(group(spares, 'slot', 0, 0, .033), 'slot');
  return (p: number) => {
    plug.position.y = .417 + .388 * T.MathUtils.smoothstep(p, 0, .693);
    spares.position.y = .252 + .352 * T.MathUtils.smoothstep(p, .283, 1);
    const spread = .055 * T.MathUtils.smoothstep(p, .852, 1);
    spares.children[0].position.z = -.033 - spread;
    spares.children[1].position.z = .033 + spread;
  };
}

// The 4x4 tool is a stamped eye with an exposed bit. Only Apex lists
// a loose split ring. The 5x5 has its own folding tool instead.
function vinKey(g: T.Group, mat: T.Material) {
  const outline = new T.Shape(), eye = new T.Path();
  outline.moveTo(-.287, -.083);
  outline.bezierCurveTo(-.394, -.083, -.394, .083, -.287, .083);
  outline.quadraticCurveTo(-.101, .093, -.028, .047);
  outline.lineTo(.027, .037);
  outline.lineTo(.027, -.037); outline.lineTo(-.028, -.047);
  outline.quadraticCurveTo(-.101, -.093, -.287, -.083);
  eye.absarc(-.278, 0, .039, 0, arc, true);
  outline.holes.push(eye);
  plate(g, mat, outline, .026, 0, .006);
  const black = plastic(0x14171b, .28, .68);
  const axis = group(g, 'bit');
  axis.rotation.z = -Math.PI / 2;
  axis.scale.set(.99, .61, .99);
  turn(axis, black, [[0, -.094], [.009, -.091], [.046, .051], [.044, .415],
    [.032, .453], [.024, .539], [.013, .579], [0, .58]], 0, 0, 0, 12);
  driverTip(axis, black, false);
}

function splitRing(g: T.Group, mat: T.Material, x: number, radius: number) {
  for (const y of [-.011, .011]) {
    const loop = mesh(g, new T.TorusGeometry(radius, .012, 7, 39, 1.936 * Math.PI), mat, x, y, 0);
    loop.rotation.x = Math.PI / 2;
  }
}

// VIN 5x5 ships with a closed, pocket-sized tool on a split loop. The
// retailer's flat-lay shows the outside only, so leave the bit stowed.
function vinDriver(g: T.Group, mat: T.Material) {
  const metal = steel(), rim = plastic(0x41454a, .25, .42);
  const shape = new T.Shape(), eyelet = new T.Path();
  shape.moveTo(-.329, -.096);
  shape.bezierCurveTo(-.47, -.095, -.47, .096, -.329, .096);
  shape.lineTo(.023, .096);
  shape.quadraticCurveTo(.171, .098, .192, .044);
  shape.lineTo(.192, -.044); shape.quadraticCurveTo(.171, -.098, .023, -.096); shape.closePath();
  eyelet.absarc(.133, 0, .031, 0, arc, true);
  shape.holes.push(eyelet);
  for (const y of [-.029, .029]) plate(g, mat, shape, .024, y, .006);
  plate(g, metal, shape, .013, 0, .003);
  collar(g, rim, .045, .026, .099, .133, 0, 0);
  cylinder(g, rim, .027, .098, -.338, 0, 0, 18);
  cylinder(g, metal, .019, .1, -.338, 0, 0, 18);
  block(g, rim, .254, .005, .023, -.087, .045, .057, .002);
  const link = mesh(g, new T.TorusGeometry(.067, .012, 7, 22), rim, .199, 0, 0);
  link.scale.x = 1.12;
  splitRing(g, rim, .353, .104);
}

function tuningWand(g: T.Group, mat: T.Material, metal: T.Material) {
  cylinder(g, mat, .032, .46, 0, 0, .048, 12).rotation.x = Math.PI / 2;
  turn(g, mat, [[.024, .234], [.042, .252], [.068, .283], [.08, .325], [0, .329]], 0, 0, 0, 16)
    .rotation.x = Math.PI / 2;
  socket(g, mat, .081, .356, .067, 2);
  collar(g, mat, .052, .018, .047, 0, 0, -.169, 8).rotation.x = Math.PI / 2;
  cylinder(g, metal, .018, .109, 0, 0, -.234, 6).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) collar(g, mat, .037, .03, .019, 0, 0, -.117 + i * .045).rotation.x = Math.PI / 2;
}

export function tool({ g, choice: { product }, part }: PartModel) {
  const moyu = product.brand === 'MoYu';
  const gan = product.brand === 'GAN';
  const cross = moyu && ['tool', 'key', 'wrench'].includes(part.kind) &&
    !['socket', 'magnet'].includes(part.print ?? '') && product.id !== '222-weipo-v5-ai';
  const color = part.color ?? (cross ? 0x9baeb8 : part.kind === 'driver' ? moyu ? 0x1758cd : 0x292c32 : white);
  const mat = (part.clear ?? cross) ? clearResin(color, cross ? .48 : .44, .94) : plastic(color);
  switch (part.kind) {
    case 'driver':
      if (product.id === '444-vin-v2') {
        vinKey(g, mat);
      } else if (product.id === '555-vin') {
        vinDriver(g, mat);
      } else if (part.print === 'mini-slotted') {
        miniSlotted(g, mat);
      } else if (part.print === 'short') {
        shortDriver(g, mat);
      } else if (part.print === 'stub') {
        const metal = steel();
        lobedSocket(g, mat, true);
        cylinder(g, metal, .025, .195, 0, 0, .174, 10).rotation.x = Math.PI / 2;
        for (let i = 0; i < 2; i++) {
          block(g, metal, .013, .037, .061, 0, 0, .278, .003).rotation.z = i * Math.PI / 2;
        }
      } else if (part.print === 'Bell V2' || product.id === 'skewb-wingy-v2') {
        return xmanDriver(g, mat, part.print === 'Bell V2');
      } else driver(g, mat, steel(), moyu ? mat : plastic(part.accent ?? 0x17171d, .47),
        moyu, part.print === 'slotted' || part.name?.[1] === 'Flat-head screwdriver');
      break;
    case 'opener':
      if (gan) return ganOpener(g, mat, true);
      else {
        const pry = rectangle(.292, .47, .087);
        const hole = new T.Path();
        hole.absarc(0, .119, .049, 0, arc, true);
        pry.holes.push(hole);
        const p = plate(g, mat, pry, .035, 0, .005);
        const coords = p.geometry.getAttribute('position');
        for (let i = 0; i < coords.count; i++) {
          const taper = T.MathUtils.smoothstep(coords.getZ(i), 0, .241);
          coords.setX(i, coords.getX(i) * (1 - .649 * taper));
          coords.setY(i, coords.getY(i) * (1 - .777 * taper));
        }
        p.geometry.computeVertexNormals();
      }
      break;
    default:
      if (part.print === 'socket' && !product.id.startsWith('222-weipo')) {
        lobedSocket(g, mat, false);
      } else if (part.print === 'magnet') {
        block(g, mat, .063, .041, .403, 0, 0, 0, .008);
        for (const x of [-.021, .021]) block(g, mat, .018, .032, .046, x, 0, .219, .003);
        block(g, mat, .041, .026, .047, 0, 0, -.218, .004);
      } else if (part.print === 'GES') {
        collar(g, mat, .055, .036, .449, 0, 0, 0, 6).rotation.x = Math.PI / 2;
        for (let i = 0; i < 5; i++) collar(g, mat, .058, .041, .014, 0, 0, -.189 + i * .088, 6)
          .rotation.x = Math.PI / 2;
        collar(g, mat, .074, .052, .08, 0, 0, .239, 6).rotation.x = Math.PI / 2;
      } else if (part.print === 'shaft') {
        turn(g, steel(), [[0, -.315], [.014, -.314], [.014, -.135], [.026, -.127],
          [.026, .224], [.032, .23], [.032, .305], [0, .306]], 0, 0, 0, 8).rotation.z = Math.PI / 2;
      } else if (part.print === 'SQ-1') {
        collar(g, mat, .123, .091, .223, 0, 0, 0, 20).rotation.x = Math.PI / 2;
        for (const side of [-1, 1]) {
          socket(g, mat, .129, side * .102, .028, 3);
          block(g, mat, .037, .031, .158, 0, .118 * side, 0, .009);
        }
      } else if (product.id.startsWith('222-weipo')) {
        const resin = clearResin(0xc5d3e3, .267, .93);
        turn(g, resin, [[0, -.183], [.056, -.172], [.031, -.091], [.028, .115],
          [.078, .151], [.078, .169], [0, .169]]).rotation.x = Math.PI / 2;
        socket(g, resin, .078, .182, .027, 3);
      } else if (product.id === '222-gan251-ui' || part.print === 'pin') {
        if (part.kind === 'key' || part.kind === 'pin') {
          const flat = part.print === 'pin';
          const head = rectangle(flat ? .066 : .122, .231, flat ? .029 : .054);
          if (!flat) {
            const hole = new T.Path();
            hole.absarc(0, .058, .024, 0, arc, true);
            head.holes.push(hole);
          }
          plate(g, flat ? steel() : mat, head, .018, 0, .003);
          cylinder(g, steel(), .008, .153, 0, 0, .174, 10).rotation.x = Math.PI / 2;
        } else {
          const blue = clearResin(part.color ?? 0x3a81ec, .59);
          collar(g, blue, .072, .047, .385, 0, 0, 0, 8).rotation.x = Math.PI / 2;
          for (const side of [-1, 1]) socket(g, blue, .079, side * .198, .063, 3);
        }
      }
      else if (product.brand === 'HuaMeng') {
        const torch = clearResin(part.color ?? 0x7eb7ff, .68);
        socket(g, torch, .117, .256, .132, 3);
        turn(g, torch, [[.023, -.346], [.024, -.121], [.031, .145], [.117, .208], [0, .211]])
          .rotation.x = Math.PI / 2;
        cylinder(g, steel(), .017, .135, 0, 0, -.372).rotation.x = Math.PI / 2;
      }
      else if (cross) crossKey(g, mat);
      else if (gan) ganKey(g, mat);
      else if (part.kind === 'wrench') {
        const metal = part.color ? mat : steel();
        cylinder(g, metal, .022, .627, .039, 0, 0, 6).rotation.z = Math.PI / 2;
        tube(g, metal, [[-.272, 0, 0], [-.305, 0, .013], [-.322, 0, .05]], .021);
        cylinder(g, metal, .022, .218, -.322, 0, .156, 6).rotation.x = Math.PI / 2;
      } else tuningWand(g, mat, steel());
  }
}

function coil(g: T.Group, mat: T.Material, radius: number, height: number, gauge: number, turns: number, y = 0) {
  const points = [];
  for (let i = 0; i <= turns * 16; i++) {
    const t = i / (turns * 16);
    const a = arc * turns * t;
    // End coils are pitched closer to one another at the spring seats.
    const axial = t - Math.sin(arc * t) * .062;
    points.push(new T.Vector3(radius * Math.cos(a), (axial - .5) * height, radius * Math.sin(a)));
  }
  const path = new T.CatmullRomCurve3(points);
  mesh(g, new T.TubeGeometry(path, turns * 18, gauge, 6, false), mat, 0, y, 0);
}

function screw(g: T.Group, metal: T.Material) {
  cylinder(g, metal, .021, .466, 0, -.033, 0, 18);
  coil(g, metal, .023, .277, .005, 14, -.123);
  turn(g, metal, [[0, .19], [.055, .19], [.069, .196], [.073, .221], [.061, .234], [0, .234]]);
  const drive = plastic(0x2c3038, .44, .34);
  for (const sign of [0, 1]) block(g, drive, .075, .006, .016, 0, .233, 0, .002).rotation.y = sign * Math.PI / 2;
}

function rod(g: T.Group, mat: T.Material, metal: T.Material) {
  // Lay the shaft flat, disc facing the viewer. The silver end is a separate insert.
  turn(g, mat, [
    [0, -.171], [.019, -.167], [.026, -.159], [.025, -.149], [.021, -.143],
    [.021, -.109], [.026, -.103], [.027, .088], [.042, .105],
    [.048, .11], [.048, .147], [.043, .152], [.038, .152], [.038, .131], [0, .131],
  ], 0, 0, 0, 18).rotation.x = Math.PI / 2;
  cylinder(g, metal, .037, .029, 0, 0, .147).rotation.x = Math.PI / 2;
  for (const sign of [-1, 1]) block(g, mat, .012, .014, .18, .026 * sign, 0, -.003, .002);
}

function nut(g: T.Group, mat: T.Material) {
  const body = new T.Shape(), hole = new T.Path();
  for (let i = 0; i < 6; i++) {
    const x = .067 * Math.sin(arc * i / 6), z = .067 * Math.cos(arc * i / 6);
    if (!i) body.moveTo(x, z);
    else body.lineTo(x, z);
  }
  body.closePath();
  hole.absarc(0, 0, .031, 0, arc, true);
  body.holes.push(hole);
  plate(g, mat, body, .056, 0, .002, 4);
  coil(g, mat, .031, .045, .003, 3);
}

// MGC2 Beta ships a packet of replacement feet without magnets. Photographs
// show the clips in a loose pile, not a countable array of installed parts.
function innerFeetPacket(parent: T.Group, hue: number) {
  const bag = group(parent, 'inner-feet-packet');
  const film = clearResin(0xe4edf8, .087, .3);
  const seam = clearResin(0xf5f9ff, .32, .49);
  const strip = plastic(0xe94234, .42);
  for (const face of [1, -1]) {
    const surface = new T.PlaneGeometry(.608, .804, 22, 26).rotateX(-Math.PI / 2);
    const p = surface.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const side = Math.min(1, (.305 - Math.abs(x)) / .054);
      const end = Math.min(1, Math.max(0, Math.min(z + .298, .403 - z)) / .066);
      const fold = .0045 * Math.sin(37 * x - 8 * z) + .002 * Math.sin(72 * (x + z));
      p.setY(i, face * (.002 + side * end * (.086 + fold)) + fold);
    }
    surface.computeVertexNormals();
    mesh(bag, surface, film, 0, 0, 0).renderOrder = face > 0 ? 3 : 1;
    block(bag, strip, .606, .002, .008, 0, face * .008, -.384);
  }
  for (const x of [-.302, .302]) block(bag, seam, .007, .008, .802, x, 0, 0);
  for (const z of [-.332, -.319, .398]) block(bag, seam, .608, .009, .009, 0, 0, z, .003);
  const clip = group(bag, 'clip');
  const resin = clearResin(hue, .72, .62);
  const rim = rectangle(.12, .093, .024);
  const slot = new T.Path();
  slot.absellipse(0, 0, .027, .021, 0, arc, true, 0);
  rim.holes.push(slot);
  plate(clip, resin, rim, .023, 0, .002, 4);
  for (const x of [-.044, .044]) {
    block(clip, resin, .016, .036, .045, x, .025, 0, .002);
    block(clip, resin, .025, .012, .049, x * 1.08, .044, 0, .002);
  }
  // Bake the clip's local lugs once, before clones share their buffers.
  batch(clip, true);
  const positions = [
    [-.142, -.038, .241, .36], [.023, -.04, .24, -.61], [.166, -.034, .21, .63],
    [-.137, -.04, .076, -.88], [.015, -.038, .07, .25], [.161, -.041, .05, 1.19],
    [-.086, -.033, -.095, -.31], [.085, -.043, -.127, .83],
    [-.073, .029, .154, -.52], [.096, .025, .12, 1.45], [-.008, .026, -.031, .53],
  ];
  positions.forEach(([x, y, z, angle], i) => {
    const node = i ? clip.clone() : clip;
    node.position.set(x, y, z);
    node.rotation.set(.12 * Math.sin(i), angle, .17 * Math.cos(1.7 * i));
    if (i) bag.add(node);
  });
}

export function spare({ g, part, choice }: PartModel) {
  if (part.kind === 'foot' && choice.product.id === '222-mgc2-beta')
    return innerFeetPacket(g, part.color ?? 0xef4f36);
  const metal = part.color === undefined ? steel() : plastic(part.color, .31, .43);
  const mat = part.clear ? clearResin(part.color, .42) : plastic(part.color ?? white);
  switch (part.kind) {
    case 'rod':
      rod(g, mat, steel());
      break;
    case 'magnet':
      if (part.print === 'stack') {
        // A group is represented by a short stack, not an exact quantity.
        for (let i = 0; i < 9; i++) {
          turn(g, metal, [[0, -.016], [.036, -.016], [.038, -.014], [.038, .014], [.036, .016], [0, .016]],
            (i - 4) * .033, 0, 0, 16).rotation.z = Math.PI / 2;
        }
        break;
      }
      turn(g, metal, [[0, -.018], [.036, -.018], [.038, -.016], [.038, .016], [.036, .018], [0, .018]]);
      break;
    case 'spring':
      coil(g, metal, .063, .227, .009, 8);
      g.rotation.z = Math.PI / 2;
      break;
    case 'screw':
      screw(g, metal);
      g.rotation.z = Math.PI / 2;
      break;
    case 'nut':
      nut(g, part.print === 'GES' ? mat : metal);
      break;
    case 'ring':
      if (part.print === 'VIN4') return splitRing(g, metal, 0, .154);
      collar(g, metal, .106, .047, .045);
      break;
    case 'washer':
      collar(g, metal, .071, .032, .014);
      break;
    case 'spacer':
      collar(g, mat, .102, .042, .045);
      collar(g, mat, .067, .042, .053, 0, .047);
      break;
    case 'cap':
      if (part.print === 'dial') return dial(g, mat, part.color === 0x151619);
      if (part.print === 'gear') {
        collar(g, mat, .13, .116, .038);
        collar(g, mat, .118, .029, .018);
        collar(g, mat, .033, .014, .05);
        for (let i = 0; i < 12; i++) {
          const a = i * arc / 12;
          block(g, mat, .029, .032, .027, .139 * Math.sin(a), 0, .139 * Math.cos(a), .005).rotation.y = a;
        }
        break;
      }
      if (part.print === 'Megaminx') return megaminxFace(g, mat);
      if (choice.product.brand === 'MoYu' && part.count === 6) {
        const resin = clearResin(part.color ?? 0xa6c7f4, .66);
        collar(g, resin, .102, .052, .027);
        collar(g, resin, .074, .052, .04, 0, -.031);
        for (let i = 0; i < 8; i++) {
          const a = i * arc / 8;
          block(g, resin, .033, .019, .024, .09 * Math.sin(a), .019, .09 * Math.cos(a), .003).rotation.y = a;
        }
        break;
      }
      plate(g, mat, rectangle(.302, .302, .067), .037, .018, .008);
      wall(g, mat, .288, .063, .016, () => -.018, () => .005);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        block(g, mat, .048, .041, .012, .116 * Math.sin(a), -.027, .116 * Math.cos(a), .004).rotation.y = a;
        block(g, mat, .047, .013, .018, .119 * Math.sin(a), -.046, .119 * Math.cos(a), .003).rotation.y = a;
      }
      break;
    case 'pin':
      if (part.print === 'bit') {
        turn(g, metal, [[0, -.181], [.021, -.168], [.021, -.031], [.034, -.025],
          [.034, .109], [.028, .116], [0, .116]], 0, 0, 0, 6).rotation.z = Math.PI / 2;
        break;
      }
      turn(g, metal, [[0, -.136], [.01, -.136], [.013, -.127], [.013, .112], [.033, .12], [.029, .129], [0, .13]])
        .rotation.z = Math.PI / 2;
      break;
    case 'foot':
      turn(g, mat, [[0, -.154], [.073, -.154], [.105, -.119], [.104, -.088], [.051, -.063],
        [.048, .037], [.067, .057], [.069, .091], [.056, .107], [0, .107]], 0, 0, 0, 12);
      collar(g, mat, .112, .055, .011, 0, -.091);
      cylinder(g, metal, .042, .016, 0, -.158);
      break;
  }
}

export function care({ g, part, choice }: PartModel) {
  const mat = plastic(part.color ?? white, .42);
  if (part.kind === 'brush') {
    cylinder(g, mat, .051, .561, 0, 0, .136, 14).rotation.x = Math.PI / 2;
    cylinder(g, steel(), .063, .173, 0, 0, -.212).rotation.x = Math.PI / 2;
    const hair = plastic(part.accent ?? 0x98866f, .86);
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4, r = Math.sqrt(i / 32) * .053;
      const tuft = cylinder(g, hair, .011, .204 + .007 * Math.sin(i), Math.cos(a) * r * 1.16,
        Math.sin(a) * r * 1.16, -.388, 6);
      tuft.rotation.set(Math.PI / 2 - .1 * Math.sin(a), -.1 * Math.cos(a), 0, 'YXZ');
    }
  } else {
    const bottle = group(g, 'bottle');
    bottle.rotation.x = -Math.PI / 2;
    turn(bottle, mat, [[0, -.406], [.131, -.406], [.139, -.395], [.139, .013], [.13, .058], [.074, .103], [.069, .154], [0, .154]]);
    const nozzle = plastic(part.accent ?? 0x20232f);
    cylinder(bottle, nozzle, .091, .109, 0, .148);
    for (let i = 0; i < 20; i++) {
      const a = i * arc / 20;
      cylinder(bottle, nozzle, .006, .104, Math.cos(a) * .09, .148, Math.sin(a) * .09, 6);
    }
    turn(bottle, nozzle, [[.071, .2], [.05, .235], [.017, .363], [.012, .37], [0, .37]]);
    const ink = printSurface(384, 202, c => drawBrand(c, choice, 38, 21, 308, 160), 0xf7f7f4);
    mesh(bottle, new T.CylinderGeometry(.14, .14, .289, 24, 1, true, -1.2, 2.4), ink, 0, -.171, 0);
  }
}


function lobedSocket(g: T.Group, mat: T.Material, closed: boolean) {
  const grip = new T.Shape();
  for (let i = 0; i < 48; i++) {
    const a = arc * i / 48;
    const radius = .123 + .009 * Math.cos(a * 6);
    if (!i) grip.moveTo(0, radius);
    else grip.lineTo(Math.sin(a) * radius, Math.cos(a) * radius);
  }
  grip.closePath();
  const bore = new T.Path(); bore.absarc(0, 0, .066, 0, arc, true);
  grip.holes.push(bore);
  const barrel = plate(g, mat, grip, .216, 0, .005);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0, -.103);
  collar(g, mat, .084, .055, .164, 0, 0, 0, 6).rotation.x = Math.PI / 2;
  if (closed) cylinder(g, mat, .069, .023, 0, 0, .093).rotation.x = Math.PI / 2;
  else for (const sign of [-1, 1]) block(g, mat, .024, .022, .031, 0, sign * .079, .115, .003);
}

function dial(g: T.Group, mat: T.Material, black: boolean) {
  const ink = black ? '#f0f0eb' : '#202023';
  cylinder(g, mat, .147, .026, 0, 0, 0, 64);
  collar(g, mat, .132, .092, .036, 0, -.016, 0, 48);
  collar(g, steel(), .017, .009, .052, 0, -.006);
  for (let i = 0; i < 12; i++) {
    const a = i * arc / 12;
    block(g, mat, .024, .017, .028, .132 * Math.sin(a), -.021, .132 * Math.cos(a), .004).rotation.y = a;
  }
  const layer = printSurface(384, 384, c => {
    c.translate(192, 192);
    for (let i = 0; i < 12; i++) {
      c.beginPath(); c.arc(0, -146, i ? 8 : 11, 0, arc);
      c.fillStyle = i ? ink : '#eec34e'; c.fill(); c.rotate(arc / 12);
    }
    c.beginPath(); c.moveTo(0, -117); c.lineTo(19, -58); c.lineTo(6, -58);
    c.lineTo(6, -16); c.lineTo(-6, -16); c.lineTo(-6, -58); c.lineTo(-19, -58);
    c.fillStyle = ink; c.closePath(); c.fill();
  });
  decal(g, layer, .284, .284, 0, .0136, 0);
}

// A complete colour conversion replaces the centre and five alternating
// pairs of edge and corner covers. Leave a gap between all eleven caps.
function megaminxFace(g: T.Group, mat: T.Material) {
  const ring = (r: number) => Array.from({ length: 5 }, (_, i) =>
    new T.Vector2(Math.sin(i * arc / 5), Math.cos(i * arc / 5)).multiplyScalar(r));
  const outer = ring(.517), inner = ring(.192);
  const tile = (corners: T.Vector2[]) => {
    const centre = corners.reduce((v, p) => v.add(p), new T.Vector2()).multiplyScalar(1 / corners.length);
    const face = corners.map(p => p.clone().lerp(centre, .113));
    const path = new T.Shape(face); path.closePath();
    plate(g, mat, path, .056, .026, .008);
    collar(g, mat, .043, .026, .06, centre.x, -.032, -centre.y, 14);
  };
  tile(inner);
  for (let i = 0; i < 5; i++) {
    const next = (i + 1) % 5, prev = (i + 4) % 5;
    const a = outer[i].clone().lerp(outer[next], .333);
    tile([outer[i], a, inner[i], outer[i].clone().lerp(outer[prev], .333)]);
    tile([a, outer[next].clone().lerp(outer[i], .333), inner[next], inner[i]]);
  }
}
