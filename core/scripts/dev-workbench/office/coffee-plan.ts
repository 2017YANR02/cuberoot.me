import { box, circle, gradient, light, line, place, random, shade, type Pen } from './drawing.ts';
import { plant } from './botanical.ts';

const ink = '#392827';
const porcelain = '#fff9eb';
const brass = '#dcac5d';
const tau = Math.PI * 2;

function ramp(t: number, from: number, to: number) {
  const v = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return v * v * (3 - 2 * v);
}

function stroke(c: Pen, path: Path2D, color: string, width: number) {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke(path);
}

function chrome(c: Pen, x: number, w: number) {
  const paint = c.createLinearGradient(x, 0, x + w, 0);
  paint.addColorStop(0, '#657073');
  paint.addColorStop(0.23, '#faf9ed');
  paint.addColorStop(0.48, '#a4b4b6');
  paint.addColorStop(0.65, '#758688');
  paint.addColorStop(0.86, '#deddd1');
  paint.addColorStop(1, '#84908c');
  return paint;
}

// The two gauges move independently as the boiler warms and the pump cuts in.
function dial(c: Pen, x: number, pressure: number) {
  place(c, x, -9.4, () => {
    circle(c, 0.35, 0.85, 6.4, '#6e1b18');
    circle(c, 0, 0, 6.2, brass, ink, 1.05);
    circle(c, 0, 0, 5.15, porcelain, '#89683f', 0.52);
    for (let i = -4; i <= 4; i++) {
      place(
        c,
        0,
        0,
        () => {
          line(c, 0, -4.3, 0, i % 2 ? -3.86 : -3.15, i > 2 ? '#b82b28' : ink, 0.65);
        },
        i * 0.555
      );
    }
    place(c, 0, 0, () => line(c, 0, 1.2, 0, -3.5, '#b42520', 1.1), 4.35 * pressure - 2.17);
    circle(c, 0, 0, 0.86, ink);
    line(c, -3.3, -2.2, -1.75, -3.5, '#ffffffbb', 1.25);
  });
}

/** White porcelain seen from the open top. Fill and milk pattern are separate phases. */
function cup(c: Pen, x: number, y: number, r: number, angle: number, fill = 0, foam = 0) {
  place(
    c,
    x,
    y,
    () => {
      c.scale(r / 6, r / 6);
      circle(c, 0.65, 1, 6.5, '#28191258');
      const ear = new Path2D('M4.8 -1.6 C10 -3.3 10.1 3.3 4.8 1.6');
      stroke(c, ear, '#765d4a', 2.8);
      stroke(c, ear, porcelain, 1.62);
      circle(c, 0, 0, 6, porcelain, '#776450', 0.86);
      circle(c, 0, 0, 4.75, '#d9ccb3', '#ad9e8b', 0.52);
      circle(c, 0.35, 0.5, 3.8, '#eee5d4');
      if (fill <= 0) return;
      const radius = Math.min(4.7, Math.sqrt(fill) * 5.6);
      circle(c, 0, 0, radius, '#c2783e');
      circle(c, 0, 0.12, radius * 0.86, fill > 0.76 ? '#955029' : '#502715');
      if (foam > 0) {
        c.save();
        c.scale(foam, foam);
        c.rotate(-angle + 0.16);
        // Pull through the paired petals with a final fine stream.
        c.fillStyle = '#fff3cc';
        c.fill(
          new Path2D(
            'M0 3.5Q-5.6 .1-1.6 .2L0 1.4L1.6 .2Q5.6 .1 0 3.5Z M0 .25Q-5.1 -2.6 -2 -2.4L0 -1.2L2 -2.4Q5.1 -2.6 0 .25Z'
          )
        );
        circle(c, 0, -2.45, 0.82, '#fff3cc');
        line(c, 0, -2.5, 0, 3.45, '#fff3cc', 0.56);
        c.restore();
      }
      c.beginPath();
      c.arc(0, 0, radius * 0.83, 3.45, 4.36);
      c.lineWidth = 0.54;
      c.strokeStyle = '#f5c18a';
      c.stroke();
    },
    angle
  );
}

function vapour(c: Pen, x: number, y: number, time: number, power: number) {
  if (power <= 0) return;
  place(c, x, y, () => {
    // Offset a pair of curls. Both ends feather out before each cycle wraps.
    for (let i = 0; i < 3; i++) {
      const phase = (time * 0.77 + i / 3) % 1;
      const amount = Math.sin(Math.PI * phase);
      const drift = Math.sin(time * 2.4 + i * 3.6);
      const h = 10 + 26 * power;
      const u = (i - 1) * 2.4 + drift * 1.4,
        v = -phase * h;
      const curl = new Path2D();
      curl.moveTo(u, v);
      curl.bezierCurveTo(u + 6, v - 4, u - 5 - drift * 3, v - 7, u - 2 + drift, v - 13);
      c.globalAlpha = amount * (0.45 + power * 0.5);
      stroke(c, curl, '#fffbf533', 4.1 + phase * 2);
      stroke(c, curl, '#fffcf1e4', 0.98 + phase * 1.05);
    }
  });
}

// A 54 × 44 unit cutaway. The gauge panel and the tray stay readable when the
// whole floor is visible. The brew parameter is a fraction, independent of fps.
function espresso(c: Pen, night: boolean, time: number, brew: number, fullSize: boolean, held: boolean) {
  const pump = ramp(brew, 0.07, 0.22) * (1 - ramp(brew, 0.63, 0.78));
  const water = ramp(brew, 0.12, 0.24) * (1 - ramp(brew, 0.66, 0.72));
  const hot = ramp(brew, 0.01, 0.13) * (1 - ramp(brew, 0.81, 0.99));
  const fill = ramp(brew, 0.14, 0.72),
    foam = ramp(brew, 0.71, 0.96);
  const pulse = 0.5 + 0.5 * Math.sin(time * 13);
  const glow = brew < 0 ? '#93c6a6' : brew >= 0.9 ? '#a0ffb2' : '#ffcd53';
  const base = night ? '#5e211f' : '#922b26';
  const red = gradient(c, -21, 23, night ? '#e87851' : '#ff9570', '#da4732', night ? '#a1281f' : '#bf3025', base);

  // Pressed steel base, slotted grate and curved lacquered side cheeks.
  shade(c, 2.7, 1.1, 1.85, () => box(c, -27.4, -21.5, 54.8, 43.4, '#2e3534', 4.2, ink, 1.15));
  box(c, -25.9, -3, 51.8, 23.2, chrome(c, -26, 52), 2.7, '#141d1c', 0.78);
  for (let i = -8; i <= 8; i++) line(c, i * 2.55, 0.6, i * 2.55, 17.4, '#394444', 1.05);
  line(c, -22.8, 18.9, 22.8, 18.9, '#eae7da', 0.86);
  for (const x of [-26.1, 22.5]) {
    box(c, x, -15, 3.6, 34.6, base, 1.4, ink, 0.88);
    line(c, x + 1, 4, x + 1, 18, '#f36a4c', 1.16);
  }
  box(c, -27.3, -21.5, 54.6, 23.8, red, 4.4, ink, 1.22);
  line(c, -22.9, -19.95, 22.9, -19.95, '#ffd0a4', 1.14);
  line(c, -24, 0.4, 24, 0.4, '#f3ca84', 1.38);
  line(c, -22.8, -18, 22.8, -18, '#812e25', 0.85);
  if (fullSize) {
    for (const x of [-21.6, 21.6]) {
      for (let i = -1; i <= 1; i++) line(c, x + i * 1.96, -14, x + i * 1.96, -8.35, '#672524', 0.92);
    }
  } else {
    // The pantry keeps its existing walnut end caps.
    for (const x of [-25.6, 21.9]) {
      box(c, x, -19, 3.7, 17.8, '#a96332', 1.25, '#663428', 0.9);
      line(c, x + 1, -17.7, x + 1, -2.8, '#eba96d', 0.7);
    }
  }
  dial(c, -9.3, 0.08 + hot * 0.42 + pump * (0.27 + 0.03 * pulse));
  dial(c, 9.3, 0.29 + hot * 0.29 + foam * 0.37);
  for (const x of [-18.5, 18.5]) {
    circle(c, x, -3.8, 3.7, brass, ink, 0.83);
    circle(c, x, -3.8, 2.7, '#343331', '#f5cf92', 0.5);
    place(c, x, -3.8, () => line(c, 0, -2, 0, 1.6, '#d4d9cc', 1.1), (x < 0 ? pump : foam) * 1.87 - 0.6);
  }
  for (const [y, color] of [
    [-14, glow],
    [-9, pump ? '#ffca6e' : '#63302a'],
    [-4, foam ? '#bff9fc' : '#63302a'],
  ] as const) {
    circle(c, 0, y, 1.85, ink, brass, 0.65);
    circle(c, 0, y, 1.26, color);
  }
  if (night || brew >= 0) light(c, 0, -14, 6.2, 6.2, glow + '86');

  // Steam arm and valve on the right, turned wooden portafilter on the left.
  const wand = new Path2D('M18.5 -.2V3Q18.5 7 15.5 7Q13 7 13 10L15.5 15');
  stroke(c, wand, '#2c3333', 3.5);
  stroke(c, wand, '#d8dacc', 1.86);
  circle(c, 15.5, 15.1, 1.52, '#515e5c', '#27332f', 0.54);
  place(
    c,
    0,
    2.35,
    () => {
      line(c, -1, 0, -12, 0, ink, 4.1);
      line(c, -1, 0, -12, 0, '#d4dbd4', 2.5);
      box(c, -23, -2.6, 13.8, 5.2, gradient(c, -2.6, 5.2, '#d18b53', '#864021', '#48281d'), 2.5, ink, 1);
      line(c, -10.4, -2.15, -10.4, 2.15, brass, 1.82);
      line(c, -20.7, -1.1, -12.5, -1.1, '#e79a5c', 0.68);
    },
    -0.43 + 0.3 * ramp(brew, 0, 0.13) - 0.3 * ramp(brew, 0.85, 1)
  );
  circle(c, 0, 2.4, 5, '#5b6565', ink, 0.95);
  circle(c, 0, 2.4, 3.88, '#aebdbd', porcelain, 0.85);
  circle(c, 0, 2.4, 2.32, '#485655');
  if (night || hot) light(c, 0, 10.1, 19, 14, hot ? '#ffba5299' : '#ffca793e');
  circle(c, 0, 12, 8.2, '#ede3d0', ink, 0.88);
  circle(c, 0, 12, 7.42, '#c1bba5', '#fff9e6', 0.58);
  if (!held) cup(c, 0, 12, 6.25, 0.16, fill, foam);
  box(c, -1.4, 3.8, 2.8, 4.25, chrome(c, -1.4, 2.8), 0.5, ink, 0.6);
  if (water > 0) {
    const y = 8 + 4.4 * water;
    line(c, 0, 8, 0, y, '#663313', 2.28);
    line(c, -0.45, 8, -0.45, y, '#db924e', 0.75);
    circle(c, 0, y, 0.77 + pulse * 1.31, 'transparent', '#f8c790', 0.53);
  }
  vapour(c, 15.5, 15, time, brew < 0 ? 0.18 : hot * (0.52 + foam * 0.48));
  if (!held) vapour(c, 0, 11.8, time + 0.38, fill * 0.95);
}

function bean(c: Pen, x: number, y: number, angle: number) {
  place(
    c,
    x,
    y,
    () => {
      box(c, -1.55, -1, 3.1, 2, '#8b4828', 0.98, '#3c2317', 0.47);
      line(c, -0.94, 0.12, 0.94, -0.12, '#4e271b', 0.38);
      line(c, -0.66, -0.61, 0.33, -0.64, '#df9c6b', 0.31);
    },
    angle
  );
}

function grinder(c: Pen, brew: number, night: boolean) {
  // Glass hopper and a removable dosing cup beneath the chute.
  shade(c, 2.8, 1.6, 2.2, () => box(c, -10, -9.6, 20, 35.5, '#273436', 4.2, ink, 1));
  box(c, -8.4, 8, 16.8, 16, chrome(c, -8, 16), 3.5, '#141d1d', 0.92);
  circle(c, 0, 16, 6.9, '#77807b', ink, 0.83);
  circle(c, 0, 16, 5.8, '#46342c', '#edeee2', 1.06);
  circle(c, -0.2, 16, 4.67, brew >= 0 && brew < 0.15 ? '#92613b' : '#81776b');
  box(c, -3.2, 6, 6.4, 7, chrome(c, -3.2, 6.4), 1.05, '#182522', 1);
  circle(c, 0, 0, 10.1, '#8b795a', ink, 1.26);
  circle(c, 0, 0, 8.83, '#48231a', '#c8e7e1', 1.17);
  const rand = random(76);
  place(
    c,
    0,
    0,
    () => {
      for (let j = 0; j < 22; j++) {
        const angle = 2.4 * j,
          r = 1.55 * Math.sqrt(j);
        bean(c, Math.cos(angle) * r, Math.sin(angle) * r, tau * rand());
      }
    },
    tau * ramp(brew, 0, 0.18)
  );
  circle(c, 0, 0, 8, '#8ec8cd2e');
  c.beginPath();
  c.arc(0, 0, 7.4, 3.58, 4.99);
  c.lineWidth = 1.45;
  c.strokeStyle = '#fbffffaa';
  c.stroke();
  circle(c, 5, 4, 0.86, '#fafdeead');
  circle(c, -6.6, 9.3, 1.12, brew >= 0 && brew < 0.16 ? '#eea747' : '#77c19c');
  if (night) light(c, -6.6, 9.3, 5, 5, '#fbba607c');
}

function tray(c: Pen) {
  shade(c, 2.5, 1.1, 2.8, () => box(c, -16, -15.5, 32, 31, '#663c27', 2.7, '#3f2d21', 0.94));
  box(c, -14.3, -13.8, 28.6, 27.6, '#97603a', 1.6, '#c28a56', 0.8);
  place(
    c,
    0.1,
    -0.1,
    () => {
      box(c, -12.8, -11.5, 25.6, 23.5, '#f1e9d9', 1, '#684337', 0.68);
      for (let y = -10; y < 12; y += 2.3) line(c, -12.4, y, 12.2, y, '#857c6961', 0.4);
      for (const x of [7.8, 9.7]) line(c, x, -11.2, x, 11.7, '#b74332', 1.14);
    },
    -0.1
  );
  cup(c, -6.3, -5.5, 4.8, -0.26);
  cup(c, -6.3, 5.4, 4.6, 0.3);
  place(
    c,
    7.2,
    -4.7,
    () => {
      box(c, 3.6, -2.3, 4.8, 4.6, '#0000', 1.3, ink, 1.84);
      box(c, 3.6, -2.3, 4.8, 4.6, '#0000', 1.3, '#dce0d6', 0.88);
      const jug = new Path2D('M-7.7 -1.4L-5 -2.9A5.85 5.85 0 1 1 -5 2.9Z');
      c.fillStyle = chrome(c, -6, 12);
      c.fill(jug);
      stroke(c, jug, '#293333', 0.8);
      circle(c, 0, -0.2, 4.3, '#e1e4dc', '#5a6a6c', 0.73);
      circle(c, 0, 0.45, 3.43, '#fff8eb');
    },
    -0.51
  );
  place(
    c,
    7.7,
    6,
    () => {
      line(c, 0, -5, 0, 5, ink, 2.23);
      line(c, 0, -5, 0, 5, '#e0e1d7', 1.14);
      box(c, -1.84, -6.7, 3.68, 5.5, chrome(c, -2, 4), 1.8, ink, 0.66);
    },
    0.52
  );
}

function blooms(c: Pen) {
  circle(c, 0, 0, 9.5, '#af6a46', '#563b28', 0.93);
  plant(c, 0, 0, 13, 9);
  for (const [x, y, v] of [
    [-4.2, 2.6, 1.05],
    [3.1, -3.5, 0.91],
    [4.8, 3.4, 0.76],
  ]) {
    place(c, x, y, () => {
      c.scale(v, v);
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5;
        circle(c, 1.76 * Math.cos(a), 1.76 * Math.sin(a), 1.37, porcelain, '#d8c8a3', 0.34);
      }
      circle(c, 0, 0, 1.25, '#f7ad40', '#924525', 0.43);
    });
  }
}

/** World X/Z metres. The full repaint area, including shadow and vapour,
 * is [-24.72, -23.03] × [3.39, 4.17]. The counter faces +Z. */
export function drawCoffee406(c: Pen, night: boolean, time: number, brew: number, held = false): void {
  place(c, -24.61, 3.54, () => {
    c.scale(0.01, 0.01);
    c.beginPath();
    c.rect(-11, -15, 169, 78);
    c.clip();
    c.lineCap = c.lineJoin = 'round';
    // 146 × 50 cm oak top, with the walnut slats visible along the front.
    shade(
      c,
      5,
      2.5,
      4,
      () => box(c, 0.4, 0.4, 145.2, 49.2, '#643921', 2.6, '#4a3425', 1.15),
      night ? '#0c111ba8' : '#2e1e188d'
    );
    for (let x = 2; x < 145; x += 3.8) line(c, x, 46, x, 48.7, '#b6835a', 1.75);
    box(
      c,
      0.45,
      0.5,
      145.1,
      46.5,
      night ? gradient(c, 0, 47, '#92643f', '#b9824e', '#8d593b') : gradient(c, 0, 47, '#e0b17b', '#e8b981', '#d59e67'),
      2.3,
      '#633d28',
      1.04
    );
    const rand = random(416);
    for (let i = 0; i < 79; i++) {
      const x = 2.6 + rand() * 110,
        y = 2.6 + rand() * 42;
      line(c, x, y, x + 9 + rand() * 21, y + rand() * 0.72, i % 3 ? '#75452026' : '#fff5db43', 0.52);
    }
    line(c, 2.4, 1.65, 143, 1.65, '#fff1cb98', 1.16);
    line(c, 2.4, 45.5, 143, 45.5, '#f8ca89', 0.94);
    if (night) light(c, 51, 26, 84, 34, '#ffd0765c');
    place(c, 13, 18, blooms);
    // A walnut tamper, resting on the brass base clear of the drip tray.
    shade(c, 1.8, 0.9, 1.2, () => circle(c, 15, 37.5, 5, brass, ink, 0.66));
    circle(c, 15, 37.5, 3.9, '#ba844f', '#faf2d5', 0.65);
    circle(c, 15, 37.5, 2.9, '#633820', '#452b21', 0.67);
    line(c, 13.8, 36.4, 15.4, 35.9, '#e5b07d', 0.71);
    bean(c, 84, 43, -0.3);
    bean(c, 88, 44, 0.77);
    place(c, 92, 15, () => grinder(c, brew, night));
    place(c, 125, 24, tray);
    place(c, 51, 25, () => {
      // Fit the 48 × 42 cm chassis. Slide the two warming cups behind the
      // gauges for the cutaway, leaving the serving cup on the model axis.
      c.scale(48 / 55, 42 / 44);
      espresso(c, night, time, brew, true, held);
      cup(c, -11.5, -20.3, 4.32, 0.34);
      cup(c, 3.5, -20.3, 4.32, -0.12);
    });
  });
}

/** Local coordinates from coffeeBar's upper-left corner. Covers only the
 * old machine, clipped to [2, 65] × [-14, 52] including the steam. */
export function drawCafeMachine(c: Pen, night: boolean, time: number, brew: number, held = false): void {
  place(c, 0, 0, () => {
    c.beginPath();
    c.rect(2, -14, 63, 66);
    c.clip();
    c.lineJoin = c.lineCap = 'round';
    c.translate(34, 25.5);
    espresso(c, night, time, brew, false, held);
  });
}
