'use client';

import {
  timerManualEntryCopy,
  type EventId,
  type Solve,
} from '@cuberoot/shared/timer';
import { TimerManualEntryModal } from '@cuberoot/timer-ui';

import { useLang } from '@/i18n/tr';

import { makeManualSolve, type ManualEntrySlot } from '../_lib/manual-entry';

interface Props {
  event: EventId;
  currentScramble: string;
  slot: ManualEntrySlot;
  competition?: boolean;
  onClose: () => void;
  onSubmit: (solve: Solve) => void;
}

export default function ManualEntryModal({ event, currentScramble, slot, competition, onClose, onSubmit }: Props) {
  const language = useLang();
  return (
    <TimerManualEntryModal
      currentScramble={currentScramble}
      fixedScramble={competition}
      commentMaxLength={competition ? 500 : undefined}
      event={event}
      labels={timerManualEntryCopy(language)}
      onClose={onClose}
      onSubmit={(value) => onSubmit(makeManualSolve(value, slot, currentScramble))}
    />
  );
}
