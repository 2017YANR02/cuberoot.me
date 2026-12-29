import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Check, Coffee, Crosshair, Gamepad2, Radar, RotateCcw, Shield, Trophy, X, Zap } from 'lucide-react';
import { Modal, Portrait, Status } from './Panels.tsx';
import { called, seatCode, tr } from './local.ts';
import { drawEspresso } from './coffee-art.ts';
import { drawGun, type Gun } from './arcade-weapons.ts';
import { capacity, type OfficeGame, type Recipe } from './arcade.ts';
import type { Member, Office } from './contract.ts';
import './arcade.css';

export type PlayProps = {
  game: OfficeGame;
  cafe: () => void;
  tactical: () => void;
  ask: (m: Member) => void;
};
function GunIcon({ gun }: { gun: Gun }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.setTransform(3, 0, 0, 3, 60, 42);
    c.clearRect(-20, -14, 40, 28);
    drawGun(c, gun, 'icon', 0, 0, -1);
  }, [gun]);
  return <canvas width="120" height="84" ref={ref} aria-hidden="true" />;
}
const names = {
  pistol: tr({ zh: '手枪', en: 'Pistol' }),
  laser: tr({ zh: '激光枪', en: 'Laser' }),
};
const cafe = tr({ zh: '咖啡机', en: 'Café' });
const challenge = tr({ zh: '工位枪战', en: 'Desk battle' });
const safe = tr({ zh: '只影响游戏角色，工作照常进行', en: 'Game effects only. Tasks keep running.' });
const controls = tr({
  zh: '左键射击　右键提需求　Q 换枪　X 换弹　Esc 收枪',
  en: 'Fire　Right click to write　Q switch　X reload　Esc holster',
});
const noPlayers = tr({ zh: '这里没有员工，请换一组再挑战', en: 'No one here. Switch groups to start a round.' });
const exit = tr({ zh: '收枪', en: 'Holster' });
const reset = tr({ zh: '换弹', en: 'Reload' });
const finish = tr({ zh: '结束本局', en: 'End round' });

export function GameTools({ game, tactical }: { game: OfficeGame; tactical: () => void }) {
  const { gun, boost } = useSyncExternalStore(game.subscribe, game.read);
  return (
    <div className="game-tools">
      <button
        className="tool-scan"
        onClick={tactical}
        aria-label={tr({ zh: '战术扫描', en: 'Tactical scan' })}
        title={tr({ zh: '战术扫描 (Z)', en: 'Tactical scan (Z)' })}
      >
        <Radar size={18} />
        <span>{tr({ zh: '扫描', en: 'Scan' })}</span>
      </button>
      <button
        className={'tool-coffee' + (boost ? ' hot' : '')}
        onClick={game.cafe}
        title={cafe + ' (K)'}
        aria-label={cafe}
        aria-keyshortcuts="K"
      >
        <Coffee size={18} />
        {boost ? <strong>{boost}s</strong> : <span>{cafe}</span>}
      </button>
      <button
        className="tool-game"
        onClick={() => (gun ? game.holster() : game.equip('pistol'))}
        aria-pressed={!!gun}
        aria-keyshortcuts="Q"
        aria-label={gun ? exit : challenge}
        title={gun ? exit + ' (Esc)' : challenge + ' (J) / ' + names.pistol + ' (Q)'}
      >
        <Gamepad2 size={19} />
        <span>{gun ? exit : tr({ zh: '装备', en: 'Gear' })}</span>
      </button>
    </div>
  );
}

export function GameLayer({ game, ask, occupied }: { game: OfficeGame; occupied: boolean; ask: (m: Member) => void }) {
  const hud = useSyncExternalStore(game.subscribe, game.read);
  const { gun, rounds, challenge: match, result } = hud;
  function contact(e: React.MouseEvent) {
    if (!gun) return;
    e.preventDefault();
    const m = game.contact(e.clientX, e.clientY);
    if (m) ask(m);
  }
  return (
    <>
      <canvas
        className={'arcade-screen' + (gun ? ' armed' : '')}
        aria-hidden="true"
        onContextMenu={contact}
        onClick={(e) => {
          if (e.shiftKey) contact(e);
        }}
      />
      {gun && (
        <div className="arena-hud">
          <div className="arms-bar arcade-ui">
            {(['pistol', 'laser'] as const).map((g) => (
              <button
                key={g}
                onClick={() => game.equip(g)}
                title={names[g] + (g === 'laser' ? ' (L)' : ' (Q)')}
                aria-label={names[g]}
                aria-pressed={g === gun}
                className={'arm-' + g}
              >
                <GunIcon gun={g} />
                <span>{names[g]}</span>
              </button>
            ))}
            {gun === 'pistol' ? (
              <button className="rounds" title={reset + ' (X)'} aria-label={reset} onClick={game.reload}>
                <span className="cartridges">
                  {Array.from({ length: capacity }, (_, i) => (
                    <i className={i < rounds ? 'live' : ''} key={i} />
                  ))}
                </span>
                {hud.reload ? (
                  <RotateCcw size={15} />
                ) : (
                  <b>
                    {rounds}/{capacity}
                  </b>
                )}
              </button>
            ) : (
              <span className="infinite">
                <Zap size={16} />∞
              </span>
            )}
            <span className="aim-score">
              <Trophy size={15} />
              {hud.points.toLocaleString()}
            </span>
            {match ? (
              <button type="button" onClick={game.finish} title={finish} aria-label={finish}>
                <X size={17} />
              </button>
            ) : (
              <>
                <button
                  className="start-round"
                  disabled={!occupied}
                  title={occupied ? challenge + ' (J)' : noPlayers}
                  onClick={game.start}
                >
                  <Crosshair size={15} />
                  {challenge}
                  <kbd>J</kbd>
                </button>
                <button onClick={game.holster} aria-label={exit}>
                  <X size={17} />
                </button>
              </>
            )}
          </div>
          {match ? (
            <div className="battle-call">
              <span className="match-clock">{match.seconds}s</span>
              {match.focus ? (
                <>
                  <Portrait member={match.focus} />
                  <span className="call-name">
                    <small>
                      {tr({ zh: '锁定目标', en: 'Target' })}
                      {match.focus.badge && <code>{seatCode(match.focus.badge.slot)}</code>}
                    </small>
                    <b>{called(match.focus)}</b>
                  </span>
                </>
              ) : (
                <b>{tr({ zh: '搜寻目标…', en: 'Scanning…' })}</b>
              )}
              <span className="shield-row" aria-label={tr({ zh: '护盾 ', en: 'Shields ' }) + match.shield}>
                <Shield size={16} />
                {Array.from({ length: 5 }, (_, i) => (
                  <i key={i} className={match.shield > i ? 'live' : ''} />
                ))}
              </span>
              {hud.streak > 1 && <b className="combo">×{hud.streak}</b>}
            </div>
          ) : null}
          <div className="arcade-tip">
            {!occupied
              ? noPlayers
              : match
                ? tr({
                    zh: 'WASD 躲红弹　击中点名目标连击　K 咖啡补盾',
                    en: 'WASD dodge　Chain named hits　K refill shields',
                  })
                : controls}
          </div>
        </div>
      )}
      {result && (
        <div className="match-over arcade-ui">
          <button className="close-score" aria-label={tr({ zh: '关闭', en: 'Close' })} onClick={game.holster}>
            <X size={18} />
          </button>
          <Trophy size={26} />
          <h3>
            {result.defeated
              ? tr({ zh: '护盾耗尽', en: 'Shields down' })
              : tr({ zh: '本局结束', en: 'Round complete' })}
          </h3>
          <div className="round-stats">
            {[
              [result.score, tr({ zh: '得分', en: 'Points' })],
              [result.hits, tr({ zh: '命中', en: 'Hits' })],
              [result.best, tr({ zh: '最高连击', en: 'Top combo' })],
              [result.record, tr({ zh: '个人纪录', en: 'Record' })],
            ].map(([score, text]) => (
              <span key={text}>
                <b>{score}</b>
                {text}
              </span>
            ))}
          </div>
          {result.mistakes.length > 0 && <p>{tr({ zh: '本局认错的同事', en: 'Mix-ups this round' })}</p>}
          {result.mistakes.map(({ member, n }) => (
            <button
              className="wrong-target"
              key={member.id}
              onClick={() => {
                game.holster();
                ask(member);
              }}
            >
              <Portrait member={member} />
              <b>{called(member)}</b>
              <span>×{n}</span>
              <span>{tr({ zh: '提需求', en: 'Write' })}</span>
              <ArrowRight size={14} />
            </button>
          ))}
          <button className="play-again" onClick={game.start}>
            <RotateCcw size={16} />
            {tr({ zh: '再来一局', en: 'Play again' })}
          </button>
          <small>{safe}</small>
        </div>
      )}
    </>
  );
}
const recipes = [
  ['espresso', tr({ zh: '浓缩', en: 'Espresso' })],
  ['latte', tr({ zh: '拿铁', en: 'Latte' })],
  ['mocha', tr({ zh: '摩卡', en: 'Mocha' })],
] as const;
function Machine({ game, kind }: { game: OfficeGame; kind: Recipe }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    c.setTransform(2, 0, 0, 2, 0, 0);
    let frame = 0,
      previous = -Infinity;
    function paint(t: number) {
      if (t - previous > (game.brewing === 1 || game.brewing === -1 ? 90 : 30)) {
        const brew = reduce.matches || game.brewing < 0 ? 1 : game.brewing;
        drawEspresso(c, dark.matches, reduce.matches ? 0 : t / 1000, brew, kind);
        previous = t;
      }
      frame = requestAnimationFrame(paint);
    }
    paint(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [kind, game]);
  return <canvas ref={ref} width="1024" height="720" aria-label={cafe} />;
}
export function Cafe({
  game,
  world,
  data,
  visit,
  close,
  attention,
}: {
  game: OfficeGame;
  world: boolean;
  data: Office;
  visit: (m: Member) => void;
  close: () => void;
  attention: () => void;
}) {
  const hud = useSyncExternalStore(game.subscribe, game.read);
  const [ready, setReady] = useState(false);
  const [take, setTake] = useState(0);
  const waiting = data.members
    .filter((m) => m.state === 'waiting' || m.state === 'failed')
    .sort((a, b) => a.updatedAt - b.updatedAt);
  const recipients = waiting.length
    ? waiting
    : data.members.filter((m) => m.state === 'active').sort((a, b) => b.updatedAt - a.updatedAt);
  const [selected, pick] = useState(recipients[0]?.id);
  const member = recipients.find((m) => m.id === selected) ?? recipients[0];
  const another = (recipe: Recipe) => {
    game.serve(recipe);
    setReady(false);
    setTake(take + 1);
  };
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), Math.ceil(2650 * (1 - Math.max(0, game.brewing))) + 20);
    return () => clearTimeout(timer);
  }, [game, take]);
  return (
    <Modal
      title={tr({ zh: '406 咖啡吧', en: '406 Coffee Bar' })}
      icon={<Coffee size={21} />}
      close={close}
      kind={'cafe-panel' + (world ? ' live-cafe' : '')}
    >
      <div className="panel-scroll counter-service">
        <div className="espresso-scene">
          <Machine game={game} kind={hud.recipe} />
        </div>
        <div className="cup-order">
          <div className="recipes">
            {recipes.map(([key, name]) => (
              <button key={key} aria-pressed={key === hud.recipe} onClick={() => another(key)}>
                {name}
              </button>
            ))}
          </div>
          <div className="extraction" key={take}>
            <span>
              {ready ? <Check size={15} /> : <Coffee size={15} />}
              {ready ? tr({ zh: '咖啡好了', en: 'Ready' }) : tr({ zh: '正在萃取', en: 'Brewing' })}
            </span>
            <b>{game.playing ? hud.boost : 25}s</b>
          </div>
          <p>
            {tr({
              zh: '移动速度提高 30%，持续 25 秒。枪战中恢复两格护盾，效果不叠加。',
              en: 'Walk 30% faster for 25 seconds. Restore two shields in battle. Effects do not stack.',
            })}
          </p>
          <div className="cafe-queue">
            {waiting.length ? (
              <button className="plain" onClick={attention}>
                {tr({ zh: waiting.length + ' 人等你处理', en: waiting.length + ' need attention' })}
                <ArrowRight size={14} />
              </button>
            ) : (
              <b>{tr({ zh: '目前没有等待输入或报错的员工', en: 'No one is waiting or reporting errors' })}</b>
            )}
            {member && (
              <>
                <label className="recipient" title={member.summary}>
                  <Portrait member={member} />
                  <select
                    value={member.id}
                    onChange={(e) => pick(e.target.value)}
                    aria-label={tr({ zh: '送咖啡给', en: 'Bring coffee to' })}
                  >
                    {recipients.map((m) => (
                      <option value={m.id} key={m.id}>
                        {called(m)}
                      </option>
                    ))}
                  </select>
                  <Status state={member.state} />
                </label>
                <p>{member.summary || member.recentFiles?.[0]}</p>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="panel-bottom">
        <span className="muted">{tr({ zh: '送咖啡仅在游戏内显示', en: 'Coffee stays in-game' })}</span>
        {member && !game.playing && (
          <button
            className="action secondary deliver"
            onClick={() => {
              game.deliver(member);
              visit(member);
            }}
          >
            {tr({ zh: '送到工位', en: 'Deliver to desk' })}
          </button>
        )}
        <button
          className={'action take-away ' + (game.playing ? 'primary' : 'secondary')}
          onClick={() => {
            game.takeCup();
            close();
          }}
        >
          {game.playing ? tr({ zh: '回到对战', en: 'Resume' }) : tr({ zh: '带走', en: 'Take away' })}
        </button>
        {!game.playing && (
          <button
            type="button"
            className="action primary drink-here"
            disabled={!ready}
            onClick={() => {
              game.drink();
              close();
            }}
          >
            <Coffee size={17} />
            {tr({ zh: '喝一口', en: 'Take a sip' })}
          </button>
        )}
      </div>
    </Modal>
  );
}
