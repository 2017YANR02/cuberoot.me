'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { readSpeedAttempt, type SpeedAttempt, type SpeedTrack } from '@cuberoot/shared/teaching';
import { useOwnerKey } from '@/lib/auth-store';
import { useTrainingStats } from '@/hooks/useTrainingStats';
import { recordTrainingAttempt, type TrainingAttempt } from '@/lib/training-stats';
import {
  createTrainingEvidenceEventId, enqueueTrainingEvidence, flushTrainingEvidenceOutbox,
  getTrainingEvidenceOutbox, parseTrainingAssignmentDestination, startTrainingEvidenceOutbox, subscribeTrainingDelivery,
} from '@/lib/training-evidence';
import { LESSONS } from './lessons';

export type Entry = TrainingAttempt & { speedAttempt: SpeedAttempt };
export const independent = (entry: SpeedAttempt) => entry.correct && !entry.hinted;

export function usePracticeLog(track: SpeedTrack, list: string) {
  const query = useSearchParams();
  const org = query.get('trainingOrg');
  const assignment = query.get('trainingAssignment');
  const destination = useMemo(() => parseTrainingAssignmentDestination(new URLSearchParams({
    trainingOrg: org ?? '', trainingAssignment: assignment ?? '',
  })), [org, assignment]);
  const owner = useOwnerKey();
  const subset = useMemo(() => {
    const requested = new Set(list.split(','));
    const selected = LESSONS[track].filter(q => requested.has(q.id));
    return selected.length === LESSONS[track].length ? '' : selected.map(q => q.id).join(',');
  }, [track, list]);
  const group = 'speed:' + owner + ':' + (destination?.assignmentId ?? (subset || 'practice')) + ':' + track;
  const { stats, unsaved } = useTrainingStats(group);
  const recent = useMemo(() => stats.recent.flatMap((item): Entry[] => {
    const attempt = readSpeedAttempt(item.speedAttempt);
    if (!attempt || attempt.speedTrack !== track || !LESSONS[track].some(q => q.id === attempt.questionId)) return [];
    return [{ ...item, speedAttempt: attempt }];
  }), [track, stats.recent]);

  const [delivery, setDelivery] = useState<'ready' | 'queued' | 'failed' | 'sent'>('ready');
  useEffect(() => {
    if (!destination || !owner) return;
    const forTask = (item: ReturnType<typeof getTrainingEvidenceOutbox>[number]) =>
      item.destination.assignmentId === destination.assignmentId
      && item.destination.organizationSlug === destination.organizationSlug && item.ownerKey === owner;
    const waiting = () => getTrainingEvidenceOutbox().some(forTask);
    setDelivery(waiting() ? 'queued' : 'ready');
    const unsubscribe = subscribeTrainingDelivery((item, outcome) => {
      if (!forTask(item)) return;
      const next = outcome === 'failed' ? outcome : waiting() ? 'queued' : 'sent';
      setDelivery(previous => previous === 'failed' ? previous : next);
    });
    const stop = startTrainingEvidenceOutbox(destination);
    return () => { unsubscribe(); stop(); };
  }, [destination, owner]);

  const record = useCallback((attempt: SpeedAttempt, elapsed: number) => {
    const at = Date.now();
    const id = createTrainingEvidenceEventId('predict');
    const success = independent(attempt);
    const durationMs = Math.max(0, Math.min(86_400_000, Math.round(elapsed)));
    recordTrainingAttempt(group, { id, at, correct: success, durationMs, speedAttempt: attempt });
    if (!destination || !owner) return;
    const result = enqueueTrainingEvidence(destination, {
      schemaVersion: 1, source: 'predict', activity: 'prediction', sourceEventId: id,
      occurredAt: new Date(at).toISOString(), durationMs, metrics: { success },
      payloadVersion: 1, payload: attempt,
    }, { ownerKey: owner });
    if (result.status === 'unavailable' || result.status === 'full') {
      setDelivery('failed');
      return;
    }
    setDelivery(previous => previous === 'failed' ? previous : 'queued');
    void flushTrainingEvidenceOutbox().catch(() => setDelivery('failed'));
  }, [destination, group, owner]);

  return { group, record, recent, unsaved, delivery, destination, owner, invalidAssignment: Boolean((org || assignment) && !destination) };
}
