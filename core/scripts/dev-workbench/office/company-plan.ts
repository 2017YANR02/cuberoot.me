import type { Member } from './contract.ts';
import type { Point } from './navigation.ts';
import {
  companyBounds,
  companyColumn,
  companyDesks,
  companyDoor,
  companyRoom,
  companyWindow,
  type CompanyDesk,
} from './company-geometry.ts';
import { box, circle, gradient, light, line, place, random, shade, type Pen } from './drawing.ts';
import { plant } from './botanical.ts';
import { lookOf } from './layout.ts';
import { drawWorker } from './people.ts';
import { drawChair, drawDesk, drawScreen } from './workstation.ts';

// Render the local coordinates from x5_desks.py and x5_window.py in centimetres.
// The GLB transform and all overlays use world metres (+X right, +Z down).
const origin = { x: companyRoom.x + companyRoom.w / 2, y: companyRoom.y };
const half = companyRoom.w * 50;
const depth = companyRoom.h * 100;
const hall = (companyBounds.h - companyRoom.h) * 100;
const ink = '#323b39';
const enamel = '#faf8ed';
const glass = '#b7d6d3';
const X = (x: number) => (x - origin.x) * 100;
const Y = (y: number) => (y - origin.y) * 100;

// Anchor each name at the near edge of its bench. The central aisle is
// narrower than a badge, so centring on the chairs would overlap names.
function front({ top, facing }: CompanyDesk) {
  return top.x + (facing.x < 0 ? top.w : 0);
}

export const planTags: Point[] = companyDesks.map((desk) => ({
  x: front(desk),
  y: desk.top.y + desk.top.h + (desk.index % 2 ? -0.07 : 0.065),
}));

function carpet(c: Pen, night: boolean) {
  const rand = random(406);
  c.save();
  c.beginPath();
  c.rect(-half, 0, half * 2, depth);
  c.clip();
  box(c, -half, 0, half * 2, depth, night ? '#414851' : '#b6b0a5');
  // Quarter-turned carpet tiles with fine, interrupted loop-pile ridges.
  for (let row = 0; row < depth / 50; row++) {
    for (let col = -5; col <= 5; col++) {
      place(
        c,
        col * 50,
        25 + row * 50,
        () => {
          box(c, -25, -25, 50, 50, rand() < 0.5 ? '#211a2310' : '#f4f0de0a', 0, '#261e1c21', 0.38);
          for (let i = 0; i < 30; i++) {
            const v = -24 + i * 1.65;
            line(c, -25, v, 25, v, rand() < 0.5 ? '#18161313' : '#fff5df1f', rand() * 0.6 + 0.27);
            const x = -25 + rand() * 40;
            line(c, x, v + 0.8, x + rand() * 9, v + 0.8, '#6c666224', 0.53);
          }
        },
        (row + col) % 2 ? Math.PI / 2 : 0
      );
    }
  }
  const warm = night ? '#f6ac6236' : '#fff9de52';
  for (const x of [-175, 0, 175]) {
    light(c, x, 99, 169, 164, warm);
    light(c, x, 292, 156, 154, warm);
  }
  // The long sill has two mullions. A grazing shaft also enters from the return.
  const rays = new Path2D(
    'M-270 0H-159L-22 340H-133Z M-151 0H128L265 340H-14Z M136 0H270V340Z M270 96L70 216V368L270 264Z'
  );
  c.fillStyle = gradient(c, 0, 350, night ? '#81c1fb3f' : '#fff7d586', night ? '#80d4ff00' : '#fff7d500');
  c.fill(rays);
  if (night) {
    light(c, -104, 13, 259, 93, '#87d0ff59');
    light(c, 165, 22, 138, 123, '#6fb7dc55');
    light(c, 163, 399, 102, 120, '#e6b57343');
  }
  // Small recesses at the skirting and the glass track.
  for (const side of [-1, 1]) {
    const g = c.createLinearGradient(side * half, 0, side * (half - 28), 0);
    g.addColorStop(0, '#221c2678');
    g.addColorStop(1, '#221c2600');
    box(c, -half, 0, half * 2, depth, g);
  }
  box(c, -half, depth - 26, half * 2, 26, gradient(c, depth - 26, 26, '#382b2000', '#382b2054'));
  c.restore();
}

function passage(c: Pen, night: boolean) {
  const rand = random(5406);
  const fabric = night ? ['#364048', '#414750', '#374249'] : ['#9ca49e', '#979d99', '#969b94'];
  c.save();
  c.beginPath();
  c.rect(-half - 11, depth, half * 2 + 22, hall);
  c.clip();
  // Half-drop tiles and ochre yarn bands from x5_corridor.py. The parquet
  // in the lounge starts beyond this part of the corridor.
  for (let row = 0; row < hall / 22.5; row++) {
    const y = depth + row * 22.5;
    for (let x = -362 + ((row * 55.7) % 100); x < half + 11; x += 100) {
      box(c, x, y, 100.25, 22.8, fabric[Math.floor(rand() * 3)]);
      const ochre = rand() < 0.16 ? Math.floor(rand() * 8) : -10;
      if (ochre >= 0) box(c, x, y + ochre * 2.25, 100, 6.75, night ? '#9f8659' : '#c3aa6b');
      for (let j = 0; j < 10; j++) {
        const v = y + 1.1 + j * 2.25;
        line(c, x, v, x + 100, v, rand() < 0.5 ? '#fff6dd31' : '#22271b2b', 1.5);
        line(c, x + rand() * 42, v, x + 56 + rand() * 44, v, '#fff6e423', 0.7);
      }
    }
  }
  box(c, -half - 11, depth, half * 2 + 22, 35, gradient(c, depth, 35, '#231f2268', '#231f2200'));
  for (const x of [-195, 103]) light(c, x, 494, 191, 115, night ? '#f3b25d46' : '#fff0ba64');
  // The oblique shelf and the low red fire cabinet clip the eastern edge.
  place(
    c,
    306,
    420,
    () => {
      box(c, 0, -5, 96, 20, enamel, 0, ink, 1.1);
      for (let u = 15; u < 88; u += 26) box(c, u, 4, 21, 9, '#cfc9dc', 1, '#6f6880', 0.85);
      line(c, 0, 0, 95, 0, '#3e5a61', 4);
    },
    Math.atan2(92, -27)
  );
  place(
    c,
    257.6,
    462.1,
    () => {
      shade(c, 5, 2, 4, () => box(c, -21.8, -11.3, 43.6, 22.6, '#b52f3b', 1, '#562a31', 1));
      box(c, -20, -10, 40, 19, '#c74947', 1, '#ea8771', 0.76);
      for (const x of [-16, 16]) box(c, x - 2, 9, 4, 2, '#bbc5bc', 0.4, ink, 0.8);
      line(c, -20, -9.5, 20, -9.5, '#ffb098', 0.93);
    },
    Math.atan2(41.2, -10.2)
  );
  c.restore();
}

/** Three butt-glazed spans at the entrance and the two runs of window. */
function glazing(c: Pen, stops: number[], night: boolean) {
  const frame = night ? '#17282e' : '#3b4c49';
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1],
      b = stops[i];
    box(c, a, -5.3, b - a, 10.6, frame, 0, '#1e2b2b', 0.85);
    box(c, a + 1, -3.8, b - a - 2, 7.6, night ? '#467987' : glass);
    line(c, a + 1, 1.7, b - 1, 1.7, night ? '#27535c' : '#63959f', 1.15);
    line(c, a + 1, -2.8, b - 1, -2.8, night ? '#94d4f1' : '#fffefc', 1.5);
    for (let x = a + 9; x < b - 19; x += 49) {
      line(c, x, 3.6, x + 7, -3.6, '#ffffff88', 3);
      line(c, x + 6, 3.6, x + 13, -3.6, '#ffffffac', 1.4);
    }
  }
  for (const x of stops) {
    box(c, x - 2, -5.8, 4, 11.6, frame, 0, '#152827', 0.64);
    line(c, x - 0.95, -4.7, x - 0.95, 4.6, '#cdd5c4', 0.9);
  }
}

function northWindow(c: Pen, night: boolean) {
  const shelf = 100 * companyWindow.h;
  const uprights = [-155, 132.5];
  shade(c, 11, 3, 8, () => box(c, -half, 0, half * 2, shelf, '#b4aa9a', 0, ink));
  box(c, -half, 0, half * 2, shelf - 2, gradient(c, 0, shelf, '#888b82', '#eee9d8', enamel));
  place(c, 0, -4, () => glazing(c, [-half, ...uprights, half], night));
  for (const x of uprights) {
    box(c, x - 1.6, 0.5, 3.2, shelf - 2, '#8b8c80', 0, '#4a5850', 0.8);
    line(c, x - 0.5, 1, x - 0.5, shelf - 3, '#fffceb', 1.15);
  }
  // The spare full-size keyboard and the little puzzle display share the sill.
  box(c, -108, 9, 42, 12, '#a6aaa4', 1.2, ink, 0.7);
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 20; i++) {
      if (i === 15 || (j === 4 && i >= 4 && i <= 8)) continue;
      box(c, -106.9 + i * 2, 10 + j * 2, 1.56, 1.52, '#28312e', 0.25);
    }
  }
  box(c, -99, 18, 9.4, 1.55, ink, 0.3);
  box(c, -130, 9, 17, 12, '#dde3dc', 1.3, '#67726a', 0.6);
  box(c, -141, 10, 6, 10, '#fefaf0', 3, ink, 0.65);
  const faces: Record<string, string> = {
    O: '#ff7b33',
    B: '#3482bd',
    G: '#3dba72',
    W: enamel,
    R: '#e65851',
    Y: '#ffda53',
  };
  for (const [i, pattern] of ['OBOGWOGRY', 'WWWWWWWWW', 'GYBYROWGB', 'RBGYOORWY', 'WWYYGGOOB', 'GGWWYBROR'].entries()) {
    const x = -60 + i * 11;
    box(c, x, 10, 10, 10, '#293735', 1.1);
    for (let j = 0; j < 9; j++) {
      box(c, x + 0.55 + 3.04 * (j % 3), 10.55 + 3.04 * Math.floor(j / 3), 2.78, 2.78, faces[pattern[j]], 0.4);
    }
  }
  // Stacked cloth, notebooks, violet packaging and a stainless tumbler.
  for (const [x, w, color] of [
    [-256, 21, '#d37f69'],
    [-228, 14, '#80b2b2'],
    [-195, 27, '#426078'],
    [21, 26, '#7d6c99'],
    [69, 15, '#b34342'],
    [108, 17, '#d78b8c'],
    [149, 18, '#669b8f'],
  ] as const) {
    box(c, x, 8, w, 13, color, 1, ink, 0.7);
    box(c, x + 1, 17, w - 2, 3, '#faf1dc');
    line(c, x + 3, 9, x + 3, 17, '#f9e9ce93', 1.2);
  }
  circle(c, 186, 15, 6.8, '#637370', ink, 1);
  circle(c, 186, 15, 4.6, '#49372e', '#d6ded6', 1.55);
  plant(c, -219, 15, 18, 6);
  plant(c, 58, 14, 13, 5);
  // Small cobalt cable tote tucked against the window corner of bank A.
  box(c, -54.6, 25.2, 20.4, 16.5, '#294882', 2, ink, 1);
  box(c, -52.4, 27, 16, 12, '#172e53', 2, '#6693bb', 1);
  circle(c, -45, 33.2, 4.6, '#4d5b60', '#f0f1dc', 1);
  line(c, -48, 31, -39, 39, '#bbbcb5', 0.8);
}

function partitions(c: Pen, night: boolean) {
  const wall = night ? '#1e3037' : '#3c4945';
  const trim = night ? '#6a7e7c' : '#eae6d7';
  const cx = X(companyColumn.x),
    cy = Y(companyColumn.y),
    r = companyColumn.radius * 100;
  shade(c, 7, -3, 6, () => circle(c, cx, cy, r, wall, '#252b2d', 1));
  circle(c, cx, cy, r - 2.5, trim, '#63706a', 1);
  circle(c, cx, cy, r - 6, night ? '#3f5356' : '#f9f3e7', '#a9ab9a', 0.75);
  for (const x of [-half - 11, half]) {
    box(c, x, -10, 11, depth + 18, wall, 0, '#20312f', 1.4);
    line(c, x + 1.7, -9, x + 1.7, depth + 7, '#9ba9a4', 1.15);
    const inner = x < 0 ? x + 11 : x;
    line(c, inner, 1, inner, depth - 5, trim, 2.2);
  }
  box(c, -half + 1, 252.4, 2.1, 19.2, enamel, 0.5, '#5d5b50', 0.6);
  // Low blind and shelf behind the chairs of bank B.
  place(
    c,
    half,
    0,
    () => {
      shade(c, 4, -3, 3, () => box(c, 92, 0, 192, 16.5, trim, 0, ink, 1.4));
      glazing(c, [92, 248, 284], night);
      for (let i = 96; i < 280; i += 4) line(c, i, 6, i, 15, '#40423536', 0.6);
      box(c, 160, 6, 28, 10, '#d97146', 1.3, ink, 0.75);
      box(c, 164, 6, 17, 10, '#f0eadb', 1);
      circle(c, 176, 11, 6.4, 'transparent', '#973d58', 2.8);
      circle(c, 215, 11, 6.5, '#ede8d9', '#686d68', 1.6);
      line(c, 211, 12, 215, 12, '#939c99', 1.1);
      box(c, 266, 5, 14, 13.5, '#51915f', 1, ink, 0.85);
      box(c, 268, 6, 11, 10, '#b6cd66', 1, '#718648', 0.8);
    },
    Math.PI / 2
  );
}

// The local window line is at Z=2.40 in x5_office_entry.py.
function cabinets(c: Pen) {
  const red = '#a44043',
    coal = '#343538';
  // Red piping and a pair of straps distinguish the backpack from the hard cases.
  place(
    c,
    -250,
    345,
    () => {
      for (const y of [-9, 9]) box(c, -16, y - 3, 19, 6, '#141b20', 2);
      shade(c, 5, 3, 4, () => box(c, -12, -18, 25, 36, coal, 9, '#212329', 1));
      box(c, -9, -16, 18, 32, gradient(c, -16, 32, '#646763', '#444c4f', '#293236'), 8, '#131e21', 1);
      box(c, 2, -12, 13, 24, '#45484a', 6, '#ac4a40', 1.1);
      line(c, 2, -8, 2, 8, '#151f21', 1.4);
      line(c, 2, 5, 5, 9, '#d0d3c9', 1.2);
      box(c, -4, -6, 3, 12, '#24292a', 1);
    },
    -0.11
  );
  for (const [x, y, w, h] of [
    [-241, 370, 39, 34],
    [-2, 367, 35, 14],
  ]) {
    shade(c, 5, 3, 4, () => box(c, x, y, w, h, coal, 6, '#212329', 1));
    box(c, x + 3, y + 4, w - 6, h - 7, '#44494b', 4, '#838d8b', 1.15);
    line(c, x + 1, y + h / 2, x + w - 1, y + h / 2, '#131f23', 3);
    box(c, x + w / 2 - 6, y + h / 2 - 2, 12, 4, '#687577', 1, ink);
    line(c, x + w / 2 - 4, y + h / 2, x + w / 2 + 4, y + h / 2, enamel, 1.3);
  }
  for (let j = 0; j < 5; j++) {
    const x = -234 + j * 6;
    line(c, x, 376, x, 384, '#6b7476', 1.3);
    line(c, x, 390, x, 398, '#6b7476', 1.3);
  }
  for (const x of [-174, -135]) {
    shade(c, 6, 3, 4, () => box(c, x - 18.5, 366, 37, 44, '#c2c1b7', 1, ink, 1));
    box(c, x - 16.4, 367, 32.8, 42, enamel, 1, '#6c716b', 0.8);
    for (const s of [-17, 17]) line(c, x + s, 370, x + s, 406, '#fffef2', 1.7);
    box(c, x - 7, 366, 14, 2.4, '#9c968c', 1, ink, 0.6);
  }
  box(c, -188, 373, 28, 29, '#595854', 0.5, '#c6c9bf', 2);
  for (let j = 0; j < 6; j++) {
    box(c, -186 + (j % 3), 375 + j * 4, 22, 3.4, ['#c5d3d4', enamel, '#c97660'][j % 3], 0.5, ink, 0.55);
  }
  place(
    c,
    -135,
    388,
    () => {
      box(c, -7, -9, 14, 18, '#9177a3', 1, ink, 0.9);
      box(c, -5, -8, 12, 16, '#c9b4c9', 0.5);
      line(c, -3, -4, 4, -4, '#fbf6e9', 1.8);
    },
    -0.14
  );
  shade(c, 5, 3, 4, () => box(c, -114, 376, 35, 32, gradient(c, 376, 32, '#86a376', '#587953'), 1, ink, 0.85));
  line(c, -113, 392, -80, 392, '#253d2f', 1.1);
  box(c, -101, 376, 8, 32, '#f0dcb497');
  box(c, -92, 396, 10, 7, '#f7efdd', 0.55);
  for (const x of [-90, -89, -87, -84]) line(c, x, 397, x, 401, '#434c43', 0.72);
  box(c, -77, 368, 23, 40, '#94613e', 1, red, 2);
  box(c, -76, 370, 21, 29, gradient(c, 370, 29, '#54402e', '#9c6940', '#72614f'));
  box(c, -74, 378, 17, 19, '#eb9a75', 1, '#682e28', 0.8);
  line(c, -71, 379, -71, 395, '#efc296', 1.1);
  box(c, -76, 401, 21, 6, '#cf9e6d', 0.6);
  shade(c, 4, 2, 4, () => box(c, -51, 368, 44, 40, gradient(c, 368, 40, '#bb5749', red, '#762f35'), 1.2, '#603231', 1));
  box(c, -48, 382, 38, 16, gradient(c, 382, 16, '#988872', '#e3d5ba', '#c8b89f'), 0.6, enamel, 2.3);
  for (const x of [-47, -11]) {
    const inside = x < -30 ? x + 6 : x - 6;
    line(c, x, 383, inside, 390, '#92755d', 0.9);
    line(c, x, 397, inside, 390, '#92755d', 0.9);
  }
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(-40, 390 + s * 8);
    c.quadraticCurveTo(-29, 390 + s * 19, -18, 390 + s * 8);
    c.strokeStyle = '#f49b76';
    c.lineWidth = 1.35;
    c.stroke();
  }
  // Low rack and roll-up display on two steel feet, viewed edge-on.
  box(c, -1, 386, 54, 13, '#8a9e77', 2, '#495659', 1.3);
  for (const x of [11, 71]) box(c, x - 2, 384, 4, 30, '#c9cac1', 1.2, ink, 0.7);
  box(c, -4, 402, 90, 12, '#d5d3c9', 2, ink, 0.85);
  box(c, -3, 404, 88, 6, '#7963a3', 1, '#554472', 0.8);
  line(c, 1, 406, 82, 406, '#e8dfe1', 1);
  plant(c, -135, 372, 20, 14);
  plant(c, 43, 389, 16, 28);
}

function entrance(c: Pen, night: boolean) {
  const left = X(companyDoor.x),
    right = left + companyDoor.w * 100;
  const hinge = right + 3.5;
  const leaf = companyDoor.w * 100 - 0.9;
  const swing = (104 * Math.PI) / 180;
  const frame = night ? '#162428' : '#394443';
  place(c, 0, depth, () => {
    glazing(c, [-268, -148.3, -30.7, 87], night);
    line(c, left, -2.2, right, -2.2, '#62533f', 2);
    line(c, left, -0.9, right, -0.9, '#e3decb', 1.3);
    box(c, right, -8, half - right, 16, frame, 0, '#182529', 1);
    box(c, right + 9, -6.7, half - right - 10, 13.4, night ? '#637472' : '#f1ead9');
    box(c, 87, -8, left - 87, 16, frame, 0, '#182529', 1);
    line(c, 88, -6, left - 1, -6, '#899794', 1.1);
    box(c, 97, -12, 21, 5, '#d9dcd4', 0.5, ink, 0.96);
    for (const x of [99, 104, 109, 114]) box(c, x, -11, 3, 2, '#688166', 0.4);
    box(c, 98, 7, 20, 12, '#26323a', 2.3, '#172729', 1.24);
    box(c, 100, 9, 12, 7, '#6299ce', 1, '#abcde0', 0.65);
    circle(c, 115, 12, 1.35, '#a0ea98');
    if (night) light(c, 107, 14, 33, 24, '#75cdff6f');
    place(c, hinge, -9, () => {
      c.save();
      c.beginPath();
      c.arc(0, 0, leaf, Math.PI, Math.PI + swing);
      c.setLineDash([4.4, 3.6]);
      c.strokeStyle = night ? '#ffedc896' : '#67594694';
      c.lineWidth = 1.1;
      c.stroke();
      c.restore();
      c.rotate(swing);
      shade(c, 5, 3, 5, () => box(c, -leaf, -2.4, leaf, 4.8, '#cd975e', 0.4, ink, 1.2));
      line(c, -leaf + 1, -1, -1, -1, '#f6d9ae', 1.9);
      circle(c, 0, 0, 3.4, '#8b9994', ink, 1.15);
      const handle = 8.2 - leaf;
      line(c, handle, -8.4, handle, 8.4, '#293232', 2.8);
      for (const y of [-8.4, 8.4]) {
        box(c, handle - 1, y - 1.3, 15.1, 2.6, '#7c8989', 1, '#242d31', 0.94);
        line(c, handle + 1, y - 0.5, handle + 13, y - 0.5, '#fff9d6', 0.7);
      }
    });
  });
}

function room(c: Pen, draw: () => void) {
  place(c, origin.x, origin.y, () => {
    c.scale(0.01, 0.01);
    c.lineJoin = 'round';
    c.lineCap = 'butt';
    draw();
  });
}

const anchor = { x: 0, y: 0, room: 0, index: 0 };

// The shared desk artwork spans 144 × 60, from y=-71 to -11. Its monitor
// stays in this frame even when the original chair is pulled off-centre.
function bench(c: Pen, desk: CompanyDesk, draw: () => void) {
  const { top, facing } = desk;
  const side = Math.sign(facing.x);
  const sy = (100 * top.w - 3) / 60;
  const x = X(front(desk)) + side * (1.5 - 11 * sy);
  place(
    c,
    x,
    Y(top.y + top.h / 2),
    () => {
      c.scale((100 * top.h) / 146, sy);
      draw();
    },
    (side * Math.PI) / 2
  );
}

export function drawCompanyPlan(c: Pen, night: boolean, styles: number[]): void {
  room(c, () => {
    shade(
      c,
      12,
      3,
      5,
      () => box(c, -half - 11, -10, half * 2 + 22, depth + hall + 10, ink),
      night ? '#000816ab' : '#38291843'
    );
    passage(c, night);
    carpet(c, night);
    northWindow(c, night);
    partitions(c, night);
    cabinets(c);
    entrance(c, night);

    // Wastebasket sits partly underneath the corner of the near worktop.
    shade(c, 4, 2, 3, () => circle(c, -92.8, 275.9, 13.4, '#e7debe', ink, 0.85));
    circle(c, -92.8, 275.9, 11, '#726e64', enamel, 1.2);
    circle(c, -92.8, 277, 8.4, '#b1a993');
    if (night) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      box(
        c,
        -half - 11,
        -10,
        half * 2 + 22,
        depth + hall + 10,
        gradient(c, 0, depth, '#93b7da86', '#c9c7ce49', '#a7b7ca90')
      );
      c.restore();
    }
    for (const { index, yaw, seat } of companyDesks) {
      place(
        c,
        X(seat.x),
        Y(seat.y),
        () => {
          c.scale(1.16, 1.12);
          drawChair(c, styles[index]);
          // The chair against the column has a folded sage throw on its back.
          if (index === 6) {
            box(c, -13, 13, 25, 13, '#82a898', 2.7, ink, 0.9);
            for (const x of [-10, -6, -4, 5, 9]) line(c, x, 14, x + 0.8, 25, '#517464', 0.7);
            line(c, -12, 22, 11, 22, '#c6d7b8', 1.55);
          }
        },
        -yaw
      );
    }
    for (const desk of companyDesks) {
      bench(c, desk, () => drawDesk(c, anchor, styles[desk.index], night, false));
      if (desk.facing.x > 0) {
        const { top } = desk;
        const x = X(top.x + top.w),
          a = Y(top.y) + 11.75,
          b = Y(top.y + top.h) - 11.75;
        line(c, x, a, x, b, '#3f4845', 2.6);
        line(c, x - 0.5, a, x - 0.5, b, '#adb3a9', 0.86);
        for (const y of [a, b - 5.6]) box(c, x - 1.5, y, 3, 5.6, '#dedccf', 0.3, ink, 0.65);
      }
    }
  });
}

import type { OfficeGame } from './arcade.ts';
import { drawKnockout } from './knockout.ts';

export function drawCompanyStaff(
  c: Pen,
  night: boolean,
  seats: (Member | undefined)[],
  time: number,
  screens?: (HTMLImageElement | undefined)[],
  game?: OfficeGame
): void {
  room(c, () => {
    for (const desk of companyDesks) {
      const { index, seat, top, facing } = desk;
      const member = seats[index];
      if (!member) continue;
      const seed = lookOf(member);
      bench(c, desk, () => {
        drawScreen(c, anchor, member.state, seed, time, night);
        const image = screens?.[index];
        if (!image) return;
        const k = Math.min(52 / image.naturalWidth, 18 / image.naturalHeight);
        const w = image.naturalWidth * k,
          h = image.naturalHeight * k;
        box(c, -26, -64, 52, 18, '#102627');
        c.drawImage(image, -w / 2, -55 - h / 2, w, h);
      });
      // Aim the arms at this keyboard, including the displaced seat at the column.
      const dx = Math.sign(facing.x) * (18 + top.w * 20);
      const dy = (top.y + top.h / 2 - seat.y) * 100;
      const rotation = Math.atan2(dx, -dy * 0.31);
      place(
        c,
        X(seat.x),
        Y(seat.y) + dy * 0.54,
        () => {
          c.translate(0, -Math.min(9, Math.hypot(dx, dy * 0.46) - 24));
          c.scale(0.99, 1.13);
          const hit = game?.ko(member);
          if (hit) {
            const a = Math.atan2(hit.dy, hit.dx) - rotation;
            drawKnockout(c, seed, hit.time, Math.cos(a), Math.sin(a), hit.laser);
          } else drawWorker(c, seed, member.state === 'active' && time > 0, time);
        },
        rotation
      );
    }
  });
}
