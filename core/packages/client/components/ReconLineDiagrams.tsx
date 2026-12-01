'use client';
import type { ReactNode } from 'react';
import { VisualCube } from './VisualCube';
import { tr } from '@/i18n/tr';
import { useReconLineDiagrams as useSharedDiagrams } from '@cuberoot/timer-ui/recon/line-diagrams';
const host = { VisualCube, tr };
export function useReconLineDiagrams(scramble: string, text: string, enabled = true) {
  return useSharedDiagrams(scramble, text, enabled, host);
}
export function ReconLineDiagramProvider({ scramble, text, enabled, children }: {
  scramble: string; text: string; enabled: boolean;
  children: (diagramAt: (line: number) => ReactNode, caseHrefAt: (line: number, colors: string) => string | undefined) => ReactNode;
}) {
  const { diagramAt, f2lLinks, libraryLinks } = useReconLineDiagrams(scramble, text, enabled);
  return children(diagramAt, (line, key) => f2lLinks.get(line)?.get(key) ?? libraryLinks.get(line)?.get(key));
}
