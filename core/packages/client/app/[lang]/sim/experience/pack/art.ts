import * as T from 'three';
import type { BoxSpec, RetailChoice } from '@/lib/wca-hardware/kits/types';
import { drawBrand } from './brand';
import { paintLayerBox } from './layerArt';
import { paintLargeBox } from './largeArt';
import { paintThreeBox } from './threeArt';
import { paintShapeBox, paintShapeSide } from './shapeArt';
import { css, printSurface } from './partGeometry';

const face = '"PingFang SC","Microsoft YaHei",Arial,sans-serif';
const dark = (n: number) => new T.Color(n).getHSL({ h: 0, s: 0, l: 0 }).l < .42;
type C = CanvasRenderingContext2D;

function inkText(c: C, name: string, x: number, y: number, size: number,
  tint: string | CanvasGradient, maxWidth: number, weight = 700) {
  c.fillStyle = tint;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = weight + ' ' + size + 'px ' + face;
  c.fillText(name, x, y, maxWidth);
}

function foil(c: C, w: number, h: number) {
  const gradient = c.createLinearGradient(.1 * w, .12 * h, .87 * w, h);
  ['#e1f1ff', '#86e7ee', '#e1deb7', '#a5b0e4', '#ffffff', '#8bdbeb'].forEach((v, i) => gradient.addColorStop(i / 5, v));
  return gradient;
}

// The V11 cartons carry a holographic product diagram over a dark whirlpool.
// These are lithographic layers. The illustration itself comes from the model.
function wake(c: C, w: number, h: number, spec: BoxSpec) {
  const grad = c.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#101444');
  grad.addColorStop(.61, css(spec.base));
  grad.addColorStop(1, '#091434');
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  let seed = 727;
  const random = () => ((seed = Math.imul(seed, 16807) >>> 0) / 4294967296);
  c.save();
  c.globalCompositeOperation = 'screen';
  c.lineWidth = w * .0012;
  for (let j = 0; j < 16; j++) {
    c.strokeStyle = css(spec.accent);
    c.globalAlpha = .06 + random() * .13;
    c.beginPath();
    c.moveTo(w * -.1, h * (.22 + .5 * random()));
    c.bezierCurveTo(w * .32, h * (.2 + random() * .55), .73 * w, .92 * h, w * 1.1, .36 * h);
    c.stroke();
  }
  c.translate(w / 2, h * .84);
  for (let i = 0; i < 580; i++) {
    const a = random() * Math.PI * 2, r = (.13 + random() ** 1.4 * .68) * w;
    c.fillStyle = i % 3 ? css(spec.accent) : '#f0faf7';
    c.globalAlpha = .06 + .52 * random();
    const thickness = w * (.0008 + random() ** 4 * .003);
    c.beginPath();
    c.ellipse(Math.sin(a) * r, Math.cos(a) * r * .245 - h * .51 * random() ** 4,
      thickness * 1.29, thickness * .78, a, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 46; i++) {
    const r = .15 + .33 * random(), a = random() * Math.PI * 2;
    c.beginPath();
    c.globalAlpha = .09 + random() * .28;
    c.strokeStyle = i % 2 ? '#c2ecfa' : css(spec.accent);
    c.ellipse(0, 0, w * r, h * r * .45, -.04, a, a + 2 * random());
    c.stroke();
  }
  c.restore();
}

export function artStyle({ product }: RetailChoice, spec: BoxSpec) {
  if (spec.artwork) return spec.artwork;
  if (product.id.startsWith('333-weilong-v11')) return 'structure';
  return spec.box === 'window' ? 'type' : 'product';
}

/** Only the printed density is known. No scannable code or URL. */
export function imprint(spec: BoxSpec, small: boolean) {
  const size = small ? 128 : 384;
  return printSurface(size, size, c => {
    c.scale(size / 100, size / 100);
    c.fillStyle = '#dbdad8';
    c.fillRect(21, 9, 58, 58);
    c.fillStyle = '#232227';
    for (let j = 0; j < 27; j++) for (let i = 0; i < 27; i++) {
      if (Math.sin((i + 1) * 13 + j * j + i * j * 233) > 0) c.fillRect(23 + i * 2, 11 + j * 2, 2.1, 2.1);
    }
    c.fillStyle = '#bfbcc1';
    for (const [i, width] of [74, 89, 55].entries()) c.fillRect((100 - width) / 2, 76 + i * 4, width, 1.2);
  }, spec.base);
}

/** The retail heading is printed in two languages on the same tab. */
export function headerInk(spec: BoxSpec, ratio: number, small: boolean) {
  const w = small ? 384 : 800, h = Math.round(w * ratio);
  const { title, mark } = spec.header!;
  return printSurface(w, h, c => {
    const shade = c.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, '#211f25');
    shade.addColorStop(1, '#0f0e12');
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    inkText(c, mark, w * .5, h * .719, h * .43, '#39373f', w * .681, 500);
    inkText(c, title[0], w * .5, h * .218, h * .19, '#f0edeb', w * .48);
    inkText(c, title[1], w * .5, h * .451, h * .173, '#eee8e6', w * .53, 500);
  }, spec.base);
}

export function faceInk(choice: RetailChoice, spec: BoxSpec, ratio: number, side: 'front' | 'label' | 'end' | 'reverse', small: boolean) {
  const { product: p, edition: e } = choice;
  const w = small ? 512 : side === 'front' ? 1280 : 720;
  const h = Math.round(ratio * w);
  const title = spec.print ?? p.name[1];
  const ink = css(spec.ink ?? (dark(spec.base) ? 0xf4f3f1 : 0x131820));
  const accent = css(spec.accent);
  const artwork = artStyle(choice, spec);
  const v11 = p.id.startsWith('333-weilong-v11');
  const material = printSurface(w, h, c => {
    if (paintLayerBox(c, choice, spec, side) || paintLargeBox(c, choice, spec, side)) return;
    if ((side === 'label' || side === 'end') && paintShapeSide(c, choice, spec, side)) return;
    if (side === 'front') {
      if (paintThreeBox(c, choice, spec) || paintShapeBox(c, choice, spec)) return;
      if (v11) {
        wake(c, w, h, spec);
        const silver = foil(c, w, h);
        c.save();
        c.translate(.035 * w, .078 * h);
        c.transform(1, 0, -.15, 1, 0, 0);
        inkText(c, 'MOYU', w * .11, 0, h * .091, silver, w * .22, 940);
        c.restore();
        const text = p.smart ? '威龙V11 AI' : '威龙V11';
        c.font = '920 ' + h * .105 + 'px ' + face;
        c.textAlign = 'center';
        c.lineWidth = h * .016;
        c.strokeStyle = '#081637';
        c.strokeText(text, .5 * w, .859 * h, w * .6);
        inkText(c, text, .5 * w, .859 * h, h * .105, silver, w * .6, 920);
        inkText(c, e.name[0], .5 * w, .943 * h, h * .043, silver, w * .68);
        return;
      }
      const band = artwork === 'band' || artwork === 'type';
      if (band) {
        c.fillStyle = accent;
        c.fillRect(0, .776 * h, w, .224 * h);
      }
      if (artwork === 'mark') {
        drawBrand(c, choice, .23 * w, .2 * h, .54 * w, .47 * h, ink);
      } else {
        drawBrand(c, choice, .037 * w, .035 * h, .145 * w, .133 * h, dark(spec.base) ? ink : undefined);
      }
      if (artwork === 'outline') {
        c.lineWidth = .003 * w;
        c.strokeStyle = accent;
        for (let i = 0; i < 7; i++) {
          c.globalAlpha = (7 - i) / 8;
          c.beginPath();
          c.arc(.5 * w, .425 * h, (.225 + .019 * i) * Math.min(w, h), -.1 - .06 * i, Math.PI * 1.56);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      const color = band ? dark(spec.accent) ? '#fff' : '#121820' : ink;
      inkText(c, title, .5 * w, .844 * h, Math.min(.088 * h, .093 * w), color, .88 * w, 780);
      inkText(c, e.name[1], .5 * w, .94 * h, Math.min(.042 * h, .049 * w), color, .89 * w, 500);
      if (artwork === 'type' && spec.box !== 'window') {
        inkText(c, p.name[0], .5 * w, .452 * h, h * .154, ink, w * .79, 810);
      }
    } else if (side === 'end') {
      if (v11) wake(c, w, h, spec);
      drawBrand(c, choice, w * .28, h * .21, w * .44, h * .37, dark(spec.base) ? ink : undefined);
      inkText(c, title, w * .5, h * .737, h * .107, ink, w * .83, 800);
    } else if (side === 'label') {
      c.globalAlpha = .84;
      const rows = [[p.brand, title], [p.name[0], e.name[0]], [e.mm ? e.mm + ' mm' : '', e.grams ? e.grams + ' g' : '']];
      const lh = Math.min(w * .087, h * .185);
      rows.forEach(([label, value], i) => {
        const y = h * .51 + (i - 1) * lh;
        c.lineWidth = w * .0016;
        c.strokeStyle = ink;
        c.strokeRect(w * .14, y - .5 * lh, w * .72, lh);
        c.strokeRect(w * .14, y - .5 * lh, w * .247, lh);
        inkText(c, label, w * .263, y, lh * .41, ink, w * .207, 500);
        inkText(c, value, w * .623, y, lh * .42, ink, w * .421, 550);
      });
    } else {
      drawBrand(c, choice, w * .352, h * .25, w * .296, h * .32, dark(spec.base) ? ink : undefined);
      inkText(c, title, .5 * w, .684 * h, h * .075, ink, .8 * w);
    }
  }, spec.clearShell && side === 'front' ? undefined : spec.base);
  material.roughness = v11 ? .4 : .58;
  if (v11) material.metalness = .16;
  return material;
}
