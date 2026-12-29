import { InviteResults, type Agenda } from './MeetingInvite.tsx';
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Scan,
  FileCode2,
  GitFork,
  MapPin,
  MessageCircle,
  MessageCircleQuestion,
  Radar,
  Search,
  Users,
  X,
} from 'lucide-react';
import type { Office, Member } from './contract.ts';
import { age, called, clockTime, seatCode, states, tr } from './local.ts';
import { Modal, Portrait } from './Panels.tsx';
import './tactical.css';

type Props = {
  invite: (agenda: Agenda) => void;
  data: Office;
  ask: (m: Member) => void;
  visit: (m: Member) => void;
  close: () => void;
};
type Filter = 'all' | 'waiting' | 'failed' | 'active' | 'files';
const keyOf = (m: Member) => m.employeeId ?? m.id;
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().trim();
const seat = (m: Member) => (m.badge ? seatCode(m.badge.slot) : '');
const attention = (m: Member) => m.state === 'waiting' || m.state === 'failed';
const filters = [
  ['all', tr({ zh: '全员', en: 'Everyone' })],
  ['active', states.active],
  ['waiting', states.waiting],
  ['failed', states.failed],
  ['files', tr({ zh: '多人读写', en: 'Shared files' })],
] as const;

function indexRoster(members: Member[]) {
  const people = [...members].sort((a, b) => (a.badge?.slot ?? Infinity) - (b.badge?.slot ?? Infinity));
  const byId = new Map(people.map((m) => [m.id, m]));
  const files = new Map<string, Set<string>>();
  for (const m of people)
    for (const file of m.recentFiles ?? []) {
      if (!file) continue;
      if (!files.has(file)) files.set(file, new Set());
      files.get(file)!.add(m.id);
    }
  // An exact project-relative path is the only common fact. The roster makes
  // no claim about which of these people wrote the file or in what order.
  const shared = new Map([...files].filter(([, readers]) => readers.size > 1));
  const linked = new Set([...shared.values()].flatMap((ids) => [...ids]));
  const matches = (m: Member, filter: Filter) =>
    filter === 'all' || (filter === 'files' ? linked.has(m.id) : m.state === filter);
  const search = new Map(
    people.map((m) => [
      m.id,
      normalize(
        [
          seat(m),
          m.name,
          m.nickname,
          m.roomName,
          m.badge?.alias,
          states[m.state],
          m.state,
          m.summary,
          ...(m.recentFiles ?? []),
        ].join(' ')
      ),
    ])
  );
  return { people, byId, shared, linked, matches, search };
}

type Point = { x: number; y: number };
type Node = Point & { m: Member; top: number };
const wireGap = 12;

// Route only the selected person's links. Horizontal runs stay above each bank
// of portraits and vertical runs use the aisle, clear of the seat labels.
function cable(a: Node, b: Node, pitch: number, file: boolean) {
  const offset = file ? -2.6 : 2.6;
  const y1 = a.top - wireGap + offset;
  const y2 = b.top - wireGap + offset;
  const lane = a.x + ((b.x < a.x || (a.x === b.x && a.x > pitch) ? -1 : 1) * pitch) / 2 + offset;
  const x = a.x + offset,
    end = b.x + offset;
  const points = [
    { x, y: a.y },
    { x, y: y1 },
  ];
  if (a.top !== b.top) points.push({ x: lane, y: y1 }, { x: lane, y: y2 });
  points.push({ x: end, y: y2 }, { x: end, y: b.y });
  let d = 'M' + x + ' ' + a.y;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const inset = (to: Point) => {
      const dx = to.x - p.x,
        dy = to.y - p.y;
      const ratio = Math.min(0.5, 10 / (Math.abs(dx) + Math.abs(dy) || 1));
      return p.x + dx * ratio + ' ' + (p.y + dy * ratio);
    };
    d += ' L' + inset(points[i - 1]) + ' Q' + p.x + ' ' + p.y + ' ' + inset(points[i + 1]);
  }
  return d + ' L' + end + ' ' + b.y;
}

function Chart({
  people,
  current,
  matched,
  relatives,
  peers,
  pick,
  ask,
  visit,
}: {
  people: Member[];
  current?: Member;
  matched: Set<string>;
  relatives: Set<string>;
  peers: Set<string>;
  pick: (m: Member) => void;
} & Pick<Props, 'ask' | 'visit'>) {
  const viewport = useRef<HTMLDivElement>(null);
  const [{ w, h }, resize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const host = viewport.current!;
    const measure = () => resize({ w: host.clientWidth, h: host.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  // Keep vacant seats in place when a worker leaves. A small team can use
  // two rows of four without affecting the 406 numbering.
  const slots = people.every((m) => m.badge) ? people.map((m) => m.badge!.slot) : people.map((_, i) => i);
  const lowest = slots[0] ?? 0,
    last = slots.at(-1) ?? 0;
  const first = Math.floor(lowest / 8) === Math.floor(last / 8) ? lowest : Math.floor(lowest / 8) * 8;
  const span = last - first + 1;
  const cols = Math.min(span, w >= 680 && span > 8 ? 8 : w >= 328 && span > 4 ? 4 : 2);
  const rows = Math.ceil(span / cols);
  const pitch = Math.min(156, (w - 20) / cols);
  const height = Math.max(97, Math.min(154, Math.floor((h - 12) / rows)));
  const size = Math.min(66, height - 58, pitch - 30);
  const nodes: Node[] = people.map((m, i) => {
    const cell = slots[i] - first;
    const top = Math.floor(cell / cols) * height + wireGap + 6;
    return { m, top, x: ((cell % cols) + 0.5) * pitch + 10, y: top + size / 2 };
  });
  const focus = nodes.find((n) => n.m.id === current?.id);
  function navigate(e: KeyboardEvent<HTMLButtonElement>, n: Node) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key);
    if (dir < 0) return;
    e.preventDefault();
    const vertical = dir % 2 === 0;
    const axis = vertical ? 'y' : 'x',
      cross = vertical ? 'x' : 'y';
    const sign = dir === 0 || dir === 3 ? -1 : 1;
    let best = Infinity,
      target = -1;
    for (const [i, to] of nodes.entries()) {
      const distance = (to[axis] - n[axis]) * sign;
      if (distance <= 0 || !matched.has(to.m.id)) continue;
      const score = distance + 2 * Math.abs(to[cross] - n[cross]);
      if (score < best) {
        best = score;
        target = i;
      }
    }
    if (target < 0) return;
    pick(nodes[target].m);
    viewport.current?.querySelectorAll<HTMLButtonElement>('.tac-node')[target]?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!focus || !el) return;
    const y = focus.top - 18;
    if (y < el.scrollTop || y + height > el.scrollTop + h) el.scrollTop = Math.max(0, y + (height - h) / 2);
  }, [focus?.m.id, focus?.top, height, h]);

  return (
    <div className="tac-viewport" ref={viewport}>
      <div className="tac-radar" aria-hidden="true">
        <i />
      </div>
      {w > 0 && nodes.length > 0 ? (
        <div
          className="tac-map"
          data-tight={pitch < 106 || undefined}
          style={{ width: pitch * cols + 20, height: rows * height + 8 }}
        >
          <svg aria-hidden="true" className="tac-wires" width="100%" height="100%">
            {focus &&
              nodes.map((n) => (
                <g key={n.m.id}>
                  {relatives.has(n.m.id) && <path d={cable(focus, n, pitch, false)} />}
                  {peers.has(n.m.id) && <path className="tac-file-line" d={cable(focus, n, pitch, true)} />}
                </g>
              ))}
          </svg>
          {nodes.map((n) => {
            const { m, x, top } = n,
              active = n === focus;
            const linked = relatives.has(m.id),
              shared = peers.has(m.id);
            const label = [seat(m), called(m), states[m.state]].join(' ');
            return (
              <button
                type="button"
                key={keyOf(m)}
                className={'tac-node ' + m.state}
                style={{ left: x - pitch / 2 + 6, top, width: pitch - 12 }}
                data-dim={!matched.has(m.id) || undefined}
                data-team={linked || undefined}
                data-file={shared || undefined}
                aria-label={label}
                aria-pressed={active}
                tabIndex={active ? 0 : -1}
                title={[label, m.name !== called(m) && m.name, m.summary, ...(m.recentFiles ?? [])]
                  .filter(Boolean)
                  .join('\n')}
                onClick={(e) => (e.shiftKey ? ask(m) : pick(m))}
                onKeyDown={(e) => navigate(e, n)}
                onDoubleClick={(e) => {
                  if (!e.shiftKey) visit(m);
                }}
              >
                <span className="tac-head" style={{ width: size, height: size }}>
                  <Portrait member={m} />
                  {attention(m) ? (
                    <span className="tac-signal">
                      {m.state === 'waiting' ? <MessageCircleQuestion size={15} /> : <CircleAlert size={15} />}
                    </span>
                  ) : (
                    <i className="status-light" />
                  )}
                  {active && <Scan className="tac-lock" size={size + 14} />}
                </span>
                <b>{called(m)}</b>
                <span className="tac-caption">
                  <code>{seat(m)}</code>
                  <span>{states[m.state]}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p>{tr({ zh: '当前没有员工', en: 'Nobody is here yet' })}</p>
      )}
    </div>
  );
}

const message = tr({ zh: '写消息', en: 'Write' });
const go = tr({ zh: '去工位', en: 'Visit desk' });
const reset = tr({ zh: '清除筛选', en: 'Clear filters' });
const searchLabel = tr({ zh: '姓名、工位或文件', en: 'Name, seat or file' });

export function Tactical({ data, ask, visit, close, invite }: Props) {
  const { people, byId, shared, linked, matches, search } = useMemo(() => indexRoster(data.members), [data.members]);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [path, setPath] = useState('');
  const [choice, choose] = useState('');
  const terms = normalize(query).split(/\s+/);
  const shown = people.filter(
    (m) =>
      matches(m, filter) && (!path || shared.get(path)?.has(m.id)) && terms.every((t) => search.get(m.id)!.includes(t))
  );
  const matched = new Set(shown.map((m) => m.id));
  const current =
    shown.find((m) => keyOf(m) === choice) ??
    shown.find(attention) ??
    shown.find((m) => m.state === 'active' && linked.has(m.id)) ??
    shown.find((m) => m.state === 'active') ??
    shown[0];
  const index = current ? shown.indexOf(current) : -1;
  const parent = current?.parentId ? byId.get(current.parentId) : undefined;
  const children = current ? people.filter((m) => m.parentId === current.id) : [];
  const relatives = new Set(children.map((m) => m.id));
  if (parent) relatives.add(parent.id);
  const files = [...new Set(current?.recentFiles ?? [])].filter(Boolean);
  const peers = new Set<string>();
  for (const file of files) {
    if (path && path !== file) continue;
    for (const id of shared.get(file) ?? []) if (id !== current?.id) peers.add(id);
  }

  function clear() {
    setFilter('all');
    setQuery('');
    setPath('');
    choose('');
  }
  function pick(m: Member) {
    if (!matched.has(m.id)) clear();
    choose(keyOf(m));
  }
  function step(dir: number) {
    if (shown.length) pick(shown[(index + dir + shown.length) % shown.length]);
  }
  function keys(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || e.keyCode === 229 || e.metaKey || e.ctrlKey || e.altKey || !current) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      step(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) (e.shiftKey ? visit : ask)(current);
    }
  }
  function colleague(m: Member) {
    return (
      <button
        type="button"
        className="tac-jump"
        key={m.id}
        onClick={() => pick(m)}
        title={[called(m), m.name, m.summary].filter(Boolean).join('\n')}
      >
        <Portrait member={m} />
        <span>{called(m)}</span>
        <code>{seat(m)}</code>
        <i className={'status-light ' + m.state} title={states[m.state]} />
      </button>
    );
  }
  return (
    <Modal
      kind="tactical"
      title={tr({ zh: '战术扫描', en: 'Tactical scan' })}
      close={close}
      icon={<Radar size={23} />}
      action={
        <>
          <time className="tac-sample" title={tr({ zh: '最近一次读取', en: 'Last snapshot' })}>
            <Clock3 size={14} />
            {clockTime(data.sampledAt)}
          </time>
          <label className="query">
            <Search size={16} />
            <input
              type="search"
              data-initial-focus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                choose('');
              }}
              onKeyDown={keys}
              aria-label={searchLabel}
              placeholder={searchLabel}
            />
          </label>
        </>
      }
    >
      <div className="tac-tools">
        <div className="tac-filters" role="group" aria-label={tr({ zh: '高亮员工', en: 'Highlight people' })}>
          {filters.map(([id, label]) => {
            const count = id === 'files' ? shared.size : people.filter((m) => matches(m, id)).length;
            return (
              <button
                type="button"
                key={id}
                className={'tac-filter ' + id}
                aria-pressed={filter === id}
                onClick={() => {
                  if (id === 'all') clear();
                  else {
                    setFilter(id === filter ? 'all' : id);
                    choose('');
                    setPath('');
                  }
                }}
              >
                {id === 'all' ? (
                  <Users size={15} />
                ) : id === 'files' ? (
                  <FileCode2 size={15} />
                ) : (
                  <i className="status-light" />
                )}
                {label}
                <b>{id === 'files' ? tr({ zh: count + ' 个文件', en: String(count) }) : count}</b>
              </button>
            );
          })}
        </div>
        <div className="tac-paging">
          <button
            type="button"
            className="round"
            disabled={shown.length < 2}
            onClick={() => step(-1)}
            aria-label={tr({ zh: '上一位', en: 'Previous person' })}
          >
            <ChevronLeft size={17} />
          </button>
          <code aria-live="polite">
            {index + 1} / {shown.length}
          </code>
          <button
            type="button"
            className="round"
            disabled={shown.length < 2}
            onClick={() => step(1)}
            aria-label={tr({ zh: '下一位', en: 'Next person' })}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
      {filter === 'files' && (shared.size > 0 || path) && (
        <div className="tac-path">
          <FileCode2 size={15} />
          <select
            value={path}
            aria-label={tr({ zh: '按完整文件路径高亮', en: 'Highlight by exact file path' })}
            title={path}
            onChange={(e) => {
              setPath(e.target.value);
              choose('');
            }}
          >
            <option value="">{tr({ zh: '全部多人读写的文件', en: 'All shared paths' })}</option>
            {path && !shared.has(path) && <option value={path}>{path}</option>}
            {[...shared]
              .sort((a, b) => b[1].size - a[1].size)
              .map(([file, ids]) => (
                <option key={file} value={file}>
                  {tr({ zh: ids.size + ' 人', en: ids.size + ' people' })}　{file}
                </option>
              ))}
          </select>
          {path && <InviteResults data={data} selection={shown} file={path} open={invite} />}
          <button type="button" className="round" aria-label={reset} onClick={clear}>
            <X size={15} />
          </button>
        </div>
      )}
      <div className="tac-body">
        <div className="tac-chart">
          <Chart {...{ people, current, matched, relatives, peers, pick, ask, visit }} />
          <div className="tac-legend">
            <span>
              <i />
              {tr({ zh: '负责人和子任务', en: 'Lead and subagent' })}
            </span>
            <span>
              <i />
              {tr({ zh: '近期读写同一文件', en: 'Same recent file' })}
            </span>
            <small>
              {tr({ zh: '双击去工位　Shift 点选写消息', en: 'Double-click to visit　Shift-click to write' })}
            </small>
          </div>
        </div>
        <aside className="tac-detail" aria-label={tr({ zh: '选中员工', en: 'Selected person' })}>
          {current ? (
            <>
              <div className="tac-contact">
                <div className={'tac-person ' + current.state}>
                  <Portrait member={current} />
                  <div>
                    <h3 title={called(current)}>{called(current)}</h3>
                    <span>
                      {seat(current) && <code>{seat(current)}</code>}
                      <b>{states[current.state]}</b>
                      <time>{age(current.updatedAt, data.sampledAt)}</time>
                    </span>
                  </div>
                </div>
                <div className="tac-buttons">
                  <button type="button" className="action primary" onClick={() => ask(current)}>
                    <MessageCircle size={16} />
                    {message}
                  </button>
                  <button type="button" className="action secondary" onClick={() => visit(current)}>
                    <MapPin size={16} />
                    {go}
                  </button>
                </div>
              </div>
              <div key={keyOf(current)} className="panel-scroll tac-info">
                {current.name !== called(current) && <p className="tac-task">{current.name}</p>}
                {current.summary && <p>{current.summary}</p>}
                {parent && (
                  <section>
                    <h4>
                      <GitFork size={15} />
                      {tr({ zh: '直接负责人', en: 'Reports to' })}
                    </h4>
                    {colleague(parent)}
                  </section>
                )}
                {!!files.length && (
                  <section>
                    <h4>
                      <FileCode2 size={15} />
                      {tr({ zh: '近期读写', en: 'Recent file activity' })}
                    </h4>
                    {files
                      .sort((a, b) => Number(shared.has(b)) - Number(shared.has(a)))
                      .map((file) => {
                        const count = shared.get(file)?.size;
                        const name = file.split('/').pop()!;
                        const folder = file.slice(0, file.lastIndexOf('/') + 1);
                        const title = count
                          ? tr({ zh: '查看读写此文件的员工', en: 'Find people who read or edited this file' })
                          : '';
                        return count ? (
                          <button
                            type="button"
                            key={file}
                            className="tac-file"
                            title={title + '\n' + file}
                            aria-pressed={file === path}
                            onClick={() => {
                              setFilter(file === path ? 'all' : 'files');
                              setPath(file === path ? '' : file);
                              choose(keyOf(current));
                              setQuery('');
                            }}
                          >
                            <code>{name}</code>
                            <Users size={14} />
                            <b>{count}</b>
                            {!!folder && <span>{folder}</span>}
                          </button>
                        ) : (
                          <code className="tac-solo" key={file} title={file}>
                            {file}
                          </code>
                        );
                      })}
                    {peers.size > 0 && (
                      <small>
                        {tr({
                          zh: '记录包含读取和修改，无法据此判断是否冲突。',
                          en: 'Reads and edits are grouped. A shared path alone cannot establish a conflict.',
                        })}
                      </small>
                    )}
                  </section>
                )}
                {!!children.length && (
                  <section>
                    <h4>
                      <GitFork size={15} />
                      {tr({ zh: '直属子任务', en: 'Direct subagents' })} <b>{children.length}</b>
                    </h4>
                    {children.map(colleague)}
                  </section>
                )}
                {!current.summary && !parent && !files.length && !children.length && (
                  <p>{tr({ zh: '暂无任务摘要或关联记录', en: 'No summary or related activity yet' })}</p>
                )}
              </div>
            </>
          ) : (
            <div className="tac-none">
              {people.length > 0 && (
                <>
                  <b>{tr({ zh: '没有匹配的员工', en: 'No matches' })}</b>
                  <button type="button" className="plain" onClick={clear}>
                    {reset}
                  </button>
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </Modal>
  );
}
