import HeaderToggles from '@/components/HeaderToggles';
import PageBackLink from '@/components/PageBackLink';
import PageHeading from '@/components/PageHeading';
import type { ReactNode } from 'react';

export function CompetitionHeader({ title, actions, workspaceActions, fallback = '/', lobby = false }: {
  title?: string; actions?: ReactNode; workspaceActions?: ReactNode; fallback?: string; lobby?: boolean;
}) {
  if (lobby) return <>
    <header className="competition-lobby-header">
      <div className="competition-lobby-brand"><PageBackLink className="competition-center-back" fallback={fallback} /><span>CubeRoot</span></div>
      <div className="competition-center-actions">{actions}<HeaderToggles /></div>
      {workspaceActions && <div className="competition-lobby-role-actions">{workspaceActions}</div>}
    </header>
    <h1 className="competition-center-title">{title}</h1>
  </>;
  return <header className="competition-center-navigation">
    {title ? <PageHeading backHref={fallback} titleClassName="competition-center-title">{title}</PageHeading> : <PageBackLink className="competition-center-back" fallback={fallback} />}
    <div className="competition-center-actions">{actions}<HeaderToggles /></div>
  </header>;
}
