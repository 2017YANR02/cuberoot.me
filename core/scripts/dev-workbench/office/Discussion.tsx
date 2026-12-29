import { useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  ChevronLeft,
  ChevronRight,
  Check,
  CircleAlert,
  ClipboardCheck,
  ClipboardList,
  Copy,
  CornerUpLeft,
  Crown,
  MessageCircle,
  MessagesSquare,
  Plus,
  Square,
  UserRound,
} from 'lucide-react';
import type { OfficePanelProps } from './Assignments.tsx';
import { canInterject, doneStates, responseSeat, type Job, type JobPage, type Member } from './contract.ts';
import { clockTime, explain, issues, jobStates, request, tr } from './local.ts';
import { Modal, Portrait } from './Panels.tsx';
import { MeetingTable, seatPosition } from './MeetingTable.tsx';
import type { Agenda } from './MeetingInvite.tsx';
import { FloorInput, type QuestionDraft } from './FloorInput.tsx';
import './discussion.css';

interface Props extends OfficePanelProps {
  drafts: Record<string, QuestionDraft>;
  saveDraft: (id: string, draft: QuestionDraft) => void;
  selected?: string;
  history?: Job[];
  visit: (m: Member) => void;
  tasks: () => void;
  meeting: (agenda?: Agenda) => void;
  assign: (source: Job) => void;
}
const title = tr({ zh: '讨论记录', en: 'Discussions' });
const fresh = tr({ zh: '新会议', en: 'New meeting' });
const back = tr({ zh: '全部讨论', en: 'All discussions' });
const tasksText = tr({ zh: '任务记录', en: 'Tasks' });
const chair = tr({ zh: '主持', en: 'Chair' });
const questionsLabel = tr({ zh: '会中问答', en: 'Q&A' });
const you = tr({ zh: '你', en: 'You' });
const everyone = tr({ zh: '全员', en: 'Everyone' });
const followLabel = tr({ zh: '追问', en: 'Ask' });
// Negative lanes are organizer-led exchanges. The original round numbers
// never change, even when someone asks a question at the last second.
function lane(job: Job) {
  const d = job.discussion!;
  return d.floor ? -d.floor.number : d.round;
}
function seatLabel(job: Job) {
  return job.discussion!.speaker;
}
function questionLabel(j: Job) {
  return j.discussion!.floor?.target ? '@' + seatLabel(j) : everyone;
}
function responseSource(j: Job, records: Map<string, Job>) {
  const d = j.discussion!;
  if (d.phase === 'reply') return records.get(j.after[responseSeat(d, j.after.length)]);
  if (d.floor?.target && d.floor.id !== j.id) return records.get(d.floor.id);
}
const countReplies = (steps: Job[]) => steps.filter((j) => j.state === 'completed' && !!j.answer).length;
function phaseName(n: number, total: number) {
  if (n < 0) return questionsLabel + ' ' + -n;
  if (n === 1) return tr({ zh: '独立提案', en: 'Ideas' });
  if (n > total) return tr({ zh: '主持总结', en: 'Summary' });
  return n === 2 ? tr({ zh: '相互质询', en: 'Challenges' }) : tr({ zh: '回应质询', en: 'Responses' });
}
function badgeKey(j: Job) {
  return j.employeeId ?? j.delegate ?? j.threadId!;
}
function evidence(j: Job) {
  if (j.state === 'queued') return tr({ zh: '已排队', en: 'Queued' });
  if (j.state === 'received') return tr({ zh: '已接收', en: 'Received' });
  if (j.state === 'pending' && j.discussion?.floor) {
    const q = j.discussion.floor;
    return q.target && j.id !== q.id ? tr({ zh: '等点名回复', en: 'Waiting for reply' }) : jobStates.pending;
  }
  if (j.state === 'pending' && j.after.length) return tr({ zh: '等上轮发言', en: 'After previous round' });
  if (j.state === 'completed')
    return j.answer ? tr({ zh: '已发言', en: 'Spoke' }) : tr({ zh: '无公开回复', en: 'No visible reply' });
  return jobStates[j.state];
}
function summary(steps: Job[]) {
  const final = steps.findLast((j) => j.discussion?.phase === 'summary');
  if (steps.some((j) => j.state === 'uncertain')) return tr({ zh: '待核对', en: 'Check delivery' });
  if (steps.some((j) => ['failed', 'blocked'].includes(j.state))) return tr({ zh: '有阻碍', en: 'Blocked' });
  if (steps.some((j) => !doneStates.has(j.state))) return tr({ zh: '进行中', en: 'In progress' });
  if (final?.state === 'completed' && final.answer) return tr({ zh: '已总结', en: 'Summarized' });
  return tr({ zh: '已结束', en: 'Ended' });
}
function copyText(jobs: Job[]) {
  const total = jobs[0].discussion!.rounds;
  const lines = [jobs[0].text, clockTime(jobs[0].createdAt)];
  const records = new Map(jobs.map((j) => [j.id, j]));
  let last = 0;
  for (const j of jobs) {
    const { speaker, floor } = j.discussion!;
    const round = lane(j);
    if (round !== last) lines.push('', phaseName(round, total));
    last = round;
    if (floor?.id === j.id) {
      const quote = floor.quote && records.get(floor.quote);
      if (quote) lines.push('> ' + seatLabel(quote) + '  ' + quote.answer);
      lines.push(you + ' → ' + questionLabel(j), j.text);
    }
    const other = responseSource(j, records);
    lines.push(speaker + (other ? ' → ' + other.discussion!.speaker : ''), j.answer || '[' + evidence(j) + ']');
  }
  return lines.join('\n');
}
function Face({ m }: { m?: Member }) {
  return m ? (
    <Portrait member={m} />
  ) : (
    <span className="past-face">
      <UserRound size={18} />
    </span>
  );
}
function Resolution({ answer }: { answer: string }) {
  // Older receipts flatten the assistant's whitespace. Only split on three
  // ordered, explicit headings. Never synthesize missing conclusions.
  const sections =
    /^\s*[「【]?(共识|Agreement)[」】]?[\s:：]+([\s\S]+?)\s+[「【]?(分歧|Disagreements)[」】]?[\s:：]+([\s\S]+?)\s+[「【]?(下一步|Next steps)[」】]?[\s:：]+([\s\S]+)$/i.exec(
      answer
    );
  if (!sections) return <p>{answer}</p>;
  return (
    <div className="resolution-parts">
      {[1, 3, 5].map((i) => (
        <div key={i}>
          <h3>{sections[i]}</h3>
          <p>{sections[i + 1].replace(/\s+-\s+/g, '\n- ')}</p>
        </div>
      ))}
    </div>
  );
}
interface SeatProps {
  members: Map<string, Member>;
  steps: Job[];
  seats: Job[];
  round: number;
  focus?: string;
  jump: (job: Job) => void;
  ask?: (job: Job) => void;
}
function FloorSeats({ members, steps, seats, round, focus, jump, ask }: SeatProps) {
  const [over, hover] = useState<string>();
  const total = steps[0].discussion!.rounds;
  const active = steps.filter((j) => lane(j) === round);
  if (round > total) active.reverse();
  const find = (index: number) =>
    active.find((j) => j.discussion!.seat === index) ??
    steps.findLast((j) => j.discussion!.seat === index && !!j.answer) ??
    seats[index];
  const picked =
    active.find((j) => j.id === over) ??
    active.find((j) => j.id === focus) ??
    active.find((j) => j.state === 'running' || j.state === 'received') ??
    active.filter((j) => j.answer).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const d = picked?.discussion;
  const target =
    d?.phase === 'reply' && picked
      ? responseSeat(d, picked.after.length)
      : d?.floor?.target && d.floor.id !== picked?.id
        ? seats.findIndex((s) => s.id === d.floor!.target)
        : undefined;
  const showLine = target !== undefined && d && seats[target];
  const grid = tr({ zh: '按人追踪发言', en: 'Follow a speaker' });
  function pointTo(job: Job) {
    return {
      onMouseEnter: () => hover(job.id),
      onMouseLeave: () => hover(undefined),
      onFocus: () => hover(job.id),
      onBlur: () => hover(undefined),
      onClick: () => jump(job),
    };
  }
  return (
    <aside className="minutes-seats" aria-label={grid}>
      <MeetingTable from={d?.seat} to={target}>
        {seats.map((seed, i) => {
          const j = find(i);
          const label = seed.discussion!.speaker;
          return (
            <button
              key={seed.id}
              type="button"
              className={'meeting-seat place-' + i}
              style={seatPosition(i)}
              aria-label={label + ' / ' + phaseName(lane(j), total)}
              title={label}
              data-speaker={i === d?.seat}
              data-reply={i === target}
              {...pointTo(j)}
            >
              <Face m={members.get(badgeKey(seed))} />
              <b>{label}</b>
              {!i && (
                <span className="meeting-crown" aria-hidden="true">
                  <Crown size={12} />
                </span>
              )}
              {round <= total && (
                <span className={'meeting-result ' + j.state} aria-hidden="true">
                  {j.answer ? <Check size={11} /> : ['failed', 'blocked', 'uncertain'].includes(j.state) ? '!' : null}
                </span>
              )}
            </button>
          );
        })}
      </MeetingTable>
      <div className="spoken-to">
        {showLine ? (
          <>
            <b>{d.speaker}</b>
            <span>{tr({ zh: '回应', en: 'responds to' })}</span>
            <b>{seats[target].discussion!.speaker}</b>
          </>
        ) : d?.floor ? (
          <>
            <b>{you}</b>
            <ArrowRight size={14} />
            <b>{d.floor.target ? '@' + d.speaker : everyone}</b>
          </>
        ) : d?.phase === 'summary' ? (
          <>
            <Crown size={15} />
            <b>{d.speaker}</b>
            {tr({ zh: '主持总结', en: 'wraps up' })}
          </>
        ) : (
          grid
        )}
      </div>
      <div className="speaker-grid">
        {seats.map((job, i) => {
          const j = find(i);
          return (
            <div key={job.id} className="speaker-progress" data-current={i === d?.seat}>
              <button type="button" className="speaker-jump" {...pointTo(j)} title={job.discussion!.speaker}>
                <span>{i + 1}</span>
                <b>{job.discussion!.speaker}</b>
              </button>
              {steps
                .filter((x) => x.discussion!.seat === i && !x.discussion!.floor && x.discussion!.round <= total)
                .map((x) => {
                  const label =
                    job.discussion!.speaker + ' / ' + phaseName(x.discussion!.round, total) + ' / ' + evidence(x);
                  return (
                    <button
                      key={x.id}
                      className={'reply-cell ' + x.state}
                      type="button"
                      aria-label={label}
                      title={label}
                      data-round={x.discussion!.round === round}
                      {...pointTo(x)}
                    >
                      <span>
                        {x.answer ? (
                          <Check size={14} />
                        ) : x.state === 'cancelled' ? (
                          '–'
                        ) : x.issue ? (
                          '!'
                        ) : (
                          x.discussion!.round
                        )}
                      </span>
                    </button>
                  );
                })}
              {ask && (
                <button
                  type="button"
                  className="speaker-ask"
                  onClick={() => ask(job)}
                  title={followLabel + ' ' + seatLabel(job)}
                  aria-label={followLabel + ' ' + seatLabel(job)}
                >
                  <AtSign size={15} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
function speakingOrder(a: Job, b: Job) {
  const x = a.discussion!,
    y = b.discussion!;
  const order = (d: typeof x) => (d.phase === 'summary' ? 2 : d.floor ? 1 : 0);
  return (
    x.round - y.round ||
    order(x) - order(y) ||
    (x.floor?.number ?? 0) - (y.floor?.number ?? 0) ||
    Number(y.floor?.id === b.id) - Number(x.floor?.id === a.id) ||
    x.seat - y.seat ||
    a.createdAt - b.createdAt
  );
}
export function Discussion({
  data,
  act,
  close,
  selected,
  history,
  meeting,
  tasks,
  visit,
  assign,
  drafts,
  saveDraft,
}: Props) {
  const [picked, pick] = useState(selected);
  const [past, more] = useState<JobPage>();
  const [loading, load] = useState(false);
  const [error, warn] = useState('');
  const [busy, pending] = useState(false);
  const [copied, mark] = useState('');
  const [confirm, review] = useState(false);
  const [focus, show] = useState<{ round: number; job?: string }>();
  const [focusKey, aim] = useState(0);
  const [posting, setPosting] = useState(false);
  const [receipt, setReceipt] = useState<string>();
  const lock = useRef(false);
  const view = useRef<HTMLDivElement>(null);
  const cursor = past ? past.before : data.before;
  const records = new Map([...(past?.jobs ?? []), ...(history ?? []), ...data.jobs].map((j) => [j.id, j]));
  const members = new Map(data.members.map((m) => [m.employeeId ?? m.id, m]));
  const groups = new Map<string, Job[]>();
  for (const j of records.values()) {
    if (!j.discussion || !j.runId) continue;
    const list = groups.get(j.runId) ?? [];
    list.push(j);
    groups.set(j.runId, list);
  }
  for (const list of groups.values()) list.sort(speakingOrder);
  const latest = (list: Job[]) => Math.max(...list.map((j) => j.createdAt));
  const list = [...groups].sort((a, b) => latest(b[1]) - latest(a[1]));
  const steps = picked ? groups.get(picked) : undefined;
  const first = steps?.[0];
  const seats = steps?.filter((j) => j.discussion!.phase === 'idea') ?? [];
  const total = first?.discussion?.rounds ?? 2;
  const final = steps?.findLast((j) => j.discussion!.phase === 'summary');
  const questions = steps?.filter((j) => j.discussion!.floor?.id === j.id) ?? [];
  const onFloor = steps?.find((j) => j.discussion!.floor && !doneStates.has(j.state));
  const current = onFloor
    ? lane(onFloor)
    : (steps?.find((j) => !j.discussion!.floor && !doneStates.has(j.state))?.discussion?.round ?? total + 1);
  const round = focus?.round ?? current;
  const visible = steps?.filter((j) => lane(j) === round) ?? [];
  if (round > total) visible.reverse();
  const question = round < 0 ? questions.find((q) => lane(q) === round) : undefined;
  const source = question?.discussion?.floor?.quote;
  const original = source ? records.get(source) : undefined;
  const draft = (picked && drafts[picked]) || { text: '' };
  const remaining = steps?.filter((j) => j.state === 'pending' || j.state === 'approval').length ?? 0;
  const closed = steps?.every((j) => doneStates.has(j.state));
  const canRepeat = first && seats.length >= 2 && seats.length === final?.after.length;
  const done = closed && !!final?.answer && final.state === 'completed';
  const available = !!steps && canInterject(steps) && canRepeat;
  const disabled = !!(busy || confirm || data.paused || receipt);
  const copyLabel = copied === picked ? tr({ zh: '已复制', en: 'Copied' }) : tr({ zh: '复制记录', en: 'Copy notes' });
  // Keep an accepted message on screen while replies arrive. New rounds can
  // continue without moving the passage the user is currently reading.
  useLayoutEffect(() => {
    const id = receipt ?? draft.attemptId;
    if (!picked || !id || posting) return;
    const matched = questions.find((q) => q.id === id);
    if (!matched) return;
    if (id === draft.attemptId) saveDraft(picked, { text: '' });
    show({ round: lane(matched) });
    setReceipt(undefined);
    warn('');
  }, [receipt, draft.attemptId, data.jobs, picked, posting]);
  function mention(j: Job, quote = false) {
    if (!picked || !available || busy) return;
    const target = seats[j.discussion!.seat];
    if (!target) return;
    saveDraft(picked, { text: draft.text, target: target.id, quote: quote && j.answer ? j.id : undefined });
    review(false);
    aim((n) => n + 1);
  }
  async function interject(value: QuestionDraft) {
    if (!picked || !available || disabled || lock.current || document.hidden || !value.text.trim()) return;
    // A response can arrive after this panel is closed. Retain the same id
    // with the draft so a retry cannot submit another round of billed turns.
    const id = value.attemptId ?? crypto.randomUUID();
    saveDraft(picked, { ...value, attemptId: id });
    lock.current = true;
    pending(true);
    setPosting(true);
    warn('');
    mark('');
    try {
      await act({
        action: 'interject',
        runId: picked,
        id,
        text: value.text.trim(),
        target: value.target,
        quote: value.quote,
      });
      saveDraft(picked, { text: '' });
      setReceipt(id);
    } catch (err) {
      if (err instanceof Error && err.message === 'duplicate') {
        warn(
          tr({
            zh: '相同的追问已在进行。请打开「会中问答」查看。',
            en: 'This question is already in progress. Open Q&A to follow it.',
          })
        );
      } else warn(explain(err));
    } finally {
      pending(false);
      setPosting(false);
      lock.current = false;
    }
  }
  function select(id?: string) {
    pick(id);
    show(undefined);
    review(false);
    setReceipt(undefined);
    aim(0);
    warn('');
    mark('');
  }
  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    const line = focus?.job && [...el.children].find((node) => node.getAttribute('data-reply') === focus.job);
    if (line) line.scrollIntoView({ block: 'center' });
    else el.scrollTop = 0;
  }, [picked, round, focus]);
  async function older() {
    if (loading || !cursor) return;
    load(true);
    warn('');
    try {
      const page = await request<JobPage>(data.project.id, 'history/' + cursor);
      more({ jobs: [...page.jobs, ...(past?.jobs ?? [])], before: page.before });
    } catch (e) {
      warn(explain(e));
    } finally {
      load(false);
    }
  }
  async function stop() {
    if (!picked || !confirm || !remaining || lock.current || document.hidden) return;
    lock.current = true;
    pending(true);
    warn('');
    try {
      await act({ action: 'stopDiscussion', id: picked });
      review(false);
    } catch (e) {
      warn(explain(e));
    } finally {
      pending(false);
      lock.current = false;
    }
  }
  async function copy() {
    if (!steps || !picked) return;
    try {
      await navigator.clipboard.writeText(copyText(steps));
      mark(picked);
      warn('');
    } catch {
      warn(tr({ zh: '复制失败，请直接选中发言复制。', en: 'Copy failed. Select the text to copy it.' }));
    }
  }
  function followPair(before: Job, reply: Job) {
    if (!before.answer || !reply.answer || busy) return;
    // Limit the follow-up to the two quoted, verified speakers. Their
    // identities are checked once more when the invitation draft opens.
    const excerpt = (s: string, limit: number) => (s.length > limit ? s.slice(0, limit - 1) + '…' : s);
    const text = [
      tr({
        zh: '请你们两位围绕下面的分歧，提出一个最小验证方案。',
        en: 'Please propose one small experiment to resolve the point raised in this exchange.',
      }),
      excerpt(before.text, 340),
      excerpt(before.discussion!.speaker, 100) + '\n' + excerpt(before.answer, 600),
      excerpt(reply.discussion!.speaker, 100) + '\n' + excerpt(reply.answer, 600),
    ].join('\n\n');
    meeting({ members: [badgeKey(before), badgeKey(reply)], rounds: 2, text });
  }
  function reopen() {
    if (!first || !canRepeat) return;
    const context =
      done && final?.answer
        ? tr({ zh: '\n\n上一场总结（讨论参考）\n', en: '\n\nPrevious summary for reference\n' }) + final.answer
        : '';
    const draft = context && first.text.length + context.length <= 2000 ? first.text + context : first.text;
    meeting({ members: seats.map(badgeKey), rounds: total, text: draft });
  }
  return (
    <Modal
      title={picked ? tr({ zh: '头脑风暴', en: 'Brainstorm' }) : title}
      icon={<MessagesSquare size={21} />}
      close={close}
      kind={picked ? 'discussion roundtable' : 'discussion'}
      busy={busy}
      action={
        <div className="minutes-links">
          {picked && (
            <button className="plain" disabled={busy} onClick={() => select()} aria-label={back}>
              <ArrowLeft size={15} />
              <span>{back}</span>
            </button>
          )}
          <button className="plain" onClick={tasks} disabled={busy} aria-label={tasksText}>
            <ClipboardList size={15} />
            <span>{tasksText}</span>
          </button>
          <button className="plain" onClick={() => meeting()} disabled={busy} aria-label={fresh}>
            <Plus size={15} />
            <span>{fresh}</span>
          </button>
        </div>
      }
    >
      {error && (
        <p className="minutes-error" role="alert">
          {error}
        </p>
      )}
      {!picked ? (
        <div className="panel-scroll discussion-history">
          {list.map(([id, group]) => {
            const start = group[0];
            const guests = group.filter((j) => j.discussion!.phase === 'idea');
            const count = group.filter((j) => j.discussion!.floor?.id === j.id).length;
            return (
              <button key={id} type="button" onClick={() => select(id)} className="past-discussion">
                <span className="stacked-faces">
                  {guests.slice(0, 3).map((j) => (
                    <Face key={j.id} m={members.get(badgeKey(j))} />
                  ))}
                </span>
                <span className="past-topic">
                  <b>{start.text}</b>
                  <span>
                    <time>{clockTime(start.createdAt)}</time>
                    {tr({ zh: guests.length + ' 人', en: guests.length + ' people' })}
                    {!!count && <span>{questionsLabel + ' ' + count}</span>}
                    <span>
                      {countReplies(group)}/{group.length}
                    </span>
                  </span>
                </span>
                <span>{summary(group)}</span>
                <ArrowRight size={15} />
              </button>
            );
          })}
          {!list.length && (
            <div className="empty-message">
              <MessagesSquare size={30} />
              <p>{tr({ zh: '当前记录里还没有头脑风暴', en: 'No brainstorms in this history yet' })}</p>
              <button className="action primary" onClick={() => meeting()}>
                {fresh}
              </button>
            </div>
          )}
          {cursor && (
            <button className="plain older-minutes" disabled={loading} onClick={older}>
              {tr({ zh: '查找更早的讨论', en: 'Look for older discussions' })}
            </button>
          )}
        </div>
      ) : !steps || !first ? (
        <div className="empty-message" role="status">
          <CircleAlert size={24} />
          <p>
            {tr({
              zh: '暂未找到这场讨论。请先核对任务记录，避免重复发起。',
              en: 'No matching discussion yet. Check Tasks before starting another one.',
            })}
          </p>
          <button className="plain" onClick={tasks}>
            {tasksText}
          </button>
        </div>
      ) : (
        <>
          <div className="minutes-topic">
            <div>
              <p title={first.text}>{first.text}</p>
              <span>
                {tr({ zh: seats.length + ' 人', en: seats.length + ' people' })}
                <time>{clockTime(first.createdAt)}</time>
                <span aria-live="polite">
                  {tr({
                    zh: '收到 ' + countReplies(steps) + ' / ' + steps.length + ' 条发言',
                    en: countReplies(steps) + ' / ' + steps.length + ' responses',
                  })}
                </span>
                {data.paused && available ? (
                  <b className="hold">
                    {jobStates.pending} / {tr({ zh: '派发已暂停', en: 'Dispatch paused' })}
                  </b>
                ) : (
                  <b>{summary(steps)}</b>
                )}
              </span>
            </div>
            <button className="plain copy-minutes" onClick={copy} title={copyLabel} aria-label={copyLabel}>
              {copied === picked ? <Check size={16} /> : <Copy size={16} />}
              <span>{copyLabel}</span>
            </button>
          </div>
          <div className="round-track" role="group" aria-label={tr({ zh: '讨论轮次', en: 'Rounds' })}>
            {Array.from({ length: total + 1 }, (_, i) => {
              const batch = steps.filter((j) => lane(j) === i + 1 && (i !== total || j.id === final?.id));
              const complete = batch.length > 0 && batch.length === countReplies(batch);
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={round === i + 1}
                  data-live={current === i + 1 && !closed}
                  onClick={() => show({ round: i + 1 })}
                >
                  <span>{complete ? <Check size={14} /> : i === total ? <Crown size={15} /> : i + 1}</span>
                  <b>{phaseName(i + 1, total)}</b>
                  <small>
                    {countReplies(batch)}/{batch.length}
                  </small>
                </button>
              );
            })}
            {!!questions.length && (
              <button
                type="button"
                className="floor-track"
                aria-pressed={round < 0}
                data-live={!!onFloor}
                onClick={() => show({ round: lane(onFloor ?? questions.at(-1)!) })}
              >
                <span>
                  <MessagesSquare size={15} />
                </span>
                <b>{questionsLabel}</b>
                <small>{questions.length}</small>
              </button>
            )}
          </div>
          <div className="minutes-body">
            <FloorSeats
              key={picked}
              members={members}
              steps={steps}
              seats={seats}
              round={round}
              focus={focus?.job}
              jump={(j) => show({ round: lane(j), job: j.id })}
              ask={available && !busy ? (j) => mention(j) : undefined}
            />
            <div className="minutes-conversation">
              {question && (
                <div className="floor-progress">
                  <b>{questionsLabel}</b>
                  <span role="status">
                    {tr({
                      zh: countReplies(visible) + ' / ' + seats.length + ' 人已回应',
                      en: countReplies(visible) + ' / ' + seats.length + ' replied',
                    })}
                  </span>
                  <div>
                    <button
                      type="button"
                      className="plain"
                      aria-label={tr({ zh: '上一条提问', en: 'Previous question' })}
                      disabled={round === -1}
                      onClick={() => show({ round: round + 1 })}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span>
                      {-round} / {questions.length}
                    </span>
                    <button
                      type="button"
                      className="plain"
                      aria-label={tr({ zh: '下一条提问', en: 'Next question' })}
                      disabled={-round === questions.length}
                      onClick={() => show({ round: round - 1 })}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
              <div className="panel-scroll discussion-stream" ref={view}>
                {question && (
                  <article className="floor-question">
                    <div className="speaker-info">
                      <strong>{you}</strong>
                      <b>{questionLabel(question)}</b>
                      <small>{tr({ zh: '全员可见', en: 'Shared with all' })}</small>
                      <time>{clockTime(question.createdAt)}</time>
                    </div>
                    {original && (
                      <button
                        className="reply-source"
                        type="button"
                        onClick={() => show({ round: lane(original), job: original.id })}
                      >
                        <CornerUpLeft size={13} />
                        <b>{seatLabel(original)}</b>
                        <span>{original.answer}</span>
                      </button>
                    )}
                    <p>{question.text}</p>
                  </article>
                )}
                {visible.map((j) => {
                  const d = j.discussion!,
                    speaker = members.get(badgeKey(j));
                  const replying = responseSource(j, records);
                  const linked = questions.filter((q) => q.discussion!.floor!.quote === j.id);
                  const responding = steps.find(
                    (x) =>
                      x.discussion!.round === d.round + 1 &&
                      x.discussion!.phase === 'reply' &&
                      x.after[responseSeat(x.discussion!, x.after.length)] === j.id
                  );
                  const body = j.state === 'completed' ? j.answer : undefined;
                  const earlier = d.phase === 'summary' && j.id !== final?.id;
                  const problem = j.issue && issues[j.issue];
                  const jump = tr({ zh: '去工位', en: 'Visit desk' });
                  return (
                    <article
                      data-reply={j.id}
                      key={j.id}
                      className={
                        'speech' + (focus?.job === j.id ? ' chosen' : '') + (d.phase === 'summary' ? ' resolution' : '')
                      }
                    >
                      <button
                        className="speaker-face"
                        title={jump}
                        aria-label={jump + ' ' + d.speaker}
                        disabled={!speaker || busy}
                        onClick={() => speaker && visit(speaker)}
                      >
                        <Face m={speaker} />
                      </button>
                      <div className="speech-body">
                        <div className="speaker-info">
                          <strong title={d.speaker}>{d.speaker}</strong>
                          {earlier && <small>{tr({ zh: '此前总结', en: 'Earlier summary' })}</small>}
                          {d.floor?.target && d.floor.id === j.id && (
                            <span className="chair">{tr({ zh: '点名回答', en: 'Mentioned' })}</span>
                          )}
                          {!d.seat && (
                            <span className="chair">
                              <Crown size={12} />
                              {chair}
                            </span>
                          )}
                          {j.delegate && <small>{tr({ zh: '由负责人转达', en: 'Via lead' })}</small>}
                          <span className={'job-status ' + j.state}>
                            <i className="status-light" />
                            {evidence(j)}
                          </span>
                          <time>{clockTime(j.updatedAt)}</time>
                        </div>
                        {replying?.discussion && (
                          <button
                            className="reply-source"
                            onClick={() => show({ round: lane(replying), job: replying.id })}
                          >
                            <CornerUpLeft size={13} />
                            <b>{tr({ zh: '回应 ', en: 'Reply to ' }) + replying.discussion.speaker}</b>
                            <span>{replying.answer || evidence(replying)}</span>
                          </button>
                        )}
                        {body ? (
                          d.phase === 'summary' ? (
                            <Resolution answer={body} />
                          ) : (
                            <p>{body}</p>
                          )
                        ) : problem ? (
                          <p className="issue">{problem}</p>
                        ) : j.state === 'pending' && onFloor && onFloor.discussion!.floor?.id !== d.floor?.id ? (
                          <span className="muted">
                            {tr({ zh: '当前问答结束后继续', en: 'Resumes when the current Q&A ends' })}
                          </span>
                        ) : j.state === 'pending' && d.floor && replying ? (
                          <span className="muted">
                            {tr({
                              zh: '等 ' + seatLabel(replying) + ' 回答后继续讨论',
                              en: 'Waiting for ' + seatLabel(replying) + ' to answer first',
                            })}
                          </span>
                        ) : j.state === 'pending' && j.after.length && !d.floor ? (
                          <span className="muted">
                            {tr({ zh: '等待上一轮所有人发言后再派发', en: 'Waiting for the previous round to finish' })}
                          </span>
                        ) : !doneStates.has(j.state) ? (
                          <div className="speaking">
                            <MessageCircle size={15} />
                            {tr({ zh: '等待公开回复', en: 'Waiting for a public reply' })}
                          </div>
                        ) : null}
                        <div className="speech-actions">
                          {available && body && (
                            <button
                              type="button"
                              className="read-reply plain ask-speaker"
                              disabled={busy}
                              aria-label={followLabel + ' ' + d.speaker}
                              onClick={() => mention(j, true)}
                            >
                              <AtSign size={14} />
                              {followLabel}
                            </button>
                          )}
                          {!!linked.length && (
                            <button className="read-reply plain" onClick={() => show({ round: lane(linked.at(-1)!) })}>
                              {tr({ zh: '查看追问', en: 'View Q&A' })}
                              <ArrowRight size={14} />
                            </button>
                          )}
                          {responding?.answer && (
                            <button
                              className="read-reply plain"
                              title={responding.discussion!.speaker}
                              onClick={() => show({ round: d.round + 1, job: responding.id })}
                            >
                              <span>
                                {tr({
                                  zh: '看' + responding.discussion!.speaker + '的回应',
                                  en: 'Read the reply from ' + responding.discussion!.speaker,
                                })}
                              </span>
                              <ArrowRight size={13} />
                            </button>
                          )}
                          {replying?.answer && body && (
                            <button
                              className="read-reply plain pair"
                              onClick={() => followPair(replying, j)}
                              disabled={busy}
                              title={tr({
                                zh: '带上这两条发言，邀请两人继续讨论',
                                en: 'Start a draft with these two speakers and their replies',
                              })}
                            >
                              <MessagesSquare size={14} />
                              {tr({ zh: '邀请两人深聊', en: 'Discuss as a pair' })}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              {receipt && (
                <span role="status" className="floor-sent">
                  {tr({ zh: '已发出，正在同步问答', en: 'Sent. Syncing replies…' })}
                </span>
              )}
              {available && (
                <FloorInput
                  key={picked}
                  seats={seats}
                  members={members}
                  draft={draft}
                  change={(value) => saveDraft(picked, { ...value, attemptId: undefined })}
                  quoted={draft.quote ? records.get(draft.quote) : undefined}
                  disabled={disabled}
                  sending={posting}
                  extraSummary={final?.state !== 'pending'}
                  focusKey={focusKey}
                  send={interject}
                />
              )}
            </div>
          </div>
          <div className="panel-bottom">
            {confirm && remaining > 0 ? (
              <>
                <span className="muted">
                  {tr({
                    zh: '只取消尚未派发的步骤，已发出的消息继续处理。',
                    en: 'Only unsent steps will be cancelled.',
                  })}
                </span>
                <button className="plain" disabled={busy} onClick={() => review(false)}>
                  {tr({ zh: '返回', en: 'Back' })}
                </button>
                <button className="plain danger" disabled={busy} onClick={stop}>
                  {tr({ zh: '确认停止', en: 'Confirm stop' })}
                </button>
              </>
            ) : (
              <>
                {!!remaining && (
                  <button className="plain danger stop-discussion" onClick={() => review(true)}>
                    <Square size={13} />
                    {tr({ zh: '停止后续讨论', en: 'Stop future rounds' })}
                  </button>
                )}
                {focus && (
                  <button className="plain follow-live" onClick={() => show(undefined)}>
                    {tr({ zh: '回到最新', en: 'Go to latest' })}
                    <ArrowRight size={14} />
                  </button>
                )}
                {closed && canRepeat && (
                  <button className="action secondary reopen" onClick={reopen}>
                    {tr({ zh: '再开一场', en: 'Discuss again' })}
                  </button>
                )}
                {done && final ? (
                  <button className="action primary" onClick={() => assign(final)}>
                    <ClipboardCheck size={16} />
                    {tr({ zh: '用总结分配任务', en: 'Assign from summary' })}
                  </button>
                ) : (
                  <button className="action secondary" onClick={close}>
                    {tr({ zh: '返回办公室', en: 'Back to office' })}
                  </button>
                )}
              </>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
