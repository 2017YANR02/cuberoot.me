import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUp, CheckCheck, ChevronsRight, Flag, Radar, Volume2, VolumeX } from 'lucide-react';
import { deskMessage, type Job, type Member, type Office, type OfficeAction } from './contract.ts';
import { clockTime, called, explain, isLead, issues, tr } from './local.ts';
import { workLabel } from './RunLog.tsx';

// Drafts stay in this window. Keep the same client ID on a lost acknowledgement.
type Draft = { id: string; text: string };
const drafts = new Map<string, Draft>();
const calls = [
  {
    icon: Radar,
    label: tr({ zh: '报进度', en: 'Check in' }),
    text: tr({
      zh: '现在做到哪一步了？请简短回复已完成的工作、可核对的结果和下一步。',
      en: 'Where are we? Briefly report what’s done, what I can verify and what comes next.',
    }),
  },
  {
    icon: Flag,
    label: tr({ zh: '查卡点', en: 'Find blockers' }),
    text: tr({
      zh: '如果卡住了，请说清楚卡在哪里、试过什么、需要我决定什么。没有卡点就继续。',
      en: 'What’s blocking progress? Tell me what you tried and what decision you need. If nothing is blocked, carry on.',
    }),
  },
  {
    icon: ChevronsRight,
    label: tr({ zh: '先交一版', en: 'First draft' }),
    text: tr({
      zh: '请先给我一版现在就能检查的成果，标出还没验证的部分，再继续完善。',
      en: 'Show me a first draft I can review now. Mark what’s unverified, then continue.',
    }),
  },
];

export function DeskBell() {
  return (
    <svg
      className="desk-bell"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path fill="#432920" d="M9 2h6v3h-2v1h4v2h2v2h2v6h2v5H1v-5h2v-6h2V8h2V6h4V5H9z" />
      <path fill="#bf601b" d="M5 12h14v4H5zM3 18h18v1H3z" />
      <path fill="#ffbd31" d="M7 10V8h10v2h2v4H5v-4zM10 3h4v1h-4z" />
      <path fill="#fff5b1" d="M8 9h4v2H8zM6 11h2v3H6zM3 18h11v1H3z" />
    </svg>
  );
}

// A short metal strike. Only create audio after the user enables it.
let audio: AudioContext | undefined;
function prepareBell() {
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
  } catch {
    /* Audio can be unavailable in an embedded view. */
  }
}
function ring() {
  if (!audio || audio.state !== 'running') return;
  for (const hz of [1230, 2770, 4090]) {
    const tone = audio.createOscillator(),
      gain = audio.createGain();
    const now = audio.currentTime;
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);
    tone.connect(gain).connect(audio.destination);
    tone.start(now);
    tone.stop(now + 0.55);
  }
}

export function DeskChat({
  data,
  member,
  history,
  latest,
  startNudge,
  back,
  act,
}: {
  data: Office;
  member: Member;
  history?: Job[];
  latest?: string;
  startNudge: boolean;
  back: () => void;
  act: (command: OfficeAction) => Promise<void>;
}) {
  const key = data.project.id + '/' + member.id;
  const name = called(member);
  const lead = isLead(member);
  const employee = data.employees.some((e) => e.threadId === member.id);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [call, choose] = useState(startNudge ? 0 : -1);
  const nudge = call >= 0;
  const slot = key + '/' + call;
  const [text, setText] = useState(() => drafts.get(slot)?.text ?? calls[call]?.text ?? '');
  const [busy, setBusy] = useState(false);
  const [error, warn] = useState('');
  const [sound, setSound] = useState(() => localStorage.getItem('office.bell') === 'on');
  const [sent, setSent] = useState('');
  const [burst, setBurst] = useState('');
  const messages = new Map(history?.map((job) => [job.id, job]));
  for (const job of data.jobs) {
    if (deskMessage(job, member)) messages.set(job.id, job);
  }
  const thread = [...messages.values()].sort((a, b) => a.createdAt - b.createdAt);
  const arrived = thread.map((m) => m.id + m.state).join();
  const available = data.members.find((m) => m.id === member.id && m.rootId === member.rootId);
  const offDuty = available?.offDuty || data.employees.some((e) => e.offDuty && e.threadId === member.rootId);
  const waiting = thread.some(
    (j) => j.chat?.kind === 'nudge' && ['pending', 'starting', 'queued', 'uncertain'].includes(j.state)
  );
  const canSend = !!text.trim() && !!available && !offDuty && !data.paused && !(nudge && waiting) && !busy;
  const result = messages.get(sent);
  const stage = result?.state;
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [arrived]);
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, [call]);
  useEffect(() => {
    if (result?.chat?.kind !== 'nudge') return;
    const received = stage === 'received' || stage === 'running';
    const reply = stage === 'completed' && result.answer;
    if (stage !== 'queued' && !received && !reply) {
      setBurst('');
      return;
    }
    setBurst(
      reply
        ? tr({ zh: '回信！', en: 'Reply!' })
        : received
          ? tr({ zh: '收到！', en: 'Received!' })
          : tr({ zh: '叮！', en: 'Ding!' })
    );
    const timer = window.setTimeout(() => setBurst(''), 1350);
    return () => clearTimeout(timer);
  }, [sent, stage]);

  function switchMode(next: number) {
    if (busy) return;
    choose(next);
    setText(drafts.get(key + '/' + next)?.text ?? calls[next]?.text ?? '');
    warn('');
  }

  async function submit(cancel?: string) {
    if (busy || (!cancel && !canSend)) return;
    setBusy(true);
    warn('');
    try {
      if (cancel) await act({ action: 'cancel', id: cancel });
      else {
        const draft = drafts.get(slot) ?? { id: crypto.randomUUID(), text };
        drafts.set(slot, draft);
        if (nudge && sound) prepareBell();
        await act({ action: 'chat', member: member.id, ...draft, nudge });
        if (drafts.get(slot) === draft) drafts.delete(slot);
        if (nudge) {
          if (sound) ring();
          setSent(draft.id);
          choose(-1);
          setText(drafts.get(key + '/-1')?.text ?? '');
        } else setText('');
      }
    } catch (e) {
      warn(explain(e));
    } finally {
      setBusy(false);
      input.current?.focus({ preventScroll: true });
    }
  }

  return (
    <>
      <div className="chat-context">
        <button className="plain" onClick={back}>
          <ArrowLeft size={16} />
          {tr({ zh: '工作记录', en: 'Activity' })}
        </button>
        <span className="sub">
          {employee
            ? tr({ zh: '常驻员工以只读权限回复。', en: 'Employees reply with read-only access.' })
            : lead
              ? tr({
                  zh: '直达原会话，沿用原权限。忙时排队。',
                  en: 'Sent to this thread with its permissions. Messages may queue.',
                })
              : tr({
                  zh: '经主会话转达，沿用原权限。忙时排队。',
                  en: 'Relayed with the lead’s permissions. Messages may queue.',
                })}
        </span>
      </div>
      <div className="panel-scroll chat-log" ref={log} role="log" aria-label={name}>
        {!thread.length && (
          <div className="chat-reply">
            <span className="sub">{tr({ zh: '最近进展', en: 'Latest update' })}</span>
            <p>{latest || tr({ zh: '还没有公开进展。', en: 'No visible update yet.' })}</p>
          </div>
        )}
        {thread.map((job) => (
          <div className="chat-pair" key={job.id}>
            <div className={'chat-question' + (job.chat?.kind === 'nudge' ? ' nudged' : '')}>
              <p>
                {job.chat?.kind === 'nudge' && <DeskBell />}
                {job.text}
              </p>
              <div className="sub">
                <time>{clockTime(job.createdAt)}</time>
                {job.turnId && <CheckCheck size={15} />}
                <span>{workLabel(job)}</span>
                {(job.state === 'pending' || job.state === 'queued') && (
                  <button className="plain" disabled={busy} onClick={() => void submit(job.id)}>
                    {tr({ zh: '撤回', en: 'Withdraw' })}
                  </button>
                )}
              </div>
              {job.issue && <span className="error">{issues[job.issue] ?? issues.unavailable}</span>}
            </div>
            {job.answer && (
              <div className="chat-reply">
                <span className="sub">
                  {name}　{clockTime(job.updatedAt)}
                </span>
                <p>{job.answer}</p>
              </div>
            )}
          </div>
        ))}
      </div>
      {burst && (
        <div className="bell-hit" key={sent + stage} aria-hidden="true">
          <div className="bell-flash" />
          <DeskBell />
          <strong>{burst}</strong>
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ transform: 'rotate(' + i * 30 + 'deg)' }} />
          ))}
        </div>
      )}
      <div className={'chat-compose' + (nudge ? ' armed' : '')}>
        {lead && (
          <div className="chat-calls">
            <button className="plain" aria-pressed={nudge} disabled={busy} onClick={() => switchMode(nudge ? -1 : 0)}>
              <DeskBell /> {nudge ? tr({ zh: '普通消息', en: 'Message' }) : tr({ zh: '催进度', en: 'Nudge' })}
            </button>
            {nudge &&
              calls.map(({ icon: Icon, label }, i) => (
                <button
                  className="choice"
                  aria-pressed={i === call}
                  key={label}
                  disabled={busy}
                  onClick={() => switchMode(i)}
                >
                  <Icon size={15} />
                  {label}
                </button>
              ))}
            <button
              className="round"
              aria-pressed={sound}
              aria-label={tr({ zh: '催促音效', en: 'Nudge sound' })}
              title={sound ? tr({ zh: '关闭铃声', en: 'Mute bell' }) : tr({ zh: '开启铃声', en: 'Enable bell' })}
              onClick={() => {
                if (!sound) prepareBell();
                localStorage.setItem('office.bell', sound ? 'off' : 'on');
                setSound(!sound);
              }}
            >
              {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {!available ? (
          <p className="muted">
            {tr({ zh: '成员已离开，请到原会话确认。', en: 'Agent unavailable. Check the original thread.' })}
          </p>
        ) : offDuty ? (
          <p className="muted">{issues.off_duty}</p>
        ) : data.paused ? (
          <p className="muted">{issues.chat_paused}</p>
        ) : (
          nudge && waiting && <p className="muted">{issues.nudge_pending}</p>
        )}
        <div className="chat-entry">
          <textarea
            ref={input}
            data-initial-focus
            rows={2}
            maxLength={8000}
            readOnly={busy}
            value={text}
            aria-label={tr({ zh: '给 ' + name + ' 发消息', en: 'Message ' + name })}
            placeholder={tr({ zh: '问问 ' + name + '…', en: 'Ask ' + name + '…' })}
            onChange={(e) => {
              const value = e.target.value;
              if (value) drafts.set(slot, { id: crypto.randomUUID(), text: value });
              else drafts.delete(slot);
              setText(value);
              warn('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing && !e.repeat) {
                e.preventDefault();
                void submit();
              }
            }}
          />
          <button
            className={nudge ? 'action nudge-open' : 'action primary'}
            title={tr({ zh: '发送 (⌘ Enter)', en: 'Send (⌘ Enter)' })}
            disabled={!canSend}
            onClick={() => void submit()}
          >
            {nudge ? <DeskBell /> : <ArrowUp size={16} />}
            {nudge ? tr({ zh: '按铃发送', en: 'Ring & send' }) : tr({ zh: '发送', en: 'Send' })}
          </button>
        </div>
      </div>
    </>
  );
}
