import { InviteResults, type Agenda } from './MeetingInvite.tsx';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Badge, MessageCircle, Pin, Search, Radar, Radio, History } from 'lucide-react';
import { lookFor } from './appearance.ts';
import { deskStyles } from './workstation.ts';
import { called, cleanTitle, isLead, seatCode, states, tr } from './local.ts';
import { locate, lookOf, type Floor } from './layout.ts';
import type { Member, Office } from './contract.ts';
import { Modal, Portrait, Status } from './Panels.tsx';

export interface DirectoryState {
  root: string;
  query: string;
  mode: string;
  file?: string;
  choice: string;
}
type Props = {
  invite: (agenda: Agenda) => void;
  filters?: DirectoryState;
  data: Office;
  floors: Floor[];
  filter?: string;
  close: () => void;
  visit: (m: Member) => void;
  ask: (m: Member) => void;
  edit: (m: Member, filters: DirectoryState) => void;
  rooms: () => void;
  tool: (kind: 'comms' | 'tactical' | 'replay') => void;
  activeOnly?: boolean;
  file?: string;
  attention?: boolean;
};

const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const leaf = (s?: string) => s?.split('/').pop();

function candidates(data: Office, floors: Floor[], root: string, mode: string, query: string, file?: string) {
  const byId = new Map(data.members.map((m) => [m.id, m]));
  const tokens = normalize(query).split(' ').filter(Boolean);
  const jobs = new Map<string, string[]>();
  for (const job of data.jobs.slice().reverse()) {
    if (job.archived) continue;
    const id = job.delegate ?? job.threadId ?? job.employeeId;
    if (!id) continue;
    const texts = jobs.get(id) ?? [];
    if (texts.length < 3 && !texts.includes(job.text)) {
      texts.push(job.text);
      jobs.set(id, texts);
    }
  }
  const found = [];
  for (const m of data.members) {
    if (root && (root === 'employees' ? !m.employeeId : m.rootId !== root)) continue;
    if (
      mode === 'attention'
        ? !['waiting', 'failed'].includes(m.state)
        : mode === 'offDuty'
          ? !m.offDuty
          : mode === 'pinned'
            ? !m.badge?.pinned
            : mode && mode !== m.state
    )
      continue;
    if (file && !m.recentFiles?.includes(file)) continue;
    const lead = byId.get(m.rootId);
    const loc = locate(floors, m.id);
    const floor = loc ? loc.floor + 1 + 'F ' + String.fromCharCode(65 + loc.desk.room) + (loc.desk.index + 1) : '';
    const seat = m.badge ? seatCode(m.badge.slot) : '';
    const look = lookFor(lookOf(m));
    const furniture = deskStyles[m.badge?.desk ?? 0];
    const names = [m.badge?.alias, m.nickname, m.name, m.roomName, seat, floor].filter((x): x is string => !!x);
    const team = lead && !isLead(m) ? cleanTitle(lead) : '';
    const files = m.recentFiles ?? [];
    const clues = [
      ...names.map((text) => ({ text, rank: 0 })),
      ...files.map((text) => ({ text, rank: 1 })),
      {
        text: [
          look.name.zh,
          look.name.en,
          look.kind,
          look.kind === 'rootbeast' ? 'root beast 根号兽' : '',
          look.kind === 'clawd' ? 'crab 螃蟹' : '',
          look.glasses ? '眼镜 glasses' : '',
          look.hoodie ? '连帽衫 hoodie' : '',
          furniture.name.zh,
          furniture.name.en,
        ].join(' '),
        rank: 2,
      },
      {
        text: [team, lead?.name, lead?.nickname, lead?.badge?.alias, states[m.state], m.state, m.model].join(' '),
        rank: 3,
      },
      { text: m.summary || '', rank: 4 },
      ...(jobs.get(m.id) ?? []).map((text) => ({ text, rank: 5 })),
    ];
    let clue = team
      ? [team, m.name !== called(m) ? m.name : leaf(files[0])].filter(Boolean).join(' / ')
      : m.badge?.alias && m.name !== called(m)
        ? m.name
        : m.summary || leaf(files[0]) || tr(look.name);
    if (mode === 'waiting' || mode === 'attention') clue = m.summary || clue;
    if (file) clue = [team, m.summary || m.name].filter(Boolean).join(' / ');
    let score = 0;
    if (tokens.length) {
      const fields = clues.map((f) => ({ ...f, key: normalize(f.text) }));
      let matched = true;
      for (const token of tokens) {
        const field = fields.find((f) => f.key.includes(token));
        if (!field) {
          matched = false;
          break;
        }
        score += field.rank * 3 + (field.key === token ? 0 : field.key.startsWith(token) ? 1 : 2);
        if (field.rank === 1) clue = (leaf(field.text) ?? field.text) + (team ? ' / ' + team : '');
        else if (field.rank === 2) clue = tr(look.name) + ' / ' + tr(furniture.name);
        else if (field.rank >= 4) {
          const start = Math.max(0, field.key.indexOf(token) - 4);
          clue = (start ? '…' : '') + field.text.slice(start, start + 95);
        } else if (field.rank === 0 && field.text !== called(m) && field.text !== seat) clue = field.text;
      }
      if (!matched) continue;
    }
    found.push({
      m,
      seat,
      floor,
      clue,
      score,
      description: [called(m), m.name, team, tr(look.name), tr(furniture.name), floor, ...files]
        .filter(Boolean)
        .join('\n'),
    });
  }
  return found.sort(
    (a, b) =>
      a.score - b.score ||
      (mode === 'attention' ? Number(b.m.state === 'waiting') - Number(a.m.state === 'waiting') : 0) ||
      (a.m.badge?.slot ?? 0) - (b.m.badge?.slot ?? 0)
  );
}

export function Directory({
  data,
  invite,
  floors,
  filter,
  filters,
  close,
  visit,
  ask,
  edit,
  rooms,
  tool,
  activeOnly,
  attention,
  file,
}: Props) {
  const [root, setRoot] = useState(filters?.root ?? filter ?? '');
  const [query, setQuery] = useState(filters?.query ?? '');
  const [mode, setMode] = useState(filters?.mode ?? (activeOnly ? 'active' : attention ? 'attention' : ''));
  const [path, setPath] = useState(filters?.file ?? file);
  const [choice, choose] = useState(filters?.choice ?? '');
  const grid = useRef<HTMLDivElement>(null);
  const leads = data.members.filter(isLead);
  const shown = useMemo(
    () => candidates(data, floors, root, mode, query, path),
    [data, floors, root, mode, query, path]
  );
  // Never redirect Enter to the first result when the person selected
  // with the arrow keys leaves the filtered roster during a refresh.
  const index = choice ? shown.findIndex(({ m }) => m.id === choice) : 0;
  const selected = shown[index]?.m;
  useLayoutEffect(() => {
    if (selected) grid.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  }, [index, selected?.id, query, root, mode]);
  return (
    <Modal
      title={tr({ zh: '员工名册', en: 'Directory' })}
      close={close}
      icon={<Search size={21} />}
      kind="directory"
      action={
        <div className="roster-tools">
          {(
            [
              ['comms', Radio, tr({ zh: '通讯轮盘', en: 'Comms' }), 'H'],
              ['tactical', Radar, tr({ zh: '战术扫描', en: 'Scan' }), 'Z'],
              ['replay', History, tr({ zh: '时间回放', en: 'Replay' }), 'Y'],
            ] as const
          ).map(([key, Icon, label, k]) => (
            <button
              key={key}
              className="plain"
              onClick={() => tool(key)}
              title={label + ' (' + k + ')'}
              aria-label={label}
            >
              <Icon size={16} />
              <span>{label}</span>
              <kbd>{k}</kbd>
            </button>
          ))}
          <button className="plain" onClick={rooms} aria-label={tr({ zh: '管理工作室', en: 'Manage rooms' })}>
            <Pin size={15} />
            <span>{tr({ zh: '管理工作室', en: 'Manage rooms' })}</span>
          </button>
        </div>
      }
    >
      <div className="tools">
        <label className="query">
          <Search size={17} />
          <input
            type="search"
            data-initial-focus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              choose('');
            }}
            aria-label={tr({ zh: '找人', en: 'Find people' })}
            placeholder={tr({
              zh: '搜名字、任务、文件、座号或造型，比如「猫耳」',
              en: 'Name, task, file, seat or look, e.g. “cat headphones”',
            })}
            onKeyDown={(e) => {
              if (!shown.length || e.nativeEvent.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey)
                return;
              if (e.key === 'Enter') {
                e.preventDefault();
                if (selected && !e.repeat) (e.shiftKey || selected.offDuty ? visit : ask)(selected);
              } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const next = e.key === 'ArrowDown' ? index + 1 : Math.max(0, index) - 1;
                choose(shown[(next + shown.length) % shown.length].m.id);
              }
            }}
          />
        </label>
        <select
          aria-label={tr({ zh: '选择团队', en: 'Team' })}
          value={root}
          onChange={(e) => {
            setRoot(e.target.value);
            choose('');
          }}
        >
          <option value="">{tr({ zh: '全部团队', en: 'All teams' })}</option>
          {data.employees.length > 0 && <option value="employees">{tr({ zh: '常驻员工', en: 'Employees' })}</option>}
          {leads.map((m) => (
            <option key={m.id} value={m.id}>
              {called(m)}
            </option>
          ))}
        </select>
        <select
          aria-label={tr({ zh: '筛选员工', en: 'Filter people' })}
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            choose('');
          }}
        >
          <option value="">{tr({ zh: '全部状态', en: 'All states' })}</option>
          <option value="attention">{tr({ zh: '等待输入或出错', en: 'Waiting or failed' })}</option>
          <option value="pinned">{tr({ zh: '固定席', en: 'Pinned' })}</option>
          <option value="offDuty">{tr({ zh: '已下班', en: 'Off duty' })}</option>
          {Object.entries(states).map(([s, name]) => (
            <option value={s} key={s}>
              {name}
            </option>
          ))}
        </select>
      </div>
      {path && (
        <button type="button" className="plain filter-shared" title={path} onClick={() => setPath(undefined)}>
          <span>{tr({ zh: '近期读写', en: 'Recent reads and edits' })}</span>
          <code>{path}</code>
          <span>{tr({ zh: '清除', en: 'Clear' })}</span>
        </button>
      )}
      <div className="total">
        <b aria-live="polite">
          {index < 0
            ? tr({ zh: '所选成员已离开列表，请重新选择', en: 'Selection no longer listed. Choose again.' })
            : tr({ zh: shown.length + ' 位员工', en: shown.length + ' people' })}
        </b>
        {(path || query.trim() || mode || root) && (
          <InviteResults data={data} selection={shown.map((s) => s.m)} file={path} open={invite} />
        )}
        <span>
          {tr({
            zh: '↑ ↓ 选人　回车写消息　Shift 回车走到工位',
            en: '↑ ↓ select　Enter to write　Shift Enter to visit',
          })}
        </span>
      </div>
      <div className="panel-scroll directory-list" ref={grid}>
        {shown.map(({ m, clue, seat, description, floor }, i) => (
          <div className={'person-tile' + (index === i ? ' selected' : '')} key={m.id}>
            <button className="directory-row" title={description} onClick={() => visit(m)}>
              <Portrait member={m} />
              <span className="person-text">
                <b>{called(m)}</b>
                <span>{clue}</span>
              </span>
            </button>
            <div className="person-actions">
              {m.badge ? (
                <button
                  className="plain seat-code"
                  title={tr({ zh: '编辑名牌、造型和工位', en: 'Change badge, look and seat' })}
                  aria-label={tr({ zh: '编辑名牌', en: 'Edit badge' }) + ' ' + called(m)}
                  onClick={() => edit(m, { root, query, mode, file: path, choice: m.id })}
                >
                  {m.badge.pinned ? <Pin size={13} /> : <Badge size={14} />}
                  <code>{seat}</code>
                </button>
              ) : (
                <code>{floor}</code>
              )}
              {(!m.offDuty || m.state !== 'idle') && <Status state={m.state} />}
              {m.offDuty && <span className="muted">{tr({ zh: '已下班', en: 'Off duty' })}</span>}
              <button
                className="plain quick-ask"
                disabled={m.offDuty}
                title={tr({ zh: '提需求', en: 'Write' })}
                aria-label={tr({ zh: '提需求', en: 'Write' }) + ' ' + called(m)}
                onClick={() => ask(m)}
              >
                <MessageCircle size={16} />
                {tr({ zh: '提需求', en: 'Write' })}
              </button>
            </div>
          </div>
        ))}
        {!shown.length && (
          <div className="empty-message">
            {tr({ zh: '没有符合条件的员工', en: 'No matching people' })}
            <button
              className="plain"
              onClick={() => {
                setMode('');
                setRoot('');
                setQuery('');
                setPath(undefined);
                choose('');
              }}
            >
              {tr({ zh: '清除筛选', en: 'Clear filters' })}
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
