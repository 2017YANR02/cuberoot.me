import { useCallback, useEffect, useRef, useState } from 'react';
import { queueAudio } from '../audio';
import { score, turnFraction, type Sheet } from './phrase';

type Motion = {
  from: number;
  sample: (index: number, fraction: number) => void;
  settle: (step: number) => void;
};

// Preview and practice share a clock, including the silent reset between loops.
export function usePlayback() {
  const [noAudio, setNoAudio] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const [pass, setPass] = useState(0);
  const frame = useRef(0);
  const silence = useRef<(() => void) | null>(null);
  const settle = useRef<(() => void) | null>(null);
  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    silence.current?.();
    silence.current = null;
    settle.current?.();
    settle.current = null;
    setCursor(-1);
    setPass(0);
  }, []);
  useEffect(() => {
    function onVisibility() { if (document.hidden) stop(); }
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', onVisibility);
      settle.current = null;
      stop();
    };
  }, [stop]);

  function play(sheet: Sheet, speed: number, sound: boolean, chunk: number | null, done?: () => void, motion?: Motion) {
    stop();
    const { events, duration } = score(sheet, speed, chunk, motion?.from);
    let completed = motion?.from ?? 0;
    if (motion) settle.current = () => motion.settle(completed);
    const start = performance.now() + 650;
    setNoAudio(false);
    setPass(1);
    if (sound) silence.current = queueAudio(start, events, () => setNoAudio(true));
    let i = -1;
    let previous = -1;
    let held = -1;
    function tick() {
      const now = performance.now() - start;
      if (now >= duration) { completed = sheet.moves.length; stop(); done?.(); return; }
      while (i + 1 < events.length && events[i + 1].ms <= now) i++;
      const active = i >= 0 && now < events[i].until ? i : -1;
      if (motion && active >= 0 && held !== active) {
        const event = events[active];
        completed = event.index + 1;
        const progress = turnFraction(event, now, speed);
        motion.sample(event.index, progress);
        if (progress === 1) held = active;
      }
      if (active !== previous) {
        previous = active;
        setCursor(active < 0 ? -1 : events[i].index);
        setPass(events[i].pass + Number(active < 0));
      }
      frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
  }

  return { play, stop, noAudio, cursor, pass };
}
