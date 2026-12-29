'use client';
import '@/lib/practice-ui';
import type { ComponentProps } from 'react';
import Trainer from '@cuberoot/timer-ui/practice/RecognizeTrainer';
import { useTrainingHost } from '@/lib/training-host';
import { useTimerSearchParams } from '@/lib/timer-practice-url-adapter';
import { timerTrainingExitHref } from '@/lib/timer-training-location';

type Props = Omit<ComponentProps<typeof Trainer>, 'completionHref'>;

// Standalone recognition pages are static and do not read the timer query.
function TimerRecognition(props: Props) {
  const search = useTimerSearchParams();
  return <Trainer {...props} completionHref={timerTrainingExitHref('/timer', search)} />;
}

export default function RecognizeTrainer(props: Props) {
  return useTrainingHost() ? <TimerRecognition {...props} /> : <Trainer {...props} />;
}
