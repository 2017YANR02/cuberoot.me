'use client';

import { createContext, useEffect, useState } from 'react';
import { useAuthUser } from '@/lib/auth-store';
import { listOrganizerApplications, listSupervisedCompetitions } from '@/lib/online-competition-api';
import { listTeachingOrganizations } from '@/lib/teaching-saas-api';

type Role = 'organizer' | 'supervisor' | 'applicant';

export const CompetitionHostAccessContext = createContext<'host' | 'supervisor' | null>(null);

async function checkRole(role: Role): Promise<boolean> {
  if (role === 'organizer') return (await listOrganizerApplications()).eligibleOrganizationIds.length > 0;
  if (role === 'supervisor') return (await listSupervisedCompetitions(true)).competitions.length > 0;
  return (await listTeachingOrganizations()).some(org => org.status === 'active' && ['owner', 'admin'].includes(org.role));
}

export function useCompetitionRole(role: Role | null, scope = '') {
  const user = useAuthUser();
  const [revision, retry] = useState(0);
  const [result, setResult] = useState<{ user: NonNullable<typeof user>; role: Role; allowed: boolean | null; revision: number; scope: string } | null>(null);
  useEffect(() => {
    if (!user || !role) return;
    let active = true;
    const settle = (allowed: boolean | null) => { if (active) setResult({ user, role, allowed, revision, scope }); };
    void checkRole(role).then(settle, () => settle(null));
    return () => { active = false; };
  }, [user, role, revision, scope]);
  const current = user && result?.user === user && result.role === role && result.scope === scope && result.revision === revision ? result : null;
  return { ready: !role || !user || !!current, allowed: current?.allowed ?? false, failed: current?.allowed === null, retry: () => retry(n => n + 1) };
}
