import { framing, framingKey } from '@/lib/video-tools/round/framing';
import { scanFilm } from '@/lib/video-tools/round/scan-film';
import { useCallback, useEffect, type Dispatch, type SetStateAction } from 'react';
import { currentSync, type TurnAlignment } from '@/lib/video-tools/round/manual-timing';
import { bounds, type Clip, type Project } from '@/lib/video-tools/round/project';

function pending(clip: Clip) {
  const plan = clip.replay?.manual;
  if (!plan) return false;
  const { start, stop, ready, score } = bounds(clip, false);
  return ready && !!score?.raw && !currentSync(plan, start, stop, framingKey(clip));
}

// Scan one solve at a time. Replacements, score edits and navigation abort
// the old decoder. A late result must never overwrite another clip or draft.
export function useTurnSync(clips: Clip[], active: boolean, setProject: Dispatch<SetStateAction<Project>>,
  setSaved: (saved: boolean) => void) {
  const clip = active ? clips.find(pending) : undefined;
  const finish = useCallback((alignment?: TurnAlignment) => {
    const replay = clip?.replay;
    const manual = replay?.manual;
    if (!clip || !replay || !manual) return;
    const { start, stop } = bounds(clip, false);
    const next = { ...clip, replay: { ...replay, manual: { ...manual, sync: { start, stop, view: framingKey(clip), alignment } } } };
    setProject(p => p.clips.includes(clip) ? { ...p, clips: p.clips.map(c => c === clip ? next : c) } : p);
    setSaved(false);
  }, [clip, setProject, setSaved]);

  useEffect(() => {
    const plan = clip?.replay?.manual;
    if (!clip || !plan) return;
    const { start, stop } = bounds(clip, false);
    const controller = new AbortController();
    const { signal } = controller;
    // Let a score entry settle before seeking through the recording.
    const timer = setTimeout(async () => {
      const { file, duration } = clip.source;
      const result = await scanFilm({ kind: 'turns', plan, file, duration, view: framing(clip), start, stop }, signal)
        .catch(() => undefined);
      if (!signal.aborted) finish(result);
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [clip, finish]);
  return { syncing: clip ? clips.indexOf(clip) : -1, skip: () => finish() };
}
