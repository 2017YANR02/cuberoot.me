import type { ReactNode } from 'react';
import { useT } from '@/hooks/useT';

export interface FunStatsGroup<T extends string> {
  id: string;
  label: string;
  items: { id: T; label: string }[];
}

export function FunStatsLayout<T extends string>({ groups, active, onSelect, children }: {
  groups: FunStatsGroup<T>[]; active: T; onSelect: (value: T) => void; children: ReactNode;
}) {
  const t = useT();
  const label = t('榜单', 'Leaderboard');
  return <div className="fun-stats-layout">
    <select className="native-select fun-stats-mobile-nav" aria-label={label} value={active}
      onChange={e => onSelect(e.target.value as T)}>
      {groups.map(g => <optgroup key={g.id} label={g.label}>{g.items.map(item =>
        <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>)}
    </select>
    <nav className="fun-stats-nav" aria-label={label}>{groups.map(g =>
      <div key={g.id} className="fun-stats-nav-group">
        <div className="fun-stats-nav-head">{g.label}</div>
        {g.items.map(item => <button key={item.id} type="button" aria-pressed={item.id === active}
          className={`fun-stats-nav-item${item.id === active ? ' active' : ''}`}
          onClick={() => onSelect(item.id)}>{item.label}</button>)}
      </div>)}</nav>
    <div className="fun-stats-main">{children}</div>
  </div>;
}
