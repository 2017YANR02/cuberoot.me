import { memo, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { lookFor } from './appearance.ts';
import { box, circle, gradient, light, line, place, random, type Pen } from './drawing.ts';
import { tr } from './local.ts';
import { radioLooks, type RadioMessage, type RadioRoom, type RadioSeat } from './radio-model.ts';
import './radio-stage.css';

type Point = [number, number];
type Station = { x: number; y: number; track: Point[] };
const hub: Point = [300, 203];

// Coordinates are shared by the physical skyways, their lights and the moving messages.
// Each branch runs from its terminal to the centre of the exchange.
function stations(count: number): Station[] {
  if (count === 2) {
    return [132, 468].map((x, i) => {
      const sign = i ? -1 : 1;
      return { x, y: 229, track: [[x + sign * 50, 225], [x + sign * 90, 203], hub] };
    });
  }
  const upper = Math.ceil(count / 2);
  return Array.from({ length: count }, (_, i) => {
    const back = i < upper;
    const n = back ? upper : count - upper;
    const x = ((back ? i : i - upper) + 0.5) * (600 / n);
    const y = back ? 127 : 321;
    const sign = Math.sign(300 - x);
    const track: Point[] = !sign
      ? back
        ? [[x, 150], hub]
        : [[x - 36, 285], [x - 36, 249], [x, 229], hub]
      : back
        ? [[x + sign * 32, 144], [x + sign * 108, 185], [300 - sign * 33, 185], hub]
        : [
            [x + sign * 46, 302],
            [x + sign * 88, 279],
            [x + sign * 88, n === 2 ? 242 : 255],
            [300 - sign * (n === 2 ? 23 : 49), 221],
            hub,
          ];
    return { x, y, track };
  });
}

const night = '#070d24',
  shell = '#23365a',
  frost = '#e1ffff',
  cyan = '#4ce5ff',
  pink = '#ff619d';
function polygon(c: Pen, fill: string | CanvasGradient, points: Point[], edge?: string) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = 0.8;
    c.stroke();
  }
}

function skyline(c: Pen, count: number) {
  const roll = random(1305);
  box(c, -300, 0, 1200, 400, gradient(c, 0, 400, '#0e133b', '#4c2673', '#111834', night));
  light(c, 312, 95, 390, 141, '#e841843f');
  light(c, 41, 108, 260, 88, '#3b9aff52');
  light(c, 553, 92, 190, 98, '#6c56ff55');
  for (let i = 0; i < 210; i++) {
    const x = roll() * 1200 - 300,
      y = roll() * 89;
    box(c, x, y, i % 8 ? 1 : 2, 1, i % 4 ? '#81b1fc' : frost);
  }
  c.save();
  if (count >= 5) c.translate(100, 0);
  light(c, 300, 86, 132, 116, '#ff5b6790');
  c.beginPath();
  c.arc(300, 86, 59, 0, Math.PI * 2);
  c.clip();
  box(c, 240, 25, 120, 52, gradient(c, 25, 52, '#ffe297', '#ff8373', '#ff5798'));
  for (let i = 0; i < 7; i++) box(c, 240, 78 + i * 6, 120, 5 - i * 0.56, pink);
  c.restore();
  for (let i = 0; i < 2; i++) {
    for (let x = -300; x < 900; ) {
      const w = 9 + Math.floor(roll() * 28),
        base = 122 + i * 13;
      const top = base - Math.floor(roll() * 56) - 18 - Math.max(0, Math.abs(300 - x) - 155) * 0.09;
      const color = i ? '#0b172f' : '#30245a';
      box(c, x, top, w, base - top, color);
      box(c, x + 3, top - 4, w / 2, 4, color);
      if (roll() < 0.38) {
        line(c, x + 4, top, x + 4, top - 14, color, 1.6);
        box(c, x + 3, top - 14, 2, 2, pink);
      }
      const lamp = roll() < 0.45 ? cyan : pink;
      if (roll() < 0.3) box(c, x + w - 3, top, 1.5, 17, lamp);
      for (let u = x + 2; u < x + w - 3; u += 5)
        for (let v = top + 3; v < base; v += 5) {
          if (roll() < 0.36) box(c, u, v, 2.7, 1.6, lamp + (i ? '99' : '66'));
        }
      x += w + 2;
    }
  }
  box(c, -300, 132, 1200, 268, gradient(c, 132, 268, '#19214b', '#0a1232', '#101c42', night));
  for (let i = 0; i < 2000; i++) {
    const x = roll() * 1200 - 300,
      y = 132 + roll() * 268;
    box(c, x, y, 1 + roll() * 18, 0.9, [cyan, pink, '#899bff'][Math.floor((x + 300) / 34) % 3] + (i % 9 ? '26' : '65'));
  }
  // Faint reflections and distant viaducts frame the open water between stations.
  for (const x of [32, 253, 354, 564]) light(c, x, 145, 35, 147, x < 300 ? '#269bfd25' : '#f5539228');
  for (const s of [-1, 1]) {
    c.save();
    c.translate(300, 0);
    c.scale(s, 1);
    for (const y of count < 4 ? [158] : [158, 315]) {
      if (count === 2) c.translate(0, 28);
      for (let i = 0; i < 9; i++) box(c, 170 + 46 * i, y - 5 - i * 6, 5, 18, '#090f2b');
      line(c, 122, y + 4, 600, y - 59, night, 11);
      line(c, 122, y, 600, y - 63, '#7766b3', 1.6);
      line(c, 122, y + 4, 600, y - 59, '#27426b', 2);
      for (let i = 0; i < 36; i++) box(c, 122 + 14 * i, y + 3 - 1.85 * i, 4, 1.6, i % 5 ? cyan : pink);
    }
    c.restore();
  }
  if (count < 4) {
    for (const s of [-1, 1]) {
      place(c, 300 + s * 247, count === 2 ? 356 : 313, () => {
        c.scale(s, 1);
        light(c, 0, 3, 97, 29, '#2e70a066');
        line(c, -80, 9, -14, 9, '#5d83a0');
        line(c, -57, 13, -10, 12, '#477199');
        line(c, -87, 4, -25, 4, '#477199');
        polygon(
          c,
          night,
          [
            [-42, -6],
            [47, -6],
            [33, 8],
            [-35, 8],
          ],
          '#507caa'
        );
        line(c, -36, 5, 34, 5, cyan, 2);
        box(c, -27, -23, 21, 17, shell);
        box(c, -30, -23, 26, 3, '#404e80');
        box(c, -25, -19, 17, 3, '#8cc7e3');
        mast(c, -21, -24, 13, pink);
        for (let i = 0; i < 3; i++) {
          box(c, -3 + i * 13, -15, 12, 9, ['#3e4d83', '#a2576e', '#327089'][i]);
          for (let j = 0; j < 3; j++) box(c, -1 + i * 13 + j * 3, -14, 1, 7, shell);
        }
        light(c, 0, 8, 49, 11, '#66a5ea3c');
      });
    }
  }
}

function bridge(c: Pen, points: Point[]) {
  c.lineJoin = 'round';
  for (const [weight, color, offset] of [
    [24, night, 8],
    [21, shell, 4],
    [18, '#1b2645', 0],
    [15, '#586594', 0],
    [13, '#141c36', 0],
    [5, '#29395e', 0],
  ] as const) {
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y + offset));
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.stroke();
  }
  c.save();
  c.setLineDash([3, 10]);
  c.strokeStyle = '#8cadd9';
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
  for (const [x, y] of points.slice(1, -1)) {
    box(c, x - 4, y + 8, 8, 11, night);
    box(c, x - 3, y + 10, 6, 1, cyan);
  }
}

// One prism with independently lit panes on the two visible facades.
function block(c: Pen, x: number, y: number, r: number, h: number, tint: string, windows = false, lit = true) {
  const rand = random(x * 13 + y * 5 + h + r);
  const t = y - h,
    d = r * 0.44;
  for (const s of [-1, 1]) {
    c.save();
    c.translate(x, t + d);
    c.transform(s, -0.44, 0, 1, 0, 0);
    box(c, 0, 0, r, h, gradient(c, 0, h, s === 1 ? shell : '#343864', night, '#172847'));
    if (windows) {
      for (let v = 4; v < h - 2; v += 6) {
        box(c, 1, v - 1, r - 2, 4, night);
        for (let u = 3; u < r - 4; u += 6) {
          const n = lit ? rand() : 1;
          box(c, u, v, 4, 2.3, n < 0.1 ? '#ffcb76' : n < 0.47 ? tint : n < 0.58 ? '#7588c5' : '#233754');
        }
      }
      box(c, r - 3, 2, 1.4, h - 3, tint);
      polygon(c, '#83b9ff22', [
        [0, 0],
        [r * 0.7, 0],
        [r * 0.22, h],
        [0, h],
      ]);
    } else if (h >= 5) {
      box(c, 2, 2, r - 4, 1, tint);
      for (let u = 4; u < r - 4; u += 8) box(c, u, h - 3, 4, 1, '#7383ac');
    }
    c.restore();
  }
  polygon(
    c,
    gradient(c, t - d, d * 2, '#51648d', '#1a2348'),
    [
      [x - r, t],
      [x, t - d],
      [x + r, t],
      [x, t + d],
    ],
    '#779fc3'
  );
  line(c, x - r, t, x, t + d, tint, 1.5);
  line(c, x, t + d, x + r, t, tint, 1.5);
}

function mast(c: Pen, x: number, y: number, h: number, color: string) {
  line(c, x, y, x, y - h, night, 4);
  line(c, x - 1, y, x - 1, y - h, '#909dd0', 1);
  box(c, x - 3, y - h + 4, 6, 4, shell);
  box(c, x - 1.5, y - h, 3, 3, color);
  light(c, x, y - h + 1, 8, 8, color);
}

const heights = [39, 31, 42, 32, 38, 33];
function tower(c: Pen, index: number, accent: string, scale: number, lit: boolean) {
  const tint = lit ? accent : '#53759f';
  c.scale(scale, scale);
  light(c, 0, 16, 115, 60, accent + (lit ? '3d' : '18'));
  // Broken reflections in the water follow each building's own floodlights.
  if (lit) {
    const ripple = random(index + 77);
    for (let j = 0; j < 31; j++) {
      const x = (ripple() - 0.5) * 102;
      const y = 43 - Math.abs(x) * 0.44 + ripple() * 26;
      box(c, x, y, 2 + ripple() * 10, 1, accent + (j % 4 ? '32' : '6a'));
    }
  }
  block(c, 0, 8, 72, 13, accent);
  block(c, 0, -5, 63, 6, tint);
  // Staggered wings and different equipment give each roof its own silhouette.
  const height = heights[index];
  const side = index % 2 ? -1 : 1;
  const antenna = side * 39;
  block(c, antenna, -13, 17, 26, tint, true, lit);
  if (index % 3 === 0) {
    mast(c, antenna, -39, 30, pink);
    mast(c, antenna + 7, -38, 18, tint);
  } else if (index % 3 === 1) {
    mast(c, antenna, -39, 16, tint);
    c.save();
    c.translate(antenna, -51);
    c.rotate(-side * 0.6);
    c.beginPath();
    c.arc(0, 0, 12, 0, Math.PI);
    c.fillStyle = '#9bbfe7';
    c.fill();
    line(c, 0, 6, 0, -5, night, 2);
    circle(c, 0, -5, 2, pink);
    line(c, -12, 0, 12, 0, tint, 2);
    c.restore();
  } else {
    block(c, antenna, -39, 12, 12, tint, true, lit);
    mast(c, antenna, -51, 12, pink);
  }
  const r = [33, 38, 28, 36, 31, 37][index];
  block(c, 0, -8, r, height, tint, true, lit);
  const roof = -8 - height;
  if (index === 1 || index === 4) block(c, 0, roof + 6, r + 3, 6, tint);
  if (index === 2 || index === 5) {
    // Recessed upper stories leave the lower windows visible below the terrace.
    block(c, 0, roof + height / 2, r + 3, 4, tint);
    block(c, 0, roof + height / 2 - 4, r - 4, height / 2 - 4, tint, true, lit);
  }
  block(c, -side * 37, -1, 20, 14 + index * 2, tint, true, lit);
  for (let j = 0; j < 3; j++)
    line(
      c,
      -side * (38 + j * 4),
      -17 - index * 2 + j * 1.7,
      -side * (30 + j * 4),
      -14 - index * 2 + j * 1.7,
      night,
      1.5
    );
  if (index === 3 || index === 5) {
    const x = -side * 39,
      y = -15 - index * 2;
    c.beginPath();
    c.arc(x, y, 12, Math.PI, Math.PI * 2);
    c.fillStyle = gradient(c, y - 12, 12, tint, shell);
    c.fill();
    c.beginPath();
    c.ellipse(x, y, 6, 12, 0, Math.PI, Math.PI * 2);
    c.strokeStyle = night;
    c.lineWidth = 1;
    c.stroke();
    line(c, x - 12, y, x + 12, y, tint, 2);
    line(c, x - 11, y - 5, x + 11, y - 5, shell, 1);
  }
  block(c, side * 21, 7, 15, 8, tint);
  for (const s of [-1, 1]) {
    mast(c, s * 53, 0, 9, tint);
    light(c, s * 24, 9, 24, 12, tint + '55');
  }
  light(c, 0, roof, 35, 22, tint + 'a0');
  block(c, 0, roof, 18, 3, tint);
  // At rest the entrance has a rolled-down shutter, with the station colour still
  // visible on the lower deck even after the last employee has left.
  box(c, -8, 1, 16, 17, night);
  box(c, -7, 2, 14, 14, lit ? accent : shell);
  if (lit) {
    box(c, -5, 4, 10, 12, night);
    light(c, 0, 17, 15, 7, accent + '88');
  } else {
    for (let y = 4; y <= 14; y += 3) line(c, -6, y, 6, y, '#51678b');
    line(c, -7, 16, 7, 16, pink, 1.5);
  }
}

// Pixel sprites use the office roster's hair, skin and jacket palette.
function pilot(c: Pen, index: number, tint: string, step: number) {
  const { hair, skin, cloth } = lookFor(radioLooks[index]).colors;
  c.scale(2, 2);
  box(c, -5, -5, 10, 5, night);
  box(c, -4, 0, 3, step > 0 ? 2 : 1, night);
  box(c, 1, 0, 3, step < 0 ? 2 : 1, night);
  box(c, -4, -5, 8, 4, tint);
  box(c, -3, -4, 6, 3, cloth[0]);
  box(c, -1, -3, 2, 2, cloth[2]);
  box(c, -5, -14, 10, 10, night);
  box(c, -4, -13, 8, 8, skin[0]);
  box(c, -4, -6, 8, 1, skin[1]);
  box(c, -4, -14, 8, 3, hair[0]);
  box(c, -3, -14, 5, 1, hair[2]);
  box(c, -4, -11, 3, 1, hair[0]);
  for (const s of [-1, 1]) {
    box(c, s === 1 ? 2 : -3, -9, 1, 2, night);
    box(c, s === 1 ? 4 : -6, -11, 2, 4, hair[1]);
    box(c, s === 1 ? 4 : -6, -10, 2, 2, tint);
  }
  if (index === 1 || index === 3) {
    for (const x of index === 1 ? [-3] : [-6, 2]) box(c, x, -16, 4, 3, hair[0]);
  }
  if (index === 5) {
    box(c, -4, -14, 8, 3, cloth[0]);
    box(c, -3, -15, 6, 1, cloth[2]);
    box(c, -5, -12, 10, 2, tint);
  }
  if (index === 2) {
    box(c, -4, -10, 8, 3, night);
    box(c, -3, -9, 6, 1, tint);
    box(c, 1, -9, 1, 1, frost);
  }
  if (index === 4) box(c, -1, -16, 3, 5, hair[0]);
}

function exchange(c: Pen) {
  light(c, 0, 4, 114, 69, '#438aff5e');
  block(c, 0, 11, 54, 8, cyan);
  block(c, 0, 3, 44, 5, '#a28dff');
  for (const [r, color, w] of [
    [32, night, 8],
    [33, cyan, 2],
    [27, '#776aff', 2],
  ] as const) {
    c.beginPath();
    c.ellipse(0, 1, r, r * 0.48, 0, 0, Math.PI * 2);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  light(c, 0, -7, 35, 33, '#4dccff9c');
  polygon(
    c,
    '#2076b8',
    [
      [0, -22],
      [16, -14],
      [16, 2],
      [0, 10],
      [-16, 2],
      [-16, -14],
    ],
    cyan
  );
  polygon(
    c,
    '#48d8ed',
    [
      [0, -22],
      [16, -14],
      [0, -6],
      [-16, -14],
    ],
    frost
  );
  polygon(
    c,
    '#764ddd',
    [
      [0, -6],
      [16, -14],
      [16, 2],
      [0, 10],
    ],
    cyan
  );
  line(c, 0, -6, 0, 10, frost, 1.5);
  line(c, -8, -18, 8, -10, frost);
  line(c, -8, -10, 8, -18, frost);
  for (const s of [-1, 1]) {
    line(c, s * 8, -10, s * 8, 6, cyan);
    line(c, 0, 2, s * 16, -6, cyan);
  }
}

const districtScale = (count: number) => (count === 2 ? 1.48 : 1);
function seatColor(c: Pen, index: number) {
  return getComputedStyle(c.canvas)
    .getPropertyValue('--radio-' + 'abcdef'[index])
    .trim();
}

const Campus = memo(function Campus({ sites, active }: { sites: Station[]; active: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = canvas.current!.getContext('2d')!;
    c.setTransform(2, 0, 0, 2, 600, 0);
    skyline(c, sites.length);
    for (const site of sites) bridge(c, site.track);
    for (const [i, site] of sites.entries()) {
      place(c, site.x, site.y, (ctx) => tower(ctx, i, seatColor(c, i), districtScale(sites.length), active[i] === '1'));
      const [x, y] = site.track[0];
      circle(c, x, y, 5, night, '#7995b9', 1.6);
      circle(c, x, y, 2.5, active[i] === '1' ? seatColor(c, i) : '#6375a8');
    }
    place(c, hub[0], hub[1], exchange);
  }, [active, sites]);
  return <canvas ref={canvas} width="2400" height="800" className="rs-campus" aria-hidden="true" />;
});

const motion = matchMedia('(prefers-reduced-motion: reduce)');
function observeMotion(update: () => void) {
  motion.addEventListener('change', update);
  return () => motion.removeEventListener('change', update);
}

function phase(seat: RadioSeat, cursor: number) {
  if (seat.endedAt !== undefined && cursor >= seat.endedAt) return seat.startedAt === undefined ? 'absent' : 'closed';
  return seat.startedAt !== undefined && cursor >= seat.startedAt ? 'open' : 'waiting';
}

function Staff({ sites, room, cursor }: { sites: Station[]; room: RadioRoom; cursor: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useSyncExternalStore(observeMotion, () => motion.matches);
  // Walking is tied to the playback clock. A paused or reversed playhead never
  // needs a local timer. Only the employee layer changes during a shift.
  const frame = room.seats
    .map((seat) => {
      if (seat.startedAt === undefined || cursor < seat.startedAt) return -1;
      if (seat.endedAt !== undefined && cursor >= seat.endedAt) {
        const since = cursor - seat.endedAt;
        if (still || since >= 1100 || (room.endedAt !== undefined && cursor >= room.endedAt)) return -1;
        return 41 + Math.floor((23 * since) / 1100);
      }
      return still ? 40 : Math.min(40, Math.floor((cursor - seat.startedAt) / 45));
    })
    .join(',');
  useLayoutEffect(() => {
    const c = canvas.current!.getContext('2d')!;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, 600, 400);
    if (!frame) return;
    frame
      .split(',')
      .map(Number)
      .forEach((step, i) => {
        if (step < 0) return;
        const { x, y } = sites[i];
        const s = districtScale(sites.length);
        const leaving = step > 40,
          walking = step < 22 || leaving;
        const distance = leaving ? (step - 41) / 23 : 1 - step / 22;
        const side = i % 2 ? -1 : 1;
        const lift = Math.min(1, (step - 22) / 18);
        const top = -12 - heights[i];
        const v = walking ? 17 + distance * 10 : 17 + (top - 17) * lift;
        const stride = walking ? Math.sin(step * 0.82) : 0;
        place(c, x, y, () => {
          c.scale(s, s);
          c.translate(walking ? side * distance * 28 : 0, v - Math.abs(stride) * 2);
          if (leaving) c.globalAlpha = Math.min(1, (64 - step) / 7);
          if (!walking && lift < 1) {
            light(c, 0, -14, 16, 32, cyan + '82');
            line(c, -14, top, -14, 17, cyan, 1);
            line(c, 14, top, 14, 17, cyan, 1);
          }
          pilot(c, i, seatColor(c, i), stride);
        });
      });
  }, [sites, frame]);
  return <canvas ref={canvas} width="1200" height="800" className="rs-people" aria-hidden="true" />;
}

function receivers(m: RadioMessage) {
  return m.to === 'all' ? m.receipts.map((r) => r.to) : [m.to];
}

function Arrow({ track }: { track: Point[] }) {
  const [x, y] = track[0],
    [a, b] = track[1];
  const angle = (Math.atan2(y - b, x - a) * 180) / Math.PI;
  return (
    <path
      className="rs-arrow"
      d="M0 0 -14 -7 -11 0 -14 7Z"
      transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}
    />
  );
}

const pulseDuration = 1800;
function Cable({ track, progress }: { track: Point[]; progress: number }) {
  const points = track.join(' ');
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polyline points={points} className="rs-glow" />
      <polyline points={points} className="rs-line" />
      {progress >= 0 && progress < 1 && (
        <polyline
          points={points}
          pathLength={100}
          className="rs-pulse"
          strokeDasharray="2 104"
          strokeDashoffset={-progress * 98}
        />
      )}
    </g>
  );
}

// A broadcast travels once to the exchange, then fans out. The audience is
// recorded when a post is created. Delivery and acknowledgement are separate
// facts shown in the transcript, never inferred from this pulse.
function Signal({ message, tracks, cursor }: { message: RadioMessage; tracks: Map<string, Point[]>; cursor: number }) {
  const from = tracks.get(message.from);
  if (!from) return null;
  const targets = receivers(message).filter((id) => tracks.has(id) && id !== message.from);
  if (!targets.length) return null;
  const progress = (cursor - message.at) / pulseDuration;
  const throughHub = message.from !== 'host' && message.to !== 'host';
  return (
    <g data-terminal={message.from} data-signal={message.id}>
      {from.length > 1 && <Cable track={from} progress={throughHub ? progress * 2 : progress} />}
      {targets.map((id) => {
        const dest = tracks.get(id)!;
        return (
          <g key={id} data-to={id}>
            {dest.length > 1 && (
              <Cable track={[...dest].reverse()} progress={throughHub ? progress * 2 - 1 : progress} />
            )}
            <Arrow track={dest.length > 1 ? dest : [...from].reverse()} />
          </g>
        );
      })}
      <circle cx={from[0][0]} cy={from[0][1]} r="5.5" className="rs-origin" />
    </g>
  );
}

const shift = tr({
  zh: { waiting: '待上班', open: '在岗', closed: '下班', absent: '未到岗' },
  en: { waiting: 'Away', open: 'On', closed: 'Off', absent: 'Absent' },
});
type Props = { room: RadioRoom; cursor: number; filter?: string; onFilter: (id?: string) => void };
export function RadioStage({ room, cursor, filter, onFilter }: Props) {
  const { seats } = room;
  const sites = useMemo(() => stations(seats.length), [seats.length]);
  const tracks = useMemo(() => {
    const map = new Map(seats.map((seat, i) => [seat.id, sites[i].track]));
    map.set('host', [hub]);
    return map;
  }, [seats, sites]);
  const active = seats.map((s) => (phase(s, cursor) === 'open' ? '1' : '0')).join('');
  const recent: RadioMessage[] = [];
  for (let i = room.messages.length - 1; i >= 0; i--) {
    const m = room.messages[i];
    if (m.at > cursor) continue;
    if (recent.length && cursor - m.at > pulseDuration) break;
    if (
      filter &&
      m.from !== filter &&
      m.to !== filter &&
      m.mention !== filter &&
      !m.receipts.some((r) => r.to === filter)
    )
      continue;
    recent.push(m);
    if (recent.length === 3) break;
  }
  const last = recent[0];
  const upper = seats.length === 2 ? 2 : Math.ceil(seats.length / 2);
  const seatButton = (seat: RadioSeat) => {
    const state = phase(seat, cursor);
    const selected = seat.id === filter;
    const sending = last?.from === seat.id;
    const target = last && receivers(last).includes(seat.id);
    return (
      <button
        type="button"
        key={seat.id}
        data-terminal={seat.id}
        data-shift={state}
        data-sending={sending}
        data-to={target}
        aria-pressed={selected}
        aria-label={tr({ zh: '筛选消息，', en: 'Filter messages, ' }) + seat.name + ' ' + shift[state]}
        onClick={() => onFilter(selected ? undefined : seat.id)}
      >
        <span className="rs-tag">
          <b>
            {selected ? (
              <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="m3 8 3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              seat.id.toUpperCase()
            )}
          </b>
          <span dir="auto">{seat.name}</span>
          <small>{shift[state]}</small>
        </span>
      </button>
    );
  };
  return (
    <div className="radio-stage" role="group" aria-label={tr({ zh: '园区消息路线', en: 'Campus message routes' })}>
      <div className="rs-plan" data-pair={seats.length === 2} data-centre={seats.length === 3 || seats.length === 6}>
        <Campus sites={sites} active={active} />
        <Staff room={room} sites={sites} cursor={cursor} />
        <svg className="rs-network" viewBox="0 0 600 400" aria-hidden="true">
          {recent.reverse().map((m) => (
            <Signal key={m.id} message={m} tracks={tracks} cursor={cursor} />
          ))}
        </svg>
        {last && (last.from === 'host' || last.to === 'host') && (
          <span className="rs-host">{tr({ zh: '主持人', en: 'Host' })}</span>
        )}
        <div className="rs-row rs-back">{seats.slice(0, upper).map(seatButton)}</div>
        {seats.length > upper && <div className="rs-row rs-front">{seats.slice(upper).map(seatButton)}</div>}
      </div>
    </div>
  );
}
