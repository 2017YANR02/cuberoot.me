// Port of sdCircle and smin from Liquid Glass Studio (MIT, Charles Yin).
// https://github.com/iyinchao/liquid-glass-studio/blob/36e8ef2e512886605c488ad760f1899b909b64ee/src/shaders/lib/sdf.glsl
// The toolbar uses the zero contour of the same field to clip live DOM glass.
export const ACTION_PITCH = 44;
const CENTER = ACTION_PITCH / 2;
const RADIUS = 16;

function smoothMinimum(a: number, b: number, k: number) {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k));
  return b + (a - b) * h - k * h * (1 - h);
}

function circleOutline(cx: number) {
  const arc = `A${RADIUS},${RADIUS} 0 0 1`;
  return `M${cx - RADIUS},${CENTER}${arc} ${cx + RADIUS},${CENTER}${arc} ${cx - RADIUS},${CENTER}Z`;
}

export function glassActionOutline(progress: number, count: number): string {
  const spacing = ACTION_PITCH * progress;
  if (spacing === 0) return circleOutline(CENTER);
  const merge = Math.min(22, spacing, 2 * (ACTION_PITCH - spacing));
  // Once the edge gap exceeds the blend radius, the zero contours are circles.
  if (spacing - 2 * RADIUS >= merge) {
    return Array.from({ length: count }, (_, i) => circleOutline(CENTER + i * spacing)).join('');
  }
  function distance(x: number, y: number) {
    let d = Math.hypot(x - CENTER, y) - RADIUS;
    for (let i = 1; i < count; i++) {
      const next = Math.hypot(x - CENTER - i * spacing, y) - RADIUS;
      d = smoothMinimum(d, next, merge);
    }
    return d;
  }

  // Collinear circles are symmetric. Each occupied column crosses the outer
  // edge once per half, even while a neck is splitting into separate islands.
  const paths: string[] = [];
  let upper: string[] = [];
  let lower: string[] = [];
  function finishIsland() {
    if (upper.length) paths.push('M' + upper.concat(lower.reverse()).join('L') + 'Z');
    upper = [];
    lower = [];
  }
  for (let x = 0; x <= ACTION_PITCH * count; x += 0.5) {
    if (distance(x, 0) > 0) {
      if (upper.length) finishIsland();
      continue;
    }
    let lo = 0, hi = CENTER;
    for (let step = 0; step < 9; step++) {
      const mid = (lo + hi) / 2;
      if (distance(x, mid) <= 0) lo = mid;
      else hi = mid;
    }
    upper.push(x + ',' + (CENTER - lo).toFixed(2));
    lower.push(x + ',' + (CENTER + lo).toFixed(2));
  }
  finishIsland();
  return paths.join('');
}
