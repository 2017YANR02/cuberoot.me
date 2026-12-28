// Orthographic furniture symbols, drawn once with the floor. All dimensions include trim.
type Pen = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const timber = '#6d4834';
const steel = '#354447';
const porcelain = '#fff9e9';

function place(c: Pen, x: number, y: number, angle: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  draw();
  c.restore();
}

function wash(c: Pen, x: number, y: number, w: number, h: number, ...colors: string[]) {
  const gradient = c.createLinearGradient(x, y, x + w, y + h);
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

function box(x: number, y: number, w: number, h: number, r: number) {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
}

function disc(x: number, y: number, radius: number) {
  const p = new Path2D();
  p.arc(x, y, radius, 0, Math.PI * 2);
  return p;
}

function line(c: Pen, path: Path2D | string, color: Paint, width = .75) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(typeof path === 'string' ? new Path2D(path) : path);
}

// Shadow offsets use device pixels, independent of the transform of the current symbol.
function paint(c: Pen, path: Path2D | string, color: Paint, edge?: string, lift = 0) {
  const p = typeof path === 'string' ? new Path2D(path) : path;
  if (lift) {
    c.save();
    const { a, b } = c.getTransform();
    const d = lift * Math.hypot(a, b);
    c.shadowColor = '#39251566';
    c.shadowBlur = d * 1.45;
    c.shadowOffsetX = d * .62;
    c.shadowOffsetY = d;
  }
  c.fillStyle = color;
  c.fill(p);
  if (lift) c.restore();
  if (edge) line(c, p, edge, .85);
}

// The same flecks and grain at every zoom, without a repeating tile.
function speck(n: number) {
  return Math.abs(Math.sin(n * 291.17) * 19378.34) % 1;
}

function wood(c: Pen, top: Path2D, w: number, h: number, finish: Paint) {
  paint(c, top, finish, timber, 3.8);
  c.save();
  c.clip(top);
  for (let i = 0; i < h; i++) {
    const y = i + speck(3 * i);
    const x = w * (speck(3 * i + 1) - .19);
    const length = w * (.08 + .4 * speck(3 * i + 2));
    const dy = 2.1 * Math.sin(i * 13);
    const grain = new Path2D();
    grain.moveTo(x, y);
    grain.bezierCurveTo(x + length * .48, y + dy, x + length * .75, y - dy, x + length, y);
    line(c, grain, i % 3 === 0 ? '#ffefc444' : '#78472926', .3 + (i % 4) * .1);
  }
  c.restore();
}

function coffee(c: Pen, x: number, y: number, angle: number) {
  place(c, x, y, angle, () => {
    paint(c, disc(0, 0, 5.8), '#e8dfc9', '#927965', 1.3);
    line(c, disc(0, 0, 5), porcelain, .6);
    line(c, 'M3 -1 Q7 -1 4.7 1 L3 1', '#8f7764', 1.95);
    line(c, 'M3 -1 Q7 -1 4.7 1 L3 1', porcelain, .95);
    paint(c, disc(0, 0, 3.9), porcelain, '#a3977c', .8);
    paint(c, disc(0, 0, 3.1), wash(c, -2, -2, 4, 4, '#412317', '#985630'));
    line(c, 'M-1.8 1.2 Q-.7 3 1.3 1.8', '#e5ad74', .72);
  });
}

function chair(c: Pen, x: number, y: number, angle: number) {
  place(c, x, y, angle, () => {
    const shell = box(-16, -14, 32, 30, 8);
    paint(c, shell, '#475e64', '#293d47', 3.1);
    paint(c, box(-14, -11, 28, 25.5, 6), wash(c, -10, -11, 8, 26, '#556f79', '#96acb2', '#7a929d'), steel);
    line(c, box(-12.6, -10, 25.2, 22.8, 5), '#e2eae75c', .6);
    for (const side of [-1, 1]) {
      paint(c, box(side * 16 - 2, -7, 4, 16.5, 1.7), '#384950', '#26353d');
      line(c, box(side * 16 - .84, -5.7, 1.68, 13.7, .8), '#829291', .68);
    }
    const back = 'M-17 -9 Q-17.8 -15 -12 -16.6 Q0 -19.7 12 -16.6 Q17.8 -15 17 -9 Q16 -6 12 -8 Q0 -13.7 -12 -8 Q-16 -6 -17 -9Z';
    paint(c, back, wash(c, 0, -18, 0, 10, '#b0c1c0', '#778f9c', '#4d626c'), steel, 1.2);
    line(c, 'M-15 -12 Q-12 -15.8 0 -15.8 Q12 -15.8 15 -12', '#dbe6df9c', .82);
  });
}

function laptop(c: Pen, x: number, y: number, angle: number) {
  place(c, x, y, angle, () => {
    paint(c, box(-13, -10, 26, 20, 1.6), wash(c, 0, -8, 4, 18, '#8d9898', '#e5e8df'), steel, 1.6);
    paint(c, box(-13, -10, 26, 5, .9), steel);
    paint(c, box(-12, -9.4, 24, 3.2, .5), '#193038');
    line(c, 'M-10 -8 L-6 -8 M-8 -6.8 L-1 -6.8', '#8fd7bd', .72);
    paint(c, 'M5 -9.3 H10 L6 -6.1 H1Z', '#85a7b768');
    paint(c, box(-11.5, -3.9, 23, 8, .6), '#4a565d');
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 11; i++) {
        paint(c, box(-11 + i * 2, -3.55 + j * 1.91, 1.55, 1.48, .2), '#202f39');
      }
    }
    line(c, box(-4.25, 5.1, 8.5, 3.7, .5), '#878e8f', .52);
  });
}

/** Eight chairs and oak conference table in a 290 × 136 footprint. */
export function conference(c: Pen): void {
  place(c, 0, 0, 0, () => {
    for (const [x, angle] of [[77, -.08], [143, .04], [211, -.01]] as const) {
      chair(c, x, 20, angle);
      chair(c, 290 - x, 116, Math.PI + angle * .75);
    }
    chair(c, 20, 69, -Math.PI * .5 + .03);
    chair(c, 270, 67, Math.PI * .5 - .06);

    wood(c, box(31, 30, 228, 76, 17), 290, 136, wash(c, 30, 27, 40, 90, '#efd6ac', '#e2ba86', '#d5a373'));
    line(c, box(32.6, 31.4, 224.8, 72.9, 15.6), wash(c, 0, 34, 5, 68, '#f7e1bd', '#946344a6'), 1.05);
    line(c, 'M40 76 C50 76 50 74 55 74 S62 76 71 76 M49 76 Q56 73 61 76 Q56 79 49 76', '#8b5b393b', .55);
    line(c, 'M209 68 C220 69 224 67 231 67 S241 71 252 69 M225 69 Q232 66 238 69 Q231 72 225 69', '#8b5b393b', .55);
    // A recessed power rail sits between the working positions.
    paint(c, box(127, 63.5, 36, 9, 2.6), '#867665', '#6e5540');
    paint(c, box(128.5, 64.5, 33, 6.7, 1.7), steel);
    for (const x of [133, 141, 149, 157]) {
      paint(c, disc(x, 68, 2.65), '#26363b', '#8d9a91');
      for (const dx of [-1, 1]) paint(c, disc(x + dx, 68, .49), '#b8c4ba');
    }
    laptop(c, 80, 87, .035);
    laptop(c, 211, 48, Math.PI + .095);
    coffee(c, 104, 83, .46);
    coffee(c, 50, 53, 2.21);
    coffee(c, 187, 48, Math.PI);

    // Marked-up floor plan, sketchbook and folio.
    place(c, 141, 46, -.086, () => {
      paint(c, box(-17, -11, 34, 22, .3), porcelain, '#bca381', 1.3);
      line(c, 'M-13 -8 H12 V8 H-13 Z M-12 1 H-6 M-4 1 H0 V-8 M4 1 H12 M-6 1 V8 M5 1 V5', '#547681', 1.1);
      line(c, 'M-1 -7 V-1 H-8 V-6 H-3 M-12 7 V3 H-8 V7 M2.5 -5.2 H8.5 V-1.3 H2.5 Z', '#9ba79f', .6);
      paint(c, box(7, 2.8, 3.6, 3.6, .5), '#d37850');
      line(c, 'M-16 -6 V7 M-17 4 H-15 M-17 0 H-15', '#beae8c', .55);
      line(c, 'M19 -8 L20 6', '#3c555a', 1.6);
      line(c, 'M19 -8 L19.1 -6', '#c38d46', 1.6);
    });
    place(c, 206, 86, .1, () => {
      paint(c, box(-12, -10, 24, 20, 1.5), '#b95e38', '#7b5039', 1.3);
      for (const dx of [-11, .3]) {
        paint(c, box(dx, -9.5, 10.7, 18.3, .85), porcelain);
        for (const y of [-6, -3.7, -1.4, .9, 3.2]) line(c, box(dx + 1.8, y, 7, .16, .08), '#99a8a5', .45);
      }
      line(c, 'M0 -9 V8', '#ad947e', .82);
      line(c, 'M15 -5 L14 9', '#394950', 1.65);
    });
    place(c, 76, 47, -.11, () => {
      paint(c, box(-8, -10, 16, 20, 1.6), '#557a69', '#455e52', 1.2);
      line(c, 'M-5 -9 V9', '#2f4e45');
      paint(c, box(-2, -6, 7, 3.1, .4), '#e2c8a1');
    });
  });
}

/** 268 × 56 stone worktop with a coffee station, sink and microwave. */
export function pantry(c: Pen): void {
  place(c, 0, 0, 0, () => {
    paint(c, box(.65, .65, 266.7, 54.7, 3.6), '#bea789', '#736055', 3);
    paint(c, box(.65, .65, 266.7, 51.5, 3.6), wash(c, 0, 0, 10, 51, '#e5dfcf', '#fbf4e3', '#e7dfcb'), '#a69a86');
    const quartz = ['#b891696a', '#6d8d844a', '#a08d7d40'] as const;
    for (let i = 0; i < 232; i++) {
      const fleck = new Path2D();
      fleck.ellipse(4 + speck(3 * i) * 260, 3 + speck(3 * i + 1) * 47, .3 + speck(3 * i + 2), .43, i, 0, 2 * Math.PI);
      paint(c, fleck, quartz[i % 3]!);
    }
    line(c, 'M3 3 H264', '#fff9eb');
    line(c, 'M67 52 V55 M133 52 V55 M200 52 V55', '#715b4a');

    // Chrome drip tray, walnut sides, pressure dial and portafilter.
    paint(c, box(8, 5, 52, 40, 3.7), '#33403f', '#263234', 2.1);
    paint(c, box(12, 21, 44, 21.5, 1.8), '#8c9996');
    for (let i = 14.5; i < 56; i += 2.15) line(c, box(i, 26, .16, 14, .08), '#304345', .85);
    paint(c, box(8, 5, 52, 20, 3), wash(c, 0, 5, 0, 20, '#7c9692', '#435555', '#263437'), steel, 1.5);
    for (const x of [9, 55]) paint(c, box(x, 6.5, 3.7, 17, 1.6), '#b27647', '#63442b');
    for (const x of [18, 22, 26, 30, 44, 48]) line(c, box(x, 9, .2, 5, .1), '#24383a');
    paint(c, disc(36, 13, 4.6), porcelain, '#222d2e');
    line(c, 'M36 13 L34.5 10.6', '#794434', 1.25);
    for (const x of [19, 24, 29, 42, 47]) paint(c, disc(x, 20, 1.28), x === 24 ? '#83d8b6' : '#e8d09b');
    coffee(c, 24, 32.5, .74);
    paint(c, disc(43, 28, 4.4), '#c6ccc2', steel);
    line(c, 'M43 28 L49 40', '#1b2b2e', 3.9);
    line(c, 'M43 28 L45 32', '#d5ccbb', 2.1);
    for (const [x, y] of [[73, 14], [86, 14], [73, 28], [86, 28]] as const) {
      paint(c, box(x - 1.3, y - 6.5, 2.6, 5, 1.3), porcelain, '#9d8b78');
      paint(c, disc(x, y, 4.9), porcelain, '#9d8b78', 1.3);
      paint(c, disc(x, y, 3.5), wash(c, x - 2, y - 2, 4, 4, '#aca38f', '#f0e9d7'));
    }
    // Curved stoneware dish with citrus and apples.
    paint(c, disc(109, 29, 15.5), '#b07549', '#804d33', 2);
    line(c, disc(109, 29, 13.7), '#fed79d', 1.8);
    for (const [x, y, fruit] of [[104, 22, '#edab35'], [114, 23, '#bd5b3c'], [117, 32, '#df812d'],
      [109, 37, '#a6b05b'], [101, 31, '#d76943'], [109, 29, '#f7b938']] as const) {
      paint(c, disc(x, y, 5), wash(c, x - 4, y - 4, 8, 8, fruit, fruit, '#9f602b'), '#955e2e', .9);
      paint(c, disc(x - 1.8, y - 1.9, 1.3), '#fff7c693');
      line(c, box(x + .1, y - 2.4, .4, 1.5, .2), '#6a6234');
    }

    // Ribbed stainless drainer and inset basin.
    paint(c, box(136, 10, 66, 36, 4), wash(c, 136, 10, 57, 20, '#d6d9ce', '#a1b0ad', '#e5e8de'), '#646d6b');
    for (let x = 140; x < 157; x += 3) {
      line(c, box(x, 14, .9, 28, .45), '#778682', .58);
      line(c, box(x + 1, 14, .42, 28, .21), '#f2f4e4', .43);
    }
    paint(c, box(160, 12.8, 39, 30.4, 4.5), wash(c, 161, 15, 22, 25, '#546767', '#91a19d', '#d4d8ce'), '#4d6060');
    line(c, box(163, 15.6, 33.3, 24.7, 3.8), '#51656277', .8);
    paint(c, disc(180, 30, 3.1), '#526360', '#efeedf');
    paint(c, disc(180, 30, 1.2), '#b5c5bf');
    paint(c, disc(178, 7, 3.7), '#566867', steel);
    line(c, 'M178 7 H184 M178 7 V22', steel, 4.3);
    line(c, 'M178 7 H184 M178 7 V22', porcelain, 2.5);
    paint(c, disc(178, 22, 1.65), '#bbc4bc');
    // Plan cutaway keeps the turntable and the two dials legible from above.
    paint(c, box(211, 6, 49, 39, 3.3), '#636e6e', '#334044', 2.6);
    paint(c, box(212, 6.8, 46.9, 36.8, 2.5), wash(c, 211, 8, 10, 35, '#e9e8df', '#b3bdb6'), '#737e7d');
    paint(c, box(214, 10, 33.5, 29.7, 2.8), '#243438', '#75837d');
    paint(c, disc(230.8, 24.5, 12.7), '#52605e', '#808f88');
    line(c, disc(230.8, 24.5, 10.3), '#7d908c', .7);
    paint(c, 'M216 31 L235 11 H242 L216 38 Z', '#c0dacf3d');
    paint(c, box(250, 11, 6, 4, .6), '#193437');
    line(c, 'M251.5 13 H254.8', '#93dfb1', 1.1);
    for (const y of [22, 33]) {
      paint(c, disc(253, y, 3.3), '#535f60', '#464f4e');
      line(c, box(253, y - 2.8, .2, 2.5, .1), porcelain, .78);
    }
    paint(c, box(217, 41, 26, 3.5, 1.4), '#f7eee1', '#566566', .7);
  });
}

function pillow(c: Pen, x: number, y: number, angle: number, rust: boolean) {
  place(c, x, y, angle, () => {
    const edge = new Path2D('M-11 -11 Q0 -9.5 11 -11 Q9.8 0 11 11 Q0 9.8 -11 11 Q-9.6 0 -11 -11Z');
    const cover = rust
      ? wash(c, -9, -10, 10, 20, '#f3af76', '#ce7049', '#a9452d')
      : wash(c, -9, -10, 10, 20, '#fff6dd', '#f4e5bf', '#d6bd98');
    paint(c, edge, cover, '#50493a', 2.2);
    c.clip(edge);
    if (rust) {
      for (const y of [-6, 0, 6]) {
        place(c, 0, y, 0, () => line(c, 'M-12 0 L-8 -3 L-4 0 L0 -3 L4 0 L8 -3 L12 0', '#ffd292', 1.1));
      }
    } else {
      for (const y of [-6, -3, 4, 7]) line(c, box(-12, y, 24, .5, .24), '#728774', 1.25);
    }
    line(c, 'M-10 -10 L-6 -6 M-10 10 L-6 6 M10 10 L6 6 M10 -10 L6 -6', '#53332b60', .8);
    line(c, 'M-10 -10 Q-9 0 -10 10 M-10 -10 Q0 -9 10 -10', '#fff2d799', .7);
  });
}

/** 164 × 62 three-seat sofa, facing down the page. */
export function sofa(c: Pen): void {
  place(c, 0, 0, 0, () => {
    paint(c, box(.8, .8, 162.4, 60.4, 8), '#23453c', '#1d352f', 3.6);
    for (let i = 0; i < 3; i++) {
      place(c, 13.9 + i * 45.4, 0, 0, () => {
        paint(c, box(.3, 11, 44.8, 48.5, 5), wash(c, 0, 14, 4, 45, '#244539', '#517b67', '#608674', '#35594e'), '#1d4038');
        line(c, box(1.9, 13, 41.4, 44.6, 4), '#b5c8a36c', .66);
        for (const x of [12, 34]) {
          const tuft = c.createRadialGradient(x, 36, .4, x, 36, 6);
          tuft.addColorStop(0, '#1638309e');
          tuft.addColorStop(1, '#16383000');
          paint(c, disc(x, 36, 6), tuft);
          paint(c, disc(x, 36.4, 1.4), '#a6b39a7a');
          paint(c, disc(x, 36, 1.32), '#324f42');
        }
        paint(c, box(.05, 1.3, 45.1, 16.6, 5.1), wash(c, 0, 1, .4, 16, '#8aa18b', '#547966', '#315448'), '#203d34', 1.6);
        line(c, 'M4 4 Q22 2.6 41 4', '#d0deb456', .93);
      });
    }
    for (const x of [1.5, 149.2]) {
      paint(c, box(x, 2.8, 13.3, 56.9, 5.6), wash(c, x, 0, 13, 0, '#698f79', '#507761', '#345448'), '#213b33', 1.5);
      line(c, box(x + 1.8, 4.6, 9.7, 53, 4), '#a5bea45c', .74);
    }
    pillow(c, 29, 24, .26, false);
    pillow(c, 134, 25, -.29, true);
  });
}

/** Walnut tea table, 92 × 48. */
export function teaTable(c: Pen): void {
  place(c, 0, 0, 0, () => {
    wood(c, box(.65, .65, 90.7, 46.7, 23.35), 92, 48, wash(c, 0, 0, 7, 46, '#d5a074', '#bd8258', '#a66d4a'));
    line(c, box(2.3, 2.3, 87.4, 43.4, 21.7), '#ffdc9c', .85);
    place(c, 33, 24, .2, () => {
      paint(c, box(-9, -14, 22, 29, .6), '#496856', timber, 1.2);
    });
    place(c, 31, 23.3, -.13, () => {
      paint(c, box(-11, -14, 22, 28, .6), porcelain, '#7c5639', 1.2);
      paint(c, box(-8, -10.8, 9, 2, .3), '#30413d');
      paint(c, disc(1, 2, 7.2), '#dd8153');
      paint(c, 'M-8 10 V7 L-1 1 L5 7 L8 4 V10 Z', '#50766b');
      line(c, 'M-7 -6 H6', '#bca990', .72);
    });
    place(c, 64, 23, .7, () => {
      c.scale(1.4, 1.4);
      coffee(c, 0, 0, 0);
    });
  });
}
