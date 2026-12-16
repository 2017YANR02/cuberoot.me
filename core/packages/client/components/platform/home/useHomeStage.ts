import { useEffect, useRef, useState } from 'react';
import { type AssessmentStage, type MeasuredStage } from '@cuberoot/shared/timer/stage-assessment';
import { accountLearningStage, selectAccountStage } from '@/lib/platform-stage-preference';
import { asAssessmentStage, readStageAssessment, resolveStageSource, type AccountStage } from '@/lib/platform-stage-assessment';
import { persistItem } from '@/lib/safe-storage';
import { readTimerStage } from '@/lib/platform-timer-stage';

const importedGuestKey = 'cuberoot-platform-stage-assessment:v1:guest-imported';
const guestChoiceKey = 'cuberoot:platform:guest-stage:v1';

// Bind a guest choice to the last test so a new test can set the stage again.
function guestChoice(local?: MeasuredStage): AccountStage | undefined {
  try {
    const choice = JSON.parse(localStorage.getItem(guestChoiceKey) ?? 'null');
    const stage = asAssessmentStage(choice?.stage);
    if (stage && choice.measuredAt === local?.measuredAt) return { stage, assessment: local };
  } catch { /* An unavailable preference never hides the last score. */ }
}

function guestAssessmentForImport() {
  const guest = readStageAssessment('guest');
  try {
    if (guest?.measuredAt === localStorage.getItem(importedGuestKey)) return;
  } catch { /* Import remains available without the marker. */ }
  return guest;
}

export function useHomeStage(owner: string, signedIn: boolean, enabled = true) {
  const [data, setData] = useState<{
    owner: string;
    account?: AccountStage;
    local?: MeasuredStage;
    reference?: AssessmentStage | null;
    promoted?: AssessmentStage;
    saving?: boolean;
    saveFailed?: boolean;
  }>();
  const write = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!enabled) {
      // A later return must finish loading the current account before edits.
      setData(undefined);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    const local = readStageAssessment(owner);
    const guest = signedIn ? guestAssessmentForImport() : undefined;
    const latest = guest && (!local || guest.measuredAt > local.measuredAt) ? guest : local;
    async function load() {
      let account = signedIn ? undefined : guestChoice(local);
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
      const syncing = signedIn && latest && (!account?.assessment || latest.measuredAt > account.assessment.measuredAt);
      setData({ owner, account, local: latest, reference, promoted, saving: !!syncing });
      if (syncing && latest) {
        try {
          account = await accountLearningStage(AbortSignal.any([signal, AbortSignal.timeout(5000)]), latest.stage, false, latest);
        } catch { /* Retry synchronization on the next visit. */ }
        if (signal.aborted) return;
        setData({ owner, account, local: latest, promoted });
      }
      if (guest && account?.assessment && account.assessment.measuredAt >= guest.measuredAt) {
        persistItem(importedGuestKey, guest.measuredAt);
      }
    }
    void load();
    return () => {
      controller.abort();
      write.current?.abort();
      write.current = null;
    };
  }, [owner, signedIn, enabled]);
  const current = enabled && data?.owner === owner ? data : undefined;
  const resolved = resolveStageSource(current?.account, current?.local, current?.reference);
  useEffect(() => {
    if (!current) return;
    try {
      if (resolved.source !== 'untested') sessionStorage.setItem(`cuberoot-stage-baseline:${owner}`, resolved.stage);
      else sessionStorage.removeItem(`cuberoot-stage-baseline:${owner}`);
    } catch { /* Promotion can still use the latest device record. */ }
  }, [current, owner, resolved.source, resolved.stage]);

  async function selectStage(stage: AssessmentStage) {
    if (!current || current.saving || write.current) return false;
    const controller = new AbortController();
    write.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
    setData({ ...current, saving: true, saveFailed: false });
    try {
      let account: AccountStage;
      if (signedIn) {
        // A previously failed offline assessment upload must finish first, or
        // its next retry could immediately overwrite this explicit choice.
        const local = current.local;
        if (local && (!current.account?.assessment || local.measuredAt > current.account.assessment.measuredAt)) {
          await accountLearningStage(signal, local.stage, false, local);
        }
        account = await selectAccountStage(signal, stage);
        if (account.stage !== stage) throw new Error('Stage selection not saved');
      } else {
        if (!persistItem(guestChoiceKey, JSON.stringify({ stage, measuredAt: current.local?.measuredAt }))) {
          throw new Error('Unable to store stage');
        }
        account = { stage, assessment: current.local };
      }
      if (controller.signal.aborted) return false;
      setData({ owner, account, local: current.local });
      return true;
    } catch {
      if (!controller.signal.aborted) setData({ ...current, saving: false, saveFailed: true });
      return false;
    } finally {
      if (write.current === controller) write.current = null;
    }
  }

  return { loading: !current, ...resolved, promoted: current?.promoted, selectStage,
    saving: !!current?.saving, saveFailed: current?.saveFailed };
}
