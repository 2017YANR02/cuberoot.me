import { useEffect, useState } from 'react';
import type { ReconSolve } from '@cuberoot/shared/types';
import { useReconViewerRevision } from '@/lib/recon-cache';

// Start the record request alongside the video tool chunk. A response only
// belongs to the viewer and record that requested it.
export function useRunTarget(id?: number) {
  const revision = useReconViewerRevision();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ id: number; revision: number; attempt: number; solve?: ReconSolve }>();
  useEffect(() => {
    if (!id) return;
    let active = true;
    const request = { id, revision, attempt };
    void import('@/lib/recon-api').then(async ({ getRecon }) => {
      if (!active) return;
      const solve = await getRecon(id);
      if (active) setResult(solve.id === id ? { ...request, solve } : request);
    }).catch(() => { if (active) setResult(request); });
    return () => { active = false; };
  }, [id, revision, attempt]);
  const current = result && result.id === id && result.revision === revision && result.attempt === attempt ? result : undefined;
  return { id, revision, solve: current?.solve, failed: !!current && !current.solve, retry: () => setAttempt(n => n + 1) };
}
