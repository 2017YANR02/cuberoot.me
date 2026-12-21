'use client';

import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import type { Question } from '@cuberoot/shared/speed-training';
import type { AlgPlayerHandle } from '@/components/AlgPlayer';
import AlgPlaybackControls from '@/components/AlgPlayer/AlgPlaybackControls';
import { QuestionDiagram } from './QuestionDiagram';

type Props = {
  q: Question;
  moves: string;
  alg: string;
  flat: boolean;
  step: number;
  onStepChange: (step: number) => void;
  stepMarkers?: number[];
  moveDurationMs: number;
};

/** Reuse the worksheet renderer, /sim mask, exercise move log and playback
 * controls. The input sequence remains the only source of the live state. */
const DiagramPlayer = forwardRef<AlgPlayerHandle, Props>(function DiagramPlayer({
  q, moves, alg, flat, step, onStepChange, stepMarkers, moveDurationMs,
}, ref) {
  const [camera, setCamera] = useState<{ x: number; y: number }>();
  const [playing, setPlaying] = useState(() => !!alg && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const turns = alg ? alg.split(' ') : [];
  const count = turns.length;
  const progress = alg ? turns.slice(0, step).join(' ') : moves;
  function seek(value: number) {
    setPlaying(false);
    onStepChange(Math.max(0, Math.min(count, value)));
  }
  useImperativeHandle(ref, () => ({
    seekStep: seek, getPlayer: () => null,
    setSceneRotation: setCamera, resetView: () => setCamera(undefined),
  }));
  useEffect(() => {
    if (!playing || step >= count) return;
    const timer = window.setTimeout(() => {
      onStepChange(step + 1);
      if (step + 1 === count) setPlaying(false);
    }, moveDurationMs);
    return () => window.clearTimeout(timer);
  }, [playing, step, count, onStepChange, moveDurationMs]);

  return <div className="sc-diagram">
    <div className="sc-diagram-frame">
      <div className="sc-static">
        <QuestionDiagram q={q} size={354} setup={progress ? q.setup + ' ' + progress : q.setup}
          camera={camera} flat={flat} />
      </div>
    </div>
    {count > 0 && <AlgPlaybackControls step={step} count={count} stepMarkers={stepMarkers}
      playing={playing && step < count} onScrub={seek}
      onStepBack={() => seek(step - 1)} onStepForward={() => seek(step + 1)}
      onTogglePlay={() => {
        if (step >= count) { onStepChange(0); setPlaying(true); }
        else setPlaying(!playing);
      }} />}
  </div>;
});

export default DiagramPlayer;
