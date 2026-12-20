import { useMemo } from 'react';
import { parseMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { complete, normalizeInput, position, type Bottom } from '../dev/solvers/xcross-ranking/geometry';
import { readProposal } from '../dev/solvers/xcross-ranking/bridge';
import { inspect } from '../dev/solvers/xcross-ranking/planner';
import { useLesson } from '../dev/solvers/xcross-ranking/useLesson';
import { byHand, example, type Course, type Topic } from './plans';

export type Input = { topic: Topic; scramble: string; bottom: Bottom; via: string };

export function useCourse({ topic, scramble, bottom, via }: Input, retry: number) {
  const pos = useMemo(() => {
    const normalized = normalizeInput(scramble);
    return normalized ? position(normalized, bottom) : undefined;
  }, [scramble, bottom]);
  const personal = useMemo(() => {
    if (!pos || !via) return;
    const parsed = readProposal(pos, via, 1);
    if (!('error' in parsed)) return inspect(pos.start, parseMoves(parsed.via), []);
  }, [pos, via]);
  const invalid = scramble && !pos ? 'scramble' : via && !personal ? 'via' : undefined;
  const compare = topic === 'compare' && pos && !complete(pos.start, 0);
  const solve = pos && !invalid && (!personal || compare);
  const { contents, progress, options, error } = useLesson(undefined, solve ? pos.scramble : '', bottom,
    compare ? 1 : 0, retry, 0, '', true);
  const course = useMemo((): Course | undefined => {
    if (invalid) return;
    if (!pos) return example(topic);
    if (solve && !contents && !error) return;
    const lesson = contents?.lesson;
    const cross = personal ?? lesson?.simpleCross ?? lesson?.guide ?? byHand(pos);
    return {
      pos, cross, personal: !!personal,
      alternatives: personal ? [] : (options?.[0] ?? []).filter(plan => plan !== cross),
      combined: options?.[1] ?? [],
    };
  }, [invalid, pos, topic, solve, contents, error, personal, options]);
  return { course, invalid, slowPath: !!solve && !!error, progress };
}
