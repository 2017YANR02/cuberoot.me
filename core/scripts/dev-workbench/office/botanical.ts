type Canvas = CanvasRenderingContext2D;

// The petiole joins the blade at (0, 0). All leaves point up before placement.
const foliage = [
  {
    // Monstera. Open cuts and enclosed windows share the same even-odd path.
    blade: `M0 0 C-6 8 -13 5 -13 -2 Q-13 -5 -4 -6 Q-16 -5 -15 -10
      C-15 -17 -11 -10 -3 -12 Q-15 -15 -13 -19 C-10 -24 -9 -19 -3 -18
      C-17 -26 -2 -25 1 -32 C3 -26 13 -26 4 -18 Q12 -25 13 -18
      Q13 -15 3 -13 C9 -12 16 -19 14 -9 Q14 -6 5 -7 Q15 -5 13 -1
      C12 6 7 8 0 0 Z M2 -5 Q2 -11 8 -9 Q3 -7 2 -5 Z
      M-2 -9 C-11 -12 -8 -6 -2 -9 Z M2 -15 Q8 -18 3 -17 Z`,
    veins: `M0 0 Q-4 0 -9 2 M0 -3 Q-3 -4 -11 -2 M0 -7 Q-6 -11 -12 -10
      M0 -13 Q-6 -18 -10 -18 M0 -18 L-6 -24 M0 -20 L6 -24
      M0 -14 Q6 -18 10 -19 M0 -10 Q7 -11 12 -11 M0 -3 Q6 -5 11 -2 M0 0 L8 2`,
    shades: ['#133f32', '#256a48', '#438e59', '#71aa61', '#b3cb6a'],
  },
  {
    // Areca. The feathered pairs lean toward the tip on a bending central spine.
    blade: `M0 0 Q-1 -9 -8 -11 Q-4 -11 0 -6 Q-3 -12 -10 -15 Q-4 -15 0 -10
      Q-3 -15 -10 -19 Q-4 -19 0 -14 Q-3 -20 -9 -23 Q-4 -23 0 -18
      Q-1 -22 -7 -27 Q-2 -26 1 -21 Q0 -24 -4 -30 Q0 -28 2 -24
      Q2 -27 0 -32 Q3 -30 3 -27 Q4 -31 8 -34 Q6 -29 4 -26
      Q7 -29 11 -28 Q6 -27 2 -21 Q7 -25 12 -24 Q6 -23 1 -17
      Q8 -21 12 -19 Q5 -18 1 -13 Q6 -17 12 -15 Q4 -13 1 -9
      Q6 -12 11 -11 Q5 -10 1 -5 Q4 -8 9 -7 Q3 -5 0 0 Z`,
    veins: 'M0 0 Q-1 -21 5 -30',
    shades: ['#275a3c', '#407947', '#66924b', '#8eae51', '#c7d673'],
  },
  {
    // Ficus elastica, with a folded glossy margin.
    blade: `M0 0 C-9 -3 -12 -22 -5 -27 Q-2 -29 1 -32 Q3 -29 6 -27
      C12 -22 11 -7 0 0 Z`,
    veins: `M0 -4 Q-5 -7 -6 -12 M0 -11 Q-5 -13 -7 -19 M0 -18 Q-5 -21 -5 -25
      M0 -5 Q6 -9 7 -12 M0 -12 Q6 -15 8 -21 M0 -19 Q4 -22 6 -26`,
    shades: ['#113c37', '#1d5346', '#35765a', '#629674', '#adbb76'],
  },
];

function variation(seed: number) {
  let state = Math.imul(seed ^ 0x7465e2a1, 0x9e3779b1);
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function wash(ctx: Canvas, x: number, y: number, start: string, end: string) {
  const g = ctx.createLinearGradient(-x, -y, x, y);
  g.addColorStop(0, start);
  g.addColorStop(1, end);
  return g;
}

function shape(ctx: Canvas, path: Path2D, fill: string | CanvasGradient, edge?: string) {
  ctx.fillStyle = fill;
  ctx.fill(path, 'evenodd');
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.stroke(path);
  }
}

function circle(r: number, x = 0, y = 0) {
  const path = new Path2D();
  path.arc(x, y, r, 0, Math.PI * 2);
  return path;
}

// Keep the pot, canopy and shadows in the same local drawing units at any zoom.
function canopy(ctx: Canvas, x: number, y: number, r: number, seed: number, potted: boolean) {
  const random = variation(seed);
  const kind = Math.abs(Math.trunc(seed)) % foliage.length;
  const species = foliage[kind];
  const palm = kind === 1;
  const blade = new Path2D(species.blade);
  const veins = new Path2D(species.veins);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 40, r / 40);
  ctx.lineJoin = ctx.lineCap = 'round';
  if (potted) {
    const clay = random() < .33;
    const stoneware = clay ? ['#ffe1b6', '#bd6848'] : ['#fffcdf', '#b8ac94'];
    ctx.save();
    ctx.translate(3, 4);
    const shade = ctx.createRadialGradient(5, 7, 8, 5, 7, 33);
    shade.addColorStop(0, '#473c2db8');
    shade.addColorStop(1, '#473c2d00');
    shape(ctx, circle(33, 5, 7), shade);
    ctx.lineWidth = 1;
    shape(ctx, circle(21, 1, 2), '#85705a', '#594e39');
    shape(ctx, circle(21), wash(ctx, 14, 15, stoneware[0], stoneware[1]), '#675f4c');
    shape(ctx, circle(17.5), wash(ctx, 10, 12, '#372e22', '#7c694a'), '#9f866b');
    for (let i = 0; i < 18; i++) {
      shape(ctx, circle(.6 + random(), 14 * Math.sin(i), 14 * Math.cos(i)), '#ccaa7499');
    }
    ctx.restore();
  }

  const count = [8, 13, 10][kind];
  const rotation = random() * Math.PI * 2;
  const bend = (random() - .5) * 12;
  for (let i = 0; i < count; i++) {
    // Successive leaves follow the golden angle. Young leaves grow above older ones.
    const a = rotation + i * 2.4 + (random() - .5) * .66;
    const top = i >= count - 3;
    const reach = (top ? 0 : 4) + random() * 4;
    const dx = Math.sin(i) * 1.7 + i / count * bend;
    const dy = Math.cos(i) * 1.7 - i / count * 4;
    const room = 40 - reach - dx * Math.sin(a) + dy * Math.cos(a);
    const scale = Math.min(room / (palm ? 35 : 32), (top ? .53 : .77) + random() * .23);
    const width = scale * (.8 + random() * .31) * (random() < .5 ? -1 : 1);
    const sun = Math.cos(a + Math.PI / 4);
    const level = Math.min(2, Math.max(0, Math.round(.2 + i / count * 1.35 + .85 * sun)));
    const { shades } = species;
    ctx.save();
    ctx.translate(dx + 1.5, dy + 3);
    ctx.rotate(a);
    ctx.translate(0, -reach);
    ctx.scale(width, scale);
    shape(ctx, blade, '#182b1d56');
    ctx.restore();

    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(a);
    ctx.translate(0, -reach);
    ctx.scale(width, scale);
    const light = Math.sin(a + Math.PI / 4) * width;
    ctx.lineWidth = .78;
    const color = wash(ctx, -light * 7, -24, shades[level], shades[level + 2]);
    shape(ctx, blade, color, '#103c2aaf');
    ctx.save();
    ctx.clip(blade, 'evenodd');
    ctx.fillStyle = '#effeaa31';
    ctx.fillRect(0, -35, light > 0 ? -18 : 18, 42);
    ctx.strokeStyle = '#f1ef9b66';
    ctx.lineWidth = palm ? 1.1 : .62;
    ctx.stroke(veins);
    ctx.restore();
    ctx.strokeStyle = top && kind === 2 ? '#e2ac67' : '#bece76ca';
    ctx.lineWidth = .96;
    const rib = new Path2D();
    rib.moveTo(0, reach / scale);
    rib.lineTo(0, palm ? 0 : -26);
    ctx.stroke(rib);
    ctx.restore();
  }
  // Terminal bud. The red sheath is characteristic of the rubber tree.
  if (kind === 2 || random() < .5) {
    ctx.translate(bend, -4);
    ctx.rotate(rotation + 1);
    const bud = new Path2D('M0 2 Q-4 -2 2 -11 Q4 -3 0 2 Z');
    ctx.lineWidth = .75;
    shape(ctx, bud, kind === 2 ? '#d56d3a' : '#b5ca58', '#365532');
    shape(ctx, new Path2D('M0 1 Q-3 -2 2 -10 Z'), '#f7d877');
  }
  ctx.restore();
}

export function plant(ctx: Canvas, x: number, y: number, r: number, seed: number) {
  canopy(ctx, x, y, r, seed, true);
}

export function planter(ctx: Canvas, x: number, y: number, w: number, h: number, seed: number) {
  if (w <= 0 || h <= 0) return;
  const horizontal = w >= h;
  const depth = Math.min(w, h);
  const length = Math.max(w, h);
  const count = Math.max(1, Math.round(length / (depth * .76)));
  const random = variation(seed);
  const box = (inset: number) => {
    const path = new Path2D();
    path.roundRect(-w / 2 + inset, -h / 2 + inset, w - 2 * inset, h - 2 * inset, depth * .14);
    return path;
  };
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.save();
  ctx.translate(depth * .1, depth * .15);
  shape(ctx, box(-.5), '#493f3038');
  ctx.restore();
  ctx.lineWidth = .8;
  shape(ctx, box(0), wash(ctx, w / 3, h / 3, '#fff4d9', '#c1a87f'), '#615645');
  shape(ctx, box(depth * .08), '#564834', '#8a7456');
  // Small paired leaves of the ground cover show through the taller canopy.
  const sprig = new Path2D('M0 0 Q-5 -1 -4 -5 Q0 -5 0 0 Q2 -6 6 -4 Q5 0 0 0 Z');
  for (let i = 0; i < count * 5; i++) {
    const u = (random() - .5) * (length - depth * .42);
    const v = (random() - .5) * depth * .66;
    ctx.save();
    ctx.translate(horizontal ? u : v, horizontal ? v : u);
    ctx.rotate(random() * Math.PI * 2);
    ctx.scale(depth / 38, depth / 38);
    shape(ctx, sprig, random() < .3 ? '#a4b858' : '#597a36', '#36502b');
    ctx.restore();
  }
  for (let i = 0; i < count; i++) {
    const u = ((i + .5) / count - .5) * length;
    const v = (random() - .5) * depth * .17;
    const size = depth * (.55 + random() * .16);
    const variety = Math.floor(random() * 65536);
    canopy(ctx, horizontal ? u : v, horizontal ? v : u, size, variety, false);
  }
  ctx.restore();
}
