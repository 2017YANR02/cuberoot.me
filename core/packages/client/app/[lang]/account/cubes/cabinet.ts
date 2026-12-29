import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { localized } from '@/lib/wca-hardware/events';
import { tr } from '@/i18n/tr';
import type { Entry } from './collection';

export const pitch = 3;
export const rise = 2.54;
export const ledge = .38;
const depth = 2.18;

// Bake the soft pools of light into the lining. Adding a shadow-casting
// spotlight per compartment would also light the neighbouring puzzles.
function texture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const surface = document.createElement('canvas');
  surface.width = w;
  surface.height = h;
  paint(surface.getContext('2d')!);
  const result = new T.CanvasTexture(surface);
  result.colorSpace = T.SRGBColorSpace;
  result.anisotropy = 4;
  return result;
}

function wood(vertical: boolean) {
  return texture(512, 512, ctx => {
    if (vertical) { ctx.translate(512, 0); ctx.rotate(Math.PI / 2); }
    const base = ctx.createLinearGradient(0, 0, 0, 512);
    ['#58301c', '#81482a', '#4d2616', '#69351b', '#4c2514'].forEach((c, i) => base.addColorStop(i / 4, c));
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1500; i++) {
      const y = Math.random() * 530 - 9;
      ctx.strokeStyle = i % 3 ? 'rgba(38,9,0,.12)' : 'rgba(255,189,118,.12)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(225, y + Math.sin(y / 45) * 12, 298, y - 6, 512, y + Math.random() * 6);
      ctx.stroke();
    }
  });
}

function engraving(item: Entry) {
  return texture(896, 100, ctx => {
    const kept = item.status === 'kept';
    const fill = ctx.createLinearGradient(0, 0, 896, 100);
    const metal = ['#9d6b32', '#f4d9a3', '#c99a5e', '#ecd29d', '#ad7946'];
    metal.forEach((color, i) => fill.addColorStop(i / 4, color));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 896, 100);
    ctx.fillStyle = '#412511';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 47px Fraunces, Georgia, serif';
    ctx.fillText('Nº ' + item.serial, 94, 52, 150);
    ctx.fillRect(184, 18, 2, 64);
    if (kept) {
      ctx.fillStyle = '#fff0cb';
      ctx.fillRect(207, 6, 624, 88);
      ctx.fillStyle = '#963d27';
      ctx.font = '600 58px "LXGW WenKai", "Kaiti SC", serif';
      ctx.fillText(tr(localized(item.memory)), 519, 53, 605);
    } else {
      ctx.font = '600 52px system-ui, sans-serif';
      ctx.fillText(tr(localized(item.shortName ?? item.product.name)), 529, 52, 636);
    }
    ctx.fillStyle = '#72451e';
    ctx.beginPath();
    ctx.arc(869, 50, 10, 0, 2 * Math.PI);
    ctx.fill();
  });
}

export function buildCabinet(items: Entry[], cols: number) {
  const root = new T.Group();
  const rows = Math.ceil(items.length / cols);
  const width = cols * pitch, height = rows * rise;
  const left = -width / 2, bottom = -height / 2;
  const materials = new Set<T.Material>();
  const geometries = new Map<string, T.BufferGeometry>();
  const walnut = new T.MeshStandardMaterial({ map: wood(false), roughness: .48 });
  const post = new T.MeshStandardMaterial({ map: wood(true), roughness: .5 });
  const brass = new T.MeshStandardMaterial({ color: 0xe5ae68, roughness: .35, metalness: .68 });
  const dark = new T.MeshStandardMaterial({ color: 0x211913, roughness: .6 });
  const opal = new T.MeshBasicMaterial({ color: 0xffefd3 });
  const velvet = new T.MeshBasicMaterial({ map: texture(384, 320, ctx => {
    const glow = ctx.createRadialGradient(192, 98, 5, 192, 115, 210);
    ['#849068', '#485d43', '#1e352a', '#081712', '#040c09'].forEach((c, i) => glow.addColorStop(i / 4, c));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 384, 320);
    for (let i = 0; i < 30000; i++) {
      ctx.fillStyle = i % 2 ? '#0b05071f' : '#e8c59514';
      ctx.fillRect(Math.random() * 384, Math.random() * 320, 1, 1);
    }
  }) });
  const shade = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: texture(256, 256, ctx => {
    const shadow = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    shadow.addColorStop(0, '#140b07bf');
    shadow.addColorStop(.65, '#140b0766');
    shadow.addColorStop(1, '#140b0700');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, 256, 256);
  }) });
  const ribbon = new T.MeshBasicMaterial({ transparent: true, map: texture(96, 148, ctx => {
    ctx.fillStyle = '#a94121';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const [x, y] of [[96, 0], [96, 148], [48, 115], [0, 148]]) ctx.lineTo(x, y);
    ctx.fill();
    ctx.fillStyle = '#ffeab4';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 13 : 30;
      ctx.lineTo(48 + r * Math.cos(angle), 65 + r * Math.sin(angle));
    }
    ctx.fill();
  }) });

  function add(material: T.Material, x: number, y: number, z: number, shape: string, create: () => T.BufferGeometry) {
    if (!geometries.has(shape)) geometries.set(shape, create());
    materials.add(material);
    const mesh = new T.Mesh(geometries.get(shape), material);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  }
  function box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    return add(mat, x, y, z, [w, h, d].join('/'), () => new RoundedBoxGeometry(w, h, d, 1, .024));
  }
  function plane(mat: T.Material, x: number, y: number, z: number, w: number, h: number) {
    const mesh = add(mat, x, y, z, 'plane', () => new T.PlaneGeometry());
    mesh.scale.set(w, h, 1);
    return mesh;
  }
  function disc(mat: T.Material, x: number, y: number, radius: number, h: number) {
    const mesh = add(mat, x, y, 0, 'disc', () => new T.CylinderGeometry(1, 1, 1, 48));
    mesh.scale.set(radius, h, radius);
    return mesh;
  }

  box(post, 0, 0, -depth / 2, width, height, .12);
  for (let col = 0; col <= cols; col++) {
    const x = left + col * pitch;
    box(post, x, 0, 0, col && col < cols ? .115 : .22, height, depth);
    box(brass, x, 0, 1.095, .022, height, .02);
  }
  for (let row = 0; row <= rows; row++) {
    const y = bottom + row * rise;
    box(walnut, 0, y, 0, width + .24, .36, depth + .06);
    for (const offset of [-.164, .164]) box(brass, 0, y + offset, 1.125, width + .23, .014, .02);
  }
  for (const sign of [-1, 1]) {
    box(walnut, 0, sign * (height / 2 + .24), 0, width + .44, .13, depth + .26);
    box(dark, 0, sign * (height / 2 + .33), 0, width + .54, .06, depth + .31);
    box(brass, 0, sign * (height / 2 + .36), 0, width + .56, .028, depth + .33);
  }
  box(walnut, 0, height / 2 + .411, 0, width + .63, .092, depth + .42);
  for (const x of [left + .42, -left - .42]) {
    for (const z of [-.8, .8]) box(walnut, x, bottom - .48, z, .5, .24, .48);
  }
  plane(shade, 0, bottom - .61, 0, width * 1.17, 3.6).rotation.x = -Math.PI / 2;
  for (let i = items.length; i < rows * cols; i++) {
    plane(velvet, left + (i % cols + .5) * pitch, bottom + rise / 2, -1.02, pitch - .1, rise - .34);
  }
  const plaques = new Map<Entry, T.Group>();
  const bays = items.map((item, i) => {
    const x = left + (i % cols + .5) * pitch;
    const y = -bottom - (Math.floor(i / cols) + 1) * rise;
    plane(velvet, x, y + rise / 2, -1.02, pitch - .1, rise - .34);
    plane(shade, x, y + .184, 0, 2.95, 2.16).rotation.x = -Math.PI / 2;
    disc(dark, x, y + .26, .97, .16);
    disc(brass, x, y + .34, .96, .034);
    disc(dark, x, y + .366, .94, .028);
    disc(brass, x, y + rise - .22, .36, .08).position.z = .48;
    disc(opal, x, y + rise - .28, .305, .04).position.z = .48;
    const plate = new T.MeshBasicMaterial({ map: engraving(item) });
    box(brass, x, y, 1.14, 2.72, .313, .05);
    const label = new T.Group();
    label.add(plane(plate, 0, 0, 1.17, 2.67, .288));
    if (item.status === 'kept') label.add(plane(ribbon, 1.16, rise - .41, 1.14, .3, .47));
    label.position.set(x, y, 0);
    root.add(label);
    plaques.set(item, label);
    return { x, y };
  });
  function outline(color: number) {
    const paint = new T.MeshBasicMaterial({ color, toneMapped: false });
    const group = new T.Group();
    for (const sign of [-1, 1]) {
      group.add(box(paint, 0, sign * rise / 2, 0, pitch - .08, .045, .045));
      group.add(box(paint, sign * (pitch - .1) / 2, 0, 0, .045, rise, .045));
    }
    root.add(group);
    group.visible = false;
    return (index: number) => {
      const bay = bays[index];
      group.visible = !!bay;
      if (bay) group.position.set(bay.x, bay.y + rise / 2 - .16, 1.21);
    };
  }
  return {
    root, width, height, bays,
    select: outline(0xffbe50), target: outline(0x94ffd4),
    label(item: Entry, index: number) {
      const { x, y } = bays[index];
      plaques.get(item)!.position.set(x, y, 0);
    },
    lighting(on: boolean) {
      opal.color.setHex(on ? 0xffefd3 : 0x554937);
      velvet.color.setScalar(on ? 1 : .14);
    },
    dispose() {
      root.removeFromParent();
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => {
        if ('map' in material && material.map instanceof T.Texture) material.map.dispose();
        material.dispose();
      });
    },
  };
}
