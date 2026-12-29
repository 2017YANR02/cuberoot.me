'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Check, MoveHorizontal, X } from 'lucide-react';
import { RecognitionFigure } from './RecognitionFigure';
import { tr } from './messages';
import type { RecognizeSet } from './recognize-sets';
import { crossColorToCubeRotation, inverseScramble, type PllCaseInstance } from './scramble-generator';
import styles from './RecognizeTrainer.module.css';

const clamp = (angle: number) => Math.max(-180, Math.min(180, angle));
const orbitKeys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];

/** Both cases share the question's orientation and a temporary camera offset. */
export function RecognitionReview({ recog, instance, guess }: {
  recog: RecognizeSet; instance: PllCaseInstance; guess: string;
}) {
  const paired = guess !== '-' && guess !== instance.name;
  const label = recog.answerLabel ?? recog.label;
  const drag = useRef<{ id: number; x: number; start: number; scale: number } | null>(null);
  const frame = useRef(0);
  const [angle, setAngle] = useState(0);

  const restore = () => {
    drag.current = null;
    cancelAnimationFrame(frame.current);
    if (!angle || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setAngle(0);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const left = Math.max(0, 1 - Math.max(0, now - start) / 220);
      setAngle(angle * left ** 3);
      if (left > 0) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const reset = () => {
      drag.current = null;
      cancelAnimationFrame(frame.current);
      setAngle(0);
    };
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('blur', reset);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const release = (event: PointerEvent) => {
    if (event.pointerId === drag.current?.id) restore();
  };
  // VisualCube masks the solved stickers before applying the setup. Undo its
  // initial cross rotation on the mask so the visible layer always stays on top.
  const maskAlg = recog.id === 'pll' ? inverseScramble(crossColorToCubeRotation(instance.crossColor)) : undefined;
  const correct = tr({ zh: '正确答案', en: 'Correct' });
  const chosen = tr({ zh: '你的选择', en: 'Your choice' });
  const help = tr({ zh: '左右拖动，松手复位', en: 'Drag sideways, release to reset' });

  return (
    <div className={styles.caseReview} data-paired={paired || undefined} data-no-timer
      role="slider" tabIndex={0} aria-valuemin={-180} aria-valuemax={180} aria-valuenow={Math.round(angle)}
      aria-label={paired ? `${correct} ${label(instance.name)}, ${chosen} ${label(guess)}` : `${correct} ${label(instance.name)}`}
      aria-description={tr({ zh: '按住左右方向键旋转，松开复位', en: 'Hold the left or right arrow to rotate, release to reset' })}
      onKeyDown={event => {
        if (drag.current || !orbitKeys.includes(event.key)) return;
        event.preventDefault();
        cancelAnimationFrame(frame.current);
        const key = event.key;
        setAngle(a => key === 'Home' ? -180 : key === 'End' ? 180 : clamp(a + (key === 'ArrowLeft' ? -90 : 90)));
      }}
      onKeyUp={event => {
        if (!drag.current && orbitKeys.includes(event.key)) restore();
      }}
      onBlur={() => { if (!drag.current) restore(); }}
      onPointerDown={event => {
        if (event.button !== 0 || drag.current) return;
        event.preventDefault();
        event.stopPropagation();
        cancelAnimationFrame(frame.current);
        const width = event.currentTarget.clientWidth / (paired ? 2 : 1);
        drag.current = { id: event.pointerId, x: event.clientX, start: angle, scale: 240 / width };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const from = drag.current;
        if (from?.id === event.pointerId) setAngle(clamp(from.start + (event.clientX - from.x) * from.scale));
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      {(paired ? [instance.name, guess] : [instance.name]).map((name, index) => {
        const image = recog.image({ ...instance, name }, true);
        return (
          <figure key={name}>
            <figcaption>
              {index === 0 ? <Check className={styles.correct} aria-hidden size={17} /> : <X className={styles.mistakes} aria-hidden size={17} />}
              {index === 0 ? correct : chosen} <strong>{label(name)}</strong>
            </figcaption>
            <div className={styles.image}>
              <RecognitionFigure image={image} alt={label(name)} angle={angle} maskAlg={maskAlg} />
            </div>
          </figure>
        );
      })}
      <span><MoveHorizontal size={16} aria-hidden />{help}</span>
    </div>
  );
}
