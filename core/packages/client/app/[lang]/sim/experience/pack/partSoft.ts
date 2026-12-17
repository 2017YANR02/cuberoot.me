import * as T from 'three';
import { drawBrand } from './brand';
import { block, decal, mesh, plate, plastic, rectangle, tube, wall } from './forms';
import { arc, css, printSurface, turn, type PartModel } from './partGeometry';

function textile(model: PartModel, hue: number, bag: boolean) {
  const { part, choice } = model;
  const mat = printSurface(512, 512, c => {
    const accent = part.accent ?? 0xf7f6fa;
    c.strokeStyle = '#ffffff15';
    c.lineWidth = .8;
    for (let k = -512; k < 512; k += 5) {
      c.beginPath();
      c.moveTo(k, 0); c.lineTo(k + 512, 512);
      c.stroke();
    }
    c.strokeStyle = '#00000016';
    for (let k = -512; k < 512; k += 5) {
      c.beginPath();
      c.moveTo(k + 512, 0); c.lineTo(k, 512);
      c.stroke();
    }
    c.setLineDash([4, 2]);
    c.strokeStyle = '#ffffff37';
    const hem = bag ? 68 : 8;
    c.strokeRect(8, hem, 496, 507 - hem);
    c.strokeStyle = '#00000039';
    c.strokeRect(10, hem + 2, 492, 503 - hem);
    if (!bag && !part.print) return;
    if (part.print === '10 YEARS') {
      c.setLineDash([]);
      c.strokeStyle = '#ecede8'; c.fillStyle = '#ecede8';
      c.lineWidth = 5; c.beginPath(); c.moveTo(196, 191); c.lineTo(300, 349); c.moveTo(206, 349); c.lineTo(321, 183);
      c.stroke();
      c.textAlign = 'center'; c.font = '500 24px Arial, sans-serif';
      c.fillText('10 YEARS', 256, 274, 107);
      c.fillText('GANCUBE', 256, 393, 137);
    } else if (choice.edition.id === 'umbra' || choice.edition.id === 'new-black') {
      c.strokeStyle = css(accent);
      c.lineWidth = 1.83;
      c.setLineDash([]);
      for (const radius of [123, 128, 162]) {
        c.beginPath(); c.arc(256, 270, radius, -.9, Math.PI * 1.333); c.stroke();
      }
      for (let i = 0; i < 42; i++) {
        const a = arc * i / 42;
        c.beginPath();
        c.moveTo(256 + 139 * Math.cos(a), 270 + 139 * Math.sin(a));
        c.lineTo(256 + (146 + 8 * (i % 2)) * Math.cos(a), 270 + (146 + 8 * (i % 2)) * Math.sin(a));
        c.stroke();
      }
      drawBrand(c, choice, 155, 221, 202, 92, css(accent));
    } else if (bag && choice.product.id === '222-gan251-m') {
      drawBrand(c, choice, 196, 208, 120, 105, '#fafafa');
      c.font = '600 16px Arial, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fafafa';
      c.fillText('GANCUBE', 256, 335);
    } else if (bag && choice.product.id === '555-nezha') {
      // This screen print places the brand beneath the glyph.
      c.save();
      c.beginPath(); c.rect(160, 178, 179, 183); c.clip();
      drawBrand(c, choice, 171, 154, 208, 208, css(accent));
      c.restore();
      c.font = '700 32px Arial, sans-serif'; c.textAlign = 'center'; c.fillStyle = css(accent);
      c.fillText('DaYan', 256, 387);
    } else if (bag && (choice.product.id === '444-vin-v2' || choice.product.id === '555-vin')) drawBrand(c, choice, 153, 282, 206, 147, css(accent));
    else if (bag) drawBrand(c, choice, 197, 379, 118, 72, css(accent));
    else drawBrand(c, choice, 352, 418, 122, 53, css(accent));
  }, hue);
  mat.roughness = .97;
  return mat;
}

export function fabric(model: PartModel) {
  const { g, part, choice } = model;
  if (part.print === 'tote') return tote(model);
  const bag = part.kind === 'bag';
  const id = choice.product.id;
  const regular251 = id === '222-gan251-m' && part.print !== '10 YEARS';
  const hue = regular251 ? 0x0368ad :
    part.color ?? (bag ? (choice.product.brand === 'GAN' ? 0x133a91 : 0x20212b) : 0xc1c6d2);
  const body = textile(model, hue, bag), seam = plastic(hue, .94);
  const width = bag ? 1.297 : 1.187, depth = bag ? 1.626 : 1.199;
  const segments = 40;
  const geo = new T.PlaneGeometry(width, depth, segments, 34).rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const k = 1 - z / depth - .5;
    const pouch = Math.max(0, 1 - (x / width * 2) ** 4) * (1 - (z / depth * 2) ** 4);
    const draw = bag ? Math.exp(-(((k - .923) / .189) ** 2)) : 0;
    const scallop = bag ? 0 : (i % (segments + 1) % 2) * .014;
    const pleat = .025 * Math.sin(42 * x - 2 * z) + .016 * Math.cos(63 * x + 7 * z);
    pos.setXYZ(i, x * (1 - .191 * draw), .009 * Math.cos(z * 12 - x * 9) + pleat * draw +
      pouch * (bag ? .095 : .012), z + .015 * Math.sin(8 * x) * k + scallop * Math.sign(z));
  }
  geo.computeVertexNormals();
  mesh(g, geo, body, 0, 0, 0);
  const bottom = geo.clone();
  const p = bottom.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const center = Math.max(0, (1 - (x * 2 / width) ** 6) * (1 - (z * 2 / depth) ** 6));
    p.setY(i, p.getY(i) * (1 - center) - (bag ? .059 : .03) * center - .003);
  }
  bottom.computeVertexNormals();
  seam.side = T.BackSide;
  mesh(g, bottom, seam, 0, 0, 0);
  if (!bag) return;
  const trim = plastic(hue, .88);
  // VIN and NeZha use coloured ink, but the cords match the pouch.
  const vin = id === '444-vin-v2' || id === '555-vin';
  const cordHue = vin || id === '555-nezha' ? hue :
    regular251 ? 0xf8f7f4 : part.accent ?? (part.print === '10 YEARS' ? 0xd9d8d5 : hue);
  const cord = plastic(cordHue, .76);
  const track = -.704;
  block(g, trim, 1.075, .104, .122, 0, .01, track, .048);
  if (vin) {
    // Single loop through a spring toggle on the black pouch.
    tube(g, cord, [
      [.48, .021, track - .026], [.621, .036, -.704], [.65, .061, -.588],
      [.571, .089, -.457], [.53, .098, -.413], [.512, .092, -.469],
      [.619, .066, -.625], [.583, .031, -.664], [.48, .021, track + .026],
    ], .016);
    const clip = turn(g, plastic(0x212123, .46), [
      [0, -.074], [.044, -.074], [.05, -.069], [.05, .024], [.036, .026],
      [.035, .064], [.058, .067], [.059, .077], [.052, .084], [0, .084],
    ], .625, .074, -.572, 24);
    clip.rotation.z = -1.12;
    clip.rotation.y = -.518;
    return;
  }
  for (const sign of [-1, 1]) {
    tube(g, cord, [
      [sign * .478, 0, track - .028], [sign * .593, .017, track - .033],
      [sign * .679, .022, track + .075], [sign * .623, .036, -.442],
      [sign * .547, .061, -.339], [sign * .426, .08, -.239],
    ], .019);
    tube(g, cord, [
      [sign * .481, .022, track + .032], [sign * .578, .037, track + .037],
      [sign * .614, .046, -.549], [sign * .537, .051, -.382],
      [sign * .453, .085, -.251],
    ], .018);
    for (const dx of [0, .032]) {
      const loop = new T.TorusGeometry(.036, .015, 6, 19);
      mesh(g, loop, cord, sign * (.438 + dx), .071, -.248 - dx).rotation.y = -.82 * sign;
    }
  }
}

export function stickers({ g, part, choice, spec }: PartModel) {
  const card = plastic(0xf8f8ee, .78);
  if (part.print === 'XMD') {
    plate(g, card, rectangle(.222, .253, .011), .005, 0, .001);
    const label = printSurface(256, 256, c => drawBrand(c, choice, 23, 23, 210, 210, '#16161b'));
    decal(g, label, .193, .193, 0, .003, 0);
    return;
  }
  if (part.print === 'Square-1') {
    const colors = [0xf8f7f3, 0xe6351c, 0x1c58d1, 0x18ba57, 0xff740d, 0xffdf11];
    for (let j = 0; j < 6; j++) {
      const offset = (j - 2.5) * .039;
      const y = j * .009;
      const surface = plastic(colors[j], .38);
      plate(g, card, rectangle(1, 1, .018), .005, y, .001).position.x = offset;
      if (j === 0 || j === 5) {
        for (let i = 0; i < 4; i++) {
          const shape = new T.Shape();
          shape.moveTo(-.126, .466); shape.lineTo(.126, .466); shape.lineTo(0, .038); shape.closePath();
          const corner = new T.Shape();
          corner.moveTo(.145, .466); corner.lineTo(.466, .466); corner.lineTo(.466, .145);
          corner.lineTo(.022, .022); corner.closePath();
          for (const polygon of [shape, corner]) {
            const label = plate(g, surface, polygon, .003, y + .004, .0005);
            label.position.x = offset; label.rotation.y = i * arc / 4;
          }
        }
      } else {
        for (let k = 0; k < 6; k++) {
          const piece = plate(g, surface, rectangle(.295, .299, .015), .003, y + .004, .0005, 2);
          piece.position.x = offset + (k % 3 - 1) * .315;
          piece.position.z = k < 3 ? -.315 : .315;
        }
        const split = j === 2 || j === 3;
        const band = plate(g, surface, rectangle(split ? .612 : .93, .299, .015), .003, y + .004, .0005, 2);
        band.position.x = offset - (split ? .158 : 0);
        if (split) plate(g, surface, rectangle(.295, .299, .015), .003, y + .004, .0005, 2).position.x = offset + .315;
      }
    }
    return;
  }
  plate(g, card, rectangle(1, 1, .038), .006, -.003, .001);
  const themed = choice.edition.id === 'umbra' || choice.edition.id === 'minions' || part.print === 'Fenghua';
  const n = 3, pitch = .311;
  const surface = plastic(part.color ?? (themed ? spec.base : 0xf6f5ec), .32);
  for (let i = 0; i < 9; i++) {
    const col = i % n, row = Math.floor(i / n);
    const label = plate(g, surface, rectangle(.288, .288, .053), .004, .002, .0006, 4);
    label.position.x = (col - 1) * pitch;
    label.position.z = (row - 1) * pitch;
  }
  const art = printSurface(512, 512, c => {
    const accent = css(part.accent ?? spec.accent);
    if (themed) {
      c.strokeStyle = accent;
      c.lineWidth = 4;
      for (let i = 0; i < 9; i++) {
        const x = (i % 3 - 1) * 159.2 + 256;
        const y = (Math.floor(i / 3) - 1) * 159.2 + 256;
        for (let j = 0; j < 8; j++) {
          const a = arc * j / 8;
          c.beginPath(); c.moveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
          c.lineTo(x + Math.cos(a + .14) * 61, y + Math.sin(a + .14) * 61);
          c.lineTo(x + Math.cos(a + .41) * 39, y + Math.sin(a + .41) * 39);
          c.stroke();
        }
      }
    }
    drawBrand(c, choice, 216, 224, 80, 64, themed ? accent : undefined);
  });
  decal(g, art, 1, 1, 0, .0046, 0);
}

function tote({ g, part, choice, spec }: PartModel) {
  const stock = plastic(part.color ?? 0xf6f3ea, .83);
  const red = spec.accent;
  wall(g, stock, 1.187, .021, .012, () => -.806, () => .803).scale.z = .749;
  block(g, stock, 1.174, .025, .884, 0, -.795, 0);
  const print = printSurface(512, 704, c => {
    c.fillStyle = css(red);
    c.beginPath();
    c.moveTo(0, 322); c.lineTo(512, 283); c.lineTo(512, 687); c.lineTo(0, 704); c.closePath(); c.fill();
    drawBrand(c, choice, 31, 27, 139, 75, '#a2161f');
    c.save();
    c.translate(256, 261); c.rotate(.198);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate(i * arc / 3);
      c.transform(.866, .5, -.866, .5, 0, 0);
      for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) {
        c.fillStyle = ['#0f449b', '#fff9ee', '#db2827'][i];
        c.strokeStyle = '#2b282c';
        c.lineWidth = 2;
        c.beginPath(); c.roundRect(64 * x, 64 * y, 64, 64, 6); c.stroke(); c.fill();
      }
      c.restore();
    }
    c.restore();
    c.fillStyle = '#edc355'; c.textAlign = 'center';
    c.font = 'italic 900 76px Arial, sans-serif';
    c.fillText('SUPER', 257, 534);
    c.fillText('AOLONG', 257, 604, 408);
  }, 0xf9f4e9);
  const rope = plastic(0xf4f1ef, .74);
  for (const sign of [-1, 1]) {
    decal(g, print, 1.16, 1.591, 0, 0, sign * .446, sign > 0 ? 'front' : 'back');
    tube(g, rope, [
      [-.287, .687, .442 * sign], [-.306, .793, .509 * sign], [-.242, 1.101, .487 * sign],
      [0, 1.219, .436 * sign], [.264, 1.103, .478 * sign], [.295, .788, .497 * sign], [.287, .687, .442 * sign],
    ], .021);
  }
}
