export type Pen = CanvasRenderingContext2D;

export function box(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string | CanvasGradient | CanvasPattern,
  radius = 0,
  edge?: string,
  weight = 1
) {
  c.beginPath();
  if (radius) c.roundRect(x, y, w, h, radius);
  else c.rect(x, y, w, h);
  c.fillStyle = color;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = weight;
    c.stroke();
  }
}

export function circle(c: Pen, x: number, y: number, r: number, color: string, edge?: string, weight = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = weight;
    c.stroke();
  }
}

export function line(c: Pen, x: number, y: number, x2: number, y2: number, color: string, weight = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = weight;
  c.stroke();
}

export function gradient(c: Pen, y: number, height: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + height);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

/** A pool of light in plan units, so its falloff stays aligned with the lamp at any zoom. */
export function light(c: Pen, x: number, y: number, rx: number, ry: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.globalCompositeOperation = 'screen';
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

export function place(c: Pen, x: number, y: number, draw: (ctx: Pen) => void, angle = 0) {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  draw(c);
  c.restore();
}

/** Canvas shadows are expressed in physical pixels, including on high-DPI displays. */
export function shade(c: Pen, blur: number, dx: number, dy: number, draw: () => void, color = '#32240e46') {
  const m = c.getTransform();
  const k = Math.hypot(m.a, m.b);
  c.save();
  c.shadowColor = color;
  c.shadowBlur = blur * k;
  c.shadowOffsetX = dx * k;
  c.shadowOffsetY = dy * k;
  draw();
  c.restore();
}

export function random(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

export function label(
  c: Pen,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight = 550,
  max = 1000,
  align: CanvasTextAlign = 'center',
  family = '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif'
) {
  c.save();
  c.font = weight + ' ' + size + 'px ' + family;
  c.textBaseline = 'middle';
  c.textAlign = align;
  c.fillStyle = color;
  if (c.measureText(value).width > max) {
    const chars = Array.from(value);
    while (chars.length && c.measureText(chars.join('') + '…').width > max) chars.pop();
    value = chars.join('') + '…';
  }
  c.fillText(value, x, y);
  c.restore();
}

export const mono = '"SFMono-Regular", ui-monospace, Menlo, monospace';
