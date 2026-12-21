import { useEffect, useState } from 'react';
import { getOwnerKey } from '@/lib/auth-store';
import type { AssessmentEvent } from '@/lib/platform-stage-assessment';
import {
  estimatePrefix, estimateTarget, readEstimateChoice, saveStageEstimate, type EstimateChoice, type StageEstimate,
} from '@/lib/platform-stage-estimate';
import { readTimerEvidence, type TimerEvidence } from '@/lib/platform-timer-stage';
import { assessmentDraftCount, assessmentDraftPrefix } from '@/lib/platform-assessment-draft';

type Snapshot = {
  key: string; choice?: EstimateChoice; completed: number; evidence?: TimerEvidence; temporary?: boolean;
};

export function useStageEstimate(owner: string, test: AssessmentEvent | undefined, measuredAt?: string) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const key = owner + ':' + test?.event;
  const current = snapshot?.key === key ? snapshot : undefined;

  useEffect(() => {
    if (!test) return;
    const { event } = test;
    const read = () => {
      const choice = readEstimateChoice(owner, event);
      const completed = assessmentDraftCount(owner, test);
      setSnapshot(last => ({ key, choice, completed, evidence: last?.key === key ? last.evidence : undefined }));
    };
    // A slow timer backup must not hold up the catalog or self-report.
    let request: AbortController | undefined;
    function refreshEvidence() {
      request?.abort();
      request = new AbortController();
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(5000)]);
      void readTimerEvidence(owner, signal, event).then(evidence => {
        if (!signal.aborted) setSnapshot(last => last?.key === key ? { ...last, evidence: evidence ?? undefined } : last);
      }).catch(() => {});
    }
    function onStorage({ key }: StorageEvent) {
      if (!key || key.startsWith('cuberoot-timer.v')) refreshEvidence();
      if (!key || key === estimatePrefix(owner) + event || key === assessmentDraftPrefix(owner) + event) read();
    }
    read();
    refreshEvidence();
    window.addEventListener('storage', onStorage);
    return () => { request?.abort(); window.removeEventListener('storage', onStorage); };
  }, [key, owner, test]);

  const measured = measuredAt ? Date.parse(measuredAt) : 0;
  const choice = current?.choice;
  const active = choice && choice.at > measured ? choice : undefined;
  const estimate = active?.estimate;
  const evidence = current?.evidence;
  const suggestion = evidence && evidence.latestAt > Math.max(measured, choice?.at ?? 0) ? evidence : undefined;
  function change(next?: StageEstimate, previous?: StageEstimate) {
    if (!test || !current || (getOwnerKey() || 'guest') !== owner) return;
    const at = Date.now();
    const saved = saveStageEstimate(owner, test.event, next, previous, at);
    setSnapshot(last => last?.key === key
      ? { ...last, choice: { at, estimate: next, previous }, temporary: !saved } : last);
  }
  return {
    estimate, completed: current?.completed ?? 0, temporary: current?.temporary,
    target: test && estimate && 'ms' in estimate ? estimateTarget(test.event, estimate.ms) : undefined,
    change, undo: () => change(active?.previous), dismiss: () => change(estimate, active?.previous),
    suggestion, accept: () => {
      if (suggestion) change({ kind: 'recent', ms: suggestion.medianMs, count: suggestion.count }, estimate);
    },
  };
}
