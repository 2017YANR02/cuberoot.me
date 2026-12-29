import { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ClipboardList,
  CornerDownRight,
  ExternalLink,
  Pause,
  Play,
  Plus,
  Search,
  UserRoundPlus,
  Workflow,
} from 'lucide-react';
import { doneStates, type Job, type JobPage, type Member, type OfficeAction } from './contract.ts';
import { clockTime, explain, issues, request, threadURL, tr } from './local.ts';
import { Modal } from './Panels.tsx';
import { WorkGraph } from './WorkGraph.tsx';
import { RunLog, workLabel } from './RunLog.tsx';
import { assignmentTitle, type OfficePanelProps, type Draft } from './Assignments.tsx';

export function TaskLog({
  data,
  act,
  close,
  assign,
  visit,
  workflows,
  discussion,
}: OfficePanelProps & {
  discussion: (id: string, history: Job[]) => void;
  assign: (draft?: Draft) => void;
  visit: (m: Member) => void;
  workflows?: boolean;
}) {
  const [tab, setTab] = useState(workflows ? 'workflows' : 'jobs');
  const [profile, edit] = useState<{ id: string; name?: string; brief: string }>();
  const [filter, setFilter] = useState('');
  const [query, search] = useState('');
  const [history, extend] = useState<JobPage>();
  const [loading, load] = useState(false);
  const cursor = history ? history.before : data.before;
  const [pending, setPending] = useState('');
  const [verified, setVerified] = useState('');
  const [confirm, ask] = useState('');
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const busy = !!pending;
  const open = data.jobs.filter((j) => !doneStates.has(j.state));
  const all = new Map([...(history?.jobs ?? []), ...data.jobs].map((j) => [j.id, j]));
  const normalized = query.trim().toLowerCase();
  const incomplete = new Set([...all.values()].flatMap((j) => (j.archived && j.runId ? [j.runId] : [])));
  const active = [...all.values()]
    .reverse()
    .filter(
      (j) =>
        (filter === 'archived' ? j.archived : !j.archived && (!filter || !doneStates.has(j.state))) &&
        (!normalized ||
          [j.workflowName, j.name, j.text, j.answer, workLabel(j)].join(' ').toLowerCase().includes(normalized))
    );
  async function older() {
    if (!cursor || loading) return;
    load(true);
    setError('');
    try {
      const page = await request<JobPage>(data.project.id, 'history/' + cursor);
      extend({ jobs: [...page.jobs, ...(history?.jobs ?? [])], before: page.before });
    } catch (err) {
      setError(explain(err));
    } finally {
      load(false);
    }
  }
  const members = new Map(data.members.map((m) => [m.id, m]));
  async function run(cmd: OfficeAction) {
    if (submitting.current) return;
    submitting.current = true;
    setError('');
    setVerified('');
    setPending('id' in cmd ? cmd.id : cmd.action);
    try {
      await act(cmd);
      ask('');
      if (cmd.action === 'profile') edit(undefined);
      if (cmd.action === 'check') setVerified(cmd.id);
      if (cmd.action === 'archive')
        extend(
          (page) =>
            page && { ...page, jobs: page.jobs.map((j) => (j.id === cmd.id ? { ...j, archived: cmd.archived } : j)) }
        );
    } catch (e) {
      setError(explain(e));
    } finally {
      submitting.current = false;
      setPending('');
    }
  }
  function confirmButton(id: string, label: string, cmd: OfficeAction, help?: string) {
    return confirm === id ? (
      <div className="confirm">
        {help && <span>{help}</span>}
        <button className="plain" onClick={() => ask('')} disabled={busy}>
          {tr({ zh: '返回', en: 'Back' })}
        </button>
        <button
          className="plain danger"
          onClick={(e) => {
            if (e.detail < 2) void run(cmd);
          }}
          disabled={busy}
        >
          {tr({ zh: '确认' + label, en: 'Confirm' })}
        </button>
      </div>
    ) : (
      <button className="plain danger" onClick={() => ask(id)} disabled={busy}>
        {label}
      </button>
    );
  }
  return (
    <Modal
      title={tr({ zh: '任务', en: 'Tasks' })}
      icon={<ClipboardList size={21} />}
      kind="task-log"
      close={close}
      busy={busy}
      action={
        <button className="action primary" disabled={busy} onClick={() => assign()}>
          <Plus size={16} />
          {tr({ zh: '分配任务', en: 'Assign task' })}
        </button>
      }
    >
      <div className="log-tabs">
        <button aria-pressed={tab === 'jobs'} onClick={() => setTab('jobs')}>
          {tr({ zh: '任务记录', en: 'Activity' })}
        </button>
        <button aria-pressed={tab === 'staff'} onClick={() => setTab('staff')}>
          {tr({ zh: '常驻员工 ', en: 'Employees ' })}
          {data.employees.length}
        </button>
        <button aria-pressed={tab === 'workflows'} onClick={() => setTab('workflows')}>
          {tr({ zh: '流程 ', en: 'Workflows ' })}
          {data.workflows.length}
        </button>
        <button className="plain" disabled={busy} onClick={() => void run({ action: 'pause', paused: !data.paused })}>
          {data.paused ? <Play size={15} /> : <Pause size={15} />}
          {data.paused ? tr({ zh: '恢复派发', en: 'Resume' }) : tr({ zh: '暂停派发', en: 'Pause dispatch' })}
        </button>
      </div>
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      {data.paused && (
        <p className="note caution">
          {tr({
            zh: '已暂停派发。正在执行或已进入原会话队列的任务不受影响。',
            en: 'Dispatch paused. Work already started or delivered to Codex is unaffected.',
          })}
        </p>
      )}
      {tab === 'staff' ? (
        <div className="panel-scroll employees">
          <div className="total">
            <span>
              {tr({
                zh: '首次接单时创建独立的 Codex 会话。下班后不接新任务，已接任务照常进行。',
                en: 'The first task starts a dedicated Codex thread. Clocking out only blocks new work.',
              })}
            </span>
            <button className="plain" onClick={() => edit({ id: crypto.randomUUID(), name: '', brief: '' })}>
              <UserRoundPlus size={15} />
              {tr({ zh: '新增员工', en: 'Add employee' })}
            </button>
          </div>
          {profile && (
            <form
              className="profile-editor"
              onSubmit={(e) => {
                e.preventDefault();
                void run({ action: 'profile', ...profile });
              }}
            >
              {profile.name !== undefined ? (
                <label className="control">
                  <span>{tr({ zh: '姓名', en: 'Name' })}</span>
                  <input
                    maxLength={40}
                    autoFocus
                    required
                    value={profile.name}
                    onChange={(e) => edit({ ...profile, name: e.target.value })}
                  />
                </label>
              ) : (
                <h3>{data.employees.find((e) => e.id === profile.id)?.name}</h3>
              )}
              <label className="control">
                <span>{tr({ zh: '长期职责（对之后分配的任务生效）', en: 'Instructions for future assignments' })}</span>
                <textarea
                  rows={3}
                  maxLength={1800}
                  value={profile.brief}
                  onChange={(e) => edit({ ...profile, brief: e.target.value })}
                />
              </label>
              <div className="job-actions">
                <button type="submit" className="action primary" disabled={busy}>
                  {tr({ zh: '保存', en: 'Save' })}
                </button>
                <button type="button" className="plain" disabled={busy} onClick={() => edit(undefined)}>
                  {tr({ zh: '取消', en: 'Cancel' })}
                </button>
              </div>
            </form>
          )}
          {data.employees.map((e) => {
            const work = open.filter((j) => j.employeeId === e.id);
            const m = e.threadId && members.get(e.threadId);
            const action = e.offDuty ? tr({ zh: '上班', en: 'Clock in' }) : tr({ zh: '下班', en: 'Clock out' });
            return (
              <article key={e.id} className="assignment">
                <div className="job-head">
                  <h3>{e.name}</h3>
                  <span role="status">
                    {e.offDuty ? tr({ zh: '已下班', en: 'Off duty' }) : tr({ zh: '在岗', en: 'On duty' })}
                  </span>
                  <span className="muted">
                    {work.length
                      ? tr({ zh: work.length + ' 项未结束', en: work.length + ' open' })
                      : tr({ zh: '暂无任务', en: 'No pending work' })}
                  </span>
                </div>
                {e.brief && <p>{e.brief}</p>}
                <div className="job-actions">
                  <button
                    type="button"
                    className="plain"
                    aria-label={tr({ zh: '让' + e.name + action, en: action + ' ' + e.name })}
                    disabled={busy}
                    onClick={(event) => {
                      if (event.detail < 2) void run({ action: 'duty', id: e.id, offDuty: !e.offDuty });
                    }}
                  >
                    {action}
                  </button>
                  <button className="plain" onClick={() => assign({ employee: e })} disabled={busy || e.offDuty}>
                    <Plus size={15} />
                    {tr({ zh: '追加任务', en: 'Assign' })}
                  </button>
                  {m && (
                    <button className="plain" onClick={() => visit(m)} disabled={busy}>
                      {tr({ zh: '去工位', en: 'Visit desk' })}
                      <ArrowRight size={15} />
                    </button>
                  )}
                  <button
                    className="plain"
                    onClick={(e1) => {
                      edit({ id: e.id, brief: e.brief });
                      e1.currentTarget.closest('.employees')?.scrollTo({ top: 0 });
                    }}
                    disabled={busy}
                  >
                    {tr({ zh: '编辑职责', en: 'Edit role' })}
                  </button>
                  {!work.length &&
                    confirmButton(
                      e.id,
                      tr({ zh: '移出名册', en: 'Remove' }),
                      { action: 'retire', id: e.id },
                      tr({ zh: '会保留原会话和记录。', en: 'The thread and log will be kept.' })
                    )}
                </div>
              </article>
            );
          })}
          {!data.employees.length && (
            <div className="empty-message">
              <UserRoundPlus size={28} />
              <p>
                {tr({
                  zh: '分配第一项任务时即可创建常驻员工。',
                  en: 'Create an employee with their first assignment.',
                })}
              </p>
            </div>
          )}
        </div>
      ) : tab === 'workflows' ? (
        <div className="panel-scroll flows">
          <div className="total">
            <span>
              {tr({
                zh: '使用时可以调整目标、分工和权限。',
                en: 'Review goals, assignments and permissions before each run.',
              })}
            </span>
            <button className="plain" onClick={() => assign({ save: true })}>
              <Plus size={16} />
              {tr({ zh: '新建流程', en: 'New workflow' })}
            </button>
          </div>
          {data.workflows.map((w) => (
            <article className="assignment" key={w.id}>
              <div className="job-head">
                <h3>{w.name}</h3>
                <time>{clockTime(w.updatedAt)}</time>
              </div>
              {w.steps.length > 1 && (
                <WorkGraph steps={w.steps} names={w.steps.map((s) => assignmentTitle(s.target, data, w.steps))} />
              )}
              <ol className="flow-steps">
                {w.steps.map((s, i) => {
                  const depends = s.after.map((id) => w.steps.findIndex((p) => p.id === id) + 1);
                  return (
                    <li key={s.id}>
                      <b>{i + 1}</b>
                      <div>
                        <strong>{assignmentTitle(s.target, data, w.steps)}</strong>
                        <span className="sub">
                          {depends.length
                            ? tr({ zh: '等待步骤 ' + depends.join('、'), en: 'After ' + depends.join(', ') })
                            : tr({ zh: '直接开始', en: 'Start directly' })}
                        </span>
                        {s.review && (
                          <span className="sub">{tr({ zh: '派发前确认', en: 'Review before dispatch' })}</span>
                        )}
                        <p>{s.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <div className="job-actions">
                <button className="plain" disabled={busy} onClick={() => assign({ workflow: w })}>
                  {tr({ zh: '使用流程', en: 'Use workflow' })}
                  <ArrowRight size={15} />
                </button>
                <button className="plain" disabled={busy} onClick={() => assign({ workflow: w, save: true })}>
                  {tr({ zh: '编辑流程', en: 'Edit' })}
                </button>
                {confirmButton(
                  w.id,
                  tr({ zh: '删除流程', en: 'Delete' }),
                  { action: 'forget', id: w.id, revision: w.updatedAt },
                  tr({ zh: '已派任务和员工会保留。', en: 'Keeps employees and job history.' })
                )}
              </div>
            </article>
          ))}
          {!data.workflows.length && (
            <div className="empty-message">
              <Workflow size={27} />
              <p>
                {tr({
                  zh: '把常用分工存成流程，下次可以直接复用。',
                  en: 'Save your assignments and dependencies for future runs.',
                })}
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="total log-total">
            <label className="query">
              <Search size={15} />
              <input
                type="search"
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder={tr({ zh: '搜索员工、任务或回复', en: 'Find a person, task or reply' })}
              />
            </label>
            <b>{tr({ zh: open.length + ' 项未结束', en: open.length + ' open' })}</b>
            <select
              aria-label={tr({ zh: '筛选任务', en: 'Filter tasks' })}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">{tr({ zh: '未归档', en: 'Unarchived' })}</option>
              <option value="live">{tr({ zh: '仅未结束', en: 'Open only' })}</option>
              <option value="archived">{tr({ zh: '已归档', en: 'Archived' })}</option>
            </select>
          </div>
          <div className="panel-scroll log-list">
            <RunLog
              jobs={active}
              incomplete={incomplete}
              busy={busy}
              flat={!!filter || !!normalized}
              discussion={(id) =>
                discussion(
                  id,
                  [...all.values()].filter((j) => j.runId === id)
                )
              }
              reuse={(batch) => assign({ batch })}
            >
              {(j, group) => {
                const source = j.threadId ?? data.employees.find((e) => e.id === j.employeeId)?.threadId;
                const m = source && members.get(j.delegate ?? source);
                const waitingFor = j.after
                  .map((id) => all.get(id))
                  .filter((step) => step && step.state !== 'completed');
                const cancelled =
                  j.state === 'pending' || j.state === 'approval' || j.state === 'queued' || j.state === 'running';
                const canRepeat = !!m || data.employees.some((e) => e.id === j.employeeId);
                return (
                  <article key={j.id} className="assignment" data-job={j.state}>
                    <div className="job-head">
                      <span className={'job-status ' + j.state}>
                        <i className="status-light" />
                        {workLabel(j)}
                      </span>
                      <h3>{j.name}</h3>
                      {j.discussion && j.runId && (
                        <button
                          className="plain"
                          onClick={() =>
                            discussion(
                              j.runId!,
                              [...all.values()].filter((other) => other.runId === j.runId)
                            )
                          }
                        >
                          {tr({ zh: '查看讨论', en: 'View discussion' })}
                        </button>
                      )}
                      {j.chat && (
                        <span className="sub">
                          {j.chat.kind === 'nudge'
                            ? tr({ zh: '催进度', en: 'Nudge' })
                            : tr({ zh: '工位对话', en: 'Desk chat' })}
                        </span>
                      )}
                      {!group && j.workflowName && <span className="sub">{j.workflowName}</span>}
                      <span className="permission">
                        {j.access === 'inherit'
                          ? tr({ zh: '原权限', en: 'Inherited' })
                          : j.access === 'read-only'
                            ? tr({ zh: '只读', en: 'Read only' })
                            : tr({ zh: '可写项目', en: 'Edit' })}
                      </span>
                      {!group && <time>{clockTime(j.createdAt)}</time>}
                    </div>
                    {j.text.length > 125 && j.state !== 'approval' ? (
                      <details className="request-text">
                        <summary>{j.text.replace(/\n+/g, ' ')}</summary>
                        <p className="description">{j.text}</p>
                      </details>
                    ) : (
                      <p className="description">{j.text}</p>
                    )}
                    {!!j.after.length && (
                      <div className="dependency">
                        <CornerDownRight size={15} />
                        <span>{tr({ zh: '前序任务', en: 'After' })}</span>
                        {j.after.map((id) => (
                          <span key={id} title={all.get(id)?.text}>
                            {all.get(id)?.name ?? id.slice(-6)}
                          </span>
                        ))}
                      </div>
                    )}
                    {j.state === 'approval' && (
                      <div className="review-gate">
                        {j.after.map((id) => {
                          const result = all.get(id);
                          return (
                            <details className="answer" key={id}>
                              <summary>
                                {result?.name}
                                {tr({ zh: ' 的交接内容', en: ' handoff' })}
                              </summary>
                              <p>{result?.answer?.slice(0, 1800) || result?.text}</p>
                            </details>
                          );
                        })}
                        <div className="total">
                          <span>
                            {tr({
                              zh: '这一步还未派发。请核对工作范围和权限。',
                              en: 'Review the scope and permissions before starting.',
                            })}
                          </span>
                          <button
                            className="action primary"
                            disabled={busy}
                            onClick={(e) => {
                              if (e.detail < 2) void run({ action: 'approve', id: j.id });
                            }}
                          >
                            <Check size={15} />
                            {tr({ zh: '确认派发', en: 'Approve' })}
                          </button>
                        </div>
                      </div>
                    )}
                    {j.approvedAt && (
                      <p className="sub">
                        {tr({ zh: '确认于 ', en: 'Approved ' })}
                        {clockTime(j.approvedAt)}
                      </p>
                    )}
                    {j.issue && <p className="issue">{issues[j.issue] || issues.unavailable}</p>}
                    {j.state === 'pending' && !data.paused && (
                      <p className="sub">
                        {waitingFor.length
                          ? tr({
                              zh: '等待 ' + waitingFor.map((s) => s!.name).join('、') + ' 完成',
                              en: 'Waiting for ' + waitingFor.map((s) => s!.name).join(', '),
                            })
                          : tr({
                              zh: '等待负责人或项目空闲',
                              en: 'Waiting for the assignee or the project to be available',
                            })}
                      </p>
                    )}
                    {j.state === 'queued' && (
                      <p className="sub">
                        {tr({
                          zh: '等待原会话接收。必要时请在 Codex 打开会话。',
                          en: 'Waiting for the original thread. Open it in Codex if needed.',
                        })}
                      </p>
                    )}
                    {!j.discussion && j.state === 'completed' && !j.answer && (
                      <p className="sub">
                        {tr({
                          zh: '此回合没有可交接的公开回复，后续仅传递任务说明。',
                          en: 'No visible answer. Handoffs will only include the assignment.',
                        })}
                      </p>
                    )}
                    {j.answer && (
                      <details className="answer" open={group || active.length <= 3}>
                        <summary>{tr({ zh: '任务回复', en: 'Result' })}</summary>
                        <p>{j.answer}</p>
                      </details>
                    )}
                    <div className="job-actions">
                      {m && (
                        <button className="plain" onClick={() => visit(m)} disabled={busy}>
                          {tr({ zh: '去工位', en: 'Visit desk' })}
                          <ArrowRight size={15} />
                        </button>
                      )}
                      {j.threadId && (
                        <a className="plain" href={threadURL(j.threadId)}>
                          {tr({ zh: '原会话', en: 'Thread' })}
                          <ExternalLink size={14} />
                        </a>
                      )}
                      {j.state === 'completed' && (
                        <button className="plain" onClick={() => assign({ previous: j })} disabled={busy}>
                          {tr({ zh: '交给下一位', en: 'Hand off' })}
                        </button>
                      )}
                      {!j.discussion && doneStates.has(j.state) && canRepeat && (
                        <button className="plain" onClick={() => assign({ copy: j })} disabled={busy}>
                          {tr({ zh: '复用任务', en: 'Reuse task' })}
                        </button>
                      )}
                      {(j.state === 'queued' || j.state === 'uncertain') && (
                        <button
                          disabled={busy}
                          className="plain"
                          onClick={() => void run({ action: 'check', id: j.id })}
                        >
                          {pending === j.id
                            ? tr({ zh: '正在核对', en: 'Checking' })
                            : verified === j.id
                              ? tr({ zh: '已核对，再检查', en: 'Check again' })
                              : tr({ zh: '核对投递', en: 'Check delivery' })}
                        </button>
                      )}
                      {j.state === 'uncertain' &&
                        confirmButton(
                          j.id,
                          tr({ zh: '停止跟踪', en: 'Stop tracking' }),
                          { action: 'dismiss', id: j.id },
                          tr({
                            zh: '请先确认原会话。此操作保留原任务，并阻止后续交接。',
                            en: 'Check Codex first. This leaves the task untouched and blocks dependent work.',
                          })
                        )}
                      {doneStates.has(j.state) && (
                        <button
                          type="button"
                          className="plain archive"
                          disabled={busy}
                          onClick={() => void run({ action: 'archive', id: j.id, archived: !j.archived })}
                        >
                          {j.archived ? tr({ zh: '恢复', en: 'Restore' }) : tr({ zh: '归档', en: 'Archive' })}
                        </button>
                      )}
                      {cancelled &&
                        confirmButton(
                          j.id,
                          j.state === 'running'
                            ? tr({ zh: '停止任务', en: 'Stop' })
                            : j.state === 'queued'
                              ? tr({ zh: '撤回', en: 'Withdraw' })
                              : tr({ zh: '取消任务', en: 'Cancel' }),
                          { action: 'cancel', id: j.id }
                        )}
                    </div>
                  </article>
                );
              }}
            </RunLog>
            {!active.length && (
              <div className="empty-message">
                <ClipboardList size={28} />
                <p>
                  {normalized
                    ? tr({ zh: '当前记录里没有匹配项。', en: 'No matches in loaded tasks.' })
                    : filter === 'archived'
                      ? tr({ zh: '当前记录里没有已归档的任务。', en: 'No archived tasks in this list.' })
                      : filter
                        ? tr({ zh: '所有任务均已结束。', en: 'No open tasks.' })
                        : tr({
                            zh: '从办公室分配的任务和回复会保留在这里。',
                            en: 'Your assignments and results will appear here.',
                          })}
                </p>
              </div>
            )}
            {filter !== 'live' && cursor && (
              <button className="action secondary older" disabled={loading} onClick={() => void older()}>
                {tr({ zh: '加载更早的任务', en: 'Load earlier tasks' })}
              </button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
