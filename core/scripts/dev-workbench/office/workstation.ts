import type { Desk } from './layout.ts';
import type { WorkState } from './contract.ts';
import { box, circle, gradient, light, line, place, random, shade, type Pen } from './drawing.ts';
import { plant } from './botanical.ts';

const ink = '#393630';
const graphite = '#283438';
const white = '#faf7ea';

// Stable indices are used by the furniture picker. Paths are in plan units, relative
// to the seat centre, with a common monitor aperture at (-26,-64) sized 52 × 18.
export const deskStyles = [
  {
    id: 'oak',
    name: { zh: '橡木书桌', en: 'Oak desk' },
    material: 'wood',
    width: 144,
    path: 'M-67 -71 H67 Q72 -71 72 -66 V-16 Q72 -11 67 -11 H-67 Q-72 -11 -72 -16 V-66 Q-72 -71 -67 -71 Z',
    day: ['#f9e2be', '#edca9b'],
    night: ['#a07757', '#c08d5d'],
    rim: '#ac7751',
    mat: '#596965',
    chair: 'task',
    chairWidth: 44,
    fabric: '#6e8579',
    trim: '#34423f',
  },
  {
    id: 'walnut',
    name: { zh: '胡桃弧桌', en: 'Curved walnut' },
    material: 'wood',
    width: 144,
    path: 'M-44 -71 H44 Q74 -71 71 -45 L68 -23 Q65 -5 48 -10 C12 -17 -12 -17 -48 -10 Q-65 -5 -68 -23 L-71 -45 Q-74 -71 -44 -71 Z',
    day: ['#ae7153', '#764638'],
    night: ['#73452c', '#966040'],
    rim: '#5b3427',
    mat: '#36433d',
    chair: 'barrel',
    chairWidth: 48,
    fabric: '#d18b50',
    trim: '#733f28',
  },
  {
    id: 'marble',
    name: { zh: '白石圆桌', en: 'Marble oval' },
    material: 'stone',
    width: 116,
    path: 'M-15 -71 C15 -71 58 -72 58 -41 C58 -15 30 -11 0 -11 C-30 -11 -58 -15 -58 -41 Q-58 -71 -15 -71 Z',
    day: ['#fffffa', '#e1dfd5'],
    night: ['#9bafb9', '#d0d4c9'],
    rim: '#849699',
    mat: '#7995a6',
    chair: 'shell',
    chairWidth: 42,
    fabric: '#9fc8d9',
    trim: '#426480',
  },
  {
    id: 'mix',
    name: { zh: '调音台', en: 'Mixing console' },
    material: 'metal',
    width: 144,
    path: 'M-59 -71 H59 L72 -58 V-22 L60 -10 H39 L32 -14 H-32 L-39 -10 H-60 L-72 -22 V-58 Z',
    day: ['#515b68', '#313e4b'],
    night: ['#344056', '#202e3a'],
    rim: '#1b2732',
    mat: '#1f2d36',
    chair: 'bucket',
    chairWidth: 46,
    fabric: '#353943',
    trim: '#ffad30',
  },
  {
    id: 'glass',
    name: { zh: '玻璃画桌', en: 'Glass drawing desk' },
    material: 'glass',
    width: 136,
    path: 'M-64 -71 H36 Q68 -71 68 -41 Q68 -11 36 -11 H-64 Q-68 -11 -68 -15 V-67 Q-68 -71 -64 -71 Z',
    day: ['#ace1d9', '#7ab3b6'],
    night: ['#587e8b', '#5ea99e'],
    rim: '#528382',
    mat: '#5d7982',
    chair: 'swivel',
    chairWidth: 37,
    fabric: '#dc847c',
    trim: '#874950',
  },
  {
    id: 'felt',
    name: { zh: '绿毡写字台', en: 'Green felt bureau' },
    material: 'felt',
    width: 140,
    path: 'M-70 -65 H-63 V-71 H63 V-65 H70 V-16 H63 V-11 H-63 V-16 H-70 Z',
    day: ['#366753', '#205645'],
    night: ['#1c4139', '#2d5a46'],
    rim: '#875433',
    mat: '#194432',
    chair: 'club',
    chairWidth: 48,
    fabric: '#477e68',
    trim: '#b88c4c',
  },
  {
    id: 'cherry',
    name: { zh: '樱木翼桌', en: 'Cherry wing desk' },
    material: 'wood',
    width: 144,
    path: 'M-72 -65 Q-72 -71 -66 -71 H55 L72 -54 V-31 Q72 -18 57 -18 H-37 Q-40 -18 -42 -14 L-44 -9 H-67 Q-72 -9 -72 -14 Z',
    day: ['#e7a47e', '#c36b4c'],
    night: ['#96503b', '#b46544'],
    rim: '#844332',
    mat: '#694239',
    chair: 'bow',
    chairWidth: 43,
    fabric: '#f0ca84',
    trim: '#864833',
  },
  {
    id: 'lab',
    name: { zh: '显微工作台', en: 'Microscope bench' },
    material: 'enamel',
    width: 132,
    path: 'M-66 -71 H66 V-11 H33 V-14 H-33 V-11 H-66 Z',
    day: ['#e2f3ee', '#c9e3dc'],
    night: ['#849e9f', '#b3cebf'],
    rim: '#3d7a7d',
    mat: '#42848a',
    chair: 'stool',
    chairWidth: 35,
    fabric: '#ed7337',
    trim: '#9c462c',
  },
  {
    id: 'bamboo',
    name: { zh: '竹编茶台', en: 'Bamboo tea table' },
    material: 'bamboo',
    width: 128,
    path: 'M-47 -71 H51 Q65 -71 64 -54 L62 -23 Q61 -11 48 -11 H-48 Q-61 -11 -62 -23 L-64 -54 Q-65 -71 -47 -71 Z',
    day: ['#f1da9b', '#d6aa56'],
    night: ['#a88446', '#bc9550'],
    rim: '#8a6233',
    mat: '#65744d',
    chair: 'cane',
    chairWidth: 41,
    fabric: '#c4cf87',
    trim: '#a7763b',
  },
  {
    id: 'photo',
    name: { zh: '摄影台', en: 'Photo desk' },
    material: 'leather',
    width: 142,
    path: 'M-71 -54 Q-71 -71 -53 -71 H66 Q71 -71 71 -66 V-15 Q71 -10 66 -10 H40 L33 -16 H-55 Q-71 -16 -71 -32 Z',
    day: ['#64707e', '#465361'],
    night: ['#384254', '#435063'],
    rim: '#283740',
    mat: '#2d3845',
    chair: 'ribbed',
    chairWidth: 44,
    fabric: '#55545d',
    trim: '#242c39',
  },
  {
    id: 'blueprint',
    name: { zh: '蓝图桌', en: 'Blueprint bench' },
    material: 'grid',
    width: 144,
    path: 'M-72 -71 H72 V-27 L57 -12 H-57 L-72 -27 Z',
    day: ['#407dad', '#275e90'],
    night: ['#295782', '#275581'],
    rim: '#b58148',
    mat: '#234f6f',
    chair: 'drafting',
    chairWidth: 40,
    fabric: '#689ab9',
    trim: '#df9f40',
  },
  {
    id: 'vinyl',
    name: { zh: '黑石唱机桌', en: 'Vinyl console' },
    material: 'stone',
    width: 144,
    path: 'M-42 -71 H50 Q72 -71 72 -49 Q72 -31 58 -22 C30 -10 -8 -12 -38 -10 C-58 -7 -72 -16 -72 -38 Q-72 -71 -42 -71 Z',
    day: ['#383c42', '#23272d'],
    night: ['#262c34', '#19242b'],
    rim: '#bd905b',
    mat: '#56353e',
    chair: 'velvet',
    chairWidth: 47,
    fabric: '#b45869',
    trim: '#62303c',
  },
] as const;
export const deskStyleCount = deskStyles.length;
type Style = (typeof deskStyles)[number];

function styleFor(index: number): Style {
  const integer = Number.isFinite(index) ? Math.trunc(index) : 0;
  return deskStyles[((integer % deskStyleCount) + deskStyleCount) % deskStyleCount];
}

function pencil(c: Pen, x: number, y: number, a: number) {
  place(
    c,
    x,
    y,
    () => {
      box(c, -1, -10, 2, 18, '#d38736', 0.4, '#73432a', 0.55);
      box(c, -1, -11, 2, 2, '#a2593c');
      c.beginPath();
      c.moveTo(-1, 8);
      c.lineTo(0, 11);
      c.lineTo(1, 8);
      c.fillStyle = ink;
      c.fill();
    },
    a
  );
}

function notebook(c: Pen, seed: number) {
  box(c, -11, -13, 22, 29, ['#c7734d', '#57716f', '#816852'][seed % 3], 1, ink, 0.8);
  box(c, -9, -13, 20, 27, white, 1, '#a38e74', 0.6);
  for (let i = -9; i < 12; i += 3) {
    line(c, -12, i, -7, i, '#6a6259', 1.1);
    line(c, -5, i, 7 - (i % 5), i, '#bfb6a0', 0.65);
  }
  box(c, -5, -10, 11, 2, '#c28457');
  pencil(c, 12, 3, 0.29);
}

function tablet(c: Pen, seed: number) {
  box(c, -11, -15, 22, 31, graphite, 2.5, ink, 1.2);
  box(c, -9, -13, 18, 26, seed % 2 ? '#cfddca' : '#f8d397', 1);
  box(c, -7, -11, 14, 8, '#709298');
  for (let y = 0; y < 9; y += 3) line(c, -6, y, y % 2 ? 3 : 6, y, '#6a7878', 1);
  circle(c, 0, 14, 0.6, white);
  line(c, 15, -11, 15, 12, '#5f584d', 2.9);
  line(c, 15, -11, 15, 11, white, 1.9);
}

function coffee(c: Pen, seed: number) {
  circle(c, 0, 0, 9.2, '#66524155');
  circle(c, 1, 1, 7, '#5a382d6e');
  const glaze = ['#fff9eb', '#729894', '#df9a4d'][seed % 3];
  circle(c, 7, 0, 2.1, 'transparent', ink, 2.7);
  circle(c, 7, 0, 2.1, 'transparent', glaze, 1.65);
  circle(c, 0, 0, 6.6, glaze, ink, 0.9);
  circle(c, 0, 0, 5, '#6f412a', '#fff5df', 1.2);
  if (seed % 2) {
    circle(c, 0, 0, 3.6, '#b88151');
    circle(c, -0.7, -0.7, 2.3, '#f6d6a2');
  }
  line(c, -2, -3, 1, -3, '#fffed8', 0.7);
}

function lamp(c: Pen, side: number, night: boolean) {
  const x = side * 59;
  circle(c, x, -56, 8, '#b5ac97', ink, 1);
  circle(c, x, -56, 5, '#606562', ink, 0.8);
  line(c, x, -56, x - side * 18, -49, ink, 4);
  line(c, x, -56, x - side * 18, -49, '#9a9c8e', 1.4);
  circle(c, x, -56, 3, '#cfc6af', ink, 0.8);
  place(
    c,
    x - side * 17,
    -46,
    () => {
      box(c, -7, -4, 14, 11, '#f5d886', 3, ink, 1);
      box(c, -8, -6, 16, 11, gradient(c, -6, 11, '#f0e8d1', '#b5b3a8'), 4, ink, 0.95);
      line(c, -6, 6, 6, 6, '#fff6c8', 1.6);
      if (night) {
        light(c, 0, 16, 31, 23, '#ffbc567a');
        light(c, 0, 7, 15, 7, '#ffd878cc');
        line(c, -6, 6, 6, 6, '#fff4c9', 2.2);
      }
    },
    side * 0.43
  );
}

function fill(c: Pen, path: string | Path2D, paint: string | CanvasGradient, edge = ink, width = 1) {
  const p = typeof path === 'string' ? new Path2D(path) : path;
  c.fillStyle = paint;
  c.fill(p);
  c.strokeStyle = edge;
  c.lineWidth = width;
  c.stroke(p);
}

function stroke(c: Pen, path: string, color: string, weight = 1) {
  c.strokeStyle = color;
  c.lineWidth = weight;
  c.stroke(new Path2D(path));
}

/** A separate seat for plans where the chair has its own position and rotation. */
export function drawChair(c: Pen, index: number) {
  const s = styleFor(index);
  const { chair, trim, fabric } = s;
  c.save();
  c.lineJoin = 'round';
  c.scale(s.chairWidth / 44, 1);
  const piping = '#fff1d98a';
  const pad = gradient(c, 9, 14, fabric, trim);
  const round = chair === 'swivel' || chair === 'stool';
  const shell = chair === 'shell' || chair === 'velvet' || chair === 'barrel';
  if (round || chair === 'drafting') {
    for (let i = 0; i < 5; i++)
      place(
        c,
        0,
        1,
        () => {
          line(c, 0, 0, 0, 21, graphite, 4.8);
          line(c, 0, 0, 0, 20, '#b5bdba', 2.3);
          box(c, -3, 18, 6, 4, graphite, 1);
        },
        i * Math.PI * 0.4
      );
  }
  shade(c, 5, 2, 3, () => {
    if (round) circle(c, 0, 2, 17, trim, ink, 1.3);
    else box(c, -21, -15, 42, 35, trim, shell ? 17 : 7, ink, 1.35);
  });
  if (round) {
    circle(c, 0, 1, 15.5, fabric, ink, 1);
    circle(c, 0, 1, 13, 'transparent', piping, 1);
  } else {
    box(c, -18.5, -14, 37, 32, fabric, shell ? 15 : 5, ink, 1);
    box(c, -17, -13, 34, 29, 'transparent', shell ? 13 : 4, piping, 0.7);
  }
  if (shell || chair === 'swivel') {
    const back =
      chair === 'swivel'
        ? 'M-20 8 Q-17 4 -13 9 Q0 17 13 9 Q18 4 20 8 Q18 22 0 23 Q-18 22 -20 8 Z'
        : 'M-22 -4 Q-18 -9 -15 -3 C-12 15 12 15 15 -3 Q18 -9 22 -4 Q24 23 0 23 Q-24 23 -22 -4 Z';
    fill(c, back, pad, ink, 1.2);
    stroke(c, 'M-17 9 Q-14 18 0 18 Q14 18 17 9', piping, 1.1);
    if (chair === 'barrel') {
      for (let j = -2; j <= 2; j++)
        place(
          c,
          0,
          0,
          () => {
            line(c, 0, 11, 0, 21, trim, 0.9);
            line(c, 1, 12, 1, 20, piping, 0.65);
          },
          j * 0.38
        );
    } else if (chair === 'velvet') {
      for (let j = -2; j <= 2; j++)
        place(
          c,
          0,
          0,
          () => {
            box(c, -4, 11, 8, 11, fabric, 4, trim, 1.2);
            line(c, -1, 13, -1, 19, '#fec2b6', 0.8);
          },
          j * 0.45
        );
    }
    if (chair === 'shell') stroke(c, 'M-20 -3 C-22 29 22 29 20 -3', '#e3f2ec', 2.4);
  } else if (chair === 'cane' || chair === 'bow' || chair === 'drafting') {
    for (const dx of [-17, 17]) line(c, dx, 6, dx, 19, graphite, 3.5);
    if (chair === 'bow') {
      stroke(c, 'M-21 0 C-24 27 24 27 21 0', ink, 6.5);
      stroke(c, 'M-21 0 C-24 27 24 27 21 0', trim, 4.3);
      stroke(c, 'M-20 2 C-20 22 20 22 20 2', '#edac70', 1.25);
      stroke(c, 'M-6 11 L0 18 L6 11', trim, 3.6);
    } else if (chair === 'drafting') {
      box(c, -20, 11, 40, 10, graphite, 4, ink, 1.1);
      for (let x = -16; x <= 16; x += 2) line(c, x, 13, x, 18, fabric, 0.75);
      fill(c, 'M-21 12 Q-4 18 21 12 V17 Q0 26 -21 17 Z', trim, ink, 1.05);
      line(c, -5, 19, 5, 19, '#ffdea1', 1.15);
    } else {
      box(c, -20, 12, 40, 10, trim, 3, ink, 1.2);
      box(c, -17, 14, 34, 6, '#eacd83', 1.5, ink, 0.8);
      for (let i = -15; i <= 15; i += 3) line(c, i, 14, i + 1, 20, trim, 0.95);
      line(c, -17, 17, 17, 17, piping, 0.8);
    }
  } else if (chair === 'bucket') {
    fill(c, 'M-22 -7 H-16 L-12 8 H12 L16 -7 H22 V13 L13 22 H-13 L-22 13 Z', fabric, ink, 1.4);
    stroke(c, 'M-20 -5 V11 L-11 19 H11 L20 11 V-5', trim, 2.8);
    box(c, -9, 13, 18, 10, graphite, 3, ink, 1);
    line(c, -5, 17, 5, 17, trim, 2);
  } else if (chair !== 'stool') {
    for (const side of [-1, 1]) {
      const x = side * 19;
      box(c, x - 3, -8, 6, 21, chair === 'club' ? fabric : graphite, 3, ink, 0.9);
      line(c, x - 1, -5, x - 1, 8, chair === 'club' ? trim : '#a9b3b1', 1.15);
    }
    box(c, -19, 11, 38, 12, pad, chair === 'ribbed' ? 3 : 6, ink, 1.3);
    line(c, -13, 13, 13, 13, piping, 1.1);
    if (chair === 'ribbed') {
      for (let i = -15; i <= 15; i += 5) line(c, i, 14, i, 21, trim, 1.5);
      box(c, -9, 17, 18, 6, fabric, 2, ink, 1);
    } else if (chair === 'club') {
      for (let i = -12; i <= 12; i += 6) circle(c, i, 16, 1.15, '#edc675', ink, 0.65);
    } else line(c, -12, 20, 12, 20, graphite, 1.2);
  }
  c.restore();
}

function surface(c: Pen, s: Style, night: boolean) {
  const { width, material, rim } = s;
  const path = new Path2D(s.path);
  const half = width / 2;
  const rand = random(width * 327);
  const edge = night ? '#1a232a' : '#56493d';
  const glint = night ? '#ffefc451' : '#fffeeca1';
  shade(c, 7, 4, 6, () => place(c, 0, 2, () => fill(c, path, rim, edge, 1.4)), night ? '#030f1c9a' : undefined);
  fill(c, path, gradient(c, -71, 62, ...(night ? s.night : s.day)), edge, 1.1);
  c.save();
  c.clip(path);
  if (material === 'wood') {
    for (let i = 0; i < 65; i++) {
      const x = -half + rand() * width,
        y = -70 + rand() * 60;
      line(c, x, y, x + 5 + rand() * 32, y, rand() > 0.43 ? '#6332152a' : '#ffe9c23d', rand() * 0.46 + 0.4);
    }
  } else if (material === 'bamboo') {
    for (let x = -half; x < half; x += 6) {
      line(c, x, -71, x, -10, '#86572977', 0.8);
      line(c, x + 1, -71, x + 1, -10, '#fff8db87', 1);
      const y = -68 + rand() * 56;
      line(c, x, y, x + 5, y, '#88612e82', 0.85);
    }
  } else if (material === 'stone') {
    for (let i = -2; i <= 2; i++)
      place(c, i * 33, -71, () => {
        stroke(
          c,
          'M-24 0 L-15 17 L-7 22 L-4 32 L7 39 L9 46 L25 62 M-7 22 L6 28 L11 34',
          s.id === 'marble' ? '#989b9f75' : '#c2b39d5e',
          1.35
        );
      });
  } else if (material === 'glass') {
    for (const x of [-64, -53, 11, 47]) {
      place(c, x, -70, () => stroke(c, 'M0 0 L-28 62', '#e6fff96e', x === 11 ? 17 : 5));
    }
    for (const y of [-63, -18]) circle(c, -61, y, 2, '#d3dfd9', '#496064');
  } else if (material === 'metal') {
    for (let y = -68; y < -11; y += 2.5) line(c, -half, y, half, y, '#dfeafb1f', 0.6);
    stroke(c, 'M-57 -69 H57 L69 -57 M-69 -57 L-57 -69', '#dbac52', 1.3);
  } else if (material === 'grid') {
    for (let x = -68; x < 70; x += 7) line(c, x, -69, x, -11, '#dcefff57', 0.65);
    for (let y = -69; y < -11; y += 7) line(c, -70, y, 70, y, '#dcefff57', 0.65);
    for (let x = -70; x < 70; x += 3) line(c, x, -16, x, x % 15 ? -13 : -11, '#f9e5bb', 0.78);
  } else if (material === 'felt' || material === 'leather') {
    c.strokeStyle = rim;
    c.lineWidth = material === 'felt' ? 11 : 5;
    c.stroke(path);
    if (material === 'leather') c.setLineDash([2.5, 2]);
    c.strokeStyle = material === 'felt' ? '#e9bf68' : '#e4d1b8';
    c.lineWidth = 0.85;
    c.translate(0, -40);
    c.scale(0.936, 0.851);
    c.translate(0, 40);
    c.stroke(path);
  } else {
    for (const x of [-63, 63]) line(c, x, -67, x, -14, '#529e9d', 2);
  }
  c.restore();
  c.save();
  c.clip(path);
  c.translate(0, 1.6);
  c.strokeStyle = glint;
  c.lineWidth = 1.1;
  c.stroke(path);
  c.restore();
}

function globe(c: Pen) {
  box(c, -10, 12, 20, 6, '#74502e', 3, ink);
  circle(c, 0, 0, 15.2, 'transparent', '#664628', 2.8);
  circle(c, 0, 0, 15.2, 'transparent', '#edc36e', 1.3);
  circle(c, 0, 0, 12.8, '#578a96', ink, 1);
  fill(c, 'M-11 -4 Q-7 -11 -2 -11 L3 -6 L-4 -1 L-4 5 L-8 1 Z M4 -1 L11 -4 Q13 4 5 9 L6 4 Z', '#d7c992', '#c8be8c', 0.6);
  stroke(c, 'M-4 -12 Q-9 0 3 12 M3 -12 Q11 0 4 12 M-12 4 Q-2 2 12 -4', '#d8eeed97', 0.8);
  stroke(c, 'M-5 -16 L-4 -13 M4 13 L5 16', '#f4cc74', 2.8);
}

function soundDesk(c: Pen) {
  for (const x of [-49, 49]) {
    box(c, x - 13, -65, 26, 22, graphite, 3, '#0f171d', 1.1);
    circle(c, x, -54, 8.8, '#eeba53', ink, 1.1);
    circle(c, x, -54, 4.1, '#38383d', ink, 0.9);
    line(c, x - 10, -63, x + 10, -63, '#8a9095', 1);
    box(c, x - 13, -40, 26, 23, '#192631', 2, '#81909a', 0.7);
  }
  for (let i = 0; i < 4; i++) {
    const x = -58 + 6 * i;
    line(c, x, -37, x, -20, '#81909a', 1.2);
    box(c, x - 2.1, -34 + ((i * 7) % 11), 4.3, 3.1, i === 2 ? '#fa7c60' : '#dbd8c1', 0.6);
    for (let j = 0; j < 3; j++)
      box(c, 38 + i * 5.7, -38 + j * 4.2, 4.5, 3.1, ['#42c4aa', '#96ccf5', '#efb855', '#d57979'][(i + j) % 4], 0.6);
  }
  box(c, 38, -25, 22, 6, white, 0.3);
  for (const x of [40, 43, 49, 52, 55]) box(c, x, -25, 1.8, 3.9, graphite);
}

function ledger(c: Pen) {
  box(c, -14, -11, 28, 23, '#b45835', 1.8, ink);
  for (const dx of [-13, 0]) {
    box(c, dx, -10, 13, 20, white, 1, '#b09378', 0.7);
    for (let j = 0; j < 6; j++) line(c, dx + 2, -7 + j * 2.6, dx + 11 - (j % 3), -7 + j * 2.6, '#867669', 0.72);
  }
  line(c, 0, -10, 0, 10, '#8a6a52', 0.8);
  line(c, 2, -10, 2, -2, '#e4a932', 1.4);
}

function fan(c: Pen) {
  box(c, -9, 8, 18, 11, '#77a297', 3, ink, 1);
  circle(c, 0, 0, 15, '#465657', ink, 1.1);
  for (let i = 0; i < 4; i++)
    place(
      c,
      0,
      0,
      () => {
        fill(c, 'M-2 -2 C-10 -4 -8 -13 1 -12 C8 -10 2 -6 2 -1 Z', '#aed7c9', '#253e40', 0.7);
      },
      (i * Math.PI) / 2
    );
  for (let i = 0; i < 8; i++) place(c, 0, 0, () => line(c, -14, 0, 14, 0, '#f1f3dc84', 0.6), (i * Math.PI) / 8);
  circle(c, 0, 0, 13.8, 'transparent', '#ecedda', 1.35);
  circle(c, 0, 0, 3.6, '#f3c789', ink, 0.9);
}

function microscope(c: Pen) {
  box(c, -12, -19, 24, 38, '#c4d4d1', 6, '#415557', 1.1);
  box(c, -14, -10, 28, 20, graphite, 2, '#121e29');
  box(c, -10, -6, 20, 11, '#a3dbd6', 1, '#457287');
  circle(c, 2, -1, 5.5, '#e0f5ea', '#d9eeef', 0.8);
  line(c, -6, -14, 2, -1, graphite, 9);
  line(c, -6, -14, 2, -1, white, 6.2);
  circle(c, 2, -1, 5, graphite, '#a3b8ae', 1.5);
  circle(c, 2, -1, 2.3, '#55a6c9', ink);
  for (const x of [-6, 6]) {
    line(c, 1, 1, x, 11, graphite, 4);
    circle(c, x, 11, 4.5, '#293d48', '#748984', 1);
    circle(c, x, 11, 2.7, '#161d29', '#6d8da2', 1);
  }
}

function teaSet(c: Pen) {
  box(c, -12, -18, 24, 36, '#85532d', 3, ink, 1);
  for (let y = -15; y <= 15; y += 3) line(c, -10, y, 10, y, '#bf8b4d', 1.65);
  circle(c, 0, 6, 8, '#b45834', '#632717', 1);
  stroke(c, 'M5 2 Q13 1 8 10 L6 11 M-4 2 L-10 -3', '#73351d', 3.2);
  circle(c, 0, 5, 5.4, '#bc6844', '#77381d', 0.8);
  circle(c, 0, 5, 1.8, '#70311e');
  for (const x of [-5, 5]) circle(c, x, -9, 3.7, '#bd6c31', '#f3e5be', 1.5);
}

function camera(c: Pen) {
  box(c, -16, -13, 32, 27, '#181f22', 3, '#0a1012');
  box(c, -14, -16, 12, 18, '#2e3636', 2, '#11181b');
  box(c, -3, -17, 12, 8, '#59605f', 2, '#0d171a');
  circle(c, -11, -10, 2.5, '#de6743', '#11191b', 0.8);
  circle(c, 3, 2, 13.6, '#414748', '#1a2124', 1.3);
  circle(c, 3, 2, 11, '#162531', '#aeb8b5', 1.3);
  circle(c, 3, 2, 8, '#1e3447', '#0b1219', 1.8);
  circle(c, 3, 2, 5, '#0d1722', '#356c80', 1.5);
  circle(c, 0, -1, 2.1, '#c8f5f3c4');
}

function turntable(c: Pen) {
  box(c, -17, -18, 34, 36, '#8b5d43', 3, '#151719');
  circle(c, -2, 0, 14.7, '#171e25', '#e8c995', 1.2);
  for (const r of [7, 9, 11, 13]) circle(c, -2, 0, r, 'transparent', '#535a61', 0.75);
  fill(c, 'M-2 0 L-13 -8 L-8 -12 Z M-2 0 L8 9 L4 12 Z', '#b2bec634', 'transparent');
  circle(c, -2, 0, 5.7, '#dc6460', '#f1bf7d', 0.9);
  circle(c, -2, 0, 1.2, '#edc667');
  stroke(c, 'M13 -13 L13 -4 L6 5', '#161e23', 3.2);
  stroke(c, 'M13 -13 L13 -4 L6 5', '#d2d7c8', 1.5);
  circle(c, 13, -13, 2.6, '#efc872', ink, 0.8);
}

function accessories(c: Pen, s: Style, night: boolean) {
  function prop(x: number, y: number, draw: (c: Pen) => void, angle = 0) {
    shade(c, 2, 1, 1.6, () => place(c, x, y, draw, angle));
  }
  switch (s.id) {
    case 'oak':
      plant(c, 55, -54, 13, 0);
      prop(-51, -37, () => notebook(c, 0), -0.12);
      prop(53, -26, () => coffee(c, 0), 0.64);
      break;
    case 'walnut':
      lamp(c, 1, night);
      prop(51, -26, () => coffee(c, 1), 0.4);
      prop(-49, -42, globe, -0.14);
      break;
    case 'marble':
      plant(c, -42, -42, 12, 11);
      prop(43, -40, () => coffee(c, 1), 0.9);
      break;
    case 'mix':
      soundDesk(c);
      break;
    case 'glass':
      lamp(c, 1, night);
      prop(-50, -38, () => tablet(c, 4), 0.07);
      for (let i = 0; i < 5; i++)
        place(
          c,
          39,
          -20,
          () => {
            box(c, -4, -15, 8, 18, ['#dc6954', '#e9ad42', '#87ae65', '#569baa', '#9b70a8'][i], 1, white, 0.8);
          },
          0.04 + i * 0.33
        );
      circle(c, 39, -20, 1.7, white, ink, 0.7);
      break;
    case 'felt':
      prop(-47, -40, ledger, -0.1);
      circle(c, 46, -45, 8, '#d7a64b', ink);
      line(c, 46, -45, 46, -56, '#e8c683', 2.8);
      box(c, 33, -62, 26, 12, gradient(c, -62, 13, '#9ac370', '#218258', '#103f31'), 5, '#dda54c', 1.45);
      if (night) light(c, 46, -44, 28, 24, '#ffdb817f');
      line(c, 36, -51, 56, -51, '#ffe2a0', 1.75);
      prop(47, -28, () => pencil(c, 0, 0, 1.27));
      break;
    case 'cherry':
      prop(50, -44, fan);
      prop(
        -51,
        -39,
        () => {
          box(c, -12, -9, 21, 23, white, 1, '#9b8464');
          box(c, -9, -13, 22, 23, '#47637b', 1, ink, 0.9);
          box(c, -7, -13, 19, 22, '#557f95', 1);
          box(c, -4, -9, 11, 4, '#f8edca');
          pencil(c, 15, 5, 0.2);
        },
        -0.17
      );
      break;
    case 'lab':
      prop(-47, -40, microscope);
      prop(47, -39, () => {
        box(c, -10, -17, 20, 34, '#558892', 3, ink, 0.8);
        for (let i = 0; i < 6; i++) {
          const x = i % 2 ? 4.5 : -4.5,
            y = Math.floor(i / 2) * 10 - 10;
          circle(c, x, y, 3.8, white, graphite, 0.7);
          circle(c, x, y, 2.9, ['#e18c50', '#dc6477', '#3679a9', '#72c4b2', '#e4c344', '#a376a6'][i]);
        }
      });
      break;
    case 'bamboo':
      prop(-46, -41, teaSet);
      plant(c, 47, -52, 13, 1);
      circle(c, 46, -27, 7, white, '#85613b', 0.9);
      circle(c, 46, -27, 5.2, '#99a248');
      break;
    case 'photo':
      prop(-50, -42, camera, -0.13);
      for (let i = 0; i < 2; i++)
        prop(
          45 + i * 5,
          -49 + i * 17,
          () => {
            box(c, -11, -13, 22, 25, white, 0.5, '#c2c7bd', 0.7);
            box(c, -9, -11, 18, 17, i ? '#f8c376' : '#5f9eb7');
            circle(c, 4, -6, 3, '#ffeab9');
            fill(c, 'M-9 6 V0 L-4 -5 L4 1 L9 -2 V6 Z', i ? '#955042' : '#344b5b', 'transparent');
          },
          i ? 0.16 : -0.15
        );
      break;
    case 'blueprint':
      prop(
        -51,
        -44,
        () => {
          box(c, -14, -16, 28, 30, white, 0.4, ink, 0.8);
          stroke(c, 'M-10 -12 H10 V9 H-10 Z M-10 -2 H-3 M1 -2 H10 M-3 -12 V-2 M3 -2 V3 M3 6 V9', '#417fa3', 1.25);
          box(c, -16, -17, 5.6, 33, gradient(c, -16, 30, '#f9efd7', '#d9d6c4'), 2, '#878876', 0.75);
        },
        -0.12
      );
      stroke(c, 'M36 -33 V-60 L62 -33 Z', '#e79425', 5.8);
      stroke(c, 'M36 -33 V-60 L62 -33 Z', '#ffd882', 2.3);
      pencil(c, 45, -23, 1.37);
      break;
    case 'vinyl':
      prop(-50, -41, turntable);
      prop(
        47,
        -46,
        () => {
          stroke(c, 'M-11 6 C-18 -19 18 -19 11 6', '#0e181e', 6.5);
          stroke(c, 'M-11 6 C-18 -19 18 -19 11 6', '#bf995d', 2.1);
          for (const x of [-9, 9]) {
            box(c, x - 5, -2, 10, 15, '#262630', 4, '#c49960');
            box(c, x - 2.6, 0, 5.2, 11, '#8c3c53', 2.3);
          }
        },
        0.13
      );
      break;
  }
}

export function drawDesk(c: Pen, desk: Desk, index: number, night = false, chair = true) {
  const style = styleFor(index);
  const darkKeys = ['metal', 'grid', 'leather'].includes(style.material) || style.id === 'vinyl';
  const key = darkKeys ? '#34414b' : white;
  const bezel = ['glass', 'enamel'].includes(style.material) || style.id === 'marble' ? '#d6dfdd' : '#29312f';
  place(c, desk.x, desk.y, () => {
    c.lineJoin = 'round';
    if (chair) drawChair(c, index);
    surface(c, style, night);
    box(c, -32, -36, 64, 20, style.mat, 3, ink, 0.9);
    box(c, -31, -35, 62, 18, 'transparent', 2, '#fff8e243', 0.75);
    // Place the lamp's light pool below the display, including when the desk is vacant.
    accessories(c, style, night);
    // Tapered monitor arms and rim. Keep the glass aligned to the live miniature.
    box(c, -11, -59, 22, 21, '#595e57', 3, ink, 1);
    line(c, -9, -40, 9, -40, '#acb4a6', 0.95);
    shade(c, 3, 1.5, 3, () => box(c, -29, -66, 58, 25, '#484d4b', 2, ink, 1.2));
    box(c, -29, -67, 58, 24, bezel, 2, ink, 1.3);
    line(c, -26, -66, 26, -66, '#a0b1aa', 1.1);
    box(c, -26, -64, 52, 18, '#1b2827', 0.8);
    box(c, -2, -45, 4, 1, '#8c9588');
    // Key grid, spacebar and mouse. The worker's hands share this anchor across desks.
    box(c, -16, -29, 32, 11, darkKeys ? '#798482' : '#aaa99a', 1.3, ink, 0.85);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 11; i++) box(c, -14.8 + i * 2.7, -28 + j * 2.45, 2.14, 1.91, key, 0.38);
    box(c, -6, -20.42, 12, 1.67, darkKeys ? style.trim : key, 0.4);
    box(c, 20, -29, 7.5, 12, gradient(c, -29, 12, key, darkKeys ? '#28323a' : '#c2beb1'), 3.7, ink, 0.8);
    line(c, 24, -28, 24, -24, darkKeys ? '#97b0be' : '#665a50', 0.65);
  });
}

/** Tiny screens encode the actual state. The expanded monitor shows the corresponding records. */
export function drawScreen(
  c: Pen,
  desk: Desk,
  state: WorkState | undefined,
  seed: number,
  time: number,
  night = false
) {
  const x = desk.x - 26,
    y = desk.y - 64;
  const lit = state === 'active';
  if (!state || state === 'idle') return;
  const hue = lit ? '#8bffce' : state === 'failed' ? '#ff896f' : state === 'waiting' ? '#ffca77' : '#abc6cc';
  if (night && (lit || state === 'waiting' || state === 'failed')) {
    light(c, desk.x, y + 13, 55, 30, hue + '56');
    light(c, desk.x, y + 24, 37, 27, hue + '49');
  }
  const bg = lit ? (night ? '#176060' : '#173f40') : '#233434';
  box(c, x, y, 52, 18, bg, 0.9);
  box(c, x + 1, y + 1, 9, 16, '#ffffff18', 0.4);
  for (let i = 0; i < 4; i++) line(c, x + 3, y + 3 + i * 3, x + 8 - (i % 2) * 2, y + 3 + i * 3, '#d1e3da80', 0.95);
  const n = lit ? Math.floor(time * 3 + (seed % 10)) % 7 : 0;
  for (let row = 0; row < 5; row++) {
    const j = (row + seed + n) % 9;
    const start = x + 13 + (j % 3) * 2,
      end = start + 5 + j * 1.56;
    const v = y + 3 + row * 2.8;
    line(c, start, v, end, v, row === 1 ? hue : '#92b5b4', 1.48);
    if (j % 2) line(c, end + 2, v, end + 9, v, lit ? '#f3c695' : '#78817a', 1.28);
  }
  circle(c, x + 50, y + 19.6, 1.08, hue);
  if (lit) box(c, x, y + 17, 52, 13, gradient(c, y + 17, 13, '#96ffcf49', '#96ffcf00'));
}
