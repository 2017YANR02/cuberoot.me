import type { BoxSpec, RetailChoice } from '@/lib/wca-hardware/kits/types';
import { drawBrand } from './brand';
import { arc, css } from './partGeometry';

import { printPanel, label, blend, glow, disk, tile, mosaic, brush, type C, type Page, type Panel, type Ink } from './press';

function xman({ c, w, n, choice, spec, side }: Page) {
  const foil = blend(c, ['#826133', '#d5b86c', '#a17a3e', '#e3ca82', '#ab8347'], 0, 0, w, 710);
  const tone = css(spec.accent), word = spec.print![0];
  const mark = n === 5 ? 'HONG' : n === 6 ? 'SHADOW V3' : 'SPARK V2';
  glow(c, 0, 130, 680, tone);
  glow(c, w + 80, 950, 580, tone + 'aa');
  if (side === 'end') {
    drawBrand(c, choice, w / 2 - 124, 350, 248, 248);
    label(c, 'X-MAN DESIGN', w / 2, 614, 42, 364, foil);
  } else if (side === 'label') {
    label(c, word, w / 2 - 16, 440, 357, 412, foil, 900, brush);
    c.fillStyle = '#ac231b';
    c.beginPath(); c.roundRect(w / 2 + 151, 493, 48, 107, 14); c.fill();
    label(c, '奇', w / 2 + 175, 520, 35, 35, '#fff', 600, brush);
    label(c, '艺', w / 2 + 175, 564, 35, 35, '#fff', 600, brush);
    label(c, mark + '   ' + n + '×' + n + '×' + n, w / 2, 683, 53, 588, foil, 600, brush);
  } else {
    c.save(); c.globalAlpha = .56;
    label(c, word, w * .128, 245, 700, w * .53, foil, 800, brush);
    c.restore();
    label(c, mark + '  ' + n + '×' + n + '×' + n, w * .24, 881, 53, w * .38, foil, 600, brush);
    c.save();
    c.translate(w * .67, 539);
    c.save();
    c.lineWidth = 3; c.strokeStyle = '#b49252';
    // Each order has a different number of lobes along the foil rosette.
    for (let i = 0; i < n; i++) {
      c.fillStyle = blend(c, ['#d1b169', '#f6e9bd', '#a78537'], -137, -178, 312, 267);
      tile(c, 0, 0, 526, 32); c.fill(); c.stroke();
      c.rotate(Math.PI / (2 * n));
    }
    c.restore();
    tile(c, 0, 0, 536, 20); c.fillStyle = '#fbf9f2'; c.fill();
    mosaic(c, n, 536, '#fcfaf5', 3, '#ac8b4f');
    if (n % 2) label(c, 'X', 0, 0, 27, 58, foil);
    c.restore();
    if (n === 6 && choice.edition.id.includes('uv')) {
      c.lineWidth = 6; c.strokeStyle = foil;
      c.beginPath(); c.roundRect(w - 225, 57, 158, 110, 23); c.stroke();
      label(c, 'UV', w - 146, 116, 74, 110, foil, 600, brush);
    }
  }
}

function mgc({ c, w, choice, n, spec, side }: Page) {
  const accent = css(spec.accent), dark = css(spec.ink!);
  if (side === 'end') {
    drawBrand(c, choice, w / 2 - 134, 361, 268, 268, dark);
    return;
  }
  const band = side === 'front';
  if (band) {
    c.fillStyle = blend(c, [dark, n === 5 ? '#282929' : '#303957'], 256, 0, 980, 1000);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(.61 * w, 0);
    c.lineTo(w, 1000); c.lineTo(.39 * w, 1000); c.closePath(); c.fill();
  } else {
    c.fillStyle = dark;
    c.fillRect(w * .39, 0, w, 1000);
    label(c, n + '×' + n, w * .194, 430, 175, w * .34, accent, 500);
    label(c, ['五阶魔方', '六阶魔方', '七阶魔方'][n - 5], w * .194, 561, 52, w * .31, '#747781', 500);
  }
  c.lineWidth = n === 7 ? 4 : 6;
  for (let i = 0; i < 11; i++) {
    for (let j = 0; j < 14; j++) {
      const x = j * .081 * w + (n === 7 ? i % 2 * w * .04 : 0), y = i * 101;
      const u = x / w - .39 * y / 1000;
      if (band ? (u > -.025 && u < .635) : (x < w * .427 || (j > 6 && j < 11))) continue;
      const key = (i * 19 + j * 13 + i * j) % 23;
      c.save(); c.translate(x, y);
      c.strokeStyle = c.fillStyle = band ? '#bcbcc3' : accent;
      c.globalAlpha = band ? .51 : .75;
      if (n === 5) tile(c, 0, 0, 92, 8);
      else if (n === 6) {
        if (key > 14) { c.restore(); continue; }
        c.rotate(key * .12);
        const sides = key % 2 ? 3 : 4;
        c.beginPath();
        for (let k = 0; k < sides; k++) c.lineTo(Math.cos(k * arc / sides) * 31, Math.sin(k * arc / sides) * 31);
        c.closePath();
      } else {
        c.beginPath();
        for (let k = 0; k < 6; k++) c.lineTo(Math.sin(k * arc / 6) * 64, Math.cos(k * arc / 6) * 64);
        c.closePath();
      }
      if (key % 4 === 0) c.fill();
      else if (n === 7 || key % 3) c.stroke();
      c.restore();
    }
  }
  if (band) drawBrand(c, choice, w / 2 - 157, 343, 314, 314, '#fff');
}

function gan({ c, w, choice, side, spec }: Page) {
  glow(c, w, 1000, w, '#24215d');
  glow(c, w, 1000, w / 2, '#116592');
  c.strokeStyle = blend(c, ['#bcd7ff', '#fcfeff', '#d8c9fc', '#838af4', '#66d6ff'], 0, 310, w, 880);
  c.lineWidth = 3;
  for (let end = 0; end < 2; end++) {
    c.save();
    if (end) { c.translate(w, 1000); c.rotate(Math.PI); }
    for (let i = 0; i < 22; i++) {
      c.beginPath();
      c.moveTo(w * .29 + i * 17, 33 + i * 14);
      c.bezierCurveTo(w * .76, 62 + i * 16, w - 120 - i * 22, 220 + i * 12, w + 21 - i * 15, 686 - i * 10);
      c.stroke();
    }
    c.restore();
  }
  if (side === 'front') {
    drawBrand(c, choice, 65, 79, 73, 82, '#fff');
    label(c, 'GANCUBE', 289, 122, 54, 275, '#fff', 500);
    label(c, spec.print ?? 'GAN562 M', w - 215, 925, 48, 353, '#f4faff', 500);
  } else {
    drawBrand(c, choice, w / 2 - 88, 394, 176, 182, '#fff');
    label(c, 'GANCUBE', w / 2, 640, 48, 406, '#fff', 500);
  }
}

function solar({ c, w, side, choice }: Page) {
  const brass = blend(c, ['#d6ac53', '#a65614', '#f6c773'], 0, 56, w, 1000);
  if (side === 'label') {
    label(c, '太阳系', w / 2 - 181, 492, 220, 598, '#231b1c', 900, brush);
    label(c, 'S', w / 2 + 196, 519, 248, 178, brass, 800, brush);
    label(c, '5M', w / 2 + 384, 545, 99, 164, '#231b1c', 900);
  } else if (side === 'end') {
    drawBrand(c, choice, w / 2 - 147, 350, 294, 300);
  } else {
    glow(c, w, 600, 710, '#f7d4c7');
    label(c, 'S', 131, 143, 134, 114, brass);
    label(c, '5M', 228, 153, 64, 140, brass);
    c.save(); c.translate(w / 2, 508); c.transform(1, -.14, 0, .86, 0, 0);
    const fills = ['#2970da', '#14234d', '#2e3772', '#fcdb3b', '#fd8126'];
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate((i - 2) * 78, (i - 2) * 52);
      c.rotate((i - 4) * .21);
      for (let z = 0; z <= 15; z += 3) {
        c.translate(4, 2);
        mosaic(c, 5, 487, z === 15 ? fills[i] : '#162033', z === 15 ? 4 : 1);
      }
      c.restore();
    }
    c.restore();
    label(c, '太阳系 S5M', w - 234, 855, 60, 369, '#292024', 900, brush);
    label(c, 'SOLAR SERIES', w - 234, 919, 39, 314, brass);
  }
}

function vin({ c, w, side, choice }: Page) {
  if (side === 'end') {
    c.fillStyle = '#7cdcb3'; c.fillRect(0, 0, w, 1000);
    return;
  }
  c.strokeStyle = '#2b1754'; c.lineWidth = 2;
  c.beginPath();
  for (let x = 0; x < w; x += 66) { c.moveTo(x, 0); c.lineTo(x, 1000); }
  for (let y = 0; y < 1000; y += 66) { c.moveTo(0, y); c.lineTo(w, y); }
  c.stroke();
  if (side === 'label') {
    c.save(); c.translate(w * .27, 500); c.rotate(-.43); c.scale(.85, .69);
    mosaic(c, 5, 660, '#53c9ab', 8);
    drawBrand(c, choice, -56, -56, 112, 112, '#a82826');
    c.restore();
    drawBrand(c, choice, w * .59, 300, 340, 340, '#fff');
    label(c, 'VIN CUBE', w * .71, 616, 64, 390, '#fff', 800);
    return;
  }
  c.save(); c.translate(w * .186, 581);
  c.lineWidth = 9;
  c.fillStyle = '#352570'; c.strokeStyle = '#f3f4eb';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-6, -438);
  c.bezierCurveTo(13, -591, 301, -539, 479, -383);
  c.lineTo(770, -53); c.lineTo(170, 250); c.closePath(); c.fill(); c.stroke();
  for (let i = 0; i < 5; i++) {
    c.save(); c.rotate(.056 + i * .199); c.translate(34 + i * 22, -230);
    c.fillStyle = '#f67129'; c.strokeStyle = '#311c63';
    for (let j = 0; j < 5; j++) {
      c.beginPath(); c.roundRect(-31, -229 + j * 93, 65, 89, 6); c.fill(); c.stroke();
    }
    c.restore();
  }
  c.translate(390, -71); c.rotate(-.71);
  c.fillStyle = '#352570'; c.strokeStyle = '#f3f4eb'; c.lineWidth = 10;
  tile(c, 0, 0, 495, 16); c.fill(); c.stroke();
  mosaic(c, 5, 432, '#65c39b', 8);
  c.restore();
  c.fillStyle = '#f4f2ed'; c.fillRect(0, 787, w, 213);
  label(c, 'VIN CUBE', w * .193, 891, 79, w * .29, '#311760', 900);
  label(c, '5×5×5', w * .437, 899, 51, w * .164, '#311760');
  drawBrand(c, choice, w * .748, 754, 264, 264, '#381e6c');
}

function nezha({ c, w, side, choice }: Page) {
  if (side !== 'front') {
    drawBrand(c, choice, w / 2 - 156, 348, 312, 304, '#aa785f');
    return;
  }
  glow(c, w * .72, 574, 552, '#f6d3cb');
  c.save(); c.translate(w / 2, 500); c.rotate(Math.PI / 4);
  const copper = blend(c, ['#ac5749', '#f3c2ac', '#a74b38', '#ba7359'], -329, -169, 301, 220);
  c.lineWidth = 5; c.strokeStyle = copper;
  tile(c, 0, 0, 618, 15); c.stroke();
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      tile(c, 123 * i, 123 * j, 110, 24); c.stroke();
    }
  }
  c.rotate(-Math.PI / 4);
  drawBrand(c, choice, -46, -46, 92, 92, '#b86554');
  c.restore();
}

function yufeng({ c, w, side, choice, spec, n }: Page) {
  const stripe = blend(c, n === 5 ? ['#187234', '#2da449'] : [css(spec.accent), n === 4 ? '#b22921' : '#c17317'], 0, 0, w * .81, 1000);
  if (side === 'end') {
    c.strokeStyle = '#d3d6d4'; c.lineWidth = 2;
    for (let y = 0; y < 1100; y += 82) for (let x = 0; x < w + 64; x += 82) {
      tile(c, x, y, 80, 19); c.stroke();
    }
    return;
  }
  c.fillStyle = stripe; c.fillRect(.306 * w, 0, .388 * w, 1000);
  if (side === 'label') {
    label(c, '御风' + ['二', '三', '四', '五'][n - 2] + '阶', w / 2, 472, 104, w * .31, '#fff', 700, brush);
    label(c, 'SENGSO', w / 2, 588, 50, w * .29, '#e2f7e9');
    return;
  }
  c.save(); c.translate(w / 2, 439);
  disk(c, 0, 0, 119, '#f7fbf3'); disk(c, 0, 0, 113, '#213387');
  disk(c, 0, 0, 92, '#ebbf37');
  c.save(); c.rotate(-.14); c.lineWidth = 6; c.strokeStyle = '#173885';
  c.beginPath(); c.ellipse(0, 0, 88, 38, -.59, 0, arc); c.stroke();
  mosaic(c, 3, 104, '#0079ba', 3);
  c.fillStyle = '#fafaf4'; c.fillRect(-52, -52, 104, 32);
  c.fillStyle = '#d01e2d'; c.fillRect(-52, 21, 104, 32);
  c.restore(); c.restore();
  drawBrand(c, choice, w / 2 - 175, 456, 350, 350);
  label(c, '御风', w * .386, 873, 84, w * .138, '#fff', 700, brush);
  label(c, String(n), w * .63, 951, 422, w * .13, '#fff', 900);
}

const shell = ['#1cb660', '#ff8229', '#1c5bc5', '#dd2a2b'];

// The Ao series uses cutaway art on its cartons. Print the colored carrier
// and races in projection. The lab's magnet view uses the actual model.
function carrier(c: C, n: number, depth: number, tilt: number) {
  c.save(); c.translate(0, depth); c.rotate(tilt);
  for (let side = 0; side < 2; side++) {
    c.save(); c.scale(side ? 1 : -1, 1); c.transform(1, -.26, 0, 1, 145, 0);
    const height = 254, unit = 291 / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n - 2; j++) {
        const x = i * unit - 144, y = (j + 1) * height / n - height / 2;
        c.fillStyle = blend(c, side ? ['#2966d9', '#153a94'] : ['#ff6154', '#bd302c'], x, y, x + 41, y + 45);
        c.strokeStyle = '#121a4299'; c.lineWidth = 2;
        c.beginPath(); c.roundRect(x, y, unit - 1, height / n - 1, 5); c.fill(); c.stroke();
      }
    }
    c.restore();
  }
  c.scale(1, .32);
  c.translate(0, -333); c.rotate(Math.PI / 4);
  mosaic(c, n, 401, '#f5fbff', 7);
  c.restore();
}

function race(c: C, r: number, stroke: number, turn: number, ink: Ink, n: number) {
  c.save(); c.rotate(turn); c.lineCap = 'butt';
  const step = arc / (4 * n - 4);
  for (let i = 0; i < 4 * n - 4; i++) {
    c.rotate(step);
    const color = ink || shell[Math.floor(i / (n - 1))];
    c.strokeStyle = color; c.lineWidth = stroke;
    c.beginPath(); c.arc(0, 0, r, .012, step - .012); c.stroke();
    c.strokeStyle = '#ffffffcc'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, r + stroke * .46, .012, step - .012); c.stroke();
    c.strokeStyle = '#07132666';
    c.beginPath(); c.arc(0, 0, r - stroke * .46, .012, step - .012); c.stroke();
  }
  c.restore();
}

function cutaway(c: C, n: number, edition: string) {
  const single = edition.startsWith('single');
  const dual = edition.startsWith('dual');
  const flat = n === 4 ? !single && !dual : n === 5 ? edition === 'single' || edition === 'triple-uv' : n === 6 && !dual;
  const titanium = blend(c, ['#558ca8', '#fff', '#7e94a6', '#f3fdff'], -134, -178, 110, 148);
  const metal = blend(c, ['#022e69', '#8dd9da', '#fff', '#536d92'], -42, -45, 62, 55);
  if (!flat) {
    carrier(c, n, 196, dual ? -.21 : .14);
    c.translate(0, -85);
  }
  c.save();
  c.rotate(flat ? n * .19 : dual ? -.25 : .25);
  c.scale(1, flat ? .84 : .56);
  disk(c, 0, 0, 359, '#16284791');
  const angle = single ? .37 : dual ? .92 : 1.66;
  for (let i = 3; i >= 0; i--) {
    c.save(); c.translate(0, i * 12);
    race(c, 318, 66, angle, '', n);
    if (i) disk(c, 0, 0, 350, '#07184578');
    c.restore();
  }
  race(c, 272, 30, angle + .07, titanium, n);
  c.translate(flat ? 13 : 26, -38);
  disk(c, 0, 0, 255, '#132f537a');
  race(c, 228, 55, angle - .28, single ? titanium : '', n);
  race(c, 184, 28, angle + .14, titanium, n);
  if (!single && !dual) {
    c.translate(flat ? 14 : 23, -25);
    disk(c, 0, 0, 168, '#12325966');
    race(c, 144, 49, angle + .15, '', n);
  }
  for (let axis = 0; axis < 4; axis++) {
    c.rotate(arc / 4);
    c.fillStyle = titanium; c.fillRect(-24, -239, 48, 198);
    c.fillStyle = '#afc9e6'; c.fillRect(-17, -210, 34, 128);
    c.strokeStyle = '#feffff'; c.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      c.beginPath(); c.ellipse(0, -194 + i * 12, 24, 5, -.16, 0, arc); c.stroke();
    }
    c.fillStyle = '#f7f7fc';
    c.beginPath(); c.roundRect(-51, -259, 102, 74, 13); c.fill();
    disk(c, 0, -223, 26, '#548fa9'); disk(c, 0, -223, 20, '#e7edec');
    disk(c, 0, -223, 8, '#39465d');
  }
  for (let i = 0; i < 8; i++) {
    c.rotate(arc / 8);
    disk(c, 0, -109, 15, '#526285'); disk(c, 0, -109, 12, '#f3e6ad');
  }
  disk(c, 0, 0, 94, metal); disk(c, 0, 0, 74, '#053360');
  disk(c, 0, 0, 66, '#55c1d0'); disk(c, 0, 0, 47, metal); disk(c, 0, 0, 23, '#345574');
  const glare = c.createRadialGradient(-180, -216, 18, -180, -216, 379);
  glare.addColorStop(0, '#ffffff9e'); glare.addColorStop(1, '#ffffff09');
  disk(c, 0, 0, 301, glare);
  for (let i = 0; i < 14; i++) {
    c.rotate(.47);
    c.strokeStyle = i % 2 ? '#8be4f9' : '#ffffffa1';
    c.lineWidth = i % 3 + 1.5;
    c.beginPath(); c.arc(0, 0, 372 + i * 3, .28, 1.73); c.stroke();
  }
  c.restore();
  if (n > 5 && edition.startsWith('triple')) {
    // Exploded centre caps, offset above the bearing assembly.
    for (let i = -1; i <= 1; i++) {
      c.save(); c.translate(147 * i, -202 - (i ? 0 : 27)); c.rotate(i * .54);
      c.fillStyle = titanium;
      c.beginPath(); c.roundRect(-61, -55, 122, 85, 14); c.fill();
      disk(c, 0, 0, 44, '#459bc0'); disk(c, 0, 0, 35, '#b9e0ec'); disk(c, 0, 0, 16, '#375d8a');
      c.restore();
    }
  }
}

function moyu({ c, w, n, spec, side, choice }: Page) {
  const edition = choice.edition, front = side === 'front';
  const blue = n === 5 ? '#113780' : n === 6 ? '#1f339d' : '#192280';
  c.fillStyle = blend(c, ['#101c5c', blue, '#273174'], 0, 0, 0, 1000); c.fillRect(0, 0, w, 1000);
  glow(c, w * .49, 439, w * .5, '#5199ff99');
  if (n === 5) {
    c.fillStyle = blend(c, ['#3ebfff00', '#40edff7a', '#3ebfff00'], 0, 116, 0, 616);
    c.fillRect(0, 116, w, 500);
    c.strokeStyle = '#87eeff85'; c.lineWidth = 3; c.beginPath();
    for (let i = -7; i <= 7; i++) {
      c.moveTo(w * .5 + i * 96, 427); c.lineTo(w * .5 + i * 252, 1050);
      c.moveTo(0, 427 + i * i * 14); c.lineTo(w, 427 + i * i * 14);
    }
    c.stroke();
  }
  c.save();
  c.translate(w / 2, 452);
  c.strokeStyle = '#c0e3ff45'; c.lineWidth = 2;
  c.save();
  for (let i = 0; i < 63; i++) {
    c.rotate(1.672);
    const r = 361 + (i * 29) % 310;
    c.beginPath(); c.arc(0, 0, r, .16, .19 + (i % 7) * .072); c.stroke();
    if (i % 7 === 0) glow(c, r, 0, 27, '#9edaff9e');
  }
  c.restore();
  if (!front) c.scale(.88, .88);
  cutaway(c, n, edition.id);
  c.restore();
  const silver = blend(c, ['#f6ffff', '#89b7ff', '#fff', '#fff1a9', '#e5fcff'], 0, 715, 0, 986);
  c.save(); c.transform(1, 0, -.09, 1, 21, 0);
  if (front) label(c, 'MOYU', 208, 118, 93, 296, '#fff', 900);
  c.restore();
  if (front) {
    c.save(); c.shadowColor = '#041346'; c.shadowBlur = 9; c.shadowOffsetY = 3;
    label(c, spec.print!, w / 2, 815, 155, w * .47, silver, 900, brush);
    c.restore();
    label(c, edition.name[0], w / 2, 942, 55, w * .75, silver, 500);
  } else {
    label(c, choice.product.name[1] + '  ' + n + '×' + n, w / 2, 901, 69, w * .88, silver, 700);
  }
}

// Panel artwork uses a 1,000-unit print height at the actual package aspect.
// Undocumented back panels keep the generic spec label.
const covers: Record<string, (page: Page) => void> = {
  '222-yufeng': yufeng, '444-yufeng': yufeng, '444-gan460-v2': gan, '444-aosu-v7': moyu,
  '555-solar-s5m-plus': solar, '555-vin': vin, '555-aochuang-v6': moyu,
  '555-gan562-m': gan, '555-hong': xman, '555-nezha': nezha, '555-yufeng': yufeng,
  '555-mgc5': mgc, '666-aoshi-v4': moyu, '666-shadow-v3': xman, '666-mgc6': mgc,
  '777-aofu-v5': moyu, '777-spark-v2': xman, '777-mgc7': mgc,
};

export function paintLargeBox(c: C, choice: RetailChoice, spec: BoxSpec, side: Panel = 'front'): boolean {
  const render = covers[choice.product.id];
  return !(side === 'label' && render === moyu) && printPanel(c, choice, spec, side, render);
}
