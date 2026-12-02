import { SegmentTime } from '@cuberoot/timer-ui';
import { useT } from '@/hooks/useT';
import type { useCompetitionTimerControls } from './useCompetitionTimerControls';

export function CompetitionTimerFace({ display, mode, disabled, controls, onStart, onStop }: {
  display: string;
  mode: 'waiting' | 'solve' | 'finished';
  disabled: boolean;
  controls: ReturnType<typeof useCompetitionTimerControls>;
  onStart: () => void;
  onStop: () => void;
}) {
  const t = useT();
  const readout = <output aria-label={t('内置计时', 'Built-in timer')} aria-live="off" data-ready={mode === 'waiting' && controls.ready || undefined}><SegmentTime text={display} /></output>;
  if (mode === 'finished') return readout;
  // The release that starts the timer can also dispatch a click on this button.
  if (mode === 'solve') return <button type="button" className="competition-timer-hotzone" disabled={disabled} data-competition-timer-control
    aria-label={t('点击计时数字停表', 'Tap the time to stop')}
    onPointerDown={event => { if (event.button === 0) onStop(); }}
    onClick={event => { if (event.detail === 0) onStop(); }}>{readout}</button>;
  return <button type="button" className="competition-timer-hotzone" disabled={disabled} data-competition-timer-control
    aria-label={t('长按计时区准备起表', 'Hold the timer to get ready')}
    onPointerDown={event => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      controls.beginHold();
    }} onPointerUp={() => { controls.releaseHold(); }} onContextMenu={event => event.preventDefault()}
    onPointerCancel={controls.cancelHold} onLostPointerCapture={controls.cancelHold}
    onClick={event => { if (event.detail === 0) onStart(); }}>{readout}</button>;
}
