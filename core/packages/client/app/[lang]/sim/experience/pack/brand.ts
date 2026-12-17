import type { RetailChoice } from '@/lib/wca-hardware/kits/types';
import { capMark } from '../../engine/nxn/logo';

// A box can carry the full brand even when the cap is blank or printed with
// the line's monogram. Reuse the same decoded plate for all the items in a set.
const plates: Record<string, string> = {
  GAN: 'gan-color.svg', MoYu: 'moyu-color-clean.png', QiYi: 'qiyi-color.png',
  DaYan: 'dayan-mark.png', DianSheng: 'diansheng.png', ShengShou: 'sengso-cap.svg',
  'X-Man Design': 'xman-cap.svg', YJ: 'yj.png', VIN: 'vin-cap.svg',
};
const images = new Map<string, HTMLImageElement>();
const loading = new Map<string, Promise<void>>();

// The full-colour QiYi and YJ marks include a white field or a solid oval.
// Use the lettering alone for one-colour foil and screen printing.
const masks: Record<string, string> = {
  QiYi: 'layer-qiyi-cap.svg', YJ: 'layer-yj-cap.svg', DianSheng: 'layer-diansheng-cap.svg',
};
function srcFor({ product: p, edition: e }: RetailChoice, mono = false) {
  if (p.id === '333-mfg-g3') return '/images/brands/mfg.svg';
  if (p.id === '333-ms3r') return '/images/brands/ms3r-cap.svg';
  if (['333-mgc3-beta', '555-mgc5', '666-mgc6', '777-mgc7'].includes(p.id)) return '/images/brands/mgc-cap.svg';
  const plate = (mono && masks[p.brand]) || plates[p.brand];
  if (plate) return '/images/brands/' + plate;
  return capMark(undefined, { id: p.id, edition: e.id, brand: p.brand, surface: e.surface ?? p.surface })?.src;
}

async function preparePlate(src?: string): Promise<void> {
  if (!src || images.has(src)) return;
  const pending = loading.get(src);
  if (pending) return pending;
  const image = new Image();
  image.src = src;
  const ready = image.decode().then(() => {
    if (image.naturalWidth) images.set(src, image);
  }).catch(() => { /* Print the name on failure and allow a later retry. */ })
    .finally(() => loading.delete(src));
  loading.set(src, ready);
  return ready;
}

export async function prepareBrand(choice: RetailChoice): Promise<void> {
  const color = srcFor(choice), mono = srcFor(choice, true);
  if (color === mono) return preparePlate(color);
  await Promise.all([preparePlate(color), preparePlate(mono)]);
}

export function drawBrand(ctx: CanvasRenderingContext2D, choice: RetailChoice, x: number, y: number, w: number, h: number, tint?: string) {
  if (w <= 0 || h <= 0) return;
  const image = images.get(srcFor(choice, !!tint) ?? '');
  ctx.save();
  if (image) {
    const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
    const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
    let source: CanvasImageSource = image;
    if (tint) {
      // Isolate the mask from the package ink already on the destination.
      const plate = document.createElement('canvas');
      // A cap printed inside a scaled cube illustration can be less than
      // one local unit wide. Keep its ink sharp after the context transform.
      const density = Math.max(2, 128 / Math.max(width, height));
      plate.width = Math.ceil(width * density);
      plate.height = Math.ceil(height * density);
      const brush = plate.getContext('2d')!;
      brush.drawImage(image, 0, 0, plate.width, plate.height);
      brush.globalCompositeOperation = 'source-in';
      brush.fillStyle = tint;
      brush.fillRect(0, 0, plate.width, plate.height);
      source = plate;
    }
    ctx.drawImage(source, x + (w - width) / 2, y + (h - height) / 2, width, height);
  } else {
    ctx.fillStyle = tint ?? '#173452';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 ' + h * .76 + 'px sans-serif';
    ctx.fillText(choice.product.brand, x + w / 2, y + h / 2, w);
  }
  ctx.restore();
}
