import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Armchair,
  BookOpenText,
  ChevronRight,
  Coffee,
  Crosshair,
  Layers,
  Minus,
  Plus,
  UsersRound,
} from 'lucide-react';
import { createWalker, type Target } from './walk.ts';
import { board, desks, occupant, studios, type Floor, type Desk } from './layout.ts';
import { tr, cleanTitle, fetchImage, states, isLead, display } from './local.ts';
import type { Member } from './contract.ts';

interface Props {
  project: string;
  floor: Floor;
  level: number;
  count: number;
  blocked: boolean;
  destination?: { desk: Desk; id: string };
  change: (to: number) => void;
  inspect: (m: Member) => void;
  team: (root: string) => void;
  tasks: () => void;
  floors: () => void;
  assign: () => void;
}
const roomLetter = (i: number) => String.fromCharCode(65 + i);
type Walker = ReturnType<typeof createWalker>;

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
  const view = useRef<HTMLDivElement>(null),
    sheet = useRef<HTMLDivElement>(null);
  const walker = useRef<Walker | undefined>(undefined);
  const options = useRef(props);
  const lastLevel = useRef(level);
  const [movement, setMovement] = useState<{ near?: Target; goal?: Target; zoom: number }>({ zoom: 100 });
  const [hovered, hover] = useState<Desk>();
  const { near, goal, zoom } = movement;
  const hoveredMember = hovered && occupant(floor, hovered);
  const nearMember = near && near !== 'board' ? occupant(floor, near) : undefined;
  function approach(d: Target) {
    walker.current?.approach(d);
  }
  useLayoutEffect(() => {
    options.current = props;
  });
  useLayoutEffect(() => {
    const controls = createWalker(view.current!, sheet.current!, setMovement, (selected) => {
      const p = options.current;
      if (selected === 'board') return p.tasks();
      const m = occupant(p.floor, selected);
      if (m) p.inspect(m);
      else p.assign();
    });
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
    if (destination && occupant(options.current.floor, destination.desk)?.id === destination.id)
      approach(destination.desk);
  }, [destination]);

  return (
    <>
      <div className="map-stage" ref={view} aria-label={tr({ zh: '办公室平面图', en: 'Office floor plan' })}>
        <div className="plan" ref={sheet}>
          <canvas aria-hidden="true" className="base" />
          <canvas aria-hidden="true" className="staff" />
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
            const active = near === desk && !goal;
            const caption = m
              ? isLead(m) && !m.employeeId
                ? tr({ zh: '负责人', en: 'Lead' })
                : display(m).replace(/ the (\d+)(?:nd|rd|th|st)$/i, ' $1')
              : tr({ zh: '空位', en: 'Available' });
            return (
              <button
                key={i}
                className={
                  'station' + (active ? ' nearby' : '') + (goal === desk ? ' inbound' : '') + (!m ? ' empty' : '')
                }
                aria-label={
                  m
                    ? (m.nickname ? m.nickname + ' ' : '') + m.name + ' ' + states[m.state]
                    : tr({ zh: '空工位，分配任务', en: 'Vacant desk, assign task' })
                }
                style={{ left: desk.x - 76, top: desk.y - 74 }}
                data-seat={roomLetter(desk.room) + (desk.index + 1)}
                onClick={() => approach(desk)}
                onMouseEnter={() => hover(desk)}
                onMouseLeave={() => hover(undefined)}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) hover(desk);
                }}
                onBlur={() => hover(undefined)}
              >
                {m?.screen && <Miniature key={m.id} project={props.project} member={m} />}
                <span className={'desk-label ' + (m?.state ?? '')}>
                  {m ? <i className="status-light" /> : <Plus size={13} />}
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
            aria-label={tr({ zh: '到会议室查看任务', en: 'Visit the meeting room to see tasks' })}
          >
            <span className="place-name">
              <BookOpenText size={15} />
              {tr({ zh: '会议室', en: 'Meeting room' })}
              {near === 'board' && <kbd>E</kbd>}
            </span>
          </button>
          <span className="place-name lounge">
            <Armchair size={15} />
            {tr({ zh: '休息区', en: 'Lounge' })}
          </span>
          <span className="place-name kitchen">
            <Coffee size={15} />
            {tr({ zh: '茶水间', en: 'Café' })}
          </span>
          <div className={'visitor' + (near ? ' at-desk' : '')} aria-hidden="true">
            <span>{tr({ zh: '你', en: 'You' })}</span>
            <canvas />
          </div>
          {hovered && hoveredMember && !goal && !blocked && (
            <div role="status" className="hover-detail" style={{ left: hovered.x, top: hovered.y + 63 }}>
              <div>
                <b>
                  {hoveredMember.nickname ? hoveredMember.nickname + ' / ' : ''}
                  {hoveredMember.name}
                </b>
                <span className={hoveredMember.state}>
                  <i className="status-light" />
                  {states[hoveredMember.state]}
                </span>
              </div>
              {hoveredMember.summary && <p>{hoveredMember.summary}</p>}
            </div>
          )}
        </div>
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
          {near && !goal ? (
            <button className="action primary" onClick={() => approach(near)}>
              <kbd>E</kbd>
              {near === 'board'
                ? tr({ zh: '查看任务', en: 'Tasks' })
                : nearMember
                  ? tr({
                      zh: '查看 ' + (nearMember.roomName || display(nearMember)),
                      en: 'Inspect ' + (nearMember.roomName || display(nearMember)),
                    })
                  : tr({ zh: '分配任务', en: 'Assign' })}
            </button>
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
              <span className="mouse-hint">{tr({ zh: '点击工位自动走近', en: 'Click a desk to walk over' })}</span>
            </>
          )}
        </div>
        <div className="zoom-control">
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
