import { useLayoutEffect, useRef, useState } from 'react';
import {
  Coffee,
  ChevronLeft,
  ChevronRight,
  Compass,
  ScanEye,
  ContactRound,
  Hammer,
  Map as MapIcon,
  MessageCircle,
  Pin,
  Plus,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Office, Member } from './contract.ts';
import { createCompanyWalker, type CompanyHUD, type Mode, type Seats } from './company-walk.ts';
import { called, cleanTitle, isLead, states, tr } from './local.ts';
import { Portrait, Status } from './Panels.tsx';

import { GameTools, GameLayer, type PlayProps } from './Arcade.tsx';

type Props = PlayProps & {
  mode: Mode;
  data: Office;
  group: number;
  groups: number;
  changeGroup: (n: number) => void;
  switchPlan: () => void;
  blocked: boolean;
  destination?: { id: string; instant?: boolean };
  tap?: { id: string };
  visit: (member: Member) => void;
  inspect: (member: Member) => void;
  edit: (member: Member) => void;
  assign: () => void;
  directory: () => void;
};
// Mirror the two facing banks in the plan, down to the left-right reversal.
const bankOrder = [2, 0, 4, 6, 3, 1, 5, 7];
function SeatAtlas({ data, groups, group, changeGroup, visit, ask }: Props) {
  const all = new Map(data.members.map((m, i) => [m.badge?.slot ?? i, m]));
  return (
    <aside className="seat-atlas" aria-label={tr({ zh: '全部工位', en: 'All seats' })}>
      {Array.from({ length: groups }, (_, g) => {
        const title = tr({ zh: '第 ' + (g + 1) + ' 组', en: 'Group ' + (g + 1) });
        const active = bankOrder.filter((i) => all.get(g * 8 + i)?.state === 'active').length;
        return (
          <div key={g} className={'seat-bank' + (group === g ? ' current' : '')}>
            <button className="bank-name" aria-pressed={group === g} onClick={() => changeGroup(g)}>
              <b>{title}</b>
              <span>{tr({ zh: active + ' 人工作中', en: active + ' working' })}</span>
            </button>
            <div className="bank-faces">
              {bankOrder.map((i) => {
                const m = all.get(g * 8 + i);
                return m ? (
                  <button
                    key={i}
                    className={'rail-face ' + m.state}
                    title={called(m) + ' / ' + states[m.state] + (m.summary ? '\n' + m.summary : '')}
                    aria-label={title + ' ' + (i + 1) + ' ' + called(m)}
                    onClick={(e) => (e.shiftKey ? ask(m) : visit(m))}
                  >
                    <Portrait member={m} />
                    <i className="status-light" />
                  </button>
                ) : (
                  <span key={i} className="bank-vacant">
                    {i + 1}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </aside>
  );
}
const empty = tr({ zh: '空位', en: 'Vacant' });
const chat = tr({ zh: '提需求', en: 'Write' });
const change = tr({ zh: '编辑名牌', en: 'Edit badge' });
const fallback: CompanyHUD = {
  near: -1,
  target: -1,
  walking: false,
  sound: true,
  failed: false,
  compact: false,
  impact: -1,
};

export function CompanyView(props: Props) {
  const { data, mode, group, groups, changeGroup, blocked, destination } = props;
  const stage = useRef<HTMLDivElement>(null);
  const walker = useRef<ReturnType<typeof createCompanyWalker> | undefined>(undefined);
  const [hud, update] = useState(fallback);
  const [hover, highlight] = useState(-1);
  const map = new Map(data.members.map((m) => [m.id, m]));
  const seats: Seats = Array(8).fill(undefined);
  data.members.forEach((m, i) => {
    const slot = (m.badge?.slot ?? i) - group * 8;
    if (slot >= 0 && slot < 8) seats[slot] = m;
  });
  const options = useRef({ seats, props });
  useLayoutEffect(() => {
    options.current = { seats, props };
  });
  useLayoutEffect(() => {
    const engine = createCompanyWalker({
      stage: stage.current!,
      project: data.project.id,
      update,
      game: props.game,
      cafe: () => options.current.props.cafe(),
      inspect: (i) => {
        const { seats, props: p } = options.current;
        if (seats[i]) p.inspect(seats[i]);
        else p.assign();
      },
      ask: (m) => options.current.props.ask(m),
    });
    walker.current = engine;
    return () => {
      engine.destroy();
      walker.current = undefined;
    };
  }, [data.project.id]);
  useLayoutEffect(() => {
    walker.current?.set(mode, options.current.seats, blocked);
    if (blocked) highlight(-1);
  }, [data, mode, group, blocked]);
  useLayoutEffect(() => {
    if (!destination) return;
    const n = options.current.seats.findIndex((m) => m?.id === destination.id);
    if (n >= 0) walker.current?.approach(n, destination.instant);
  }, [destination]);
  useLayoutEffect(() => {
    if (props.tap) walker.current?.tap(props.tap.id);
  }, [props.tap]);
  const world = mode === 'world';
  const nearMember = seats[hud.near];
  const focus = hover >= 0 ? hover : hud.target >= 0 ? hud.target : hud.near;
  const sound = hud.sound
    ? tr({ zh: '关闭行走音效 (V)', en: 'Mute movement sounds (V)' })
    : tr({ zh: '开启行走音效 (V)', en: 'Enable movement sounds (V)' });
  const overview = hud.overview
    ? tr({ zh: '回到原站位 (B)', en: 'Back to my position (B)' })
    : tr({ zh: '俯瞰全部工位 (B)', en: 'Overview of all seats (B)' });
  const ready = world && !hud.failed && hud.loading === undefined;
  const reset = tr({ zh: '回到门口 (C)', en: 'Return to the door (C)' });
  function visit(i: number, shift = false) {
    const m = seats[i];
    if (shift && m) props.ask(m);
    else walker.current?.approach(i);
  }
  return (
    <div className={'company-view ' + (world ? 'world' : 'room-plan') + (ready ? ' ready' : '')}>
      {!world && groups > 1 && <SeatAtlas {...props} />}
      <div className="plan-area">
        <div
          className="company-stage"
          ref={stage}
          aria-label={
            world ? tr({ zh: '406 三维办公室', en: '406 3D office' }) : tr({ zh: '406 平面图', en: '406 floor plan' })
          }
        >
          <canvas className="company-base" aria-hidden="true" />
          <canvas className="company-staff" aria-hidden="true" />
          <canvas className="company-scene" aria-hidden="true" />
          {seats.map((m, i) => (
            <button
              key={i}
              className={
                'company-tag ' +
                (m?.state ?? 'vacant') +
                (i === focus ? ' focused' : '') +
                (hud.impact === i ? ' tapped' : '')
              }
              data-index={i}
              onClick={(e) => visit(i, e.shiftKey)}
              onMouseEnter={() => highlight(i)}
              onMouseLeave={() => highlight(-1)}
              title={m ? called(m) + ' / ' + states[m.state] + (m.summary ? '\n' + m.summary : '') : empty}
              aria-label={i + 1 + ' ' + (m ? called(m) + ' ' + states[m.state] : empty)}
            >
              <code>{i + 1}</code>
              {m ? (
                <>
                  <i className="status-light" />
                  <b>{called(m)}</b>
                </>
              ) : (
                <Plus size={13} />
              )}
              {hud.impact === i && <span className="tap-comic">{tr({ zh: '叩叩!', en: 'Knock!' })}</span>}
            </button>
          ))}
          <GameLayer game={props.game} ask={props.ask} occupied={seats.some(Boolean)} />
          <button className="cafe-label" hidden={world} onClick={() => walker.current?.coffee()}>
            <Coffee size={14} />
            {tr({ zh: '咖啡吧', en: 'Café' })}
            <kbd>K</kbd>
          </button>
          <canvas
            className="company-radar"
            width={354}
            height={360}
            title={tr({ zh: '点击小地图移动', en: 'Click the map to walk' })}
            aria-hidden="true"
          />
          {!hud.overview && hud.near >= 0 && nearMember && !hud.walking && !blocked && (ready || !world) && (
            <div className="field-card">
              <button className="field-visit" onClick={() => props.inspect(nearMember)} title={nearMember.summary}>
                <Portrait member={nearMember} />
                <span>
                  <span className="field-name">
                    <b>{called(nearMember)}</b>
                    <Status state={nearMember.state} />
                  </span>
                  <span className="field-detail">
                    {nearMember.summary || nearMember.recentFiles?.[0] || nearMember.name}
                  </span>
                </span>
              </button>
              <button
                className="action primary field-write"
                onClick={() => props.ask(nearMember)}
                aria-label={chat + ' ' + called(nearMember)}
              >
                <MessageCircle size={16} />
                <span>{chat}</span>
              </button>
            </div>
          )}
          {ready && hud.compact && (
            <span className="compact-notice">{tr({ zh: '魔方空间轻量模型', en: 'Space compact model' })}</span>
          )}
          {world && !ready && (
            <div className="space-loading" role="status">
              {hud.failed ? (
                <>
                  <b>{tr({ zh: '当前无法加载 3D 场景', en: 'Could not load the 3D scene' })}</b>
                  <button className="action secondary" onClick={props.switchPlan}>
                    <MapIcon size={16} />
                    {tr({ zh: '用平面图继续', en: 'Continue in plan view' })}
                  </button>
                </>
              ) : (
                <>
                  <b>{tr({ zh: '正在进入魔方空间 406', en: 'Entering Space 406' })}</b>
                  <progress value={hud.loading === 100 ? undefined : (hud.loading ?? 0)} max={100} />
                </>
              )}
            </div>
          )}
        </div>
        <footer className="map-footer company-footer">
          <div className="viewpoints">
            <button
              className="round return-entry"
              onClick={() => walker.current?.reset()}
              aria-label={reset}
              title={reset}
            >
              <Compass size={19} />
            </button>
            {ready && (
              <button
                className="round room-overview"
                aria-pressed={!!hud.overview}
                onClick={() => walker.current?.overview()}
                title={overview}
                aria-label={overview}
              >
                <ScanEye size={18} />
              </button>
            )}
          </div>
          <div className="foot-instructions">
            {hud.walking ? (
              <span>
                <kbd>Esc</kbd>
                {tr({ zh: '停止行走', en: 'Stop walking' })}
              </span>
            ) : hud.atCafe ? (
              <button className="action primary" aria-keyshortcuts="E" onClick={() => walker.current?.useCup()}>
                <kbd>E</kbd>
                {hud.drinking ? tr({ zh: '放下杯子', en: 'Set cup down' }) : tr({ zh: '喝咖啡', en: 'Coffee' })}
              </button>
            ) : hud.near >= 0 ? (
              <>
                <button className="action primary inspect-seat" onClick={() => visit(hud.near)}>
                  <kbd>E</kbd>
                  <span>
                    {nearMember
                      ? tr({ zh: '查看 ', en: 'Inspect ' }) + called(nearMember)
                      : tr({ zh: '分配任务', en: 'Assign task' })}
                  </span>
                </button>
                {nearMember && (
                  <button className="action secondary tap-key" onClick={() => walker.current?.tap(nearMember.id)}>
                    <Hammer size={15} />
                    <kbd>F</kbd>
                    {tr({ zh: '敲桌', en: 'Tap desk' })}
                  </button>
                )}
              </>
            ) : (
              <>
                <span>
                  <kbd>W A S D</kbd>
                  {tr({ zh: '移动', en: 'Walk' })}
                </span>
                <span>
                  <kbd>E</kbd>
                  {tr({ zh: '查看', en: 'Inspect' })}
                </span>
                <span>
                  {world
                    ? tr({ zh: '拖动画面转身', en: 'Drag to look' })
                    : tr({ zh: '点击工位走近', en: 'Click to visit' })}
                </span>
              </>
            )}
          </div>
          <GameTools game={props.game} tactical={props.tactical} />
          <button
            className="round sound-toggle"
            aria-label={sound}
            title={sound}
            aria-pressed={hud.sound}
            onClick={() => walker.current?.toggleSound()}
          >
            {hud.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </footer>
      </div>
      <aside className="seat-rail" aria-label={tr({ zh: '406 工位', en: '406 seats' })}>
        <div className="seat-heading">
          <h2>{tr({ zh: '406 工位', en: '406 desks' })}</h2>
          <div className="seat-pager">
            <button
              className="round prev-group"
              aria-label={tr({ zh: '上一组', en: 'Previous group' })}
              disabled={group <= 0}
              onClick={() => changeGroup(group - 1)}
            >
              <ChevronLeft size={17} />
            </button>
            <b>
              {tr({ zh: '第 ' + (group + 1) + ' / ' + groups + ' 组', en: 'Group ' + (group + 1) + ' / ' + groups })}
            </b>
            <button
              className="round next-group"
              aria-label={tr({ zh: '下一组', en: 'Next group' })}
              disabled={group >= groups - 1}
              onClick={() => changeGroup(group + 1)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
        <div className="seat-index">
          {seats.map((m, i) => {
            const lead = m && map.get(m.rootId);
            const clue =
              m &&
              (m.recentFiles?.[0]?.split('/').pop() ||
                (!isLead(m) && lead ? cleanTitle(lead) : m.summary) ||
                (m.name !== called(m) ? m.name : states[m.state]));
            return (
              <div
                key={i}
                className={'rail-row' + (i === focus ? ' highlighted' : '') + (m ? '' : ' vacant')}
                onMouseEnter={() => highlight(i)}
                onMouseLeave={() => highlight(-1)}
              >
                <button
                  className="rail-visit"
                  onClick={(e) => visit(i, e.shiftKey)}
                  title={
                    m
                      ? [called(m), m.name, lead && cleanTitle(lead), m.summary, ...(m.recentFiles ?? [])]
                          .filter(Boolean)
                          .join('\n')
                      : empty
                  }
                >
                  <kbd>{i + 1}</kbd>
                  {m ? (
                    <>
                      <span className={'rail-face ' + m.state}>
                        <Portrait member={m} />
                        <i className="status-light" title={states[m.state]} />
                      </span>
                      <span className="rail-copy">
                        <b>{called(m)}</b>
                        <small className={m.state}>
                          {m.state === 'waiting' || m.state === 'failed' ? states[m.state] : clue}
                        </small>
                      </span>
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      <span>{empty}</span>
                    </>
                  )}
                </button>
                {m && (
                  <>
                    <button
                      className="round rail-badge"
                      onClick={() => props.edit(m)}
                      aria-label={change + ' ' + called(m)}
                      title={change}
                    >
                      {m.badge?.pinned ? <Pin size={15} /> : <ContactRound size={16} />}
                    </button>
                    <button
                      className="round quick-ask"
                      onClick={() => props.ask(m)}
                      title={chat + ' (' + (i + 1) + ')'}
                      aria-label={chat + ' ' + called(m)}
                    >
                      <MessageCircle size={17} />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
        <div className="rail-bottom">
          <span>{tr({ zh: '按 1–8 直接写消息', en: 'Press 1–8 to write' })}</span>
          <button className="plain" onClick={props.directory}>
            <Search size={15} />
            {tr({ zh: '找人', en: 'Find' })}
            <kbd>/</kbd>
          </button>
        </div>
      </aside>
    </div>
  );
}
