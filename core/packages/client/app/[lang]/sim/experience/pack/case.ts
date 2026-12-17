import * as T from 'three';
import { block, decal, group, mesh, plate, plastic, rectangle, wall } from './forms';
import type { Ink } from './print';

const hingeZ = -.595;
const shell = 1.112;
const radius = .102;
const stock = .021;

function barrel(parent: T.Group, material: T.Material, x: number, y: number, dir: number) {
  const tube = new T.Shape();
  tube.absarc(0, 0, .029, 0, Math.PI * 2, false);
  const hole = new T.Path();
  hole.absarc(0, 0, .016, 0, Math.PI * 2, true);
  tube.holes.push(hole);
  const part = plate(parent, material, tube, .207, 0, .0015);
  part.geometry.center();
  part.position.set(x, y, hingeZ);
  part.rotation.z = Math.PI / 2;
  block(parent, material, .195, .03, .058, x, y + dir * .031, hingeZ + .029, .006);
}

function latch(parent: T.Group, resin: T.Material, y: number) {
  const outline = new T.Shape();
  outline.moveTo(-.088, -.078);
  outline.lineTo(-.088, 0);
  outline.absarc(0, 0, .088, Math.PI, 0, true);
  outline.lineTo(.088, -.078);
  outline.closePath();
  const cutout = new T.Path();
  cutout.moveTo(-.046, .002);
  cutout.lineTo(.046, .002);
  cutout.lineTo(.046, .038);
  cutout.lineTo(-.046, .038);
  cutout.closePath();
  outline.holes.push(cutout);
  const tab = new T.ExtrudeGeometry(outline, { depth: .012, bevelSize: .002, bevelThickness: .002, bevelSegments: 2 });
  mesh(parent, tab, resin, 0, y, .515);
}

export function ganCase(base: T.Group, lid: T.Group, slot: T.Group, edition: string, ink: Ink) {
  const taller = edition !== 'max-l';
  const violet = edition === 'amyth';
  const pink = edition === 'aqualis';
  const clear = violet || pink;
  const height = taller ? 1.23 : 1.106;
  // The upper front corner must fit inside the arc swept out by the latch
  // side of the lid. MAX-L has no rod compartment, so its hinge sits lower.
  const hingeY = taller ? .969 : .831;
  const hue = violet ? 0xddacf0 : pink ? 0xffbccc : 0xfefdf9;
  const resin = new T.MeshPhysicalMaterial({
    color: hue, roughness: clear ? .22 : .31, clearcoat: .34, clearcoatRoughness: .26,
    transparent: clear, opacity: clear ? .38 : 1, depthWrite: !clear,
  });
  const molding = plastic(violet ? 0xdb91f3 : pink ? 0xff9db0 : 0xf8f5eb);
  const seam = (z: number) => hingeY - (z + shell / 2) * (taller ? .521 : .492);
  const steel = plastic(0xadada8, .21, .66);

  slot.position.y = taller ? .679 : .541;
  lid.position.set(0, hingeY, hingeZ);
  // Lid meshes are drawn in the case's coordinates, then brought back to
  // the pin. The split climbs toward the hinge so it clears the puzzle.
  const cap = group(lid, 'cover', 0, -hingeY, -hingeZ);
  wall(base, resin, shell, radius, stock, () => .018, seam);
  wall(cap, resin, shell, radius, stock, z => seam(z) + .006, () => height - .018);
  const flat = rectangle(shell - .009, shell - .009, radius - .0045);
  plate(base, resin, flat, .022, .011, .004);
  plate(cap, resin, flat, .022, height - .011, .004);
  mesh(base, new T.CylinderGeometry(.012, .012, .915, 16), steel, 0, hingeY, hingeZ).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    barrel(base, molding, side * .348, hingeY, -1);
    barrel(cap, molding, side * .132, hingeY, 1);
  }
  latch(base, molding, seam(shell / 2));
  block(cap, molding, .077, .017, .018, 0, seam(shell / 2) + .023, .537, .006);
  const mark = ink(1.13, p => p.logo(0, 0, 1000, clear ? '#f5dcff' : '#ebe5d6', true), 128);
  decal(base, mark, .148, .167, 0, .207, shell / 2 + .001, 'front');
  if (!clear && taller) {
    const warning = ink(.48, ({ ctx }) => {
      ctx.fillStyle = '#f7f6f4';
      ctx.fillRect(0, 0, 1000, 480);
      ctx.strokeStyle = '#c24435';
      ctx.lineWidth = 11;
      ctx.stroke(new Path2D('M80 157 L135 49 L190 157 Z M135 87 V124 M135 134 V146'));
      ctx.fillStyle = '#2f2f39';
      ctx.font = '600 51px "Heiti SC", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('磁力棒的更换及放置请按', 228, 96);
      ctx.fillText('指示操作，勿暴力拆装。', 228, 159);
      ctx.font = '59px Arial';
      ctx.fillText('Please follow the instructions', 64, 235, 870);
      ctx.fillText('when dealing with the magnetic', 64, 305, 870);
      ctx.fillText('rods. Avoid violent disassembly.', 64, 375, 870);
    }, 512);
    decal(cap, warning, .881, .423, 0, .647, shell / 2 + .001, 'front');
  }
}

// A push-fit foot has a wider stop, short neck, and a silver disc at one end.
function rod(parent: T.Group, index: number, mat: T.Material, disc: T.Material, x: number, y: number, z: number, angle: number) {
  const part = group(parent, 'rod-' + index, x, y, z);
  part.rotation.x = angle;
  const profile = [
    [0, -.169], [.014, -.165], [.025, -.151], [.026, -.144], [.02, -.14],
    [.02, -.124], [.029, -.119], [.029, -.098], [.025, -.091], [.017, -.088],
    [.017, .063], [.025, .07], [.027, .096], [.039, .098], [.043, .102],
    [.043, .157], [.041, .161], [.033, .161], [.031, .158], [0, .158],
  ];
  const shape = new T.LatheGeometry(profile.map(([r, v]) => new T.Vector2(r, v)), 28);
  mesh(part, shape, mat, 0, 0, 0);
  const cap = new T.CylinderGeometry(.031, .031, .008, 18);
  mesh(part, cap, disc, 0, .162, 0);
}

function tower(root: T.Group, white: T.Material, blue: T.Material, green: T.Material, silver: T.Material) {
  // 57 mm MAX-L has a second stamp-sized case with an eight-rod insert on
  // either side. The cube case has a plain floor on this edition.
  const rods = group(root, 'rods', .664, .067, -.297);
  const cover = group(root, 'plate', .664, .458, -.297);
  const insert = group(rods, 'rodsInsert', 0, .381);
  const end = rectangle(.463, .463, .063);
  wall(rods, white, .47, .064, .02, () => .016, () => .378);
  wall(cover, white, .47, .064, .02, () => 0, () => .362);
  plate(rods, white, end, .02, .01);
  plate(cover, white, end, .02, .366);
  const rack = rectangle(.423, .423, .051);
  const collar = new T.Shape();
  collar.absarc(0, 0, .042, 0, Math.PI * 2, false);
  const bore = new T.Path();
  bore.absarc(0, 0, .031, 0, Math.PI * 2, true);
  collar.holes.push(bore);
  for (let i = 0; i < 9; i++) {
    if (i === 4) continue;
    const x = (i % 3 - 1) * .127;
    const z = (Math.floor(i / 3) - 1) * .127;
    const n = i < 4 ? i : i - 1;
    const socket = new T.Path();
    socket.absarc(x, -z, .032, 0, Math.PI * 2, true);
    rack.holes.push(socket);
    const sleeve = plate(insert, white, collar, .078, 0, .001);
    sleeve.position.x = x;
    sleeve.position.z = z;
    rod(insert, n, blue, silver, x, .172, z, 0);
    rod(insert, n + 8, green, silver, x, -.172, z, Math.PI);
  }
  plate(insert, white, rack, .03, 0, .0015);
  return { rods, plate: cover, rodsInsert: insert };
}

export function magnetTray(root: T.Group, base: T.Group, edition: string) {
  const violet = edition === 'amyth', pink = edition === 'aqualis';
  const white = plastic(violet ? 0xdeb4f5 : pink ? 0xffdae1 : 0xfffbf2);
  const blue = plastic(violet ? 0xc12eaf : pink ? 0xf29bae : 0x67d5f3, .22);
  const green = plastic(violet ? 0xf7e7ff : pink ? 0xfff1f4 : 0x5ce7a5, .22);
  const silver = plastic(0xd1d6d8, .27, .42);
  if (edition === 'max-l') return tower(root, white, blue, green, silver);

  const rods = group(base, 'rods', 0, .102);
  rods.rotation.x = Math.PI;
  const tray = group(rods, 'insert', 0, -.069);
  const well = rectangle(.982, .982, .074);
  for (const dx of [-.206, .206]) {
    const hole = rectangle(.276, .134, .044).getPoints().map(p => new T.Vector2(p.x + dx, p.y));
    well.holes.push(new T.Path(hole));
  }
  plate(tray, white, well, .018, .009);
  // The finger plate protrudes slightly beyond the guide walls.
  wall(tray, white, .969, .075, .011, () => .016, () => .039);
  wall(tray, white, .949, .065, .018, () => .016, () => .099);
  const plug = new T.Shape();
  plug.absarc(0, 0, .049, 0, Math.PI * 2, false);
  const socket = new T.Path();
  socket.absarc(0, 0, .039, 0, Math.PI * 2, true);
  plug.holes.push(socket);
  plate(tray, white, plug, .072, .054, .0015);
  const prong = new T.Shape();
  prong.moveTo(.019, .016);
  prong.lineTo(.034, .016);
  prong.lineTo(.034, .074);
  prong.lineTo(.03, .081);
  prong.lineTo(.023, .081);
  prong.lineTo(.018, .078);
  prong.lineTo(.021, .074);
  prong.closePath();
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * .108;
      rod(tray, sign > 0 ? i : i + 8, sign > 0 ? blue : green, silver, x, .066, sign * .264, (i % 2 ? -1 : 1) * Math.PI / 2);
      for (const dir of [-1, 1]) {
        const lug = new T.ExtrudeGeometry(prong, { depth: .045, bevelEnabled: false });
        lug.translate(0, 0, -.0225);
        mesh(tray, lug, white, x, 0, sign * .26).rotation.y = dir > 0 ? 0 : Math.PI;
      }
    }
  }
  return { rods, plate: undefined, rodsInsert: undefined };
}
