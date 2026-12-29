import { InviteGroup, keyOf, invitees, capacity, type Agenda } from './MeetingInvite.tsx';
import { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ClipboardList,
  Crown,
  History,
  MessagesSquare,
  Radio,
  RotateCcw,
  Search,
  Send,
  UsersRound,
  X,
} from 'lucide-react';
import type { OfficePanelProps } from './Assignments.tsx';
import { meetingNames, type Assignment, type Member } from './contract.ts';
import { MeetingTable, seatPosition } from './MeetingTable.tsx';
import { called, explain, isLead, issues, jobStates, lang, seatCode, states, tr } from './local.ts';
import { Modal, Portrait } from './Panels.tsx';

const topics = [
  {
    name: tr({ zh: '进度', en: 'Progress' }),
    prompt: tr({
      zh: '请简短同步你手头工作的进度。哪些已经完成，有什么结果可以核对，接下来准备做什么？',
      en: 'Give a brief progress update. What is done, what can I verify, and what will you do next?',
    }),
  },
  {
    name: tr({ zh: '阻碍', en: 'Blockers' }),
    prompt: tr({
      zh: '当前有什么阻碍？请说说你已经试过的方法，以及需要我或其他成员提供的帮助。如果进展顺利，简短说明即可。',
      en: 'What is blocking your work? Tell me what you tried and what help you need. If all is well, a short update is enough.',
    }),
  },
  {
    name: tr({ zh: '代码评审', en: 'Code review' }),
    prompt: tr({
      zh: '请只读评审你负责的最新代码改动，按严重程度列出问题、文件位置和验证办法。没有发现问题也请说明，先不要改代码。',
      en: 'Review your latest code changes without editing files. List findings by severity with locations and verification steps, or say if you found none.',
    }),
  },
  {
    name: tr({ zh: '质询', en: 'Questions' }),
    prompt: tr({
      zh: '请解释你最近一次关键决定。依据是什么，考虑过哪些替代做法，还有什么风险没有验证？请区分事实与推测。',
      en: 'Explain your latest key decision. What evidence and alternatives did you consider? What risks remain untested? Separate facts from assumptions.',
    }),
  },
  {
    name: tr({ zh: '表扬', en: 'Praise' }),
    prompt: tr({
      zh: '辛苦了，谢谢你为这次工作付出的努力！请分享一个最值得团队借鉴的做法，简短回复即可。',
      en: 'Thanks for your hard work! Please share one useful practice the team could adopt. A short reply is fine.',
    }),
  },
];
const chairName = tr({ zh: '主持人', en: 'Host' });
const seat = (m: Member) => (m.badge ? seatCode(m.badge.slot) : keyOf(m).slice(-6));
function otherNames(m: Member) {
  return [...new Set([m.nickname, m.name])].filter((name) => name && name !== called(m)).join(' / ');
}

function Identity({ member }: { member: Member }) {
  const names = otherNames(member);
  return (
    <>
      <span className="meeting-name">
        <b>{called(member)}</b>
        <code>{seat(member)}</code>
      </span>
      {names && <span className="sub meeting-original">{names}</span>}
    </>
  );
}

function Table({
  guests,
  disabled,
  sent,
  pick,
  hosting,
  review,
}: {
  guests: Member[];
  disabled: boolean;
  sent: boolean;
  hosting: boolean;
  review: boolean;
  pick: (m: Member) => void;
}) {
  const names = meetingNames(guests, called);
  return (
    <MeetingTable>
      {guests.map((m, index) => (
        <button
          type="button"
          key={keyOf(m)}
          className={'meeting-seat place-' + index}
          style={seatPosition(index)}
          aria-label={[
            review ? '' : sent ? tr({ zh: '前往工位', en: 'Visit desk' }) : tr({ zh: '移除', en: 'Remove' }),
            hosting && index === 0 ? chairName : '',
            called(m),
            seat(m),
          ]
            .filter(Boolean)
            .join(' ')}
          disabled={disabled || review}
          onClick={() => pick(m)}
        >
          <Portrait member={m} />
          <b title={names[index]}>{names[index]}</b>
          {hosting && index === 0 && (
            <span className="meeting-crown" aria-hidden="true">
              <Crown size={12} />
            </span>
          )}
          {!review && (sent ? <ArrowUpRight size={15} /> : <X size={15} />)}
        </button>
      ))}
    </MeetingTable>
  );
}

export function Meeting({
  channel,
  data,
  act,
  close,
  tasks,
  visit,
  discussion,
  initial,
  saved,
  save,
}: OfficePanelProps & {
  channel: () => void;
  tasks: () => void;
  visit: (m: Member) => void;
  discussion: (id?: string) => void;
  initial?: Agenda;
  saved?: Agenda;
  save: (draft?: Agenda) => void;
}) {
  const people = invitees(data);
  // Seed once from exact identities. If even the host is missing, never promote
  // a different person on the user's behalf or match a look-alike by name.
  function roster(keys: string[], minimum: number) {
    const stale =
      keys.length < minimum ||
      keys.length > capacity ||
      new Set(keys).size !== keys.length ||
      keys.some((key) => !people.has(key));
    return { guests: stale ? [] : keys.map((key) => people.get(key)!), stale };
  }
  const [seed] = useState(() => (initial ? roster(initial.members, 2) : { guests: [], stale: false }));
  const [stale, markStale] = useState(seed.stale);
  const [brainstorm, setMode] = useState(true);
  const [proposal, propose] = useState(initial?.text ?? '');
  const [rounds, setRounds] = useState<2 | 3>(initial?.rounds ?? 2);
  const [review, setReview] = useState(false);
  const [receipt, checkRun] = useState<{ id?: string; state: 'started' | 'duplicate' | 'uncertain' }>();
  const [selected, select] = useState<Member[]>(seed.guests);
  const [topic, choose] = useState(0);
  const [drafts, edit] = useState(() => topics.map((t) => t.prompt));
  const [query, search] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, report] = useState('');
  const [sent, track] = useState<string[]>();
  const submitting = useRef(false);
  const keys = new Set(selected.map(keyOf));
  const guests = selected.map((m) => people.get(keyOf(m)) ?? m);
  const missing = selected.some(
    (m) => !people.has(keyOf(m)) || (!m.employeeId && people.get(keyOf(m))?.rootId !== m.rootId)
  );
  const count = guests.length;
  function leave(next: () => void) {
    if (busy || submitting.current) return;
    if (brainstorm && !receipt && !sent && (proposal.trim() || count)) {
      save({ text: proposal, members: guests.map(keyOf), rounds });
    }
    next();
  }
  function restore(draft: Agenda) {
    const previous = roster(draft.members, 0);
    select(previous.guests);
    markStale(previous.stale);
    propose(draft.text);
    setRounds(draft.rounds);
    search('');
    report('');
    save();
  }
  const message = (brainstorm ? proposal : drafts[topic]).trim();
  const allowed =
    count >= (brainstorm ? 2 : 1) &&
    count <= capacity &&
    count === keys.size &&
    !missing &&
    !!message &&
    (!brainstorm || proposal.length <= 2000) &&
    !data.paused &&
    !busy &&
    !sent &&
    !receipt;
  const needle = query.trim().toLowerCase();
  const matches = [...people.values()].filter((m) => {
    const owner = people.get(m.rootId);
    return [called(m), otherNames(m), seat(m), m.roomName, owner?.name, owner && called(owner), m.summary]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });
  function route(m: Member) {
    if (m.employeeId) return tr({ zh: '常驻员工，只读', en: 'Staff, read-only' });
    if (isLead(m)) return tr({ zh: '主会话，原权限', en: 'Lead, original permissions' });
    const lead = people.get(m.rootId);
    return lead ? tr({ zh: '由' + called(lead) + '转交', en: 'Via ' + called(lead) }) : issues.missing;
  }
  function toggle(m: Member) {
    if (submitting.current || sent || review) return;
    report('');
    select((previous) =>
      previous.some((p) => keyOf(p) === keyOf(m))
        ? previous.filter((p) => keyOf(p) !== keyOf(m))
        : previous.length < capacity
          ? [...previous, m]
          : previous
    );
  }
  function host(key: string) {
    if (submitting.current || sent || review) return;
    const chosen = guests.find((m) => keyOf(m) === key);
    if (chosen) select([chosen, ...guests.filter((m) => keyOf(m) !== key)]);
  }
  function changeMode(value: boolean) {
    if (submitting.current || sent || review) return;
    report('');
    setMode(value);
  }
  // Send exclusively from the explicit button, never from form submission,
  // visibility changes, roster refreshes, or a component effect.
  async function start() {
    if (!brainstorm || !review || !allowed || submitting.current || document.hidden) return;
    // Keep the client ID through an ambiguous network failure. Only the
    // discussion viewer can be opened from that state, never another POST.
    const id = crypto.randomUUID();
    submitting.current = true;
    setBusy(true);
    report('');
    try {
      await act({ action: 'brainstorm', id, language: lang, members: guests.map(keyOf), text: message, rounds });
      checkRun({ id, state: 'started' });
      discussion(id);
    } catch (err) {
      if (
        err instanceof Error &&
        ['invalid', 'private_input', 'missing', 'forbidden', 'chat_paused', 'discussion_relay'].includes(err.message)
      ) {
        setReview(false);
        report(explain(err));
      } else if (err instanceof Error && err.message === 'duplicate') {
        // Another window may have started the same meeting under a different ID.
        checkRun({ state: 'duplicate' });
      } else {
        checkRun({ id, state: 'uncertain' });
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  async function send() {
    if (brainstorm || !allowed || submitting.current || document.hidden) return;
    const batch: Assignment[] = guests.map((m) => ({
      id: crypto.randomUUID(),
      target: m.employeeId ? { kind: 'employee', id: m.employeeId } : { kind: 'thread', id: m.id },
      access: m.employeeId ? 'read-only' : 'inherit',
      text: message,
      after: [],
    }));
    const ids = batch.map((a) => a.id);
    submitting.current = true;
    setBusy(true);
    report('');
    try {
      await act({ action: 'assign', assignments: batch });
      track(ids);
    } catch (err) {
      // A lost response may follow a successful commit. Observe these exact
      // IDs instead of creating another batch or silently replaying the request.
      if (err instanceof Error && ['invalid', 'private_input', 'missing', 'forbidden'].includes(err.message)) {
        report(explain(err));
      } else {
        track(ids);
        report(
          tr({
            zh: '发送结果待核对，请先查看任务记录，避免重复发送。',
            en: 'Delivery is unconfirmed. Check Tasks before sending again.',
          })
        );
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const label = tr({ zh: '与会人', en: 'Attendees' });
  const jobs = sent?.map((id) => data.jobs.find((j) => j.id === id));
  const feedback =
    !sent && missing
      ? tr({
          zh: '有成员已离开，请返回名单并点桌边头像移除，再重新选择。',
          en: 'An attendee left. Remove their portrait from the table and choose again.',
        })
      : brainstorm && proposal.length > 2000
        ? tr({ zh: '请将议题缩短至 2000 字以内。', en: 'Shorten the topic to 2,000 characters.' })
        : brainstorm && stale && count < 2
          ? tr({
              zh: '上次的与会名单已失效，请重新选择与会人和主持人。',
              en: 'The previous guest list has changed. Choose the attendees and host again.',
            })
          : jobs?.every(Boolean)
            ? ''
            : error;
  const maxMessages = count * rounds + 1;
  const history = tr({ zh: '讨论记录', en: 'Discussions' });
  const proposalLabel = tr({ zh: '讨论议题', en: 'Discussion topic' });
  const rules = tr({
    zh: '常驻员工只读，主会话保留原权限，子代理由负责人转交。',
    en: 'Staff are read-only. Leads retain their permissions and relay messages to teammates.',
  });
  const scope = tr({
    zh: '与会人和负责转交的主会话会看到之前各轮的署名发言。',
    en: 'Attendees and relaying leads see named replies from prior rounds.',
  });
  const estimate =
    count >= 2
      ? tr({
          zh: count + ' 人讨论 ' + rounds + ' 轮，含主持人汇总，最多 ' + maxMessages + ' 条消息。',
          en:
            count + ' people, ' + rounds + ' rounds, up to ' + maxMessages + ' messages including the host’s summary.',
        })
      : tr({ zh: '选 2–8 人参加讨论，由主持人汇总。', en: 'Choose 2–8 people. The host will summarize.' });

  return (
    <Modal
      title={review ? tr({ zh: '核对头脑风暴', en: 'Review brainstorm' }) : tr({ zh: '会议室', en: 'Meeting room' })}
      icon={<UsersRound size={21} />}
      kind="meeting-room"
      close={() => leave(close)}
      busy={busy}
      action={
        <>
          {!sent && !review && (
            <div className="meeting-modes" role="group" aria-label={tr({ zh: '会议模式', en: 'Meeting mode' })}>
              <button type="button" aria-pressed={!brainstorm} disabled={busy} onClick={() => changeMode(false)}>
                <Send size={15} />
                {tr({ zh: '群发', en: 'Broadcast' })}
              </button>
              <button type="button" aria-pressed={brainstorm} disabled={busy} onClick={() => changeMode(true)}>
                <MessagesSquare size={16} />
                {tr({ zh: '头脑风暴', en: 'Brainstorm' })}
              </button>
              <button type="button" disabled={busy} onClick={() => leave(channel)} className="into-channel">
                <Radio size={16} />
                {tr({ zh: '实时协作', en: 'Live' })}
              </button>
            </div>
          )}
          <div className="meeting-jumps">
            <button type="button" className="plain touch-target" disabled={busy} onClick={() => leave(discussion)}>
              <History size={16} />
              {history}
            </button>
            <button type="button" className="plain touch-target" disabled={busy} onClick={() => leave(tasks)}>
              <ClipboardList size={16} />
              {tr({ zh: '任务记录', en: 'Tasks' })}
            </button>
          </div>
        </>
      }
    >
      <div className="panel-scroll meeting-body" key={sent ? 'receipts' : review ? 'review' : 'draft'}>
        <div className="meeting-agenda">
          <Table
            guests={guests}
            disabled={busy}
            sent={!!sent}
            hosting={brainstorm}
            review={review}
            pick={(m) => (sent ? visit(m) : toggle(m))}
          />
          {review || sent ? (
            <div className="meeting-transcript">
              <h3>{review ? proposalLabel : topics[topic].name}</h3>
              <p>{message}</p>
              {review && (
                <>
                  <div className="meeting-estimate">{estimate}</div>
                  <div className="meeting-steps">
                    <span>{tr({ zh: '独立提案', en: 'Ideas' })}</span>
                    <ArrowRight size={14} />
                    <span>{tr({ zh: '点名互评', en: 'Peer review' })}</span>
                    {rounds === 3 && (
                      <>
                        <ArrowRight size={14} />
                        <span>{tr({ zh: '回应质询', en: 'Replies' })}</span>
                      </>
                    )}
                    <ArrowRight size={14} />
                    <span>{tr({ zh: '主持人汇总', en: 'Host summary' })}</span>
                  </div>
                </>
              )}
            </div>
          ) : brainstorm ? (
            <>
              <div className="meeting-settings">
                <label className="meeting-host">
                  {chairName}
                  <select
                    value={guests.length ? keyOf(guests[0]) : ''}
                    disabled={busy || !guests.length}
                    onChange={(e) => host(e.target.value)}
                  >
                    {!guests.length && <option value="">{tr({ zh: '先选与会人', en: 'Choose attendees' })}</option>}
                    {guests.map((m) => (
                      <option value={keyOf(m)} key={keyOf(m)}>
                        {called(m)} ({seat(m)})
                      </option>
                    ))}
                  </select>
                </label>
                <div className="meeting-rounds" role="group" aria-label={tr({ zh: '讨论轮数', en: 'Rounds' })}>
                  {([2, 3] as const).map((n) => (
                    <button
                      type="button"
                      key={n}
                      disabled={busy}
                      aria-pressed={rounds === n}
                      onClick={() => setRounds(n)}
                    >
                      {tr({ zh: n + ' 轮', en: n + ' rounds' })}
                    </button>
                  ))}
                </div>
              </div>
              <div className="meeting-message">
                <span>
                  <label htmlFor="discussion-proposal">{proposalLabel}</label>
                  {saved && !proposal && !count && !stale ? (
                    <span className="recover-agenda">
                      <button type="button" className="plain" onClick={() => restore(saved)} title={saved.text}>
                        <RotateCcw size={13} />
                        {tr({ zh: '恢复草稿', en: 'Restore draft' })}
                      </button>
                      <button
                        type="button"
                        className="plain"
                        onClick={() => save()}
                        aria-label={tr({ zh: '清除草稿', en: 'Clear draft' })}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ) : (
                    <small>{proposal.length} / 2000</small>
                  )}
                </span>
                <textarea
                  id="discussion-proposal"
                  value={proposal}
                  rows={4}
                  maxLength={2000}
                  disabled={busy}
                  placeholder={tr({ zh: '写下希望大家一起解决的问题', en: 'What question should the team explore?' })}
                  onChange={(e) => {
                    propose(e.target.value);
                    report('');
                  }}
                />
              </div>
            </>
          ) : (
            <>
              <div role="group" aria-label={tr({ zh: '会议议题', en: 'Agenda' })} className="meeting-topics">
                {topics.map((t, i) => (
                  <button
                    type="button"
                    className="touch-target"
                    key={t.name}
                    aria-pressed={topic === i}
                    disabled={busy}
                    onClick={() => {
                      choose(i);
                      report('');
                    }}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
              <label className="meeting-message">
                {tr({ zh: '发给每位与会人的消息', en: 'Message to each attendee' })}
                <textarea
                  maxLength={8000}
                  rows={4}
                  value={drafts[topic]}
                  disabled={busy}
                  onChange={(e) => {
                    edit(drafts.map((text, i) => (i === topic ? e.target.value : text)));
                    report('');
                  }}
                />
              </label>
            </>
          )}
        </div>
        <section className="meeting-attendees" aria-label={label}>
          <div className="section-title">
            <h3>
              {review
                ? tr({ zh: '与会名单', en: 'Participants' })
                : sent
                  ? tr({ zh: '会议回执', en: 'Updates' })
                  : label}
            </h3>
            {!sent && !review && (
              <InviteGroup
                data={data}
                people={people}
                count={count}
                disabled={busy}
                pick={(members) => {
                  if (submitting.current) return;
                  select(members);
                  report('');
                  search('');
                }}
              />
            )}
            <span>{sent || review ? tr({ zh: count + ' 人', en: String(count) }) : count + ' / ' + capacity}</span>
          </div>
          {!sent && !review && (
            <label className="query">
              <Search size={16} />
              <input
                type="search"
                aria-label={tr({ zh: '搜索与会人', en: 'Search attendees' })}
                placeholder={tr({ zh: '搜索姓名、团队或工位号', en: 'Search name, team or seat' })}
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          )}
          <div className="meeting-list" aria-live={sent ? 'polite' : 'off'}>
            {sent
              ? guests.map((m, i) => {
                  const job = jobs?.[i];
                  return (
                    <div className="meeting-result" key={sent[i]}>
                      <button
                        type="button"
                        className="meeting-row"
                        disabled={!people.has(keyOf(m))}
                        onClick={() => visit(m)}
                      >
                        <Portrait member={m} />
                        <span className="who">
                          <Identity member={m} />
                          {job ? (
                            <span className={'job-status ' + job.state}>
                              <i className="status-light" />
                              {jobStates[job.state]}
                            </span>
                          ) : (
                            <span className="sub">{tr({ zh: '等待同步', en: 'Awaiting sync' })}</span>
                          )}
                        </span>
                        <ArrowUpRight size={16} />
                      </button>
                      {!isLead(m) && <p className="sub">{route(m)}</p>}
                      {job?.issue && <p className="issue">{issues[job.issue] ?? issues.codex_uncertain}</p>}
                      {job?.answer && (
                        <details>
                          <summary>
                            {job.delegate
                              ? tr({ zh: '负责人回复', en: 'Lead’s reply' })
                              : tr({ zh: '查看回复', en: 'Read reply' })}
                          </summary>
                          <p>{job.answer}</p>
                        </details>
                      )}
                    </div>
                  );
                })
              : (review ? guests : matches).map((m) => {
                  const chosen = keys.has(keyOf(m));
                  const isHost = brainstorm && guests.length > 0 && keyOf(guests[0]) === keyOf(m);
                  const content = (
                    <>
                      <Portrait member={m} />
                      <span className="who">
                        <Identity member={m} />
                        <span className="meeting-route sub">
                          {!review && (
                            <span className={m.state}>
                              <i className="status-light" />
                              {states[m.state]}
                            </span>
                          )}
                          <span>{route(m)}</span>
                        </span>
                      </span>
                      {isHost && (
                        <span className="meeting-host-mark">
                          <Crown size={12} />
                          {chairName}
                        </span>
                      )}
                    </>
                  );
                  return review ? (
                    <div className="meeting-row meeting-reviewer" key={keyOf(m)}>
                      {content}
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="meeting-row"
                      key={keyOf(m)}
                      aria-pressed={chosen}
                      disabled={busy || (!chosen && count >= capacity)}
                      onClick={() => toggle(m)}
                    >
                      {content}
                      <span className="meeting-check">{chosen && <Check size={13} />}</span>
                    </button>
                  );
                })}
            {!sent && !review && !matches.length && (
              <p className="muted">{tr({ zh: '没有找到可邀请的成员。', en: 'No available attendees found.' })}</p>
            )}
          </div>
        </section>
      </div>
      <div className="panel-bottom">
        <div className="meeting-note muted" role="status">
          {receipt ? (
            <p className={receipt.state === 'started' ? undefined : 'issue'}>
              {receipt.state === 'started'
                ? tr({ zh: '讨论已开始。', en: 'Discussion started.' })
                : receipt.state === 'duplicate'
                  ? tr({
                      zh: '这场讨论已经发起，请查看讨论记录。',
                      en: 'This discussion was already started. Check Discussions.',
                    })
                  : tr({
                      zh: '启动结果待核对。请先查看讨论记录，避免重复发起。',
                      en: 'The start could not be verified. Check the discussion before starting another.',
                    })}
            </p>
          ) : (
            <>
              {feedback && (
                <p role="alert" className="issue">
                  {feedback}
                </p>
              )}
              {data.paused && <p className="issue">{issues.chat_paused}</p>}
              {brainstorm && !review && <strong>{estimate}</strong>}
              {brainstorm && <p>{scope}</p>}
              {!sent && (!brainstorm || review) && <p>{rules}</p>}
              {sent && !feedback && (
                <p>
                  {tr({
                    zh: '回执随任务更新，可前往工位查看。',
                    en: 'Updates follow each task. Select a person to visit their desk.',
                  })}
                </p>
              )}
            </>
          )}
        </div>
        <div className="meeting-actions">
          {review && !receipt && (
            <button type="button" className="plain touch-target" disabled={busy} onClick={() => setReview(false)}>
              {tr({ zh: '返回修改', en: 'Edit' })}
            </button>
          )}
          {receipt ? (
            <button type="button" className="action primary" onClick={() => discussion(receipt.id)}>
              {history}
            </button>
          ) : sent ? (
            <button type="button" className="action primary" onClick={close}>
              {tr({ zh: '完成', en: 'Done' })}
            </button>
          ) : review ? (
            <button
              key="confirm"
              type="button"
              className="action primary"
              disabled={!allowed}
              onClick={(e) => {
                if (e.detail <= 1) void start();
              }}
            >
              <MessagesSquare size={16} />
              {busy ? tr({ zh: '发起中', en: 'Starting' }) : tr({ zh: '确认开始', en: 'Confirm start' })}
            </button>
          ) : brainstorm ? (
            <button
              key="review"
              type="button"
              className="action primary"
              disabled={!allowed}
              onClick={() => {
                if (allowed && !document.hidden) setReview(true);
              }}
            >
              <MessagesSquare size={16} />
              {tr({ zh: '开始头脑风暴', en: 'Start brainstorm' })}
            </button>
          ) : (
            <button key="broadcast" type="button" className="action primary" disabled={!allowed} onClick={send}>
              <Send size={15} />
              {busy
                ? tr({ zh: '发送中', en: 'Sending' })
                : count
                  ? tr({ zh: '发送给 ' + count + ' 人', en: 'Send to ' + count })
                  : tr({ zh: '发送', en: 'Send' })}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
