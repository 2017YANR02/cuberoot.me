// SVG / PNG export + import + localStorage persistence.
//
// We build SVG strings directly (not via React render) so this works
// server-or-worker-free and stays a pure string. Geometry mirrors the registry
// render() exactly.

import type {
  BaseShape,
  Bounds,
  FreehandShape,
  LineShape,
  PaintDoc,
  PathShape,
  RectShape,
  Shape,
  TextShape,
} from './types';
import { persistItem } from '@/lib/safe-storage';
import { aabbOfRotated, boundsCenter, rotatePoint, unionBounds } from './geometry';
import { pointsAttr, polygonVerts, roundedPolyPath, smoothPath, starVerts, translatePathD } from './registry';
import { shapeTree } from './shape-tree';
import { importPath } from './svg-path';
import { DEFAULT_PAPER } from './paper';

export const DOC_KEY = 'paint:doc:v1';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function strokeAttrs(s: Shape): string {
  const parts: string[] = [];
  const unfilled = s.type === 'line' || s.type === 'freehand' || (s.type === 'path' && !s.closed);
  parts.push(`fill="${unfilled ? 'none' : esc(s.fill)}"`);
  parts.push(`stroke="${s.stroke === 'none' ? 'none' : esc(s.stroke)}"`);
  parts.push(`stroke-width="${s.strokeWidth}"`);
  if (s.strokeDash && s.strokeDash.length)
    parts.push(`stroke-dasharray="${s.strokeDash.join(' ')}"`);
  if (s.strokeLinecap) parts.push(`stroke-linecap="${s.strokeLinecap}"`);
  if (s.strokeLinejoin) parts.push(`stroke-linejoin="${s.strokeLinejoin}"`);
  if (s.opacity !== 1) parts.push(`opacity="${s.opacity}"`);
  return parts.join(' ');
}

function rotateWrap(s: Shape, inner: string): string {
  if (!s.rotation) return inner;
  const c = boundsCenter({ x: s.x, y: s.y, width: s.width, height: s.height });
  return `<g transform="rotate(${s.rotation} ${c.x} ${c.y})">${inner}</g>`;
}

function shapeToSvg(s: Shape, doc: PaintDoc, ancestors: Set<string>): string {
  if (s.hidden || ancestors.has(s.id)) return '';
  const a = strokeAttrs(s);
  switch (s.type) {
    case 'rect': {
      const r = s as RectShape;
      const rxy = r.rx ? ` rx="${r.rx}" ry="${r.rx}"` : '';
      return rotateWrap(
        s,
        `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}"${rxy} ${a}/>`
      );
    }
    case 'ellipse':
      return rotateWrap(
        s,
        `<ellipse cx="${s.x + s.width / 2}" cy="${s.y + s.height / 2}" rx="${s.width / 2}" ry="${s.height / 2}" ${a}/>`
      );
    case 'line': {
      const l = s as LineShape;
      const [x1, y1, x2, y2] = l.flipped
        ? [s.x, s.y + s.height, s.x + s.width, s.y]
        : [s.x, s.y, s.x + s.width, s.y + s.height];
      return rotateWrap(
        s,
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${a}/>`
      );
    }
    case 'path': {
      const p = s as PathShape;
      const d = translatePathD(p.d, s.x, s.y);
      return rotateWrap(s, `<path d="${esc(d)}" ${a}/>`);
    }
    case 'freehand': {
      const f = s as FreehandShape;
      const d = smoothPath(f.pts.map(([px, py]) => [s.x + px, s.y + py] as [number, number]));
      return rotateWrap(s, `<path d="${esc(d)}" ${a}/>`);
    }
    case 'text': {
      const t = s as TextShape;
      const anchor =
        t.textAlign === 'center' ? 'middle' : t.textAlign === 'right' ? 'end' : 'start';
      const tx =
        t.textAlign === 'center'
          ? s.x + s.width / 2
          : t.textAlign === 'right'
            ? s.x + s.width
            : s.x;
      const lineH = t.fontSize * 1.25;
      const lines = t.text.length ? t.text.split('\n') : [''];
      const baseY = s.y + t.fontSize * 0.82;
      const family = t.fontFamily.startsWith('var(') ? 'sans-serif' : t.fontFamily;
      const body =
        lines.length === 1
          ? esc(lines[0])
          : lines
              .map(
                (ln, i) =>
                  `<tspan x="${tx}" dy="${i === 0 ? 0 : lineH}">${esc(ln === '' ? ' ' : ln)}</tspan>`
              )
              .join('');
      const strokeAttr =
        s.stroke && s.stroke !== 'none' && t.strokeWidth
          ? ` stroke="${esc(s.stroke)}" stroke-width="${t.strokeWidth}"`
          : '';
      return rotateWrap(
        s,
        `<text x="${tx}" y="${baseY}" font-size="${t.fontSize}" font-family="${esc(family)}" font-weight="${t.fontWeight}" text-anchor="${anchor}" fill="${s.fill === 'none' ? 'none' : esc(s.fill)}"${strokeAttr} ${s.opacity !== 1 ? `opacity="${s.opacity}"` : ''}>${body}</text>`
      );
    }
    case 'polygon':
    case 'star': {
      const pts = s.type === 'polygon' ? polygonVerts(s) : starVerts(s);
      return rotateWrap(s, s.rx && s.rx > 0
        ? `<path d="${roundedPolyPath(pts, s.rx)}" ${a}/>`
        : `<polygon points="${pointsAttr(pts)}" ${a}/>`);
    }
    case 'group': {
      ancestors.add(s.id);
      const body = s.children.map(id => {
        const child = doc.shapes[id];
        return child ? shapeToSvg(child, doc, ancestors) : '';
      }).join('');
      ancestors.delete(s.id);
      return rotateWrap(s, `<g opacity="${s.opacity}">${body}</g>`);
    }
  }
}

function contentBounds(doc: PaintDoc): Bounds {
  const boxes: Bounds[] = [];
  for (const id of doc.order) {
    const s = doc.shapes[id];
    if (!s || s.hidden) continue;
    boxes.push(
      aabbOfRotated(
        { x: s.x, y: s.y, width: s.width, height: s.height },
        s.rotation
      )
    );
  }
  return unionBounds(boxes) ?? { x: 0, y: 0, width: 100, height: 100 };
}

export function toSvgString(doc: PaintDoc, pad = 8): string {
  const bb = contentBounds(doc);
  const x = bb.x - pad;
  const y = bb.y - pad;
  const w = Math.max(1, bb.width + pad * 2);
  const h = Math.max(1, bb.height + pad * 2);
  // Export is transparent: paper is the on-screen working surface only, not part
  // of the artwork (Illustrator/Figma norm). No background rect is baked in.
  const body = doc.order
    .map((id) => doc.shapes[id])
    .filter((s): s is Shape => !!s && !s.hidden)
    .map(s => shapeToSvg(s, doc, new Set()))
    .join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">\n  ${body}\n</svg>`;
}

export async function toPng(doc: PaintDoc, scale = 2): Promise<Blob> {
  const svg = toSvgString(doc);
  const bb = contentBounds(doc);
  const w = Math.max(1, Math.ceil((bb.width + 16) * scale));
  const h = Math.max(1, Math.ceil((bb.height + 16) * scale));
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('svg load failed'));
    img.src = url;
  });
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2d ctx');
  // Leave the canvas transparent (default 2d context has an alpha channel) so the
  // PNG exports only the shapes — paper is screen-only, never baked in.
  ctx.drawImage(img, 0, 0, w, h);
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob null'))), 'image/png');
  });
}

// Small PNG dataURL for the cloud library grid. Unlike export (transparent), the
// thumbnail BAKES the paper background so the card shows the drawing exactly as it
// looks on its artboard. Fits within maxDim, returns null for an empty doc / failure.
export async function toThumbnail(doc: PaintDoc, maxDim = 360): Promise<string | null> {
  if (!doc.order.some((id) => doc.shapes[id] && !doc.shapes[id].hidden)) return null;
  const svg = toSvgString(doc);
  const bb = contentBounds(doc);
  const pad = 8;
  const cw = Math.max(1, bb.width + pad * 2);
  const ch = Math.max(1, bb.height + pad * 2);
  const scale = Math.min(maxDim / cw, maxDim / ch, 2);
  const w = Math.max(1, Math.round(cw * scale));
  const h = Math.max(1, Math.round(ch * scale));
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const img = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('svg load failed'));
      img.src = url;
    });
  } catch {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = doc.paper || DEFAULT_PAPER;
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

// Only restore editable geometry, never insert the source DOM into the page.
export function fromSvgString(svg: string): PaintDoc {
  const out: PaintDoc = { shapes: {}, order: [], paper: DEFAULT_PAPER };
  if (typeof DOMParser === 'undefined') return out;
  // Older pencil, line and open pen exports appended a second fill="none".
  const xml = svg.replace(/<(line|path)\b[^<>]*\sfill="none"\s*\/>/g, tag =>
    tag.replace(/\sfill="[^"]*"(?=[^<>]*\sfill="none")/, ''));
  const dom = new DOMParser().parseFromString(xml, 'image/svg+xml');
  if (dom.querySelector('parsererror') || dom.documentElement.localName !== 'svg') return out;

  let n = 0;
  const read = (el: Element, depth: number): Shape | null => {
    if (depth > 64 || el.getAttribute('display') === 'none') return null;
    const num = (key: string, fallback = 0) => {
      const v = parseFloat(el.getAttribute(key) ?? '');
      return Number.isFinite(v) ? v : fallback;
    };
    const cap = el.getAttribute('stroke-linecap');
    const join = el.getAttribute('stroke-linejoin');
    const common: Omit<BaseShape, 'type' | keyof Bounds> = {
      id: `${el.localName}_imp${n++}`,
      rotation: 0,
      fill: el.getAttribute('fill') ?? '#cbd5e1',
      stroke: el.getAttribute('stroke') ?? 'none',
      strokeWidth: num('stroke-width', 1),
      opacity: num('opacity', 1),
      strokeDash: el.getAttribute('stroke-dasharray')?.split(/[ ,]+/).map(Number).filter(Number.isFinite),
      strokeLinecap: cap === 'round' || cap === 'square' || cap === 'butt' ? cap : undefined,
      strokeLinejoin: join === 'round' || join === 'bevel' || join === 'miter' ? join : undefined,
    };
    switch (el.localName) {
      case 'g': {
        const children = Array.from(el.children, child => visit(child, depth + 1))
          .filter((s): s is Shape => s != null);
        if (children.length === 1) {
          children[0].opacity *= common.opacity;
          return children[0];
        }
        const bounds = unionBounds(children.map(child => aabbOfRotated(child, child.rotation)));
        return bounds && { ...common, ...bounds, type: 'group', fill: 'none', stroke: 'none', strokeWidth: 0,
          children: children.map(child => child.id) };
      }
      case 'rect':
        return { ...common, type: 'rect', x: num('x'), y: num('y'), width: num('width'), height: num('height'), rx: num('rx') };
      case 'ellipse':
      case 'circle': {
        const rx = num('rx', num('r')), ry = num('ry', num('r'));
        return { ...common, type: 'ellipse', x: num('cx') - rx, y: num('cy') - ry, width: 2 * rx, height: 2 * ry };
      }
      case 'line': {
        const x1 = num('x1'), x2 = num('x2'), y1 = num('y1'), y2 = num('y2');
        return { ...common, type: 'line', x: Math.min(x1, x2), y: Math.min(y1, y2),
          width: Math.abs(x2 - x1), height: Math.abs(y2 - y1), flipped: (x2 - x1) * (y2 - y1) < 0, fill: 'none' };
      }
      case 'polygon':
      case 'polyline':
      case 'path': {
        const source = el.localName === 'path' ? el.getAttribute('d')
          : `M ${el.getAttribute('points')} ${el.localName === 'polygon' ? 'Z' : ''}`;
        if (!source) return null;
        const parsed = importPath(source);
        if (!parsed) return null;
        const { sceneD, ...box } = parsed;
        return { ...common, type: 'path', ...box, d: translatePathD(sceneD, -box.x, -box.y) };
      }
      case 'text': {
        const fs = num('font-size', 16);
        const anchor = el.getAttribute('text-anchor');
        const lines = el.children.length ? Array.from(el.children, child => child.textContent ?? '') : [el.textContent ?? ''];
        const width = lines.reduce((max, line) => Math.max(max, line.length), 0) * fs * 0.55;
        return { ...common, type: 'text', text: lines.join('\n'), fontSize: fs,
          x: num('x') - (anchor === 'middle' ? width / 2 : anchor === 'end' ? width : 0),
          y: num('y') - fs * 0.82, width, height: lines.length * fs * 1.25,
          fontFamily: el.getAttribute('font-family') ?? 'sans-serif', fontWeight: num('font-weight', 400),
          textAlign: anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left',
          fill: el.getAttribute('fill') ?? '#171717' };
      }
      default:
        return null;
    }
  };
  function visit(el: Element, depth: number): Shape | null {
    const shape = read(el, depth);
    if (!shape) return null;
    out.shapes[shape.id] = shape;
    // SVG rotates about any pivot. Move the model centre to its transformed
    // position first, then let the editor rotate around the new centre.
    const ops = (el.getAttribute('transform') ?? '').matchAll(/(rotate|translate)\s*\(([^)]*)\)/g);
    for (const [, type, values] of Array.from(ops).reverse()) {
      const [a, b = 0, c = 0] = values.trim().split(/[\s,]+/).map(Number);
      if (![a, b, c].every(Number.isFinite)) continue;
      const center = boundsCenter(shape);
      const dest = type === 'rotate' ? rotatePoint(center, { x: b, y: c }, a) : { x: center.x + a, y: center.y + b };
      if (type === 'rotate') shape.rotation += a;
      for (const child of shapeTree(out.shapes, [shape.id])) {
        child.x += dest.x - center.x;
        child.y += dest.y - center.y;
      }
    }
    return shape;
  }
  for (const el of Array.from(dom.documentElement.children)) {
    const shape = visit(el, 0);
    if (shape) out.order.push(shape.id);
  }
  return out;
}

// --- localStorage -------------------------------------------------------
export function saveDoc(doc: PaintDoc, key = DOC_KEY): void {
  persistItem(key, JSON.stringify(doc));
}

export function loadDoc(key = DOC_KEY): PaintDoc | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.shapes &&
      Array.isArray(parsed.order)
    ) {
      // Backward-compat: docs saved before `paper` existed default to light.
      if (typeof parsed.paper !== 'string') parsed.paper = DEFAULT_PAPER;
      return parsed as PaintDoc;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvg(doc: PaintDoc, filename = 'drawing.svg'): void {
  const blob = new Blob([toSvgString(doc)], { type: 'image/svg+xml' });
  downloadBlob(blob, filename);
}

export async function downloadPng(
  doc: PaintDoc,
  filename = 'drawing.png',
  scale = 2
): Promise<void> {
  const blob = await toPng(doc, scale);
  downloadBlob(blob, filename);
}
