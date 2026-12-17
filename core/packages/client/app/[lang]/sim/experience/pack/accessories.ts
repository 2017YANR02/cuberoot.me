import * as T from 'three';
import { block, decal, group, mesh, plate, plastic, rectangle, tube, wall } from './forms';
import { artwork, identityBack, type Ink } from './print';

// Sweep a flat strip over the cloth. A small crown catches the rim light on
// the satin. The left and right tails stay inside the folded bag's footprint.
function ribbon(g: T.Group, satin: T.Material, side: number, points: number[][], width: number) {
  const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(side * x, y, z)));
  const strip = new T.PlaneGeometry(1, 1, 32, 2);
  const p = strip.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + .5, v = p.getY(i);
    const center = path.getPointAt(u);
    const along = path.getTangentAt(u);
    p.setXYZ(i, center.x + width * v * along.z, center.y - .012 * v * v, center.z - width * v * along.x);
  }
  strip.computeVertexNormals();
  mesh(g, strip, satin, 0, 0, 0);
}

function fabricBag(g: T.Group, edition: string, ink: Ink) {
  const violet = edition === 'amyth', pink = edition === 'aqualis';
  const textile = plastic(pink ? 0x858893 : 0x1c1b21, .95);
  const satin = plastic(pink ? 0xf2638e : violet ? 0x9b35ca : 0x16151b, .48);
  const face = ink(1, paper => {
    artwork(paper, edition, 'bag');
    const c = paper.ctx;
    c.lineWidth = 1.5;
    for (let i = -1000; i < 1000; i += 10) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 1000, 1000);
      c.strokeStyle = '#ffffff14';
      c.stroke();
      c.beginPath();
      c.moveTo(i + 1000, 0);
      c.lineTo(i, 1000);
      c.strokeStyle = '#00000039';
      c.stroke();
    }
    c.setLineDash([6, 6]);
    c.lineWidth = 2;
    c.strokeStyle = '#fff3';
    c.strokeRect(16, 72, 968, 909);
  });
  face.roughness = .96;
  const cloth = new T.PlaneGeometry(1.06, 1.02, 44, 34);
  cloth.rotateX(-Math.PI / 2);
  const pos = cloth.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const pleat = Math.sin(43 * x - 10 * z) + .5 * Math.cos(x * 71 + z * 8);
    const ripple = .006 * Math.sin(x * 8 + z * 3) + .004 * Math.cos(x * 14 - z * 5);
    const falloff = Math.exp(-6 * (z + .51));
    pos.setXYZ(i, x * (1 + .009 * Math.sin(15 * z)), ripple + .012 * pleat * falloff, z + .008 * Math.sin(7 * x));
  }
  cloth.computeVertexNormals();
  mesh(g, cloth, face, 0, .031, .027);
  block(g, textile, 1.062, .041, 1.053, 0, -.006, .009, .018);
  block(g, textile, 1.064, .069, .106, 0, .015, -.496, .034);
  if (pink || violet) block(g, satin, .096, .027, .086, 0, .067, -.424, .013);
  for (const sign of [1, -1]) {
    if (pink || violet) {
      ribbon(g, satin, sign, [
        [.024, .057, -.41], [.193, .063, -.468], [.301, .073, -.494],
        [.342, .069, -.446], [.281, .057, -.411], [.024, .06, -.435],
      ], .068);
      ribbon(g, satin, sign, [
        [.022, .067, -.419], [.128, .075, -.351], [.262, .057, -.266],
        [sign < 0 ? .478 : .422, .046, sign < 0 ? -.18 : -.089],
      ], .076);
    }
    tube(g, satin, [
      [.505 * sign, .029, -.495], [.567 * sign, .017, -.51], [.574 * sign, .016, -.413],
      [.571 * sign, 0, -.27], [.556 * sign, 0, -.234], [.536 * sign, .016, -.331], [.523 * sign, .023, -.466],
    ], .014);
    mesh(g, new T.SphereGeometry(.023, 10, 8), satin, .558 * sign, .006, -.241);
  }
}

function tools(opener: T.Group, lid: T.Group, key: T.Group, edition: string, ink: Ink) {
  const violet = edition === 'amyth';
  const pink = edition === 'aqualis';
  const body = new T.MeshPhysicalMaterial({
    color: violet ? 0x621779 : pink ? 0xffb1bd : 0xfffdf9,
    roughness: .264, clearcoat: .25, clearcoatRoughness: .2,
  });
  const caseMaterial = (violet || pink) ? body.clone() : body;
  if (caseMaterial !== body) {
    caseMaterial.transparent = true;
    caseMaterial.opacity = violet ? .71 : .55;
    caseMaterial.depthWrite = false;
  }
  const square = rectangle(.465, .465, .051);
  // The logo end and the four sprung fingers form a single stamp. The
  // separate driver is nested inside the deep cup on the other end.
  plate(opener, caseMaterial, square, .024, -.16);
  wall(opener, caseMaterial, .472, .055, .017, () => -.154, () => -.01);
  const mark = ink(1.13, p => p.logo(0, 0, 1000, violet ? '#b260cd' : pink ? '#fff5ef' : '#e3decd', true), 128);
  decal(opener, mark, .13, .147, 0, -.1725, 0, 'bottom');
  const lower = rectangle(.486, .486, .055);
  const socket = new T.Path();
  socket.absarc(0, 0, .086, 0, Math.PI * 2, true);
  lower.holes.push(socket);
  plate(opener, body, lower, .038, .001, .005);
  const die = rectangle(.403, .403, .047);
  die.holes.push(socket);
  plate(opener, body, die, .052, .043);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const angle = Math.atan2(sx, sz);
    const finger = block(opener, body, .039, .094, .052, sx * .115, .108, sz * .115, .007);
    finger.rotation.y = angle;
    const tip = block(opener, body, .037, .027, .058, sx * .106, .154, sz * .106, .005);
    tip.rotation.y = angle;
    const stop = block(opener, body, .056, .031, .054, sx * .078, .078, sz * .078, .007);
    stop.rotation.y = angle;
    block(opener, body, .106, .035, .024, sx * .114, .084, sz * .181, .005);
    block(opener, body, .024, .035, .106, sx * .181, .084, sz * .114, .005);
  }

  plate(lid, caseMaterial, square, .022, -.17);
  wall(lid, caseMaterial, .472, .055, .019, () => -.166, () => .181);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    block(lid, caseMaterial, .111, .168, .013, sx * .163, -.079, sz * .084);
    block(lid, caseMaterial, .013, .168, .139, sx * .106, -.079, sz * .149);
  }

  const handle = new T.Shape();
  handle.absarc(0, 0, .096, 0, Math.PI * 2, false);
  const bore = new T.Path();
  bore.absarc(0, 0, .074, 0, Math.PI * 2, true);
  handle.holes.push(bore);
  plate(key, body, handle, .212, 0, .0025, 20);
  const driver = new T.Shape();
  for (let n = 0; n < 8; n++) {
    const a = (n + .5) * Math.PI / 4;
    const x = .062 * Math.cos(a), y = .062 * Math.sin(a);
    if (!n) driver.moveTo(x, y);
    else driver.lineTo(x, y);
  }
  driver.closePath();
  const recess = new T.Path();
  recess.absarc(0, 0, .036, 0, Math.PI * 2, true);
  driver.holes.push(recess);
  for (const side of [-1, 1]) {
    const shaft = plate(key, body, driver, .094, 0, .002);
    shaft.position.set(side * .126, 0, 0);
    shaft.geometry.center();
    shaft.rotation.z = Math.PI / 2;
    block(key, body, .023, .018, .022, 0, .11, side * .084, .004);
    block(key, body, .085, .171, .024, 0, .009, side * .086, .011);
  }
  for (let n = 0; n < 3; n++) {
    const a = n * Math.PI * 2 / 3;
    block(key, body, .025, .018, .02, .084 * Math.sin(a), -.11, .084 * Math.cos(a), .003).rotation.y = a;
  }
}

function stickerSets(g: T.Group, edition: string, ink: Ink) {
  const paper = plastic(0xf2eee0, .76);
  // The six coloured sheets and the six clear film sheets are individually
  // removable. Their sheet numbers correspond to white, yellow, red/pink,
  // green, orange and blue, independently of their order in the stack.
  const solid = ['#fffefd', '#ffc800', '#e82838', '#12c667', '#ff7b14', '#0e5bd5'];
  const motif = edition === 'amyth'
    ? ['#adb6c0', '#ecc858', '#d509c9', '#18ac6e', '#f57b0b', '#123cc9']
    : ['#b2bbc3', '#e2c24c', '#ed638c', '#2ab881', '#fb8827', '#049ed2'];
  for (const theme of [false, true]) {
    (theme ? motif : solid).forEach((color, i) => {
      const topSheet = theme ? (edition === 'amyth' ? 2 : 5) : 1;
      const n = (i + 5 - topSheet) % 6;
      const x = (theme ? .127 : -.127) + (n - 2.5) * .002;
      const y = (theme ? .018 : -.018) + (n - 2.5) * .0058;
      const sheet = group(g, (theme ? 'theme-' : 'basic-') + i, x, y, theme ? .173 : -.173);
      block(sheet, paper, .944, .005, .944, 0, 0, 0);
      const labels = ink(1, ({ ctx, film, logo }) => {
        ctx.fillStyle = theme ? '#fffcf4' : '#f3eee0';
        ctx.fillRect(0, 0, 1000, 1000);
        for (let j = 0; j < 9; j++) {
          const col = j % 3, row = Math.floor(j / 3);
          const r = j === 4 ? 126 : 73;
          ctx.beginPath();
          ctx.roundRect(24 + col * 320, 24 + row * 320, 312, 312, [
            col && row ? r : 14, col !== 2 && row ? r : 14,
            col !== 2 && row !== 2 ? r : 14, col && row !== 2 ? r : 14,
          ]);
          ctx.fillStyle = theme ? '#f9f8ef' : color;
          ctx.fill();
        }
        if (theme) {
          const tint = ctx.createLinearGradient(50, 50, 960, 920);
          [color, color + 'c7', color, color + 'ad', color].forEach((c, i) => tint.addColorStop(i / 4, c));
          film(edition, tint);
        } else if (i === 0) logo(422, 412, 156, '#0857c5', true);
      }, 384, true);
      decal(sheet, labels, .941, .941, 0, .00285, 0);
    });
  }
}

export function packContents(root: T.Group, edition: string, ink: Ink) {
  const limited = edition === 'amyth' || edition === 'aqualis';
  const long = edition === 'max-l';
  const paper = plastic(0xf8f8fb, .82);
  const items: T.Group[] = [];
  const add = (name: string, x: number, y: number, z: number) => {
    const item = group(root, name, x, y, z);
    items.push(item);
    return item;
  };

  const card = add('card', limited ? 0 : -.063, limited ? 1.942 : 1.308, 0);
  const cw = limited ? 1.1 : 1.497, ch = limited ? 1.1 : .94;
  plate(card, paper, rectangle(cw - .003, ch - .003, .042), .014, 0, .0015);
  const cardInk = ink(ch / cw, p => artwork(p, edition, 'card'), 640, true);
  decal(card, cardInk, cw - .014, ch - .014, 0, .0075, 0);
  const reverse = ink(ch / cw, p => identityBack(p, limited), 448, true);
  decal(card, reverse, cw - .014, ch - .014, 0, -.0075, 0, 'bottom');

  const shift = long ? -.019 : 0;
  const manual = limited ? add('manual', -.318, .246, .25) : add('manual', .265 + shift, .594, 0);
  if (!limited) manual.rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) block(manual, paper, .851, .008, .86, i * .005, -.014 + .009 * i, 0, .0025);
  const text = ink(1, ({ ctx, logo }) => {
    ctx.fillStyle = '#fffefa';
    ctx.fillRect(0, 0, 1000, 1000);
    logo(372, 151, 256, '#0071c7', true);
    ctx.fillStyle = '#0071c7';
    ctx.font = '500 64px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GANCUBE', 500, 520);
    ctx.font = '500 87px Arial';
    ctx.fillText(edition === 'aqualis' ? 'GAN16 Maglev MAX' : 'GAN16 Maglev', 500, 651, 815);
    ctx.font = '600 84px "Heiti SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('调试说明书', 500, 751);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#201d22';
    ctx.font = '500 24px "Heiti SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('适用年龄  6 岁及以上', 46, 917);
    ctx.fillText('该说明书含有重要信息必须予以保留', 46, 947);
  }, 768);
  decal(manual, text, .845, .845, .015, .018, 0);

  if (!long) {
    const bag = limited ? add('bag', -.181, .145, .244) : add('bag', .374, .671, 0);
    if (!limited) bag.rotation.z = Math.PI / 2;
    fabricBag(bag, edition, ink);
  }

  const x = limited ? .534 : .688 + shift;
  const z = limited ? -.566 : long ? .313 : 0;
  const y = limited ? .216 : .238;
  const tool = add('tool', x, y, z);
  const lid = add('toolLid', x, y + .204, z);
  lid.rotation.x = Math.PI;
  const key = add('key', x, y + .229, z);
  tools(tool, lid, key, edition, ink);

  if (limited) {
    const poster = add('poster', 0, .643, 0);
    block(poster, paper, 1.383, .012, 1.383, 0, 0, 0, .004);
    decal(poster, ink(1, p => artwork(p, edition, 'poster'), 512, true), 1.38, 1.38, 0, .0064, 0);
    const stickers = add('stickers', -.232, .357, .018);
    stickerSets(stickers, edition, ink);
  }
  return items;
}
