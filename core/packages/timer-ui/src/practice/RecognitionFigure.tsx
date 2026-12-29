'use client';

import { Axis } from '@cuberoot/visualcube';
import { DEFAULT_SQ1_COLORS, renderSq1ScrambleSvg } from '@cuberoot/puzzle-render-core/sq1-svg';
import { CaseThumb, VisualCube } from './PracticeHost';
import type { RecognizeImage } from './recognize-sets';
import styles from './RecognizeTrainer.module.css';

/** Use the same puzzle, mask and setup in the picker, question and comparison. */
export function RecognitionFigure({ image, alt, size = image.size, angle, maskAlg, lazy }: {
  image: RecognizeImage; alt: string; size?: number; angle?: number; maskAlg?: string; lazy?: boolean;
}) {
  if (image.renderer === 'sq1-pbl') {
    // The two permutation rings are mirrored. Leave room for their corners during rotation.
    const svg = renderSq1ScrambleSvg(image.setup, DEFAULT_SQ1_COLORS, { viewRotation: angle }, false);
    return <span role="img" aria-label={alt} className={`puzzle-art ${styles.sq1Pair}`}
      dangerouslySetInnerHTML={{ __html: svg }} />;
  }
  if (image.renderer === 'sq1-top-layer' && image.sticker) {
    return <CaseThumb puzzle="sq1" set="cs" sticker={image.sticker} alg={image.alg ?? ''}
      setup={image.setup} size={size} local sq1Layer="top" alt={alt} />;
  }
  const orbit = angle !== undefined;
  return <VisualCube setup={image.setup} view={orbit && image.view === 'pll' ? 'iso' : image.view}
    mask={image.mask} size={size} puzzleSize={image.puzzleSize} scheme={image.scheme}
    viewportRotations={orbit ? [[Axis.Y, 30 - angle], [Axis.X, -30]] : undefined}
    projection={maskAlg ? { maskAlg } : undefined} loading={lazy ? 'lazy' : undefined}
    hideGreySides={image.hideGreySides} alt={alt} local />;
}
