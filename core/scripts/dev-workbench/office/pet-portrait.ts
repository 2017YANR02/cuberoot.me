import { radioLevels, type WorkerLook } from './appearance.ts';
import { box, circle, line, type Pen } from './drawing.ts';
import atlas from './worker-b2.png';

// B2 rig + gallery coat on the idle stage at 65%. Four square orthographic
// renders: portrait, seated, left tap, right tap. No WebGL in the plan.
const sheet = typeof Image === 'undefined' ? undefined : new Image();
if (sheet) sheet.src = atlas;
export const petsReady = sheet?.decode() ?? Promise.resolve();

const ink = '#272940';
const ivory = '#fff5d8';
const gold = '#ffce4d';

function headphones(c: Pen, look: WorkerLook, front: boolean) {
  const [base, shadow, gleam] = look.colors.accent;
  c.beginPath();
  if (front) {
    c.moveTo(-19, 2);
    c.bezierCurveTo(-19, -21, 18, -21, 19, 2);
  } else {
    c.moveTo(-19, -2);
    c.bezierCurveTo(-10, -8, 10, -8, 19, -2);
  }
  c.strokeStyle = ink;
  c.lineWidth = 4.6;
  c.stroke();
  c.strokeStyle = base;
  c.lineWidth = 2.2;
  c.stroke();
  const y = front ? 3 : -2;
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    box(c, 16.5, y - 6.5, 6.8, 13, ink, 2.5);
    box(c, 18, y - 5.2, 5.4, 10.4, shadow, 2, ink, 1.3);
    box(c, 18.3, y - 5.1, 5, 8.1, base, 2);
    line(c, 20, y - 3.5, 20, y, gleam, 1.5);
    c.restore();
  }
  if (front) {
    c.beginPath();
    c.moveTo(20, 6);
    c.quadraticCurveTo(19, 13, 7, 13);
    c.strokeStyle = ink;
    c.lineWidth = 1.4;
    c.stroke();
    box(c, 3.5, 11.3, 6, 3.4, ink, 1.6);
  }
}

function satchel(c: Pen, look: WorkerLook, front: boolean) {
  const [base, shadow, gleam] = look.colors.accent;
  const x = front ? 10 : -16;
  const y = front ? -10 : -9;
  const buckle = front ? 4 : -3;
  line(c, x, y, 18, buckle, shadow, 4.6);
  line(c, x, y, 18, buckle, gleam, 2);
  c.save();
  c.translate(front ? 17 : 16, front ? 10 : 1);
  c.rotate(front ? -0.15 : 0.15);
  box(c, -7.5, -7.5, 15, 15, base, 2.4, shadow, 1.7);
  box(c, -7.5, -7.5, 15, 10, shadow, 2.4);
  box(c, -5.5, -5.5, 11, 7.5, ivory, 0.9);
  line(c, -5.5, -5.2, 0, -0.9, base, 1.1);
  line(c, 5.5, -5.2, 0, -0.9, base, 1.1);
  circle(c, 0, 2, 1.7, gold, shadow, 1);
  line(c, -5, 5.6, -2, 5.6, gleam);
  c.restore();
}

function jetpack(c: Pen, look: WorkerLook, front: boolean) {
  const [base, shadow, gleam] = look.colors.accent;
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 18.7, front ? 2 : 0);
    c.rotate(-0.19 * s);
    box(c, -2.4, 6, 4.8, 5.5, '#6be7f6', 2.4, shadow, 1.3);
    box(c, -3.4, 5.5, 6.8, 3.4, gleam, 1, shadow, 1.4);
    box(c, -3.7, -9, 7.4, 16, base, 3.5, shadow, 1.5);
    box(c, -3.6, -2.5, 7.2, 3.2, gold);
    line(c, -1.5, -6, -1.5, -4.5, gleam, 1.6);
    c.restore();
  }
  c.save();
  c.translate(front ? -12 : 12, front ? -10 : -9);
  c.rotate(front ? -0.25 : 0.25);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 3.3 : 7;
    const angle = (i * Math.PI) / 5;
    c.lineTo(r * Math.sin(angle), -r * Math.cos(angle));
  }
  c.closePath();
  c.fillStyle = gold;
  c.fill();
  c.strokeStyle = shadow;
  c.lineWidth = 1.5;
  c.stroke();
  line(c, -2, -1.3, 0, -2, ivory, 1.4);
  c.restore();
}

function barista(c: Pen, front: boolean) {
  // The porcelain balances to the left of the raised mark on the B2 shell.
  c.save();
  c.translate(front ? -8 : -6, front ? -13 : 3);
  c.rotate(-0.16);
  const glaze = '#fffbec',
    espresso = '#472d22';
  if (front) {
    box(c, -9, 0.5, 18, 2.8, ivory, 1.4, espresso, 1.2);
    circle(c, -6, -3.4, 3.4, glaze, espresso, 1.4);
    circle(c, -6, -3.4, 1.4, espresso);
    box(c, -6.5, -7.8, 13, 9.4, glaze, 4, espresso, 1.4);
    line(c, -5, -1, 4.6, -1, gold, 1.1);
    c.translate(0, -6.3);
    c.scale(1, 0.48);
  } else {
    circle(c, 0, 0, 9.5, ivory, espresso, 1.5);
    circle(c, 0, 0, 8.1, glaze, gold, 0.9);
    box(c, -10, -1.8, 6.5, 3.6, glaze, 1.7, espresso, 1);
  }
  circle(c, 0, 0, 6.5, glaze, espresso, 1.1);
  circle(c, 0, 0, 5.2, '#a15b2e');
  circle(c, 0, 0, 4.1, '#c88243');
  c.beginPath();
  c.moveTo(0, 3.4);
  c.bezierCurveTo(-7, -1, -2.2, -5, 0, -1.7);
  c.bezierCurveTo(2.2, -5, 7, -1, 0, 3.4);
  c.fillStyle = glaze;
  c.fill();
  c.restore();
}

function racer(c: Pen, front: boolean) {
  c.save();
  c.translate(front ? -13 : 12, front ? 0 : 6);
  c.rotate(front ? -0.18 : 0.26);
  line(c, 0, 6, 0, -19, ink, 2.2);
  circle(c, 0, -19, 1.5, gold, ink, 1);
  box(c, -0.6, -18.5, 13.2, 10.3, ink, 0.8, ink, 0.65);
  for (let y = 0; y < 3; y++) for (let x = y % 2; x < 4; x += 2) box(c, x * 3, y * 3.1 - 18, 3, 3.1, '#ffffff');
  c.restore();
  c.save();
  c.translate(front ? 12 : -11, front ? 14 : 4);
  c.rotate(front ? -0.48 : 2.36);
  box(c, -4, -2, 16, 5.5, '#d8313c', 1, '#862634', 1.2);
  box(c, 7, -2, 2, 5.5, ivory);
  line(c, -2, -0.5, 5, -0.5, '#ff8c65', 1);
  circle(c, -3, 0.5, 3.3, '#fd5543', '#912835', 1.1);
  c.restore();
}

function beast(c: Pen, look: WorkerLook, front: boolean, tap: number) {
  if (!sheet?.naturalHeight) return;
  const side = sheet.naturalHeight;
  if (!front) {
    c.translate(0, -3);
    box(c, -18, -13, 40, 33, '#24335536', 13);
  }
  const frame = front ? 0 : tap < -0.35 ? 2 : tap > 0.35 ? 3 : 1;
  c.drawImage(sheet, frame * side, 0, side, side, -26, -26, 52, 52);
  if (look.style === 'rootphones') headphones(c, look, front);
  if (look.style === 'rootCourier') satchel(c, look, front);
  if (look.style === 'rootOrbit') jetpack(c, look, front);
  if (look.style === 'rootBarista') barista(c, front);
  if (look.style === 'rootRacer') racer(c, front);
}

// Clawd uses the original 15 x 16 grid from public/deskpet/clawd-static-base.svg.
// Keep every edge on that grid, including the alternate keyboard positions.
function clawd(c: Pen, look: WorkerLook, front: boolean, tap: number) {
  const [shell, shade, sun] = look.colors.cloth;
  const [trim, dark, light] = look.colors.accent;
  const { style } = look;
  const pixel = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  c.translate(0, front ? (style === 'clawd' ? -1 : 3) : -2);
  c.scale(3, 3);
  c.translate(-7.5, -10);
  if (front) pixel(3, 15, 9, 1, '#46262240');
  else pixel(2, 7, 12, 8, '#2d223c3d');
  for (const x of [3, 5, 9, 11]) {
    pixel(x, 13, 1, 2, shell);
    pixel(x, 14, 1, 1, shade);
  }
  pixel(2, 6, 11, 7, shell);
  pixel(2, 6, 10, 1, sun);
  pixel(2, 12, 11, 1, shade);
  pixel(12, 7, 1, 5, shade);
  for (const [x, hand] of [
    [0, -1],
    [13, 1],
  ] as const) {
    if (front) {
      pixel(x, 9, 2, 2, shell);
      pixel(x, 10, 2, 1, shade);
    } else {
      const key = hand * tap > 0.35 ? 1 : 2;
      pixel(x, key + 1, 2, 9 - key, shade);
      pixel(x, key + 1, 1, 8 - key, shell);
      pixel(x - hand, key + 1, 2, 2, shell);
      pixel(x - 2 * hand, key, 2, 2, shell);
      pixel(x - 2 * hand, key, 2, 1, sun);
    }
  }

  const eyeY = front ? 8 : 6;
  if (style === 'clawdDive') {
    pixel(2, eyeY - 1, 11, 4, dark);
    pixel(3, eyeY - 1, 9, 4, trim);
    pixel(13, eyeY - 4, 1, 7, trim);
    pixel(13, eyeY - 5, 1, 2, gold);
    pixel(12, eyeY - 5, 2, 1, '#fd7747');
    if (front) {
      pixel(1, eyeY - 4, 1, 1, trim);
      pixel(2, eyeY - 6, 1, 1, '#78bdda');
    }
    for (const x of [3, 8]) {
      pixel(x, eyeY, 4, 2, '#9bedf6');
      pixel(x + 2, eyeY, 1, 1, ivory);
    }
  }
  for (const x of [4, 10]) pixel(x, eyeY, 1, 2, '#000');
  if (style === 'clawdRadio') {
    const y = front ? 3 : 8;
    pixel(2, y + 1, 11, 2, dark);
    pixel(3, y, 9, 3, trim);
    for (const [i, h] of radioLevels.entries()) {
      pixel(4 + i, y + 3 - h, 1, h, h === 3 ? '#ff715f' : h === 2 ? gold : '#76eeb5');
    }
    for (const x of [0, 12]) {
      pixel(x + 1, y + 2, 1, 4, dark);
      pixel(x, y + 4, 3, front ? 4 : 3, dark);
      pixel(x, y + 4, 3, 3, trim);
      pixel(x + 1, y + 4, 1, 3, gold);
    }
    if (front) {
      pixel(12, 11, 1, 2, dark);
      pixel(9, 12, 3, 1, dark);
      pixel(8, 11, 2, 2, trim);
      pixel(8, 11, 1, 1, '#ff715f');
    }
  }
  if (style === 'clawdRoyal') {
    const y = front ? 2 : 9;
    pixel(3, y + 2, 9, 4, dark);
    pixel(3, y + 2, 9, 3, trim);
    pixel(4, y + 1, 7, 2, '#a13958');
    for (const x of [3, 7, 11]) {
      const offset = x === 7 ? -1 : 0;
      pixel(x, y + offset, 1, 4, sun);
      pixel(x - 1, y + offset, 3, 1, gold);
      pixel(x, y + offset, 1, 1, ivory);
      pixel(x - 1, y + 3, 3, 1, gold);
    }
    pixel(7, y + 3, 1, 2, '#24c5da');
    pixel(4, y + 4, 1, 1, ivory);
    pixel(10, y + 4, 1, 1, ivory);
  }
  if (style === 'clawdBuilder' || style === 'clawdGarden') {
    const builder = style === 'clawdBuilder';
    if (!front) {
      pixel(1, 9, 13, 5, dark);
      pixel(2, 8, 11, 7, dark);
      pixel(1, 9, 13, 4, light);
      pixel(2, 8, 11, 6, trim);
      if (builder) {
        pixel(4, 9, 7, 4, light);
        pixel(5, 9, 5, 4, gold);
        pixel(7, 8, 2, 6, dark);
        pixel(7, 8, 1, 6, light);
        pixel(6, 8, 3, 1, ivory);
      } else {
        pixel(0, 9, 15, 4, light);
        pixel(2, 8, 11, 6, '#32866c');
        pixel(3, 9, 9, 4, trim);
        pixel(4, 9, 7, 3, light);
        pixel(3, 8, 2, 2, '#43894f');
        pixel(5, 7, 2, 2, '#84bd4f');
        pixel(4, 9, 1, 1, gold);
      }
      return;
    }
    pixel(3, 3, 9, 3, dark);
    pixel(4, 2, 7, 4, trim);
    pixel(5, 2, 5, 1, light);
    pixel(3, 4, 8, 2, trim);
    pixel(2, 5, 11, 2, dark);
    pixel(1, 6, 13, 1, trim);
    pixel(2, 7, 11, 1, dark);
    if (builder) {
      pixel(6, 1, 3, 5, dark);
      pixel(6, 1, 2, 4, gold);
      pixel(6, 1, 1, 3, light);
      pixel(2, 6, 6, 1, light);
      pixel(3, 5, 2, 1, gold);
      pixel(10, 5, 2, 1, gold);
    } else {
      pixel(1, 5, 13, 1, light);
      pixel(0, 6, 15, 1, trim);
      pixel(3, 4, 9, 1, '#32654d');
      pixel(8, 2, 2, 1, '#74ac39');
      pixel(9, 3, 3, 1, '#43894f');
      pixel(11, 1, 2, 2, '#84bd4f');
      pixel(11, 2, 1, 1, '#43894f');
      pixel(10, 4, 1, 1, '#ff7f57');
    }
  }
}

export function drawPet(c: Pen, look: WorkerLook, front: boolean, tap = 0) {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  if (look.kind === 'rootbeast') beast(c, look, front, tap);
  else clawd(c, look, front, tap);
  c.restore();
}
