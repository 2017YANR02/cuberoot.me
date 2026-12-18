import { useEffect, useRef, useState, type RefObject } from 'react';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { segmentAtTime, type StageSegment } from './studio-stage-timeline';

// Use the same local clock for the cube, the playhead and the annotations.
// Wait for the corresponding scene to mount before advancing it.
export function useStagePlayback({ segments, cursor, player, enabled, ready, sceneId, localStep, locate }: {
  segments: readonly StageSegment[]; cursor: number; player: RefObject<AlgPlayerHandle | null>;
  enabled: boolean; ready: boolean; sceneId?: string; localStep: number;
  locate: (index: number, time: number) => void;
}) {
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const clock = useRef<{ index: number; time: number; started: boolean } | undefined>(undefined);
  const active = !!clock.current;
  const locateRef = useRef(locate);
  useEffect(() => { locateRef.current = locate; });

  function stop() {
    if (clock.current) {
      player.current?.setAnimationPaused?.(false);
      clock.current = undefined;
      setRunning(false);
    }
  }
  function toggle() {
    if (!enabled || !segments.length) return;
    if (running) {
      const current = clock.current;
      if (current) locateRef.current(current.index, Math.floor(current.time));
      player.current?.setAnimationPaused?.(true);
      setRunning(false);
      return;
    }
    if (!clock.current) {
      const index = segmentAtTime(segments, cursor);
      const start = index < 0 ? segmentAtTime(segments, 0) : index;
      if (start < 0) return;
      const restart = index < 0 || (segments[start].kind === 'move' && !player.current?.seekTurn);
      const time = restart ? segments[start].start : cursor;
      clock.current = { index: start, time, started: false };
      locateRef.current(start, time);
    }
    player.current?.setAnimationPaused?.(false);
    setRunning(true);
  }
  useEffect(() => {
    if (!enabled) { stop(); return; }
    if (!ready || !running) return;
    let frame = 0;
    let last = performance.now();
    let painted = -Infinity;
    const tick = (now: number) => {
      const state = clock.current;
      if (!state) return;
      let segment = segments[state.index];
      if (!segment) { stop(); return; }
      if (sceneId !== segment.sceneId) return;
      state.time += Math.max(0, now - last) * speed;
      last = now;
      // Carry frame overshoot across turns and pauses. Rounding down to a
      // boundary on every tick would make long algorithms run progressively late.
      while (state.time >= segment.end) {
        const next = segmentAtTime(segments, segment.end);
        if (next < 0) {
          clock.current = undefined;
          setRunning(false);
          locateRef.current(segments.length, segment.end);
          return;
        }
        state.index = next;
        state.started = false;
        segment = segments[next];
        if (segment.sceneId !== sceneId) {
          state.time = segment.start;
          locateRef.current(next, segment.start);
          return;
        }
      }
      if (!state.started) {
        if (segment.kind !== 'move') player.current?.seekStep?.(segment.localStep);
        else if (!player.current?.seekTurn) player.current?.playMove?.(segment.localStep);
        state.started = true;
        painted = -Infinity;
      }
      if (segment.kind === 'move') {
        player.current?.seekTurn?.(segment.localStep, (state.time - segment.start) / (segment.end - segment.start));
      }
      if (now - painted >= 48) {
        locateRef.current(state.index, Math.floor(state.time));
        painted = now;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled, ready, running, sceneId, segments, speed, player]);
  useEffect(() => {
    if (!enabled || !ready || active) return;
    const part = segments[segmentAtTime(segments, cursor)];
    if (part?.kind === 'move' && part.sceneId === sceneId && part.localStep === localStep
      && cursor > part.start && player.current?.seekTurn) {
      player.current.seekTurn(localStep, (cursor - part.start) / (part.end - part.start));
    } else player.current?.seekStep?.(localStep);
  }, [enabled, ready, sceneId, localStep, segments, player, active, cursor]);

  return { running, toggle, stop, speed, setSpeed, active };
}
