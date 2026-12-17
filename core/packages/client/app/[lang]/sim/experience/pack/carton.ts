import * as T from 'three';
import type { BoxSpec, RetailChoice } from '@/lib/wca-hardware/kits/types';
import { partsOf } from '@/lib/wca-hardware/kits/contents';
import { artStyle, faceInk, headerInk, imprint } from './art';
import { block, decal, group, mesh, plate, plastic, rectangle } from './forms';
import { clearResin } from './partGeometry';
import { displayWindow, giftTray } from './presentation';
import { enclosure, lowerTray, paper } from './plan';

const { smoothstep: ease } = T.MathUtils;
const board = .015;
const gap = .004;
const margin = board * 2 + gap;
const sheet = .0011;
const pentagonOffset = .052;

export function dimensions(choice: RetailChoice, spec: BoxSpec, packed?: T.Vector3) {
  const parts = partsOf(spec);
  const storage = enclosure(parts);
  const clock = choice.product.event === 'clock';
  const zip = storage?.hinge === 'zip';
  const extras = parts.filter(p => p !== storage && !paper(p));
  const extraSpace = extras.some(p => p.kind === 'charger' && p.hinge || p.kind === 'case') ? 1.21
    : extras.length > 5 ? .99 : extras.length ? .69 : 0;
  const fits = storage?.print === 'egg' ? 2.022 : storage?.print === 'GAN BALL' ? 1.46
    : zip ? 1.32 : storage ? 1.261 : 1.098;
  const span = choice.edition.mm ?? 56;
  const ratio = spec.faceRatio ?? (fits + extraSpace) / (fits + .05);
  const short = fits + (extraSpace && ratio >= .83 && ratio < 1.16 ? .08 : .016);
  const [w, d, h] = spec.mm?.map(mm => mm / span)
    ?? [short * Math.max(1, ratio), short * Math.max(1, 1 / ratio), clock ? .365 : fits + .04];
  const width = Math.max(w, fits, packed ? packed.x + 2 * margin + .012 : 0);
  const depth = Math.max(d, fits, packed ? packed.z + 2 * margin + .012 : 0);
  const vertical = depth > width;
  const below = lowerTray(spec, parts);
  const tray = below ? clock ? .22 : spec.clearShell ? .083 : .29 : 0;
  const overhead = Math.min(.17, parts.filter(paper).length * .021);
  const bodyHeight = packed ? packed.y + .088 : clock && !storage ? .32 : fits;
  const height = Math.max(h, bodyHeight + overhead + tray);
  const long = Math.max(width, depth);
  const bodySpan = packed ? (vertical ? packed.z : packed.x) + 2 * margin + .013 : fits;
  const side = extras.length && !below ? Math.max(0, long - bodySpan) : 0;
  // The two compartments share one divider. A cap on the shift alone
  // would let full-width accessory boxes intersect the puzzle.
  const shift = side / 2;
  const slotX = vertical ? 0 : -shift;
  const slotZ = spec.aperture === 'pentagon' ? -depth * pentagonOffset : vertical ? -shift : 0;
  return { width, depth, height, side, vertical, wall: margin, slotX, slotZ };
}

// The ink and the cardboard use the same die line. Transparent pixels alone
// would leave a solid wall underneath and hide the actual dial or puzzle.
function dieCut(top: T.Group, shell: T.Material, ink: T.Material, id: string, w: number, d: number, h: number, separate: boolean, aperture: BoxSpec['aperture']) {
  const rim = rectangle(w, d, .004);
  const hole = new T.Path();
  if (separate) displayWindow(hole, w, d);
  else if (id === 'clock-weilong') {
    hole.absarc(0, d * .016, Math.min(w, d) * .344, 0, 2 * Math.PI, true);
  } else if (aperture === 'pentagon') {
    const r = Math.min(w, d) * .247;
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 2 * i / 5;
      const x = Math.sin(a) * r, y = Math.cos(a) * r + d * pentagonOffset;
      if (!i) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    }
  } else {
    const corners = rectangle(w * .82, d * .654, Math.min(w, d) * .039).getPoints(6).reverse();
    hole.setFromPoints(corners.map(pt => pt.add(new T.Vector2(0, d * .103))));
  }
  hole.closePath();
  rim.holes.push(hole);
  const blueFilm = separate && id === '333-tornado-v4-ai';
  const acetate = new T.MeshPhysicalMaterial({ color: blueFilm ? 0x164397 : 0xf9fdff,
    roughness: .14, clearcoat: 1, opacity: blueFilm ? .57 : .12, transparent: true, depthWrite: false });
  block(top, acetate, w - .052, .002, d - .052, 0, h - board - .002, 0);
  plate(top, shell, rim, board, h - board / 2, .0008, 48);
  const graphic = new T.ShapeGeometry(rim, 48);
  const p = graphic.getAttribute('position'), uv = graphic.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / d + .5);
  graphic.rotateX(-Math.PI / 2);
  mesh(top, graphic, ink, 0, h + sheet, 0).castShadow = false;
}

export type Carton = ReturnType<typeof createCarton>;

/** Front face points up, its lettering reads from +Z. The pivot on the back
 * edge belongs to the lid, so a half-open box can be scrubbed in reverse. */
export function createCarton(choice: RetailChoice, spec: BoxSpec, small = false, packed?: T.Vector3) {
  const size = dimensions(choice, spec, packed);
  const { width: w, depth: d, height: h } = size;
  const root = new T.Group();
  root.name = 'carton';
  const base = group(root, 'carton-base');
  const cover = group(root, 'carton-lid');
  const display = spec.clearShell === true;
  const shell = display ? clearResin(0xe7f1ff, .073, .48, 2) : plastic(spec.base, .54);
  const card = plastic(spec.box === 'book' ? spec.base : 0xf7f5ef, .77);
  const ribbon = plastic(spec.accent, .58);
  const slide = spec.box === 'sleeve' || spec.box === 'drawer';
  const lengthwise = slide && size.vertical;
  const header = lengthwise && spec.header ? d * spec.header.fraction : 0;
  const hinged = spec.box === 'book' || spec.box === 'flap' || spec.box === 'window';
  const film = spec.box === 'window' || !!spec.aperture;
  const insert = spec.presentation === 'side-by-side' ? giftTray(base, w, d, h) : null;
  const lip = spec.box === 'flap' || film && hinged;
  const t = board;
  const innerW = w - 2 * (t + gap), innerD = d - 2 * (t + gap);
  const start = slide ? t + gap : 0;
  const skirt = display ? h * .179 : h - t - start - .008;
  const plinth = (spec.plinth ?? 0) * h;
  const inside = !display && (spec.box === 'case' || hinged || spec.fingerHole || plinth) ? shell : card;
  const rimW = hinged ? w : innerW, rimD = hinged ? d : innerD;

  block(base, inside, rimW, t, rimD, 0, start + t / 2, 0, .004);
  for (const sign of [-1, 1]) {
    if (spec.fingerHole && slide) {
      // The circular pull belongs to the recessed end of the inner drawer.
      // Cut through the board so the cavity also reads from an oblique angle.
      const edge = (lengthwise ? rimW : rimD) - 2 * t;
      const panel = rectangle(edge, skirt - t, .004);
      const hole = new T.Path();
      if (!header || sign > 0) {
        hole.absarc(0, 0, Math.min(edge, skirt) * .147, 0, 2 * Math.PI, true);
        panel.holes.push(hole);
      }
      const wall = plate(base, inside, panel, t, 0, .0006, 20);
      wall.rotation.set(Math.PI / 2, lengthwise ? 0 : Math.PI / 2, 0, 'YXZ');
      wall.position.set(lengthwise ? 0 : sign * (rimW - t) / 2, start + (skirt + t) / 2,
        lengthwise ? sign * (rimD - t) / 2 : 0);
    }
    if (!spec.fingerHole || !slide || lengthwise) {
      block(base, inside, t, skirt - t, rimD - 2 * t, sign * (rimW - t) / 2,
        start + (skirt + t) / 2, 0, .003);
    }
    if (spec.fingerHole && lengthwise) continue;
    block(base, inside, rimW, skirt - t, t, 0, start + (skirt + t) / 2, sign * (rimD - t) / 2, .003);
  }
  const hinge = group(cover, 'spine', 0, h, -d / 2);
  const top = group(hinge, 'cover-art', 0, -h, d / 2);
  const left = group(base, 'left-flap', -w / 2 + t, h - t - .018, 0);
  const right = group(base, 'right-flap', w / 2 - t, h - t - .018, 0);
  const tongue = group(top, 'tuck', 0, h - t, d / 2 - margin);
  if (lip) {
    block(tongue, card, w - .108, Math.min(.23, h * .31), .009, 0, -Math.min(.23, h * .31) / 2, 0, .004);
    const span = Math.min(.19, w * .15);
    block(left, card, span, .009, d - .124, span / 2, 0, 0, .003);
    block(right, card, span, .009, d - .124, -span / 2, 0, 0, .003);
  }
  if (hinged) {
    block(hinge, shell, w - .025, t * 1.26, t * 1.26, 0, -t / 2, 0, .006);
  } else {
    if (slide) block(cover, shell, w, t, d, 0, t / 2, 0, .004);
    for (const sign of [-1, 1]) {
      if (!slide || lengthwise) block(cover, shell, t, h - t * 2 - plinth, lengthwise ? d : d - 2 * t, sign * (w - t) / 2, (h + plinth) / 2, 0, .003);
      if (!lengthwise) block(cover, shell, w, h - t * 2 - plinth, t, 0, (h + plinth) / 2, sign * (d - t) / 2, .003);
    }
  }
  if (header) {
    // One end of a retail sleeve is closed. Its folded back panel extends
    // beyond the box and travels with the sleeve, opposite the pull hole.
    const z = -(d + header) / 2;
    block(cover, shell, w - 2 * t, h - 2 * t, t, 0, h / 2, -(d - t) / 2, .002);
    decal(cover, imprint(spec, small), w * .57, w * .57, 0, h / 2, -d / 2 - sheet, 'back').rotation.z = Math.PI;
    block(cover, shell, w - .006, t, header, 0, t / 2, z, .002);
    decal(cover, headerInk(spec, header / w, small), w - .011, header - .007, 0, t + sheet, z);
  }
  const front = faceInk(choice, spec, d / w, 'front', small);
  if (display) {
    block(top, shell, w, t, d, 0, h - t / 2, 0, .007);
    block(top, shell, .102, .069, .017, 0, skirt, d / 2 + .003, .006);
    const face = decal(base, front, rimW - .01, skirt - t, 0, (skirt + t) / 2, rimD / 2 + sheet, 'front');
    const uv = face.geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * .176);
    const insert = decal(base, front, rimW - 2 * t, rimD - 2 * t, 0, t + sheet, 0);
    const line = insert.geometry.getAttribute('uv');
    for (let i = 0; i < line.count; i++) line.setY(i, .181 + .813 * line.getY(i));
  } else if (film) dieCut(top, shell, front, choice.product.id, w, d, h, !!insert, spec.aperture);
  else {
    block(top, shell, w, t, d, 0, h - t / 2, 0, .004);
    decal(top, front, w - .004, d - .004, 0, h + sheet, 0);
  }
  const illustration = ['product', 'structure', 'band', 'outline'].includes(artStyle(choice, spec)) && !film;
  const v11 = choice.product.id.startsWith('333-weilong-v11');
  const ink = illustration ? new T.MeshStandardMaterial({ color: v11 ? 0xaed5e4 : 0xffffff, transparent: true, depthWrite: false,
    roughness: v11 ? .31 : .55, metalness: v11 ? .27 : .02, alphaTest: .025 }) : undefined;
  if (ink) {
    const [cx, cy, fraction] = spec.imageRect ?? (v11 ? [.5, .437, .714] : [.5, .433, .688]);
    const edge = Math.min(w, d) * fraction;
    const photo = decal(top, ink, edge, edge, (cx - .5) * w, h + sheet * 2.5, (cy - .5) * d);
    photo.visible = false;
    photo.name = 'product-ink';
  }
  const printed = hinged || display ? base : cover;
  const sideY = hinged || display ? start + (t + skirt) / 2 : (h + plinth) / 2;
  const sideH = hinged || display ? skirt - t - .005 : h - 2 * t - .005 - plinth;
  const faceParent = lengthwise ? base : printed;
  const faceW = lengthwise ? rimW : w;
  const faceZ = ((lengthwise || display) ? rimD : d) / 2 + sheet;
  if (!lengthwise || !spec.fingerHole) {
    const frontWall = faceInk(choice, spec, (h - plinth) / w, 'label', small);
    if (!display) decal(faceParent, frontWall, faceW - .008, sideH, 0, sideY, faceZ, 'front');
    decal(faceParent, frontWall, faceW - .008, sideH, 0, sideY, -faceZ, 'back');
  }
  if (!small) {
    const reverse = faceInk(choice, spec, d / w, 'reverse', small);
    decal(slide ? cover : base, reverse, rimW - .006, rimD - .006, 0, -sheet, 0, 'bottom');
  }
  const recessed = slide && !lengthwise;
  if (!recessed || !spec.fingerHole) {
    const length = (recessed || display ? rimD : d) - 2 * t - .006;
    const end = faceInk(choice, spec, header ? length / sideH : (h - plinth) / d, 'end', small);
    for (const sign of [-1, 1]) {
      const panel = decal(recessed ? base : printed, end, header ? sideH : length, header ? length : sideH,
        sign * ((recessed || display ? rimW : w) / 2 + sheet), sideY, 0, sign > 0 ? 'right' : 'left');
      if (header) panel.rotateZ(-sign * Math.PI / 2);
    }
  }
  if (spec.box === 'drawer') {
    const r = .09;
    const loop = new T.Mesh(new T.TorusGeometry(r, .012, 5, 24, Math.PI), ribbon);
    loop.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
    if (lengthwise) {
      loop.rotateZ(Math.PI / 2);
      loop.position.set(0, h / 2, rimD / 2 + .002);
    } else loop.position.set(rimW / 2 + .002, h / 2, 0);
    base.add(loop);
  }

  // The front and its contents move together. The lower edge rests on the
  // table as the standing carton tips back and the sleeve becomes accessible.
  function stand(assembly: T.Group, fraction: number) {
    const tilt = fraction * Math.PI / 2;
    assembly.rotation.x = tilt;
    assembly.position.set(0, d / 2 * Math.sin(tilt), -h / 2 * Math.sin(tilt));
    assembly.updateWorldMatrix(false, false);
  }
  function open(p: number) {
    if (slide) {
      if (lengthwise) cover.position.z = -(d + .2) * p;
      else cover.position.x = -(w + .2) * p;
      base.position.y = -start * ease(p, .94, 1);
    } else if (hinged) {
      hinge.rotation.x = -2.47 * ease(p, 0, .77);
      tongue.rotation.x = -1.46 * ease(p, .025, .32);
      left.rotation.z = 2 * ease(p, .46, .95);
      right.rotation.z = -2 * ease(p, .51, 1);
    } else {
      cover.position.y = (h + .13) * (ease(p, 0, .4) - ease(p, .76, 1)) - t * ease(p, .76, 1);
      cover.position.z = -(d + .19) * ease(p, .38, .78);
    }
  }
  function dispose() {
    const mats = new Set<T.MeshStandardMaterial>([card, ribbon, shell]);
    root.traverse(node => {
      if (!(node instanceof T.Mesh)) return;
      node.geometry.dispose();
      mats.add(node.material);
    });
    for (const m of mats) {
      if (!m.map?.isRenderTargetTexture) m.map?.dispose();
      m.dispose();
    }
  }
  return { root, base, cover, insert, open, size, dispose, ink, slide, lengthwise, hinged, display, header, stand, floor: start + t,
    print(map: T.Texture) {
      if (!ink) return;
      ink.map = map;
      ink.needsUpdate = true;
      top.getObjectByName('product-ink')!.visible = true;
    } };
}
