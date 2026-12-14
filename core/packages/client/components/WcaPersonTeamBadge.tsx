'use client';

import { useCallback, useEffect, useSyncExternalStore, type ComponentProps } from 'react';
import { CubingBrandLabel } from '@/components/CubingBrandLabel';
import { WcaTeamLink } from '@/components/WcaTeamLink';
import { getWcaPersonTeams, requestWcaPersonTeams, subscribeWcaTeams } from '@/lib/wca-team-directory';
import { tr } from '@/i18n/tr';
import './wca-person-team-badge.css';

/** Current, explicitly recorded team affiliation; never inferred from equipment. */
export function WcaPersonTeamBadge({ wcaId, linked = true, teams: suppliedTeams }: {
  wcaId?: string | null;
  linked?: boolean;
  teams?: ComponentProps<typeof WcaTeamLink>['team'][];
}) {
  const id = suppliedTeams ? undefined : wcaId;
  const subscribe = useCallback((listener: () => void) =>
    id ? subscribeWcaTeams(listener, id) : () => {}, [id]);
  const cachedTeams = useSyncExternalStore(subscribe, () => {
    const current = id ? getWcaPersonTeams(id) : undefined;
    // A pending request and a confirmed empty team list both render the empty slot.
    return current?.length ? current : undefined;
  }, () => undefined);
  const teams = suppliedTeams ?? cachedTeams;
  useEffect(() => { if (id) requestWcaPersonTeams(id); }, [id]);
  return <span className="wca-person-team-slot">{teams?.map(team => linked
    ? <WcaTeamLink key={team.id} team={team} className="wca-person-team-badge" />
    : <span key={team.id} className="wca-person-team-badge" title={tr({ zh: `战队：${team.name}`, en: `Team: ${team.name}` })}>
      <CubingBrandLabel name={team.name} logoOnly fallbackToName />
    </span>
  )}</span>;
}
