'use client';
import type { ComponentProps } from 'react';
import { VisualCube } from './VisualCube';
import { tr } from '@/i18n/tr';
import { ReconLineDiagramProvider as SharedProvider, useReconLineDiagrams as useSharedDiagrams } from '@cuberoot/timer-ui/recon/line-diagrams';
const host = { VisualCube, tr };
export function useReconLineDiagrams(scramble: string, text: string, enabled = true) {
  return useSharedDiagrams(scramble, text, enabled, host);
}
export function ReconLineDiagramProvider(props: Omit<ComponentProps<typeof SharedProvider>, 'host'>) {
  return <SharedProvider {...props} host={host} />;
}
