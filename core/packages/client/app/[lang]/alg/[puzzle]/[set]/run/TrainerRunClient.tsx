'use client';
import '@/lib/practice-ui';
import { getSettings, updateSettings } from '@/app/[lang]/timer/_lib/settings';
import dynamic from 'next/dynamic';
import { useEffect, useMemo } from 'react';
import { useTrainingSearchParams, useTrainingParams as useParams } from '@/lib/training-host';
import { TimerState, useTrainerStore } from '@/lib/trainer-store';
import { StandardTrainer, type EvidenceInput } from '@cuberoot/timer-ui/practice/StandardTrainer';
import { ensureDoubleZbllOffline } from '@/lib/double-zbll';
import '@/app/[lang]/alg/alg.css';
import '@/app/[lang]/alg/_trainer/trainer.css';
import AlgCaseMetaModal from '@/components/AlgCaseMetaModal';
import AlgPdfButton from '@/components/AlgPdfButton';
import { linkedReplayPractice, returnToTrainingReplay } from '@/lib/replay-training-session';
import { assistantOwner } from '@/lib/assistant-conversations';
import { useAuthUser } from '@/lib/auth-store';
import { WebTimerDevices, useTimerDeviceInput } from '@/app/[lang]/timer/_shared/WebTimerDevices';
import SmartCubeRow from '@/app/[lang]/alg/_trainer/SmartCubeRow';
import { ReplayPracticeCube } from '@/components/ReplayPracticeCube';
import TrainerLiveCube from '@/app/[lang]/alg/_trainer/TrainerLiveCube';
import { useTrainerCube } from '@/app/[lang]/alg/_trainer/useTrainerCube';
import { trainerSheetFromCases } from '@/lib/alg_pdf/from_trainer';
import {
  createTrainingEvidenceEventId,
  parseTrainingAssignmentDestination,
  startTrainingEvidenceOutbox,
  submitTrainingEvidence,
} from '@/lib/training-evidence';
const GoalTrainer = dynamic(() => import('@/components/ReplayGoalTrainer'), {ssr:false});

export default function TrainerRunClient() {
  const query = useTrainingSearchParams();
  const {set} = useParams<{set:string}>();
  const owner = assistantOwner(useAuthUser());
  const caseId = Number(query?.get('cases'));
  const token = query?.get('replayPractice') ?? null;
  const session = useMemo(()=>linkedReplayPractice(token,owner,set,caseId),[token,owner,set,caseId]);
  const assignment = !!parseTrainingAssignmentDestination(query?.toString() ?? '');
  if (session?.drill) return <GoalTrainer key={session.id} owner={owner} set={set} caseId={caseId} session={{...session,drill:session.drill}}/>;
  return <WebTimerDevices><StandardTrainer key={owner}
    getSettings={getSettings} updateSettings={updateSettings}
    useTrainerCube={useTrainerCube} useTimerDeviceInput={useTimerDeviceInput}
    TrainerLiveCube={TrainerLiveCube} SmartCubeRow={SmartCubeRow} AlgCaseMetaModal={AlgCaseMetaModal}
    ensureDoubleZbllOffline={ensureDoubleZbllOffline} assignment={assignment} useEvidence={useEvidence}
    replayOrigin={session} ReplayPracticeCube={ReplayPracticeCube} returnToTrainingReplay={returnToTrainingReplay}
    PdfButton={TrainerPdfButton} /></WebTimerDevices>;
}

function TrainerPdfButton({ options, title }: { options: Parameters<typeof trainerSheetFromCases>[0]; title: string }) {
  return <AlgPdfButton build={() => trainerSheetFromCases(options)} title={title} />;
}

function useEvidence({ puzzle, setSlug, sessionId }: EvidenceInput) {
  const search = useTrainingSearchParams()?.toString() ?? '';
  const destination = useMemo(() => parseTrainingAssignmentDestination(search), [search]);
  useEffect(() => startTrainingEvidenceOutbox(destination), [destination]);

  useEffect(() => {
    if (!puzzle || !destination) return;
    // Devices and quick key releases can already be idle by the next render.
    // Observe the store write that appends the solve, before React batches it away.
    return useTrainerStore.subscribe((current, previous) => {
      if (current.puzzle !== puzzle || current.set !== sessionId
        || previous.timerState !== TimerState.RUNNING || current.timerState !== TimerState.STOPPING
        || current.solves.length !== previous.solves.length + 1) return;
      const solve = current.solves.at(-1);
      if (!solve || solve.bottomKey || solve.i !== previous.solves.length || !Number.isFinite(solve.ms)) return;
      submitTrainingEvidence(destination, {
        schemaVersion: 1,
        source: 'alg-trainer',
        sourceEventId: createTrainingEvidenceEventId('alg-trainer'),
        occurredAt: new Date().toISOString(),
        activity: 'algorithm_attempt',
        durationMs: Math.min(86_400_000, Math.max(0, Math.round(solve.ms))),
        metrics: { success: solve.penalty !== 'DNF' },
        payloadVersion: 1,
        payload: {
          puzzle,
          set: setSlug,
          caseKey: solve.caseKey,
          mode: current.mode,
        },
      });
    });
  }, [destination, puzzle, sessionId, setSlug]);
}
