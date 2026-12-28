// Plan view, in the same drawing units as the desks. The origin is the crown.
type Pen = CanvasRenderingContext2D;
type Dye = readonly [base: string, shade: string, sun: string];

const ink = '#382d2b';
const cast = '#48312336';
const shell = '#fff3d9';
const wool: Dye[] = [
  ['#43867d', '#295153', '#83b7a0'], ['#f2e0bb', '#b0916b', '#fff6dc'],
  ['#557ea4', '#344765', '#97b8d0'], ['#c7614f', '#803e38', '#f59973'],
  ['#828f5b', '#4e613e', '#b9bf7b'], ['#dca442', '#a36127', '#fada84'],
  ['#9d7a99', '#654966', '#dcb0c2'], ['#454f68', '#2a2c40', '#80889e'],
];
const skin: Dye[] = [
  ['#f6bf8e', '#c27d54', '#ffdcab'], ['#bd774f', '#8d4c32', '#eda878'],
  ['#f1a673', '#bf664b', '#ffd39f'], ['#975637', '#693825', '#c38355'],
];
const hair: Dye[] = [
  ['#483332', '#302025', '#91644c'], ['#704233', '#472523', '#bb7852'],
  ['#37343e', '#27242e', '#746875'], ['#d89d54', '#935c32', '#ffda89'],
  ['#a34e31', '#602d28', '#ec8d53'], ['#c2ad9a', '#887570', '#fff0cf'],
];

// Reuse the hand-drawn outlines. All motion is in transforms, never in path keys.
const outlines = new Map<string, Path2D>();
function path(d: string) {
  let p = outlines.get(d);
  if (!p) {
    p = new Path2D(d);
    outlines.set(d, p);
  }
  return p;
}

function line(c: Pen, d: string, color: string, width = 1) {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke(path(d));
}

function paint(c: Pen, d: string, color: string, edge = 0) {
  c.fillStyle = color;
  c.fill(path(d));
  if (edge) line(c, d, ink, edge);
}

function shoulders(c: Pen, [base, dark, light]: Dye, hoodie: boolean) {
  paint(c, 'M-19 7Q-22 0-17-5Q-11-8-3-7L13-6Q21-5 20 5C19 15 11 16 1 16S-16 15-19 7Z', dark, 1.3);
  paint(c, 'M-19 5Q-20-6-12-6L11-6Q19-5 19 3L15 2Q13 12 5 13L-9 12L-14 8L-15 3Z', base);
  paint(c, 'M-19 2Q-18-5-12-5L-9 1L-15-1L-17 3L-16 7Z', light);
  line(c, 'M-14 7L-14 10M14 5L16 9', dark, 1.3);
  if (hoodie) {
    paint(c, 'M-12 5C-10 16-5 15 1 17Q12 16 12 4Z', dark, 1);
    paint(c, 'M-10 6Q-7 15 1 15L-1 13L5 14L10 8Z', base);
    line(c, 'M-9 9L-7 12L-3 13', light);
  }
}

// Contract the forearm towards the key being struck while keeping the elbow planted.
function arm(c: Pen, side: number, x: number, y: number, cloth: Dye, tone: Dye, watch: boolean) {
  const dx = x - 17 * side;
  const dy = y + 6;
  c.save();
  c.translate(17 * side, -6);
  c.rotate(Math.atan2(dx, -dy));
  c.scale(side, Math.hypot(dx, dy) / 16);
  paint(c, 'M-3 9Q-6 6-4-3L-2-12L-4-15L-3-18L-1-20L3-19L4-16L3-12L5 0L5 7Z', cast);
  paint(c, 'M-3-6L-3-13Q-5-15-3-16L-2-16L-2-18L0-19L3-18L3-13L3-5Z', tone[0], 1);
  paint(c, 'M-1-17L0-18L2-17L2-15L-1-15Z', tone[2]);
  line(c, 'M0-18V-16M-2-15L-1-14M-2-11L2-11', tone[1], .8);
  paint(c, 'M-4 7Q-6 3-4-8L4-8Q6 3 4 8Z', cloth[0], 1.1);
  paint(c, 'M1-7L4-7L4 3L2 6L2-3L0-4Z', cloth[1]);
  line(c, 'M-4-5L4-5', cloth[1]);
  line(c, 'M-3 0L-3-6L0-7', cloth[2], 1.4);
  if (watch) {
    line(c, 'M-3-10H3', ink, 2);
    paint(c, 'M-1.7-12H1.7V-8.5H-1.7Z', '#84abae', .9);
  }
  c.restore();
}

function headset(c: Pen) {
  line(c, 'M-13-1C-7 5 7 5 13-1', '#242635', 3.6);
  line(c, 'M-12-1C-6 4 6 4 12-1', '#868591', 1.1);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    paint(c, 'M12-7Q17-7 17-4V2Q17 5 13 5L11 3V-5Z', '#363747', 1.2);
    paint(c, 'M12-4Q14-7 16-4V1L14 3H12Z', '#757680');
    line(c, 'M13-3V1', '#f8c65b', 1.6);
    c.restore();
  }
}

function beanie(c: Pen, [base, dark, light]: Dye) {
  paint(c, 'M-13-6Q0-16 13-6Q17 8 6 13L0 15L-7 13Q-16 7-13-6Z', dark, 1.3);
  paint(c, 'M-12-4Q-2-10 10-6Q13 7 0 12Q-12 11-12-4Z', base);
  line(c, 'M-10-4Q-10 6-5 8M-6-5Q-6 5-2 9M-2-6Q-2 8 1 10M4-5Q5 5 3 9M8-4Q9 3 6 7', dark);
  line(c, 'M-9-2L-8 2M-5-3L-4 2M-1-3L0 0', light, 1.4);
  paint(c, 'M-14-7Q-3-16 14-7L14-2Q3-8-14-2Z', base, 1);
  line(c, 'M-12-7Q-6-11 0-10', light, 1.4);
  paint(c, 'M5-9L9-8L8-5L4-6Z', shell);
}

function crown(c: Pen, style: number, [base, dark, light]: Dye) {
  if (style === 1) {
    paint(c, 'M-11-8Q-10-12-6-11Q-3-14 0-12Q6-14 8-10Q13-10 12-5Q16-3 13 2Q15 8 10 9Q10 14 4 13Q0 17-4 13Q-10 14-10 10Q-15 9-13 4Q-17 1-13-3Q-15-7-11-8Z', dark, 1.2);
    paint(c, 'M-11-7Q-8-12-5-10Q-2-13 1-11Q7-12 7-8Q13-9 11-3Q14 0 9 2Q11 7 5 7Q3 13-3 10Q-7 13-9 6Q-14 6-12 2Q-15 0-11-3Z', base);
    line(c, 'M-10-4Q-9-8-6-7M-4-8Q-2-11 1-9M-9 2Q-7-2-4 0M0-3Q2-5 4-2', light, 1.7);
    line(c, 'M-6 5Q-3 7-1 3M5 1Q8 2 9-2M-1 7Q4 10 6 5', dark, 1.4);
    return;
  }
  if (style === 4) {
    paint(c, 'M-12-3Q-12-11-5-10L-7-12L-2-11Q5-14 11-7L12-2L14-3L13 5L10 10L11 13L6 12L2 15L-6 13L-10 14L-13 7L-14 1Z', dark, 1.2);
    paint(c, 'M-12-3L-9-9H-3L-4-11L4-10L10-7Q2-5 0 0T-9 9L-8 6L-12 9Z', base);
    paint(c, 'M12-5Q9 6 0 9L-6 12L-1 6Q3-3 12-5Z', base);
    paint(c, 'M-11-1Q-10-8-3-8L-6-6L0-7L-7-1L-6-4ZM3 2L5-2L8-3L6 1Z', light);
    return;
  }
  const long = style === 2 || style === 5;
  paint(c, long
    ? 'M-11-7Q-6-13 2-11Q14-12 14 2L15 10L12 9L12 13Q0 18-12 13L-12 10L-15 12L-14 3Q-15-3-11-7Z'
    : 'M-12-6L-9-10L-6-10L-7-12L-2-11Q7-14 11-7L13-8L12-4C16 4 11 13 5 13L6 15L1 14L-3 15L-2 13C-12 13-16 1-12-6Z', dark, 1.15);
  paint(c, 'M-12-4Q-9-12-3-9L-4-11Q3-10 4-9Q11-10 11-2L9-3L10 3L7 1Q6 8 1 10L2 7Q-5 12-10 5L-10 7Q-14 1-12-4Z', base);
  if (style === 3 || style === 7) {
    line(c, 'M-11 2Q-7 8-2 8M-10-5Q-5 3-1 5M9-3Q10 3 6 6', dark);
    paint(c, 'M-10-6Q-5-11 0-9L-6-6L-3-6L-8-3Z', light);
    if (style === 7) {
      paint(c, 'M-4 11H4L3 17L0 20L-3 17Z', base, 1.1);
      line(c, 'M-3 14L2 16M3 12L-2 15', dark, 1.6);
      line(c, 'M-3 12H3', '#edb453', 2);
    } else {
      paint(c, 'M-7 11Q-6 4 2 6Q8 8 5 14Q3 19-3 17Q-8 15-7 11Z', base, 1.2);
      line(c, 'M-6 11Q-4 7 0 8', light, 1.5);
      line(c, 'M-4 12Q2 18 4 10M-2 11L0 12', dark, 1.4);
      line(c, 'M3 8L7 12', '#ffc960', 1.7);
    }
  } else {
    paint(c, 'M-11-3Q-8-10 0-9L-4-7L3-8L-1-5L-6-5L-4-4L-10-1Z', light);
    paint(c, 'M-11 0L-7-2L-8 2L-11 4ZM5-8L8-7L9-4Z', light);
    line(c, 'M-8 6Q-2 7 2 2M3-8L3-5L7-2M-3 0L1-2', dark);
    if (long) line(c, 'M-12-1L-11 9M-9 7L-8 11M10 1L11 8M-3 12L2 11', base, 1.7);
  }
}

function head(c: Pen, style: number, dye: Dye, tone: Dye, glasses: boolean) {
  paint(c, 'M-12-3C-9-14-2-12 1-12C14-12 19-2 16 7Q14 17 3 17Q-10 16-12-3Z', cast);
  if (glasses) {
    paint(c, 'M-11-10L-10-14L-3-15L-2-12L3-12L3-15L10-14L11-10Z', '#abc4bd', 1.1);
    line(c, 'M-9-13L-6-14M5-14L8-13', shell);
  }
  paint(c, 'M-11-5Q-9-13-2-13L0-15L2-13Q10-13 11-6Q16-7 15-2L11 3H-11L-15-2Q-16-6-11-5Z', tone[0], 1.1);
  line(c, 'M-13-4L-12-2M13-4L12-2M1-14L2-13L5-12', tone[1], 1.3);
  if (style === 6) beanie(c, dye);
  else crown(c, style, dye);
  if (style === 0 || style === 5) headset(c);
}

// A worker keeps the same clothes, colouring and accessories in both views.
function appearance(seed: number) {
  const n = seed >>> 0;
  const style = n % 8;
  const cloth = wool[(n * 3 + (n >>> 6)) % wool.length]!;
  const tone = skin[((n >>> 4) + Math.floor(n / 3)) % skin.length]!;
  const dye = style === 6 ? wool[(n >>> 4) % wool.length]! : hair[(n + (n >>> 8)) % hair.length]!;
  return { n, style, cloth, tone, dye, hoodie: n % 2 === 0, glasses: n % 3 === 2 };
}

export function drawWorker(c: Pen, seed: number, active: boolean, time: number): void {
  const { n, style, cloth, tone, dye, hoodie, glasses } = appearance(seed);
  const t = time + n % 37;
  const typing = active ? Math.min(1, Math.max(0, 3 * (Math.sin(t * 1.3) + .8))) : 0;
  const mouse = n % 3 === 1;
  const tap = typing * Math.sin(t * 18) * 1.25;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  arm(c, -1, -8 + typing * Math.sin(t * 6) * 2, -23 + tap, cloth, tone, n % 3 === 0);
  arm(c, 1, mouse ? 23 : 8 + typing * Math.sin(t * 4) * 2, mouse ? -22 : -22 - tap, cloth, tone, false);
  shoulders(c, cloth, hoodie);
  if (active) {
    c.translate(.45 * Math.sin(t * 1.5), .5 * Math.cos(t * 2.5));
    c.rotate(.09 * Math.sin(t * 1.2));
  }
  head(c, style, dye, tone, glasses);
  c.restore();
}

function fringe(c: Pen, style: number, [base, dark, light]: Dye) {
  if (style === 6) {
    paint(c, 'M-15-9C-15-26 15-26 15-9L13-5H-13Z', base, 1.4);
    line(c, 'M-11-9Q-11-16-6-19M-6-10L-3-20M1-11V-20M6-10L5-19M11-9L10-16', dark, 1.4);
    paint(c, 'M-16-10Q0-15 16-10V-3Q1-7-16-3Z', base, 1.4);
    line(c, 'M-14-9Q-10-11 0-11', light, 1.5);
    paint(c, 'M7-11L12-10L11-5L6-6Z', shell, .8);
  } else if (style === 1) {
    paint(c, 'M-14 0Q-20-4-17-9Q-19-14-13-15Q-12-20-7-19Q-3-23 1-20Q6-22 9-18Q17-18 16-12Q21-8 16-4L14 1L11-6Q7-4 5-7Q1-4-2-7Q-7-4-10-6Z', base, 1.4);
    line(c, 'M-14-11Q-13-14-9-13M-7-15Q-6-18-2-16M-6-10Q-4-13-2-11M3-15Q6-17 8-14', light, 2);
    line(c, 'M4-11Q8-8 10-12M11-7Q15-7 15-10M0-15Q2-12 4-13', dark, 1.5);
  } else if (style === 2 || style === 5) {
    paint(c, 'M-15 7C-21-12-10-20 0-19Q19-19 15 6L11 1L10-6L4-5L3-9L1-5L-9-6L-12 3L-12 9Z', base, 1.4);
    paint(c, 'M2-18Q14-16 11-10L10-14L10-7L14 1Q16-17 2-18Z', dark);
    paint(c, 'M-13-8Q-11-15-4-16L-7-12L-3-14L-5-10L-9-11Z', light);
    line(c, 'M-4-6L-3-9M8-6L7-10', dark);
  } else if (style === 3 || style === 7) {
    paint(c, 'M-14 0Q-19-18-2-18Q15-21 15-5L13 1Q7-3 5-11Q1-5-13-3Z', base, 1.4);
    line(c, 'M-12-7Q-3-9 1-15M8-13Q9-8 13-6', dark, 1.5);
    paint(c, 'M-13-9Q-10-15-3-16L-7-13L-4-14L-9-10Z', light);
  } else {
    paint(c, style === 4
      ? 'M-14-1Q-16-15-9-16L-11-18L-4-17Q12-22 16-9L14 0L8-11Q2-4-6-5L-4-8Z'
      : 'M-14 1Q-17-7-13-12L-16-13L-8-16L-9-19L-3-18Q12-21 15-10L17-11L14 1L9-7L6-5L5-9L-1-5L-1-8L-10-5Z', base, 1.4);
    paint(c, 'M-12-9L-6-14L-2-13L5-16L0-11L-4-11L-6-9L-6-11Z', light);
    paint(c, 'M7-16L13-10L14-3L9-10Z', dark);
  }
}

function expression(c: Pen, n: number, tone: Dye, glasses: boolean) {
  line(c, 'M-9-2Q-7-4-4-3M4-3Q7-4 9-2', ink, 1.4);
  line(c, 'M-10 5H-8M8 5H10', '#cf58456e', 2.3);
  line(c, 'M0 2L-.8 4H.5', tone[1], 1.2);
  if (glasses) {
    paint(c, 'M-11.5-1Q-6-3-1 0Q-1 5-6 5Q-11.5 5-11.5-1ZM1 0Q6-3 11.5-1Q11.5 5 6 5Q1 5 1 0Z', '#f3fcff40', 1.25);
    line(c, 'M-1 1Q0 0 1 1M-14-1H-12M12-1H14', ink, 1.5);
  }
  if ((n >>> 2) % 5 === 2) {
    line(c, 'M-8 2Q-6-1-4 2M4 2Q6-1 8 2', ink, 1.9);
  } else {
    line(c, 'M-6 0V2M6 0V2', '#2a2024', 3);
    line(c, 'M-6.5 0H-6.4M5.5 0H5.6', shell, 1.1);
  }
  if ((n >>> 1) % 3 === 0) {
    paint(c, 'M-3 6.4Q0 7 3 6.4Q0 12-3 6.4Z', shell, 1.15);
  } else line(c, 'M-2.5 7Q0 9 2.5 6.6', ink, 1.5);
}

/** Front-facing roster portrait, centred in the supplied 52 × 52 canvas. */
export function drawPortrait(c: Pen, seed: number): void {
  const { n, style, cloth, tone, dye, hoodie, glasses } = appearance(seed);
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = shell;
  c.fillRect(-26, -26, 52, 52);
  c.fillStyle = cloth === wool[1] ? wool[0]![2] : cloth[2];
  c.save();
  c.globalAlpha *= .4;
  c.fillRect(-26, -26, 52, 52);
  c.restore();
  if (style === 2 || style === 5) {
    paint(c, 'M-16-4Q-19 11-17 16L-15 14L-14 17H14L16 14L18 16L16-5Z', dye[1], 1.3);
  } else if (style === 3) {
    paint(c, 'M-12-15C-15-25-1-28 1-18L-4-13Z', dye[0], 1.3);
    line(c, 'M-10-19Q-8-23-4-21', dye[2], 1.7);
    line(c, 'M-14-19L-9-16', '#f7b047', 2.3);
  }
  paint(c, 'M-20 26Q-19 16-12 14L-6 12H6L12 14Q20 16 20 26', cloth[0], 1.5);
  paint(c, 'M10 14Q18 16 19 26H13L12 20L11 22Z', cloth[1]);
  line(c, 'M-17 23Q-16 18-12 17', cloth[2], 2.5);
  paint(c, 'M-5 8V14Q0 20 5 14V8Z', tone[1], 1.3);
  if (hoodie) {
    paint(c, 'M-5 11L-12 10Q-16 13-12 17L0 21L12 16Q16 10 6 11L0 17Z', cloth[2], 1.3);
    line(c, 'M-6 19V23M5 19V24', shell, 1.5);
  } else line(c, 'M-7 14Q0 23 7 14', cloth[1], 1.8);
  if (style === 7) {
    paint(c, 'M10 2Q21 5 16 10Q19 14 15 17L16 22L11 20L12 16Q7 13 10 10Z', dye[0], 1.4);
    line(c, 'M10 10L15 12M15 8L11 11M11 14L15 12', dye[1], 1.5);
    line(c, 'M11 17L15 16', '#f4b13e', 2.1);
  }
  // Face, temples and cheek shadow. Keep the eyes legible at 44 CSS pixels.
  c.rotate(((n >>> 3) % 5 - 2) * .03);
  paint(c, 'M-13-1C-20-4-19 6-13 5Q-10 12 0 12Q10 12 13 5C19 6 20-4 13-1Q14-16 0-16Q-14-16-13-1Z', tone[0], 1.5);
  paint(c, 'M-13-1Q-15-15 0-15Q16-15 13 1Q12 11 1 11Q12 8 10-4Q-1-8-13-1Z', tone[1]);
  line(c, 'M-12 0Q-13 5-9 7', tone[2], 1.6);
  fringe(c, style, dye);
  expression(c, n, tone, glasses);
  if (style === 0 || style === 5) {
    line(c, 'M-17 1C-19-27 19-27 17 1', '#262632', 3.6);
    line(c, 'M-16-7C-12-24 12-24 16-7', '#898b99', 1.4);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      paint(c, 'M14-4Q21-5 21 0V4Q21 8 14 7Z', '#363747', 1.4);
      line(c, 'M17-1V4', '#f8c65b', 1.9);
      c.restore();
    }
  }
  c.restore();
}

const parka: Dye = ['#295c63', '#1a3642', '#79aaaa'];
const cap: Dye = ['#ff7421', '#bf4120', '#ffcc66'];

function swingArm(c: Pen, step: number) {
  // Project the arm onto the floor. Its length foreshortens as it passes the hip.
  const dx = 4.5 - 2.5 * Math.abs(step);
  const dy = step * 13 - 4;
  const span = Math.hypot(dx, dy);
  c.translate(13, 1);
  c.rotate(Math.atan2(dx, -dy));
  c.translate(0, 4 - span);
  paint(c, 'M-3 2L-3-3L-4-5Q-1-10 3-7Q5-5 3 1Z', skin[0]![0], 1.2);
  line(c, 'M-2-5L0-6L2-5', skin[0]![2], 1.3);
  c.scale(1, Math.max(.35, (span - 2) / 10));
  paint(c, 'M-4 8L-4 0H4L5 8Q2 15-4 8Z', parka[0], 1.3);
  line(c, 'M-4 2L4 2', shell, 1.7);
}

export function drawVisitor(c: Pen, angle: number, stride: number, time: number): void {
  const swing = Math.sin(stride);
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.save();
  c.translate(3, 4);
  c.rotate(angle);
  paint(c, 'M-21 0C-21-18 21-18 21 0S-21 22-21 0Z', cast);
  c.restore();
  c.rotate(angle);
  for (const side of [-1, 1]) {
    const step = swing * side;
    c.save();
    c.scale(side, 1);
    c.save();
    c.translate(7, -step * 13);
    paint(c, 'M-4 5L-4-5Q-4-12 1-11Q6-10 5-4L4 5Q0 9-4 5Z', '#30394a', 1.3);
    line(c, 'M-3-7Q0-10 4-7M-3-4H4M-3 4Q0 6 3 4', shell, 1.3);
    c.restore();
    swingArm(c, step);
    c.restore();
  }
  c.translate(.9 * swing, .55 * Math.sin(time * 2) - Math.abs(swing));
  shoulders(c, parka, true);
  line(c, 'M-14-4L-12 4L-11 10M14-4L12 4L11 10', '#efb458', 2.6);
  paint(c, 'M-12-7Q-7-13 0-13Q12-13 12 2L10 9L11 12L5 11L2 14L-2 12L-8 13Q-13 10-13 1Z', hair[0]![1], 1.3);
  c.translate(0, -1.5);
  // The bill points along the walk direction, including when stopped.
  paint(c, 'M-11-6C-13-22 12-22 11-6Z', cap[1], 1.4);
  line(c, 'M-9-11Q-6-16 2-15', cap[2], 1.3);
  paint(c, 'M-13-1C-13-17 13-17 13-1C13 16-13 16-13-1Z', cap[1], 1.3);
  paint(c, 'M-12-2Q-11-12 0-12C10-12 14 2 5 7L-5 8Q-13 5-12-2Z', cap[0]);
  paint(c, 'M-11 0Q-12-9-2-10L-6-6L-8-1Z', cap[2]);
  line(c, 'M-12-2Q-6-1 0 1Q8-3 12-2M0 1Q-5 4-4 10M0 1Q5 4 4 10', cap[1], 1);
  line(c, 'M-3-5L0-8L3-5', shell, 2.1);
  line(c, 'M-1 1H1', shell, 2.2);
  c.restore();
}
