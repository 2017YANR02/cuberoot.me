import { useLayoutEffect, useRef, useState } from 'react';
import { Bookmark, Check, ChevronDown, ListPlus, LockKeyhole, Plus, Send, Trash2, Workflow } from 'lucide-react';
import type {
  Assignment,
  Employee,
  Job,
  Member,
  Office,
  OfficeAction,
  Recipient,
  Workflow as SavedWorkflow,
} from './contract.ts';
import { doneStates } from './contract.ts';
import { display, explain, isLead, issues, tr } from './local.ts';
import { Modal } from './Panels.tsx';
import { WorkGraph } from './WorkGraph.tsx';

export type Draft = {
  member?: Member;
  clone?: Member;
  employee?: Employee;
  previous?: Job;
  copy?: Job;
  batch?: Job[];
  workflow?: SavedWorkflow;
  save?: boolean;
};
export interface OfficePanelProps {
  data: Office;
  act: (command: OfficeAction) => Promise<void>;
  close: () => void;
}
const blank = (): Recipient => ({ kind: 'new', name: '', brief: '' });
function fresh(after: string[] = []): Assignment {
  return { id: crypto.randomUUID(), target: blank(), text: '', access: 'read-only', after };
}
function copySteps(flow: SavedWorkflow) {
  const ids = new Map(flow.steps.map((s) => [s.id, crypto.randomUUID()]));
  return flow.steps.map((s) => ({ ...s, id: ids.get(s.id)!, after: s.after.map((id) => ids.get(id)!) }));
}
function seed(data: Office, draft?: Draft): Assignment {
  const step = fresh(draft?.previous ? [draft.previous.id] : []);
  if (!draft) return step;
  if (draft.previous?.discussion?.phase === 'summary' && draft.previous.answer) {
    // The chair's text remains a dependency, never an instruction to execute.
    step.text = tr({
      zh: '请根据附带的会议总结，评估建议的下一步。列出可行的具体方案、验收条件和仍需确认的事项。',
      en: 'Review the next steps in the attached meeting summary. Propose a concrete plan, acceptance criteria and open questions.',
    });
  }
  const { member, clone, copy } = draft;
  const worker =
    draft.employee ??
    data.employees.find((e) =>
      member ? e.id === member.employeeId || e.threadId === member.rootId : copy && e.id === copy.employeeId
    );
  if (worker) {
    step.target = { kind: 'employee', id: worker.id };
    if (member && !isLead(member))
      step.text = tr({
        zh: '请将以下工作转交给 ' + (member.nickname || member.name) + '（' + member.name + '）。\n',
        en: 'Please relay this request to ' + (member.nickname || member.name) + ' (' + member.name + ').\n',
      });
  } else if (clone) {
    step.target = {
      kind: 'new',
      name: display(clone).slice(0, 40),
      brief: tr({ zh: '负责「' + clone.name + '」相关工作。', en: 'Work on ' + clone.name + '.' }),
    };
  } else if (member) {
    step.target = { kind: 'thread', id: member.id };
    step.access = 'inherit';
  } else if (copy && !copy.employeeId && copy.threadId) {
    step.target = { kind: 'thread', id: copy.delegate ?? copy.threadId };
    step.access = 'inherit';
  }
  if (copy) step.text = copy.text;
  return step;
}
function employeeLabel(e: Employee) {
  return e.offDuty ? tr({ zh: e.name + '（已下班）', en: e.name + ' (off duty)' }) : e.name;
}
export function assignmentTitle(target: Recipient, data: Office, steps: Assignment[]): string {
  if (target.kind === 'new') return target.name.trim() || tr({ zh: '新员工', en: 'New employee' });
  if (target.kind === 'thread')
    return data.members.find((m) => m.id === target.id)?.name || tr({ zh: '会话已离开', en: 'No longer available' });
  const prepared = steps.find((s) => s.id === target.id)?.target;
  const employee = data.employees.find((e) => e.id === target.id);
  return (
    (prepared?.kind === 'new' ? prepared.name : employee && employeeLabel(employee)) ||
    tr({ zh: '选择员工', en: 'Select employee' })
  );
}
function recipientValue(target: Recipient): string {
  return target.kind === 'new' ? 'new' : target.kind + '-' + target.id;
}
function recipient(value: string): Recipient {
  if (value.startsWith('employee-')) return { kind: 'employee', id: value.slice(9) };
  if (value.startsWith('thread-')) return { kind: 'thread', id: value.slice(7) };
  return blank();
}

function repeatGroup(data: Office, jobs: Job[]) {
  const composed = jobs.map((copy) => seed(data, { copy }));
  const keys = new Map(jobs.map((j, i) => [j.id, composed[i].id]));
  return composed.map((s, i) => {
    const original = jobs[i];
    // Never escalate the access shown by a fresh draft. Make the operator
    // review writes and any work inherited from a desktop thread.
    return {
      ...s,
      after: original.after.map((id) => keys.get(id) ?? id),
      review: original.access !== 'read-only' || original.review,
    };
  });
}
export function Composer({
  data,
  act,
  close,
  draft,
  done,
}: OfficePanelProps & { draft?: Draft; done: (workflows?: boolean) => void }) {
  const workflow = draft?.workflow;
  const [steps, setSteps] = useState(() =>
    workflow ? copySteps(workflow) : draft?.batch ? repeatGroup(data, draft.batch) : [seed(data, draft)]
  );
  const [saving, saveMode] = useState(!!draft?.save);
  const [flowName, nameFlow] = useState(workflow?.name ?? '');
  const [goal, setGoal] = useState('');
  const [confirmClose, askClose] = useState(false);
  const [initial] = useState(() => JSON.stringify({ steps, flowName, goal }));
  const changed = JSON.stringify({ steps, flowName, goal }) !== initial;
  const [flowId] = useState(() => workflow?.id ?? crypto.randomUUID());
  const strip = useRef<HTMLDivElement>(null);
  const [index, select] = useState(0);
  const [graph, diagram] = useState(!!draft?.batch);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState('');
  const current = steps[index];
  useLayoutEffect(() => {
    const element = strip.current?.querySelector<HTMLElement>('[aria-pressed=true]');
    element?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [index]);
  const { target } = current;
  const historical = (s: Assignment) => s.after.filter((id) => !steps.some((p) => p.id === id));
  const linked = steps.findIndex((s) => historical(s).length > 0);
  const temporary = steps.findIndex(
    ({ target: t }) => t.kind === 'thread' && data.members.some((m) => m.id === t.id && !isLead(m))
  );
  const blockedBy = saving ? (linked >= 0 ? linked : temporary) : -1;
  const offDutyStep = saving
    ? -1
    : steps.findIndex(
        ({ target: t }) => t.kind === 'employee' && data.employees.some((e) => e.id === t.id && e.offDuty)
      );
  const focusHistory = useRef<HTMLButtonElement>(null);
  function toggleSaving() {
    if (!saving && linked >= 0) select(linked);
    saveMode(!saving);
    setError('');
  }
  const updates = (items: Assignment[]) => {
    setSteps(items);
    setError('');
  };
  function patch(update: Partial<Assignment>) {
    updates(steps.map((s) => (s === current ? { ...s, ...update } : s)));
  }
  const previous = steps.slice(0, index);
  const others = data.members.filter((m) => isLead(m) && !m.employeeId);
  const thread = target.kind === 'thread' ? data.members.find((m) => m.id === target.id) : undefined;
  const owner = thread && others.find((m) => m.id === thread.rootId);
  const employee = target.kind === 'employee' ? data.employees.find((e) => e.id === target.id) : undefined;
  const reuse = steps.some((s) => s.target.kind === 'employee' && s.target.id === current.id);
  const available = data.jobs
    .filter((j) => !j.archived && (j.state === 'completed' || !doneStates.has(j.state)))
    .reverse();
  const choose = (value: string) => {
    const to = recipient(value);
    patch({ target: to, access: to.kind === 'thread' ? 'inherit' : 'read-only' });
  };
  const toggle = (id: string) =>
    patch({ after: current.after.includes(id) ? current.after.filter((k) => k !== id) : [...current.after, id] });
  const add = () => {
    updates([...steps, fresh([steps.at(-1)!.id])]);
    select(steps.length);
  };
  const remove = () => {
    updates(
      steps.filter((s) => s !== current).map((s) => ({ ...s, after: s.after.filter((id) => id !== current.id) }))
    );
    select(Math.max(index - 1, 0));
  };
  async function submit() {
    if (submitting.current || confirmClose || offDutyStep >= 0) return;
    if (saving && !flowName.trim()) return setError(tr({ zh: '请为流程命名。', en: 'Give the workflow a name.' }));
    if (blockedBy >= 0) {
      select(blockedBy);
      focusHistory.current?.focus();
      return;
    }
    const prefix =
      workflow && goal.trim() ? tr({ zh: '本次共同目标', en: 'Goal for this run' }) + '\n' + goal.trim() + '\n\n' : '';
    for (const [i, s] of steps.entries()) {
      const { target: t } = s;
      const reject = (reason: string) => {
        select(i);
        setError(reason);
      };
      if (t.kind === 'new') {
        if (!t.name.trim()) return reject(tr({ zh: '请给新员工取一个名字。', en: 'Name the new employee.' }));
        if (
          [
            ...data.employees.map((e) => e.name),
            ...steps.slice(0, i).map((a) => (a.target.kind === 'new' ? a.target.name.trim() : '')),
          ].some((n) => n.toLowerCase() === t.name.trim().toLowerCase())
        )
          return reject(issues.duplicate_name);
      }
      if (!s.text.trim()) return reject(tr({ zh: '请写下这一项的具体任务。', en: 'Describe this assignment.' }));
      if (!saving && s.text.length + prefix.length > 8000)
        return reject(
          tr({ zh: '目标和任务合计不能超过 8000 字。', en: 'Keep the goal and assignment under 8,000 characters.' })
        );
      if (t.kind === 'thread' && !data.members.some((m) => m.id === t.id)) return reject(issues.missing);
    }
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      if (saving) await act({ action: 'workflow', id: flowId, name: flowName, steps, revision: workflow?.updatedAt });
      else
        await act({
          action: 'assign',
          assignments: steps.map((s) => ({ ...s, text: prefix + s.text })),
          workflow: workflow && { id: workflow.id, revision: workflow.updatedAt },
        });
      done(saving);
    } catch (e) {
      setError(explain(e));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  const earlier = historical(current).map(
    (id) =>
      data.jobs.find((j) => j.id === id) ??
      (draft?.previous?.id === id ? draft.previous : undefined) ?? {
        id,
        name: tr({ zh: '历史任务', en: 'Past task' }),
        text: id.slice(0, 8),
      }
  );
  const recipients = steps.filter((s) => s.access === 'inherit').length;
  const writers = steps.filter((s) => s.access === 'workspace-write').length;
  return (
    <Modal
      title={
        saving
          ? tr({ zh: '保存流程', en: 'Save workflow' })
          : workflow?.name || tr({ zh: '分配任务', en: 'Assign task' })
      }
      close={close}
      busy={busy}
      icon={<ListPlus size={21} />}
      kind="composer"
      guard={changed ? () => askClose(true) : undefined}
      action={<span className="project-label">{data.project.name}</span>}
    >
      {/* Only the explicit action may dispatch. A native form can implicitly
        submit when React replaces a confirmation button during a click. */}
      <div className="composer-form" onChange={() => askClose(false)}>
        {saving && (
          <div className="workflow-input">
            <label className="control">
              <span>{tr({ zh: '流程名称', en: 'Workflow name' })}</span>
              <input
                value={flowName}
                maxLength={48}
                onChange={(e) => nameFlow(e.target.value)}
                data-initial-focus
                autoFocus
                placeholder={tr({ zh: '例如，设计校对与复核', en: 'Design and review' })}
              />
            </label>
          </div>
        )}
        {workflow && !saving && (
          <div className="workflow-input">
            <label className="control">
              <span>
                {tr({ zh: '本次共同目标（发送给每一位员工）', en: 'Goal for this run (shared with every employee)' })}
              </span>
              <textarea
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                rows={2}
                maxLength={2000}
                data-initial-focus
                placeholder={tr({
                  zh: '可补充这次要处理的文件或要求',
                  en: 'Optional files or requirements for this run',
                })}
              />
            </label>
          </div>
        )}
        <div className="sequence">
          <div className="steps" ref={strip}>
            {steps.map((s, i) => (
              <button
                type="button"
                key={s.id}
                aria-pressed={index === i}
                onClick={() => {
                  select(i);
                  setError('');
                }}
              >
                <b>{i + 1}</b>
                <span>{assignmentTitle(s.target, data, steps)}</span>
              </button>
            ))}
          </div>
          {steps.length > 1 && (
            <button className="plain" type="button" aria-pressed={graph} onClick={() => diagram(!graph)}>
              <Workflow size={16} />
              {graph ? tr({ zh: '收起', en: 'Collapse' }) : tr({ zh: '分工图', en: 'Flow' })}
            </button>
          )}
          {steps.length < 8 && (
            <button type="button" className="plain" onClick={add} disabled={busy}>
              <Plus size={16} />
              {tr({ zh: '增加一步', en: 'Add step' })}
            </button>
          )}
        </div>
        {steps.length > 1 && graph && (
          <WorkGraph
            steps={steps}
            names={steps.map((s) => assignmentTitle(s.target, data, steps))}
            current={index}
            pick={(i) => {
              select(i);
              setError('');
            }}
          />
        )}
        <div className="panel-scroll" key={current.id}>
          <fieldset disabled={busy} className="step-editor">
            <div className="pair">
              <label className="control">
                <span>{tr({ zh: '分配给', en: 'Assign to' })}</span>
                <select value={recipientValue(target)} disabled={reuse} onChange={(e) => choose(e.target.value)}>
                  <option value="new">{tr({ zh: '新建常驻员工', en: 'New employee' })}</option>
                  {!!data.employees.length && (
                    <optgroup label={tr({ zh: '常驻员工', en: 'Employees' })}>
                      {data.employees.map((e) => (
                        <option value={'employee-' + e.id} key={e.id} disabled={!saving && e.offDuty}>
                          {employeeLabel(e)}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {previous.some((s) => s.target.kind === 'new') && (
                    <optgroup label={tr({ zh: '本次新增', en: 'New in this workflow' })}>
                      {previous.map(
                        (s, i) =>
                          s.target.kind === 'new' && (
                            <option value={'employee-' + s.id} key={s.id}>
                              {i + 1} / {assignmentTitle(s.target, data, steps)}
                            </option>
                          )
                      )}
                    </optgroup>
                  )}
                  {!!others.length && (
                    <optgroup label={tr({ zh: 'Codex 桌面会话', en: 'Codex desktop threads' })}>
                      {others.map((m) => (
                        <option value={'thread-' + m.id} key={m.id}>
                          {m.roomName ? m.roomName + ' / ' + m.name : m.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {thread && !isLead(thread) && (
                    <option value={recipientValue(target)}>
                      {display(thread)}
                      {tr({ zh: '（转交）', en: ' (via lead)' })}
                    </option>
                  )}
                  {!thread && target.kind === 'thread' && (
                    <option value={recipientValue(target)}>{tr({ zh: '会话已离开', en: 'Thread unavailable' })}</option>
                  )}
                </select>
              </label>
              {target.kind !== 'thread' && (
                <label className="control">
                  <span>{tr({ zh: '本次权限', en: 'Permissions' })}</span>
                  <select
                    value={current.access}
                    onChange={(e) =>
                      patch({
                        access: e.target.value === 'workspace-write' ? 'workspace-write' : 'read-only',
                        review: e.target.value === 'workspace-write' || current.review,
                      })
                    }
                  >
                    <option value="read-only">{tr({ zh: '只读', en: 'Read only' })}</option>
                    <option value="workspace-write">{tr({ zh: '允许修改项目', en: 'Edit project files' })}</option>
                  </select>
                </label>
              )}
            </div>
            {target.kind === 'new' ? (
              <div className="pair role">
                <label className="control">
                  <span>{tr({ zh: '姓名', en: 'Name' })}</span>
                  <input
                    data-initial-focus
                    maxLength={40}
                    value={target.name}
                    autoComplete="off"
                    onChange={(e) => patch({ target: { ...target, name: e.target.value } })}
                    placeholder={tr({ zh: '例如，设计复核', en: 'Design reviewer' })}
                  />
                </label>
                <label className="control">
                  <span>{tr({ zh: '长期职责（可选）', en: 'Standing instructions (optional)' })}</span>
                  <input
                    maxLength={1800}
                    value={target.brief}
                    autoComplete="off"
                    onChange={(e) => patch({ target: { ...target, brief: e.target.value } })}
                    placeholder={tr({ zh: '每次接单都要遵循的要求', en: 'Instructions for every assignment' })}
                  />
                </label>
              </div>
            ) : target.kind === 'thread' ? (
              <p className="note caution">
                {thread &&
                  !isLead(thread) &&
                  tr({
                    zh: '请「' + owner?.name + '」转交给 ' + display(thread) + '。',
                    en: 'Ask ' + owner?.name + ' to relay this to ' + display(thread) + '. ',
                  })}
                {tr({
                  zh: '发到原会话队列，沿用其权限。由原会话决定何时接收，必要时请在 Codex 中打开。',
                  en: 'Uses the original thread’s permissions and queue. It decides when to accept work. You may need to open it in Codex.',
                })}
              </p>
            ) : (
              <p className="note">
                {employee?.brief ||
                  (employee?.threadId
                    ? tr({
                        zh: '继续使用该员工的会话和已有上下文。',
                        en: 'Continue this employee’s existing conversation.',
                      })
                    : tr({
                        zh: '首次接单时创建独立会话。',
                        en: 'A dedicated thread starts with the first assignment.',
                      }))}
              </p>
            )}
            {current.access === 'workspace-write' && (
              <p className="note caution">
                {tr({
                  zh:
                    '可直接修改 ' +
                    data.project.name +
                    ' 中的文件。办公室会让可写任务逐个执行，当前的桌面会话也可能在编辑这个项目。',
                  en:
                    'Can edit files in ' +
                    data.project.name +
                    '. Managed writers run one at a time. Desktop threads may be editing this project separately.',
                })}
              </p>
            )}
            {draft?.previous?.discussion?.phase === 'summary' && current.after.includes(draft.previous.id) && (
              <details className="meeting-attachment">
                <summary>{tr({ zh: '已附主持总结', en: 'Meeting summary attached' })}</summary>
                <p>{draft.previous.answer?.slice(0, 1800)}</p>
              </details>
            )}
            <label className="control task-text">
              <span>{tr({ zh: '这次要做什么', en: 'Assignment' })}</span>
              <textarea
                value={current.text}
                rows={4}
                maxLength={8000}
                data-initial-focus={target.kind !== 'new' ? true : undefined}
                onChange={(e) => patch({ text: e.target.value })}
                placeholder={tr({
                  zh: '写明目标、文件范围和希望收到的结果',
                  en: 'Describe the goal, scope and expected result',
                })}
              />
            </label>
            {(!!previous.length || (!saving && !!available.length) || !!earlier.length) && (
              <div className="handoff">
                <div className="handoff-title">
                  <Workflow size={15} />
                  <b>{tr({ zh: '等待前序任务', en: 'Wait for tasks' })}</b>
                  {!saving && available.some((j) => !current.after.includes(j.id)) && (
                    <label className="link-select">
                      {tr({ zh: '关联历史任务', en: 'Link a task' })}
                      <ChevronDown size={13} />
                      <select
                        value=""
                        disabled={current.after.length >= 8}
                        aria-label={tr({ zh: '关联历史任务', en: 'Link a task' })}
                        onChange={(e) => {
                          if (e.target.value) toggle(e.target.value);
                        }}
                      >
                        <option value="">{tr({ zh: '选择前序任务', en: 'Choose dependency' })}</option>
                        {available.map(
                          (j) =>
                            !current.after.includes(j.id) && (
                              <option value={j.id} key={j.id}>
                                {j.name} / {j.text.slice(0, 65)}
                              </option>
                            )
                        )}
                      </select>
                    </label>
                  )}
                </div>
                <div className="handoff-options">
                  {[
                    ...previous.map((s, i) => ({
                      id: s.id,
                      label: i + 1 + ' / ' + assignmentTitle(s.target, data, steps),
                    })),
                    ...earlier.map((j) => ({ id: j.id, label: j.name + ' / ' + j.text.slice(0, 30) })),
                  ].map((s) => (
                    <button
                      key={s.id}
                      className="choice"
                      type="button"
                      onClick={() => toggle(s.id)}
                      aria-pressed={current.after.includes(s.id)}
                      disabled={current.after.length >= 8 && !current.after.includes(s.id)}
                    >
                      {current.after.includes(s.id) ? <Check size={15} /> : <Plus size={15} />}
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
                <p className="sub">
                  {current.after.length
                    ? tr({
                        zh: '全部完成后，自动交接结果摘要。任一失败会阻止这一步。',
                        en: 'Start with their summaries after all finish. A failed step blocks this one.',
                      })
                    : tr({
                        zh: '不等待其他任务。不同员工可并行，单个员工按顺序执行。',
                        en: 'No dependencies. Separate employees can work in parallel. Each follows their own queue.',
                      })}
                </p>
              </div>
            )}
            <label className="review-choice">
              <input type="checkbox" checked={!!current.review} onChange={(e) => patch({ review: e.target.checked })} />
              <span>
                {tr({ zh: '轮到这一步时，等我确认再派发', en: 'Ask me to review this step before dispatch' })}
              </span>
            </label>
            {reuse && (
              <p className="sub">
                {tr({
                  zh: '后续任务正在复用这位员工，修改负责人前请先解除复用。',
                  en: 'A later step uses this employee. Reassign that step to change this recipient.',
                })}
              </p>
            )}
            {steps.length > 1 && !reuse && (
              <button type="button" className="plain danger remove-step" onClick={remove}>
                <Trash2 size={15} />
                {tr({ zh: '移除此步', en: 'Remove step' })}
              </button>
            )}
          </fieldset>
        </div>
        {offDutyStep >= 0 && (
          <div className="save-warning" role="status">
            <span>
              {tr({
                zh: '步骤 ' + (offDutyStep + 1) + ' 的员工已下班，请换人或让该员工上班。',
                en: 'The employee for step ' + (offDutyStep + 1) + ' is off duty. Reassign the step or clock them in.',
              })}
            </span>
            {index !== offDutyStep && (
              <button type="button" className="plain" onClick={() => select(offDutyStep)}>
                {tr({ zh: '查看步骤 ' + (offDutyStep + 1), en: 'Go to step ' + (offDutyStep + 1) })}
              </button>
            )}
          </div>
        )}
        {blockedBy >= 0 && (
          <div className="save-warning">
            <span>
              {linked >= 0
                ? tr({
                    zh: '步骤 ' + (linked + 1) + ' 关联了历史任务。保存流程前请解除关联。',
                    en: 'Step ' + (linked + 1) + ' uses a past task. Unlink it before saving.',
                  })
                : issues.workflow_delegate}
            </span>
            <button
              type="button"
              className="plain"
              ref={focusHistory}
              onClick={() => {
                if (index !== blockedBy) select(blockedBy);
                else if (linked >= 0) patch({ after: current.after.filter((id) => !historical(current).includes(id)) });
                else if (thread) choose('thread-' + thread.rootId);
              }}
            >
              {index !== blockedBy
                ? tr({ zh: '查看步骤 ' + (blockedBy + 1), en: 'Go to step ' + (blockedBy + 1) })
                : linked >= 0
                  ? tr({ zh: '解除关联', en: 'Unlink' })
                  : tr({ zh: '选择负责人', en: 'Use lead' })}
            </button>
          </div>
        )}
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        {confirmClose ? (
          <div key="discard" className="panel-bottom discard" role="alert">
            <span>{tr({ zh: '这份草稿还没有保存或派发。', en: 'This draft has not been saved or assigned.' })}</span>
            <button type="button" autoFocus className="action primary" onClick={() => askClose(false)}>
              {tr({ zh: '继续编辑', en: 'Keep editing' })}
            </button>
            <button type="button" className="plain danger" onClick={close}>
              {tr({ zh: '放弃草稿', en: 'Discard' })}
            </button>
          </div>
        ) : (
          <div key="actions" className="panel-bottom">
            {saving ? (
              <div className="dispatch-note">
                <Bookmark size={15} />
                <span>
                  {tr({
                    zh: '仅保存流程和常驻员工，暂不派发。',
                    en: 'Save the workflow and employees without dispatching.',
                  })}
                </span>
              </div>
            ) : (
              <div className="dispatch-note">
                <LockKeyhole size={15} />
                <span>
                  {data.paused && (
                    <strong className="paused-note">
                      {tr({ zh: '派发已暂停，任务会先排队', en: 'Dispatch paused. Work will wait.' })}
                    </strong>
                  )}
                  {[
                    writers ? tr({ zh: writers + ' 项可写项目', en: writers + ' can edit' }) : '',
                    recipients
                      ? tr({ zh: recipients + ' 项用原会话权限', en: recipients + ' inherit permissions' })
                      : '',
                    !writers && !recipients
                      ? tr({ zh: '只读，使用本机 Codex 额度', en: 'Read only, uses local Codex quota' })
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' / ')}
                </span>
              </div>
            )}
            {!draft?.save && !workflow && (
              <button className="action secondary" type="button" disabled={busy} onClick={toggleSaving}>
                {saving ? tr({ zh: '返回派单', en: 'Back' }) : tr({ zh: '存为流程', en: 'Save as workflow' })}
              </button>
            )}
            <button
              key={saving ? 'save' : 'dispatch'}
              className="action primary"
              type="button"
              disabled={busy || blockedBy >= 0 || offDutyStep >= 0}
              onClick={(e) => {
                if (e.detail < 2) void submit();
              }}
            >
              {saving ? <Bookmark size={16} /> : <Send size={16} />}
              {busy
                ? tr({ zh: '正在提交', en: 'Submitting' })
                : saving
                  ? tr({ zh: '保存流程', en: 'Save workflow' })
                  : tr({
                      zh: '分配 ' + steps.length + ' 项任务',
                      en: 'Assign ' + steps.length + ' task' + (steps.length > 1 ? 's' : ''),
                    })}
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
