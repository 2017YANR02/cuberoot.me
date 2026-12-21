import { useEffect, useRef, useState } from 'react';
import { type AssessmentStage, type MeasuredStage } from '@cuberoot/shared/timer/stage-assessment';
import { accountLearningStage, selectAccountStage } from '@/lib/platform-stage-preference';
import { asAssessmentStage, readStageAssessment, resolveStageSource, type AccountStage } from '@/lib/platform-stage-assessment';
import { getOwnerKey } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';

const guestChoiceKey = 'cuberoot:platform:guest-stage:v1';
const accountChoiceKey = (owner: string) => 'cuberoot:platform:manual-stage:v1:' + owner;

// Bind a guest choice to the last test so a new test can set the stage again.
export function guestChoice(local?: MeasuredStage): AccountStage | undefined {
  return readChoice(guestChoiceKey, local);
}

function readChoice(key: string, local?: MeasuredStage): AccountStage | undefined {
  try {
    const choice = JSON.parse(localStorage.getItem(key) ?? 'null');
    const stage = asAssessmentStage(choice?.stage);
    if (stage && choice.measuredAt === local?.measuredAt) return { stage, assessment: local };
  } catch { /* An unavailable preference never hides the last score. */ }
}

export function useHomeStage(owner: string, signedIn: boolean, enabled = true) {
  const [data, setData] = useState<{
    owner: string;
    account?: AccountStage;
    local?: MeasuredStage;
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
    async function load() {
      let account = signedIn ? undefined : guestChoice(local);
      if (signedIn) {
        try { account = await accountLearningStage(AbortSignal.any([signal, AbortSignal.timeout(5000)])); }
        catch { /* Preserve access to local results during an API outage. */ }
        // A confirmed manual choice supersedes this offline result, but never a newer test.
        if (local && (!account?.assessment || local.measuredAt > account.assessment.measuredAt)) {
          const choice = readChoice(accountChoiceKey(owner), local);
          if (choice) account = { stage: asAssessmentStage(account?.stage) ?? choice.stage, assessment: local };
        }
      }
      if (signal.aborted) return;
      let promoted: AssessmentStage | undefined;
      try {
        const notice = JSON.parse(sessionStorage.getItem('cuberoot-stage-assessment-promotion') ?? 'null');
        if (notice?.owner === owner && notice.measuredAt === local?.measuredAt) {
          promoted = local?.stage;
          sessionStorage.removeItem('cuberoot-stage-assessment-promotion');
        }
      } catch { /* The stage still updates when session storage is unavailable. */ }
      setData({ owner, account, local, promoted });
    }
    void load();
    return () => {
      controller.abort();
      write.current?.abort();
      write.current = null;
    };
  }, [owner, signedIn, enabled]);
  const current = enabled && data?.owner === owner ? data : undefined;
  // Visiting the home must not import guest results or upload an offline measurement.
  const remote = current?.account;
  const newer = current?.local && (!remote?.assessment || current.local.measuredAt > remote.assessment.measuredAt);
  const resolved = resolveStageSource(newer ? undefined : remote, current?.local);
  useEffect(() => {
    if (!current) return;
    try {
      if (resolved.source !== 'untested') sessionStorage.setItem(`cuberoot-stage-baseline:${owner}`, resolved.stage);
      else sessionStorage.removeItem(`cuberoot-stage-baseline:${owner}`);
    } catch { /* Promotion can still use the latest device record. */ }
  }, [current, owner, resolved.source, resolved.stage]);

  async function selectStage(stage: AssessmentStage) {
    if (!current || current.saving || write.current || (getOwnerKey() || 'guest') !== owner) return false;
    const controller = new AbortController();
    write.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
    setData({ ...current, saving: true, saveFailed: false });
    try {
      let account: AccountStage;
      if (signedIn) {
        account = await selectAccountStage(signal, stage);
        if (account.stage !== stage) throw new Error('Stage selection not saved');
      } else {
        if (!persistItem(guestChoiceKey, JSON.stringify({ stage, measuredAt: current.local?.measuredAt }))) {
          throw new Error('Unable to store stage');
        }
        account = { stage, assessment: current.local };
      }
      if (controller.signal.aborted || (getOwnerKey() || 'guest') !== owner) return false;
      if (signedIn && current.local && (!account.assessment || current.local.measuredAt > account.assessment.measuredAt)) {
        persistItem(accountChoiceKey(owner), JSON.stringify({ stage, measuredAt: current.local.measuredAt }));
        account = { stage, assessment: current.local };
      }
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
