'use client';

import { X } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { useVizStore } from '../_stores/viz_store';
import { playerLabel, playerHSL } from '../_engine/data_fetch';
import { Flag } from '@/components/Flag';
import { personFlagIso2 } from '@/lib/country-flags';

export default function PlayerChips() {
  const t = useT();
  const players = useVizStore(s => s.players);
  const active = useVizStore(s => s.activePlayerIdx);
  const { setActivePlayer, removePlayer, rebuildAllChannels } = useVizStore.getState();
  if (players.length < 2) return null;

  return (
    <div className="player-chips">
      {players.map((p, i) => {
        const iso2 = personFlagIso2(p.wcaId);
        const name = playerLabel(p);
        return (
          <span className="player-chip" key={p.wcaId}>
            <button type="button" className="viz-player-action" aria-pressed={i === active} style={{ borderBottomColor: playerHSL(i) }}
              onClick={() => { setActivePlayer(i); rebuildAllChannels(); }}>
              {iso2 && <Flag iso2={iso2} />} {name}
            </button>
            {i > 0 && <button type="button" className="viz-player-action" aria-label={t('移除', 'Remove') + ' ' + name}
              onClick={() => removePlayer(i)}><X size={14} /></button>}
          </span>
        );
      })}
    </div>
  );
}
