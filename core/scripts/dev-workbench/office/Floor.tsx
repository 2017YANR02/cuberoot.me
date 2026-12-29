import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Armchair,
  BookOpen,
  BookOpenText,
  ChevronRight,
  Coffee,
  Crosshair,
  Layers,
  BellRing,
  Mail,
  Minus,
  Moon,
  Plus,
  Radio,
  UsersRound,
  Volume2,
  VolumeX,
  ScanEye,
  Sun,
} from 'lucide-react';
import { createWalker, type Target, type WalkState } from './walk.ts';
import { isLoungeAction, loungeActions, loungeSpots } from './lounge.ts';
import { board, coffeeBar, desks, doors, occupant, studios, type Floor, type Desk } from './layout.ts';
import { tr, cleanTitle, fetchImage, states, isLead, display, called, seatCode } from './local.ts';
import { deskMessage, type Job, type Member, type Office } from './contract.ts';
import { seatPosition } from './MeetingTable.tsx';
import { SeatPortrait } from './RadioSetupForm.tsx';

import { GameLayer, GameTools, type PlayProps } from './Arcade.tsx';
import { TeaMail } from './TeaMail.tsx';
import './lounge.css';

interface Props extends PlayProps {
  waiting: number;
  openWaiting: () => void;
  project: string;
  floor: Floor;
  messages: Job[];
  level: number;
  count: number;
  blocked: boolean;
  destination?: { desk: Desk; id: string; instant?: boolean };
  change: (to: number) => void;
  inspect: (m: Member) => void;
  team: (root: string) => void;
  meet: () => void;
  live?: Office['channel'];
  channel: () => void;
  tap?: { id: string };
  floors: () => void;
  assign: () => void;
}
const roomLetter = (i: number) => String.fromCharCode(65 + i);
type Walker = ReturnType<typeof createWalker>;
const loungeNames = tr({
  zh: { nap: '睡觉', sit: '休息', read: '看书' },
  en: { nap: 'Nap', sit: 'Relax', read: 'Read' },
});
const leaveNames = tr({
  zh: { nap: '醒来', sit: '起身', read: '合书', sip: '放下杯子' },
  en: { nap: 'Wake up', sit: 'Stand up', read: 'Close book', sip: 'Set cup down' },
});
const spotNames = tr({
  zh: { sofa: '在沙发上睡觉', book: '拿起茶几上的书', reader: '坐在扶手椅上看书', chair: '坐下休息' },
  en: { sofa: 'Nap on the sofa', book: 'Pick up the book', reader: 'Read in the armchair', chair: 'Sit and relax' },
});
const loungeIcons = { nap: Moon, sit: Armchair, read: BookOpen, sip: Coffee };

function Miniature({ project, member }: { project: string; member: Member }) {
  const [src, setSrc] = useState('');
  const ordinal = member.screen?.ordinal;
  const version = member.screen?.version;
  useEffect(() => {
    if (ordinal === undefined) return;
    const abort = new AbortController();
    let objectURL = '';
    // A replaced or removed file falls back to the monitor's status lights.
    void fetchImage(project, member.id, ordinal, abort.signal, true)
      .then((blob) => {
        if (!abort.signal.aborted) setSrc((objectURL = URL.createObjectURL(blob)));
      })
      .catch(() => {
        if (!abort.signal.aborted) setSrc('');
      });
    return () => {
      abort.abort();
      if (objectURL) URL.revokeObjectURL(objectURL);
    };
  }, [project, member.id, ordinal, version]);
  return src ? <img alt="" src={src} className="miniature" draggable={false} /> : null;
}

export function FloorView(props: Props) {
  const { floor, level, count, blocked, destination } = props;
  const attendance = props.live?.seats.filter((s) => s.here);
  const tableLabel = attendance
    ? tr({ zh: '实时协作 ' + attendance.length + ' 人', en: 'Live (' + attendance.length + ')' })
    : tr({ zh: '会议室', en: 'Meeting room' });
  const view = useRef<HTMLDivElement>(null),
    sheet = useRef<HTMLDivElement>(null);
  const walker = useRef<Walker | undefined>(undefined);
  const options = useRef(props);
  const lastLevel = useRef(level);
  const [movement, setMovement] = useState<WalkState>({ zoom: 100, sound: true });
  const { boost, gun } = useSyncExternalStore(props.game.subscribe, props.game.read);
  const [hovered, hover] = useState<Desk>();
  const { near, goal, zoom, sound, chase, bonking, resting } = movement;
  const showLounge = !gun && !goal && (movement.lounge || resting);
  const cameraHint = chase
    ? tr({ zh: '返回全层 (C)', en: 'Full floor (C)' })
    : tr({ zh: '跟随视角 (C)', en: 'Follow me (C)' });
  const soundHint = sound
    ? tr({ zh: '关闭行走音效 (V)', en: 'Mute movement sounds (V)' })
    : tr({ zh: '开启行走音效 (V)', en: 'Enable movement sounds (V)' });
  const hoveredMember = hovered && occupant(floor, hovered);
  const nearMember = typeof near === 'object' ? occupant(floor, near) : undefined;
  function approach(d: Target) {
    walker.current?.approach(d);
  }
  useLayoutEffect(() => {
    options.current = props;
  });
  useLayoutEffect(() => {
    const controls = createWalker(
      view.current!,
      sheet.current!,
      setMovement,
      (selected) => {
        const p = options.current;
        if (selected === 'coffee') return p.cafe();
        if (selected === 'board') return p.meet();
        const m = occupant(p.floor, selected);
        if (m) p.inspect(m);
        else p.assign();
      },
      props.game
    );
    walker.current = controls;
    return () => {
      controls.destroy();
      walker.current = undefined;
    };
  }, []);
  useLayoutEffect(() => {
    const changed = lastLevel.current !== level;
    if (changed) hover(undefined);
    walker.current?.setFloor(floor, changed);
    lastLevel.current = level;
  }, [floor, level]);
  useLayoutEffect(() => {
    walker.current?.freeze(blocked);
    if (blocked) hover(undefined);
  }, [blocked]);
  useLayoutEffect(() => {
    if (props.tap) walker.current?.tapDesk(props.tap.id);
  }, [props.tap]);
  useLayoutEffect(() => {
    if (!destination || occupant(options.current.floor, destination.desk)?.id !== destination.id) return;
    if (destination.instant) walker.current?.standAt(destination.desk);
    else approach(destination.desk);
  }, [destination]);

  return (
    <>
      <div className="map-stage" ref={view} aria-label={tr({ zh: '办公室平面图', en: 'Office floor plan' })}>
        <div className="plan" ref={sheet}>
          <canvas aria-hidden="true" className="base" />
          {doors.map(({ x, y, dx, dy }, i) => (
            <canvas
              aria-hidden="true"
              className="threshold"
              key={i}
              style={{ left: x - (dx < 0 ? 96 : 16), top: y - (dy < 0 ? 96 : 16) }}
            />
          ))}
          <canvas aria-hidden="true" className="staff" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <i className="sole" aria-hidden="true" key={i} />
          ))}
          <svg aria-hidden="true" className="trail" viewBox="0 0 1440 836">
            <polyline />
            <circle r="0" />
          </svg>
          {studios.map((x, i) => {
            const room = floor[i];
            const title = room?.shared
              ? tr({ zh: '常驻员工', en: 'Employees' })
              : room
                ? cleanTitle(room.lead)
                : tr({ zh: '空闲工作室', en: 'Available studio' });
            return (
              <button
                className={'plaque studio-' + i}
                key={i}
                style={{ left: x }}
                onClick={() => (room ? props.team(room.shared ? 'employees' : room.lead.id) : props.assign())}
                aria-label={
                  room
                    ? title + ' ' + tr({ zh: '团队', en: 'team' })
                    : tr({ zh: '分配新团队', en: 'Assign a new team' })
                }
              >
                <span className="room-letter">{roomLetter(i)}</span>
                <span className="room-name">{title}</span>
                {room && (
                  <span className="seats">
                    <UsersRound size={13} />
                    {room.part > 0 ? room.part * 4 + 1 + '–' + (room.part * 4 + room.members.length) + ' / ' : ''}
                    {room.total}
                  </span>
                )}
                <ChevronRight className="chevron" size={14} />
              </button>
            );
          })}
          {desks.map((desk, i) => {
            const m = occupant(floor, desk);
            const message = m && props.messages.findLast((j) => deskMessage(j, m));
            const answered = message?.answer && Date.now() - message.updatedAt < 60_000;
            const ringing =
              message?.chat?.kind === 'nudge' && ['queued', 'received', 'running'].includes(message.state);
            const active = near === desk && !goal;
            const caption = m
              ? isLead(m) && !m.employeeId && !m.badge?.alias
                ? cleanTitle(m)
                : display(m).replace(/ the (\d+)(?:nd|rd|th|st)$/i, ' $1')
              : tr({ zh: '空位', en: 'Available' });
            return (
              <button
                key={i}
                className={
                  'station' +
                  (bonking === desk ? ' bonking' : '') +
                  (active ? ' nearby' : '') +
                  (goal === desk ? ' inbound' : '') +
                  (!m ? ' empty' : '')
                }
                aria-label={
                  m
                    ? (called(m) !== m.name ? called(m) + ' ' : '') +
                      m.name +
                      ' ' +
                      states[m.state] +
                      (m.offDuty ? tr({ zh: ' 已下班', en: ' Off duty' }) : '')
                    : tr({ zh: '空工位，分配任务', en: 'Vacant desk, assign task' })
                }
                style={{ left: desk.x - 76, top: desk.y - 74 }}
                data-seat={roomLetter(desk.room) + (desk.index + 1)}
                onClick={(e) => (e.shiftKey && m ? props.ask(m) : approach(desk))}
                onMouseEnter={() => hover(desk)}
                onMouseLeave={() => hover(undefined)}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) hover(desk);
                }}
                onBlur={() => hover(undefined)}
              >
                {m?.screen && <Miniature key={m.id} project={props.project} member={m} />}
                {(answered || ringing) && (
                  <span
                    className={'desk-signal' + (answered ? ' answered' : '')}
                    title={answered ? tr({ zh: '新回复', en: 'New reply' }) : tr({ zh: '已催进度', en: 'Nudged' })}
                  >
                    {answered ? <Mail size={17} /> : <BellRing size={17} />}
                  </span>
                )}
                <span className={'desk-label ' + (m?.state ?? '')}>
                  {m?.offDuty ? (
                    <Moon size={13} aria-label={tr({ zh: '已下班', en: 'Off duty' })} />
                  ) : m ? (
                    <i className="status-light" />
                  ) : (
                    <Plus size={13} />
                  )}
                  <span>{caption}</span>
                  {active && <kbd>E</kbd>}
                </span>
              </button>
            );
          })}
          <button
            className={'meeting' + (near === 'board' ? ' nearby' : '')}
            style={{ left: board.x, top: board.y }}
            onClick={() => approach('board')}
            aria-label={
              attendance
                ? tableLabel + ' ' + attendance.map((s) => s.name).join(', ')
                : tr({ zh: '去会议室召集会议', en: 'Call a meeting at the conference table' })
            }
          >
            {props.live && (
              <span className="radio-table" aria-hidden="true">
                {props.live.seats.map(
                  (s, i) =>
                    s.here && (
                      <span key={i} className="radio-table-seat" style={seatPosition(i)} data-speaker={s.speaking}>
                        <SeatPortrait index={i} />
                      </span>
                    )
                )}
              </span>
            )}
            <span className="place-name">
              {props.live ? <Radio size={15} /> : <BookOpenText size={15} />}
              {tableLabel}
              {near === 'board' && <kbd>E</kbd>}
            </span>
          </button>
          <button className="place-name lounge" disabled={!!gun} onClick={() => approach('lounge')}>
            <Armchair size={15} />
            {tr({ zh: '休息区', en: 'Lounge' })}
            <ChevronRight size={13} />
          </button>
          {loungeSpots.map(({ name, action, area }) => {
            const Icon = loungeIcons[action];
            return (
              <button
                key={name}
                className={'lounge-spot lounge-' + name}
                style={{ left: area.x, top: area.y, width: area.w, height: area.h }}
                aria-label={spotNames[name]}
                aria-pressed={resting === action}
                disabled={!!gun}
                onClick={() => approach(action)}
              >
                <Icon size={17} />
              </button>
            );
          })}
          {resting === 'nap' && props.waiting > 0 && (
            <TeaMail
              count={props.waiting}
              open={() => {
                walker.current?.standUp(true);
                props.openWaiting();
              }}
            />
          )}
          <button
            className={'coffee-stop' + (near === 'coffee' ? ' nearby' : '')}
            onClick={() => approach('coffee')}
            style={{ left: coffeeBar.x, top: coffeeBar.y, width: coffeeBar.w, height: coffeeBar.h }}
            aria-label={tr({ zh: '去茶水间喝咖啡，提速 25 秒', en: 'Grab a coffee for a 25 second speed boost' })}
          >
            <span className="place-name kitchen">
              <Coffee size={15} />
              {tr({ zh: '咖啡机', en: 'Coffee' })}
              {near === 'coffee' && <kbd>E</kbd>}
            </span>
          </button>
          <div className={'visitor' + (near ? ' at-desk' : '')} data-rest={resting} aria-hidden="true">
            {boost ? (
              <span className="speed-boost">
                <Coffee size={14} /> +30%
              </span>
            ) : (
              <span>{tr({ zh: '你', en: 'You' })}</span>
            )}
            <canvas />
          </div>
          {hovered && hoveredMember && !bonking && !goal && !blocked && (
            <div role="status" className="hover-detail" style={{ left: hovered.x, top: hovered.y + 63 }}>
              <div>
                <b>
                  {called(hoveredMember) !== hoveredMember.name ? called(hoveredMember) + ' / ' : ''}
                  {hoveredMember.name} {hoveredMember.badge && <code>{seatCode(hoveredMember.badge.slot)}</code>}
                </b>
                <span className={hoveredMember.state}>
                  <i className="status-light" />
                  {states[hoveredMember.state]}
                </span>
              </div>
              {hoveredMember.summary && <p>{hoveredMember.summary}</p>}
              <span className="quick-hint">{tr({ zh: 'Shift 点击直接写消息', en: 'Shift click to write' })}</span>
            </div>
          )}
        </div>
        <GameLayer game={props.game} ask={props.ask} occupied={desks.some((d) => occupant(floor, d))} />
      </div>
      <footer className="map-footer">
        <div className="level-control">
          <button
            className="round"
            disabled={level === 0}
            onClick={() => props.change(level - 1)}
            aria-label={tr({ zh: '下楼', en: 'Go down' })}
          >
            <ArrowDown size={17} />
          </button>
          <button
            className="floor-switch"
            onClick={props.floors}
            aria-label={tr({ zh: '选择楼层', en: 'Choose floor' })}
          >
            <Layers size={17} />
            <strong>{level + 1}F</strong>
            <span>/ {count}F</span>
          </button>
          <button
            className="round"
            disabled={level === count - 1}
            onClick={() => props.change(level + 1)}
            aria-label={tr({ zh: '上楼', en: 'Go up' })}
          >
            <ArrowUp size={17} />
          </button>
        </div>
        <div className="foot-instructions">
          {showLounge ? (
            <div className="lounge-controls" role="group" aria-label={tr({ zh: '休息动作', en: 'Lounge actions' })}>
              {(resting === 'sip' ? (['sip'] as const) : loungeActions).map((action) => {
                const current = resting === action;
                const primary = resting ? current : near === action;
                const label = current || action === 'sip' ? leaveNames[action] : loungeNames[action];
                const Icon = current && action === 'nap' ? Sun : loungeIcons[action];
                return (
                  <button
                    key={action}
                    className={'action ' + (primary ? 'primary' : 'secondary')}
                    aria-label={label}
                    aria-keyshortcuts={primary ? 'E' : undefined}
                    onClick={() => (current || action === 'sip' ? walker.current?.standUp() : approach(action))}
                  >
                    {primary && <kbd>E</kbd>}
                    <Icon size={16} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          ) : near && !goal && !isLoungeAction(near) ? (
            <>
              <button className="action primary" onClick={() => approach(near)}>
                <kbd>E</kbd>
                {near === 'board'
                  ? props.live
                    ? tr({ zh: '加入讨论', en: 'Join live' })
                    : tr({ zh: '召集会议', en: 'Meet' })
                  : near === 'coffee'
                    ? tr({ zh: '喝咖啡', en: 'Coffee' })
                    : nearMember
                      ? tr({
                          zh: '查看 ' + called(nearMember),
                          en: 'Inspect ' + called(nearMember),
                        })
                      : tr({ zh: '分配任务', en: 'Assign' })}
              </button>
              {near === 'board' && !props.live && (
                <button type="button" className="action secondary" onClick={props.channel}>
                  <Radio size={16} />
                  {tr({ zh: '频道与回放', en: 'Live & replay' })}
                </button>
              )}
              {nearMember && (
                <button
                  className="action secondary tap-key"
                  disabled={!!bonking}
                  onClick={() => walker.current?.tapDesk(nearMember.id)}
                  title={tr({ zh: '只播放动画和音效', en: 'Animation and sound only' })}
                >
                  <kbd>F</kbd>
                  {tr({ zh: '敲桌', en: 'Tap desk' })}
                </button>
              )}
            </>
          ) : goal ? (
            <span>
              <kbd>Esc</kbd>
              {tr({ zh: '停止行走', en: 'Stop walking' })}
            </span>
          ) : (
            <>
              <span>
                <kbd>W A S D</kbd>
                {tr({ zh: '移动', en: 'Walk' })}
              </span>
              <span>
                <kbd>E</kbd>
                {tr({ zh: '查看电脑', en: 'Inspect' })}
              </span>
              <span className="run-hint">
                <kbd>Shift</kbd>
                {tr({ zh: '快跑', en: 'Run' })}
              </span>
              <span className="mouse-hint">{tr({ zh: '点击工位自动走近', en: 'Click a desk to walk over' })}</span>
            </>
          )}
        </div>
        <GameTools game={props.game} tactical={props.tactical} />
        <div className="zoom-control">
          <button
            className="round chase"
            title={cameraHint}
            aria-label={cameraHint}
            aria-pressed={!!chase}
            onClick={() => walker.current?.toggleCamera()}
          >
            <ScanEye size={18} />
          </button>
          <button
            className="round sound-toggle"
            aria-label={soundHint}
            title={soundHint}
            onClick={() => walker.current?.toggleSound()}
          >
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            className="round"
            disabled={zoom <= 100}
            aria-label={tr({ zh: '缩小', en: 'Zoom out' })}
            onClick={() => walker.current?.magnify(zoom / 125)}
          >
            <Minus size={17} />
          </button>
          <button
            className="zoom-value"
            onClick={() => walker.current?.magnify(1)}
            aria-label={tr({ zh: '显示全层', en: 'Fit floor' })}
          >
            {zoom}%
          </button>
          <button
            className="round"
            aria-label={tr({ zh: '放大', en: 'Zoom in' })}
            onClick={() => walker.current?.magnify(zoom / 80)}
          >
            <Plus size={17} />
          </button>
          <button
            className="round reset"
            aria-label={tr({ zh: '定位自己', en: 'Find myself' })}
            onClick={() => walker.current?.locate()}
          >
            <Crosshair size={18} />
          </button>
        </div>
      </footer>
    </>
  );
}
