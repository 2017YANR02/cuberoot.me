import type { CaptionCube } from '../caption-cube';
import { buildCaptionHeader } from '../../recon-stats';
import { tr } from '@/i18n/tr';
import { eventDisplayName } from '../../wca-events';
import { orientedDimensions } from '../orientation';
import { initialCaptionStyle, paintCaption, prepareCaptions } from '../recon-captions';
import { bounds, scoreboard, type Project } from './project';

// The film palette belongs to the exported artwork. Switching site themes
// between preview and encoding must not change the MP4.
const ink = '#091727', white = '#f0f8ff', muted = '#adc1d2';
const aqua = '#62def6', gold = '#ffd371', mint = '#68f3be';
export interface Artwork { flag?: HTMLImageElement; zh: boolean }

export function makePainter(p: Project, art: Artwork) {
  const event = eventDisplayName(p.event, art.zh);
  const cues = p.clips.map(c => prepareCaptions(c.captions ?? []));
  const totals = p.clips.map((clip, i) => clip.captions?.length
    ? buildCaptionHeader(clip.captions.map(c => c.text).join('\n'), bounds(clip, i === p.clips.length - 1).score?.raw ?? 0, '3x3') : '');
  const labels = {
    best: tr({ zh: '最佳', en: 'BEST' }), rank: tr({ zh: '名次', en: 'RANK' }),
    avg: tr({ zh: '平均', en: 'AVG' }), ready: tr({ zh: '准备', en: 'READY' }),
    solving: tr({ zh: '还原中', en: 'SOLVING' }), result: tr({ zh: '单次', en: 'RESULT' }),
  };
  return (ctx: CanvasRenderingContext2D, image: HTMLVideoElement | HTMLCanvasElement | OffscreenCanvas, index: number, time: number, cube?: CaptionCube) => {
    const clip = p.clips[index];
    const s = scoreboard(p, index, time);
    const accent = s.done ? mint : s.running ? aqua : gold;
    const w = 'videoWidth' in image ? image.videoWidth : image.width;
    const h = 'videoHeight' in image ? image.videoHeight : image.height;
    if (!w || !h) return;
    ctx.save();
    ctx.scale(ctx.canvas.width / 1080, ctx.canvas.height / 1920);
    const bg = ctx.createLinearGradient(0, 0, 950, 1920);
    bg.addColorStop(0, '#103449');
    bg.addColorStop(.33, ink);
    bg.addColorStop(.77, '#122d42');
    bg.addColorStop(1, '#081421');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.textBaseline = 'middle';
    function text(value: string, x: number, y: number, size: number, color: string, max: number,
      align: CanvasTextAlign = 'left', weight = 700) {
      ctx.textAlign = align;
      ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(value, x, y, max);
    }

    const title = [event, p.round].filter(Boolean).join('  ');
    text(p.competition, 52, 109, 40, aqua, 504);
    text(title, 49, p.competition ? 189 : 152, 72, white, 502, 'left', 850);
    if (art.flag && p.person) ctx.drawImage(art.flag, 53, 238, 62, 46);
    text(p.person, art.flag ? 135 : 52, 261, 45, white, art.flag ? 420 : 501);
    const state = s.summary ? (s.average ? labels.avg : labels.best) :
      s.done ? labels.result : s.running ? labels.solving : labels.ready;
    text(state, 607, 112, 34, accent, 209);
    const n = s.cells.length;
    const sequence = n === 1 ? (p.result?.attempt ? 'S' + p.result.attempt : '') : (index + 1) + ' / ' + n;
    text(s.summary ? p.format : sequence, 1028, 112, 34, muted, 180, 'right');
    text(s.value, 1029, 224, 147, s.done ? mint : white, 433, 'right', 800);
    if (s.plus) text('+2', 603, 300, 32, gold, 75);
    ctx.fillStyle = '#ffffff24';
    ctx.fillRect(572, 94, 2, 182);

    // Default to full bleed. Zooming out preserves a wider view of the table.
    const top = 334, height = n === 1 && !cues[index].length && !p.rank ? 1270 : 980;
    const dims = orientedDimensions(w, h, clip.rotation);
    const fill = Math.max(1080 / dims.width, height / dims.height);
    const scale = Math.min(fill, 1.62 * Math.min(1080 / dims.width, height / dims.height)) * clip.zoom;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, 1080, height);
    ctx.clip();
    function footage(k: number, x: number, y: number) {
      ctx.save();
      ctx.translate(540 + Math.max(0, dims.width * k - 1080) * (.5 - x),
        top + height / 2 + Math.max(0, dims.height * k - height) * (.5 - y));
      ctx.rotate(clip.rotation * Math.PI / 180);
      ctx.drawImage(image, -w * k / 2, -h * k / 2, w * k, h * k);
      ctx.restore();
    }
    if (scale < fill) {
      ctx.save();
      ctx.globalAlpha = .32;
      ctx.filter = 'blur(' + 26 * ctx.canvas.width / 1080 + 'px)';
      footage(fill * 1.15, clip.x, clip.y);
      ctx.restore();
    }
    footage(scale, clip.x, clip.y);
    ctx.restore();
    const { start, stop } = bounds(clip, false);
    ctx.fillStyle = accent;
    const progress = s.done ? 1 : s.running ? (time - start) / (stop - start) : 0;
    ctx.fillRect(0, top - 8, 1080 * progress, 8);

    if (n > 1) {
      const pitch = 994 / n;
      s.cells.forEach((value, i) => {
        const active = !s.summary && i === index;
        const x = 43 + pitch * i;
        ctx.beginPath();
        ctx.roundRect(x + 5, 1355, pitch - 10, 148, 18);
        ctx.fillStyle = active ? accent : '#ffffff10';
        ctx.fill();
        text('S' + (i + 1), x + pitch / 2, 1397, 31, active ? ink : muted, pitch - 24, 'center');
        text(value, x + pitch / 2, 1457, 52, active ? ink : value.startsWith('(') ? muted : white, pitch - 28, 'center', 800);
      });
    }
    const stats = n === 1 ? [] : [[labels.best, s.best]];
    if (s.prediction) stats.push(['BPA', s.prediction[0]], ['WPA', s.prediction[1]]);
    if (s.complete && p.rank) stats.push([labels.rank, '#' + p.rank]);
    if (s.average) stats.push([labels.avg, s.average]);
    stats.forEach(([key, value], i) => {
      const x = 52 + 333 * i;
      text(key, x, 1579, 34, muted, 97);
      text(value, x + 108, 1579, 51, key === labels.rank ? gold : mint, 192);
    });
    if (n === 1 && s.complete && p.rank) text(labels.rank + '  #' + p.rank, 540, 1500, 62, gold, 860, 'center');
    if (cues[index].length && s.running) {
      ctx.save();
      const size = n === 1 ? 295 : 234;
      const y = n === 1 ? 1330 : 1610;
      const model = cube?.capture(time, size);
      if (model) ctx.drawImage(model, 28, y, size, size);
      const left = model ? size + 38 : 30;
      ctx.translate(left, y);
      paintCaption(ctx, cues[index], time, 1050 - left, size,
        { ...initialCaptionStyle, font: 'system-ui', y: .5, size: n === 1 ? 207 : 242, stroke: 0, highlight: gold });
      ctx.restore();
    } else if (s.done && totals[index] && !p.note) {
      text(totals[index], 540, 1716, 44, aqua, 940, 'center');
    } else if (p.note) {
      text(p.note, 540, n === 1 && height === 980 && !s.done ? 1480 : 1716, 44, white, 952, 'center', 500);
    }
    ctx.restore();
  };
}
