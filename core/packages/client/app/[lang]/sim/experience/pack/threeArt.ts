import type { BoxSpec, RetailChoice } from '@/lib/wca-hardware/kits/types';
import { drawBrand } from './brand';
import { css } from './partGeometry';

type C = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
const tau = 2 * Math.PI;
const sans = '"PingFang SC","Microsoft YaHei",Arial,sans-serif';
const brush = '"Kaiti SC","STKaiti","KaiTi","PingFang SC",sans-serif';

// Keep type and emblem sizes proportional to the short edge, including
// portrait cartons. Coordinates are fractions of the whole printed face.
function sheet(c: C, choice: RetailChoice, spec: BoxSpec) {
  const w = c.canvas.width, h = c.canvas.height, s = Math.min(w, h);
  const base = css(spec.base), accent = css(spec.accent), ink = css(spec.ink ?? 0xffffff);
  let seed = 8841;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  function grad(colors: string[], x = 0, y = 0, u = 1, v = 1) {
    const g = c.createLinearGradient(w * x, h * y, w * u, h * v);
    colors.forEach((a, i) => g.addColorStop(i / (colors.length - 1), a));
    return g;
  }
  const gold = grad(['#bd7029', '#f9d486', '#fff3bb', '#c58c3e', '#f9da82'], .15, .32, .82, .83);
  const foil = grad(['#d6ecff', '#89eff3', '#fde1a2', '#a29ee2', '#ffffed', '#7ee4e6'], .1, .1, .93, 1);
  function fill(tint: Ink) { c.fillStyle = tint; c.fillRect(0, 0, w, h); }
  function glow(x: number, y: number, radius: number, tint: string, power = 1) {
    const r = s * radius;
    const g = c.createRadialGradient(w * x, h * y, 0, w * x, h * y, r);
    g.addColorStop(0, tint); g.addColorStop(1, tint + '00');
    c.save(); c.globalAlpha = power; c.fillStyle = g; c.fillRect(w * x - r, h * y - r, r * 2, r * 2); c.restore();
  }
  function text(label: string, x: number, y: number, size: number, max: number, tint: Ink, weight = 700, font = sans) {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = tint;
    c.font = weight + ' ' + size * s + 'px ' + font;
    c.fillText(label, w * x, h * y, w * max);
  }
  function logo(x: number, y: number, width: number, height: number, tint?: string) {
    drawBrand(c, choice, w * x, h * y, s * width, s * height, tint);
  }
  function capsule(label: string, x: number, y: number, tint: Ink, width = .17) {
    const r = .038 * s;
    c.save(); c.translate(w * x, h * y); c.strokeStyle = tint; c.lineWidth = .0025 * s;
    c.beginPath(); c.roundRect(-width * s / 2, -r, width * s, 2 * r, r); c.stroke();
    text(label, 0, .002, .038, (width - .035) * s / w, tint, 600);
    c.restore();
  }
  return { c, choice, spec, w, h, s, base, accent, ink, grad, gold, foil, random, text, logo, capsule, fill, glow };
}
type Paper = ReturnType<typeof sheet>;

// The main motif on GAN17, the G3 and the MS3R is an orthographic white
// face over a 45-degree offset layer. Corner colors peek past its perimeter.
function face(p: Paper, width: number, x = .5, y = .5, dark = false) {
  const { c, choice, w, h, s } = p;
  c.save(); c.translate(w * x, h * y); c.scale(width * s / 3, width * s / 3);
  c.save(); c.rotate(Math.PI / 4);
  const edge = ['#dd4541', '#3859b1', '#28a466', '#e8763d'];
  for (const color of edge) {
    c.fillStyle = dark ? '#79787d' : '#e2e4e4'; c.strokeStyle = color; c.lineWidth = .038;
    c.beginPath(); c.roundRect(-1.46, -1.46, .98, .98, .05); c.fill(); c.stroke();
    c.rotate(Math.PI / 2);
  }
  c.restore();
  c.fillStyle = dark ? '#38363a' : '#9d9491'; c.fillRect(-1.5, -1.5, 3, 3);
  const glaze = c.createLinearGradient(-1.45, -.66, 1.45, 1);
  glaze.addColorStop(0, dark ? '#858382' : '#d5d4db'); glaze.addColorStop(.48, dark ? '#dddde2' : '#ffffff');
  glaze.addColorStop(1, dark ? '#646569' : '#c8c7cf');
  c.fillStyle = glaze;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const r = (a: number, b: number) => (i * a < 0 || j * b < 0) && i * a <= 0 && j * b <= 0 ? .24 : .04;
    c.beginPath();
    c.roundRect(i - .488, j - .488, .976, .976, i || j ? [r(-1, -1), r(1, -1), r(1, 1), r(-1, 1)] : .36);
    c.fill();
  }
  let ink: string | undefined;
  if (choice.product.id === '333-ms3r') ink = '#9eca15';
  else if (choice.product.id === '333-guhong-pro-plus') ink = '#b32c27';
  else if (dark) ink = '#251f21';
  drawBrand(c, choice, -.32, -.32, .64, .64, ink);
  c.restore();
}

function ganMark(p: Paper, tint = '#f0f0f4') {
  p.logo(.045, .065, .063, .065, tint);
  p.text('GANCUBE', .045 + .179 * p.s / p.w, .098, .045, .224 * p.s / p.w, tint, 500);
}

// Bands of colored foil form offset rings. Their varying eccentricity keeps
// the highlight moving around the printed vortex, even on narrow panels.
function vortex(p: Paper, colors: string[], centerY: number, oval = .75, angle = .33) {
  const { c, w, h, s, random } = p;
  c.save(); c.translate(.51 * w, centerY * h);
  c.globalCompositeOperation = 'screen';
  // A broad iridescent rim fades on either side of the fine foil streaks.
  for (const [i, tone] of colors.entries()) {
    const a = i * tau / colors.length;
    c.save(); c.rotate(angle); c.scale(1, oval);
    c.translate(.037 * s * Math.cos(a), .06 * s * Math.sin(a));
    c.rotate(a);
    const g = c.createRadialGradient(0, 0, .29 * s, 0, 0, .73 * s);
    for (const [offset, alpha] of [[0, '00'], [.33, '2b'], [.42, 'aa'], [.45, 'ee'], [.49, '55'],
      [.62, '0e'], [.8, '45'], [1, '00']] as const) g.addColorStop(offset, tone + alpha);
    c.fillStyle = g; c.globalAlpha = .09;
    // Stagger the falloff so adjacent colours merge around the rim.
    for (let j = 0; j < 13; j++) {
      const spread = (.38 + j * .106) * Math.PI / colors.length;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, .73 * s, -spread, spread); c.fill();
    }
    c.restore();
  }
  for (let i = 0; i < 30; i++) {
    const a = (i * .617 + .5) * tau, r = s * (.24 + .49 * random());
    const g = c.createLinearGradient(-r, 0, r, 0);
    const tone = colors[i % colors.length];
    g.addColorStop(0, tone + '00'); g.addColorStop(.37, tone); g.addColorStop(1, tone + '00');
    c.save(); c.rotate(angle + .32 * Math.sin(a)); c.scale(1, oval + .14 * Math.cos(a));
    c.globalAlpha = .22 + .57 * random(); c.lineWidth = (.002 + random() ** 3 * .028) * s;
    c.beginPath(); c.arc(0, 0, r, a, a + 2.3); c.strokeStyle = g; c.stroke();
    c.restore();
  }
  c.restore();
}

function lens(p: Paper, x: number, y: number, radius: number, warm = false) {
  const { c, w, h, s } = p;
  c.save(); c.translate(w * x, h * y); c.scale(radius * s, radius * s);
  const g = c.createRadialGradient(.28, .17, .04, 0, 0, 1);
  g.addColorStop(0, '#02070d'); g.addColorStop(.56, '#0b1020');
  g.addColorStop(.74, warm ? '#73573a' : '#3b4685');
  g.addColorStop(.89, warm ? '#efdebc' : '#91f3de'); g.addColorStop(1, '#201529');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, tau); c.fill();
  c.beginPath(); c.ellipse(-.38, -.62, .23, .09, -.44, 0, tau); c.fillStyle = '#ffffffb8'; c.fill();
  c.restore();
}

function gan(p: Paper) {
  const { c, w, h, s, choice: { product, edition }, grad, glow, random, fill, gold, text, capsule } = p;
  const variant = edition.id;
  if (variant === 'minions') {
    // The special set is identified by its film-strip surround and two-tone
    // foil. No licensed characters are reproduced on the carton.
    fill(grad(['#f9ec4d', '#ffd121', '#cbec29', '#fef3a2']));
    for (const y of [.045, .87]) {
      c.fillStyle = '#be9625'; c.fillRect(0, h * y, w, h * .092);
      c.fillStyle = '#fff073';
      for (let i = 0; i < 28; i++) c.fillRect(w * (i + .16) / 28, h * (y + .016), w / 43, h * .06);
    }
    ganMark(p, '#222520'); text('GAN16 ui', .5, .76, .125, .61, '#29251e', 900);
    return;
  }
  if (variant === 'new-black') {
    fill(grad(['#120e0d', '#482416', '#121411', '#562f0d']));
    glow(.35, .48, .77, '#db9823', .65);
    c.strokeStyle = '#1d1211ac'; c.lineWidth = s * .005;
    for (let i = -1; i <= 42; i++) for (let j = -1; j < 46; j++) {
      const u = i * w / 41 + (j % 2) * w / 82, v = j * h / 44;
      c.beginPath(); c.ellipse(u, v, .013 * w, (.011 + random() * .005) * h, random() * .4, 0, tau); c.stroke();
    }
    for (let i = -1; i <= 1; i++) {
      c.save(); c.translate(.5 * w + i * .13 * s, .49 * h); c.rotate(.47);
      c.beginPath(); c.moveTo(0, -.58 * s); c.quadraticCurveTo(-.075 * s, 0, .025 * s, .53 * s);
      c.quadraticCurveTo(-.01 * s, 0, 0, -.58 * s); c.fillStyle = p.foil; c.fill(); c.restore();
    }
    face(p, .427, .5, .48, true); ganMark(p); text('GAN17', .5, .86, .085, .64, gold, 900);
    text('JURASSIC WORLD', .5, .911, .034, .57, '#f5dcba');
    return;
  }
  const umbra = variant === 'umbra';
  const smart = product.id === '333-gan16-ui';
  fill(grad(umbra ? ['#090d18', '#17202d', '#05070b'] : ['#131623', '#080811', '#171125']));
  if (umbra) {
    for (let i = 0; i < 520; i++) {
      c.fillStyle = i % 3 ? '#e2c29699' : '#c4deffbd';
      const d = s * (.0006 + random() ** 4 * .004); c.fillRect(random() * w, random() * h, d, d);
    }
    glow(.33, .47, .59, '#46679d', .54); glow(.63, .38, .46, '#f7a345', .33);
    vortex(p, ['#e1c18c', '#90c2ee', '#f3e6ca'], .48, .44, -.42);
    lens(p, .498, .465, .153, true); lens(p, .188, .504, .058); lens(p, .761, .221, .087);
    c.beginPath(); c.ellipse(.5 * w, .478 * h, .397 * s, .048 * s, -.44, .03, 3.21);
    c.lineWidth = s * .018; c.strokeStyle = gold; c.stroke();
    ganMark(p, '#f6d899'); text('Umbra', .5, .765, .146, .61, gold, 500, 'Georgia,serif');
    text('GAN17 MagDrive', .5, .886, .04, .57, '#ffeac9');
    return;
  }
  if (!smart) {
    glow(.16, .79, .5, '#941da0', .65); glow(.9, .28, .51, '#11a545', .6);
    glow(.64, .76, .36, '#1ba9a6', .45); glow(.18, .38, .41, '#3433ae', .4);
    vortex(p, ['#38ff9f', '#17cde8', '#7c39ea', '#8b59e8', '#41dfc6'], .5, .91, -.427);
    lens(p, .893, .757, .055); lens(p, .912, .111, .112); lens(p, .33, 1.05, .12);
    face(p, .617); ganMark(p); capsule('GAN17', .862, .892, '#e5e1e7', .226);
  } else {
    glow(.78, .32, .6, '#265cdf', .65);
    vortex(p, ['#1976f0', '#ffbd74', '#48deff', '#f5f8ff'], .46, .8, -.23);
    lens(p, .838, .374, .064); lens(p, .228, .789, .037, true);
    ganMark(p, '#fbe2a0'); capsule('GAN16 ui', .84, .89, gold, .293);
  }
}

function anniversary(p: Paper) {
  const { c, w, h, s, choice, grad, fill, gold, text, logo } = p;
  const year = choice.edition.id.includes('19') ? 19 : 18;
  fill(grad(['#8f101a', '#c42728', '#a1151a', '#6c1118']));
  c.strokeStyle = gold; c.lineWidth = .003 * s;
  for (const t of [.045, .066]) {
    c.beginPath();
    for (const [x, y] of [[t, t + .083], [t + .083, t], [1 - t - .083, t], [1 - t, t + .083],
      [1 - t, 1 - t - .083], [1 - t - .083, 1 - t], [t + .083, 1 - t], [t, 1 - t - .083]]) c.lineTo(w * x, h * y);
    c.closePath(); c.stroke();
  }
  c.save(); c.translate(w * .5, h * .432); c.globalAlpha = .6;
  for (const r of [.09, .112, .17, .181, .246, .263]) {
    c.beginPath(); c.arc(0, 0, r * s, 0, tau); c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    c.rotate(tau / 12); c.strokeRect(-s * .021, -.317 * s, s * .042, s * .05);
  }
  c.restore();
  logo(.43, .103, .14, .072, '#f9d582');
  text(String(year), .5, .435, .176, .38, gold, 900);
  text(p.spec.print ?? choice.product.name[1], .5, .733, .076, .72, gold, 800);
  text(year + 'th Anniversary', .5, .855, .042, .58, '#ecc487', 500);
}

function aoLong(p: Paper) {
  const { w, h, s, c, choice: { product, edition }, random, text, logo, grad, fill } = p;
  if (edition.id === '20m-nano') {
    // The nano finish ships in a separate red-on-black swirl carton.
    fill(grad(['#24131b', '#190c0c', '#732428', '#160b0c'], .42, 0, .49, 1));
    p.glow(.83, .316, .701, '#ef3815', .62);
    vortex(p, ['#be220d', '#eb6b0c', '#c94410', '#ef6413', '#ff9818'], .339, .807, -.776);
    logo(.077, .044, .283, .082, '#ffc249');
    text('傲龙V6', .51, .716, .205, .74, p.gold, 900, brush);
    text('20磁球轴 磁悬浮肤感版', .5, .817, .055, .586, '#ffca62');
    c.fillStyle = '#ecae44'; c.beginPath();
    c.roundRect(.296 * w, .868 * h, .408 * w, .052 * h, s * .021); c.fill();
    text('纳米亲肤触感', .5, .895, .046, .337, '#632313', 500); return;
  }
  fill(grad(['#fdfdf8', '#eeede7', '#fffdfa']));
  c.strokeStyle = '#b9ac923b'; c.lineWidth = .002 * s;
  c.save(); c.translate(w / 2, h * .34);
  for (let i = 0; i < 13; i++) {
    c.rotate(.026); const v = (.13 + .035 * i) * s;
    c.strokeRect(-v, -v, v * 2, v * 2);
  }
  c.restore();
  // The red screenprint has an irregular dry-brush boundary.
  c.fillStyle = grad(['#a10611', '#e32c31', '#b31219'], 0, .6, 1, 1);
  c.beginPath(); c.moveTo(0, h); c.lineTo(0, .71 * h);
  for (let i = 0; i <= 120; i++) c.lineTo(i * w / 120, h * (.679 - i * .00165 + .015 * random()));
  c.lineTo(w, h); c.fill();
  for (let i = 0; i < 165; i++) {
    const x = w * (i < 100 ? random() ** 3 * .37 : 1 - random() ** 2 * .25);
    const y = h * (i < 100 ? .713 - .185 * x / w + .2 * random() : .976 + random() * .07);
    c.lineWidth = (.001 + .013 * random() ** 3) * s; c.strokeStyle = i % 2 ? '#fffaef8c' : '#9d051379';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * .08 * random(), y - h * .014); c.stroke();
  }
  logo(.07, .034, .27, .089, '#ad161b');
  const standard = product.id === '333-aolong-v6';
  const gold = grad(['#e4a344', '#ffeaa0', '#e8ae49'], .15, .775, .83, .83);
  c.save(); c.translate(.51 * w, .763 * h); c.rotate(-.044);
  text(standard ? '傲龙V6' : product.smart ? '超级傲龙AI' : 'SUPER', 0, 0, standard ? .218 : .126, .787, gold, 900, brush);
  if (!standard && !product.smart) text('AoLONG', 0, .079, .112, .68, gold, 900, brush);
  c.restore();
  if (standard) {
    const span = edition.id === 'magnetic' ? .124 : edition.id === 'magnetic-uv' ? .169 : .283;
    c.fillStyle = '#ffda89';
    for (const sign of [-1, 1]) c.fillRect((.5 + sign * span) * w, .875 * h, sign * (.347 - span) * w, .0023 * s);
    text(edition.name[0], .5, .875, .047, span * 1.845, '#ffe1a0', 600);
  } else text(edition.name[0], .5, .919, .04, .8, '#f8dda4', 600);
}

function moYu(p: Paper) {
  const { c, w, h, s, choice: { product, edition }, gold, foil, glow, grad, fill, text, logo } = p;
  if (/18th|19th/.test(edition.id)) return anniversary(p);
  if (product.id.includes('aolong')) return aoLong(p);
  if (product.id === '333-pb-wr') {
    fill(grad(['#ffa230', '#ff8115', '#e76108']));
    for (let i = 0; i < 20; i++) {
      c.strokeStyle = '#fffbc345'; c.lineWidth = .003 * s;
      c.beginPath(); c.moveTo(0, h * (.707 + i * .006)); c.lineTo(w, h * (.645 + i * .006)); c.stroke();
    }
    logo(.047, .038, .18, .091, '#fff7ea');
    text('PB CUBE', .5, .203, .158, .84, '#fff0cd', 900);
    c.save(); c.translate(.5 * w, .431 * h); c.rotate(Math.PI / 4);
    c.fillStyle = '#ef6b15'; c.strokeStyle = '#ffda90'; c.lineWidth = s * .006;
    c.beginPath(); c.roundRect(-.236 * s, -.236 * s, .472 * s, .472 * s, .053 * s); c.fill(); c.stroke(); c.restore();
    text('PB', .5, .428, .157, .46, gold, 900); text('PB WR', .5, .834, .147, .72, '#fff4d3', 900);
    text(edition.name[0], .5, .906, .034, .77, '#fff5ce'); return;
  }
  if (product.id === '333-tg-v2') {
    const third = edition.id === '20m-3rd';
    fill(grad(third ? ['#41b695', '#dbffef', '#52ceaa', '#1b967a'] : ['#226768', '#2c8586', '#43ae9e']));
    glow(.53, .48, .58, '#87ffe9', .34);
    c.save(); c.translate(.5 * w, .468 * h); c.rotate(.7854);
    for (let i = 0; i < 9; i++) {
      const d = (.349 + i * .011) * s;
      c.lineWidth = .002 * s; c.strokeStyle = i ? '#ecffff3d' : '#e4c169'; c.strokeRect(-d, -d, 2 * d, 2 * d);
    }
    c.restore(); logo(.047, .047, .148, .078, '#f2fffa');
    if (third) text('3', .77, .145, .203, .23, '#fffef4', 900);
    else text('华梦 TG V2', .794, .075, .052, .34, '#ffffff');
    text(edition.name[0], .5, .84, .068, .868, '#fffdf4');
    text(edition.name[1], .5, .9, .031, .89, '#edfffb', 500); return;
  }
  // Super WeiLong V2 mechanical and AI. Product ink is exposed separately.
  fill(grad(['#1c2766', '#375ab4', '#212554']));
  glow(.49, .64, .73, '#b0cafa', .71); vortex(p, ['#164e9b', '#00a5e1', '#91b6f4', '#ecd5cc'], .64, .348, -.046);
  if (product.id === '333-super-weilong-v2') {
    vortex(p, ['#284fc7', '#81c5f0', '#dae6fc', '#81c9f5'], .435, .796, -.426);
    c.fillStyle = '#152b8c';
    c.beginPath(); c.roundRect(.046 * w, 0, .228 * w, .169 * h, [0, 0, .019 * s, .019 * s]); c.fill();
    logo(.067, .048, .269, .083, '#edf6ff');
    c.save(); c.translate(.5 * w, .772 * h); c.transform(1, 0, -.15, 1, 0, 0);
    c.font = '900 ' + .131 * s + 'px ' + sans; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = .016 * s; c.strokeStyle = '#e1e7ff'; c.strokeText('超级威龙V2', 0, 0, .62 * w);
    text('超级威龙V2', 0, 0, .131, .62, '#203b95', 900); c.restore();
    c.fillStyle = '#1d3587'; c.fillRect(.207 * w, .844 * h, .586 * w, .058 * h);
    text(edition.name[0], .5, .875, .037, .503, '#dfe7ff', 600); return;
  }
  logo(.039, .025, .159, .09, '#c5d1ef');
  text(product.name[1], .5, .848, .107, .819, '#142462', 900);
  text(edition.name[1], .5, .924, .032, .686, foil);
}

// Painted silk streaks on Tornado V5 and the iridescent DaYan carton.
// Each pass is deterministic so thumbnail and full-size textures agree.
function silk(p: Paper, colors: string[], tornado = false) {
  const { c, w, h, random } = p;
  c.save(); c.globalAlpha = .45;
  for (let i = 0; i < 190; i++) {
    const u = i / 190;
    c.beginPath();
    if (tornado) {
      const a = u * tau;
      c.moveTo(.476 * w, -.14 * h);
      c.bezierCurveTo(w * (.12 + u), h * .18, w * (.32 + .62 * Math.sin(a)), h * (.56 + .32 * Math.cos(a)),
        w * (.68 + 1.33 * Math.sin(a)), h * (.66 + 1.32 * Math.cos(a)));
    } else {
      c.moveTo(0, h * (.44 + u * .21));
      c.bezierCurveTo(w * .25, h * (.29 + u * .435), w * .57, h * (.88 - u * .26), w, h * (.19 + u * .82));
    }
    c.lineWidth = h * (.003 + .027 * random() ** 2);
    c.globalAlpha = (tornado ? .58 : .28) * random();
    c.strokeStyle = colors[Math.min(colors.length - 1, Math.floor(u * colors.length))]; c.stroke();
  }
  c.restore();
}

function zephyr(p: Paper) {
  const { c, w, h, s, fill, glow, grad, logo, text } = p;
  // The clear window lies above the tournament line. The foil shifts to
  // warm green at the upper right and fades to near-black at both ends.
  fill(grad(['#171835', '#2445b8', '#0088ed', '#0cd87f', '#06d577', '#0a53ea', '#221f2f'], 0, 0, 0, 1));
  glow(.035, .342, .277, '#00eaff', .98);
  glow(.108, .55, .23, '#71fb00', .94);
  glow(.964, .35, .253, '#d1ff00', .94);
  glow(.772, .65, .291, '#00dfc9', .97);
  glow(.25, .704, .204, '#0645ec', .85);
  c.fillStyle = '#1419347a'; c.fillRect(0, h * .653, w, s * .003);
  c.fillStyle = '#defaff66'; c.fillRect(0, h * .656, w, s * .0014);
  const silver = '#e7f8ff';
  text('奇艺', .467, .065, .025, .047, '#83ceff', 900);
  text('QY TOYS', .467, .086, .009, .046, '#83ceff', 600);
  logo(.522, .052, .035, .034, '#83ceff');
  text('X-MAN DESIGN', .539, .089, .0064, .048, '#83ceff', 600);
  c.fillStyle = '#87d5ff'; c.fillRect(.506 * w, .055 * h, .0013 * w, .032 * h);
  // The tournament seal sits on the foil immediately below the clear insert.
  c.save(); c.translate(.335 * w, .546 * h); c.scale(s * .001, s * .001);
  c.strokeStyle = silver; c.lineWidth = 2; c.lineJoin = 'round';
  c.stroke(new Path2D('M-19 -4 V-12 L0 -23 19 -12 V-4 M19 5 V12 L0 23 -19 12 V5 M-16 -11 L0 -3 16 -11 M0 -23 V-3 M-13 9 L0 16 13 9 Z'));
  c.restore();
  text('QYSC', .335, .546, .013, .045, silver, 900);
  text('奇艺智能魔方冠军杯S5-S6赛季典藏版', .525, .538, .0226, .337, silver, 600);
  text("QY Smart Cube Champions Cup Season S5-S6 Collector's Edition", .525, .559, .0133, .337, silver, 500);
  // Slanted strokes of the large 风华 lettering on the lower foil strip.
  c.save(); c.translate(.088 * w, .789 * h); c.scale(.313 * w / 270, .094 * h / 70);
  c.fillStyle = grad(['#ffeed3', '#c1ffff'], 0, 0, .37, 0);
  const mark = new Path2D('M9 6 L123 6 109 19 47 19 0 68 28 27 Z M23 62 L48 28 62 28 55 38 88 22 101 22 75 42 85 54 66 54 60 49 36 62 52 45 47 42 Z M119 2 H158 L109 54 H150 L162 66 H102 L91 55 Z M111 50 L170 6 H198 V39 H175 V27 L149 44 V50 L128 50 140 40 Z M202 4 H221 L208 21 246 6 268 6 248 21 236 21 250 31 204 31 195 21 Z M153 42 H268 L259 51 H217 L236 65 H195 L179 51 H143 Z');
  c.fill(mark); c.restore();
  c.strokeStyle = silver; c.lineWidth = .0015 * s;
  c.strokeRect(.422 * w, .799 * h, .155 * w, .027 * h);
  text('风AI智能魔方  典藏版', .499, .813, .016, .146, silver);
  text('TORNADO AI SMART CUBE', .523, .847, .0152, .202, silver, 600);
  text("COLLECTOR'S EDITION", .509, .869, .0152, .174, silver, 600);
  c.save(); c.translate(.819 * w, .784 * h); c.scale(.069 * s / 64, .069 * s / 64);
  c.fillStyle = silver;
  c.fill(new Path2D('M7 22 Q20 6 44 0 Q30 9 15 22 L20 37 Q21 48 1 61 Q14 48 11 34 Z M44 1 L51 5 Q36 23 42 44 Q46 62 62 51 L48 37 Q71 48 60 58 Q35 71 34 37 Q33 17 44 1 Z M4 29 Q24 19 40 18 L28 28 21 28 9 34 Z M31 22 L37 23 Q19 47 2 49 Q22 36 31 22 M11 30 L18 30 36 48 29 47 Z'));
  c.restore();
  text('AI', .887, .807, .025, .033, silver, 900);
  text('TORNADO V4 AI', .856, .867, .0132, .11, silver);
}

function qiYi(p: Paper) {
  const { c, w, h, s, grad, glow, logo, text, capsule, fill, foil, gold, accent,
    choice: { product, edition } } = p;
  if (product.id === '333-mfg-g3') {
    const small = edition.id.startsWith('small');
    fill(grad(['#070812', '#242738', '#070810']));
    glow(.31, .62, .62, accent, .37);
    c.save(); c.translate(.5 * w, .5 * h);
    for (const flip of [-1, 1]) {
      c.scale(flip, flip);
      for (let i = 0; i < 12; i++) {
        const dy = h * (.01 * i);
        c.beginPath(); c.moveTo(-.51 * w, -.04 * h + dy); c.bezierCurveTo(-.31 * w, -.03 * h + dy, -.41 * w, -.6 * h + dy, -.05 * w, -.54 * h + dy);
        c.bezierCurveTo(.17 * w, -.54 * h + dy, .19 * w, -.11 * h + dy, .38 * w, -.16 * h + dy);
        c.quadraticCurveTo(.53 * w, -.19 * h + dy, .53 * w, -.32 * h + dy);
        c.strokeStyle = i === 5 ? '#fff6d7' : i % 2 ? accent : '#d3b885';
        c.globalAlpha = i === 5 ? .83 : .22; c.lineWidth = (.003 + .003 * (i % 3)) * s; c.stroke();
      }
    }
    c.restore();
    face(p, .562); logo(.04, .05, .093, .095, '#bdd0e9');
    text('MFG CUBE', .171, .101, .031, .125, '#e8eaf5', 600);
    if (edition.finish === 'uv') capsule('UV', .89, .113, gold, .17);
    text(small ? 'MFG G3 Core-Compact' : 'MFG G3 Core-Large', .781, .91, .035, .37, foil, 600); return;
  }
  if (product.id === '333-tornado-v5') {
    fill(grad(['#568fd6', '#d7eaf6', '#d6b995', '#192445', '#cb7433'], .14, .92, .86, .04));
    silk(p, ['#f9b945', '#d9efff', '#1b2e5c', '#9bc6ff', '#eefbff', '#db882a', '#16244d', '#ffeeda'], true);
    glow(.517, .51, .471, '#fff8e7', .85);
    text('风', .486, .448, .26, .292, '#182847', 900, brush);
    text('五代', .59, .37, .073, .14, '#182847', 700, brush);
    text('TORNADO V5', .5, .62, .059, .398, '#182847', 900);
    logo(.038, .072, .146, .077, '#15244a'); capsule(edition.name[0], .793, .89, '#fff2c8', .492); return;
  }
  if (edition.id === 'zephyr') return zephyr(p);
  fill(grad(['#132329', '#134c58', '#13313b', '#0e222b']));
  c.fillStyle = '#07141d'; c.fillRect(.323 * w, 0, .354 * w, h);
  for (const sign of [1, -1]) {
    c.save(); c.translate(.5 * w, 0); c.scale(sign * w, h);
    for (let i = 0; i < 8; i++) {
      const a = .155 + i * .047, b = (i % 3 - 1) * .044;
      c.strokeStyle = i % 3 === 0 ? '#d5bd7ac2' : '#95d4dd93'; c.lineWidth = .0028;
      c.beginPath(); c.moveTo(a, -.01); c.lineTo(a, .18 + b); c.lineTo(a + .035, .25 + b);
      c.lineTo(a + .035, .36 - b); c.lineTo(a, .43 - b); c.lineTo(a, .62);
      c.lineTo(a + .081, .782); c.lineTo(a + .081, .862); c.lineTo(a + .155, 1.01); c.stroke();
      c.fillStyle = '#d3b85f'; c.beginPath(); c.ellipse(a, .6 - b, .0038, .0072, 0, 0, tau); c.fill();
    }
    c.restore();
  }
  c.save(); c.translate(.5 * w, .364 * h);
  for (let i = 0; i < 2; i++) {
    c.rotate(.125 * tau); c.strokeStyle = i ? '#c69e48' : '#e9d08b';
    c.fillStyle = '#0a1119'; c.lineWidth = .004 * s;
    c.beginPath(); c.roundRect(-.194 * s, -.194 * s, .388 * s, .388 * s, .031 * s); c.fill(); c.stroke();
  }
  c.restore();
  lens(p, .5, .364, .142, true); logo(.5 - .079 * s / w, .364 - .079 * s / h, .158, .158, '#fbe1a3');
  text('TORNADO V4 AI', .5, .781, .063, .557, gold);
  text(edition.id === 'uv-dock' ? 'QY31004' : 'QY31005', .5, .873, .032, .405, '#e3ca86', 500);
}

function prism(p: Paper) {
  const { c, w, h, s, foil } = p;
  c.save(); c.translate(w * .5, h * .502);
  c.strokeStyle = foil; c.lineWidth = .0038 * s;
  for (let i = 0; i < 3; i++) {
    c.rotate(tau / 16); c.strokeRect(-.264 * s, -.264 * s, .528 * s, .528 * s);
  }
  c.restore();
}

function betaCarton(p: Paper) {
  const { w, h, s, c, choice: { edition }, text, logo, fill, grad, glow, gold, foil } = p;
  const aero = edition.id === 'aero', magnetic = edition.id === 'magnetic';
  const ink = '#fffbfc';
  fill(grad(['#9cd484', '#00a4aa', '#00b1cb', '#0b67b9', '#702477'], -.02, .51, 1.02, .284));
  glow(.03, .066, .54, '#f498b2', .49);
  glow(.943, .955, .55, '#dc426a', .67);
  c.save(); c.scale(w, h);
  for (const [x, y, u, v] of [[0, 0, .22, .03], [.316, 0, .676, 0], [1, 0, .778, .855], [0, 1, .233, .033]]) {
    c.fillStyle = '#ffffff12'; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.lineTo(.351, .595); c.fill();
  }
  c.fillStyle = grad(['#aba9aa', '#f6f5ef', '#dbd6d4'], 0, .91, 0, 1); c.fillRect(0, .911, 1, .089);
  c.restore();
  const span = .384 * w / s;
  logo(.123, .418 - .192 * w / h, span, span, ink);
  text('3', .563, .419, .189, .077, ink, 900, 'Arial');
  c.beginPath(); c.roundRect(.624 * w, .364 * h, .227 * w, .104 * h, .056 * s);
  c.lineWidth = .004 * s; c.strokeStyle = ink; c.stroke();
  text('BETA', .739, .418, .077, .173, ink, 500);
  c.beginPath(); c.roundRect(.371 * w, .647 * h, .25 * w, .089 * h, .05 * s); c.stroke();
  text('3 × 3 × 3', .496, .695, .064, .224, ink, 700);
  text('MAGIC CUBE', .496, .779, .05, .253, ink, 500);
  const paper = magnetic || aero;
  c.beginPath(); c.arc(w * .191, h * .691, s * .158, 0, tau);
  c.fillStyle = magnetic ? '#fffbf6' : aero ? grad(['#ef8277', '#dc4958', '#107395', '#04387a'], .107, .576, .225, .809)
    : edition.id === 'maglev' ? gold : foil;
  c.fill(); c.lineWidth = .003 * s; c.strokeStyle = '#faeee9be'; c.stroke();
  c.save(); c.translate(.191 * w, .691 * h); c.rotate(-.131);
  const label = magnetic ? '#141963' : aero ? ink : '#986334';
  text(magnetic ? '基础' : aero ? '云感' : '全定位', 0, -.03, .059, .13, label, 900);
  text(paper ? '磁力版' : edition.id === 'maglev' ? '磁悬浮版' : '极光版', 0, .035, .059, .155, label, 900);
  c.restore();
}

function yj(p: Paper) {
  const { c, w, h, s, grad, gold, foil, glow, logo, text, fill, capsule, choice: { product, edition } } = p;
  if (product.id === '333-vin3') {
    fill(grad(['#0b1252', '#10264c', '#211344']));
    glow(.366, .305, .503, '#3249fd', .9); glow(.661, .445, .504, '#00d8df', .97); glow(.283, .696, .327, '#f00686', .7);
    prism(p);
    logo(.045, .05, .128, .061, '#f3f1ff'); text('VIN CUBE', .218, .084, .04, .168, '#f0f1f5');
    text('THE NEW SPEED ERA', .5, .51, .083, .73, foil, 900);
    capsule('VIN3  ' + edition.id.toUpperCase(), .824, .894, foil, .346); return;
  }
  if (product.id === '333-meta3') {
    fill(grad(['#201f25', '#09090e', '#000000']));
    c.save(); c.translate(w * .779, h * .698); c.scale(1, .27);
    for (let i = 0; i < 41; i++) {
      c.beginPath(); c.arc(0, 0, s * (.094 + i ** 1.15 * .0092), 0, tau); c.lineWidth = (.002 + p.random() ** 3 * .016) * s;
      c.strokeStyle = i % 5 ? foil : '#787ca5'; c.globalAlpha = p.random() * .54; c.stroke();
    }
    c.restore(); glow(.773, .497, .172, '#eecfad', .24);
    c.save(); c.translate(.766 * w, .473 * h); c.rotate(.795);
    c.fillStyle = '#777890'; c.strokeStyle = '#e1d8d8'; c.lineWidth = .004 * s;
    c.fillRect(-.071 * s, -.071 * s, .142 * s, .142 * s); c.strokeRect(-.071 * s, -.071 * s, .142 * s, .142 * s);
    c.beginPath(); c.moveTo(-.071 * s, -.071 * s); c.lineTo(.071 * s, .071 * s); c.lineTo(-.071 * s, .071 * s); c.fillStyle = '#22202b'; c.fill(); c.restore();
    text('META 3', .306, .217, .148, .474, gold, 600); capsule('3×3×3', .187, .775, '#dcd4ca', .26);
    text('MAGIC CUBE', .19, .87, .044, .292, '#f0f0f0', 500);
    c.beginPath(); c.arc(.177 * w, .494 * h, .115 * s, 0, tau); c.fillStyle = edition.id === 'wing-core' ? foil : p.accent; c.fill();
    logo(.14, .438, .1, .103, '#1a1929'); return;
  }
  if (!p.spec.print?.includes('20th')) return betaCarton(p);
  if (edition.id === 'lime') fill(grad(['#e1f4c1', '#f9ffea', '#d4eec6']));
  else {
    fill(grad(['#ff855c', '#47bdca', '#c274ba', '#1066ad'], 1, .8, 0, .12));
    glow(.59, .84, .604, '#8f4cab', .63); glow(.22, .069, .6, '#99eddb', .73);
  }
  const ink = edition.id === 'lime' ? '#254939' : '#fff8ff';
  for (let i = 0; i < 38; i++) {
    c.beginPath(); c.moveTo(.5 * w, .48 * h); c.lineTo(.5 * w + s * Math.cos(i * tau / 38), .48 * h + s * Math.sin(i * tau / 38));
    c.strokeStyle = '#ffffff2b'; c.lineWidth = .0016 * s; c.stroke();
  }
  text('20th ANNIVERSARY', .5, .231, .044, .643, ink, 500);
  logo(.13, .471 - .192 * w / h, .384 * w / s, .384 * w / s, ink);
  text('3', .566, .47, .18, .078, ink, 900); capsule('BETA', .749, .47, ink, .299);
  text('3×3×3', .5, .675, .053, .402, ink, 500);
  text('MAGIC CUBE', .5, .755, .037, .504, ink, 500);
}

function secondary(p: Paper) {
  const { w, h, s, c, text, logo, grad, gold, fill, foil, glow, choice: { product, edition } } = p;
  switch (product.id) {
    case '333-ms3r': {
      fill(grad(['#191723', '#3a3940', '#191920']));
      for (let i = 0; i < 7; i++) {
        c.beginPath(); c.arc(.5 * w, .5 * h, (.34 + .035 * i) * s, 0, tau);
        c.strokeStyle = '#ffffff65'; c.lineWidth = s * .002; c.setLineDash([.003 * s, .018 * s]); c.stroke();
      }
      c.setLineDash([]); face(p, .516); text('MS CUBE', .5, .088, .065, .6, foil, 500);
      text('MS3R', .5, .914, .093, .5, foil, 700); break;
    }
    case '333-longlin': {
      fill(grad(['#e9e9eb', '#ffffff', '#efefed']));
      c.fillStyle = '#111416'; c.fillRect(.309 * w, 0, .382 * w, h);
      for (let i = 0; i < 14; i++) {
        c.strokeStyle = '#7879753b'; c.lineWidth = .0023 * s;
        c.beginPath(); c.arc(.5 * w, .44 * h, (.135 + i * .0136) * s, 0, tau); c.stroke();
      }
      c.fillStyle = '#803520'; c.beginPath(); c.moveTo(.43 * w, h); c.lineTo(.691 * w, .665 * h);
      c.lineTo(.691 * w, .78 * h); c.lineTo(.604 * w, .887 * h); c.lineTo(.691 * w, h); c.fill();
      c.save(); c.translate(.5 * w, .28 * h);
      drawBrand(c, p.choice, -.128 * s, -.128 * s, .256 * s, .256 * s, '#f8f3e8'); c.restore();
      text('龙鳞', .502, .642, .131, .317, gold, 800, brush);
      text('LONGLIN', .502, .752, .043, .31, '#c1774d'); break;
    }
    case '333-zhanchi-v5':
      fill(grad(['#e4a1d4', '#646bca', '#925eba', '#5db5ce']));
      silk(p, ['#955ba9', '#f6c1f9', '#4dd6fc', '#5d69da', '#e5a9ab']);
      glow(.51, .47, .439, '#ece8ee', .67);
      c.save(); c.translate(.5 * w, .439 * h); drawBrand(c, p.choice, -.07 * s, -.07 * s, .14 * s, .14 * s, '#871f33'); c.restore();
      text('大雁 展翅 V5 M', .5, .595, .056, .47, '#802533');
      text('DaYan ZhanChi V5 M', .5, .663, .036, .42, '#482d5e', 600); break;
    case '333-guhong-pro-plus': {
      fill(grad(['#d9d7d5', '#fafaf7', '#cdc9c1']));
      const shade = p.accent;
      c.save(); c.translate(.5 * w, .5 * h); c.rotate(tau / 8);
      for (const y of [-1, 1]) for (const x of [-1, 1]) {
        c.fillStyle = shade; c.beginPath(); c.roundRect((x * .41 - .127) * s, (y * .412 - .127) * s, .254 * s, .254 * s, .026 * s); c.fill();
      }
      c.restore();
      face(p, .593); logo(.07, .057, .116, .099, '#a43228');
      text('孤鸿 Pro+', .5, .908, .061, .55, '#ac3223'); p.capsule(edition.id.slice(0, 2) + ' mm', .836, .107, '#574b42', .198); break;
    }
    case '333-huanglong-v2':
      fill(grad(['#0b286e', '#2a4495', '#6770b3', '#183678']));
      glow(.54, .524, .47, '#fdf8eb', .49); glow(.94, .228, .222, '#fefefe', .29);
      logo(.046, .052, .196, .153, '#f7f7fa');
      text('黄龙二代', .234, .862, .059, .373, '#f8f7ff');
      p.capsule(edition.id.toUpperCase(), .872, .865, '#f6f7ff', .171); break;
    case '333-waverider-v2':
      fill(grad(['#102644', '#2d4372', '#14274a']));
      glow(.51, .59, .56, '#19caf0', .41);
      silk(p, ['#3975ad', '#259dd6', '#00c6e5', '#4f9ef1', '#3b82e2']);
      logo(.05, .045, .185, .126, '#e7f7ff');
      text('WAVERIDER V2', .5, .857, .084, .752, '#f8f8ff', 900);
      text(edition.name[1], .5, .93, .039, .539, '#c3deff', 500); break;
  }
}

const painters: Record<string, (paper: Paper) => void> = {
  '333-tornado-v4-ai': qiYi, '333-tornado-v5': qiYi, '333-mfg-g3': qiYi,
  '333-meta3': yj, '333-mgc3-beta': yj, '333-vin3': yj,
  '333-zhanchi-v5': secondary, '333-guhong-pro-plus': secondary, '333-ms3r': secondary,
  '333-longlin': secondary, '333-huanglong-v2': secondary, '333-waverider-v2': secondary,
  '333-gan17': gan, '333-gan16-ui': gan,
  '333-aolong-v6': moYu, '333-super-aolong': moYu, '333-super-aolong-ai': moYu,
  '333-pb-wr': moYu, '333-tg-v2': moYu, '333-super-weilong-v2': moYu, '333-super-weilong-v2-ai': moYu,
};
export function paintThreeBox(ctx: CanvasRenderingContext2D, choice: RetailChoice, spec: BoxSpec): boolean {
  const { id } = choice.product;
  const paint = painters[id];
  if (!paint) return false;
  ctx.save();
  paint(sheet(ctx, choice, spec));
  ctx.restore();
  return true;
}
