import { cuts, lookFor, skinTones, type Dye, type WorkerLook } from './appearance.ts';
import { circle, type Pen } from './drawing.ts';
import { drawPet } from './pet-portrait.ts';

const ink = '#382d2b';
const cast = '#48312336';
const shell = '#fff3d9';
const gold = '#ffca48';

type Cut = (typeof cuts)[keyof typeof cuts];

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

function uniform(c: Pen, look: WorkerLook, front: boolean) {
  if (look.style === 'chef') {
    const strap = '#743028';
    if (front) {
      line(c, 'M-10 14L-7 20M10 14L7 20', strap, 3);
      paint(c, 'M-9 26L-8 17H8L9 26', '#a43a2b', 1.25);
      mirror(c, () => circle(c, 6, 19, 1.1, gold));
      paint(c, 'M-4 20H2Q2 24-1 24Q-4 24-4 20Z', shell);
      line(c, 'M2 21Q6 20 2 23M-4 25H3', shell, 1.2);
    } else {
      line(c, 'M-15-3Q-18 5-5 14M15-3Q18 5 5 14', strap, 3.5);
    }
  } else if (look.style === 'captain') {
    mirror(c, () => {
      if (front) {
        line(c, 'M11 14L16 17', gold, 3);
        for (const y of [19, 23]) circle(c, 4, y, 1.1, gold);
      } else {
        paint(c, 'M13-2H19V4H13Z', gold, 1);
        line(c, 'M16-1V3', '#b78231', 1.2);
      }
    });
  } else if (look.style === 'antlers') {
    const [base, shade, light] = look.colors.accent;
    if (front) {
      paint(c, 'M-9 11L-9 23L-15 22L-12 10Z', base, 1.15);
      line(c, 'M-13 20L-10 21M-13 22V24M-10 23V25', light, 1.4);
      paint(c, 'M-11 10Q-1 14 11 10L12 15Q3 22-12 16Z', base, 1.35);
      line(c, 'M-10 14Q-4 17 5 15', shade, 1.4);
      line(c, 'M5 12L6 16M8 11L9 15', light, 1.45);
    } else {
      paint(c, 'M8 10Q15 12 19 19L12 20L4 13Z', base, 1.2);
      line(c, 'M12 20L10 16M16 19L14 15', light, 1.5);
      paint(c, 'M-16 3Q-3 19 16 2L15 14Q0 26-15 14Z', base, 1.2);
      line(c, 'M-12 13Q-5 18 4 17', light, 1.5);
    }
  }
}

// Contract the forearm towards the key being struck while keeping the elbow planted.
function arm(c: Pen, side: number, x: number, y: number, look: WorkerLook) {
  const { cloth, skin: tone } = look.colors;
  const elbow = 17 * side * look.bodyScale;
  const dx = x - elbow;
  const dy = y + 6;
  c.save();
  c.translate(elbow, -6);
  c.rotate(Math.atan2(dx, -dy));
  c.scale(side * look.bodyScale, Math.hypot(dx, dy) / 16);
  paint(c, 'M-3 9Q-6 6-4-3L-2-12L-4-15L-3-18L-1-20L3-19L4-16L3-12L5 0L5 7Z', cast);
  paint(c, 'M-3-6L-3-13Q-5-15-3-16L-2-16L-2-18L0-19L3-18L3-13L3-5Z', tone[0], 1);
  paint(c, 'M-1-17L0-18L2-17L2-15L-1-15Z', tone[2]);
  line(c, 'M0-18V-16M-2-15L-1-14M-2-11L2-11', tone[1], 0.8);
  paint(c, 'M-4 7Q-6 3-4-8L4-8Q6 3 4 8Z', cloth[0], 1.1);
  paint(c, 'M1-7L4-7L4 3L2 6L2-3L0-4Z', cloth[1]);
  line(c, 'M-4-5L4-5', cloth[1]);
  line(c, 'M-3 0L-3-6L0-7', cloth[2], 1.4);
  if (look.style === 'captain') line(c, 'M-4-6H4M-4-3H4', gold, 1.5);
  if ((look.index % 2 ? -1 : 1) === side) {
    line(c, 'M-3-10H3', ink, 2);
    paint(c, 'M-1.7-12H1.7V-8.5H-1.7Z', look.accent, 0.9);
  }
  c.restore();
}

function headset(c: Pen, look: WorkerLook, front: boolean) {
  const [base, dark, light] = look.colors.accent;
  const band = front ? 'M-17 1C-19-27 19-27 17 1' : 'M-14-1C-7 5 7 5 14-1';
  line(c, band, '#242635', 4.7);
  line(c, band, base, 2.5);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    if (look.style === 'catphones') {
      c.save();
      if (front) c.translate(0, -6);
      paint(c, 'M5-9L15-16Q17-13 16-2L10-3Z', base, 1.6);
      paint(c, 'M9-8L14-12L14-5Z', light);
      c.restore();
    }
    if (front) c.translate(3, 2);
    paint(c, 'M12-7H16Q19-7 19-4V2Q19 5 13 5L11 3V-5Z', '#363747', 1.2);
    paint(c, 'M13-5L16-6Q18-6 18-3V1L16 4H13Z', base);
    line(c, 'M14-4V1', light, 1.6);
    line(c, 'M17-1V2', dark);
    c.restore();
  }
  if (front) {
    line(c, 'M16 4Q14 8 9 8', ink, 1.6);
    line(c, 'M7 8H10', '#23253c', 3.7);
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

function crown(c: Pen, look: WorkerLook) {
  const cut = cuts[look.style];
  const [base, dark, light] = look.colors.hair;
  if (cut === 'curls') {
    paint(
      c,
      'M-11-8Q-10-12-6-11Q-3-14 0-12Q6-14 8-10Q13-10 12-5Q16-3 13 2Q15 8 10 9Q10 14 4 13Q0 17-4 13Q-10 14-10 10Q-15 9-13 4Q-17 1-13-3Q-15-7-11-8Z',
      dark,
      1.2
    );
    paint(
      c,
      'M-11-7Q-8-12-5-10Q-2-13 1-11Q7-12 7-8Q13-9 11-3Q14 0 9 2Q11 7 5 7Q3 13-3 10Q-7 13-9 6Q-14 6-12 2Q-15 0-11-3Z',
      base
    );
    line(c, 'M-10-4Q-9-8-6-7M-4-8Q-2-11 1-9M-9 2Q-7-2-4 0M0-3Q2-5 4-2', light, 1.7);
    line(c, 'M-6 5Q-3 7-1 3M5 1Q8 2 9-2M-1 7Q4 10 6 5', dark, 1.4);
    return;
  }
  if (cut === 'sweep') {
    paint(
      c,
      'M-12-3Q-12-11-5-10L-7-12L-2-11Q5-14 11-7L12-2L14-3L13 5L10 10L11 13L6 12L2 15L-6 13L-10 14L-13 7L-14 1Z',
      dark,
      1.2
    );
    paint(c, 'M-12-3L-9-9H-3L-4-11L4-10L10-7Q2-5 0 0T-9 9L-8 6L-12 9Z', base);
    paint(c, 'M12-5Q9 6 0 9L-6 12L-1 6Q3-3 12-5Z', base);
    paint(c, 'M-11-1Q-10-8-3-8L-6-6L0-7L-7-1L-6-4ZM3 2L5-2L8-3L6 1Z', light);
    return;
  }
  const long = cut === 'bob';
  paint(
    c,
    long
      ? 'M-11-7Q-6-13 2-11Q14-12 14 2L15 10L12 9L12 13Q0 18-12 13L-12 10L-15 12L-14 3Q-15-3-11-7Z'
      : 'M-12-6L-9-10L-6-10L-7-12L-2-11Q7-14 11-7L13-8L12-4C16 4 11 13 5 13L6 15L1 14L-3 15L-2 13C-12 13-16 1-12-6Z',
    dark,
    1.15
  );
  paint(c, 'M-12-4Q-9-12-3-9L-4-11Q3-10 4-9Q11-10 11-2L9-3L10 3L7 1Q6 8 1 10L2 7Q-5 12-10 5L-10 7Q-14 1-12-4Z', base);
  if (cut === 'bun' || cut === 'braid') {
    line(c, 'M-11 2Q-7 8-2 8M-10-5Q-5 3-1 5M9-3Q10 3 6 6', dark);
    paint(c, 'M-10-6Q-5-11 0-9L-6-6L-3-6L-8-3Z', light);
    if (cut === 'braid') {
      paint(c, 'M-5 9Q-7 16 0 17Q1 22 7 21L14 24L12 18Q11 14 6 14L3 9Z', base, 1.2);
      line(c, 'M-3 14L3 11M2 11L2 17L7 15M6 14L6 19', dark, 1.6);
      line(c, 'M8 21L10 17', gold, 2.7);
    } else {
      paint(c, 'M-7 11Q-6 4 2 6Q8 8 5 14Q3 19-3 17Q-8 15-7 11Z', base, 1.2);
      line(c, 'M-6 11Q-4 7 0 8', light, 1.5);
      line(c, 'M-4 12Q2 18 4 10M-2 11L0 12', dark, 1.4);
      line(c, 'M-10 8L7 14', gold, 1.7);
      circle(c, -9, 8, 3.6, look.accent, ink);
    }
  } else {
    paint(c, 'M-11-3Q-8-10 0-9L-4-7L3-8L-1-5L-6-5L-4-4L-10-1Z', light);
    paint(c, 'M-11 0L-7-2L-8 2L-11 4ZM5-8L8-7L9-4Z', light);
    line(c, 'M-8 6Q-2 7 2 2M3-8L3-5L7-2M-3 0L1-2', dark);
    if (long) line(c, 'M-12-1L-11 9M-9 7L-8 11M10 1L11 8M-3 12L2 11', base, 1.7);
  }
}

function mirror(c: Pen, draw: () => void) {
  c.save();
  draw();
  c.scale(-1, 1);
  draw();
  c.restore();
}

function capTop(c: Pen, [base, dark, light]: Dye, front: boolean) {
  if (front) {
    paint(c, 'M-16-6Q-16-21 0-21T16-6Z', base, 1.5);
    paint(c, 'M2-20Q13-20 15-7H9Q9-16 2-20Z', dark);
    line(c, 'M-12-11Q-11-17-5-18', light, 2);
    line(c, 'M0-20Q-7-15-7-7', dark);
  } else {
    paint(c, 'M-15 2C-15-17 15-17 15 2S-15 20-15 2Z', dark, 1.5);
    paint(c, 'M-14 0C-14-15 12-16 13-1S-14 14-14 0Z', base);
    line(c, 'M-13 0Q-5-1 0 1L11-6M0 1Q-3 7-3 13M0 1L10 10', dark, 1.3);
    line(c, 'M-10-4Q-8-8-4-8', light, 2.5);
  }
}

function goggles(c: Pen, front: boolean, leather: boolean) {
  if (front) {
    c.translate(0, -11);
    c.scale(1, 0.84);
  } else c.translate(0, -3);
  line(c, 'M-15 0H15', '#252b3d', 6);
  if (!leather) {
    paint(c, 'M-15-5Q0-9 15-5L14 3Q13 7 4 6L0 3L-4 6Q-13 7-14 3Z', shell, 1.5);
    paint(c, 'M-13-3Q0-7 13-3L12 3L5 4L0 1L-5 4L-12 3Z', '#4bb2d9', 1.2);
    paint(c, 'M-11 2L-6-4H1L-6 3H-11ZM2 0L6-4L10-3L6 2Z', '#a9f1ff');
    line(c, 'M-5 1L-2-2M7 1L9-1', shell, 1.3);
    return;
  }
  line(c, 'M-15 0H15', '#cf8a46', 2.2);
  mirror(c, () => {
    paint(c, 'M1-4Q4-8 12-6L14-4L13 3Q11 7 5 6Q1 5 1 2Z', '#d78f4c', 1.3);
    paint(c, 'M3-3Q6-6 12-4L11 2Q9 6 4 4Z', '#3e616e', 1.1);
    paint(c, 'M4-3L10-4L5 2Z', '#b2eefc');
    line(c, 'M9 1L7 3', shell, 1.3);
  });
}

function chefHat(c: Pen, front: boolean) {
  const cream = '#fffaf0';
  const seam = '#c6ae91';
  if (front) {
    paint(c, 'M-12-5L-13-10C-23-12-17-25-7-21C-4-27 6-27 8-21C17-24 22-12 13-10L12-5Z', cream, 1.55);
    paint(c, 'M15-20Q20-16 12-12L11-8H8L10-15Q10-11 15-16Z', '#e7d7c2');
    line(c, 'M-7-21Q-10-17-8-15M8-21L7-18M-5-11L-6-14M1-11V-15M6-11L7-14', seam, 1.2);
    paint(c, 'M-13-10Q0-12 13-10L12-4Q0-7-12-4Z', shell, 1.25);
    line(c, 'M-12-6Q0-9 12-6', '#c34330', 1.6);
    circle(c, 0, -8, 2.4, '#743028');
    line(c, 'M-1-7L1-9', gold, 1.1);
  } else {
    paint(c, 'M-6-11Q1-20 9-11Q20-12 17 0Q21 10 10 12Q4 20-4 15Q-15 18-15 8Q-21 2-16-5Q-15-13-6-11Z', seam, 1.55);
    paint(c, 'M-6-11Q1-19 9-10C17-12 21-2 13 3Q14 13 4 11Q-5 18-10 9Q-19 8-15 0Q-18-9-6-11Z', cream);
    line(c, 'M-9-8Q-4-8-5-4M9-10Q6-7 9-5M-11 9Q-6 14-5 5M12 7Q8 12 6 4', seam, 1.4);
    line(c, 'M-5 10Q-6 1-4-3M7 7L6 2', '#eddfc8', 2);
    paint(c, 'M-13-9Q0-15 13-9L11-14Q1-19-10-15Z', shell, 1.15);
    line(c, 'M-11-12Q1-17 11-12', '#c34330', 1.8);
    circle(c, 0, -14.1, 2.1, '#743028');
    line(c, 'M-1-13L1-15', gold, 1);
  }
}

function captainHat(c: Pen, front: boolean, navy: Dye) {
  const [cloth, shadow, sky] = navy;
  const white = '#fffdf2';
  if (front) {
    paint(c, 'M-13-6L-18-14Q-19-19-5-22Q0-24 6-22Q20-19 18-14L13-6Z', white, 1.55);
    paint(c, 'M11-19Q20-17 15-13L11-8H-12L-15-13Q11-12 11-19Z', '#c6d4dc');
    paint(c, 'M-15-11Q0-14 15-11L13-6Q0-8-13-6Z', cloth, 1.3);
    paint(c, 'M-15-7Q0-10 15-7L11-2Q0-5-11-2Z', shadow, 1.4);
    line(c, 'M-12-9Q0-6 12-9', gold, 1.8);
    c.translate(0, -15);
    c.scale(0.74, 0.74);
  } else {
    paint(c, 'M-13-7Q-15-20 0-20Q15-20 13-7Z', shadow, 1.5);
    line(c, 'M-10-14Q0-21 10-14', gold, 1.8);
    paint(c, 'M-18-2C-17-17 17-17 18-2C18 20-18 20-18-2Z', '#a9bdcf', 1.6);
    paint(c, 'M-17-2C-16-16 16-16 17-2C12 14-18 13-17-2Z', white);
    line(c, 'M-13 0Q-2 16 12 4', '#d4e0e6', 1.5);
  }
  circle(c, 0, 0, 7.8, cloth, ink, 1.3);
  line(c, 'M-5-3Q-4-6-2-6', sky, 1.4);
  circle(c, 0, -3.6, 1.4, shadow, gold, 1.45);
  line(c, 'M0-2V5M-2-1H2M-4 1Q0 8 4 1', gold, 1.9);
}

function propellerHat(c: Pen, front: boolean, time: number) {
  const blue = '#2488e4';
  const red = '#e94542';
  const colors = [blue, gold, red];
  if (front) {
    paint(c, 'M-15-6Q-15-19 0-19T15-6Z', blue, 1.55);
    paint(c, 'M-15-6Q-15-19 0-19L-4-6Z', red, 1.2);
    paint(c, 'M-6-7Q-4-17 0-19Q5-16 6-7Z', gold, 1.2);
    line(c, 'M-11-10L-8-14', '#ffa494', 2);
    paint(c, 'M-16-8Q0-10 16-8V-4Q0-6-16-4Z', '#244777', 1.4);
    line(c, 'M0-18V-22', ink, 3);
    c.translate(0, -21.4);
  } else {
    circle(c, 0, 0, 15.5, '#234775', ink, 1.6);
    for (let i = 0; i < 6; i++) {
      paint(c, 'M0 0L-7-12Q0-16 7-12Z', colors[i % 3]!, 1.1);
      c.rotate(Math.PI / 3);
    }
  }
  c.save();
  c.scale(front ? 0.96 : 1.24, front ? 0.33 : 1.24);
  c.rotate(front ? 0.32 : -0.36 + 5.2 * time + 0.24 * Math.sin(time * 2));
  for (const color of colors) {
    const blade = 'M0-1Q11-7 12-2Q14 4 0 1Z';
    line(c, blade, shell, 2.6);
    paint(c, blade, color, 1.45);
    line(c, 'M7-2L9-2', shell, 1.4);
    c.rotate((2 * Math.PI) / 3);
  }
  c.restore();
  circle(c, 0, 0, front ? 2.1 : 2.8, gold, ink, 1.45);
  circle(c, -0.8, -0.9, 0.9, shell);
}

function deerEars(c: Pen, front: boolean) {
  if (front) mirror(c, () => line(c, 'M7 6H7.1M9 5H9.1M11 6H11.1', shell, 1.25));
  c.translate(0, front ? -10 : -2);
  if (front) c.scale(0.91, 0.88);
  else c.scale(1.03, 1.21);
  const branch = 'M7 0Q8-5 14-6L17-9M10-5L9-11M14-6L14-11';
  mirror(c, () => {
    paint(c, 'M12 1Q16-4 22-2Q21 6 13 6Z', '#ae6944', 1.35);
    paint(c, 'M14 2Q17 0 20 0Q18 4 14 4Z', '#ffb892');
    line(c, branch, ink, 4.4);
    line(c, branch, '#a56948', 2.1);
    line(c, 'M9-11L9-10M14-11V-10M17-9L16-8', '#f1c08c', 1.7);
  });
}

function directorHat(c: Pen, front: boolean, red: string) {
  const black = '#1d2130';
  if (front) {
    paint(c, 'M-16-6Q-19-20-4-21Q14-23 16-11V-5Z', '#393b49', 1.6);
    paint(c, 'M-17-5Q-13-9 14-8L17-4Q0-6-14-2Z', black, 1.4);
    line(c, 'M-14-5Q-8-7-2-6', '#788599', 1.3);
    c.translate(-1, -13);
    c.scale(0.87, 0.87);
  } else {
    paint(c, 'M-15-6Q-13-21 0-21Q12-21 15-6Z', black, 1.45);
    line(c, 'M-11-13Q-7-19 4-19', '#788599', 1.6);
    circle(c, 0, 0, 15.7, black, ink, 1.5);
    circle(c, -1, -2, 13.5, '#393b49');
    line(c, 'M-12-7Q-9-13-3-13M-7 11H5', '#657185', 1.6);
  }
  c.rotate(-0.08);
  paint(c, 'M-10-4H10V7H-10Z', black, 1.3);
  line(c, 'M-9 1H9M-7 4H-2M1 4H6', '#a9bac5', 1.1);
  paint(c, 'M-10-3L-10-7L10-9V-5Z', black, 1.25);
  c.save();
  for (let i = 0; i < 3; i++) {
    paint(c, 'M-9-7L-6-7L-3-4L-6-4ZM-8-3H-5L-7 0H-10Z', '#fffbed');
    c.translate(6, -0.55);
  }
  c.restore();
  circle(c, -8, -3.3, 1.2, gold, ink, 0.6);
  c.translate(front ? 16 : 14, front ? 5.35 : 0.35);
  c.rotate(0.3);
  paint(c, 'M-1.5 9L-2-8H2L1.5 9L0 12Z', red, 1.25);
  line(c, 'M-1-5H1M0 8V9', shell, 1.9);
}

function lotus(c: Pen, front: boolean, [base, dark, light]: Dye) {
  c.translate(front ? 6 : 5, front ? -9 : 5);
  c.rotate(0.22);
  if (front) c.scale(0.87, 0.82);
  paint(c, 'M3 1Q-3-8-15-4Q-14 6 1 4Q10 7 14-1Q12-6 3 1Z', '#2f956a', 1.3);
  line(c, 'M-11-2Q-7 2-1 2M6 2L11 0', '#a4e38b', 1.5);
  mirror(c, () => {
    paint(c, 'M0 0Q-1-10 10-12Q13-1 0 0Z', dark, 1.3);
    paint(c, 'M0 1Q4-7 14-7Q12 1 0 1Z', base, 1.35);
    paint(c, 'M4-1L12-6Q9-2 4-1Z', light);
  });
  paint(c, 'M0 0Q-10-5 0-17Q10-5 0 0Z', base, 1.45);
  paint(c, 'M-3-5Q-5-9 0-14Z', '#ffe1e0');
  line(c, 'M0-8V-1', dark, 1.5);
  circle(c, 0, 0, 3.35, gold, ink, 1.3);
  circle(c, -0.8, -1, 1.2, shell);
}

function strawHat(c: Pen, front: boolean, [blue, navy, sky]: Dye) {
  const straw = '#efbc60';
  const weave = '#b47138';
  const strawLight = '#ffdf8d';
  if (front) {
    paint(c, 'M-15-8L-12-17Q-11-22-1-22Q10-22 12-18L15-8Z', straw, 1.6);
    line(c, 'M-10-16Q-5-19 4-18M-7-13Q-3-15 10-14', weave, 1.15);
    line(c, 'M-8-19L-5-18M2-17L6-15M-4-16L-2-14', strawLight, 1.6);
    paint(c, 'M-15-8L-14-13Q0-16 14-13L16-7Z', blue, 1.2);
    paint(c, 'M-23-4Q-20-11 0-10Q19-11 23-4Q11-2 0-6Q-13-2-23-4Z', straw, 1.6);
    line(c, 'M-15-7L-10-8L-7-8M-2-8L2-8M8-8L13-7', strawLight, 1.7);
    c.translate(13, -9);
    c.scale(0.66, 0.7);
  } else {
    paint(c, 'M-22 1C-22-24 22-26 22-1C22 24-22 25-22 1Z', straw, 1.6);
    line(c, 'M-19 1C-18-21 19-21 19 0C19 21-19 22-19 1Z', weave, 1.3);
    c.save();
    c.scale(1, 0.83);
    for (let i = 0; i < 18; i++) {
      line(c, 'M16 0L20 2', strawLight, 1.5);
      c.rotate(Math.PI / 9);
    }
    c.restore();
    circle(c, 0, 0, 14, blue, navy, 1.5);
    circle(c, -1, -1, 10.6, strawLight, ink, 1.35);
    line(c, 'M-8-1Q-8-9-1-9Q8-8 7-1Q7 6-1 6Q-6 6-6 0Q-6-4-2-5Q3-5 3 0H0', '#d09445', 1.5);
    c.translate(10, 7);
    c.rotate(-0.3);
  }
  paint(c, 'M0 0L7 11L3 10L1 14L-2 0Z', blue, 1.25);
  paint(c, 'M0-1Q-12-10-7 3L0 1L7 5Q12-7 0-1Z', blue, 1.45);
  line(c, 'M-5-2L-2 0M2 0L6-1', sky, 1.45);
  circle(c, 0, 0, 2.7, navy, ink);
}

function cubeClip(c: Pen, front: boolean, blue: string) {
  c.translate(front ? 9 : 5, front ? -10 : 3);
  c.rotate(front ? -0.13 : 0.13);
  if (!front) c.scale(1.19, 1.19);
  line(c, 'M-15-1L-5 3M-14 3L-7 6', ink, 3.4);
  line(c, 'M-15-1L-5 3M-14 3L-7 6', gold, 1.8);
  paint(c, 'M-9-5L0-10L9-5L0 0Z', gold, 1.5);
  paint(c, 'M-9-5L0 0V10L-9 5Z', blue, 1.6);
  paint(c, 'M0 0L9-5V5L0 10Z', '#f04e47', 1.6);
  line(c, 'M-4.5 7.5V-2.5L4.5-7.5M4.5 7.5V-2.5L-4.5-7.5M-9 0L0 5L9 0', ink, 1.25);
  line(c, 'M-7-1V-2M-2-7L0-8M6-1L7-2', shell, 1);
}

function hat(c: Pen, look: WorkerLook, front: boolean) {
  const {
    style,
    colors: { accent, hair },
  } = look;
  const [base, dark, light] = accent;
  if (style === 'chef') chefHat(c, front);
  else if (style === 'captain') captainHat(c, front, look.colors.cloth);
  else if (style === 'antlers') deerEars(c, front);
  else if (style === 'director') directorHat(c, front, base);
  else if (style === 'lotus') lotus(c, front, accent);
  else if (style === 'straw') strawHat(c, front, accent);
  else if (style === 'cube') cubeClip(c, front, base);
  else if (style === 'cap' || style === 'visor') {
    if (style === 'cap') {
      if (!front) paint(c, 'M-14-5Q-14-21 0-21T14-5Z', base, 1.5);
      capTop(c, accent, front);
      circle(c, 0, front ? -21 : 1, 2.3, light, ink, 1.1);
      c.translate(0, front ? -13 : -6);
      paint(c, 'M-2-4H4L0-1H3L-3 4L-1 1H-4Z', shell);
      if (front) paint(c, 'M-17 7Q0 3 17 7L14 10Q0 8-14 10Z', dark, 1.4);
    } else {
      if (front) {
        paint(c, 'M-16-10Q0-14 16-10V-4Q0-7-16-4Z', base, 1.4);
        paint(c, 'M-18-4Q0-9 18-4L15-2Q0-5-15-2Z', dark, 1.3);
        line(c, 'M-11-8L-6-9', light, 1.8);
      } else {
        paint(c, 'M-15-2Q-15-20-4-20H4Q14-20 15-2L11 0Q0-10-11 0Z', base, 1.5);
        line(c, 'M-14 0Q0-11 14 0', dark, 4);
        line(c, 'M-11-11Q-9-17-3-17', light, 2);
      }
    }
  } else if (style === 'beret') {
    c.translate(-2, front ? -13 : 0);
    c.rotate(-0.24);
    if (front) c.scale(1, 0.59);
    paint(c, 'M-19 0Q-20-13-3-15Q13-17 18-4Q22 8 10 12Q-15 19-19 0Z', dark, 1.5);
    paint(c, 'M-18-1Q-15-15 1-14Q19-13 17 1Q14 7 3 7L5 4Q-8 12-18-1Z', base);
    line(c, 'M-13-5Q-10-10-4-10', light, 2.5);
    line(c, 'M1-2L-1-7', dark, 3.2);
    circle(c, 10, 6, 2.5, gold, ink);
  } else if (style === 'cowboy') {
    c.translate(0, front ? -9 : 0);
    if (front) {
      paint(c, 'M-15 2L-12-11Q-10-16-1-12Q10-17 12-11L15 2Z', base, 1.4);
      line(c, 'M-10-2H11', '#7b4031', 5);
      paint(c, 'M-24-3Q-21-6-14-1Q0 2 14-1Q22-6 24-3Q22 7 13 6Q0 3-13 6Q-22 7-24-3Z', base, 1.5);
      line(c, 'M-21-1L-15 2M-8-8L-4-9', light, 2.2);
      paint(c, 'M0-6L4-3L0 0L-4-3Z', gold, 1);
    } else {
      paint(c, 'M-23-3Q-24-15-4-17Q15-19 22-8Q29 8 10 15Q-5 21-18 10Q-23 7-23-3Z', base, 1.7);
      mirror(c, () => {
        paint(c, 'M13-12Q24-18 23-1T15 14Q20 0 13-12Z', dark, 1.2);
        line(c, 'M18-10Q22-6 20 3', light, 1.5);
      });
      paint(c, 'M-11-1C-11-19 11-19 11-1C11 19-11 19-11-1Z', dark, 3);
      paint(c, 'M-10-3C-10-16 10-16 10-3L8 8Q-1 12-8 8Z', base);
      line(c, 'M-4-6Q0 8 4-6', dark, 3.2);
      line(c, 'M-7 0L-7-4L-5-8', light, 2.2);
    }
  } else if (style === 'bucket') {
    if (front) {
      paint(c, 'M-19-4L-13-17Q-11-22 0-21Q13-22 14-16L20-4Q0-9-19-4Z', base, 1.5);
      line(c, 'M-14-11Q0-15 14-11', '#284957', 4.1);
      paint(c, 'M-22-2L-17-9Q0-14 17-9L22-2Q0-7-22-2Z', base, 1.5);
      line(c, 'M-17-5Q-8-8 1-8', light, 1.6);
    } else {
      paint(c, 'M-20 1C-21-24 20-24 20 1C20 24-21 24-20 1Z', base, 1.6);
      line(c, 'M-17 0C-17-19 17-20 17 0C17 20-17 20-17 0Z', dark, 1.3);
      circle(c, 0, 0, 13, '#284957', ink, 1.1);
      circle(c, 0, -1, 10, base, dark, 1.3);
      line(c, 'M-7 0Q-7-7-1-7', light, 2.1);
    }
    circle(c, 7, -13, 2, shell, ink);
  } else if (style === 'aviator') {
    capTop(c, accent, front);
    mirror(c, () => {
      paint(c, 'M11-6Q19-10 20 1Q20 11 13 10L11 7Z', shell, 1.5);
      paint(c, 'M14-4Q19-6 18 3Q17 8 14 6Z', base, 1);
    });
    goggles(c, front, true);
  } else if (style === 'wizard') {
    c.translate(0, front ? -7 : 1);
    if (front) c.scale(1, 0.85);
    c.save();
    if (front) c.scale(1, 0.25);
    paint(c, 'M-22 0Q-20-16 0-17Q22-17 22 0Q18 18-2 18Q-22 16-22 0Z', dark, 1.8);
    line(c, 'M-19 0Q-17-11-4-13', light, 1.4);
    c.restore();
    paint(c, 'M-14 0Q-8-9-9-15Q-1-23 9-17L18-11L8-12Q7-6 14 0Q0 10-14 0Z', base, 1.5);
    line(c, 'M-12-1Q0 6 12-1', gold, 3.3);
    paint(c, 'M-1-16Q-7-9 3-10Q-1-5-5-9Q-8-13-1-16Z', shell);
    circle(c, 16, -10, 2.2, gold, ink);
    if (!front) paint(c, 'M-2 7L0 10L4 11L0 12L-2 15L-3 12L-7 11L-3 10Z', gold);
  } else if (style === 'crown') {
    c.translate(0, front ? -15 : -1);
    c.rotate(0.13);
    if (!front) {
      paint(c, 'M-12 3L-15-10L-8-6L-3-14L3-8L11-12L12 4Z', dark, 1.5);
      circle(c, 0, -2, 8.5, hair[0], hair[1], 1.4);
    }
    paint(c, 'M-10 6L-13-6L-6-1L0-9L6-1L13-6L10 6Q0 10-10 6Z', base, 1.6);
    line(c, 'M-8 4Q0 6 8 4', light, 2.2);
    paint(c, 'M0-3L3 1L0 5L-3 1Z', '#d23453', 1);
  }
}

function accessories(c: Pen, look: WorkerLook, front: boolean, time = 0) {
  const {
    style,
    colors: { hair, accent },
  } = look;
  c.save();
  if (style === 'headphones' || style === 'catphones') headset(c, look, front);
  else if (style === 'propeller') propellerHat(c, front, time);
  else if (style === 'goggles') goggles(c, front, false);
  else if (style === 'beanie') {
    c.translate(0, front ? -20 : 3);
    c.scale(1, front ? 0.56 : 1);
    paint(c, 'M-5 1Q-7-2-4-3Q-4-6-1-5Q2-7 4-4Q7-4 6 0Q7 3 3 4Q0 7-3 4Q-6 4-5 1Z', accent[0], 1.4);
    line(c, 'M-3 0L-1-3L1-2', accent[2], 1.8);
  } else if (style === 'bob' || style === 'sweep') {
    c.translate(front ? 11 : 9, front ? -8 : -2);
    line(c, 'M-3-1L3-4M-2 3L4 0', ink, 3.3);
    line(c, 'M-3-1L3-4M-2 3L4 0', accent[0], 1.9);
  } else if (style === 'twinBuns') {
    mirror(c, () => {
      circle(c, 12, front ? -13 : 5, 6, accent[0], ink);
      c.save();
      c.translate(15, front ? -16 : 8);
      circle(c, 0, 0, 7.5, hair[1], ink, 1.5);
      circle(c, -1, -1, 5.8, hair[0]);
      line(c, 'M-5-1Q-3-5 0-4', hair[2], 2);
      line(c, 'M-3 2Q2 5 3-1', hair[1], 1.6);
      c.restore();
    });
  } else if (style === 'mohawk') {
    if (front) {
      paint(c, 'M-14-2L-14-9Q0-22 14-9L14-2L10-6Q0-11-10-6Z', '#484051', 1.2);
      c.translate(0, -14);
      c.scale(1.45, 0.64);
    } else {
      circle(c, 0, 0, 13, '#484051', ink, 1.4);
      mirror(c, () => line(c, 'M9-5L12-2L9 2L11 5', accent[0], 1.5));
    }
    paint(c, 'M-4 15L-7 5L-5 4L-8-5L-5-3L-4-16L0-12L4-17L6-5L8-7L6 4L8 3L4 15Z', hair[0], 1.5);
    paint(c, 'M2 14L0 6L3 8L1-4L4-9L6 0L4 0L5 9Z', hair[1]);
    line(c, 'M-3-9L-2-2M-4 0L-2 5', hair[2], 2);
  } else if (style === 'afro') {
    if (front) mirror(c, () => circle(c, 15, 6, 2.7, gold, ink, 1.2));
    else {
      c.scale(1.33, 1.26);
      crown(c, look);
      line(c, 'M-12 2Q-11-1-9 0M-3 12Q0 9 3 11M8-8L10-6', hair[2], 1.6);
      mirror(c, () => circle(c, 13, -5, 2, gold, ink));
    }
  } else if (style === 'sprout') {
    c.translate(0, front ? -14 : 3);
    if (front) c.scale(1, 0.68);
    paint(c, 'M0 1Q-14 4-14-9Q-4-11 0-3Q3-15 14-14Q15-1 0 1Z', accent[0], 1.6);
    line(c, 'M-10-6L0 0L10-10M0 0V5', accent[1], 1.9);
    line(c, 'M4-7L9-11M-9-4L-6-2', accent[2], 1.6);
  } else if (style === 'bow') {
    c.translate(5, front ? -13 : 6);
    c.rotate(-0.25);
    if (front) c.scale(0.88, 0.79);
    paint(c, 'M0 0L-8-7Q-16-12-13 5Q-12 10-7 7L0 2Q15 13 13 3Q16-14 7-6Z', accent[0], 1.5);
    line(c, 'M-8-3L-2 0L-7 2M7-3L2 0L7 2', accent[1], 1.5);
    line(c, 'M-11 1V-3M10-2V1', accent[2], 2.1);
    circle(c, 0, 0, 3.7, gold, ink, 1.2);
  } else if (style === 'rabbit') {
    c.translate(0, front ? -13 : 4);
    c.scale(1, front ? 0.65 : -1);
    paint(c, 'M-10 2Q-20-11-13-18Q-6-22-3 0ZM4 1Q4-19 14-17Q24-9 15-9L12-10L11 1Z', accent[0], 1.7);
    line(c, 'M-12-13L-7-2M8-2L11-11', '#ea8fa3', 3.6);
    line(c, 'M-10 1Q0-2 11 1', accent[0], 3.1);
  } else if (style === 'ponytail') {
    c.translate(front ? 8 : 2, front ? -13 : 6);
    if (front) c.scale(0.68, 1);
    paint(c, 'M-3 0Q2-12 13-7Q19-6 21 1Q21 11 12 15L13 10L8 12Q14 5 9 2L6 5Z', hair[0], 1.5);
    line(c, 'M5-4Q14-8 17 0', hair[2], 2.4);
    line(c, 'M7 0Q15-2 14 5', hair[1], 1.5);
    line(c, 'M2-6L4 4', accent[0], 4.4);
  } else hat(c, look, front);
  c.restore();
}

function head(c: Pen, look: WorkerLook, time: number) {
  const { skin: tone, accent } = look.colors;
  const cut = cuts[look.style];
  paint(c, 'M-12-3C-9-14-2-12 1-12C14-12 19-2 16 7Q14 17 3 17Q-10 16-12-3Z', cast);
  if (look.glasses) {
    paint(c, 'M-11-10L-10-14L-3-15L-2-12L3-12L3-15L10-14L11-10Z', '#abc4bd', 1.1);
    line(c, 'M-9-13L-6-14M5-14L8-13', shell);
  }
  paint(c, 'M-11-5Q-9-13-2-13L0-15L2-13Q10-13 11-6Q16-7 15-2L11 3H-11L-15-2Q-16-6-11-5Z', tone[0], 1.1);
  line(c, 'M-13-4L-12-2M13-4L12-2M1-14L2-13L5-12', tone[1], 1.3);
  if (cut === 'beanie') beanie(c, accent);
  else if (look.style !== 'mohawk' && look.style !== 'afro') crown(c, look);
  accessories(c, look, false, time);
}

// The worker is anchored at the crown. Wider shoulders never move the keyboard.
export function drawWorker(c: Pen, seed: number, active: boolean, time: number): void {
  const n = seed >>> 0;
  const look = lookFor(n);
  const t = time + (n % 37);
  const typing = active ? Math.min(1, Math.max(0, 3 * (Math.sin(t * 1.3) + 0.8))) : 0;
  const mouse = n % 3 === 1;
  const tap = typing * Math.sin(t * 18) * 1.25;
  if (look.kind !== 'human') return drawPet(c, look, false, tap);
  c.save();
  c.lineJoin = c.lineCap = 'round';
  arm(c, -1, -8 + typing * Math.sin(t * 6) * 2, -23 + tap, look);
  arm(c, 1, mouse ? 23 : 8 + typing * Math.sin(t * 4) * 2, mouse ? -22 : -22 - tap, look);
  c.save();
  c.scale(look.bodyScale, look.height);
  shoulders(c, look.colors.cloth, look.hoodie);
  uniform(c, look, false);
  c.restore();
  if (active) {
    c.translate(0.45 * Math.sin(t * 1.5), 0.5 * Math.cos(t * 2.5));
    c.rotate(0.09 * Math.sin(t * 1.2));
  }
  c.scale(look.headScale, look.headScale);
  head(c, look, active ? time : 0);
  c.restore();
}

function fringe(c: Pen, cut: Cut, [base, dark, light]: Dye) {
  if (cut === 'beanie') {
    paint(c, 'M-15-9C-15-26 15-26 15-9L13-5H-13Z', base, 1.4);
    line(c, 'M-11-9Q-11-16-6-19M-6-10L-3-20M1-11V-20M6-10L5-19M11-9L10-16', dark, 1.4);
    paint(c, 'M-16-10Q0-15 16-10V-3Q1-7-16-3Z', base, 1.4);
    line(c, 'M-14-9Q-10-11 0-11', light, 1.5);
    paint(c, 'M7-11L12-10L11-5L6-6Z', shell, 0.8);
  } else if (cut === 'curls') {
    paint(
      c,
      'M-14 0Q-20-4-17-9Q-19-14-13-15Q-12-20-7-19Q-3-23 1-20Q6-22 9-18Q17-18 16-12Q21-8 16-4L14 1L11-6Q7-4 5-7Q1-4-2-7Q-7-4-10-6Z',
      base,
      1.4
    );
    line(c, 'M-14-11Q-13-14-9-13M-7-15Q-6-18-2-16M-6-10Q-4-13-2-11M3-15Q6-17 8-14', light, 2);
    line(c, 'M4-11Q8-8 10-12M11-7Q15-7 15-10M0-15Q2-12 4-13', dark, 1.5);
  } else if (cut === 'bob') {
    paint(c, 'M-15 7C-21-12-10-20 0-19Q19-19 15 6L11 1L10-6L4-5L3-9L1-5L-9-6L-12 3L-12 9Z', base, 1.4);
    paint(c, 'M2-18Q14-16 11-10L10-14L10-7L14 1Q16-17 2-18Z', dark);
    paint(c, 'M-13-8Q-11-15-4-16L-7-12L-3-14L-5-10L-9-11Z', light);
    line(c, 'M-4-6L-3-9M8-6L7-10', dark);
  } else if (cut === 'bun' || cut === 'braid') {
    paint(c, 'M-14 0Q-19-18-2-18Q15-21 15-5L13 1Q7-3 5-11Q1-5-13-3Z', base, 1.4);
    line(c, 'M-12-7Q-3-9 1-15M8-13Q9-8 13-6', dark, 1.5);
    paint(c, 'M-13-9Q-10-15-3-16L-7-13L-4-14L-9-10Z', light);
  } else {
    paint(
      c,
      cut === 'sweep'
        ? 'M-14-1Q-16-15-9-16L-11-18L-4-17Q12-22 16-9L14 0L8-11Q2-4-6-5L-4-8Z'
        : 'M-14 1Q-17-7-13-12L-16-13L-8-16L-9-19L-3-18Q12-21 15-10L17-11L14 1L9-7L6-5L5-9L-1-5L-1-8L-10-5Z',
      base,
      1.4
    );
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
  const look = lookFor(seed);
  const {
    index: n,
    style,
    hoodie,
    glasses,
    colors: { cloth, hair: dye, skin: tone, accent },
  } = look;
  const cut = cuts[style];
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = shell;
  c.fillRect(-26, -26, 52, 52);
  c.fillStyle = look.portraitTint;
  c.save();
  c.globalAlpha *= 0.4;
  c.fillRect(-26, -26, 52, 52);
  c.restore();
  if (look.kind !== 'human') {
    drawPet(c, look, true);
    c.restore();
    return;
  }
  c.save();
  c.scale(look.headScale, look.headScale);
  if (style === 'afro') {
    c.save();
    c.translate(0, -7);
    c.scale(1.5, 1.18);
    crown(c, look);
    c.restore();
  } else if (cut === 'bob') {
    paint(c, 'M-16-4Q-19 11-17 16L-15 14L-14 17H14L16 14L18 16L16-5Z', dye[1], 1.3);
  } else if (cut === 'bun') {
    paint(c, 'M-12-15C-15-25-1-28 1-18L-4-13Z', dye[0], 1.3);
    line(c, 'M-10-19Q-8-23-4-21', dye[2], 1.7);
    line(c, 'M-15-19L-6-15', gold, 2.3);
    circle(c, -14, -19, 3, accent[0], ink);
  }
  c.restore();
  c.save();
  c.translate(0, 26);
  c.scale(look.bodyScale, look.height);
  c.translate(0, -26);
  paint(c, 'M-20 26Q-19 16-12 14L-6 12H6L12 14Q20 16 20 26', cloth[0], 1.5);
  paint(c, 'M10 14Q18 16 19 26H13L12 20L11 22Z', cloth[1]);
  line(c, 'M-17 23Q-16 18-12 17', cloth[2], 2.5);
  paint(c, 'M-5 8V14Q0 20 5 14V8Z', tone[1], 1.3);
  if (hoodie) {
    paint(c, 'M-5 11L-12 10Q-16 13-12 17L0 21L12 16Q16 10 6 11L0 17Z', cloth[2], 1.3);
    line(c, 'M-6 19V23M5 19V24', shell, 1.5);
    line(c, 'M-6 23V24M5 24V25', accent[0], 1.8);
  } else {
    line(c, 'M0 17V26', cloth[1], 1.1);
    paint(c, 'M-5 12L-10 14L-6 20L0 17L6 20L10 14L5 12L0 16Z', cloth[2], 1.15);
    circle(c, 0, 21, 0.9, shell);
    circle(c, 0, 24, 0.9, shell);
  }
  if (style !== 'chef') {
    circle(c, 11, 21, 2.6, accent[0], cloth[1], 1.2);
    line(c, 'M10 21L11 22L12 20', shell);
  }
  uniform(c, look, true);
  c.restore();
  c.scale(look.headScale, look.headScale);
  if (cut === 'braid') {
    paint(c, 'M10 2Q21 5 16 10Q19 14 15 17L16 22L11 20L12 16Q7 13 10 10Z', dye[0], 1.4);
    line(c, 'M10 10L15 12M15 8L11 11M11 14L15 12', dye[1], 1.5);
    line(c, 'M11 17L15 16', '#f4b13e', 2.1);
  }
  // Face, temples and cheek shadow. Keep the eyes legible at 44 CSS pixels.
  c.rotate((((n >>> 3) % 5) - 2) * 0.03);
  paint(c, 'M-13-1C-20-4-19 6-13 5Q-10 12 0 12Q10 12 13 5C19 6 20-4 13-1Q14-16 0-16Q-14-16-13-1Z', tone[0], 1.5);
  paint(c, 'M-13-1Q-15-15 0-15Q16-15 13 1Q12 11 1 11Q12 8 10-4Q-1-8-13-1Z', tone[1]);
  line(c, 'M-12 0Q-13 5-9 7', tone[2], 1.6);
  if (style !== 'mohawk') fringe(c, cut, cut === 'beanie' ? accent : dye);
  expression(c, n, tone, glasses);
  accessories(c, look, true);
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
  paint(c, 'M-3 2L-3-3L-4-5Q-1-10 3-7Q5-5 3 1Z', skinTones[0][0], 1.2);
  line(c, 'M-2-5L0-6L2-5', skinTones[0][2], 1.3);
  c.scale(1, Math.max(0.35, (span - 2) / 10));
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
  c.translate(0.9 * swing, 0.55 * Math.sin(time * 2) - Math.abs(swing));
  shoulders(c, parka, true);
  line(c, 'M-14-4L-12 4L-11 10M14-4L12 4L11 10', '#efb458', 2.6);
  paint(c, 'M-12-7Q-7-13 0-13Q12-13 12 2L10 9L11 12L5 11L2 14L-2 12L-8 13Q-13 10-13 1Z', '#302025', 1.3);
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
