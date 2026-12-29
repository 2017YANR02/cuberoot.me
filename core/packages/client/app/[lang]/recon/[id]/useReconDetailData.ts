'use client';

import { useEffect, useRef, useState } from 'react';
import { getRecon } from '@/lib/recon-api';

type ReconSolve = Awaited<ReturnType<typeof getRecon>>;

/** This page's ISR seed is a first paint, not proof of freshness. */
export function useReconDetailData(id: string, initialSolve?: ReconSolve, viewerId?: string | number) {
  const [scope, setScope] = useState({ id, viewerId });
  const [solve, setSolve] = useState<ReconSolve | null>(initialSolve ?? null);
  const [loading, setLoading] = useState(!initialSolve);
  const [error, setError] = useState<string | null>(null);
  const alternativesRevision = useRef(0);
  useEffect(() => {
    if (!id) return;
    let active = true;
    let requestVersion = 0;
    let hasSolve = !!initialSolve && String(initialSolve.id) === id;
    setScope({ id, viewerId });
    setSolve(hasSolve ? initialSolve! : null);
    setLoading(!hasSolve);
    setError(null);
    const refresh = async () => {
      const version = ++requestVersion;
      const revision = alternativesRevision.current;
      try {
        const fresh = await getRecon(Number(id));
        if (!active || version !== requestVersion) return;
        hasSolve = true;
        const changed = revision !== alternativesRevision.current;
        setSolve(current => changed && current && current.id === fresh.id
          ? { ...fresh, alternatives: current.alternatives }
          : fresh);
        setError(null);
      } catch (err) {
        if (!active || version !== requestVersion) return;
        const status = (err as { status?: number }).status;
        // Keep useful content on a transient outage, but never retain a solve
        // that the API now says is private or deleted.
        if (!hasSolve || status === 401 || status === 403 || status === 404) {
          hasSolve = false;
          setSolve(null);
          setError((err as Error).message);
        }
      } finally {
        if (active && version === requestVersion) setLoading(false);
      }
    };
    void refresh();
    const onFocus = () => { void refresh(); };
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
    };
  }, [id, initialSolve, viewerId]);

  // A focus refresh started before the delete may still contain the deleted row.
  const setAlternatives = (alternatives: NonNullable<ReconSolve['alternatives']>) => {
    if (!solve || String(solve.id) !== id) return;
    setSolve(current => current?.id === solve.id ? { ...current, alternatives } : current);
    alternativesRevision.current++;
  };

  // Effects run after paint. Never expose the previous viewer's data during that render.
  if (scope.id !== id || scope.viewerId !== viewerId) {
    return { solve: null, loading: true, error: null, setAlternatives };
  }
  return { solve, loading, error, setAlternatives };
}
