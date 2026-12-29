import { useId, useState, useSyncExternalStore } from 'react';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Clock3, LocateFixed, MessageCircle } from 'lucide-react';
import type { OfficeGame } from './arcade.ts';
import type { Member, Office } from './contract.ts';
import { called, seatCode, states, tr } from './local.ts';
import { Portrait } from './Panels.tsx';
import './waiting.css';

interface Props {
  data: Office;
  ask: (member: Member) => void;
  visit: (member: Member) => void;
  more: () => void;
  disabled: boolean;
  game: OfficeGame;
}

function resize(update: () => void) {
  window.addEventListener('resize', update);
  return () => window.removeEventListener('resize', update);
}
function columns() {
  const width = window.innerWidth;
  return width >= 1180 ? 4 : width >= 940 ? 3 : width >= 670 ? 2 : 1;
}

export function Waiting({ game, data, ...actions }: Props) {
  const inGame = useSyncExternalStore(game.subscribe, () => {
    const hud = game.read();
    return !!(hud.gun || hud.challenge || hud.result);
  });
  if (inGame) return null;
  // Never infer a request for input from a slow turn, failed job or summary.
  const members = data.members.filter((m) => m.state === 'waiting');
  if (!members.length) return null;
  members.sort((a, b) => (a.badge?.slot ?? Infinity) - (b.badge?.slot ?? Infinity));
  return <Strip key={data.project.id} project={data.project.id} members={members} {...actions} />;
}

type StripProps = Omit<Props, 'game' | 'data'> & { project: string; members: Member[] };

function Strip({ members, project, disabled, ask, visit, more }: StripProps) {
  const list = useId();
  const key = 'office.waiting.' + project;
  const [expanded, expand] = useState(() => localStorage.getItem(key) === 'open');
  const [anchor, setAnchor] = useState('');
  const cols = useSyncExternalStore(resize, columns);
  const size = expanded ? cols * 2 : cols;
  const pages = Math.ceil(members.length / size);
  const page = Math.floor(
    Math.max(
      0,
      members.findIndex((m) => m.id === anchor)
    ) / size
  );
  const shown = members.slice(page * size, (page + 1) * size);
  function turn(delta: number) {
    const next = (page + delta + pages) % pages;
    setAnchor(members[next * size]!.id);
  }
  function toggle() {
    expand(!expanded);
    localStorage.setItem(key, expanded ? 'closed' : 'open');
  }
  return (
    <aside className={'waiting-strip' + (expanded ? ' is-open' : '')} aria-label={states.waiting} inert={disabled}>
      <button
        className="waiting-toggle"
        aria-controls={list}
        aria-expanded={expanded}
        onClick={toggle}
        aria-label={tr({ zh: members.length + ' 人等待输入', en: members.length + ' waiting for input' })}
      >
        <Clock3 size={15} />
        <span>{states.waiting}</span>
        <b>{members.length}</b>
        <ChevronDown size={14} />
      </button>
      <div
        className="waiting-list"
        id={list}
        style={{ gridTemplateColumns: 'repeat(' + Math.min(cols, shown.length) + ', minmax(0, 1fr))' }}
      >
        {shown.map((m) => {
          const name = called(m);
          const seat = m.badge ? seatCode(m.badge.slot) : '';
          return (
            <div className="waiting-person" key={m.id}>
              <button
                className="waiting-message"
                onClick={() => ask(m)}
                aria-label={tr({ zh: '给 ' + name + ' 写消息', en: 'Message ' + name }) + ' ' + seat}
                aria-description={m.summary}
              >
                {expanded && <Portrait member={m} />}
                <span className="waiting-copy">
                  <span className="waiting-name">
                    <b>{name}</b>
                    {seat && (expanded || members.some((peer) => peer.id !== m.id && called(peer) === name)) && (
                      <code>{seat}</code>
                    )}
                  </span>
                  {m.summary && <span className="waiting-note">{m.summary}</span>}
                </span>
                <MessageCircle size={15} />
                {shown.length === 1 && <span className="waiting-action">{tr({ zh: '写消息', en: 'Message' })}</span>}
              </button>
              <button
                className="waiting-visit"
                onClick={() => visit(m)}
                aria-label={tr({ zh: '前往 ' + name + ' 的工位', en: 'Visit ' + name }) + ' ' + seat}
              >
                <LocateFixed size={15} />
                {shown.length === 1 && <span className="waiting-action">{tr({ zh: '去工位', en: 'Visit desk' })}</span>}
              </button>
            </div>
          );
        })}
      </div>
      {pages > 1 && (
        <div className="waiting-pages">
          <button
            className="waiting-previous"
            aria-label={tr({ zh: '上一页', en: 'Previous page' })}
            onClick={() => turn(-1)}
          >
            <ChevronLeft size={15} />
          </button>
          <span>
            {page + 1}/{pages}
          </span>
          <button aria-label={tr({ zh: '下一页', en: 'Next page' })} onClick={() => turn(1)}>
            <ChevronRight size={15} />
          </button>
        </div>
      )}
      <button
        className="waiting-more"
        onClick={more}
        aria-label={tr({ zh: '在名册中查看详情', en: 'View details in the directory' })}
      >
        <span>{tr({ zh: '名册详情', en: 'Directory' })}</span>
        <span>{tr({ zh: '详情', en: 'Details' })}</span>
        <ArrowUpRight size={15} />
      </button>
    </aside>
  );
}
