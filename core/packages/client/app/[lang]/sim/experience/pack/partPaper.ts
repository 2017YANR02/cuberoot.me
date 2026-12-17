import * as T from 'three';
import { printPanel } from './press';
import { vinFour } from './vinFour';
import { drawBrand } from './brand';
import { block, decal, mesh, plate, plastic, rectangle } from './forms';
import { arc, css, printSurface, type PartModel } from './partGeometry';

type Ctx = CanvasRenderingContext2D;
const face = '"Heiti SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const paper = 0xfaf9f6;

function text(c: Ctx, label: string, x: number, y: number, size: number, fill: string, max: number,
  align: CanvasTextAlign = 'center', weight = 700,
) {
  c.fillStyle = fill;
  c.font = weight + ' ' + size + 'px ' + face;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(label, x, y, max);
}

function rounded(c: Ctx, x: number, y: number, w: number, h: number, radius: number, fill: string) {
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fillStyle = fill;
  c.fill();
}

function miniCube(c: Ctx, x: number, y: number, w: number, n: number, colors: string[], layer = -1) {
  const transforms = [[.5, .28, -.5, .28, 0, -.56], [.5, .28, 0, .56, -.5, -.28], [.5, -.28, 0, .56, 0, 0]];
  transforms.forEach(([a, b, d, e, f, h], k) => {
    c.save();
    c.translate(x, y);
    c.transform(a * w, b * w, d * w, e * w, f * w, h * w);
    c.fillStyle = '#32353f';
    c.fillRect(0, 0, 1, 1);
    c.scale(1 / n, 1 / n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const muted = layer >= 0 && (k === 0 ? layer !== 0 : j !== layer);
      rounded(c, i + .025, j + .025, .95, .95, .121, muted ? '#c4c5c7' : colors[k]);
    }
    c.restore();
  });
}

function ganCard(c: Ctx, model: PartModel) {
  const { choice, spec } = model;
  const { width: w, height: h } = c.canvas;
  const black = choice.edition.id === 'new-black';
  const purple = choice.edition.id === 'umbra';
  const radiant = c.createRadialGradient(w / 2, h / 2, 35, w / 2, h / 2, w * .65);
  radiant.addColorStop(0, '#edefee');
  radiant.addColorStop(.42, '#020809');
  radiant.addColorStop(1, '#0d101f');
  c.fillStyle = radiant;
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  c.globalCompositeOperation = 'lighter';
  const hues = black ? ['#b3dfff', '#80501c', '#49987f'] : purple
    ? ['#512d72', '#9f4c50', '#bf8521'] : ['#1ddc88', '#9c58db', '#328ac9'];
  for (let k = 0; k < 32; k++) {
    c.rotate(.219);
    const r = w * (.311 + .169 * Math.cos(k * .236));
    const ribbon = c.createLinearGradient(-r, 0, r * .41, 0);
    ribbon.addColorStop(0, hues[k % 3] + '00');
    ribbon.addColorStop(.59, hues[k % 3] + '75');
    ribbon.addColorStop(.75, '#ebf6ef90');
    ribbon.addColorStop(1, hues[k % 3] + '00');
    c.beginPath();
    c.moveTo(-.7 * w, .46 * w);
    c.bezierCurveTo(-.6 * w, -.44 * w, .16 * w, -r, .39 * w, -.1 * w);
    c.bezierCurveTo(.006 * w, -.48 * w, -.67 * w, .01 * w, -.7 * w, .46 * w);
    c.fillStyle = ribbon;
    c.fill();
  }
  c.restore();
  const side = w * .446;
  c.save();
  c.translate(w / 2, h / 2);
  c.rotate(Math.PI / 4);
  for (let i = 0; i < 9; i++) {
    const s = side / 3;
    const dx = (i % 3 - 1.5) * s, dy = (Math.floor(i / 3) - 1.5) * s;
    rounded(c, dx, dy, s, s, s * .126, '#1b1c24');
    rounded(c, dx + 2, dy + 2, s - 4, s - 4, s * .105, '#f7f6f4');
  }
  c.restore();
  drawBrand(c, choice, .445 * w, .44 * h, .11 * w, .12 * h, '#137bc7');
  text(c, spec.print ?? choice.product.name[1], w / 2, h * .91, 29, '#fff', w * .84);
}

// A generic geometric figure marks the portrait field on a team card. These
// printed replicas don't embed third-party portraits or invent player records.
function teamCard(c: Ctx, { part, choice, spec }: PartModel) {
  const { width: w, height: h } = c.canvas;
  const moyu = choice.product.brand === 'MoYu';
  const number = part.copyIndex ?? 0;
  const alt = number % 2 === 1;
  const accent = ['#5797d2', '#d37152', '#b894f7', '#e4be61', '#75b89e', '#da6791'][number % 6];
  const bg = c.createLinearGradient(0, h, w, 0);
  bg.addColorStop(0, css(part.color ?? (moyu ? 0x131621 : spec.base)));
  bg.addColorStop(.6, moyu ? (alt ? '#312122' : '#191b26') : '#213f76');
  bg.addColorStop(1, moyu ? '#070b16' : css(spec.accent));
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(72 + i * 26, h + 5);
    c.lineTo(w * .61 + i * 41, 0);
    c.lineWidth = i % 2 ? 1 : 6;
    c.strokeStyle = accent + '43';
    c.stroke();
  }
  c.save();
  c.scale(w / 784, h / 474);
  if (alt) { c.translate(433, -6); c.scale(-1, 1.07); }
  c.translate((number % 3) * 6, (number % 3) * 7);
  const glow = c.createRadialGradient(238, 207, 15, 238, 207, 204);
  glow.addColorStop(0, accent);
  glow.addColorStop(1, '#18204600');
  c.fillStyle = glow;
  c.fillRect(0, 0, 454, 474);
  c.beginPath();
  c.moveTo(58, 478);
  c.lineTo(79, 328);
  c.quadraticCurveTo(88, 278, 182, 258);
  c.lineTo(185, 204);
  c.lineTo(283, 212);
  c.lineTo(287, 258);
  c.quadraticCurveTo(367, 280, 374, 324);
  c.lineTo(428, 477);
  c.closePath();
  c.fillStyle = alt ? '#161724' : '#101924';
  c.fill();
  c.strokeStyle = accent;
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = accent;
  c.beginPath();
  c.moveTo(93, 315); c.lineTo(138, 287); c.lineTo(107, 359); c.lineTo(71, 409);
  c.closePath(); c.fill();
  c.beginPath();
  c.moveTo(181, 254); c.lineTo(236, 279); c.lineTo(286, 254); c.lineTo(238, 301);
  c.closePath(); c.fill();
  c.beginPath();
  c.ellipse(235, 160, 72, 92, -.13, 0, arc);
  const portrait = c.createLinearGradient(157, 164, 302, 189);
  portrait.addColorStop(0, '#131a26');
  portrait.addColorStop(.65, alt ? '#794738' : '#856249');
  portrait.addColorStop(.978, '#e7b899');
  c.fillStyle = portrait;
  c.fill();
  c.beginPath();
  c.moveTo(162, 171);
  c.quadraticCurveTo(123, 74, 217, 58);
  c.bezierCurveTo(291, 37, 329, 116, 305, 159);
  c.lineTo(277, 110);
  c.lineTo(224, 137);
  c.lineTo(186, 121);
  c.closePath();
  c.fillStyle = '#101620';
  c.fill();
  c.beginPath();
  c.moveTo(225, 157); c.lineTo(248, 150); c.lineTo(260, 157);
  c.moveTo(279, 152); c.lineTo(291, 150); c.lineTo(301, 156);
  c.moveTo(272, 164); c.lineTo(281, 189); c.lineTo(270, 193);
  c.moveTo(247, 208); c.lineTo(266, 215); c.lineTo(282, 207);
  c.strokeStyle = '#271b22'; c.stroke();
  if (alt) {
    c.strokeStyle = '#101216'; c.lineWidth = 6;
    c.beginPath(); c.roundRect(213, 141, 49, 29, 9); c.roundRect(273, 140, 37, 28, 8); c.stroke();
    c.fillStyle = '#22222ba8'; c.fill();
    c.fillRect(258, 149, 18, 6);
  }
  if (choice.product.event === 'clock' || choice.product.event === 'pyram') {
    symbols(c, { choice }, alt ? 321 : 345, alt ? 365 : 283, 113);
  } else {
    miniCube(c, alt ? 321 : 345, alt ? 365 : 283, 88, Number(choice.product.event[0]) || 3,
      alt ? ['#f4dc46', '#3189ff', '#f57926'] : ['#f7f9fa', '#2aa055', '#c83932']);
  }
  c.restore();
  if (moyu) text(c, 'MOYU', .82 * w, .118 * h, 45, '#fff', w * .26);
  else drawBrand(c, choice, .691 * w, .073 * h, w * .226, h * .172, '#fff');
  text(c, part.print ?? (moyu ? '魔域文化战队' : choice.product.name[0]), w * .91, h * .393, 32, '#e2e9f8', .411 * w, 'right');
  c.fillStyle = accent;
  c.fillRect(w * .529, h * .473, .378 * w, 3);
  text(c, spec.print ?? choice.product.name[1], w * .91, h * .627, 31, accent, w * .409, 'right');
  text(c, choice.product.brand, w * .91, .768 * h, 22, '#f4f7fb', w * .38, 'right', 500);
}

function moyuGuide(c: Ctx, model: PartModel, back: boolean) {
  const { width: w, height: h } = c.canvas;
  const { part, choice } = model;
  const count = Math.min(7, Math.max(2, parseInt(choice.product.event[0]) || 3));
  const ink = '#333947';
  c.fillStyle = '#0e9cea';
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, .069 * h); c.lineTo(w * .342, .069 * h);
  c.lineTo(w * .309, .31 * h); c.lineTo(0, .31 * h); c.closePath(); c.fill();
  drawBrand(c, choice, 22, 12, 90, 43);
  text(c, back ? choice.product.name[0] : (part.print ?? '还原教程'), 23, 87, 34, '#fff', .255 * w, 'left');
  if (!back) {
    rounded(c, 0, h * .382, .263 * w, .135 * h, 8, '#0e9cea');
    text(c, '结构及组成', w * .116, h * .45, 24, '#fff', w * .204);
    miniCube(c, .144 * w, .742 * h, .138 * w, count, ['#f3f6ff', '#209059', '#ec462b']);
  }
  const colors = ['#f4d23d', '#1f69c5', '#fb4b39'];
  for (let i = 0; i < 3; i++) {
    const y = (.233 + i * .295) * h;
    const layer = i === 0 ? 0 : i === 1 ? Math.floor(count / 2) : count - 1;
    miniCube(c, w * .781, y, w * .093, count, colors, layer);
    text(c, ['顶层', '中层', '底层'][i], w * .639, y, 23, ink, w * .16, 'right', 500);
    c.fillStyle = '#9cb3ca';
    c.fillRect(w * .655, y, w * .063, 2);
    if (back) miniCube(c, w * .42, y, w * .092, count, colors, (layer + 1) % count);
  }
}

function symbols(c: Ctx, model: Pick<PartModel, 'choice'>, x: number, y: number, diameter: number) {
  const event = model.choice.product.event;
  if (/^\d+$/.test(event)) {
    miniCube(c, x, y, diameter * .83, +event[0], ['#f2f1ed', '#1581de', '#f32d2a']);
    return;
  }
  c.save();
  c.translate(x, y);
  c.scale(diameter / 2, diameter / 2);
  c.strokeStyle = '#3b4756';
  c.lineWidth = .032;
  if (event === 'clock') {
    c.fillStyle = '#1b385e'; c.beginPath(); c.arc(0, 0, 1, 0, arc); c.fill();
    for (let i = 0; i < 9; i++) {
      const dx = (i % 3 - 1) * .528, dy = (Math.floor(i / 3) - 1) * .528;
      c.beginPath(); c.arc(dx, dy, .219, 0, arc); c.fillStyle = '#e0e8f3'; c.fill();
      c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx, dy - .172); c.stroke();
    }
  } else {
    const n = event === 'minx' ? 5 : event === 'pyram' ? 3 : 4;
    c.rotate(n === 4 ? Math.PI / 4 : 0);
    for (let i = 0; i < n; i++) {
      const a = arc * i / n, b = arc * (i + 1) / n;
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(Math.sin(a), -Math.cos(a)); c.lineTo(Math.sin(b), -Math.cos(b));
      c.closePath();
      c.fillStyle = ['#ef3538', '#1988d6', '#ffb232', '#4aa74f', '#f5d333'][i];
      c.fill(); c.stroke();
    }
  }
  c.restore();
}

function weiPoAI(c: Ctx, { choice, part }: PartModel) {
  const { width: w, height: h } = c.canvas;
  const r = .25 * Math.min(w, h);
  const x = .5 * w, y = part.kind === 'card' ? .5 * h : .438 * h;
  const light = c.createRadialGradient(x, y, .67 * r, x, y, .72 * w);
  light.addColorStop(0, '#365ec6'); light.addColorStop(.53, '#192c89'); light.addColorStop(1, '#131d58');
  c.fillStyle = light; c.fillRect(0, 0, w, h);
  text(c, 'MOYU', .082 * w, .095 * h, .054 * w, '#f1f5fa', w * .28, 'left', 800);
  c.save(); c.translate(x, y);
  c.strokeStyle = '#7396fe'; c.lineWidth = 1.8;
  for (let j = 0; j < 9; j++) {
    c.rotate(j ? .067 : -.25);
    c.beginPath(); c.ellipse(0, 0, 1.74 * r, r * 1.39, 0, 0, arc); c.stroke();
  }
  c.rotate(Math.PI / 4);
  c.fillStyle = '#bcccd9'; c.fillRect(-r, -r, r * 2, r * 2);
  c.rotate(-Math.PI / 4);
  c.fillStyle = '#4066ae'; c.fillRect(-r, -r, r * 2, r * 2);
  c.fillStyle = '#f9f7f6';
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.moveTo(-r, -r); c.lineTo(-1, -r); c.lineTo(-1, -r * .213);
    c.quadraticCurveTo(-.03 * r, -.031 * r, -r * .213, -1); c.lineTo(-r, -1);
    c.closePath(); c.fill(); c.rotate(arc / 4);
  }
  drawBrand(c, choice, .253 * r, -.797 * r, .52 * r, .52 * r, '#1f4d97');
  c.restore();
  if (part.kind === 'manual') {
    text(c, '威魄 V5 AI 使用说明书', x, .855 * h, .051 * w, '#eeeefe', .91 * w);
  }
}

function gan460Card(c: Ctx, { choice }: PartModel) {
  const { width: w, height: h } = c.canvas;
  const glint = c.createLinearGradient(0, h, w, 0);
  ['#6b95f5', '#32dbe5', '#ebe8ed', '#f7c263'].forEach((color, i) => glint.addColorStop(i / 3, color));
  c.fillStyle = '#121e37'; c.fillRect(0, 0, w, h);
  c.strokeStyle = glint; c.lineWidth = 1.6;
  c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 4);
  for (let j = 0; j < 48; j++) {
    const side = h * (.622 - .006 * j);
    c.beginPath(); c.roundRect(-side / 2, -side / 2, side, side, h * .056); c.stroke();
    c.rotate(.011); c.translate(2, -.98);
  }
  c.restore();
  const k = h * .149;
  c.save(); c.translate(w / 2, h / 2);
  for (let j = 0; j < 16; j++) {
    rounded(c, (j % 4 - 2) * k, ((j >> 2) - 2) * k, k - 2, k - 2, k * .13, '#f8fafb');
  }
  drawBrand(c, choice, .225 * k, -.802 * k, .563 * k, .563 * k, '#1676ca');
  c.restore();
  text(c, 'GANCUBE', w * .072, h * .123, 26, '#f6f8f9', .241 * w, 'left');
  text(c, 'GAN460 M', w * .929, h * .873, 24, '#f6f8f9', .255 * w, 'right');
}

function genericCover(c: Ctx, model: PartModel, back: boolean) {
  const { choice, part, spec } = model;
  const { width: w, height: h } = c.canvas;
  const lid = spec.print ?? choice.product.name[1];
  const brand = choice.product.brand;
  const gan = brand === 'GAN';
  const moyu = brand === 'MoYu';
  const dark = part.color !== undefined && new T.Color(part.color).getHSL({ h: 0, s: 0, l: 0 }).l < .27;
  const ink = dark ? '#fff' : gan ? '#0374bd' : '#192631';
  if (back) {
    if (part.kind === 'guide') {
      symbols(c, model, w * .5, h * .46, Math.min(w, h) * .46);
      text(c, choice.product.name[0], .5 * w, .833 * h, 36, ink, w * .861);
    } else if (part.kind === 'manual') {
      drawBrand(c, choice, .387 * w, .75 * h, .226 * w, .13 * h, ink);
    }
    return;
  }
  if (choice.product.id === '444-vin-v2' && part.kind === 'manual') {
    const red = '#ba2a31';
    drawBrand(c, choice, .322 * w, .101 * h, .356 * w, .165 * h, red);
    text(c, 'VIN CUBE', .5 * w, .294 * h, .053 * w, red, .6 * w);
    text(c, 'VIN4 四阶魔方', .5 * w, .399 * h, .069 * w, red, .752 * w);
    text(c, '说明书', .5 * w, .474 * h, .061 * w, red, .576 * w);
    symbols(c, model, w * .5, h * .726, .357 * w);
    return;
  }
  if (part.kind === 'guide' && choice.product.id.includes('-solar-')) {
    miniCube(c, w * .5, h * .417, w * .544, 5, ['#1a9e53', '#e43a2c', '#1546aa']);
    text(c, 'DIAN SHENG', .5 * w, .818 * h, 61, '#27232a', .71 * w, 'center', 800);
    return;
  }
  if (part.kind === 'guide' && choice.product.id === '555-vin') {
    const wine = '#93243a';
    drawBrand(c, choice, .304 * w, .142 * h, .392 * w, .274 * h, wine);
    text(c, 'VIN CUBE', .5 * w, .486 * h, .052 * w, wine, .631 * w);
    text(c, 'VIN5 阶魔方', .5 * w, .672 * h, .071 * w, wine, .751 * w);
    text(c, '还原教程', .5 * w, .775 * h, .074 * w, wine, .652 * w);
    return;
  }
  if (!['card', 'poster'].includes(part.kind) && choice.product.id === 'clock-qiyi') {
    symbols(c, model, w * .5, h * .413, .414 * w);
    text(c, lid, w / 2, .736 * h, 44, '#34343b', w * .79);
    text(c, part.kind === 'guide' ? '还原教程' : '使用说明书', w / 2, .821 * h, 31, '#414145', w * .81);
    return;
  }
  if (part.kind === 'manual' && moyu && (choice.product.id === '333-aolong-v6' || choice.product.id === '333-weilong-v11')) {
    text(c, part.print ?? '魔域扳手使用说明', w / 2, .136 * h, 39, ink, w * .848);
    c.strokeStyle = '#697a80';
    c.fillStyle = '#d4dade';
    c.lineWidth = 3;
    c.save(); c.translate(.544 * w, .462 * h);
    const tool = new Path2D('M -18 -107 L -44 -137 L -44 -212 L 44 -212 L 44 -137 L 18 -107 L 18 -12 L 52 -12 L 86 -41 L 161 -41 L 161 41 L 86 41 L 52 12 L 13 12 L 13 264 L 0 284 L -13 264 L -13 12 L -96 12 L -146 60 L -164 53 L -115 0 L -164 -53 L -146 -60 L -96 -12 L -18 -12 Z');
    c.fill(tool); c.stroke(tool); c.restore();
    text(c, '轴距', .196 * w, .574 * h, 27, ink, .19 * w);
    text(c, '弹力', .817 * w, .284 * h, 27, ink, .19 * w);
    return;
  }
  const card = part.kind === 'card' || part.kind === 'poster';
  const title = part.print ?? lid;
  drawBrand(c, choice, w * .255, h * .119, w * .49, h * .294, dark || gan || brand === 'ShengShou' ? ink : undefined);
  text(c, title, w / 2, h * .538, Math.round(w * .066), ink, w * .865);
  if (!card) {
    const info = part.name?.[0] ?? (part.kind === 'manual' ? '使用说明书' : '还原教程');
    if (info !== title) text(c, info, w / 2, .697 * h, 38, ink, w * .871);
  } else {
    text(c, choice.product.name[0], w / 2, .762 * h, 31, ink, .881 * w, 'center', 500);
  }
}

export function printed(model: PartModel) {
  const { g, part, choice } = model;
  const card = part.kind === 'card', poster = part.kind === 'poster';
  const moyu = choice.product.brand === 'MoYu';
  const gan = choice.product.brand === 'GAN';
  const long = moyu && part.kind === 'guide' && /^[2-7]/.test(choice.product.event);
  const weiPo = choice.product.id === '222-weipo-v5-ai' && (part.kind === 'manual' || part.print === 'WCU-CUBE');
  const color = part.color ?? (weiPo ? 0x192c89 : paper);
  const tech = card && part.print === '10 YEARS';
  const sp = part.print === 'GAN460 M V2 SP';
  const wide = card && (!gan || sp || choice.product.id === '222-gan251-ui' || choice.product.id === 'minx-gan-maglev');
  const w = long ? 1.469 : wide ? 1.384 : poster ? 1.069 : .972;
  const d = long ? .549 : wide ? .847 : tech ? 1.464 : poster ? 1.482 :
    choice.product.id === '444-vin-v2' ? 1.562 : choice.product.id === '555-vin' && part.kind === 'guide' ? 1.216 : .956;
  const h = card ? .013 : poster ? .007 : .034;
  const radius = card ? .059 : poster ? .005 : .017;
  const stock = plastic(weiPo ? color : card ? part.color ?? (gan ? 0x1d1c29 : whiteCard) : paper, .73);
  const shape = rectangle(w - .003, d - .003, radius);
  plate(g, stock, shape, h, 0, .001);
  const clockPack = card && choice.product.id === 'clock-qiyi' && (part.count ?? 1) === 1;
  if (clockPack) {
    // Let the lower edges show through, even when the batch has no card count.
    for (const side of [-1, 1]) {
      const leaf = plate(g, plastic(side < 0 ? model.spec.accent : model.spec.base),
        shape, h, side < 0 ? -.016 : -.032, .001);
      leaf.position.x = .076 * side;
      leaf.rotation.y = side * .12;
    }
  }
  if (!card && !poster) {
    const edge = plastic(0xc5c6c9, .73);
    for (let i = -1; i <= 1; i++) {
      block(g, edge, w - .044, .0015, .002, 0, i * .009, d / 2 - .0007);
    }
    for (const sign of [-1, 1]) {
      const fold = new T.CylinderGeometry(.017, .017, d - .042, 12);
      mesh(g, fold, stock, sign * (w / 2 - .011), 0, 0).rotation.x = Math.PI / 2;
    }
  }
  for (const back of [false, true]) {
    if (back && (card || poster)) continue;
    const width = long ? 1024 : 768;
    const ink = printSurface(width, Math.round(width * d / w), c => {
      c.beginPath(); c.roundRect(0, 0, c.canvas.width, c.canvas.height, radius * width / w); c.clip();
      c.fillStyle = css(color); c.fillRect(0, 0, c.canvas.width, c.canvas.height);
      if (card && part.print === 'VIN4') printPanel(c, choice, model.spec, 'front', page => vinFour(page, true));
      else if (sp) gan460Card(c, model);
      else if (weiPo && !back) weiPoAI(c, model);
      else if (tech) techCard(c, model);
      else if (card && choice.product.id === '333-gan17') ganCard(c, model);
      else if (clockPack && ['emerald', '2025'].includes(choice.edition.id)) clockCard(c, model);
      else if (card && (choice.product.id === 'clock-qiyi' || choice.product.id === 'pyram-bell-v2') && (part.copyIndex ?? 0) % 3 === 0) teamCard(c, model);
      else if (card && (wide && gan || part.print === 'WCU-CUBE' || choice.product.id === 'pyram-bell-v2' || choice.product.id === 'clock-qiyi')) productCard(c, model);
      else if (card && (moyu || part.name?.[1].toLowerCase().includes('player'))) teamCard(c, model);
      else if (long) moyuGuide(c, model, back);
      else genericCover(c, model, back);
    });
    ink.roughness = card ? .32 : .69;
    const face = decal(g, ink, w - .004, d - .004, 0, (back ? -1 : 1) * (h * .5 + .0007), 0,
      back ? 'bottom' : 'top');
    if (back) face.rotateZ(Math.PI);
  }
}
const whiteCard = 0xf6f7f9;

function clockCard(c: Ctx, { choice, spec }: PartModel) {
  const { width: w, height: h } = c.canvas;
  const jade = choice.edition.id === 'emerald';
  const sheet = jade ? '#f4e9ed' : '#a11718';
  const ink = jade ? '#126755' : '#f2d5a1';
  c.fillStyle = sheet; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    for (let x = 0; x <= w; x += 9) c.lineTo(x, h * (.145 + i * .156) + 42 * Math.sin(x / 69 + 2 * i));
    c.lineTo(w, h); c.lineTo(0, h);
    c.fillStyle = jade ? '#239d882b' : '#e5914a2f'; c.fill();
  }
  for (const side of [1, -1]) {
    c.save(); c.translate(w * .54 + side * .14 * w, h / 2);
    const pale = jade ? '#edeae0' : '#fcce70', face = css(spec.accent);
    c.fillStyle = side > 0 ? pale : face;
    c.beginPath(); c.arc(0, 0, h * .357, 0, arc); c.fill();
    for (let i = 0; i < 9; i++) {
      const x = (i % 3 - 1) * h * .194, y = (Math.floor(i / 3) - 1) * h * .194;
      c.fillStyle = side > 0 ? face : pale;
      c.beginPath(); c.arc(x, y, h * .076, 0, arc); c.fill();
      c.strokeStyle = side > 0 ? pale : face;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h * .053); c.lineWidth = 5; c.stroke();
    }
    c.restore();
  }
  text(c, '传世', 73, 61, 53, ink, .167 * w, 'center', 500);
  drawBrand(c, choice, .754 * w, 0, .204 * w, .184 * h, ink);
  text(c, jade ? '千山翠' : '中国结', w * .13, h * .886, 26, ink, .193 * w);
}

function productCard(c: Ctx, model: PartModel) {
  const { choice, spec, part } = model;
  const w = c.canvas.width, h = c.canvas.height;
  const index = part.copyIndex ?? 0;
  const id = choice.product.id;
  const gan = choice.product.brand === 'GAN';
  const clock = id === 'clock-qiyi';
  const pale = index % 3 === 2;
  const colors = gan ? ['#1b2874', '#2852b9', '#202b79'] :
    pale ? ['#dce5eb', '#fdfcf9', '#c7d3dd'] : ['#242629', '#131528', '#233456'];
  if (clock && index > 2) colors[2] = pale ? '#d0ece5' : '#375871';
  const gradient = c.createLinearGradient(0, 0, w, .38 * h);
  colors.forEach((value, i) => gradient.addColorStop(i / 2, value));
  c.fillStyle = gradient; c.fillRect(0, 0, w, h);
  const ink = pale ? '#1b2849' : '#f3f6fc';
  drawBrand(c, choice, 34, 24, 104, 56, ink);
  const imageX = gan || part.print === 'WCU-CUBE' ? w / 2 : w * .721;
  if (choice.product.event === '222') {
    c.save(); c.translate(imageX, h * .437); c.rotate(-.18);
    c.strokeStyle = '#abccee'; c.lineWidth = 1.5;
    for (const size of [193, 215, 229]) {
      c.rotate(Math.PI / 4); c.strokeRect(-size / 2, -size / 2, size, size);
    }
    c.restore();
    miniCube(c, imageX, h * .453, .301 * w, 2, ['#fbfbf7', '#fd6822', '#2661cb']);
  } else {
    symbols(c, model, imageX, h * .437, h * .621);
  }
  if (clock || part.print === 'XMD') {
    text(c, spec.print ?? choice.product.name[1], w * .247, h * .493, 53, ink, w * .42, 'center', 500);
    text(c, choice.product.brand, w * .247, h * .632, 33, ink, w * .41);
  } else {
    text(c, part.print ?? spec.print ?? choice.product.name[1], w / 2, h * .847, 47, ink, w * .83, 'center', 500);
  }
}

function techCard(c: Ctx, model: PartModel) {
  const w = c.canvas.width, h = c.canvas.height;
  const glint = c.createLinearGradient(0, 0, w, h);
  ['#693591', '#88f0e5', '#bcaee6', '#6cfbe9', '#f7fedf'].forEach((color, i) => glint.addColorStop(i / 4, color));
  const centre = c.createRadialGradient(w / 2, .412 * h, 19, w / 2, .392 * h, w * .641);
  centre.addColorStop(0, '#292854'); centre.addColorStop(.21, '#081c3e');
  centre.addColorStop(.53, '#154556'); centre.addColorStop(1, '#080916');
  c.fillStyle = centre; c.fillRect(0, 0, w, h);
  c.strokeStyle = glint; c.lineWidth = 4;
  for (const margin of [24, 39]) { c.beginPath(); c.roundRect(margin, margin, w - margin * 2, h - margin * 2, 26); c.stroke(); }
  c.save(); c.translate(w / 2, h * .412);
  for (let i = 0; i < 12; i++) {
    c.rotate(arc / 12);
    c.lineWidth = 1 + i % 3;
    c.beginPath(); c.moveTo(0, -302); c.lineTo(-35, -284); c.lineTo(-35, -222);
    c.lineTo(0, -214); c.lineTo(16, -193); c.lineTo(13, -142); c.stroke();
    c.beginPath(); c.arc(0, 0, 315, -.47, -.051); c.stroke();
    c.beginPath(); c.arc(0, 0, 253, .1, .236); c.stroke();
  }
  c.restore();
  drawBrand(c, model.choice, .358 * w, .346 * h, .284 * w, .152 * h, '#b1e2f1');
  text(c, 'GANCUBE', w / 2, .097 * h, 51, '#d0f0ef', w * .823);
  text(c, 'GAN251 M Leap', w / 2, .773 * h, 47, '#fff', w * .864);
  text(c, '10 YEARS', w / 2, .887 * h, 89, '#85e6e8', w * .827);
}
