import type { SceneContext } from './home-scene-renderer';

export function tilePalette(style: CSSStyleDeclaration) {
  return {
    red: style.getPropertyValue('--signal-danger').trim() || '#e05c5c',
    blue: style.getPropertyValue('--signal-info').trim() || '#4a9eff',
    dpr: devicePixelRatio,
  };
}

export function createTiles(ctx: SceneContext, width: number, height: number, { red, blue, dpr }: ReturnType<typeof tilePalette>) {
  const scale = Math.min(dpr, 2, Math.sqrt(3_000_000 / (width * height)));
  ctx.canvas.width = Math.round(width * scale);
  ctx.canvas.height = Math.round(height * scale);
  const pen = 'setTransform' in ctx ? ctx : null;
  pen?.setTransform(scale, 0, 0, scale, 0, 0);
  const spacing = Math.max(16, Math.min(28, Math.min(width, height) * 0.027));
  const radius = spacing * 8;
  const cols = Math.ceil(width / spacing);
  const rows = Math.ceil(height / spacing);
  const gpu = 'tiles' in ctx ? ctx.tiles(width, height, scale, red, blue, cols * rows) : null;
  const tiles = Array.from({ length: cols * rows }, (_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = width / 2 + (col - (cols - 1) / 2) * spacing;
    const y = height / 2 + (row - (rows - 1) / 2) * spacing;
    const pattern = 0.5 + 0.5 * Math.sin(col * 0.16 + row * 0.11 + 1.85 * Math.sin(row * 0.11));
    const phase = 2.6 * Math.sin(col * 0.17 + row * 0.21) + 2 * Math.cos(row * 0.34 - col * 0.09);
    return {
      x, y, color: col % 3 === 1 || row % 3 === 0 ? red : blue,
      side: spacing * (0.085 + 0.089 * pattern),
      alpha: (0.14 + 0.25 * pattern) * (1 - 0.7 * (y / height) ** 2),
      sin: Math.sin(phase), cos: Math.cos(phase),
      sin2: Math.sin(phase * 1.6), cos2: Math.cos(phase * 1.6),
      dx: 0, dy: 0, lift: 0, age: 1,
    };
  });

  let time = 0;
  return {
    input(x: number, y: number, tap: boolean) {
      const reach = tap ? radius * 1.65 : radius;
      // Visit only the part of the regular grid inside the pointer's reach.
      const left = Math.max(0, Math.ceil((x - reach - tiles[0].x) / spacing));
      const right = Math.min(cols - 1, Math.floor((x + reach - tiles[0].x) / spacing));
      const top = Math.max(0, Math.ceil((y - reach - tiles[0].y) / spacing));
      const bottom = Math.min(rows - 1, Math.floor((y + reach - tiles[0].y) / spacing));
      for (let row = top; row <= bottom; row++) for (let col = left; col <= right; col++) {
        const tile = tiles[row * cols + col];
        const dx = tile.x - x;
        const dy = tile.y - y;
        const d = (dx * dx + dy * dy) / (reach * reach);
        if (d >= 1) continue;
        const lift = (1 - d) ** 3;
        if (!tap && lift < tile.lift * Math.exp(-tile.age * 8)) continue;
        tile.lift = lift;
        tile.dx = dx * lift * 0.46;
        tile.dy = dy * lift * 0.46;
        // Keep lifting during a slow stroke instead of restarting every move.
        tile.age = tap ? -Math.sqrt(d) * 0.48 : Math.max(0, Math.min(tile.age, 0.06));
      }
    },
    draw(dt: number) {
      time += dt;
      pen?.clearRect(0, 0, width, height);
      const a = 0.65 * Math.cos(time * 1.25), b = 0.65 * Math.sin(time * 1.25);
      const c = 0.35 * Math.cos(time * 0.88), d = 0.35 * Math.sin(time * 0.88);
      let i = 0;
      for (const tile of tiles) {
        tile.age += dt;
        const t = tile.age;
        const active = t > 0 && t < 0.85;
        const spring = active ? 1.8 * Math.exp(-7 * t) * Math.sin(17 * t) : 0;
        const lift = active ? tile.lift * 1.7 * Math.exp(-5 * t) * (1 - Math.exp(-24 * t)) : 0;
        const shimmer = tile.sin * a + tile.cos * b + tile.cos2 * c + tile.sin2 * d;
        const side = tile.side * (1 + 0.32 * shimmer) + lift * spacing * 0.28;
        const alpha = Math.min(1, tile.alpha * (1 + 0.46 * shimmer) + lift * 0.64);
        const x = tile.x + tile.dx * spring;
        const y = tile.y + tile.dy * spring;
        if (gpu) {
          gpu.data[i++] = x;
          gpu.data[i++] = y;
          gpu.data[i++] = side;
          gpu.data[i++] = tile.color === red ? alpha : -alpha;
        } else if (pen) {
          pen.fillStyle = tile.color;
          pen.globalAlpha = alpha;
          pen.beginPath();
          pen.roundRect(x - side / 2, y - side / 2, side, side, side * 0.31);
          pen.fill();
        }
      }
      gpu?.draw();
    },
  };
}
