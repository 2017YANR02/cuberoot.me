/** Offline QA overlays. Generate every sampled frame, in input order. The
 * crop around the label is applied after inference, exclusively for display. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import type { CubePoseEstimate } from '../../lib/video-recon/multi/locator-pose';
import type { Region } from '../../lib/video-recon/multi/pixels';
import { project } from '../../lib/video-recon/multi/projection';

function outline(camera: CubePoseEstimate) {
  const segments = [];
  for (let a = 0; a < 3; a++) for (const d of [-1.5, 1.5]) {
    if (Math.sign(d) * camera.toward[a] < 1.5 * camera.perspective) continue;
    const face = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]];
    segments.push(face.map(([u, v]) =>
      project(camera, a === 0 ? [d, u, v] : a === 1 ? [v, d, u] : [u, v, d])));
  }
  return segments;
}

export function gallery(page: Page, output: string, pose: boolean) {
  let index = 0, count = 0;
  async function finish() {
    if (!index) return;
    const image = await page.evaluate(length => {
      const sheet = document.querySelector('canvas')!;
      const result = document.createElement('canvas');
      result.width = sheet.width;
      result.height = 252 * Math.ceil(length / 5);
      result.getContext('2d')!.drawImage(sheet, 0, 0);
      return result.toDataURL().split(',')[1];
    }, index);
    writeFileSync(join(output, 'gallery-' + ++count + '.png'), Buffer.from(image, 'base64'));
    index = 0;
  }
  async function add(
    rgb: Buffer, side: number, label: {id:string; frame?:number; x:number; y:number; size:number},
    location?: Region, estimate?: CubePoseEstimate, angle?: number, annotation?: string,
  ) {
    const confidence = (pose ? estimate : location)?.confidence.toFixed(2) ?? '–';
    const title = label.id.replace('.mp4', '') + ' #' + (label.frame ?? index);
    const score = annotation ?? (confidence + (angle === undefined ? '' : ' ' + angle.toFixed(1) + '°'));
    await page.evaluate(({rgb, n, title, score, index, region, faces, x, y, size}) => {
      const sheet = document.querySelector('canvas') ?? document.body.appendChild(document.createElement('canvas'));
      const ctx = sheet.getContext('2d')!;
      if (!index) {
        sheet.width = 1200; sheet.height = 4 * 252;
        ctx.fillStyle = '#122131'; ctx.fillRect(0, 0, sheet.width, sheet.height);
      }
      const frame = document.createElement('canvas');
      frame.width = frame.height = n;
      const source = frame.getContext('2d')!, pixels = source.createImageData(n, n), raw = atob(rgb);
      for (let k = 0; k < n * n; k++) {
        for (let c = 0; c < 3; c++) pixels.data[k * 4 + c] = raw.charCodeAt(k * 3 + c);
        pixels.data[k * 4 + 3] = 255;
      }
      source.putImageData(pixels, 0, 0);
      ctx.save();
      ctx.translate(index % 5 * 240 + 4, Math.floor(index / 5) * 252 + 4);
      ctx.font = '13px monospace'; ctx.fillStyle = '#e6edf5';
      ctx.fillText(title, 3, 14); ctx.textAlign = 'right'; ctx.fillStyle = '#54e3f5';
      ctx.fillText(score, 229, 14);
      ctx.translate(116, 134);
      ctx.beginPath(); ctx.rect(-116, -111, 232, 222); ctx.clip();
      const scale = 222 / (n * Math.max(.18, Math.min(1, size * 1.75)));
      ctx.scale(scale, scale); ctx.translate(-n * x, -n * y);
      ctx.drawImage(frame, 0, 0);
      if (region) {
        ctx.strokeStyle = '#fdfdfdb8'; ctx.lineWidth = 1 / scale;
        ctx.setLineDash([5 / scale, 5 / scale]);
        ctx.strokeRect(region.x - region.size / 2, region.y - region.size / 2, region.size, region.size);
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      for (const face of faces) {
        ctx.moveTo(...face[0]);
        for (const point of face.slice(1)) ctx.lineTo(...point);
        ctx.closePath();
      }
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3 / scale; ctx.strokeStyle = '#05121cb8'; ctx.stroke();
      ctx.lineWidth = 1.5 / scale; ctx.strokeStyle = '#30e6fa'; ctx.stroke();
      ctx.restore();
    }, {
      rgb: rgb.toString('base64'), n: side, title, score, index, region: location,
      faces: estimate ? outline(estimate) : [], x: label.x, y: label.y, size: label.size,
    });
    if (++index === 20) await finish();
  }
  return {add, finish};
}
