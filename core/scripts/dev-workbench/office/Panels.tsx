import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useDialogMotion } from '@cuberoot/timer-ui/dialog-motion';
import { useModalDismiss } from '@cuberoot/timer-ui/modal-dismiss';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  DoorOpen,
  Globe2,
  Layers,
  Pin,
  Search,
  UsersRound,
  X,
} from 'lucide-react';
import type { Member, Office, WorkState } from './contract.ts';
import { cleanTitle, display, isLead, states, toggleLanguage, tr } from './local.ts';
import { hash, locate, type Floor } from './layout.ts';
import { drawPortrait } from './people.ts';

export function Modal({
  title,
  close,
  children,
  kind = '',
  action,
  busy = false,
  icon,
  guard,
}: {
  title: ReactNode;
  close: () => void;
  children: ReactNode;
  kind?: string;
  action?: ReactNode;
  busy?: boolean;
  icon?: ReactNode;
  guard?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const motion = useDialogMotion(close, { sheet: true });
  const dismiss = guard ?? motion.close;
  const backdrop = useModalDismiss(dismiss, busy);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const focus = node.querySelector<HTMLElement>('[data-initial-focus]');
    focus?.focus({ preventScroll: true });
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="office-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) dismiss();
      }}
    >
      <div className="veil" ref={motion.motionRef} {...backdrop}>
        <section className={'panel ' + kind}>
          <div className="panel-head">
            {icon}
            <h2 id="office-title">{title}</h2>
            <div className="panel-actions">{action}</div>
            <button
              type="button"
              className="round close touch-target"
              disabled={busy}
              aria-label={tr({ zh: '关闭', en: 'Close' })}
              onClick={dismiss}
            >
              <X size={19} />
            </button>
          </div>
          {children}
        </section>
      </div>
    </dialog>
  );
}

export function Portrait({ member }: { member: Member }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.setTransform(2, 0, 0, 2, 52, 52);
    drawPortrait(c, hash(member.employeeId ?? member.id));
  }, [member.id, member.employeeId]);
  return <canvas ref={ref} width={104} height={104} aria-hidden="true" className="portrait" />;
}

export function Status({ state }: { state: WorkState }) {
  return (
    <span className={'work-state ' + state}>
      <i className="status-light" />
      {states[state]}
    </span>
  );
}

export function Directory({
  data,
  floors,
  filter,
  close,
  visit,
  rooms,
  activeOnly = false,
}: {
  data: Office;
  floors: Floor[];
  filter?: string;
  close: () => void;
  visit: (m: Member) => void;
  rooms: () => void;
  activeOnly?: boolean;
}) {
  const [root, setRoot] = useState(filter ?? '');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState(activeOnly ? 'active' : '');
  const leads = data.members.filter(isLead);
  const byId = new Map(data.members.map((m) => [m.id, m]));
  const selected = data.members.filter(
    (m) =>
      (!root || (root === 'employees' ? !!m.employeeId : m.rootId === root)) &&
      (!mode || m.state === mode) &&
      [display(m), m.name, m.summary, byId.get(m.rootId)?.name, byId.get(m.rootId)?.roomName]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  );
  const show = selected
    .map((m) => ({ m, loc: locate(floors, m.id) }))
    .sort(
      (a, b) =>
        (a.loc?.floor ?? 0) - (b.loc?.floor ?? 0) ||
        (a.loc?.desk.room ?? 0) - (b.loc?.desk.room ?? 0) ||
        (a.loc?.desk.index ?? 0) - (b.loc?.desk.index ?? 0)
    );
  return (
    <Modal
      title={tr({ zh: '员工名册', en: 'Directory' })}
      close={close}
      icon={<UsersRound size={21} />}
      kind="directory"
      action={
        <button className="plain" onClick={rooms}>
          <Pin size={15} />
          {tr({ zh: '管理工作室', en: 'Manage rooms' })}
        </button>
      }
    >
      <div className="tools">
        <label className="query">
          <Search size={17} />
          <input
            type="search"
            data-initial-focus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr({ zh: '搜索员工、任务或进展', en: 'Find a person, task or update' })}
          />
        </label>
        <select
          aria-label={tr({ zh: '选择团队', en: 'Team' })}
          value={root}
          onChange={(e) => setRoot(e.target.value)}
        >
          <option value="">{tr({ zh: '全部团队', en: 'All teams' })}</option>
          {data.employees.length > 0 && <option value="employees">{tr({ zh: '常驻员工', en: 'Employees' })}</option>}
          {leads.map((m) => (
            <option key={m.id} value={m.id}>
              {m.roomName || m.name}
            </option>
          ))}
        </select>
        <select aria-label={tr({ zh: '状态', en: 'Status' })} value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="">{tr({ zh: '全部状态', en: 'All states' })}</option>
          {Object.entries(states).map(([s, name]) => (
            <option value={s} key={s}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="total">
        <b>{tr({ zh: show.length + ' 位员工', en: show.length + ' people' })}</b>
        <span>{tr({ zh: '选择员工，走到对应工位', en: 'Choose someone to visit their desk' })}</span>
      </div>
      <div className="panel-scroll directory-list">
        {show.map(({ m, loc }) => (
          <button key={m.id} className="directory-row" onClick={() => visit(m)}>
            <Portrait member={m} />
            <span className="who">
              <span>
                <b>{m.roomName || display(m)}</b>
                {(m.nickname || m.roomName) && <code>{m.name}</code>}
              </span>
              <span className="sub">{m.summary || (m.parentId ? byId.get(m.parentId)?.name : m.model)}</span>
            </span>
            <Status state={m.state} />
            <code className="desk-number">
              {loc && loc.floor + 1 + 'F  ' + String.fromCharCode(65 + loc.desk.room) + (loc.desk.index + 1)}
            </code>
            <ChevronRight size={16} />
          </button>
        ))}
        {!show.length && (
          <div className="empty-message">{tr({ zh: '没有符合条件的员工', en: 'No matching employees' })}</div>
        )}
      </div>
    </Modal>
  );
}

export function Levels({
  floors,
  level,
  close,
  choose,
}: {
  floors: Floor[];
  level: number;
  close: () => void;
  choose: (n: number) => void;
}) {
  return (
    <Modal title={tr({ zh: '选择楼层', en: 'Floors' })} close={close} icon={<Layers size={20} />}>
      <div className="panel-scroll levels">
        {floors.map((floor, i) => (
          <button key={i} className="level-row" onClick={() => choose(i)}>
            <b>{i + 1}F</b>
            <span>
              {[
                ...new Set(
                  floor.map((r) => (r?.shared ? tr({ zh: '常驻员工', en: 'Employees' }) : r && cleanTitle(r.lead)))
                ),
              ].join(' / ')}
            </span>
            {i === level ? <Check size={19} /> : <ArrowRight size={18} />}
          </button>
        ))}
      </div>
    </Modal>
  );
}

export function Guide({ close }: { close: () => void }) {
  return (
    <Modal title={tr({ zh: '办公室指南', en: 'Office guide' })} icon={<DoorOpen size={22} />} close={close}>
      <div className="panel-scroll guide">
        <h3>{tr({ zh: '走到工位', en: 'Visit a desk' })}</h3>
        <dl>
          <dt>W A S D</dt>
          <dd>
            {tr({
              zh: '用方向键也能走。点击地面或工位可自动绕开家具。',
              en: 'Arrow keys also work. Click the floor or a desk to walk there.',
            })}
          </dd>
          <dt>E</dt>
          <dd>
            {tr({
              zh: '靠近电脑查看工作，再按 E 或 Esc 离开。会议桌可查看任务。',
              en: 'Inspect a nearby computer. E or Esc closes it. The meeting table opens Tasks.',
            })}
          </dd>
          <dt>[　]</dt>
          <dd>
            {tr({
              zh: '查看电脑时，沿同一团队前往上一台或下一台，点工位序号查看名册。A 和 D 翻看图片。',
              en: 'Visit the previous or next teammate, or click the desk number to see the team. Use A and D for images.',
            })}
          </dd>
          <dt>/</dt>
          <dd>
            {tr({
              zh: '在名册搜索全楼员工，选择后自动到达工位。',
              en: 'Find people on any floor, then select one to walk over.',
            })}
          </dd>
          <dt>+ − 0</dt>
          <dd>
            {tr({
              zh: '缩放或复位。也可滚轮缩放、拖动画布。',
              en: 'Zoom or reset. You can also scroll to zoom and drag to pan.',
            })}
          </dd>
          <dt>N</dt>
          <dd>{tr({ zh: '新建任务。用 T 查看任务记录。', en: 'Assign a task. Press T for the task log.' })}</dd>
        </dl>
        <h3>{tr({ zh: '分配和交接', en: 'Assignments and handoffs' })}</h3>
        <p>
          {tr({
            zh: '常驻员工保留姓名、职责和会话。一个人按顺序接单，不同员工可并行，办公室每个项目同时最多运行四单，其中最多一单可写。选择前序任务可把结果摘要交给下一位。',
            en: 'Employees keep their name, role and thread. Each works in order. Up to four jobs run per project, with one writer at a time. Dependencies pass summaries to the next person.',
          })}
        </p>
        <p>
          {tr({
            zh: '在「任务 / 流程」可以保存分工。增加一步时默认等待上一步，点掉前序任务可改为并行。勾选多位前序员工时，会等他们都完成后再开始。也可以让某一步等你确认，届时在任务记录查看交接内容，再点「确认派发」。',
            en: 'Save workflows in Tasks. Each new step waits for the last one by default. Clear its dependencies to run in parallel, or select several to wait for all of them. Require review to inspect handoffs in Tasks before approving a step.',
          })}
        </p>
        <p>
          {tr({
            zh: '每次派发都会单独记录。点击任务记录里的分工图查看各步回复，「复用这组分工」会打开新草稿。归档会保留回复和交接关系。',
            en: 'Select a step in Tasks to read its result. Reusing a group opens a fresh draft. Archiving keeps its replies and handoffs.',
          })}
        </p>
        <p>
          {tr({
            zh: '桌面会话通过 Codex 原队列接收任务。子任务交给对应负责人转达。排队不代表已开工，回合结束也不代表工作通过验收。',
            en: 'Desktop threads receive tasks through the Codex queue. A lead relays requests to subagents. Queued work may not have started, and a completed turn still needs review.',
          })}
        </p>
        <h3>{tr({ zh: '本机数据', en: 'Local data' })}</h3>
        <p>
          {tr({
            zh: '显示所选项目的近期主会话、当轮子任务和常驻员工。在名册的「管理工作室」可固定其他会话或改门牌。状态、活动和图片来自本机 Codex。五分钟无新事件会标为暂无更新。缩略图显示路径当前的文件。',
            en: 'The floor shows recent project conversations, their current team and employees. Pin other threads and change door signs in Directory → Manage rooms. Local Codex supplies activity and previews. Five minutes without an update is marked accordingly. Previews reflect current file contents.',
          })}
        </p>
        <p>
          {tr({
            zh: '关网页后，本机服务会继续处理已派任务。退出 Mac 应用时如果有任务在运行，请选择继续运行。服务重启后，在「任务」里手动恢复未派的任务。',
            en: 'Closing the browser tab leaves work running. In the Mac app, choose Keep Running while work is active. After a server restart, resume pending dispatches in Tasks.',
          })}
        </p>
        <div className="button-row">
          <button className="action secondary" onClick={toggleLanguage}>
            <Globe2 size={16} />
            {tr({ zh: 'English', en: '简体中文' })}
          </button>
          <a
            className="plain"
            href="https://developers.openai.com/codex/app-server/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Codex App Server <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </Modal>
  );
}
