'use client';

import { createContext, useContext, type ComponentProps, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, Video } from '@app-foundation/icons/lucide';
import { ClearButton } from '@/components/ClearButton';
import { ScramblePreview2D } from '@/components/ScramblePreview2D';
import { translateFtoFaceConvention } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import { tokenizeMoves } from '@cuberoot/shared/alg-notation';
import { eventToCubeSize } from '@cuberoot/shared/cube-unfolded-svg';
import { parseFtoEifAlgorithm } from '@cuberoot/shared/fto-notation';
import { parsePyraAlgorithm } from '@cuberoot/shared/pyra-notation';
import { parseSkewbAlgorithm } from '@cuberoot/shared/skewb-notation';
import { parseSq1Algorithm } from '@cuberoot/shared/sq1-notation';
import { VideoEventPicker } from '../video-recon/VideoEventPicker';
import { ReviewStartButton } from '@cuberoot/timer-ui/video/review';
import { useT } from '@/hooks/useT';
import type { VideoReconHandoff } from '../video-recon/VideoReconClient';
import FrameVideoWorkspace from './FrameCountPage';

export const ReviewHeaderSlot = createContext<HTMLElement | null>(null);

// Some diagram renderers silently skip unknown moves. Don't show a partial
// or solved state while the user is still typing a scramble.
function previewScramble({ event, ftoNotation }: ComponentProps<typeof VideoEventPicker>, input: string) {
  const text = input.trim();
  if (!text || text.length > 12000) return '';
  const size = eventToCubeSize(event);
  if (size) {
    const { moves, junk } = tokenizeMoves(text);
    if (junk.length || !moves.length || moves.length > 2048) return '';
    const tokens: string[] = [];
    for (const { family, amount, layer, kind } of moves) {
      if (kind === 'slice' || ![1, 2].includes(Math.abs(amount))) return '';
      if (layer && (!family.endsWith('w') || !(Number(layer) >= 2 && Number(layer) <= size))) return '';
      const face = kind === 'wide' && family.length === 1 ? family.toUpperCase() + 'w' : family;
      tokens.push((layer ?? '') + face + (Math.abs(amount) === 2 ? '2' : amount < 0 ? "'" : ''));
    }
    return tokens.join(' ');
  }
  if (event === 'fto') {
    if (parseFtoEifAlgorithm(text).invalid.length) return '';
    return ftoNotation === 'lowcubes' ? translateFtoFaceConvention(text, 'simulator') : text;
  }
  if (event === 'pyram' && parsePyraAlgorithm(text).invalid.length ||
      event === 'skewb' && parseSkewbAlgorithm(text).invalid.length ||
      event === 'sq1' && parseSq1Algorithm(text).invalid.length ||
      event === 'minx' && !text.split(/\s+/).every(move => /^(?:[RD](?:\+\+?|--?)|U2?'?)$/.test(move))) return '';
  return text;
}

export default function FrameReviewSetup({ active, file, initial, onReplace, onBegin, picker, scramble, solveSeconds, onScrambleChange, onRecord, onClose, children, manual, reviewingExisting }: {
  active: boolean;
  file: File;
  initial?: VideoReconHandoff;
  onReplace: (file: File) => void;
  onBegin: (input: VideoReconHandoff) => void;
  picker: ComponentProps<typeof VideoEventPicker>;
  scramble: string;
  solveSeconds?: number;
  onScrambleChange?: (value: string) => void;
  onRecord?: () => void;
  onClose: () => void;
  children?: ReactNode;
  manual?: boolean;
  reviewingExisting?: boolean;
}) {
  const t = useT();
  const header = useContext(ReviewHeaderSlot);
  const preview = previewScramble(picker, scramble);
  const singleSolve = !manual && picker.event !== '333mbf';
  return <>
    {active && header && createPortal(
      <ClearButton variant="standalone" ariaLabel={t('关闭', 'Close')} onClick={onClose} />, header)}
    <FrameVideoWorkspace active={active} cutting={false} onReconstruct={onBegin}
      review={{ file, initial, manual, autoRange: singleSolve,
        cubeOrder: singleSolve ? eventToCubeSize(picker.event) ?? 0 : 0,
        scramble: preview, solveSeconds, inlineTimeline: reviewingExisting, onReplace, sidebar: controls => (
        <aside className="fc-solve-col fc-review-controls fc-panel" data-site-surface="panel">
          <div className="video-recon-page">
            {!reviewingExisting && <VideoEventPicker {...picker} />}
            {onScrambleChange ? (
              <label className="video-recon-field">
                {t('打乱（选填）', 'Scramble (optional)')}
                <textarea className="fc-review-scramble" dir="ltr" rows={5} spellCheck={false} autoComplete="off" autoCapitalize="none"
                  value={scramble} onChange={event => onScrambleChange(event.currentTarget.value)} />
              </label>
            ) : scramble.trim() && (
              <div className="fc-review-scramble-text" dir="ltr">{scramble}</div>
            )}
            {preview && <div className="fc-scramble-net">
              <ScramblePreview2D event={picker.event} scramble={preview} size={136} enlargeable />
            </div>}
            {manual
              ? <button type="button" className="btn-primary" disabled={controls.disabled} onClick={controls.onBegin}>
                  {t('编辑字幕', 'Edit captions')}
                </button>
              : <ReviewStartButton onBegin={controls.onBegin} disabled={controls.disabled} t={t} />}
            {(onRecord || controls.trimmed) && <div className="video-recon-actions">
              {onRecord && <button type="button" className="btn-secondary" onClick={onRecord}>
                <Video size={16} aria-hidden />{t('录制视频', 'Record video')}
              </button>}
              {controls.trimmed && <button type="button" className="btn-secondary" aria-label={t('重置区间', 'Reset range')}
                disabled={controls.disabled} onClick={controls.resetRange}>
                <RotateCcw size={16} aria-hidden />
              </button>}
            </div>}
            {children}
          </div>
        </aside>
      ) }} />
  </>;
}
