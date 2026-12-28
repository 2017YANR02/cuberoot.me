import type { CaptionCube } from '../caption-cube';
import { buildCaptionHeader } from '../../recon-stats';
import { tr } from '@/i18n/tr';
import { eventDisplayName } from '../../wca-events';
import { orientedDimensions } from '../orientation';
import { initialCaptionStyle, paintCaption, prepareCaptions } from '../recon-captions';
import { bounds, scoreboard, type Project } from './project';

// Snapshot the classic site palette. The editor itself follows the device,
// while a saved film should look the same on a different device or theme.
export function filmTheme() {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => css.getPropertyValue('--' + name).trim() || fallback;
  const paper = token('classic-light-background', '#fafafa');
  const ink = token('classic-light-foreground', '#171717');
  const mix = (percent: number) => 'color-mix(in srgb, ' + ink + ' ' + percent + '%, ' + paper + ')';
  return { paper, ink, muted: mix(62), rule: mix(15), accent: token('classic-light-accent', '#c15f3c'),
    sans: token('font-sans', 'system-ui'), mono: token('font-mono', 'monospace'), serif: token('font-serif', 'serif') };
}
export type Artwork = ReturnType<typeof filmTheme> & { flag?: HTMLImageElement; logo?: HTMLImageElement; zh: boolean };

export async function prepareArtwork(art: Artwork, { person, signature, logo }: Project): Promise<Artwork> {
  const mark = logo ? new Image() : undefined;
  if (mark && logo) mark.src = logo;
  await Promise.allSettled([
    document.fonts.load('500 52px ' + art.mono, '0123456789DNF'),
    document.fonts.load('500 42px ' + art.sans, 'S1'),
    document.fonts.load('600 42px ' + art.sans, 'S1'),
    document.fonts.load('600 76px ' + art.serif, person + (signature || 'CubeRoot')),
    mark?.decode(),
  ]);
  return { ...art, logo: mark?.naturalWidth ? mark : undefined };
}

export function makePainter(p: Project, art: Artwork) {
  const { paper, ink, muted, rule, accent, sans, mono, serif } = art;
  const event = eventDisplayName(p.event, art.zh);
  const cues = p.clips.map(c => prepareCaptions(c.captions ?? []));
  const totals = p.clips.map((clip, i) => clip.captions?.length
    ? buildCaptionHeader(clip.captions.map(c => c.text).join('\n'), bounds(clip, i === p.clips.length - 1).score?.raw ?? 0, '3x3') : '');
  const labels = {
    best: tr({ zh: '最佳', en: 'BEST' }), rank: tr({ zh: '名次', en: 'RANK' }),
    avg: tr({ zh: '平均', en: 'AVG' }), ready: tr({ zh: '准备', en: 'READY' }),
    solving: tr({ zh: '还原中', en: 'SOLVING' }), result: tr({ zh: '单次', en: 'RESULT' }),
  };
  return (ctx: CanvasRenderingContext2D, image: HTMLVideoElement | HTMLCanvasElement | OffscreenCanvas, index: number, time: number, cube?: CaptionCube, cover = false) => {
    const clip = p.clips[index];
    const s = cover ? scoreboard(p, p.clips.length - 1, Infinity) : scoreboard(p, index, time);
    const w = 'videoWidth' in image ? image.videoWidth : image.width;
    const h = 'videoHeight' in image ? image.videoHeight : image.height;
    if (!w || !h) return;
    ctx.save();
    ctx.scale(ctx.canvas.width / 1080, ctx.canvas.height / 1920);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.textBaseline = 'middle';
    function text(value: string, x: number, y: number, size: number, color: string, max: number,
      align: CanvasTextAlign = 'left', face = sans, weight = 500) {
      ctx.textAlign = align;
      ctx.font = weight + ' ' + size + 'px ' + face;
      ctx.fillStyle = color;
      ctx.fillText(value, x, y, max);
    }

    const n = s.cells.length;
    const title = [event, p.round].filter(Boolean).join('  ');
    text(p.competition || (p.person ? title : ''), 56, 87, 41, muted, 684);
    if (art.logo) {
      const k = Math.min(250 / art.logo.width, 72 / art.logo.height);
      const width = art.logo.width * k, height = art.logo.height * k;
      ctx.drawImage(art.logo, 1024 - width, 86 - height / 2, width, height);
    } else text(p.signature?.trim() || 'CubeRoot', 1024, 86, 48, accent, 250, 'right', serif, 600);
    const flag = art.flag && p.person;
    if (art.flag && flag) ctx.drawImage(art.flag, 57, 166, 72, 54);
    const left = flag ? 155 : 54;
    text(p.person || title, left, 194, 86, ink, (p.person && p.competition ? 666 : 1024) - left, 'left', serif, 600);
    if (p.person && p.competition) text(title, 1024, 197, 49, ink, 332, 'right', sans, 600);

    const dims = orientedDimensions(w, h, clip.rotation);
    // Give a landscape single the same crop budget as a full round. Spend
    // the remaining height on the clock instead of blurred duplicate footage.
    const single = n === 1 && (cover || !cues[index].length);
    const top = 292, height = single ? Math.min(1150, Math.max(926, Math.floor(1080 * 1.62 * dims.height / dims.width))) : 926;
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
    const base = top + height;
    ctx.fillStyle = accent;
    const progress = s.done ? 1 : s.running ? (time - start) / (stop - start) : 0;
    if (!cover) ctx.fillRect(0, base - 9, 1080 * progress, 9);
    const state = s.summary ? (s.average ? labels.avg : labels.best) :
      s.done ? labels.result : s.running ? labels.solving : labels.ready;
    const sequence = s.summary ? p.format : n > 1 || p.result?.attempt ? 'S' + (p.result?.attempt ?? index + 1) : '';
    const label = [sequence, state, s.plus ? '+2' : ''].filter(Boolean).join('  ');
    if (single) {
      const center = (base + 1730) / 2;
      const rank = s.complete && p.rank ? '    ' + labels.rank + '  #' + p.rank : '';
      text(label + rank, 540, center - 96, 45, accent, 934, 'center', sans, 600);
      text(s.value, 540, center + 50, 204, s.done ? accent : ink, 946, 'center', mono);
    } else {
      text(label, 59, base + 73, 40, accent, 500, 'left', sans, 600);
      text(s.value, 48, base + 186, 156, s.done ? accent : ink, 542, 'left', mono);
    }

    const stats = n > 1 ? [[labels.best, s.best]] : [];
    if (s.prediction) stats.push(['BPA', s.prediction[0]], ['WPA', s.prediction[1]]);
    if (!single && s.complete && p.rank) stats.push([labels.rank, '#' + p.rank]);
    if (s.average && !s.summary) stats.push([labels.avg, s.average]);
    stats.forEach(([key, value], i) => {
      const y = base + 149 + (i - (stats.length - 1) / 2) * 75;
      text(key, 638, y, 37, muted, 117);
      text(value, 1022, y, 57, ink, 251, 'right', mono);
    });
    if (n > 1) {
      const pitch = 990 / n;
      s.cells.forEach((value, i) => {
        const active = !s.summary && i === index;
        const x = 45 + pitch * i;
        ctx.fillStyle = active ? accent : rule;
        ctx.fillRect(x + 10, base + 303, pitch - 20, active ? 8 : 4);
        text('S' + (i + 1), x + pitch / 2, base + 354, 31, active ? accent : muted, pitch - 20, 'center', mono);
        text(value, x + pitch / 2, base + 418, 54, active ? accent : value.startsWith('(') ? muted : ink, pitch - 16, 'center', mono);
      });
    }
    if (!cover && cues[index].length && s.running) {
      ctx.save();
      const size = n === 1 ? 295 : 204;
      const y = n === 1 ? 1510 : 1688;
      const model = cube?.capture(time, size);
      if (model) ctx.drawImage(model, 28, y, size, size);
      const left = model ? size + 38 : 30;
      ctx.translate(left, y);
      paintCaption(ctx, cues[index], time, 1050 - left, size,
        { ...initialCaptionStyle, font: sans, foreground: ink, y: .5, size: n === 1 ? 207 : 260, stroke: 0, highlight: accent });
      ctx.restore();
    } else if (!cover && s.done && totals[index] && !p.note) {
      text(totals[index], 540, 1776, 44, muted, 940, 'center');
    } else if (p.note) {
      text(p.note, 540, 1776, 44, ink, 952, 'center');
    }
    ctx.restore();
  };
}
