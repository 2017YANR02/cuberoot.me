import type { ComponentProps } from 'react';
import { SolveRange as SharedSolveRange } from '@cuberoot/timer-ui/video/review';
import { useT } from '@/hooks/useT';

export function SolveRange(props: Omit<ComponentProps<typeof SharedSolveRange>, 't'>) {
  return <SharedSolveRange {...props} t={useT()} />;
}
