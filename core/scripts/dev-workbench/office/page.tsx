import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Box,
  Building2,
  Map,
  UsersRound,
  Search,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  FolderOpen,
  Plus,
  Radio,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { doneStates, type Member, type Job, type Office, type OfficeAction } from './contract.ts';
import { floorPlan, locate, teamSeats, type Desk } from './layout.ts';
import { clockTime, explain, isLead, request, toggleLanguage, tr } from './local.ts';
import { Guide, Levels } from './Panels.tsx';
import { Fullscreen } from './Fullscreen.tsx';
import { Waiting } from './Waiting.tsx';
import { Directory, type DirectoryState } from './Directory.tsx';
import { BadgeEditor } from './BadgeEditor.tsx';
import { Comms } from './Comms.tsx';
import { Tactical } from './Tactical.tsx';
import { Replay } from './Replay.tsx';
import { Cafe } from './Arcade.tsx';
import { OfficeGame } from './arcade.ts';
import { CompanyView } from './Company.tsx';
import { Briefings } from './Briefings.tsx';
import { FloorView } from './Floor.tsx';
import { Discussion } from './Discussion.tsx';
import type { QuestionDraft } from './FloorInput.tsx';
import type { Agenda } from './MeetingInvite.tsx';
import { Meeting } from './Meeting.tsx';
import { Channel } from './RadioRoom.tsx';
import { Studio } from './Studio.tsx';
import { Rooms } from './Rooms.tsx';
import { Inspector } from './Inspector.tsx';
import { TaskLog } from './TaskLog.tsx';
import { Composer, type Draft } from './Assignments.tsx';
import { petsReady } from './pet-portrait.ts';
import './office.css';
import './company.css';
import './fullscreen.css';

const views = [
  { key: 'floor', name: tr({ zh: '全楼', en: 'Floors' }), icon: Building2 },
  { key: 'plan', name: tr({ zh: '406 平面', en: '406 Plan' }), icon: Map },
  { key: 'world', name: '406 3D', icon: Box },
] as const;
type View = (typeof views)[number]['key'];

type Pane =
  | { kind: 'directory'; root?: string; active?: boolean; file?: string; attention?: boolean; filters?: DirectoryState }
  | { kind: 'levels' | 'guide' | 'rooms' | 'cafe' | 'tactical' | 'comms' | 'replay' | 'channel' }
  | { kind: 'discussion'; id?: string; history?: Job[] }
  | { kind: 'meeting'; agenda?: Agenda }
  | { kind: 'studio'; room: string }
  | { kind: 'detail'; member: Member; chat?: boolean }
  | { kind: 'badge'; member: Member; from: Pane | null }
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
    window.addEventListener('focus', wake);
    void poll();
    return () => {
      running = false;
      clearTimeout(timer);
      refreshing.current++;
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('focus', wake);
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
  const [game] = useState(() => new OfficeGame(data.project.id));
  const [order] = useState(() => data.members.filter(isLead).map((m) => m.id));
  const floors = useMemo(() => floorPlan(data, [...data.pins.map((p) => p.id), ...order]), [data, order]);
  const [index, go] = useState(0);
  const level = Math.min(index, floors.length - 1);
  const storeKey = 'office.view.' + data.project.id;
  const [view, switchView] = useState<View>(
    () => views.find((v) => v.key === localStorage.getItem(storeKey))?.key ?? 'floor'
  );
  useEffect(() => {
    localStorage.setItem(storeKey, view);
  }, [storeKey, view]);
  const [group, setGroup] = useState(() =>
    Math.max(0, parseInt(localStorage.getItem(storeKey + '.group') || '0', 10) || 0)
  );
  useEffect(() => {
    localStorage.setItem(storeKey + '.group', String(group));
  }, [storeKey, group]);
  const groups = 1 + Math.floor(Math.max(0, ...data.members.map((m, i) => m.badge?.slot ?? i)) / 8);
  const page = Math.min(group, groups - 1);
  const [destination, setDestination] = useState<{ id: string; desk: Desk; instant?: boolean }>();
  const [tap, setTap] = useState<{ id: string }>();
  const [pane, open] = useState<Pane | null>(null);
  // Unsent topics belong to this open workspace only. Never put their
  // contents in persistent web storage or in another project's state.
  const [meetingDraft, saveMeetingDraft] = useState<Agenda>();
  const [questionDrafts, saveQuestions] = useState<Record<string, QuestionDraft>>({});
  const [last, setLast] = useState('');
  const active = data.members.filter((m) => m.state === 'active').length;
  const approvals = data.jobs.filter((j) => j.state === 'approval').length;
  const jobs = data.jobs.filter((j) => !doneStates.has(j.state)).length;
  const close = () => open(null);
  const play = {
    game,
    cafe: () => {
      game.serve();
      open({ kind: 'cafe' });
    },
    tactical: () => open({ kind: 'tactical' }),
  };
  const edit = (member: Member) => open({ kind: 'badge', member, from: pane });
  function resetDestination() {
    setDestination(undefined);
    setTap(undefined);
  }
  function changeFloor(n: number) {
    go(n);
    setLast('');
    switchView('floor');
    resetDestination();
    close();
  }
  function changeGroup(n: number) {
    setGroup(n);
    setLast('');
    resetDestination();
  }
  function changeView(next: View) {
    if (view === next) return;
    if (view === 'floor' || next === 'floor') {
      resetDestination();
      const m = data.members.find((m) => m.id === last);
      if (m) {
        const loc = locate(floors, m.id);
        if (loc && m.badge) {
          go(loc.floor);
          setGroup(Math.floor(m.badge.slot / 8));
          setDestination({ id: m.id, desk: loc.desk, instant: true });
        }
      }
    }
    switchView(next);
  }
  function visit(m: Member, instant = false) {
    const loc = locate(floors, m.id);
    if (!loc) return;
    go(loc.floor);
    if (m.badge) setGroup(Math.floor(m.badge.slot / 8));
    setLast(m.id);
    setTap(undefined);
    setDestination({ id: m.id, desk: loc.desk, instant });
    close();
  }
  function inspect(member: Member, chat = false) {
    setLast(member.id);
    const employee = member.employeeId ? data.employees.find((e) => e.id === member.employeeId) : undefined;
    if (employee && !employee.threadId) return assign({ employee });
    if (chat && !isLead(member) && data.employees.some((e) => e.threadId === member.rootId)) return assign({ member });
    open({ kind: 'detail', member, chat });
  }
  function ask(member: Member) {
    visit(member, true);
    inspect(member, !member.offDuty);
  }
  const invite = (agenda?: Agenda) => open({ kind: 'meeting', agenda });
  const channel = () => open({ kind: 'channel' });
  const discussion = (id?: string, history?: Job[]) => open({ kind: 'discussion', id, history });
  const ongoing = [
    ...new Set(data.jobs.flatMap((j) => (j.discussion && j.runId && !doneStates.has(j.state) ? [j.runId] : []))),
  ];
  function meeting(fresh = false) {
    if (!fresh && ongoing.length) discussion(ongoing.length === 1 ? ongoing[0] : undefined);
    else open({ kind: 'meeting' });
  }
  function tasks() {
    open({ kind: 'tasks' });
  }
  function waiting() {
    open({ kind: 'directory', filters: { root: '', mode: 'waiting', query: '', choice: '' } });
  }
  function assign(draft?: Draft) {
    open({ kind: 'assign', draft });
  }
  // A visible seat must be addressable on the first frame, including after a reload.
  useLayoutEffect(() => {
    if (pane) return;
    function key(e: KeyboardEvent) {
      if (
        e.repeat ||
        ((e.metaKey || e.ctrlKey) && e.code !== 'KeyK') ||
        e.altKey ||
        e.isComposing ||
        e.defaultPrevented ||
        (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]'))
      )
        return;
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK') open({ kind: 'directory' });
      else if (e.code === 'KeyH') open({ kind: 'comms' });
      else if (e.code === 'KeyZ') open({ kind: 'tactical' });
      else if (e.code === 'KeyY') open({ kind: 'replay' });
      else if (e.code === 'KeyG') changeView(view === 'plan' ? 'world' : 'plan');
      else if (/^Digit[1-8]$/.test(e.code) && !e.shiftKey) {
        const slot = (view === 'floor' ? 0 : page) * 8 + Number(e.code.slice(-1)) - 1;
        const member = data.members.find((m, i) => (m.badge?.slot ?? i) === slot);
        if (!member) return;
        ask(member);
      } else if (e.code === 'Slash') open(e.shiftKey ? { kind: 'guide' } : { kind: 'directory' });
      else if (e.code === 'KeyR') open({ kind: 'directory', attention: true });
      else if (e.code === 'KeyN') assign();
      else if (e.code === 'KeyI') channel();
      else if (e.code === 'KeyM') meeting(e.shiftKey);
      else if (e.code === 'KeyT') tasks();
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  return (
    <>
      <header className="topbar">
        <div className="brand">
          <img src="/icon.svg" width="36" height="36" alt="" />
          <h1>{tr({ zh: 'AI 办公室', en: 'AI Office' })}</h1>
        </div>
        {data.projects.length > 1 ? (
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
        ) : (
          <span className="project">
            <b>{data.project.name}</b>
          </span>
        )}
        <button
          className={'active-count ' + (error ? 'failed' : active ? 'active' : '')}
          onClick={() => open({ kind: 'directory', active: !error })}
          title={tr({ zh: '本机同步于 ', en: 'Local update ' }) + clockTime(data.sampledAt)}
        >
          {error ? <WifiOff size={16} /> : <i className="status-light" />}
          {error ? tr({ zh: '连接中断', en: 'Offline' }) : tr({ zh: active + ' 人工作中', en: active + ' working' })}
        </button>
        <div className="office-views" role="group" aria-label={tr({ zh: '视角', en: 'View' })}>
          {views.map(({ key, name, icon: Icon }) => (
            <button
              key={key}
              className={'view-' + key}
              aria-pressed={view === key}
              title={name}
              aria-label={name}
              onClick={() => changeView(key)}
            >
              <Icon size={16} />
              <span>{name}</span>
            </button>
          ))}
        </div>
        <nav>
          <button
            className="top-link directory-button"
            title={tr({ zh: '找人 ( / 或 ⌘ K )', en: 'Find people ( / or ⌘ K )' })}
            aria-keyshortcuts="/ Meta+k Control+k"
            onClick={() => open({ kind: 'directory' })}
            aria-label={tr({ zh: '员工名册', en: 'Directory' })}
          >
            <Search size={18} />
            <span>{tr({ zh: '找人', en: 'Find' })}</span>
            <small>{data.members.length}</small>
          </button>
          <button
            className="top-link top-meeting"
            onClick={(e) => meeting(e.shiftKey)}
            title={
              ongoing.length
                ? tr({ zh: '查看讨论 (M)　新会议 (Shift M)', en: 'Discussion (M)　New meeting (Shift M)' })
                : tr({ zh: '会议室 (M)', en: 'Meeting (M)' })
            }
            aria-label={tr({ zh: '会议室', en: 'Meeting' })}
          >
            <UsersRound size={18} />
            <span>{tr({ zh: '会议', en: 'Meet' })}</span>
            {ongoing.length > 0 && (
              <i className="status-light active" aria-label={tr({ zh: '有进行中的讨论', en: 'Active discussion' })} />
            )}
          </button>
          <button
            className="top-link top-channel"
            onClick={channel}
            aria-label={tr({ zh: '实时协作', en: 'Live channel' })}
            title={tr({ zh: '实时协作与会议回放 (I)', en: 'Live channel and replay (I)' })}
            aria-keyshortcuts="i"
            data-live={!!data.channel}
          >
            <Radio size={18} />
            <span>{tr({ zh: '频道', en: 'Live' })}</span>
            {data.channel && <small>{data.channel.count}</small>}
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
            className="round office-language"
            title={tr({ zh: '切换到英文', en: 'Switch to Chinese' })}
            onClick={toggleLanguage}
          >
            {tr({ zh: 'EN', en: '中文' })}
          </button>
          <Fullscreen />
          <button
            className="round help"
            onClick={() => open({ kind: 'guide' })}
            aria-label={tr({ zh: '办公室指南', en: 'Office guide' })}
          >
            <CircleHelp size={20} />
          </button>
        </nav>
      </header>
      {!error && <Waiting data={data} ask={ask} visit={visit} more={waiting} disabled={!!pane} game={game} />}
      {error && (
        <aside className="lost" role="alert">
          {error}
          <button className="plain" onClick={() => location.reload()}>
            {tr({ zh: '刷新', en: 'Refresh' })}
          </button>
        </aside>
      )}
      {view !== 'floor' ? (
        <CompanyView
          {...play}
          data={data}
          mode={view}
          group={page}
          groups={groups}
          changeGroup={changeGroup}
          switchPlan={() => changeView('plan')}
          blocked={!!pane}
          destination={destination}
          tap={tap}
          visit={visit}
          inspect={inspect}
          ask={ask}
          edit={edit}
          assign={() => assign()}
          directory={() => open({ kind: 'directory' })}
        />
      ) : (
        <div className="workspace">
          <div className="plan-area">
            <FloorView
              {...play}
              waiting={data.members.filter((m) => m.state === 'waiting').length}
              openWaiting={waiting}
              messages={data.jobs.filter((j) => j.chat && !j.archived)}
              project={data.project.id}
              floor={floors[level]}
              level={level}
              count={floors.length}
              blocked={!!pane}
              destination={destination}
              change={changeFloor}
              inspect={inspect}
              ask={ask}
              tap={tap}
              team={(room) => open({ kind: 'studio', room })}
              live={data.channel}
              meet={data.channel ? channel : () => meeting()}
              channel={channel}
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
      )}
      {pane?.kind === 'comms' && <Comms data={data} ask={ask} visit={visit} close={close} />}
      {pane?.kind === 'tactical' && <Tactical invite={invite} data={data} ask={ask} visit={visit} close={close} />}
      {pane?.kind === 'replay' && <Replay data={data} ask={ask} visit={visit} close={close} />}
      {pane?.kind === 'cafe' && (
        <Cafe
          data={data}
          game={game}
          world={view === 'world'}
          close={close}
          visit={visit}
          attention={() => open({ kind: 'directory', attention: true })}
        />
      )}
      {pane?.kind === 'badge' && (
        <BadgeEditor
          data={data}
          member={pane.member}
          act={act}
          close={() => open(pane.from)}
          saved={(slot) => {
            if (pane.from?.kind === 'detail' || !pane.from) {
              visit(pane.member, true);
              setGroup(Math.floor(slot / 8));
            }
            open(pane.from);
          }}
        />
      )}
      {pane?.kind === 'discussion' && (
        <Discussion
          data={data}
          drafts={questionDrafts}
          saveDraft={(id, value) =>
            saveQuestions((all) => {
              const next = { ...all };
              if (value.text || value.target) next[id] = value;
              else delete next[id];
              return next;
            })
          }
          act={act}
          close={close}
          tasks={tasks}
          visit={visit}
          selected={pane.id}
          history={pane.history}
          meeting={invite}
          assign={(previous) => assign({ previous })}
        />
      )}
      {pane?.kind === 'channel' && <Channel project={data.project.id} close={close} paused={data.paused} onAir={data.channel?.id} />}
      {pane?.kind === 'meeting' && (
        <Meeting
          channel={channel}
          initial={pane.agenda}
          saved={meetingDraft}
          save={saveMeetingDraft}
          discussion={discussion}
          data={data}
          act={act}
          close={close}
          tasks={tasks}
          visit={visit}
        />
      )}
      {pane?.kind === 'studio' && (
        <Studio
          data={data}
          room={pane.room}
          floors={floors}
          close={close}
          visit={visit}
          directory={() => open({ kind: 'directory', root: pane.room })}
          assign={() => assign()}
        />
      )}
      {pane?.kind === 'directory' && (
        <Directory
          invite={invite}
          data={data}
          floors={floors}
          tool={(kind) => open({ kind })}
          filter={pane.root}
          activeOnly={pane.active}
          attention={pane.attention}
          file={pane.file}
          ask={ask}
          filters={pane.filters}
          edit={(member, filters) => open({ kind: 'badge', member, from: { kind: 'directory', filters } })}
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
          key={pane.member.id}
          act={act}
          initial={pane.member}
          startChat={pane.chat}
          customize={edit}
          peers={(file) => open({ kind: 'directory', file })}
          tap={() => {
            setTap({ id: pane.member.id });
            close();
          }}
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
        <TaskLog
          discussion={discussion}
          data={data}
          act={act}
          close={close}
          assign={assign}
          visit={visit}
          workflows={pane.workflows}
        />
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
  const [project, change] = useState(
    () => document.querySelector<HTMLMetaElement>('meta[name="office-project"]')?.content || 'local'
  );
  return <Workspace key={project} project={project} change={change} />;
}

// Portrait canvases are drawn once, after the small local B2 atlas is decoded.
void petsReady.catch(() => {}).then(() => createRoot(document.getElementById('office')!).render(<App />));
