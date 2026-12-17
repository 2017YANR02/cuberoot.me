import type { BoxSpec, RetailChoice } from '@/lib/wca-hardware/kits/types';
import { vinFour } from './vinFour';
import { drawBrand } from './brand';
import { arc } from './partGeometry';
import { printPanel, label, blend, glow, disk, tile, mosaic, brush, type C, type Page, type Panel, type Printer } from './press';

// The diagrams on the boxes are ink. The edition itself and its inserts
// remain independent objects once the band or lid is taken off.
function spectrum(c: C, w: number) {
  return blend(c, ['#b6d2ff', '#fff8d5', '#edbbf4', '#96ffff', '#fff', '#aea9f9'], 0, 120, w, 840);
}
function anniversary({ c, w, side, choice }: Page) {
  const long = choice.edition.id === 'leap-10th' && side === 'front';
  const ink = spectrum(c, w);
  const count = long ? 3 : 1;
  const span = Math.min(w, 1000 / count);
  for (let j = 0; j < count; j++) {
    c.save();
    c.translate(w / 2, 1000 * (j + .5) / count);
    c.scale(span / 1000, span / 1000);
    for (let i = 0; i < 22; i++) {
      c.rotate(arc / 22);
      c.beginPath(); c.moveTo(-15, 155); c.lineTo(-130, 824); c.lineTo(80, 824); c.lineTo(14, 155); c.closePath();
      c.fillStyle = i % 2 ? spectrum(c, 525) : blend(c, ['#115ccd', '#061942', '#4daaf2'], 0, 140, 0, 670);
      c.fill();
    }
    c.save();
    c.rotate(Math.PI / 6);
    for (const r of [212, 196, 163]) {
      c.beginPath();
      for (let i = 0; i < 6; i++) c.lineTo(r * Math.sin(arc * i / 6), r * Math.cos(arc * i / 6));
      c.closePath();
      c.fillStyle = '#0e1422'; c.fill();
      c.strokeStyle = spectrum(c, 256); c.lineWidth = 5; c.stroke();
    }
    c.restore();
    drawBrand(c, choice, -106, -104, 212, 212, '#d5e7ff');
    c.restore();
  }
  if (side === 'front') {
    c.save();
    if (long) { c.translate(w, 0); c.rotate(Math.PI / 2); }
    const a = long ? 1000 : w, b = long ? w : 1000, fs = Math.min(a * .063, b * .084);
    label(c, 'GANCUBE', a * .165, fs, fs, a * .29, '#f5f8fd', 800);
    label(c, '10 YEARS', a * .799, b - fs, fs * 1.16, a * .355, ink, 800);
    c.restore();
  }
}

function smartGan({ c, w, side, choice }: Page) {
  glow(c, w * .49, 625, 805, '#82e4d8');
  glow(c, w * .97, 810, 640, '#000e3e');
  for (let i = 0; i < 42; i++) {
    c.strokeStyle = blend(c, ['#92adff66', '#ffc79b', '#644d9700', '#daffff', '#4db4dc'], 0, 0, w, 0);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(w * .08 + i * 5, 282 + 1.9 * i);
    c.bezierCurveTo(-192 + i * 7, 855 - i * 6, w * .27, 860 - i * 5, w * .38, 502 - i * 6);
    c.bezierCurveTo(w * .63, -30 + 12 * i, w * .86 - i * 7, 1430, w * .93 - i * 5, 482);
    c.stroke();
  }
  if (side === 'front') {
    c.save(); c.translate(.5 * w, 489); c.rotate(Math.PI / 4);
    tile(c, 0, 0, 528, 7); c.strokeStyle = '#ee9d45'; c.lineWidth = 6; c.stroke();
    c.restore();
    drawBrand(c, choice, 70, 76, 64, 65, '#f7f9ff');
    label(c, 'GANCUBE', 276, 112, 50, 245, '#f7f9ff', 500);
    c.fillStyle = '#f5f7e6'; c.beginPath(); c.roundRect(w - 204, 909, 148, 42, 21); c.fill();
    label(c, '251 ui', w - 129, 931, 36, 110, '#112855');
    disk(c, w * .88, 267, 89, blend(c, ['#a0fced', '#0a6076', '#95e3bf'], w - 220, 202, w - 110, 331));
  } else drawBrand(c, choice, w / 2 - 92, 404, 184, 192, '#fff');
}

function gan251(page: Page) {
  const { c, w, side, choice } = page;
  if (choice.edition.id.endsWith('-10th')) return anniversary(page);
  if (side !== 'front') {
    drawBrand(c, choice, w / 2 - 88, 397, 176, 172, '#c1b8ae');
    label(c, 'GANCUBE', w / 2, 624, 51, w * .49, '#a89e91', 500);
    return;
  }
  c.translate(w / 2, 500);
  c.save();
  c.rotate(Math.PI / 4);
  for (const tint of ['#1048b8', '#d41d2e', '#109646', '#e5801a']) {
    c.fillStyle = tint; c.fillRect(-319,-319,638,14);
    if (choice.edition.id !== 'air') {
      c.fillStyle = '#8b8784'; c.fillRect(-292,-294,46,11); c.fillRect(246,-294,46,11);
      c.fillStyle = '#c9c7c4'; c.fillRect(-292,-280,46,11); c.fillRect(246,-280,46,11);
    }
    c.rotate(Math.PI / 2);
  }
  c.restore();
  tile(c, 0, 0, 638, 13); c.fillStyle = '#393139'; c.fill();
  for (const x of [-158, 158]) for (const y of [-158, 158]) {
    c.save(); c.scale(x < 0 ? -1 : 1, y < 0 ? -1 : 1);
    c.beginPath(); c.roundRect(4, 4, 310, 310, [111, 16, 12, 16]); c.fillStyle = '#fcfaf7'; c.fill();
    c.restore();
  }
  drawBrand(c, choice, 78, -238, 156, 156);
}

function vinTwo({ c, w, side, choice }: Page) {
  const mist = blend(c, ['#2764b4', '#72c4ea', '#bdd8ff', '#6bbce4', '#a1dacc', '#537bc0'], 0, 50, w, 198);
  c.fillStyle = mist; c.fillRect(0, 0, w, 1000);
  glow(c, w * .87, 283, 520, '#ffffe0c9'); glow(c, w * .13, 929, 561, '#dea4ff80');
  if (side !== 'front') {
    drawBrand(c, choice, w / 2 - 109, 396, 218, 171, '#fff');
    label(c, 'VIN CUBE', w / 2, 605, 51, w * .4, '#fff');
    return;
  }
  c.save(); c.translate(w / 2, 494); c.rotate(-.42);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    c.fillStyle = blend(c, ['#0262d7cd', '#98ddfe66', '#ffffed00'], 140, 32, 213, 334);
    c.strokeStyle = '#f3fdff'; c.lineWidth = 4;
    tile(c, 172, 172, 333, 71); c.fill(); c.stroke();
  }
  c.restore();
  label(c, 'VIN2 V2', w * .192, 114, 62, w * .303, '#fff');
  label(c, choice.edition.id === 'lite' ? 'LITE' : 'NOVA', w * .837, 886, 67, w * .237, '#fff', 800);
}
function beta({ c, w, side, choice }: Page) {
  const paper = blend(c, ['#9eafd9', '#fdc593', '#f57847', '#d35477'], 0, 0, w, 267);
  c.fillStyle = paper; c.fillRect(0, 0, w, 1000);
  glow(c, w * .92, 831, 803, '#e8ed84'); glow(c, w * .289, 993, w, '#499ae4');
  glow(c, w * .57, 641, 450, '#84dcd262'); glow(c, 99, 99, 379, '#ffc8cc');
  for (let i = 0; i < 29; i++) {
    c.lineWidth = 1 + i % 4; c.strokeStyle = '#fff8ed30';
    c.beginPath();
    c.moveTo(-50, i * 21);
    c.bezierCurveTo(w * .34, -.24 * w, w * .62, .48 * w, w * .74 + 15 * i, 1035);
    c.stroke();
  }
  if (side === 'front') {
    label(c, 'MGC', w * .38, 507, 183, w * .435, '#f9f8ee', 900);
    label(c, '2', w * .64, 511, 142, 105, '#fffae8');
    label(c, 'BETA', w * .758, 522, 60, 182, '#fffdf4');
    label(c, '2 × 2 × 2', w * .5, 784, 53, 293, '#fff');
    label(c, 'MAGIC CUBE', w * .5, 860, 42, 314, '#fff', 500);
    if (choice.edition.id !== 'magnetic') {
      disk(c, 192, 771, 154, '#fff5e8'); disk(c, 192, 771, 135, '#212234'); disk(c, 192, 771, 129, '#fff5e8');
      label(c, '全磁', 192, 739, 68, 169, '#25253a', 900); label(c, '球轴版', 192, 813, 54, 194, '#25253a');
    }
  } else {
    disk(c, w / 2, 500, 311, '#334aacc7');
    for (let i = 0; i < 85; i++) {
      const a = i * arc / 85;
      c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 291, 500 + Math.sin(a) * 291);
      c.lineTo(w / 2 + Math.cos(a) * 679, 500 + Math.sin(a) * 679);
      c.strokeStyle = '#ffffff98'; c.lineWidth = i % 3 ? 1 : 4; c.stroke();
    }
    label(c, '2×2', w / 2, 461, 142, 397, '#fff');
    label(c, 'MAGIC CUBE', w / 2, 604, 50, 349, '#fff');
  }
}
function elite({ c, w, side, choice }: Page) {
  if (side !== 'front') { drawBrand(c, choice, w / 2 - 137, 353, 274, 294); return; }
  label(c, 'MGC4 Elite', w * .318, 131, 106, w * .54, '#292929', 900);
  ['轻量化构造', '磁力定位', '防粘结构'].forEach((name, i) => {
    const x = 106 + i * 157;
    disk(c, x, 826, 44, '#5343b5');
    disk(c, x, 826, 38, '#9c9cf2'); disk(c, x, 826, 36, '#514ab9');
    c.save(); c.translate(x, 826); c.rotate(i * Math.PI / 4);
    mosaic(c, 2, 41, '#f4f2ff', 3); c.restore();
    label(c, name, x, 916, 26, 135, '#35333b');
  });
}
function weipo({ c, w, side, choice, spec }: Page) {
  const ai = !!choice.product.smart;
  glow(c, w * .56, 382, 744, ai ? '#255a96' : '#5945d6');
  if (side !== 'front') {
    label(c, spec.print!, w / 2, 497, 143, w * .66, '#e7f3ff', 800, brush);
    return;
  }
  if (ai) {
    c.fillStyle = '#101425'; c.beginPath(); c.roundRect(75, 41, w - 150, 910, 133); c.fill();
    c.fillStyle = blend(c, ['#071433', '#204086', '#0e1526'], 0, 104, w, 808);
    c.beginPath(); c.roundRect(102, 69, w - 204, 854, 109); c.fill();
    c.fillStyle = '#101425'; c.beginPath(); c.roundRect(w - 205, 407, 71, 187, 36); c.fill();
  }
  glow(c, w * .5, 460, 420, '#8be6fe91');
  c.strokeStyle = '#68d6ff8a';
  for (let i = 0; i < 59; i++) {
    const a = i * .481;
    c.lineWidth = i % 5 === 0 ? 5 : 2;
    c.beginPath();
    c.ellipse(w / 2, 440, 361 + i * 2.7, 172 + i * 3, -.36, a, a + .28 + i % 7 * .19);
    c.stroke();
  }
  c.save(); c.transform(1, 0, -.13, 1, 0, 0);
  label(c, 'MOYU', ai ? 318 : 214, ai ? 166 : 93, 80, 281, '#f7faff', 900);
  c.restore();
  label(c, spec.print!, w * .5, ai ? 794 : 867, 118, w * .65, '#f3f7ff', 900, brush);
  if (!ai) label(c, choice.edition.name[0], w / 2, 956, 38, w * .7, '#eaefff', 500);
}

function solar({ c, w, choice, n, side }: Page) {
  const uv = choice.edition.id.endsWith('-uv');
  const gold = blend(c, ['#ad6920', '#ffcc45', '#c99240'], 0, 125, w, 811);
  if (uv) {
    c.fillStyle = blend(c, ['#918aa1', '#c7dae4', '#7f8794', '#d6cebc'], 0, 221, w, 768);
    c.fillRect(0, 0, w, 1000);
    glow(c, w * .13, 225, 439, '#62fff394'); glow(c, w * .9, 787, 353, '#eea9ffcb');
    glow(c, w * .52, 752, 587, '#f2ccbf'); glow(c, w * .74, 236, 433, '#3ea8ddda');
  }
  if (side === 'end') { drawBrand(c, choice, w / 2 - 139, 353, 278, 294); return; }
  if (side === 'label') {
    label(c, '太阳系', w * .371, 503, 201, w * .424, '#141a23', 900, brush);
    label(c, 'S', w * .632, 529, 227, 173, gold, 800, brush);
    label(c, n + 'M', w * .765, 557, 113, w * .147, '#141a23', 900);
    label(c, uv ? 'UV 加强版' : '加强版', w * .76, 672, 42, w * .21, '#141a23', 800);
    return;
  }
  label(c, 'S' + n + 'M', 182, 125, 88, 232, gold);
  if (uv) label(c, 'UV 加强版', 461, 124, 59, 275, '#24324a');
  if (n === 2) {
    c.save(); c.translate(w / 2, 486);
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(Math.PI / 4 * i);
      c.fillStyle = blend(c, ['#071b47', '#046bbe', '#10bd56', '#d7d826'], -291, -256, 250, 270);
      tile(c, 0, 0, 526, 4); c.fill(); c.restore();
    }
    tile(c, 0, 0, 421, 17); c.fillStyle = '#34363c'; c.fill();
    mosaic(c, 2, 402, '#212327', 17, '#515458');
    for (const x of [-113, 113]) for (const y of [-113, 113]) {
      disk(c, x, y, 48, '#55565d'); disk(c, x, y, 33, '#17181f');
    }
    c.restore();
  } else {
    c.save(); c.translate(w * .458, 472); c.rotate(-.39);
    for (let i = 3; i >= 0; i--) {
      c.save(); c.translate(i * 48, i * 64); c.rotate(i * .104);
      tile(c, 0, 26, 506, 11); c.fillStyle = i === 0 ? '#183587' : '#ac3529'; c.fill();
      mosaic(c, 4, 514, i === 0 ? '#e5e425' : '#1d1c23', 4); c.restore();
    }
    c.restore();
  }
  label(c, '太阳系', w - 187, 842, 67, 266, '#202434', 900, brush);
  label(c, 'SOLAR SERIES', w - 183, 916, 34, 248, gold);
}

function tengyun({ c, w, side, choice }: Page) {
  const gold = blend(c, ['#bf843c', '#f7d894', '#b07427'], 0, 273, w, 653);
  if (side !== 'front') {
    label(c, '腾云二阶 Plus M', w / 2, 504, 68, w * .68, gold, 700, brush);
    return;
  }
  glow(c, 0, 164, w, '#e93425');
  c.translate(w / 2, 500);
  c.save(); c.rotate(Math.PI / 4); tile(c, 0, 0, 587, 11);
  c.fillStyle = '#171724'; c.fill(); c.strokeStyle = gold; c.lineWidth = 9; c.stroke();
  c.restore();
  tile(c, 0, 0, 686, 13); c.fillStyle = '#212432'; c.fill();
  for (let i = 0; i < 4; i++) {
    c.save(); c.rotate(i * Math.PI / 2);
    c.beginPath(); c.roundRect(90, 90, 244, 244, [84, 12, 12, 12]);
    c.fillStyle = '#fbf9f4'; c.fill(); c.strokeStyle = '#e0c096'; c.lineWidth = 4; c.stroke();
    c.beginPath(); c.roundRect(-71, 96, 142, 216, 34); c.fillStyle = '#2a2c39'; c.fill();
    c.restore();
  }
  disk(c, 0, 0, 70, '#1a1b23'); disk(c, 0, 0, 37, '#a6aabc'); disk(c, 0, 0, 21, '#8c302d');
  drawBrand(c, choice, 152, 150, 122, 122, '#a87539');
}
function jinghong({ c, w, side, choice }: Page) {
  if (side !== 'front') {
    for (let x = 0; x < w; x += 67) for (let y = 0; y < 1000; y += 67) {
      if (y > 465 && x > 324 && x < w - 192) continue;
      c.fillStyle = ['#679ad3', '#92bce6', '#c2deed', '#d4e3f7'][(x * 3 + y) % 4];
      c.globalAlpha = (1 - y * .001) * .87;
      c.fillRect(x, y, 58, 58);
    }
    c.globalAlpha = 1;
    label(c, '惊鸿四阶', w / 2, 613, 84, w * .64, '#9c7134', 900, brush);
    return;
  }
  drawBrand(c, choice, 49, 57, 155, 155, '#4c5162');
  for (const [x, y] of [[159, 885], [836, 195], [903, 117], [126, 833]]) {
    c.save(); c.translate(x, y); c.rotate(.38); c.fillStyle = '#30629e';
    c.fillRect(-22, -22, 44, 44); c.fillStyle = '#86bef8'; c.fillRect(-15, -28, 44, 44); c.restore();
  }
  c.save(); c.translate(w * .51, 547); c.rotate(.293);
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.ellipse(0, 0, 425 + 27 * i, 146 + 13 * i, 0, 0, arc);
    c.lineWidth = i % 2 ? 6 : 16;
    c.strokeStyle = blend(c, ['#3477c7', '#a6e4ff', '#1b72bf', '#9fd8ff'], -413, 0, 466, 0); c.stroke();
  }
  c.restore();
}

const covers: Record<string, Printer> = {
  '222-gan251-ui': smartGan, '222-gan251-m': gan251, '222-vin-v2': vinTwo,
  '222-weipo-v5': weipo, '222-weipo-v5-ai': weipo, '222-mgc2-beta': beta,
  '222-solar-s': solar, '222-tengyun-plus': tengyun,
  '444-vin-v2': vinFour, '444-jinghong': jinghong, '444-solar-s4m': solar, '444-mgc4-elite': elite,
};
export function paintLayerBox(c: C, choice: RetailChoice, spec: BoxSpec, side: Panel) {
  return printPanel(c, choice, spec, side, covers[choice.product.id]);
}
