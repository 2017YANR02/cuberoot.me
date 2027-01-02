import type { FilmCube } from './cube';
import { computeTps } from '@cuberoot/timer-ui/recon/caption-time';
import { buildCaptionHeader, computeStm } from '../../recon-stats';
import { tr } from '@/i18n/tr';
import { eventDisplayName } from '../../wca-events';
import { filmScale } from './framing';
import { orientedDimensions } from '../orientation';
import { initialCaptionStyle, paintCaption, prepareCaptions } from '../recon-captions';
import { filmCues, filmInset, filmLayout } from './simulation';
import { bounds, scoreboard, type Project } from './project';

// Snapshot the classic site palette. The editor itself follows the device,
// while a saved film should look the same on a different device or theme.
export function filmTheme(material: HTMLElement) {
  const glass = getComputedStyle(material);
  const filter = glass.getPropertyValue('--af-glass-frost').trim();
  const tint = glass.getPropertyValue('--site-frost-tint').trim();
  const edge = glass.getPropertyValue('--lg-edge').trim();
  const css = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => css.getPropertyValue('--' + name).trim() || fallback;
  const paper = token('classic-light-background', '#fafafa');
  const ink = token('classic-light-foreground', '#171717');
  const mix = (percent: number) => 'color-mix(in srgb, ' + ink + ' ' + percent + '%, ' + paper + ')';
  return { paper, ink, filter, tint, edge, muted: mix(62), rule: mix(15), accent: token('classic-light-accent', '#c15f3c'),
    sans: token('font-sans', 'system-ui'), mono: token('font-mono', 'monospace'), serif: token('font-serif', 'serif') };
}
export type Artwork = ReturnType<typeof filmTheme> & { flag?: HTMLImageElement; logo?: HTMLImageElement; zh: boolean };

export async function prepareArtwork(art: Artwork, { person, signature, logo }: Project): Promise<Artwork> {
  const src = logo || (!signature?.trim() && '/brand/CubeRoot-mark.png');
  const mark = src ? new Image() : undefined;
  if (mark && src) mark.src = src;
  await Promise.allSettled([
    document.fonts.load('500 52px ' + art.mono, '0123456789DNF'),
    document.fonts.load('500 42px ' + art.sans, 'S1'),
    document.fonts.load('600 42px ' + art.sans, 'S1'),
    document.fonts.load('600 76px ' + art.serif, person + (signature ?? '')),
    mark?.decode(),
  ]);
  return { ...art, logo: mark?.naturalWidth ? mark : undefined };
}

export function makePainter(p: Project, art: Artwork) {
  const { paper, ink, muted, rule, accent, sans, mono, serif } = art;
  const layout = filmLayout(p);
  const event = eventDisplayName(p.event, art.zh);
  const cues = p.clips.map(c => prepareCaptions(filmCues(c)));
  const totals = cues.map((lines, i) => lines.length
    ? buildCaptionHeader(lines.map(c => c.text).join('\n'), bounds(p.clips[i], false).score?.raw ?? 0, p.event) : '');
  const metrics = cues.map((lines, i) => {
    const stm = computeStm(lines.map(line => line.text).join('\n'), p.event);
    const raw = bounds(p.clips[i], false).score?.raw ?? 0;
    const tps = computeTps(stm, raw);
    return [stm + ' STM', tps ? tps.toFixed(2) + ' TPS' : ''].filter(Boolean).join('     ');
  });
  const labels = {
    best: tr({ zh: '最佳', en: 'BEST' }), rank: tr({ zh: '名次', en: 'RANK' }),
    avg: tr({ zh: '平均', en: 'AVG' }), ready: tr({ zh: '准备', en: 'READY' }),
    solving: tr({ zh: '还原中', en: 'SOLVING' }), result: tr({ zh: '单次', en: 'RESULT' }),
  };
  // Mirror the aligned video edges into the two portrait bands. Blur a small
  // reusable sample so the export never filters a full-resolution frame.
  let frost: CanvasRenderingContext2D | null | undefined;
  function glass(ctx: CanvasRenderingContext2D, top: number, height: number, bottom: number) {
    if (frost === undefined) {
      const sample = document.createElement('canvas');
      // Apply Glisse's CSS filter at a fixed logical width for preview and export.
      sample.width = 360;
      sample.height = Math.round(height * sample.width / layout.width);
      frost = sample.getContext('2d');
      if (frost && 'filter' in frost) frost.filter = art.filter;
    }
    if (!frost || !art.tint || !art.filter || !('filter' in frost)) return;
    const { canvas } = frost;
    const scale = ctx.canvas.height / layout.height;
    frost.clearRect(0, 0, canvas.width, canvas.height);
    frost.drawImage(ctx.canvas, 0, top * scale, ctx.canvas.width, height * scale, 0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(1, -1);
    const base = top + height;
    const rows = canvas.height / height;
    const band = (sourceY: number, y: number, size: number) => {
      ctx.drawImage(canvas, 0, sourceY, canvas.width, size * rows, 0, y, 1080, size);
      ctx.fillStyle = art.tint;
      ctx.fillRect(0, y, 1080, size);
      if (art.edge) {
        const rim = .5 * layout.width / canvas.width;
        ctx.fillStyle = art.edge;
        ctx.fillRect(0, y, 1080, rim);
        ctx.fillRect(0, y + size - rim, 1080, rim);
      }
    };
    band(0, -top, top);
    band(canvas.height - bottom * rows, -base - bottom, bottom);
    ctx.restore();
  }
  // While dragging over a paused preview, reuse the bare table before any overlays.
  let still: { table: FilmCube; time: number; frame: HTMLCanvasElement } | undefined;
  return (ctx: CanvasRenderingContext2D, image: HTMLVideoElement | HTMLCanvasElement | OffscreenCanvas, index: number, time: number, cube?: FilmCube, cover = false, moving?: Project['inset']) => {
    const clip = p.clips[index];
    const s = cover ? scoreboard(p, p.clips.length - 1, Infinity) : scoreboard(p, index, time);
    const w = 'videoWidth' in image ? image.videoWidth : image.width;
    const h = 'videoHeight' in image ? image.videoHeight : image.height;
    if (!w || !h) return;
    ctx.save();
    ctx.scale(ctx.canvas.width / layout.width, ctx.canvas.height / layout.height);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, layout.width, layout.height);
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
    const table = cube && 'drawTable' in cube ? cube : undefined;
    const dims = orientedDimensions(w, h, clip.rotation);
    const { start, stop } = bounds(clip, false);
    const progress = s.done ? 1 : s.running ? (time - start) / (stop - start) : 0;
    const state = s.summary ? (s.average ? labels.avg : labels.best) :
      s.done ? labels.result : s.running ? labels.solving : labels.ready;
    const sequence = s.summary ? p.format : n > 1 || p.result?.attempt ? 'S' + (p.result?.attempt ?? index + 1) : '';
    const label = [sequence, state, s.plus ? '+2' : ''].filter(Boolean).join('  ');
    const rank = s.complete && p.rank ? '  #' + p.rank : '';
    const cue = s.running && !cover ? table?.caption(time) : undefined;
    const signature = p.signature?.trim() ?? '';
    const logoWidth = art.logo ? Math.min(250, 72 * art.logo.width / art.logo.height) : 0;
    function credit(right: number, center: number) {
      if (art.logo) {
        const height = logoWidth * art.logo.height / art.logo.width;
        ctx.drawImage(art.logo, right - logoWidth, center - height / 2, logoWidth, height);
      } else text(signature, right, center, 48, accent, 250, 'right', serif, 600);
    }
    // Keep the live inset on the same 1080 × 608 crop used for alignment.
    function live(top: number, height: number) {
      const { fill, scale } = filmScale(dims.width, dims.height, height, clip.zoom * (table?.zoom ?? 1));
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, top, 1080, height);
      ctx.clip();
      function footage(k: number, x: number, y: number) {
        ctx.save();
        ctx.translate(540 + Math.max(0, dims.width * k - 1080) * (.5 - x),
          top + height / 2 + Math.max(0, dims.height * k - height) * (.5 - y));
        ctx.rotate(clip.rotation * Math.PI / 180);
        ctx.scale(clip.flipH ? -1 : 1, clip.flipV ? -1 : 1);
        ctx.drawImage(image, -w * k / 2, -h * k / 2, w * k, h * k);
        ctx.restore();
      }
      if (scale < fill) {
        ctx.save();
        ctx.globalAlpha = .32;
        ctx.filter = 'blur(' + 26 * ctx.getTransform().a + 'px)';
        footage(fill * 1.15, clip.x, clip.y);
        ctx.restore();
      }
      footage(scale, clip.x, clip.y);
      ctx.restore();
    }
    function moves(center: number, y: number, standby: string) {
      if (cue) {
        const turns = cue.moves;
        const active = turns.findLastIndex(turn => turn.start <= time);
        const first = Math.max(0, Math.min(active - 2, turns.length - 6));
        const group = turns.slice(first, first + 6);
        group.forEach((turn, i) => {
          const current = first + i === active && time <= turn.end + .025;
          text(turn.text, center + 154 * (i - (group.length - 1) / 2), y, current ? 76 : 64, current ? accent : ink, 142, 'center', sans, 600);
        });
      } else {
        const detail = p.note || (s.done && cues[index].length ? metrics[index] : standby);
        text(detail, center, y, 56, ink, 970, 'center', sans, 600);
      }
    }

    if (layout.landscape) {
      const base = layout.tableHeight;
      const inset = filmInset(moving ?? p.inset);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, layout.width, base);
      ctx.clip();
      if (table) {
        const pausedDrag = moving && 'paused' in image && image.paused;
        if (pausedDrag && still?.table === table && still.time === time) {
          ctx.drawImage(still.frame, 0, 0, layout.width, layout.height);
        } else {
          // Preserve the camera scale on both axes and leave room below the G5.
          ctx.save();
          const scale = layout.width / table.tableWidth;
          ctx.translate(layout.width / 2, base);
          ctx.scale(scale, scale);
          ctx.translate(-540, -892);
          table.drawTable(ctx, time);
          ctx.restore();
          still = undefined;
          if (pausedDrag) {
            const frame = document.createElement('canvas');
            frame.width = ctx.canvas.width;
            frame.height = ctx.canvas.height;
            const buffer = frame.getContext('2d');
            if (buffer) {
              buffer.drawImage(ctx.canvas, 0, 0);
              still = { table, time, frame };
            }
          }
        }

        ctx.save();
        ctx.translate(inset.x, inset.y);
        ctx.scale(inset.scale, inset.scale);
        ctx.beginPath();
        ctx.roundRect(-6, -6, 1092, 620, 40);
        ctx.shadowColor = ink;
        ctx.shadowBlur = 18 * ctx.getTransform().a;
        ctx.fillStyle = paper;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.roundRect(0, 0, 1080, 608, 34);
        ctx.clip();
        live(0, 608);
        ctx.restore();
      } else {
        // A mixed round can contain ordinary recordings without a simulation.
        ctx.save();
        ctx.scale(layout.width / 1080, layout.width / 1080);
        live(0, base * 1080 / layout.width);
        ctx.restore();
        const model = !cover && s.running && cube && 'capture' in cube && cube.capture(time, 240);
        if (model) ctx.drawImage(model, 36, 36, 240, 240);
      }
      ctx.restore();
      ctx.font = '600 48px ' + serif;
      const markWidth = logoWidth || Math.min(250, ctx.measureText(signature).width);
      if (markWidth) {
        const markLeft = layout.width - markWidth - 80;
        const overlaps = table && inset.x + inset.width + 16 > markLeft && inset.y < 36 + 86 + 16;
        const leftEdge = overlaps ? 36 : markLeft;
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.roundRect(leftEdge, 36, markWidth + 44, 86, 16);
        ctx.fill();
        credit(leftEdge + markWidth + 22, 79);
      }
      ctx.fillStyle = accent;
      if (!cover) ctx.fillRect(0, base - 7, layout.width * progress, 7);
      const flag = p.person && art.flag;
      if (flag) ctx.drawImage(flag, 44, base + 22, 64, 48);
      const left = flag ? 126 : 44;
      text(p.person || title, left, base + 48, 48, ink, 457 - left, 'left', serif, 600);
      text([p.competition, p.person ? title : ''].filter(Boolean).join('  '), 44, base + 102, 30, muted, 436);
      if (!table && !cover && s.running && cues[index].length) {
        ctx.save();
        ctx.translate(493, base);
        paintCaption(ctx, cues[index], time, 934, 136,
          { ...initialCaptionStyle, font: sans, foreground: ink, y: .5, size: 65, stroke: 0, highlight: accent });
        ctx.restore();
      } else if (n > 1 && (s.summary || !table && !p.note)) {
        const pitch = 920 / n;
        s.cells.forEach((value, i) => text(value, 500 + (i + .5) * pitch, base + 70, 48,
          i === index && !s.summary ? accent : ink, pitch - 14, 'center', mono));
      } else moves(960, base + 70, '');
      text(cue?.name || label + rank, 1876, base + 31, 31, muted, 392, 'right', sans, 600);
      text(s.value, 1876, base + 91, 72, s.done ? accent : ink, 396, 'right', mono);
      ctx.restore();
      return;
    }

    // Give a landscape single the same crop budget as a full round. Spend
    // the remaining height on the clock instead of blurred duplicate footage.
    const single = n === 1 && (cover || !cues[index].length);
    const top = table ? 116 : 292, height = table ? 608 : single ? Math.min(1150, Math.max(926, Math.floor(1080 * 1.62 * dims.height / dims.width))) : 926;
    live(top, height);
    const base = top + height;
    const tableTop = 932;
    if (table) {
      glass(ctx, top, height, tableTop - base);
      const left = p.person && art.flag ? 125 : 44;
      if (p.person && art.flag) ctx.drawImage(art.flag, 44, 34, 64, 48);
      text(p.person || title, left, 58, 53, ink, 370, 'left', serif, 600);
      // A short name leaves more space for long competition and round names.
      // Reserve the full signature/logo width, including a readable gutter.
      const infoLeft = left + Math.min(370, ctx.measureText(p.person || title).width) + 32;
      const infoRight = 1024 - (logoWidth || 250) - 30;
      text([p.competition, p.person ? title : ''].filter(Boolean).join('  '), infoLeft, 59, 32, muted, infoRight - infoLeft);
    } else text(p.competition || (p.person ? title : ''), 56, 87, 41, muted, 684);
    credit(1024, table ? 58 : 86);
    if (!table) {
      const flag = art.flag && p.person;
      if (art.flag && flag) ctx.drawImage(art.flag, 57, 166, 72, 54);
      const left = flag ? 155 : 54;
      text(p.person || title, left, 194, 86, ink, (p.person && p.competition ? 666 : 1024) - left, 'left', serif, 600);
      if (p.person && p.competition) text(title, 1024, 197, 49, ink, 332, 'right', sans, 600);
    }
    ctx.fillStyle = accent;
    if (!cover) ctx.fillRect(0, base - 9, 1080 * progress, 9);
    if (table) {
      text(cue?.name || label + rank, 540, base + 54, 38, ink, 450, 'center', sans, 600);
      text(s.value, 1035, base + 54, 68, ink, 253, 'right', mono);
      moves(540, base + 145, title);
      ctx.translate(0, tableTop);
      table.drawTable(ctx, time);
      ctx.restore();
      return;
    }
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
      const model = cube && 'capture' in cube && cube.capture(time, size);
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
