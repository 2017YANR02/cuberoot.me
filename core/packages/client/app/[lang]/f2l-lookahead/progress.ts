import { useMemo } from 'react';
import { applySequence, parseMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { useOwnerKey } from '@/lib/auth-store';
import { recordTrainingAttempt, type TrainingAttempt } from '@/lib/training-stats';
import { useTrainingStats } from '@/hooks/useTrainingStats';
import { bottoms, complete, filled, normalizeInput, slots, slotsHome, type State } from '../dev/solvers/xcross-ranking/geometry';
import type { Attempt } from './LessonParts';
import type { Input } from './useCourse';
import type { Topic } from './plans';

export type Checkpoint = Input & Attempt & { budget: number };
type Saved = TrainingAttempt & { checkpoint?: Checkpoint };

export function readAttempt(entry: Saved, topic: Topic) {
  const item = entry.checkpoint;
  if (!item || item.topic !== topic || !bottoms.includes(item.bottom)
    || typeof item.scramble !== 'string' || typeof item.via !== 'string'
    || (item.scramble && !normalizeInput(item.scramble)) || item.via.length > 512
    || (item.slot !== undefined && !slots.some(x => x.name === item.slot))
    || (item.follow !== undefined && !slots.some(x => x.name === item.follow))
    || (topic === 'compare' && item.vote !== 'A' && item.vote !== 'B')
    || (item.rated !== undefined && item.rated !== 'A' && item.rated !== 'B')
    || (item.feel !== undefined && (!Number.isInteger(item.feel) || item.feel < 0 || item.feel > 100))
    || ![0, 1, 2, 3].includes(item.budget)
    || (item.prefix && (typeof item.prefix !== 'string' || !normalizeInput(item.prefix)))) return;
  return item;
}

export function resumeFrom(item: Checkpoint | undefined, start: State) {
  if (!item) return {};
  const prefix = item.prefix && normalizeInput(item.prefix);
  const moves = prefix ? parseMoves(prefix) : [];
  const end = moves.length ? applySequence(start, moves) : start;
  const startSlot = slots.find(x => x.name === item.slot);
  const startNext = slots.find(x => x.name === item.follow);
  if (item.topic === 'relay' && (!complete(end, 0) || slotsHome(start).some(x => !filled(end, x))
    || (startSlot && filled(end, startSlot)) || (startNext && filled(end, startNext)) || startSlot === startNext)) return {};
  const cuts = Array.isArray(item.cuts) && item.cuts.length < slots.length
    && item.cuts.every((n, i, list) => Number.isInteger(n) && n > (list[i - 1] ?? 0) && n < moves.length)
    ? item.cuts : undefined;
  return { prefix: prefix || undefined, startSlot, startNext, cuts };
}

export function useProgress(topic: Topic) {
  const owner = useOwnerKey();
  const lessons = useTrainingStats(`lookahead:${owner}:lessons`);
  const group = `lookahead:${owner}:${topic}`;
  const { stats, unsaved } = useTrainingStats(group);
  const recent = useMemo(() => {
    const seen = new Set<string>();
    return [...stats.recent].reverse().flatMap(entry => {
      const item = readAttempt(entry, topic);
      if (!item) return [];
      const key = questionKey(item);
      if (seen.has(key) || entry.correct !== false) {
        seen.add(key);
        return [];
      }
      seen.add(key);
      return [item];
    });
  }, [stats, topic]);
  function save(learn: boolean, checkpoint: Checkpoint, durationMs: number) {
    if (learn) {
      if (checkpoint.complete) lessons.record(null, undefined, topic);
      return;
    }
    if (checkpoint.correct === undefined && !checkpoint.vote) return;
    const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
    const entry: Saved = { id, at: Date.now(), correct: checkpoint.correct ?? null, checkpoint, durationMs };
    recordTrainingAttempt(group, entry);
  }
  return { group, stats, unsaved: unsaved || lessons.unsaved, save, recent, completed: lessons.stats.recent.map(s => s.id) };
}

export function questionKey(item: Checkpoint) {
  const { topic, scramble, bottom, via, slot, follow, prefix, budget } = item;
  return JSON.stringify([topic, scramble, bottom, via, slot, follow, prefix, topic === 'relay' ? budget : null]);
}
