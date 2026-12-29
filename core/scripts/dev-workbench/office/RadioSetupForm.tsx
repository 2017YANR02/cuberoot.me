import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ClipboardPenLine, LockKeyhole, Power, SlidersHorizontal, UserPlus, UsersRound, X } from 'lucide-react';
import { lang, tr } from './local.ts';
import { drawPortrait } from './people.ts';
import { RadioFiles, type SelectedSource } from './RadioFiles.tsx';
import type { WorkFile } from './radio-model.ts';
import { radioLooks, radioReservedNames, type RadioRole, type RadioSetup } from './radio-model.ts';
import './radio-setup.css';

type Props = {
  seed?: RadioSetup;
  officeSource: boolean;
  paused: boolean;
  busy: boolean;
  start: (setup: RadioSetup, files?: WorkFile[]) => void;
};

const defaults: RadioRole[] = tr({
  zh: [
    { name: '霁光', role: '交互与无障碍' },
    { name: '脉冲', role: '消息可靠性' },
    { name: '青岚', role: '任务调度' },
    { name: '铆钉', role: '代码实现与交接' },
  ],
  en: [
    { name: 'Iris', role: 'Interaction design and accessibility' },
    { name: 'Max', role: 'Message reliability' },
    { name: 'Robin', role: 'Task scheduling' },
    { name: 'Alex', role: 'Implementation and handoff' },
  ],
});
const templates = [
  {
    title: tr({ zh: '消息追踪', en: 'Delivery' }),
    text: tr({
      zh: '员工说没有收到我的 @ 消息。请梳理从发送到回复的每一步，讨论怎样区分未送达、未读和暂时没空回复。最后给出界面文案和验收步骤。',
      en: 'A teammate says they missed my @mention. Trace the steps from sending to replying. How can we tell a failed delivery from an unread message or a delayed reply? Agree on status labels and acceptance checks.',
    }),
  },
  {
    title: tr({ zh: '换班交接', en: 'Handoff' }),
    text: tr({
      zh: '交班时还有三项任务，一项在执行，一项待确认，一项等待回复。请设计接班流程，互相检查遗漏和重复派发的风险，给出一份可执行的交接清单。',
      en: 'One task is running, one needs approval, and one awaits a reply. Design a shift handoff. Check each other’s proposals for missed or duplicate work and agree on a handoff checklist.',
    }),
  },
  {
    title: tr({ zh: '代码协作', en: 'Code review' }),
    text: tr({
      zh: '请阅读所附代码，找出会导致用户丢失输入、得到错误结果或无法继续操作的问题。向相关文件的负责人说明证据，各自提交职责范围内的修复建议，相互检查接口是否一致。交接时注明还有哪些风险。',
      en: 'Read the attached code and identify where people could lose input, get incorrect results or get stuck. Share evidence with the relevant file owners. Propose fixes for your own files, cross-check interfaces and note any remaining risks in the handoff.',
    }),
  },
];

function nameError(value: string, names: string[], index: number) {
  if (!names[index] || value.length > 18)
    return tr({ zh: '名字须为 1 到 18 个字', en: 'Use 1 to 18 characters for the name' });
  if (names[index].includes('@') || /[\r\n\t\u2028\u2029]/.test(value))
    return tr({ zh: '名字不能包含 @、换行或制表符', en: 'Remove @, line breaks and tabs from the name' });
  if (radioReservedNames.includes(names[index]))
    return tr({ zh: '这是频道保留名，请换个名字', en: 'This name is reserved for the channel' });
  if (names.indexOf(names[index]) !== names.lastIndexOf(names[index]))
    return tr({ zh: '名字重复，请换个名字', en: 'Choose a unique name' });
  return '';
}

// An empty brief overlooks the same sunset and radio towers as the live channel.
function ChannelHorizon() {
  const sun = useId();
  return (
    <svg className="radio-setup-horizon" viewBox="0 0 480 144" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={sun} x2="0" y2="1">
          <stop stopColor="var(--radio-b)" />
          <stop offset="1" stopColor="var(--radio-d)" />
        </linearGradient>
      </defs>
      <path
        fill={'url(#' + sun + ')'}
        d="M193 61a47 47 0 0 1 94 0ZM193 64h94l-1 7h-92ZM195 75h90l-3 6h-84ZM201 86h78l-4 5h-70ZM211 97h58l-6 3h-46Z"
      />
      <path
        fill="var(--radio-c)"
        opacity=".38"
        d="M0 108V77h31V48h9v27h21v19h23V66h10V45h16v33h8V68h7v16h24V61h16v29h10V76h15v20h21v6h42v-8h30V79h12v7h16V65h15v23h10V52h18v33h24V72h15v13h26V46h21v25h19V59h21v49Z"
      />
      <path
        fill="currentColor"
        d="M0 109V39h19v26h8V53h18v30h14V66h17v27h9V77h24v12h7V52h5V36h8v16h6v29h7V69h8v29h8V86h27v16h43v7ZM480 109V72h-19V35h-5V24h-10v11h-7v45h-9V59h-17v38h-5V78h-10V44h-13v34h-13v8h-15V67h-18v25h-8V81h-21v17h-16v-8h-9v12h-37v7Z"
      />
      <path
        stroke="currentColor"
        fill="none"
        strokeWidth="2"
        d="M125 43V14m-6 23h12m320-6V6M391 47V22M9 41V24M0 110h480M0 117h78m11 0h32m228 0h67m9 0h55M25 125h30m69-3h62m111 2h20m76 4h53"
      />
      <path
        stroke="var(--radio-a)"
        strokeWidth="3"
        d="M5 48h9M5 55h9M31 58v20M93 83h11M121 59h9m-9 6h9m-9 6h9M163 91h17M344 74h9m-9 6h9M390 51v17M417 64h9M447 40v23"
      />
      <path
        stroke="var(--radio-d)"
        strokeWidth="2"
        d="M110 26q-10-9 0-18m30 0q10 9 0 18M116 22q-5-5 0-10m18 0q5 5 0 10M64 71v12M289 94v4M451 8V2M221 116h41m-47 5h38m-25 5h39m-42 6h19m-3 6h9"
      />
    </svg>
  );
}

export function SeatPortrait({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const pen = ref.current!.getContext('2d');
    if (!pen) return;
    pen.setTransform(2, 0, 0, 2, 52, 52);
    drawPortrait(pen, radioLooks[index]);
  }, [index]);
  const seat = 'abcdef'[index];
  return (
    <span className="radio-setup-avatar" aria-hidden="true">
      <canvas width={104} height={104} ref={ref} />
      <b style={{ background: 'var(--radio-' + seat + ', var(--mint))' }}>{seat.toUpperCase()}</b>
    </span>
  );
}

export function RadioSetupForm({ seed, officeSource, paused, busy, start }: Props) {
  const id = useId();
  const brief = useRef<HTMLTextAreaElement>(null);
  const [topic, setTopic] = useState(seed?.topic ?? '');
  const [roster, setRoster] = useState(() =>
    (seed?.roles ?? defaults).map(({ name, role }, key) => ({ name, role, key }))
  );
  const next = useRef(roster.length);
  const [budget, setBudget] = useState(seed?.budget ?? 8);
  const [language, setLanguage] = useState(seed?.language ?? lang);
  // A previous shift's permission to share code never carries forward.
  const [attach, setAttach] = useState(false);
  const [files, setFiles] = useState<SelectedSource[]>([]);
  const [loading, lock] = useState(false);
  const count = roster.length;
  const names = roster.map(({ name }) => name.normalize('NFKC').trim().toLowerCase());
  const errors = roster.map(({ name, role }, index) => ({
    name: nameError(name, names, index),
    role:
      !role.trim() || role.length > 120
        ? tr({ zh: '职责须为 1 到 120 个字', en: 'Use 1 to 120 characters for the role' })
        : '',
  }));
  const topicError = topic.length > 2400 || (!!topic && !topic.trim());
  const ready =
    !loading &&
    !busy &&
    !paused &&
    !!topic &&
    !topicError &&
    count >= 2 &&
    count <= 6 &&
    !errors.some((e) => e.name || e.role) &&
    Number.isInteger(budget) &&
    budget >= 4 &&
    budget <= 40;
  const custom = topic.trim() && !templates.some((t) => t.text === topic);
  const total = budget * count;

  function edit(index: number, patch: Partial<RadioRole>) {
    setRoster(roster.map((entry, i) => (index === i ? { ...entry, ...patch } : entry)));
  }

  function launch() {
    if (!ready) return;
    const sources = files.map(({ name, source, key }) => {
      const i = roster.findIndex((s) => s.key === key);
      return { name, source, owner: i < 0 ? undefined : String.fromCharCode(97 + i) };
    });
    start(
      {
        topic: topic.trim(),
        roles: roster.map(({ name, role }) => ({ name: name.trim(), role: role.trim() })),
        budget,
        language,
        source: officeSource && attach ? 'office' : 'brief',
      },
      sources.length ? sources : undefined
    );
  }

  return (
    <div className="radio-setup" aria-busy={busy}>
      <fieldset className="radio-setup-scroll" disabled={busy}>
        <div className="radio-setup-columns">
          <section className="radio-setup-brief">
            <div className="radio-setup-head">
              <h3>
                <ClipboardPenLine size={19} />
                <label htmlFor={id}>{tr({ zh: '工作单', en: 'Work brief' })}</label>
              </h3>
              <label className="radio-setup-language">
                {tr({ zh: '发言语言', en: 'Replies in' })}
                <select value={language} onChange={(e) => setLanguage(e.target.value === 'en' ? 'en' : 'zh')}>
                  <option value="zh">{tr({ zh: '中文', en: 'Chinese' })}</option>
                  <option value="en">{tr({ zh: '英语', en: 'English' })}</option>
                </select>
              </label>
            </div>
            <div className="radio-setup-sheet">
              {!topic && <ChannelHorizon />}
              <textarea
                id={id}
                ref={brief}
                data-initial-focus
                autoFocus
                required
                value={topic}
                aria-invalid={topicError}
                aria-describedby={id + '-count'}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={tr({
                  zh: '本班要解决什么问题？写下背景、限制和希望收到的结果，或选一个模板开始。',
                  en: 'What should the team solve this shift? Add context, constraints and the outcome you need, or choose a template.',
                })}
              />
              <div id={id + '-count'} className="radio-setup-count" data-invalid={topicError}>
                {topicError && (
                  <span role="alert">
                    {tr({ zh: '议题须为 1 到 2400 个字', en: 'Enter a brief of 1 to 2400 characters' })}
                  </span>
                )}
                <code>{topic.length} / 2400</code>
              </div>
            </div>
            <div className="radio-setup-templates">
              <span>{custom ? tr({ zh: '追加模板', en: 'Append' }) : tr({ zh: '模板', en: 'Templates' })}</span>
              {templates.map(({ title, text }) => {
                const value = custom ? topic + '\n\n' + text : text;
                return (
                  <button
                    type="button"
                    className="action secondary"
                    key={title}
                    disabled={value.length > 2400 || topic.includes(text)}
                    onClick={() => {
                      setTopic(value);
                      brief.current?.focus();
                    }}
                  >
                    {title}
                  </button>
                );
              })}
            </div>
            {!files.length && (
              <div className="radio-setup-source">
                {officeSource && (
                  <label>
                    <input
                      type="checkbox"
                      disabled={loading}
                      checked={attach}
                      onChange={(e) => setAttach(e.target.checked)}
                    />
                    {tr({ zh: '附上 AI 办公室只读源码包', en: 'Include the read-only AI Office source pack' })}
                  </label>
                )}
                <p>
                  {officeSource && attach
                    ? tr({
                        zh: '仅共享预选的源码文件，员工无法改动项目。',
                        en: 'Only preselected source files are shared. The team cannot edit the project.',
                      })
                    : tr({
                        zh: '员工只根据工作单讨论，不读取项目文件。',
                        en: 'The team will use only the brief and cannot read project files.',
                      })}
                </p>
              </div>
            )}
            {!attach && <RadioFiles roster={roster} files={files} change={setFiles} loading={loading} lock={lock} />}
          </section>
          <section className="radio-setup-crew" data-count={count}>
            <div className="radio-setup-head">
              <h3>
                <UsersRound size={19} />
                {tr({ zh: '本班新员工', en: 'New team' })}
                <code>{count} / 6</code>
              </h3>
              <button
                type="button"
                className="plain"
                disabled={count >= 6}
                onClick={() => {
                  setRoster([...roster, { name: '', role: '', key: next.current++ }]);
                }}
              >
                <UserPlus size={16} />
                {tr({ zh: '添加员工', en: 'Add member' })}
              </button>
            </div>
            <div className="radio-setup-grid radio-setup-labels" aria-hidden="true">
              <span>{tr({ zh: '席位', en: 'Seat' })}</span>
              <span>{tr({ zh: '名字', en: 'Name' })}</span>
              <span>{tr({ zh: '职责', en: 'Role' })}</span>
            </div>
            {roster.map(({ key, name, role }, index) => {
              const error = errors[index];
              const seat = 'ABCDEF'[index];
              const errorId = id + '-error-' + key;
              return (
                <div className="radio-setup-grid radio-setup-row" key={key}>
                  <SeatPortrait index={index} />
                  <textarea
                    className="radio-setup-name"
                    rows={1}
                    required
                    spellCheck={false}
                    autoFocus={key >= (seed?.roles.length ?? defaults.length)}
                    aria-label={tr({ zh: seat + ' 席名字', en: 'Name for seat ' + seat })}
                    aria-invalid={!!error.name}
                    aria-describedby={error.name ? errorId : undefined}
                    value={name}
                    placeholder={tr({ zh: '名字', en: 'Name' })}
                    onChange={(e) => edit(index, { name: e.target.value })}
                  />
                  <textarea
                    className="radio-setup-role"
                    rows={1}
                    required
                    aria-label={tr({ zh: seat + ' 席职责', en: 'Role for seat ' + seat })}
                    aria-invalid={!!error.role}
                    aria-describedby={error.role ? errorId : undefined}
                    value={role}
                    placeholder={tr({ zh: '职责', en: 'Role' })}
                    onChange={(e) => edit(index, { role: e.target.value })}
                  />
                  <button
                    type="button"
                    disabled={count <= 2 || loading}
                    className="radio-setup-remove touch-target"
                    aria-label={tr({ zh: '移除 ' + seat + ' 席 ' + name, en: 'Remove seat ' + seat + ' ' + name })}
                    onClick={() => {
                      setFiles(files.map((f) => (f.key === key ? { ...f, key: undefined } : f)));
                      setRoster(roster.filter((entry) => entry.key !== key));
                    }}
                  >
                    <X size={16} />
                  </button>
                  {(error.name || error.role) && (
                    <p id={errorId} role="alert">
                      {[error.name, error.role].filter(Boolean).join(' ')}
                    </p>
                  )}
                </div>
              );
            })}
            <div className="radio-setup-limit">
              <label htmlFor={id + '-limit'}>
                <SlidersHorizontal size={16} />
                {tr({ zh: '每人最多发言', en: 'Messages per person' })}
              </label>
              <output htmlFor={id + '-limit'}>{tr({ zh: budget + ' 条', en: String(budget) })}</output>
              <div>
                <code>4</code>
                <input
                  id={id + '-limit'}
                  type="range"
                  min={4}
                  max={40}
                  value={budget}
                  onChange={(e) => setBudget(e.target.valueAsNumber)}
                />
                <code>40</code>
              </div>
            </div>
          </section>
        </div>
      </fieldset>
      <div className="radio-setup-bottom">
        <div className="radio-setup-summary">
          <b aria-live="polite">
            {tr({
              zh: count + ' 人合计最多发言 ' + total + ' 条',
              en: 'Up to ' + total + ' messages from ' + count + ' people',
            })}
          </b>
          <p>
            <LockKeyhole size={13} />
            {tr({
              zh: '使用本机 Codex 额度。每人新建独立会话，不打扰已有会话。',
              en: 'Uses your Codex quota. Each person starts a new thread. Existing threads stay untouched.',
            })}
          </p>
          {paused && (
            <strong role="status">
              {tr({
                zh: '派发已暂停，请先在「任务」中恢复派发。',
                en: 'Dispatch is paused. Resume it in Tasks first.',
              })}
            </strong>
          )}
        </div>
        <button type="button" className="action primary" disabled={!ready} onClick={launch}>
          <Power size={18} />
          {busy ? tr({ zh: '正在上班…', en: 'Starting…' }) : tr({ zh: '一键上班', en: 'Start shift' })}
        </button>
      </div>
    </div>
  );
}
