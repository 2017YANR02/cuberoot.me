import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Armchair,
  ArrowRight,
  ArrowRightLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ContactRound,
  MapPin,
  Pin,
  UserRound,
} from 'lucide-react';
import { LOOK_COUNT, lookFor } from './appearance.ts';
import type { Badge, Member, Office, OfficeAction } from './contract.ts';
import { called, explain, seatCode, tr } from './local.ts';
import { Modal } from './Panels.tsx';
import { drawPortrait, drawWorker } from './people.ts';
import { deskStyles, drawDesk, drawScreen } from './workstation.ts';
import './badge.css';

type Props = {
  data: Office;
  member: Member;
  act: (action: OfficeAction) => Promise<void>;
  close: () => void;
  saved: (slot: number) => void;
};
const seats = 8;
const groupOf = (slot: number) => Math.floor(slot / seats);
const appearance = matchMedia('(prefers-color-scheme: dark)');
function observe(change: () => void) {
  appearance.addEventListener('change', change);
  return () => appearance.removeEventListener('change', change);
}

function Face({ look }: { look: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.setTransform(3, 0, 0, 3, 78, 78);
    drawPortrait(c, look);
  }, [look]);
  return <canvas className="badge-face" width={156} height={156} ref={ref} aria-hidden="true" />;
}

// The same monitor aperture and keyboard anchor as the floor. Leave the
// chair empty in swatches so the upholstery is visible when choosing a set.
const chair = { x: 86, y: 83, room: 0, index: 0 };
function DeskView({
  desk,
  night,
  look,
  state,
}: {
  desk: number;
  night: boolean;
  look?: number;
  state?: Member['state'];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.setTransform(3, 0, 0, 3, 0, 0);
    c.clearRect(0, 0, 172, 120);
    drawDesk(c, chair, desk, night);
    if (look === undefined) return;
    drawScreen(c, chair, state, look, 0, night);
    c.translate(chair.x, chair.y);
    drawWorker(c, look, state === 'active', 0);
  }, [desk, look, state, night]);
  return <canvas className="badge-desk" width={516} height={360} ref={ref} aria-hidden="true" />;
}

const tabs = [
  { id: 'seat', icon: MapPin, name: tr({ zh: '406 工位', en: '406 seats' }) },
  { id: 'look', icon: UserRound, name: tr({ zh: '造型', en: 'Appearance' }) },
  { id: 'desk', icon: Armchair, name: tr({ zh: '桌椅', en: 'Furniture' }) },
] as const;
const choices = Array.from({ length: LOOK_COUNT }, (_, i) => i).sort(
  (a, b) => Number(lookFor(a).kind === 'human') - Number(lookFor(b).kind === 'human')
);
const title = tr({ zh: '员工名牌', en: 'Employee badge' });

export function BadgeEditor(props: Props) {
  const current = props.data.members.find((m) => m.id === props.member.id);
  if (!current?.badge)
    return (
      <Modal title={title} close={props.close}>
        <div className="panel-scroll muted">
          {current
            ? tr({ zh: '正在同步工位…', en: 'Syncing seats…' })
            : tr({ zh: '这位员工已离开名册。', en: 'This person is no longer on the roster.' })}
        </div>
      </Modal>
    );
  return <Editor key={props.data.project.id + '/' + current.id} {...props} member={current} initial={current.badge} />;
}

function Editor({ data, member, initial, act, close, saved }: Props & { initial: Badge }) {
  const [original] = useState(initial);
  const [draft, update] = useState(original);
  const [tab, show] = useState<(typeof tabs)[number]['id']>('seat');
  const [page, browse] = useState(() => groupOf(initial.slot));
  const [target, expect] = useState<Member>();
  const [confirming, confirm] = useState(false);
  const [error, warn] = useState('');
  const [busy, wait] = useState(false);
  const sending = useRef(false);
  const night = useSyncExternalStore(observe, () => appearance.matches);
  const occupants = new Map<number, Member>();
  const used = new Set<number>();
  // The roster reserves exactly one spare group for moves (identity.arrange).
  const last = Math.ceil(data.members.length / seats);
  const group = Math.min(last, page);
  for (const person of data.members) {
    if (!person.badge) continue;
    const { slot, look } = person.badge;
    occupants.set(slot, person);
    const nextSlot = target?.id === person.id ? original.slot : slot;
    if (person.id !== member.id && groupOf(nextSlot) === groupOf(draft.slot)) used.add(look);
  }

  const alias = draft.alias.trim();
  const originalName = member.roomName || member.nickname || member.name;
  const moving = draft.slot !== original.slot;
  const other = moving ? occupants.get(draft.slot) : undefined;
  const changed =
    moving ||
    alias !== original.alias ||
    draft.pinned !== original.pinned ||
    draft.look !== original.look ||
    draft.desk !== original.desk;
  const stale = member.badge?.revision !== original.revision || member.badge.slot !== original.slot;
  const mismatch =
    groupOf(draft.slot) > last ||
    target?.id !== other?.id ||
    target?.badge?.revision !== other?.badge?.revision ||
    other?.badge?.pinned;
  const feedback = stale
    ? tr({ zh: '名牌已更新，请关闭后重新打开。', en: 'This badge changed. Close and reopen it.' })
    : mismatch
      ? tr({ zh: '该工位已变动，请重新选座。', en: 'The seat changed. Select it again.' })
      : error;
  const enabled = changed && !stale && !mismatch && !busy;
  function patch(fields: Partial<Badge>) {
    update({ ...draft, ...fields });
    warn('');
  }
  function choose(slot: number) {
    const person = occupants.get(slot);
    if (person?.badge?.pinned && person.id !== member.id) return;
    expect(slot === original.slot ? undefined : person);
    patch({ slot, pinned: slot === original.slot ? original.pinned : slot < seats });
  }

  async function save() {
    if (!enabled || sending.current || document.hidden) return;
    if (other && !confirming) {
      confirm(true);
      return;
    }
    if (confirming && !other) return;
    sending.current = true;
    wait(true);
    warn('');
    try {
      await act({
        action: 'badge',
        member: member.id,
        badge: { ...draft, alias, revision: original.revision },
        ...(other ? { replace: other.id } : {}),
      });
      saved(draft.slot);
    } catch (err) {
      warn(explain(err));
      confirm(false);
    } finally {
      sending.current = false;
      wait(false);
    }
  }

  const pin = tr({ zh: '固定为常用席', en: 'Pin to a shortcut' });
  const occupied = tr({ zh: '同组在用', en: 'In this group' });
  return (
    <Modal title={title} close={close} kind="badge-editor" busy={busy} icon={<ContactRound size={21} />}>
      <div className="panel-scroll badge-main">
        {confirming && target ? (
          <div className="badge-confirm">
            <h3>{tr({ zh: '确认互换工位？', en: 'Swap these seats?' })}</h3>
            <p className="muted">
              {tr({
                zh: '两人各自保留名牌、造型、桌椅和原会话。',
                en: 'Each person keeps their own name, appearance, furniture and conversation.',
              })}
            </p>
            {[member, target].map((m, i) => (
              <div key={m.id} className="badge-move">
                <Face look={i ? m.badge!.look : draft.look} />
                <div>
                  <b>{i ? called(m) : alias || originalName}</b>
                  <p className="muted">
                    {(i ? called(m) : alias || originalName) === m.name ? m.id.slice(-8) : m.name}
                  </p>
                </div>
                <span>
                  <code>{seatCode(i ? draft.slot : original.slot)}</code>
                  <ArrowRight size={15} />
                  <strong>{seatCode(i ? original.slot : draft.slot)}</strong>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="badge-identity">
              <div className="badge-preview">
                <Face look={draft.look} />
                <DeskView desk={draft.desk} look={draft.look} state={member.state} night={night} />
              </div>
              <div className="badge-fields">
                <div className="badge-name">
                  <b>{originalName}</b>
                  <span>
                    {draft.pinned && <Pin size={13} />}
                    <code>{seatCode(draft.slot)}</code>
                  </span>
                </div>
                <label>
                  <span>{tr({ zh: '本机备注名（最多 24 字）', en: 'Local name (up to 24 characters)' })}</span>
                  <input
                    type="text"
                    maxLength={48}
                    autoComplete="off"
                    spellCheck={false}
                    value={draft.alias}
                    placeholder={tr({ zh: '留空使用原名', en: 'Leave blank to use the original name' })}
                    disabled={busy}
                    onChange={(e) => patch({ alias: [...e.target.value].slice(0, 24).join('') })}
                  />
                </label>
              </div>
            </div>

            <div className="badge-tabs" role="group" aria-label={title}>
              {tabs.map(({ id, name, icon: Icon }) => (
                <button key={id} type="button" aria-pressed={id === tab} disabled={busy} onClick={() => show(id)}>
                  <Icon size={16} />
                  {name}
                </button>
              ))}
            </div>

            <div className="badge-options" key={tab}>
              {tab === 'seat' && (
                <>
                  <div className="badge-groups">
                    <button type="button" className="plain touch-target" onClick={() => browse(0)} disabled={busy}>
                      <Pin size={14} />
                      {tr({ zh: '常用席', en: 'Shortcuts' })}
                    </button>
                    <button
                      type="button"
                      className="round touch-target"
                      aria-label={tr({ zh: '上一组', en: 'Previous group' })}
                      disabled={busy || group === 0}
                      onClick={() => browse(group - 1)}
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <b>{tr({ zh: '第 ' + (group + 1) + ' 组', en: 'Group ' + (group + 1) })}</b>
                    <button
                      type="button"
                      className="round touch-target"
                      aria-label={tr({ zh: '下一组', en: 'Next group' })}
                      disabled={busy || group >= last}
                      onClick={() => browse(group + 1)}
                    >
                      <ChevronRight size={17} />
                    </button>
                    <button
                      type="button"
                      className="plain touch-target"
                      disabled={busy}
                      onClick={() => {
                        browse(groupOf(original.slot));
                        choose(original.slot);
                      }}
                    >
                      {tr({ zh: '回原位', en: 'Original seat' })}
                    </button>
                  </div>
                  <div className="badge-seats">
                    {Array.from({ length: seats }, (_, i) => {
                      const slot = group * seats + i;
                      const m = occupants.get(slot);
                      const own = m?.id === member.id;
                      const locked = !!m?.badge?.pinned && !own;
                      const active = draft.slot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          aria-pressed={active}
                          disabled={busy || locked}
                          className={'badge-tile' + (locked ? ' locked' : '')}
                          onClick={() => choose(slot)}
                        >
                          <code>{seatCode(slot)}</code>
                          {m?.badge ? <Face look={own ? draft.look : m.badge.look} /> : <Armchair size={28} />}
                          <span>{m ? called(m) : tr({ zh: '空位', en: 'Vacant' })}</span>
                          {locked && <Pin size={14} aria-label={tr({ zh: '已固定', en: 'Pinned' })} />}
                          {active && <Check size={14} />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="badge-pin">
                    {draft.slot < seats && (
                      <button
                        type="button"
                        className="plain touch-target"
                        aria-pressed={draft.pinned}
                        disabled={busy}
                        onClick={() => patch({ pinned: !draft.pinned })}
                      >
                        <span>{draft.pinned && <Check size={14} />}</span>
                        {pin}
                      </button>
                    )}
                    <span className="muted">
                      {group === 0
                        ? tr({
                            zh: '全楼按 1–8 写消息给常用席。换入前需先取消固定。',
                            en: 'From Floors, press 1–8 to write. Unpin a reserved seat before moving in.',
                          })
                        : tr({ zh: '仅第 1 组可以固定为常用席。', en: 'Only group 1 supports pinned shortcuts.' })}
                    </span>
                  </div>
                </>
              )}
              {tab === 'look' && (
                <div className="badge-looks">
                  {choices.map((look) => (
                    <button
                      type="button"
                      className="badge-tile"
                      key={look}
                      disabled={busy}
                      aria-pressed={draft.look === look}
                      onClick={() => patch({ look })}
                    >
                      <Face look={look} />
                      <span>{tr(lookFor(look).name)}</span>
                      {used.has(look) && <small>{occupied}</small>}
                      {draft.look === look && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
              {tab === 'desk' && (
                <div className="badge-desks">
                  {deskStyles.map((style, desk) => (
                    <button
                      type="button"
                      className="badge-tile"
                      key={style.id}
                      disabled={busy}
                      aria-pressed={draft.desk === desk}
                      onClick={() => patch({ desk })}
                    >
                      <DeskView desk={desk} night={night} />
                      <span>{tr(style.name)}</span>
                      {draft.desk === desk && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
      <div className="panel-bottom">
        <div className="badge-hint muted" role="status">
          {feedback ? (
            <span className="issue">{feedback}</span>
          ) : other ? (
            <>
              <ArrowRightLeft size={15} />
              {tr({ zh: '与' + called(other) + '互换工位', en: 'Swap seats with ' + called(other) })}
            </>
          ) : (
            <>
              {tr(lookFor(draft.look).name)}
              <span>{tr(deskStyles[draft.desk]!.name)}</span>
            </>
          )}
        </div>
        {confirming && (
          <button type="button" className="plain touch-target" onClick={() => confirm(false)} disabled={busy}>
            {tr({ zh: '返回', en: 'Back' })}
          </button>
        )}
        <button
          key={confirming ? 'swap' : 'save'}
          type="button"
          className="action primary"
          disabled={!enabled}
          onClick={save}
        >
          {busy
            ? tr({ zh: '保存中', en: 'Saving' })
            : confirming
              ? tr({ zh: '确认互换并保存', en: 'Swap and save' })
              : other
                ? tr({ zh: '核对换位', en: 'Review swap' })
                : tr({ zh: '保存', en: 'Save' })}
        </button>
      </div>
    </Modal>
  );
}
