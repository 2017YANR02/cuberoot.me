import { useEffect, useState } from 'react';
import { type AssessmentStage, type MeasuredStage } from '@cuberoot/shared/timer/stage-assessment';
import { accountLearningStage } from '@/lib/platform-stage-preference';
import { readStageAssessment, resolveStageSource, type AccountStage } from '@/lib/platform-stage-assessment';
import { persistItem } from '@/lib/safe-storage';
import { readTimerStage } from '@/lib/platform-timer-stage';

const importedGuestKey = 'cuberoot-platform-stage-assessment:v1:guest-imported';

function guestAssessmentForImport() {
  const guest = readStageAssessment('guest');
  try {
    if (guest?.measuredAt === localStorage.getItem(importedGuestKey)) return;
  } catch { /* Import remains available without the marker. */ }
  return guest;
}

export function useHomeStage(owner: string, signedIn: boolean) {
  const [data, setData] = useState<{
    owner: string; account?: AccountStage; local?: MeasuredStage; reference?: AssessmentStage | null; promoted?: AssessmentStage;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const local = readStageAssessment(owner);
    const guest = signedIn ? guestAssessmentForImport() : undefined;
    const latest = guest && (!local || guest.measuredAt > local.measuredAt) ? guest : local;
    async function load() {
      let account: AccountStage | undefined;
      let reference: AssessmentStage | null = null;
      if (signedIn) {
        try { account = await accountLearningStage(AbortSignal.any([signal, AbortSignal.timeout(5000)])); }
        catch { /* Preserve access to local results during an API outage. */ }
      }
      if (signal.aborted) return;
      if (!account?.assessment && !latest && !account?.stage) {
        try { reference = await readTimerStage(owner, AbortSignal.any([signal, AbortSignal.timeout(5000)])); }
        catch { /* The test remains available without the timer backup. */ }
      }
      if (signal.aborted) return;
      let promoted: AssessmentStage | undefined;
      try {
        const notice = JSON.parse(sessionStorage.getItem('cuberoot-stage-assessment-promotion') ?? 'null');
        if (notice?.owner === owner && notice.measuredAt === latest?.measuredAt) {
          promoted = latest?.stage;
          sessionStorage.removeItem('cuberoot-stage-assessment-promotion');
        }
      } catch { /* The stage still updates when session storage is unavailable. */ }
      setData({ owner, account, local: latest, reference, promoted });
      if (signedIn && latest && (!account?.assessment || latest.measuredAt > account.assessment.measuredAt)) {
        try {
          const synced = await accountLearningStage(AbortSignal.any([signal, AbortSignal.timeout(5000)]), latest.stage, false, latest);
          if (signal.aborted) return;
          account = synced;
          setData({ owner, account, local: latest, promoted });
        } catch { /* Retry synchronization on the next visit. */ }
      }
      if (guest && account?.assessment && account.assessment.measuredAt >= guest.measuredAt) {
        persistItem(importedGuestKey, guest.measuredAt);
      }
    }
    void load();
    return () => controller.abort();
  }, [owner, signedIn]);
  const current = data?.owner === owner ? data : undefined;
  const resolved = resolveStageSource(current?.account, current?.local, current?.reference);
  useEffect(() => {
    if (!current) return;
    try {
      if (resolved.source !== 'untested') sessionStorage.setItem(`cuberoot-stage-baseline:${owner}`, resolved.stage);
      else sessionStorage.removeItem(`cuberoot-stage-baseline:${owner}`);
    } catch { /* Promotion can still use the latest device record. */ }
  }, [current, owner, resolved.source, resolved.stage]);
  return { loading: !current, ...resolved, promoted: current?.promoted };
}
