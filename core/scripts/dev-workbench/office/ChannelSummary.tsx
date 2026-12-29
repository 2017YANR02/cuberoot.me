import { useState, type ReactNode } from 'react';
import { ChevronDown, History } from 'lucide-react';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { tr } from './local.ts';
import type { RadioIndex, RadioRoom, RadioStatus } from './radio-model.ts';

const labels: Record<RadioStatus, string> = tr({
  zh: {
    starting: '到岗中',
    live: '上班中',
    closing: '交接中',
    complete: '已下班',
    stopped: '已收班',
    failed: '未完成',
    interrupted: '意外中断',
  },
  en: {
    starting: 'Joining',
    live: 'On duty',
    closing: 'Handover',
    complete: 'Off duty',
    stopped: 'Closed',
    failed: 'Incomplete',
    interrupted: 'Interrupted',
  },
});
const short = (text: string) => text.split(/[。！？\n]/u)[0].slice(0, 62) || text.slice(0, 32);
export function RoomHistory({
  rooms,
  current,
  pick,
  disabled,
}: {
  rooms: RadioIndex[];
  current?: string;
  pick: (id: string) => void;
  disabled?: boolean;
}) {
  const title = tr({ zh: '会议记录', en: 'History' });
  return (
    <label className="radio-history radio-action" title={title}>
      <History size={16} />
      <span>{title}</span>
      <ChevronDown size={13} />
      <select aria-label={title} value={current ?? ''} onChange={(e) => pick(e.target.value)} disabled={disabled}>
        {!current && (
          <option disabled value="">
            {title}
          </option>
        )}
        {rooms.map((r) => (
          <option key={r.id} value={r.id}>
            {toLocalIsoDateTime(r.startedAt).slice(5, 16)}　{labels[r.status]}　{short(r.topic)}　({r.count})
          </option>
        ))}
      </select>
    </label>
  );
}

export function ChannelSummary({ room, tools }: { room: RadioRoom; tools?: ReactNode }) {
  const [expanded, expand] = useState(false);
  const here = room.seats.filter((s) => s.startedAt && !s.endedAt).length;
  const stamp = toLocalIsoDateTime(room.startedAt);
  return (
    <div className="radio-brief">
      <div className="radio-topic-line">
        <button className="radio-topic" type="button" onClick={() => expand(!expanded)} aria-expanded={expanded}>
          <b data-state={room.status}>
            {room.status === 'complete' ? tr({ zh: '历史回放', en: 'Replay' }) : labels[room.status]}
            {room.status === 'live' && ' ' + here + '/' + room.seats.length}
          </b>
          <time>{stamp.slice(0, 16)}</time>
          <strong>{short(room.topic)}</strong>
          <ChevronDown size={14} />
        </button>
        {tools}
      </div>
      {expanded && (
        <div className="radio-spec">
          <p>{room.topic}</p>
          <ul>
            {room.seats.map((s) => (
              <li key={s.id}>
                <b>{s.name}</b> {s.role}
              </li>
            ))}
          </ul>
          {!!room.sources?.length && (
            <ul>
              {room.sources.map((s) => (
                <li key={s.name}>
                  <code>{s.name}</code>{' '}
                  {room.seats.find((a) => a.id === s.owner)?.name ?? tr({ zh: '仅供参考', en: 'Reference' })}
                </li>
              ))}
            </ul>
          )}
          <p>
            {room.source === 'office'
              ? tr({ zh: '已附 AI 办公室只读源码', en: 'Read-only AI Office sources included' })
              : room.source === 'project'
                ? tr({
                    zh: '项目代码协作，原文件由负责人复核后更新',
                    en: 'Code workshop. The lead reviews changes before updating files.',
                  })
                : tr({ zh: '仅会议资料', en: 'Brief only' })}
            <span>
              {tr({ zh: '每人最多 ' + room.budget + ' 条', en: 'Up to ' + room.budget + ' messages per person' })}
            </span>
            <span>
              {tr({
                zh: '主持人可查看全部消息和单发记录',
                en: 'The host can review all messages, including direct ones',
              })}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
