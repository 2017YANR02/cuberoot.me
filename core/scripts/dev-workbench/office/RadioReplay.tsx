import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { ClearButton } from '@cuberoot/timer-ui/clear-button';
import MoreToggle from '@cuberoot/timer-ui/MoreToggle';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  Clock3,
  ChevronDown,
  FileText,
  Map as MapIcon,
  Pause,
  Play,
  Radio,
  Reply,
  Search,
  SkipBack,
  SkipForward,
  StepForward,
  Undo2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { issues, tr } from './local.ts';
import { radioActive, radioKinds, type RadioKind, type RadioMessage, type RadioRoom } from './radio-model.ts';
import { RadioStage } from './RadioStage.tsx';
import '@app-foundation/navigation-ui/resize-divider.css';
import './radio-replay.css';

type Props = {
  room: RadioRoom;
  onReply?: (message: RadioMessage) => void;
  composer?: ReactNode;
  sequence?: { speed: number; advance: (speed: number) => void };
};

const kinds: Record<RadioKind, string> = tr({
  zh: {
    idea: '提议',
    question: '提问',
    answer: '回答',
    evidence: '证据',
    challenge: '质询',
    handoff: '交接',
    decision: '决定',
  },
  en: {
    idea: 'Idea',
    question: 'Question',
    answer: 'Answer',
    evidence: 'Evidence',
    challenge: 'Challenge',
    handoff: 'Handoff',
    decision: 'Decision',
  },
});
const host = tr({ zh: '主持人', en: 'Host' });
const broadcast = tr({ zh: '全员', en: 'Everyone' });
const clock = (at: number) => toLocalIsoDateTime(at).slice(11);
const precise = (at: number) => clock(at) + '.' + String(Math.floor(at % 1000)).padStart(3, '0');
function duration(ms: number) {
  const sec = Math.floor(ms / 1000);
  const units = [Math.floor(sec / 60) % 60, sec % 60];
  if (sec >= 3600) units.unshift(Math.floor(sec / 3600));
  return units.map((value) => String(value).padStart(2, '0')).join(':');
}

type Names = Map<string, string>;
const receiptFields = ['sentAt', 'acceptedAt', 'seenAt', 'repliedAt'] as const;
const receiptLabels = tr({
  zh: { sentAt: '已发送', acceptedAt: '已送达', seenAt: '已确认', repliedAt: '已回复' },
  en: { sentAt: 'Sent', acceptedAt: 'Delivered', seenAt: 'Acknowledged', repliedAt: 'Replied' },
});
const methods = tr({
  zh: { steer: '当前回合', inbox: '收件箱', start: '新回合' },
  en: { steer: 'Current turn', inbox: 'Inbox', start: 'New turn' },
});
const lag = (ms: number) => Math.round(ms) + ' ms';
const recorded = (time: number | undefined, at: number) => time !== undefined && time <= at;

// A single broadcast is one message. Its separate recipient receipts are only
// counted here. Delivery to a turn or inbox does not imply acknowledgement.
function Receipts({
  message,
  names,
  at,
  latest,
}: {
  message: RadioMessage;
  names: Names;
  at: number;
  latest: boolean;
}) {
  const [opened, setOpened] = useState(false);
  const panel = useRef<HTMLDetailsElement>(null);
  useLayoutEffect(() => {
    if (opened) panel.current?.scrollIntoView({ block: 'nearest' });
  }, [opened]);
  const { receipts } = message;
  if (message.to === 'host') return <span>{tr({ zh: '发给主持人', en: 'Sent to host' })}</span>;
  if (!receipts.length) return <span>{tr({ zh: '暂无回执', en: 'No receipt' })}</span>;
  const count = (key: (typeof receiptFields)[number]) => receipts.filter((r) => recorded(r[key], at)).length;
  const sent = count('sentAt');
  const delivered = count('acceptedAt');
  const confirmed = count('seenAt');
  const Icon = delivered ? CheckCheck : sent ? Check : Clock3;
  const replied = count('repliedAt');
  const failures = latest && receipts.some((r) => r.error);
  const ratio = (value: number) => (receipts.length > 1 ? ' ' + value + '/' + receipts.length : '');
  const pending = tr({ zh: '暂无投递记录', en: 'No delivery recorded' });
  return (
    <details ref={panel} className="rr-receipts" onToggle={(e) => setOpened(e.currentTarget.open)}>
      <MoreToggle as="summary" className="rr-status" animate={false}>
        <Icon size={15} aria-hidden data-delivered={delivered > 0} />
        <span>
          {delivered
            ? receiptLabels.acceptedAt + ratio(delivered)
            : sent
              ? receiptLabels.sentAt + ratio(sent)
              : pending}
        </span>
        {confirmed > 0 && <span>{receiptLabels.seenAt + ratio(confirmed)}</span>}
        {replied > 0 && <span>{receiptLabels.repliedAt + ratio(replied)}</span>}
        {failures && <span className="rr-error">{tr({ zh: '投递异常', en: 'Delivery error' })}</span>}
      </MoreToggle>
      {opened && (
        <div className="rr-audit">
          {receipts.map((r) => (
            <div key={r.to}>
              <strong data-seat={r.to}>{names.get(r.to)}</strong>
              {receiptFields
                .filter((key) => recorded(r[key], at))
                .map((key) => (
                  <span key={key}>
                    {receiptLabels[key]} <time>{precise(r[key]!)}</time>
                  </span>
                ))}
              {r.acceptedAt !== undefined && r.acceptedAt <= at && (
                <>
                  {r.via && <span>{methods[r.via]}</span>}
                  {r.acceptedAt >= message.at && (
                    <span>
                      {tr({ zh: '投递耗时', en: 'Delivery time' })} {lag(r.acceptedAt - message.at)}
                    </span>
                  )}
                </>
              )}
              {!receiptFields.some((key) => recorded(r[key], at)) && <span>{pending}</span>}
              {latest && r.error && <span className="rr-error">{issues[r.error] ?? r.error}</span>}
            </div>
          ))}
        </div>
      )}
    </details>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return text;
  const pos = text.toLowerCase().indexOf(query);
  if (pos < 0) return text;
  return (
    <>
      {text.slice(0, pos)}
      <mark>{text.slice(pos, pos + query.length)}</mark>
      {text.slice(pos + query.length)}
    </>
  );
}

type LogProps = {
  messages: RadioMessage[];
  index: Map<number, RadioMessage>;
  names: Names;
  query: string;
  at: number;
  latest: boolean;
  onReply: Props['onReply'];
  focus?: number;
  jump: (target: RadioMessage, origin: RadioMessage) => void;
  seek: (stamp: number) => void;
};

const Entries = memo(function Entries({
  messages,
  index,
  names,
  query,
  at,
  latest,
  onReply,
  focus,
  jump,
  seek,
}: LogProps) {
  return messages.map((m) => {
    const parent = m.replyTo === undefined ? undefined : index.get(m.replyTo);
    return (
      <article
        key={m.id}
        data-record={m.id}
        data-seat={m.from}
        className="rr-message"
        aria-current={m.id === focus || undefined}
      >
        <span aria-hidden className="rr-badge">
          {m.from === 'host' ? <Radio size={18} /> : m.from.toUpperCase()}
        </span>
        <div className="rr-content">
          <div className="rr-from">
            <strong>{names.get(m.from)}</strong>
            <ArrowRight size={14} aria-hidden />
            <span data-seat={m.to}>{names.get(m.to)}</span>
            {m.mention && <strong data-seat={m.mention}>@{names.get(m.mention)}</strong>}
            <span className="rr-kind" data-kind={m.kind}>
              {kinds[m.kind]}
            </span>
            <button
              type="button"
              className="rr-at touch-target"
              aria-label={tr({ zh: '跳到消息', en: 'Seek to message' }) + ' #' + m.id + ' ' + toLocalIsoDateTime(m.at)}
              onClick={() => seek(m.at)}
            >
              <span>#{m.id}</span> <time>{clock(m.at)}</time>
            </button>
          </div>
          {parent && parent.at <= at && (
            <button type="button" className="rr-quote" onClick={() => jump(parent, m)}>
              <Reply size={14} aria-hidden />
              <strong>
                #{parent.id} {names.get(parent.from)}
              </strong>
              <span>{parent.text}</span>
            </button>
          )}
          <p dir="auto">
            <Highlight text={m.text} query={query} />
          </p>
          <div className="rr-foot">
            <Receipts message={m} names={names} at={at} latest={latest} />
            {onReply && (
              <button type="button" className="rr-reply touch-target" onClick={() => onReply(m)}>
                <Reply size={14} aria-hidden />
                {tr({ zh: '回复', en: 'Reply' })}
              </button>
            )}
          </div>
        </div>
      </article>
    );
  });
});

const bars = 84;
function Density({
  messages,
  start,
  end,
  cursor,
  seek,
}: {
  messages: RadioMessage[];
  start: number;
  end: number;
  cursor: number;
  seek: (at: number) => void;
}) {
  const [hover, setHover] = useState<number>();
  const length = Math.max(end - start, 1);
  const fraction = (at: number) => (at - start) / length;
  const counts = Array<number>(bars).fill(0);
  for (const m of messages) counts[Math.min(bars - 1, Math.floor(fraction(m.at) * bars))]++;
  const peak = Math.max(...counts, 1);
  const bin = hover === undefined ? undefined : Math.min(bars - 1, Math.floor(hover * bars));
  const label = tr({ zh: '消息密度', en: 'Message density' });
  return (
    <div className="rr-density">
      <div className="rr-stamps">
        <span>
          {bin === undefined
            ? label
            : clock(start + (length * bin) / bars) +
              ' – ' +
              clock(start + (length * (bin + 1)) / bars) +
              '   ' +
              tr({ zh: counts[bin] + ' 条', en: '× ' + counts[bin] })}
        </span>
        <time>
          <b>{duration(cursor - start)}</b> / {duration(end - start)}
        </time>
      </div>
      <div className="rr-track">
        <svg viewBox={'0 0 ' + bars * 5 + ' 38'} preserveAspectRatio="none" aria-hidden>
          {counts.map((n, i) => {
            const height = n ? 5 + 30 * Math.sqrt(n / peak) : 2;
            return (
              <rect
                key={i}
                x={i * 5 + 0.7}
                y={37 - height}
                width="3.6"
                height={height}
                rx="1.4"
                data-active={n > 0 && i <= fraction(cursor) * bars}
                data-hover={bin === i}
              />
            );
          })}
        </svg>
        <span className="rr-needle" style={{ left: 100 * fraction(cursor) + '%' }} />
        <input
          type="range"
          aria-label={tr({ zh: '回放进度', en: 'Playback position' })}
          min={0}
          max={length}
          step={1}
          value={cursor - start}
          aria-valuetext={duration(cursor - start) + ' / ' + duration(end - start)}
          onChange={(e) => seek(start + e.target.valueAsNumber)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              seek(Math.min(end, Math.max(start, cursor + (e.key === 'ArrowRight' ? 1000 : -1000))));
            }
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setHover(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
          }}
          onPointerLeave={() => setHover(undefined)}
        />
      </div>
    </div>
  );
}

type Audit = {
  room: RadioRoom;
  at: number;
  inspect: (id: number) => void;
};

// A shift report is a point-in-time statement. Later delivery to this recipient
// does not prove the message was included, and delivery alone is not a read.
function Closeout({ room, at, inspect, seat }: Audit & { seat: RadioRoom['seats'][number] }) {
  const { endedAt, reportAt } = seat;
  const unconfirmed: number[] = [];
  const afterReport: number[] = [];
  for (const m of room.messages) {
    if (m.at > at) continue;
    const r = m.receipts.find((r) => r.to === seat.id);
    if (!r) continue;
    if (endedAt !== undefined && endedAt <= at && m.at <= endedAt && !recorded(r.seenAt, endedAt))
      unconfirmed.push(m.id);
    if (
      seat.report &&
      reportAt !== undefined &&
      r.acceptedAt !== undefined &&
      r.acceptedAt > reportAt &&
      r.acceptedAt <= at
    )
      afterReport.push(m.id);
  }
  const list = (label: string, ids: number[]) =>
    ids.length > 0 && (
      <div className="rr-check">
        <span>{label}</span>
        {ids.map((id) => (
          <button type="button" key={id} onClick={() => inspect(id)}>
            #{id}
          </button>
        ))}
      </div>
    );
  return (
    <>
      {list(tr({ zh: '离场时未确认', en: 'Unacknowledged at check-out' }), unconfirmed)}
      {list(tr({ zh: '报告后到达', en: 'Delivered after report' }), afterReport)}
    </>
  );
}

const outcomes = tr({
  zh: { applied: '已合入本地', adapted: '调整后合入', replaced: '已有新版', skipped: '未采用', submitted: '待复核' },
  en: {
    applied: 'Applied locally',
    adapted: 'Adapted locally',
    replaced: 'Superseded',
    skipped: 'Skipped',
    submitted: 'For review',
  },
});
function Changes({
  room,
  seat,
  at,
  latest,
  seek,
}: {
  room: RadioRoom;
  seat: string;
  at: number;
  latest: boolean;
  seek: (time: number) => void;
}) {
  const changes = room.edits?.filter((e) => e.by === seat && e.at <= at);
  if (!changes?.length) return null;
  return (
    <details className="rr-changes" open>
      <summary>
        {tr({ zh: '代码记录', en: 'Code history' })} {changes.length}
      </summary>
      {changes.map((item, i) => (
        <button
          key={i}
          type="button"
          onClick={() => seek(item.at)}
          title={tr({ zh: '查看当时的讨论', en: 'Jump to this point in the discussion' })}
        >
          <time>{clock(item.at)}</time>
          <code>
            {item.file} {item.start}
            {item.start !== item.end && '–' + item.end}
          </code>
          <b>{outcomes[latest && item.outcome ? item.outcome : 'submitted']}</b>
          <span>{item.summary}</span>
        </button>
      ))}
    </details>
  );
}
function SignalBoard({
  room,
  at,
  latest,
  open,
  toggle,
  seek,
  inspect,
}: Audit & {
  latest: boolean;
  open: boolean;
  toggle: () => void;
  seek: (at: number) => void;
}) {
  const staff = room.messages.filter((m) => m.from !== 'host' && m.to !== 'host' && m.at <= at);
  const group = staff.filter((m) => m.to === 'all').length;
  const answers = staff.filter((m) => m.replyTo !== undefined).length;
  const hasReport = (s: RadioRoom['seats'][number]) =>
    s.report && (s.reportAt !== undefined ? s.reportAt <= at : latest || recorded(s.endedAt, at));
  // Counts are per post, but transit times are per recipient. Include only
  // verified deliveries up to the playhead. P95 uses the nearest-rank method.
  const delays: number[] = [];
  let total = 0,
    delivered = 0,
    acknowledged = 0,
    directTurn = 0;
  for (const m of staff) {
    for (const r of m.receipts) {
      if (r.to === 'host') continue;
      total++;
      if (r.acceptedAt === undefined || r.acceptedAt > at) continue;
      delivered++;
      if (r.seenAt !== undefined && r.seenAt <= at) acknowledged++;
      if (r.via === 'steer') directTurn++;
      if (r.acceptedAt >= m.at) delays.push(r.acceptedAt - m.at);
    }
  }
  delays.sort((a, b) => a - b);
  const p95 = delays.length ? lag(delays[Math.ceil(delays.length * 0.95) - 1]) : '—';
  const stats = [
    [tr({ zh: '员工互发', en: 'Staff messages' }), staff.length],
    [tr({ zh: '定向', en: 'Direct' }), staff.length - group],
    [tr({ zh: '广播', en: 'Broadcast' }), group],
    [tr({ zh: '引用回复', en: 'Replies' }), answers],
  ] as const;
  return (
    <>
      <div className="rr-stats">
        <dl>
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <button type="button" aria-pressed={open} className="rr-action" onClick={toggle}>
          {open ? (
            <>
              <MapIcon size={16} />
              {tr({ zh: '园区', en: 'Map' })}
            </>
          ) : (
            <>
              <FileText size={16} />
              {room.source === 'project'
                ? tr({ zh: '代码与交接', en: 'Changes' })
                : tr({ zh: '交接报告', en: 'Reports' })}{' '}
              {room.seats.filter(hasReport).length}
            </>
          )}
        </button>
      </div>
      <div className="rr-signal">
        <span>
          <Zap size={14} aria-hidden />
          {tr({ zh: '已送达', en: 'Delivered' })}{' '}
          <b>
            {delivered}/{total}
          </b>
        </span>
        <span title={tr({ zh: '收件人主动确认或引用了消息', en: 'The recipient acknowledged or quoted the message' })}>
          {tr({ zh: '已确认', en: 'Acknowledged' })} <b>{acknowledged}</b>
        </span>
        <span title={tr({ zh: '直接送进正在进行的工作回合', en: 'Delivered to a running turn' })}>
          {methods.steer} <b>{directTurn}</b>
        </span>
        <span>
          {tr({ zh: '投递 P95', en: 'Delivery P95' })} <b>{p95}</b>
        </span>
      </div>
      {open && (
        <div className="rr-reports" tabIndex={0}>
          <div className="rr-report-head">
            <h3>{tr({ zh: '员工交接报告', en: 'Shift reports' })}</h3>
            <span>
              {tr({
                zh: '每名收件人单独计算投递耗时，不含主持人。',
                en: 'Delivery time is per recipient, excluding the host.',
              })}
            </span>
          </div>
          {room.seats.map((s) => (
            <section key={s.id} data-seat={s.id}>
              <h3>{s.name}</h3>
              <span>{s.role}</span>
              <div className="rr-shift">
                <Punch seat={s} seek={seek} />
              </div>
              {hasReport(s) ? (
                <>
                  {s.reportAt !== undefined && (
                    <div className="rr-note">
                      {tr({ zh: '提交报告', en: 'Report filed' })} <time>{clock(s.reportAt)}</time>
                    </div>
                  )}
                  <p>{s.report}</p>
                </>
              ) : (
                <p className="rr-note">{tr({ zh: '暂无报告', en: 'No report yet' })}</p>
              )}
              <Closeout room={room} seat={s} at={at} inspect={inspect} />
              <Changes room={room} seat={s.id} at={at} latest={latest} seek={seek} />
              {s.error && (latest || recorded(s.endedAt, at)) && (
                <p className="rr-error">{issues[s.error] ?? s.error}</p>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function ShiftLog({
  room,
  end,
  cursor,
  seek,
  inspect,
}: {
  room: RadioRoom;
  inspect: Audit['inspect'];
  end: number;
  cursor: number;
  seek: (at: number) => void;
}) {
  const onDuty = room.seats.filter((s) => recorded(s.startedAt, cursor) && !recorded(s.endedAt, cursor)).length;
  const pct = (at: number) =>
    Math.max(0, Math.min(100, (100 * (at - room.startedAt)) / Math.max(1, end - room.startedAt))) + '%';
  return (
    <details
      className="rr-shifts"
      onToggle={(e) => {
        if (e.currentTarget.open) e.currentTarget.scrollIntoView({ block: 'nearest' });
      }}
    >
      <MoreToggle as="summary" animate={false}>
        <Users size={15} aria-hidden />
        {tr({ zh: '上下班打卡', en: 'Shift timeline' })}
        <span className="rr-shift-overview" aria-hidden>
          {room.seats.map((s) => (
            <span key={s.id} data-seat={s.id}>
              {s.startedAt !== undefined && (
                <i style={{ left: pct(s.startedAt), right: 'calc(100% - ' + pct(s.endedAt ?? end) + ')' }} />
              )}
            </span>
          ))}
          <b style={{ left: pct(cursor) }} />
        </span>
        <span className="rr-on-duty">{tr({ zh: onDuty + ' 人在岗', en: onDuty + ' on duty' })}</span>
      </MoreToggle>
      {room.seats.map((s) => (
        <div className="rr-shift" key={s.id} data-seat={s.id}>
          <strong>{s.name}</strong>
          <Punch seat={s} seek={seek} />
          <Closeout room={room} seat={s} at={cursor} inspect={inspect} />
        </div>
      ))}
    </details>
  );
}

function Punch({ seat, seek }: { seat: RadioRoom['seats'][number]; seek: (stamp: number) => void }) {
  const start = seat.startedAt;
  const stop = seat.endedAt;
  const endLabel =
    seat.state === 'failed'
      ? tr({ zh: '出错', en: 'Failed' })
      : seat.state === 'stopped'
        ? tr({ zh: '停止', en: 'Stopped' })
        : tr({ zh: '下班', en: 'Out' });
  return (
    <>
      {start !== undefined ? (
        <button className="touch-target" type="button" onClick={() => seek(start)}>
          {tr({ zh: '到岗', en: 'In' })} <time>{clock(start)}</time>
        </button>
      ) : (
        <span>{tr({ zh: '未到岗', en: 'No check-in' })}</span>
      )}
      {stop !== undefined ? (
        <button type="button" className="touch-target" onClick={() => seek(stop)}>
          {endLabel} <time>{clock(stop)}</time>
        </button>
      ) : (
        <span>{tr({ zh: '未打卡下班', en: 'No check-out' })}</span>
      )}
    </>
  );
}

function usePlayback(room: RadioRoom, sequence?: Props['sequence']) {
  const active = radioActive(room.status);
  const [now, setNow] = useState(room.startedAt);
  const [position, setPosition] = useState<number | undefined>(sequence ? room.startedAt : undefined);
  const [playing, setPlaying] = useState(!!sequence);
  const [speed, setSpeed] = useState(sequence?.speed ?? 8);
  // Receipt and attendance events can follow the final post. Retain those
  // timestamps even when a recording has no end marker after an interruption.
  const events = useMemo(() => {
    const times = [room.startedAt];
    for (const change of room.edits ?? []) times.push(change.at);
    for (const s of room.seats) times.push(s.startedAt ?? 0, s.endedAt ?? 0, s.reportAt ?? 0);
    for (const m of room.messages) {
      times.push(m.at);
      for (const r of m.receipts) for (const k of receiptFields) if (r[k] !== undefined) times.push(r[k]);
    }
    if (room.endedAt !== undefined) times.push(room.endedAt);
    return times.sort((a, b) => a - b);
  }, [room]);
  const end = Math.max(events.at(-1)!, active ? now : room.startedAt);
  const cursor = Math.min(position ?? end, end);
  const latest = position === undefined || (!active && cursor >= end);
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const ticker = window.setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(ticker);
  }, [active]);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const ticker = window.setInterval(() => {
      const t = performance.now();
      const step = (t - last) * speed;
      setPosition((prev) => (prev === undefined ? undefined : prev + step));
      last = t;
    }, 80);
    return () => clearInterval(ticker);
  }, [speed, playing]);
  useEffect(() => {
    if (playing && cursor >= end) {
      setPlaying(false);
      setPosition(undefined);
      sequence?.advance(speed);
    }
  }, [playing, cursor, end, sequence, speed]);
  const seek = useCallback((at?: number) => {
    setPlaying(false);
    setPosition(at);
  }, []);
  function toggle(start: number) {
    if (!playing && cursor >= end) setPosition(start < end ? start : room.startedAt);
    setPlaying(!playing);
  }
  // Redraw the transcript on actual events only, not every playback tick.
  const eventTime = events.findLast((t) => t <= cursor) ?? room.startedAt;
  return { active, playing, latest, end, cursor, eventTime, speed, setSpeed, seek, toggle };
}

export function RadioReplay(props: Props) {
  return <ReplayRoom key={props.room.id} {...props} />;
}

function ReplayRoom({ room, onReply, composer, sequence }: Props) {
  const { active, playing, latest, end, cursor, eventTime, speed, setSpeed, seek, toggle } = usePlayback(
    room,
    sequence
  );
  const [filter, setFilter] = useState<string>();
  const [kind, setKind] = useState('');
  const [search, setSearch] = useState('');
  const [reports, setReports] = useState(false);
  const [detached, setDetached] = useState(false);
  const [focus, setFocus] = useState<number>();
  const [history, setHistory] = useState<{ origin: number; filter?: string; kind: string; search: string }[]>([]);
  const trace = history.at(-1);
  const [pin, setPin] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const query = search.trim().toLowerCase();
  const exact = /^#\d+$/.test(query);
  const names = useMemo(
    () =>
      new Map<string, string>([['host', host], ['all', broadcast], ...room.seats.map((s) => [s.id, s.name] as const)]),
    [room.seats]
  );
  const index = useMemo(() => new Map(room.messages.map((m) => [m.id, m])), [room.messages]);
  const matches = useMemo(
    () =>
      room.messages.filter(
        (m) =>
          (!filter ||
            m.from === filter ||
            m.to === filter ||
            m.mention === filter ||
            m.receipts.some((r) => r.to === filter)) &&
          (!kind || m.kind === kind) &&
          (!query ||
            (exact
              ? '#' + m.id === query
              : [
                  m.text,
                  names.get(m.from),
                  names.get(m.to),
                  m.mention && names.get(m.mention),
                  kinds[m.kind],
                  '#' + m.id,
                ].some((value) => value?.toLowerCase().includes(query))))
      ),
    [room.messages, names, query, kind, filter, exact]
  );
  const visible = useMemo(() => matches.filter((m) => m.at <= eventTime), [matches, eventTime]);
  const previous = matches.findLast((m) => m.at < cursor);
  const next = matches.find((m) => m.at > cursor);
  const narrowed = !!(query || kind || filter);
  const clear = useCallback(() => {
    setFilter(undefined);
    setSearch('');
    setKind('');
  }, []);
  const follow = useCallback(() => {
    setFocus(undefined);
    setHistory([]);
    setDetached(false);
    setPin((n) => n + 1);
  }, []);
  const go = useCallback(
    (at?: number) => {
      follow();
      seek(at);
    },
    [follow, seek]
  );
  const jump = useCallback(
    (target: RadioMessage, origin: RadioMessage) => {
      if (!visible.includes(target)) clear();
      if (playing) seek(eventTime);
      setHistory((prev) => [...prev, { origin: origin.id, kind, filter, search }]);
      setFocus(target.id);
      setDetached(true);
    },
    [visible, clear, playing, seek, eventTime, kind, filter, search]
  );
  useLayoutEffect(() => {
    if (!list.current || focus === undefined) return;
    const el = list.current.querySelector<HTMLElement>('[data-record="' + focus + '"]');
    if (el) list.current.scrollTop += el.getBoundingClientRect().top - list.current.getBoundingClientRect().top - 10;
  }, [focus, pin]);
  useLayoutEffect(() => {
    if (list.current && focus === undefined && !detached) list.current.scrollTop = list.current.scrollHeight;
  }, [visible.at(-1)?.id, detached, pin, focus]);
  // Keep the newest post visible as the window, column split or composer
  // changes size. Browsing old messages and quote jumps take precedence.
  useLayoutEffect(() => {
    const el = list.current;
    if (!el || detached || focus !== undefined) return;
    const resize = new ResizeObserver(() => {
      if (el.scrollHeight - el.scrollTop - el.clientHeight > 1) el.scrollTop = el.scrollHeight;
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [detached, focus]);
  const inspect = (id: number) => {
    clear();
    if (playing) seek(eventTime);
    setHistory([]);
    setFocus(id);
    setPin((n) => n + 1);
    setDetached(true);
    list.current?.scrollIntoView({ block: 'nearest' });
  };
  const returnToOrigin = () => {
    if (!trace) return;
    setFilter(trace.filter);
    setKind(trace.kind);
    setSearch(trace.search);
    setHistory((prev) => prev.slice(0, -1));
    setFocus(trace.origin);
  };
  const selectPerson = useCallback(
    (value?: string) => {
      follow();
      setFilter(value);
    },
    [follow]
  );
  const seekTime = tr({ zh: '回到实况', en: 'Go live' });
  const playText = playing
    ? tr({ zh: '暂停', en: 'Pause' })
    : cursor >= end
      ? tr({ zh: '回放', en: 'Replay' })
      : tr({ zh: '播放', en: 'Play' });
  return (
    <div className="rr-shell">
      <div className="rr-workspace">
        <div className="rr-console" ref={side} id={panelId}>
          <div className="rr-visuals">
            {!reports && <RadioStage room={room} cursor={cursor} filter={filter} onFilter={selectPerson} />}
            <SignalBoard
              room={room}
              at={eventTime}
              latest={latest}
              open={reports}
              toggle={() => setReports(!reports)}
              inspect={inspect}
              seek={go}
            />
          </div>
          <div className="rr-player">
            <Density messages={matches} start={room.startedAt} end={end} cursor={cursor} seek={go} />
            <div className="rr-controls">
              <button
                type="button"
                aria-label={tr({ zh: '上一条消息', en: 'Previous message' })}
                className="touch-target"
                disabled={!previous}
                onClick={() => previous && go(previous.at)}
              >
                <SkipBack size={18} />
              </button>
              <button
                type="button"
                className="rr-play"
                disabled={end === room.startedAt || !room.messages.length}
                onClick={() => {
                  follow();
                  toggle(narrowed ? (matches[0]?.at ?? room.startedAt) : room.startedAt);
                }}
              >
                {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
                {playText}
              </button>
              <button
                type="button"
                aria-label={tr({ zh: '下一条消息', en: 'Next message' })}
                className="touch-target"
                disabled={!next}
                onClick={() => next && go(next.at)}
              >
                <SkipForward size={18} />
              </button>
              <label className="rr-select rr-speed">
                <select
                  aria-label={tr({ zh: '回放速度', en: 'Playback speed' })}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                >
                  {[1, 2, 4, 8, 16, 32, 64].map((rate) => (
                    <option key={rate} value={rate}>
                      {rate}×
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} />
              </label>
              <button type="button" className="rr-end" onClick={() => go()} data-live={active && latest}>
                {active ? (
                  <>
                    <Radio size={16} />
                    {latest ? tr({ zh: '实况', en: 'Live' }) : seekTime}
                  </>
                ) : (
                  <>
                    <StepForward size={16} />
                    {tr({ zh: '结尾', en: 'End' })}
                  </>
                )}
              </button>
            </div>
            <ShiftLog room={room} end={end} cursor={cursor} inspect={inspect} seek={go} />
          </div>
        </div>
        <ResizeDivider
          className="rr-divider"
          aria-controls={panelId}
          label={tr({ zh: '调整园区宽度', en: 'Resize map' })}
          getSize={() => side.current?.getBoundingClientRect().width ?? 0}
          onResize={(_, size) => {
            const node = side.current;
            if (!node) return;
            node.style.setProperty('--rr-width', Math.round(size) + 'px');
            const applied = node.getBoundingClientRect().width;
            node.style.setProperty('--rr-width', applied + 'px');
            return applied;
          }}
        />
        <div className="rr-channel">
          <div className="rr-tools">
            <div className="rr-heading">
              <h3>{tr({ zh: '消息流', en: 'Messages' })}</h3>
              <span>
                {visible.length}
                {visible.length !== matches.length ? ' / ' + matches.length : ''}
              </span>
              {trace && (
                <button
                  type="button"
                  aria-label={tr({ zh: '返回引用消息', en: 'Return to reply' }) + ' #' + trace.origin}
                  onClick={returnToOrigin}
                >
                  <Undo2 size={14} /> #{trace.origin}
                </button>
              )}
              {narrowed && (
                <button
                  type="button"
                  onClick={() => {
                    follow();
                    clear();
                  }}
                >
                  <X size={14} />
                  {tr({ zh: '清除筛选', en: 'Reset' })}
                </button>
              )}
              <time>{clock(cursor)}</time>
            </div>
            <div className="rr-filters">
              <label className="rr-search">
                <Search size={16} />
                <input
                  type="search"
                  placeholder={tr({ zh: '搜索消息或编号', en: 'Search text or #ID' })}
                  aria-label={tr({ zh: '搜索消息', en: 'Search messages' })}
                  value={search}
                  onChange={(e) => {
                    follow();
                    setSearch(e.target.value);
                  }}
                />
                {search && (
                  <ClearButton
                    preserveFocus
                    ariaLabel={tr({ zh: '清空搜索', en: 'Clear search' })}
                    onClick={() => {
                      follow();
                      setSearch('');
                    }}
                  />
                )}
              </label>
              <label className="rr-select">
                <select
                  aria-label={tr({ zh: '筛选员工', en: 'Filter by participant' })}
                  value={filter ?? ''}
                  onChange={(e) => {
                    follow();
                    setFilter(e.target.value || undefined);
                  }}
                >
                  <option value="">{tr({ zh: '所有人', en: 'Everyone' })}</option>
                  {room.seats.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                  <option value="host">{host}</option>
                </select>
                <ChevronDown size={14} />
              </label>
              <label className="rr-select">
                <select
                  aria-label={tr({ zh: '筛选类型', en: 'Filter by type' })}
                  value={kind}
                  onChange={(e) => {
                    follow();
                    setKind(e.target.value);
                  }}
                >
                  <option value="">{tr({ zh: '全部类型', en: 'All types' })}</option>
                  {radioKinds.map((k) => (
                    <option key={k} value={k}>
                      {kinds[k]}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
          </div>
          <div className="rr-body">
            <div
              ref={list}
              className="rr-log"
              tabIndex={0}
              role="region"
              aria-label={tr({ zh: '消息记录', en: 'Transcript' })}
              onScroll={(e) => {
                const el = e.currentTarget;
                const away = el.scrollHeight - el.scrollTop - el.clientHeight > 32;
                if (away !== detached) setDetached(away);
                if (!away && !trace) setFocus(undefined);
              }}
            >
              <Entries
                messages={visible}
                index={index}
                query={query}
                names={names}
                at={eventTime}
                latest={latest}
                onReply={room.status === 'live' ? onReply : undefined}
                focus={focus}
                jump={jump}
                seek={go}
              />
              {!visible.length && (
                <div className="rr-empty">
                  <Radio size={26} />
                  {next ? (
                    <button type="button" onClick={() => go(next.at)}>
                      {tr({ zh: '跳到下一条消息', en: 'Jump to next message' })}
                      <ArrowUpRight size={15} />
                    </button>
                  ) : narrowed ? (
                    tr({ zh: '没有匹配的消息', en: 'No matches' })
                  ) : active ? (
                    tr({ zh: '等待第一条消息', en: 'Waiting for the first message' })
                  ) : (
                    tr({ zh: '没有消息记录', en: 'No messages recorded' })
                  )}
                </div>
              )}
            </div>
            {detached && (
              <button type="button" className="rr-follow" onClick={follow}>
                <ArrowDown size={15} />
                {latest && active ? tr({ zh: '跟随实况', en: 'Follow live' }) : tr({ zh: '回到最新', en: 'Latest' })}
              </button>
            )}
          </div>
          {composer}
        </div>
      </div>
    </div>
  );
}
