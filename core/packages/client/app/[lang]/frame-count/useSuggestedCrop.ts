import { useEffect, useEffectEvent, useState } from 'react';
import type { SourceCrop } from '@/lib/video-recon/engine/source-crop';
import type { CropChoice } from '@/lib/video-recon/suggest-crop';

type Result = { url: string; start: number; end: number; order: number; choices: CropChoice[] };

export function useSuggestedCrop(url: string | null, enabled: boolean, order: number, scramble: string,
  range: { start: number; end: number } | undefined, trimmed: boolean) {
  const { start, end } = range ?? { start: 0, end: 0 };
  const [result, setResult] = useState<Result>();
  const [trimming, setTrimming] = useState(false);
  const sameSource = result?.url === url && result.order === order ? result : undefined;
  const choices = sameSource?.start === start && sameSource.end === end ? sameSource.choices : undefined;
  const getScramble = useEffectEvent(() => scramble);
  const locating = enabled && !!url && !!order && !choices && end > start && Number.isFinite(end);
  useEffect(() => {
    if (!locating || !url || trimming) return;
    const controller = new AbortController();
    // Also debounce repeated keyboard adjustments.
    const timer = window.setTimeout(async () => {
      const finish = (choices: CropChoice[]) => setResult({ url, start, end, order, choices });
      const deadline = window.setTimeout(() => {
        if (controller.signal.aborted) return;
        controller.abort();
        finish([]);
      }, 12000);
      try {
        const { suggestCrop } = await import('@/lib/video-recon/suggest-crop');
        controller.signal.throwIfAborted();
        const choices = await suggestCrop(url, start, end, order, getScramble(), controller.signal);
        if (!controller.signal.aborted) finish(choices);
      } catch {
        // Offline or unsupported codec. Manual crop is always available.
        if (!controller.signal.aborted) finish([]);
      } finally { window.clearTimeout(deadline); }
    }, trimmed ? 180 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [url, locating, start, end, order, trimmed, trimming]);

  // Keep the last framing on screen while the new range is pending. Only an
  // exact range match can supply the crop for reconstruction or export.
  const [best, next] = choices ?? (locating ? sameSource?.choices : undefined) ?? [];
  const preview = best && best.count >= 3 && best.score >= 1 && (!next || best.score > next.score * 1.18)
    && best.crop.width * best.crop.height < .95 ? best.crop : undefined;

  function pick(x: number, y: number, aspect: number): SourceCrop {
    let nearest: SourceCrop | undefined;
    let distance = Infinity;
    for (const { crop, centers } of choices ?? []) {
      if (x < crop.x || x > crop.x + crop.width || y < crop.y || y > crop.y + crop.height) continue;
      for (const center of centers) {
        const d = Math.hypot((center.x - x) * aspect, center.y - y);
        if (d < distance) { nearest = crop; distance = d; }
      }
    }
    if (nearest) return nearest;
    // Even a missed detection can be framed with one tap.
    const width = .48 / Math.max(1, aspect), height = .48 * Math.min(1, aspect);
    return { x: Math.max(0, Math.min(1 - width, x - width / 2)),
      y: Math.max(0, Math.min(1 - height, y - height / 2)), width, height };
  }
  return { suggested: choices ? preview : undefined, preview, pick, locating, trimming, setTrimming };
}
