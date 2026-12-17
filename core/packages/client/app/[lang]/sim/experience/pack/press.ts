import type { BoxSpec, RetailChoice } from '@/lib/wca-hardware/kits/types';
import { arc, css } from './partGeometry';

export type Panel = 'front' | 'label' | 'end' | 'reverse';
export type C = CanvasRenderingContext2D;
export type Ink = string | CanvasGradient;
export type Page = { c: C; w: number; choice: RetailChoice; spec: BoxSpec; side: Panel; n: number };

// Normalize each physical panel at its real aspect, regardless of the texture
// resolution used for a cabinet thumbnail or the full-size inspected object.
export type Printer = (page: Page) => void;
export function printPanel(c: C, choice: RetailChoice, spec: BoxSpec, side: Panel, render?: Printer) {
  if (!render || side === 'reverse') return false;
  const scale = c.canvas.height / 1000;
  const w = c.canvas.width / scale;
  c.save();
  c.scale(scale, scale);
  c.fillStyle = css(spec.base);
  c.fillRect(0, 0, w, 1000);
  render({ c, w, choice, side, n: Number(choice.product.id[0]), spec });
  c.restore();
  return true;
}

export const latin = 'Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
export const brush = '"STKaiti", "Kaiti SC", "KaiTi", "Noto Serif CJK SC", "PingFang SC", "Hiragino Sans GB", serif';

export function label(c: C, text: string, x: number, y: number, size: number, width: number,
  ink: Ink, weight = 700, font = latin) {
  c.fillStyle = ink;
  c.font = weight + ' ' + size + 'px ' + font;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y, width);
}

export function blend(c: C, colors: string[], x0: number, y0: number, x1: number, y1: number) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

export function glow(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

export function disk(c: C, x: number, y: number, r: number, color: Ink) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, arc);
  c.fill();
}

export function tile(c: C, x: number, y: number, size: number, radius: number) {
  c.beginPath();
  c.roundRect(x - size / 2, y - size / 2, size, size, radius);
}

// One projected face of the printed cube. The ink gaps and depth are part of
// the printed artwork and independent of the model's user-selected colors.
export function mosaic(c: C, n: number, width: number, ink: Ink, gap: number, rim?: string) {
  const cell = width / n;
  c.fillStyle = ink;
  c.lineWidth = 2;
  for (let i = 0; i < n * n; i++) {
    const x = (i % n + .5) * cell - width / 2;
    const y = (Math.floor(i / n) + .5) * cell - width / 2;
    tile(c, x, y, cell - gap, Math.min(6, gap));
    c.fill();
    if (rim) {
      c.strokeStyle = rim;
      c.stroke();
    }
  }
}
