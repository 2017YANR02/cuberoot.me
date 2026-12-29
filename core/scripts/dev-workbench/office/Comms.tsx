import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Footprints, MessageCircle, Pin, Radio, UserRound } from 'lucide-react';
import type { Member, Office } from './contract.ts';
import { called, cleanTitle, states, tr } from './local.ts';
import { Modal, Portrait, Status } from './Panels.tsx';
import './comms.css';

type Props = {
  data: Office;
  ask: (member: Member) => void;
  visit: (member: Member) => void;
  close: () => void;
};

const directions = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4;
  return { left: 50 + 35.7 * Math.sin(angle) + '%', top: 50 - 35.7 * Math.cos(angle) + '%' };
});
const sector = (dx: number, dy: number) => (Math.round((Math.atan2(dx, -dy) * 4) / Math.PI) + 8) % 8;
const seatName = (m: Member) => m.badge?.alias || m.roomName || m.nickname || cleanTitle(m);
const empty = tr({ zh: '空位', en: 'Open' });
const write = tr({ zh: '写消息', en: 'Write' });
const walk = tr({ zh: '走到工位', en: 'Visit desk' });

function clue(member: Member) {
  return (
    member.summary?.trim() ||
    member.recentFiles?.[0]?.split('/').pop() ||
    (called(member) !== member.name ? cleanTitle(member) : member.model)
  );
}

export function Comms({ data, ask, visit, close }: Props) {
  const [page, setPage] = useState(0);
  const [choice, setChoice] = useState('');
  const [walking, setWalking] = useState(false);
  const [shift, setShift] = useState(false);
  const wheel = useRef<HTMLDivElement>(null);
  const hold = useRef(0);
  const aimed = useRef('');
  const pressed = useRef(new Set<string>());
  const roster = new Map(data.members.map((m, i) => [m.badge?.slot ?? i, m]));
  const groups = 1 + Math.floor(Math.max(0, ...roster.keys()) / 8);
  const group = Math.min(page, groups - 1);
  const seats = directions.map((_, i) => roster.get(group * 8 + i));
  const current = seats.findIndex((m) => m?.id === choice);
  const selected = seats[current];
  const task = selected && clue(selected);
  const onFoot = walking || shift;
  const verb = onFoot ? walk : write;

  function select(i: number) {
    const id = seats[i]?.id ?? '';
    if (aimed.current === id) return;
    aimed.current = id;
    setChoice(id);
  }
  function change(delta: number) {
    const next = Math.max(0, Math.min(groups - 1, group + delta));
    if (group === next) return;
    select(-1);
    setPage(next);
  }
  function activate(member: Member | undefined, modifier: boolean) {
    if (!member) return;
    hold.current = 0;
    (walking || modifier ? visit : ask)(member);
  }
  function at(x: number, y: number, beyond = false) {
    const bounds = wheel.current!.getBoundingClientRect();
    const dx = (x - bounds.left) / bounds.width - 0.5;
    const dy = (y - bounds.top) / bounds.height - 0.5;
    const r = Math.hypot(dx, dy);
    return r < 0.22 || (!beyond && r > 0.5) ? -1 : sector(dx, dy);
  }

  // The opening H keydown belongs to the page. Repeated keydowns must
  // never restart its clock while the key is physically held.
  useLayoutEffect(() => {
    hold.current = performance.now();
  }, []);
  useLayoutEffect(() => {
    function reset() {
      hold.current = 0;
      pressed.current.clear();
      setShift(false);
    }
    function key(e: KeyboardEvent) {
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (e.code === 'Escape') return reset(); // Modal owns cancellation and focus restoration.
      if (e.key === 'Shift') return setShift(true);
      if (shift !== e.shiftKey) setShift(e.shiftKey);
      if (e.code === 'KeyH') {
        if (!e.repeat) {
          hold.current = performance.now();
          select(-1);
        }
      } else if (/^(Digit|Numpad)[1-8]$/.test(e.code)) {
        if (!e.repeat) activate(seats[Number(e.code.slice(-1)) - 1], e.shiftKey);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        change(e.key === 'ArrowLeft' ? -1 : 1);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const step = e.key === 'ArrowDown' ? 1 : -1;
        const start = current < 0 && step < 0 ? 0 : current;
        for (let i = 1; i <= 8; i++) {
          const next = (start + i * step + 8) % 8;
          if (seats[next]) {
            select(next);
            break;
          }
        }
        wheel.current?.focus({ preventScroll: true });
      } else if (/^Key[WASD]$/.test(e.code)) {
        if (e.repeat) return;
        const down = pressed.current;
        down.add(e.code);
        const x = Number(down.has('KeyD')) - Number(down.has('KeyA'));
        const y = Number(down.has('KeyS')) - Number(down.has('KeyW'));
        select(x || y ? sector(x, y) : -1);
        wheel.current?.focus({ preventScroll: true });
      } else if (e.key === 'Enter' && (e.target === wheel.current || e.target instanceof HTMLDialogElement)) {
        if (!e.repeat) activate(selected, e.shiftKey);
      } else return;
      e.preventDefault();
    }
    function up(e: KeyboardEvent) {
      pressed.current.delete(e.code);
      if (e.key === 'Shift') setShift(false);
      if (e.code !== 'KeyH') return;
      const since = hold.current;
      hold.current = 0;
      if (!since || performance.now() - since < 210 || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      // Resolve the actual person again. A background seat change must never
      // retarget a release to the new occupant of the old seat.
      activate(
        seats.find((m) => m?.id === aimed.current),
        e.shiftKey
      );
    }
    function disarm() {
      hold.current = 0;
    }
    function aim(e: PointerEvent) {
      if (e.pointerType === 'touch' || !(e.target instanceof Element)) return;
      if (shift !== e.shiftKey) setShift(e.shiftKey);
      const inside = wheel.current?.contains(e.target);
      // A fast flick can pass the outside of the dial between two frames.
      if (!inside && !hold.current) return;
      if (e.target.closest('.panel-head, .comms-foot')) return select(-1);
      const seat = e.target.closest<HTMLElement>('[data-seat]');
      select(seat ? Number(seat.dataset.seat) : at(e.clientX, e.clientY, !!hold.current));
    }
    window.addEventListener('keydown', key, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('pointerdown', disarm, true);
    window.addEventListener('pointermove', aim);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('pointerdown', disarm, true);
      window.removeEventListener('pointermove', aim);
      window.removeEventListener('blur', reset);
    };
  });

  const personLabel = (m: Member, i: number) =>
    [String(i + 1), called(m), states[m.state], clue(m), verb].filter(Boolean).join(', ');
  return (
    <Modal
      title={tr({ zh: '通讯轮盘', en: 'Comms' })}
      close={close}
      icon={<Radio size={21} />}
      kind="comms"
      action={
        <div className="comms-groups">
          <button
            className="round touch-target"
            aria-label={tr({ zh: '上一组', en: 'Previous group' })}
            aria-keyshortcuts="ArrowLeft"
            disabled={group === 0}
            onClick={() => change(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          <b aria-live="polite">
            {tr({ zh: '第 ' + (group + 1) + ' / ' + groups + ' 组', en: 'Group ' + (group + 1) + ' / ' + groups })}
          </b>
          <button
            className="round touch-target"
            aria-label={tr({ zh: '下一组', en: 'Next group' })}
            aria-keyshortcuts="ArrowRight"
            disabled={group === groups - 1}
            onClick={() => change(1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      }
    >
      <div className="comms-scroll">
        <div
          className={'comms-wheel' + (onFoot ? ' on-foot' : '')}
          ref={wheel}
          data-initial-focus
          tabIndex={-1}
          role="group"
          aria-label={tr({
            zh: '数字键选人，左右键切组，上下键轮选，回车确认',
            en: 'Number keys select. Left and right change groups. Up and down cycle, Enter confirms.',
          })}
          onClick={(e) => {
            if (e.target === e.currentTarget) activate(seats[at(e.clientX, e.clientY)], e.shiftKey);
          }}
        >
          <svg className="comms-dial" viewBox="-250 -250 500 500" aria-hidden="true">
            {seats.map((m, i) => (
              <g key={i} transform={'rotate(' + i * 45 + ')'} className={!m ? 'open' : current === i ? 'picked' : ''}>
                <path d="M-87 -222Q-90 -230 -81 -233A247 247 0 0 1 81 -233Q90 -230 87 -222L45 -117Q42 -111 36 -113A119 119 0 0 0 -36 -113Q-42 -111-45 -117Z" />
                {current === i && (
                  <>
                    <path className="comms-notch" d="M-29 -239Q0 -243 29 -239" />
                    <path d="M-9 -115L0 -105L9 -115Z" />
                  </>
                )}
              </g>
            ))}
          </svg>
          {seats.map((member, i) => (
            <button
              type="button"
              key={i}
              className={'comms-seat' + (current === i ? ' picked' : '')}
              style={directions[i]}
              disabled={!member}
              data-seat={i}
              aria-keyshortcuts={String(i + 1)}
              aria-label={member ? personLabel(member, i) : empty + ' ' + (i + 1)}
              onFocus={() => select(i)}
              onClick={(e) => activate(member, e.shiftKey)}
            >
              <span className="comms-face">
                {member ? <Portrait member={member} /> : <UserRound aria-hidden="true" />}
                <kbd>{i + 1}</kbd>
                {member && <i className={'status-light ' + member.state} />}
              </span>
              <b>{member ? seatName(member) : empty}</b>
            </button>
          ))}
          <div className="comms-hub" role="status" aria-atomic="true">
            {selected ? (
              <>
                <strong className="comms-intent">
                  {onFoot ? <Footprints /> : <MessageCircle />}
                  {verb}
                </strong>
                <b>
                  {selected.badge?.pinned && <Pin size={13} />}
                  {called(selected)}
                </b>
                <Status state={selected.state} />
                {task && <p>{task}</p>}
              </>
            ) : (
              <>
                {onFoot ? <Footprints /> : <MessageCircle />}
                <b>{seats.some(Boolean) ? verb : tr({ zh: '本组暂无员工', en: 'No one here' })}</b>
                <p>
                  {group === 0
                    ? tr({ zh: '常用席', en: 'Shortcuts' })
                    : tr({ zh: '第 ' + (group + 1) + ' 组', en: 'Group ' + (group + 1) })}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="comms-foot">
        <span>
          {tr({ zh: '按住', en: 'Hold' })} <kbd>H</kbd>{' '}
          {tr({ zh: '拨选，松开' + verb, en: 'to aim, release to ' + (onFoot ? 'visit' : 'write') })}
        </span>
        <button
          type="button"
          className={'action ' + (onFoot ? 'primary' : 'secondary')}
          aria-pressed={walking}
          onClick={() => setWalking((value) => !value)}
        >
          <Footprints size={15} />
          {walk}
          <kbd>Shift</kbd>
        </button>
      </div>
    </Modal>
  );
}
