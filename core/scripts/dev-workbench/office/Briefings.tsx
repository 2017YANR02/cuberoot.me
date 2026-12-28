import { useSyncExternalStore } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { Portrait, Status } from './Panels.tsx';
import { age, display, tr } from './local.ts';
import type { Member } from './contract.ts';
import type { Floor } from './layout.ts';

// A portrait split view and a very wide monitor have space beside a fitted plan.
// Reserve the normal laptop layout for the map.
const available = matchMedia(
  '(max-aspect-ratio: 11/10) and (min-height: 750px), (min-aspect-ratio: 2/1) and (min-width: 1380px)'
);
function observe(change: () => void) {
  available.addEventListener('change', change);
  return () => available.removeEventListener('change', change);
}

export function Briefings({
  floor,
  sampledAt,
  visit,
  directory,
}: {
  floor: Floor;
  sampledAt: number;
  visit: (m: Member) => void;
  directory: () => void;
}) {
  const visible = useSyncExternalStore(observe, () => available.matches);
  if (!visible) return null;
  const seats = floor
    .flatMap(
      (room, column) =>
        room?.members.map((member, index) => ({
          member,
          index,
          seat: String.fromCharCode(65 + column) + (index + 1),
        })) ?? []
    )
    .sort((a, b) => a.index - b.index);
  if (!seats.length) return null;
  return (
    <section className="briefings">
      <div className="briefings-head">
        <h2>{tr({ zh: '本层进展', en: 'Floor updates' })}</h2>
        <button className="plain" onClick={directory}>
          {tr({ zh: '全楼名册', en: 'Directory' })}
          <ArrowRight size={15} />
        </button>
      </div>
      <div className="briefings-feed">
        {seats.map(({ member: m, seat }) => (
          <button key={m.id} className="briefing" onClick={() => visit(m)}>
            <Portrait member={m} />
            <div>
              <div className="briefing-meta">
                <code>{seat}</code>
                <b>{m.roomName || display(m)}</b>
                <Status state={m.state} />
                <time>{age(m.updatedAt, sampledAt)}</time>
              </div>
              <p>{m.summary || (m.nickname ? m.name : tr({ zh: '暂无公开进展', en: 'No visible updates yet' }))}</p>
            </div>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </section>
  );
}
