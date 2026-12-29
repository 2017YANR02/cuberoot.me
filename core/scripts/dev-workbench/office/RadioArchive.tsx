import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Radio, ListVideo, Square } from 'lucide-react';
import { tr } from './local.ts';
import { Fullscreen } from './Fullscreen.tsx';
import type { RadioRoom } from './radio-model.ts';
import { RoomHistory, ChannelSummary } from './ChannelSummary.tsx';
import { RadioReplay } from './RadioReplay.tsx';
import './office.css';
import './fullscreen.css';
import './radio-room.css';

const records = JSON.parse(document.getElementById('recording')!.textContent!) as RadioRoom[];
const rooms = records.map(({ id, topic, startedAt, status, source, messages }) => ({
  id,
  topic,
  startedAt,
  status,
  source,
  count: messages.filter((m) => m.from !== 'host' && m.to !== 'host').length,
}));
const label = tr({ zh: '园区实战回放', en: 'Campus replay' });
const shifts = records.filter((r) => r.source === records[0].source).sort((a, b) => a.startedAt - b.startedAt);
const count = shifts.reduce((sum, r) => sum + r.messages.filter((m) => m.from !== 'host' && m.to !== 'host').length, 0);
document.title = label + ' — ' + rooms[0].topic.slice(0, 35);

function Archive() {
  const [id, pick] = useState(rooms[0].id);
  const [speed, setSpeed] = useState<number>();
  const room = records.find((r) => r.id === id)!;
  const current = shifts.indexOf(room);
  function select(id: string) {
    setSpeed(undefined);
    pick(id);
  }
  function advance(nextSpeed: number) {
    const next = shifts[current + 1];
    if (next) {
      setSpeed(nextSpeed);
      pick(next.id);
    } else setSpeed(undefined);
  }
  const action = speed
    ? tr({ zh: '停止连播', en: 'Stop playlist' })
    : tr({ zh: shifts.length === 2 ? '两班连播' : '连播 ' + shifts.length + ' 班', en: 'Play shifts' });
  return (
    <div className="radio-offline">
      <section className="panel radio-shell">
        <header className="panel-head">
          <Radio size={21} />
          <h2>{label}</h2>
          <small>
            {shifts.length > 1 && current >= 0
              ? tr({
                  zh: '第 ' + (current + 1) + ' / ' + shifts.length + ' 班　员工互发共 ' + count + ' 条',
                  en: 'Shift ' + (current + 1) + ' / ' + shifts.length + '　' + count + ' staff messages total',
                })
              : tr({ zh: '离线记录', en: 'Offline record' })}
          </small>
          <div className="panel-actions">
            {shifts.length > 1 && (
              <button
                className="radio-action"
                type="button"
                aria-label={action}
                title={action}
                aria-pressed={!!speed}
                onClick={() => {
                  if (speed) setSpeed(undefined);
                  else {
                    pick(shifts[0].id);
                    setSpeed(8);
                  }
                }}
              >
                {speed ? <Square size={16} /> : <ListVideo size={18} />}
                <span>{action}</span>
              </button>
            )}
            {rooms.length > 1 && <RoomHistory rooms={rooms} current={room.id} pick={select} />}
            <Fullscreen />
          </div>
        </header>
        <ChannelSummary room={room} key={room.id} />
        <RadioReplay key={id + !!speed} room={room} sequence={speed ? { speed, advance } : undefined} />
      </section>
    </div>
  );
}
createRoot(document.getElementById('office')!).render(<Archive />);
