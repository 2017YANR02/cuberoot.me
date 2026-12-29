import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  FilePenLine,
  Hammer,
  Image as Photo,
  Maximize2,
  MessageCircle,
  Minimize2,
  Network,
  Plus,
  Search,
  Terminal,
  UserRoundPlus,
  Wrench,
} from 'lucide-react';
import type { Activity, DeskDetail, Member, Office, OfficeAction, Preview } from './contract.ts';
import {
  age,
  clockTime,
  called,
  seatCode,
  explain,
  fetchImage,
  isLead,
  jobStates,
  request,
  threadURL,
  tr,
} from './local.ts';
import { DeskChat, DeskBell } from './DeskChat.tsx';
import { Modal, Portrait, Status } from './Panels.tsx';
import type { TeamSeats } from './layout.ts';

const names: Record<Activity['kind'], string> = tr({
  zh: {
    progress: '进展',
    answer: '回复',
    command: '命令',
    edit: '文件改动',
    image: '查看图片',
    search: '联网检索',
    tool: '调用工具',
    delegate: '协作',
    wait: '等待',
  },
  en: {
    progress: 'Update',
    answer: 'Answer',
    command: 'Command',
    edit: 'File change',
    image: 'Image viewed',
    search: 'Search',
    tool: 'Tool',
    delegate: 'Collaboration',
    wait: 'Waiting',
  },
});
const statusNames = tr({
  zh: { running: '执行中', ok: '成功', error: '出错', cancelled: '已取消' },
  en: { running: 'Running', ok: 'OK', error: 'Failed', cancelled: 'Cancelled' },
});
const icons = {
  progress: Clock3,
  answer: Check,
  command: Terminal,
  edit: FilePenLine,
  image: Photo,
  search: Search,
  tool: Wrench,
  delegate: Network,
  wait: Clock3,
};

function Entry({ event, view, go }: { event: Activity; view?: () => void; go?: () => void }) {
  const Icon = icons[event.kind];
  const files = event.files?.filter((f) => f !== event.text);
  const message = event.kind === 'progress' || event.kind === 'answer';
  return (
    <li className={'event ' + (event.status ?? '')}>
      <time>{clockTime(event.at)}</time>
      <Icon size={15} />
      <div>
        <div className="event-line">
          <span className="event-kind">{names[event.kind]}</span>
          {view ? (
            <button className="plain report-link" onClick={view}>
              <code>{event.text}</code>
              <Maximize2 size={13} />
            </button>
          ) : go ? (
            <button
              type="button"
              className="plain report-link visit-teammate"
              onClick={go}
              title={tr({ zh: '前往 ' + event.text + ' 的工位', en: 'Visit ' + event.text })}
            >
              <code>{event.text}</code>
              <ArrowRight size={14} />
            </button>
          ) : (
            !message && <code>{event.text}</code>
          )}
          {event.status && <span className="event-status">{statusNames[event.status]}</span>}
          {event.exitCode !== undefined && <code className="muted">exit {event.exitCode}</code>}
          {event.durationMs !== undefined && <span className="muted">{(event.durationMs / 1000).toFixed(2)} s</span>}
        </div>
        {message && <p>{event.text}</p>}
        {files?.map((f) => (
          <code className="event-path" key={f}>
            {f}
          </code>
        ))}
      </div>
    </li>
  );
}

function Viewer({
  project,
  member,
  previews,
  large,
  toggle,
  selection,
  select,
}: {
  project: string;
  member: string;
  previews: Preview[];
  large: boolean;
  toggle: () => void;
  selection: string;
  select: (path: string) => void;
}) {
  const [url, setUrl] = useState('');
  const [failed, fail] = useState(false);
  const index = Math.max(
    0,
    previews.findIndex((p) => p.path === selection)
  );
  const { path, at, version, ordinal } = previews[index];
  const change = (delta: number) => {
    const next = (index + previews.length + delta) % previews.length;
    select(next ? previews[next].path : '');
  };
  useEffect(() => {
    const abort = new AbortController();
    let temp = '';
    fail(false);
    setUrl('');
    void fetchImage(project, member, ordinal, abort.signal)
      .then((blob) => {
        if (!abort.signal.aborted) setUrl((temp = URL.createObjectURL(blob)));
      })
      .catch(() => {
        if (!abort.signal.aborted) fail(true);
      });
    return () => {
      abort.abort();
      if (temp) URL.revokeObjectURL(temp);
    };
  }, [project, member, path, ordinal, version]);
  useEffect(() => {
    function browse(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || previews.length < 2) return;
      if (['KeyA', 'ArrowLeft'].includes(e.code)) {
        e.preventDefault();
        change(-1);
      }
      if (['KeyD', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
        change(1);
      }
    }
    window.addEventListener('keydown', browse);
    return () => window.removeEventListener('keydown', browse);
  });
  return (
    <figure className="monitor">
      <div className="screen">
        <button
          className="image-surface"
          onClick={toggle}
          aria-label={tr({ zh: '切换图片大小', en: 'Toggle preview size' })}
        >
          {failed ? (
            <span>{tr({ zh: '图片已移动或不可用', en: 'Preview unavailable' })}</span>
          ) : url ? (
            <img alt={path.split('/').pop()} src={url} />
          ) : (
            <span>{tr({ zh: '正在读取图片', en: 'Reading preview' })}</span>
          )}
        </button>
        <button
          className="round glass expand"
          onClick={toggle}
          aria-label={large ? tr({ zh: '缩小图片', en: 'Shrink image' }) : tr({ zh: '放大图片', en: 'Expand image' })}
        >
          {large ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
        {previews.length > 1 && (
          <>
            <button
              className="round glass prev"
              onClick={() => change(-1)}
              aria-label={tr({ zh: '上一张', en: 'Previous image' })}
            >
              <ChevronLeft size={21} />
            </button>
            <button
              className="round glass next"
              onClick={() => change(1)}
              aria-label={tr({ zh: '下一张', en: 'Next image' })}
            >
              <ChevronRight size={21} />
            </button>
          </>
        )}
      </div>
      <figcaption>
        <code title={path}>{path}</code>
        {index > 0 && (
          <button className="plain" onClick={() => select('')}>
            {tr({ zh: '回到最新', en: 'Latest' })}
          </button>
        )}
        <span>
          {tr({ zh: '查看于 ', en: 'Viewed ' })}
          {clockTime(at)}
        </span>
        {previews.length > 1 && (
          <span>
            {index + 1} / {previews.length}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

export function Inspector({
  act,
  data,
  initial,
  startChat,
  customize,
  peers,
  tap,
  team,
  visit,
  directory,
  close,
  assign,
  clone,
}: {
  data: Office;
  act: (command: OfficeAction) => Promise<void>;
  initial: Member;
  startChat?: boolean;
  customize: (m: Member) => void;
  peers: (file: string) => void;
  tap: () => void;
  team: TeamSeats;
  visit: (m: Member) => void;
  directory: (id: string) => void;
  close: () => void;
  assign: (m: Member) => void;
  clone: (m: Member) => void;
}) {
  const { people, root, at } = team;
  const patrol = at >= 0 && people.length > 1;
  const advance = (n: number) => {
    if (patrol) visit(people[(people.length + at + n) % people.length]);
  };
  const [detail, setDetail] = useState<DeskDetail>();
  const [error, showError] = useState('');
  const [chat, setChat] = useState<'message' | 'nudge' | undefined>(startChat ? 'message' : undefined);
  const [large, setLarge] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selection, select] = useState('');
  const [mode, setMode] = useState('all');
  const scroll = useRef<HTMLDivElement>(null);
  const identifier = useRef<HTMLElement>(null);
  async function copyId() {
    try {
      await navigator.clipboard.writeText(initial.id);
      setCopied(true);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(identifier.current!);
      const selected = getSelection();
      selected?.removeAllRanges();
      selected?.addRange(range);
    }
  }
  const project = data.project.id;
  useEffect(() => {
    let cancelled = false;
    let timer: number;
    async function refresh() {
      try {
        const next = await request<DeskDetail>(project, 'desk/' + initial.id);
        if (!cancelled) {
          setDetail(next);
          showError('');
        }
      } catch (err) {
        if (!cancelled) showError(explain(err));
      }
      if (!cancelled) timer = window.setTimeout(refresh, document.hidden ? 15000 : 2500);
    }
    void refresh();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [initial.id, project]);

  useEffect(() => {
    const leave = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,[contenteditable]')) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (large && e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setLarge(false);
      } else if (!large && patrol && ['BracketLeft', 'BracketRight'].includes(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        advance(e.code === 'BracketLeft' ? -1 : 1);
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      }
    };
    window.addEventListener('keydown', leave, true);
    return () => window.removeEventListener('keydown', leave, true);
  }, [close, large, team, visit]);
  const record = data.members.find((m) => m.id === initial.id) ?? initial;
  const member = { ...(detail?.member ?? record), badge: record.badge, roomName: record.roomName };
  const parent = data.members.find((m) => m.id === member.rootId);
  const managed = data.employees.find((e) => e.threadId === member.rootId);
  const offDuty = managed?.offDuty || record.offDuty;
  const current = data.jobs.findLast((j) => !j.archived && !j.chat && j.threadId === member.id);
  const canChat = !managed || member.id === member.rootId;
  const title = called(member);
  const sharedFiles = (member.recentFiles ?? [])
    .map((file) => ({
      file,
      people: data.members.filter((m) => m.recentFiles?.includes(file)).length,
    }))
    .filter((f) => f.people > 1);
  const lastText = detail?.activities.find((t) => t.kind === 'progress' || t.kind === 'answer')?.text ?? member.summary;
  const child = !isLead(member);
  const activities = detail?.activities ?? [];
  const groups = [
    { id: 'all', label: tr({ zh: '全部', en: 'All' }), items: activities },
    {
      id: 'reports',
      label: tr({ zh: '进展', en: 'Updates' }),
      items: activities.filter((a) => a.kind === 'progress' || a.kind === 'answer'),
    },
    {
      id: 'files',
      label: tr({ zh: '文件', en: 'Files' }),
      items: activities.filter((a) => a.files?.length || a.kind === 'image'),
    },
    {
      id: 'errors',
      label: tr({ zh: '出错', en: 'Errors' }),
      items: activities.filter((a) => a.status === 'error'),
    },
  ];
  const filtered = groups.find((g) => g.id === mode)!.items;
  const expanded = large && !!detail?.previews.length;
  function preview(path: string) {
    select(path);
    setLarge(true);
    scroll.current?.scrollTo({ top: 0 });
  }
  const previous = tr({ zh: '上一台电脑 [', en: 'Previous desk [' });
  const next = tr({ zh: '下一台电脑 ]', en: 'Next desk ]' });
  return (
    <Modal
      title={
        <span className="desk-title">
          <span>{tr({ zh: '工位电脑', en: 'Workstation' })}</span>
          {patrol && !expanded && (
            <span className="patrol">
              <button
                type="button"
                className="round"
                aria-label={previous}
                aria-keyshortcuts="["
                title={previous}
                onClick={() => advance(-1)}
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                className="patrol-index"
                onClick={() => directory(root)}
                title={tr({ zh: '查看团队名册', en: 'View team' })}
              >
                {at + 1} / {people.length}
              </button>
              <button
                type="button"
                className="round"
                aria-label={next}
                aria-keyshortcuts="]"
                title={next}
                onClick={() => advance(1)}
              >
                <ChevronRight size={17} />
              </button>
            </span>
          )}
        </span>
      }
      kind={'inspector' + (chat ? ' chatting' : expanded ? ' expanded' : '')}
      close={close}
      action={
        <a className="plain" href={threadURL(member.rootId)}>
          {child ? tr({ zh: '打开主会话', en: 'Open lead thread' }) : tr({ zh: '在 Codex 打开', en: 'Open in Codex' })}
          <ArrowUpRight size={16} />
        </a>
      }
    >
      <div className={chat ? 'chat-person' : 'panel-scroll inspection'} ref={scroll}>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="employee-id">
          <Portrait member={member.id === parent?.id ? parent : member} />
          <div>
            <h3>{title}</h3>
            <div className="sub">
              {(child || parent?.roomName || member.badge?.alias) && <code>{member.name}</code>}
              {child && parent ? (
                <button type="button" className="plain visit-root" onClick={() => visit(parent)}>
                  {called(parent)}
                  <ArrowRight size={14} />
                </button>
              ) : (
                <span>
                  {managed ? tr({ zh: '常驻员工', en: 'Employee' }) : tr({ zh: '主会话', en: 'Lead thread' })}
                </span>
              )}
              {!chat && member.badge && (
                <button type="button" className="plain edit-badge" onClick={() => customize(member)}>
                  {tr({ zh: '编辑名牌', en: 'Edit badge' })} <code>{seatCode(member.badge.slot)}</code>
                </button>
              )}
              {member.model && <span>{member.model}</span>}
              {!chat && (
                <button
                  type="button"
                  className="plain desk-tap"
                  onClick={tap}
                  title={tr({
                    zh: '用软棒敲桌，只播放动画和音效',
                    en: 'Tap with a foam bat. Animation and sound only.',
                  })}
                >
                  <Hammer size={15} />
                  {tr({ zh: '敲桌', en: 'Tap desk' })}
                </button>
              )}
            </div>
          </div>
          <div className="last-seen">
            {(!offDuty || member.state !== 'idle') && <Status state={member.state} />}
            {offDuty && <span>{tr({ zh: '已下班，已接任务继续执行', en: 'Off duty. Assigned work continues.' })}</span>}
            <time>{age(member.updatedAt, detail?.sampledAt ?? data.sampledAt)}</time>
          </div>
        </div>
        {!chat && (
          <>
            {current && (
              <p className="brief">
                <b>
                  {tr({ zh: '最近派单', en: 'Last assignment' })} / {jobStates[current.state]}
                </b>
                {current.text}
              </p>
            )}
            {lastText && <p className="update">{lastText}</p>}
            {!!sharedFiles.length && (
              <div className="shared-files">
                <span>{tr({ zh: '近期读写同一文件', en: 'Recent work on the same file' })}</span>
                {sharedFiles.map(({ file, people }) => (
                  <button className="plain" key={file} title={file} onClick={() => peers(file)}>
                    <code>{file.split('/').pop()}</code>
                    {tr({ zh: people + ' 人', en: people + ' people' })}
                    <ArrowRight size={13} />
                  </button>
                ))}
              </div>
            )}
            {!!detail?.previews.length && (
              <Viewer
                project={project}
                member={member.id}
                previews={detail.previews}
                large={expanded}
                selection={selection}
                select={select}
                toggle={() => setLarge((v) => !v)}
              />
            )}
            <div className="section-title">
              <h3>{tr({ zh: '本轮活动', en: 'Current turn' })}</h3>
              <span>
                {tr({ zh: '开始于 ', en: 'Started ' })}
                {clockTime(member.startedAt)}
              </span>
            </div>
            {!detail && !error ? (
              <p className="muted">{tr({ zh: '正在读取工作记录', en: 'Loading activity' })}</p>
            ) : !detail?.activities.length ? (
              <p className="muted">{tr({ zh: '本轮还没有可展示的活动。', en: 'No visible activity this turn.' })}</p>
            ) : (
              <>
                <div className="activity-filters">
                  {groups.map((g) => (
                    <button
                      key={g.id}
                      className="choice"
                      aria-pressed={mode === g.id}
                      onClick={() => setMode(g.id)}
                      disabled={!g.items.length && g.id !== mode}
                    >
                      {g.label} {g.items.length}
                    </button>
                  ))}
                </div>
                <ol className="timeline">
                  {filtered.map((event, i) => {
                    const recipient =
                      event.kind === 'delegate' &&
                      people.find((m) => m.id === event.teammateId && m.rootId === member.rootId && m.id !== member.id);
                    return (
                      <Entry
                        event={event}
                        key={event.at + '-' + i}
                        go={recipient ? () => visit(recipient) : undefined}
                        view={
                          event.kind === 'image' && detail.previews.some((p) => p.path === event.text)
                            ? () => preview(event.text)
                            : undefined
                        }
                      />
                    );
                  })}
                </ol>
                {!filtered.length && (
                  <p className="muted">
                    {tr({ zh: '近期活动里没有此类记录。', en: 'No recent events in this category.' })}
                  </p>
                )}
              </>
            )}
            <button className="copy-id" onClick={() => void copyId()}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <code ref={identifier}>{member.id}</code>
            </button>
          </>
        )}
      </div>
      {chat ? (
        <DeskChat
          data={data}
          member={member}
          history={detail?.messages}
          latest={lastText}
          startNudge={chat === 'nudge'}
          back={() => setChat(undefined)}
          act={act}
        />
      ) : (
        <div className="panel-bottom">
          <span className="muted shortcut">
            {[
              patrol && !expanded ? tr({ zh: '[ ] 换工位', en: '[ ] desks' }) : '',
              detail && detail.previews.length > 1 ? tr({ zh: 'A / D 翻图', en: 'A / D images' }) : '',
            ]
              .filter(Boolean)
              .join('　　 ')}
          </span>
          {!managed && (
            <button className="action secondary" onClick={() => clone(member)}>
              <UserRoundPlus size={16} />
              {tr({ zh: '新建常驻岗位', en: 'New role' })}
            </button>
          )}
          <button
            className={canChat ? 'action secondary' : 'action primary'}
            disabled={!!error || offDuty}
            onClick={() => assign(member)}
          >
            <Plus size={17} />
            {child ? tr({ zh: '请负责人转交', en: 'Ask lead to assign' }) : tr({ zh: '追加任务', en: 'Assign task' })}
          </button>
          {!child && !offDuty && (
            <button className="action nudge-open" onClick={() => setChat('nudge')}>
              <DeskBell />
              {tr({ zh: '催进度', en: 'Nudge' })}
            </button>
          )}
          {canChat && (
            <button className="action primary chat-open" onClick={() => setChat('message')}>
              <MessageCircle size={17} />
              {tr({ zh: '对话', en: 'Chat' })}
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
