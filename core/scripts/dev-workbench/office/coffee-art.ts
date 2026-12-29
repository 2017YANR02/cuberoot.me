import { box, circle, gradient, light, line, place, random, shade, type Pen } from './drawing.ts';

type Kind = 'espresso' | 'latte' | 'mocha';
type Paint = string | CanvasGradient;
const ink = '#382520';
const brass = '#88512e';
const steel = '#364346';
const pearl = '#fff8e7';
const tau = Math.PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

function across(c: Pen, x: number, width: number, ...stops: string[]) {
  const g = c.createLinearGradient(x, 0, x + width, 0);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}

function chrome(c: Pen, x: number, width: number) {
  return across(c, x, width, '#50595a', '#bac5bf', '#fffce7', '#9ca9a7', '#687779', '#f3eed8', '#526064');
}

function stroke(c: Pen, path: string | Path2D, color: Paint, width: number) {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke(typeof path === 'string' ? new Path2D(path) : path);
}

function shape(c: Pen, path: string | Path2D, color: Paint, edge?: string, width = 1.6) {
  const p = typeof path === 'string' ? new Path2D(path) : path;
  c.fillStyle = color;
  c.fill(p);
  if (edge) stroke(c, p, edge, width);
}

function oval(c: Pen, x: number, y: number, rx: number, ry: number, color: Paint, edge?: string, width = 1.6) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, 0, 0, tau);
  shape(c, p, color, edge, width);
  return p;
}

function counter(c: Pen, night: boolean) {
  const rnd = random(406);
  const tiles = night ? ['#294148', '#32484b', '#344c52'] : ['#9fc2b3', '#aac7b9', '#a1bfb5'];
  box(c, 0, 0, 512, 268, night ? '#192a30' : '#d9decc');
  for (let row = 0; row < 8; row++)
    for (let col = -1; col < 6; col++) {
      const x = col * 92 + (row % 2) * 46,
        y = row * 39 - 13;
      box(c, x, y, 90, 37, tiles[Math.floor(rnd() * 3)], 4, '#15262345');
      line(c, x + 6, y + 2, x + 83, y + 2, night ? '#caeeec1a' : '#fffce076', 1.6);
      line(c, x + 4, y + 35, x + 85, y + 35, '#30464522', 2);
    }
  if (!night) {
    shape(c, 'M58 0 H141 L-10 167 V74 Z M159 0 H255 L23 268 H-20 V203 Z', '#ffefac42');
    shape(c, 'M473 0 H541 L512 126 L391 260 H245 Z', '#fcefb32e');
  }
  box(c, 0, 0, 512, 263, gradient(c, 0, 264, '#0e1d2900', '#12242013', '#12232388'));
  box(c, 0, 246, 512, 19, gradient(c, 246, 19, '#8e5e40', '#452e25'), 0, ink);
  line(c, 0, 247, 512, 247, '#e8b579', 2);
  box(c, 0, 261, 512, 99, gradient(c, 261, 103, '#a66d47', '#dba46d', '#f2c78c'));
  for (let i = 0; i < 210; i++) {
    const x = rnd() * 566 - 54,
      y = rnd() * 99 + 261;
    line(c, x, y, x + 12 + 65 * rnd(), y + rnd() - 0.5, rnd() > 0.45 ? '#71362725' : '#ffefbb40', rnd() + 0.5);
  }
  for (const y of [283, 311, 348]) {
    line(c, 0, y, 512, y, '#653a234e', 1.3);
    line(c, 0, y + 1.3, 512, y + 1.3, '#fff4c755', 1.3);
  }
  place(
    c,
    437,
    312,
    () => {
      shade(c, 4, 1, 3, () => box(c, -55, -31, 170, 67, '#eff1d8', 4, '#90674e'));
      for (const x of [-47, -42, 21, 26, 31]) line(c, x, -30, x, 35, '#529283', x === -42 ? 4 : 1.7);
      for (let i = -51; i < 120; i += 4) line(c, i, 35, i, 38 + rnd() * 2, '#fff0cd', 2.9);
    },
    0.09
  );
}

function bean(c: Pen, x: number, y: number, angle: number) {
  place(
    c,
    x,
    y,
    () => {
      oval(c, 0.5, 0.8, 7.7, 4.7, '#341e17aa');
      oval(c, 0, 0, 7.4, 4.4, gradient(c, -5, 10, '#aa6441', '#633520', '#432014'), '#321f16', 1.1);
      stroke(c, 'M-6 1 C-2 3 1 -3 6 -1', '#301710', 1.75);
      stroke(c, 'M-5 -1 Q-3 -3 0 -3', '#e3a562', 1.1);
    },
    angle
  );
}

function greenery(c: Pen, night: boolean) {
  // Rubber plant against the tiles, with large paired leaves behind the coffee tin.
  const leaves = [
    [29, 139, -1.02, 44],
    [33, 127, 0.87, 51],
    [22, 95, -0.65, 46],
    [22, 94, 0.62, 40],
    [24, 69, 0.09, 52],
    [43, 167, 0.72, 51],
    [45, 181, 1.23, 39],
    [16, 173, -0.5, 43],
    [13, 189, 0.8, 28],
  ];
  stroke(
    c,
    'M29 215 Q50 164 22 98 L23 61 M31 211 L51 156 M30 215 L12 172 M29 139 L38 151 M45 181 L40 186',
    '#284f38',
    4
  );
  for (const [x, y, a, h] of leaves)
    place(
      c,
      x,
      y,
      () => {
        c.scale(h / 50, h / 50);
        shape(
          c,
          'M0 0 C-21 -5 -20 -35 0 -50 C23 -31 16 -5 0 0',
          gradient(c, -50, 50, '#8daf5b', '#477e4e', '#23523c'),
          '#294e36'
        );
        shape(c, 'M0 0 Q-8 -27 0 -50 Q9 -26 0 0', '#b5ca6540');
        stroke(c, 'M0 1 Q-3 -23 0 -43 M-1 -15 L9 -27 M-1 -22 L-10 -30', '#e8e8a48e', 1.2);
      },
      a
    );
  box(c, -14, 201, 89, 65, gradient(c, 201, 63, '#cb7a54', '#914533'), 5, ink);
  box(c, -19, 195, 99, 14, '#e09063', 4, ink, 2);
  line(c, -5, 199, 75, 199, '#f0b684', 2);
  // Small trailing vine opposite the pot.
  stroke(c, 'M490 -5 Q453 18 470 73 Q482 101 454 143 M476 5 Q424 19 426 57', '#294932', 3.5);
  for (const [x, y, a] of [
    [476, 4, -1.3],
    [442, 17, -0.86],
    [431, 35, 0.27],
    [466, 29, -0.26],
    [467, 50, 0.8],
    [473, 79, -0.6],
    [469, 106, 0.46],
    [456, 132, 0.1],
  ]) {
    place(
      c,
      x,
      y,
      () => {
        shape(
          c,
          'M0 0 C-13 -7 -20 7 -11 18 L0 30 Q4 24 11 19 C22 4 11 -5 0 0',
          gradient(c, 0, 30, '#365f3d', '#79a258'),
          '#284734'
        );
        stroke(c, 'M0 1 Q-3 13 0 25', '#cadd8899', 1.4);
      },
      a
    );
  }
  if (night) box(c, 0, 0, 512, 360, '#0d192d72');
}

function coffeeTin(c: Pen) {
  const rnd = random(167);
  oval(c, 52, 306, 44, 7, '#562b1b55');
  box(c, 17, 218, 62, 86, across(c, 17, 62, '#a88b68', '#e4dfbf', '#6e6353'), 10, ink, 2);
  box(c, 20, 224, 56, 76, '#44281f', 8, ink);
  for (let row = 0; row < 7; row++)
    for (let i = 0; i < 4; i++) {
      bean(c, 28 + i * 13 + rnd() * 2, 232 + row * 10, rnd() * 2 - 1);
    }
  box(c, 18, 211, 60, 16, across(c, 18, 60, '#79412a', '#daa46b', '#b16337', '#7a3d28'), 3, ink, 2);
  line(c, 21, 214, 75, 214, '#f2bd7f', 1.8);
  line(c, 22, 230, 22, 292, '#fff2d890', 2);
  box(c, 26, 230, 5, 67, '#ffe1ab38', 3);
  box(c, 28, 242, 40, 40, '#225447', 6, '#dbb571', 2);
  oval(c, 48, 262, 12, 15, '#dfb971', '#f6d597', 1.5);
  stroke(c, 'M54 249 C38 259 57 266 42 275', '#633c27', 2.4);
  for (const [x, y, a] of [
    [27, 327, -0.38],
    [45, 320, 0.7],
    [61, 334, 0.18],
    [82, 326, -0.97],
    [95, 338, -0.48],
    [87, 342, 0.2],
    [115, 327, -0.3],
  ]) {
    bean(c, x, y, a);
  }
}

function pitcher(c: Pen) {
  oval(c, 451, 311, 47, 7, '#41291e5b');
  const handle = 'M473 255 Q502 242 500 260 L494 283 Q491 292 474 294';
  stroke(c, handle, ink, 10);
  stroke(c, handle, '#8e9b95', 6);
  stroke(c, handle, '#ece3ca', 2);
  shape(
    c,
    'M407 231 Q426 239 475 237 L482 300 Q481 315 448 313 Q417 311 415 303 L418 251 Z',
    chrome(c, 417, 64),
    ink,
    2
  );
  shape(c, 'M407 231 Q437 224 475 237 Q450 252 418 241 Z', '#526063', ink, 1.9);
  shape(c, 'M417 238 Q436 231 469 239 Q441 248 417 238', pearl);
  stroke(c, 'M410 233 Q425 248 475 238', '#fff8de', 2.3);
  stroke(c, 'M419 303 Q442 312 478 303', '#424848', 2);
  for (let i = 0; i < 4; i++) line(c, 462, 259 + 8 * i, 468 - (i % 2) * 3, 259 + 8 * i, '#485153', 1.8);
}

function warmer(c: Pen) {
  box(c, 119, 34, 274, 30, '#283b39', 7, ink, 2);
  box(c, 130, 30, 252, 14, chrome(c, 130, 252), 4, ink, 2);
  for (const x of [172, 247])
    place(c, x, 37, () => {
      stroke(c, 'M15 -6 C42 0 36 -27 15 -17', ink, 8);
      stroke(c, 'M15 -6 C42 0 36 -27 15 -17', pearl, 4);
      shape(
        c,
        'M-22 0 Q-21 -23 -13 -24 V-27 Q0 -30 13 -27 V-24 Q21 -21 22 0 Z',
        across(c, -21, 42, '#d5d8c7', '#fffef1', '#ffefda', '#bbb6a4'),
        ink,
        1.9
      );
      line(c, -12, -24, 12, -24, '#bcb9a9', 1.6);
      line(c, -13, -13, -15, -4, '#ffffff', 2.5);
    });
  for (let i = 0; i < 3; i++)
    place(c, 325 + (i % 2) * 3, 34 - i * 7, () => {
      shape(c, 'M-32 -4 H32 L25 3 Q0 7 -24 3 Z', pearl, ink, 1.6);
      oval(c, 0, -4, 32, 2, '#d2ceb7', ink, 1.4);
    });
  box(c, 121, 27, 270, 5, gradient(c, 27, 5, '#fee1a2', '#ad6429'), 2, ink);
  for (const x of [124, 212, 292, 388]) {
    box(c, x - 4, 23, 8, 19, chrome(c, x - 4, 8), 2, ink, 1.6);
    circle(c, x, 23, 4, '#fec76c', ink, 1.5);
  }
}

function housing(c: Pen, night: boolean) {
  const red = night ? '#bd3427' : '#de4130';
  const gleam = night ? '#ee5640' : '#ff6950';
  const lacquer = (x: number, w: number) => across(c, x, w, '#6a1c20', red, gleam, '#b72320', '#741822');
  oval(c, 266, 312, 175, 16, '#46251b52');
  for (const x of [128, 384]) {
    box(c, x - 21, 286, 42, 30, gradient(c, 296, 20, '#181a1a', '#615849', '#1e2728'), 6, ink, 2);
    box(c, x - 21, 305, 42, 5, chrome(c, x - 21, 42), 1, ink);
  }
  shade(c, 12, 3, 8, () => box(c, 99, 68, 314, 230, '#501d1b', 12, ink, 2.6));
  box(c, 130, 124, 252, 158, across(c, 130, 252, '#342e2d', '#59665f', '#324341', '#303837', '#5f6354', '#322f2d'));
  box(c, 165, 127, 182, 149, across(c, 165, 182, '#574d42', '#9d9681', '#524f45', '#8c8272', '#585044'), 5, ink, 2);
  box(c, 172, 136, 168, 128, gradient(c, 140, 126, '#291a16', '#32383a', '#736956'), 7, steel, 2);
  for (let i = 0; i < 12; i++) {
    const x = 184 + i * 13;
    line(c, x, 151, x, 259, '#1c222552', 3.5);
    line(c, x + 1.5, 151, x + 1.5, 259, '#fff5da28', 1.3);
  }
  light(c, 256, 239, 116, 126, '#ffb33c5f');
  for (const x of [100, 373]) {
    box(c, x, 99, 39, 189, lacquer(x, 39), 8, ink, 2.2);
    box(c, x + 10, 127, 5, 137, '#fff7be43', 3);
    box(c, x + 26, 123, 6, 153, '#7216225c', 2);
    for (const y of [246, 252, 258]) box(c, x + 9, y, 21, 3, '#471d22', 1.5);
  }
  box(c, 95, 268, 322, 38, gradient(c, 268, 38, gleam, red, '#a62120', '#681e23'), 9, ink, 2.5);
  line(c, 110, 298, 402, 298, '#ffaf6f', 1.6);
  shape(c, 'M132 263 H380 L407 281 H105 Z', gradient(c, 263, 18, '#8b8574', '#ede3ca', '#747f7d'), ink, 2);
  for (let i = 0; i < 26; i++) {
    const x = 139 + i * 9.4;
    line(c, x, 266, x + (x - 256) * 0.14, 278, '#38403d', 4);
    line(c, x + 1.8, 266, x + 1.8 + (x - 256) * 0.14, 278, '#f5efda', 1);
  }
  box(c, 102, 280, 308, 11, chrome(c, 102, 308), 3, ink, 2);
  line(c, 106, 282, 406, 282, '#fff9df', 1.4);

  warmer(c);
  box(c, 101, 80, 310, 70, '#401c19', 12, ink, 2);
  for (const x of [178, 334]) {
    box(c, x - 25, 145, 50, 9, '#fff4ba', 4, brass, 1.2);
    light(c, x, 151, 62, 48, '#ffbd548f');
    light(c, x, 154, 34, 14, '#ffdf99bf');
  }
  const head = 'M120 40 H392 Q420 40 420 69 V130 Q420 144 405 144 H107 Q92 144 92 130 V69 Q92 40 120 40 Z';
  shape(c, head, gradient(c, 40, 104, gleam, red, '#c62b23', '#911a1d', '#68191e'), ink, 2.8);
  shape(c, head, across(c, 92, 328, '#35111575', '#ec502a09', '#ff925529', '#ef201400', '#4a101e7d'));
  stroke(c, 'M98 114 V66 Q98 47 121 47 H386 Q414 47 414 70 V112', '#ffcb8873', 3.2);
  stroke(c, 'M105 74 Q104 52 124 52 H215 M223 52 H244', '#ffe8b5aa', 3.2);
  stroke(c, 'M399 55 Q410 60 410 75', '#ffd39988', 3.5);
  box(c, 94, 131, 324, 10, gradient(c, 131, 10, '#6e3c1b', '#ffdf8c', '#ce8746', '#703818'), 3, ink, 1.8);
  line(c, 99, 134, 413, 134, '#ffe49b', 1.4);
  for (const x of [118, 394]) {
    for (let i = 0; i < 4; i++) {
      line(c, x - 9, 68 + i * 5, x + 9, 68 + i * 5, '#671a20', 2.8);
      line(c, x - 8, 69 + i * 5, x + 8, 69 + i * 5, '#ff956657', 1.2);
    }
    circle(c, x, 109, 19, '#631a1a', ink, 2);
    circle(c, x, 107, 17, '#ebc87c', ink, 1.5);
    for (let i = 0; i < 12; i++) place(c, x, 107, () => circle(c, 0, 12, 3.7, '#131a1b', ink), (tau * i) / 12);
    circle(c, x, 107, 12, '#293338', ink, 1.7);
    circle(c, x, 107, 8.4, '#343e42', '#9f9c8e', 1);
    line(c, x, 107, x - 3, 97, pearl, 2.2);
  }
}

function badge(c: Pen) {
  for (const y of [71, 78, 85]) {
    const d = (y - 71) * 0.54;
    line(c, 211 + d, y, 301 - d, y, '#75302b', 4);
    line(c, 211 + d, y - 1, 301 - d, y - 1, '#f9d389', 2);
  }
  const shield = 'M220 66 Q255 55 292 66 L288 92 Q255 104 224 92 Z';
  shape(c, shield, gradient(c, 62, 36, '#fff3be', '#ce9450', '#ffe2a0', '#ab6830'), ink, 2);
  shape(c, 'M224 69 Q256 59 288 69 L285 89 Q256 99 227 89 Z', '#283539', brass, 1.8);
  // Hand-letter the cast model number so the plaque renders identically without fonts.
  const digits =
    'M242 88 V71 L232 83 H245 M251 76 C251 69 261 69 261 76 V83 C261 90 251 90 251 83 Z M277 71 Q268 72 268 83 A5 5 0 1 0 269 80';
  stroke(c, digits, '#17171c', 5.5);
  stroke(c, digits, '#ffdf99', 3.45);
  for (const x of [224, 288]) circle(c, x, 76, 1.6, pearl, brass);
}

function groupHead(c: Pen) {
  // Rocker levers, steam pipe and the short hot-water nozzle.
  const pipe = (p: string) => {
    stroke(c, p, ink, 11);
    stroke(c, p, '#929f9b', 7.4);
    stroke(c, p, '#fbf1d7', 2.3);
  };
  pipe('M142 146 V162 L160 175 V214');
  box(c, 135, 146, 14, 14, chrome(c, 135, 14), 2, ink, 2);
  box(c, 153, 208, 14, 15, chrome(c, 153, 14), 3, ink, 2);
  pipe('M363 147 V164 Q363 175 373 183 L425 213 L437 238');
  stroke(c, 'M430 238 Q437 242 445 237', '#d2b894', 1.2);
  stroke(c, 'M432 238 Q439 240 443 237', '#fff8df', 2.6);
  for (const [x, y] of [
    [427, 237],
    [434, 240],
    [445, 236],
    [450, 239],
    [454, 237],
  ]) {
    circle(c, x, y, 1.1, '#fffcf1', '#d2b890', 0.55);
  }
  box(c, 354, 145, 18, 20, chrome(c, 354, 18), 3, ink, 2);
  place(
    c,
    398,
    197,
    () => {
      box(c, -20, -9, 40, 18, gradient(c, -9, 18, '#212426', '#52565a', '#262b2f'), 5, ink, 2);
      for (let x = -14; x <= 14; x += 4) line(c, x, -7, x, 7, '#131a1c', 1.4);
    },
    0.53
  );
  for (const x of [247, 265]) {
    box(c, x - 4, 176, 8, 16, chrome(c, x - 4, 8), 2, ink, 1.8);
    oval(c, x, 191, 4.2, 1.6, '#271b16');
  }
  box(c, 236, 171, 40, 13, chrome(c, 236, 40), 6, ink, 2);
  box(c, 219, 145, 74, 33, chrome(c, 219, 74), 11, ink, 2.4);
  box(c, 205, 141, 102, 13, chrome(c, 205, 102), 4, ink, 2);
  line(c, 209, 144, 303, 144, '#fffae1', 1.8);
  box(c, 215, 156, 82, 11, chrome(c, 215, 82), 4, ink, 1.9);
  line(c, 221, 167, 291, 167, '#1b1c1e', 3.3);
  place(
    c,
    226,
    164,
    () => {
      box(c, -37, -6, 40, 12, gradient(c, -6, 12, '#514e4a', '#fff7d9', '#a9a594', '#55504b'), 2, ink, 1.8);
      shape(
        c,
        'M-31 -8 L-104 -13 Q-118 -13 -118 0 Q-118 13 -104 13 L-31 8 Z',
        gradient(c, -12, 24, '#341a17', '#925037', '#713420', '#431e17', '#2b1614'),
        ink,
        2.2
      );
      stroke(c, 'M-110 -6 Q-109 -10 -89 -8 L-46 -5', '#dc8b50', 1.8);
      stroke(c, 'M-102 3 Q-83 1 -72 6 T-36 3', '#ba73444f', 1.4);
      box(c, -36, -10, 10, 20, gradient(c, -10, 20, '#926039', '#fff0b6', '#be8040', '#7a4225'), 2, ink, 1.6);
      box(c, -106, -12, 4, 24, '#cc8b4e', 2, ink, 1.4);
    },
    -0.24
  );
}

function dial(c: Pen, x: number, night: boolean) {
  place(c, x, 94, () => {
    circle(c, 0, 2, 30, '#601e21', ink, 2);
    oval(c, 0, 0, 29.5, 29.5, gradient(c, -29, 58, '#ffeec0', '#c58a44', '#754321', '#d3904b'), ink, 1.9);
    circle(c, 0, 0, 25, '#362826', '#ffe3aa', 1.2);
    oval(c, 0, 0, 22, 22, gradient(c, -22, 44, night ? '#db9b58' : '#e8c589', '#fff5cf', '#ffdf98'));
    for (let i = 0; i <= 20; i++)
      place(
        c,
        0,
        0,
        () => {
          line(c, 0, -20, 0, i % 5 === 0 ? -14 : -17, i > 16 ? '#a2241e' : '#453127', i % 5 === 0 ? 2.2 : 1);
        },
        (i - 10) * 0.225
      );
    stroke(c, 'M1 -13 A13 13 0 0 1 12 -5', '#438176', 2.8);
    stroke(c, 'M13 -2 Q14 3 11 7', '#db5033', 2.8);
    line(c, -6, 13, 6, 13, '#aa7e4d', 1.8);
    if (night) light(c, 0, 4, 32, 32, '#ffcf7548');
  });
}

function scenery(c: Pen, night: boolean) {
  c.lineCap = c.lineJoin = 'round';
  counter(c, night);
  greenery(c, night);
  coffeeTin(c);
  housing(c, night);
  badge(c);
  dial(c, 174, night);
  dial(c, 338, night);
  pitcher(c);
  groupHead(c);
  if (night) {
    box(c, 0, 0, 512, 360, '#0c0d2333');
    light(c, 254, 258, 193, 132, '#ffb83538');
    light(c, 251, 108, 130, 101, '#ff89421f');
  }
}

// Keep the hand-painted metalwork and tiles off the animation path. A resized
// canvas gets a fresh backing layer at its own scale, also on Retina displays.
const layers = new WeakMap<Pen, { image: HTMLCanvasElement; scale: number; night: boolean }>();
function backdrop(c: Pen, night: boolean) {
  const { a, b } = c.getTransform();
  const scale = Math.min(4, Math.max(1, Math.hypot(a, b)));
  let layer = layers.get(c);
  if (!layer || layer.night !== night || layer.scale !== scale) {
    const image = c.canvas.ownerDocument?.createElement('canvas');
    if (!image) return scenery(c, night);
    image.width = Math.ceil(512 * scale);
    image.height = Math.ceil(360 * scale);
    const bg = image.getContext('2d');
    if (!bg) return scenery(c, night);
    bg.scale(image.width / 512, image.height / 360);
    scenery(bg, night);
    layer = { image, scale, night };
    layers.set(c, layer);
  }
  c.drawImage(layer.image, 0, 0, 512, 360);
}

function controls(c: Pen, time: number, brew: number, flow: number) {
  const ready = brew === 1;
  const active = brew >= 0 && !ready;
  for (const x of [174, 338]) {
    const angle =
      x === 174
        ? -1.93 + flow * (2.77 + 0.065 * Math.sin(time * 33))
        : 0.44 + 0.05 * Math.sin(time * 1.8) - flow * (0.69 + 0.05 * Math.sin(time * 27));
    place(
      c,
      x,
      94,
      () => {
        shape(c, 'M-2 6 L0 -18 L2 6 Z', '#ac301c', ink, 1.35);
        circle(c, 0, 0, 3.4, ink);
        circle(c, 0, 0, 1.9, '#fed186');
      },
      angle
    );
    place(c, x, 94, () => stroke(c, 'M-16 -4 Q-12 -16 2 -16', '#ffffff7d', 3));
  }
  for (let i = 0; i < 3; i++) {
    const x = 232 + i * 24,
      on = [brew < 0, active, ready][i];
    const color = ['#fa6350', '#ffc229', '#62f297'][i];
    circle(c, x, 115, 8.3, '#462821', '#d49b52', 1.2);
    circle(c, x, 115, 5.9, on ? color : ['#952f22', '#935121', '#1d5943'][i], ink, 1.1);
    if (on) {
      const size = 21 + (active ? Math.sin(time * 14) * 4 : 1);
      light(c, x, 115, size, size, color + 'ac');
      circle(c, x, 115, 2.9, '#fffacf');
    }
    circle(c, x - 2, 112.6, 1.5, '#fff3d7bd');
  }
}

function topping(c: Pen, kind: Kind, brew: number) {
  const reveal = clamp((brew - 0.858) / 0.142);
  if (!reveal) return;
  c.globalAlpha *= reveal;
  c.scale(0.65 + reveal * 0.35, 0.82 + reveal * 0.18);
  if (kind === 'latte') {
    // Three floated leaves, cut through the middle like a poured tulip.
    for (let i = 0; i < 3; i++)
      place(c, 0, 5 - i * 3.85, () => {
        const r = 1 - i * 0.25;
        c.scale(r, r);
        shape(c, 'M0 2 C-21 1 -25 -7 -16 -6 Q-11 -6 0 0 Q11 -6 16 -6 C25 -7 21 1 0 2', pearl);
      });
    shape(c, 'M0 -2 C-16 -7 -6 -11 0 -8 C6 -11 16 -7 0 -2', pearl);
    line(c, 0, -5, 0, 8, '#fff3ce', 1.4);
  } else if (kind === 'mocha') {
    oval(c, 0, 0, 28, 8.5, '#fff1cc');
    for (let i = -3; i <= 3; i++) {
      line(c, i * 9 - 10, -8, i * 9 + 10, 8, '#5d2d1e', 1.9);
      line(c, i * 9 - 9, 7, i * 9 + 10, -8, '#984524', 1.6);
    }
    for (let i = 0; i < 8; i++) circle(c, Math.sin(i * 5) * 27, Math.cos(i * 5) * 6, 1.2, '#512e23');
  } else {
    stroke(c, 'M-22 -1 C-12 -10 22 -6 20 0 Q15 6 -8 4', '#f1aa47', 1.45);
    stroke(c, 'M-17 0 Q-10 -5 10 -2', '#da7d29', 1.5);
    for (let i = 0; i < 13; i++) circle(c, Math.sin(i) * 23, Math.cos(i) * 5, 0.58 + (i % 3) * 0.44, '#ffcb6b');
  }
}

function pour(c: Pen, time: number, brew: number, target: number) {
  // Liquid travels from both spouts to the moving meniscus, then falls clear.
  if (brew <= 0.08 || brew >= 0.94) return;
  for (const x of [247, 265]) {
    const phase = time * 26 + x;
    const cutoff = x === 247 ? 0.795 : 0.81;
    const top = 191 + (target - 191) * clamp((brew - cutoff) / 0.065) ** 2;
    const bottom = 191 + (target - 191) * clamp((brew - 0.08) / 0.075) ** 2;
    const path = new Path2D();
    path.moveTo(x, top);
    path.bezierCurveTo(x + 1.5 * Math.sin(phase), top + 4, x + Math.cos(phase), bottom - 5, x, bottom);
    if (bottom > top) {
      stroke(c, path, '#77320f', 5);
      stroke(c, path, gradient(c, 191, target - 190, '#f6a030', '#d36a10', '#ffdc72'), 3.4);
      const y = 191 + ((time * 95 + x) % (target - 191));
      if (y >= top && y <= bottom) line(c, x - 0.6, y, x - 0.6, Math.min(bottom, y + 4), '#fff8bc', 1.8);
    }
    if (brew > 0.15 && brew < cutoff + 0.065) {
      oval(c, x, target, 6 + Math.sin(phase), 1.9, '#ae4b1f', '#ffcc71', 1);
      circle(c, x + 4, target - 2.7 - Math.sin(phase) * 2, 1.4, '#f4b34e');
    } else if (brew <= 0.15) {
      circle(c, x, bottom, 2.7, '#ffb63a', '#a64c17', 1.2);
    } else {
      const drop = clamp((brew - cutoff - 0.065) / 0.051);
      if (drop < 1)
        place(c, x, 193 + drop ** 2 * (target - 193), () => {
          shape(c, 'M0 -4 Q-5 2 0 3 Q5 2 0 -4', '#ef9e24', '#933e16', 1);
          circle(c, -0.6, 0, 0.7, '#ffe9ae');
        });
      else {
        const settle = clamp((brew - cutoff - 0.116) / 0.014);
        if (settle < 1) oval(c, x, target, 3 + 5 * settle, 1 + settle, 'transparent', '#fff0b8', 1.2 * (1 - settle));
      }
    }
  }
}

function cup(c: Pen, kind: Kind, time: number, brew: number) {
  const espresso = kind === 'espresso';
  const mocha = kind === 'mocha';
  const rim = espresso ? 235 : mocha ? 217 : 225;
  const r = espresso ? 32 : mocha ? 37 : 46;
  const h = 267 - rim;
  const base = espresso ? 19 : 23;
  const accent = espresso ? '#be7b32' : mocha ? '#8a4630' : '#31745f';
  place(c, 256, 0, () => {
    const w = r + 17;
    oval(c, 5, 274, w + 6, 6, '#2b161355');
    oval(c, 0, 270, w, 8, gradient(c, 264, 12, '#fbf8ed', '#b8afa3'), ink, 1.9);
    oval(c, 0, 268, w, 6, pearl, '#715446', 1.15);
    oval(c, 0, 268, w - 6, 4.6, '#d8caba', accent, 1.15);
    box(c, -base, 260, base * 2, 11, across(c, -base, base * 2, '#a99f8d', '#fcf5df', '#d2c8b4'), 4, ink, 1.5);
    const handle = new Path2D();
    handle.moveTo(r - 3, rim + 6);
    handle.bezierCurveTo(r + 25, rim - 6, r + 21, 259, r - 8, 256);
    stroke(c, handle, ink, 11);
    stroke(c, handle, '#ded6c5', 7.6);
    stroke(c, handle, pearl, 4.5);
    const bowl = new Path2D();
    bowl.moveTo(-r, rim);
    bowl.quadraticCurveTo(-r + 3, 261, -base, 266);
    bowl.quadraticCurveTo(0, 271, base, 266);
    bowl.quadraticCurveTo(r - 3, 261, r, rim);
    bowl.closePath();
    shape(c, bowl, across(c, -r, r * 2, '#c1b6a3', '#faf4e8', '#fffdf1', '#f6eedd', '#b7afa1'), ink, 2.15);
    c.save();
    c.clip(bowl);
    // Follow the curvature of the cup.
    for (const dy of [10, 14]) {
      const trim = new Path2D();
      trim.moveTo(-r, rim + dy);
      trim.quadraticCurveTo(0, rim + dy + 18, r, rim + dy);
      stroke(c, trim, accent, dy === 10 ? 2.5 : 1);
    }
    if (!espresso) {
      oval(c, 0, rim + h * 0.72, 5, 6.5, accent);
      stroke(c, 'M2 ' + (rim + h * 0.72 - 5) + ' q-5 3 -2 6 l-2 4', pearl, 1.4);
    }
    c.restore();
    oval(c, 0, rim, r, 11, pearl, ink, 1.7);
    const inside = oval(
      c,
      0,
      rim,
      r - 3,
      8.6,
      gradient(c, rim - 9, 18, '#877669', '#dacdbc', '#fffbe7'),
      '#c6b298',
      1.1
    );
    const progress = clamp((brew - 0.13) / 0.77);
    const surface = rim + 7 - 7 * progress;
    if (progress > 0) {
      c.save();
      c.clip(inside);
      const color = espresso ? '#6a260f' : mocha ? '#612c1b' : '#be6d32';
      oval(
        c,
        0,
        surface,
        (r - 4) * (0.54 + 0.46 * progress),
        2 + 6.7 * progress,
        gradient(c, surface - 9, 18, '#713014', color, '#d27a2b'),
        '#ffbb57',
        1.8
      );
      place(c, 0, surface, () => topping(c, kind, brew));
      c.restore();
    }
    line(c, -r * 0.36, rim + 8.8, r * 0.1, rim + 9.2, '#fffef4', 1);
  });
  pour(c, time, brew, rim + 6 - 6 * clamp((brew - 0.13) / 0.77));
}

function vapour(c: Pen, x: number, y: number, time: number, intensity: number) {
  if (intensity <= 0) return;
  c.save();
  c.globalAlpha *= intensity;
  for (let i = 0; i < 3; i++) {
    const phase = time * 3 + i * 3.7;
    const root = x + (i - 1) * 15;
    const height = 36 + 9 * Math.cos(phase * 0.6);
    const p = new Path2D();
    p.moveTo(root, y);
    p.bezierCurveTo(
      root + 8 * Math.sin(phase),
      y - 14,
      root - 15 * Math.cos(phase),
      y - 19,
      root + 9 * Math.sin(phase + 0.8),
      y - height
    );
    stroke(c, p, gradient(c, y - height, height, '#fff8e900', '#fffceb88', '#fffaed2e'), 3.8);
    stroke(c, p, gradient(c, y - height, height, '#fff8e900', '#fffceb30', '#fffaed10'), 8.4);
  }
  c.restore();
}

/** 512 × 360 logical pixels. time is in seconds. brew is −1 at rest, 0…1 while extracting. */
export function drawEspresso(c: Pen, night: boolean, time: number, brew: number, kind: Kind): void {
  const flow = clamp(brew / 0.15) * clamp((1 - brew) / 0.17);
  c.save();
  c.beginPath();
  c.rect(0, 0, 512, 360);
  c.clip();
  c.lineJoin = c.lineCap = 'round';
  backdrop(c, night);
  controls(c, time, brew, flow);
  if (flow > 0)
    light(
      c,
      256,
      218,
      61,
      44,
      '#ffb737' +
        Math.round(flow * 55)
          .toString(16)
          .padStart(2, '0')
    );
  cup(c, kind, time, brew);
  vapour(c, 448, 232, time, 0.4 + flow * (kind === 'espresso' ? 0.1 : 0.59));
  vapour(c, 256, kind === 'mocha' ? 212 : kind === 'latte' ? 219 : 229, time * 0.85, clamp((brew - 0.35) / 0.5));
  c.restore();
}
