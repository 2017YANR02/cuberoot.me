import type { BoxSpec, RetailChoice } from '@/lib/wca-hardware/kits/types';
import { drawBrand } from './brand';
import { arc, css } from './partGeometry';

type Ctx = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;

function line(c: Ctx, label: string, x: number, y: number, px: number, width: number, fill: Ink,
  weight = 700, family = '"PingFang SC", "Microsoft YaHei", Arial',
) {
  c.fillStyle = fill;
  c.font = weight + ' ' + px + 'px ' + family + ', sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(label, x, y, width);
}

function gradient(c: Ctx, stops: string[], x = 1000, y = 1000) {
  const ink = c.createLinearGradient(0, 0, x, y);
  stops.forEach((tone, i) => ink.addColorStop(i / (stops.length - 1), tone));
  return ink;
}

function polygon(c: Ctx, n: number, radius: number, a = 0) {
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const angle = a + i * arc / n;
    c.lineTo(radius * Math.sin(angle), -radius * Math.cos(angle));
  }
  c.closePath();
}

// A second, opposite face is printed behind the foreground clock on the
// two-tone cartons. The foreground is rendered by the actual puzzle engine.
function clockPair(c: Ctx, edition: string, spec: BoxSpec) {
  const rect = spec.imageRect;
  if (!rect || rect[0] >= .45) return;
  const accent = css(spec.accent);
  const base = edition === 'lilac' || edition === 'sunflower' ? '#ffde84' : '#faf9f6';
  const radius = rect[2] * 462;
  c.save();
  c.translate(edition === 'emerald' ? 592 : 647, rect[1] * 1000);
  c.scale(radius, radius);
  c.lineWidth = .007;
  c.strokeStyle = '#353943ad';
  // Both outline drawings sit on transparent saddles.
  for (const x of [0, -.921]) {
    c.beginPath();
    c.moveTo(x - .648, .77); c.lineTo(x - .81, 1.055); c.lineTo(x + .664, 1.055);
    c.lineTo(x + .772, .95); c.lineTo(x + .677, .77); c.lineTo(x + .477, .907);
    c.lineTo(x - .473, .907); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(x - .727, .973); c.lineTo(x + .755, .973);
    c.moveTo(x + .527, .803); c.lineTo(x + .664, 1.055); c.stroke();
  }
  const disc = (x: number, y: number, r: number, fill: Ink, stroke = false) => {
    c.beginPath(); c.arc(x, y, r, 0, arc); c.fillStyle = fill; c.fill();
    if (stroke) c.stroke();
  };
  c.scale(.893, 1);
  disc(.088, -.018, 1.025, accent, true);
  disc(.051, -.009, 1.021, '#f6f6f6ca', true);
  disc(0, 0, 1.008, base, true);
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.arc(0, 0, 1.009, .483, 1.075);
    c.lineWidth = .049; c.strokeStyle = accent; c.stroke();
    disc(.28, .28, .074, accent);
    c.strokeStyle = '#303239'; c.lineWidth = .008;
    disc(0, -.919, .042, '#bac5cd', true);
    disc(0, -.919, .023, '#424047');
    c.rotate(arc / 4);
  }
  for (let i = 0; i < 9; i++) {
    c.save(); c.translate((i % 3 - 1) * .554, (Math.floor(i / 3) - 1) * .554);
    disc(0, 0, .217, accent);
    for (let j = 0; j < 12; j++) {
      disc(0, -.244, .008, j === 0 ? '#ae3c3a' : '#41454c');
      c.rotate(arc / 12);
    }
    disc(0, 0, .034, base);
    c.beginPath(); c.moveTo(-.019, 0); c.lineTo(.019, 0); c.lineTo(.012, -.114);
    c.lineTo(.026, -.114); c.lineTo(0, -.19); c.lineTo(-.026, -.114);
    c.lineTo(-.013, -.114); c.closePath(); c.fill();
    c.restore();
  }
  c.restore();
}

function clocks(c: Ctx, choice: RetailChoice, spec: BoxSpec) {
  const { product: p, edition: e } = choice;
  const accent = css(spec.accent);
  if (p.id === 'clock-weilong') {
    c.strokeStyle = '#a3a3ad';
    c.lineWidth = 3;
    c.save(); c.translate(500, 500);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(-149, -448); c.lineTo(149, -448); c.lineTo(172, -433); c.lineTo(149, -398);
      c.lineTo(-149, -398); c.lineTo(-172, -433); c.closePath(); c.stroke();
      c.save(); c.translate(-319, -319); c.rotate(Math.PI / 4);
      for (const r of [92, 112]) {
        c.beginPath(); c.roundRect(-r, -r, r * 2, r * 2, 36); c.stroke();
      }
      c.beginPath(); c.arc(0, 0, 64, 0, arc); c.stroke();
      c.beginPath(); c.moveTo(-63, 0); c.lineTo(63, 0); c.stroke();
      c.restore(); c.rotate(Math.PI / 2);
    }
    c.restore();
    drawBrand(c, choice, 751, 44, 205, 121, '#1c1d24');
    line(c, '磁力定位', 147, 811, 41, 199, '#26252c');
    line(c, '威龙魔表', 211, 895, 83, 357, '#15151c', 900);
    line(c, '6+', 901, 922, 71, 113, '#20212a');
    return;
  }
  if (p.id === 'clock-qiyi') {
    if (e.id === 'sunflower') {
      for (const [x, y, r] of [[135, 10, 221], [770, 982, 219], [982, 693, 118]]) {
        c.save(); c.translate(x, y);
        for (let i = 0; i < 41; i++) {
          c.rotate(arc / 41);
          c.beginPath(); c.ellipse(0, -r, r * .099, r * .57, .17, 0, arc);
          c.fillStyle = i % 2 ? '#edc8554a' : '#f2b3404f'; c.fill();
        }
        c.beginPath(); c.arc(0, 0, r * .66, 0, arc);
        c.fillStyle = '#9255264b'; c.fill(); c.restore();
      }
    }
    if (e.id === '2025') {
      c.fillStyle = gradient(c, ['#b47e46', '#e5b574', '#d39959', '#edbf78']);
      c.fillRect(0, 0, 1000, 1000);
      c.save(); c.translate(26, 370); c.rotate(-.785);
      c.lineWidth = 20; c.strokeStyle = '#ffde9a5a';
      for (let i = 0; i < 7; i++) {
        c.beginPath(); c.roundRect(-121, -98 + 33 * i, 242, 64, 31); c.stroke();
        c.beginPath(); c.roundRect(-94 + 33 * i, -122, 64, 243, 31); c.stroke();
      }
      c.restore();
      c.save(); c.translate(500, 461);
      c.strokeStyle = '#ae1816'; c.lineWidth = 13;
      for (let i = 0; i < 4; i++) {
        c.beginPath(); c.arc(170, 179, 31, 0, arc); c.stroke();
        c.beginPath(); c.ellipse(203, 210, 26, 49, -.779, 0, arc); c.stroke();
        c.rotate(arc / 4);
      }
      c.beginPath(); c.ellipse(288, -273, 31, 77, .785, 0, arc); c.stroke();
      c.rotate(.785); c.strokeStyle = '#8f101a'; c.lineWidth = 7;
      c.fillStyle = '#b52020'; c.fillRect(-17, 279, 34, 78);
      c.fillStyle = '#f7d689'; c.fillRect(-20, 346, 40, 22);
      for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * 2, 364); c.lineTo(i * 6, 532); c.stroke(); }
      c.restore();
    }
    if (e.id === 'emerald') {
      c.fillStyle = gradient(c, ['#fbf2f8', '#f7f1f7', '#deebe9'], 310, 1000);
      c.fillRect(0, 0, 1000, 1000);
      for (const x of [248, 940]) {
        const y = x > 500 ? 312 : 87;
        const cloud = c.createRadialGradient(x, y, 8, x, y, 190);
        cloud.addColorStop(0, '#f9cddf'); cloud.addColorStop(1, '#f7cedc00');
        c.fillStyle = cloud; c.fillRect(x - 190, y - 190, 380, 380);
      }
      for (let i = 0; i < 7; i++) {
        const y = i < 6 ? 213 + 62 * i : 912;
        c.beginPath(); c.moveTo(0, y + 267);
        for (let x = 0; x <= 1000; x += 5) {
          const slope = 41 * Math.sin(x / 91 + i * 2.36) + 31 * Math.cos(x / 55 + i * .81);
          const peak = (i === 2 || i === 3) ? 155 * Math.exp(-(((x - 375) / 84) ** 2)) : 0;
          c.lineTo(x, y + slope + 7 * Math.cos(x / 13) - peak);
        }
        c.lineTo(1000, y + 267); c.closePath();
        const fade = c.createLinearGradient(0, y - 105, 0, y + 109);
        fade.addColorStop(0, i === 2 ? '#00786e' : '#2d9c90c9');
        fade.addColorStop(1, '#e8e9e600'); c.fillStyle = fade; c.fill();
      }
    }
    const classic = e.id === 'black' || e.id === 'blue';
    clockPair(c, e.id, spec);
    const left = classic;
    const title = classic || e.id === 'pink' || e.id === 'lilac' ? '#262629' : accent;
    const jade = e.id === 'emerald';
    drawBrand(c, choice, jade ? 422 : left ? 56 : 784, jade ? 866 : 20, 156, 124, title);
    const x = e.id === 'black' ? 868 : e.id === 'blue' ? 500 : 152;
    const y = e.id === 'black' ? 864 : e.id === 'blue' || e.id === 'sunflower' ? 823 : 112;
    const script = '"Kaiti SC", "STKaiti", "Songti SC", serif';
    line(c, '传', x - 42, y, 118, 114, title, 500, script);
    line(c, '世', x + 48, y + 59, 103, 98, title, 500, script);
    c.save(); c.translate(x + 57, y - 33); c.rotate(Math.PI / 2);
    line(c, 'clock', 0, 0, 34, 87, title, 600, 'Arial'); c.restore();
    if (e.id === 'blue') {
      c.fillStyle = '#303135';
      c.beginPath(); c.roundRect(433, 925, 134, 31, 9); c.fill();
      line(c, e.name[0], 500, 942, 23, 119, '#f7f7fd', 400);
    } else if (!classic) {
      c.fillStyle = accent;
      const label = e.id === '2025' ? '中国结 / Chinese Knotting' : jade ? '千山翠 / Emerald' :
        ['pink', 'lilac'].includes(e.id) ? e.name.join(' / ') : e.name[0];
      const leftTag = e.id === 'sunflower';
      const tx = jade || e.id === '2025' ? 712 : leftTag ? 186 : 500;
      const ty = jade ? 107 : leftTag || e.id === '2025' ? 939 : 873;
      const width = e.id === '2025' ? 336 : 266;
      c.beginPath(); c.roundRect(tx - width / 2, ty - 30, width, 60, 20); c.fill();
      c.strokeStyle = '#f8f7f2'; c.lineWidth = 1.7;
      c.beginPath(); c.roundRect(tx - width / 2 + 6, ty - 25, width - 12, 50, 16); c.stroke();
      line(c, label, tx, ty + 2, 31, width - 34, '#fcfcfc', 500);
    }
    return;
  }
  if (p.id === 'clock-estar' && e.id === 'hmm') {
    c.fillStyle = '#fcfbf6';
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(84, 270, 4, 614);
    c.quadraticCurveTo(18, 867, 287, 1000); c.lineTo(0, 1000); c.fill();
    drawBrand(c, choice, 369, 42, 268, 74, accent);
    line(c, '天玑 限定', 500, 913, 89, 548, accent);
    return;
  }
  if (p.id === 'clock-shengshou-v2') {
    const special = e.id === 'red' || e.id === 'green';
    const ink = special ? '#fff9eb' : '#171518';
    const color = css(spec.base);
    if (special) {
      c.fillStyle = gradient(c, [color, '#f8f3ec', '#fcfaf0', '#f9efe4', color], 1000, 0);
      c.fillRect(0, 0, 1000, 1000);
      c.fillStyle = e.id === 'green' ? '#2d602d' : '#992323';
      c.beginPath(); c.roundRect(696, 43, 267, 98, 49); c.fill();
      line(c, e.id === 'green' ? '奇迹绿' : '中国红', 830, 98, 66, 206, '#fffae9');
    }
    // The retail badge is blue and yellow. The site's plain white cap
    // lettering alone disappears against the standard white carton.
    c.save();
    c.translate(114, 134);
    c.beginPath(); c.arc(0, 0, 66, 0, arc);
    c.fillStyle = gradient(c, ['#95cdd9', '#23509c', '#0b274c'], 23, 72); c.fill();
    c.lineWidth = 4; c.strokeStyle = '#b1b7bb'; c.stroke();
    c.beginPath(); c.ellipse(0, 0, 28, 63, -.438, 0, arc);
    c.strokeStyle = '#d4e9ff8a'; c.lineWidth = 2; c.stroke();
    line(c, '圣手', 0, -22, 44, 86, '#181a35', 900);
    line(c, '圣手', 0, -26, 44, 86, '#ffdc3c', 900);
    c.transform(1, .18, 0, 1, -27, 1);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = ['#f7ecbc', '#215aa2', '#db282f', '#c5232a', '#164c99'][i < 3 ? i : i < 6 ? 3 : 4];
      c.fillRect(i % 3 * 18, Math.floor(i / 3) * 14, 15, 12);
    }
    c.restore();
    drawBrand(c, choice, 40, 140, 152, 152, '#13121a');
    line(c, '6+', 106, 935, 76, 123, ink);
    line(c, '四阶龙鳞魔表', 823, 924, 42, 243, ink);
    line(c, 'MAGIC CLOCK', 840, 965, 27, 218, ink);
    return;
  }
  drawBrand(c, choice, 42, 41, 172, 91);
  line(c, spec.print ?? p.name[1], 500, 890, 65, 858, css(spec.ink ?? spec.accent));
}

// Iridescent print on the Square-1 lid and the blue nebula on the
// DianSheng carton. The dot pattern is stable across redraws and thumbnails.
function starField(c: Ctx, streaks: boolean) {
  c.fillStyle = gradient(c, streaks ? ['#242242', '#151827', '#10141f', '#15152c'] :
    ['#070e1b', '#062552', '#0f1d43', '#13131f']);
  c.fillRect(0, 0, 1000, 1000);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 15; i++) {
    c.save(); c.translate(500 + 427 * Math.sin(i * 6.663), 507 + 452 * Math.cos(i * 2.31));
    c.rotate(streaks ? .529 : -.591);
    if (streaks) c.scale(1.93, .058 + (i % 4) * .053);
    else c.scale(1, .413);
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 342);
    light.addColorStop(0, streaks
      ? ['#3043e68c', '#4739f071', '#2065cd90', '#0be9ca40'][i % 4]
      : i % 3 === 2 ? '#372e963e' : '#028be64e');
    light.addColorStop(1, '#04407700');
    c.fillStyle = light; c.fillRect(-343, -343, 686, 686); c.restore();
  }
  for (let k = 1; k <= (streaks ? 126 : 465); k++) {
    const x = Math.sin(k * 927.3) * 500 + 500, y = (k * 547.137) % 1000;
    const size = k % 71 ? 1.4 + k % 3 : 5.9;
    c.fillStyle = k % 71 ? '#b4dbff84' : '#ecfffffd'; c.fillRect(x, y, size, size);
    if (k % 71 === 0) {
      c.fillStyle = '#c8e8ffad'; c.fillRect(x + 2, y - 19, 2, 44); c.fillRect(x - 14, y + 2, 34, 2);
    }
  }
  c.restore();
}

function squareOne(c: Ctx, choice: RetailChoice, spec: BoxSpec) {
  const { product: { id } } = choice;
  const accent = css(spec.accent);
  if (id === 'sq1-gan') {
    c.fillStyle = gradient(c, ['#151619', '#18171a', '#2c292d']);
    c.fillRect(0, 0, 1000, 1000);
    c.fillStyle = gradient(c, ['#b6b6bc', '#ffffff', '#cccbd1', '#efeff0'], 936, 362);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(1000, 0); c.lineTo(1000, 318);
    c.quadraticCurveTo(956, 493, 745, 440);
    c.bezierCurveTo(582, 361, 412, 359, 246, 441);
    c.quadraticCurveTo(25, 481, 0, 307); c.closePath(); c.fill();
    drawBrand(c, choice, 391, 131, 218, 156, '#17161f');
    c.save(); c.translate(500, 834); c.strokeStyle = '#ebebec'; c.lineWidth = 3;
    for (let side = 0; side < 4; side++) {
      c.rotate(Math.PI / 2);
      c.beginPath();
      c.moveTo(54, -49); c.lineTo(268, -297); c.lineTo(115, -366); c.lineTo(-118, -366);
      c.lineTo(-264, -298); c.lineTo(-49, -49); c.lineTo(-14, -66); c.lineTo(54, -49); c.stroke();
      c.beginPath(); c.moveTo(18, -65); c.lineTo(114, -367); c.lineTo(-268, -297); c.stroke();
    }
    c.restore();
  } else if (id === 'sq1-mgc-v2') {
    const foil = gradient(c, ['#efbe92', '#96cbaf', '#7b92c2', '#e9e9e4', '#dcac86', '#9ed9e7']);
    c.fillStyle = foil; c.fillRect(0, 0, 1000, 1000);
    c.save(); c.translate(411, 550); c.scale(.94, 1.13); c.transform(1, -.09, -.17, 1, 0, 0);
    const shine = gradient(c, ['#150942', '#286ea1', '#2acaab', '#742a42', '#360436'], 280, 448);
    line(c, 'SQ', 186, 26, 597, 777, shine, 900, 'Arial');
    c.restore();
    line(c, 'MGC', 175, 131, 106, 277, '#fcfce6', 900);
    line(c, 'SQ-1', 136, 235, 59, 189, '#fcfce6');
    line(c, 'V2', 108, 317, 44, 149, '#fcfce6');
  } else if (id === 'sq1-volt-v2') {
    line(c, 'VOLT', 374, 464, 90, 240, '#fff', 500);
    line(c, 'V2', 432, 555, 70, 106, accent);
    line(c, '電', 636, 426, 355, 379, '#fff', 800, '"Kaiti SC", "STKaiti", serif');
    c.fillStyle = accent; c.fillRect(344, 768, 64, 82);
    line(c, 'M', 376, 815, 69, 55, '#fff', 800);
    line(c, choice.edition.id.startsWith('slice') ? '半磁版' : '全磁版', 496, 811, 48, 162, '#efefef');
  } else if (id === 'sq1-mr-m') {
    const brush = (d: string, color: string, width: number) => {
      const path = new Path2D(d);
      c.save(); c.strokeStyle = color; c.lineWidth = width; c.stroke(path);
      for (let i = 0; i < 16; i++) {
        c.save(); c.translate((i % 2 ? -1 : 1) * (width * .51 + i * .962), 8 * Math.sin(i));
        c.setLineDash([49 + i * 2, 20 + i]); c.lineDashOffset = i * 97;
        c.lineWidth = 1.1 + i % 3; c.stroke(path); c.restore();
      }
      c.restore();
    };
    brush('M422 449C300 111 52 68 -81 334', '#0d0c10', 233);
    brush('M-95 363C50 562 427 635 356 797C319 866 147 931 -65 758', '#0d0c10', 186);
    c.fillStyle = '#0d0c10'; c.fillRect(0, 852, 324, 148);
    brush('M510 608C352 733 397 1027 581 974C767 907 757 503 528 610Z', '#777479', 84);
    brush('M586 894Q615 963 797 1023', '#777479', 73);
    c.fillStyle = '#aa2018'; c.beginPath(); c.arc(850, 164, 82, 0, arc); c.fill();
    line(c, '6+', 850, 168, 79, 104, '#fff');
    line(c, '磁力版', 759, 355, 108, 345, '#161518');
    line(c, 'MAGNETIC CUBE', 788, 446, 31, 288, '#161518');
    line(c, 'SQ-', 138, 903, 126, 184, '#fff');
    line(c, '1', 261, 903, 126, 72, '#ae1717');
  } else if (id === 'sq1-estar') {
    starField(c, true);
    c.save(); c.strokeStyle = '#c8efff85'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(402, 0); c.lineTo(555, 293);
    c.moveTo(711, 801); c.lineTo(955, 976); c.lineTo(1000, 914); c.stroke(); c.restore();
    const foil = gradient(c, ['#9fb1ca', '#faf3c5', '#c9af99', '#d0d6e5', '#85acae']);
    line(c, '璇', 256, 501, 223, 182, foil);
    line(c, '玑', 753, 501, 223, 182, foil);
    c.fillStyle = choice.edition.id === 'uv' ? '#cfd9ec' : '#fcdf82'; c.beginPath(); c.roundRect(42, 45, 195, 76, 37); c.fill();
    line(c, 'ESCUBE', 139, 86, 44, 151, '#272655');
    c.fillStyle = '#97b7f6'; c.beginPath(); c.roundRect(741, 871, 223, 88, 44); c.fill();
    line(c, '多重磁力', 854, 920, 46, 176, '#2c3e8c');
  } else {
    drawBrand(c, choice, 40, 52, 202, 112, '#d6e3ff');
    line(c, spec.print ?? 'SQUARE-1', 500, 856, 84, 891, '#f5f7fb', 800);
  }
}

/** Printed walls that continue the design across a fold. */
export function paintShapeSide(c: Ctx, choice: RetailChoice, spec: BoxSpec, side: 'label' | 'end') {
  const { product: { id } } = choice;
  if (id !== 'sq1-estar' && id !== 'minx-xman-galaxy-v2') return false;
  c.save();
  c.scale(c.canvas.width / 1000, c.canvas.height / 1000);
  if (id === 'sq1-estar') {
    c.fillStyle = gradient(c, ['#1f2021', '#121217', '#232329']);
    c.fillRect(0, 0, 1000, 1000);
    c.save();
    if (side === 'end') { c.translate(-182, 700); c.rotate(-1.82); }
    for (let i = 0; i < 6; i++) {
      c.save(); c.translate(593 + i * 66, i * 27 - 48); c.rotate(.7);
      c.scale(1.56, .15 + (i % 3) * .047);
      const light = c.createRadialGradient(0, 0, 0, 0, 0, 335);
      light.addColorStop(0, i === 5 ? '#43a0885e' : '#354dcc77');
      light.addColorStop(1, '#13206a00'); c.fillStyle = light;
      c.fillRect(-336, -336, 672, 672); c.restore();
    }
    c.strokeStyle = '#dfe6fbec'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(662, 0); c.lineTo(861, 135); c.lineTo(994, 0); c.stroke();
    c.shadowColor = '#92b3ff'; c.shadowBlur = 9;
    line(c, '✦', 860, 139, 76, 55, '#fff');
    c.restore();
    if (side === 'end') {
      drawBrand(c, choice, 320, 184, 360, 403, '#efeff2');
      line(c, 'ESCUBE', 500, 612, 74, 383, '#efeff2', 600);
    } else {
      line(c, '璇', 378, 441, 168, 145, '#e5e1de', 900);
      line(c, '玑', 624, 441, 168, 145, '#e5e1de', 900);
      line(c, 'ESTAR SQUARE - 1', 500, 605, 93, 625, '#e7e3db', 500);
    }
  } else {
    c.fillStyle = gradient(c, ['#342f34', '#231f26', '#17151a']);
    c.fillRect(0, 0, 1000, 1000);
    if (spec.header) {
      line(c, '设计师 / 品牌创始人', 500, 143, 45, 373, '#ede9eb', 500);
      line(c, 'Designer / Jim Zhang', 500, 191, 39, 454, '#dedadd', 400);
    }
    line(c, '星', 354, 456, 216, 214, '#fff', 900, '"Kaiti SC", KaiTi');
    line(c, 'GALAXY', 567, 440, 85, 338, '#fff', 500);
    line(c, spec.aperture ? 'V2' : 'V2  L', 666, 512, 57, 184, '#ef3826');
    line(c, '五魔方 Megaminx', 500, 806, 58, 614, '#fff', 500);
  }
  c.restore();
  return true;
}

/** Only the front panel. The caller composites its own puzzle render over
 * artwork="product" and cuts the actual opening for display windows. */
export function paintShapeBox(c: Ctx, choice: RetailChoice, spec: BoxSpec): boolean {
  const { event } = choice.product;
  if (!['clock', 'sq1', 'minx', 'pyram', 'skewb'].includes(event)) return false;
  c.save();
  c.scale(c.canvas.width / 1000, c.canvas.height / 1000);
  c.fillStyle = css(spec.base); c.fillRect(0, 0, 1000, 1000);
  if (event === 'clock') clocks(c, choice, spec);
  if (event === 'sq1') squareOne(c, choice, spec);
  if (event === 'minx') megaminx(c, choice, spec);
  if (event === 'pyram') pyraminx(c, choice, spec);
  if (event === 'skewb') skewb(c, choice, spec);
  c.restore();
  return true;
}

function megaminx(c: Ctx, choice: RetailChoice, spec: BoxSpec) {
  const { product: { id }, edition } = choice;
  const accent = css(spec.accent), ink = css(spec.ink ?? 0x1e2438);
  switch (id) {
    case 'minx-galaxy':
      starField(c, false);
      break;
    case 'minx-gan-maglev':
      c.save(); c.translate(500, 433); c.strokeStyle = '#e9eaf4bb'; c.lineWidth = 3;
      for (let i = 0; i < 3; i++) { polygon(c, 5, 332, i * .234); c.stroke(); }
      c.restore();
      drawBrand(c, choice, 46, 45, 151, 81, '#fff');
      line(c, 'MEGAMINX', 501, 886, 117, 841, '#fff', 600, 'Arial');
      line(c, 'MagLev', 854, 751, 36, 164, '#fff', 500);
      break;
    case 'minx-aohun-wr':
      c.save();
      c.translate(501, 422); c.strokeStyle = accent; c.lineWidth = 4;
      polygon(c, 5, 331); c.stroke();
      polygon(c, 5, 174, Math.PI / 5); c.stroke();
      polygon(c, 5, 61); c.stroke();
      for (let i = 0; i < 5; i++) {
        c.beginPath(); c.moveTo(0, -331); c.lineTo(0, -62);
        c.moveTo(-189, -193); c.lineTo(-148, -48); c.lineTo(-218, -22);
        c.stroke(); c.rotate(arc / 5);
      }
      c.restore();
      line(c, '傲魂 WR M', 500, 817, 117, 793, accent, 800);
      c.fillStyle = accent; c.beginPath(); c.roundRect(265, 892, 470, 51, 17); c.fill();
      line(c, 'MEGAMINX PUZZLE', 500, 921, 38, 445, '#ffffff', 700);
      break;
    case 'minx-xman-galaxy-v2':
      if (spec.aperture === 'pentagon') {
        c.fillStyle = gradient(c, ['#322f36', '#1c191f', '#201d21']); c.fillRect(0, 0, 1000, 1000);
        drawBrand(c, choice, 47, 39, 114, 89);
        c.save();
        c.translate(500, 448);
        c.scale(1, spec.faceRatio ?? 1);
        c.strokeStyle = '#69616c80'; c.lineWidth = 1.8;
        for (let j = 0; j < 5; j++) {
          polygon(c, 5, 284 + j * 13, j * .207);
          c.stroke();
        }
        c.restore();
        line(c, '星', 417, 805, 167, 164, '#fff', 900, '"Kaiti SC", KaiTi');
        line(c, 'GALAXY', 561, 801, 56, 212, '#fff', 500);
        line(c, 'V2', 615, 849, 41, 77, '#f14830');
        line(c, '专 业 竞 技 魔 方', 500, 952, 41, 458, '#fff', 400);
      } else {
        const magnetic = edition.id === 'lm';
        c.fillStyle = gradient(c, ['#39343b', '#27242a', '#1a181c']); c.fillRect(0, 0, 1000, 1000);
        line(c, '设计师 / 品牌创始人', 152, 104, 34, 223, '#f5eeee', 500);
        line(c, 'Designer / Jim Zhang', 150, 153, 30, 220, '#f5eeee', 400);
        c.strokeStyle = '#903844'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(501, 429, 98, 146, -.045, 0, arc); c.stroke();
        line(c, 'L', 498, 447, 327, 174, '#faf3f3', 500, 'Georgia, serif');
        line(c, magnetic ? '五魔方磁力版' : '五魔方', magnetic ? 478 : 500, 653, 57, 267, '#f6f1f1', 500);
        if (magnetic) {
          c.fillStyle = '#de312d'; c.fillRect(623, 626, 43, 55);
          line(c, 'M', 645, 657, 55, 39, '#fff');
        }
        c.fillStyle = gradient(c, ['#d3c6d0', '#837a81', '#28262c'], 980, 0);
        c.beginPath(); c.roundRect(147, 767, 703, 96, 48); c.fill();
        line(c, '专 业 竞 速 五 魔 方', 391, 821, 43, 372, '#39303a', 500);
        line(c, '星 二 代 L', 703, 821, 44, 179, '#ed725a', 700);
      }
      break;
    case 'minx-vin-azure': {
      const blue = gradient(c, ['#252057', '#090927', '#03091c', '#26315d']);
      c.fillStyle = blue; c.fillRect(0, 0, 1000, 1000);
      c.save(); c.translate(500, 466);
      for (let i = 0; i < 9; i++) {
        c.rotate(.71);
        c.fillStyle = gradient(c, ['#89edffde', '#313da6d4', '#171b4788'], 217, -388);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(22, -444); c.lineTo(102, -277); c.closePath(); c.fill();
        c.fillStyle = '#5ca0cb54';
        c.beginPath(); c.moveTo(0, 0); c.lineTo(22, -444); c.lineTo(-73, -171); c.closePath(); c.fill();
      }
      c.restore();
      drawBrand(c, choice, 46, 52, 125, 81, '#e4edf0');
      line(c, 'VIN-AZURE', 500, 432, 159, 881, '#071632', 900);
      line(c, 'VIN-AZURE', 500, 417, 151, 875, gradient(c, ['#edffe1', '#8ce9ff', '#c2c1f2', '#fff'], 987, 14), 900);
      line(c, 'Azure Megaminx', 500, 596, 63, 612, '#eaf4ff');
      break;
    }
    case 'minx-yuhu-v3':
      c.fillStyle = gradient(c, ['#60bc92', '#307e72', '#48597d']);
      c.fillRect(0, 0, 1000, 1000);
      c.save(); c.translate(500, 458); c.strokeStyle = '#08393682'; c.lineWidth = 3;
      for (let i = 0; i < 13; i++) {
        c.beginPath(); c.arc(0, 0, 335 + i * 6, -.924 + i * .069, Math.PI * 1.64); c.stroke();
      }
      c.restore();
      line(c, 'YuHu V3', 500, 907, 69, 815, '#ecfff8');
      break;
    default:
      if (id === 'minx-shengshou-yufeng') {
        c.strokeStyle = '#84909d66'; c.lineWidth = 3;
        for (let i = 0; i < 13; i++) {
          c.beginPath(); c.moveTo(0, 116 + i * 23); c.bezierCurveTo(280, 272 + i * 17, 640, 45 + i * 39, 1000, 446 - i * 24); c.stroke();
        }
      }
      drawBrand(c, choice, 36, 34, 150, 87);
      line(c, spec.print ?? choice.product.name[1], 500, 898, 68, 915, ink);
  }
}

function facets(c: Ctx, x: number, y: number, radius: number, n: number, faces: string[], angle = 0) {
  c.save(); c.translate(x, y); c.rotate(angle);
  const a = arc / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = faces[i % faces.length];
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -radius); c.lineTo(radius * Math.sin(a), -radius * Math.cos(a));
    c.closePath(); c.fill(); c.rotate(a);
  }
  c.restore();
}

function pyramidFace(c: Ctx, size: number, plastic: string, gap: string) {
  c.fillStyle = plastic; c.strokeStyle = gap; c.lineWidth = 3;
  polygon(c, 3, size); c.fill(); c.stroke();
  for (let i = 0; i < 3; i++) {
    for (const t of [1 / 3, 2 / 3]) {
      const x = Math.sqrt(.75) * size * t;
      const y = size * (t * 1.5 - 1);
      c.beginPath(); c.moveTo(-x, y); c.lineTo(x, y); c.stroke();
    }
    c.rotate(arc / 3);
  }
}

function pyraminx(c: Ctx, choice: RetailChoice, spec: BoxSpec) {
  const { product: { id }, edition } = choice;
  const accent = css(spec.accent);
  const ink = css(spec.ink ?? 0x10151b);
  switch (id) {
    case 'pyram-gan':
      if (edition.id === 'explorer') {
        c.save(); c.translate(500, 538);
        c.strokeStyle = '#d7965c'; c.lineWidth = 4;
        polygon(c, 3, 387, Math.PI); c.stroke();
        pyramidFace(c, 443, '#1f4878', '#11315d');
        c.restore();
        drawBrand(c, choice, 442, 476, 116, 120, '#fcf2e4');
      } else {
        c.fillStyle = accent;
        c.beginPath(); c.moveTo(419, 0); c.lineTo(581, 0); c.lineTo(500, 126); c.closePath(); c.fill();
        drawBrand(c, choice, 410, 389, 180, 155, ink);
        line(c, 'GANCUBE', 500, 577, 33, 205, ink, 600);
      }
      break;
    case 'pyram-bell-v2': {
      c.save(); c.translate(500, 485); c.scale(.653, 1);
      c.strokeStyle = '#312f36'; c.lineWidth = 13;
      for (let i = 0; i < 3; i++) {
        c.save(); c.translate(0, -95); polygon(c, 3, 94); c.stroke(); c.restore(); c.rotate(arc / 3);
      }
      c.restore();
      line(c, '设计师', 500, 449, 39, 312, '#efebef', 500);
      line(c, 'Designer   Jim Zhang', 500, 497, 31, 271, '#f8f5f1', 400);
      const foil = gradient(c, ['#6a6061', '#dcd1cc', '#605c5c', '#39383c', '#252428'], 997, 0);
      c.fillStyle = foil; c.beginPath(); c.roundRect(118, 784, 764, 85, 42); c.fill();
      line(c, '专业竞速金字塔魔方', 414, 828, 44, 411, '#27242a', 500);
      line(c, '铃二代', 675, 828, 45, 138, '#86d2f7', 700);
      c.fillStyle = accent; c.fillRect(749, 795, 56, 60);
      line(c, 'M', 777, 827, 54, 45, '#fff');
      break;
    }
    case 'pyram-weilong':
      drawBrand(c, choice, 34, 44, 203, 132, accent);
      line(c, '威龙金字塔', 798, 100, 61, 325, accent, 800, '"Kaiti SC","STKaiti",serif');
      c.fillStyle = accent; c.beginPath(); c.roundRect(696, 156, 205, 56, 28); c.fill();
      line(c, edition.id === 'maglev' ? '磁悬浮版' : '磁力版', 798, 186, 38, 177, '#fff');
      line(c, '魔域文化', 500, 931, 41, 567, accent, 500);
      break;
    case 'pyram-mgc-evo':
      c.fillStyle = gradient(c, ['#0c2947', '#164765', '#102f4a']); c.fillRect(0, 0, 1000, 1000);
      line(c, 'PYRAMINX', 277, 101, 78, 446, ink, 400);
      c.save(); c.translate(631, 535); c.scale(.88, 1);
      for (let i = 0; i < 2; i++) {
        c.save(); c.scale(i === 0 ? 1 : -1, 1);
        c.fillStyle = accent; c.beginPath(); c.moveTo(13, -407); c.lineTo(351, 174); c.lineTo(14, -206);
        c.closePath(); c.fill(); c.restore();
      }
      c.beginPath(); c.moveTo(0, -168); c.lineTo(-345, 208); c.lineTo(345, 208); c.closePath();
      c.fillStyle = accent; c.fill();
      line(c, 'M G C', 0, 78, 104, 319, '#153350', 500);
      c.restore();
      c.fillStyle = accent; c.fillRect(88, 758, 243, 68);
      line(c, 'MGC EVO', 210, 794, 49, 230, '#163b57');
      line(c, 'REVOLUTIONIZE', 210, 870, 29, 238, '#cfd5bb', 400);
      line(c, 'SPEEDCUBING', 210, 909, 29, 238, '#cfd5bb', 400);
      break;
    case 'pyram-solar-s':
      c.save(); c.translate(500, 465);
      for (let i = 0; i < 3; i++) {
        c.fillStyle = ['#224e94', '#d5352e', '#f1d22c'][i];
        c.beginPath(); c.moveTo(0, -416); c.lineTo(204, -58); c.lineTo(68, -58);
        c.lineTo(0, -182); c.lineTo(-115, -8); c.lineTo(-281, 28); c.closePath(); c.fill();
        c.rotate(arc / 3);
      }
      polygon(c, 3, 143); c.fillStyle = '#1b2436'; c.fill();
      c.restore();
      drawBrand(c, choice, 429, 394, 142, 99, '#fff');
      line(c, "Solar's", 736, 858, 106, 363, '#16161c', 900, 'serif');
      line(c, 'PYRAMINX', 790, 931, 36, 293, '#333136');
      break;
    case 'pyram-dayan-v3': {
      c.save(); c.translate(500, 500);
      const tones = ['#dbecdd', '#72ab9d', '#418e76'];
      for (let i = 0; i < 4; i++) {
        for (const x of [-337, -108, 115, 337]) facets(c, x, -396, 111, 3, tones, Math.PI + .21 * i);
        for (const x of [-222, 0, 222]) facets(c, x, -272, 93, 3, tones, .07);
        c.rotate(Math.PI / 2);
      }
      c.rotate(.71); pyramidFace(c, 278, '#be4939', '#7e2c26'); c.restore();
      drawBrand(c, choice, 435, 435, 130, 130, '#742020');
      break;
    }
    case 'pyram-qiyi-pro':
      if (spec.artwork === 'type') c.clearRect(0, 0, 1000, 1000);
      c.fillStyle = '#f8f7f3'; c.fillRect(0, 828, 1000, 172);
      c.fillStyle = '#d0cfcb'; c.fillRect(0, 823, 1000, 5);
      line(c, '奇艺', 207, 913, 90, 199, ink, 800);
      c.fillStyle = accent; c.fillRect(316, 865, 98, 98);
      line(c, 'M', 365, 920, 91, 91, '#fff', 800);
      line(c, 'Pro 金字塔', 659, 919, 92, 490, ink, 600);
      if (edition.id === 'pioneer') line(c, 'UV', 868, 642, 59, 147, accent, 800);
      line(c, edition.id === 'pioneer' ? '先锋版' : '旗舰版', 774, 736, 76, 347, ink, 700);
      break;
    case 'pyram-yufeng':
      c.strokeStyle = '#a4b5d17d'; c.lineWidth = 1.7;
      for (let i = 0; i < 21; i++) {
        c.beginPath(); c.moveTo(0, 36 + i * 25); c.lineTo(1000, i * 5 - 65); c.stroke();
      }
      line(c, '御风', 851, 881, 104, 208, ink);
      line(c, 'YUFENG', 851, 959, 41, 196, ink);
      break;
  }
}

function skewb(c: Ctx, choice: RetailChoice, spec: BoxSpec) {
  const { product: { id } } = choice;
  const accent = css(spec.accent);
  const ink = css(spec.ink ?? 0x6c686b);
  if (id === 'skewb-weilong') {
    line(c, '威龙斜转', 500, 431, 141, 679, accent, 800, '"Kaiti SC", "STKaiti", serif');
    c.fillStyle = accent; c.beginPath(); c.roundRect(312, 536, 376, 92, 46); c.fill();
    line(c, '磁悬浮版', 500, 589, 62, 316, '#fff');
    return;
  }
  if (id === 'skewb-wingy-v2') {
    c.save(); c.translate(500, 503);
    c.strokeStyle = ink; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      c.save(); c.translate(0, -264);
      c.beginPath(); c.moveTo(-194, 179); c.lineTo(-182, 4); c.lineTo(-53, -130);
      c.quadraticCurveTo(0, -185, 53, -130); c.lineTo(182, 4); c.lineTo(194, 179); c.stroke();
      c.beginPath(); c.moveTo(-165, 20); c.lineTo(-39, -103); c.quadraticCurveTo(0, -136, 39, -103);
      c.lineTo(165, 20); c.closePath(); c.stroke();
      c.beginPath(); c.roundRect(-98, -39, 196, 68, 25); c.stroke();
      c.beginPath(); c.roundRect(-33, -18, 66, 22, 8); c.stroke();
      c.restore();
      c.save(); c.rotate(Math.PI / 3); c.translate(0, -207);
      c.beginPath(); c.roundRect(-219, -116, 438, 196, 56); c.stroke();
      c.beginPath(); c.roundRect(-213, -109, 426, 184, 51); c.stroke(); c.restore();
      c.rotate(arc / 3);
    }
    for (const r of [42, 53, 71]) { c.beginPath(); c.arc(0, 0, r, 0, arc); c.stroke(); }
    for (let i = 0; i < 12; i++) {
      c.fillStyle = ['#c53c43', '#bbacd3', '#dab74a', '#84afa1'][i % 4];
      c.beginPath(); c.roundRect(-5, -74, 10, 22, 3); c.fill(); c.rotate(arc / 12);
    }
    c.restore();
    return;
  }
  c.save(); c.translate(500, 500);
  const gan = id === 'skewb-gan';
  if (gan) {
    const blue = ['#074191', '#246ebb', '#0055a8', '#106cc3'];
    const mint = [accent, '#026fb9', '#2ed5c2', '#2d5594'];
    for (let i = 0; i < 6; i++) {
      c.save(); c.translate(0, -502);
      facets(c, 0, 0, 257, 4, blue);
      facets(c, 0, 0, 158, 4, mint);
      facets(c, 0, 0, 87, 4, ['#ffc033', '#f8a545', '#c45526', '#dd8429'], Math.PI / 4);
      c.restore(); c.rotate(arc / 6);
    }
  } else {
    const pink = [accent, '#c285b4', '#865785', '#c973a6', '#7e4972', '#ecc3d7'];
    const gems = [[-384, -390, 161], [-75, -501, 147], [231, -349, 128]];
    for (let i = 0; i < 4; i++) {
      for (const [x, y, r] of gems) facets(c, x, y, r, 6, pink, -.459);
      c.rotate(Math.PI / 2);
    }
  }
  const radius = gan ? 289 : 393;
  c.fillStyle = '#f7f5f3'; c.strokeStyle = gan ? '#183484' : '#7d769a';
  c.lineWidth = 4;
  polygon(c, 4, radius); c.fill(); c.stroke();
  c.beginPath(); c.roundRect(-radius / 2, -radius / 2, radius, radius, 32); c.stroke();
  drawBrand(c, choice, -68, -61, 136, 122, gan ? '#1b3271' : '#ac2626');
  c.restore();
  if (gan) {
    line(c, 'GAN Skewb M', 807, 907, 42, 321, '#fff', 600);
    line(c, '斜转魔方', 815, 958, 32, 231, '#fff', 500);
  }
}
