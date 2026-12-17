import * as T from 'three';

export type Face = 'top' | 'left' | 'front' | 'back' | 'right' | 'bottom' | 'card' | 'poster' | 'bag';
export type Paper = {
  ctx: CanvasRenderingContext2D;
  h: number;
  logo: (x: number, y: number, width: number, ink: string, symbol?: boolean) => void;
  film: (edition: string, tint: CanvasGradient) => void;
};

function foil(c: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const rainbow = c.createLinearGradient(x, y, x + w, y + .24 * w);
  ['#ffebc6', '#6fffe1', '#8dbeff', '#fbf1ff', '#ffb89c', '#a1ffcb'].forEach((tint, i) => rainbow.addColorStop(i / 5, tint));
  return rainbow;
}

// Printed stock catches a broken highlight as the sleeve rolls over. Use one
// tile for the whole package, without adding noise to the actual ink colour.
function paperGrain() {
  const data = new Uint8Array(128 * 128 * 4);
  let seed = 317;
  for (let i = 0; i < data.length; i += 4) {
    seed = Math.imul(seed, 1664525) + 1013904223;
    data[i] = seed >>> 24;
    data[i + 1] = 136 + Math.round(data[i] * .46);
    data[i + 3] = 255;
  }
  const grain = new T.DataTexture(data, 128, 128);
  grain.generateMipmaps = true;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipMapLinearFilter;
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(4, 4);
  grain.needsUpdate = true;
  return grain;
}

// Share the selector logo and the simulator's actual die-cut film masks.
const prints = new Map<string, HTMLImageElement>();
function vector(name: string) {
  let image = prints.get(name);
  if (!image) {
    image = new Image();
    prints.set(name, image);
    image.src = '/images/brands/' + name + '.svg';
  }
  return image;
}

// SVG dimensions can be known before drawImage has pixels. Decode the
// necessary plates once, before the first animation frame or shelf thumbnail.
export function requestPackFrame(draw: () => void, edition?: string) {
  const names = ['gan'];
  if (edition === 'amyth' || edition === 'aqualis') names.push('gan-' + edition + '-film');
  let cancelled = false;
  let frame = 0;
  void Promise.all(names.map(async name => {
    const image = vector(name);
    try {
      await image.decode();
    } catch {
      // Keep the 3D controls usable on a failed request and retry next time.
      if (!image.naturalWidth && prints.get(name) === image) prints.delete(name);
    }
  })).then(() => {
    if (!cancelled) frame = requestAnimationFrame(draw);
  });
  return () => { cancelled = true; cancelAnimationFrame(frame); };
}

export function printing(thumbnail = false) {
  const grain = thumbnail ? null : paperGrain();

  function ink(ratio: number, paint: (paper: Paper) => void, pixels = 512, gloss = false) {
    const canvas = document.createElement('canvas');
    canvas.width = thumbnail ? Math.min(pixels, 384) : pixels;
    canvas.height = Math.round(canvas.width * ratio);
    const ctx = canvas.getContext('2d')!;
    const texture = new T.CanvasTexture(canvas);
    texture.anisotropy = thumbnail ? 2 : 4;
    texture.colorSpace = T.SRGBColorSpace;
    const logo: Paper['logo'] = (x, y, w, color, symbol = false) => {
      const image = vector('gan');
      if (!image.naturalWidth) return;
      const plate = document.createElement('canvas');
      // Crop to the standalone GAN symbol when the wordmark is absent.
      const width = symbol ? 28.31 : 147;
      const height = w * 32 / width;
      plate.width = Math.max(64, Math.round(w * canvas.width / 1000));
      plate.height = Math.round(plate.width * 32 / width);
      const mask = plate.getContext('2d')!;
      mask.drawImage(image, 0, 0, plate.width * 147 / width, plate.height);
      mask.globalCompositeOperation = 'source-in';
      mask.fillStyle = color === 'foil' ? foil(mask, 0, 0, plate.width) : color;
      mask.fillRect(0, 0, plate.width, plate.height);
      ctx.drawImage(plate, x, y, w, height);
    };
    const film: Paper['film'] = (edition, tint) => {
      const image = vector('gan-' + edition + '-film');
      if (!image.naturalWidth) return;
      const mask = document.createElement('canvas');
      mask.width = mask.height = canvas.width;
      const c = mask.getContext('2d')!;
      c.scale(canvas.width / 1000, canvas.width / 1000);
      c.drawImage(image, 0, 0, 1000, 1000);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = tint;
      c.fillRect(0, 0, 1000, 1000);
      ctx.drawImage(mask, 0, 0, 1000, 1000);
    };
    ctx.scale(canvas.width / 1000, canvas.width / 1000);
    paint({ ctx, h: ratio * 1000, logo, film });
    const base = { map: texture, alphaTest: .25, roughness: gloss ? .48 : .67 };
    return gloss
      ? new T.MeshPhysicalMaterial({
        ...base, clearcoat: .26, clearcoatRoughness: .34, metalness: .08,
        bumpMap: grain, bumpScale: .0003, roughnessMap: grain, clearcoatRoughnessMap: grain,
      })
      : new T.MeshStandardMaterial(base);
  }
  return { ink, dispose: () => grain?.dispose() };
}
export type Ink = ReturnType<typeof printing>['ink'];

function tileArtwork({ ctx: c, logo }: Paper, width: number, outline: boolean, color: string) {
  const x = -width / 2;
  const third = width / 3;
  const glow = c.createLinearGradient(x, x, -x, -x);
  ['#277aff', '#1533e7', '#f55524', '#ff654d', '#19ffa6', '#61de2b'].forEach((t, i) => glow.addColorStop(i / 5, t));
  for (const a of [Math.PI / 4, 0]) {
    c.save();
    c.rotate(a);
    c.beginPath();
    c.roundRect(x, x, width, width, 6);
    if (outline) {
      c.shadowBlur = 18;
      c.shadowColor = '#b08dff';
      c.fillStyle = '#654878';
      c.fill();
      c.shadowBlur = 0;
      c.lineWidth = 7;
      c.strokeStyle = glow;
      c.stroke();
    }
    c.fillStyle = outline ? '#585670' : color;
    c.fill();
    if (outline && !a) {
      c.fillStyle = '#a3a0b7';
      c.beginPath();
      c.arc(0, 0, third * .7, 0, 2 * Math.PI);
      c.fill();
    }
    for (let i = 0; i < 9; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      const u = x + third * col, v = x + third * row;
      const gradient = c.createLinearGradient(u, v, u + third * .45, v + third);
      gradient.addColorStop(0, a ? '#bfbdd0' : '#f4f5ff');
      gradient.addColorStop(1, a ? '#e4e6ef' : '#d6d9e7');
      c.fillStyle = outline ? gradient : '#fafbfa';
      const d = third * .042;
      const r = i % 2 === 1 ? third * .34 : i === 4 ? third * .41 : d;
      c.beginPath();
      c.roundRect(u + 1, v + 1, third - 2, third - 2, [
        col && row ? r : d, col < 2 && row ? r : d,
        col < 2 && row < 2 ? r : d, col && row < 2 ? r : d,
      ]);
      c.fill();
    }
    c.restore();
  }
  if (outline) logo(-.084 * width, -.097 * width, .168 * width, '#037dd9', true);
}

// Sweeping bands of violet and vermilion ink cross the front of the slip lid.
function highlight(c: Paper['ctx']) {
  return function wash(x: number, y: number, rx: number, ry: number, a: number, color: string) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(rx, ry);
    const glow = c.createRadialGradient(0, 0, .01, 0, 0, 1);
    glow.addColorStop(0, color);
    glow.addColorStop(.3, color + 'a0');
    glow.addColorStop(1, color + '00');
    c.fillStyle = glow;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
}

// The MAX carton in the unboxing reference at 01:07 has a densely printed
// bilingual panel. Use public model facts in place of the region-specific
// registration marks and barcode. Collector labels are approximate.
export function baseLabel({ ctx: c, h, logo }: Paper, edition: string) {
  const size = edition === 'max-l' ? 57 : 56;
  const variant = edition === 'standard' ? '' : edition === 'max-l' ? ' MAX-L' : ' MAX';
  const name = 'GAN16 Maglev' + variant;
  const finish = edition === 'amyth' ? 'AMYTH' : edition === 'aqualis' ? 'AQUALIS' : 'UV';
  const color = '#24272c';
  const type = 'Arial, "Heiti SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  c.fillStyle = '#f9faf4';
  c.fillRect(0, 0, 1000, h);
  c.fillStyle = color;
  c.strokeStyle = color;
  c.textAlign = 'left';
  c.font = 'bold 39px ' + type;
  c.fillText('品名   魔方     型号   ' + name, 44, h * .066, 615);
  c.font = '30px ' + type;
  const lines = [
    '规格   三阶    ' + size + ' mm        ' + finish,
    '品牌   GANCUBE        产地   中国',
    '调校   轴距 6 档    弹力 12 档    角磁 3 档',
    'Product    Magnetic cube           Size    ' + size + ' mm',
    'Model       ' + name + '     ' + finish,
    '3 × 3 × 3     Adjustable magnetic speed cube',
    'GANCUBE     www.gancube.com',
  ];
  lines.forEach((s, i) => c.fillText(s, 44, h * (.113 + .039 * i), i < 3 ? 620 : 910));
  c.save();
  c.translate(700, h * .036);
  c.fillRect(0, 0, 202, 48);
  c.fillStyle = '#fff';
  c.font = 'bold 32px Arial';
  c.fillText('MADE IN', 32, 35);
  c.fillStyle = color;
  c.lineWidth = 4;
  c.strokeRect(0, 0, 202, 95);
  c.fillText('CHINA', 50, 84);
  c.restore();
  c.lineWidth = 2;
  c.strokeRect(34, h * .389, 932, h * .131);
  c.font = 'bold 59px ' + type;
  c.fillText('警告', 73, h * .469);
  c.font = '41px ' + type;
  c.fillText('内含小零件，不适合 3 岁以下', 249, h * .449, 675);
  c.fillText('儿童使用。', 249, h * .493);
  c.font = 'bold 30px ' + type;
  c.fillText('使用前请阅读随附说明书并妥善保管。', 46, h * .565);
  c.font = 'bold 49px Arial';
  c.fillText('WARNING   CHOKING HAZARD', 109, h * .633, 815);
  c.font = '29px Arial';
  c.fillText('Small parts. Keep away from children under three.', 109, h * .672, 813);
  c.fillText('GES Pro+     6 travel settings     12 compression settings', 46, h * .73, 900);
  c.fillText('Corner magnets     3 strengths      MagLev suspension', 46, h * .765, 900);
  c.fillRect(44, h * .799, 913, 2);
  logo(51, h * .869, 337, color);
  c.font = 'bold 46px Arial';
  c.fillText(name, 498, h * .891, 450);
  c.font = '33px Arial';
  c.fillText(finish + '    3 × 3 × 3', 499, h * .94);
}

export function identityBack({ ctx: c, h, logo }: Paper, limited: boolean) {
  c.fillStyle = limited ? '#39283f' : '#101024';
  c.fillRect(0, 0, 1000, h);
  if (limited) {
    logo(427, h * .28, 146, '#eeeef2', true);
    return;
  }
  // MAX, 01:27. The two light areas preserve the print layout without any
  // individual identifier or machine-readable code.
  const glow = highlight(c);
  glow(245, 92, 493, 129, -.56, '#be0944');
  glow(182, 143, 324, 16, -.49, '#fd4373');
  glow(581, 11, 270, 62, .23, '#43187c');
  glow(758, 58, 156, 17, .16, '#7b0844');
  glow(948, 461, 463, 145, 1.12, '#3e164b');
  glow(657, 619, 188, 34, .96, '#c70b43');
  logo(424, h * .184, 152, '#f7f4ff', true);
  for (const x of [294, 512]) {
    c.fillStyle = '#efeff1';
    c.fillRect(x, h * .541, 183, 183);
    const mask = c.createLinearGradient(x, h * .541, x + 180, h * .541 + 154);
    mask.addColorStop(0, '#777786');
    mask.addColorStop(.54, '#adaeb6');
    mask.addColorStop(1, '#7e7f8b');
    c.fillStyle = mask;
    c.fillRect(x + 12, h * .541 + 12, 159, 159);
  }
}

function spectrum(paper: Paper, face: Face) {
  const { ctx: c, h, logo } = paper;
  const top = face === 'top' || face === 'card';
  c.fillStyle = '#090925';
  c.fillRect(0, 0, 1000, h);
  c.save();
  c.scale(1, h / 700);
  const wash = highlight(c);
  function band(path: string, y: number, d: number, colors: string[]) {
    const gradient = c.createLinearGradient(0, y, 0, y + d);
    colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
    c.fillStyle = gradient;
    c.fill(new Path2D(path));
  }
  if (top) {
    wash(135, 321, 500, 120, .69, '#1138aa');
    wash(199, 191, 248, 26, .78, '#27428e');
    wash(255, 348, 197, 76, -.74, '#6086ff');
    wash(376, 120, 228, 34, .55, '#db775b');
    wash(323, 570, 590, 90, .34, '#141b82');
    wash(181, 664, 567, 94, .47, '#db303f');
    wash(496, 327, 317, 220, -.3, '#614868');
    wash(736, 270, 614, 147, .79, '#81137b');
    wash(890, 412, 459, 126, .76, '#c31f68');
    wash(902, 418, 315, 49, .74, '#dc5084');
    wash(733, 268, 320, 67, .84, '#2f44c6');
    wash(705, 318, 185, 47, .84, '#8578fb');
    wash(441, 613, 269, 65, .31, '#425db8');
    wash(522, 85, 182, 38, -.72, '#384ce5');
    wash(760, 38, 295, 52, -.27, '#2d35fb');
    wash(676, 71, 124, 330, -.45, '#e9373f');
    band('M-5 372 Q130 558 559 637 Q167 548 -5 304 Z', 330, 247, ['#a41562', '#1b0946', '#5522b7', '#050607']);
    band('M724 -9 Q839 163 1000 134 L1000 16 Q871 112 784 -18 Z', 0, 139, ['#100338', '#eb3e7a', '#5c1845']);
    band('M1000 191 Q787 180 640 -10 L659 -7 Q816 180 1000 158 Z', 12, 183, ['#ef0842', '#7c2562', '#2631ac']);
    wash(122, 610, 377, 27, .45, '#ff5853');
  } else if (face === 'front') {
    wash(430, 446, 555, 1053, -.46, '#d81944');
    wash(593, 565, 345, 922, -.45, '#ed5d97');
    wash(771, 271, 366, 676, -.64, '#c504cb');
    wash(958, 574, 453, 211, 1, '#fa006a');
    wash(132, 684, 585, 163, .36, '#be1936');
    band('M0 -5 L144 -5 Q342 303 284 601 Q124 396 0 146 Z', 0, 601, ['#110932', '#271859', '#2f072d']);
    wash(105, 211, 341, 77, 1.13, '#050924');
    band('M442 -4 Q888 211 1002 471 L1002 213 Q944 166 737 -5 Z', 0, 565, ['#261060', '#ce42da', '#bc0454']);
    wash(357, 118, 119, 6, .891, '#fff1eb');
  } else if (face === 'back') {
    wash(435, 513, 738, 276, -.89, '#034fbc');
    wash(405, 655, 233, 128, -.73, '#00a7ff');
    band('M542 0H652Q727 211 936 432Q678 301 542 0Z', 0, 424, ['#224c94', '#18537a', '#172833']);
    band('M48 519L433 78Q258 232 68 658Z', 81, 654, ['#292141', '#102840', '#03152b']);
    wash(17, 131, 396, 122, -1.1, '#de1750');
    wash(683, 499, 325, 36, .62, '#1c96b9');
    c.fillStyle = '#39d6ec';
    c.fill(new Path2D('M274 704 L397 569 L422 705Z'));
  } else if (face === 'right') {
    wash(358, 328, 591, 254, -.43, '#154599');
    wash(633, 340, 544, 88, -.76, '#1d5aba');
    wash(945, 258, 341, 289, -.42, '#be1a59');
    band('M0 654Q523 415 740 -1H882 Q514 279 0 710Z', 0, 720, ['#402f8f', '#ee749f', '#c03568']);
    wash(495, 354, 600, 27, -.708, '#96d9ff');
  } else {
    wash(908, 248, 680, 374, -.13, '#331382');
    wash(448, 343, 566, 174, -.91, '#042580');
    wash(590, 734, 616, 224, 1.03, '#a02b72');
    band('M133 702Q370 251 619 0H648 Q326 461 303 707Z', 0, 710, ['#15175e', '#272ca4', '#1e0839']);
    wash(907, 22, 446, 100, -.25, '#5741d1');
    wash(98, 90, 411, 100, -1.18, '#8c1332');
  }
  c.restore();
  if (top) {
    c.save();
    c.translate(500, h * .51);
    tileArtwork(paper, face === 'card' ? 326 : 394, true, '');
    c.restore();
    logo(50, h * .078, 265, 'foil');
  } else if (face === 'left' || face === 'right') {
    logo(426, h * .395, 148, 'foil', true);
    c.fillStyle = foil(c, 413, h * .586, 178);
    c.font = '500 36px Arial';
    c.textAlign = 'center';
    c.fillText('GANCUBE', 500, h * .646);
    return;
  } else if (face === 'bottom') {
    logo(380, h * .47, 240, 'foil');
    return;
  }
  if (face === 'front') {
    c.fillStyle = '#f7ecf8';
    c.textAlign = 'right';
    c.font = 'bold 29px Arial';
    c.fillText('6+', 935, h * .826);
    c.fillText('1 SET', 935, h * .878);
  }
  const y = top ? h * .83 : h * .494;
  const x = top ? 804 : 424;
  c.lineWidth = 2.3;
  c.strokeStyle = foil(c, x, y, 153);
  c.beginPath();
  c.roundRect(x, y, 153, 58, 29);
  c.stroke();
  c.fillStyle = '#f2e6f5';
  c.textAlign = 'center';
  c.font = '600 29px Arial';
  c.fillText('GAN16', x + 76, y + 39);
}

function silver(c: CanvasRenderingContext2D) {
  const chrome = c.createLinearGradient(-410, -395, 415, 388);
  ['#a8abb1', '#ffffff', '#6e7079', '#292d38', '#b7b6b9', '#62626a'].forEach((tint, i) => chrome.addColorStop(i * .2, tint));
  return chrome;
}

function aqualis(paper: Paper, face: Face) {
  const { ctx: c, h, logo } = paper;
  c.fillStyle = face === 'bag' ? '#85868b' : '#fafafa';
  c.fillRect(0, 0, 1000, h);
  c.save();
  c.translate(500, h / 2);
  if (face === 'front') {
    const size = Math.min(1, h / 1000);
    c.scale(size, size);
    c.fillStyle = silver(c);
    for (const right of [false, true]) {
      c.save();
      if (right) c.scale(-1, 1);
      c.fill(new Path2D('M-189 321L-199 245L-124 321Z M-109 319L-304 109L-318 4L-26 319Z M-310 -20L-230 -71L-58 247Z M-218 -81L-147 -180L-33 243Z M-128 -176L-6 -38L-5 314Z'));
      c.restore();
    }
    c.translate(0, -194);
    tileArtwork(paper, 241, false, '#878891');
    logo(-21, -24, 42, '#7e7d84', true);
    c.restore();
    return;
  }
  if (face !== 'bottom') {
    const k = h / 1000;
    c.scale(1, k);
    for (let i = 0; i < 2; i++) {
      c.save();
      c.rotate(Math.PI * i);
      c.fillStyle = '#ed3f68';
      c.fill(new Path2D('M-501 -501H139L-501 -294Z M-501 -284L-28 -431L111 -415L-501 -101Z M-501 -75L247 -435L-36 -198L57 -343L-501 105Z'));
      c.fillStyle = silver(c);
      c.fill(new Path2D('M-501 -466H-75L-501 -328Z M-501 -252L54 -420L-501 -156Z M-501 -52L90 -346L-68 -224L-501 56Z'));
      c.fillStyle = '#b9babc';
      c.fill(new Path2D('M-490 500Q-376 498 -343 271Q-315 401 -182 362Q-272 447 -231 485Q-331 395 -363 488Q-367 439 -425 484Z'));
      c.restore();
    }
  }
  if (face === 'left' || face === 'right' || face === 'bag') c.rotate(1.15);
  if (face === 'card') {
    c.textAlign = 'center';
    c.fillStyle = '#393a43';
    c.font = '600 54px Arial';
    c.fillText('GAN16 Maglev MAX', 0, 21);
  } else {
    const w = face === 'bag' ? 477 : 343;
    logo(-w / 2, -w * .102, w, face === 'bag' ? '#f4f4f6' : '#676973');
  }
  c.restore();
}

function crystalPoster({ ctx: c, logo }: Paper) {
  const lit = c.createRadialGradient(500, 362, 93, 500, 493, 629);
  ['#f7c2ff', '#e698ff', '#6634a6', '#281742', '#181329'].forEach((tint, i) => lit.addColorStop(i / 4, tint));
  c.fillStyle = lit;
  c.fillRect(0, 0, 1000, 1000);
  c.save();
  c.translate(500, 439);
  for (let i = 0; i < 27; i++) {
    c.rotate(.233);
    c.fillStyle = ['#e886ff59', '#3a21494d', '#f3efff80', '#2f166944'][i % 4];
    c.fill(new Path2D(i % 3 ? 'M-13 -198L-43 -502L118 -344Z' : 'M0 -162L-8 -741L123 -424Z'));
  }
  c.restore();
  for (const [a, b, d, e, x, y] of [[1, .536, 0, 1, 247, 358], [1, -.536, 0, 1, 500, 494], [1, .536, -1, .536, 500, 222]]) {
    c.save();
    c.transform(a, b, d, e, x, y);
    for (let i = 0; i < 9; i++) {
      const u = i % 3 * 84, v = Math.floor(i / 3) * 84;
      c.fillStyle = i === 4 ? '#f3ccff' : e === 1 ? '#7333a3ae' : '#facfffce';
      c.strokeStyle = '#e7b6fa';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(u, v, 82, 82, 18);
      c.fill();
      c.stroke();
    }
    c.restore();
  }
  c.textAlign = 'center';
  c.fillStyle = '#ecd1fb';
  c.font = 'italic 900 87px Arial';
  c.fillText('AMYTH', 500, 863);
  c.font = 'bold 22px Arial';
  c.fillText('GAN16 Maglev MAX', 500, 912);
  logo(777, 938, 174, '#f9dfff');
}

function amyth({ ctx: c, h, logo }: Paper, face: Face) {
  const gradient = c.createLinearGradient(0, 0, 860, h);
  gradient.addColorStop(0, '#191621');
  gradient.addColorStop(.38, '#312939');
  gradient.addColorStop(.65, '#1b1627');
  gradient.addColorStop(1, '#100c1a');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 1000, h);
  const violet = c.createLinearGradient(0, 0, 1000, h);
  ['#330b67', '#662ea8', '#431478', '#ac69dd', '#39185d'].forEach((color, i) => violet.addColorStop(i / 4, color));
  c.strokeStyle = violet;
  c.lineWidth = 4;
  if (face === 'front' || face === 'left' || face === 'right') {
    c.save();
    c.scale(1, h / 1000);
    c.stroke(new Path2D('M20 635V177L51 154V49H383L405 74H595L617 49H949V154L980 177V635 M60 565V220L87 193V95H352 M940 565V220L913 193V95H648'));
    c.fillStyle = violet;
    c.fill(new Path2D('M427 51H573L548 76H452Z'));
    if (face === 'front') {
      c.shadowBlur = 23;
      c.shadowColor = '#aa00fd';
      c.fill(new Path2D('M478 -2H522V569L1000 955V1002L500 603L0 1002V955L478 569Z'));
      c.lineWidth = 9;
      c.stroke(new Path2D('M407 0V504L0 862M593 0V504L1000 862'));
      c.shadowBlur = 0;
      c.fillStyle = '#100a15';
      c.fill(new Path2D('M496 -1H504V597L1000 994V1003L500 606L0 1002V994L496 597Z'));
      c.restore();
      logo(428, .788 * h, 144, '#883bb5', true);
      return;
    }
    c.textAlign = 'center';
    c.fillStyle = violet;
    c.font = '900 247px Impact, Arial Narrow, Arial';
    c.fillText('GANCUBE', 500, 913, 844);
    c.restore();
  }
  c.save();
  c.translate(500, .389 * h);
  const light = face === 'bag';
  c.strokeStyle = light ? '#e6e8f0' : violet;
  c.fillStyle = c.strokeStyle;
  c.lineWidth = 5;
  const scale = light ? .92 : .66;
  c.scale(scale, scale);
  const crystal = new Path2D('M-52 -78L15 -171L67 -119V74L-15 156L-69 89Z M-52 -78L-19 -28L43 -88L15 -171 M-19 -28L-15 156 M43 -88L67 -119 M43 -88L36 65L-15 156 M-69 89L-19 43L36 65L67 74');
  c.stroke(crystal);
  if (light || face === 'card') {
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.translate(139, 64);
      c.scale(.47, .5);
      c.rotate(.47);
      c.stroke(crystal);
      c.restore();
    }
    for (let i = 0; i < 18; i++) {
      c.rotate(Math.PI / 9);
      c.fill(new Path2D('M-4 -201L0 -265L4 -201Z'));
    }
  }
  c.restore();
  if (!light) {
    c.fillStyle = violet;
    c.textAlign = 'center';
    if (face === 'left' || face === 'right') {
      c.font = 'bold 79px "Songti SC", "Kaiti SC", "PingFang SC", "Microsoft YaHei", serif';
      c.fillText('奇钰', 500, h * .56);
    }
    c.font = 'bold 41px Arial';
    c.fillText(face === 'card' ? 'GAN16 Maglev MAX' : 'AMYTH', 500, h * .6);
  }
}

export function artwork(paper: Paper, edition: string, face: Face) {
  if (edition === 'amyth' && face === 'poster') crystalPoster(paper);
  else if (edition === 'amyth') amyth(paper, face);
  else if (edition === 'aqualis') aqualis(paper, face);
  else if (face === 'bag') {
    paper.ctx.fillStyle = '#17171b';
    paper.ctx.fillRect(0, 0, 1000, paper.h);
    paper.logo(421, paper.h * .387, 158, '#a6a6b0', true);
  } else spectrum(paper, face);
}
