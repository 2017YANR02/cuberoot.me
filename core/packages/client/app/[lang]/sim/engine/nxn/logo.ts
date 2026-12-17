/**
 * 原厂印刷标跟随实物的块位。自定义标志使用奇数阶 U 面中心。
 *
 * 有原厂实物参照时，偶数阶和异形也可在块上直接印刷。
 *
 * 贴图按 src 缓存(同一来源只 load 一次);load 完成回调 onReady() 触发 world 重渲染。
 */
import * as THREE from 'three';
import { shapeMark } from './shapeMarks';
import { layerMark } from './layerMarks';
import { weiLongVersion, type FactoryHardware, type MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';

/** 本站 logo 资源(public/icons/CubeRoot.png,∛ + 红蓝 3×3 格,透明底深色符号,贴白色中心块清晰)。 */
export const SITE_LOGO_SRC = '/icons/CubeRoot.png?v=r21';

export const GAN_LOGO_SRC = '/images/brands/gan-color.png';

// The silk-screened centre mark follows the installed hardware only
// when the user chooses it. Never replace their own decal on model change.
type Placement = { row?: number; column?: number; width?: number; rotation?: number };
export type CapMark = Placement & { src: string; tint?: number; patch?: number; reverse?: Placement };
export function capMark(tuning?: Pick<MaglevSettings, 'model' | 'version'>,
                        factory?: Pick<FactoryHardware, 'id' | 'edition' | 'brand' | 'surface'>): CapMark | undefined {
  const brand = '/images/brands/';
  if (factory?.id === '333-cuberoot') return { src: SITE_LOGO_SRC, width: .68 };
  if (factory && !factory.id.startsWith('333-')) return layerMark(factory.id, factory.edition) ?? shapeMark(factory.id, factory.edition);
  if (factory?.id === '333-tornado-v4-ai' && factory.edition === 'zephyr') return;
  if (factory?.id === '333-gan-i4' && factory.edition === 'minions') {
    return { src: brand + 'gan-mark.svg', tint: 0xffce16 };
  }
  if (factory?.brand === 'GAN' && (factory.edition === 'minions'
    || (factory.surface?.stickerKit && (factory.surface.form !== 'sticker' || factory.surface.artwork)))) return;
  if (factory?.id === '333-gan17' && factory.edition === 'new-black') {
    return { src: brand + 'gan17-black-cap.svg', width: .76, reverse: { width: .91 } };
  }
  if (factory) {
    const { id, edition } = factory;
    const cap = (name: string, width: number, tint?: number, rotation?: number): CapMark =>
      ({ src: brand + name + '-cap.svg', tint, width, rotation });
    switch (id) {
      // The standard blue mark lacks the registered sign on these caps.
      // On the connected models leave all four socket rims clear.
      case '333-gan16-ui':
      case '333-gan-i4': return { src: brand + 'gan-mark.svg', width: .7, tint: id === '333-gan-i4' ? 0x3545ef : 0x1242e8 };
      case '333-gan17': return { src: brand + 'gan-mark.svg', width: .77, tint: 0x153ded };
      case '333-gan16': return { src: brand + 'gan-mark.svg', width: .77, tint: 0x0846ac };
      case '333-diansheng-type-e': return edition === '222' ? cap('diansheng-classic', .91) : undefined;
      case '333-alpha-i':
      case '333-alpha-ii':
      case '333-alpha-v':
        return cap('alpha', .61);
      // Cubezz 4270, views 3 and 5. This white Mini 46 mm has a plain centre.
      case '333-alpha-mini': return edition === '52' ? cap('alpha-mini', .77) : undefined;
      case '333-alpha-haiyan': return edition === 'memory' ? cap('alpha', .54) : cap('alpha-haiyan', .71);
      case '333-alpha-cc': return edition === 'cc2' ? undefined : cap('alpha-cc', .67);
      case '333-pb-wr': return cap('pb', .66, 0xffbb52);
      case '333-tg-v2': return edition === '20m-3rd' ? cap('tg-3', .51, 0x42d5c4) : cap('tg', .63, 0x03ad88);
      case '333-stellar': return cap('layer-stellar', .63, edition === 'ultra' ? 0xf0d003 : 0xb9893f);
      case '333-meta3': return cap('layer-yj', .6, 0x0957a4);
      case '333-mgc3-beta': return factory.surface?.faceClear ? undefined : cap('mgc', .86, 0x034396, -45);
      case '333-vin3': return cap('vin', .86, edition === 'nova' ? 0x321066 : 0xf20a12);
      case '333-ms3r': return cap('ms3r', .77, 0x65db00);
      case '333-tianma-x3-plus-v4': return cap('tianma', .79);
      case '333-waverider-v2': return cap('waverider', .79, 0x3249dc);
      case '333-huanglong-v2': return cap(edition === 'vt' ? 'huanglong-vt' : 'huanglong', .68);
      case '333-longlin': return cap('sengso', .91, 0x101016);
      case '333-super-aolong':
      case '333-super-aolong-ai':
        return edition === '19th' ? cap('moyu-19', .87) : cap('moyu', .77);
      case '333-super-weilong-v2':
      case '333-super-weilong-v2-ai':
        return edition === '18th' ? cap('moyu-18', .73) : cap('moyu', .77);
    }
  }
  if (!tuning) {
    if (!factory) return;
    if (factory.brand === 'GAN') return { src: brand + 'gan-color.svg' };
    if (factory.id === '333-m-pro-v3-ai') return { src: brand + 'qiyi-smart-cap.svg', width: .76 };
    if (factory.id === '333-m-pro-v3') {
      return { src: brand + 'qiyi-m-cap.svg', width: .71, tint: factory.edition === 'pioneer' ? 0xef1532 : 0x0b80d9 };
    }
    if (factory.brand === 'X-Man Design') return { src: brand + 'xman-cap.svg', width: .67 };
    if (factory.id === '333-guhong-pro-plus') {
      // Photograph orientation only. The centre cap can be reinstalled
      // in any of four positions after tuning.
      const upright = factory.edition === '54-spring' || factory.edition === '55-maglev';
      return { src: brand + 'dayan-guhong-cap.svg', width: .72, rotation: upright ? 0 : -90, tint: 0xe72834 };
    }
    if (factory.id === '333-zhanchi-v5') return { src: brand + 'dayan-mark.png', width: .78, tint: 0xc71921 };
    if (factory.brand === 'MoYu') return { src: brand + 'moyu-cap.svg', width: .7 };
    return;
  }
  switch (tuning.model) {
    case 'mfg-compact':
    case 'mfg-large': return { src: brand + 'mfg.svg', width: .73 };
    case 'tornado-v4-ai': return { src: brand + 'xman-cap.svg', width: .71 };
    case 'super-aolong-ai': return { src: brand + 'moyu-19-cap.svg' };
    case 'aolong-v6': return { src: brand + 'moyu-cap.svg', width: .7 };
    case 'weilong-v11': {
      const version = weiLongVersion(tuning.version);
      if (version.guided) return;
      if (version.ferrocore) return { src: brand + 'ferrocore-v2-cap.svg' };
      if (version.anniversary) return { src: brand + 'moyu-18-cap.svg', width: version.ai ? .75 : .83 };
      if (version.picube) return { src: brand + 'picube-cap.svg', tint: version.color === 'pink' ? 0xf1a3bc : 0x3196d5 };
      return { src: brand + 'moyu-cap.svg', width: version.se ? .83 : .7, tint: version.se ? 0x080808 : undefined };
    }
    default: return { src: brand + 'gan-color.svg' };
  }
}

const _cache = new Map<string, THREE.Texture>();

/** 取(并缓存)logo 贴图。src 为预设图片路径或上传图的 data URL。
 *  贴图立即返回(图片异步 decode),decode 完调 onReady()(→ world.dirty 重渲染)。 */
export function loadLogoTexture(src: string, onReady: () => void): THREE.Texture {
  const cached = _cache.get(src);
  if (cached) return cached;
  const loader = new THREE.TextureLoader();
  const tex = loader.load(src, (texture: THREE.Texture<HTMLImageElement | HTMLCanvasElement>) => {
    // The shared GAN and MFG artwork has a viewBox but no intrinsic pixel
    // size. Give the SVG a square viewport before uploading it to WebGL.
    const ganMask = src.endsWith('/gan-mark.svg');
    if (ganMask || src.endsWith('/gan-color.svg') || src.endsWith('/mfg.svg')) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 384;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // These viewBoxes are tightly cropped. The other cap assets
        // already include their unprinted margin.
        const inset = 42;
        const side = canvas.width - 2 * inset;
        // Keep the hexagon's measured height-to-width ratio even on SVG
        // decoders that do not expose naturalWidth or naturalHeight.
        const aspect = ganMask ? 28.31 / 32.01 : src.endsWith('/gan-color.svg') ? 216.83 / 245.64 : 1;
        const width = side * aspect;
        ctx.drawImage(texture.image, (canvas.width - width) / 2, inset, width, side);
        if (ganMask) {
          // Three multiplies the decal by the tint. Keep only the alpha
          // of the mark, so a gold imprint never mixes with GAN blue.
          ctx.globalCompositeOperation = 'source-in';
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        texture.image = canvas;
      }
    }
    // Print a single color through the dark part of the manufacturer's
    // monochrome artwork. White paper and antialiased edges transmit the
    // underlying cap instead of leaving a white rectangular decal.
    if (src.endsWith('/dayan-mark.png')) {
      const mask = document.createElement('canvas');
      mask.width = texture.image.width;
      mask.height = texture.image.height;
      const ctx = mask.getContext('2d');
      if (ctx) {
        ctx.drawImage(texture.image, 0, 0);
        const ink = ctx.getImageData(0, 0, mask.width, mask.height);
        const bytes = ink.data;
        for (let i = 0; i < bytes.length; i += 4) {
          bytes[i + 3] *= Math.min(1, (255 - bytes[i + 1]) / 225);
          bytes[i] = bytes[i + 1] = bytes[i + 2] = 255;
        }
        ctx.putImageData(ink, 0, 0);
        texture.image = mask;
      }
    }
    texture.needsUpdate = true;
    onReady();
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _cache.set(src, tex);
  return tex;
}

/** 上传图 → 居中铺到透明方形画布 → PNG data URL(≤maxSize,控制 localStorage 占用,
 *  方形避免贴到方形 plane 时拉伸变形)。 */
export async function fileToLogoDataUrl(file: File, maxSize = 256): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const longest = Math.max(bitmap.width, bitmap.height);
  const scale = Math.min(1, maxSize / longest);
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const side = Math.max(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = side; canvas.height = side;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, (side - w) / 2, (side - h) / 2, w, h);
  bitmap.close?.();
  return canvas.toDataURL('image/png');
}
