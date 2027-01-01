import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useT } from '@/hooks/useT';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { EMPTY } from '@/lib/video-recon/multi/geometry';
import type { CubePreview } from '@/lib/video-recon/multi/types';
import { drawPuzzleFrame } from './drawPuzzleFrame';

export default function CubeProgressPreview({ order, sample, comparison, referenceState, frameDecoration }: {
  order: number; sample: CubePreview; comparison?: boolean; referenceState?: string; frameDecoration?: ReactNode;
}) {
  const t = useT();
  const puzzle = useMemo(() => cubeGeometry(order), [order]);
  const original = useRef<HTMLCanvasElement>(null), model = useRef<HTMLCanvasElement>(null);
  const reference = useRef<HTMLCanvasElement>(null);
  const compareStates = referenceState?.length === puzzle.slots.length && /^[0-5]+$/.test(referenceState);
  useEffect(() => {
    const a = original.current?.getContext('2d'), b = model.current?.getContext('2d');
    if (!a || !b) return;
    const { pose, angle = 0, pitch = 1 } = sample;
    const size = a.canvas.width;
    a.clearRect(0, 0, size, size);
    b.clearRect(0, 0, size, size);
    if (sample.rgb.length !== 160 * 160 * 4 || sample.state.length !== puzzle.slots.length ||
        !/^[A-Za-z0-9+/]+$/.test(sample.rgb) || !/^[0-5-]+$/.test(sample.state)) return;
    const image = a.createImageData(160, 160), rgb = atob(sample.rgb);
    for (let i = 0, j = 0; i < rgb.length;) {
      image.data[j++] = rgb.charCodeAt(i++);
      image.data[j++] = rgb.charCodeAt(i++);
      image.data[j++] = rgb.charCodeAt(i++);
      image.data[j++] = 255;
    }
    a.putImageData(image, 0, 0);
    a.drawImage(a.canvas, 0, 0, 160, 160, 0, 0, size, size);
    const state = Uint8Array.from(sample.state, x => x === '-' ? EMPTY : Number(x));
    const turn = puzzle.turns.find(v => v.token === sample.token);
    const current = { state, turn: turn ?? puzzle.turns[0] };
    const fraction = turn ? angle / turn.spins[0].radians : 0;
    drawPuzzleFrame(a, puzzle, current, {
      ...pose, x: size * pose.x, y: size * pose.y, scale: size * pose.scale,
    }, fraction, true, pitch);
    const centered = { ...pose, x: size / 2, y: size / 2, scale: size / 5.6 };
    // A comparison shows both endpoints after completing the move.
    // Keep the actual intermediate angle only on the original image.
    drawPuzzleFrame(b, puzzle, current, centered, compareStates ? 0 : fraction, false, pitch);
    const c = reference.current?.getContext('2d');
    if (c && compareStates && referenceState) drawPuzzleFrame(c, puzzle,
      { ...current, state: Uint8Array.from(referenceState, Number) }, centered, 0, false, pitch);
  }, [sample, puzzle, referenceState, compareStates]);
  const stamp = Math.floor(sample.time / 60) + ':' + (sample.time % 60).toFixed(2).padStart(5, '0');
  const checkingMove = sample.candidate ?? (sample.frame != null);
  return <div className="video-review-preview" data-compare={compareStates || undefined}>
    <figure>
      <div className="video-recon-player-frame">
        <canvas ref={original} width={480} height={480} aria-label={t('原片与跟踪网格', 'Video with tracked grid')} />
        {frameDecoration}
      </div>
      <figcaption>{sample.frame != null && t('第 ' + sample.frame + ' 帧 ', 'Frame ' + sample.frame + ' ')}{stamp}</figcaption>
    </figure>
    <figure>
      <canvas ref={model} width={480} height={480} aria-label={t('正在核对的魔方状态', 'Provisional cube state')} />
      <figcaption>{compareStates ? t('按识别结果走完这步', 'After detected move') :
        comparison ? t('识别出的状态', 'Detected state') :
        !checkingMove ? t('可见格子', 'Visible stickers') :
        sample.reverse ? t('从结尾往回核对', 'Checking from the end') : t('从起手往后核对', 'Checking from the start')}</figcaption>
    </figure>
    {compareStates && <figure>
      <canvas ref={reference} width={480} height={480} aria-label={t('人工复盘的魔方状态', 'Reference cube state')} />
      <figcaption>{t('按人工复盘走完这步', 'After reference move')}</figcaption>
    </figure>}
  </div>;
}

