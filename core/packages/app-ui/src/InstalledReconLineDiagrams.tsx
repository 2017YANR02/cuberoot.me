import type { ComponentProps } from 'react';
import { ReconLineDiagramProvider } from '@cuberoot/timer-ui/recon/line-diagrams';
import { VisualCube, type VisualCubeProps } from '@cuberoot/timer-ui/recon/visual-cube';
import { useReconstructHost } from '@cuberoot/timer-ui/reconstruct/ReconstructHost';
import { mobileApiUrl } from './data/api-url';

function InstalledVisualCube(props: VisualCubeProps) {
  const { localize } = useReconstructHost();
  return <VisualCube {...props} local language={localize({ en: 'en', zh: 'zh' })} apiUrl={mobileApiUrl} />;
}

export default function InstalledReconLineDiagrams(props: Omit<ComponentProps<typeof ReconLineDiagramProvider>, 'host'>) {
  const { localize } = useReconstructHost();
  return <ReconLineDiagramProvider {...props} host={{ VisualCube: InstalledVisualCube, tr: localize }} />;
}
