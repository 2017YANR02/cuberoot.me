import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ChevronDown,
  CircleHelp,
  ClipboardList,
  FolderOpen,
  Plus,
  RefreshCw,
  UsersRound,
  WifiOff,
} from 'lucide-react';
import { doneStates, type Member, type Office, type OfficeAction } from './contract.ts';
import { floorPlan, locate, teamSeats, type Desk } from './layout.ts';
import { clockTime, explain, isLead, request, tr } from './local.ts';
import { Directory, Guide, Levels } from './Panels.tsx';
import { Briefings } from './Briefings.tsx';
import { FloorView } from './Floor.tsx';
import { Rooms } from './Rooms.tsx';
import { Inspector } from './Inspector.tsx';
import { TaskLog } from './TaskLog.tsx';
import { Composer, type Draft } from './Assignments.tsx';
import './office.css';

type Pane =
  | { kind: 'directory'; root?: string; active?: boolean }
  | { kind: 'levels' | 'guide' | 'rooms' }
  | { kind: 'detail'; member: Member }
  | { kind: 'tasks'; workflows?: boolean }
  | { kind: 'assign'; draft?: Draft };

function Workspace({ project, change }: { project: string; change: (value: string) => void }) {
  const [data, show] = useState<Office>();
  const [error, warn] = useState('');
  const refreshing = useRef(0);
  const refresh = useCallback(async () => {
    const ticket = ++refreshing.current;
    try {
      const next = await request<Office>(project, 'state');
      if (ticket === refreshing.current) {
        show(next);
        warn('');
      }
    } catch (error) {
      if (ticket === refreshing.current) warn(explain(error));
    }
  }, [project]);
  useEffect(() => {
    let timer: number;
    let running = true;
    const poll = async () => {
      if (!document.hidden || !refreshing.current) await refresh();
      if (running) timer = window.setTimeout(poll, document.hidden ? 18000 : 2500);
    };
    const wake = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', wake);
    void poll();
    return () => {
      running = false;
      clearTimeout(timer);
      refreshing.current++;
      document.removeEventListener('visibilitychange', wake);
    };
  }, [refresh]);
  async function act(command: OfficeAction) {
    await request(project, 'act', command);
    await refresh();
  }
  if (!data)
    return (
      <div className="start">
        <img src="/icon.svg" width="52" height="52" alt="" />
        <h1>{tr({ zh: 'AI 办公室', en: 'AI Office' })}</h1>
        <p>{error || tr({ zh: '正在读取本机 Codex 会话', en: 'Loading local Codex sessions' })}</p>
        {error && (
          <button className="action primary" onClick={() => location.reload()}>
            <RefreshCw size={15} />
            {tr({ zh: '重新连接', en: 'Reconnect' })}
          </button>
        )}
      </div>
    );
  return <OfficeView data={data} act={act} change={change} error={error} />;
}

function OfficeView({
  data,
  act,
  change,
  error,
}: {
  data: Office;
  act: (action: OfficeAction) => Promise<void>;
  change: (value: string) => void;
  error: string;
}) {
  const [order] = useState(() => data.members.filter(isLead).map((m) => m.id));
  const floors = useMemo(() => floorPlan(data, [...data.pins.map((p) => p.id), ...order]), [data, order]);
  const [index, go] = useState(0);
  const level = Math.min(index, floors.length - 1);
  const [destination, setDestination] = useState<{ id: string; desk: Desk }>();
  const [pane, open] = useState<Pane | null>(null);
  const active = data.members.filter((m) => m.state === 'active').length;
  const approvals = data.jobs.filter((j) => j.state === 'approval').length;
  const jobs = data.jobs.filter((j) => !doneStates.has(j.state)).length;
  const close = () => open(null);
  function changeFloor(n: number) {
    go(n);
    setDestination(undefined);
    close();
  }
  function visit(m: Member) {
    const loc = locate(floors, m.id);
    if (!loc) return;
    go(loc.floor);
    setDestination({ id: m.id, desk: loc.desk });
    close();
  }
  function tasks() {
    open({ kind: 'tasks' });
  }
  function assign(draft?: Draft) {
    open({ kind: 'assign', draft });
  }
  useEffect(() => {
    if (pane) return;
    function key(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.isComposing ||
        e.defaultPrevented ||
        (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]'))
      )
        return;
      if (e.code === 'Slash') open(e.shiftKey ? { kind: 'guide' } : { kind: 'directory' });
      else if (e.code === 'KeyN') assign();
      else if (e.code === 'KeyT') tasks();
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [pane]);
  return (
    <>
      <header className="topbar">
        <div className="brand">
          <img src="/icon.svg" width="36" height="36" alt="" />
          <h1>{tr({ zh: 'AI 办公室', en: 'AI Office' })}</h1>
        </div>
        <label className="project">
          <FolderOpen size={17} />
          <b>{data.project.name}</b>
          <ChevronDown size={15} />
          <select
            aria-label={tr({ zh: '切换项目', en: 'Switch project' })}
            value={data.project.id}
            onChange={(e) => change(e.target.value)}
          >
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className={'active-count ' + (error ? 'failed' : active ? 'active' : '')}
          onClick={() => open({ kind: 'directory', active: !error })}
          title={tr({ zh: '本机同步于 ', en: 'Local update ' }) + clockTime(data.sampledAt)}
        >
          {error ? <WifiOff size={16} /> : <i className="status-light" />}
          {error ? tr({ zh: '连接中断', en: 'Offline' }) : tr({ zh: active + ' 人工作中', en: active + ' working' })}
        </button>
        <nav>
          <button
            className="top-link directory-button"
            onClick={() => open({ kind: 'directory' })}
            aria-label={tr({ zh: '员工名册', en: 'Directory' })}
          >
            <UsersRound size={18} />
            <span>{tr({ zh: '员工', en: 'People' })}</span>
            <small>{data.members.length}</small>
          </button>
          <button className="top-link" onClick={tasks} aria-label={tr({ zh: '任务', en: 'Tasks' })}>
            <ClipboardList size={18} />
            <span>{tr({ zh: '任务', en: 'Tasks' })}</span>
            {approvals ? (
              <small className="hold">{tr({ zh: approvals + ' 待确认', en: approvals + ' to review' })}</small>
            ) : data.paused ? (
              <small className="hold">{tr({ zh: '已暂停', en: 'Paused' })}</small>
            ) : (
              !!jobs && <small className="in-progress">{jobs}</small>
            )}
          </button>
          <button
            className="action primary create-task"
            onClick={() => assign()}
            disabled={!!error}
            aria-label={tr({ zh: '分配任务', en: 'Assign task' })}
          >
            <Plus size={18} />
            <span>{tr({ zh: '分配任务', en: 'Assign task' })}</span>
          </button>
          <button
            className="round help"
            onClick={() => open({ kind: 'guide' })}
            aria-label={tr({ zh: '办公室指南', en: 'Office guide' })}
          >
            <CircleHelp size={20} />
          </button>
        </nav>
      </header>
      {error && (
        <aside className="lost" role="alert">
          {error}
          <button className="plain" onClick={() => location.reload()}>
            {tr({ zh: '刷新', en: 'Refresh' })}
          </button>
        </aside>
      )}
      <div className="workspace">
        <div className="plan-area">
          <FloorView
            project={data.project.id}
            floor={floors[level]}
            level={level}
            count={floors.length}
            blocked={!!pane}
            destination={destination}
            change={changeFloor}
            inspect={(member) => {
              const employee = member.employeeId ? data.employees.find((e) => e.id === member.employeeId) : undefined;
              if (employee && !employee.threadId) assign({ employee });
              else open({ kind: 'detail', member });
            }}
            team={(root) => open({ kind: 'directory', root })}
            tasks={tasks}
            floors={() => open({ kind: 'levels' })}
            assign={() => assign()}
          />
        </div>
        <Briefings
          key={level}
          floor={floors[level]}
          sampledAt={data.sampledAt}
          visit={visit}
          directory={() => open({ kind: 'directory' })}
        />
      </div>
      {pane?.kind === 'directory' && (
        <Directory
          data={data}
          floors={floors}
          filter={pane.root}
          activeOnly={pane.active}
          rooms={() => open({ kind: 'rooms' })}
          close={close}
          visit={visit}
        />
      )}
      {pane?.kind === 'rooms' && (
        <Rooms data={data} act={act} close={() => open({ kind: 'directory' })} show={() => changeFloor(0)} />
      )}
      {pane?.kind === 'levels' && <Levels floors={floors} level={level} close={close} choose={changeFloor} />}
      {pane?.kind === 'guide' && <Guide close={close} />}
      {pane?.kind === 'detail' && (
        <Inspector
          initial={pane.member}
          team={teamSeats(floors, pane.member)}
          visit={visit}
          directory={(root) => open({ kind: 'directory', root })}
          data={data}
          close={close}
          assign={(member) => assign({ member })}
          clone={(clone) => assign({ clone })}
        />
      )}
      {pane?.kind === 'tasks' && (
        <TaskLog data={data} act={act} close={close} assign={assign} visit={visit} workflows={pane.workflows} />
      )}
      {pane?.kind === 'assign' && (
        <Composer
          data={data}
          act={act}
          close={close}
          draft={pane.draft}
          done={(workflows) => open({ kind: 'tasks', workflows })}
        />
      )}
    </>
  );
}

function App() {
  const [project, change] = useState('local');
  return <Workspace key={project} project={project} change={change} />;
}

createRoot(document.getElementById('office')!).render(<App />);
