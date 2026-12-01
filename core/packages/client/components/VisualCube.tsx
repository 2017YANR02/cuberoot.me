'use client';
import { VisualCube as SharedVisualCube, type VisualCubeProps } from '@cuberoot/timer-ui/recon/visual-cube';
import { useLang } from '@/i18n/tr';
import { apiUrl } from '@/lib/api-base';
export function VisualCube(props: VisualCubeProps) {
  return <SharedVisualCube {...props} language={useLang()} apiUrl={apiUrl} />;
}
