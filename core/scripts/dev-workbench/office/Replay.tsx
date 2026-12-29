import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import {
  ArrowUpRight,
  ChevronsUpDown,
  CircleAlert,
  Clock3,
  FileClock,
  FilePenLine,
  History,
  Image as Picture,
  Images,
  LocateFixed,
  Maximize2,
  MessageCircle,
  MessageSquareText,
  Minimize2,
  Network,
  Pause,
  Play,
  RefreshCw,
  Search,
  SkipBack,
  SkipForward,
  Terminal,
  Wrench,
} from 'lucide-react';
import type { Activity, DeskDetail, Member, Office, Preview } from './contract.ts';
import { called, fetchImage, request, seatCode, tr } from './local.ts';
import { Modal, Portrait } from './Panels.tsx';
import './replay.css';

interface Props {
  data: Office;
  ask: (member: Member) => void;
  visit: (member: Member) => void;
  close: () => void;
}
type Actions = Pick<Props, 'ask' | 'visit'>;
type Seat = { member: Member; slot: number };
type Track = Seat & { events: Cue[]; previews: Preview[]; unavailable?: boolean };
type Cue = Activity & { seat: Seat; category: Category; index: number };
type Category = 'edit' | 'error' | 'image' | 'message' | 'action';
const groupsOf = 8;
const icons = {
  progress: MessageSquareText,
  answer: MessageCircle,
  command: Terminal,
  edit: FilePenLine,
  image: Picture,
  search: Search,
  tool: Wrench,
  delegate: Network,
  wait: Clock3,
};
const names: Record<Activity['kind'], string> = tr({
  zh: {
    progress: '进展',
    answer: '回复',
    command: '命令',
    edit: '修改文件',
    image: '查看图片',
    search: '联网检索',
    tool: '工具',
    delegate: '协作',
    wait: '等待',
  },
  en: {
    progress: 'Update',
    answer: 'Reply',
    command: 'Command',
    edit: 'File change',
    image: 'Image viewed',
    search: 'Web search',
    tool: 'Tool',
    delegate: 'Collaboration',
    wait: 'Waiting',
  },
});
const labels = tr({
  zh: { ok: '成功', error: '出错', running: '执行中', cancelled: '已取消' },
  en: { ok: 'Succeeded', error: 'Failed', running: 'Running', cancelled: 'Cancelled' },
});
const jumps = [
  { kind: 'edit', icon: FilePenLine, name: tr({ zh: '改动', en: 'Edits' }) },
  { kind: 'error', icon: CircleAlert, name: tr({ zh: '错误', en: 'Errors' }) },
  { kind: 'image', icon: Images, name: tr({ zh: '预览', en: 'Previews' }) },
] as const;
const time = (at: number, precise = false) =>
  toLocalIsoDateTime(at).slice(11) + (precise ? '.' + String(Math.trunc(at) % 1000).padStart(3, '0') : '');
const fileName = (path: string) => path.split('/').pop() || path;

function category(event: Activity, previews: Preview[]): Category {
  if (event.status === 'error' || (event.status !== 'cancelled' && event.exitCode)) return 'error';
  if (event.kind === 'edit' && event.status === 'ok') return 'edit';
  if (event.kind === 'image' && previews.some((p) => p.at <= event.at && p.path === event.text)) return 'image';
  if (event.kind === 'answer' || event.kind === 'progress') return 'message';
  return 'action';
}

function short(event: Cue, track: Track) {
  const file = event.files?.[0];
  if (event.category === 'error') return labels.error + '  ' + fileName(event.text);
  if (event.kind === 'edit' || event.kind === 'image') return fileName(event.text);
  if (file) return event.text + '  ' + fileName(file);
  if (event.kind === 'command' && event.text === 'Shell') {
    const progress = track.events.findLast((e) => e.index < event.index && e.kind === 'progress');
    if (progress) return progress.text;
  }
  return event.text;
}

function groupSeats(data: Office) {
  const groups = new Map<number, Seat[]>();
  data.members.forEach((member, index) => {
    const slot = member.badge?.slot ?? index;
    const id = Math.floor(slot / groupsOf);
    const list = groups.get(id) ?? [];
    if (list.length < groupsOf) list.push({ member, slot });
    groups.set(id, list);
  });
  for (const seats of groups.values()) seats.sort((a, b) => a.slot - b.slot);
  return groups;
}

function initialGroup(groups: Map<number, Seat[]>) {
  const seats = [...groups.values()].flat();
  const byRecent = (a: Seat, b: Seat) => b.member.updatedAt - a.member.updatedAt;
  const first =
    seats.sort(byRecent).find((s) => s.member.state === 'active') ??
    seats.find((s) => s.member.state !== 'idle') ??
    seats[0];
  return Math.floor((first?.slot ?? 0) / groupsOf);
}

export function Replay({ data, ask, visit, close }: Props) {
  const groups = groupSeats(data);
  const [choice, choose] = useState(() => initialGroup(groups));
  const [refresh, reload] = useState(0);
  const selected = groups.has(choice) ? choice : initialGroup(groups);
  const seats = groups.get(selected) ?? [];
  // A new desk, turn or project discards the old playhead, images and pending responses.
  // Polls that only update a timestamp must not keep restarting the replay.
  const key = JSON.stringify([
    data.project.id,
    selected,
    refresh,
    seats.map(({ member: m, slot }) => [slot, m.id, m.rootId, m.startedAt, m.state === 'idle']),
  ]);
  return (
    <Modal
      kind="replay"
      title={
        <span className="rp-title">
          {tr({ zh: '时间回放', en: 'Replay' })}
          <small>{tr({ zh: '仅显示本轮近期的可见活动', en: 'Recent visible events this turn' })}</small>
        </span>
      }
      icon={<History size={21} />}
      close={close}
      action={
        <>
          {groups.size > 0 && (
            <label className="rp-picker">
              <select
                aria-label={tr({ zh: '选择工位组', en: 'Desk group' })}
                value={selected}
                onChange={(e) => choose(Number(e.target.value))}
              >
                {[...groups.keys()]
                  .sort((a, b) => a - b)
                  .map((n) => (
                    <option key={n} value={n}>
                      {tr({ zh: '第 ' + (n + 1) + ' 组', en: 'Group ' + (n + 1) })}
                    </option>
                  ))}
              </select>
              <ChevronsUpDown size={14} />
            </label>
          )}
          <button
            className="round touch-target"
            onClick={() => reload((value) => value + 1)}
            aria-label={tr({ zh: '重新读取本组记录', en: 'Refresh group activity' })}
          >
            <RefreshCw size={16} />
          </button>
        </>
      }
    >
      <Group key={key} seats={seats} project={data.project.id} ask={ask} visit={visit} />
    </Modal>
  );
}

async function loadTrack(project: string, seat: Seat, signal: AbortSignal): Promise<Track> {
  const { member } = seat;
  const empty = { ...seat, events: [], previews: [] };
  if (member.state === 'idle') return empty;
  try {
    const {
      member: source,
      activities,
      previews,
      sampledAt,
    } = await request<DeskDetail>(
      project,
      'desk/' + encodeURIComponent(member.id),
      undefined,
      AbortSignal.any([signal, AbortSignal.timeout(12000)])
    );
    if (source.id !== member.id || source.rootId !== member.rootId || source.startedAt !== member.startedAt)
      return { ...empty, unavailable: true };
    const inTurn = ({ at }: { at: number }) => at >= source.startedAt && at <= sampledAt;
    const frames = previews.filter(inTurn).sort((a, b) => b.at - a.at || b.ordinal - a.ordinal);
    const events = activities
      .filter(inTurn)
      .reverse()
      .map((event) => ({
        ...event,
        category: category(event, frames),
        seat,
        index: 0,
      }));
    return { ...seat, events, previews: frames };
  } catch {
    return { ...empty, unavailable: true };
  }
}

function Group({ project, seats, ask, visit }: Actions & { project: string; seats: Seat[] }) {
  const [snapshot] = useState(seats);
  const [timeline, ready] = useState<{ tracks: Track[]; events: Cue[] }>();
  const [visible, show] = useState(!document.hidden);
  useEffect(() => {
    const change = () => show(!document.hidden);
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, []);
  useEffect(() => {
    if (!visible || timeline) return;
    const controller = new AbortController();
    const result: Track[] = [];
    let next = 0;
    async function worker() {
      while (next < snapshot.length && !document.hidden && !controller.signal.aborted) {
        const index = next++;
        result[index] = await loadTrack(project, snapshot[index]!, controller.signal);
      }
    }
    void Promise.all([worker(), worker()]).then(() => {
      if (controller.signal.aborted || document.hidden || result.length !== snapshot.length) return;
      const events = result.flatMap((t) => t.events).sort((a, b) => a.at - b.at);
      events.forEach((event, index) => {
        event.index = index;
      });
      ready({ tracks: result, events });
    });
    return () => controller.abort();
  }, [snapshot, project, visible, timeline]);
  const { tracks, events } = timeline ?? {};
  const failed = tracks?.filter((t) => t.unavailable).length ?? 0;
  if (!tracks || !events?.length)
    return (
      <div className="rp-blank" role="status">
        {failed ? <CircleAlert size={32} /> : <History size={32} />}
        <h3>
          {!tracks
            ? tr({ zh: '正在读取本组活动', en: 'Reading desk activity' })
            : failed
              ? tr({ zh: '部分工位未能读取', en: 'Some desks were unavailable' })
              : tr({ zh: '本组暂无可回放的记录', en: 'No activity to replay in this group' })}
        </h3>
        {failed > 0 && <p>{tr({ zh: '稍后可刷新本组记录。', en: 'Refresh this group to try again.' })}</p>}
      </div>
    );
  return <Player project={project} visible={visible} tracks={tracks} events={events} ask={ask} visit={visit} />;
}

interface PlayerProps extends Actions {
  project: string;
  tracks: Track[];
  events: Cue[];
  visible: boolean;
}

function Player({ project, tracks, events, visible, ask, visit }: PlayerProps) {
  const first = events[0]!;
  const last = events[events.length - 1]!;
  const [position, move] = useState({ at: last.at, index: last.index });
  const [playing, play] = useState<{ start: number; wall: number }>();
  const [rate, setRate] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const start = minutes ? events.find((e) => e.at >= last.at - minutes * 60000)!.at : first.at;
  const span = last.at - start;
  const speed = rate || Math.max(1, Math.ceil(span / 35000));
  const current = events[position.index]!;
  const track = tracks.find((row) => row.member.id === current.seat.member.id)!;
  const failed = tracks.filter((row) => row.unavailable).length;
  const percent = span ? (100 * (position.at - start)) / span : 50;
  const highlights = useMemo(
    () =>
      jumps.map((jump) => ({
        ...jump,
        records: events.filter((event) => event.category === jump.kind && event.at >= start),
      })),
    [events, start]
  );

  function select(event?: Cue) {
    if (!event) return;
    play(undefined);
    if (event.at < start) setMinutes(0);
    move({ at: event.at, index: event.index });
  }
  function seek(at: number) {
    play(undefined);
    move({ at, index: events.findLastIndex((event) => event.at <= at) });
  }
  function toggle() {
    if (playing || !span || document.hidden) return play(undefined);
    const at = position.at >= last.at ? start : position.at;
    play({ start: at, wall: performance.now() });
  }

  useEffect(() => {
    if (!visible) play(undefined);
    if (!playing || !visible) return;
    let raf = 0;
    let previous = 0;
    function tick(now: number) {
      if (!playing || document.hidden) return;
      const at = Math.min(last.at, playing.start + Math.round(Math.max(0, now - playing.wall) * speed));
      if (now - previous >= 32 || at === last.at) {
        previous = now;
        move({ at, index: events.findLastIndex((event) => event.at <= at) });
      }
      if (at < last.at) raf = requestAnimationFrame(tick);
      else play(undefined);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, visible, speed, events, last]);

  const previous = events[current.index - 1];
  const next = events[current.index + 1];
  const hasPrevious = previous && previous.at >= start;
  const day = toLocalIsoDateTime(start).slice(0, 10);
  const multiDay = day !== toLocalIsoDateTime(last.at).slice(0, 10);
  const precise = span > 0 && span < 5000;
  const count = events.length - events.findIndex((e) => e.at >= start);

  return (
    <div className="rp-body panel-scroll">
      <Scene
        project={project}
        event={current}
        track={track}
        events={events}
        at={position.at}
        visible={visible}
        select={select}
        ask={ask}
        visit={visit}
        pause={() => play(undefined)}
      />
      <div className="rp-transport">
        <div className="rp-controls">
          <button
            className="round touch-target"
            onClick={() => select(previous)}
            disabled={!hasPrevious}
            aria-label={tr({ zh: '上一条记录', en: 'Previous event' })}
          >
            <SkipBack size={16} fill="currentColor" />
          </button>
          <button
            className="action primary rp-play touch-target"
            onClick={toggle}
            disabled={!span}
            aria-label={playing ? tr({ zh: '暂停', en: 'Pause' }) : tr({ zh: '播放', en: 'Play' })}
          >
            {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          </button>
          <button
            className="round touch-target"
            onClick={() => select(next)}
            disabled={!next}
            aria-label={tr({ zh: '下一条记录', en: 'Next event' })}
          >
            <SkipForward size={16} fill="currentColor" />
          </button>
          <time className="rp-clock">{time(position.at, precise)}</time>
          <label className="rp-picker rp-speed">
            <select
              value={rate}
              aria-label={tr({ zh: '回放速度', en: 'Playback speed' })}
              onChange={(e) => {
                if (playing) play({ start: position.at, wall: performance.now() });
                setRate(Number(e.target.value));
              }}
            >
              <option value={0}>{tr({ zh: '自动', en: 'Auto' })}</option>
              {[1, 5, 15, 30, 60, 120].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
            <ChevronsUpDown size={13} />
          </label>
        </div>
        <div className="rp-jumps">
          {highlights.map(({ records, name, icon: Icon, kind }) => (
            <button
              className={'rp-jump rp-' + kind}
              key={kind}
              disabled={!records.length}
              aria-label={tr({ zh: '跳到下一条' + name + '记录', en: 'Next event in ' + name })}
              onClick={() => select(records.find((record) => record.index > current.index) ?? records[0])}
            >
              <Icon size={15} />
              <span>{name}</span>
              <b>{records.length}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="rp-sequence" style={{ '--rp-position': percent + '%' } as CSSProperties}>
        <div className={'rp-row rp-axis' + (multiDay ? ' rp-days' : '')}>
          {last.at - first.at > 300000 ? (
            <label className="rp-picker rp-window">
              <select
                aria-label={tr({ zh: '时间范围', en: 'Time window' })}
                value={minutes}
                onChange={(e) => {
                  setMinutes(Number(e.target.value));
                  select(last);
                }}
              >
                <option value={0}>{tr({ zh: '全部记录', en: 'All events' })}</option>
                {last.at - first.at > 1800000 && (
                  <option value={30}>{tr({ zh: '末 30 分钟', en: 'Last 30 min' })}</option>
                )}
                <option value={5}>{tr({ zh: '末 5 分钟', en: 'Last 5 min' })}</option>
              </select>
              <ChevronsUpDown size={13} />
            </label>
          ) : (
            <span className="rp-caption">{tr({ zh: '工位', en: 'Desks' })}</span>
          )}
          <div className="rp-ruler">
            {(span ? [0, 0.25, 0.5, 0.75, 1] : [0.5]).map((fraction) => (
              <time
                key={fraction}
                style={{ left: 100 * fraction + '%', transform: 'translateX(-' + 100 * fraction + '%)' }}
              >
                {multiDay && <small>{toLocalIsoDateTime(start + span * fraction).slice(0, 10)}</small>}
                {time(start + span * fraction, precise)}
              </time>
            ))}
            <input
              type="range"
              min={0}
              max={span || 1}
              step={1}
              disabled={!span}
              value={position.at - start}
              aria-label={tr({ zh: '定位到时间', en: 'Seek to time' })}
              aria-valuetext={toLocalIsoDateTime(position.at)}
              onChange={(e) => seek(start + Number(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                  e.preventDefault();
                  select(e.key === 'ArrowRight' ? next : hasPrevious ? previous : undefined);
                } else if (e.key === ' ') {
                  e.preventDefault();
                  if (!e.repeat) toggle();
                }
              }}
            />
          </div>
        </div>
        {tracks.map((row) => {
          const { member, events: records } = row;
          const active = row === track;
          const recent = active ? current : records.findLast((event) => event.at <= position.at);
          const entries = records.filter((event) => event.at >= start);
          const fallback = row.unavailable
            ? tr({ zh: '未能读取', en: 'Unavailable' })
            : entries.length
              ? tr({ zh: '此时暂无记录', en: 'No event yet' })
              : tr({ zh: '暂无记录', en: 'No events' });
          function closest(x: number, rect: DOMRect) {
            const at = start + Math.max(0, Math.min(1, (x - rect.left) / rect.width)) * span;
            return entries.reduce<Cue | undefined>(
              (near, event) => (!near || Math.abs(event.at - at) < Math.abs(near.at - at) ? event : near),
              undefined
            );
          }
          return (
            <div key={member.id} className={'rp-row rp-track' + (active ? ' rp-selected' : '')}>
              <button
                className="rp-person"
                disabled={!entries.length}
                aria-pressed={active}
                onClick={() => select(recent && recent.at >= start ? recent : entries[0])}
              >
                <Portrait member={member} />
                <span>
                  <span className="rp-who">
                    <b>{called(member)}</b>
                    <code>{seatCode(row.slot)}</code>
                  </span>
                  <span className="rp-note">{recent && recent.at >= start ? short(recent, row) : fallback}</span>
                </span>
              </button>
              <button
                className="rp-lane"
                disabled={!entries.length}
                aria-label={tr({ zh: '定位 ' + called(member) + ' 的记录', en: 'Seek in ' + called(member) })}
                onPointerDown={(e) => {
                  if (!e.isPrimary || e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  select(closest(e.clientX, e.currentTarget.getBoundingClientRect()));
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId))
                    select(closest(e.clientX, e.currentTarget.getBoundingClientRect()));
                }}
                onClick={(e) => {
                  if (!e.detail) select(entries.find((event) => event.index > current.index) ?? entries[0]);
                }}
              >
                <Markers track={row} start={start} span={span} />
              </button>
            </div>
          );
        })}
        <div className="rp-head" aria-hidden="true">
          <i />
        </div>
      </div>
      <footer className="rp-foot">
        <span>{tr({ zh: count + ' 条记录', en: count + (count === 1 ? ' event' : ' events') })}</span>
        {failed > 0 && (
          <span className="danger">{tr({ zh: failed + ' 个工位未能读取', en: failed + ' unavailable' })}</span>
        )}
        <time>{multiDay ? toLocalIsoDateTime(position.at) : day}</time>
      </footer>
    </div>
  );
}

// Stems indicate recorded instants. A horizontal bar is drawn only for a reported duration.
const Markers = memo(function Markers({ track, start, span }: { track: Track; start: number; span: number }) {
  return (
    <span className="rp-marks" aria-hidden="true">
      {track.events.map((event) => {
        if (event.at < start) return null;
        const at = span ? ((event.at - start) * 100) / span : 50;
        const duration =
          span && event.durationMs && event.status !== 'running'
            ? Math.min(at, Math.max(0, (100 * event.durationMs) / span))
            : 0;
        return (
          <span className={'rp-mark rp-' + event.category} key={event.index} style={{ left: at + '%' }}>
            {duration > 0 && <span className="rp-length" style={{ width: duration + 'cqi' }} />}
            <i />
          </span>
        );
      })}
    </span>
  );
});

interface SceneProps extends Actions {
  project: string;
  track: Track;
  event: Cue;
  events: Cue[];
  at: number;
  visible: boolean;
  pause: () => void;
  select: (event: Cue) => void;
}

function Scene({ project, track, event, events, at, visible, select, ask, visit, pause }: SceneProps) {
  const { member } = track;
  const frames = useRef(new Map<string, string>());
  useEffect(() => {
    const cache = frames.current;
    return () => {
      for (const url of cache.values()) URL.revokeObjectURL(url);
      cache.clear();
    };
  }, [visible]);
  const Icon = event.category === 'error' ? CircleAlert : icons[event.kind];
  const preview = track.previews.find((p) => p.at <= at && (event.kind !== 'image' || p.path === event.text));
  const frameId = preview && JSON.stringify([member.id, preview.ordinal, preview.version]);
  const files = event.files?.filter((file) => file !== event.text);
  const note =
    event.category !== 'message' && track.events.findLast((e) => e.index < event.index && e.kind === 'progress');
  // Link by exact project-relative path, not just the basename or display name.
  const other =
    event.category === 'edit' &&
    events.find(
      (e) =>
        e.category === 'edit' &&
        e.seat.member.id !== member.id &&
        (e.files ?? [e.text]).some((file) => file === event.text || event.files?.includes(file))
    );
  const shared =
    other && (other.files ?? [other.text]).find((file) => file === event.text || event.files?.includes(file));
  const status = event.category === 'error' ? 'error' : event.status;
  const stamp = (timestamp: number) =>
    toLocalIsoDateTime(timestamp).slice(0, 10) === toLocalIsoDateTime(at).slice(0, 10)
      ? time(timestamp)
      : toLocalIsoDateTime(timestamp);
  return (
    <section className={'rp-scene rp-' + event.category}>
      <div className="rp-report">
        <div className="rp-id">
          <Portrait member={member} />
          <div className="rp-titles">
            <h3>{called(member)}</h3>
            <div className="rp-meta">
              <b>
                <Icon size={14} />
                {names[event.kind]}
              </b>
              {status && <span>{labels[status]}</span>}
              <time>{stamp(event.at)}</time>
            </div>
          </div>
          <div className="rp-buttons">
            <button className="action primary" onClick={() => ask(member)}>
              <MessageCircle size={15} />
              {tr({ zh: '写消息', en: 'Message' })}
            </button>
            <button className="action secondary" onClick={() => visit(member)}>
              <LocateFixed size={15} />
              {tr({ zh: '去工位', en: 'Visit desk' })}
            </button>
          </div>
        </div>
        <div className="rp-text" key={event.index}>
          {event.category === 'message' ? (
            <p>{event.text}</p>
          ) : (
            <>
              <div className="rp-detail">
                <code>{event.text}</code>
                {event.exitCode !== undefined && <code>exit {event.exitCode}</code>}
                {event.durationMs !== undefined && <code>{(event.durationMs / 1000).toFixed(2)} s</code>}
              </div>
              {files?.map((file) => (
                <code className="rp-file" key={file}>
                  {file}
                </code>
              ))}
              {other && (
                <button className="plain rp-related" onClick={() => select(other)}>
                  <FileClock size={14} />
                  {other.at === event.at
                    ? tr({ zh: '同期修改', en: 'Concurrent edit' })
                    : other.at < event.at
                      ? tr({ zh: '此前修改', en: 'Earlier edit' })
                      : tr({ zh: '随后修改', en: 'Later edit' })}
                  {shared && shared !== event.text && <code>{fileName(shared)}</code>}
                  <time>{stamp(other.at)}</time>
                  {called(other.seat.member)}
                  <ArrowUpRight size={13} />
                </button>
              )}
              {note && (
                <p className="rp-progress">
                  <time>{stamp(note.at)}</time>
                  {note.text}
                </p>
              )}
            </>
          )}
        </div>
      </div>
      {preview && visible && frameId && (
        <Frame
          key={frameId}
          id={frameId}
          frames={frames}
          project={project}
          member={member.id}
          preview={preview}
          pause={pause}
        />
      )}
    </section>
  );
}

function Frame({
  project,
  member,
  preview,
  pause,
  frames,
  id,
}: {
  project: string;
  member: string;
  preview: Preview;
  pause: () => void;
  frames: RefObject<Map<string, string>>;
  id: string;
}) {
  const [media, loaded] = useState('');
  const [large, enlarge] = useState(false);
  const { at, ordinal, path, version } = preview;
  useEffect(() => {
    const cache = frames.current;
    const existing = cache.get(id);
    if (existing) {
      loaded(existing);
      return;
    }
    const controller = new AbortController();
    // Scrubbing over several images should not launch a thumbnail job for each.
    const timer = window.setTimeout(() => {
      if (document.hidden) return;
      void fetchImage(project, member, ordinal, AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]))
        .then((blob) => {
          if (controller.signal.aborted) return;
          // Switching back and forth between desks can revisit the same frame
          // dozens of times. Keep at most one group's worth of URLs in memory.
          if (cache.size >= groupsOf) {
            const oldest = cache.keys().next().value!;
            URL.revokeObjectURL(cache.get(oldest)!);
            cache.delete(oldest);
          }
          const url = URL.createObjectURL(blob);
          cache.set(id, url);
          loaded(url);
        })
        .catch(() => {
          if (!controller.signal.aborted) loaded('missing');
        });
    }, 140);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [project, member, ordinal, id, frames]);

  return (
    <button
      className={'rp-frame' + (large ? ' rp-expanded' : '')}
      aria-expanded={large}
      aria-label={tr({ zh: '切换预览大小', en: 'Toggle preview size' })}
      onClick={() => {
        pause();
        enlarge(!large);
      }}
    >
      {media && media !== 'missing' ? (
        <>
          <img src={media} alt={fileName(path)} onError={() => loaded('missing')} />
          <span className="rp-zoom">{large ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</span>
        </>
      ) : (
        <span>
          {media
            ? tr({ zh: '预览不可用', en: 'Preview unavailable' })
            : tr({ zh: '正在读取预览', en: 'Loading preview' })}
        </span>
      )}
      <span className="rp-frame-caption">
        <time>{time(at)}</time>
        {version && version > at
          ? tr({ zh: '查看后已更新', en: 'Updated since viewed' })
          : tr({ zh: '当前文件预览', en: 'Current file preview' })}
      </span>
    </button>
  );
}
