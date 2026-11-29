'use client';

import StackmatPadControls, { type StackmatPadHost } from './StackmatPadControls';
import { effectiveStackmatInput, type StackmatDisplaySettings, type StackmatGeneration } from '@cuberoot/shared/timer/stackmat-display';
import { SegmentTime } from '../SegmentTime';
import SpeedStacksDisplayIcon from './SpeedStacksDisplayIcon';
import StackmatTimerArtwork from './StackmatTimerArtwork';
import './timer-readout.css';

/** Shared artwork and contact inputs; the host timer owns time, penalties and precision. */
export function TimerReadout({ text, settings, language, padHost }: {
  text: string;
  settings: StackmatDisplaySettings;
  language: 'en' | 'zh';
  padHost?: StackmatPadHost;
}) {
  const { timerDisplayMode, stackmatSkin } = settings;
  const stackmatInputMode = effectiveStackmatInput(settings);
  if (timerDisplayMode === 'digits') return <SegmentTime text={text} />;
  if (timerDisplayMode.startsWith('stackmat-g')) {
    const generation = Number(timerDisplayMode.slice(-1)) as StackmatGeneration;
    const pads = stackmatInputMode !== 'normal' && padHost;
    return <span className="timer-stackmat-readout timer-g5-readout" role={pads ? undefined : 'img'} aria-label={text}>
      <StackmatTimerArtwork generation={generation} indicator={padHost?.indicator} skin={stackmatSkin} padMode={stackmatInputMode === '2-pad' ? '2-pad' : '4-pad'} displayValue={text} digitColor="var(--stackmat-digit-color, #4d594c)" aria-hidden="true" />
      {padHost && stackmatInputMode !== 'normal' && <StackmatPadControls generation={generation} mode={stackmatInputMode} host={padHost} language={language} />}
    </span>;
  }
  const numeric = /^[\d.:+\-]*$/.test(text);
  return <span className="timer-stackmat-readout" role="img" aria-label={text}>
    <SpeedStacksDisplayIcon displayValue={numeric ? text : ''} digitColor="var(--stackmat-digit-color, #ff172b)" />
    {!numeric && <span className="timer-stackmat-status">{text}</span>}
  </span>;
}
