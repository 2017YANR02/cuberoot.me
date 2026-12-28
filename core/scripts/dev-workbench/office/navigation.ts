export interface Point {
  x: number;
  y: number;
}
export interface Rect extends Point {
  w: number;
  h: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const distance = (a: Point, b: Point) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
const epsilon = 1e-7;

/** All coordinates, including the visitor's radius, are in floor-plan units. */
export function createNavigation(bounds: Rect, obstacles: Rect[], radius: number) {
  const minX = bounds.x + radius,
    maxX = bounds.x + bounds.w - radius;
  const minY = bounds.y + radius,
    maxY = bounds.y + bounds.h - radius;
  const walls = obstacles.map(({ x, y, w, h }) => ({ x, y, right: x + w, bottom: y + h }));
  const radius2 = radius * radius;

  function canStand({ x, y }: Point) {
    if (!(x >= minX - epsilon && x <= maxX + epsilon && y >= minY - epsilon && y <= maxY + epsilon)) return false;
    return !walls.some((w) => {
      const dx = x - clamp(x, w.x, w.right),
        dy = y - clamp(y, w.y, w.bottom);
      return dx * dx + dy * dy < radius2 - epsilon;
    });
  }

  // Sweep the whole segment against the flat sides and rounded corners of each
  // obstacle. Checking only the end of a frame would let a slow frame skip a wall.
  function sweep(p: Point, dx: number, dy: number, anyHit = false) {
    let t = 1,
      nx = 0,
      ny = 0;
    const length2 = dx * dx + dy * dy;
    function hit(at: number, x: number, y: number) {
      if (at < -epsilon || at >= t) return;
      t = Math.max(0, at);
      nx = x;
      ny = y;
    }
    if (dx) hit(((dx > 0 ? maxX : minX) - p.x) / dx, -Math.sign(dx), 0);
    if (dy) hit(((dy > 0 ? maxY : minY) - p.y) / dy, 0, -Math.sign(dy));

    function corner(x: number, y: number) {
      const u = x - p.x,
        v = y - p.y;
      const dot = u * dx + v * dy;
      if (dot <= 0) return;
      const cross = u * dy - v * dx;
      const depth = radius2 - (cross * cross) / length2;
      if (depth <= epsilon) return; // Grazing contact is a legal route.
      const at = dot / length2 - Math.sqrt(depth / length2);
      hit(at, (at * dx - u) / radius, (at * dy - v) / radius);
    }
    const left = Math.min(p.x, p.x + dx) - radius,
      right = Math.max(p.x, p.x + dx) + radius;
    const top = Math.min(p.y, p.y + dy) - radius,
      bottom = Math.max(p.y, p.y + dy) + radius;
    for (const w of walls) {
      if (right <= w.x || left >= w.right || bottom <= w.y || top >= w.bottom) continue;
      if (dx) {
        const at = ((dx > 0 ? w.x - radius : w.right + radius) - p.x) / dx;
        const y = p.y + at * dy;
        if (y >= w.y && y <= w.bottom) hit(at, -Math.sign(dx), 0);
      }
      if (dy) {
        const at = ((dy > 0 ? w.y - radius : w.bottom + radius) - p.y) / dy;
        const x = p.x + at * dx;
        if (x >= w.x && x <= w.right) hit(at, 0, -Math.sign(dy));
      }
      if (anyHit && t < 1 - epsilon) break;
      corner(w.x, w.y);
      corner(w.x, w.bottom);
      corner(w.right, w.y);
      corner(w.right, w.bottom);
      if (anyHit && t < 1 - epsilon) break;
    }
    return { t, nx, ny };
  }

  function move(from: Point, delta: Point): Point {
    const point = { ...from };
    let { x: dx, y: dy } = delta;
    for (let i = 0; i < 4 && dx * dx + dy * dy > epsilon * epsilon; i++) {
      const { t, nx, ny } = sweep(point, dx, dy);
      point.x += t * dx;
      point.y += t * dy;
      if (t === 1) break;
      // Keep only the part of the remaining movement parallel to the surface.
      const normal = dx * nx + dy * ny;
      dx = (dx - normal * nx) * (1 - t);
      dy = (dy - normal * ny) * (1 - t);
    }
    return point;
  }

  // Two points per corner give a compact visibility graph. The segment joining
  // them touches the clearance circle at 45 degrees rather than cutting through it.
  const vertices: Point[] = [];
  const offset = radius * (Math.SQRT2 - 1);
  for (const w of walls) {
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const x = sx < 0 ? w.x : w.right,
          y = sy < 0 ? w.y : w.bottom;
        for (const p of [
          { x: x + sx * radius, y: y + sy * offset },
          { x: x + sx * offset, y: y + sy * radius },
        ]) {
          if (canStand(p)) vertices.push(p);
        }
      }
  }
  const visible = (a: Point, b: Point) => sweep(a, b.x - a.x, b.y - a.y, true).t >= 1 - epsilon;
  // Only fixed corner-to-corner edges can be cached. Start and end points vary
  // with every click, and any change to the floor creates a fresh navigator.
  const edges = new Int8Array(vertices.length ** 2);
  function connected(i: number, j: number) {
    const key = Math.min(i, j) * vertices.length + Math.max(i, j);
    if (!edges[key]) edges[key] = visible(vertices[i], vertices[j]) ? 1 : -1;
    return edges[key] === 1;
  }

  function destinations(from: Point, to: Point) {
    const x = clamp(to.x, minX, maxX),
      y = clamp(to.y, minY, maxY);
    if (canStand({ x, y })) return [{ x, y }];
    const options: Point[] = [];
    for (const w of walls) {
      const u = clamp(x, w.x, w.right),
        v = clamp(y, w.y, w.bottom);
      options.push(
        { x: u, y: w.y - radius },
        { x: u, y: w.bottom + radius },
        { x: w.x - radius, y: v },
        { x: w.right + radius, y: v }
      );
      const d = Math.hypot(x - u, y - v);
      if (d) options.push({ x: u + (radius * (x - u)) / d, y: v + (radius * (y - v)) / d });
      // A chair tucked under a desk can hide the closest point on either face.
      // Include the exposed junctions so the visitor can stop beside the chair.
      for (const other of walls) {
        for (const x of [w.x - radius, w.right + radius]) {
          if (x < other.x || x > other.right) continue;
          for (const y of [other.y - radius, other.bottom + radius]) {
            if (y >= w.y && y <= w.bottom) options.push({ x, y });
          }
        }
      }
    }
    return options
      .filter(canStand)
      .concat(vertices)
      .sort((a, b) => distance(a, to) - distance(b, to) || distance(a, from) - distance(b, from));
  }

  function path(from: Point, to: Point): Point[] | null {
    if (!canStand(from) || !Number.isFinite(to.x) || !Number.isFinite(to.y)) return null;
    const targets = destinations(from, to);
    if (!targets.length) return null;
    const first = targets[0];
    if (visible(from, first)) return distance(from, first) < epsilon ? [] : [first];

    // A* over visible corners. The first destination may be on the inaccessible
    // side of a desk. In that case search the remaining projections in order.
    const nodes = [from, ...vertices];
    const costs = new Float64Array(nodes.length).fill(Infinity);
    const scores = new Float64Array(nodes.length).fill(Infinity);
    const previous = new Int32Array(nodes.length);
    costs[0] = scores[0] = 0;
    function route(index: number, end: Point) {
      const out = [end];
      // A projected endpoint may itself be a graph vertex.
      for (let i = index; i; i = previous[i]) {
        if (distance(nodes[i], end) > epsilon) out.push(nodes[i]);
      }
      return out.reverse();
    }
    while (true) {
      let i = -1,
        score = Infinity;
      for (let j = 0; j < nodes.length; j++) {
        if (scores[j] < score) {
          i = j;
          score = scores[j];
        }
      }
      if (i < 0) break;
      if (i && visible(nodes[i], first)) return route(i, first);
      scores[i] = Infinity;
      for (let j = 1; j < nodes.length; j++) {
        if (costs[i] >= costs[j]) continue;
        const cost = costs[i] + distance(nodes[i], nodes[j]);
        if (cost >= costs[j] - epsilon) continue;
        if (i ? !connected(i - 1, j - 1) : !visible(from, nodes[j])) continue;
        costs[j] = cost;
        scores[j] = cost + distance(nodes[j], first);
        previous[j] = i;
      }
    }
    for (const target of targets.slice(1)) {
      let best = -1,
        length = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        const cost = costs[i] + distance(nodes[i], target);
        if (cost < length && visible(nodes[i], target)) {
          best = i;
          length = cost;
        }
      }
      if (best >= 0) return route(best, target);
    }
    return null;
  }

  return { canStand, move, path };
}
