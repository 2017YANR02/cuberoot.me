import { useCallback, useEffect, useRef, useState } from 'react';
import type { FactoryChoice } from '../../factorySelection';
import type { Detent } from '../../maglevDials';
import { TurnSound } from '../../turnSound';
import { orderOf } from './tracks';
import { frameMs, type Pair, type Trial } from './protocol';

export function usePlayback(trials: Pair<Trial>, rate: number, audible?: number) {
  // A and B share one clock. Scrubbing never triggers a synthetic turn.
  const [playing, setPlaying] = useState(false);
  const [frame, setFrame] = useState(0);
  const cursor = useRef(0);
  const last = Math.ceil(Math.max(trials[0].time, trials[1].time) / frameMs);
  const context = useRef<AudioContext | null>(null);
  const voice = useRef<TurnSound | null>(null);
  const soundOrigin = useRef(0);

  const mute = useCallback(() => {
    voice.current?.disconnect();
    voice.current = null;
  }, []);

  // Only allocate audio resources from a user gesture.
  function output(choice: FactoryChoice) {
    if (audible == null || typeof AudioContext === 'undefined') return;
    try {
      const ctx = context.current ??= new AudioContext({ latencyHint: 'interactive' });
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      mute();
      return voice.current = new TurnSound(ctx, orderOf(choice.product.event), choice.legacy, choice.hardware);
    } catch {
      // Restricted audio sessions should never block motion.
      return;
    }
  }

  function click(choice: FactoryChoice, key: Detent, count: number) {
    if (count) output(choice)?.dial.play(key, count);
  }

  function pin(choice: FactoryChoice) {
    output(choice)?.pin();
  }

  function monitor(index: number) {
    mute();
    const sample = trials[index];
    const ms = cursor.current * frameMs;
    if (ms >= sample.time || sample.target == null) return;
    soundOrigin.current = Math.round(sample.at(ms) / sample.response.step) * sample.response.step;
    output(sample.choice);
  }

  const seek = useCallback((to: number) => {
    mute();
    cursor.current = Math.min(last, Math.max(0, Math.round(to)));
    setFrame(cursor.current);
    setPlaying(false);
  }, [last, mute]);

  function play(from = cursor.current) {
    if (!last) return;
    seek(from >= last ? 0 : from);
    if (audible != null) monitor(audible);
    setPlaying(true);
  }

  useEffect(() => {
    if (audible == null) mute();
  }, [audible, mute]);

  useEffect(() => {
    if (!playing) return;
    const start = cursor.current;
    const sample = audible == null ? undefined : trials[audible];
    const origin = soundOrigin.current;
    const target = sample?.target == null ? undefined : sample.target - origin;
    let began: number | undefined;
    let tick = 0;
    let done = !sample?.time || start * frameMs >= sample.time;
    function advance(now: number) {
      began ??= now;
      const at = Math.min(last, start + Math.floor((now - began) * rate / frameMs));
      if (cursor.current !== at) {
        cursor.current = at;
        setFrame(at);
        if (sample && !done && context.current?.state === 'running') {
          done = at * frameMs >= sample.time;
          voice.current?.motion(sample.at(at * frameMs) - origin, target, sample.response.step, done);
        }
      }
      if (at < last) tick = requestAnimationFrame(advance);
      else setPlaying(false);
    }
    function pauseWhenHidden() {
      if (document.hidden) {
        mute();
        setPlaying(false);
      }
    }
    document.addEventListener('visibilitychange', pauseWhenHidden);
    tick = requestAnimationFrame(advance);
    return () => {
      cancelAnimationFrame(tick);
      document.removeEventListener('visibilitychange', pauseWhenHidden);
    };
  }, [playing, rate, trials, audible, last, mute]);

  useEffect(() => () => {
    mute();
    void context.current?.close().catch(() => {});
    context.current = null;
  }, [mute]);

  return { last, frame, ms: frame * frameMs, playing, seek, play, click, pin, monitor };
}
